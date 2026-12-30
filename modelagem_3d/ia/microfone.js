/* =====================================================================
   modelagem_3d — ia/microfone.js
   O botão de falar, ao lado do enviar. Um toque começa a ouvir; quando a pessoa para de falar, o texto vai sozinho. Outro toque termina antes.
   Celular e PC: o navegador escreve enquanto a pessoa fala. Onde ele não sabe fazer isso (o do Quest, por exemplo), grava, para no silêncio e pede o texto a uma conexão Groq, OpenAI ou Gemini.
     MIC.botao   o html do botão · MIC.ligar(botao, campo, { ocupada, conexoes, chamar, wav, calar, enviar }) · MIC.parar(usar)
   ===================================================================== */
import { mostrarAlerta } from "modelagem/ia/banco";
const Reconhece = window.SpeechRecognition || window.webkitSpeechRecognition, ESCREVE = { groq: ["https://api.groq.com/openai/v1/audio/transcriptions", "whisper-large-v3-turbo"], openai: ["https://api.openai.com/v1/audio/transcriptions", "gpt-4o-mini-transcribe"] };
const noVR = () => document.body.classList.contains("no-vr"), NEGADO = () => noVR() ? "O microfone não foi permitido. Saia do VR, toque no microfone uma vez para permitir e volte." : "O microfone não foi permitido. Toque no cadeado ao lado do endereço da página e libere o microfone.";
let sabe = !!Reconhece && !/OculusBrowser|Quest/i.test(navigator.userAgent), bt, campo, d, fim = null, dica = "";
function estado(e) { bt.dataset.estado = e; document.dispatchEvent(new CustomEvent("modelagem:mic", { detail: e })); bt.setAttribute("aria-pressed", e === "ouvindo"); bt.setAttribute("aria-label", e === "ouvindo" ? "Parar e enviar" : "Falar"); if (!dica) dica = campo.placeholder; campo.placeholder = e === "ouvindo" ? "Pode falar…" : e === "escrevendo" ? "Escrevendo o que você falou…" : dica; if (e !== "ouvindo") bt.style.removeProperty("--voz"); }
const por = t => { campo.value = t; campo.dispatchEvent(new Event("input")); campo.scrollTop = campo.scrollHeight; }, junta = (a, b) => (a.trim() + " " + b.trim()).trim();

/* o navegador escreve */
function escutar() {
    const r = new Reconhece(), antes = campo.value; let dito = "", usar = true, erro = ""; r.lang = "pt-BR"; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1; fim = u => { usar = u; fim = null; try { u ? r.stop() : r.abort(); } catch (e) { } if (!u) estado("parado"); };
    r.onresult = e => { if (!usar) return; dito = Array.from(e.results, x => x[0].transcript.trim()).join(" "); por(junta(antes, dito)); };
    r.onerror = e => { erro = e.error; };
    r.onend = () => { const meu = fim; fim = null; if (!usar) return; estado("parado"); if (dito.trim()) return d.enviar(); if (/service-not-allowed|network|language|audio-capture/.test(erro)) { sabe = false; return gravar(); } if (erro === "not-allowed") mostrarAlerta(NEGADO(), "erro"); else if (meu) mostrarAlerta("Não ouvi nada. Toque no microfone e fale perto do aparelho.", "erro"); };
    try { r.start(); estado("ouvindo"); } catch (e) { fim = null; sabe = false; gravar(); }
}

