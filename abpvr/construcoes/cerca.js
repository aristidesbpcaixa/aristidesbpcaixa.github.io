/* abpvr — construcoes/cerca.js: cerca baixa de ripas brancas. Lista: [x0, x1, z]. */
import { SphereGeometry } from "three"; 
export default ({ m, creme, our, bate }, l) => { for (const [x0, x1, z] of l) {
        const n = Math.max(1, Math.round((x1 - x0) / .3)); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; if (i % 5 === 0) m.caixa(creme, x, .55, z, .12, 1.1, .12, .02).peca(our, new SphereGeometry(.07, 12, 8), x, 1.14, z); else m.caixa(creme, x, .5, z, .05, .86, .04, .008); }
        for (const y of [.3, .78]) m.caixa(creme, (x0 + x1) / 2, y, z, x1 - x0, .06, .035, .008); bate(x0, x1, z - .1, z + .1);
} };
