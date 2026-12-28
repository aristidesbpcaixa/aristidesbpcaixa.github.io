/* =====================================================================
   kit — nucleo/rosto/montar.js
   Faz a cabeça do personagem ficar parecida com a pessoa: forma (deformar) e pele (pintarPele). Sem foto, usa o rosto do modelo com a cor escolhida.
   Medidas da geometria parada: x = lado, z = altura (chão em 0), -y = frente, em centímetros.
   Só faz contas (não usa a página nem a cena), por isso a pintura roda em segundo plano, no oficina.js. Fotos e texturas entram como { data, width, height }.
   ===================================================================== */
import { PARES, AJUSTE, PERFIL, CRANIO } from "./aristides.js";
const lim = (x, a, b) => x < a ? a : x > b ? b : x, suave = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/* chapa fina: passa pelos pontos dados e fica lisa no resto */
export function chapa(P, V, macio = .02) {
    const n = P.length, N = n + 3, K = V[0].length, U = r2 => r2 < 1e-9 ? 0 : r2 * Math.log(r2) * .5, A = Array.from({ length: N }, () => new Float64Array(N + K)); for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i][j] = U((P[i][0] - P[j][0]) ** 2 + (P[i][1] - P[j][1]) ** 2) + (i === j ? macio : 0); A[i][n] = A[n][i] = 1; A[i][n + 1] = A[n + 1][i] = P[i][0]; A[i][n + 2] = A[n + 2][i] = P[i][1]; for (let k = 0; k < K; k++) A[i][N + k] = V[i][k]; }
    for (let c = 0; c < N; c++) { let p = c; for (let r = c + 1; r < N; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; const q = A[c][c] || 1e-12; for (let r = 0; r < N; r++) { if (r === c) continue; const f = A[r][c] / q; if (f) for (let k = c; k < N + K; k++) A[r][k] -= f * A[c][k]; } }
    const W = A.map((l, i) => Array.from({ length: K }, (_, k) => l[N + k] / (l[i] || 1e-12))); return (x, z, s) => { for (let k = 0; k < K; k++) s[k] = W[n][k] + W[n + 1][k] * x + W[n + 2][k] * z; for (let i = 0; i < n; i++) { const u = U((x - P[i][0]) ** 2 + (z - P[i][1]) ** 2); if (u) for (let k = 0; k < K; k++) s[k] += W[i][k] * u; } return s; };
}
/* o que é cada parte da malha da cabeça, pelo lugar na textura */
export const ehOlho = (u, v) => u > .195 && u < .36 && v < .165, ehBoca = (u, v) => u < .195 && v < .4;

