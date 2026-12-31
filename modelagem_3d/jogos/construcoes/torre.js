/* abpvr — construcoes/torre.js: torre de alarme com sirene, caixas e sacos de areia. torre(m) põe as peças no Modelo m e devolve a luz da sirene.
   Quem usa também pode ler BATE: onde não se anda. */
import { MeshStandardMaterial, SphereGeometry } from "three"; import { madeira, metal, liso, pano, concreto } from "abpvr/Modelar";
const { PI, abs } = Math;
export const BATE = [[-1.4, 1.4, -1.1, .05, 1.8], [-1.55, -.6, .5, 1.05, .4], [.6, 1.55, .5, 1.05, .4]];
export function torre(m) {
    const pe = concreto("#7f8078"), fe = metal(0x4a5056, .5), mad = madeira("#5a3c22", "#1e1008", { verniz: .1, aspero: .8 }), saco = pano(0x8a7a56), verde = liso(0x4a5238, .75), am = liso(0xc9992e, .6), pr = liso(0x17181a, .7);
    /* torre de alarme com sirene, caixas e sacos de areia */
    m.caixa(pe, 0, .08, -.3, 2.6, .16, 2, .03); for (const x of [-1, 1]) for (const z of [-1, 1]) m.caixa(fe, x * .42, 2.05, -.5 + z * .42, .08, 3.9, .08, .008); for (let i = 0; i < 4; i++) { const y = .6 + i * .95; for (const s of [-1, 1]) m.caixa(fe, 0, y, -.5 + s * .42, .9, .05, .05, .006).caixa(fe, s * .42, y, -.5, .05, .05, .9, .006).caixa(fe, 0, y + .47, -.5 + s * .42, .03, 1.18, .03, .004, 0, 0, i % 2 ? .78 : -.78); } m.caixa(fe, 0, 4.02, -.5, 1.16, .07, 1.16, .01); const luz = new MeshStandardMaterial({ color: 0xc87a4a, emissive: 0x8a2a12, emissiveIntensity: .2, roughness: .4 }); m.torno(fe, [[.12, 4.05], [.12, 4.16], [.09, 4.2]], 0, 0, -.5, 20).torno(luz, [[.095, 4.2], [.1, 4.36], [.07, 4.46], [0, 4.49]], 0, 0, -.5, 20);
    for (const s of [-1, 1]) m.torno(am, [[.05, 0], [.06, .1], [.09, .24], [.17, .4], [.26, .5], [.265, .515], [.24, .5]], s * .34, 3.55, -.5, 26, 0, 0, -s * PI / 2); for (const [x, z, g] of [[-1.28, .75, .1], [-.86, .85, -.06], [1.28, .75, -.1], [.88, .86, .08], [-1.07, .8, .02], [1.08, .8, 0]]) for (let j = 0; j < (abs(x) > 1 && abs(x) < 1.2 ? 2 : 1); j++) m.peca(saco, new SphereGeometry(.24, 14, 10).scale(1, .5, .68), x, .12 + (abs(x) > 1 && abs(x) < 1.2 ? .17 : 0) + j * .18, z, 0, g, 0); m.caixa(verde, -1.05, .38, -.7, .7, .42, .5, .015).caixa(verde, -1.02, .74, -.72, .6, .28, .42, .015, 0, .15).caixa(pr, -1.05, .48, -.445, .3, .06, .012, .003).caixa(mad, 1.08, .42, -.72, .6, .52, .6, .012); for (const y of [.24, .6]) m.caixa(fe, 1.08, y, -.72, .615, .03, .615, .004);
    m.caixa(pr, 0, 1.45, -.03, 1.3, .7, .06, .015); return luz;
}
export default (p, l) => { for (const [x, z] of l) { const n = new p.Modelo(); torre(n); p.somar(n, x, z); for (const [a, b, c, d] of BATE) p.bate(x + a, x + b, z + c, z + d); } };
