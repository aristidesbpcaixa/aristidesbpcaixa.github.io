/* =====================================================================
   kit — nucleo/rosto/montar.js
   Faz a cabeça do personagem ficar parecida com a pessoa: forma (deformar) e pele (pintarPele). Sem foto, usa o rosto do modelo com a cor escolhida.
   Medidas da geometria parada: x = lado, z = altura (chão em 0), -y = frente, em centímetros.
   Só faz contas (não usa a página nem a cena), por isso a pintura roda em segundo plano, no oficina.js. Fotos e texturas entram como { data, width, height }.
   ===================================================================== */
/* onde ficam, no modelo, os 68 pontos do achar.js: [x, z] */
export const PONTOS = [[-7.78,168.28],[-7.64,166.2],[-7.32,164.25],[-6.99,162.47],[-6.33,160.6],[-5.26,159.18],[-3.99,158.32],[-2.38,157.55],[0.0,157.05],[2.38,157.55],[3.99,158.32],[5.26,159.18],[6.33,160.6],[6.99,162.47],[7.32,164.25],[7.64,166.2],[7.78,168.28],[-6.11,170.18],[-5.21,170.8],[-3.98,171.0],[-2.92,170.88],[-1.93,170.55],[1.93,170.55],[2.92,170.88],[3.98,171.0],[5.21,170.8],[6.11,170.18],[0.0,168.64],[0.0,167.47],[0.0,166.38],[0.0,165.29],[-1.25,164.36],[-0.69,164.24],[0.0,164.1],[0.69,164.24],[1.25,164.36],[-4.58,168.63],[-3.9,168.96],[-2.92,168.96],[-2.06,168.53],[-2.83,168.26],[-3.84,168.26],[2.06,168.53],[2.92,168.96],[3.9,168.96],[4.58,168.63],[3.84,168.26],[2.83,168.26],[-2.75,161.69],[-1.78,162.31],[-0.59,162.78],[0.0,162.65],[0.59,162.78],[1.78,162.31],[2.75,161.69],[1.73,161.18],[0.88,160.9],[0.0,160.82],[-0.88,160.9],[-1.73,161.18],[-2.54,161.72],[-0.83,162.02],[0.0,162.04],[0.83,162.02],[2.54,161.72],[0.81,161.78],[0.0,161.75],[-0.81,161.78]];
const lim = (x, a, b) => x < a ? a : x > b ? b : x, suave = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/* pontos que não saem do lugar: alto da cabeça e pescoço */
const PRESOS = [[0, 181], [-6, 178.5], [6, 178.5], [-8.6, 172.5], [8.6, 172.5], [-6.5, 146], [6.5, 146], [0, 144], [-3.5, 180.5], [3.5, 180.5]];
/* pontos do perfil no modelo, [y, z]: canto de fora do olho, ponta do nariz, encontro dos lábios, ponta do queixo, furo da orelha */
export const PERFIL = { olho: [-9.75, 168.6], nariz: [-14.35, 165.6], boca: [-13.4, 161.9], queixo: [-12.6, 157.2], orelha: [.3, 166.5] };

