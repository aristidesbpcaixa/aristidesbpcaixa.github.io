/* =====================================================================
   salamagia — mod_06_ia.js
   Voz da sala: ouvir o microfone e falar as frases curtas (primeira aula e xadrez).
   A conversa com a IA (modelos, troca automática, leitura de textos longos) é toda do chat do mod_03_agente.js.
   A voz é a do aparelho, a mesma que o chat usa: não gasta cota da IA.
   SEGURANÇA: este repositório é público. NUNCA escreva uma chave neste arquivo.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM) return;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: PROVEDORES                             */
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
    let conexoes = [], ctrl = null;
    const categoria = id => /veo|sora|video|kling|runway|lyria|music|suno|imagen|dall-?e|gpt-image|-image|flux|sdxl|tts|speech|whisper|transcribe|audio|embed|rerank|guard|moderation/i.test(String(id || "")) ? "outro" : "texto";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: CONEXÕES (as da aba Configuração)      */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    async function carregar() {
        if (!SESSAO.dek) { conexoes = []; return; }
        const hub = (await regLer(11)) || {}, agora = Date.now(), melhor = typeof window.agenteMelhorModelo === "function" ? window.agenteMelhorModelo("geral") : null;
        const peso = c => (c.id === hub.ativaId ? 4 : 0) + (melhor && melhor.nota !== null && c.id === melhor.id ? 2 : 0) + (c.bloqueadoAte > agora ? 0 : 1);
        conexoes = (hub.conexoes || []).filter(c => c && c.modelo && !c.pausada && (c.tipo || categoria(c.modelo)) === "texto").sort((a, b) => peso(b) - peso(a));
    }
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
    /* BLOCO 3: FALA EM TEXTO (quem não tem Gemini)    */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    async function pedir(url, init, ms) {
        const c = new AbortController(), pai = ctrl; let tarde = false; const t = setTimeout(() => { tarde = true; c.abort(); }, ms || 45000), ab = () => c.abort();
        if (pai) { if (pai.signal.aborted) c.abort(); else pai.signal.addEventListener("abort", ab, { once: true }); }
        try {
            const r = await fetch(url, Object.assign({}, init, { signal: c.signal, referrerPolicy: "no-referrer" })), j = await r.json().catch(() => ({}));
            if (!r.ok) throw new Error("HTTP " + r.status + ": " + ((j.error && (j.error.message || j.error)) || r.statusText)); return j;
        } catch (e) { if (tarde) throw new Error("A IA demorou demais para responder."); throw e; } finally { clearTimeout(t); if (pai) pai.signal.removeEventListener("abort", ab); }
    }
    /* O chat ouve áudio direto com uma conexão Gemini (devolve null). Sem Gemini, Groq ou OpenAI transcrevem a pergunta. */
    async function transcrever(wav) {
        if (conexoes.some(c => c.provedor === "gemini")) return null;
        const w = conexoes.find(c => c.provedor === "groq" || c.provedor === "openai"); if (!w) throw new Error("Para ouvir a sua voz é preciso uma conexão Gemini, Groq ou OpenAI. Escreva a pergunta no Chat.");
        const fd = new FormData(); fd.append("file", new Blob([wav], { type: "audio/wav" }), "pergunta.wav"); fd.append("model", w.provedor === "groq" ? "whisper-large-v3-turbo" : "gpt-4o-mini-transcribe"); fd.append("language", "pt");
        const j = await pedir(w.provedor === "groq" ? "https://api.groq.com/openai/v1/audio/transcriptions" : "https://api.openai.com/v1/audio/transcriptions", { method: "POST", headers: { Authorization: "Bearer " + w.apiKey }, body: fd });
        if (!String(j.text || "").trim()) throw new Error("Não entendi o áudio. Tente de novo."); return j.text.trim();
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
        let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch (e) { throw new Error("O microfone não foi permitido. Saia do VR e toque em Falar."); }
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
    /* BLOCO 5: FALAR (voz do aparelho, ou só a boca)  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let fala = null;
    const boca = v => { if (JM.prof) JM.prof.boca = v; };
    /* mexe a boca até chamar o que ela devolve */
    function mexerBoca() {
        const t0 = performance.now(), t = setInterval(() => { const x = (performance.now() - t0) / 1000; boca(Math.max(0, .45 + .4 * Math.sin(x * 17) * Math.sin(x * 5.3) + .2 * Math.sin(x * 29)) * (Math.sin(x * 1.9) > -.85 ? 1 : 0)); }, 33);
        return () => { clearInterval(t); boca(0); };
    }
    /* prepara a voz e devolve { segundos, tocar() -> Promise } */
    async function preparar(texto) {
        const est = Math.max(2, texto.length / 14.5), S = window.speechSynthesis;
        return { segundos: est, tocar: () => new Promise(ok => {
            let acabou = false, comecou = false; let quieta = () => { }; const fim = () => { if (acabou) return; acabou = true; clearTimeout(lim); quieta(); fala = null; ok(); };
            /* a boca começa junto com o som; os tempos são só uma segurança, se faltar o aviso de início ou de fim */
            let lim = setTimeout(fim, S ? 45000 : est * 1000); if (!S) quieta = mexerBoca();
            fala = { parar() { try { if (S) S.cancel(); } catch (e) { } fim(); } };
            if (S) { const u = new SpeechSynthesisUtterance(texto); u.daSala = true; u.lang = "pt-BR"; u.onstart = () => { if (acabou || comecou) return; comecou = true; quieta = mexerBoca(); clearTimeout(lim); lim = setTimeout(fim, est * 1000 + 20000); }; u.onend = fim; u.onerror = e => { if (comecou || /cancel|interrupt/.test(e.error)) return fim(); comecou = true; quieta = mexerBoca(); clearTimeout(lim); lim = setTimeout(fim, est * 1000); }; fala.u = u; try { S.cancel(); S.speak(u); } catch (e) { } }
        }) };
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: API PARA OS OUTROS MÓDULOS             */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    JM.ia = {
        carregar, trazerChaveAntiga, transcrever, ouvir, preparar, mexerBoca, micLiberado, liberarMic, som,
        get pronta() { return conexoes.length > 0; }, get nome() { return conexoes.length ? conexoes[0].nome + " (" + conexoes[0].modelo + ")" : ""; },
        get gravando() { return !!rec; }, terminarFala() { if (rec) rec.fim(true); },
        comecar() { ctrl = new AbortController(); },   /* chame antes de cada fala: parar() cancela tudo que vier depois */
        parar() { if (ctrl) ctrl.abort(); if (rec) rec.fim(false); if (fala) fala.parar(); }
    };
})();
