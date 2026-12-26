/* =====================================================================
   salamagia — mod_02_sala.js
   Peças soltas usadas nos móveis (mod_23_salao.js): quadro verde, lustre, velas, frascos de poção, tonel, ervas e plantas.
   Usa só window.JM (mod_01).
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { T, M } = JM;
    const { sin, cos, PI, qAxis, qMul, X, Y, Z } = M;

    let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: QUADRO VERDE                          */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* no muro solto do salão, virado para -z: quem lê olha para o sul (medidas da sala) */
    const QUADRO = { cx: -3.8, cy: 1.98, w: 4.2, h: 2.1, z: 3.68 };
    JM.QUADRO = QUADRO;
    function desenharQuadroInicial() {
        const cnv = document.createElement("canvas"); cnv.width = 2048; cnv.height = 1024; const c = cnv.getContext("2d", { willReadFrequently: true });
        const g = c.createLinearGradient(0, 0, 2048, 1024); g.addColorStop(0, "#1f4034"); g.addColorStop(.5, "#244a3b"); g.addColorStop(1, "#1a362c"); c.fillStyle = g; c.fillRect(0, 0, 2048, 1024);
        for (let i = 0; i < 1400; i++) { c.fillStyle = "rgba(255,255,255," + (rnd() * .035) + ")"; c.beginPath(); c.arc(rnd() * 2048, rnd() * 1024, rnd() * 46 + 6, 0, 7); c.fill(); }
        return cnv;
    }
    const quadro = b => b.at([QUADRO.cx, 0, QUADRO.z], qAxis(Y, PI), b => {
        const { cy, w, h } = QUADRO, cx = 0, z = 0;
        b.mat(0x2b333f, .45, .5, T.liga);
        b.box(cx, cy + h / 2 + .09, z + .03, w + .4, .18, .14, .015); b.box(cx, cy - h / 2 - .09, z + .03, w + .4, .18, .14, .015);
        for (const s of [-1, 1]) b.box(cx + s * (w / 2 + .09), cy, z + .03, .18, h, .14, .015);
        b.box(cx, cy - h / 2 - .2, z + .1, w + .3, .06, .2, .01);
        b.mat(0x20c8f0, .5, 0, 0, .8); for (const s of [-1, 1]) { b.box(cx, cy + s * (h / 2 + .012), z + .1, w + .03, .012, .01, .002); b.box(cx + s * (w / 2 + .012), cy, z + .1, .012, h, .01, .002); } b.mat(0xe8e4d4, .9); for (let i = 0; i < 3; i++) b.cyl([-.6 + i * .35, cy - h / 2 - .155, z + .1], [-.6 + i * .35 + .09, cy - h / 2 - .155, z + .1], .012, .012, 8);
        b.mat(0xffffff, 1, 0, T.quadro);
        b.poly([[cx - w / 2, cy - h / 2, z], [cx + w / 2, cy - h / 2, z], [cx + w / 2, cy + h / 2, z], [cx - w / 2, cy + h / 2, z]], Z, [[0, 1], [1, 1], [1, 0], [0, 0]]);
    });
    function tonel(b, x, z) {
        b.mat(0x4a5666, .4, .6, T.liga); b.lathe([x, 0, z], Y, [[0, .27], [.05, .34], [.85, .34], [.9, .27]], 18);
        b.mat(0x20b8ff, .5, 0, 0, .7).cyl([x, .44, z], [x, .47, z], .345, .345, 18, 0); b.mat(0x20262e, .5, .8, T.ferro); for (const y of [.14, .3, .6, .76]) b.cyl([x, y, z], [x, y + .03, z], y < .2 || y > .7 ? .3 : .37, y < .2 || y > .7 ? .3 : .37, 18);
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: LÂMPADAS (vela) E ANEL DE LUZ (lustre) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const vela = (b, x, y, z, h, r = .022) => {
        b.mat(0x20262e, .5, .7, T.liga); b.cyl([x, y, z], [x, y + .02, z], r * 1.4, r * 1.4, 8);
        b.mat(0xb8ecff, .5, 0, 0, .8); b.cyl([x, y + .02, z], [x, y + h, z], r, r, 8);
    };
    /* x, z = lugar; y = altura das lâmpadas; topo = de onde pende; s = tamanho; n = lâmpadas */
    function lustre(b, x = 0, z = 0, y = 3.3, topo = 4.8, s = 1, n = 6) {
        const R = .535 * s, ferro = () => b.mat(0x2d2e30, .5, .8, T.ferro); ferro(); b.cyl([x, y, z], [x, topo - .1, z], .014, .014, 6, 0);
        b.at([x, y, z], qAxis(X, PI / 2), bb => { bb.ring([0, 0, 0], R - .035, R + .035, .05, 32); bb.mat(0x40c8ff, .5, 0, 0, .9).ring([0, 0, .03], R - .02, R + .02, .012, 32); ferro(); }); b.box(x, y, z, R * 2.06, .03, .03); b.box(x, y, z, .03, .03, R * 2.06); b.ball([x, y, z], .06, 8);
        for (let i = 0; i < n; i++) { const a = i * 2 * PI / n, cx = x + cos(a) * R, cz = z + sin(a) * R; ferro(); b.cyl([cx, y, cz], [cx, y + .04, cz], .045, .035, 8); vela(b, cx, y + .04, cz, .2, .026); }
        for (let i = 0; i < n; i++) { const a = (i + .5) * 2 * PI / n; ferro(); b.ball([x + cos(a) * (R + .035), y - .1, z + sin(a) * (R + .035)], .03, 6); }
    }
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: FRASCOS, ERVAS E PLANTAS              */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const COR_POCAO = [0x2fd16a, 0xf0a020, 0xa85ae0, 0xe0405a, 0x3aa8e8];
    const frasco = (b, x, y, z, k, s = 1) => {
        b.mat(COR_POCAO[k % 5], .15, 0, T.vidro, .55);
        b.lathe([x, y, z], Y, [[0, .02 * s], [.02 * s, .045 * s], [.06 * s, .06 * s], [.1 * s, .05 * s], [.15 * s, .02 * s], [.2 * s, .018 * s], [.25 * s, .018 * s]], 12);
        b.mat(0x59636f, .4, .7, T.liga); b.cyl([x, y + .25 * s, z], [x, y + .29 * s, z], .02 * s, .018 * s, 8);
    };
    function folha(b, s, cor) { b.mat(cor, .7, 0, 0); b.ext([[0, 0], [.05 * s, .06 * s], [.065 * s, .18 * s], [0, .34 * s], [-.065 * s, .18 * s], [-.05 * s, .06 * s]], .004); }
    function planta(b, x, y, z, s) {
        b.mat(0x4a5666, .5, .4, T.liga); b.lathe([x, y, z], Y, [[0, .1 * s], [.03 * s, .13 * s], [.2 * s, .19 * s], [.24 * s, .2 * s]], 14);
        b.mat(0x1c1410, 1, 0, 0); b.cyl([x, y + .185 * s, z], [x, y + .19 * s, z], .2 * s, .2 * s, 14);
        for (let i = 0; i < 11; i++) { const a = i * 2.4, tilt = .35 + .55 * rnd(), sc = s * (1.1 + rnd() * 1.1); b.at([x, y + .19 * s, z], qMul(qAxis(Y, a), qAxis(Z, -tilt)), bb => folha(bb, sc, [0x2f6a35, 0x3d7a3a, 0x255a30][i % 3])); }
    }
    function feixe(b, x, y, z, cor) {
        b.mat(0x6a5a3a, .9, 0, 0); b.tube([[x, y + .12, z], [x, y, z]], .012, 6);
        for (let i = 0; i < 7; i++) { const a = i * 2.4; b.at([x, y, z], qMul(qAxis(Y, a), qAxis(Z, PI - .25 - .1 * rnd())), bb => folha(bb, .5 + rnd() * .35, cor + (i % 2) * 0x0a0a06)); }
    }
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: REGISTRO NO NÚCLEO                    */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    JM.registrar("sala", 20, async function () {
        /* quadro-negro: canvas em que o mod_05_quadro.js escreve com giz */
        const cnv = desenharQuadroInicial(); JM.quadroCanvas = cnv; JM.quadroTex = JM.canvasTex(cnv);
        const semente = sd;
        JM.moveis = { quadro, tonel, vela, planta, frasco, lustre, feixe, folha, recomecar() { sd = semente; } };   /* mesmo sorteio = os móveis saem sempre iguais */
    });
})();
