/* caixa de jogos — jogos/boliche/vetor.js: contas com vetores [x, y, z] e giros [x, y, z, w], sem depender de nada. */
const { sin, cos, PI, hypot, min, max, abs, sqrt } = Math;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len = a => hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1)), mix3 = (a, b, t) => add(a, mul(sub(b, a), t)),
    clamp = (x, a, b) => max(a, min(b, x));
const qAxis = (ax, t) => { const s = sin(t / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, cos(t / 2)]; },
    qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
    qNorm = q => { const l = hypot(...q); return q.map(x => x / l); }, qInv = q => [-q[0], -q[1], -q[2], q[3]],
    qRot = (q, v) => { const u = [q[0], q[1], q[2]], t = mul(cross(u, v), 2); return add(add(v, mul(t, q[3])), cross(u, t)); },
    qLerp = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1; return qNorm(a.map((x, i) => x + (b[i] * s - x) * t)); },
    qFromTo = (a, b) => { const d = dot(a, b); if (d < -.9999) return qAxis(abs(a[0]) < .9 ? norm(cross(a, [1, 0, 0])) : [0, 0, 1], PI); const c = cross(a, b); return qNorm([...c, 1 + d]); };
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], Q0 = [0, 0, 0, 1];

export { sin, cos, PI, hypot, min, max, abs, sqrt, add, sub, mul, dot, cross, len, norm, clamp, qAxis, qMul, qNorm, qInv, qRot, X, Y, Z, Q0 };
