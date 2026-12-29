/* =====================================================================
   caixa de jogos — jogos/combate/magia.js
   O que voa e brilha no duelo e na batalha: tiros, feitiços, faíscas, escudos e o traço da varinha. Tudo nas medidas do bloco (filho de raiz).
     const m = new Magia(raiz);
     m.lancar({ tipo, cor, raio, v, p, d, vive, quem, dano })   p e d = Vector3; quem = texto livre de quem usa
     m.animar(dt, (voo, de, ate) => bateu?)                     chamado a cada pedacinho do caminho; devolver true gasta o tiro
     m.explodir(p, cor, n) · new Escudo(raiz, cor) · new Traco(raiz, cor)
   Luz fraca e sem piscar.
   ===================================================================== */
import { Group, Mesh, InstancedMesh, Matrix4, Vector3, Quaternion, Color, SphereGeometry, TorusGeometry, CircleGeometry, MeshBasicMaterial, DoubleSide, DynamicDrawUsage } from "three";
import { iguais } from "cj/duelo/tracos";
export const FEITICOS = {
    faisca: { nome: "Faísca", traco: "risco reto", cor: 0xe8b83a, v: 8, dano: 10, espera: .5, raio: .05 },
    escudo: { nome: "Escudo", traco: "círculo", cor: 0x4a9ad8, dura: 3, espera: 4 },
    fogo: { nome: "Fogo", traco: "triângulo", cor: 0xe0581c, v: 5.2, dano: 22, espera: 1.4, raio: .1 },
    gelo: { nome: "Gelo", traco: "zigue-zague", cor: 0x8cd0e8, v: 6.5, dano: 8, espera: 2.2, raio: .075, prende: 2 }
};
const Z = new Vector3(0, 0, 1), a = new Vector3(), b = new Vector3(), q = new Quaternion(), M = new Matrix4(), e = new Vector3(), cor = new Color(), NF = 90;
export class Magia {
    constructor(raiz) {
        this.g = new Group(); raiz.add(this.g); const bola = new SphereGeometry(1, 16, 12); this.voos = Array.from({ length: 36 }, () => { const m = new Mesh(bola, new MeshBasicMaterial({ color: 0xffffff })), h = new Mesh(bola, new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .28, depthWrite: false })); h.scale.setScalar(1.9); m.add(h); m.visible = false; m.frustumCulled = false; this.g.add(m); return { m, h, vivo: false, p: new Vector3(), v: new Vector3() }; });
        this.po = new InstancedMesh(new SphereGeometry(1, 6, 5), new MeshBasicMaterial({ color: 0xffffff }), NF); this.po.instanceMatrix.setUsage(DynamicDrawUsage); this.po.frustumCulled = false; for (let i = 0; i < NF; i++) this.po.setColorAt(i, cor.set(0xffffff)); this.f = Array.from({ length: NF }, () => ({ t: 0, p: new Vector3(), v: new Vector3(), r: .01 })); this.i = 0; this.g.add(this.po); this.po.visible = false;
    }
    lancar(o) { const v = this.voos.find(x => !x.vivo); if (!v) return null; Object.assign(v, { vivo: true, t: 0, vive: 3, dano: 0, ...o, p: v.p.copy(o.p), v: v.v.copy(o.d).normalize().multiplyScalar(o.v) }); v.m.material.color.set(o.cor).lerp(cor.set(0xffffff), .35); v.h.material.color.set(o.cor); v.m.visible = true; this.mover(v); return v; }
    mover(v) { const r = v.raio, l = v.longo || (v.tipo === "fogo" || v.tipo === "gelo" ? 1.3 : 3.4); v.m.position.copy(v.p); v.m.quaternion.setFromUnitVectors(Z, a.copy(v.v).normalize()); v.m.scale.set(r, r, r * l); }
    explodir(p, c, n = 10) { for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % NF, f = this.f[i]; f.t = f.T = .3 + Math.random() * .45; f.p.copy(p); f.v.set(Math.random() - .5, Math.random() * .8 - .25, Math.random() - .5).normalize().multiplyScalar(.6 + Math.random() * 1.8); f.r = .008 + Math.random() * .012; this.po.setColorAt(i, cor.set(c)); } this.po.instanceColor.needsUpdate = true; }
    limpar() { for (const v of this.voos) { v.vivo = false; v.m.visible = false; } }
    apagar(v, faz = true) { v.vivo = false; v.m.visible = false; if (faz) this.explodir(v.p, v.cor, v.tipo === "fogo" ? 14 : 7); }
    animar(dt, testa) {
        for (const v of this.voos) { if (!v.vivo) continue; v.t += dt; const n = Math.max(1, Math.ceil(v.v.length() * dt / .12)); for (let i = 0; i < n && v.vivo; i++) { a.copy(v.p); v.p.addScaledVector(v.v, dt / n); if (testa(v, b.copy(a), v.p)) this.apagar(v); else if (v.t > v.vive || v.p.y < .02 || v.p.y > 9) this.apagar(v, v.p.y < .1); } if (v.vivo) { this.mover(v); if (v.tipo === "fogo" && Math.random() < dt * 28) this.explodir(v.p, v.cor, 1); } }
        let tem = false; this.f.forEach((f, i) => { if (f.t > 0) { tem = true; f.t -= dt; f.v.y -= 2.4 * dt; f.p.addScaledVector(f.v, dt); const s = f.r * Math.max(0, f.t / f.T); M.compose(f.p, q.identity(), e.setScalar(s)); } else M.makeScale(0, 0, 0); this.po.setMatrixAt(i, M); }); this.po.visible = tem; if (tem) this.po.instanceMatrix.needsUpdate = true;
    }
}
/* disco que protege: por(centro, para onde olha) */
export class Escudo {
    constructor(raiz, c = FEITICOS.escudo.cor) { this.g = new Group(); const m = new MeshBasicMaterial({ color: c, transparent: true, opacity: .85 }); this.g.add(new Mesh(new TorusGeometry(.44, .012, 10, 60), m), new Mesh(new TorusGeometry(.31, .005, 8, 48), m)); for (let i = 0; i < 6; i++) { const s = new Mesh(new TorusGeometry(.155, .0035, 6, 30), m), w = i * Math.PI / 3; s.position.set(Math.cos(w) * .28, Math.sin(w) * .28, 0); this.g.add(s); } this.g.add(new Mesh(new CircleGeometry(.44, 48), new MeshBasicMaterial({ color: c, transparent: true, opacity: .16, side: DoubleSide, depthWrite: false }))); this.g.visible = false; raiz.add(this.g); this.t = 0; this.forca = 0; this.c = new Vector3(); this.n = new Vector3(0, 0, 1); }
    get vivo() { return this.t > 0; }
    erguer(dura = 3, forca = 2) { this.t = dura; this.forca = forca; }
    baixar() { this.t = 0; this.g.visible = false; }
    por(c, n, dt) { this.t -= dt; this.g.visible = this.t > 0; if (this.t <= 0) return; this.c.copy(c); this.n.copy(n).normalize(); this.g.position.copy(c); this.g.quaternion.setFromUnitVectors(Z, this.n); this.g.scale.setScalar(Math.min(1, this.t * 4)); }
    /* o tiro que vai de p0 a p1 bateu na frente do escudo? */
    para(p0, p1, tipo) { if (!this.vivo) return false; const d0 = a.copy(p0).sub(this.c).dot(this.n), d1 = a.copy(p1).sub(this.c).dot(this.n); if (!(d0 > 0 && d1 <= 0 && a.length() < .58)) return false; this.forca -= tipo === "fogo" ? 2 : 1; if (this.forca <= 0) this.t = Math.min(this.t, .12); return true; }
}
/* o traço da varinha no ar */
export class Traco {
    constructor(raiz, c = 0xf0d890, n = 160) { this.n = n; this.m = new InstancedMesh(new SphereGeometry(1, 8, 6), new MeshBasicMaterial({ color: c }), n); this.m.frustumCulled = false; this.m.visible = false; raiz.add(this.m); }
    por(P, r = .008, c) { if (P.length < 2) return this.tirar(); if (c !== undefined) this.m.material.color.set(c); const Q = iguais(P, this.n); Q.forEach((p, i) => this.m.setMatrixAt(i, M.makeScale(r, r, r).setPosition(p[0], p[1], p[2]))); this.m.instanceMatrix.needsUpdate = true; this.m.visible = true; }
    tirar() { this.m.visible = false; }
}
export const SONS = { faisca: s => s.nota(900, 260, .16, "square", .04), fogo: s => s.nota(260, 70, .45, "sawtooth", .07), gelo: s => s.nota(1500, 2600, .35, "triangle", .06), escudo: s => s.nota(320, 640, .3, "sine", .12), erro: s => s.nota(190, 130, .14, "sine", .08), bate: s => s.nota(150, 40, .28, "square", .08), para: s => s.nota(700, 1100, .18, "triangle", .1) };
/* distância do ponto p ao corpo: linha em pé em (x, z), de baixo a topo */
export const seg = (p, x, z, baixo, topo) => Math.hypot(p.x - x, p.y - Math.max(baixo, Math.min(topo, p.y)), p.z - z);
