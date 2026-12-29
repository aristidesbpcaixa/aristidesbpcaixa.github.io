/* caixa de jogos — ambientes/duelo/ambiente.js: a arena do duelo de magia. */
import { Ambiente } from "cj/Ambiente"; import { concreto } from "cj/Modelar";
export default class extends Ambiente {
    static nome = "Duelo de magia"; static jogos = [["duelo/Duelo", 0, 0]]; static chegada = [0, 8]; static porta = [3.3, 5.9, -.9]; static limite = { x0: -11, x1: 11, z0: -10, z1: 11 }; static vazios = [[-9, 9, -8, 10]];
    fazer() { this.cerca(); this.piso(-9, 9, -8, 10, 0xa08a62); const p = concreto("#8c8478"); for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const x = s * (6.2 + k * .8); this.bloco(p, x - .4, x + .4, 0, .45 * (k + 1), -6, 6, true); } this.lampioes([[-5, 7.6], [5.6, 9], [-5, -7], [5, -7]]); }
}