/* chapa fina: passa pelos pontos dados e fica lisa no resto */
function chapa(P, V, macio = .02) {
    const n = P.length, N = n + 3, K = V[0].length, U = r2 => r2 < 1e-9 ? 0 : r2 * Math.log(r2) * .5, A = Array.from({ length: N }, () => new Float64Array(N + K)); for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i][j] = U((P[i][0] - P[j][0]) ** 2 + (P[i][1] - P[j][1]) ** 2) + (i === j ? macio : 0); A[i][n] = A[n][i] = 1; A[i][n + 1] = A[n + 1][i] = P[i][0]; A[i][n + 2] = A[n + 2][i] = P[i][1]; for (let k = 0; k < K; k++) A[i][N + k] = V[i][k]; }
    for (let c = 0; c < N; c++) { let p = c; for (let r = c + 1; r < N; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; const q = A[c][c] || 1e-12; for (let r = 0; r < N; r++) { if (r === c) continue; const f = A[r][c] / q; if (f) for (let k = c; k < N + K; k++) A[r][k] -= f * A[c][k]; } }
    const W = A.map((l, i) => Array.from({ length: K }, (_, k) => l[N + k] / (l[i] || 1e-12))); return (x, z, s) => { for (let k = 0; k < K; k++) s[k] = W[n][k] + W[n + 1][k] * x + W[n + 2][k] * z; for (let i = 0; i < n; i++) { const u = U((x - P[i][0]) ** 2 + (z - P[i][1]) ** 2); if (u) for (let k = 0; k < K; k++) s[k] += W[i][k] * u; } return s; };
}
/* da foto para o modelo: escala, giro e lugar que melhor encaixam os pontos. Devolve funções nos dois sentidos */
export function encaixe(pontos) {
    const I = pontos.map((_, i) => i).filter(i => i > 26 && i < 48 || i > 47 && i < 60 || i > 2 && i < 14), peso = i => i < 17 ? .6 : 1; let sw = 0, ax = 0, ay = 0, bx = 0, bz = 0; for (const i of I) { const w = peso(i); sw += w; ax += pontos[i][0] * w; ay -= pontos[i][1] * w; bx += PONTOS[i][0] * w; bz += PONTOS[i][1] * w; } ax /= sw; ay /= sw; bx /= sw; bz /= sw;
    let c = 0, s = 0, d = 0; for (const i of I) { const w = peso(i), x = pontos[i][0] - ax, y = -pontos[i][1] - ay, u = PONTOS[i][0] - bx, v = PONTOS[i][1] - bz; c += w * (x * u + y * v); s += w * (x * v - y * u); d += w * (x * x + y * y); } c /= d; s /= d; const m = c * c + s * s; return { ida: (x, y) => { x -= ax; y = -y - ay; return [bx + c * x - s * y, bz + s * x + c * y]; }, volta: (u, v) => { u -= bx; v -= bz; return [ax + (c * u + s * v) / m, -(ay + (-s * u + c * v) / m)]; }, escala: Math.sqrt(m) };
}
/* quanto cada ponto do rosto anda: 68 x [x, z], em centímetros, com limite para uma foto ruim não estragar a cabeça */
export function formaDaFoto(pontos) { const E = encaixe(pontos); return pontos.map((p, i) => { const q = E.ida(p[0], p[1]); return [0, 1].map(k => +lim(q[k] - PONTOS[i][k], -2.2, 2.2).toFixed(3)); }); }
/* o perfil: pontos da foto de lado (olhando para a esquerda) -> quanto cada altura vai para a frente */
export function perfilDaFoto(l, forma) {
    /* alturas já corrigidas pela foto de frente */ const z = { olho: PERFIL.olho[1] + forma[36][1], nariz: PERFIL.nariz[1] + forma[30][1], boca: PERFIL.boca[1] + forma[62][1], queixo: PERFIL.queixo[1] + forma[8][1] }, k = (z.olho - z.queixo) / Math.max(1, l.queixo[1] - l.olho[1]);
    const r = {}; for (const n of ["nariz", "boca", "queixo"]) r[n] = +(lim((l[n][0] - l.olho[0]) * k - (PERFIL[n][0] - PERFIL.olho[0]), -1.4, 1.4) * .75).toFixed(3); return r;
}

/* o que é cada parte da malha da cabeça, pelo lugar na textura */
export const ehOlho = (u, v) => u > .195 && u < .36 && v < .165, ehBoca = (u, v) => u < .195 && v < .4;

