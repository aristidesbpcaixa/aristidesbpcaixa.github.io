/* =====================================================================
   salamagia — mod_02_sala.js
   Peças soltas da Sala de Arte e Botânica Mágica, usadas também nas outras salas: janelas SEMPRE com cortinas fechadas,
   quadro-negro, lustre, velas, bancadas de poções, estantes, ervas e plantas. As paredes e portas são do mod_22_castelo.js.
   Sala de aula (7,5 m x 10 m): quadro e professora ao norte (z = -5), jogador ao sul (z = +4). Usa só window.JM (mod_01).
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { T, M } = JM;
    const { sin, cos, PI, sqrt, max, add, mul, qAxis, qMul, trs, Q0, X, Y, Z } = M;

    const W = 3.75, D = 5, H1 = 3.4, H2 = 4.8;               /* meia largura, meio comprimento, arranque e topo da abóbada */
    const vaultY = x => H1 + (H2 - H1) * sqrt(max(0, 1 - (x / W) * (x / W)));
    let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: JANELAS COM CORTINAS SEMPRE FECHADAS  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function janela(b, zc, corHex) {
        const arc = [[.7, 2.6]]; for (let i = 1; i <= 12; i++) { const a = PI * i / 12; arc.push([.7 * cos(a), 2.6 + .7 * sin(a)]); }
        const forma = [[-.7, .9], [.7, .9], ...arc, [-.7, 2.6]];
        b.mat(0x1b2a44, .3, .2, T.vidro, .35); b.at([-W + .03, 0, zc], qAxis(Y, PI / 2), bb => bb.ext(forma, .02));
        b.mat(0x77746f, .88, 0, T.pedra);
        b.tube(arc.map(([u, v]) => [-W + .1, v, zc - u]), .09, 8);
        for (const s of [-1, 1]) b.box(-W + .09, 1.75, zc + s * .79, .18, 1.75, .16, .01);
        b.box(-W + .15, .86, zc, .32, .1, 1.9, .01);
        /* cortinas de veludo: fechadas, cobrindo toda a janela */
        b.mat(0x3a3b3e, .4, .9, T.ferro); b.cyl([-W + .3, 3.32, zc - 1.25], [-W + .3, 3.32, zc + 1.25], .022, .022, 10);
        for (const s of [-1, 1]) b.ball([-W + .3, 3.32, zc + s * 1.3], .045, 8);
        const N = 22;
        for (let i = 0; i < N; i++) {
            const z = zc - 1.12 + 2.24 * i / (N - 1), pts = [], rr = [];
            for (let k = 0; k < 8; k++) { const y = 3.25 - k * .45; pts.push([-W + .3 + .04 * sin(i * 2.1 + y * 1.3), k === 7 ? .06 : y, z]); rr.push((i % 2 ? .08 : .062) * (1 + k * .03)); }
            b.mat(i % 2 ? corHex : corHex - 0x0a0306, 1, 0, T.veludo); b.tube(pts, rr, 8);
        }
        b.mat(corHex, 1, 0, T.veludo); b.box(-W + .27, 3.05, zc, .14, .42, 2.5, .03);
        b.mat(0x3a3b3e, .4, .9, T.ferro); for (const s of [-1, 1]) b.box(-W + .27, 2.8, zc + s * 1.12, .02, .06, .02, .005);
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: QUADRO-NEGRO E PORTA                  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const QUADRO = { cx: 0, cy: 1.98, w: 4.2, h: 2.1, z: -D + .045 };
    JM.QUADRO = QUADRO;
    function desenharQuadroInicial() {
        const cnv = document.createElement("canvas"); cnv.width = 2048; cnv.height = 1024; const c = cnv.getContext("2d", { willReadFrequently: true });
        const g = c.createLinearGradient(0, 0, 2048, 1024); g.addColorStop(0, "#1f4034"); g.addColorStop(.5, "#244a3b"); g.addColorStop(1, "#1a362c"); c.fillStyle = g; c.fillRect(0, 0, 2048, 1024);
        for (let i = 0; i < 1400; i++) { c.fillStyle = "rgba(255,255,255," + (rnd() * .035) + ")"; c.beginPath(); c.arc(rnd() * 2048, rnd() * 1024, rnd() * 46 + 6, 0, 7); c.fill(); }
        return cnv;
    }
    function quadro(b) {
        const { cx, cy, w, h, z } = QUADRO;
        b.mat(0x4a2c18, .6, 0, T.madeira);
        b.box(cx, cy + h / 2 + .09, z + .03, w + .4, .18, .14, .015); b.box(cx, cy - h / 2 - .09, z + .03, w + .4, .18, .14, .015);
        for (const s of [-1, 1]) b.box(cx + s * (w / 2 + .09), cy, z + .03, .18, h, .14, .015);
        b.box(cx, cy - h / 2 - .2, z + .1, w + .3, .06, .2, .01);
        b.mat(0xe8e4d4, .9); for (let i = 0; i < 3; i++) b.cyl([-.6 + i * .35, cy - h / 2 - .155, z + .1], [-.6 + i * .35 + .09, cy - h / 2 - .155, z + .1], .012, .012, 8);
        b.mat(0xffffff, 1, 0, T.quadro);
        b.poly([[cx - w / 2, cy - h / 2, z], [cx + w / 2, cy - h / 2, z], [cx + w / 2, cy + h / 2, z], [cx - w / 2, cy + h / 2, z]], Z, [[0, 1], [1, 1], [1, 0], [0, 0]]);
    }
    function porta(b, x = 3.05, barril = true) {
        const arc = []; for (let i = 0; i <= 12; i++) { const a = PI * i / 12; arc.push([.55 * cos(a), 2.2 + .55 * sin(a)]); }
        b.mat(0x4a2e18, .6, 0, T.madeira); b.at([x, 0, -D + .07], Q0, bb => bb.ext([[-.55, 0], [.55, 0], ...arc.slice(0, 1), ...arc, [-.55, 2.2]].filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]), .09));
        b.mat(0x77746f, .88, 0, T.pedra); b.tube(arc.map(([u, v]) => [x + u, v, -D + .08]), .1, 8);
        for (const s of [-1, 1]) b.box(x + s * .66, 1.1, -D + .08, .2, 2.2, .18, .01);
        b.mat(0x2d2e30, .5, .8, T.ferro); for (const y of [.5, 1.1, 1.7]) b.box(x, y, -D + .125, 1.06, .08, .03, .005);
        b.at([x + .3, 1.1, -D + .15], Q0, bb => bb.ring([0, 0, 0], .045, .07, .02, 14));
        if (barril) tonel(b, 3.3, -D + .55);
    }
    function tonel(b, x, z) {
        b.mat(0x6a4426, .6, 0, T.madeira); b.lathe([x, 0, z], Y, [[0, .27], [.18, .34], [.45, .38], [.72, .34], [.9, .27]], 18);
        b.mat(0x2d2e30, .5, .8, T.ferro); for (const y of [.14, .3, .6, .76]) b.cyl([x, y, z], [x, y + .03, z], y < .2 || y > .7 ? .3 : .37, y < .2 || y > .7 ? .3 : .37, 18);
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: VELAS, CANDELABROS E LUSTRE           */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const vela = (b, x, y, z, h, r = .022) => {
        b.mat(0xe8dcc0, .6, 0, 0, .12); b.cyl([x, y, z], [x, y + h, z], r, r, 8);
        b.mat(0xffc060, .5, 0, T.chama, 1); b.ball([x, y + h + .022, z], .017, 6);
    };
    /* x, z = lugar; y = altura das velas; topo = de onde pende; s = tamanho; n = velas */
    function lustre(b, x = 0, z = 0, y = 3.3, topo = H2, s = 1, n = 6) {
        const R = .535 * s, ferro = () => b.mat(0x2d2e30, .5, .8, T.ferro); ferro(); b.cyl([x, y, z], [x, topo - .1, z], .014, .014, 6, 0);
        b.at([x, y, z], qAxis(X, PI / 2), bb => bb.ring([0, 0, 0], R - .035, R + .035, .05, 32)); b.box(x, y, z, R * 2.06, .03, .03); b.box(x, y, z, .03, .03, R * 2.06); b.ball([x, y, z], .06, 8);
        for (let i = 0; i < n; i++) { const a = i * 2 * PI / n, cx = x + cos(a) * R, cz = z + sin(a) * R; ferro(); b.cyl([cx, y, cz], [cx, y + .04, cz], .045, .035, 8); vela(b, cx, y + .04, cz, .17); }
        for (let i = 0; i < n; i++) { const a = (i + .5) * 2 * PI / n; ferro(); b.ball([x + cos(a) * (R + .035), y - .1, z + sin(a) * (R + .035)], .03, 6); }
    }
    function arandela(b, x, y, z, ang) {
        b.at([x, y, z], qAxis(Y, ang), bb => {
            bb.mat(0x2d2e30, .5, .8, T.ferro); bb.box(0, 0, .02, .12, .32, .04, .01); bb.tube([[0, -.06, .04], [0, -.12, .15], [0, -.08, .25]], .014, 6);
            bb.cyl([0, -.1, .25], [0, -.07, .25], .05, .07, 10); vela(bb, 0, -.07, .25, .13, .02);
        });
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: BANCADAS, ESTANTES, ERVAS E PLANTAS   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const COR_POCAO = [0x2fd16a, 0xf0a020, 0xa85ae0, 0xe0405a, 0x3aa8e8];
    const frasco = (b, x, y, z, k, s = 1) => {
        b.mat(COR_POCAO[k % 5], .15, 0, T.vidro, .55);
        b.lathe([x, y, z], Y, [[0, .02 * s], [.02 * s, .045 * s], [.06 * s, .06 * s], [.1 * s, .05 * s], [.15 * s, .02 * s], [.2 * s, .018 * s], [.25 * s, .018 * s]], 12);
        b.mat(0x6a4426, .7, 0, T.madeira); b.cyl([x, y + .25 * s, z], [x, y + .29 * s, z], .02 * s, .018 * s, 8);
    };
    function bancada(b, x, z, L, vira) {
        b.mat(0x6a4426, .6, 0, T.madeira); b.box(x, .88, z, .66, .07, L, .008); b.box(x, .3, z, .56, .04, L - .12, .006);
        for (const sz of [-1, 1]) for (const sx of [-1, 1]) b.box(x + sx * .27, .45, z + sz * (L / 2 - .08), .07, .9, .07, .008);
        for (let i = 0; i < 4; i++) frasco(b, x + (rnd() - .5) * .3, .915, z - L / 2 + .25 + i * (L - .5) / 3, i + (vira | 0), .9);
        b.mat(0x5a2a1a, .8, 0, T.madeira); b.box(x + .12, .94, z + L / 2 - .22, .24, .06, .17, .006);
        b.mat(0xb9bcc0, .4, .8, T.ferro); b.lathe([x - .1, .915, z + L / 2 - .35], Y, [[0, .04], [.02, .06], [.07, .06], [.08, .045]], 12);
        vela(b, x + .18, .915, z - L / 2 + .15, .09);
        for (let i = 0; i < 3; i++) frasco(b, x - .02 + (rnd() - .5) * .1, .3 + .02, z - L / 2 + .3 + i * .45, i + 2, .7);
    }
    function folha(b, s, cor) { b.mat(cor, .7, 0, 0); b.ext([[0, 0], [.05 * s, .06 * s], [.065 * s, .18 * s], [0, .34 * s], [-.065 * s, .18 * s], [-.05 * s, .06 * s]], .004); }
    function planta(b, x, y, z, s) {
        b.mat(0x7a3b22, .8, 0, 0); b.lathe([x, y, z], Y, [[0, .1 * s], [.03 * s, .13 * s], [.2 * s, .19 * s], [.24 * s, .2 * s]], 14);
        b.mat(0x1c1410, 1, 0, 0); b.cyl([x, y + .185 * s, z], [x, y + .19 * s, z], .2 * s, .2 * s, 14);
        for (let i = 0; i < 11; i++) { const a = i * 2.4, tilt = .35 + .55 * rnd(), sc = s * (1.1 + rnd() * 1.1); b.at([x, y + .19 * s, z], qMul(qAxis(Y, a), qAxis(Z, -tilt)), bb => folha(bb, sc, [0x2f6a35, 0x3d7a3a, 0x255a30][i % 3])); }
    }
    function feixe(b, x, y, z, cor) {
        b.mat(0x6a5a3a, .9, 0, 0); b.tube([[x, y + .12, z], [x, y, z]], .012, 6);
        for (let i = 0; i < 7; i++) { const a = i * 2.4; b.at([x, y, z], qMul(qAxis(Y, a), qAxis(Z, PI - .25 - .1 * rnd())), bb => folha(bb, .5 + rnd() * .35, cor + (i % 2) * 0x0a0a06)); }
    }
    function estante(b) {
        const x = W - .38; b.mat(0x4a2c18, .6, 0, T.madeira);
        for (const z of [-3.3, -1.4]) b.box(x, 1.3, z, .42, 2.6, .08, .008);
        for (const y of [.12, .85, 1.5, 2.15, 2.6]) b.box(x, y, -2.35, .42, .05, 1.95, .008);
        b.box(x + .19, 1.3, -2.35, .04, 2.6, 1.95, .008);
        for (const y of [.88, 1.53, 2.18]) for (let i = 0; i < 5; i++) frasco(b, x - .02, y, -3.1 + i * .35 + rnd() * .06, i + (y * 3 | 0), .8 + rnd() * .3);
        b.mat(0x3a2a22, .8, 0, 0); for (let i = 0; i < 9; i++) b.box(x, .3, -3.1 + i * .09, .26, .3 + rnd() * .1, .07, .004);
        /* baú */
        b.mat(0x5a3a20, .6, 0, T.madeira); b.box(W - .5, .28, -.4, .6, .56, .9, .01); b.box(W - .5, .6, -.4, .62, .1, .92, .02);
        b.mat(0x2d2e30, .5, .8, T.ferro); for (const z of [-.7, -.1]) b.box(W - .5, .4, z, .64, .58, .06, .006);
    }
    function ervasEPlantas(b) {
        /* feixes pendurados nas costelas */
        for (const [x, z, c] of [[-2.2, -4.2, 0x7a6a3a], [2, -4.2, 0x6a4a8a], [-1.6, -1.4, 0x6a4a8a], [1.8, -1.4, 0x7a6a3a], [-2.2, 1.4, 0x7a6a3a], [2.2, 1.4, 0x5a6a3a], [-1.2, 2.8, 0x6a4a8a], [1.4, 4.2, 0x7a6a3a], [-2.4, -2.8, 0x5a6a3a], [2.4, 2.8, 0x6a4a8a]]) feixe(b, x, vaultY(x) - .45, z, c);
        planta(b, -3.3, 0, -4.62, .85); planta(b, -3.35, .915, -3.4, .7); planta(b, -3.35, .915, 0, .75); planta(b, -2.98, 0, 1.3, 1.1);
        planta(b, 3.2, 0, .55, 1.2); planta(b, 3.2, 0, 3.6, 1.5);
        /* canteiro de plantas mágicas ao sul */
        b.mat(0x5a3a20, .7, 0, T.madeira); b.box(-2.3, .2, 4.3, 2.2, .4, .7, .01);
        b.mat(0x1c1410, 1, 0, 0); b.box(-2.3, .39, 4.3, 2.1, .02, .6, .005);
        for (let i = 0; i < 4; i++) { b.mat(0x6a4426, .8, 0, 0); for (let k = 0; k < 7; k++) b.at([-3.15 + i * .57, .4, 4.3 + (rnd() - .5) * .3], qMul(qAxis(Y, k * 2.2), qAxis(Z, -.4 - .4 * rnd())), bb => folha(bb, .9 + rnd() * .7, [0x2f6a35, 0x3d7a3a, 0x255a30][k % 3])); }
        /* estante de secagem de ervas na parede leste */
        b.mat(0x4a2c18, .6, 0, T.madeira); b.box(W - .15, 2.2, 2.4, .1, .08, 2.2, .008); b.box(W - .15, 1.4, 2.4, .1, .08, 2.2, .008);
        for (let i = 0; i < 6; i++) { feixe(b, W - .32, 2.15, 1.5 + i * .35, [0x7a6a3a, 0x6a4a8a, 0x5a6a3a][i % 3]); }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: CANDELABRO DE CHÃO (ilumina a professora) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function candelabro(b) {
        const { x, z } = JM.CANDELABRO;
        b.mat(0x2d2e30, .5, .8, T.ferro);
        b.lathe([x, 0, z], Y, [[0, .17], [.03, .16], [.06, .05], [.12, .022], [.8, .018], [.84, .035], [.88, .018], [1.5, .018]], 16);
        b.tube([[x - .2, 1.6, z], [x - .16, 1.5, z], [x, 1.45, z], [x + .16, 1.5, z], [x + .2, 1.6, z]], .012, 8);
        for (const [dx, y] of [[-.2, 1.6], [0, 1.5], [.2, 1.6]]) { b.mat(0x2d2e30, .5, .8, T.ferro); b.cyl([x + dx, y, z], [x + dx, y + .03, z], .03, .045, 12); vela(b, x + dx, y + .03, z, .13); }
    }
    JM.CANDELABRO = { x: -2.62, z: -2.15 };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: REGISTRO NO NÚCLEO                    */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    JM.registrar("sala", 20, async function () {
        /* quadro-negro: canvas em que o mod_05_quadro.js escreve com giz */
        const cnv = desenharQuadroInicial(); JM.quadroCanvas = cnv; JM.quadroTex = JM.canvasTex(cnv);
        const semente = sd;
        /* o castelo, igual em todos os cenários; os móveis de cada um ficam no mod_18_cenarios.js, que usa estas peças */
        JM.moveis = {
            quadro, porta, tonel, arandela, vela, planta, frasco, lustre, bancada, feixe, folha, janela, recomecar() { sd = semente; },   /* mesmo sorteio = os móveis saem sempre iguais */
            /* o que as quatro salas góticas têm em comum */
            gotica(b) { janela(b, -2.1, 0x4a0e1f); janela(b, 2.1, 0x2a1238); lustre(b); arandela(b, -(W - .43), 2.3, 0, PI / 2); arandela(b, W - .43, 2.3, 0, -PI / 2); arandela(b, W - .33, 2.3, 4.2, -PI / 2); },
            aula(b) { quadro(b); arandela(b, -2.45, 2.45, -D, 0); bancada(b, -3.3, -3.4, 1.7, 0); bancada(b, -3.3, 0, 1.7, 2); estante(b); ervasEPlantas(b); candelabro(b); }
        };
        /* luzes de vela (máx. 8): lustre, 5 arandelas, 1 bancada, candelabro da professora */
        JM.luzes.length = 0;
        JM.luzes.push(
            { p: [0, 3.35, 0], c: [3.4, 2.0, .8], fl: 1 },
            { p: [-2.45, 2.55, -D + .3], c: [1.7, .95, .3], fl: 1.3 }, { p: [1.6, 3.3, -D + .5], c: [1.7, .95, .3], fl: 1.1 },
            { p: [-(W - .43) + .3, 2.45, 0], c: [1.5, .85, .28], fl: 1.2 }, { p: [W - .43 - .3, 2.45, 0], c: [1.5, .85, .28], fl: 1.4 },
            { p: [W - .85, 2.45, 4.2], c: [3.6, 2.2, .9], fl: 1.6 }, { p: [-3.12, 1.1, .15], c: [1.2, .7, .22], fl: 1.5 },
            { p: [-2.2, 1.95, -2.0], c: [2.3, 1.5, .72], fl: 1.7 }
        );
    });
})();
