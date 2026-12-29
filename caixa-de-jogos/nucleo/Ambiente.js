/* =====================================================================
   caixa de jogos — nucleo/Ambiente.js
   Classe mãe de todos os lugares. Cada um fica em ambientes/<id>/ambiente.js e é dono do próprio cenário. A pessoa chega pelo sul (+z), olhando para o norte.
     static jogos = [["boliche/Boliche", x, z, giro], …]   os jogos que ficam ali
     static chegada = [x, z, rumo] · static mapa = [x, z, giro, altura]   onde a pessoa aparece e onde fica o mapa
     static limite = { x0, x1, z0, z1 }   até onde se anda
     static fechado = true   sala sem céu, grama nem árvores (o mais leve) · static arvores = quantas em volta, a céu aberto
   Ajudas: sala({…}), cerca(), piso(…), lampioes([[x, z], …]), bate(x0, x1, z0, z1).
   ===================================================================== */
import { Mesh, PlaneGeometry, BoxGeometry, CircleGeometry, MeshStandardMaterial, MeshBasicMaterial, AdditiveBlending } from "three";
import { Bloco } from "cj/Bloco"; import { Modelo, madeira, liso, textura, sorte } from "cj/Modelar"; import { predio } from "cj/obra";
export class Ambiente extends Bloco {
    static fixo = true; static ambiente = true; static id = "ambiente"; static nome = "Ambiente"; static area = { x0: 0, x1: .01, z0: 90, z1: 90.01 };
    static jogos = []; static chegada = [0, 5, 0]; static mapa = [3, 3, -Math.PI / 2]; static limite = { x0: -20, x1: 20, z0: -20, z1: 20 }; static fechado = false; static arvores = 26; static vazios = []; static caminhos = [];
    constructor(jogo) { super(jogo); this.muros = []; this.m = new Modelo(); this.luz = new MeshStandardMaterial({ color: 0xffe6bc, emissive: 0xffc27a, emissiveIntensity: .25, roughness: .4 }); }
    async montar() { this.fazer(this.m); this.m.pronto(this.raiz, !this.classe.fechado); this.raiz.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; }); }
    fazer() { }
    bate(x0, x1, z0, z1) { this.obstaculos.push([x0, x1, z0, z1]); }
    bloco(mat, x0, x1, y0, y1, z0, z1, bate) { this.m.peca(mat, new BoxGeometry(x1 - x0, y1 - y0, z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); if (bate) this.bate(x0, x1, z0, z1); }
    /* sala fechada, com a porta atrás de quem chega */
    sala({ x0, x1, z0, z1, alto = 3.5, parede = 0xe8dfcc, faixa = 0x8a3a2c, chao, forro = 0xf4f2ee, brilho = .42 }) {
        const c = liso(faixa, .55); predio(this.m, this, { x0, x1, z0, z1, alto, dentro: true, porta: "S", em: (x0 + x1) / 2, larg: 1.6, altoPorta: 2.2, fechada: madeira("#5e3820", "#1e0e06"), parede: liso(parede, .85), faixa: c, chao: chao || madeira("#8a5f3a", "#3a2010", { claro: "#c08a50", verniz: 0, s: 4 }), teto: c, forro: liso(forro, .9, { emissive: forro, emissiveIntensity: brilho }) });
        const nx = Math.max(1, Math.round((x1 - x0) / 5)), nz = Math.max(1, Math.round((z1 - z0) / 5)), v = new MeshStandardMaterial({ color: 0xfff2dc, emissive: 0xfff0d8, emissiveIntensity: .9 }); for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) this.m.peca(v, new BoxGeometry(1.5, .05, .28), x0 + (i + .5) * (x1 - x0) / nx, alto - .08, z0 + (k + .5) * (z1 - z0) / nz);
    }
    piso(x0, x1, z0, z1, cor, y = .02) { const o = new Mesh(new PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), cor.isMaterial ? cor : liso(cor, .95, { envMapIntensity: .4 })); o.material.polygonOffset = true; o.material.polygonOffsetUnits = -4; o.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); o.receiveShadow = true; this.raiz.add(o); return o; }
    /* cerca viva no limite do lugar */
    cerca(h = .95) {
        const { x0, x1, z0, z1 } = this.classe.limite, f = new MeshStandardMaterial({ roughness: 1, envMapIntensity: .3, map: textura(256, 256, (g, L) => { const r = sorte(12); g.fillStyle = "#22341a"; g.fillRect(0, 0, L, L); for (let i = 0; i < 900; i++) { g.save(); g.translate(r() * L, r() * L); g.rotate(r() * 6.3); g.fillStyle = `hsl(${85 + r() * 30},${30 + r() * 18}%,${15 + r() * 19}%)`; g.beginPath(); g.ellipse(0, 0, 8, 4, 0, 0, 7); g.fill(); g.restore(); } }) }); f.userData.m = 1.4;
        for (const [a, b, c, d] of [[x0 - .9, x1 + .9, z0 - .9, z0 - .3], [x0 - .9, x1 + .9, z1 + .3, z1 + .9], [x0 - .9, x0 - .3, z0 - .3, z1 + .3], [x1 + .3, x1 + .9, z0 - .3, z1 + .3]]) this.bloco(f, a, b, 0, h, c, d);
    }
    /* lampiões: à noite o chão em volta clareia. É desenho, não luz de verdade: não pesa */
    lampioes(P) {
        const fe = liso(0x1f2a28, .5, { metalness: .5 }), t = textura(128, 128, g => { const k = g.createRadialGradient(64, 64, 0, 64, 64, 64); k.addColorStop(0, "#ffd596"); k.addColorStop(.35, "#a8753a"); k.addColorStop(1, "#000"); g.fillStyle = k; g.fillRect(0, 0, 128, 128); }, true, false); this.halo = new MeshBasicMaterial({ map: t, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetUnits: -8 }); this.halos = [];
        for (const [x, z] of P) { this.m.torno(fe, [[.17, 0], [.15, .1], [.08, .45], [.045, .56], [.036, 2.7], [.1, 2.86]], x, 0, z, 8).torno(fe, [[.17, 3.2], [.05, 3.36], [0, 3.47]], x, 0, z, 8).torno(this.luz, [[0, 2.87], [.11, 2.9], [.15, 3.06], [.13, 3.2], [0, 3.24]], x, 0, z, 10); this.bate(x - .12, x + .12, z - .12, z + .12); const h = new Mesh(new CircleGeometry(4.6, 24).rotateX(-Math.PI / 2), this.halo); h.position.set(x, .06, z); h.visible = false; this.raiz.add(h); this.halos.push(h); }
    }
    animar() { const k = this.jogo.cenario.k; if (k === this.kk) return; this.kk = k; this.luz.emissiveIntensity = .25 + k * 1.5; if (this.halo) { this.halo.opacity = k * .5; for (const h of this.halos) h.visible = k > .02; } }
}