/* molde = { pos, uv, tri } da malha parada. Devolve posições novas */
export function deformar(M, forma, perfil) {
    const r = M.pos.slice(); if (!forma) return r; const P = [], V = []; PONTOS.forEach((p, i) => { if (i > 59 || P.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < .12)) return; P.push(p); V.push(forma[i]); }); for (const p of PRESOS) { P.push(p); V.push([0, 0]); } const f = chapa(P, V), s = [0, 0], meio = l => l.reduce((a, i) => [a[0] + forma[i][0] / l.length, a[1] + forma[i][1] / l.length], [0, 0]), od = meio([36, 37, 38, 39, 40, 41]), oe = meio([42, 43, 44, 45, 46, 47]), usa = new Set(M.tri);
    for (const i of usa) { const x = M.pos[i * 3], y = M.pos[i * 3 + 1], z = M.pos[i * 3 + 2], u = M.uv[i * 2], v = M.uv[i * 2 + 1]; if (ehOlho(u, v)) { const d = x < 0 ? od : oe; r[i * 3] += d[0]; r[i * 3 + 2] += d[1]; continue; } const w = (1 - suave(-1.5, 5.5, y)) * suave(147.5, 151.5, z); if (w <= 0) continue; f(x, z, s); r[i * 3] += lim(s[0], -2.4, 2.4) * w; r[i * 3 + 2] += lim(s[1], -2.4, 2.4) * w; }
    if (perfil) for (const i of usa) { const x = M.pos[i * 3], y = M.pos[i * 3 + 1], z = M.pos[i * 3 + 2]; if (y > -3 || ehOlho(M.uv[i * 2], M.uv[i * 2 + 1])) continue; const g = (n, lx, lz) => perfil[n] * Math.exp(-((x / lx) ** 2) - ((z - PERFIL[n][1]) / lz) ** 2); r[i * 3 + 1] += (g("nariz", 1.7, 2.1) + g("boca", 3.2, 1.7) + g("queixo", 3.6, 2.4)) * suave(-3, -8, y); }
    return r;
}

