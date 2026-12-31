/* abpvr — armas/revolver.js: um bloco só para esta arma. Nada fora daqui conhece os detalhes dela.
   dano · cd = segundos entre tiros · n = chumbos de uma vez · abre = quanto espalha · tiros = quantos cabem · recarga = segundos · auto = segura e atira · longa = duas mãos · alc = metros · coice
   som = [grave, chiado, dura, volume] · forte = volume do som gravado · barulhos = [som, quando de 0 a 1, ritmo] na recarga · mesa = ajuste do lugar no balcão · zoom, fino = mira de perto */
import { CylinderGeometry } from "three"; import { Modelo } from "abpvr/Modelar"; import { M, lado, cano, tubo, guarda, monta } from "abpvr/armeiro";
const { PI, sin, cos } = Math;
export default {
    id: "revolver", nome: "Revólver", dano: 70, cd: .42, n: 1, abre: .004, tiros: 6, recarga: 2.1, alc: 70, coice: 1, som: [105, 1300, .26, .38], forte: .7, mesa: .04, ejeta: false,
    barulhos: [["tambor_abre", .06], ["bala", .3], ["bala", .48, 1.05], ["bala", .64, .95], ["tambor_fecha", .84]],
    montar() {
        const { claro, pol, mad, esc, aco, lat } = M(), m = new Modelo(), t = new Modelo();
        m.peca(claro, lado([[-.04, .012], [-.03, .044], [-.02, .062], [.075, .062], [.075, .006], [.064, -.002], [.02, .002], [-.004, -.006], [-.03, -.02]], .017, .0025, [[-.004, .014], [-.004, .056], [.05, .056], [.05, .014]])); guarda(m, claro, .046, .004, .05, .034); tubo(m, claro, .0098, .051, -.07, -.215); m.peca(claro, lado([[.07, .058], [.21, .058], [.212, .063], [.07, .066]], .008, .001)).peca(claro, lado([[.07, .042], [.205, .042], [.212, .038], [.2, .03], [.07, .026]], .013, .003)); cano(m, pol, .0035, .031, -.075, -.205, .0035, 12); m.caixa(aco, 0, .067, -.205, .003, .009, .013, .001).caixa(aco, 0, .065, .012, .014, .006, .014, .001);
        /* tambor com seis canais */
        cano(t, pol, .0208, .0355, -.0035, -.0495, .0208, 36); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6; t.peca(aco, new CylinderGeometry(.0052, .0052, .03, 12).rotateX(PI / 2), cos(a) * .0212, .0355 + sin(a) * .0212, -.0355); const b = i * PI / 3; t.peca(esc, new CylinderGeometry(.0052, .0052, .001, 14).rotateX(PI / 2), cos(b) * .0132, .0355 + sin(b) * .0132, -.0498).peca(lat, new CylinderGeometry(.0058, .0058, .0016, 14).rotateX(PI / 2), cos(b) * .0132, .0355 + sin(b) * .0132, -.0028); }
        /* cabo de madeira curvo, com medalhão */
        m.peca(mad, lado([[-.03, .02], [-.004, .002], [.006, -.018, -.008, -.05], [-.016, -.074, -.018, -.092], [-.03, -.1, -.062, -.092], [-.056, -.06, -.04, -.03], [-.036, -.008, -.044, .01]], .03, .009)); for (const x of [-1, 1]) m.peca(lat, new CylinderGeometry(.0055, .0055, .002, 18).rotateZ(PI / 2), x * .0148, -.026, .022); m.peca(aco, lado([[-.03, .044], [-.022, .05], [-.03, .072], [-.046, .078], [-.044, .07], [-.036, .06]], .008, .0015)); const g = monta(m, null, t, { boca: [0, .051, -.217], apoio: [0, -.03, .012], janela: [.02, .036, -.02] }); g.userData.tambor = true; return g;
    }
};