/* molde = { pos, nor, uv, tri } da malha parada. Devolve { pos, nor } com a cabeça do Aristides */
export const ORELHA = (x, y, z) => suave(7.5, 8.05, Math.abs(x)) * (1 - suave(1.3, 1.6, y)) * suave(162.8, 165.6, z) * (1 - suave(169, 169.3, z));
/* medidas do rosto que têm botão: [nome, texto, grupo] */
export const MEDIDAS = [["largura", "Largura do rosto", "Rosto"], ["maxilar", "Largura do maxilar", "Rosto"], ["queixo", "Largura do queixo", "Rosto"], ["comprido", "Altura do queixo", "Rosto"], ["cabecaL", "Largura da cabeça", "Cabeça"], ["cabecaA", "Altura da cabeça", "Cabeça"], ["olhosA", "Altura dos olhos", "Olhos"], ["olhosD", "Distância dos olhos", "Olhos"], ["olhosT", "Tamanho dos olhos", "Olhos"], ["sobr", "Altura da sobrancelha", "Olhos"], ["narizL", "Largura do nariz", "Nariz"], ["narizA", "Altura do nariz", "Nariz"], ["narizF", "Nariz para a frente", "Nariz"], ["bocaL", "Largura da boca", "Boca"], ["bocaA", "Altura da boca", "Boca"], ["labios", "Grossura dos lábios", "Boca"], ["cantos", "Cantos da boca", "Boca"], ["orelhaT", "Tamanho das orelhas", "Orelhas"], ["orelhaA", "Altura das orelhas", "Orelhas"], ["orelhaD", "Abertura das orelhas", "Orelhas"]];
/* só passam nomes conhecidos e números inteiros de -10 a 10; zero não é guardado */
export function conferirMolde(m) { const r = {}; if (m && typeof m === "object") for (const [k] of MEDIDAS) { const v = Object.hasOwn(m, k) ? Math.round(m[k]) : 0; if (v && Math.abs(v) <= 10) r[k] = v; } return r; }
/* anda com os pontos já no rosto pronto. As contas são largas e suaves, para o rosto nunca quebrar; o olho anda inteiro, sem amassar */
function moldar(r, usa, M, m) {
    const f = {}; for (const [k] of MEDIDAS) f[k] = (m[k] || 0) / 10; const g = (...d) => Math.exp(-d.reduce((s, x) => s + x * x, 0));
    const anda = (p, ore, olho) => {
        let [x, y, z] = p; const s = Math.sign(x), X = Math.abs(x), fr = 1 - suave(-9, -5, y), E = olho ? 1 : g((X - 3.35) / 2.3, (z - 168.5) / 1.35) * fr; let dx = 0, dy = 0, dz = 0;
        dx += x * (.1 * f.largura * suave(153, 159, z) * (1 - suave(171, 178, z)) + .13 * f.maxilar * g((z - 160.3) / 2.6) * (1 - suave(-1, 4, y)) + .22 * f.queixo * g((z - 157.4) / 1.7) * (1 - suave(-7, -3, y)) + .1 * f.cabecaL * suave(169.3, 173.5, z + 3 * suave(1, 5, y)) * suave(158, 163, z)); dz -= 1.1 * f.comprido * (1 - suave(156.8, 161, z)) * suave(150.5, 155, z) * (1 - suave(-3, 2, y)); dz += 1.5 * f.cabecaA * suave(171, 180, z);
        dz += .6 * f.olhosA * E; dx += s * .32 * f.olhosD * E; if (!olho) { dx += (X - 3.35) * s * .22 * f.olhosT * E; dz += (z - 168.5) * .22 * f.olhosT * E; dz += .5 * f.sobr * g((X - 3.3) / 2.6, (z - 170.2) / .95) * fr; }
        const n = g(X / 1.9, (z - 165) / 1.5) * fr, b = g(x / 3.3, (z - 161.4) / 1.6) * fr; dx += x * (.3 * f.narizL * n + .2 * f.bocaL * b); dz += .6 * f.narizA * n + .6 * f.bocaA * b; dy -= .8 * f.narizF * g(X / 1.6, (z - 165.8) / 2) * fr; dz += (z - 161.4) * .4 * f.labios * g(x / 2.9, (z - 161.4) / 1.4) * fr + .4 * f.cantos * g((X - 2.5) / 1.1, (z - 161.5) / 1.3) * fr;
        if (ore) { dx += ore * (s * .9 * f.orelhaD + (X - 7) * s * .25 * f.orelhaT); dy += ore * (y + 2.6) * .25 * f.orelhaT; dz += ore * (.9 * f.orelhaA + (z - 166.3) * .25 * f.orelhaT); } return [dx, dy, dz];
    }, cen = [-1, 1].map(l => { let n = 0; const c = [0, 0, 0]; for (const i of usa) if (ehOlho(M.uv[i * 2], M.uv[i * 2 + 1]) && Math.sign(M.pos[i * 3]) === l) { n++; for (let k = 0; k < 3; k++) c[k] += r[i * 3 + k]; } return c.map(v => v / (n || 1)); }), cd = cen.map(c => anda(c, 0, true));
    for (const i of usa) { const x = M.pos[i * 3], y = M.pos[i * 3 + 1], z = M.pos[i * 3 + 2], p = [r[i * 3], r[i * 3 + 1], r[i * 3 + 2]]; let d; if (ehOlho(M.uv[i * 2], M.uv[i * 2 + 1])) { const l = x < 0 ? 0 : 1; d = cd[l].map((v, k) => v + (p[k] - cen[l][k]) * ((f.olhosT > 0 ? .08 : .22) * f.olhosT + (k ? 0 : .1 * f.largura - .04 * Math.abs(f.olhosD)))); } else d = anda(p, suave(7.2, 7.8, Math.abs(x)) * (1 - suave(1.3, 1.9, y)) * suave(-3.3, -2.4, y) * suave(160.5, 163, z) * (1 - suave(169.3, 170.4, z)), false); for (let k = 0; k < 3; k++) r[i * 3 + k] += d[k]; }
}
export function deformar(M, molde) {
    const P = [], V = []; for (const [x, z, X, Z] of PARES) for (const s of x ? [-1, 1] : [1]) { P.push([x * s, z]); V.push([(X - x) * s, Z - z]); } const f = chapa(P, V), s = [0, 0], r = M.pos.slice(), n = M.nor.slice(), usa = new Set(M.tri), olho = [-1, 1].map(l => f(l * 3.4, 168.6, []).slice());
    for (const i of usa) {
        const x = M.pos[i * 3], y = M.pos[i * 3 + 1], z = M.pos[i * 3 + 2]; if (ehOlho(M.uv[i * 2], M.uv[i * 2 + 1])) { const d = olho[x < 0 ? 0 : 1]; r[i * 3] += d[0]; r[i * 3 + 2] += d[1]; continue; }
        const w = (1 - suave(-3, 3, y)) * suave(147.5, 151.5, z), fino = -x * .125 * suave(156, 164, z); f(x, z, s); r[i * 3] += lim(s[0], -2.4, 2.4) * w + fino * (1 - w) + Math.sign(x) * 2.1 * (1 - .5 * suave(167.4, 169.1, z)) * suave(-2.7, .9, y) * ORELHA(x, y, z); r[i * 3 + 2] += lim(s[1], -2.4, 2.4) * w + .5 * suave(7.3, 7.9, Math.abs(x)) * (1 - suave(1.4, 1.8, y)) * suave(-3.3, -2.3, y) * suave(160.5, 162.5, z) * (1 - suave(169.3, 170.2, z)); if (y < -3) for (const [pz, lx, lz, q] of PERFIL) r[i * 3 + 1] += q * Math.exp(-((x / lx) ** 2) - ((z - pz) / lz) ** 2) * suave(-3, -8, y);
        /* orelha mais estreita vista de lado */ r[i * 3 + 1] -= (y + .2) * .2 * ORELHA(x, y, z);
        /* o crânio: cada ponto acima das sobrancelhas e atrás das orelhas vai para a forma redonda */
        const K = CRANIO, X = r[i * 3], Y = r[i * 3 + 1] - K.y, Z = r[i * 3 + 2] - K.z, lo = 169.3 - 7 * suave(2, 6, y), wk = suave(lo, lo + 2.2 + 2 * suave(2, 6, y), z) * (1 - ORELHA(x, y, z)); if (wk > 0) { const q = 2.45, g = Math.pow(Math.pow(Math.hypot(X / K.l, Y / (Y < 0 ? K.f : K.t)), q) + Math.pow(Math.abs(Z) / (Z < 0 ? K.b : K.c), q), 1 / q) || 1, e = 1 + (1 / g - 1) * wk; r[i * 3] = X * e; r[i * 3 + 1] = Y * e + K.y; r[i * 3 + 2] = Z * e + K.z; }
    }
    /* acerto fino, medido na foto dele: cada ponto [x, z] do rosto já pronto anda [lado, frente, altura] em milímetros */
    if (AJUSTE.length) { const p = [], v = []; for (const [x, z, a, b, c] of AJUSTE) for (const l of x > .15 ? [-1, 1] : [1]) { p.push([x * l, z]); v.push([x > .15 ? a * l / 10 : 0, b / 10, c / 10]); } const g = chapa(p, v, 2), t = [0, 0, 0], ol = [-1, 1].map(l => g(l * 3.35, 168.5, []).slice()); for (const i of usa) { let w = 1, d; if (ehOlho(M.uv[i * 2], M.uv[i * 2 + 1])) d = ol[M.pos[i * 3] < 0 ? 0 : 1]; else { const y = r[i * 3 + 1], z = r[i * 3 + 2]; w = (1 - suave(-6, -.5, y)) * suave(151, 156, z) * (1 - suave(174, 179.5, z)); if (!w) continue; d = g(r[i * 3], z, t); } for (let k = 0; k < 3; k++) r[i * 3 + k] += lim(d[k], -.9, .9) * w; } }
    if (molde && Object.keys(molde).length) moldar(r, usa, M, molde);
    /* a luz segue a forma nova: a direção de cada ponto gira o mesmo tanto que as faces giraram */
    const soma = p => { const m = new Map(), k = i => Math.round(M.pos[i * 3] * 200) + "," + Math.round(M.pos[i * 3 + 1] * 200) + "," + Math.round(M.pos[i * 3 + 2] * 200); for (let t = 0; t < M.tri.length; t += 3) { const [a, b, c] = [M.tri[t] * 3, M.tri[t + 1] * 3, M.tri[t + 2] * 3], ax = p[b] - p[a], ay = p[b + 1] - p[a + 1], az = p[b + 2] - p[a + 2], bx = p[c] - p[a], by = p[c + 1] - p[a + 1], bz = p[c + 2] - p[a + 2], q = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx]; for (let e = 0; e < 3; e++) { const h = k(M.tri[t + e]), l = m.get(h) || [0, 0, 0]; l[0] += q[0]; l[1] += q[1]; l[2] += q[2]; m.set(h, l); } } return i => { const l = m.get(k(i)), d = Math.hypot(...l) || 1; return l.map(v => v / d); }; }, A = soma(M.pos), B = soma(r);
    for (const i of usa) { if (ehOlho(M.uv[i * 2], M.uv[i * 2 + 1])) continue; const a = A(i), b = B(i), q = [0, 1, 2].map(k => n[i * 3 + k] + b[k] - a[k]), d = Math.hypot(...q) || 1; for (let k = 0; k < 3; k++) n[i * 3 + k] = q[k] / d; } return { pos: r, nor: n };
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
    const d = base, m = new Float32Array(N * N); for (let i = 0; i < N * N; i++) if (tem[i] === 1) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], ros = Math.hypot(x / 6.1, (z - 162) / 11.5) < 1 && y < -5; m[i] = ros || z < 153 || y < -9.7 || y < -.5 && z < 160 ? 0 : 1 - suave(38, 62, lum(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])); /* a linha do cabelo do Aristides é mais baixa */ if (y < -1) m[i] = Math.max(m[i], suave(174.9, 175.6, z + .02 * x + .25 * Math.sin(x * 7) + .2 * Math.sin(x * 17)), /* e as têmporas têm cabelo */ suave(6.75, 7.15, Math.abs(x) + .12 * Math.sin(z * 5)) * suave(168.6, 169.6, z)); } const cob = new Float32Array(N * N); for (let i = 0; i < N * N; i++) cob[i] = tem[i] === 1 ? 1 : 0; const pelo = borrar(m, N, 10), cb = borrar(cob, N, 10); for (let i = 0; i < N * N; i++) pelo[i] = suave(.3, .85, pelo[i] / Math.max(.02, cb[i])); const cru = borrar(m, N, 3); return mapa = { pos, nor, tem, pelo, cru };
}
function borrar(m, n, r) { const t = new Float32Array(m.length), s = new Float32Array(m.length); for (let y = 0; y < n; y++) { let a = 0; for (let x = -r; x < n; x++) { if (x + r < n) a += m[y * n + x + r]; if (x - r - 1 >= 0) a -= m[y * n + x - r - 1]; if (x >= 0) t[y * n + x] = a / (2 * r + 1); } } for (let x = 0; x < n; x++) { let a = 0; for (let y = -r; y < n; y++) { if (y + r < n) a += t[(y + r) * n + x]; if (y - r - 1 >= 0) a -= t[(y - r - 1) * n + x]; if (y >= 0) s[y * n + x] = a / (2 * r + 1); } } return s; }
const mediana = l => l.sort((a, b) => a - b)[l.length >> 1] || 0;
/* ---------------- trabalho ---------------- */
let O = null; /* molde: { pos, nor, uv, tri, triCorpo }; cabeca e corpo: os pontos (RGBA) das duas texturas do modelo, 1024 x 1024 */
export function preparar(molde, cabeca, corpo) { const Q = mapear(molde, cabeca), m = [[], [], []]; for (let i = 0; i < N * N; i += 7) if (Q.tem[i] === 1 && Q.pos[i * 3 + 1] < -8 && Math.abs(Q.pos[i * 3 + 2] - 164) < 2 && Math.abs(Q.pos[i * 3]) > 3.5) for (let k = 0; k < 3; k++) m[k].push(cabeca[i * 4 + k]); O = { M: molde, B: cabeca, C: corpo, Q, bm: m.map(mediana) }; return Q.pelo; }
export const interno = () => O, ler01 = { varrer, borrar, mediana, lum, lim, suave, N };
/* onde nasce cabelo (0 a 1) num ponto da textura */
let doPelo = null; export const usarPelo = p => { doPelo = p; }, temCabelo = (u, v) => doPelo ? doPelo[lim(v * N | 0, 0, N - 1) * N + lim(u * N | 0, 0, N - 1)] : 0;

