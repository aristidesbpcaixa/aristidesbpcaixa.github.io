/* caixa de jogos — ambientes/cinema/ambiente.js: a sala escura do cinema. */
import { SphereGeometry } from "three"; import { Ambiente } from "cj/Ambiente"; import { liso, pano } from "cj/Modelar";
export default class extends Ambiente {
    static nome = "Cinema"; static fechado = true; static jogos = [["cinema/Cinema", 0, 0]]; static chegada = [-1, 5.2]; static porta = [4.69, 1.95, -Math.PI / 2]; static limite = { x0: -5, x1: 5, z0: -6, z1: 6.6 };
    fazer(m) { this.sala({ x0: -5, x1: 5, z0: -6, z1: 6.6, alto: 4.6, parede: 0x4a1c24, faixa: 0xa07a38, chao: liso(0x2a2024, .95), forro: 0x1a1418, brilho: .5 }); const v = pano(0x6a2028); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { this.bloco(v, s < 0 ? -4.78 : 4.7, s < 0 ? -4.7 : 4.78, .5, 3.6, -5 + i * 2.1, -3.7 + i * 2.1); m.peca(this.luz, new SphereGeometry(.09, 10, 8), s * 4.68, 2.4, -3.3 + i * 2.1); } }
}
