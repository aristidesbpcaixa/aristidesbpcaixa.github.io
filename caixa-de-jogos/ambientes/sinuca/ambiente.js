/* caixa de jogos — ambientes/sinuca/ambiente.js: a sala de sinuca. */
import { Ambiente } from "cj/Ambiente"; import { pano } from "cj/Modelar";
export default class extends Ambiente {
    static nome = "Sinuca"; static fechado = true; static jogos = [["sinuca/Sinuca", 0, 0]]; static chegada = [-.8, 4.6]; static porta = [4.275, .9, -Math.PI / 2]; static limite = { x0: -4.5, x1: 4.5, z0: -4.2, z1: 5.8 };
    fazer() { this.sala({ x0: -4.5, x1: 4.5, z0: -4.2, z1: 5.8, alto: 3.2, parede: 0x3f5a4c, faixa: 0x5a3018 }); this.bloco(pano(0x5a2420), -2.6, 2.6, .055, .062, -3.1, 3.1); }
}
