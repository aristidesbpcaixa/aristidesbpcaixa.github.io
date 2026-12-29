/* abpvr — blocos/invasao/campo.js: o caminho dos zumbis. O parque vira uma grade; de cada pessoa sai uma onda que conta os passos, e o zumbi sempre pisa na casa com menos passos. Assim ele dá a volta em qualquer brinquedo. Não usa a cena.
     new Campo(raio, lista de { obst: [[x0, x1, z0, z1]], x, z, giro })   onda([{ x, z }])   rumo(x, z) → ângulo ou null   passos(x, z)   livre(x, z) */
const LADO = .7, FOLGA = .34, VIZ = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];
export class Campo {
    constructor(R, l) {
        const n = this.n = Math.ceil(R * 2 / LADO) + 2, m = this.meio = n * LADO / 2; this.fecha = new Uint8Array(n * n); this.d = new Int32Array(n * n).fill(-1); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (Math.hypot((i + .5) * LADO - m, (j + .5) * LADO - m) > R - .4) this.fecha[j * n + i] = 1;
        for (const { obst, x, z, giro } of l) { const c = Math.cos(giro), s = Math.sin(giro); for (const [x0, x1, z0, z1] of obst) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r = Math.hypot(x1 - x0, z1 - z0) / 2 + 1, X = x + cx * c + cz * s, Z = z - cx * s + cz * c, i0 = this.i(X - r), i1 = this.i(X + r), j0 = this.i(Z - r), j1 = this.i(Z + r); for (let j = Math.max(0, j0); j <= Math.min(n - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(n - 1, i1); i++) { const p = (i + .5) * LADO - m - x, q = (j + .5) * LADO - m - z, a = p * c - q * s, b = p * s + q * c; if (a > x0 - FOLGA && a < x1 + FOLGA && b > z0 - FOLGA && b < z1 + FOLGA) this.fecha[j * n + i] = 1; } } }
    }
    i(x) { return Math.floor((x + this.meio) / LADO); }
    casa(x, z) { const i = this.i(x), j = this.i(z); return i < 0 || j < 0 || i >= this.n || j >= this.n ? -1 : j * this.n + i; }
    livre(x, z) { const k = this.casa(x, z); return k >= 0 && !this.fecha[k]; }
    passos(x, z) { const k = this.casa(x, z); return k < 0 ? -1 : this.d[k]; }
    onda(l) {
        const { n, d, fecha } = this; d.fill(-1); const baldes = Array.from({ length: 15 }, () => []); let ha = 0; for (const { x, z } of l) { const i = this.i(x), j = this.i(z); let pos = null; for (let r = 0; r < 4 && !pos; r++) for (let a = -r; a <= r && !pos; a++) for (let b = -r; b <= r; b++) { const p = i + a, q = j + b; if (p >= 0 && q >= 0 && p < n && q < n && !fecha[q * n + p]) { pos = q * n + p; break; } } if (pos !== null) { d[pos] = 0; baldes[0].push(pos); ha++; } }
        for (let t = 0; ha > 0; t++) { const B = baldes[t % 15]; for (let h = 0; h < B.length; h++) { const k = B[h]; ha--; if (d[k] !== t) continue; const i = k % n, j = (k - i) / n; for (const [a, b, c] of VIZ) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= n || q >= n) continue; const m = q * n + p; if (fecha[m] || c === 14 && (fecha[j * n + p] || fecha[q * n + i])) continue; if (d[m] < 0 || d[m] > t + c) { d[m] = t + c; baldes[(t + c) % 15].push(m); ha++; } } } B.length = 0; }
    }
    /* para onde andar: a média das casas em volta que têm menos passos */
    rumo(x, z) { const k = this.casa(x, z); if (k < 0) return null; const { n, d, fecha } = this, i = k % n, j = (k - i) / n; let e = d[k], X = 0, Z = 0; if (e < 0) e = 1e9; let m = null, D = e; for (const [a, b, c] of VIZ) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= n || q >= n) continue; const o = q * n + p; if (fecha[o] || d[o] < 0 || d[o] >= e || c === 14 && (fecha[j * n + p] || fecha[q * n + i])) continue; const g = (Math.min(e, 1e5) - d[o]) / c; X += a * g * g * (c === 14 ? .7 : 1); Z += b * g * g * (c === 14 ? .7 : 1); if (d[o] < D) { D = d[o]; m = [a, b]; } } if (!m) return null; return Math.hypot(X, Z) < .01 ? Math.atan2(m[0], m[1]) : Math.atan2(X, Z); }
}
