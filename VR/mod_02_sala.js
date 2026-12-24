/* =====================================================================
   salamagia — mod_02_sala.js
   Sala de Arte e Botânica Mágica (castelo, gótica e fechada): abóbada de pedra, costelas,
   pilastras, janelas arqueadas SEMPRE com cortinas de veludo fechadas, quadro-negro, plataforma
   da professora, porta, lustre de velas, bancadas de poções, estantes, ervas e plantas, cavalete.
   Mapa (7,5 m x 10 m): quadro e plataforma ao norte (z = -5), jogador ao sul (z = +4).
   Usa só window.JM (mod_01). Para acrescentar objetos: JM.salaExtras.push(function(b){...}).
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { B, T, M } = JM;
    const { sin, cos, PI, sqrt, max, add, mul, qAxis, qMul, trs, Q0, X, Y, Z } = M;

    const W = 3.75, D = 5, H1 = 3.4, H2 = 4.8;               /* meia largura, meio comprimento, arranque e topo da abóbada */
    const vaultY = x => H1 + (H2 - H1) * sqrt(max(0, 1 - (x / W) * (x / W)));
    const RIBS = [-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2];      /* posições (z) das costelas e pilastras */
    let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    JM.salaExtras = [];

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: CASCA, ABÓBADA, COSTELAS E PILASTRAS  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function casca(b) {
        b.mat(0x8d8a86, .9, 0, T.piso); b.poly([[-W, 0, -D], [W, 0, -D], [W, 0, D], [-W, 0, D]], Y);
        b.mat(0x6f6c68, .92, 0, T.parede);
        b.poly([[-W, 0, -D], [-W, H1, -D], [-W, H1, D], [-W, 0, D]], X); b.poly([[W, 0, -D], [W, H1, -D], [W, H1, D], [W, 0, D]], [-1, 0, 0]);
        const arco = z => { const p = [[-W, 0, z], [W, 0, z]]; for (let i = 0; i <= 24; i++) { const x = W - 2 * W * i / 24; p.push([x, i === 0 || i === 24 ? H1 : vaultY(x), z]); } return p; };
        b.poly(arco(-D), Z); b.poly(arco(D), [0, 0, -1]);
        b.mat(0x59564f, .92, 0, T.pedra);
        for (let i = 0; i < 24; i++) {
            const x0 = -W + 2 * W * i / 24, x1 = -W + 2 * W * (i + 1) / 24, y0 = i === 0 ? H1 : vaultY(x0), y1 = i === 23 ? H1 : vaultY(x1);
            let n = [-(y1 - y0), x1 - x0, 0]; const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; if (n[0] * -mx + n[1] * (1.5 - my) < 0) n = [-n[0], -n[1], 0];
            b.poly([[x0, y0, -D], [x1, y1, -D], [x1, y1, D], [x0, y0, D]], n);
        }
        /* costelas de pedra e viga-mestra */
        b.mat(0x77746f, .88, 0, T.pedra);
        for (const z of RIBS) { const ps = []; for (let i = 0; i <= 20; i++) { const x = -W + .02 + (2 * W - .04) * i / 20; ps.push([x, vaultY(x) - .08, z]); } b.tube(ps, .14, 8); }
        b.tube([[0, H2 - .12, -D + .1], [0, H2 - .12, D - .1]], .1, 8);
        /* pilastras junto às costelas e nos cantos */
        const pil = (x, z, r) => { b.cyl([x, 0, z], [x, .3, z], r + .1, r + .05, 14); b.cyl([x, .3, z], [x, H1 - .32, z], r, r, 14, 0); b.cyl([x, H1 - .32, z], [x, H1, z], r, r + .13, 14); };
        for (const z of RIBS) { pil(-(W - .12), z, .2); pil(W - .12, z, .2); }
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) pil(sx * (W - .15), sz * (D - .15), .24);
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: JANELAS COM CORTINAS SEMPRE FECHADAS  */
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
    /* BLOCO 3: QUADRO-NEGRO, PLATAFORMA E PORTA      */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const QUADRO = { cx: 0, cy: 2.25, w: 4.2, h: 2.1, z: -D + .045 };
    JM.QUADRO = QUADRO;
    function desenharQuadroInicial() {
        const cnv = document.createElement("canvas"); cnv.width = 2048; cnv.height = 1024; const c = cnv.getContext("2d");
        const g = c.createLinearGradient(0, 0, 2048, 1024); g.addColorStop(0, "#1f4034"); g.addColorStop(.5, "#244a3b"); g.addColorStop(1, "#1a362c"); c.fillStyle = g; c.fillRect(0, 0, 2048, 1024);
        for (let i = 0; i < 1400; i++) { c.fillStyle = "rgba(255,255,255," + (rnd() * .035) + ")"; c.beginPath(); c.arc(rnd() * 2048, rnd() * 1024, rnd() * 46 + 6, 0, 7); c.fill(); }
        const fonte = '"Segoe Print","Bradley Hand","Comic Sans MS","Marker Felt",cursive';
        c.fillStyle = "rgba(240,238,225,.92)"; c.textAlign = "center"; c.font = "italic 92px " + fonte; c.fillText("Aula de Arte e Botânica Mágica", 1024, 120);
        c.font = "italic 58px " + fonte; c.fillText("Estudo de Plantas & Poções", 1024, 196);
        c.strokeStyle = "rgba(240,238,225,.85)"; c.lineWidth = 5; c.lineCap = "round"; c.lineJoin = "round";
        const tr = (pts) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); };
        /* planta com raízes */ tr([[330, 760], [330, 560], [310, 470], [260, 400]]); tr([[330, 560], [390, 470], [460, 430]]); tr([[330, 640], [260, 600], [210, 610]]); tr([[330, 640], [400, 600], [450, 610]]);
        tr([[330, 760], [270, 840], [220, 900]]); tr([[330, 760], [330, 860], [320, 940]]); tr([[330, 760], [400, 830], [470, 880]]);
        /* frascos e caldeirão */
        c.beginPath(); c.arc(790, 600, 70, 0, 7); c.stroke(); tr([[765, 535], [765, 470], [815, 470], [815, 535]]);
        c.beginPath(); c.arc(1100, 620, 50, 0, 7); c.stroke(); tr([[1082, 575], [1082, 530], [1118, 530], [1118, 575]]);
        c.beginPath(); c.ellipse(1150, 880, 120, 90, 0, 0, 7); c.stroke(); tr([[1030, 880], [1000, 880]]); tr([[1270, 880], [1300, 880]]); tr([[1090, 970], [1070, 1000]]); tr([[1210, 970], [1230, 1000]]);
        tr([[560, 600], [680, 600]]); tr([[900, 600], [1040, 620]]);
        /* círculo geométrico e folha */
        c.beginPath(); c.arc(1740, 400, 150, 0, 7); c.stroke(); c.beginPath(); c.arc(1740, 400, 85, 0, 7); c.stroke(); tr([[1590, 400], [1890, 400]]); tr([[1740, 250], [1740, 550]]); tr([[1634, 294], [1846, 506]]); tr([[1846, 294], [1634, 506]]);
        tr([[1560, 960], [1620, 800], [1760, 720], [1900, 790], [1960, 870], [1860, 930], [1700, 960], [1560, 960]]); tr([[1560, 960], [1850, 800]]);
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
    function plataforma(b) {
        b.mat(0x77746f, .88, 0, T.pedra);
        b.box(0, .15, -D + .9, 4.8, .3, 1.8, .015); b.box(0, .075, -D + 2.05, 3.8, .15, .5, .015);
        b.box(-2.15, .25, -D + 1.0, .5, .5, .5, .015);
    }
    function porta(b) {
        const x = 3.05, arc = []; for (let i = 0; i <= 12; i++) { const a = PI * i / 12; arc.push([.55 * cos(a), 2.2 + .55 * sin(a)]); }
        b.mat(0x4a2e18, .6, 0, T.madeira); b.at([x, 0, -D + .07], Q0, bb => bb.ext([[-.55, 0], [.55, 0], ...arc.slice(0, 1), ...arc, [-.55, 2.2]].filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]), .09));
        b.mat(0x77746f, .88, 0, T.pedra); b.tube(arc.map(([u, v]) => [x + u, v, -D + .08]), .1, 8);
        for (const s of [-1, 1]) b.box(x + s * .66, 1.1, -D + .08, .2, 2.2, .18, .01);
        b.mat(0x2d2e30, .5, .8, T.ferro); for (const y of [.5, 1.1, 1.7]) b.box(x, y, -D + .125, 1.06, .08, .03, .005);
        b.at([x + .3, 1.1, -D + .15], Q0, bb => bb.ring([0, 0, 0], .045, .07, .02, 14));
        /* barril */
        b.mat(0x6a4426, .6, 0, T.madeira); b.lathe([3.3, 0, -D + .55], Y, [[0, .27], [.18, .34], [.45, .38], [.72, .34], [.9, .27]], 18);
        b.mat(0x2d2e30, .5, .8, T.ferro); for (const y of [.14, .3, .6, .76]) b.cyl([3.3, y, -D + .55], [3.3, y + .03, -D + .55], y < .2 || y > .7 ? .3 : .37, y < .2 || y > .7 ? .3 : .37, 18);
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: VELAS, CANDELABROS E LUSTRE           */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const vela = (b, x, y, z, h, r = .022) => {
        b.mat(0xe8dcc0, .6, 0, 0, .12); b.cyl([x, y, z], [x, y + h, z], r, r, 8);
        b.mat(0xffc060, .5, 0, T.chama, 1); b.ball([x, y + h + .022, z], .017, 6);
    };
    function lustre(b) {
        b.mat(0x2d2e30, .5, .8, T.ferro);
        b.tube([[0, H2 - .1, 0], [0, 3.9, 0], [0, 3.5, 0]], .014, 6);
        b.at([0, 3.3, 0], qAxis(X, PI / 2), bb => bb.ring([0, 0, 0], .5, .57, .05, 32));
        b.box(0, 3.3, 0, 1.1, .03, .03); b.box(0, 3.3, 0, .03, .03, 1.1); b.ball([0, 3.3, 0], .06, 8);
        for (let i = 0; i < 6; i++) { const a = i * PI / 3, x = cos(a) * .535, z = sin(a) * .535; b.mat(0x2d2e30, .5, .8, T.ferro); b.cyl([x, 3.3, z], [x, 3.34, z], .045, .035, 8); vela(b, x, 3.34, z, .17); }
        for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6; b.mat(0x2d2e30, .5, .8, T.ferro); b.ball([cos(a) * .57, 3.2, sin(a) * .57], .03, 6); }
    }
    function arandela(b, x, y, z, ang) {
        b.at([x, y, z], qAxis(Y, ang), bb => {
            bb.mat(0x2d2e30, .5, .8, T.ferro); bb.box(0, 0, .02, .12, .32, .04, .01); bb.tube([[0, -.06, .04], [0, -.12, .15], [0, -.08, .25]], .014, 6);
            bb.cyl([0, -.1, .25], [0, -.07, .25], .05, .07, 10); vela(bb, 0, -.07, .25, .13, .02);
        });
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: BANCADAS, ESTANTES, ERVAS E PLANTAS   */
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
        planta(b, -3.3, 0, -4.4, 1.5); planta(b, -3.35, .95, -3.3, .8); planta(b, -3.35, .95, 0, .85); planta(b, -3.35, 0, 1.0, 1.4);
        planta(b, 3.2, 0, -.9, 1.2); planta(b, 3.2, 0, 3.6, 1.5);
        /* canteiro de plantas mágicas ao sul */
        b.mat(0x5a3a20, .7, 0, T.madeira); b.box(-2.3, .2, 4.3, 2.2, .4, .7, .01);
        b.mat(0x1c1410, 1, 0, 0); b.box(-2.3, .39, 4.3, 2.1, .02, .6, .005);
        for (let i = 0; i < 4; i++) { b.mat(0x6a4426, .8, 0, 0); for (let k = 0; k < 7; k++) b.at([-3.15 + i * .57, .4, 4.3 + (rnd() - .5) * .3], qMul(qAxis(Y, k * 2.2), qAxis(Z, -.4 - .4 * rnd())), bb => folha(bb, .9 + rnd() * .7, [0x2f6a35, 0x3d7a3a, 0x255a30][k % 3])); }
        /* estante de secagem de ervas na parede leste */
        b.mat(0x4a2c18, .6, 0, T.madeira); b.box(W - .15, 2.2, 2.4, .1, .08, 2.2, .008); b.box(W - .15, 1.4, 2.4, .1, .08, 2.2, .008);
        for (let i = 0; i < 6; i++) { feixe(b, W - .32, 2.15, 1.5 + i * .35, [0x7a6a3a, 0x6a4a8a, 0x5a6a3a][i % 3]); }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: ESTAÇÃO DO JOGADOR (cavalete e mesa)  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    JM.CAVALETE = { x: 0.55, z: 2.55, y: 1.2, w: .56, h: .72 };
    function estacao(b) {
        const { x, z } = JM.CAVALETE;
        b.mat(0x6a4426, .6, 0, T.madeira);
        for (const s of [-1, 1]) b.cyl([x + s * .3, 0, z + .28], [x + s * .06, 1.78, z + .04], .022, .022, 8);
        b.cyl([x, 0, z - .5], [x, 1.78, z - .02], .022, .022, 8);
        b.box(x, 1.2, z + .06, .72, .94, .035, .01); b.box(x, .8, z + .15, .78, .04, .14, .01); b.box(x, 1.78, z + .06, .3, .06, .08, .01);
        b.mat(0xd8cba6, .9, 0, T.papel); b.poly([[x - .28, .86, z + .0845], [x + .28, .86, z + .0845], [x + .28, 1.58, z + .0845], [x - .28, 1.58, z + .0845]], Z);
        b.mat(0xe8e4d4, .9); b.cyl([x - .12, .835, z + .15], [x - .03, .835, z + .15], .01, .01, 8);
        /* mesa de estudo e cadeira */
        b.mat(0x6a4426, .6, 0, T.madeira); b.box(-1.5, .78, 3.5, 1.2, .07, .7, .008); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(-1.5 + sx * .54, .39, 3.5 + sz * .29, .07, .78, .07, .008);
        b.box(-1.5, .4, 3.5, 1.1, .03, .6, .006);
        b.box(-1.5, .5, 4.35, .46, .06, .44, .008); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(-1.5 + sx * .2, .24, 4.35 + sz * .18, .045, .48, .045, .006);
        b.box(-1.5, .85, 4.57, .46, .6, .05, .01);
        b.mat(0x5a2a1a, .8, 0, T.madeira); b.box(-1.75, .83, 3.5, .3, .05, .22, .005); b.mat(0xd8cba6, .9, 0, T.papel); b.box(-1.74, .865, 3.5, .26, .012, .2, .003);
        b.mat(0x2d2e30, .5, .8, T.ferro); b.lathe([-1.3, .815, 3.5], Y, [[0, .035], [.03, .045], [.05, .03]], 10);
        vela(b, -1.1, .815, 3.5, .1);
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 7: REGISTRO NO NÚCLEO                    */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    JM.registrar("sala", 20, async function () {
        /* quadro-negro: canvas que o mod_05 (futuro) escreve em giz */
        const cnv = desenharQuadroInicial(); JM.quadroCanvas = cnv; JM.quadroTex = JM.canvasTex(cnv);
        const estatica = JM.mesh(b => {
            casca(b); quadro(b); plataforma(b); porta(b);
            janela(b, -2.1, 0x4a0e1f); janela(b, 2.1, 0x2a1238);
            lustre(b);
            arandela(b, -2.45, 2.45, -D, 0); arandela(b, 2.4, 2.45, -D, 0); arandela(b, -(W - .43), 2.3, 0, PI / 2); arandela(b, W - .43, 2.3, 0, -PI / 2);
            bancada(b, -3.3, -3.4, 1.7, 0); bancada(b, -3.3, 0, 1.7, 2);
            estante(b); ervasEPlantas(b); estacao(b);
            for (const f of JM.salaExtras) f(b);
        });
        JM.adicionar(estatica, null, { nome: "sala" });
        /* luzes de vela (máx. 8): lustre, 4 arandelas, 2 bancadas, mesa do jogador */
        JM.luzes.length = 0;
        JM.luzes.push(
            { p: [0, 3.35, 0], c: [3.4, 2.0, .8], fl: 1 },
            { p: [-2.45, 2.55, -D + .3], c: [1.7, .95, .3], fl: 1.3 }, { p: [2.4, 2.55, -D + .3], c: [1.7, .95, .3], fl: 1.1 },
            { p: [-(W - .43) + .3, 2.45, 0], c: [1.5, .85, .28], fl: 1.2 }, { p: [W - .43 - .3, 2.45, 0], c: [1.5, .85, .28], fl: 1.4 },
            { p: [-3.12, 1.1, -3.25], c: [1.2, .7, .22], fl: 1.6 }, { p: [-3.12, 1.1, .15], c: [1.2, .7, .22], fl: 1.5 },
            { p: [-1.1, 1.0, 3.5], c: [1.1, .65, .2], fl: 1.7 }
        );
    });
})();
