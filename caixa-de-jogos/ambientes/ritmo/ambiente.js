/* caixa de jogos — ambientes/ritmo/ambiente.js: o palco do ritmo, a céu aberto. */
import { CatmullRomCurve3, TubeGeometry, CylinderGeometry, SphereGeometry, Vector3 } from "three"; import { Ambiente } from "cj/Ambiente"; import { liso } from "cj/Modelar";
export default class extends Ambiente {
    static nome = "Palco do ritmo"; static jogos = [["ritmo/Ritmo", 0, 0]]; static chegada = [0, 5.4]; static porta = [3.6, 1.9, -.8]; static limite = { x0: -11, x1: 11, z0: -10, z1: 9 }; static vazios = [[-8.5, 8.5, -8.5, 7]];
    fazer(m) {
        this.cerca(); this.piso(-8.5, 8.5, -8.5, 7, 0x5d6480); const r = liso(0x46308a, .5), e = liso(0x24262b, .8), z = liso(0x74777a, .9), c = new CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12; return new Vector3(Math.cos(a) * 6.6, .1 + Math.sin(a) * 5.6, 0); })); for (const k of [-3, -4.6, -6.2]) m.peca(r, new TubeGeometry(c, 30, .16, 8), 0, 0, k); for (let i = 1; i < 12; i++) { const a = Math.PI * i / 12; m.peca(this.luz, new SphereGeometry(.09, 8, 6), Math.cos(a) * 6.4, .1 + Math.sin(a) * 5.4, -2.9); }
        for (const s of [-1, 1]) { this.bloco(e, s * 4.6 - .8, s * 4.6 + .8, 0, 2.6, -4.4, -3, true); for (const y of [.7, 1.8]) m.peca(z, new CylinderGeometry(.46, .46, .06, 24).rotateX(Math.PI / 2), s * 4.6, y, -2.98); this.bate(s * 6.6 - .2, s * 6.6 + .2, -6.4, -2.8); } this.lampioes([[-7.6, 6], [7.6, 6]]);
    }
}
