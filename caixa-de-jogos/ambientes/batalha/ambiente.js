/* caixa de jogos — ambientes/batalha/ambiente.js: o campo de batalha, na frente da muralha. */
import { Ambiente } from "cj/Ambiente"; import { concreto, laca } from "cj/Modelar";
export default class extends Ambiente {
    static nome = "Batalha"; static jogos = [["batalha/Batalha", 0, 0]]; static chegada = [0, 10.4]; static porta = [3.2, 8.5, -.9]; static limite = { x0: -13, x1: 13, z0: -13, z1: 13 }; static vazios = [[-12, 12, -12, 12]];
    fazer(m) { this.cerca(); this.piso(-12, 12, -12, 12, 0x857a58); const p = concreto("#8c8478"), v = laca(0x9a2f26); this.bloco(p, -9, 9, 0, 3.8, -11.4, -10.2, true); this.muros.push([-9, 9, -11.4, -10.2, 3.8]); for (let i = 0; i < 9; i++) this.bloco(p, -8.6 + i * 2, -7.6 + i * 2, 3.8, 4.4, -10.7, -10.2); for (const x of [-9.6, 9.6]) { m.torno(p, [[1.9, 0], [1.75, 1], [1.7, 5], [2, 5.3], [2, 6], [1.6, 6]], x, 0, -10.8, 18).torno(v, [[2.1, 6], [0, 8.4]], x, 0, -10.8, 18); this.bate(x - 1.7, x + 1.7, -12.5, -9.1); } this.lampioes([[-9, 9.6], [9, 9.6]]); }
}
