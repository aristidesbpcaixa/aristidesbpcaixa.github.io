/* abpvr — armas/metralhadora.js: um bloco só para esta arma. Nada fora daqui conhece os detalhes dela.
   dano · cd = segundos entre tiros · n = chumbos de uma vez · abre = quanto espalha · tiros = quantos cabem · recarga = segundos · auto = segura e atira · longa = duas mãos · alc = metros · coice
   som = [grave, chiado, dura, volume] · forte = volume do som gravado · barulhos = [som, quando de 0 a 1, ritmo] na recarga · mesa = ajuste do lugar no balcão · zoom, fino = mira de perto */
import { TorusGeometry, SphereGeometry } from "three"; import { Modelo } from "abpvr/Modelar"; import { M, lado, cano, tubo, guarda, monta } from "abpvr/armeiro";

export default {
    id: "metralhadora", nome: "Submetralhadora", dano: 24, cd: .09, n: 1, abre: .016, tiros: 30, recarga: 1.6, auto: true, longa: true, alc: 50, coice: .28, som: [170, 2300, .1, .22], forte: .6, mesa: -.03,
    barulhos: [["tira_longa", .12], ["poe_longa", .55], ["ferrolho", .86, .9]],
    montar() {
        const { aco, poli, esc, claro, branco } = M(), m = new Modelo(), s = new Modelo(), p = new Modelo();
        m.peca(poli, lado([[-.075, .012], [-.085, .03], [-.085, .066], [-.06, .078], [.19, .078], [.2, .068], [.2, .018], [.18, .008], [.112, .004], [.108, -.03], [.066, -.03], [.066, .006], [-.02, .006]], .036, .004)); m.peca(poli, lado([[-.032, .01], [.012, .01], [.008, -.03, .002, -.072], [-.002, -.08, -.044, -.076], [-.04, -.03, -.032, .01]], .028, .006)); guarda(m, poli, .038, .008, .058, .034); for (let i = 0; i < 7; i++) for (const x of [-1, 1]) m.caixa(esc, x * .0141, -.014 - i * .0075, .012 + i * .0008, .0006, .0022, .026, 0);
        for (let i = 0; i < 17; i++) m.caixa(aco, 0, .0825, .06 - i * .0145, .021, .006, .0085, .0008); m.caixa(aco, 0, .0795, -.056, .016, .004, .25, .001); for (const x of [-1, 1]) for (let i = 0; i < 4; i++) m.caixa(esc, x * .0181, .05, -.126 - i * .017, .0007, .022, .008, 0, -.25); tubo(m, aco, .0085, .046, -.2, -.262); cano(m, aco, .0135, .046, -.205, -.226); for (let i = 0; i < 3; i++) m.peca(aco, new TorusGeometry(.0088, .0012, 8, 20), 0, .046, -.238 - i * .007); m.caixa(esc, .0183, .052, -.03, .0007, .017, .046, 0);
        /* punho da frente, coronha de vergalhão e miras */
        m.peca(poli, lado([[.142, .01], [.178, .01], [.172, -.03, .174, -.062], [.16, -.068, .144, -.062], [.146, -.03, .142, .01]], .024, .007)); for (const x of [-1, 1]) cano(m, aco, .0042, .05, .285, .07, .0042, 12, x * .014); m.peca(aco, lado([[-.285, .07], [-.296, .068], [-.3, -.03], [-.288, -.034], [-.283, .02]], .034, .004)); for (const [z, h] of [[.05, .018], [-.16, .018]]) { for (const x of [-1, 1]) m.caixa(aco, x * .008, .085 + h / 2, z, .003, h, .012, .001); m.caixa(aco, 0, .087, z, .018, .006, .014, .001); } m.caixa(branco, 0, .097, -.16, .0016, .012, .002, .0003);
        s.caixa(claro, 0, .066, -.1, .046, .006, .012, .002).peca(aco, new SphereGeometry(.006, 12, 8), -.024, .066, -.1); p.peca(aco, lado([[.07, .0], [.104, .0], [.104, -.168], [.07, -.168]], .02, .003)).peca(poli, lado([[.066, -.166], [.108, -.166], [.108, -.178], [.066, -.178]], .026, .003)); for (let i = 0; i < 5; i++) for (const x of [-1, 1]) p.caixa(esc, x * .0101, -.05 - i * .024, -.076, .0006, .003, .006, 0); return monta(m, s, p, { boca: [0, .046, -.268], apoio: [0, -.02, -.16], curso: .045, janela: [.02, .052, -.03] });
    }
};
