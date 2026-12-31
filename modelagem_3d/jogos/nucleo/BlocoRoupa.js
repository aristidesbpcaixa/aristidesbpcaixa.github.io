/* abpvr — nucleo/BlocoRoupa.js: transforma qualquer roupa de roupas/ num bloco do baú, como BlocoArma.js faz com as armas: um caixote baixo com a roupa em cima, para pôr em qualquer lugar. Quem passar pode vestir. Vale para roupa nova sem mexer aqui. */
import { Group, Vector3 } from "three"; import { Bloco } from "abpvr/Bloco"; import { Modelo, Quadro, madeira, metal } from "abpvr/Modelar"; import { peca } from "abpvr/roupas";
const v = new Vector3(), ALTO = .42;
export const blocoDeRoupa = R => class extends Bloco {
    static id = "roupa_" + R.id; static nome = R.nome; static icone = "👕"; static descricao = "Um caixote com a roupa em cima. Ponha onde quiser; quem passar pode vestir."; static cor = 0x5a4a3a; static area = { x0: -.6, x1: .6, z0: -.4, z1: .4 }; static limite = 3; static semPlaca = true;
    static mini() { const g = new Group(); g.add(peca(R.id)); return g; }
    async montar() { const m = new Modelo(), mad = madeira("#6a4426", "#24120a", { verniz: .2 }), fe = metal(0x3a3f45, .5); m.caixa(mad, 0, .18, 0, 1, .36, .5, .012); for (const y of [.05, .31]) m.caixa(fe, 0, y, 0, 1.02, .04, .52, .004); m.pronto(this.raiz); const q = new Quadro(.7, .13, { px: 420, fundo: "#2a170c", tinta: "#f0cf94", brilho: .25 }); q.escrever([R.nome]); q.position.set(0, .18, .262); this.raiz.add(q); this.p = peca(R.id); this.p.position.y = ALTO; this.raiz.add(this.p); this.obstaculos = [[-.5, .5, -.26, .26, .4]]; }
    get tem() { return this.jogo.vestiario.usa(R.id); }
    async pega() { if (await this.jogo.vestiario.vestir(R.id)) this.jogo.aviso(R.nome + " no corpo."); }
    acoes(p) { return !this.tem && Math.hypot(p.x, p.z) < 1.6 ? [{ texto: "Vestir: " + R.nome, faz: () => this.pega() }] : []; }
    animar(dt) { this.p.visible = !this.tem; this.p.rotation.y += dt * .5; }
    longe(h) { this.paraMundo(v.set(0, ALTO + this.p.userData.alto / 2, 0), v); const perto = v.distanceTo(h.pinca) < .3; v.sub(h.origem); const d = v.dot(h.aponta); return perto ? .01 : d > 0 && d < 2.6 && v.lengthSq() - d * d < .06 ? d : null; }
    apontado(h) { return this.tem ? null : this.longe(h); }
    pegar(h) { if (this.tem || this.longe(h) === null) return null; this.pega(); const n = () => { }; return { mexer: n, soltar: n, perdeu: n }; }
};
