/* =====================================================================
   kit — nucleo/rosto/montar.js
   Faz a cabeça do personagem ficar parecida com a pessoa: forma (deformar) e pele (pintarPele). Sem foto, usa o rosto do modelo com a cor escolhida.
   Medidas da geometria parada: x = lado, z = altura (chão em 0), -y = frente, em centímetros.
   Só faz contas (não usa a página nem a cena), por isso a pintura roda em segundo plano, no oficina.js. Fotos e texturas entram como { data, width, height }.
   ===================================================================== */
import { PARES, PERFIL } from "./aristides.js";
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
export const ORELHA = (x, y, z) => suave(7.5, 8.05, Math.abs(x)) * (1 - suave(1.3, 1.6, y)) * suave(163.1, 164.2, z) * (1 - suave(169, 169.3, z));
export function deformar(M) {
    const P = [], V = []; for (const [x, z, X, Z] of PARES) for (const s of x ? [-1, 1] : [1]) { P.push([x * s, z]); V.push([(X - x) * s, Z - z]); } const f = chapa(P, V), s = [0, 0], r = M.pos.slice(), n = M.nor.slice(), usa = new Set(M.tri), olho = [-1, 1].map(l => f(l * 3.4, 168.6, []).slice());
    for (const i of usa) {
        const x = M.pos[i * 3], y = M.pos[i * 3 + 1], z = M.pos[i * 3 + 2]; if (ehOlho(M.uv[i * 2], M.uv[i * 2 + 1])) { const d = olho[x < 0 ? 0 : 1]; r[i * 3] += d[0]; r[i * 3 + 2] += d[1]; continue; }
        const w = (1 - suave(-3, 3, y)) * suave(147.5, 151.5, z), fino = -x * .125 * suave(156, 164, z); f(x, z, s); r[i * 3] += lim(s[0], -2.4, 2.4) * w + fino * (1 - w) + Math.sign(x) * 1.75 * suave(-2.7, .9, y) * ORELHA(x, y, z); r[i * 3 + 2] += lim(s[1], -2.4, 2.4) * w; if (y < -3) for (const [pz, lx, lz, q] of PERFIL) r[i * 3 + 1] += q * Math.exp(-((x / lx) ** 2) - ((z - pz) / lz) ** 2) * suave(-3, -8, y);
    }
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
    const d = base, m = new Float32Array(N * N); for (let i = 0; i < N * N; i++) if (tem[i] === 1) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], ros = Math.hypot(x / 6.1, (z - 162) / 11.5) < 1 && y < -5; m[i] = ros || z < 153 || y < -9.7 || y < -.5 && z < 160 ? 0 : 1 - suave(38, 62, lum(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])); /* a linha do cabelo do Aristides é mais baixa */ if (y < -1) m[i] = Math.max(m[i], suave(174.9, 175.6, z + .02 * x + .25 * Math.sin(x * 7) + .2 * Math.sin(x * 17))); } const cob = new Float32Array(N * N); for (let i = 0; i < N * N; i++) cob[i] = tem[i] === 1 ? 1 : 0; const pelo = borrar(m, N, 10), cb = borrar(cob, N, 10); for (let i = 0; i < N * N; i++) pelo[i] = suave(.3, .85, pelo[i] / Math.max(.02, cb[i])); const cru = borrar(m, N, 3); return mapa = { pos, nor, tem, pelo, cru };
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
function barbaEm(tipo, x, y, z) {
    const X = Math.abs(x), labio = 1 - suave(1, 1.25, Math.hypot(x / 2.6, (z - 161.75) / 1.05)), t = suave(-1.5, -11, y), big = (1 - suave(2.9, 3.7, X)) * suave(162.2, 162.8, z - .12 * X) * (1 - suave(163.7, 164.3, z + .25 * X)) * suave(-10.5, -11.5, y); if (tipo === "bigode") return big * (1 - labio);
    const qx = (1 - suave(2.2, 3.3, X)) * (1 - suave(161, 161.8, z)) * suave(154.5, 156.5, z) * suave(-8, -10, y), canto = (1 - suave(.45, .9, Math.abs(X - 3))) * suave(159.5, 160.5, z) * (1 - suave(163, 163.8, z)) * suave(-9.5, -10.5, y); if (tipo === "cavanhaque") return Math.max(big, qx, canto) * (1 - labio);
    const teto = 168.2 - 6.2 * Math.pow(t, .7), lado = (1 - suave(teto - .9, teto + .7, z)) * suave(152.6, 155.2, z + t * 1.2) * (1 - suave(-2.6, -1, y)); return Math.max(big, lado, canto) * (1 - labio) * ({ rala: .5, curta: .82, cheia: .97 }[tipo] || 0);
}
/* onde fica a barba da foto: nessa parte entra pele lisa quando a pessoa escolhe outra barba */
const rapar = (x, y, z) => { const X = Math.abs(x), t = suave(-1.5, -11, y), labio = 1 - suave(1, 1.22, Math.hypot(x / 2.75, (z - 161.75) / 1.15)), teto = 169.2 - 6 * Math.pow(t, .7); return Math.max((1 - suave(teto - .3, teto + 1.3, z)) * suave(0, .6, X - (t > .8 ? 1.2 : 0)), (1 - suave(164, 164.5, z)) * (1 - suave(3.4, 4.2, X)) * suave(-8, -9.5, y)) * (1 - labio); };
/* a = { pele, olhos, raiz: cor do cabelo rente à pele ou null, barba, corBarba }; cam = { d, ref } ou null. Devolve a textura da cabeça (RGBA) */
export function pintarCabeca(a, cam) {
    const { B, Q, bm } = O, o = new Uint8ClampedArray(N * N * 4), claro = suave(60, 170, lum(...a.pele)), ex = 1 - claro * .55, lm = lum(...bm), s = [0, 0, 0], C = RECORTE, tipo = a.barba !== "nenhuma" && a.barba !== "dele" && a.barba, liso = a.barba !== "dele", acaso = i => Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1);
    for (let i = 0; i < N * N; i++) {
        const t = Q.tem[i], X = i % N, Y = i / N | 0, l = lum(B[i * 4], B[i * 4 + 1], B[i * 4 + 2]); if (t === 1 || !t && i > N * N * .27) { /* os detalhes do modelo, com menos contraste nas peles claras */ const h = Q.pelo[i], hc = lim(Q.cru[i] * 1.6, h, 1), f = Math.pow(lim(l / lm, .3, 2.2), ex) * (1 - hc) + hc * .97, r = h > .004 && a.raiz ? h : 0, ru = r ? .72 + .5 * acaso(i) : 0, rp = liso && t === 1 ? .75 * rapar(Q.pos[i * 3], Q.pos[i * 3 + 1], Q.pos[i * 3 + 2]) : 0; for (let k = 0; k < 3; k++) { s[k] = a.pele[k] * (f + (.97 - f) * rp * (1 - h)); if (r) s[k] += (a.raiz[k] * ru - s[k]) * r; } }
        else { const br = t === 2 || !t && X > .2 * N && X < .36 * N ? [.8, .76, .72] : [1, 1, 1]; for (let k = 0; k < 3; k++) s[k] = B[i * 4 + k] * br[k]; if (a.olhos && (t === 2 || !t && X > .2 * N && X < .36 * N)) { /* íris: do marrom para a cor escolhida */ const q = suave(.0185, .0165, Math.hypot(X / N - .2625, Y / N - .067)); if (q > 0) for (let k = 0; k < 3; k++) s[k] += (lim(a.olhos[k] * lim(l / 62, .05, 1.5), 0, 255) - s[k]) * q; } }
        if (cam && X >= C.x && X < C.x + C.l && Y >= C.y && Y < C.y + C.a) { const j = ((Y - C.y) * C.l + X - C.x) * 4, w = cam.d[j + 3] / 255 * (liso && t === 1 ? 1 - rapar(Q.pos[i * 3], Q.pos[i * 3 + 1], Q.pos[i * 3 + 2]) : 1); if (w > .004) for (let k = 0; k < 3; k++) s[k] += (cam.d[j + k] * a.pele[k] / Math.max(8, cam.ref[k]) - s[k]) * w; }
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
