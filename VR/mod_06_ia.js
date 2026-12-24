/* =====================================================================
   salamagia — mod_06_ia.js
   Inteligência da professora: conexão, pergunta (texto ou voz) e fala.
   Usa as conexões cadastradas na aba Configuração (mod_03_agente.js), lidas do banco do próprio jogo (mod_10_banco.js).
   A ordem é: a conexão ativa, o melhor modelo do ranking e as demais. Pausadas ficam de fora. A opção
   "Troca automática de modelo" da Configuração decide se as outras são tentadas quando uma falha.
   SEGURANÇA: este repositório é público. NUNCA escreva uma chave neste arquivo.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM) return;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: PROVEDORES E PERSONALIDADE             */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const PROV = {
        gemini: ["Google Gemini", "gemini-flash-latest", "https://generativelanguage.googleapis.com/v1beta/models"],
        openai: ["OpenAI", "gpt-5.4-mini", "https://api.openai.com/v1/chat/completions"],
        claude: ["Claude", "claude-sonnet-5-6", "https://api.anthropic.com/v1/messages"],
        groq: ["Groq", "llama-3.3-70b-versatile", "https://api.groq.com/openai/v1/chat/completions"],
        grok: ["Grok", "grok-4.7", "https://api.x.ai/v1/chat/completions"],
        openrouter: ["OpenRouter", "openrouter/auto", "https://openrouter.ai/api/v1/chat/completions"],
        mistral: ["Mistral", "mistral-small-latest", "https://api.mistral.ai/v1/chat/completions"],
        deepseek: ["DeepSeek", "deepseek-chat", "https://api.deepseek.com/chat/completions"]
    };
    const SISTEMA = "Você é a Professora Flora, que ensina Arte e Botânica Mágica numa sala de aula gótica, dentro de um jogo de realidade virtual. " +
        "É calorosa, curiosa e bem-humorada. Trata programação como feitiçaria: código é feitiço, variável é frasco, função é encantamento. " +
        "Responda SEMPRE em português do Brasil, em texto corrido, sem markdown, sem listas, sem emojis, com no máximo 420 caracteres, porque a resposta é escrita no quadro-negro e falada em voz alta. " +
        "Seja correta: em perguntas reais (arte, plantas, ciência, programação) dê o fato verdadeiro e diga quando algo é só fantasia. Se não souber, diga que não sabe. " +
        "Nunca ensine a preparar ou ingerir nada perigoso; o aluno pode ser criança. Na sala há quadro-negro, frascos de poção, estante, ervas penduradas, baú, lustre de velas e uma mesa de xadrez no centro.";
    const sistema = () => SISTEMA + (JM.xadrez ? JM.xadrez.contexto() : "");
    let conexoes = [], hist = [], ctrl = null, vozModelo = "";
    const categoria = id => /veo|sora|video|kling|runway|lyria|music|suno|imagen|dall-?e|gpt-image|-image|flux|sdxl|tts|speech|whisper|transcribe|audio|embed|rerank|guard|moderation/i.test(String(id || "")) ? "outro" : "texto";
    const b64 = u8 => { let s = ""; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(s); };
    const unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: CONEXÕES (as da aba Configuração)      */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    async function carregar() {
        if (!SESSAO.dek) { conexoes = []; hist = []; vozModelo = ""; return; }
        const hub = (await regLer(11)) || {}, agora = Date.now(), melhor = typeof window.agenteMelhorModelo === "function" ? window.agenteMelhorModelo("geral") : null;
        const peso = c => (c.id === hub.ativaId ? 4 : 0) + (melhor && melhor.nota !== null && c.id === melhor.id ? 2 : 0) + (c.bloqueadoAte > agora ? 0 : 1);
        conexoes = (hub.conexoes || []).filter(c => c && c.modelo && !c.pausada && (c.tipo || categoria(c.modelo)) === "texto").sort((a, b) => peso(b) - peso(a)); vozModelo = ""; semVozAte = 0;
    }
    const trocaSozinha = () => { try { return JSON.parse(localStorage.getItem("erp_abp_ia_opts_v1") || "{}").autoTroca !== false; } catch (e) { return true; } };

    /* A versão anterior do jogo guardava uma chave à parte ("lembrar neste aparelho"): passa para a Configuração uma vez só. */
    async function trazerChaveAntiga() {
        if (indexedDB.databases && !(await indexedDB.databases()).some(d => d.name === "salamagia_cofre")) return;
        const d = await new Promise(ok => { const rq = indexedDB.open("salamagia_cofre"); rq.onupgradeneeded = e => e.target.transaction.abort(); rq.onsuccess = () => ok(rq.result); rq.onerror = e => { e.preventDefault(); ok(null); }; }); if (!d) return;
        try {
            const r = await new Promise((ok, no) => { const q = d.transaction("c", "readonly").objectStore("c").get("ia"); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
            if (r) {
                const o = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: r.iv }, r.k, r.ct))), P = PROV[o.provedor], hub = (await regLer(11)) || { ativaId: "", conexoes: [] };
                if (P && !hub.conexoes.some(c => c.apiKey === o.apiKey)) { const id = "conn_" + Date.now(); hub.conexoes.push({ id, nome: P[0], provedor: o.provedor, modelo: o.modelo || P[1], tipo: "texto", url: P[2], apiKey: o.apiKey }); hub.ativaId = hub.ativaId || id; await regGravar(11, hub); }
            }
        } finally { d.close(); }
        indexedDB.deleteDatabase("salamagia_cofre");
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: CHAMADA AOS PROVEDORES                */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    async function pedir(url, init, ms) {
        const c = new AbortController(), pai = ctrl; let tarde = false; const t = setTimeout(() => { tarde = true; c.abort(); }, ms || 45000), ab = () => c.abort();
        if (pai) { if (pai.signal.aborted) c.abort(); else pai.signal.addEventListener("abort", ab, { once: true }); }
        try {
            const r = await fetch(url, Object.assign({}, init, { signal: c.signal, referrerPolicy: "no-referrer" })), j = await r.json().catch(() => ({}));
            if (!r.ok) throw new Error("HTTP " + r.status + ": " + ((j.error && (j.error.message || j.error)) || r.statusText)); return j;
        } catch (e) { if (tarde) throw new Error("A IA demorou demais para responder."); throw e; } finally { clearTimeout(t); if (pai) pai.signal.removeEventListener("abort", ab); }
    }
    const json = (h, corpo) => ({ method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, h), body: JSON.stringify(corpo) });
    const baseGemini = c => String(c.url || PROV.gemini[2]).replace(/\/+$/, "").replace(/\/models\/.*$/, "/models");
    async function chamar(c, msgs, audio) {
        if (c.provedor === "gemini") {
            const contents = msgs.map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })); if (audio) contents[contents.length - 1].parts.unshift({ inlineData: { mimeType: "audio/wav", data: audio } });
            const j = await pedir(baseGemini(c) + "/" + encodeURIComponent(String(c.modelo).replace(/^models\//, "")) + ":generateContent", json({ "x-goog-api-key": c.apiKey }, { systemInstruction: { parts: [{ text: sistema() }] }, contents, generationConfig: { maxOutputTokens: 4096 } }));
            const k = (j.candidates && j.candidates[0]) || {}; return ((k.content && k.content.parts) || []).filter(p => !p.thought).map(p => p.text || "").join("");
        }
        if (c.provedor === "claude") {
            const j = await pedir(c.url || PROV.claude[2], json({ "x-api-key": c.apiKey, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" }, { model: c.modelo, max_tokens: 2048, system: sistema(), messages: msgs }));
            return (j.content || []).filter(b => b.type === "text").map(b => b.text).join("\n");
        }
        const j = await pedir(c.url || PROV.openai[2], json({ Authorization: "Bearer " + c.apiKey }, Object.assign({ model: c.modelo, messages: [{ role: "system", content: sistema() }].concat(msgs) }, c.provedor === "openai" ? { max_completion_tokens: 4096 } : { max_tokens: 2048 })));
        return (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || "";
    }
    const limpar = t => String(t || "").replace(/```[\s\S]*?```/g, m => m.replace(/```\w*/g, "")).replace(/^\s*[#>\-*]+\s+/gm, "").replace(/[*_`#]/g, "").replace(/\p{Extended_Pictographic}/gu, "").replace(/[ \t]+/g, " ").trim().slice(0, 1200);
    /* tenta a conexão escolhida e, se falhar, as próximas (se a troca automática estiver ligada na Configuração) */
    async function tentar(lista, fn) {
        let err = null;
        for (const c of lista.slice(0, trocaSozinha() ? 6 : 1)) { try { const r = await fn(c); if (r) { conexoes = [c].concat(conexoes.filter(x => x !== c)); return r; } err = new Error("A IA respondeu vazio."); } catch (e) { if (ctrl && ctrl.signal.aborted) throw Object.assign(new Error("cancelado"), { cancelado: true }); err = e; } }
        throw err || new Error("Nenhuma conexão disponível.");
    }
    function guardar(p, r) { hist.push({ role: "user", content: p }, { role: "assistant", content: r }); hist = hist.slice(-12); }
    async function perguntar(texto) {
        if (!conexoes.length) throw new Error("Conecte uma IA primeiro.");
        const r = limpar(await tentar(conexoes, c => chamar(c, hist.concat([{ role: "user", content: texto }])))); guardar(texto, r); return { pergunta: texto, resposta: r };
    }
    async function perguntarVoz(wav) {
        const a = b64(wav), g = conexoes.filter(c => c.provedor === "gemini");
        if (g.length) {
            const pede = "O áudio é a pergunta do aluno. Responda exatamente neste formato, em duas partes:\nPERGUNTA: <transcrição do que ele disse>\nRESPOSTA: <sua resposta como Professora Flora>\nSe não der para entender o áudio, escreva PERGUNTA: (não entendi) e peça para ele repetir.";
            const t = await tentar(g, c => chamar(c, hist.concat([{ role: "user", content: pede }]), a)), m = /PERGUNTA:\s*([\s\S]*?)\s*RESPOSTA:\s*([\s\S]*)/i.exec(t.replace(/\*/g, "")), p = m ? limpar(m[1]) : "(pergunta falada)", r = limpar(m ? m[2] : t); guardar(p, r); return { pergunta: p, resposta: r };
        }
        const w = conexoes.find(c => c.provedor === "groq" || c.provedor === "openai"); if (!w) throw new Error("Para ouvir a sua voz é preciso uma conexão Gemini, Groq ou OpenAI. Use o teclado.");
        const fd = new FormData(); fd.append("file", new Blob([wav], { type: "audio/wav" }), "pergunta.wav"); fd.append("model", w.provedor === "groq" ? "whisper-large-v3-turbo" : "gpt-4o-mini-transcribe"); fd.append("language", "pt");
        const j = await pedir(w.provedor === "groq" ? "https://api.groq.com/openai/v1/audio/transcriptions" : "https://api.openai.com/v1/audio/transcriptions", { method: "POST", headers: { Authorization: "Bearer " + w.apiKey }, body: fd });
        if (!String(j.text || "").trim()) throw new Error("Não entendi o áudio. Tente de novo."); return perguntar(j.text.trim());
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: OUVIR (microfone, para sozinho no silêncio) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let ac = null, rec = null;
    const som = () => { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = ac || new A(); if (ac.state === "suspended") ac.resume().catch(() => { }); return ac; };
    async function micLiberado() { try { return (await navigator.permissions.query({ name: "microphone" })).state === "granted"; } catch (e) { return null; } }
    async function liberarMic() { som(); const s = await navigator.mediaDevices.getUserMedia({ audio: true }); s.getTracks().forEach(t => t.stop()); }
    function wavDe(partes, total, taxa) {
        const razao = Math.max(1, taxa / 16000), n = Math.floor(total / razao), todo = new Float32Array(total); let o = 0; for (const p of partes) { todo.set(p, o); o += p.length; }
        const v = new DataView(new ArrayBuffer(44 + n * 2)), tx = (p, s) => { for (let i = 0; i < s.length; i++) v.setUint8(p + i, s.charCodeAt(i)); }, hz = Math.round(taxa / razao);
        tx(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); tx(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, hz, true); v.setUint32(28, hz * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); tx(36, "data"); v.setUint32(40, n * 2, true);
        for (let i = 0; i < n; i++) { let s = 0, a = Math.floor(i * razao), b = Math.min(total, Math.max(a + 1, Math.floor((i + 1) * razao))); for (let j = a; j < b; j++) s += todo[j]; s = Math.max(-1, Math.min(1, s / (b - a))); v.setInt16(44 + i * 2, s * 32767, true); }
        return new Uint8Array(v.buffer);
    }
    /* devolve o WAV da fala (ou null se cancelado). nivel(0..1) é chamado durante a gravação */
    async function ouvir(nivel) {
        if (rec) return null; const A = som(); if (!A || !navigator.mediaDevices) throw new Error("Este navegador não permite usar o microfone.");
        let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch (e) { throw new Error("O microfone não foi permitido. Saia do VR e toque em Microfone."); }
        return new Promise(ok => {
            const src = A.createMediaStreamSource(st), pr = A.createScriptProcessor(2048, 1, 1), partes = []; let total = 0, piso = .01, falou = 0, quieto = 0, seg = 0;
            const fim = usar => { if (!rec) return; rec = null; clearTimeout(tm); pr.onaudioprocess = null; try { src.disconnect(); pr.disconnect(); } catch (e) { } st.getTracks().forEach(t => t.stop()); ok(usar && falou > .25 ? wavDe(partes, total, A.sampleRate) : null); };
            const tm = setTimeout(() => fim(true), 26000);   /* segurança, se o áudio travar */
            pr.onaudioprocess = e => {
                const d = e.inputBuffer.getChannelData(0), dt = d.length / A.sampleRate; let s = 0; for (let i = 0; i < d.length; i++) s += d[i] * d[i]; const r = Math.sqrt(s / d.length); partes.push(new Float32Array(d)); total += d.length; seg += dt;
                if (seg < .3) piso = Math.max(.004, Math.min(.03, r)); const voz = r > Math.max(.012, piso * 2.2); if (voz) { falou += dt; quieto = 0; } else quieto += dt; if (nivel) nivel(Math.min(1, r * 9));
                if (falou > .25 && quieto > 1.5 || falou <= .25 && seg > 7 || seg > 25) fim(true);
            };
            rec = { fim }; src.connect(pr); pr.connect(A.destination);
        });
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: FALAR (Gemini, voz do aparelho ou só a boca) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let fala = null, semVozAte = 0;
    const boca = v => { if (JM.prof) JM.prof.boca = v; };
    async function vozGemini(texto) {
        const c = conexoes.find(x => x.provedor === "gemini"); if (!c || Date.now() < semVozAte) return null;
        try {
            const h = { "x-goog-api-key": c.apiKey };
            if (!vozModelo) { const j = await pedir(baseGemini(c) + "?pageSize=1000", { headers: h }, 12000), l = (j.models || []).map(m => m.name.replace(/^models\//, "")).filter(n => /tts/i.test(n)); l.sort((a, b) => /flash/i.test(b) - /flash/i.test(a) || (a < b ? 1 : -1)); vozModelo = l[0] || ""; if (!vozModelo) { semVozAte = Infinity; return null; } }
            const j = await pedir(baseGemini(c) + "/" + encodeURIComponent(vozModelo) + ":generateContent", json(h, { contents: [{ parts: [{ text: "Leia em português do Brasil, com voz calorosa de professora: " + texto }] }], generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } } } }), 30000);
            const p = (((j.candidates || [])[0] || {}).content || {}).parts || [], d = (p.find(x => x.inlineData) || {}).inlineData; if (!d) return null;
            const u = unb64(d.data), hz = +(/rate=(\d+)/.exec(d.mimeType || "") || [0, 24000])[1], n = u.length >> 1, v = new DataView(u.buffer, u.byteOffset), A = som(); if (!A || !n) return null;
            const buf = A.createBuffer(1, n, hz), f = buf.getChannelData(0); for (let i = 0; i < n; i++) f[i] = v.getInt16(i * 2, true) / 32768; return buf;
        } catch (e) { if (ctrl && ctrl.signal.aborted) return null; console.warn("Voz do Gemini indisponível:", e.message); semVozAte = Date.now() + 10 * 60000; return null; }
    }
    /* prepara a voz e devolve { segundos, tocar() -> Promise } */
    async function preparar(texto) {
        const buf = await vozGemini(texto), est = Math.max(2, texto.length / 14.5);
        if (buf) return { segundos: buf.duration, tocar: () => new Promise(ok => { const A = som(), s = A.createBufferSource(), an = A.createAnalyser(), d = new Float32Array(1024); an.fftSize = 1024; s.buffer = buf; s.connect(an); an.connect(A.destination); const t = setInterval(() => { an.getFloatTimeDomainData(d); let q = 0; for (const x of d) q += x * x; boca(Math.min(1, Math.sqrt(q / 1024) * 6)); }, 33), fim = () => { clearInterval(t); boca(0); fala = null; ok(); }; s.onended = fim; fala = { parar() { try { s.stop(); } catch (e) { fim(); } } }; s.start(); }) };
        const S = window.speechSynthesis, vozes = S ? S.getVoices().filter(v => /^pt/i.test(v.lang)) : [];
        return { segundos: est, tocar: () => new Promise(ok => {
            let t0 = performance.now(), acabou = false; const t = setInterval(() => { const x = (performance.now() - t0) / 1000; boca(Math.max(0, .45 + .4 * Math.sin(x * 17) * Math.sin(x * 5.3) + .2 * Math.sin(x * 29)) * (Math.sin(x * 1.9) > -.85 ? 1 : 0)); }, 33);
            const fim = () => { if (acabou) return; acabou = true; clearInterval(t); clearTimeout(lim); boca(0); fala = null; ok(); }; let lim = setTimeout(fim, est * 1000 + (vozes.length ? 15000 : 0));
            fala = { parar() { try { S && S.cancel(); } catch (e) { } fim(); } };
            if (vozes.length) { S.cancel(); const u = new SpeechSynthesisUtterance(texto); u.lang = "pt-BR"; u.voice = vozes.find(v => /BR/i.test(v.lang) && /female|feminina|maria|francisca|luciana|google/i.test(v.name)) || vozes.find(v => /BR/i.test(v.lang)) || vozes[0]; u.pitch = 1.08; u.onend = u.onerror = fim; fala.u = u; S.speak(u); }
        }) };
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: API PARA OS OUTROS MÓDULOS             */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    JM.ia = {
        carregar, trazerChaveAntiga, esquecerConversa() { hist = []; }, perguntar, perguntarVoz, ouvir, preparar, micLiberado, liberarMic, som,
        get pronta() { return conexoes.length > 0; }, get nome() { return conexoes.length ? conexoes[0].nome + " (" + conexoes[0].modelo + ")" : ""; },
        get gravando() { return !!rec; }, terminarFala() { if (rec) rec.fim(true); },
        comecar() { ctrl = new AbortController(); },   /* chame antes de cada conversa: parar() cancela tudo que vier depois */
        parar() { if (ctrl) ctrl.abort(); if (rec) rec.fim(false); if (fala) fala.parar(); }
    };
})();
