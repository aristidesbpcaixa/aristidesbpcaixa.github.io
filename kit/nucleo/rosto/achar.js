/* =====================================================================
   kit — nucleo/rosto/achar.js
   Acha o rosto numa foto e devolve 68 pontos (queixo, sobrancelhas, nariz, olhos, boca). Roda inteiro no aparelho: a foto não sai dele.
   As redes são as da face-api.js (MIT): "tiny face detector" e "face landmark 68". Os números estão em modelos/rosto; as contas são feitas aqui, sem biblioteca.
     const { caixa, pontos } = await acharRosto(canvas)   pontos = [[x, y], …] em pixels, ou null
   Ordem dos pontos: 0-16 contorno (da orelha à orelha, 8 = queixo), 17-26 sobrancelhas, 27-35 nariz, 36-47 olhos, 48-67 boca.
   ===================================================================== */
let P = null; const PASTA = new URL("../../modelos/rosto/", import.meta.url).href;
async function pesos() { if (P) return P; const [l, b] = await Promise.all([fetch(PASTA + "achar.json").then(r => r.json()), fetch(PASTA + "achar.bin").then(r => r.arrayBuffer())]); const u = new Uint8Array(b), m = {}; let o = 0; for (const [n, f, esc, mn] of l) { const t = f.reduce((a, x) => a * x, 1), d = new Float32Array(t); for (let i = 0; i < t; i++) d[i] = u[o + i] * esc + mn; o += t; m[n] = d; } return P = m; }

/* imagens: { l, a, c, d } com os canais juntos (como na foto) */
/* cada ponto vira uma soma pesada dos canais (1 x 1) */
function mistura(x, w, b, C) { const { l, a, c, d } = x, r = new Float32Array(l * a * C); for (let p = 0, n = l * a; p < n; p++) { const o = p * C, i0 = p * c; for (let i = 0; i < c; i++) { const k = d[i0 + i]; if (k === 0) continue; const q = i * C; for (let j = 0; j < C; j++) r[o + j] += k * w[q + j]; } for (let j = 0; j < C; j++) r[o + j] += b[j]; } return { l, a, c: C, d: r }; }
/* onde começa e quanto mede a saída de uma janela de 3, com passo s, "same" ou "valid" */
const janela = (n, s, igual) => { if (!igual) return [Math.floor((n - 3) / s) + 1, 0]; const m = Math.ceil(n / s); return [m, Math.max(0, (m - 1) * s + 3 - n) >> 1]; };
/* 3 x 3, um filtro para cada canal */
function porCanal(x, w, s) { const { l, a, c, d } = x, [L, px] = janela(l, s, true), [A, py] = janela(a, s, true), r = new Float32Array(L * A * c); for (let y = 0; y < A; y++) for (let X = 0; X < L; X++) { const o = (y * L + X) * c; for (let j = 0; j < 3; j++) { const v = y * s - py + j; if (v < 0 || v >= a) continue; for (let i = 0; i < 3; i++) { const u = X * s - px + i; if (u < 0 || u >= l) continue; const q = (v * l + u) * c, f = (j * 3 + i) * c; for (let k = 0; k < c; k++) r[o + k] += d[q + k] * w[f + k]; } } } return { l: L, a: A, c, d: r }; }
/* 3 x 3 cheio (só na primeira camada) */
function cheio(x, w, b, C, s, igual) { const { l, a, c, d } = x, [L, px] = janela(l, s, igual), [A, py] = janela(a, s, igual), r = new Float32Array(L * A * C); for (let y = 0; y < A; y++) for (let X = 0; X < L; X++) { const o = (y * L + X) * C; for (let j = 0; j < 3; j++) { const v = y * s - py + j; if (v < 0 || v >= a) continue; for (let i = 0; i < 3; i++) { const u = X * s - px + i; if (u < 0 || u >= l) continue; for (let e = 0; e < c; e++) { const k = d[(v * l + u) * c + e], q = ((j * 3 + i) * c + e) * C; for (let n = 0; n < C; n++) r[o + n] += k * w[q + n]; } } } for (let n = 0; n < C; n++) r[o + n] += b[n]; } return { l: L, a: A, c: C, d: r }; }
function maior(x, s) { const { l, a, c, d } = x, L = Math.ceil(l / s), A = Math.ceil(a / s), r = new Float32Array(L * A * c).fill(-1e9); for (let y = 0; y < A; y++) for (let X = 0; X < L; X++) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const v = y * s + j, u = X * s + i; if (v >= a || u >= l) continue; const o = (y * L + X) * c, q = (v * l + u) * c; for (let k = 0; k < c; k++) if (d[q + k] > r[o + k]) r[o + k] = d[q + k]; } return { l: L, a: A, c, d: r }; }
const vaza = x => { const d = x.d; for (let i = 0; i < d.length; i++) if (d[i] < 0) d[i] *= .1; return x; }, corta = x => { const d = x.d; for (let i = 0; i < d.length; i++) if (d[i] < 0) d[i] = 0; return x; }, soma = (...l) => { const r = l[0].d.slice(); for (let k = 1; k < l.length; k++) { const d = l[k].d; for (let i = 0; i < r.length; i++) r[i] += d[i]; } return { ...l[0], d: r }; };
const par = (x, W, n, C, s = 1) => mistura(porCanal(x, W[n + "/d"], s), W[n + "/p"], W[n + "/b"], C);