/* ---------------- pele ---------------- */
const N = 1024, lum = (r, g, b) => .3 * r + .59 * g + .11 * b;
/* percorre os pontos da textura cobertos pelos triângulos: f(índice, a, b, c, pesos) */
function varrer(M, pos, n, f) {
    const { tri, uv } = M; for (let t = 0; t < tri.length; t += 3) { const a = tri[t], b = tri[t + 1], c = tri[t + 2], ax = uv[a * 2] * n - .5, ay = uv[a * 2 + 1] * n - .5, bx = uv[b * 2] * n - .5, by = uv[b * 2 + 1] * n - .5, cx = uv[c * 2] * n - .5, cy = uv[c * 2 + 1] * n - .5, D = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(D) < 1e-9) continue; const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - 1)), x1 = Math.min(n - 1, Math.ceil(Math.max(ax, bx, cx) + 1)), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy) - 1)), y1 = Math.min(n - 1, Math.ceil(Math.max(ay, by, cy) + 1)), e = -1.5 / Math.sqrt(Math.abs(D)) ;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const p = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / D, q = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / D, r = 1 - p - q; if (p < e || q < e || r < e) continue; f(y * n + x, a, b, c, p, q, r); } }
}
/* uma vez por página: posição, normal e máscaras de cada ponto da textura da cabeça */
let mapa = null; function mapear(M, base) {
    if (mapa) return mapa; const pos = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 3), tem = new Uint8Array(N * N); varrer(M, M.pos, N, (i, a, b, c, p, q, r) => { const u = M.uv[a * 2], v = M.uv[a * 2 + 1], k = ehOlho(u, v) ? 2 : ehBoca(u, v) ? 3 : 1; if (tem[i] && (p < 0 || q < 0 || r < 0)) return; tem[i] = k; for (let e = 0; e < 3; e++) { pos[i * 3 + e] = M.pos[a * 3 + e] * p + M.pos[b * 3 + e] * q + M.pos[c * 3 + e] * r; nor[i * 3 + e] = M.nor[a * 3 + e] * p + M.nor[b * 3 + e] * q + M.nor[c * 3 + e] * r; } });
    /* cabelo pintado no modelo: escuro e fora do rosto */
    const d = base, m = new Float32Array(N * N); for (let i = 0; i < N * N; i++) if (tem[i] === 1) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], ros = Math.hypot(x / 6.1, (z - 162) / 11.5) < 1 && y < -5; m[i] = ros || z < 153 || y < -9.7 || y < -.5 && z < 160 ? 0 : 1 - suave(38, 62, lum(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])); } const cob = new Float32Array(N * N); for (let i = 0; i < N * N; i++) cob[i] = tem[i] === 1 ? 1 : 0; const pelo = borrar(m, N, 10), cb = borrar(cob, N, 10); for (let i = 0; i < N * N; i++) pelo[i] = suave(.3, .85, pelo[i] / Math.max(.02, cb[i])); const cru = borrar(m, N, 3); return mapa = { pos, nor, tem, pelo, cru };
}
function borrar(m, n, r) { const t = new Float32Array(m.length), s = new Float32Array(m.length); for (let y = 0; y < n; y++) { let a = 0; for (let x = -r; x < n; x++) { if (x + r < n) a += m[y * n + x + r]; if (x - r - 1 >= 0) a -= m[y * n + x - r - 1]; if (x >= 0) t[y * n + x] = a / (2 * r + 1); } } for (let x = 0; x < n; x++) { let a = 0; for (let y = -r; y < n; y++) { if (y + r < n) a += t[(y + r) * n + x]; if (y - r - 1 >= 0) a -= t[(y - r - 1) * n + x]; if (y >= 0) s[y * n + x] = a / (2 * r + 1); } } return s; }
const mediana = l => l.sort((a, b) => a - b)[l.length >> 1] || 0;
/* cor da pele da foto: do meio da testa até o nariz, sem as sobras muito claras, escuras ou com pelo */
export function corDaPele(d, p) { const L = Math.hypot(p[36][0] - p[45][0], p[36][1] - p[45][1]), l = [], junta = (x0, x1, y0, y1) => { for (let k = 0; k < 500; k++) { const x = Math.round(x0 + (x1 - x0) * ((k * .618) % 1)), y = Math.round(y0 + (y1 - y0) * k / 500); if (x < 0 || y < 0 || x >= d.width || y >= d.height) continue; const i = (y * d.width + x) * 4; l.push([d.data[i], d.data[i + 1], d.data[i + 2]]); } }; const sob = (p[19][1] + p[24][1]) / 2; junta(p[21][0], p[22][0], sob - L * .28, sob - L * .06); junta(p[36][0], p[39][0], p[41][1] + L * .14, p[33][1]); junta(p[42][0], p[45][0], p[46][1] + L * .14, p[33][1]); l.sort((a, b) => lum(...a) - lum(...b)); const m = l.slice(l.length * .5 | 0, l.length * .95 | 0); return [0, 1, 2].map(c => mediana(m.map(q => q[c]))); }
/* cor dos olhos: os lados da íris, com o branco do olho servindo de medida da luz */
export function corDosOlhos(d, p) { const l = [], br = [], ler = (x, y) => { x = lim(Math.round(x), 0, d.width - 1); y = lim(Math.round(y), 0, d.height - 1); const o = (y * d.width + x) * 4; return [d.data[o], d.data[o + 1], d.data[o + 2]]; }; for (const [i, j] of [[36, 39], [42, 45]]) { const x0 = (p[i][0] + p[j][0]) / 2, y0 = (p[i][1] + p[j][1] + p[i + 4][1] + p[i + 5][1]) / 4, L = Math.abs(p[j][0] - p[i][0]); let me = 1e9, cx = x0; for (let a = -8; a <= 8; a++) { const x = x0 + a / 8 * L * .22; let t = 0; for (let k = 0; k < 60; k++) t += lum(...ler(x + ((k * .618) % 1 - .5) * L * .36, y0 + (k / 60 - .5) * L * .2)); if (t < me) { me = t; cx = x; } } for (let k = 0; k < 120; k++) { l.push(ler(cx + (k % 2 ? 1 : -1) * L * (.09 + .07 * ((k * .618) % 1)), y0 + (k / 120 - .5) * L * .16)); br.push(ler(p[i][0] + L * (.12 + .76 * k / 120), y0 + ((k * .37) % 1 - .5) * L * .12)); } } const m = l.sort((a, b) => lum(...a) - lum(...b)).slice(l.length * .3 | 0, l.length * .75 | 0), B = br.sort((a, b) => lum(...b) - lum(...a)).slice(0, br.length * .12 | 0), b = [0, 1, 2].map(c => mediana(B.map(q => q[c]))), i = [0, 1, 2].map(c => mediana(m.map(q => q[c]))); return i.map((x, c) => Math.round(lim(x * lum(...b) / Math.max(20, b[c]), 8, 230))); }

