/* modelagem_3d — Placa.js: um quadro pequeno que flutua na cena e olha para a pessoa: balão de fala e barra de vida (Jogar.js, Luta.js).
     const p = new Placa(larg, alt, pontos); p.fala(texto) · p.barra(nome, vida, resto) · p.olhar(camera) */
import { CanvasTexture, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Vector3 } from "three";
const v = new Vector3(), F = "system-ui,sans-serif";
export class Placa extends Mesh {
    constructor(L, A, px = 512) { const c = document.createElement("canvas"); c.width = px; c.height = Math.round(px * A / L); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.generateMipmaps = false; t.minFilter = LinearFilter; super(new PlaneGeometry(L, A), new MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false })); this.c = c; this.g = c.getContext("2d"); this.visible = false; this.renderOrder = 20; }
    caixa(x, y, l, a, r, cor) { const g = this.g; g.fillStyle = cor; g.beginPath(); g.roundRect(x, y, l, a, r); g.fill(); }
    fala(t) {
        const { g, c } = this, W = c.width, A = c.height; let px = 46, l = []; for (; px > 22; px -= 4) { g.font = "600 " + px + "px " + F; l = []; let a = ""; for (const p of t.split(/\s+/)) { if (a && g.measureText(a + " " + p).width > W - 72) { l.push(a); a = p; } else a = a ? a + " " + p : p; } l.push(a); if (l.length * px * 1.25 < A - 70) break; }
        g.clearRect(0, 0, W, A); const h = l.length * px * 1.25 + 40, y = A - 26 - h; this.caixa(4, y, W - 8, h, 28, "#f7f3ea"); g.beginPath(); g.moveTo(W / 2 - 24, A - 28); g.lineTo(W / 2 + 24, A - 28); g.lineTo(W / 2, A - 2); g.fill(); g.fillStyle = "#1a2027"; g.textAlign = "center"; g.textBaseline = "middle"; l.forEach((x, i) => g.fillText(x, W / 2, y + 20 + (i + .5) * px * 1.25)); this.material.map.needsUpdate = true;
    }
    barra(nome, vida, resto = "") {
        const k = nome + "|" + Math.round(vida) + "|" + resto; if (k === this.k) return; this.k = k; const { g, c } = this, W = c.width, A = c.height; g.clearRect(0, 0, W, A); this.caixa(0, 0, W, A, A * .24, "#12161be6"); g.font = "700 " + A * .34 + "px " + F; g.textBaseline = "middle"; g.fillStyle = "#f4f1ea"; g.textAlign = "left"; g.fillText(nome, A * .24, A * .3, W * .6); g.textAlign = "right"; g.fillText(resto || Math.round(vida), W - A * .24, A * .3, W * .36); const x = A * .22, L = W - x * 2; this.caixa(x, A * .58, L, A * .24, A * .12, "#ffffff2e"); if (vida > 0) this.caixa(x, A * .58, Math.max(A * .24, L * vida / 100), A * .24, A * .12, vida > 50 ? "#58b868" : vida > 25 ? "#f0bc5a" : "#e0604a"); this.material.map.needsUpdate = true;
    }
    olhar(cam) { cam.getWorldPosition(v); this.lookAt(v); }
}
