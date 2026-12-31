/* abpvr — armas/escopeta.js: um bloco só para esta arma. Nada fora daqui conhece os detalhes dela.
   dano · cd = segundos entre tiros · n = chumbos de uma vez · abre = quanto espalha · tiros = quantos cabem · recarga = segundos · auto = segura e atira · longa = duas mãos · alc = metros · coice
   som = [grave, chiado, dura, volume] · forte = volume do som gravado · barulhos = [som, quando de 0 a 1, ritmo] na recarga · mesa = ajuste do lugar no balcão · zoom, fino = mira de perto */
import { CylinderGeometry, TorusGeometry, SphereGeometry } from "three"; import { Modelo } from "abpvr/Modelar"; import { M, lado, cano, tubo, guarda, monta } from "abpvr/armeiro";
const { PI } = Math;
export default {
    id: "escopeta", nome: "Escopeta", dano: 17, cd: .85, n: 9, abre: .042, tiros: 6, recarga: 2.4, longa: true, alc: 26, coice: 1.3, som: [80, 900, .34, .42], forte: .85, mesa: .16,
    barulhos: [["cartucho", .06], ["cartucho", .28, 1.05], ["cartucho", .5, .96], ["bomba", .76]],
    montar() {
        const { aco, mad, esc, claro, lat, poli } = M(), m = new Modelo(), b = new Modelo();
        m.peca(aco, lado([[-.03, .012], [-.05, .03], [-.046, .05], [-.02, .064], [.17, .064], [.18, .054], [.18, .006], [.16, .0], [.01, .0]], .032, .005)); guarda(m, aco, .046, .002, .062, .036); m.caixa(esc, .0165, .042, -.075, .001, .02, .062, .0004).caixa(claro, .0162, .042, -.08, .0012, .016, .045, .0004); cano(m, claro, .0045, .03, -.02, -.02 - .004, .0045, 10, .017);
        tubo(m, aco, .0115, .05, -.175, -.7); m.caixa(aco, 0, .064, -.44, .006, .004, .52, .001); for (let i = 0; i < 12; i++) m.caixa(aco, 0, .0605, -.2 - i * .04, .004, .006, .006, .0005); m.peca(lat, new SphereGeometry(.003, 12, 8), 0, .068, -.692); cano(m, aco, .0125, .024, -.175, -.56); cano(m, aco, .0138, .024, -.555, -.575); m.peca(aco, lado([[.52, .012], [.535, .012], [.535, .062], [.52, .062]], .016, .002));
        /* coronha de madeira */
        m.peca(mad, lado([[.012, .03], [.03, .002], [.012, -.004, -.006, -.026], [-.026, -.05, -.052, -.04], [-.1, -.028, -.16, -.05], [-.33, -.105], [-.345, -.1], [-.338, .02], [-.325, .026], [-.12, .03, -.05, .044], [-.03, .05]], .036, .012)); m.peca(poli, lado([[-.335, -.107], [-.352, -.104], [-.345, .022], [-.328, .028]], .038, .005));
        b.peca(mad, new CylinderGeometry(.022, .0215, .17, 28).rotateX(PI / 2).scale(1, .92, 1), 0, .022, -.365); for (let i = 0; i < 13; i++) b.peca(esc, new TorusGeometry(.0212, .0009, 6, 28).scale(1.01, .93, 1), 0, .022, -.295 - i * .0115); for (const x of [-1, 1]) b.caixa(aco, x * .0135, .022, -.235, .003, .009, .11, .001);
        return monta(m, b, null, { boca: [0, .05, -.705], apoio: [0, .012, -.36], curso: .1, bomba: true, janela: [.02, .042, -.075] });
    }
};
