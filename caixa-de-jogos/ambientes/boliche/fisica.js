/* =====================================================================
   caixa de jogos — jogos/boliche/fisica.js
   Física da bola e dos pinos em passos fixos de 1/240 s, sem sorteio: o mesmo lançamento dá a mesma jogada.
   Não usa a cena nem o motor: só contas. x = 0 no meio da pista; a pista vai para -z; z = 0 é a linha de falta.
   ===================================================================== */
import { PI, min, max, abs, hypot, sqrt, add, sub, mul, dot, cross, len, clamp, qAxis, qMul, qRot, qInv, qNorm, Y, Z, Q0 } from "cj/boliche/vetor";

/* PISTA: falta = linha de falta; pino = primeiro pino; dx e dz = distância entre pinos; topo = altura da madeira; fundo = parede do fim */
export const PISTA = { falta: 0, pino: -9.3, dx: .25, dz: .22, topo: .12, fundo: -10.75 }, TODOS = 1023;
const P = PISTA;
/* medidas em metros e quilos; x = 0 no meio da pista */
const H = 1 / 240, G = 9.8, RB = .11, MB = 6.2, MP = 1.5, CM = .145, MEIA = .525, LADO = .73, PE = .03;
const ESF = [[.05, .043], [.115, .056], [.185, .043], [.25, .025], [.335, .031]].map(([y, r]) => [[0, y - CM, 0], r]), RODA = Array.from({ length: 8 }, (_, i) => [PE * Math.round(Math.cos(i * PI / 4) * 1e6) / 1e6, -CM, PE * Math.round(Math.sin(i * PI / 4) * 1e6) / 1e6]), II = [1 / .017, 1 / .0032, 1 / .017];
const LUGAR = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) LUGAR.push([(i - r / 2) * P.dx, P.topo + CM, P.pino - r * P.dz]);
const novoPino = (n, de) => ({ n, p: LUGAR[n].slice(), q: Q0, v: [0, 0, 0], w: [0, 0, 0], dorme: true, fora: !de });
/* l = { x, g: ângulo, v: velocidade, e: efeito de -1 a 1 }; em pé = máscara dos pinos */
function novaJogada(l, empe) { return { bola: { p: [l.x, P.topo + RB, P.falta - .2], v: [Math.sin(l.g) * l.v, 0, -Math.cos(l.g) * l.v], e: l.e, giro: Q0, calha: 0, fim: false }, pinos: LUGAR.map((_, n) => novoPino(n, empe >> n & 1)), t: 0, bateu: 0, quieto: 0, acabou: false, sons: [] }; }
const girarI = (o, t) => { const a = qRot(qInv(o.q), t); return qRot(o.q, [a[0] * II[0], a[1] * II[1], a[2] * II[2]]); };
const velEm = (o, r) => add(o.v, cross(o.w, r)), empurra = (o, r, j) => { o.v = add(o.v, mul(j, 1 / MP)); o.w = add(o.w, girarI(o, cross(r, j))); }, massa = (o, r, n) => 1 / MP + dot(cross(girarI(o, cross(r, n)), r), n);
/* contato de um pino com algo parado (chão, laterais, fundo): n aponta para o pino, f = quanto entrou */
function parado(o, r, n, f, quica, atrito) {
    const v = velEm(o, r), vn = dot(v, n), quer = (vn < -.6 ? -vn * quica : 0) + min(1.2, max(0, f - .0006) * 45); if (vn >= quer) return; const j = (quer - vn) / massa(o, r, n); empurra(o, r, mul(n, j));
    const u = velEm(o, r), t = sub(u, mul(n, dot(u, n))), s = len(t); if (s > 1e-4) { const d = mul(t, -1 / s); empurra(o, r, mul(d, min(s / massa(o, r, d), atrito * j))); }
}
function passo(S) {
    const b = S.bola, vivos = S.pinos.filter(o => !o.fora); S.t += H;
    if (!b.fim) {
        if (b.calha) { b.p[0] += (b.calha * .63 - b.p[0]) * .08; b.v[0] = 0; } else { if (!S.bateu) b.v[0] += b.e * .42 * H * min(1, S.t * 1.4); if (abs(b.p[0]) > MEIA) { b.calha = Math.sign(b.p[0]); S.sons.push(["calha", 1]); } }
        b.p[1] += ((b.calha ? P.topo + RB - .06 : P.topo + RB) - b.p[1]) * .12; b.v = mul(b.v, 1 - .035 * H); b.p = add(b.p, mul(b.v, H)); const s = hypot(b.v[0], b.v[2]); if (s > .01) b.giro = qNorm(qMul(qAxis([b.v[2] / s, 0, -b.v[0] / s], s * H / RB), b.giro));
        if (b.p[2] < P.fundo + RB) { b.fim = true; S.sons.push(["fundo", s]); } if (abs(b.p[0]) > LADO - RB) { b.p[0] = Math.sign(b.p[0]) * (LADO - RB); b.v[0] *= -.2; }
        if (b.v[2] > -.15 && S.t > 1) b.fim = true;
    }
    for (const o of vivos) if (!o.dorme) { o.v[1] -= G * H; o.v = mul(o.v, 1 - .25 * H); o.w = mul(o.w, 1 - .9 * H); o.es = ESF.map(([c, r]) => [qRot(o.q, c), r]); o.pe = RODA.map(c => qRot(o.q, c)); } else o.es = ESF;
    for (let k = 0; k < 4; k++) {
        if (!b.fim && !b.calha) for (const o of vivos) {
            if (abs(o.p[2] - b.p[2]) > .45 || abs(o.p[0] - b.p[0]) > .45) continue;
            for (const [c, r] of o.es) { const q = add(o.p, c), d = sub(q, b.p), l = len(d); if (l > r + RB || l < 1e-5) continue; const n = mul(d, 1 / l), rr = add(c, mul(n, -r)), vn = dot(sub(velEm(o, rr), b.v), n), quer = (vn < -.4 ? -vn * .45 : 0) + min(1, (r + RB - l) * 20); if (vn >= quer) continue; acorda(S, o); const j = (quer - vn) / (massa(o, rr, n) + 1 / MB); empurra(o, rr, mul(n, j)); b.v[0] -= n[0] * j / MB; b.v[2] -= n[2] * j / MB; if (!S.bateu) S.bateu = S.t; if (vn < -.8) S.sons.push(["pino", -vn]); }
        }
        for (let i = 0; i < vivos.length; i++) for (let m = i + 1; m < vivos.length; m++) {
            const A = vivos[i], B = vivos[m]; if (A.dorme && B.dorme) continue; const D = sub(B.p, A.p); if (dot(D, D) > .17) continue;
            for (const [ca, ra] of A.es) for (const [cb, rb] of B.es) { const d = sub(add(B.p, cb), add(A.p, ca)), l2 = dot(d, d); if (l2 > (ra + rb) ** 2 || l2 < 1e-9) continue; const l = sqrt(l2), n = mul(d, 1 / l), r1 = add(ca, mul(n, ra)), r2 = add(cb, mul(n, -rb)), vn = dot(sub(velEm(B, r2), velEm(A, r1)), n), quer = (vn < -.4 ? -vn * .5 : 0) + min(.8, (ra + rb - l) * 20); if (vn >= quer) continue; acorda(S, A); acorda(S, B); const j = (quer - vn) / (massa(A, r1, n) + massa(B, r2, n)); empurra(A, r1, mul(n, -j)); empurra(B, r2, mul(n, j)); if (vn < -.8) S.sons.push(["pino", -vn * .7]); }
        }
        for (const o of vivos) {
            if (o.dorme) continue; const chao = c => { const y = o.p[1] + c[1] - P.topo; if (y < 0) parado(o, c, Y, -y, .2, .32); }; if (o.pe) for (const c of o.pe) chao(c);
            for (const [c, r] of o.es) { chao([c[0], c[1] - r, c[2]]); const x = o.p[0] + c[0], z = o.p[2] + c[2]; for (const s of [-1, 1]) if (x * s > LADO - r) parado(o, add(c, [s * r, 0, 0]), [-s, 0, 0], x * s - LADO + r, .3, .2); if (z < P.fundo + r) parado(o, add(c, [0, 0, -r]), Z, P.fundo + r - z, .1, .5); }
        }
    }
    let mexe = false; for (const o of vivos) if (!o.dorme) { o.p = add(o.p, mul(o.v, H)); const a = len(o.w); if (a > 30) o.w = mul(o.w, 30 / a); if (a > 1e-5) o.q = qNorm(qMul(qAxis(mul(o.w, 1 / a), min(a, 30) * H), o.q)); if (len(o.v) > .06 || a > .35) mexe = true; }
    S.quieto = mexe ? 0 : S.quieto + H; const desde = S.bateu ? S.t - S.bateu : 0; if (b.fim && S.quieto > .5 || desde > 6 || S.t > 14) S.acabou = true;
}
function acorda(S, o) { if (!o.dorme) return; o.dorme = false; o.es = ESF.map(([c, r]) => [c, r]); }
const dePe = o => !o.fora && (o.dorme || qRot(o.q, Y)[1] > .93 && abs(o.p[1] - P.topo - CM) < .03);
const sobrou = S => S.pinos.reduce((m, o) => dePe(o) ? m | 1 << o.n : m, 0);

/* deixa o lançamento dentro dos limites */
export const limpo = l => ({ x: clamp(+l.x || 0, -.42, .42), g: clamp(+l.g || 0, -.09, .09), v: clamp(+l.v || 6, 4, 10), e: clamp(+l.e || 0, -1, 1) });
export { H, RB, CM, MEIA, LADO, LUGAR, novaJogada, passo, sobrou };
