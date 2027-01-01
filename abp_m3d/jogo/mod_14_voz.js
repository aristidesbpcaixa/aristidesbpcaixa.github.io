/* =====================================================================
   salamagia — mod_14_voz.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   A voz da professora em qualquer aparelho.
   O chat (mod_03_agente.js) e a sala (mod_06_ia.js) falam pela voz do navegador (speechSynthesis). O navegador do
   Meta Quest não tem essa voz: a leitura não saía. Este módulo põe no lugar um speechSynthesis com o mesmo uso, que:
   - usa a voz em português do aparelho, quando ela existe (celular e computador);
   - no Quest, ou se a voz do aparelho não começar, usa a voz do próprio jogo (pasta voz/, eSpeak-NG):
     funciona sem internet depois de aberta e não gasta cota da IA.
   - se a pessoa escolher "Natural" na Config, usa a voz do Gemini (com a chave dela). Sem cota ou sem internet,
     aquele trecho sai na voz rápida, para a leitura nunca parar.
   Carregar ANTES do mod_03_agente.js e do mod_07_aula.js.
   ===================================================================== */
(function () {
    "use strict";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: AJUSTES                               */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const VOZ = "pt-br+f3";      /* f1 a f5: variações femininas */
    const RITMO = 160, TOM = 52, VOLUME = 1.5;   /* palavras por minuto (na velocidade 1x), altura (0 a 99) e volume */
    const nat = window.speechSynthesis, NatU = window.SpeechSynthesisUtterance;
    const QUEST = /OculusBrowser|Quest/i.test(navigator.userAgent);
    let nativaRuim = QUEST || !nat || !NatU;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: SAÍDA DE SOM                          */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let ac = null, saida = null;
    function som() {
        if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); const c = ac.createDynamicsCompressor(); saida = ac.createGain(); saida.gain.value = VOLUME; saida.connect(c).connect(ac.destination); }
        if (ac.state !== "running") ac.resume().catch(() => { }); return ac;
    }
    /* o navegador só libera o som depois de um toque: qualquer toque na página serve (o "Entrar em VR" também) */
    for (const e of ["pointerdown", "pointerup", "click", "keydown"]) addEventListener(e, som, true);

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: VOZ DO JOGO (Worker da pasta voz/)    */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let trab = null, nPed = 0; const pedidos = new Map();
    function cair(m) { console.warn("Voz do jogo:", m); if (trab) trab.terminate(); trab = null; for (const p of pedidos.values()) p.no(new Error(m)); pedidos.clear(); }
    function ligar() {
        if (trab) return trab; trab = new Worker("jogo/voz/trabalhador.js?v=2412261322", { type: "module" });
        trab.onmessage = ({ data: d }) => { if (d.falhou) return cair(d.falhou); const p = pedidos.get(d.id); if (!p) return; pedidos.delete(d.id); if (d.erro) p.no(new Error(d.erro)); else p.ok(d); };
        trab.onerror = e => cair(e.message || "não carregou"); return trab;
    }
    /* sem emojis e sinais que não se leem; troca caractere por espaço para as posições das palavras continuarem certas */
    const limpar = t => String(t).replace(/\p{Extended_Pictographic}|[\u200d\ufe0f<>|{}\[\]\\^~]/gu, c => " ".repeat(c.length));
    const sintetizar = u => new Promise((ok, no) => { const id = ++nPed; pedidos.set(id, { ok, no }); try { ligar().postMessage({ id, texto: limpar(u.text), voz: VOZ, ritmo: Math.max(80, Math.min(440, Math.round(RITMO * (u.rate || 1)))), tom: TOM }); } catch (e) { pedidos.delete(id); no(e); } });

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3B: VOZ NATURAL (Gemini, com a chave da pessoa) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const MODELOS = ["gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts"];   /* o primeiro é o mais rápido; o segundo entra se ele falhar */
    const ESTILO = "warm, friendly Brazilian Portuguese teacher, natural conversational pace";
    const VOZES = [["Sulafat", "Sulafat (calorosa)"], ["Vindemiatrix", "Vindemiatrix (gentil)"], ["Aoede", "Aoede (leve)"], ["Leda", "Leda (jovem)"], ["Achernar", "Achernar (suave)"], ["Gacrux", "Gacrux (madura)"]];
    const PREF = "blocoaberto_voz"; let pref = { motor: "rapida", nome: VOZES[0][0] };
    try { const p = JSON.parse(localStorage.getItem(PREF)); if (p && p.motor === "natural") pref.motor = "natural"; if (p && VOZES.some(v => v[0] === p.nome)) pref.nome = p.nome; } catch (e) { }
    let chaves = [], ultimoErro = ""; const descanso = new Map(), prontas = new Map();   /* descanso: chave+modelo sem cota → até quando; prontas: sons já feitos */
    const livres = () => { const l = []; for (const m of MODELOS) for (const c of chaves) if (!(descanso.get(m + c) > Date.now())) l.push([m, c]); return l; };
    const naturalAgora = () => pref.motor === "natural" && livres().length > 0;
    async function lerChaves() {
        chaves = []; if (typeof SESSAO === "undefined" || !SESSAO.dek) return; const h = (await regLer(11)) || {};
        const g = (h.conexoes || []).filter(c => c && c.provedor === "gemini" && c.apiKey && !c.pausada).sort((a, b) => (b.id === h.ativaId) - (a.id === h.ativaId)); chaves = [...new Set(g.map(c => c.apiKey))];
    }
    /* o som vem em base64: WAV, ou PCM de 16 bits sem cabeçalho */
    function abrirSom(b64s, mime) {
        const b = Uint8Array.from(atob(b64s), c => c.charCodeAt(0)), v = new DataView(b.buffer), nome = p => String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]);
        let ini = 0, fim = b.length, taxa = +(/rate=(\d+)/.exec(mime || "") || [])[1] || 24000, canais = 1;
        if (b.length > 44 && nome(0) === "RIFF") for (let p = 12; p + 8 <= b.length;) { const n = v.getUint32(p + 4, true); if (nome(p) === "fmt ") { canais = v.getUint16(p + 10, true) || 1; taxa = v.getUint32(p + 12, true); } if (nome(p) === "data") { ini = p + 8; fim = Math.min(b.length, ini + n); break; } p += 8 + n + (n & 1); }
        const n = Math.floor((fim - ini) / 2 / canais), som = new Float32Array(n); for (let i = 0; i < n; i++) som[i] = v.getInt16(ini + i * 2 * canais, true) / 32768; return { som, taxa, palavras: [] };
    }
    /* muda a velocidade sem afinar nem engrossar a voz (sobrepõe pedacinhos parecidos) */
    function acelerar(d, vel) {
        if (Math.abs(vel - 1) < .02) return d; const s = d.som, J = Math.round(d.taxa * .03), H = J >> 1, B = Math.round(d.taxa * .008), n = Math.floor((s.length - J - B) / (H * vel)); if (n < 2) return d;
        const o = new Float32Array(n * H + J); let ant = 0;
        for (let k = 0; k < n; k++) {
            const alvo = Math.round(k * H * vel); let p = alvo;
            if (k) { const q = ant + H; let m = -1e9; for (let c = Math.max(0, alvo - B); c <= alvo + B; c += 4) { let r = 0; for (let i = 0; i < H; i += 6) r += (s[c + i] || 0) * (s[q + i] || 0); if (r > m) { m = r; p = c; } } }
            for (let i = 0; i < J; i++) { const w = k === 0 && i < H ? 1 : .5 - .5 * Math.cos(2 * Math.PI * i / J); o[k * H + i] += (s[p + i] || 0) * w; } ant = p;
        }
        return { som: o, taxa: d.taxa, palavras: [] };
    }
    async function pedirGemini(texto) {
        let erro = new Error("Cadastre uma conexão Gemini na Config.");
        for (const [m, c] of livres()) {
            const ct = new AbortController(), t = setTimeout(() => ct.abort(), 25000);
            try {
                const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + m + ":generateContent", { method: "POST", signal: ct.signal, referrerPolicy: "no-referrer", headers: { "Content-Type": "application/json", "x-goog-api-key": c }, body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: texto, speech_metadata: { style: ESTILO } }] }], generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { voice: pref.nome } } } }) });
                const j = await r.json().catch(() => ({}));
                if (!r.ok) { const tx = JSON.stringify(j.error || {}), s = +(/"retryDelay":"(\d+)/.exec(tx) || [])[1]; descanso.set(m + c, Date.now() + (r.status === 429 ? /PerDay/i.test(tx) ? 3600000 : Math.max(20, s || 60) * 1000 : 600000)); throw new Error(r.status === 429 ? "A cota da voz natural acabou por enquanto." : "Gemini: " + ((j.error && j.error.message) || r.status)); }
                const p = (((j.candidates || [])[0] || {}).content || {}).parts || [], a = p.map(x => x.inlineData || x.inline_data).find(x => x && x.data); if (!a) throw new Error("A voz natural veio vazia."); ultimoErro = ""; return abrirSom(a.data, a.mimeType || a.mime_type);
            } catch (e) { erro = e.name === "AbortError" ? new Error("A voz natural demorou demais.") : e; ultimoErro = erro.message; if (e.name === "AbortError") descanso.set(m + c, Date.now() + 60000); } finally { clearTimeout(t); }
        }
        throw erro;
    }
    function preparada(texto) {
        const tx = limpar(texto).replace(/\s+/g, " ").trim(), k = pref.nome + "|" + tx; if (!tx) return Promise.resolve({ som: new Float32Array(0), taxa: 24000, palavras: [] });
        if (!prontas.has(k)) { const p = pedirGemini(tx); prontas.set(k, p); p.catch(() => prontas.delete(k)); if (prontas.size > 12) prontas.delete(prontas.keys().next().value); }
        return prontas.get(k);
    }
    let avisouCota = 0;
    async function peloGemini(x) {
        let d;
        try { d = acelerar(await preparada(x.u.text), Math.max(.5, Math.min(3, x.u.rate || 1))); }
        catch (e) { console.warn("Voz natural:", e.message); if (x.fim) return; estado(); if (Date.now() - avisouCota > 300000 && window.mostrarAlerta) { avisouCota = Date.now(); mostrarAlerta(e.message + " Continuo na voz rápida."); } return temNativa() ? peloAparelho(x) : peloJogo(x); }
        if (x.fim) return; tocar(x, d); const prox = (x.u.proximas || [])[0]; if (prox && naturalAgora()) preparada(prox).catch(() => { });
    }
    /* ---- escolha na Config (cartão "Voz da professora", montado no mod_03) ---- */
    const el = i => document.getElementById(i);
    function estado() {
        if (!el("ia-voz-motor")) return; const n = pref.motor === "natural"; el("ia-voz-motor").value = pref.motor; el("ia-voz-nome").value = pref.nome; el("ia-voz-nome").hidden = !n;
        el("ia-voz-info-motor").textContent = !n ? "Começa na hora e funciona sem internet." : !chaves.length ? "⚠️ Falta uma conexão Gemini. Cadastre em Nova Conexão, logo abaixo. Até lá, uso a voz rápida." : ultimoErro ? "⚠️ " + ultimoErro + " Enquanto isso, uso a voz rápida." : "Demora um pouco mais para começar e gasta a cota da sua chave Gemini. Se a cota acabar, continuo na voz rápida.";
    }
    const guardar = () => { try { localStorage.setItem(PREF, JSON.stringify(pref)); } catch (e) { } prontas.clear(); descanso.clear(); ultimoErro = ""; estado(); };
    function ligarVozNatural() {
        const reler = () => lerChaves().then(estado, e => console.warn(e)); for (const e of ["erp:liberado", "erp:bloqueado", "jogo:conexoes"]) document.addEventListener(e, reler);
        JM.voz = {
            vozes: VOZES, get natural() { return naturalAgora(); },
            ligarTela() {
                el("ia-voz-motor").onchange = e => { pref.motor = e.target.value === "natural" ? "natural" : "rapida"; guardar(); }; el("ia-voz-nome").onchange = e => { pref.nome = e.target.value; guardar(); };
                el("ia-voz-testar").onclick = () => { const u = new Fala("Olá! Eu sou a professora Flora. Que feitiço vamos aprender hoje?"); u.daSala = true; const b = el("ia-voz-testar"), pronto = () => { b.textContent = "🔊 Ouvir exemplo"; estado(); }; b.textContent = "⏳ Preparando…"; u.onstart = () => { b.textContent = "🔊 Falando…"; }; u.onend = u.onerror = pronto; speechSynthesis.cancel(); speechSynthesis.speak(u); };
                reler();
            }
        };
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: O MESMO USO DA VOZ DO NAVEGADOR       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    class Fala extends EventTarget {
        constructor(t) { super(); this.text = t === undefined ? "" : String(t); this.lang = "pt-BR"; this.rate = 1; this.pitch = 1; this.volume = 1; this.voice = null; this.onstart = this.onend = this.onerror = this.onboundary = this.onpause = this.onresume = this.onmark = null; }
    }
    function avisar(u, tipo, mais) { const e = Object.assign(new Event(tipo), { utterance: u, charIndex: 0, elapsedTime: 0 }, mais); if (typeof u["on" + tipo] === "function") try { u["on" + tipo](e); } catch (x) { console.error(x); } u.dispatchEvent(e); }
    let fila = [], agora = null, avisou = false;
    function terminar(x, tipo, mais) { if (x.fim) return; x.fim = true; clearTimeout(x.vigia); clearInterval(x.rel); if (x.fonte) { x.fonte.onended = null; try { x.fonte.stop(); } catch (e) { } } if (agora === x) agora = null; avisar(x.u, tipo, mais); proxima(); }
    function proxima() { if (agora || !fila.length) return; const x = agora = { u: fila.shift(), fim: false }; if (naturalAgora()) peloGemini(x); else if (temNativa()) peloAparelho(x); else peloJogo(x); }
    const temNativa = () => !nativaRuim && nat.getVoices().some(v => /^pt/i.test(v.lang));
    function peloAparelho(x) {
        const n = new NatU(x.u.text); let largou = false; n.lang = x.u.lang || "pt-BR"; n.rate = x.u.rate; n.pitch = x.u.pitch; n.volume = x.u.volume; x.nativa = n;
        /* não começou a falar: daqui em diante usa a voz do jogo */
        const trocar = () => { if (largou || x.fim) return; largou = nativaRuim = true; clearTimeout(x.vigia); x.nativa = null; nat.cancel(); peloJogo(x); };
        x.vigia = setTimeout(trocar, 4000);
        n.onstart = () => { if (largou || x.fim) return; clearTimeout(x.vigia); x.comecou = true; avisar(x.u, "start"); };
        n.onboundary = e => { if (!largou && !x.fim) avisar(x.u, "boundary", { name: e.name, charIndex: e.charIndex, charLength: e.charLength }); };
        n.onend = () => { if (!largou) { if (x.comecou) terminar(x, "end"); else trocar(); } }; n.onerror = e => { if (largou || x.fim) return; if (x.comecou) terminar(x, "error", { error: e.error }); else trocar(); };
        nat.speak(n);
    }
    async function peloJogo(x) {
        let d; try { d = await sintetizar(x.u); } catch (e) { if (x.fim) return; if (!avisou && window.mostrarAlerta) { avisou = true; mostrarAlerta("A voz da professora não carregou. Confira a internet e abra o jogo de novo.", "erro"); } return terminar(x, "error", { error: "synthesis-failed" }); }
        tocar(x, d);
    }
    /* toca o som pronto: { som, taxa, palavras } */
    function tocar(x, d) {
        if (x.fim) return; if (!d.som.length) { avisar(x.u, "start"); return terminar(x, "end"); }
        const a = som(); if (!a) return terminar(x, "error", { error: "audio-hardware" });
        const b = a.createBuffer(1, d.som.length, d.taxa), f = x.fonte = a.createBufferSource(), g = a.createGain(); b.copyToChannel(d.som, 0); f.buffer = b; g.gain.value = x.u.volume; f.connect(g).connect(saida);
        const t0 = a.currentTime; let i = 0; f.onended = () => terminar(x, "end"); f.start(); avisar(x.u, "start");
        x.rel = setInterval(() => { const t = a.currentTime - t0; while (!x.fim && i < d.palavras.length && d.palavras[i][0] <= t) avisar(x.u, "boundary", { name: "word", charIndex: Math.max(0, d.palavras[i++][1]) }); }, 60);
    }
    class Voz extends EventTarget {
        get speaking() { return !!agora; } get pending() { return fila.length > 0; } get paused() { return false; }
        getVoices() { return nat ? nat.getVoices() : []; }
        speak(u) { fila.push(u); proxima(); }
        cancel() { const x = agora, resto = fila; fila = []; if (x) { const era = x.nativa; terminar(x, "error", { error: "interrupted" }); if (era) nat.cancel(); } for (const u of resto) avisar(u, "error", { error: "canceled" }); }
        pause() { } resume() { }
    }
    const voz = new Voz(), por = (n, v) => Object.defineProperty(window, n, { value: v, configurable: true, writable: true });
    por("SpeechSynthesis", Voz); por("SpeechSynthesisUtterance", Fala); por("speechSynthesis", voz);
    ligarVozNatural();
    if (nat) try { nat.getVoices(); } catch (e) { }   /* alguns navegadores só preparam a lista depois do primeiro pedido */
    if (nativaRuim) addEventListener("load", () => { try { ligar(); } catch (e) { console.warn(e); } });   /* já deixa a voz do jogo pronta */
})();
