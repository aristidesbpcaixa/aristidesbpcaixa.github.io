/* caixa de jogos — ambientes/basquete/ambiente.js: a quadra de basquete. */
import { Ambiente } from "cj/Ambiente"; import { liso } from "cj/Modelar";
export default class extends Ambiente {
    static nome = "Basquete"; static jogos = [["basquete/Basquete", 0, 0]]; static chegada = [0, 5.4]; static porta = [4.4, 1.7, -.8]; static limite = { x0: -11, x1: 11, z0: -9, z1: 10 }; static vazios = [[-8, 8, -6, 9]];
    fazer() { this.cerca(); this.piso(-8, 8, -6, 9, 0xa85a34); const b = liso(0xe9e7e0, .7); for (const [a, c, d, e] of [[-8, 8, -6, -5.9], [-8, 8, 8.9, 9], [-8, -7.9, -6, 9], [7.9, 8, -6, 9]]) this.bloco(b, a, c, .03, .045, d, e); this.lampioes([[-8.8, -6], [8.8, -6], [-8.8, 8], [8.8, 8]]); }
}
