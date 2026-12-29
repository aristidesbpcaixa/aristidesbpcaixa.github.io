/* abpvr — construcoes/placa.js: placa de madeira com um nome dos dois lados. fazer(nome) devolve a placa pronta; Lista: [x, z, giro, nome]. */
import { Modelo, Quadro, madeira, liso } from "abpvr/Modelar";
let mats = null;
export function fazer(nome) {
    mats = mats || { mad: madeira("#5e3820", "#1e0e06", { verniz: .4 }), ferro: liso(0x1f2a28, .5, { metalness: .5 }) }; const m = new Modelo(); m.caixa(mats.ferro, 0, .7, 0, .05, 1.4, .05, .008).caixa(mats.mad, 0, 1.52, 0, 1.3, .36, .05, .015).torno(mats.ferro, [[.16, 0], [.16, .02], [.04, .05]], 0, 0, 0, 16); const p = m.pronto();
    for (const s of [1, -1]) { const q = new Quadro(1.2, .27, { px: 512, fundo: "#23170e", tinta: "#f3d9a0", brilho: .22 }); q.escrever([nome.toUpperCase()]); q.position.set(0, 1.52, s * .0265); if (s < 0) q.rotation.y = Math.PI; p.add(q); } return p;
}
export default ({ raiz }, l) => { for (const [x, z, giro, nome] of l) { const p = fazer(nome); p.position.set(x, 0, z); p.rotation.y = giro; raiz.add(p); } };
