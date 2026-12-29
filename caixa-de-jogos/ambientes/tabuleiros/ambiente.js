/* caixa de jogos — ambientes/tabuleiros/ambiente.js: a sala do xadrez e da dama. */
import { Ambiente } from "cj/Ambiente"; import { pano, madeira, liso, sorte } from "cj/Modelar";
export default class extends Ambiente {
    static nome = "Tabuleiros"; static fechado = true; static jogos = [["xadrez/Xadrez", -1.9, 0], ["dama/Dama", 1.9, 0]]; static chegada = [0, 4.2]; static porta = [4.275, .9, -Math.PI / 2]; static limite = { x0: -4.5, x1: 4.5, z0: -3.8, z1: 5.4 };
    fazer(m) {
        this.sala({ x0: -4.5, x1: 4.5, z0: -3.8, z1: 5.4, alto: 3, parede: 0xd9cbb2, faixa: 0x4a3a78 }); for (const x of [-1.9, 1.9]) this.bloco(pano(x < 0 ? 0x34486a : 0x6a3434), x - 1.5, x + 1.5, .055, .062, -1.6, 1.9);
        const mad = madeira("#4a2c1a", "#1c0e06"), l = [0x7a2f2a, 0x2f4f6a, 0x4a6a3a, 0xb08a4a, 0x5a4270].map(c => liso(c, .7)), r = sorte(5); this.bloco(mad, -2.4, 2.4, 0, 2.2, -3.58, -3.44); for (let i = 0; i < 5; i++) { this.bloco(mad, -2.4, 2.4, .1 + i * .5, .14 + i * .5, -3.5, -3.16); if (i < 4) for (let x = -2.3; x < 2.2;) { const w = .05 + r() * .06, h = .24 + r() * .14; this.bloco(l[r() * 5 | 0], x, x + w * .92, .14 + i * .5, .14 + i * .5 + h, -3.42, -3.2); x += w + (r() < .08 ? .2 : 0); } } this.bate(-2.4, 2.4, -3.6, -3.1);
    }
}
