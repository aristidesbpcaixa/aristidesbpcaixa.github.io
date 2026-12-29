/* caixa de jogos — jogos/sinuca/regras.js (veio da Sala de Magia): lisas e listradas, e como o computador escolhe a tacada. */
import { LX, LZ, R, ROLA, SAIDA, PONTO, CACAPAS, nova, passo, posicoes, evento } from "cj/sinuca/fisica";
const { sqrt, abs, PI } = Math, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/* J = { b: posições, vez: 0 ou 1, g: grupo de cada um ("l", "s" ou null), quebra, livre: 0, 1 = branca na mão, 2 = só na linha de saída, fim: quem venceu ou null, n: tacadas } */
const tipo = n => n === 8 ? "p" : n < 8 ? "l" : "s", NOME = { l: "lisas", s: "listradas" }, ORDEM = [1, 9, 2, 10, 8, 3, 11, 4, 12, 13, 5, 14, 6, 7, 15];
function mesaNova(vez) { const b = [[0, SAIDA]]; let n = 0; for (let r = 0; r < 5; r++) for (let i = 0; i <= r; i++) b[ORDEM[n++]] = [(i - r / 2) * .0584, PONTO + r * .0507]; return { b, vez: vez || 0, g: [null, null], quebra: true, livre: 2, fim: null, n: 0 }; }
const restam = (J, g) => J.b.reduce((s, p, i) => s + (i && p && tipo(i) === g ? 1 : 0), 0), livreEm = (b, x, z, menos) => abs(x) <= LX - R && abs(z) <= LZ - R && !b.some((p, i) => i !== menos && p && (p[0] - x) ** 2 + (p[1] - z) ** 2 < (2 * R + .0005) ** 2);
/* resultado de uma tacada: devolve a situação nova e o que aconteceu */
function julgar(J, pos, ev) {
    const eu = J.vez, ele = 1 - eu, N = { b: pos.slice(), vez: eu, g: J.g.slice(), quebra: false, livre: 0, fim: null, n: J.n + 1 }, meu = J.g[eu], ultima = meu && !restam(J, meu); let falta = "";
    if (ev.branca) falta = "a branca caiu"; else if (ev.primeira === null) falta = "a branca não acertou nenhuma bola"; else if (!J.quebra) { const t = tipo(ev.primeira); if (ultima ? t !== "p" : meu ? t !== meu : t === "p") falta = ultima ? "era para acertar a 8 primeiro" : meu ? "a primeira bola tinha de ser das " + NOME[meu] : "a 8 não pode ser a primeira"; }
    const oito = ev.caiu.includes(8), outras = ev.caiu.filter(i => i !== 8); if (oito && !J.quebra) { N.fim = ultima && !falta ? eu : ele; return { N, falta, oito: true }; }
    if (oito) { let z = PONTO; while (!livreEm(N.b, 0, z, 8) && z < LZ - R) z += .005; N.b[8] = [0, z]; }
    let ganhou = ""; if (!meu && !J.quebra && !falta && outras.length) { ganhou = tipo(outras[0]); N.g[eu] = ganhou; N.g[ele] = ganhou === "l" ? "s" : "l"; }
    const segue = !falta && (J.quebra ? outras.length > 0 : outras.some(i => tipo(i) === N.g[eu])); if (!segue) N.vez = ele; if (falta) { N.livre = 1; if (!N.b[0]) { let z = SAIDA; while (!livreEm(N.b, 0, z, 0)) z += .01; N.b[0] = [0, z]; } } return { N, falta, ganhou, segue, caiu: ev.caiu };
}


