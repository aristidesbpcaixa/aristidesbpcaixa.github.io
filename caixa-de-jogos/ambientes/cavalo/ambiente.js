/* caixa de jogos — ambientes/cavalo/ambiente.js: campo aberto para passear a cavalo. */
import { Ambiente } from "cj/Ambiente"; import { liso, madeira } from "cj/Modelar"; import { predio } from "cj/obra";
export default class extends Ambiente {
    static nome = "Passeio"; static jogos = [["cavalo/Cavalo", 0, 12]]; static chegada = [0, 18]; static porta = [3.8, 15, -.8]; static limite = { x0: -40, x1: 40, z0: -40, z1: 24 }; static arvores = 44;
    static caminhos = [{ pts: [[0, 16], [-18, 8], [-28, -12], [-12, -30], [14, -30], [30, -10], [18, 8], [0, 16]], larg: 3 }];
    fazer() { this.cerca(); const v = liso(0x9a3a2a, .7), mad = madeira("#6b4526"); predio(this.m, this, { x0: -13, x1: -4, z0: 14, z1: 20, alto: 3.2, porta: "L", em: 17, larg: 2.4, fechada: mad, parede: liso(0xe6dcc4, .6), faixa: v, teto: v }); for (const [x, z, g] of [[-10, -4, 0], [10, -6, 1], [0, -16, 0], [22, 2, 1]]) for (const y of [.35, .75]) { const a = g ? .06 : 1.6, b = g ? 1.6 : .06; this.bloco(mad, x - a, x + a, y - .05, y + .05, z - b, z + b); if (y > .7) this.bate(x - a, x + a, z - b, z + b); } this.lampioes([[-3, 19.6], [7, 19.6]]); }
}
