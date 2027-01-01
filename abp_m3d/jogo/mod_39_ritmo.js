/* =====================================================================
   salamagia — mod_39_ritmo.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Ritmo Mágico: cristais saem do arco no ritmo da música.
   - No VR: uma espada de energia em cada mão. O cristal azul é da mão esquerda e o rosa é da direita: corte com um golpe de verdade.
   - No celular ou no computador: quatro trilhas. Toque na coluna quando o cristal chegar ao anel (teclas D F J K).
   - Pontos: a música inteira perfeita vale 10.000 em qualquer nível, para dar para comparar quem joga em níveis diferentes.
   - Músicas do jogo: compostas e tocadas pelo próprio código (BLOCO 1). Música nova: linha em MUSICAS.
   - Músicas da pessoa: arquivos do aparelho, guardados só nele (banco "blocoaberto_ritmo"); os cristais saem das batidas que o jogo acha (batidas).
   - Amigos (mod_21, mensagens t: "ri"): "abre" { m, s, vr } música m começa em s segundos · "entra" { vr } · "estou" { vr } · "ja" começar logo · "pts" { p, c } · "sai".
     Só com as músicas do jogo. Cada um escolhe o próprio nível, e cada aparelho conta os próprios pontos.
   Uso: JM.neon.usar()   .jogando   .sair()   .texto()   .doAmigo(id, m)   .saiu(id)      (JM.ritmo é outra coisa: a velocidade de andar)
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, T } = JM, { PI, min, max, abs, hypot, sin, cos, add, sub, mul, dot, len, norm, mix3, clamp, qAxis, qMul, qFromTo, trs, X, Y, Z, Q0 } = M, gid = i => document.getElementById(i);

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: MÚSICAS DO JOGO                        */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* tom = nota grave (MIDI); esc = escala; prog = grau do acorde de cada compasso; forma = uma letra a cada 4 compassos:
       i abertura · v verso · r refrão · p pausa · f final.   sem = número que decide a melodia */
    const MENOR = [0, 2, 3, 5, 7, 8, 10], DORICA = [0, 2, 3, 5, 7, 9, 10], FRIGIA = [0, 1, 3, 5, 7, 8, 10], TAXA = 32000, INICIO = .35;
    const MUSICAS = [
        { id: "chuva", nome: "Chuva Encantada", dica: "calma", bpm: 96, tom: 45, esc: MENOR, prog: [0, 5, 2, 6], forma: "ivrvrf", sem: 11 },
        { id: "orbita", nome: "Corrida Orbital", dica: "animada", bpm: 122, tom: 40, esc: DORICA, prog: [0, 3, 6, 4], forma: "ivrpvrrf", sem: 29 },
        { id: "plasma", nome: "Núcleo de Plasma", dica: "acelerada", bpm: 142, tom: 43, esc: FRIGIA, prog: [0, 0, 5, 1], forma: "ivvrpvrrf", sem: 53 }
    ];
    const sorteio = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, hz = m => 440 * 2 ** ((m - 69) / 12);
    /* a partitura: [{ t: segundos, k: instrumento, n: nota, d: duração, p: peso para virar cristal }] */
    function partitura(m) {
        const r = sorteio(m.sem), s16 = 60 / m.bpm / 4, ev = [], grau = (g, o) => m.tom + 12 * (o + Math.floor(g / 7)) + m.esc[(g % 7 + 7) % 7], poe = (c, k, n, d, p) => ev.push({ t: INICIO + c * s16, c, k, n, d: d * s16, p: p || 0 });
        const RIT = [[0, 3, 6, 8, 11, 14], [0, 4, 6, 8, 12, 14], [0, 2, 6, 8, 10, 14], [0, 3, 6, 10, 12], [0, 4, 7, 8, 12]], frase = () => { let g = [0, 2, 4][r() * 3 | 0]; return RIT[r() * RIT.length | 0].map(c => { g = clamp(g + [-2, -1, 1, 1, 2, -1][r() * 6 | 0], -1, 7); return [c, g]; }); }, A = frase(), B = frase(), C = frase(), arp = [0, 2, 4, 7, 4, 2, 4, 2].map(g => g + (r() < .2 ? 2 : 0));
        [...m.forma].forEach((f, q) => {
            for (let b = 0; b < 4; b++) {
                const c0 = (q * 4 + b) * 16, g = m.prog[b], cheio = f === "v" || f === "r", ult = b === 3; if (f === "f" && b > 0) { if (b === 1) break; }
                for (const k of [0, 2, 4]) poe(c0, "pad", grau(g + k, 2), f === "f" ? 26 : 15.5); if (b === 0 && f !== "i") poe(c0, "prato", 0, 8, 3);
                if (f === "f") { poe(c0, "bumbo", 0, 1, 3); poe(c0, "baixo", grau(g, 1), 12); poe(c0, "voz", grau(g + 4, 3), 14, 3); continue; }
                for (let c = 0; c < 16; c++) {
                    if (cheio) { if (c % 4 === 0 || f === "r" && ult && c === 14) poe(c0 + c, "bumbo", 0, 1, c % 8 === 0 ? 2 : 1); if (c % 8 === 4 || ult && f === "r" && (c === 13 || c === 15)) poe(c0 + c, "caixa", 0, 1, 2); if (c % 4 === 2 || f === "r" && c % 2 === 0) poe(c0 + c, "chimbal", c % 4 === 2 ? 1 : 0, 1); if (c % 4 !== 0 && c % 2 === 0 || c % 8 === 7) poe(c0 + c, "baixo", grau(g, 1) + (c % 8 === 6 ? 12 : 0), 1.7); }
                    else if (f === "i" && b > 1 && c % 4 === 0) poe(c0 + c, "bumbo", 0, 1, 2); else if (f === "p" && ult && c >= 8 && c % 2 === 0) poe(c0 + c, "caixa", 0, 1, c % 4 === 0 ? 2 : 1);
                    if (f !== "p" && c % 2 === 0) poe(c0 + c, "arpejo", grau(g + arp[c / 2], 3), 1.6, f === "r" ? 0 : c % 4 === 0 ? 1.5 : .5);
                }
                if (f === "r" || f === "p") for (const [c, k] of [A, B, A, C][b]) if (f === "r" || c % 4 === 0) poe(c0 + c, "voz", grau(g + k, f === "r" ? 4 : 3), f === "r" ? 2.6 : 5, 3);
            }
        });
        return { ev, s16, dur: INICIO + (m.forma.length - 1) * 64 * s16 + 32 * s16 };
    }
    /* toca a partitura num estúdio que não faz som e devolve a gravação pronta */
    async function gravar(m) {
        const P = partitura(m), A = window.OfflineAudioContext || window.webkitOfflineAudioContext, a = new A(1, Math.ceil((P.dur + .6) * TAXA), TAXA), no = (t, o) => { const n = a["create" + t](); for (const k in o) if (n[k] instanceof AudioParam) n[k].value = o[k]; else n[k] = o[k]; return n; };
        const fim = no("DynamicsCompressor", { threshold: -16, ratio: 5, attack: .004, release: .16 }), bomba = no("Gain", { gain: 1 }), eco = no("Delay", { delayTime: P.s16 * 3 }), volta = no("Gain", { gain: .34 }), ecoV = no("Gain", { gain: .3 }), saida = no("Gain", { gain: .82 }); bomba.connect(fim); eco.connect(volta).connect(eco); eco.connect(ecoV).connect(fim); fim.connect(saida).connect(a.destination);
        const chiado = a.createBuffer(1, TAXA, TAXA), cd = chiado.getChannelData(0), r = sorteio(77); for (let i = 0; i < TAXA; i++) cd[i] = r() * 2 - 1;
        const env = (t, v, at, d, para) => { const g = a.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + max(at + .02, d)); g.connect(para); return g; }, osc = (t, tipo, f, d, para, det) => { const o = no("Oscillator", { type: tipo, frequency: f, detune: det || 0 }); o.connect(para); o.start(t); o.stop(t + d + .03); return o; }, ruido = (t, d, tipo, f, q, para) => { const s = no("BufferSource", { buffer: chiado }), l = no("BiquadFilter", { type: tipo, frequency: f, Q: q }); s.connect(l).connect(para); s.start(t, (t * 7.3) % .5, d + .03); };
        for (const e of P.ev) {
            const t = e.t, d = e.d, f = hz(e.n);
            if (e.k === "bumbo") { const g = env(t, .95, .002, .3, fim), o = osc(t, "sine", 150, .3, g); o.frequency.setValueAtTime(155, t); o.frequency.exponentialRampToValueAtTime(43, t + .13); bomba.gain.setValueAtTime(.35, t); bomba.gain.linearRampToValueAtTime(1, t + min(.24, P.s16 * 3)); }
            else if (e.k === "caixa") { ruido(t, .19, "bandpass", 1900, .7, env(t, .5, .001, .19, fim)); osc(t, "triangle", 196, .1, env(t, .3, .001, .1, fim)); }
            else if (e.k === "chimbal") ruido(t, .05, "highpass", 7600, .6, env(t, e.n ? .17 : .08, .001, e.n ? .07 : .035, fim)); else if (e.k === "prato") ruido(t, 1.3, "highpass", 5200, .4, env(t, .2, .002, 1.3, fim));
            else if (e.k === "baixo") { const l = no("BiquadFilter", { type: "lowpass", Q: 7 }); l.frequency.setValueAtTime(1100, t); l.frequency.exponentialRampToValueAtTime(190, t + d); l.connect(env(t, .34, .004, d, bomba)); osc(t, "sawtooth", f, d, l); osc(t, "square", f / 2, d, l); }
            else if (e.k === "pad") { const l = no("BiquadFilter", { type: "lowpass", frequency: 950, Q: .6 }), g = a.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.055, t + min(.4, d * .3)); g.gain.setValueAtTime(.055, t + d * .8); g.gain.linearRampToValueAtTime(.0001, t + d); l.connect(g).connect(bomba); for (const x of [-9, 8]) osc(t, "sawtooth", f, d, l, x); }
            else if (e.k === "arpejo") { const l = no("BiquadFilter", { type: "lowpass", frequency: 2300, Q: 2 }), g = env(t, .1, .003, d, bomba); l.connect(g); g.connect(eco); osc(t, "square", f, d, l); }
            else if (e.k === "voz") { const l = no("BiquadFilter", { type: "lowpass", frequency: 3400, Q: 1 }), g = env(t, .2, .008, d * 1.15, fim); l.connect(g); g.connect(eco); osc(t, "sawtooth", f, d * 1.15, l, 5); osc(t, "square", f, d * 1.15, l, -6); }
        }
        return { som: await a.startRendering(), P };
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: CRISTAIS (o que cortar, e quando)      */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* vao = menor tempo entre cristais; par = chance de dois juntos num momento forte; chega = segundos do portal até a pessoa */
    const NIVEIS = { facil: { nome: "Fácil", vao: .56, peso: 2, passo: 4, par: 0, chega: 1.9 }, medio: { nome: "Médio", vao: .3, peso: 1.5, passo: 2, par: .3, chega: 1.6 }, dificil: { nome: "Difícil", vao: .17, peso: 1, passo: 1, par: .55, chega: 1.3 } };
    /* momentos = [{ t, p: força, n: altura do som }] em ordem -> [{ t, f: trilha 0..3 (0 e 1 = mão esquerda), a: alto }] */
    function cristais(momentos, N, sem) {
        const r = sorteio(sem), l = []; let ult = -9, mao = 0, na = null; for (const m of momentos) {
            if (m.t - ult < N.vao - .01 || m.t < 2) continue; ult = m.t; mao = r() < .82 ? 1 - mao : mao; const sobe = na === null || m.n >= na; na = m.n; const fora = r() < .45 ? 1 : 0, f = m => m ? 2 + fora : 1 - fora;
            if (m.p >= 3 && r() < N.par) { const a = sobe ? 1 : 0; l.push({ t: m.t, f: 1 - fora, a }, { t: m.t, f: 2 + fora, a }); } else l.push({ t: m.t, f: f(mao), a: sobe ? 1 : 0 });
        } return l;
    }
    function daPartitura(P, N, sem) { const c = new Map(); for (const e of P.ev) { if (!e.p || e.c % N.passo) continue; const o = c.get(e.c) || { t: e.t, p: 0, n: 0 }; o.p += e.p; if (e.n) o.n = e.n; c.set(e.c, o); } return cristais([...c.values()].filter(o => o.p >= N.peso).sort((a, b) => a.t - b.t), N, sem); }
    /* acha as batidas de uma gravação: onde a força do som sobe de repente. Vai por partes, para não travar a tela */
    async function batidas(som, avisar) {
        const d = som.getChannelData(0), e2 = som.numberOfChannels > 1 ? som.getChannelData(1) : d, sr = som.sampleRate, W = Math.round(sr * .0116), n = Math.floor(d.length / W), G = new Float32Array(n), Ag = new Float32Array(n); let b = 0, ant = 0;
        for (let i = 0; i < n; i++) { let g = 0, h = 0; for (let j = i * W, f = j + W; j < f; j += 2) { const x = (d[j] + e2[j]) * .5; b += (x - b) * .035; g += b * b; const y = x - ant; ant = x; h += y * y; } G[i] = Math.log1p(900 * g / W); Ag[i] = Math.log1p(900 * h / W); if (i % 4000 === 3999) { avisar(i / n); await new Promise(ok => setTimeout(ok, 0)); } }
        const F = new Float32Array(n); for (let i = 3; i < n; i++) F[i] = max(0, G[i] - (G[i - 2] + G[i - 3]) / 2) * 1.5 + max(0, Ag[i] - (Ag[i - 2] + Ag[i - 3]) / 2); const l = [], R = 55; let soma = 0; for (let i = 0; i < min(R, n); i++) soma += F[i]; let maior = 0; for (const x of F) if (x > maior) maior = x;
        for (let i = 0; i < n; i++) { if (i + R < n) soma += F[i + R]; if (i - R - 1 >= 0) soma -= F[i - R - 1]; const med = soma / (min(n - 1, i + R) - max(0, i - R) + 1), x = F[i]; if (x < med * 1.7 + maior * .03) continue; let topo = true; for (let j = -5; j < 6; j++) if (j && F[i + j] > x) { topo = false; break; } if (topo && (!l.length || i * W / sr - l[l.length - 1].t > .09)) l.push({ t: i * W / sr, f: x, n: Ag[i] / (G[i] + Ag[i] + .001) }); }
        const forcas = l.map(o => o.f).sort((a, b) => b - a), a = forcas[Math.floor(l.length * .22)] || 0, m = forcas[Math.floor(l.length * .6)] || 0; return l.map(o => [Math.round(o.t * 1000) / 1000, o.f >= a ? 3 : o.f >= m ? 2 : 1, Math.round(o.n * 100)]);
    }
    /* no fácil, uma batida fraca só entra quando não há outra melhor por perto */
    function dasBatidas(l, N, sem) { const o = l.map(([t, p, n]) => ({ t, p, n })), bons = []; for (const m of o) { const u = bons[bons.length - 1]; if (u && m.t - u.t < N.vao) { if (m.p > u.p) bons[bons.length - 1] = m; } else if (m.p >= (N.passo === 4 ? 2 : 1)) bons.push(m); } return cristais(bons, N, sem); }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: MÚSICAS DA PESSOA (só neste aparelho)  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let banco = null, minhas = []; const LIMITE = 30, MINUTOS = 7;
    const abrirBd = () => banco || (banco = new Promise((ok, no) => { const q = indexedDB.open("blocoaberto_ritmo", 1); q.onupgradeneeded = () => q.result.createObjectStore("musicas", { keyPath: "id" }); q.onsuccess = () => ok(q.result); q.onerror = () => { banco = null; no(q.error); }; }));
    async function bd(modo, fn) { const d = await abrirBd(); return new Promise((ok, no) => { const tx = d.transaction("musicas", modo), q = fn(tx.objectStore("musicas")); tx.oncomplete = () => ok(q && q.result); tx.onerror = tx.onabort = () => no(tx.error || new Error("Falha ao gravar.")); }); }
    async function lerMinhas() { try { minhas = (await bd("readonly", s => s.getAll())).filter(m => m && m.id && Array.isArray(m.b)).sort((a, b) => b.em - a.em).map(({ id, nome, dur, b }) => ({ id, nome, dur, b, minha: true })); } catch (e) { console.warn("ritmo:", e); minhas = []; } }
    const decodificar = async f => { const A = window.OfflineAudioContext || window.webkitOfflineAudioContext; return new A(2, 1, TAXA).decodeAudioData(await f.arrayBuffer()); };
    let trabalhando = false;
    async function acrescentar(fs) {
        if (trabalhando) return; trabalhando = true; for (const f of fs) try {
            if (minhas.length >= LIMITE) throw new Error("Cabem " + LIMITE + " músicas. Apague uma para pôr outra."); if (f.size > 40 * 1048576) throw new Error("O arquivo passa de 40 MB."); dizer("Abrindo " + f.name + "…"); let som; try { som = await decodificar(f); } catch (e) { throw new Error("Não consegui ler este arquivo. Use MP3, M4A, OGG ou WAV."); }
            if (som.duration > MINUTOS * 60) throw new Error("A música passa de " + MINUTOS + " minutos."); if (som.duration < 15) throw new Error("A música é curta demais (menos de 15 segundos)."); const b = await batidas(som, k => dizer("Procurando as batidas… " + Math.round(k * 100) + "%")); if (b.length < 15) throw new Error("Quase não achei batidas nesta música.");
            const id = "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), nome = f.name.replace(/\.[^.]+$/, "").slice(0, 60) || "Minha música"; await bd("readwrite", s => s.put({ id, nome, dur: som.duration, b, som: f.slice(0, f.size, f.type), em: Date.now() })); await lerMinhas(); escolhida = id; dizer("“" + nome + "” está pronta para jogar.");
        } catch (e) { dizer("⚠️ " + f.name + ": " + (e.name === "QuotaExceededError" ? "não há espaço livre no aparelho." : e.message)); } trabalhando = false; listar();
    }
    async function apagar(m) { if (!await JM.tela.perguntar({ texto: "Tirar “" + m.nome + "” do jogo?\n\nO arquivo original no aparelho não é apagado.", ok: "Tirar" })) return; await bd("readwrite", s => s.delete(m.id)); if (escolhida === m.id) escolhida = "chuva"; gravadas.delete(m.id); await lerMinhas(); listar(); }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: A PARTIDA                              */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* fase: "fora", "prepara" (gravando a música), "espera" (contagem), "toca", "fim". t0 = quando a música começa (performance.now) */
    const PX = JM.PISTAS_RITMO, Z0 = 5.4, ZP = 10.8, CEDO = .17, CEDO_VR = .22, agora = () => performance.now();
    let fase = "fora", noVR = false, pista = 0, escolhida = "chuva", mus = null, notas = [], t0 = 0, dur = 0, fonte = null, volume = null, pontos = 0, seguidas = 0, melhor = 0, certas = 0, perfeitas = 0, prox = 0, olho = null, sou = false, convite = null, altura = 1.6, vez = 0, tPts = 0, contou = -1, novoRecorde = false;
    const outros = new Map(), gravadas = new Map(), dentro = () => fase !== "fora", manda = (m, id) => { if (JM.amigos.quantos) JM.amigos.enviar(Object.assign({ t: "ri" }, m), id); }, diz = t => JM.aviso(t), todas = () => [...MUSICAS, ...minhas], acha = id => todas().find(m => m.id === id), N = () => NIVEIS[JM.opcoes.nivelRitmo];
    /* a mesma gravação já pronta, em musicas/, para não gastar segundos do aparelho. Mudou a partitura ou os instrumentos? Refazer os arquivos. Sem eles (sem internet, por exemplo), o jogo grava na hora */
    async function pronta(m) { try { const q = await fetch("jogo/musicas/" + m.id + ".mp3"); if (!q.ok) return null; const som = await decodificar(await q.blob()), P = partitura(m); return abs(som.duration - P.dur - .6) < .3 ? { som, P } : null; } catch (e) { return null; } }
    /* a gravação fica na memória só para as duas últimas músicas */
    async function preparar(m) {
        if (!gravadas.has(m.id)) { let g; if (m.minha) { const o = await bd("readonly", s => s.get(m.id)); if (!o) throw new Error("não achei o arquivo desta música."); g = { som: await decodificar(o.som) }; } else g = await pronta(m) || await gravar(m); gravadas.set(m.id, g); while (gravadas.size > 2) gravadas.delete(gravadas.keys().next().value); }
        return gravadas.get(m.id);
    }
    function entrar(p) {
        pista = p; olho = null; noVR = !!JM.emVR; vr.centro[0] = PX[p]; if (noVR) { JM.tela.aba("ritmo"); JM.vr.entrar(vr, [PX[p], Z0], PI); return; } JM.preso = true; JM.camera = camera; document.body.classList.add("bolando", "ritmando"); JM.cam.fixa = null; JM.cam.p = [PX[p], JM.cam.p[1], Z0 - .2]; JM.cam.yaw = PI; JM.cam.pit = 0; JM.tela.esconder(true);
    }
    /* s = segundos até a música começar; p = pista (0 ou 1) */
    async function comecar(m, s, p) {
        const minha = ++vez; pararSom(); mus = m; pontos = seguidas = melhor = certas = perfeitas = prox = 0; notas = []; contou = -1; novoRecorde = false; fase = "prepara"; t0 = agora() + s * 1000; entrar(p); mostrar(); const a = JM.ia.som();
        try { await new Promise(ok => setTimeout(ok, 60)); const g = await preparar(m); if (minha !== vez || !dentro()) return; dur = g.som.duration; const sem = m.sem || 7; notas = (g.P ? daPartitura(g.P, N(), sem) : dasBatidas(m.b, N(), sem)).filter(n => n.t < dur - .3); if (!notas.length) throw new Error("não achei batidas nesta música."); altura = JM.emVR && JM.cabeca ? JM.cabeca.p[1] : 1.6;
            if (!outros.size && (m.minha || !JM.amigos.quantos)) t0 = max(t0, agora() + 2600); tocar(a, g.som); fase = agora() < t0 ? "espera" : "toca"; mostrar(); if (!outros.size) diz(noVR ? "Azul: mão esquerda. Rosa: mão direita." : "Toque na coluna quando o cristal chegar ao anel.");
        } catch (e) { if (minha !== vez) return; console.warn(e); sair(); diz("⚠️ Ritmo Mágico: " + e.message); }
    }
    function tocar(a, som) { if (!a) return; fonte = a.createBufferSource(); volume = a.createGain(); volume.gain.value = .85; fonte.buffer = som; fonte.connect(volume).connect(a.destination); const f = (t0 - agora()) / 1000; if (f >= 0) fonte.start(a.currentTime + f); else fonte.start(a.currentTime, -f); }
    function pararSom() { if (fonte) { try { fonte.stop(); } catch (e) { } fonte.disconnect(); fonte = null; } }
    /* ponto da música que a pessoa está OUVINDO: desconta o atraso do som do aparelho e o ajuste dela */
    function ponto() { const a = JM.ia.som(), at = a ? min(.35, a.outputLatency || a.baseLatency || 0) : 0; return (agora() - t0) / 1000 - at - JM.opcoes.atrasoRitmo / 1000; }
    function usar() {
        if (dentro() && fase !== "fim") return; if (convite && convite.ate > agora() + 400) { const c = convite; JM.ia.som(); outros.clear(); outros.set(c.id, novoAmigo(c.id, c.vr)); sou = false; manda({ a: "entra", vr: !!JM.emVR }); comecar(acha(c.m), (c.ate - agora()) / 1000, 1); return diz("Você entrou: " + acha(c.m).nome + ". Prepare-se!"); }
        listar(); JM.tela.jogo("ritmo");
    }
    function jogar() {
        const m = acha(escolhida) || MUSICAS[0]; if (dentro() && fase !== "fim") return; if (convite && convite.ate > agora() + 400) return usar(); JM.ia.som(); if (JM.cinema.aberto) JM.cinema.fechar(); outros.clear(); sou = true; const n = JM.amigos.quantos; if (n && !m.minha) { manda({ a: "abre", m: m.id, s: 12, vr: !!JM.emVR }); comecar(m, 12, 0); return diz("Esperando os amigos entrarem. Toque em “Começar já” se não quiser esperar."); }
        comecar(m, 3, 0); if (n) diz("As suas músicas tocam só no seu aparelho. Para jogar juntos, escolha uma do jogo.");
    }
    function comecarJa() { if (fase !== "espera" || !sou) return; const t = agora() + 3400; if (t0 <= t) return; t0 = t; manda({ a: "ja" }); pararSom(); tocar(JM.ia.som(), gravadas.get(mus.id).som); mostrar(); }
    function acertou(n, q) {   /* q = 1 perfeito, .75 bom, .45 quase */
        n.foi = 1; certas++; seguidas++; melhor = max(melhor, seguidas); if (q > .9) perfeitas++; pontos += q; julgou = [q > .9 ? "Perfeito!" : q > .6 ? "Bom" : "Quase", q, agora()]; if (seguidas % 25 === 0) diz(seguidas + " seguidos!");
    }
    function errou(n) { n.foi = -1; seguidas = 0; julgou = ["Perdeu", 0, agora()]; }
    const total = () => notas.length ? Math.round(pontos / notas.length * 10000) : 0; let julgou = null;
    function acabou() {
        fase = "fim"; manda({ a: "pts", p: total(), c: melhor }); const p = total(), l = [{ n: "Você", eu: true, p }, ...[...outros.values()]].sort((a, b) => b.p - a.p), pc = Math.round(certas / notas.length * 100); novoRecorde = p > JM.opcoes.recordeRitmo; if (novoRecorde) JM.opcao("recordeRitmo", p);
        diz((l.length > 1 ? l[0].p === l[1].p ? "Empate! " : l[0].eu ? "Você venceu! " : l[0].n + " venceu! " : "") + "Você fez " + numero(p) + " pontos, acertou " + pc + "% e chegou a " + melhor + " seguidos." + (novoRecorde ? " É o seu recorde!" : "")); mostrar(); listar();
    }
    const numero = n => String(n).replace(/\B(?=(\d{3})+$)/g, ".");
    function sair() { if (!dentro()) return; vez++; manda({ a: "sai" }); fase = "fora"; pararSom(); outros.clear(); sou = false; notas = []; JM.vr.sair(vr); if (!noVR) { JM.preso = false; JM.camera = null; JM.cam.p = [PX[pista], JM.cam.p[1], Z0 - .2]; } noVR = false; laminas = []; olho = null; document.body.classList.remove("bolando", "ritmando"); mostrar(); listar(); }
    /* ---- amigos: tudo conferido ---- */
    const novoAmigo = (id, v) => ({ n: JM.amigos.nomeDe(id), p: 0, c: 0, vr: !!v }), poe = (id, v) => { if (!outros.has(id)) outros.set(id, novoAmigo(id, v)); mostrar(); };
    function doAmigo(id, m) {
        if (m.a === "abre") { const q = MUSICAS.find(x => x.id === m.m); if (!q) return; const s = clamp(+m.s || 0, 1, 20); convite = { id, m: q.id, vr: !!m.vr, ate: agora() + s * 1000 }; if (!dentro() || fase === "fim") diz("🎵 " + JM.amigos.nomeDe(id) + " vai jogar Ritmo Mágico. Chegue nas pistas e entre!"); }
        else if (m.a === "ja") { if (convite && convite.id === id) convite.ate = min(convite.ate, agora() + 3400); if ((fase === "espera" || fase === "prepara") && !sou && outros.has(id)) { const t = agora() + 3400; if (t < t0) { t0 = t; if (fase === "espera") { pararSom(); tocar(JM.ia.som(), gravadas.get(mus.id).som); } mostrar(); } } }
        else if (m.a === "entra") { if (dentro() && fase !== "fim" && !mus.minha) { poe(id, m.vr); manda({ a: "estou", vr: noVR }, id); if (sou) diz(JM.amigos.nomeDe(id) + " entrou."); } } else if (m.a === "estou") { if (dentro() && fase !== "fim") poe(id, m.vr); }
        else if (m.a === "pts") { const o = outros.get(id); if (o && Number.isInteger(m.p) && m.p >= o.p && m.p <= 10000) { o.p = m.p; o.c = Number.isInteger(m.c) && m.c >= 0 && m.c < 9999 ? m.c : 0; mostrar(); } } else if (m.a === "sai") saiu(id);
    }
    function saiu(id) { if (id === null) { outros.clear(); convite = null; } else { if (convite && convite.id === id) convite = null; if (outros.delete(id) && dentro() && fase !== "fim") diz(JM.amigos.nomeDe(id) + " saiu do Ritmo Mágico."); } mostrar(); }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: DESENHO, CORTE E TOQUE                 */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const COR = [0x3f8fd0, 0xc8568c], FORA = trs([0, -20, 0]), LARG = { vr: [.56, .22, -.22, -.56], tela: [.48, .16, -.16, -.48] }, ZT = Z0 + .75; let itens = [], metades = [], estrada = null, aneis = [], mMetade = [], clarao = [0, 0, 0, 0], laminas = [], antes = new Map();
    /* onde o cristal n está quando a música está no ponto t. A esquerda de quem olha para o portal é +x */
    function lugar(n, t) { const x = PX[pista] + (noVR ? LARG.vr : LARG.tela)[n.f], k = (n.t - t) / N().chega; return [x, noVR ? altura - (n.a ? .3 : .62) : .72, ZT + (ZP - ZT) * k]; }
    function camera() { if (!dentro() || JM.emVR) return null; const deitado = innerWidth > innerHeight, p = [PX[pista], deitado ? 1.75 : 2.05, Z0 - (deitado ? .75 : .7)], alvo = [PX[pista], deitado ? .85 : .62, ZT + 1.15], d = norm(sub(alvo, p)); return { p, q: qMul(qAxis(Y, PI), qAxis(X, Math.asin(d[1]))) }; }
    function som(q) { const a = JM.ia.som(); if (!a || a.state !== "running") return; const T0 = a.currentTime, g = a.createGain(), o = a.createOscillator(); o.type = q ? "triangle" : "sawtooth"; o.frequency.setValueAtTime(q ? 1500 : 130, T0); o.frequency.exponentialRampToValueAtTime(q ? 420 : 70, T0 + .09); g.gain.setValueAtTime(q ? .09 : .05, T0); g.gain.exponentialRampToValueAtTime(.0001, T0 + .11); o.connect(g).connect(a.destination); o.start(T0); o.stop(T0 + .12); }
    function partir(n, t, v) { const p = lugar(n, t), c = n.f > 1 ? 1 : 0, u = v && len(v) > .1 ? norm(v) : [0, 1, 0]; for (const s of [-1, 1]) { const m = metades.find(m => m.t > .5); if (!m) return; m.t = 0; m.c = c; m.p = p; m.v = add(mul(u, 1.1), [s * 1.3, .5, -.4]); m.s = s; m.g = Math.atan2(u[1], u[0]) + PI / 2; m.it.mesh = mMetade[c]; } }
    const agarra = (n, t) => { let b = null; for (const x of notas) { if (x.foi || x.f !== n) continue; const d = x.t - t; if (d > CEDO) break; if (abs(d) <= CEDO && (!b || abs(d) < abs(b.t - t))) b = x; } return b; };
    /* toque na trilha f (0..3) */
    function toque(f, quando) { if (fase !== "toca" || noVR) return; clarao[f] = 1; const t = ponto() - (quando || 0), n = agarra(f, t); if (!n) return; const d = abs(n.t - t); acertou(n, d < .06 ? 1 : d < .11 ? .75 : .45); partir(n, n.t); if (navigator.vibrate && JM.opcoes.vibrar) try { navigator.vibrate(12); } catch (e) { } mostrar(); }
    /* VR: as duas lâminas; cada uma corta os cristais da sua cor */
    function espadas(t, dt) {
        laminas = []; for (const h of JM.maos.values()) {
            if (!h.base || h.lado !== "left" && h.lado !== "right") continue; const c = h.lado === "left" ? 0 : 1, x = norm(add(mul(h.base.u, .85), mul(h.base.f, .5))), p = h.base.p, q = qFromTo(Y, x), pt = add(p, mul(x, .92)); laminas.push([c, p, q]); JM.extras.push([JM.armas.malha("espada", c ? 0xff3ac0 : 0), trs(p, q)]);
            const A = antes.get(h.lado); antes.set(h.lado, { p, pt }); if (!A || fase !== "toca" || dt <= 0) continue; const mv = sub(pt, A.pt), v = len(mv) / dt; if (v < 1 || v > 60) continue;
            for (const n of notas) { if (n.foi || (n.f > 1 ? 1 : 0) !== c) continue; if (n.t - t > .25) break; if (abs(n.t - t) > CEDO_VR + .03) continue; const o = lugar(n, t); let pega = false; for (let k = 0; k <= 6 && !pega; k++) { const a = mix3(A.p, p, k / 6), b = mix3(A.pt, pt, k / 6), ab = sub(b, a), s = clamp(dot(sub(o, a), ab) / dot(ab, ab), 0, 1); pega = len(sub(o, add(a, mul(ab, s)))) < .21; } if (pega) { acertou(n, v > 2.6 ? 1 : v > 1.7 ? .75 : .45); partir(n, t, mv); JM.pulso(h, .8, 45); som(1); } }
        }
    }
    function animar(dt) {
        if (dentro()) {
            if (noVR ? JM.vr.fora(vr) : JM.emVR || JM.cenario !== "salao") { sair(); return; } const c = !noVR && camera(); if (c) olho = c; if (fase === "espera" && agora() >= t0) { fase = "toca"; convite = null; mostrar(); }
            const t = ponto(); if (fase === "toca") { for (const n of notas) { if (n.t > t) break; if (!n.foi && t - n.t > (noVR ? CEDO_VR : CEDO)) { errou(n); if (noVR) som(0); } } if (agora() > tPts) { tPts = agora() + 450; if (outros.size) manda({ a: "pts", p: total(), c: seguidas }); mostrar(); } if (t > min(dur, notas[notas.length - 1].t + 2.2)) { const v = volume; if (v) v.gain.linearRampToValueAtTime(0, JM.ia.som().currentTime + .8); acabou(); } }
            const f = Math.max(0, Math.ceil((t0 - agora()) / 1000)); if (f !== contou) { contou = f; mostrar(); } if (noVR) espadas(t, dt);
            /* cristais à vista */ let k = 0; if (fase === "toca" || fase === "espera") { const ch = N().chega; for (const n of notas) { if (n.t - t > ch) break; if (n.foi === 1 || t - n.t > .3 || k >= itens.length) continue; const it = itens[k++], p = lugar(n, t), e = min(1, (ch - (n.t - t)) * 5) * (noVR ? 1 : .8); it.mesh = mCristal[n.f > 1 ? 1 : 0]; it.M = trs(p, noVR ? Q0 : qAxis(X, .75), [e, e, e]); it.hi = 0; } } for (; k < itens.length; k++) itens[k].M = FORA;
        } else for (const it of itens) if (it.M !== FORA) it.M = FORA;
        for (const m of metades) { if (m.t > .5) { m.it.M = FORA; continue; } m.t += dt; m.p = add(m.p, mul(m.v, dt)); m.v = add(m.v, [0, -5 * dt, 0]); const s = max(.01, 1 - m.t * 2) * (noVR ? 1 : .8); m.it.M = trs(m.p, qMul(qAxis(Z, m.g + (m.s > 0 ? PI : 0)), qAxis(X, m.t * 6 * m.s)), [s, s, s]); }
        const naTela = dentro() && !noVR; estrada.oculto = !naTela; if (naTela) estrada.M = trs([PX[pista], 0, 0]); aneis.forEach((it, f) => { it.oculto = !naTela; if (!naTela) return; clarao[f] = max(0, clarao[f] - dt * 5); const e = 1 + clarao[f] * .25; it.hi = clarao[f] * .25; it.M = trs([PX[pista] + LARG.tela[f], .7, ZT], qAxis(X, PI / 2), [e, e, 1]); });
    }
    let mCristal = [];
    function malhas() {
        const hex = r => Array.from({ length: 6 }, (_, i) => [cos(i * PI / 3) * r, sin(i * PI / 3) * r]);
        /* a barra de dentro é deitada no azul e em pé no rosa, para quem confunde as cores */
        mCristal = COR.map((c, i) => JM.mesh(b => { b.mat(0x2a2230, .6, .1).ext(hex(.145), .09); b.mat(c, .35, 0, 0, .34).ring([0, 0, 0], .13, .17, .105, 6); b.mat(0xf3ecd9, .5, 0, 0, .3); i ? b.box(0, 0, 0, .035, .19, .115, .008) : b.box(0, 0, 0, .19, .035, .115, .008); b.mat(c, .4, 0, 0, .3); for (const s of [-1, 1]) i ? b.box(s * .055, 0, 0, .014, .12, .108, .003) : b.box(0, s * .055, 0, .12, .014, .108, .003); }));
        mMetade = COR.map(c => JM.mesh(b => { const m = hex(.15).filter(p => p[1] > -.001); b.mat(0x2a2230, .6, .1).ext(m, .09); b.mat(c, .4, 0, 0, .34).box(0, .004, 0, .29, .02, .1, .004); }));
        for (let i = 0; i < 26; i++) itens.push(JM.adicionar(mCristal[0], FORA, { nome: "cristal", cen: "salao" })); for (let i = 0; i < 14; i++) metades.push({ t: 9, it: JM.adicionar(mMetade[0], FORA, { nome: "cristal", cen: "salao" }) });
        /* a estrada das quatro trilhas, só fora do VR */
        estrada = JM.adicionar(JM.mesh(b => { const L = ZP - ZT + .7, zc = (ZP + ZT - .7) / 2; b.mat(0x3a2416, .6, 0, T.madeira).box(0, .6, zc, 1.32, .03, L, .004); [.65, .32, 0, -.32, -.65].forEach((x, i) => { b.mat(i < 2 ? COR[0] : i > 2 ? COR[1] : 0xd8c8a0, .5, 0, 0, i % 4 ? .1 : .3).box(x, .618, zc, i % 4 ? .008 : .022, .008, L, .002); }); b.mat(0xf3ecd9, .5, 0, 0, .35).box(0, .619, ZT, 1.3, .008, .018, .002); }), null, { nome: "estrada", cen: "salao", oculto: true });
        for (let f = 0; f < 4; f++) aneis.push(JM.adicionar(JM.mesh(b => b.mat(COR[f > 1 ? 1 : 0], .4, 0, 0, .34).ring([0, 0, 0], .118, .14, .03, 6)), FORA, { nome: "anel", cen: "salao", oculto: true }));
    }
    /* o amigo que joga no Quest aparece com as duas espadas (o lugar das mãos vem no pacote de posição do mod_21) */
    function noAmigo(L, g) { const o = outros.get(g.id); if (!o || !o.vr || !g.armasVR) return false; g.armasVR.forEach((a, c) => { if (a) L.push([JM.armas.malha("espada", c ? 0xff3ac0 : 0), trs(a[0], a[1]), 0, g.cen]); }); return true; }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: TELAS E REGISTRO                       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const vr = {
        centro: [PX[0], Z0], raio: 1.5, avisoY: .62, pegar: () => false, mexer() { }, soltar() { }, limpo: () => fase === "toca" || fase === "espera" && t0 - agora() < 3000,
        placar() { if (!dentro()) return null; const l = ["Você: " + numero(total()) + (seguidas > 4 ? "  (" + seguidas + " seguidos)" : ""), ...[...outros.values()].map(o => o.n + ": " + numero(o.p))]; return { p: [PX[pista], 2.92, 10.35], giro: PI, t: titulo(), l }; },
        botoes: () => gid("rit-mais").hidden ? [] : [{ t: gid("rit-mais").textContent, faz: () => gid("rit-mais").click() }, ...(fase === "fim" ? [{ t: "Outra música", faz: usar }] : [])]
    };
    const titulo = () => fase === "prepara" ? "Preparando…" : fase === "espera" ? "Começa em " + contou : fase === "fim" ? "Fim: " + mus.nome : mus.nome;
    let marca = "";
    function mostrar() {
        const cx = gid("rit"); cx.hidden = !dentro(); const s = gid("ri-sair"); if (s.hidden === dentro()) s.hidden = !dentro(); if (!dentro()) { marca = ""; return; } const J = fase !== "fim" && julgou && agora() - julgou[2] < 600 ? julgou[0] : "", k = JSON.stringify([fase, contou, total(), seguidas, J, sou, [...outros.values()]]); if (k === marca) return; marca = k;
        gid("rit-nome").textContent = titulo(); gid("rit-pontos").textContent = numero(total()); gid("rit-seg").textContent = seguidas > 2 ? seguidas + " seguidos" : ""; const j = gid("rit-julga"); if (j.textContent !== J) { j.textContent = J; j.dataset.q = julgou ? julgou[1] : ""; }
        const l = gid("rit-outros"); l.textContent = ""; for (const o of [...outros.values()].sort((a, b) => b.p - a.p)) { const s = document.createElement("span"); s.textContent = o.n + ": " + numero(o.p); l.append(s); }
        const b = gid("rit-mais"), ja = fase === "espera" && sou && JM.amigos.quantos && !mus.minha && contou > 3; b.hidden = !(ja || fase === "fim"); b.textContent = ja ? "Começar já" : "Jogar de novo"; b.onclick = ja ? comecarJa : jogar; gid("rit-outra").hidden = fase !== "fim";
    }
    const dizer = t => { gid("ri-estado").textContent = t; };
    function listar() {
        const cx = gid("ri-lista"), bt = (t, fn, c) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; if (c) b.className = c; b.onclick = fn; return b; }; cx.textContent = ""; const min2 = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0"); if (!acha(escolhida)) escolhida = "chuva";
        for (const m of todas()) { const d = document.createElement("div"), a = bt((m.minha ? "🎧 " : "🎵 ") + m.nome + " (" + (m.minha ? min2(m.dur) : m.dica) + ")", () => { escolhida = m.id; listar(); }); d.className = "fila"; a.classList.add("vai"); a.classList.toggle("on", m.id === escolhida); a.setAttribute("aria-pressed", m.id === escolhida); d.append(a); if (m.minha) { const x = bt("✕", () => apagar(m).catch(e => dizer("⚠️ " + e.message))); x.setAttribute("aria-label", "Tirar " + m.nome); d.append(x); } cx.append(d); }
        for (const b of document.querySelectorAll("[data-ri-nivel]")) { const on = b.dataset.riNivel === JM.opcoes.nivelRitmo; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); } gid("ri-recorde").textContent = JM.opcoes.recordeRitmo ? "Seu recorde: " + numero(JM.opcoes.recordeRitmo) + " de 10.000." : "Uma música perfeita vale 10.000 pontos."; gid("ri-atraso").textContent = "Ajuste do som: " + (JM.opcoes.atrasoRitmo > 0 ? "+" : "") + JM.opcoes.atrasoRitmo + " ms"; gid("ri-jogar").disabled = dentro() && fase !== "fim";
    }
    function ligar() {
        const cv = JM.cv, trilha = x => clamp(Math.floor(x / innerWidth * 4), 0, 3); for (const n of ["pointerdown", "pointermove", "pointerup"]) cv.addEventListener(n, e => { if (!dentro() || JM.emVR) return; e.stopImmediatePropagation(); if (n === "pointerdown") { JM.ia.som(); toque(trilha(e.clientX), clamp((agora() - e.timeStamp) / 1000, 0, .1)); } }, true);
        addEventListener("keydown", e => { const f = ["KeyD", "KeyF", "KeyJ", "KeyK"].indexOf(e.code); if (f < 0 || e.repeat || !dentro() || JM.emVR || !document.body.classList.contains("jogando")) return; e.preventDefault(); toque(f); });
        gid("rit-sair").onclick = () => JM.menu.sairDoJogo(); gid("rit-outra").onclick = usar; gid("ri-sair").onclick = () => JM.menu.sairDoJogo(); gid("ri-jogar").onclick = jogar; for (const b of document.querySelectorAll("[data-ri-nivel]")) b.onclick = () => { JM.opcao("nivelRitmo", b.dataset.riNivel); listar(); }; const at = d => { JM.opcao("atrasoRitmo", JM.opcoes.atrasoRitmo + d); listar(); }; gid("ri-menos").onclick = () => at(-20); gid("ri-mais").onclick = () => at(20);
        gid("ri-arquivo").onchange = e => { const fs = [...e.target.files]; e.target.value = ""; if (fs.length) acrescentar(fs); }; document.addEventListener("visibilitychange", () => { if (document.hidden && dentro() && fase !== "fim" && !JM.emVR) { sair(); diz("O Ritmo Mágico parou porque o jogo saiu da tela."); } });
    }
    JM.neon = { usar, jogar, sair, doAmigo, saiu, noAmigo, get jogando() { return dentro(); }, get comAmigos() { return outros.size > 0; }, get poses() { if (!noVR || !dentro()) return null; const o = { d: null, e: null }; for (const [c, p, q] of laminas) o[c ? "e" : "d"] = [p, q]; return o; }, texto: () => convite && convite.ate > agora() ? "Entrar no Ritmo Mágico" : "Jogar Ritmo Mágico",
        /* para os testes */ MUSICAS, NIVEIS, partitura, gravar, pronta, daPartitura, dasBatidas, batidas, acrescentar, lugar, ponto, toque, comecarJa, vr, escolher(id) { escolhida = id; listar(); }, get notas() { return notas; }, get estado() { return { fase, pontos: total(), seguidas, melhor, certas, perfeitas, n: notas.length, dur, pista, mus: mus && mus.id, falta: (t0 - agora()) / 1000, outros: [...outros.values()], minhas: minhas.map(m => m.nome) }; }, adiantar(s) { t0 -= s * 1000; } };
    JM.registrar("ritmo", 92, async function () { malhas(); ligar(); await lerMinhas(); listar(); JM.ganchos.push(animar); });
})();
