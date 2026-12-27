/* =====================================================================
   salamagia — mod_23_salao.js
   A Estação das Sombras (um espaço só, 20 m x 22 m, sem portas): móveis, luzes, textos e lugares.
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
    /* caixa simples (cx), de 12 triângulos: para o que se repete muito; chama = fogo de plasma; tocha = luminária de parede: ang = para onde ela aponta (0 = +z) */
    /* MAD = metal escuro; MADC = metal claro; FER = ferragem; OURO = filete de luz azul; PED e ROCHA = blocos de metal; BLOCO = painel; COURO = estofado */
    const MAD = b => b.mat(0x333c49, .45, .4, T.liga), MADC = b => b.mat(0x5d6a7b, .4, .5, T.liga), FER = b => b.mat(0x343c47, .4, .8, T.ferro), OURO = b => b.mat(0x20c0f0, .4, 0, 0, .75), PED = b => b.mat(0x46505e, .5, .4, T.liga), ROSA = b => b.mat(0xff2aa0, .5, 0, 0, .85), AZUL = b => b.mat(0x20b8ff, .5, 0, 0, .85), LARANJA = b => b.mat(0xff8a28, .5, 0, 0, .85);
    function cx(b, x, y, z, w, h, d) { w /= 2; h /= 2; d /= 2; for (const [n, u, v] of [[X, Y, Z], [Y, Z, X], [Z, X, Y]]) for (const s of [-1, 1]) { const P = (i, j) => [x + (n[0] * s + u[0] * i + v[0] * j) * w, y + (n[1] * s + u[1] * i + v[1] * j) * h, z + (n[2] * s + u[2] * i + v[2] * j) * d]; b.poly([P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], n.map(k => k * s)); } return b; }
    const chama = (b, x, y, z, s, cor = 0x30a8ff) => { b.mat(cor, .5, 0, T.chama, .9); for (const [dx, h, r] of [[0, .09, .1], [.08, .05, .07], [-.08, .04, .07], [.02, .22, .06], [-.02, .31, .034]]) b.ball([x + dx * s, y + h * s, z], r * s, 8); };
    const tocha = (b, x, y, z, ang, cor) => b.at([x, y, z], qAxis(Y, ang), b => { FER(b).box(0, .05, .035, .2, 1, .07, .015); for (const k of [-.46, .56]) b.box(0, k, .1, .15, .06, .12, .012); b.mat(cor, .5, 0, 0, 1).cyl([0, -.42, .11], [0, .52, .11], .034, .034, 10, 0); });
    const banqueta = (b, x, z) => { MAD(b).cyl([x, .43, z], [x, .49, z], .17, .17, 16).cyl([x, 0, z], [x, .03, z], .16, .13, 16).cyl([x, .03, z], [x, .44, z], .028, .028, 8, 0); OURO(b).cyl([x, .45, z], [x, .462, z], .173, .173, 16, 0); };
    /* painel de dados na parede; sim = 0 a 3, desenho simples no meio */
    function estandarte(b, x, y, z, ang, cor, sim) {
        b.at([x, y - .7, z], qAxis(Y, ang), b => {
            FER(b).box(0, 0, .03, .84, 1.5, .06, .015); b.mat(cor, .5, 0, T.dados, .8); cx(b, 0, 0, .062, .72, 1.38, .006); FER(b); cx(b, 0, 0, .068, .46, .46, .012); b.mat(cor, .5, 0, 0, 1);
            b.at([0, 0, .078], qAxis(Z, sim * PI / 4), b => { b.ring([0, 0, 0], .15, .168, .008, sim % 2 ? 6 : 28); b.ext(sim > 1 ? [[0, .1], [.03, 0], [0, -.1], [-.03, 0]] : [[-.07, -.05], [.07, -.05], [0, .08]], .008); });
        });
    }
    /* pedestal das armaduras; elas ganham vida no mod_36_batalha.js, que as desenha */
    const pedestal = (b, x, z) => PED(b).box(x, .1, z, .6, .2, .5, .02);
    const ROCHA = b => b.mat(0x353e4b, .45, .45, T.liga), BLOCO = b => b.mat(0x465160, .55, .2, T.painel), COURO = b => b.mat(0x2c1f5c, .9, 0, T.veludo);
    /* mesa de metal: tampo com borda de luz e dois pés */
    function mesaPedra(b, x, z, w, d, h) { ROCHA(b).box(x, h - .05, z, w, .1, d, .02); for (const s of [-1, 1]) b.box(x + s * (w / 2 - .16), (h - .1) / 2, z, .18, h - .1, d * .72, .02); OURO(b); for (const s of [-1, 1]) { cx(b, x, h - .05, z + s * d / 2, w - .06, .014, .008); cx(b, x + s * w / 2, h - .05, z, .008, .014, d - .06); } }
    /* poltrona de metal com estofado roxo; olha para -z */
    function trono(b, x, z) {
        COURO(b).box(x, .42, z, .56, .14, .54, .04).box(x, .86, z + .25, .5, .7, .1, .04); FER(b);
        for (const s of [-1, 1]) { b.box(x + s * .33, .34, z + .02, .06, .68, .6, .01).box(x + s * .33, .7, z - .02, .11, .05, .6, .015); OURO(b); cx(b, x + s * .362, .5, z + .02, .006, .02, .5); FER(b); }
        b.box(x, .28, z, .62, .12, .56, .01).box(x, .8, z + .33, .62, 1, .05, .01); COURO(b).box(x, .86, z + .362, .44, .62, .016, .004); OURO(b).at([x, .92, z + .372], Q0, b => b.ring([0, 0, 0], .09, .105, .01, 20));
    }
    /* cabo reto entre dois pontos */
    const corrente = (b, p, q) => FER(b).cyl(p, q, .007, .007, 5, 0);
    /* anel de luz preso por três cabos */
    function roda(b, x, y, z, topo, s) { JM.moveis.lustre(b, x, z, y, y + .5, s, 8); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .4; corrente(b, [x + cos(a) * .5 * s, y, z + sin(a) * .5 * s], [x, y + 1.1, z], 9); } FER(b).cyl([x, y + 1.1, z], [x, topo, z], .014, .014, 6, 0); }
    const luz = (x, y, z, c, fl = 1, mais) => Object.assign({ p: [x, y, z + DZ], c, fl }, mais), TOCHA = [[1.3, 4.3, 7], [6, 1.5, 4.6]], FOGO = [7, 2.6, .8];

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: JOGOS E CINEMA                        */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* 1. pista de boliche: falta em z = 3,4. Os pinos e o jogo são do mod_29_boliche.js */
    function boliche(b) {
        const x = -8.8; b.mat(0x34455a, .14, .25, T.liga); cx(b, x, .01, -1.9, 1.05, .02, 10.6); for (const s of [-1, 1]) { AZUL(b); cx(b, x + s * .515, .021, -1.9, .014, .004, 10.6); } b.mat(0x3a4a5e, .3); for (const s of [-.26, 0, .26]) cx(b, x + s, .0205, -1.9, .006, .002, 10.6); b.mat(0x14100e, .8); for (const s of [-1, 1]) cx(b, x + s * .63, .006, -1.9, .2, .012, 10.6); FER(b); for (const s of [-1, 1]) cx(b, x + s * .78, .09, -1.9, .1, .18, 10.6);
        b.mat(0xff4a18, .5, 0, 0, .9); cx(b, x, .021, 3.36, 1.05, .004, .06); for (let i = -2; i < 3; i++) b.mat(0xd08a30, .5, 0, 0, .25).at([x + i * .18, .021, 1 - .3 * (2 - Math.abs(i))], qAxis(X, -PI / 2), b => b.ext([[-.03, 0], [.03, 0], [0, .16]], .004));
        /* moldura sobre os pinos */ b.mat(0x060506, 1); cx(b, x, .75, -7.42, 1.5, 1.5, .04); BLOCO(b).box(x, 1.75, -7.1, 1.9, .7, .7, .03); for (const s of [-1, 1]) b.box(x + s * .93, .7, -7.1, .2, 1.4, .7, .02); ROSA(b); cx(b, x, 1.43, -6.745, 1.64, .025, .01); for (const s of [-1, 1]) cx(b, x + s * .82, .71, -6.745, .025, 1.42, .01);
        /* bolas */ ROCHA(b).box(x, .28, 4.95, .95, .56, .5, .03); [0xc02a38, 0x6a35c8, 0x2f8a50].forEach((c, i) => b.mat(c, .12, .1).ball([x - .28 + i * .28, .66, 4.95], .11, 18));
    }
    /* 2. telão com barras de luz e oito poltronas. A imagem em si é do mod_15_cinema.js */
    const FILAS = [-2.9, -1.6], COLS = [-5, -4.15, -2.07, -1.22];
    function cinema(b) {
        const { cx: x0, cy, w, h } = JM.TELA_CINEMA, z = -7.4; BLOCO(b); for (const s of [-1, 1]) { b.box(x0, cy + s * (h / 2 + .13), z, w + .56, .26, .2, .02); b.box(x0 + s * (w / 2 + .14), cy, z, .28, h, .2, .02); } OURO(b); for (const s of [-1, 1]) { b.box(x0, cy + s * (h / 2 + .012), z + .11, w + .04, .02, .014, .003); b.box(x0 + s * (w / 2 + .012), cy, z + .11, .02, h, .014, .003); }
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = x0 + s * (w / 2 + .3 + i * .13), y = 4.35 - i * .35; if (i === 1 || i === 3) { i === 1 ? ROSA(b) : AZUL(b); b.box(x, y / 2 + .1, z + .16, .03, y - .3, .03, .004); } else MAD(b).box(x, y / 2, z + .1, .09, y, .2, .012); }
        for (const zz of FILAS) for (const x of COLS) trono(b, x, zz);
    }
    /* 3. cesta de basquete na parede leste e a grade que segura a bola. A bola e o jogo são do mod_33_basquete.js, que usa as medidas do aro e da tabela */
    function basquete(b) {
        const z0 = -4.65; b.mat(0x1d2a3a, .4, .2, T.placa); cx(b, 8.43, .003, z0, 3.06, .006, 3.9); LARANJA(b); for (const s of [-1, 1]) cx(b, 8.43, .006, z0 + s * 1.95, 3.06, .006, .05); cx(b, 6.9, .006, z0, .05, .006, 3.9); for (let i = 0; i < 16; i++) { const a = PI / 2 + PI * i / 16, c = a + PI / 16; b.cyl([6.9 + cos(a) * 1.2, .006, z0 + sin(a) * 1.2], [6.9 + cos(c) * 1.2, .006, z0 + sin(c) * 1.2], .02, .02, 4, 0); }
        b.at([9.95, 0, z0], qAxis(Y, -PI / 2), b => { FER(b).cyl([0, 3.4, 0], [0, 3.05, .3], .05, .05, 8).cyl([0, 2.6, 0], [0, 2.9, .3], .04, .04, 8); MADC(b).box(0, 3.05, .36, 1.6, 1.05, .07, .015); FER(b); for (const s of [-1, 1]) { b.box(s * .7, 3.05, .4, .07, 1.05, .03, .005); b.box(0, 3.05 + s * .46, .4, 1.6, .07, .03, .005); } LARANJA(b); for (const [x, y, w, h] of [[0, 3.08, .5, .03], [0, 2.74, .5, .03], [-.25, 2.91, .03, .37], [.25, 2.91, .03, .37]]) b.box(x, y, .405, w, h, .012, .002); b.mat(0xe0561a, .4, .4, 0, .12).at([0, 2.7, .66], qAxis(X, PI / 2), b => b.ring([0, 0, 0], .225, .25, .025, 24)); for (let i = 0; i < 8; i++) { const a = i * PI / 4; corrente(b, [cos(a) * .22, 2.69, .66 + sin(a) * .22], [cos(a + .3) * .12, 2.27, .66 + sin(a + .3) * .12], 7); } });
        FER(b); for (let i = 0; i <= 30; i++) { const z = -7.4 + i * .18; b.cyl([4.3, 0, z], [4.3, 3.1, z], .013, .013, 5, 0); } OURO(b); cx(b, 4.3, 3.12, -4.7, .03, .025, 5.44); FER(b); for (const y of [.15, 1.55, 2.95]) cx(b, 4.3, y, -4.7, .045, .06, 5.44); b.box(4.3, 1.6, -1.98, .12, 3.2, .12, .01);
    }
    /* 4. sinuca: a mesa. Bolas, taco e jogo são do mod_32_sinuca.js; a luminária é um objeto à parte, para sumir na vista de cima */
    JM.luzSinuca = b => { FER(b).cyl([0, 2.05, -.75], [0, 2.05, .75], .016, .016, 6); for (const k of [-.6, .6]) { FER(b).lathe([0, 1.82, k], Y, [[0, .2], [.1, .13], [.2, .03]], 12); b.mat(0xc8f0ff, .5, 0, 0, 1).ball([0, 1.83, k], .055, 10); corrente(b, [0, 2.05, k], [0, 3, k], 16); FER(b).cyl([0, 3, k], [0, 7, k], .009, .009, 5, 0); } };
    function sinuca(b) {
        b.at([3.95, 0, 1.45], qAxis(Y, PI / 2), b => {
            ROCHA(b); for (const k of [-1, 1]) b.box(0, .33, k * .8, 1, .66, .36, .03); MAD(b); for (const i of [-1, 1]) b.box(i * .68, .8, 0, .14, .14, 2.5, .02).box(0, .8, i * 1.18, 1.5, .14, .14, .02); b.box(0, .68, 0, 1.3, .12, 2.3, .02); b.mat(0x146a64, 1, 0, T.veludo); cx(b, 0, .8, 0, 1.24, .02, 2.24); b.mat(0x060505, .9); for (const i of [-1, 1]) for (const k of [-1, 0, 1]) b.cyl([i * .61, .8, k * 1.11], [i * .61, .875, k * 1.11], .055, .06, 12, 2); OURO(b); for (const i of [-1, 1]) for (const k of [-1, 1]) b.box(i * .69, .85, k * 1.19, .15, .06, .15, .01);
        });
        /* suporte de tacos, na ponta da grade */ MAD(b).box(4.3, 1.15, -1.8, .5, .06, .1, .01).box(4.3, .1, -1.8, .5, .08, .2, .01); for (let i = 0; i < 4; i++) b.mat(0x8a98a8, .35, .5, T.liga).cyl([4.12 + i * .12, .12, -1.76], [4.12 + i * .12, 1.6, -1.8], .013, .006, 6);
    }
    /* 7. dama: mesa e tabuleiro; as peças são do mod_31_dama_mesa.js */
    function dama(b) {
        mesaPedra(b, 5.3, 6.1, .95, .95, .76); MAD(b); cx(b, 5.3, .765, 6.1, .62, .012, .62); for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) { const x = 5.3 + (i - 3.5) * .068, z = 6.1 + (k - 3.5) * .068, e = (i + k) % 2; b.mat(e ? 0x18222e : 0xa8c4d4, .4); cx(b, x, .772, z, .068, .004, .068); }
        for (const s of [-1, 1]) { banqueta(b, 5.3 + s * .98, 6.1); banqueta(b, 1.5 + s * .98, 6.1); }
        /* luminária entre as duas mesas de jogo */ for (const x of [1.5, 5.3]) { FER(b).lathe([x, 2.3, 6.1], Y, [[0, .24], [.1, .16], [.2, .03]], 12); b.mat(0xc8f0ff, .5, 0, 0, 1).ball([x, 2.31, 6.1], .06, 10); corrente(b, [x, 2.5, 6.1], [x, 3.4, 6.1], 14); FER(b).cyl([x, 3.4, 6.1], [x, 7.4, 6.1], .009, .009, 5, 0); }
    }
    /* 9. baú de itens, com a frente para o salão (oeste). Fechado; a função de guardar ainda não existe. */
    const bau = b => b.at([9.42, 0, 6.2], qAxis(Y, -PI / 2), b => { MAD(b).box(0, .3, 0, 1.5, .56, .82, .02); MADC(b); const n = 8; for (let i = 0; i < n; i++) { const a = PI * i / n, c = PI * (i + 1) / n, y = t => .6 + sin(t) * .34, z = t => cos(t) * .41, m = (a + c) / 2; b.poly([[-.75, y(a), z(a)], [.75, y(a), z(a)], [.75, y(c), z(c)], [-.75, y(c), z(c)]], [0, sin(m), cos(m)]); } for (const s of [-1, 1]) { const f = []; for (let i = 0; i <= n; i++) f.push([s * .75, .6 + sin(PI * i / n) * .34, cos(PI * i / n) * .41]); b.poly(f, [s, 0, 0]); } OURO(b); for (const x of [-.6, 0, .6]) { b.box(x, .3, .415, .08, .58, .02, .004); const p = []; for (let i = 0; i <= n; i++) p.push([x, .6 + sin(PI * i / n) * .345, cos(PI * i / n) * .415]); b.tube(p, .022, 6); } b.box(0, .58, .43, .2, .22, .05, .012); b.mat(0x0a0806, .9).ball([0, .57, .458], .022, 8); AZUL(b); cx(b, 0, .592, .425, 1.42, .012, .01); });

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: OFICINAS                              */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function forja(b) {
        /* fornalha de plasma com coifa */ BLOCO(b).box(-9, .42, 13.45, 1.8, .84, 1.9, .03); b.mat(0x0c0806, 1); cx(b, -9, .85, 13.45, 1.3, .02, 1.35); let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const c = [0xff5a10, 0xff9a20, 0xffc040, 0x3a1008][i % 4]; b.mat(c, .8, 0, 0, i % 4 === 3 ? 0 : .95).ball([-9.55 + r() * 1.1, .87 + r() * .06, 12.85 + r() * 1.2], .05 + r() * .05, 6); } chama(b, -9.1, .9, 13.5, 1.8, 0xff7a30); chama(b, -8.8, .9, 13.2, 1.1, 0xff7a30); chama(b, -9.2, .9, 13.1, 1, 0xff7a30);
        ROCHA(b); b.lathe([-9, 2.1, 13.45], Y, [[0, 1.22], [.1, 1.24], [.12, 1.16], [1.3, .55], [4, .5]], 4); FER(b); for (const [x, z] of [[-9.8, 12.6], [-8.2, 12.6], [-8.2, 14.3]]) b.cyl([x, .84, z], [x, 2.15, z], .03, .03, 6, 0);
        /* fole */ b.at([-7.5, .55, 13.45], qAxis(Y, -PI / 2), b => { MAD(b); for (const y of [-.14, .16]) b.at([0, y, 0], qAxis(X, y > 0 ? -.16 : .16), b => b.box(0, 0, 0, .62, .04, .85, .012)); b.mat(0x2a3038, .9, 0, T.veludo).box(0, .01, -.04, .54, .24, .72, .05); FER(b).cyl([0, 0, .4], [0, 0, .7], .05, .025, 8); MAD(b).cyl([0, .2, -.4], [0, .34, -.75], .02, .02, 6); }); cx(b, -7.5, .19, 13.45, .5, .38, .4);
        /* bigorna no toco, martelo */ MAD(b).cyl([-7.6, 0, 11.55], [-7.6, .52, 11.55], .33, .3, 14); b.at([-7.6, .52, 11.55], Q0, b => { b.mat(0x3c3f46, .35, .9, T.ferro).box(0, .05, 0, .42, .1, .26, .02).box(0, .15, 0, .22, .14, .16, .02).box(.06, .28, 0, .5, .14, .2, .02); b.lathe([-.19, .28, 0], [-1, 0, 0], [[0, .075], [.12, .055], [.3, .004]], 10); FER(b).box(.1, .39, .02, .16, .08, .08, .01); MAD(b).cyl([.1, .39, .06], [.16, .38, .36], .014, .014, 6); b.mat(0xff6a18, .5, 0, 0, .9).box(-.08, .36, -.04, .3, .02, .035, .004); });
        /* tina de água */ JM.moveis.tonel(b, -6.35, 12.6); b.mat(0x2a5a78, .1, .1, T.agua, .15).cyl([-6.35, .84, 12.6], [-6.35, .85, 12.6], .26, .26, 18, 2);
        /* painel de armas na parede oeste; as armas são do mod_35_armas.js, com o meio em z = 10,38 (6,88 na sala) */
        MAD(b).box(-9.87, 1.6, 10.38, .06, 2.35, 2.16, .01); MADC(b); for (const y of [.5, 2.7]) b.box(-9.85, y, 10.38, .12, .1, 2.26, .012); for (const s of [-1, 1]) b.box(-9.85, 1.6, 10.38 + s * 1.09, .12, 2.3, .09, .012); FER(b); for (const [u, y] of [[-.78, 1.28], [.78, 1.28], [-.33, 1.72], [.1, 1.72]]) for (const k of u < -.5 || u > .5 ? [-.06, .06] : [0]) b.cyl([-9.85, y, 10.38 - u + k], [-9.66, y + .02, 10.38 - u + k], .008, .006, 6); cx(b, -9.79, 1.13, 10.38, .12, .02, .95); OURO(b); for (const y of [.56, 2.64]) cx(b, -9.785, y, 10.38, .008, .014, 2); b.mat(0x1c5a80, .5, 0, T.dados, .5); cx(b, -9.835, 2.25, 10.38, .012, .5, 1.7);
        /* bancada com ferramentas */ mesaPedra(b, -6.45, 14.05, 1, .6, .84); FER(b); for (let i = 0; i < 3; i++) b.cyl([-6.75 + i * .25, .86, 13.9], [-6.65 + i * .25, .86, 14.25], .014, .02, 6);
    }
    /* pista de ritmo: portal na parede, corredor de luz no chão e caixas de som. O jogo é do mod_39_ritmo.js. JM.PISTAS_RITMO = meio de cada uma */
    function ritmo(b) {
        for (const [i, x] of JM.PISTAS_RITMO.entries()) {
            MAD(b); for (const s of [-1, 1]) b.box(x + s * .84, 1.15, 14.36, .14, 2.3, .22, .03); b.box(x, 2.32, 14.36, 1.82, .16, .22, .03); b.mat(0x05070c, .4); cx(b, x, 1.14, 14.42, 1.56, 2.2, .04);
            for (let k = 0; k < 5; k++) { const w = 1.42 - k * .26, h = 2.02 - k * .37; (k + i) % 2 ? ROSA(b) : AZUL(b); for (const s of [-1, 1]) { cx(b, x + s * w / 2, 1.14, 14.395, .022, h, .008); cx(b, x, 1.14 + s * h / 2, 14.395, w, .022, .008); } }
            b.mat(0x101722, .18, .3); cx(b, x, .004, 11.5, 1.6, .008, 5.3); /* esquerda de quem joga (virado para o portal) = +x = azul */ AZUL(b); cx(b, x + .81, .009, 11.5, .022, .006, 5.3); ROSA(b); cx(b, x - .81, .009, 11.5, .022, .006, 5.3); b.mat(0x3a4a5e, .3); for (const s of [-.4, 0, .4]) cx(b, x + s, .0085, 11.5, .006, .004, 5.3);
            b.mat(0x9ae8ff, .4, 0, 0, .8).at([x, .008, 8.9], qAxis(X, PI / 2), b => b.ring([0, 0, 0], .36, .385, .006, 6).ring([0, 0, 0], .26, .268, .006, 6));
        }
        for (const [i, x] of [.55, 3.3, 5.95].entries()) { MAD(b).box(x, .85, 14.15, .6, 1.7, .5, .03); for (const [y, k] of [[.5, .22], [1.12, .22], [1.5, .09]]) b.at([x, y, 13.895], qAxis(Y, PI), b => { b.mat(0x0a0c11, .7).lathe([0, 0, 0], Z, [[0, k], [.012, k], [.004, k * .35], [.03, k * .3], [.036, .004]], 20); (i % 2 ? ROSA : AZUL)(b).ring([0, 0, .008], k, k + .014, .012, 24); }); }
    }
    /* canto da aparência: o vidro do espelho e as opções são do mod_40_espelho.js (JM.ESPELHO = lugar e tamanho) */
    function aparencia(b) {
        const E = JM.ESPELHO, z = E.z - DZ, my = E.y0 + E.h / 2; MADC(b); for (const s of [-1, 1]) { b.box(E.x + s * (E.w / 2 + .07), my, z + .03, .14, E.h + .28, .1, .02); b.box(E.x, my + s * (E.h / 2 + .07), z + .03, E.w, .14, .1, .02); }
        b.mat(0xe8f8ff, .4, 0, 0, 1); for (const s of [-1, 1]) cx(b, E.x + s * (E.w / 2 + .07), my, z - .025, .035, E.h - .1, .012); b.mat(0x9ae8ff, .4, 0, 0, .8).at([E.x, .008, 12.3], qAxis(X, PI / 2), b => b.ring([0, 0, 0], .5, .53, .006, 40)); 
        /* arara com mantos */ const cores = [0x2f6fb0, 0xa82a30, 0x3c8a4a, 0x7a3c90, 0xd08a2a, 0x1d1b22]; FER(b); for (const k of [10.95, 13.15]) { b.cyl([9.55, 0, k], [9.55, 1.9, k], .02, .02, 8); b.box(9.55, .02, k, .45, .04, .06, .01); } b.cyl([9.55, 1.88, 10.95], [9.55, 1.88, 13.15], .016, .016, 8);
        cores.forEach((c, i) => { const k = 11.2 + i * .34; FER(b).cyl([9.55, 1.88, k], [9.55, 1.76, k], .005, .005, 5, 0); b.at([9.55, 0, k], qAxis(Y, .12 * (i % 3 - 1)), b => { b.mat(c, 1, 0, T.veludo).ext([[-.05, 1.74], [.05, 1.74], [.2, 1.62], [.3, 1.05], [.21, 1.02], [.17, 1.3], [.22, .42], [-.22, .42], [-.17, 1.3], [-.21, 1.02], [-.3, 1.05], [-.2, 1.62]], .1); }); });
        /* balcão com luvas, máscaras e amostras de luz */ MAD(b).box(6.72, .45, 14.08, .62, .9, .56, .02); OURO(b); cx(b, 6.72, .86, 13.795, .58, .014, .008); [0x20c0f0, 0xff2aa0, 0x5aff9a, 0xffa030].forEach((c, i) => b.mat(c, .3, 0, T.vidro, .8).ball([6.52 + i * .135, .945, 13.95], .045, 12)); b.mat(0x20262e, .35, .6, T.liga).lathe([6.62, .9, 14.18], Y, [[0, .07], [.02, .07], [.03, .02], [.16, .02]], 14).ball([6.62, 1.13, 14.18], .085, 14); b.mat(0xff2aa0, .4, 0, 0, .9).tube([-1, -.5, 0, .5, 1].map(a => [6.62 + sin(a) * .09, 1.14, 14.18 - cos(a) * .09]), .012, 6);
    }
    const laboratorio = b => b.at([-10.25, 0, 0], Q0, b => {
        /* divisória entre o laboratório e a pista de ritmo */ BLOCO(b).box(9.97, 1.15, 12.5, .1, 2.3, 3.95, .02); FER(b).box(9.97, 2.32, 12.5, .16, .06, 4, .01).box(9.97, 1.17, 10.52, .16, 2.34, .1, .02); ROSA(b); cx(b, 10.026, 2.1, 12.5, .008, .02, 3.8); AZUL(b); cx(b, 9.914, 2.1, 12.5, .008, .02, 3.8);
        const m = JM.moveis; MAD(b).box(7.5, .87, 14.02, 3.3, .08, .84, .015).box(9.5, .87, 12.5, .84, .08, 3.85, .015); ROCHA(b); for (const [x, z, w, d] of [[6.1, 14.05, .2, .7], [7.9, 14.05, .2, .7], [9.5, 10.75, .7, .2], [9.5, 13.9, .7, .7]]) b.box(x, .41, z, w, .83, d, .02);
        for (let i = 0; i < 5; i++) m.frasco(b, 6.2 + i * .5, .91, 14 + .1 * (i % 2), i, 1 + .25 * (i % 3)); for (let i = 0; i < 4; i++) m.frasco(b, 9.55, .91, 10.95 + i * .42, i + 2, 1 + .2 * (i % 2)); MAD(b); for (const y of [1.7, 2.25]) cx(b, 7.6, y, 14.33, 3.2, .05, .3); for (let i = 0; i < 14; i++) m.frasco(b, 6.25 + (i % 7) * .45, i < 7 ? 1.725 : 2.275, 14.3, i, .8 + .2 * (i % 3));
        b.mat(0x20d8a0, .8, 0, T.dados, .9); b.poly([[9.86, 1.35, 11], [9.86, 1.35, 13.4], [9.86, 1.75, 13.4], [9.86, 1.75, 11]].map(p => [p[0] - .04, p[1], p[2]]), [-1, 0, 0], [[0, 0], [2.4, 0], [2.4, 1], [0, 1]]); MAD(b); cx(b, 9.82, 1.33, 12.2, .34, .04, 2.5);
        /* alambique */ b.mat(0x9ad8e8, .1, .1, T.vidro, .3).lathe([9.4, 1.1, 12.95], Y, [[0, .03], [.03, .1], [.12, .14], [.22, .1], [.3, .03], [.36, .03]], 16); b.mat(0xb07040, .3, .8, T.ferro).tube([[9.4, 1.45, 12.95], [9.4, 1.6, 13.05], [9.4, 1.52, 13.35], [9.4, 1.15, 13.55]], .016, 8); FER(b).lathe([9.4, .91, 12.95], Y, [[0, .1], [.02, .1], [.03, .03], [.18, .03], [.19, .08]], 12); chama(b, 9.4, .95, 12.95, .4); m.frasco(b, 9.4, .91, 13.55, 0, 1.1);
        b.mat(0xe0d4b0, .9, 0, T.papel).box(8.85, .925, 13.95, .3, .03, .4, .004); m.vela(b, 6, .91, 13.85, .15);
        /* caldeirão */ FER(b).lathe([7.5, .16, 11.9], Y, [[0, .2], [.08, .38], [.28, .5], [.5, .48], [.62, .4], [.66, .45], [.7, .45], [.69, .38], [.6, .37]], 28); for (let i = 0; i < 3; i++) { const a = i * 2.09 + .5; b.cyl([7.5 + cos(a) * .3, .2, 11.9 + sin(a) * .3], [7.5 + cos(a) * .44, 0, 11.9 + sin(a) * .44], .035, .03, 8); } b.mat(0x35d870, .2, 0, T.agua, .9).cyl([7.5, .76, 11.9], [7.5, .78, 11.9], .37, .37, 28, 2); b.mat(0x6aff9a, .2, 0, T.vidro, .8); for (let i = 0; i < 9; i++) b.ball([7.5 + cos(i * 2.4) * .09 * Math.sqrt(i), .79 + .04 * (i % 4), 11.9 + sin(i * 2.4) * .09 * Math.sqrt(i)], .025 + .012 * (i % 3), 8); chama(b, 7.4, 0, 11.98, 1); chama(b, 7.62, 0, 11.82, .8);
    });

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: MONTAGEM, CHÃO E LUZES                 */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* luminárias nas paredes (azul e rosa, uma sim, outra não): [x, z, para onde aponta, altura (2,35 se faltar)] */
    const TOCHAS = [[-7.2, -7.46, 0], [2.25, -7.46, 0], [9.96, -.625, -PI / 2], [-9.96, 8.15, PI / 2], [9.96, 8.15, -PI / 2], [-5.2, 14.46, PI], [6.9, 14.46, PI, 2.6]];
    function salao(b) {
        b.at([0, 0, DZ], Q0, b => {
            boliche(b); cinema(b); basquete(b); sinuca(b); dama(b); bau(b); forja(b); laboratorio(b); ritmo(b); aparencia(b); TOCHAS.forEach(([x, z, a, y], i) => tocha(b, x, y || 2.35, z, a, i % 2 ? 0xff50b0 : 0x50c8ff));
            /* 5. muro do quadro */ BLOCO(b).box(-3.8, 1.6, 7.42, 4.9, 3.2, .4, .03); ROCHA(b).box(-3.8, 3.26, 7.42, 5.1, .14, .52, .03); for (const s of [-1, 1]) { b.box(-3.8 + s * 2.5, 1.7, 7.42, .34, 3.4, .5, .03); s < 0 ? AZUL(b) : ROSA(b); for (const k of [-1, 1]) cx(b, -3.8 + s * 2.5, 1.7, 7.42 + k * .252, .04, 2.9, .008); ROCHA(b); } for (let i = 0; i < 5; i++) JM.moveis.vela(b, -5.4 + i * .8, 3.33, 7.42, .1 + .05 * (i % 3), .03);
            estandarte(b, -4.9, 3, 7.63, 0, 0xa040ff, 1); estandarte(b, -2.7, 3, 7.63, 0, 0x20b8ff, 3);
            roda(b, -3.1, 3.9, 1.5, 7.4, 1.7); roda(b, 0, 3.9, 10.2, 7.5, 1.4); pedestal(b, 1.35, -7); pedestal(b, 3.2, -7); estandarte(b, 2.25, 4.3, -7.44, 0, 0xff3a5a, 0); for (const [z, c, n] of [[5.6, 0xff2aa0, 3], [6.9, 0x20b8ff, 0]]) estandarte(b, -9.93, 3.7, z, PI / 2, c, n); estandarte(b, 9.93, 3.7, 4.4, -PI / 2, 0x20d8a0, 1); estandarte(b, 9.93, 3.7, 2.125, -PI / 2, 0xff8a28, 2);
        });
        JM.moveis.quadro(b);
    }
    /* móveis que não deixam pisar, em medidas da planta e já com folga para o corpo */
    const F = .2, corpo = (a, c, d, e) => [a - F, c - F + DZ, d + F, e + F + DZ];
    const CHAO = [corpo(-9.75, -7.5, -7.95, 3.2), corpo(-9.3, 4.7, -8.3, 5.2), ...FILAS.flatMap(z => [corpo(-5.35, z - .3, -3.8, z + .35), corpo(-2.42, z - .3, -.87, z + .35)]), corpo(4.25, -7.5, 4.35, -1.75), corpo(2.7, .7, 5.2, 2.2), corpo(1.06, 5.78, 1.94, 6.42), corpo(4.82, 5.62, 5.78, 6.58),
        ...[.52, 2.48, 4.32, 6.28].map(x => corpo(x - .1, 6, x + .1, 6.2)), corpo(-6.45, 7.2, -1.15, 7.65), corpo(-5.6, 5.5, -4.2, 6.1), corpo(9, 5.45, 10, 6.95), corpo(-10, 12.4, -8.1, 14.5), corpo(-8, 13.1, -7, 13.8), corpo(-7.95, 11.25, -7.2, 11.85), corpo(-9.9, 9.25, -9.6, 11.5), corpo(-6.95, 13.75, -5.95, 14.5), corpo(-6.65, 12.3, -6.05, 12.9), corpo(-4.4, 13.6, -1.1, 14.5), corpo(-1.17, 10.5, -.2, 14.5), corpo(-3.2, 11.45, -2.3, 12.35),
        corpo(.25, 13.9, 6.25, 14.5), corpo(6.4, 13.8, 7.05, 14.5), corpo(9.3, 10.85, 9.9, 13.25), corpo(1.05, -7.5, 1.65, -6.75), corpo(2.9, -7.5, 3.5, -6.75)];
    /* até 22 luzes; as 4 mais perto do jogador também dão reflexo (mod_03_cena). r = metros a mais nessa escolha; cine = baixa durante o filme */
    const LUZES = [...TOCHAS.map(([x, z, a, y], i) => luz(x + sin(a) * .4, (y || 2.35) + .25, z + cos(a) * .4, TOCHA[i % 2], .25 + i * .03, i ? null : { cine: true })), luz(-3.1, 4.1, 1.5, [6, 7.6, 9.6], .2, { r: 2, cine: true }), luz(0, 4.1, 10.2, [5.6, 7, 8.8], .22, { r: 1.5 }), luz(3.95, 1.75, 1.45, [2, 2.3, 2.5], .1, { r: .5 }), luz(1.5, 2.15, 6.1, [2, 2.2, 2.4], .1), luz(5.3, 2.15, 6.1, [2, 2.2, 2.4], .12), luz(-3.8, 3, 5.7, [3.2, 3.7, 4.2], .1, { r: 1 }),
        luz(-9, 1.35, 13, FOGO, 1.2, { r: 1 }), luz(3.3, 1.9, 12.6, [2.6, 1.3, 3.6], .5, { r: .5 }), luz(-2.75, 1.25, 11.9, [.7, 3.4, 1.4], .6, { r: .5 }), luz(8, 2.5, 12.9, [4.6, 5, 5.4], .05, { r: 1 }), luz(8.85, .9, 2.3, [.7, 2.2, 3.8], .5, { r: 1 }), luz(-3.1, 2.4, -5.4, [2.2, 2.6, 4.6], .2, { r: 1 }), luz(-8.8, 1.9, -5.6, [3, .7, 2.1], .2), luz(8.2, 3.3, -4.65, [4.8, 3.1, 1.6], .2)];

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: A SALA E OS LUGARES DO SALÃO            */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* chega = [x, z, rumo] onde o jogador nasce (medidas da sala; rumo 0 = olhando para -z); prof = [x, 0, z, rumo da professora]; quadro = tem quadro verde */
    const C = JM.CIRCULOS.salao;
    JM.salas = {
        salao: { nome: "Estação das Sombras", quadro: true, chega: [C.p[0], C.p[1], PI / 2], pit: -.03, prof: [-1.4, 0, 2.62, PI], chao: CHAO, luzes: LUZES, montar: salao,
            sobre: "uma grande estação de metal com luzes de neon azuis e rosa, telas de dados nas paredes e um planeta de luz no alto, com telão de cinema, quadro verde, mesa de xadrez, mesa de dama, sinuca, pista de boliche, cesta de basquete, forja de plasma com uma parede de armas (espadas de energia e arma laser), laboratório de poções ao lado da forja, duas pistas do jogo de ritmo Ritmo Neon, um espelho para mudar a aparência, baú de itens, dois guardiões de metal e um círculo de luz no chão, onde os jogadores chegam",
            livre: "O salão vai de x=-10 a 10 e de z=-11 a 11. A praça livre para mods fica em volta de (-3.1, 0, -2), com raio de 1,5 m." }
    };
    /* atalhos do mapa e do menu: lugar = [x, z, rumo] nas medidas da sala; aba = tela que abre junto */
    const L = (nome, x, z, rumo, pit, aba) => ({ nome, sala: "salao", lugar: [x, z + DZ, rumo], pit: pit || 0, aba });
    JM.lugares = {
        circulo: L("Círculo de luz", C.p[0], C.p[1] - DZ, PI / 2), aula: L("Quadro verde", -3.7, 3.2, PI, .04, "aula"), jogos: L("Xadrez", 1.5, 7.45, 0, -.42, "xadrez"), cinema: L("Telão de cinema", -3.1, -.6, 0, .1, "cinema"), dama: L("Dama", 5.3, 7.45, 0, -.42, "dama"), sinuca: L("Sinuca", 1.9, 1.45, -PI / 2, -.22), boliche: L("Boliche", -8.8, 4.1, 0, -.08),
        basquete: L("Cesta de basquete", 5.6, -4.65, -PI / 2, .22), bau: L("Baú de itens", 8, 6.2, -PI / 2, -.35, "armas"), armas: L("Parede de armas", -7.4, 10.38, PI / 2, -.02), desafio: L("Guardiões", 2.25, -4.6, 0, -.05, "desafio"), forja: L("Forja", -6.6, 10.5, PI * .78, -.12), laboratorio: L("Laboratório", -2.9, 9.9, PI, -.1), ritmo: L("Ritmo Neon", 3.3, 7.9, PI, -.02, "ritmo"), espelho: L("Espelho", 8, 12.2, PI, -.04)
    };
})();