/* ---------------- trabalho ---------------- */
let O = null; /* molde: { pos, nor, uv, tri, triCorpo }; cabeca e corpo: os pontos (RGBA) das duas texturas do modelo, 1024 x 1024 */
export function preparar(molde, cabeca, corpo) { const Q = mapear(molde, cabeca), m = [[], [], []]; for (let i = 0; i < N * N; i += 7) if (Q.tem[i] === 1 && Q.pos[i * 3 + 1] < -8 && Math.abs(Q.pos[i * 3 + 2] - 164) < 2 && Math.abs(Q.pos[i * 3]) > 3.5) for (let k = 0; k < 3; k++) m[k].push(cabeca[i * 4 + k]); O = { M: molde, B: cabeca, C: corpo, Q, bm: m.map(mediana) }; return Q.pelo; }
/* onde nasce cabelo (0 a 1) num ponto da textura */
let doPelo = null; export const usarPelo = p => { doPelo = p; }, temCabelo = (u, v) => doPelo ? doPelo[lim(v * N | 0, 0, N - 1) * N + lim(u * N | 0, 0, N - 1)] : 0;

/* a parte da textura que vem da foto: um recorte com a cor (já sem a cor geral da pele) e, no canal alfa, quanto ela vale */
export const RECORTE = { x: 176, y: 336, l: 672, a: 576 };
/* F = { frente, pontos, lado | null, perfil: { olho, nariz, boca, queixo, orelha } | null }; devolve { d: RGBA do recorte, ref: cor da pele da foto, olhos } */
export function camadaDaFoto(F, nova) {
    const { M, Q } = O, W = new Float32Array(N * N), col = new Float32Array(N * N * 3), E = encaixe(F.pontos), d = F.frente, sk = corDaPele(d, F.pontos), pos = new Float32Array(N * N * 3); varrer(M, nova, N, (i, A, b, C, p, q, r) => { for (let e = 0; e < 3; e++) pos[i * 3 + e] = nova[A * 3 + e] * p + nova[b * 3 + e] * q + nova[C * 3 + e] * r; });
    const ler = (D, x, y, s) => { x = lim(x - .5, 0, D.width - 1.01); y = lim(y - .5, 0, D.height - 1.01); const X = x | 0, Y = y | 0, u = x - X, v = y - Y, i = (Y * D.width + X) * 4, j = i + D.width * 4, q = D.data; for (let k = 0; k < 3; k++) s[k] = (q[i + k] * (1 - u) + q[i + 4 + k] * u) * (1 - v) + (q[j + k] * (1 - u) + q[j + 4 + k] * u) * v; return s; };
    /* fundo claro e sem cor atrás da pessoa; e quanto uma cor parece pele */
    const parede = s => suave(1.12, 1.4, lum(...s) / lum(...sk)) * (1 - suave(.1, .22, (Math.max(...s) - Math.min(...s)) / Math.max(1, ...s))), parece = (s, c0) => { const e = lum(...s) / Math.max(1, lum(...c0)), dr = (s[0] - s[2]) / (lum(...s) + 8) - (c0[0] - c0[2]) / (lum(...c0) + 8); return suave(.52, .74, e) * (1 - suave(.16, .34, Math.abs(dr))); };
    const fz = [17, 18, 19, 20, 21, 22, 23, 24, 25, 26].reduce((t, i) => t + E.ida(...F.pontos[i])[1], 0) / 10, queixo = E.ida(...F.pontos[8])[1], s = [0, 0, 0], s2 = [0, 0, 0];
    /* onde começa o cabelo na foto: sobe da sobrancelha até a cor deixar de ser de pele */
    const alt = []; for (let x = -3; x <= 3; x += .5) { let z = fz + 1; while (z < fz + 9) { const [u, v] = E.volta(x, z); if (v < 2 || parece(ler(d, u, v, s), sk) < .4) break; z += .1; } alt.push(z); } const testa = Math.max(fz + 1.5, mediana(alt));
    /* a foto de lado: a altura vem do olho e do queixo; do olho até a orelha, estica para a orelha bater */
    let D2 = null, ql = null, cl = null; if (F.lado) { D2 = F.lado; const L = F.perfil, zo = E.ida(...F.pontos[36])[1], eo = PERFIL.olho[0], k = (L.queixo[1] - L.olho[1]) / Math.max(1, zo - queixo), kx = (L.orelha[0] - L.olho[0]) / (PERFIL.orelha[0] - eo); ql = (y, z) => [L.olho[0] + (y - eo) * (y > eo ? kx : k), L.olho[1] + (zo - z) * k]; const R = [[], [], []]; for (let t = 0; t < 200; t++) { const x = L.olho[0] + (L.orelha[0] - L.olho[0]) * (.2 + .3 * (t % 14) / 14), y = L.olho[1] + (L.boca[1] - L.olho[1]) * (.3 + .25 * (t / 14 | 0) / 14); ler(D2, x, y, s); for (let e = 0; e < 3; e++) R[e].push(s[e]); } cl = R.map(mediana); }
    for (let i = 0; i < N * N; i++) {
        if (Q.tem[i] !== 1) continue; const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], nx = Q.nor[i * 3], ny = Q.nor[i * 3 + 1]; let wf = suave(.12, .55, -ny) * (1 - suave(-6.2, -4.2, y)) * suave(queixo - 1.6, queixo + .2, z); if (wf > 0) { const [u, v] = E.volta(x, z); if (u < 1 || v < 1 || u > d.width - 2 || v > d.height - 2) wf = 0; else { ler(d, u, v, s); if (y > -9) wf *= 1 - parede(s); if (z > fz + 1.2) wf *= suave(.55, .95, parece(s, sk)); wf *= (1 - suave(testa - 1.6, testa - .3, z)) * (1 - suave(4.7, 5.9, Math.abs(x)) * suave(fz - 5, fz - 2.5, z)); } }
        let ws = 0; if (D2 && y < 1.5) { ws = suave(.25, .75, Math.abs(nx)) * suave(queixo - 3, queixo - .5, z) * (1 - suave(-3.4, -1.9, y)) * suave(-9.6, -7.6, y) * (1 - suave(fz + .3, fz + 2.6, z)); if (ws > 0) { const [u, v] = ql(y, z); if (u < 1 || v < 1 || u > D2.width - 2 || v > D2.height - 2) ws = 0; else { ler(D2, u, v, s2); for (let k = 0; k < 3; k++) s2[k] *= sk[k] / Math.max(8, cl[k]); if (y < -7) ws *= 1 - parede(s2); } } }
        const t = wf + ws * (1 - wf); if (t <= .001) continue; const e = wf / t; W[i] = t; for (let k = 0; k < 3; k++) col[i * 3 + k] = s[k] * e + s2[k] * (1 - e);
    }
    const w2 = borrar(W, N, 6); for (let i = 0; i < N * N; i++) W[i] = Math.min(W[i], suave(.25, .95, w2[i]));
    /* perto da emenda, a cor geral da foto vai virando a cor da pele */
    const R = 40, wl = borrar(W, N, R), t = new Float32Array(N * N); for (let k = 0; k < 3; k++) { for (let i = 0; i < N * N; i++) t[i] = col[i * 3 + k] * W[i]; const b = borrar(t, N, R); for (let i = 0; i < N * N; i++) if (W[i]) { const q = 1 - suave(.45, .95, wl[i]); col[i * 3 + k] *= 1 + (lim(sk[k] / Math.max(12, b[i] / Math.max(.001, wl[i])), .6, 1.7) - 1) * q * .8; } }
    const C = RECORTE, o = new Uint8ClampedArray(C.l * C.a * 4); for (let y = 0; y < C.a; y++) for (let x = 0; x < C.l; x++) { const i = (y + C.y) * N + x + C.x, j = (y * C.l + x) * 4; for (let k = 0; k < 3; k++) o[j + k] = W[i] ? col[i * 3 + k] : sk[k]; o[j + 3] = W[i] * 255; } return { d: o, ref: sk.map(Math.round), olhos: corDosOlhos(d, F.pontos), testa };
}