const ERRO = { facil: .06, medio: .02, dificil: .004 }, sorteio = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5, norm2 = (x, z) => { const l = sqrt(x * x + z * z) || 1; return [x / l, z / l]; };
const limpoEntre = (b, p, q, menos) => { const dx = q[0] - p[0], dz = q[1] - p[1], l2 = dx * dx + dz * dz; return !b.some((o, i) => { if (!o || menos.includes(i)) return false; const t = clamp(((o[0] - p[0]) * dx + (o[1] - p[1]) * dz) / l2, 0, 1), x = p[0] + dx * t - o[0], z = p[1] + dz * t - o[1]; return x * x + z * z < (2 * R) ** 2; }); };
function alvosDe(J) { const g = J.g[J.vez], u = g && !restam(J, g); return J.b.map((p, i) => i && p && (u ? i === 8 : g ? tipo(i) === g : i !== 8) ? i : 0).filter(Boolean); }
/* tacadas diretas: a bola fantasma encosta na bola-alvo do lado oposto à caçapa */
function diretas(J, branca) {
    const l = []; for (const i of alvosDe(J)) for (const [cx, cz] of CACAPAS) { const p = J.b[i], c = [clamp(cx, -LX, LX), clamp(cz, -LZ, LZ)], u = norm2(c[0] - p[0], c[1] - p[1]), f = [p[0] - u[0] * 2 * R, p[1] - u[1] * 2 * R]; if (abs(f[0]) > LX - R || abs(f[1]) > LZ - R || !limpoEntre(J.b, p, c, [0, i])) continue; const b = branca || J.b[0], d = norm2(f[0] - b[0], f[1] - b[1]), corte = d[0] * u[0] + d[1] * u[1]; if (corte < .3 || !limpoEntre(J.b, b, f, [0, i])) continue; const s = sqrt((c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2), t = sqrt((f[0] - b[0]) ** 2 + (f[1] - b[1]) ** 2); l.push({ d, v: clamp(sqrt(2 * ROLA * (s + .35) + .6) / corte + t * .35 + .35, 1.2, 4.5), nota: corte * 2 - s - t * .6, f, u }); } return l.sort((a, b) => b.nota - a.nota);
}
async function escolher(J, nivel, vale) {
    if (J.quebra) return { d: norm2(sorteio() * .03, 1), v: 5.6, e: 0, p: J.b[0] }; let pos = J.b[0];
    if (J.livre === 1) { let m = null; for (const t of diretas(J, [0, SAIDA]).concat(alvosDe(J).flatMap(i => CACAPAS.map(([cx, cz]) => { const p = J.b[i], u = norm2(cx - p[0], cz - p[1]); return limpoEntre(J.b, p, [clamp(cx, -LX, LX), clamp(cz, -LZ, LZ)], [0, i]) ? { u, f: [p[0] - u[0] * 2 * R, p[1] - u[1] * 2 * R], nota: 2 - sqrt((cx - p[0]) ** 2 + (cz - p[1]) ** 2) } : null; })).filter(Boolean))) for (const k of [.32, .2, .5]) { const x = t.f[0] - t.u[0] * k, z = t.f[1] - t.u[1] * k; if (livreEm(J.b, x, z, 0) && (!m || t.nota > m.nota)) m = { nota: t.nota, p: [x, z] }; } if (m) pos = m.p; }
    const base = Object.assign({}, J, { b: J.b.slice() }); base.b[0] = pos; const testes = []; for (const t of diretas(base).slice(0, 7)) for (const [k, e] of [[1, 0], [1.25, .6]]) testes.push({ d: t.d, v: t.v * k, e });
    if (testes.length < 4) for (let i = 0; i < 36; i++) { const a = i * PI / 18; testes.push({ d: norm2(Math.sin(a), Math.cos(a)), v: 2.2, e: 0 }); }
    let m = null; for (const t of testes) { const S = nova(base.b, t); while (!S.acabou) passo(S); const r = julgar(base, posicoes(S), evento(S)), n = (r.N.fim === J.vez ? 1000 : r.N.fim !== null ? -1000 : 0) + (r.falta ? -200 : 0) + (r.segue ? 120 : 0) + Math.random() * 10 - t.v; if (!m || n > m.n) m = { n, t }; await new Promise(ok => setTimeout(ok, 0)); if (!vale()) return null; }
    const x = m.t.d, k = sorteio() * ERRO[nivel]; return { d: norm2(x[0] - x[1] * k, x[1] + x[0] * k), v: m.t.v, e: m.t.e, p: pos };
}

export { mesaNova, julgar, tipo, NOME, restam, livreEm, norm2, limpoEntre, alvosDe, escolher };