/* um quadrado da foto (fora dela, preto), com n x n pontos */
function recorte(f, x, y, lado, n, media) { const c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.fillStyle = "#000"; g.fillRect(0, 0, n, n); g.drawImage(f, -x * n / lado, -y * n / lado, f.width * n / lado, f.height * n / lado); const p = g.getImageData(0, 0, n, n).data, d = new Float32Array(n * n * 3); for (let i = 0; i < n * n; i++) for (let k = 0; k < 3; k++) d[i * 3 + k] = (p[i * 4 + k] - media[k]) / 255; return { l: n, a: n, c: 3, d }; }
const s1 = v => 1 / (1 + Math.exp(-v)), ANC = [[1.603231, 2.094468], [6.041143, 7.080126], [2.882459, 3.518061], [4.266906, 5.178857], [9.041765, 10.66308]];
function caixaDe(W, f, n) {
    const lado = Math.max(f.width, f.height); let x = vaza(cheio(recorte(f, 0, 0, lado, n, [117.001, 114.697, 97.404]), W["a/conv0/p"], W["a/conv0/b"], 16, 1, false)); x = maior(x, 2); [32, 64, 128, 256, 512].forEach((C, i) => { x = vaza(par(x, W, "a/conv" + (i + 1), C)); x = maior(x, i < 4 ? 2 : 1); }); x = mistura(x, W["a/conv8/p"], W["a/conv8/b"], 25);
    let r = null; for (let y = 0; y < x.a; y++) for (let X = 0; X < x.l; X++) for (let k = 0; k < 5; k++) { const o = (y * x.l + X) * 25 + k * 5, d = x.d, nota = s1(d[o + 4]); if (nota < .3 || r && nota <= r.nota) continue; const q = lado / x.l, w = Math.exp(d[o + 2]) * ANC[k][0] * q, h = Math.exp(d[o + 3]) * ANC[k][1] * q; r = { nota, x: (X + s1(d[o])) * q - w / 2, y: (y + s1(d[o + 1])) * q - h / 2, l: w, a: h }; } return r;
}
function pontosDe(W, f, x, y, lado) {
    let t = recorte(f, x, y, lado, 112, [122.782, 117.001, 104.298]); [32, 64, 128, 256].forEach((C, i) => { const n = "p/" + i + "/conv", a = corta(i ? par(t, W, n + 0, C, 2) : cheio(t, W[n + "0/p"], W[n + "0/b"], C, 2, true)), b = par(a, W, n + 1, C), c = par(corta(soma(a, b)), W, n + 2, C), d = par(corta(soma(a, b, c)), W, n + 3, C); t = corta(soma(a, b, c, d)); });
    const m = new Float32Array(256); for (let i = 0; i < t.d.length; i++) m[i % 256] += t.d[i] / 49; const w = W["p/fc/weights"], b = W["p/fc/b"], r = []; for (let j = 0; j < 136; j++) { let s = b[j]; for (let i = 0; i < 256; i++) s += m[i] * w[i * 136 + j]; r.push(s); } return Array.from({ length: 68 }, (_, i) => [x + r[i * 2] * lado, y + r[i * 2 + 1] * lado]);
}
const volta = () => new Promise(r => setTimeout(r, 0));
export async function acharRosto(f) {
    const W = await pesos(); await volta(); let c = caixaDe(W, f, 224); if (!c || c.nota < .5) { await volta(); const d = caixaDe(W, f, 416); if (d && (!c || d.nota > c.nota)) c = d; } if (!c) return null;
    let cx = c.x + c.l / 2, cy = c.y + c.a / 2, lado = Math.max(c.l, c.a) * 1.05, p = null; for (let v = 0; v < 2; v++) { await volta(); p = pontosDe(W, f, cx - lado / 2, cy - lado / 2, lado); const X = p.map(q => q[0]), Y = p.map(q => q[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); cx = (x0 + x1) / 2; cy = (y0 + y1) / 2 - (y1 - y0) * .04; lado = Math.max(x1 - x0, y1 - y0) * 1.22; }
    /* a média de alguns recortes um pouco diferentes erra menos */
    const s = p.map(() => [0, 0]), J = [[0, 0, 1], [.02, 0, 1.06], [-.02, 0, 1.06], [0, .03, .97], [0, -.03, 1.1]]; for (const [a, b, e] of J) { await volta(); const l = lado * e; pontosDe(W, f, cx + a * lado - l / 2, cy + b * lado - l / 2, l).forEach((q, i) => { s[i][0] += q[0] / J.length; s[i][1] += q[1] / J.length; }); }
    return { caixa: c, pontos: s };
}