/* barba pintada, para quem não usa foto (ou quer mais barba que na foto) */
export const BARBAS = { nenhuma: "Sem barba", rala: "Rala", curta: "Curta", cheia: "Cheia", bigode: "Bigode", cavanhaque: "Cavanhaque" };
function barbaEm(tipo, x, y, z) {
    const X = Math.abs(x), labio = 1 - suave(1, 1.25, Math.hypot(x / 2.6, (z - 161.75) / 1.05)), t = suave(-1.5, -11, y), big = (1 - suave(2.9, 3.7, X)) * suave(162.2, 162.8, z - .12 * X) * (1 - suave(163.7, 164.3, z + .25 * X)) * suave(-10.5, -11.5, y); if (tipo === "bigode") return big * (1 - labio);
    const qx = (1 - suave(2.2, 3.3, X)) * (1 - suave(161, 161.8, z)) * suave(154.5, 156.5, z) * suave(-8, -10, y), canto = (1 - suave(.45, .9, Math.abs(X - 3))) * suave(159.5, 160.5, z) * (1 - suave(163, 163.8, z)) * suave(-9.5, -10.5, y); if (tipo === "cavanhaque") return Math.max(big, qx, canto) * (1 - labio);
    const teto = 168.2 - 6.2 * Math.pow(t, .7), lado = (1 - suave(teto - .9, teto + .7, z)) * suave(152.6, 155.2, z + t * 1.2) * (1 - suave(-2.6, -1, y)); return Math.max(big, lado, canto) * (1 - labio) * ({ rala: .5, curta: .82, cheia: .97 }[tipo] || 0);
}
/* a = { pele, olhos, raiz: cor do cabelo rente à pele ou null, barba, corBarba }; cam = { d, ref } ou null. Devolve a textura da cabeça (RGBA) */
export function pintarCabeca(a, cam) {
    const { B, Q, bm } = O, o = new Uint8ClampedArray(N * N * 4), claro = suave(60, 170, lum(...a.pele)), ex = 1 - claro * .55, lm = lum(...bm), s = [0, 0, 0], C = RECORTE, tipo = a.barba !== "nenhuma" && a.barba, acaso = i => Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1);
    for (let i = 0; i < N * N; i++) {
        const t = Q.tem[i], X = i % N, Y = i / N | 0, l = lum(B[i * 4], B[i * 4 + 1], B[i * 4 + 2]); if (t === 1 || !t && i > N * N * .27) { /* os detalhes do modelo, com menos contraste nas peles claras */ const h = Q.pelo[i], hc = lim(Q.cru[i] * 1.6, h, 1), f = Math.pow(lim(l / lm, .12, 2.2), ex) * (1 - hc) + hc * .97, r = h > .004 && a.raiz ? h : 0, ru = r ? .72 + .5 * acaso(i) : 0; for (let k = 0; k < 3; k++) { s[k] = a.pele[k] * f; if (r) s[k] += (a.raiz[k] * ru - s[k]) * r; } }
        else { for (let k = 0; k < 3; k++) s[k] = B[i * 4 + k]; if (a.olhos && (t === 2 || !t && X > .2 * N && X < .36 * N)) { /* íris: do marrom para a cor escolhida */ const q = suave(.0185, .0165, Math.hypot(X / N - .2625, Y / N - .067)); if (q > 0) for (let k = 0; k < 3; k++) s[k] += (lim(a.olhos[k] * lim(l / 62, .05, 1.9), 0, 255) - s[k]) * q; } }
        if (cam && X >= C.x && X < C.x + C.l && Y >= C.y && Y < C.y + C.a) { const j = ((Y - C.y) * C.l + X - C.x) * 4, w = cam.d[j + 3] / 255; if (w > .004) for (let k = 0; k < 3; k++) s[k] += (cam.d[j + k] * a.pele[k] / Math.max(8, cam.ref[k]) - s[k]) * w; }
        if (tipo && t === 1) { const m = barbaEm(tipo, Q.pos[i * 3], Q.pos[i * 3 + 1], Q.pos[i * 3 + 2]); if (m > .01) { const g = acaso(i * 3 + 1), w = m * (.62 + .38 * g); for (let k = 0; k < 3; k++) s[k] += (a.corBarba[k] * (.7 + .6 * g) - s[k]) * w; } }
        o[i * 4] = s[0]; o[i * 4 + 1] = s[1]; o[i * 4 + 2] = s[2]; o[i * 4 + 3] = 255;
    } return o;
}

