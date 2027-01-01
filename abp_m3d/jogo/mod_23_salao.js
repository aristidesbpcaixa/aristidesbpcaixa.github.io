/* =====================================================================
   salamagia — mod_23_salao.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   O Salão das Sombras (um espaço só, 20 m x 22 m, sem portas): móveis, luzes, textos e lugares.
   Os jogos e aparelhos com vida própria ficam em outros módulos: xadrez (13), quadro (02 e 05), cinema (15), círculo de teletransporte (25), armas (35), armaduras e Desafio (36).
   MEDIDAS DA PLANTA: neste arquivo os móveis usam as medidas do desenho aprovado: x de -10 a 10 e z de -7,5 (parede do cinema) a 14,5 (parede das
   oficinas). A função P passa para as medidas da sala, que têm a origem no centro do chão: z da sala = z da planta - 3,5.
   Mudou um móvel de lugar? Mudar junto: chao (onde não se pisa), luzes e LUGARES. O teste confere se dá para chegar a tudo.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, T } = JM, { PI, sin, cos, max, qAxis, qMul, trs, X, Y, Z, Q0 } = M, DZ = -3.5;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: PEÇAS                                 */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* caixa simples (cx), de 12 triângulos: para o que se repete muito; tocha: ang = para onde ela aponta (0 = +z) */
    const MAD = b => b.mat(0x4a2c18, .6, 0, T.madeira), MADC = b => b.mat(0x6a4426, .6, 0, T.madeira), FER = b => b.mat(0x2d2e30, .5, .8, T.ferro), OURO = b => b.mat(0xc9a24a, .35, .8), PED = b => b.mat(0x77746f, .88, 0, T.pedra);
    function cx(b, x, y, z, w, h, d) { w /= 2; h /= 2; d /= 2; for (const [n, u, v] of [[X, Y, Z], [Y, Z, X], [Z, X, Y]]) for (const s of [-1, 1]) { const P = (i, j) => [x + (n[0] * s + u[0] * i + v[0] * j) * w, y + (n[1] * s + u[1] * i + v[1] * j) * h, z + (n[2] * s + u[2] * i + v[2] * j) * d]; b.poly([P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], n.map(k => k * s)); } return b; }
    const chama = (b, x, y, z, s) => { b.mat(0xff8a28, .5, 0, T.chama, 1); for (const [dx, h, r] of [[0, .09, .1], [.08, .05, .07], [-.08, .04, .07], [.02, .22, .06], [-.02, .31, .034]]) b.ball([x + dx * s, y + h * s, z], r * s, 8); };
    const tocha = (b, x, y, z, ang) => b.at([x, y, z], qAxis(Y, ang), b => { FER(b).box(0, -.1, .03, .1, .26, .05, .01).cyl([0, -.2, .1], [0, .04, .2], .02, .028, 8).cyl([0, .02, .19], [0, .1, .22], .05, .075, 10); chama(b, 0, .1, .22, .62); });
    const banqueta = (b, x, z) => { MAD(b).cyl([x, .44, z], [x, .49, z], .17, .17, 14); for (let i = 0; i < 3; i++) { const a = i * 2.094; b.cyl([x + cos(a) * .15, 0, z + sin(a) * .15], [x + cos(a) * .09, .45, z + sin(a) * .09], .018, .02, 6, 0); } };
    function estandarte(b, x, y, z, ang, cor, sim) {
        b.at([x, y, z], qAxis(Y, ang), b => {
            FER(b).cyl([-.42, .02, .05], [.42, .02, .05], .016, .016, 8); b.mat(cor, 1, 0, T.veludo).ext([[-.36, 0], [.36, 0], [.36, -1.2], [0, -1.5], [-.36, -1.2]], .02, .05); b.mat(0xe8c860, .6, 0, 0, .12);
            if (sim === 0) for (let i = 0; i < 5; i++) { const a = PI / 2 + i * PI * 4 / 5, c = a + PI * 4 / 5; b.cyl([cos(a) * .2, -.6 + sin(a) * .2, .065], [cos(c) * .2, -.6 + sin(c) * .2, .065], .011, .011, 6); }
            else if (sim === 1) { const p = []; for (let i = 0; i <= 12; i++) { const a = -PI * .72 + PI * 1.44 * i / 12 + PI; p.push([cos(a) * .2, -.6 + sin(a) * .2]); } for (let i = 12; i >= 0; i--) { const a = -PI * .6 + PI * 1.2 * i / 12 + PI; p.push([.08 + cos(a) * .17, -.6 + sin(a) * .17]); } b.ext(p, .012, .066); }
            else if (sim === 2) b.ext([[0, -.4], [.12, -.55], [.1, -.7], [0, -.8], [-.1, -.7], [-.12, -.55]], .012, .066); else b.ext([[0, -.36], [.06, -.5], [.14, -.62], [.08, -.8], [-.08, -.8], [-.14, -.6], [-.05, -.52]], .012, .066);
        });
    }
    /* pedestal das armaduras; elas ganham vida no mod_36_batalha.js, que as desenha */
    const pedestal = (b, x, z) => PED(b).box(x, .1, z, .6, .2, .5, .02);
    const ROCHA = b => b.mat(0x4b484c, .92, 0, T.pedra), BLOCO = b => b.mat(0x504d52, .92, 0, T.parede), COURO = b => b.mat(0x5e1220, 1, 0, T.veludo);
    /* mesa de pedra: tampo e dois pés */
    function mesaPedra(b, x, z, w, d, h) { ROCHA(b).box(x, h - .05, z, w, .1, d, .02); for (const s of [-1, 1]) b.box(x + s * (w / 2 - .16), (h - .1) / 2, z, .18, h - .1, d * .72, .02); }
    /* mesa quadrada, um bloco inteiro: o botão do jogo fica na lateral (mod_37) */
    function mesaBloco(b, x, z, w, d, h) { BLOCO(b).box(x, (h - .1) / 2, z, w - .02, h - .1, d - .02, .012); MAD(b).box(x, h - .05, z, w + .02, .1, d + .02, .012).box(x, .05, z, w + .01, .1, d + .01, .012); for (const i of [-1, 1]) for (const k of [-1, 1]) b.box(x + i * (w / 2 - .035), h / 2, z + k * (d / 2 - .035), .08, h - .1, .08, .01); }
    /* trono de ferro com estofado vermelho; olha para -z */
    function trono(b, x, z) {
        COURO(b).box(x, .42, z, .56, .14, .54, .04).box(x, .86, z + .25, .5, .7, .1, .04); FER(b);
        for (const s of [-1, 1]) { b.box(x + s * .33, .34, z + .02, .06, .68, .6, .01).box(x + s * .33, .7, z - .02, .11, .05, .6, .015); b.lathe([x + s * .3, .02, z + .32], Y, [[0, .035], [1.2, .03], [1.26, .05], [1.42, .004]], 8); }
        b.box(x, .28, z, .62, .12, .56, .01).box(x, .8, z + .33, .62, 1, .05, .01); COURO(b).box(x, .86, z + .362, .44, .62, .016, .004); OURO(b).ball([x, 1.36, z + .33], .05, 8).at([x, .92, z + .372], Q0, b => b.ring([0, 0, 0], .09, .105, .01, 20));
    }
    /* corrente reta entre dois pontos */
    function corrente(b, p, q, n) { FER(b); const d = M.sub(q, p), k = M.qFromTo(Y, M.norm(d)); for (let i = 0; i < n; i++) b.at(M.add(p, M.mul(d, (i + .5) / n)), qMul(k, qAxis(Y, i % 2 ? PI / 2 : 0)), b => b.ring([0, 0, 0], .016, .027, .009, 8)); }
    /* roda de velas presa por três correntes */
    function roda(b, x, y, z, topo, s) { JM.moveis.lustre(b, x, z, y, y + .5, s, 8); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .4; corrente(b, [x + cos(a) * .5 * s, y, z + sin(a) * .5 * s], [x, y + 1.1, z], 9); } FER(b).cyl([x, y + 1.1, z], [x, topo, z], .014, .014, 6, 0); }
    const luz = (x, y, z, c, fl = 1, mais) => Object.assign({ p: [x, y, z + DZ], c, fl }, mais), TOCHA = [6.6, 2.9, .85], FOGO = [7, 2.7, .6];

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: JOGOS E CINEMA                        */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* 1. pista de boliche: falta em z = 3,4. Os pinos e o jogo são do mod_29_boliche.js */
    function boliche(b) {
        const x = -8.8; b.mat(0x9a6434, .3, 0, T.tabua); cx(b, x, .01, -1.9, 1.05, .02, 10.6); b.mat(0x14100e, .8); for (const s of [-1, 1]) cx(b, x + s * .63, .006, -1.9, .2, .012, 10.6); FER(b); for (const s of [-1, 1]) cx(b, x + s * .78, .09, -1.9, .1, .18, 10.6);
        b.mat(0xff4a18, .5, 0, 0, .9); cx(b, x, .021, 3.36, 1.05, .004, .06); for (let i = -2; i < 3; i++) b.mat(0xd08a30, .5, 0, 0, .25).at([x + i * .18, .021, 1 - .3 * (2 - Math.abs(i))], qAxis(X, -PI / 2), b => b.ext([[-.03, 0], [.03, 0], [0, .16]], .004));
        /* boca de pedra sobre os pinos */ b.mat(0x060506, 1); cx(b, x, .75, -7.42, 1.5, 1.5, .04); BLOCO(b).box(x, 1.75, -7.1, 1.9, .7, .7, .03); for (const s of [-1, 1]) b.box(x + s * .93, .7, -7.1, .2, 1.4, .7, .02); b.mat(0xff7a20, .5, 0, 0, .8); for (const s of [-1, 1]) b.ball([x + s * .3, 1.78, -6.74], .06, 8); b.mat(0x201010, .8); b.box(x, 1.55, -6.74, .5, .05, .02, .004);
        /* bolas */ ROCHA(b).box(x, .28, 4.95, .95, .56, .5, .03); [0xc02a38, 0x6a35c8, 0x2f8a50].forEach((c, i) => b.mat(c, .12, .1).ball([x - .28 + i * .28, .66, 4.95], .11, 18));
    }
    /* 2. telão com cortinas e oito tronos. A imagem em si é do mod_15_cinema.js */
    const FILAS = [-2.9, -1.6], COLS = [-5, -4.15, -2.07, -1.22];
    function cinema(b) {
        const { cx: x0, cy, w, h } = JM.TELA_CINEMA, z = -7.4; BLOCO(b); for (const s of [-1, 1]) { b.box(x0, cy + s * (h / 2 + .13), z, w + .56, .26, .2, .02); b.box(x0 + s * (w / 2 + .14), cy, z, .28, h, .2, .02); } OURO(b); for (const s of [-1, 1]) { b.box(x0, cy + s * (h / 2 + .012), z + .11, w + .04, .02, .014, .003); b.box(x0 + s * (w / 2 + .012), cy, z + .11, .02, h, .014, .003); }
        for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = x0 + s * (w / 2 + .02 + i * .085), ps = []; for (let k = 0; k < 7; k++) { const y = 4.5 - k * .74; ps.push([x + .02 * sin(i * 2 + y * 1.4), k === 6 ? .06 : y, z + .2 + (i % 2) * .05]); } b.mat(i % 2 ? 0x5a0f20 : 0x430a17, 1, 0, T.veludo).tube(ps, i % 2 ? .06 : .05, 8); }
        FER(b).cyl([x0 - w / 2 - .5, 4.52, z + .2], [x0 + w / 2 + .5, 4.52, z + .2], .025, .025, 8); for (const zz of FILAS) for (const x of COLS) trono(b, x, zz);
    }
    /* 3. cesta de basquete na parede leste e a grade que segura a bola. A bola e o jogo são do mod_33_basquete.js, que usa as medidas do aro e da tabela */
    function basquete(b) {
        const z0 = -4.65; b.mat(0x5a1a14, .6, 0, T.piso); cx(b, 8.43, .003, z0, 3.06, .006, 3.9); b.mat(0xcabd9c, .7); for (const s of [-1, 1]) cx(b, 8.43, .006, z0 + s * 1.95, 3.06, .006, .05); cx(b, 6.9, .006, z0, .05, .006, 3.9); for (let i = 0; i < 16; i++) { const a = PI / 2 + PI * i / 16, c = a + PI / 16; b.cyl([6.9 + cos(a) * 1.2, .006, z0 + sin(a) * 1.2], [6.9 + cos(c) * 1.2, .006, z0 + sin(c) * 1.2], .02, .02, 4, 0); }
        b.at([9.95, 0, z0], qAxis(Y, -PI / 2), b => { FER(b).cyl([0, 3.4, 0], [0, 3.05, .3], .05, .05, 8).cyl([0, 2.6, 0], [0, 2.9, .3], .04, .04, 8); MAD(b).box(0, 3.05, .36, 1.6, 1.05, .07, .015); FER(b); for (const s of [-1, 1]) { b.box(s * .7, 3.05, .4, .07, 1.05, .03, .005); b.box(0, 3.05 + s * .46, .4, 1.6, .07, .03, .005); } b.mat(0xd8c8a0, .6); for (const [x, y, w, h] of [[0, 3.08, .5, .03], [0, 2.74, .5, .03], [-.25, 2.91, .03, .37], [.25, 2.91, .03, .37]]) b.box(x, y, .405, w, h, .012, .002); b.mat(0xe0561a, .4, .4, 0, .12).at([0, 2.7, .66], qAxis(X, PI / 2), b => b.ring([0, 0, 0], .225, .25, .025, 24)); for (let i = 0; i < 8; i++) { const a = i * PI / 4; corrente(b, [cos(a) * .22, 2.69, .66 + sin(a) * .22], [cos(a + .3) * .12, 2.27, .66 + sin(a + .3) * .12], 7); } });
        FER(b); for (let i = 0; i <= 30; i++) { const z = -7.4 + i * .18; b.cyl([4.3, 0, z], [4.3, 3.1, z], .013, .013, 5, 0); b.lathe([4.3, 3.1, z], Y, [[0, .013], [.03, .028], [.16, .001]], 5); } for (const y of [.15, 1.55, 2.95]) cx(b, 4.3, y, -4.7, .045, .06, 5.44); b.box(4.3, 1.6, -1.98, .12, 3.2, .12, .01);
    }
    /* 4. sinuca: a mesa. Bolas, taco e jogo são do mod_32_sinuca.js; a luminária é um objeto à parte, para sumir na vista de cima */
    JM.luzSinuca = b => { FER(b).cyl([0, 2.05, -.75], [0, 2.05, .75], .016, .016, 6); for (const k of [-.6, .6]) { FER(b).lathe([0, 1.82, k], Y, [[0, .2], [.1, .13], [.2, .03]], 12); b.mat(0xffc878, .5, 0, 0, 1).ball([0, 1.83, k], .055, 10); corrente(b, [0, 2.05, k], [0, 3, k], 16); FER(b).cyl([0, 3, k], [0, 8, k], .009, .009, 5, 0); } };
    function sinuca(b) {
        b.at([3.95, 0, 1.45], qAxis(Y, PI / 2), b => {
            ROCHA(b); for (const k of [-1, 1]) b.box(0, .33, k * .8, 1, .66, .36, .03).box(0, .33, k * 1.1, .56, .66, .26, .02); MAD(b); for (const i of [-1, 1]) b.box(i * .68, .8, 0, .14, .14, 2.5, .02).box(0, .8, i * 1.18, 1.5, .14, .14, .02); b.box(0, .68, 0, 1.3, .12, 2.3, .02); b.mat(0x1a7044, 1, 0, T.veludo); cx(b, 0, .8, 0, 1.24, .02, 2.24); b.mat(0x060505, .9); for (const i of [-1, 1]) for (const k of [-1, 0, 1]) b.cyl([i * .61, .8, k * 1.11], [i * .61, .875, k * 1.11], .055, .06, 12, 2); OURO(b); for (const i of [-1, 1]) for (const k of [-1, 1]) b.box(i * .69, .85, k * 1.19, .15, .06, .15, .01);
        });
        /* suporte de tacos, na ponta da grade */ MAD(b).box(4.3, 1.15, -1.8, .5, .06, .1, .01).box(4.3, .1, -1.8, .5, .08, .2, .01); for (let i = 0; i < 4; i++) b.mat(0xc89a58, .4, 0, T.madeira).cyl([4.12 + i * .12, .12, -1.76], [4.12 + i * .12, 1.6, -1.8], .013, .006, 6);
    }
    /* 7. dama: mesa e tabuleiro; as peças são do mod_31_dama_mesa.js */
    function dama(b) {
        mesaBloco(b, 5.3, 6.1, .93, .93, .76); b.mat(0x2a1a10, .5, 0, T.madeira); cx(b, 5.3, .765, 6.1, .62, .012, .62); for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) { const x = 5.3 + (i - 3.5) * .068, z = 6.1 + (k - 3.5) * .068, e = (i + k) % 2; b.mat(e ? 0x2a1410 : 0xc9b080, .5); cx(b, x, .772, z, .068, .004, .068); }
        for (const s of [-1, 1]) { banqueta(b, 5.3 + s * .98, 6.1); banqueta(b, 1.5 + s * .98, 6.1); }
        /* luminária entre as duas mesas de jogo */ for (const x of [1.5, 5.3]) { FER(b).lathe([x, 2.3, 6.1], Y, [[0, .24], [.1, .16], [.2, .03]], 12); b.mat(0xffc878, .5, 0, 0, 1).ball([x, 2.31, 6.1], .06, 10); corrente(b, [x, 2.5, 6.1], [x, 3.4, 6.1], 14); FER(b).cyl([x, 3.4, 6.1], [x, 8, 6.1], .009, .009, 5, 0); }
    }
    /* 9. baú de itens, com a frente para o salão (oeste). Fechado; a função de guardar ainda não existe. */
    const bau = b => b.at([9.42, 0, 6.2], qAxis(Y, -PI / 2), b => { MAD(b).box(0, .3, 0, 1.5, .56, .82, .02); b.mat(0x5a3418, .6, 0, T.madeira); const n = 8; for (let i = 0; i < n; i++) { const a = PI * i / n, c = PI * (i + 1) / n, y = t => .6 + sin(t) * .34, z = t => cos(t) * .41, m = (a + c) / 2; b.poly([[-.75, y(a), z(a)], [.75, y(a), z(a)], [.75, y(c), z(c)], [-.75, y(c), z(c)]], [0, sin(m), cos(m)]); } for (const s of [-1, 1]) { const f = []; for (let i = 0; i <= n; i++) f.push([s * .75, .6 + sin(PI * i / n) * .34, cos(PI * i / n) * .41]); b.poly(f, [s, 0, 0]); } OURO(b); for (const x of [-.6, 0, .6]) { b.box(x, .3, .415, .08, .58, .02, .004); const p = []; for (let i = 0; i <= n; i++) p.push([x, .6 + sin(PI * i / n) * .345, cos(PI * i / n) * .415]); b.tube(p, .022, 6); } b.box(0, .58, .43, .2, .22, .05, .012); b.mat(0x0a0806, .9).ball([0, .57, .458], .022, 8); b.mat(0xffc860, .5, 0, 0, .9); cx(b, 0, .592, .425, 1.42, .012, .01); });

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: OFICINAS                              */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function forja(b) {
        /* fornalha com coifa */ BLOCO(b).box(-9, .42, 13.45, 1.8, .84, 1.9, .03); b.mat(0x0c0806, 1); cx(b, -9, .85, 13.45, 1.3, .02, 1.35); let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const c = [0xff5a10, 0xff9a20, 0xffc040, 0x3a1008][i % 4]; b.mat(c, .8, 0, 0, i % 4 === 3 ? 0 : .95).ball([-9.55 + r() * 1.1, .87 + r() * .06, 12.85 + r() * 1.2], .05 + r() * .05, 6); } chama(b, -9.1, .9, 13.5, 1.8); chama(b, -8.8, .9, 13.2, 1.1); chama(b, -9.2, .9, 13.1, 1);
        ROCHA(b); b.lathe([-9, 2.1, 13.45], Y, [[0, 1.22], [.1, 1.24], [.12, 1.16], [1.3, .55], [4, .5]], 4); FER(b); for (const [x, z] of [[-9.8, 12.6], [-8.2, 12.6], [-8.2, 14.3]]) b.cyl([x, .84, z], [x, 2.15, z], .03, .03, 6, 0);
        /* fole */ b.at([-7.5, .55, 13.45], qAxis(Y, -PI / 2), b => { MAD(b); for (const y of [-.14, .16]) b.at([0, y, 0], qAxis(X, y > 0 ? -.16 : .16), b => b.box(0, 0, 0, .62, .04, .85, .012)); b.mat(0x4a2018, .9, 0, T.veludo).box(0, .01, -.04, .54, .24, .72, .05); FER(b).cyl([0, 0, .4], [0, 0, .7], .05, .025, 8); MAD(b).cyl([0, .2, -.4], [0, .34, -.75], .02, .02, 6); }); cx(b, -7.5, .19, 13.45, .5, .38, .4);
        /* bigorna no toco, martelo */ b.mat(0x3a2616, .8, 0, T.madeira).cyl([-7.6, 0, 11.55], [-7.6, .52, 11.55], .33, .3, 14); b.at([-7.6, .52, 11.55], Q0, b => { b.mat(0x3c3f46, .35, .9, T.ferro).box(0, .05, 0, .42, .1, .26, .02).box(0, .15, 0, .22, .14, .16, .02).box(.06, .28, 0, .5, .14, .2, .02); b.lathe([-.19, .28, 0], [-1, 0, 0], [[0, .075], [.12, .055], [.3, .004]], 10); FER(b).box(.1, .39, .02, .16, .08, .08, .01); MAD(b).cyl([.1, .39, .06], [.16, .38, .36], .014, .014, 6); b.mat(0xff6a18, .5, 0, 0, .9).box(-.08, .36, -.04, .3, .02, .035, .004); });
        /* tina de água */ JM.moveis.tonel(b, -6.35, 12.6); b.mat(0x2a5a78, .1, .1, T.agua, .15).cyl([-6.35, .84, 12.6], [-6.35, .85, 12.6], .26, .26, 18, 2);
        /* painel de armas na parede oeste; as armas são do mod_35_armas.js, com o meio em z = 10,38 (6,88 na sala) */
        MAD(b).box(-9.87, 1.6, 10.38, .06, 2.35, 2.16, .01); MADC(b); for (const y of [.5, 2.7]) b.box(-9.85, y, 10.38, .12, .1, 2.26, .012); for (const s of [-1, 1]) b.box(-9.85, 1.6, 10.38 + s * 1.09, .12, 2.3, .09, .012); FER(b); for (const [u, y] of [[-.78, 1.28], [.78, 1.28], [-.33, 1.72], [.1, 1.72]]) for (const k of u < -.5 || u > .5 ? [-.06, .06] : [0]) b.cyl([-9.85, y, 10.38 - u + k], [-9.66, y + .02, 10.38 - u + k], .008, .006, 6); cx(b, -9.79, 1.13, 10.38, .12, .02, .95);
        /* bancada com ferramentas */ mesaPedra(b, -6.45, 14.05, 1, .6, .84); FER(b); for (let i = 0; i < 3; i++) b.cyl([-6.75 + i * .25, .86, 13.9], [-6.65 + i * .25, .86, 14.25], .014, .02, 6);
    }
    /* pista de ritmo: arco de pedra na parede, tapete no chão e tambores. O jogo é do mod_39_ritmo.js. JM.PISTAS_RITMO = meio de cada uma.
       Nada pisca nem brilha forte aqui de propósito: tem gente sensível à luz. */
    const PANO_A = b => b.mat(0x2c5a94, 1, 0, T.veludo), PANO_R = b => b.mat(0x9a3a5e, 1, 0, T.veludo);
    function ritmo(b) {
        for (const x of JM.PISTAS_RITMO) {
            ROCHA(b); for (const s of [-1, 1]) b.box(x + s * .87, 1.05, 14.34, .24, 2.1, .3, .03).box(x + s * .87, .1, 14.3, .34, .2, .4, .03); for (let i = 0; i < 9; i++) { const a = PI * (i + .5) / 9; b.at([x + cos(a) * .87, 2.1 + sin(a) * .5, 14.34], qAxis(Z, Math.atan2(sin(a) * .5, cos(a) * .87)), b => b.box(0, 0, 0, .24, .27, .3, .025)); }
            b.mat(0x0b0a0e, 1); cx(b, x, 1.05, 14.46, 1.5, 2.1, .04); { const f = []; for (let i = 0; i <= 16; i++) f.push([x + cos(PI * i / 16) * .75, 2.09 + sin(PI * i / 16) * .4, 14.44]); b.poly(f, [0, 0, -1]); }
            OURO(b).at([x, 1.25, 14.42], Q0, b => { b.ring([0, 0, 0], .4, .425, .012, 40).ring([0, 0, 0], .24, .252, .012, 32); for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.cyl([cos(a) * .26, sin(a) * .26, 0], [cos(a) * .39, sin(a) * .39, 0], .008, .008, 5, 0); } });
            b.mat(0x2a2230, 1, 0, T.veludo); cx(b, x, .006, 11.5, 1.6, .012, 5.3); /* esquerda de quem joga (virado para o arco) = +x = azul */ PANO_A(b); cx(b, x + .74, .013, 11.5, .12, .006, 5.3); PANO_R(b); cx(b, x - .74, .013, 11.5, .12, .006, 5.3); OURO(b); for (const s of [-1, 1]) cx(b, x + s * .665, .0135, 11.5, .012, .006, 5.3); cx(b, x, .0135, 8.87, 1.6, .006, .03);
            b.mat(0xb89a5a, 1, 0, T.veludo).at([x, .012, 8.9 + .55], qAxis(X, PI / 2), b => b.ring([0, 0, 0], .36, .385, .006, 32));
        }
        /* tambores */ for (const x of [.55, 3.3, 5.95]) { MADC(b).lathe([x, 0, 14.1], Y, [[0, .2], [.1, .25], [.45, .3], [.8, .25], [.9, .22]], 18); FER(b); for (const y of [.12, .74]) b.cyl([x, y, 14.1], [x, y + .04, 14.1], .272, .272, 18, 0); b.mat(0xd8c8a4, .9, 0, T.papel).cyl([x, .9, 14.1], [x, .915, 14.1], .225, .215, 20, 2); }
    }
    /* canto da aparência: o vidro do espelho e as opções são do mod_40_espelho.js (JM.ESPELHO = lugar e tamanho) */
    function aparencia(b) {
        const E = JM.ESPELHO, z = E.z - DZ, my = E.y0 + E.h / 2; MADC(b); for (const s of [-1, 1]) { b.box(E.x + s * (E.w / 2 + .07), my, z + .03, .14, E.h + .28, .1, .02); b.box(E.x, my + s * (E.h / 2 + .07), z + .03, E.w, .14, .1, .02); }
        OURO(b); for (const s of [-1, 1]) { cx(b, E.x + s * (E.w / 2 + .015), my, z - .025, .02, E.h + .02, .012); cx(b, E.x, my + s * (E.h / 2 + .015), z - .025, E.w + .05, .02, .012); for (const k of [-1, 1]) b.ball([E.x + s * (E.w / 2 + .07), my + k * (E.h / 2 + .07), z - .03], .05, 10); } b.mat(0x5e1220, 1, 0, T.veludo).at([E.x, .006, 12.3], qAxis(X, PI / 2), b => b.ring([0, 0, 0], .002, .62, .008, 40)); b.mat(0xb89a5a, 1, 0, T.veludo).at([E.x, .008, 12.3], qAxis(X, PI / 2), b => b.ring([0, 0, 0], .56, .59, .009, 40)); 
        /* arara com mantos */ const cores = [0x2f6fb0, 0xa82a30, 0x3c8a4a, 0x7a3c90, 0xd08a2a, 0x1d1b22]; FER(b); for (const k of [10.95, 13.15]) { b.cyl([9.55, 0, k], [9.55, 1.9, k], .02, .02, 8); b.box(9.55, .02, k, .45, .04, .06, .01); } b.cyl([9.55, 1.88, 10.95], [9.55, 1.88, 13.15], .016, .016, 8);
        cores.forEach((c, i) => { const k = 11.2 + i * .34; FER(b).cyl([9.55, 1.88, k], [9.55, 1.76, k], .005, .005, 5, 0); b.at([9.55, 0, k], qAxis(Y, .12 * (i % 3 - 1)), b => { b.mat(c, 1, 0, T.veludo).ext([[-.05, 1.74], [.05, 1.74], [.2, 1.62], [.3, 1.05], [.21, 1.02], [.17, 1.3], [.22, .42], [-.22, .42], [-.17, 1.3], [-.21, 1.02], [-.3, 1.05], [-.2, 1.62]], .1); }); });
        /* balcão com luvas, máscaras e amostras de luz */ MAD(b).box(6.72, .45, 14.08, .62, .9, .56, .02); OURO(b); cx(b, 6.72, .86, 13.795, .58, .014, .008); [0x20c0f0, 0xff2aa0, 0x5aff9a, 0xffa030].forEach((c, i) => b.mat(c, .3, 0, T.vidro, .3).ball([6.52 + i * .135, .945, 13.95], .045, 12)); b.mat(0x6a4426, .6, 0, T.madeira).lathe([6.62, .9, 14.18], Y, [[0, .07], [.02, .07], [.03, .02], [.16, .02]], 14).ball([6.62, 1.13, 14.18], .085, 14); b.mat(0xb8c4d0, .3, .7).tube([-1, -.5, 0, .5, 1].map(a => [6.62 + sin(a) * .09, 1.14, 14.18 - cos(a) * .09]), .012, 6);
    }
    const laboratorio = b => b.at([-10.25, 0, 0], Q0, b => {
        /* divisória entre o laboratório e a pista de ritmo */ BLOCO(b).box(9.97, 1.15, 12.5, .1, 2.3, 3.95, .02); MAD(b).box(9.97, 2.34, 12.5, .2, .09, 4.02, .015).box(9.97, 1.17, 10.5, .18, 2.34, .14, .02);
        const m = JM.moveis; MAD(b).box(7.5, .87, 14.02, 3.3, .08, .84, .015).box(9.5, .87, 12.5, .84, .08, 3.85, .015); ROCHA(b); for (const [x, z, w, d] of [[6.1, 14.05, .2, .7], [7.9, 14.05, .2, .7], [9.5, 10.75, .7, .2], [9.5, 13.9, .7, .7]]) b.box(x, .41, z, w, .83, d, .02);
        for (let i = 0; i < 5; i++) m.frasco(b, 6.2 + i * .5, .91, 14 + .1 * (i % 2), i, 1 + .25 * (i % 3)); for (let i = 0; i < 4; i++) m.frasco(b, 9.55, .91, 10.95 + i * .42, i + 2, 1 + .2 * (i % 2)); MAD(b); for (const y of [1.7, 2.25]) cx(b, 7.6, y, 14.33, 3.2, .05, .3); for (let i = 0; i < 14; i++) m.frasco(b, 6.25 + (i % 7) * .45, i < 7 ? 1.725 : 2.275, 14.3, i, .8 + .2 * (i % 3));
        b.mat(0xffffff, .8, 0, T.livros); b.poly([[9.86, 1.35, 11], [9.86, 1.35, 13.4], [9.86, 1.75, 13.4], [9.86, 1.75, 11]].map(p => [p[0] - .04, p[1], p[2]]), [-1, 0, 0], [[0, 0], [2.4, 0], [2.4, 1], [0, 1]]); MAD(b); cx(b, 9.82, 1.33, 12.2, .34, .04, 2.5);
        /* alambique */ b.mat(0x9ad8e8, .1, .1, T.vidro, .3).lathe([9.4, 1.1, 12.95], Y, [[0, .03], [.03, .1], [.12, .14], [.22, .1], [.3, .03], [.36, .03]], 16); b.mat(0xb07040, .3, .8, T.ferro).tube([[9.4, 1.45, 12.95], [9.4, 1.6, 13.05], [9.4, 1.52, 13.35], [9.4, 1.15, 13.55]], .016, 8); FER(b).lathe([9.4, .91, 12.95], Y, [[0, .1], [.02, .1], [.03, .03], [.18, .03], [.19, .08]], 12); chama(b, 9.4, .95, 12.95, .4); m.frasco(b, 9.4, .91, 13.55, 0, 1.1);
        b.mat(0xe0d4b0, .9, 0, T.papel).box(8.85, .925, 13.95, .3, .03, .4, .004); m.vela(b, 6, .91, 13.85, .15);
        /* caldeirão */ FER(b).lathe([7.5, .16, 11.9], Y, [[0, .2], [.08, .38], [.28, .5], [.5, .48], [.62, .4], [.66, .45], [.7, .45], [.69, .38], [.6, .37]], 28); for (let i = 0; i < 3; i++) { const a = i * 2.09 + .5; b.cyl([7.5 + cos(a) * .3, .2, 11.9 + sin(a) * .3], [7.5 + cos(a) * .44, 0, 11.9 + sin(a) * .44], .035, .03, 8); } b.mat(0x35d870, .2, 0, T.agua, .9).cyl([7.5, .76, 11.9], [7.5, .78, 11.9], .37, .37, 28, 2); b.mat(0x6aff9a, .2, 0, T.vidro, .8); for (let i = 0; i < 9; i++) b.ball([7.5 + cos(i * 2.4) * .09 * Math.sqrt(i), .79 + .04 * (i % 4), 11.9 + sin(i * 2.4) * .09 * Math.sqrt(i)], .025 + .012 * (i % 3), 8); chama(b, 7.4, 0, 11.98, 1); chama(b, 7.62, 0, 11.82, .8);
    });

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: MONTAGEM, CHÃO E LUZES                 */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* tochas nas paredes: [x, z, para onde aponta, altura (2,35 se faltar)] */
    const TOCHAS = [[-7.2, -7.46, 0], [2.25, -7.46, 0], [9.96, -.625, -PI / 2], [-9.96, 8.15, PI / 2], [9.96, 8.15, -PI / 2], [-5.2, 14.46, PI], [6.9, 14.46, PI, 2.6]];
    function salao(b) {
        b.at([0, 0, DZ], Q0, b => {
            boliche(b); cinema(b); basquete(b); sinuca(b); dama(b); bau(b); forja(b); laboratorio(b); ritmo(b); aparencia(b); for (const [x, z, a, y] of TOCHAS) tocha(b, x, y || 2.35, z, a);
            /* 5. muro do quadro */ BLOCO(b).box(-3.8, 1.6, 7.42, 4.9, 3.2, .4, .03); ROCHA(b).box(-3.8, 3.26, 7.42, 5.1, .14, .52, .03); for (const s of [-1, 1]) { b.box(-3.8 + s * 2.5, 1.7, 7.42, .34, 3.4, .5, .03); b.lathe([-3.8 + s * 2.5, 3.4, 7.42], Y, [[0, .2], [.08, .22], [.14, .1], [.3, .13], [.42, .002]], 10); } for (let i = 0; i < 5; i++) JM.moveis.vela(b, -5.4 + i * .8, 3.33, 7.42, .1 + .05 * (i % 3), .03);
            estandarte(b, -4.9, 3, 7.63, 0, 0x3a1a4a, 1); estandarte(b, -2.7, 3, 7.63, 0, 0x5a1220, 3);
            roda(b, -3.1, 3.9, 1.5, 8, 1.7); roda(b, 0, 3.9, 10.2, 8, 1.4); pedestal(b, 1.35, -7); pedestal(b, 3.2, -7); estandarte(b, 2.25, 4.3, -7.44, 0, 0x27304a, 0); for (const [z, c, n] of [[5.6, 0x5a1220, 3], [6.9, 0x27304a, 0]]) estandarte(b, -9.93, 3.7, z, PI / 2, c, n); estandarte(b, 9.93, 3.7, 4.4, -PI / 2, 0x3a1a4a, 1);
        });
        JM.moveis.quadro(b);
    }
    /* móveis que não deixam pisar, em medidas da planta e já com folga para o corpo */
    const F = .2, corpo = (a, c, d, e) => [a - F, c - F + DZ, d + F, e + F + DZ];
    const CHAO = [corpo(-9.75, -7.5, -7.95, 3.2), corpo(-9.3, 4.7, -8.3, 5.2), ...FILAS.flatMap(z => [corpo(-5.35, z - .3, -3.8, z + .35), corpo(-2.42, z - .3, -.87, z + .35)]), corpo(4.25, -7.5, 4.35, -1.75), corpo(2.7, .7, 5.2, 2.2), corpo(1.06, 5.78, 1.94, 6.42), corpo(4.82, 5.62, 5.78, 6.58),
        ...[.52, 2.48, 4.32, 6.28].map(x => corpo(x - .1, 6, x + .1, 6.2)), corpo(-6.45, 7.2, -1.15, 7.65), corpo(-5.6, 5.5, -4.2, 6.1), corpo(9, 5.45, 10, 6.95), corpo(-10, 12.4, -8.1, 14.5), corpo(-8, 13.1, -7, 13.8), corpo(-7.95, 11.25, -7.2, 11.85), corpo(-9.9, 9.25, -9.6, 11.5), corpo(-6.95, 13.75, -5.95, 14.5), corpo(-6.65, 12.3, -6.05, 12.9), corpo(-4.4, 13.6, -1.1, 14.5), corpo(-1.17, 10.5, -.2, 14.5), corpo(-3.2, 11.45, -2.3, 12.35),
        corpo(.25, 13.9, 6.25, 14.5), corpo(6.4, 13.8, 7.05, 14.5), corpo(9.3, 10.85, 9.9, 13.25), corpo(1.05, -7.5, 1.65, -6.75), corpo(2.9, -7.5, 3.5, -6.75), ...JM.BLOCOS.map(([x, z]) => [x - .21 - F, z - .21 - F, x + .21 + F, z + .21 + F])];
    /* até 22 luzes; as 4 mais perto do jogador também dão reflexo (mod_03_cena). r = metros a mais nessa escolha; cine = baixa durante o filme */
    const LUZES = [...TOCHAS.map(([x, z, a, y], i) => luz(x + sin(a) * .4, (y || 2.35) + .25, z + cos(a) * .4, TOCHA, 1.5 + i * .13, i ? null : { cine: true })), luz(-3.1, 4.1, 1.5, [9, 4.9, 1.9], 1, { r: 2, cine: true }), luz(0, 4.1, 10.2, [8, 4.4, 1.7], 1.1, { r: 1.5 }), luz(3.95, 1.75, 1.45, [2.6, 1.7, .7], .7, { r: .5 }), luz(1.5, 2.15, 6.1, [2.4, 1.6, .7], .8), luz(5.3, 2.15, 6.1, [2.4, 1.6, .7], .7), luz(-3.8, 3, 5.7, [4, 3.1, 1.8], .9, { r: 1 }),
        luz(-9, 1.35, 13, FOGO, 2, { r: 1 }), luz(3.3, 2.3, 12.4, [4.2, 2.7, 1.2], .8, { r: .5 }), luz(-2.75, 1.25, 11.9, [.7, 3.4, 1.4], .6, { r: .5 }), luz(8, 2.5, 12.9, [4.6, 3.5, 2.2], .5, { r: 1 }), luz(9.2, 2.9, 2.125, [3, 2, 1], .5, { r: 1 }), luz(-3.1, 2.4, -5.4, [2.2, 2.6, 4.6], .2, { r: 1 }), luz(-8.8, 1.9, -5.6, [2.6, 1, .3], 1.7), luz(8.2, 3.3, -4.65, [4.6, 2.5, 1], 1.2)];

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: A SALA E OS LUGARES DO SALÃO            */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* chega = [x, z, rumo] onde o jogador nasce (medidas da sala; rumo 0 = olhando para -z); prof = [x, 0, z, rumo da professora]; quadro = tem quadro verde */
    const C = JM.CIRCULOS.salao;
    JM.salas = {
        salao: { nome: "Salão das Sombras", quadro: true, chega: [C.p[0], C.p[1], PI / 2], pit: -.03, prof: [-1.4, 0, 2.62, PI], chao: CHAO, luzes: LUZES, montar: salao,
            sobre: "um grande salão de pedra à luz de tochas, com telão de cinema, quadro verde, mesa de xadrez, mesa de dama, sinuca, pista de boliche, cesta de basquete, forja com uma parede de armas (espadas de energia e arma laser), laboratório de poções ao lado da forja, duas pistas do jogo de ritmo Ritmo Mágico, um espelho para mudar a aparência, baú de itens, duas armaduras e a porta do castelo, que leva para a área externa",
            livre: "O salão vai de x=-10 a 10 e de z=-11 a 11. A praça livre para mods fica em volta de (-3.1, 0, -2), com raio de 1,5 m." }
    };
    /* atalhos do mapa e do menu: lugar = [x, z, rumo] nas medidas da sala; aba = tela que abre junto */
    const L = (nome, x, z, rumo, pit, aba) => ({ nome, sala: "salao", lugar: [x, z + DZ, rumo], pit: pit || 0, aba });
    JM.lugares = {
        circulo: L("Porta do castelo", C.p[0], C.p[1] - DZ, PI / 2), aula: L("Quadro verde", -3.7, 3.2, PI, .04, "aula"), jogos: L("Xadrez", 1.5, 7.45, 0, -.42, "xadrez"), cinema: L("Telão de cinema", -3.1, -.6, 0, .1, "cinema"), dama: L("Dama", 5.3, 7.45, 0, -.42, "dama"), sinuca: L("Sinuca", 1.9, 1.45, -PI / 2, -.22), boliche: L("Boliche", -8.8, 4.1, 0, -.08),
        basquete: L("Cesta de basquete", 5.6, -4.65, -PI / 2, .22), bau: L("Baú de itens", 8, 6.2, -PI / 2, -.35, "armas"), armas: L("Parede de armas", -7.4, 10.38, PI / 2, -.02), desafio: L("Armaduras", 2.25, -4.6, 0, -.05, "desafio"), forja: L("Forja", -6.6, 10.5, PI * .78, -.12), laboratorio: L("Laboratório", -2.9, 9.9, PI, -.1), ritmo: L("Ritmo Mágico", 3.3, 7.6, PI, -.02, "ritmo"), espelho: L("Espelho", 8, 12.2, PI, -.04)
    };
})();
