/* abpvr — armas/pistola.js: um bloco só para esta arma. Nada fora daqui conhece os detalhes dela.
   dano · cd = segundos entre tiros · n = chumbos de uma vez · abre = quanto espalha · tiros = quantos cabem · recarga = segundos · auto = segura e atira · longa = duas mãos · alc = metros · coice
   som = [grave, chiado, dura, volume] · forte = volume do som gravado · barulhos = [som, quando de 0 a 1, ritmo] na recarga · mesa = ajuste do lugar no balcão · zoom, fino = mira de perto */
import { CylinderGeometry, TorusGeometry, SphereGeometry } from "three"; import { Modelo } from "abpvr/Modelar"; import { M, lado, cano, guarda, monta } from "abpvr/armeiro";
const { PI } = Math;
export default {
    id: "pistola", nome: "Pistola", dano: 34, cd: .17, n: 1, abre: .006, tiros: 15, recarga: 1.3, alc: 60, coice: .5, som: [150, 1900, .16, .3], forte: .7, mesa: .04,
    barulhos: [["tira", .12], ["poe", .55], ["ferrolho", .86]],
    montar() {
        const { aco, poli, claro, esc, branco, lat } = M(), m = new Modelo(), s = new Modelo(), p = new Modelo();
        /* armação e punho inclinado, com ranhuras */
        m.peca(poli, lado([[-.036, .03], [.142, .03], [.142, .012], [.066, .01], [.03, .004], [.012, -.004], [.008, -.03, -.006, -.078], [-.05, -.078], [-.04, -.03, -.034, -.002], [-.046, .012], [-.05, .02], [-.036, .024]], .026, .003)); guarda(m, poli, .046, .012, .056, .034); for (let i = 0; i < 9; i++) for (const x of [-1, 1]) m.caixa(poli, x * .0132, -.012 - i * .0066, .009 + i * .0016, .0022, .0032, .027, .0008, .16); m.caixa(aco, 0, .0085, -.112, .018, .006, .042, .001); m.caixa(aco, .0138, .02, .004, .003, .006, .024, .001).caixa(aco, -.0138, .018, -.044, .003, .005, .012, .001); cano(m, claro, .0072, .044, -.02, -.146);
        /* ferrolho */
        s.peca(aco, lado([[-.046, .0285], [.145, .0285], [.145, .05], [.14, .058], [-.04, .058], [-.046, .05]], .025, .0025)); for (let i = 0; i < 7; i++) for (const x of [-1, 1]) { s.caixa(esc, x * .0124, .044, .036 - i * .0052, .0009, .02, .0018, 0, -.2); if (i < 5) s.caixa(esc, x * .0124, .044, -.116 - i * .0052, .0009, .02, .0018, 0, -.2); } s.caixa(claro, .0112, .05, -.028, .004, .0105, .036, .001).caixa(esc, .0127, .0505, -.028, .0006, .012, .0385, 0); s.caixa(aco, 0, .0605, .034, .02, .006, .008, .001).caixa(aco, 0, .0605, -.136, .004, .006, .01, .001); for (const x of [-1, 1]) s.peca(branco, new SphereGeometry(.0012, 8, 6), x * .006, .061, .0383); s.peca(branco, new SphereGeometry(.0014, 8, 6), 0, .0612, -.1308); s.peca(esc, new CylinderGeometry(.009, .009, .002, 20).rotateX(PI / 2), 0, .044, -.1449); s.peca(claro, new TorusGeometry(.0062, .0016, 8, 20), 0, .044, -.1462);
        p.peca(aco, lado([[-.003, -.004], [.006, -.03, -.006, -.08], [-.044, -.08], [-.034, -.03, -.03, -.004]], .017, .002)).peca(poli, lado([[-.002, -.079], [-.001, -.09], [-.053, -.09], [-.052, -.079]], .027, .003)); for (let i = 0; i < 2; i++) p.peca(lat, new CylinderGeometry(.0045, .0045, .022, 10).rotateX(PI / 2), 0, .002 + i * .001, .014 - i * .001); return monta(m, s, p, { boca: [0, .044, -.15], apoio: [0, -.03, .004], curso: .036, janela: [.016, .052, -.028] });
    }
};
