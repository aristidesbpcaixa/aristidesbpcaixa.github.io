/* caixa de jogos — jogos/ritmo/musica.js (veio da Sala de Magia): as músicas compostas pelo código, e como as batidas viram cristais.
   As mesmas músicas já gravadas estão em musicas/; sem elas, gravar() faz na hora. Nunca pôr no repositório música de outros. */
const { min, max, abs } = Math, clamp = (x, a, b) => max(a, min(b, x));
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

export { MUSICAS, NIVEIS, TAXA, partitura, gravar, daPartitura, dasBatidas, batidas };
