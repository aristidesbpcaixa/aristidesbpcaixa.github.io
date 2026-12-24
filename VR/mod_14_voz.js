/* =====================================================================
   salamagia — mod_14_voz.js
   A voz da professora em qualquer aparelho.
   O chat (mod_03_agente.js) e a sala (mod_06_ia.js) falam pela voz do navegador (speechSynthesis). O navegador do
   Meta Quest não tem essa voz: a leitura não saía. Este módulo põe no lugar um speechSynthesis com o mesmo uso, que:
   - usa a voz em português do aparelho, quando ela existe (celular e computador);
   - no Quest, ou se a voz do aparelho não começar, usa a voz do próprio jogo (pasta voz/, eSpeak-NG):
     funciona sem internet depois de aberta e não gasta cota da IA.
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
        if (trab) return trab; trab = new Worker("voz/trabalhador.js?v=2412261322", { type: "module" });
        trab.onmessage = ({ data: d }) => { if (d.falhou) return cair(d.falhou); const p = pedidos.get(d.id); if (!p) return; pedidos.delete(d.id); if (d.erro) p.no(new Error(d.erro)); else p.ok(d); };
        trab.onerror = e => cair(e.message || "não carregou"); return trab;
    }
    /* sem emojis e sinais que não se leem; troca caractere por espaço para as posições das palavras continuarem certas */
    const limpar = t => String(t).replace(/\p{Extended_Pictographic}|[\u200d\ufe0f<>|{}\[\]\\^~]/gu, c => " ".repeat(c.length));
    const sintetizar = u => new Promise((ok, no) => { const id = ++nPed; pedidos.set(id, { ok, no }); try { ligar().postMessage({ id, texto: limpar(u.text), voz: VOZ, ritmo: Math.max(80, Math.min(440, Math.round(RITMO * (u.rate || 1)))), tom: TOM }); } catch (e) { pedidos.delete(id); no(e); } });

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: O MESMO USO DA VOZ DO NAVEGADOR       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    class Fala extends EventTarget {
        constructor(t) { super(); this.text = t === undefined ? "" : String(t); this.lang = "pt-BR"; this.rate = 1; this.pitch = 1; this.volume = 1; this.voice = null; this.onstart = this.onend = this.onerror = this.onboundary = this.onpause = this.onresume = this.onmark = null; }
    }
    function avisar(u, tipo, mais) { const e = Object.assign(new Event(tipo), { utterance: u, charIndex: 0, elapsedTime: 0 }, mais); if (typeof u["on" + tipo] === "function") try { u["on" + tipo](e); } catch (x) { console.error(x); } u.dispatchEvent(e); }
    let fila = [], agora = null, avisou = false;
    function terminar(x, tipo, mais) { if (x.fim) return; x.fim = true; clearTimeout(x.vigia); clearInterval(x.rel); if (x.fonte) { x.fonte.onended = null; try { x.fonte.stop(); } catch (e) { } } if (agora === x) agora = null; avisar(x.u, tipo, mais); proxima(); }
    function proxima() { if (agora || !fila.length) return; const x = agora = { u: fila.shift(), fim: false }; if (temNativa()) peloAparelho(x); else peloJogo(x); }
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
    if (nat) try { nat.getVoices(); } catch (e) { }   /* alguns navegadores só preparam a lista depois do primeiro pedido */
    if (nativaRuim) addEventListener("load", () => { try { ligar(); } catch (e) { console.warn(e); } });   /* já deixa a voz do jogo pronta */
})();
