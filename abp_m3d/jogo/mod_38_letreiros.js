/* =====================================================================
   salamagia — mod_38_letreiros.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Tabuletas de madeira com o nome de cada lugar. Só desenho: ninguém esbarra nelas, e elas não têm luz própria.
   Tabuleta nova: linha em LETREIROS [texto, x, y, z, giro] nas medidas da sala.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, T } = JM, { PI, qAxis, Y, Z } = M;
    const LETREIROS = [
        ["Armas", -9.86, 3.08, 6.88, PI / 2], ["Forja", -6.6, 3.35, 10.86, PI], ["Laboratório", -2.75, 3.35, 10.86, PI], ["Ritmo Mágico", 3.3, 3.35, 10.86, PI], ["Espelho", 8, 3.05, 10.86, PI], ["Baú de itens", 9.62, 2.1, 2.7, -PI / 2]
    ], H = .36, W = H * 4;
    /* tábua pintada; também é usada nas placas dos botões (mod_37) */
    JM.tabuleta = (g, x, y, w, h, t, px) => {
        g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = "#6b4526"; g.fillRect(x, y, w, h); g.strokeStyle = "#4e3019"; g.lineWidth = 2; for (let i = 0; i < 7; i++) { const k = y + h * (i + .5) / 7; g.beginPath(); g.moveTo(x, k); g.bezierCurveTo(x + w * .3, k + 5 * (i % 2 ? 1 : -1), x + w * .6, k - 6, x + w, k + 3 * (i % 3 - 1)); g.stroke(); }
        g.strokeStyle = "#d8b45c"; g.lineWidth = h * .035; g.strokeRect(x + h * .07, y + h * .07, w - h * .14, h - h * .14); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 " + px + "px Georgia,serif"; g.fillStyle = "#2a1608"; g.fillText(t, x + w / 2 + 2, y + h * .53 + 3, w * .86); g.fillStyle = "#ffe9b4"; g.fillText(t, x + w / 2, y + h * .53, w * .86); g.restore();
    };
    JM.registrar("letreiros", 87, async function () {
        const n = LETREIROS.length, c = document.createElement("canvas"); c.width = 512; c.height = 128 * n; const g = c.getContext("2d"); LETREIROS.forEach(([t], i) => JM.tabuleta(g, 0, i * 128, 512, 128, t, 62));
        JM.adicionar(JM.mesh(b => LETREIROS.forEach(([, x, y, z, a], i) => b.at([x, y, z], qAxis(Y, a), b => { b.mat(0x4a2c18, .6, 0, T.madeira).box(0, 0, 0, W + .07, H + .07, .06, .012); b.mat(0xffffff, .8, 0, T.quadro).poly([[-W / 2, -H / 2, .034], [W / 2, -H / 2, .034], [W / 2, H / 2, .034], [-W / 2, H / 2, .034]], Z, [[0, (i + 1) / n], [1, (i + 1) / n], [1, i / n], [0, i / n]]); }))), null, { nome: "letreiros", cen: "salao", tex: JM.canvasTex(c) });
    });
})();