/* grava e pede o texto a uma IA */
const quem = () => { const l = d.conexoes(); return l.find(c => c.provedor === "groq") || l.find(c => c.provedor === "openai") || l.find(c => c.provedor === "gemini"); };
async function gravar() {
    const c = quem(), AC = window.AudioContext || window.webkitAudioContext; if (!c) return mostrarAlerta("Para falar neste aparelho, ligue uma conexão Gemini, Groq ou OpenAI em Configurações.", "erro"); if (!AC || !navigator.mediaDevices) return mostrarAlerta("Este navegador não deixa usar o microfone.", "erro");
    let ctx, st, saiu = false; estado("ouvindo"); fim = u => { saiu = true; fim = null; estado("parado"); }; try { ctx = new AC(); st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); if (ctx.state === "suspended") await ctx.resume(); } catch (e) { if (ctx) ctx.close().catch(() => { }); fim = null; estado("parado"); return mostrarAlerta(NEGADO(), "erro"); } if (saiu) { st.getTracks().forEach(t => t.stop()); ctx.close().catch(() => { }); return; }
    const wav = await new Promise(ok => {
        const fonte = ctx.createMediaStreamSource(st), p = ctx.createScriptProcessor(2048, 1, 1), l = []; let n = 0, piso = .01, falou = 0, quieto = 0, seg = 0; const acaba = u => { if (!fim) return; fim = null; clearTimeout(lim); p.onaudioprocess = null; fonte.disconnect(); p.disconnect(); st.getTracks().forEach(t => t.stop()); const taxa = ctx.sampleRate; ctx.close().catch(() => { }); if (!u || falou < .25) return ok(u ? "" : null); const a = new Float32Array(n); let i = 0; for (const x of l) { a.set(x, i); i += x.length; } ok(d.wav(a, taxa)); }, lim = setTimeout(() => acaba(true), 42000); fim = acaba;
        p.onaudioprocess = e => { const x = e.inputBuffer.getChannelData(0), dt = x.length / ctx.sampleRate; let s = 0; for (const v of x) s += v * v; const r = Math.sqrt(s / x.length); l.push(new Float32Array(x)); n += x.length; seg += dt; if (seg < .3) piso = Math.max(.004, Math.min(.03, r)); if (r > Math.max(.012, piso * 2.2)) { falou += dt; quieto = 0; } else quieto += dt; bt.style.setProperty("--voz", Math.min(1, r * 9).toFixed(2)); if (falou > .25 && quieto > 1.6 || falou <= .25 && seg > 8 || seg > 40) acaba(true); }; fonte.connect(p); p.connect(ctx.destination);
    });
    if (wav === null) return estado("parado"); if (!wav) { estado("parado"); return mostrarAlerta("Não ouvi nada. Toque no microfone e fale perto do aparelho.", "erro"); }
    estado("escrevendo"); let usar = true; fim = u => { usar = u; fim = null; estado("parado"); }; try { const t = String(await transcrever(c, wav) || "").trim(); if (!usar) return; fim = null; estado("parado"); if (!t || t === "Sem resposta textual.") return mostrarAlerta("Não entendi o que foi dito. Tente de novo.", "erro"); por(junta(campo.value, t)); d.enviar(); } catch (e) { if (!usar) return; fim = null; estado("parado"); mostrarAlerta("Não deu para escrever a sua fala: " + (e.message || e), "erro"); }
}
async function transcrever(c, wav) {
    const w = ESCREVE[c.provedor]; if (!w) return d.chamar(c, wav); const f = new FormData(); f.append("file", new Blob([wav], { type: "audio/wav" }), "fala.wav"); f.append("model", w[1]); f.append("language", "pt"); const a = new AbortController(), t = setTimeout(() => a.abort(), 45000);
    try { const r = await fetch(w[0], { method: "POST", headers: { Authorization: "Bearer " + c.apiKey }, body: f, signal: a.signal, referrerPolicy: "no-referrer" }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error("HTTP " + r.status + ": " + (j.error && j.error.message || r.statusText)); return j.text; } catch (e) { throw e.name === "AbortError" ? new Error("a IA demorou demais.") : e; } finally { clearTimeout(t); }
}
export const MIC = {
    botao: '<button id="ia-chat-mic" type="button" class="iac-ic iac-mic" title="Falar" aria-label="Falar" aria-pressed="false" data-estado="parado"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.5 11a6.500 6.500 0 0 0 13 0M12 17.500V21M8.500 21h7"/></svg></button>',
    ligar(b, c, o) { bt = b; campo = c; d = o; dica = ""; bt.onclick = () => { if (fim) return fim(bt.dataset.estado === "ouvindo"); if (d.ocupada()) return mostrarAlerta("Espere a resposta terminar para falar de novo.", "erro"); d.calar(); sabe && !noVR() ? escutar() : gravar(); }; },
    parar(usar) { if (fim) fim(!!usar); }
};
