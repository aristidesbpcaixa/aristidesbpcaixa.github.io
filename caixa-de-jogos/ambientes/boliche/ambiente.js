/* caixa de jogos — ambientes/boliche/ambiente.js: o salão do boliche. */
import { Ambiente } from "cj/Ambiente"; import { liso } from "cj/Modelar";
export default class extends Ambiente {
    static nome = "Boliche"; static fechado = true; static jogos = [["boliche/Boliche", 0, 0]]; static chegada = [-.6, 5.6]; static porta = [3.975, 1.6, -Math.PI / 2]; static limite = { x0: -4.2, x1: 4.2, z0: -12, z1: 6.8 };
    fazer() { this.sala({ x0: -4.2, x1: 4.2, z0: -12.2, z1: 6.8, parede: 0xd8cfc0, faixa: 0xa8392c }); const a = liso(0x2c3e50, .6), o = liso(0xd9a13a, .6); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) this.bloco(i % 2 ? a : o, s < 0 ? -3.97 : 3.93, s < 0 ? -3.93 : 3.97, 1.2, 2.4, -11 + i * 3, -9.4 + i * 3); }
}
