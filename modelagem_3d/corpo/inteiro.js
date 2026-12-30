/* =====================================================================
   modelagem_3d — corpo/inteiro.js
   O corpo numa malha só, pronta para as ferramentas: sem roupa de baixo, liso como um manequim (modelos/estatua/liso_*.bin), com a pele aberta num plano (pele.js) e o lugar da pintura do rosto.
     inteiro(C, pele, liso) -> malha no formato de malha.js, mais:  uv = lugar no plano da pele · uv1 = lugar na pintura do rosto · cara = 1 onde é rosto · junta = pontos repetidos na emenda · dono = de que ponto do corpo base cada um veio · novo = 1 nos pontos criados por um corte
     seguir(m, C) -> o ponto do corpo base mais perto de cada ponto da peça, e o quanto ela o segue
     olhosDe(C) -> a malha dos olhos com o lugar da pintura da íris
     andou(m, m0, n) -> quanto cada ponto do corpo base andou; pontos(P, m, n) -> os pontos do corpo base como estão na tela (os cortados vão para longe)
   ===================================================================== */
import { lugar, noRosto } from "modelagem/pintura";
const LONGE = 1e3;
export function inteiro(C, pele, liso) {
    const k = C.malhas.corpo; if (k.inteiro) return k.inteiro; const O = pele.origem, n = O.length, H = C.H, p0 = k.p.slice(), m = { p: new Float32Array(n * 3), faces: pele.faces, oss: new Uint8Array(n * 4), pes: new Float32Array(n * 4), luz: new Uint8Array(n), cor: new Uint8Array(n * 3), uv: pele.uv, uv1: new Float32Array(n * 2), cara: new Uint8Array(n), orelha: k.orelha ? new Uint8Array(n) : null, junta: Uint32Array.from(O), dono: Uint16Array.from(O), novo: new Uint8Array(n) };
    liso.pontos.forEach((v, i) => { for (let j = 0; j < 3; j++) p0[v * 3 + j] += liso.anda[i * 3 + j] * 1e-5; });
    for (let i = 0; i < n; i++) { const o = O[i]; for (let j = 0; j < 3; j++) { m.p[i * 3 + j] = p0[o * 3 + j]; m.cor[i * 3 + j] = k.luz[o]; } for (let j = 0; j < 4; j++) { m.oss[i * 4 + j] = k.oss[o * 4 + j]; m.pes[i * 4 + j] = k.pes[o * 4 + j]; } m.luz[i] = k.luz[o]; if (k.orelha) m.orelha[i] = k.orelha[o]; const a = [k.p[o * 3], k.p[o * 3 + 1], k.p[o * 3 + 2], H.olhos]; m.uv1.set(lugar(...a), i * 2); m.cara[i] = noRosto(...a) ? 1 : 0; }
    return k.inteiro = m;
}
export function olhosDe(C) { const O = C.malhas.olhos; if (O.uv) return O; const n = O.luz.length, L = C.H.olhos; let R = 0; for (let i = 0; i < n; i++) R = Math.max(R, O.p[i * 3 + 1] - L[1]); O.cor = new Uint8Array(n * 3).fill(255); O.uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = O.p[i * 3], y = O.p[i * 3 + 1] - L[1], z = O.p[i * 3 + 2] - L[2]; let a = (x - Math.sign(x) * L[0]) / R, b = y / R; if (z < 0) { const h = Math.hypot(a, b) || 1; a /= h; b /= h; } O.uv[i * 2] = .5 + a * .48; O.uv[i * 2 + 1] = .5 + b * .48; } return O; }
export function seguir(m, C) {
    if (m.dono && m.quanto && m.dono.length === m.luz.length) return m; const P = m.p, Q = C.malhas.corpo.p, n = m.luz.length; m.dono = new Uint16Array(n); m.quanto = new Float32Array(n);
    for (let i = 0; i < n; i++) { let d = 1e9; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; for (let j = 0; j < Q.length; j += 3) { const h = Q[j + 1] - y; if (h > .04 || h < -.04) continue; const e = (Q[j] - x) ** 2 + h * h + (Q[j + 2] - z) ** 2; if (e < d) { d = e; m.dono[i] = j / 3; } } m.quanto[i] = Math.max(0, Math.min(1, 1.3 - Math.sqrt(d) / .03)); } return m;
}
export function andou(m, m0, n) { const r = new Float32Array(n * 3), base = new Float32Array(n * 3); let mexeu = false; for (let i = 0; i < m0.dono.length; i++) for (let j = 0; j < 3; j++) base[m0.dono[i] * 3 + j] = m0.p[i * 3 + j]; for (let i = 0; i < m.dono.length; i++) if (!m.novo[i]) for (let j = 0, v = m.dono[i] * 3; j < 3; j++) if (Math.abs(r[v + j] = m.p[i * 3 + j] - base[v + j]) > 1e-6) mexeu = true; return mexeu ? r : null; }
export function pontos(P, m, n) { const r = new Float32Array(n * 3).fill(LONGE); for (let i = 0; i < m.dono.length; i++) if (!m.novo[i]) for (let j = 0; j < 3; j++) r[m.dono[i] * 3 + j] = P[i * 3 + j]; return r; }
