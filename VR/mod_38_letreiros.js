/* =====================================================================
   salamagia — mod_38_letreiros.js
   Enfeites de luz da Estação das Sombras: letreiros de neon com o nome de cada lugar e os planetas de luz que giram no alto.
   Só desenho: ninguém esbarra neles. Letreiro novo: linha em LETREIROS [texto, cor, x, y, z, giro] nas medidas da sala.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, T } = JM, { PI, sin, cos, qAxis, qMul, trs, X, Y, Z } = M;
    const LETREIROS = [
        ["CINEMA", "#ff4ab8", -3.1, 4.86, -10.82, 0], ["BOLICHE", "#38c8ff", -8.8, 2.36, -10.2, 0], ["ARMAS", "#38c8ff", -9.86, 3.2, 6.88, PI / 2],
        ["FORJA", "#ff9a3a", -6.6, 3.35, 10.86, PI], ["LABORATÓRIO", "#5aff9a", -2.75, 3.35, 10.86, PI], ["RITMO NEON", "#ff4ab8", 3.3, 3.35, 10.86, PI], ["ESPELHO", "#b48cff", 8, 3.05, 10.86, PI], ["ITENS", "#ff4ab8", 9.5, 2.3, 2.7, -PI / 2]
    ], H = .42, W = H * 4;
    function pintura() {
        const c = document.createElement("canvas"); c.width = 512; c.height = 128 * LETREIROS.length; const g = c.getContext("2d"); g.fillStyle = "#070a10"; g.fillRect(0, 0, c.width, c.height); g.textAlign = "center"; g.textBaseline = "middle"; if ("letterSpacing" in g) g.letterSpacing = "6px";
        LETREIROS.forEach(([t, cor], i) => { const y = i * 128; g.save(); g.beginPath(); g.rect(0, y, 512, 128); g.clip(); g.strokeStyle = cor; g.shadowColor = cor; g.shadowBlur = 14; g.lineWidth = 5; g.beginPath(); g.moveTo(34, y + 12); g.lineTo(500, y + 12); g.lineTo(500, y + 92); g.lineTo(478, y + 116); g.lineTo(12, y + 116); g.lineTo(12, y + 34); g.closePath(); g.stroke(); g.font = "800 66px system-ui,sans-serif"; g.fillStyle = cor; g.shadowBlur = 22; g.fillText(t, 256, y + 67, 440); g.shadowBlur = 0; g.fillStyle = "#ffffffb0"; g.font = "800 66px system-ui,sans-serif"; g.fillText(t, 256, y + 67, 440); g.restore(); }); return c;
    }
    /* planeta de linhas, com um anel */
    const planeta = b => {
        b.mat(0x28b8ff, .5, 0, 0, .7); for (let i = 0; i < 6; i++) b.at([0, 0, 0], qAxis(Y, i * PI / 6), b => b.ring([0, 0, 0], .697, .703, .006, 40)); for (let i = -3; i < 4; i++) { const y = i * .19, r = Math.sqrt(.49 - y * y); b.at([0, y, 0], qAxis(X, PI / 2), b => b.ring([0, 0, 0], r - .004, r + .003, .006, 40)); }
        b.mat(0xff3ab0, .5, 0, 0, .8).at([0, 0, 0], qMul(qAxis(X, PI / 2 + .35), qAxis(Y, .2)), b => b.ring([0, 0, 0], .95, .97, .008, 56).ring([0, 0, 0], 1.04, 1.1, .006, 56)); b.mat(0x9ae8ff, .5, 0, 0, 1); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 1 - 2 * (i + .5) / 26, r = Math.sqrt(1 - y * y); b.ball([cos(a) * r * .7, y * .7, sin(a) * r * .7], .012, 6); }
    };
    JM.registrar("letreiros", 87, async function () {
        const n = LETREIROS.length, tex = JM.canvasTex(pintura());
        JM.adicionar(JM.mesh(b => LETREIROS.forEach(([, , x, y, z, a], i) => b.at([x, y, z], qAxis(Y, a), b => { b.mat(0x232a34, .45, .6, T.liga).box(0, 0, 0, W + .08, H + .08, .07, .015); b.mat(0xffffff, .5, 0, T.cinema).poly([[-W / 2, -H / 2, .04], [W / 2, -H / 2, .04], [W / 2, H / 2, .04], [-W / 2, H / 2, .04]], Z, [[0, (i + 1) / n], [1, (i + 1) / n], [1, i / n], [0, i / n]]); }))), null, { nome: "letreiros", cen: "salao", tex });
        const m = JM.mesh(planeta), P = [[0, 5.7, -2.6, 1.15]].map(([x, y, z, s]) => ({ p: [x, y, z], s, it: JM.adicionar(m, null, { nome: "planeta", cen: "salao" }) }));
        JM.ganchos.push((dt, t) => { for (const o of P) o.it.M = trs([o.p[0], o.p[1] + .06 * sin(t * .5), o.p[2]], qMul(qAxis(Z, .3), qAxis(Y, t * .16)), [o.s, o.s, o.s]); });
    });
})();