/* no sol do jogo a pele clara estoura para branco: quanto mais clara, mais este tom segura (valores de luz, multiplicam a cor) */
export const tomDaPele = p => { const t = suave(130, 185, lum(...p)); return [1 - .28 * t, .95 - .35 * t, .92 - .38 * t]; };

/* ---------------- roupa ---------------- */
/* que peça é cada ponto da textura do corpo */
const peca = (u, v) => { if (u > .5) u = 1 - u; if (v < .17 && u < .231) return "maos"; if (v > .075 && v < .395 && u > (v < .17 ? .226 : v < .2 ? .24 : .251) && u < (v < .24 ? .44 - (v - .09) * .667 : .345)) return "tenis"; if (v > .566 && u < .305) return "calca"; if (v > .885 && u > .29) return "camiseta"; return "jaqueta"; };
/* a = { pele, jaqueta, camiseta, calca, tenis }: cor ou null (a do modelo). Devolve a textura do corpo (RGBA) */
export function pintarCorpo(a) {
    const { C, bm } = O, o = new Uint8ClampedArray(C), soma = {}, P = new Uint8Array(N * N), nomes = ["maos", "tenis", "calca", "camiseta", "jaqueta"]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, n = peca((x + .5) / N, (y + .5) / N), l = lum(C[i * 4], C[i * 4 + 1], C[i * 4 + 2]); P[i] = nomes.indexOf(n); if (l > 14) (soma[n] = soma[n] || new Uint32Array(256))[l | 0]++; }
    /* o claro de cada peça (70% dos pontos são mais escuros) vale a cor escolhida */ const med = nomes.map(n => { const h = soma[n]; let t = h.reduce((a, b) => a + b, 0) * .7, k = 0; while (t > 0) t -= h[k++]; return Math.max(20, k); }), cor = nomes.map(n => n === "maos" ? a.pele : a[n]), claro = suave(60, 170, lum(...a.pele)), lm = lum(...bm), tom = tomDaPele(a.pele).map(x => x ** (1 / 2.2)); /* a cabeça leva o mesmo tom no material */ for (let i = 0; i < N * N; i++) {
        const p = P[i], c = cor[p]; if (!c) continue; const r = C[i * 4], g = C[i * 4 + 1], b = C[i * 4 + 2], l = lum(r, g, b); if (!p) { const f = Math.pow(lim(l / lm, .12, 2.2), 1 - claro * .55); for (let k = 0; k < 3; k++) o[i * 4 + k] = c[k] * f * tom[k]; continue; }
        /* botões e costuras douradas ficam */ const our = p === 4 ? suave(28, 60, r - b) : 0, f = p === 1 && l < 70 ? l / med[p] : Math.pow(lim(l / med[p], .1, 2.6), .8); for (let k = 0; k < 3; k++) o[i * 4 + k] = c[k] * f * (1 - our) + C[i * 4 + k] * our;
    } return o;
}
export const corDoModelo = () => O.bm;
