/* caixa de jogos — ambientes/roda/ambiente.js: a roda-gigante, no meio do jardim. */
import { SphereGeometry } from "three"; import { Ambiente } from "cj/Ambiente"; import { concreto, liso, sorte } from "cj/Modelar";
export default class extends Ambiente {
    static nome = "Roda-gigante"; static jogos = [["roda/Roda", 0, -3]]; static chegada = [0, 7]; static porta = [3.4, 4.2, -.8]; static limite = { x0: -18, x1: 18, z0: -18, z1: 14 }; static arvores = 40; static caminhos = [{ c: [0, 4], r: 5.4 }, { pts: [[-13, 4], [13, 4]], larg: 2.6 }];
    fazer(m) { this.cerca(); const p = concreto("#8c8478"), f = liso(0x3d5426, .95), r = sorte(41), c = [0xc8452e, 0xe0b040, 0xd98aa0, 0xeae2d2].map(q => liso(q, .8)); for (const [x, z] of [[-8, 8.6], [8, 8.6], [-9, -1], [9, -1]]) { m.torno(p, [[1, 0], [1.04, .34], [.9, .4]], x, 0, z, 20); for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = r() * .75; m.peca(f, new SphereGeometry(.2, 6, 4), x + Math.cos(a) * d, .4, z + Math.sin(a) * d).peca(c[i % 4], new SphereGeometry(.07, 6, 4), x + Math.cos(a) * d, .62, z + Math.sin(a) * d); } this.bate(x - .8, x + .8, z - .8, z + .8); } this.lampioes([[-5.4, 7], [6.4, 7.4], [-7, 1.4], [7, 1.4]]); }
}
