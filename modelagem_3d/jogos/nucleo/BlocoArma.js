/* abpvr — nucleo/BlocoArma.js: transforma qualquer arma de armas/ num bloco do baú: um caixote com a arma em cima, para pôr em qualquer lugar do mapa. Vale para arma nova sem mexer aqui. */
import { Group, Vector3 } from "three"; import { Bloco } from "abpvr/Bloco"; import { Modelo, Quadro, madeira, metal } from "abpvr/Modelar"; import { arma } from "abpvr/armas";
const PI = Math.PI, v = new Vector3(), ALTO = .78;
export const blocoDeArma = A => class extends Bloco {
    static id = "arma_" + A.id; static nome = A.nome; static icone = "🔫"; static descricao = "Um caixote com a arma em cima. Ponha onde quiser no parque; quem passar pode pegar."; static cor = 0x4a5238; static area = { x0: -.55, x1: .55, z0: -.4, z1: .4 }; static limite = 3; static semPlaca = true;
    static mini() { const g = new Group(), a = arma(A.id); a.scale.setScalar(A.longa ? 1.15 : 3); a.rotation.y = PI / 2; a.position.set(A.longa ? .16 : .18, -.05, 0); g.add(a); return g; }
    async montar() { const m = new Modelo(), mad = madeira("#6a4426", "#24120a", { verniz: .2 }), fe = metal(0x3a3f45, .5); m.caixa(mad, 0, .36, 0, 1, .72, .5, .012); for (const y of [.06, .66]) m.caixa(fe, 0, y, 0, 1.02, .05, .52, .004); m.pronto(this.raiz); const q = new Quadro(.7, .13, { px: 420, fundo: "#2a170c", tinta: "#f0cf94", brilho: .25 }); q.escrever([A.nome]); q.position.set(0, .4, .262); this.raiz.add(q); this.a = arma(A.id); this.a.rotation.y = PI / 2; const f = this.f = new Group(); f.add(this.a); f.rotation.x = -PI / 2 + .08; f.position.set(A.mesa || 0, ALTO, 0); this.raiz.add(f); this.obstaculos = [[-.5, .5, -.26, .26, .75]]; }
    get tem() { return this.jogo.arsenal.tem.includes(A.id); }
    pega() { this.jogo.arsenal.pegar(A.id); this.jogo.aviso(A.nome + " com você."); }
    acoes(p) { return !this.tem && Math.hypot(p.x, p.z) < 1.6 ? [{ texto: "Pegar: " + A.nome, faz: () => this.pega() }] : []; }
    animar() { this.f.visible = !this.tem; }
    longe(h) { this.paraMundo(v.set(0, ALTO, 0), v); const perto = v.distanceTo(h.pinca) < .25; v.sub(h.origem); const d = v.dot(h.aponta); return perto ? .01 : d > 0 && d < 2.6 && v.lengthSq() - d * d < .03 ? d : null; }
    apontado(h) { return this.tem ? null : this.longe(h); }
    pegar(h) { if (this.tem || this.longe(h) === null) return null; this.pega(); const n = () => { }; return { mexer: n, soltar: n, perdeu: n }; }
};
