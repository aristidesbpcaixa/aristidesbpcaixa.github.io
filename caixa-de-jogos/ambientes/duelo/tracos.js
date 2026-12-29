/* =====================================================================
   caixa de jogos — jogos/duelo/tracos.js
   Reconhece o desenho de um feitiço, sem IA e sem internet. Veio da Sala de Magia (VR/mod_19_arena.js), sem mudar os números.
     risco reto = faisca · círculo = escudo · triângulo = fogo · zigue-zague = gelo
   reconhecer([[x, y], ...]) devolve o nome ou null. Não usa a cena.
   ===================================================================== */
const { PI, max, abs, sin, cos } = Math;
const dist = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s); };
/* n pontos à mesma distância ao longo do traço (2D ou 3D) */
export function iguais(P, n) {
    let L = 0; for (let i = 1; i < P.length; i++) L += dist(P[i], P[i - 1]); const r = [P[0].slice()], passo = L / (n - 1); let falta = passo, i = 1, a = P[0];
    while (r.length < n - 1 && i < P.length) { const d = dist(P[i], a); if (d >= falta && d > 0) { const k = falta / d; a = a.map((x, j) => x + (P[i][j] - x) * k); r.push(a); falta = passo; } else { falta -= d; a = P[i++]; } }
    while (r.length < n) r.push(P[P.length - 1].slice()); return r;
}
const alisar = P => P.map((p, i) => i && i < P.length - 1 ? p.map((x, j) => (P[i - 1][j] + 2 * x + P[i + 1][j]) / 4) : p);
/* pontos 2D -> nome do feitiço ou null. Não depende do tamanho, da inclinação nem do sentido do desenho. */
/* se não entender, tenta de novo sem a sobra do começo ou do fim do traço */
export function reconhecer(P) { if (P.length < 5) return null; const Q = iguais(P, 60); for (const [a, b] of [[0, 60], [8, 60], [0, 52], [8, 52], [16, 60], [0, 44]]) { const r = ler1(Q.slice(a, b)); if (r) return r; } return null; }
function ler1(P) {
    if (P.length < 5) return null; const Q = alisar(alisar(iguais(P, 48))); let L = 0, A = 0; for (let i = 1; i < Q.length; i++) L += dist(Q[i], Q[i - 1]); if (!L) return null;
    const vao = dist(Q[0], Q[47]); if (vao / L > .88) return "faisca";
    /* curvas: soma as que viram para o mesmo lado; quando muda de lado começa outra */
    const C = iguais(Q, 26), viradas = []; let ant = null; const giros = [];
    for (let i = 1; i < C.length; i++) { const g = Math.atan2(C[i][1] - C[i - 1][1], C[i][0] - C[i - 1][0]); if (ant !== null) { let d = g - ant; d -= 2 * PI * Math.round(d / (2 * PI)); giros.push(d); const u = viradas[viradas.length - 1]; if (u && u.s === Math.sign(d)) u.v += abs(d); else viradas.push({ s: Math.sign(d), v: abs(d) }); } ant = g; }
    /* tremidas pequenas não contam como virada: junta com as vizinhas */
    const fortes = []; for (const v of viradas) { if (v.v < .5) continue; const u = fortes[fortes.length - 1]; if (u && u.s === v.s) u.v += v.v; else fortes.push({ s: v.s, v: v.v }); } const grandes = fortes.filter(v => v.v > .95);
    if (grandes.length >= 2 && vao / L > .12) return "gelo";
    const total = max(0, ...fortes.map(v => v.v)); if (total < 3 || vao / L > .3) return null;
    for (let i = 0; i < 48; i++) { const a = Q[i], b = Q[(i + 1) % 48]; A += a[0] * b[1] - b[0] * a[1]; } const redondo = 4 * PI * abs(A / 2) / (L + vao) ** 2;
    /* quanto das curvas está em poucas quinas: no triângulo, quase tudo */
    const g = giros.map(abs), j = g.map((x, i) => x + (g[i + 1] || 0)); let quinas = 0; for (let k = 0; k < 3; k++) { const i = j.indexOf(max(...j)); if (j[i] > .7) quinas += j[i]; for (let q = i - 1; q <= i + 1; q++) if (q >= 0 && q < j.length) j[q] = 0; }
    const canto = quinas / (g.reduce((a, b) => a + b, 0) || 1);
    return redondo < .7 && canto > .4 || redondo < .8 && canto > .62 ? "fogo" : redondo > .55 ? "escudo" : null;
}
/* desenho de cada feitiço, para ela traçar no ar e para o placar */
export const FORMA = {
    faisca: [[-1, -.25], [1, .25]], escudo: Array.from({ length: 33 }, (_, i) => [sin(i / 32 * 2 * PI), cos(i / 32 * 2 * PI)]),
    fogo: [[0, 1], [.95, -.7], [-.95, -.7], [0, 1]], gelo: [[-1, .6], [-.35, -.6], [.35, .6], [1, -.6]]
};
