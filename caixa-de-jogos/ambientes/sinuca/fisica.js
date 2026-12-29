/* caixa de jogos — jogos/sinuca/fisica.js (veio da Sala de Magia, com os mesmos números): bolas num plano, em passos fixos.
   x = largura (±LX), z = comprimento (±LZ), origem no centro. s = velocidade do giro no ponto de contato (rolando sem deslizar, s = v): é daí que vem o efeito. */
const { sqrt, abs } = Math;
const LX = .61, LZ = 1.11, R = .029, H = 1 / 600, DESLIZA = 1.2, ROLA = .32, VMAX = 6, SAIDA = -.62, PONTO = .5;   /* DESLIZA e ROLA: freio do pano, em m/s² */
const CACAPAS = [[-.635, -1.135, .072], [.635, -1.135, .072], [-.665, 0, .062], [.665, 0, .062], [-.635, 1.135, .072], [.635, 1.135, .072]], BC = .085, BM = .064;   /* [x, z, raio]; BC, BM = metade das bocas de canto e do meio */
const QUINAS = []; for (const a of [-1, 1]) for (const b of [-1, 1]) QUINAS.push([a * LX, b * (LZ - BC)], [a * (LX - BC), b * LZ], [a * LX, b * BM]);
const parada = b => b.vx === 0 && b.vz === 0 && b.sx === 0 && b.sz === 0;
/* pos = [[x, z] ou null, …]; t = { d: [dx, dz], v, e }: e de -1 (puxar) a 1 (seguir) */
function nova(pos, t) { const b = pos.map(p => p ? { x: p[0], z: p[1], vx: 0, vz: 0, sx: 0, sz: 0, on: true } : { on: false }), c = b[0]; c.vx = t.d[0] * t.v; c.vz = t.d[1] * t.v; const g = t.e < 0 ? 1.6 : 1.2; c.sx = c.vx * t.e * g; c.sz = c.vz * t.e * g; return { b, t: 0, primeira: null, caiu: [], branca: false, acabou: false, sons: [] }; }
function passo(S) {
    const B = S.b, n = B.length; S.t += H; let mexe = false;
    for (let i = 0; i < n; i++) {
        const o = B[i]; if (!o.on || parada(o)) continue; const ux = o.vx - o.sx, uz = o.vz - o.sz, u = sqrt(ux * ux + uz * uz);
        if (u > 3.5 * DESLIZA * H) { const k = DESLIZA * H / u; o.vx -= ux * k; o.vz -= uz * k; o.sx += 2.5 * ux * k; o.sz += 2.5 * uz * k; }
        else { let x = (5 * o.vx + 2 * o.sx) / 7, z = (5 * o.vz + 2 * o.sz) / 7; const v = sqrt(x * x + z * z), k = v > ROLA * H ? 1 - ROLA * H / v : 0; o.vx = o.sx = x * k; o.vz = o.sz = z * k; }
        o.x += o.vx * H; o.z += o.vz * H; if (!parada(o)) mexe = true;
    }
    for (let i = 0; i < n; i++) {
        const a = B[i]; if (!a.on) continue; const pa = parada(a);
        for (let j = i + 1; j < n; j++) {
            const b = B[j]; if (!b.on || pa && parada(b)) continue; const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz; if (d2 >= 4 * R * R || d2 === 0) continue; const d = sqrt(d2), nx = dx / d, nz = dz / d, ap = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz, f = (2 * R - d) / 2;
            a.x -= nx * f; a.z -= nz * f; b.x += nx * f; b.z += nz * f; if (ap <= 0) continue; const k = ap * .975; a.vx -= nx * k; a.vz -= nz * k; b.vx += nx * k; b.vz += nz * k; mexe = true; if (i === 0 && S.primeira === null) S.primeira = j; if (ap > .08) S.sons.push([0, ap]);
        }
        if (parada(a)) continue; let caiu = abs(a.x) > LX + .09 || abs(a.z) > LZ + .09; for (const [x, z, r] of CACAPAS) { const dx = a.x - x, dz = a.z - z; if (dx * dx + dz * dz < r * r) caiu = true; }
        if (caiu) { a.on = false; if (i) S.caiu.push(i); else S.branca = true; S.sons.push([2, 1]); continue; }
        const bate = (nx, nz, f) => { a.x += nx * f; a.z += nz * f; const v = a.vx * nx + a.vz * nz; if (v >= 0) return; a.vx -= nx * v * 1.74; a.vz -= nz * v * 1.74; const s = a.sx * nx + a.sz * nz; a.sx -= nx * s * 1.3; a.sz -= nz * s * 1.3; if (v < -.1) S.sons.push([1, -v]); };
        if (abs(a.z) < LZ - BC && abs(a.z) > BM) { if (a.x > LX - R) bate(-1, 0, a.x - LX + R); else if (a.x < R - LX) bate(1, 0, R - LX - a.x); } if (abs(a.x) < LX - BC) { if (a.z > LZ - R) bate(0, -1, a.z - LZ + R); else if (a.z < R - LZ) bate(0, 1, R - LZ - a.z); }
        for (const [x, z] of QUINAS) { const dx = a.x - x, dz = a.z - z, d2 = dx * dx + dz * dz; if (d2 < R * R && d2 > 0) { const d = sqrt(d2); bate(dx / d, dz / d, R - d); } }
    }
    if (!mexe || S.t > 25) S.acabou = true;
}
const posicoes = S => S.b.map(o => o.on ? [o.x, o.z] : null), evento = S => ({ primeira: S.primeira, caiu: S.caiu.slice(), branca: S.branca });

export { LX, LZ, R, H, VMAX, ROLA, SAIDA, PONTO, CACAPAS, BC, BM, nova, passo, posicoes, evento };