/* a parte da textura que vem da foto: um recorte com a cor (já sem a cor geral da pele) e, no canal alfa, quanto ela vale */
export const RECORTE = { x: 176, y: 336, l: 672, a: 576 };
/* barba pintada, para quem não usa foto (ou quer mais barba que na foto) */
export const BARBAS = { dele: "Do Aristides", nenhuma: "Sem barba", rala: "Rala", curta: "Curta", cheia: "Cheia", bigode: "Bigode", cavanhaque: "Cavanhaque" };
/* quanto de barba nasce em cada ponto do rosto (medidas do modelo). Serve para a sombra na pele e para os fios (cabelo.js) */
export function barbaEm(tipo, x, y, z) {
    const X = Math.abs(x), labio = 1 - suave(1, 1.14, Math.hypot(x / 2.95, (z - 161.8) / (z > 161.8 ? 1.2 : 1.35))), t = suave(-1.5, -11, y), nariz = 1 - suave(164, 164.5, z);
    /* bigode: cheio no meio e caindo um pouco nas pontas */ const mz = 163.55 - .125 * X * X, big = (1 - suave(.62, 1.05, Math.abs(z - mz) / (1.15 - .1 * X))) * (1 - suave(3.1, 3.6, X)) * nariz * suave(-9.5, -10.4, y) * (.75 + .25 * suave(0, .5, X)); if (tipo === "bigode") return big * (1 - labio);
    /* cavanhaque: anel em volta da boca, queixo e a mosca embaixo do lábio */ const fora = 1 - suave(.9, 1.04, Math.hypot(x / 4.25, (z - 160) / 4.7)), dentro = 1 - suave(.92, 1.12, Math.hypot(x / 2.95, (z - 161.4) / 2.35)), mosca = (1 - suave(.5, 1, X)) * (1 - suave(160.6, 161, z)), baixo = (1 - suave(3, 3.9, X)) * (1 - suave(158, 158.8, z)) * suave(153.8, 155.4, z), anel = Math.max(fora * (1 - dentro) * (1 - suave(163, 164, z)), mosca * fora, baixo) * suave(-6.5, -8, y); if (tipo === "cavanhaque") return Math.max(big, anel) * (1 - labio);
    const onda = .22 * Math.sin(X * 5) + .15 * Math.sin(X * 11 + z), teto = 168.4 - 6.4 * Math.pow(t, .62) + onda, lado = (1 - suave(teto - 1.1, teto + .5, z)) * suave(156, 157.4, z + t * 1.2) * (1 - suave(-3, -1.8, y)) * (1 - .75 * (1 - suave(.75, 1.05, Math.hypot((X - 2.2) / 1.3, (z - 159.9) / 1)))); return Math.max(big, lado) * (1 - labio) * ({ dele: .9, rala: .85, curta: .85, cheia: .97 }[tipo] || 0);
}
/* onde fica a barba da foto: nessa parte entra pele lisa quando a pessoa escolhe outra barba */
const rapar = (x, y, z) => { const X = Math.abs(x), t = suave(-1.5, -11, y), labio = 1 - suave(1, 1.22, Math.hypot(x / 2.75, (z - 161.75) / 1.15)), teto = 169.2 - 6 * Math.pow(t, .7); return Math.max((1 - suave(teto - .3, teto + 1.3, z)) * (1 - suave(-3.9, -3, y)) * (1 - suave(154.5, 151, z)), (1 - suave(164, 164.5, z)) * (1 - suave(3.4, 4.2, X)) * suave(-8, -9.5, y)) * (1 - labio); };
/* sem cabelo, a testa de cima e as têmporas usam pele lisa: na foto ali já começa o cabelo */
const careca = (x, z) => Math.max(suave(172.2, 174.2, z), suave(4, 5.8, Math.abs(x)) * suave(167.4, 169.6, z));
/* a = { pele, olhos, raiz: cor do cabelo rente à pele ou null, barba, corBarba }; cam = { d, ref } ou null. Devolve a textura da cabeça (RGBA) */
export function pintarCabeca(a, cam) {
    const { B, Q, bm } = O, o = new Uint8ClampedArray(N * N * 4), claro = suave(60, 170, lum(...a.pele)), ex = 1 - claro * .55, lm = lum(...bm), s = [0, 0, 0], C = RECORTE, tipo = a.barba !== "nenhuma" && a.barba !== "dele" && a.barba, liso = a.barba !== "dele", acaso = i => Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1);
    for (let i = 0; i < N * N; i++) {
        const t = Q.tem[i], X = i % N, Y = i / N | 0, l = lum(B[i * 4], B[i * 4 + 1], B[i * 4 + 2]); if (t === 1 || !t && i > N * N * .27) { /* os detalhes do modelo, com menos contraste nas peles claras */ const h = Q.pelo[i], hc = lim(Q.cru[i] * 1.6, h, 1), f = Math.pow(lim(l / lm, .3, 2.2), ex) * (1 - hc) + hc * .97, r = h > .004 && a.raiz ? h : 0, cal = !a.raiz && t === 1 ? careca(Q.pos[i * 3], Q.pos[i * 3 + 2]) : 0, ru = r ? .72 + .5 * acaso(i) : 0, rp = liso && t === 1 ? .85 * rapar(Q.pos[i * 3], Q.pos[i * 3 + 1], Q.pos[i * 3 + 2]) : 0; for (let k = 0; k < 3; k++) { s[k] = a.pele[k] * (f + (.97 - f) * Math.max(rp * (1 - h), cal)); if (r) s[k] += (a.raiz[k] * ru - s[k]) * r; else if (h > .004 && t === 1) /* careca: a sombra de quem raspou */ s[k] *= 1 - h * [.17, .1, .06][k] * (1.15 - .85 * suave(174, 178.5, Q.pos[i * 3 + 2])) * suave(-10, -5, Q.pos[i * 3 + 1]) * (.7 + .6 * acaso(i)); } }
        else { const br = t === 2 || !t && X > .2 * N && X < .36 * N ? [.8, .76, .72] : [1, 1, 1]; for (let k = 0; k < 3; k++) s[k] = B[i * 4 + k] * br[k]; if (a.olhos && (t === 2 || !t && X > .2 * N && X < .36 * N)) { /* íris: do marrom para a cor escolhida */ const q = suave(.0185, .0165, Math.hypot(X / N - .2625, Y / N - .067)); if (q > 0) for (let k = 0; k < 3; k++) s[k] += (lim(a.olhos[k] * lim(l / 62, .05, 1.5), 0, 255) - s[k]) * q; } }
        if (cam && cam.liso && liso && t === 1 && X >= C.x && X < C.x + C.l && Y >= C.y && Y < C.y + C.a) { const j = ((Y - C.y) * C.l + X - C.x) * 4, w = cam.liso[j + 3] / 255 * rapar(Q.pos[i * 3], Q.pos[i * 3 + 1], Q.pos[i * 3 + 2]), g = .975 + .05 * acaso(i); if (w > .004) for (let k = 0; k < 3; k++) s[k] += (cam.liso[j + k] * g * a.pele[k] / Math.max(8, cam.ref[k]) - s[k]) * w; }
        if (cam && X >= C.x && X < C.x + C.l && Y >= C.y && Y < C.y + C.a) { const j = ((Y - C.y) * C.l + X - C.x) * 4, w = cam.d[j + 3] / 255 * (liso && t === 1 ? 1 - rapar(Q.pos[i * 3], Q.pos[i * 3 + 1], Q.pos[i * 3 + 2]) : 1) * (a.raiz || t !== 1 ? 1 : 1 - careca(Q.pos[i * 3], Q.pos[i * 3 + 2])); if (w > .004) for (let k = 0; k < 3; k++) s[k] += (cam.d[j + k] * a.pele[k] / Math.max(8, cam.ref[k]) - s[k]) * w; }
        if (tipo && t === 1) { const m = barbaEm(tipo, Q.pos[i * 3], Q.pos[i * 3 + 1], Q.pos[i * 3 + 2]); if (m > .01) { /* por baixo dos fios, a sombra deles na pele */ const g = acaso(i * 3 + 1), w = m * (tipo === "rala" ? .4 + .25 * g : tipo === "dele" ? .4 + .4 * g : .6 + .35 * g); for (let k = 0; k < 3; k++) s[k] += (a.corBarba[k] * (.7 + .6 * g) - s[k]) * w; } }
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
/* malha mais fina e redonda: divide cada triângulo em quatro e leva os pontos novos para a curva. A = { nome: { d: números, n: por ponto } }, com position, normal, uv, skinIndex e skinWeight */
export function subdividir(A, tri, uv) {
    const P = A.position.d, V = P.length / 3, k3 = i => Math.round(P[i * 3] * 200) + "," + Math.round(P[i * 3 + 1] * 200) + "," + Math.round(P[i * 3 + 2] * 200), jun = Array.from({ length: V }), no = new Map(); for (const i of tri) if (!jun[i]) jun[i] = k3(i);
    for (let t = 0; t < tri.length; t += 3) { const [a, b, c] = [tri[t] * 3, tri[t + 1] * 3, tri[t + 2] * 3], u = [0, 1, 2].map(e => P[b + e] - P[a + e]), v = [0, 1, 2].map(e => P[c + e] - P[a + e]), q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (let e = 0; e < 3; e++) { const l = no.get(jun[tri[t + e]]) || [0, 0, 0]; for (let w = 0; w < 3; w++) l[w] += q[w]; no.set(jun[tri[t + e]], l); } } for (const l of no.values()) { const d = Math.hypot(...l) || 1; l[0] /= d; l[1] /= d; l[2] /= d; }
    const usos = new Map(), ar = (a, b) => jun[a] < jun[b] ? jun[a] + "|" + jun[b] : jun[b] + "|" + jun[a]; for (let t = 0; t < tri.length; t += 3) for (let e = 0; e < 3; e++) { const h = ar(tri[t + e], tri[t + (e + 1) % 3]); usos.set(h, (usos.get(h) || 0) + 1); }
    const novos = new Map(), par = [], mm = (a, b) => { const h = a < b ? a * V + b : b * V + a; let i = novos.get(h); if (i === undefined) { i = V + par.length; par.push(a < b ? [a, b] : [b, a]); novos.set(h, i); } return i; }, I = []; for (let t = 0; t < tri.length; t += 3) { const [a, b, c] = [tri[t], tri[t + 1], tri[t + 2]], x = mm(a, b), y = mm(b, c), z = mm(c, a); I.push(a, x, z, x, b, y, z, y, c, x, y, z); }
    const S = {}; for (const n in A) { const { d, n: k } = A[n], r = new Float32Array((V + par.length) * k); r.set(d); if (!/^skin/.test(n)) par.forEach(([a, b], i) => { for (let e = 0; e < k; e++) r[(V + i) * k + e] = (d[a * k + e] + d[b * k + e]) / 2; }); S[n] = r; }
    par.forEach(([a, b], i) => {
        const o = V + i, m = [0, 1, 2].map(e => S.position[o * 3 + e]), u = uv[a * 2], v = uv[a * 2 + 1]; if (usos.get(ar(a, b)) > 1 && !ehOlho(u, v) && !ehBoca(u, v)) for (const q of [a, b]) { const n = no.get(jun[q]), d = (m[0] - P[q * 3]) * n[0] + (m[1] - P[q * 3 + 1]) * n[1] + (m[2] - P[q * 3 + 2]) * n[2]; for (let e = 0; e < 3; e++) S.position[o * 3 + e] -= d * n[e] * .36; }
        const l = Math.hypot(S.normal[o * 3], S.normal[o * 3 + 1], S.normal[o * 3 + 2]) || 1; for (let e = 0; e < 3; e++) S.normal[o * 3 + e] /= l;
        const w = new Map(); for (const q of [a, b]) for (let e = 0; e < 4; e++) { const p = A.skinWeight.d[q * 4 + e]; if (p > 0) w.set(A.skinIndex.d[q * 4 + e], (w.get(A.skinIndex.d[q * 4 + e]) || 0) + p); } const f = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), so = f.reduce((x, y) => x + y[1], 0) || 1; f.forEach(([j, p], e) => { S.skinIndex[o * 4 + e] = j; S.skinWeight[o * 4 + e] = p / so; });
    }); return { atr: S, tri: I };
}
export const corDoModelo = () => O.bm;
