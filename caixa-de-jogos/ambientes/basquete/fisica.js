/* caixa de jogos — jogos/basquete/fisica.js: bola, aro e tabela, em passos fixos. Veio da Sala de Magia, virada para as medidas do bloco: a cesta fica em -z, de frente para +z. */
import { qAxis, qMul, qNorm, add, sub, mul, dot, len, clamp, Q0 } from "cj/boliche/vetor";
const { abs, hypot, cos, sin, atan, atan2, tan, sqrt, min, max } = Math;
export const ARO = [0, 2.7, -2.2], RA = .2375, TUBO = .012, R = .12, TAB = { z: -2.45, y0: 2.525, y1: 3.575, x: .9 }, H = 1 / 240, TEMPO = 60;
const G = 9.8, DESCE = 1.25, AJUDA = { ideal: 1.9, forca: .16, lado: .22 }, MAO = { ganho: 1.75, forca: .22, lado: .2, mira: .75 };
/* lugares de arremesso: [x, z]. Além de 3 m vale 3 pontos */
export const PONTOS = [[0, .19], [1.4, -.61], [-1.4, -.61], [0, 1.34], [2.2, .59], [-2.15, .54]];
export const longe = s => hypot(ARO[0] - s[0], ARO[2] - s[1]), vale = s => longe(s) > 3 ? 3 : 2, frente = s => { const d = longe(s); return [(ARO[0] - s[0]) / d, 0, (ARO[2] - s[1]) / d]; };
export const naMao = s => add([s[0], 1.5, s[1]], mul(frente(s), .42));
/* f = força (1 = certa); a = desvio para o lado, em radianos */
export function arremessoDe(p, u, f, a) { const d = hypot(ARO[0] - p[0], ARO[2] - p[2]), h = ARO[1] - p[1], sobe = atan(2 * h / d + DESCE), v = sqrt(G * d * d / (2 * cos(sobe) ** 2 * (d * tan(sobe) - h))) * f, c = cos(a), n = sin(a), w = [u[0] * c - u[2] * n, 0, u[0] * n + u[2] * c]; return { p, v: [w[0] * v * cos(sobe), v * sin(sobe), w[2] * v * cos(sobe)] }; }
export const novaBola = l => ({ p: l.p.slice(), v: l.v.slice(), q: Q0, t: 0, tocou: false, fez: false, sons: [] });
export function passo(b) {
    const y = b.p[1]; b.t += H; b.v[1] -= G * H; b.p = add(b.p, mul(b.v, H)); const bate = (n, e, f, s) => { const k = dot(b.v, n); if (k >= 0) return; b.v = add(b.v, mul(n, -k * (1 + e))); b.v = add(mul(n, dot(b.v, n)), mul(sub(b.v, mul(n, dot(b.v, n))), f)); if (-k > .35) b.sons.push([s, -k]); };
    if (b.p[2] - R < TAB.z && b.p[2] > TAB.z - .12 && abs(b.p[0]) < TAB.x + .05 && b.p[1] > TAB.y0 - .05 && b.p[1] < TAB.y1 + .05) { b.p[2] = TAB.z + R; bate([0, 0, 1], .6, .92, 1); b.tocou = true; }
    const dx = b.p[0] - ARO[0], dz = b.p[2] - ARO[2], l = hypot(dx, dz);
    if (l > 1e-4 && abs(b.p[1] - ARO[1]) < R + TUBO) { const q = [ARO[0] + dx / l * RA, ARO[1], ARO[2] + dz / l * RA], d = sub(b.p, q), k = len(d); if (k < R + TUBO && k > 1e-5) { const n = mul(d, 1 / k); b.p = add(q, mul(n, R + TUBO)); bate(n, .5, .96, 2); b.tocou = true; } }
    if (!b.fez && y > ARO[1] && b.p[1] <= ARO[1] && l < .165) { b.fez = true; b.v = [b.v[0] * .3, b.v[1] * .6, b.v[2] * .3]; b.sons.push([3, 1]); }
    if (b.p[1] < R + .04) { b.p[1] = R + .04; bate([0, 1, 0], .7, .93, 0); if (b.v[1] < .4) b.v[1] = 0; }
    if (b.p[1] < 2.3 && b.p[2] < -3.1 + R && b.p[2] > -3.4 && abs(b.p[0]) < .16 + R) { b.p[2] = -3.1 + R; bate([0, 0, 1], .4, .9, 0); }
    const v = hypot(b.v[0], b.v[2]); if (v > .02) b.q = qNorm(qMul(qAxis([b.v[2] / v, 0, -b.v[0] / v], (b.p[1] > R + .05 ? -3.5 : v / R) * H), b.q));
}
/* pts = [ms, x, y] do dedo; null = não foi um arremesso */
export function doDeslize(pts, alt) {
    const solto = pts[pts.length - 1][0]; pts = pts.filter((p, i) => !i || p[1] !== pts[i - 1][1] || p[2] !== pts[i - 1][2]); const f = pts[pts.length - 1]; if (pts.length < 2 || solto - f[0] > 400) return null; const i = pts[max(0, min(pts.length - 4, pts.findIndex(p => f[0] - p[0] < 180)))], sobe = (i[2] - f[2]) / alt; if ((pts[0][2] - f[2]) / alt < .06 || sobe <= 0) return null;
    const r = sobe / max(.016, (f[0] - i[0]) / 1000) / AJUDA.ideal, a = atan2(f[1] - i[1], max(1, i[2] - f[2])); return { r, f: clamp(1 + (r - 1) * AJUDA.forca, .84, 1.22), a: abs(a) < .05 ? 0 : clamp(a * AJUDA.lado, -.3, .3) };
}
/* VR: a mão dá a direção e a força; perto do certo, o jogo ajuda. Sem mirar na cesta, a bola vai para onde foi jogada */
export function daMao(p, v) {
    const h = hypot(v[0], v[2]), k = len(v); if (k < 1) return null; const d = hypot(ARO[0] - p[0], ARO[2] - p[2]), livre = { p, v: mul(v, MAO.ganho), dica: "" }; if (d < .35 || v[1] < -.2) return livre; const u = [(ARO[0] - p[0]) / d, 0, (ARO[2] - p[2]) / d], a = atan2(u[0] * v[2] - u[2] * v[0], u[0] * v[0] + u[2] * v[2]); if (h > .3 && abs(a) > MAO.mira) return livre;
    const q = k * MAO.ganho / len(arremessoDe(p, u, 1, 0).v); return { ...arremessoDe(p, u, clamp(1 + (q - 1) * MAO.forca, .8, 1.25), h > .3 ? a * MAO.lado : 0), dica: q > 1.6 ? "Forte demais." : q < .55 ? "Mais força!" : abs(a) > .25 ? "Mire reto para a cesta." : "" };
}
