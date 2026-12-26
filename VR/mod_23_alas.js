/* =====================================================================
   salamagia — mod_23_alas.js
   Móveis, luzes e textos dos ambientes novos do castelo: pátio, corredores, ginásio, biblioteca, salão principal, masmorra, salão de
   boliche e sinuca, estufa, cozinha, laboratório e dormitório. O mod_18_cenarios.js junta tudo na LISTA dele (JM.alas).
   Medidas de cada sala: origem no centro do chão, x para a direita, z para a porta de entrada (o fundo é -z). Tamanho e portas: mod_22_castelo.js.
   chao = móveis que não deixam pisar, já com folga para o corpo. Não pôr nada na frente das portas. prof: null = a professora não fica ali.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, T } = JM, { PI, sin, cos, max, qAxis, qMul, trs, X, Y, Z, Q0 } = M;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: PEÇAS                                 */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const MAD = b => b.mat(0x4a2c18, .6, 0, T.madeira), MADC = b => b.mat(0x6a4426, .6, 0, T.madeira), FER = b => b.mat(0x2d2e30, .5, .8, T.ferro), OURO = b => b.mat(0xc9a24a, .35, .8), PED = b => b.mat(0x77746f, .88, 0, T.pedra);
    /* caixa simples, de 12 triângulos: para o que se repete muito */
    function cx(b, x, y, z, w, h, d) { w /= 2; h /= 2; d /= 2; for (const [n, u, v] of [[X, Y, Z], [Y, Z, X], [Z, X, Y]]) for (const s of [-1, 1]) { const P = (i, j) => [x + (n[0] * s + u[0] * i + v[0] * j) * w, y + (n[1] * s + u[1] * i + v[1] * j) * h, z + (n[2] * s + u[2] * i + v[2] * j) * d]; b.poly([P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], n.map(k => k * s)); } return b; }
    const chama = (b, x, y, z, s) => { b.mat(0xff8a28, .5, 0, T.chama, 1); for (const [dx, h, r] of [[0, .09, .1], [.08, .05, .07], [-.08, .04, .07], [.02, .22, .06], [-.02, .31, .034]]) b.ball([x + dx * s, y + h * s, z], r * s, 8); };
    /* tocha na parede; ang = para onde ela aponta (0 = +z) */
    const tocha = (b, x, y, z, ang) => b.at([x, y, z], qAxis(Y, ang), b => { FER(b).box(0, -.1, .03, .1, .26, .05, .01).cyl([0, -.2, .1], [0, .04, .2], .02, .028, 8).cyl([0, .02, .19], [0, .1, .22], .05, .075, 10); chama(b, 0, .1, .22, .62); });
    /* mesa retangular */
    function mesa(b, x, z, w, d, h = .76) { MADC(b).box(x, h - .03, z, w, .06, d, .01); for (const i of [-1, 1]) for (const k of [-1, 1]) cx(b, x + i * (w / 2 - .09), (h - .06) / 2, z + k * (d / 2 - .09), .08, h - .06, .08); }
    const banco = (b, x, z, w, d) => { MAD(b).box(x, .43, z, w, .05, d, .01); const l = w > d; for (const s of [-1, 1]) cx(b, x + (l ? s * (w / 2 - .12) : 0), .2, z + (l ? 0 : s * (d / 2 - .12)), l ? .07 : d < w ? .07 : w * .8, .41, l ? d * .8 : .07); };
    /* cadeira virada para o ângulo dado (0 = -z) */
    const cadeira = (b, x, z, a) => b.at([x, 0, z], qAxis(Y, a), b => { MAD(b).box(0, .45, 0, .42, .05, .42, .01).box(0, .82, .2, .42, .5, .04, .01); for (const i of [-1, 1]) for (const k of [-1, 1]) cx(b, i * .18, .21, k * .18, .045, .43, .045); });
    const banqueta = (b, x, z) => { MAD(b).cyl([x, .44, z], [x, .49, z], .17, .17, 14); for (let i = 0; i < 3; i++) { const a = i * 2.094; b.cyl([x + cos(a) * .15, 0, z + sin(a) * .15], [x + cos(a) * .09, .45, z + sin(a) * .09], .018, .02, 6, 0); } };
    /* estante de livros encostada numa parede: L = comprimento, n = prateleiras; ang como na tocha */
    function livros(b, x, z, ang, L, n = 5) {
        const H = .16 + n * .46; b.at([x, 0, z], qAxis(Y, ang), b => {
            MAD(b); cx(b, 0, H / 2, .02, L, H, .03); for (const s of [-1, 1]) cx(b, s * L / 2, H / 2, .16, .06, H, .32); for (let i = 0; i <= n; i++) cx(b, 0, .1 + i * .46, .16, L, .04, .32); b.box(0, H + .02, .17, L + .12, .1, .38, .015);
            b.mat(0xffffff, .8, 0, T.livros); for (let i = 0; i < n; i++) { const y = .12 + i * .46, u = x * 3 + z * 5 + i * 7.3; b.poly([[-L / 2 + .03, y, .27], [L / 2 - .03, y, .27], [L / 2 - .03, y + .42, .27], [-L / 2 + .03, y + .42, .27]], Z, [[u, 0], [u + L, 0], [u + L, 1], [u, 1]]); }
        });
    }
    function lareira(b, x, z, ang) {
        b.at([x, 0, z], qAxis(Y, ang), b => {
            PED(b); for (const s of [-1, 1]) b.box(s * .82, .72, .22, .36, 1.44, .44, .02); b.box(0, 1.52, .24, 2.16, .2, .52, .02).box(0, 2.3, .14, 1.5, 1.4, .3, .03); b.mat(0x141010, 1, 0, 0); cx(b, 0, .7, .03, 1.3, 1.4, .04); b.mat(0x3a3634, .95, 0, T.pedra); cx(b, 0, .02, .5, 2.1, .04, .9);
            MADC(b); for (const [dx, y] of [[-.18, .1], [.16, .1], [0, .22]]) b.cyl([dx - .3, y, .26], [dx + .3, y + .02, .22], .065, .06, 8); chama(b, 0, .16, .25, 2); JM.moveis.vela(b, -.85, 1.62, .28, .16); JM.moveis.vela(b, .85, 1.62, .28, .12); OURO(b).at([0, 2.35, .3], Q0, b => b.ring([0, 0, 0], .24, .28, .03, 28));
        });
    }
    /* estandarte de parede com um símbolo próprio do castelo: 0 estrela, 1 lua, 2 folha, 3 chama */
    function estandarte(b, x, y, z, ang, cor, sim) {
        b.at([x, y, z], qAxis(Y, ang), b => {
            FER(b).cyl([-.42, .02, .05], [.42, .02, .05], .016, .016, 8); b.mat(cor, 1, 0, T.veludo).ext([[-.36, 0], [.36, 0], [.36, -1.2], [0, -1.5], [-.36, -1.2]], .02, .05); b.mat(0xe8c860, .6, 0, 0, .12);
            if (sim === 0) for (let i = 0; i < 5; i++) { const a = PI / 2 + i * PI * 4 / 5, c = a + PI * 4 / 5; b.cyl([cos(a) * .2, -.6 + sin(a) * .2, .065], [cos(c) * .2, -.6 + sin(c) * .2, .065], .011, .011, 6); }
            else if (sim === 1) { const p = []; for (let i = 0; i <= 12; i++) { const a = -PI * .72 + PI * 1.44 * i / 12 + PI; p.push([cos(a) * .2, -.6 + sin(a) * .2]); } for (let i = 12; i >= 0; i--) { const a = -PI * .6 + PI * 1.2 * i / 12 + PI; p.push([.08 + cos(a) * .17, -.6 + sin(a) * .17]); } b.ext(p, .012, .066); }
            else if (sim === 2) b.ext([[0, -.4], [.12, -.55], [.1, -.7], [0, -.8], [-.1, -.7], [-.12, -.55]], .012, .066); else b.ext([[0, -.36], [.06, -.5], [.14, -.62], [.08, -.8], [-.08, -.8], [-.14, -.6], [-.05, -.52]], .012, .066);
        });
    }
    /* armadura de enfeite, parada junto à parede */
    const armadura = (b, x, z, ang) => b.at([x, 0, z], qAxis(Y, ang), b => { PED(b).box(0, .1, 0, .6, .2, .5, .02); b.mat(0x8c929a, .3, .9, T.ferro); for (const s of [-1, 1]) { b.lathe([s * .1, .2, 0], Y, [[0, .07], [.06, .06], [.4, .065], [.48, .08], [.85, .09]], 10).ball([s * .25, 1.52, 0], .085, 10).cyl([s * .27, 1.5, 0], [s * .29, 1.1, .05], .05, .045, 8).cyl([s * .29, 1.1, .05], [s * .16, 1.08, .24], .042, .04, 8); } b.lathe([0, 1.02, 0], Y, [[0, .17], [.12, .15], [.34, .2], [.5, .19], [.58, .08]], 16).lathe([0, 1.62, 0], Y, [[0, .07], [.05, .11], [.2, .12], [.3, .08], [.34, .01]], 14); b.mat(0x101014, .8).box(0, 1.76, .11, .15, .025, .03); FER(b).cyl([.16, .2, .27], [.16, 2.2, .27], .016, .016, 8).lathe([.16, 2.2, .27], Y, [[0, .02], [.05, .05], [.3, .002]], 8); b.mat(0x7a2238, 1, 0, T.veludo).lathe([0, 1.94, -.02], Y, [[0, .02], [.1, .045], [.2, .01]], 8); });
    const cogumelo = (b, x, z, s, cor) => { b.mat(0xe8dcc8, .7, 0, 0, .1).cyl([x, 0, z], [x, .12 * s, z], .02 * s, .015 * s, 8, 0); b.mat(cor, .5, 0, T.vidro, .7).lathe([x, .1 * s, z], Y, [[0, .07 * s], [.03 * s, .065 * s], [.07 * s, .03 * s], [.08 * s, .005]], 12); };
    const barril = (b, x, z) => JM.moveis.tonel(b, x, z);
    const tapete = (b, x, z, w, d, cor) => { b.mat(cor, 1, 0, T.veludo); cx(b, x, .004, z, w, .008, d); OURO(b); b.mat(0xc9a24a, 1, 0, T.veludo); for (const s of [-1, 1]) { cx(b, x + s * (w / 2 - .06), .007, z, .03, .008, d - .1); cx(b, x, .007, z + s * (d / 2 - .06), w - .1, .008, .03); } };
    const luz = (x, y, z, c, fl = 1) => ({ p: [x, y, z], c, fl }), VELA = [2.2, 1.3, .5], TOCHA = [2.4, 1.15, .35], GRANDE = [4.6, 2.8, 1.2];
    /* escada em caracol, de enfeite: sobe até o teto */
    function caracol(b, x, z, H, giro) { MAD(b).cyl([x, 0, z], [x, H, z], .09, .09, 12, 0); const N = Math.round(H / .2), ps = []; for (let i = 0; i < N; i++) { const a = giro + i * .36, y = .2 + i * .2; b.at([x, y, z], qAxis(Y, -a), b => { MADC(b); cx(b, .52, -.02, 0, .9, .045, .3); FER(b).cyl([.94, 0, 0], [.94, .85, 0], .011, .011, 5, 0); }); ps.push([x + cos(a) * .94, y + .86, z + sin(a) * .94]); } OURO(b).tube(ps, .024, 7); }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: PÁTIO E CORREDORES                    */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function patio(b) {
        /* caminhos: volta do claustro, cruz e roda da fonte */
        b.mat(0x9a948a, .85, 0, T.piso); for (const s of [-1, 1]) { cx(b, 0, .006, s * 6.1, 14, .012, 1.8); cx(b, s * 6.1, .006, 0, 1.8, .012, 10.4); cx(b, 0, .005, s * 3.6, 2.4, .012, 3.2); cx(b, s * 3.6, .005, 0, 3.2, .012, 2.4); } b.cyl([0, .002, 0], [0, .014, 0], 2.75, 2.75, 48, 2);
        /* fonte */
        PED(b).lathe([0, 0, 0], Y, [[0, 1.62], [.08, 1.62], [.1, 1.5], [.44, 1.46], [.46, 1.58], [.54, 1.58], [.54, 1.38], [.2, 1.36]], 40).lathe([0, .1, 0], Y, [[0, .5], [.2, .3], [.5, .16], [1, .13], [1.12, .3], [1.24, .72], [1.3, .74], [1.3, .66], [1.22, .6]], 28).lathe([0, 1.3, 0], Y, [[0, .1], [.4, .08], [.5, .22], [.6, .34], [.64, .34], [.62, .28]], 20);
        b.mat(0x2a7fb0, .12, .1, T.agua, .5).cyl([0, .4, 0], [0, .42, 0], 1.39, 1.39, 40, 2).cyl([0, 1.33, 0], [0, 1.35, 0], .67, .67, 28, 2).cyl([0, 1.9, 0], [0, 1.915, 0], .3, .3, 18, 2);
        b.mat(0x5fb8e8, .2, 0, T.vidro, .5); for (let i = 0; i < 8; i++) { const a = i * PI / 4, R = (r, y) => [cos(a) * r, y, sin(a) * r]; b.tube([R(.66, 1.38), R(.84, 1.34), R(.98, 1.05), R(1.05, .7), R(1.08, .43)], [.018, .02, .018, .014, .01], 6); } for (let i = 0; i < 5; i++) { const a = i * 1.257, R = (r, y) => [cos(a) * r, y, sin(a) * r]; b.tube([R(.02, 1.95), R(.06, 2.3), R(.16, 2.38), R(.26, 2.2), R(.3, 1.92)], [.012, .014, .014, .012, .008], 6); }
        /* canteiros: sebe, árvore, flores e um banco de pedra em cada quarto */
        const F = [0xe05a7a, 0xf0c040, 0x9a6ae0, 0x5ab0e8]; for (const [i, k, n] of [[-1, -1, 0], [1, -1, 1], [-1, 1, 2], [1, 1, 3]]) {
            b.mat(0x2f5a28, 1, 0, T.grama); b.box(i * 3.3, .3, k * 5.02, 3.4, .6, .3, .06).box(i * 5.02, .3, k * 3.3, .3, .6, 3.4, .06); const x = i * 3.9, z = k * 3.9; b.mat(0x4a3420, .9, 0, T.madeira).tube([[x, 0, z], [x + .04, .8, z], [x - .03, 1.5, z + .04], [x + .05, 2.1, z]], [.17, .12, .1, .06], 9);
            b.mat([0x3a6a2c, 0x4a7a30, 0x2f6238, 0x55702a][n], 1, 0, T.grama); for (const [dx, y, dz, r] of [[0, 2.5, 0, .72], [.55, 2.2, .2, .5], [-.5, 2.25, -.2, .52], [.1, 2.2, -.55, .48], [-.1, 2.95, .1, .5], [-.15, 2.15, .55, .46]]) b.ball([x + dx, y, z + dz], r, 12);
            for (let j = 0; j < 9; j++) { const a = j * .7, fx = i * (2.55 + .3 * (j % 3)), fz = k * (3.35 + .22 * j % 1.3); b.mat(0x3d7a3a, .8).cyl([fx, 0, fz], [fx, .2 + .05 * (j % 3), fz], .006, .006, 4, 0); b.mat(F[(n + j) % 4], .6, 0, 0, .12).ball([fx, .24 + .05 * (j % 3), fz], .038, 6); }
            PED(b); b.at([i * 2.75, 0, k * 2.75], qAxis(Y, Math.atan2(-i, -k)), b => { b.box(0, .44, 0, 1.1, .09, .38, .02); for (const s of [-1, 1]) b.box(s * .4, .2, 0, .14, .4, .3, .02); });
            FER(b).lathe([i * 1.75, 0, k * 4.6], Y, [[0, .14], [.06, .12], [.12, .04], [2.1, .03], [2.16, .1]], 10); b.mat(0xffd890, .4, 0, T.vidro, 1).lathe([i * 1.75, 2.16, k * 4.6], Y, [[0, .08], [.06, .11], [.26, .1], [.32, .05]], 10); FER(b).lathe([i * 1.75, 2.46, k * 4.6], Y, [[0, .13], [.12, .03], [.18, .01]], 10);
            estandarte(b, i * 2.6, 3.9, k * 6.95, k > 0 ? PI : 0, [0x27407a, 0x5a1f6a, 0x1f5a38, 0x7a2238][n], n);
        }
    }
    /* m = 1 no corredor oeste e -1 no leste (portas espelhadas) */
    const corredor = m => b => {
        const A = JM.moveis.arandela; for (const z of [-11.4, -4.6, 4.8, 12]) A(b, -m * 1.58, 2.15, z, m * PI / 2); for (const z of [-6.8, -3, 3, 6.8]) A(b, m * 1.58, 2.15, z, -m * PI / 2);
        [-5.9, 2.6, 6.2, -2.5].forEach((z, i) => estandarte(b, -m * 1.58, 2.75, z, m * PI / 2, [0x27407a, 0x5a1f6a, 0x1f5a38, 0x7a2238][i], i)); armadura(b, m * 1.1, -8.4, -m * PI / 2); armadura(b, m * 1.1, 8.2, -m * PI / 2); armadura(b, 0, -12.45, 0); armadura(b, 0, 12.45, PI);
    };
    const luzCorredor = m => [-11.4, -4.6, 4.8, 12].map((z, i) => luz(-m * 1.25, 2.35, z, VELA, 1 + i * .13)).concat([-6.8, -3, 3, 6.8].map((z, i) => luz(m * 1.25, 2.35, z, VELA, 1.2 + i * .1)));

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: GINÁSIO, BIBLIOTECA E SALÃO PRINCIPAL  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function ginasio(b) {
        const L = () => b.mat(0xf2ede0, .6), y = .004, linha = (x, z, w, d) => cx(b, x, y, z, w, .006, d), aro = (x, z, r) => b.at([x, y, z], qAxis(X, -PI / 2), b => b.ring([0, 0, 0], r - .025, r + .025, .006, 40));
        for (const s of [-1, 1]) { b.mat(0xa03c28, .5, 0, T.tabua); cx(b, s * 4.85, .002, 0, 2.6, .004, 2.4); }
        L(); for (const s of [-1, 1]) { linha(0, s * 3.4, 12.4, .05); linha(s * 6.2, 0, .05, 6.8); for (const k of [-1, 1]) linha(s * 4.85, k * 1.2, 2.7, .05); linha(s * 3.5, 0, .05, 2.4); aro(s * 3.5, 0, .9); } linha(0, 0, .05, 6.8); aro(0, 0, 1); b.mat(0x2a5a9a, .5).at([0, .003, 0], qAxis(X, -PI / 2), b => b.ring([0, 0, 0], 0, .5, .005, 32));
        for (const s of [-1, 1]) b.at([s * 6.9, 0, 0], qAxis(Y, -s * PI / 2), b => { FER(b).cyl([0, 3.3, 0], [0, 3.05, .62], .045, .045, 8).cyl([0, 2.6, 0], [0, 2.9, .62], .035, .035, 8); b.mat(0xe8e4d8, .4).box(0, 3.05, .68, 1.5, .95, .05, .01); b.mat(0xb03020, .5); for (const [x, yy, w, h] of [[0, 3.05, .5, .035], [0, 2.7, .5, .035], [-.25, 2.88, .035, .38], [.25, 2.88, .035, .38]]) b.box(x, yy, .71, w, h, .012, .002); b.mat(0xe06020, .4, .3).at([0, 2.68, .97], qAxis(X, PI / 2), b => b.ring([0, 0, 0], .22, .245, .025, 24)); b.mat(0xf0ece0, .9); for (let i = 0; i < 12; i++) { const a = i * PI / 6, c = a + .3; b.cyl([cos(a) * .22, 2.67, .97 + sin(a) * .22], [cos(c) * .13, 2.25, .97 + sin(c) * .13], .005, .005, 4, 0); } });
        /* estante de bolas, bancos e estandartes */
        MADC(b); for (const yy of [.12, .5, .88]) cx(b, -4.6, yy, -4.55, 1.9, .04, .4); for (const s of [-1, 1]) cx(b, -4.6 + s * .95, .5, -4.55, .05, 1, .42); for (let i = 0; i < 14; i++) b.mat([0xd8762a, 0xd8762a, 0xe8e4d8, 0x2a6ab0][i * 5 % 4], .7).ball([-5.35 + i % 7 * .25, i < 7 ? .26 : .64, -4.55], .118, 14);
        b.mat(0xd8762a, .7).ball([2.1, .12, -1.7], .12, 18); b.mat(0x2a1a10, .8); for (const q of [Q0, qAxis(X, PI / 2), qAxis(Y, PI / 2)]) b.at([2.1, .12, -1.7], q, b => b.ring([0, 0, 0], .118, .122, .006, 28)); banco(b, 3.6, -4.5, 3.4, .34); banco(b, -3.9, 4.55, 3.4, .34); banco(b, 3.9, 4.55, 3.4, .34);
        [-3, 0, 3].forEach((x, i) => estandarte(b, x, 4, -4.95, 0, [0x27407a, 0x7a2238, 0x1f5a38][i], i)); for (const x of [-3.5, 3.5]) JM.moveis.lustre(b, x, 0, 4.4, 6.2, 1.5, 8);
    }
    function biblioteca(b) {
        for (const x of [-4.7, -1.6, 1.6, 4.7]) livros(b, x, 4.96, PI, 3, 6); for (const x of [-4.9, 4.9]) livros(b, x, -4.96, 0, 3, 6); for (const s of [-1, 1]) for (const z of [.9, 3.2]) livros(b, s * 6.96, z, -s * PI / 2, 2.2, 6);
        for (const s of [-1, 1]) { livros(b, s * 2.9, 2.5, 0, 2.2, 4); livros(b, s * 2.9, 2.5, PI, 2.2, 4); caracol(b, s * 4.7, -.6, 4.6, s > 0 ? 0 : PI); mesa(b, s * 1.55, -.4, 1.5, .95); b.mat(0x2f6a3a, .4, .1, T.vidro, .5).lathe([s * 1.55, 1.05, -.4], Y, [[0, .16], [.08, .13], [.12, .03]], 16); OURO(b).lathe([s * 1.55, .76, -.4], Y, [[0, .09], [.02, .08], [.04, .015], [.3, .012]], 12); for (const k of [-1, 1]) cadeira(b, s * 1.55, -.4 + k * .72, k > 0 ? 0 : PI); b.mat(0x5a1a24, .8).box(s * 1.55 - .45, .79, -.3, .26, .05, .19, .004); b.mat(0x1f3a5a, .8).box(s * 1.55 - .43, .84, -.31, .24, .05, .18, .004); b.mat(0xe6dcc0, .9, 0, T.papel).box(s * 1.55 + .4, .775, -.42, .4, .02, .28, .004); }
        tapete(b, 0, -2.2, 2, 4.6, 0x4a0e1f); JM.moveis.lustre(b, 0, -1, 3.7, 5.5, 1.5, 8); JM.moveis.arandela(b, -2.2, 2.4, -4.95, 0); JM.moveis.arandela(b, 2.2, 2.4, -4.95, 0);
        /* globo celeste */ MAD(b).lathe([0, 0, 1.7], Y, [[0, .3], [.05, .26], [.1, .05], [.55, .045], [.6, .12]], 14); b.mat(0x1f3f7a, .4, .1, 0, .06).ball([0, 1, 1.7], .32, 22); b.mat(0xffe6a0, .5, 0, 0, .6); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = -.95 + i * .075, r = Math.sqrt(max(0, 1 - y * y)); b.ball([cos(a) * r * .32, 1 + y * .32, 1.7 + sin(a) * r * .32], .007 + .004 * (i % 3), 5); } OURO(b).at([0, 1, 1.7], qAxis(X, .4), b => b.ring([0, 0, 0], .35, .37, .02, 36));
    }
    function salao(b) {
        const m = JM.moveis; for (const [x, z] of [[-2.2, -2.1], [2.2, -2.1], [-2.2, 2.5], [2.2, 2.5]]) {
            mesa(b, x, z, .95, 2.7); for (const s of [-1, 1]) banco(b, x + s * .74, z, .3, 2.5); b.mat(0x6a1a2a, 1, 0, T.veludo); cx(b, x, .762, z, .36, .006, 2.72);
            for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const zz = z - 1 + i * .66; OURO(b).lathe([x + s * .3, .762, zz], Y, [[0, .1], [.012, .12]], 14); b.mat(0xb8bcc4, .3, .8).lathe([x + s * .3, .762, zz + .2], Y, [[0, .03], [.01, .008], [.06, .008], [.08, .03], [.13, .034]], 10); }
            for (const zz of [-.75, .75]) { b.mat(0xb8bcc4, .3, .8).lathe([x, .765, z + zz], Y, [[0, .07], [.02, .02], [.16, .018], [.17, .04]], 10); m.vela(b, x, .93, z + zz, .14); } b.mat(0xb06a2a, .8, 0, T.papel); for (let i = 0; i < 3; i++) b.at([x, .83, z - .14 + i * .14], Q0, b => b.ball([0, 0, 0], .065, 10)); [0xc02a28, 0x6aa02a, 0xd8a020].forEach((c, i) => b.mat(c, .4).ball([x + .1 * (i - 1), .82, z + .42], .045, 10));
        }
        /* mesa dos professores, lareira ao fundo e estandartes */
        mesa(b, 0, -5.1, 4.6, .9, .8); b.mat(0x27407a, 1, 0, T.veludo); cx(b, 0, .803, -5.1, 4.62, .006, .5); for (const x of [-1.7, -.85, .85, 1.7]) cadeira(b, x, -5.75, PI); MAD(b).box(0, .5, -5.8, .7, .1, .6, .03).box(0, 1.15, -6.05, .74, 1.3, .1, .03); OURO(b).ball([-.33, 1.85, -6.05], .05, 10).ball([.33, 1.85, -6.05], .05, 10).at([0, 1.9, -6.05], Q0, b => b.ring([0, 0, 0], .1, .13, .03, 20)); lareira(b, 0, -6.98, 0); m.vela(b, -1.2, .8, -5.1, .18); m.vela(b, 1.2, .8, -5.1, .18);
        [-3.3, 3.3].forEach((x, i) => estandarte(b, x, 3.9, -6.95, 0, [0x27407a, 0x7a2238][i], i ? 3 : 0)); [-4.6, -1.9, 1.9, 4.9].forEach((z, i) => { estandarte(b, -4.95, 3.9, z, PI / 2, [0x5a1f6a, 0x1f5a38, 0x7a2238, 0x27407a][i], [1, 2, 3, 0][i]); if (i !== 1 && i !== 2) estandarte(b, 4.95, 3.9, z, -PI / 2, [0x1f5a38, 0, 0, 0x5a1f6a][i], [2, 0, 0, 1][i]); });
        /* velas que flutuam */ for (let i = 0; i < 30; i++) { const a = i * 2.4, r = .5 + 3.4 * Math.sqrt(i / 30); m.vela(b, cos(a) * r, 3.5 + .8 * ((i * 7) % 10) / 10, sin(a) * r * 1.45 + .2, .2, .024); }
        tapete(b, 0, .9, 1.5, 9.6, 0x5a1022); armadura(b, -4.3, 6.3, PI); armadura(b, 4.3, 6.3, PI);
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: MASMORRA E SALÃO DE BOLICHE E SINUCA   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function masmorra(b) {
        const grade = (x, z0, z1) => { FER(b); const n = Math.round((z1 - z0) / .17); for (let i = 0; i <= n; i++) b.cyl([x, 0, z0 + (z1 - z0) * i / n], [x, 2.5, z0 + (z1 - z0) * i / n], .014, .014, 6, 0); for (const y of [.12, 1.25, 2.45]) cx(b, x, y, (z0 + z1) / 2, .05, .06, z1 - z0); }, muro = (x0, x1, z) => { b.mat(0x4c5254, .95, 0, T.parede); cx(b, (x0 + x1) / 2, 1.27, z, x1 - x0, 2.54, .2); };
        grade(1.95, -4.4, 4.4); for (const z of [-4.4, -1.5, 1.5, 4.4]) muro(1.9, 3.75, z); grade(-1.95, .5, 4.4); for (const z of [.5, 2.45, 4.4]) muro(-3.75, -1.9, z);
        /* cela 1: ovo de dragão no ninho; cela 2: tesouro; cela 3: cristais; as outras: palha e correntes */
        b.mat(0x8a7030, 1, 0, T.papel); for (let i = 0; i < 26; i++) { const a = i * .5, r = .42 + .05 * sin(i * 3); b.at([2.85 + cos(a) * r, .08 + .03 * (i % 3), -2.95 + sin(a) * r], qMul(qAxis(Y, -a + 1.4), qAxis(Z, .3 * sin(i))), b => cx(b, 0, 0, 0, .34, .035, .035)); } b.mat(0x3a8a5a, .35, .2, T.vidro, .35).lathe([2.85, .06, -2.95], Y, [[0, .06], [.08, .19], [.2, .25], [.34, .23], [.48, .14], [.56, .03]], 18);
        MAD(b).box(3.05, .22, 0, .55, .44, .9, .015); b.at([3.3, .5, 0], qAxis(Z, -.9), b => MAD(b).box(0, .1, 0, .1, .5, .9, .02)); FER(b); for (const z of [-.3, .3]) cx(b, 3.05, .23, z, .57, .46, .05); OURO(b); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .038 * Math.sqrt(i) * 1.2; b.cyl([3.02 + cos(a) * r, .44 + .003 * (26 - i), sin(a) * r * 1.8], [3.02 + cos(a) * r + .01, .45 + .003 * (26 - i), sin(a) * r * 1.8], .035, .035, 8); } [0xe0304a, 0x30a0e8, 0x40d070].forEach((c, i) => b.mat(c, .1, 0, T.vidro, .6).ball([2.95 + .06 * i, .56, -.15 + i * .14], .035, 6));
        [[3, 2.6, .9, 0x7a5ae0], [3.3, 3, 1.3, 0x5a8ae8], [2.8, 3.3, .7, 0xa05ae0], [3.35, 3.6, 1, 0x7a5ae0], [2.6, 2.9, .5, 0x5a8ae8]].forEach(([x, z, h, c], i) => b.mat(c, .15, 0, T.vidro, .55).lathe([x, 0, z], M.norm([.18 * sin(i * 2), 1, .18 * cos(i * 2)]), [[0, .09], [h * .75, .11], [h, .005]], 6));
        for (const z of [1.5, 3.4]) { b.mat(0x8a7030, 1, 0, T.papel).box(-3.1, .08, z, .8, .16, 1.3, .05); FER(b); for (const k of [-.3, .3]) for (let i = 0; i < 7; i++) b.at([-3.66, 1.9 - i * .085, z + k], qAxis(Y, i % 2 ? PI / 2 : 0), b => b.ring([0, 0, 0], .026, .038, .012, 10)); }
        barril(b, -3.2, -4.4); barril(b, -2.5, -4.55); tocha(b, 1.86, 1.85, -1.5, -PI / 2); tocha(b, 1.86, 1.85, 1.5, -PI / 2); tocha(b, -1.86, 1.85, 2.45, PI / 2); tocha(b, -1.3, 1.95, -4.98, 0); tocha(b, 1.3, 1.95, -4.98, 0); tocha(b, -3.62, 1.95, -.9, PI / 2);
    }
    function boliche(b, P) {
        /* duas pistas: x = 2 e 3.4; faltas em z = 3.2, pinos no fundo */
        for (const x of [1.95, 3.35]) { b.mat(0xd8a860, .22, 0, T.tabua); cx(b, x, .008, -1.2, 1.05, .016, 8.8); b.mat(0x2a2420, .7); for (const s of [-1, 1]) cx(b, x + s * .6, .004, -1.2, .15, .01, 8.8); b.mat(0x7a2238, .5); cx(b, x, .018, 3.2, 1.05, .004, .05); for (let i = -2; i < 3; i++) b.mat(0x5a2a1a, .5).at([x + i * .18, .018, .9 - .3 * (2 - Math.abs(i))], qAxis(X, -PI / 2), b => b.ext([[-.03, 0], [.03, 0], [0, .16]], .004)); let n = 0; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++, n++) { const px = x + (i - r / 2) * .24, pz = -4.5 - r * .21; b.mat(0xf4f0e6, .3).lathe([px, .016, pz], Y, [[0, .026], [.05, .042], [.12, .056], [.2, .04], [.26, .022], [.3, .028], [.345, .03], [.375, .012]], 12); b.mat(0xb02030, .4).cyl([px, .27, pz], [px, .285, pz], .0245, .025, 12, 0); } }
        MAD(b); for (const x of [1.25, 2.65, 4.05]) cx(b, x, .1, -1.2, .08, .2, 8.8); b.box(2.65, 1.55, -4.2, 2.9, 1.3, .1, .02); b.mat(0x27407a, 1, 0, T.veludo); cx(b, 2.65, 1.55, -4.14, 2.7, 1.1, .02); b.mat(0xe8c860, .6, 0, 0, .3); for (let i = 0; i < 5; i++) b.ball([1.65 + i * .5, 1.55 + .22 * sin(i * 1.9), -4.12], .035, 6);
        MADC(b).box(2.65, .4, 4.2, 1.3, .08, .5, .02).box(2.65, .2, 4.2, .3, .4, .3, .02); [0xb02a3a, 0x2a5ab0, 0x2f8a4a, 0x7a3ab0].forEach((c, i) => { b.mat(c, .15, .1).ball([2.19 + i * .305, .55, 4.2], .11, 18); });
        /* sinuca */
        for (const z of [-3.6, -.35]) { const x = -1.9; MAD(b); for (const i of [-1, 1]) { b.box(x + i * .68, .8, z, .14, .14, 2.5, .02).box(x, .8, z + i * 1.18, 1.5, .14, .14, .02); for (const k of [-1, 1]) b.lathe([x + i * .6, 0, z + k * 1.08], Y, [[0, .07], [.1, .05], [.4, .08], [.72, .07]], 12); } b.box(x, .68, z, 1.3, .12, 2.3, .02); b.mat(0x1f7a48, 1, 0, T.veludo); cx(b, x, .8, z, 1.24, .02, 2.24); b.mat(0x0c0a0a, .9); for (const i of [-1, 1]) for (const k of [-1, 0, 1]) b.cyl([x + i * .61, .8, z + k * 1.11], [x + i * .61, .875, z + k * 1.11], .055, .06, 12, 2);
            const C = [0xe8c020, 0x2050b0, 0xc02a28, 0x5a2a8a, 0xe07020, 0x1f7a3a, 0x7a1a24, 0x151518]; let n = 0; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) b.mat(C[n++ % 8], .12, .05).ball([x + (i - r / 2) * .062, .839, z - .5 - r * .054], .029, 12); b.mat(0xf4f0e6, .12).ball([x + .1, .839, z + .6], .029, 12); b.mat(0xc89a58, .4, 0, T.madeira).cyl([x + .2, .87, z + .75], [x + .45, .9, z + 1.95], .006, .014, 8); FER(b).cyl([x, 1.95, z - .7], [x, 1.95, z + .7], .012, .012, 6); for (const k of [-.55, .55]) { b.mat(0x1f5a38, .4, .3, T.vidro, .3).lathe([x, 1.72, z + k], Y, [[0, .17], [.12, .1], [.2, .03]], 16); FER(b).cyl([x, 1.92, z + k], [x, 4.4, z + k], .006, .006, 5, 0); } }
        /* mesa de cartas e mesas de dama */
        MADC(b).lathe([-.6, 0, 4], Y, [[0, .3], [.05, .26], [.1, .06], [.68, .06], [.72, .3]], 16).cyl([-.6, .72, 4], [-.6, .78, 4], .62, .62, 32); b.mat(0x1f7a48, 1, 0, T.veludo).cyl([-.6, .78, 4], [-.6, .785, 4], .54, .54, 32, 2); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .78; banqueta(b, -.6 + cos(a) * .92, 4 + sin(a) * .92); for (let k = 0; k < 3; k++) b.at([-.6 + cos(a) * .36, .787 + k * .001, 4 + sin(a) * .36], qAxis(Y, a + k * .3), b => { b.mat(k % 2 ? 0x7a2238 : 0xf2ead8, .7); cx(b, .02 * k, 0, 0, .063, .001, .09); }); }
        for (const z of [1.7, -5]) { mesa(b, -3.75, z, .62, .62, .7); for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) { if ((i + k) % 2) { b.mat(0x2a1a10, .5); cx(b, -3.75 + (i - 3.5) * .06, .702, z + (k - 3.5) * .06, .06, .004, .06); if (k < 3 || k > 4) b.mat(k < 3 ? 0xb03030 : 0xf0e8d8, .4).cyl([-3.75 + (i - 3.5) * .06, .704, z + (k - 3.5) * .06], [-3.75 + (i - 3.5) * .06, .716, z + (k - 3.5) * .06], .022, .022, 10, 2); } } banqueta(b, -3.75, z + .55); banqueta(b, -3.75, z - .55); }
        lareiraAlta(b); for (const x of [.4]) estandarte(b, x, 3.1, -5.95, 0, 0x5a1f6a, 1); JM.moveis.lustre(b, -.3, 1.4, 3.3, 4.7, 1.1, 8);
    }
    const lareiraAlta = b => { tocha(b, -4.36, 1.95, -2, PI / 2); tocha(b, 4.36, 1.95, 2.4, -PI / 2); tocha(b, 4.36, 1.95, -2.6, -PI / 2); };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: ESTUFA, COZINHA, LABORATÓRIO E DORMITÓRIO */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function estufa(b) {
        const m = JM.moveis; for (const s of [-1, 1]) {
            b.mat(0x6a5034, .8, 0, T.madeira).box(s * 2.75, .24, -.2, 1.3, .48, 6.8, .02); b.mat(0x1c1410, 1); cx(b, s * 2.75, .49, -.2, 1.18, .02, 6.68);
            for (let i = 0; i < 6; i++) m.planta(b, s * (2.5 + .45 * (i % 2)), .42, -3.2 + i * 1.18, 1.35 + .4 * (i % 3)); for (let i = 0; i < 7; i++) b.at([s * (2.3 + .1 * (i % 3)), .5, -2.7 + i * .95], Q0, b => cogumelo(b, 0, 0, 1.6 + .5 * (i % 2), [0x4ad0c0, 0x9a6ae8, 0x5ab0f0][(i + (s > 0)) % 3]));
            for (let i = 0; i < 4; i++) m.feixe(b, s * 2.3, 3.15 - .1 * (i % 2), -2.6 + i * 1.7, [0x5a6a3a, 0x6a4a8a, 0x3d7a3a, 0x7a6a3a][i]);
            /* trepadeira florida nos cantos */ for (const z of [-4.3, 4.3]) { b.mat(0x3a5a2a, .9).tube([[s * 3.4, 0, z], [s * 3.5, 1, z * .99], [s * 3.38, 2, z], [s * 3.1, 3.2, z * .97]], [.04, .035, .03, .015], 6); for (let i = 0; i < 9; i++) b.at([s * (3.42 - .03 * i), .3 + i * .34, z * .985], qMul(qAxis(Y, i * 2.4), qAxis(Z, -.9)), b => m.folha(b, .8, 0x3d7a3a)); }
        }
        b.mat(0x8a949a, .4, .7, T.ferro).lathe([.95, 0, 3.4], Y, [[0, .12], [.24, .11], [.25, .1]], 14).tube([[1.05, .08, 3.4], [1.22, .2, 3.4], [1.3, .3, 3.4]], [.025, .018, .03], 8); m.lustre(b, 0, 0, 3, 4.4, .8, 6);
    }
    function cozinha(b) {
        const m = JM.moveis; for (const s of [-1, 1]) { MADC(b).box(s * 1.75, .86, .1, 1, .08, 2.6, .015); PED(b).box(s * 1.75, .41, .1, .84, .82, 2.4, .02); }
        lareira(b, -3.72, .1, PI / 2); b.mat(0x22252c, .4, .7, T.ferro).lathe([-3.35, .42, .1], Y, [[0, .1], [.05, .2], [.18, .24], [.3, .2], [.32, .23]], 18);
        /* fogão a lenha, prateleiras e panelas penduradas */ b.mat(0x2a2c30, .5, .6, T.ferro).box(3.2, .45, -.6, .8, .9, 1.7, .02); chama(b, 2.84, .3, -.6, .8); b.mat(0xb07040, .3, .8, T.ferro); for (const z of [-1, -.2]) b.lathe([3.2, .9, z], Y, [[0, .15], [.02, .17], [.2, .17], [.21, .18]], 18); MAD(b); for (const y of [1.55, 2.05]) cx(b, 3.55, y, -.6, .3, .04, 2); for (let i = 0; i < 9; i++) b.mat([0xd8cdb8, 0x9ab0b8, 0xb06a3a][i % 3], .5).lathe([3.5, i < 5 ? 1.57 : 2.07, -1.45 + (i % 5) * .42], Y, [[0, .06], [.02, .08], [.16, .08], [.2, .05]], 12);
        FER(b).cyl([1.75, 2.35, -1.1], [1.75, 2.35, 1.3], .014, .014, 8); for (const z of [-1, 1.2]) b.cyl([1.75, 2.35, z], [1.75, 3.6, z], .008, .008, 5, 0); for (let i = 0; i < 5; i++) { const z = -.8 + i * .45, r = .1 + .02 * (i % 3); FER(b).cyl([1.75, 2.35, z], [1.75, 2.05, z], .008, .008, 5, 0); b.mat(0xb87848, .25, .85, T.ferro).lathe([1.75, 2.05, z], [0, -1, 0], [[0, .02], [.02, r], [.13, r], [.135, r * 1.08]], 16); }
        /* comida */ const pao = (x, z) => b.mat(0xb06a2a, .85, 0, T.papel).tube([[x - .14, .95, z], [x - .08, .965, z], [x + .08, .965, z], [x + .14, .95, z]], [.03, .06, .06, .03], 10); pao(-1.8, -.6); pao(-1.7, -.35); b.mat(0xe0b040, .6).cyl([1.7, .9, -.6], [1.7, 1.01, -.6], .16, .16, 24); [0xc02a28, 0xc02a28, 0x6aa02a, 0xd87a20, 0x7a3aa0].forEach((c, i) => b.mat(c, .35).ball([1.5 + .1 * i, .945, .3 + .06 * (i % 2)], .045, 12)); b.mat(0xe06a20, .6); for (let i = 0; i < 4; i++) b.lathe([-1.9 + i * .1, .92, .5], M.norm([.1, .02, 1]), [[0, .028], [.2, .004]], 10); b.mat(0xc8752a, .7).lathe([-1.6, .9, 1], Y, [[0, .05], [.05, .15], [.12, .16], [.19, .1], [.2, .02]], 16); b.mat(0xe8e0d0, .6).lathe([1.85, .9, .95], Y, [[0, .07], [.02, .09], [.1, .16], [.11, .165]], 18); m.vela(b, -1.45, .9, .2, .15); m.vela(b, 1.4, .9, -.95, .15);
        barril(b, 3.1, 1.5); barril(b, 3.2, 2.5); b.mat(0x9a8458, 1, 0, T.papel); for (const [x, z] of [[-3.1, 2.4], [-2.75, 2.95], [-3.2, 3.1]]) b.lathe([x, 0, z], Y, [[0, .2], [.1, .25], [.4, .22], [.52, .08], [.6, .12]], 12); for (let i = 0; i < 5; i++) m.feixe(b, -1.75, 2.7, -.9 + i * .5, [0x5a6a3a, 0x7a6a3a, 0x3d7a3a][i % 3]);
    }
    function laboratorio(b) {
        const m = JM.moveis; /* caldeirão */ FER(b).lathe([0, .16, -1.1], Y, [[0, .2], [.08, .38], [.28, .5], [.5, .48], [.62, .4], [.66, .45], [.7, .45], [.69, .38], [.6, .37]], 28); for (let i = 0; i < 3; i++) { const a = i * 2.09 + .5; b.cyl([cos(a) * .3, .2, -1.1 + sin(a) * .3], [cos(a) * .42, 0, -1.1 + sin(a) * .42], .035, .03, 8); } b.mat(0x35d870, .2, 0, T.vidro, .9).cyl([0, .76, -1.1], [0, .78, -1.1], .37, .37, 28, 2); for (let i = 0; i < 9; i++) b.ball([cos(i * 2.4) * .06 * Math.sqrt(i), .79 + .05 * (i % 4), -1.1 + sin(i * 2.4) * .1 * Math.sqrt(i)], .025 + .012 * (i % 3), 8); chama(b, -.12, 0, -1.02, 1); chama(b, .16, 0, -1.2, .9); MADC(b).tube([[.3, .5, -1.05], [.42, 1, -.98], [.52, 1.35, -.95]], .02, 8);
        m.bancada(b, -3.3, -1.5, 2.4, 0); m.bancada(b, -3.3, 1.6, 2.2, 2); m.bancada(b, 3.3, -1.5, 2.4, 1); m.bancada(b, 3.3, 1.6, 2.2, 3); MAD(b); for (const s of [-1, 1]) for (const y of [1.6, 2.1]) cx(b, s * 3.55, y, 0, .3, .04, 5); for (const s of [-1, 1]) for (const y of [1.62, 2.12]) for (let i = 0; i < 9; i++) if (i !== 4) m.frasco(b, s * 3.52, y, -2.3 + i * .56, i + (y > 2 ? 2 : 0), .85 + .25 * (i % 3)); livros(b, -1.7, -3.97, 0, 1.9, 5); livros(b, 1.7, -3.97, 0, 1.9, 5); estandarte(b, 0, 2.7, -3.95, 0, 0x1f5a38, 2);
        b.mat(0xc9a24a, .5, .4, 0, .25).at([0, .004, -1.1], qAxis(X, -PI / 2), b => { b.ring([0, 0, 0], .95, .98, .005, 48).ring([0, 0, 0], .8, .815, .005, 48); for (let i = 0; i < 6; i++) { const a = i * PI / 3, c = a + PI * 2 / 3; b.cyl([cos(a) * .8, sin(a) * .8, 0], [cos(c) * .8, sin(c) * .8, 0], .005, .005, 5, 0); } });
    }
    function dormitorio(b, P) {
        const cama = (s, z, cor) => { const x = s * 3.85; MAD(b).box(x, .3, z, 2, .2, 1.1, .02).box(s * 4.86, .75, z, .08, 1.5, 1.14, .02); for (const i of [-1, 1]) for (const k of [-1, 1]) b.lathe([x + i * .97, 0, z + k * .53], Y, [[0, .05], [.3, .035], [1.9, .03], [1.96, .05], [2.02, .02]], 10); for (const k of [-1, 1]) cx(b, x, 1.93, z + k * .53, 1.94, .05, .05); for (const i of [-1, 1]) cx(b, x + i * .97, 1.93, z, .05, .05, 1.06); b.mat(cor, 1, 0, T.veludo); cx(b, x, 1.97, z, 2, .03, 1.12); for (const k of [-1, 1]) for (let i = 0; i < 5; i++) b.tube([[s * 4.82 - s * i * .07, 1.92, z + k * .54], [s * 4.8 - s * i * .075, 1, z + k * .55], [s * 4.82 - s * i * .07, .12, z + k * .54]], [.035, .03, .045], 6); b.mat(0xe8e2d4, .9).box(x, .46, z, 1.92, .16, 1.02, .05).box(s * 4.55, .6, z, .36, .14, .7, .06); b.mat(cor, 1, 0, T.veludo).box(x - s * .25, .5, z, 1.35, .14, 1.06, .05); MADC(b).box(s * 2.55, .2, z, .4, .4, .8, .02); FER(b); for (const k of [-.25, .25]) cx(b, s * 2.55, .21, z + k, .42, .42, .04); };
        [[5.6, 0x7a2238], [3.2, 0x27407a], [.8, 0x1f5a38]].forEach(([z, c]) => { cama(-1, z, c); cama(1, z, c); }); cama(1, -1.6, 0x5a1f6a); cama(-1, -1.6, 0x5a1f6a);
        lareira(b, 0, -6.98, 0); b.mat(0x27407a, 1, 0, T.veludo).cyl([0, .001, -4], [0, .007, -4], 1.7, 1.7, 48, 2); b.mat(0xc9a24a, 1, 0, T.veludo).at([0, .008, -4], qAxis(X, -PI / 2), b => b.ring([0, 0, 0], 1.5, 1.56, .004, 48)); MADC(b).lathe([0, 0, -4], Y, [[0, .25], [.05, .2], [.1, .05], [.45, .05], [.48, .5], [.52, .5]], 28); b.mat(0xe6dcc0, .9, 0, T.papel).box(.1, .53, -4.1, .3, .02, .22, .004); JM.moveis.vela(b, -.2, .52, -3.85, .14);
        P.poltrona(b, -1.35, -4, 0x7a2238, -PI / 2); P.poltrona(b, 1.35, -4, 0x7a2238, PI / 2); P.poltrona(b, 0, -2.65, 0x1f4a38, 0); livros(b, 3.6, -6.96, 0, 2, 5); tapete(b, 0, 2, 1.3, 7.4, 0x5a1022); JM.moveis.lustre(b, 0, 2.2, 3.4, 4.8, 1.1, 8); estandarte(b, -2.2, 3.1, -6.95, 0, 0x5a1f6a, 1);
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: LISTA DOS AMBIENTES                   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* P = móveis que moram no mod_18 (poltrona, taça…) */
    JM.alas = P => {
        const sala = (nome, chega, prof, sobre, livre, chao, luzes, montar) => ({ nome, aba: "", chega, cam: { p: [chega[0], 1.62, chega[1]], pit: -.03 }, prof, sobre, livre, chao, luzes: () => luzes, montar: b => montar(b, P) });
        const corr = (nome, m) => sala(nome, [0, 0], null, "piso xadrez, arandelas, estandartes e armaduras", "É um corredor de 3,2 m de largura e 26 m de comprimento; o meio é livre.", [[m > 0 ? .5 : -1.7, -8.9, m > 0 ? 1.7 : -.5, -7.9], [m > 0 ? .5 : -1.7, 7.7, m > 0 ? 1.7 : -.5, 8.7], [-.6, -13, .6, -11.9], [-.6, 11.9, .6, 13]], luzCorredor(m), corredor(m));
        return {
            patio: sala("Pátio Central", [0, 5.8], [-2.6, 0, -5.9], "fonte de água no centro, quatro canteiros com árvores e flores, bancos de pedra, lampiões e uma cúpula de estrelas", "A fonte ocupa o centro (raio 1,7 m); os caminhos em cruz são livres.",
                [[-1.35, -1.85, 1.35, 1.85], [-1.85, -1.35, 1.85, 1.35], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([i, k]) => [[i * 3.3 - 1.85, k * 5.02 - .35, i * 3.3 + 1.85, k * 5.02 + .35], [i * 5.02 - .35, k * 3.3 - 1.85, i * 5.02 + .35, k * 3.3 + 1.85], [i * 3.9 - .4, k * 3.9 - .4, i * 3.9 + .4, k * 3.9 + .4], [i * 2.75 - .6, k * 2.75 - .6, i * 2.75 + .6, k * 2.75 + .6]])],
                [luz(-1.75, 2.35, -4.6, GRANDE), luz(1.75, 2.35, -4.6, GRANDE, 1.2), luz(-1.75, 2.35, 4.6, GRANDE, 1.1), luz(1.75, 2.35, 4.6, GRANDE, 1.3), luz(0, 2.9, 0, [1.2, 2.2, 3.4], .5), luz(-5.4, 3.4, 0, [1.2, 1.3, 2.4], 0), luz(5.4, 3.4, 0, [1.2, 1.3, 2.4], 0)], patio),
            corrO: corr("Corredor Oeste", 1), corrL: corr("Corredor Leste", -1),
            ginasio: sala("Ginásio", [0, 3.6], [-2.4, 0, -4.1], "quadra de madeira com duas cestas de basquete, estante de bolas e bancos", "A quadra (x de -6 a 6, z de -3.4 a 3.4) é livre.", [[-5.8, -5, -3.4, -4.1], [1.7, -5, 5.5, -4.1], [-5.8, 4.2, -2, 5], [2, 4.2, 5.8, 5]],
                [luz(-3.5, 4.5, 0, [7, 4.6, 2.2]), luz(3.5, 4.5, 0, [7, 4.6, 2.2], 1.2), luz(0, 3.4, -4, [3, 1.9, .8], 1.1), luz(0, 3.4, 4, [3, 1.9, .8], 1.3), luz(-6.2, 2.6, 0, VELA), luz(6.2, 2.6, 0, VELA)], ginasio),
            biblioteca: sala("Biblioteca", [0, -3.6], [-2.6, 0, -3.7], "paredes cobertas de livros, duas escadas em caracol, mesas de leitura e um globo celeste", "O corredor do meio (x de -0.7 a 0.7) é livre.", [[-6.7, 4.3, 6.7, 5], [-6.6, -5, -3.2, -4.3], [3.2, -5, 6.6, -4.3], [-7, -.4, -6.3, 4.5], [6.3, -.4, 7, 4.5], [-4.2, 1.95, -1.6, 3.05], [1.6, 1.95, 4.2, 3.05], [-5.85, -1.75, -3.55, .55], [3.55, -1.75, 5.85, .55], [-2.5, -1.35, -.6, .55], [.6, -1.35, 2.5, .55], [-.55, 1.15, .55, 2.25]],
                [luz(0, 3.8, -1, [6.5, 4, 1.7]), luz(-2.2, 2.6, -4.6, VELA), luz(2.2, 2.6, -4.6, VELA, 1.2), luz(-1.55, 1.3, -.4, [1.4, 1.2, .5], .8), luz(1.55, 1.3, -.4, [1.4, 1.2, .5], .9), luz(-5.4, 2.8, 2.6, [3.4, 2, .8], 1.1), luz(5.4, 2.8, 2.6, [3.4, 2, .8], 1.3), luz(0, 2.8, 3.6, [2.6, 1.6, .6], 1.2)], biblioteca),
            salao: sala("Salão Principal", [0, 5.7], [0, 0, -3.95], "quatro mesas compridas postas para o banquete, velas que flutuam, mesa dos professores e lareira", "O corredor do meio (x de -1 a 1) é livre.", [[-3.4, -3.7, -1.05, -.5], [1.05, -3.7, 3.4, -.5], [-3.4, .9, -1.05, 4.1], [1.05, .9, 3.4, 4.1], [-2.6, -7, 2.6, -4.6], [-4.8, 5.8, -3.8, 7], [3.8, 5.8, 4.8, 7]],
                [luz(0, 1.1, -6.2, [4.6, 2, .55], 1.9), luz(-2.2, 3.7, -2, [5, 3, 1.3]), luz(2.2, 3.7, -2, [5, 3, 1.3], 1.2), luz(-2.2, 3.7, 2.6, [5, 3, 1.3], 1.1), luz(2.2, 3.7, 2.6, [5, 3, 1.3], 1.3), luz(0, 3.6, 5.6, [3.4, 2, .8], 1.4), luz(0, 3.6, -4.4, [3.4, 2, .8], 1.2)], salao),
            masmorra: sala("Masmorra", [0, 3.6], [-1.1, 0, -3.6], "celas com grades de ferro, tochas, um ovo de dragão no ninho, um baú de tesouro e cristais mágicos", "O corredor entre as celas (x de -1.5 a 1.5) é livre.", [[1.6, -5, 3.75, 5], [-3.75, .1, -1.6, 5], [-3.75, -5, -1.9, -3.9]],
                [luz(1.5, 2, -1.5, TOCHA, 1.7), luz(1.5, 2, 1.5, TOCHA, 1.9), luz(-1.5, 2, 2.45, TOCHA, 1.6), luz(0, 2.2, -4.5, TOCHA, 1.8), luz(-3.2, 2.1, -.9, TOCHA, 1.5), luz(2.85, .9, -2.95, [.3, 1.5, .7], .5), luz(3, .9, 3.1, [.9, .7, 2.4], .4), luz(3, 1, 0, [1.5, 1, .3], .6)], masmorra),
            boliche: sala("Boliche e Sinuca", [-3.2, 3.5], [.3, 0, -4.9], "duas pistas de boliche, duas mesas de sinuca, mesa de cartas e mesas de dama", "O corredor em x=0 é livre.", [[.9, -6, 4.5, 3.05], [1.75, 3.7, 3.55, 4.7], [-2.95, -5.15, -.85, -2.05], [-2.95, -1.9, -.85, 1.2], [-1.75, 2.85, .55, 5.15], [-4.5, .8, -3.1, 2.6], [-4.5, -5.9, -3.1, -4.1]],
                [luz(-.3, 3.4, 1.4, [5.4, 3.3, 1.4]), luz(-1.9, 1.65, -3.6, [1.9, 1.5, .8], .7), luz(-1.9, 1.65, -.35, [1.9, 1.5, .8], .8), luz(-4, 2.1, -2, TOCHA, 1.7), luz(4, 2.1, 2.4, TOCHA, 1.8), luz(4, 2.1, -2.6, TOCHA, 1.6), luz(2.65, 1.3, -4.6, [2.6, 2, 1.2], .5)], boliche),
            estufa: sala("Estufa", [0, 3.2], [-1.2, 0, -3.3], "canteiros altos com plantas mágicas, cogumelos que brilham, trepadeiras e uma cúpula de estrelas", "O corredor do meio (x de -1.4 a 1.4) é livre.", [[-3.75, -3.95, -1.85, 3.55], [1.85, -3.95, 3.75, 3.55], [.65, 3.1, 1.4, 3.7]],
                [luz(0, 3.1, 0, [4.2, 2.8, 1.3]), luz(-2.3, 1, -1.6, [.5, 1.9, 1.7], .5), luz(2.3, 1, 1.4, [1, .7, 2.2], .4), luz(-2.3, 1, 2.2, [.5, 1.2, 2], .45), luz(2.3, 1, -2.4, [.5, 1.9, 1.7], .55), luz(0, 2.6, 3.9, VELA), luz(0, 2.6, -3.9, VELA, 1.2)], estufa),
            cozinha: sala("Cozinha", [0, 2.8], [-1.6, 0, -2.6], "duas bancadas de trabalho com pães, frutas e queijo, lareira com caldeirão, fogão a lenha e panelas de cobre", "O corredor do meio (x de -0.8 a 0.8) é livre.", [[-2.6, -1.6, -.9, 1.8], [.9, -1.6, 2.6, 1.8], [-3.75, -1.3, -2.8, 1.5], [2.5, -1.8, 3.75, 3.2], [-3.75, 1.9, -2.3, 3.6]],
                [luz(-3, 1, .1, [3.6, 1.6, .45], 1.9), luz(2.5, .8, -.6, [2.4, 1.1, .35], 1.8), luz(-1.45, 1.25, .2, VELA), luz(1.4, 1.25, -.95, VELA, 1.3), luz(0, 3, 0, [3.6, 2.2, .9]), luz(0, 2.6, 3.4, VELA, 1.1), luz(0, 2.6, -3.4, VELA, 1.2)], cozinha),
            laboratorio: sala("Laboratório de Alquimia", [0, 2.8], [-1.6, 0, -2.4], "caldeirão com poção verde borbulhando no centro, bancadas e prateleiras cheias de frascos coloridos", "O caldeirão fica em (0, 0, -1.1); o resto do meio é livre.", [[-.75, -1.85, .75, -.35], [-3.75, -3, -2.75, 3], [2.75, -3, 3.75, 3], [-2.8, -4, 2.8, -3.35]],
                [luz(0, 1.25, -1.1, [.7, 3, 1.3], .6), luz(0, .35, -.75, [2.4, 1, .3], 1.9), luz(-3, 1.3, -2, VELA), luz(3, 1.3, -2, VELA, 1.2), luz(-3, 1.3, 1.6, VELA, 1.1), luz(3, 1.3, 1.6, VELA, 1.3), luz(0, 3, 1.4, [3, 1.8, .8]), luz(0, 2.2, -3.5, [.9, .6, 2], .4)], laboratorio),
            dormitorio: sala("Dormitórios e Salão Comunal", [0, 5.6], [-2.5, 0, -4.6], "camas com dossel de veludo, baús, lareira, tapete redondo e poltronas", "O corredor do meio (x de -1.8 a 1.8) é livre.", [...[5.6, 3.2, .8, -1.6].flatMap(z => [[-5, z - .85, -2.1, z + .85], [2.1, z - .85, 5, z + .85]]), [-1.95, -4.75, 1.95, -3.25], [-.55, -3.3, .55, -2.1], [-1.4, -7, 1.4, -5.75], [2.3, -7, 4.8, -6.3]],
                [luz(0, 1, -6.2, [4.4, 1.9, .5], 1.9), luz(0, 3.5, 2.2, [5.2, 3.1, 1.3]), luz(-.2, .95, -3.85, VELA, 1.1), luz(-4, 2.6, 4.4, [2.4, 1.5, .6], 1), luz(4, 2.6, 4.4, [2.4, 1.5, .6], 1.2), luz(-4, 2.6, -.4, [2.4, 1.5, .6], 1.3), luz(4, 2.6, -.4, [2.4, 1.5, .6], 1.1), luz(3.4, 2.6, -5, [2.2, 1.3, .5], 1.4)], dormitorio)
        };
    };
})();
