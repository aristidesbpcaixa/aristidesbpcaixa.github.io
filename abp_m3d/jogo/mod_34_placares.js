/* =====================================================================
   salamagia — mod_34_placares.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Placares na parede: a pontuação máxima do boliche (em cima dos pinos) e do basquete (em cima da tabela).
   Mostram o recorde deste aparelho (opções "recorde" e "cesta") e, na sala com amigos, também os deles, do maior para o menor.
   Mensagem (mod_21): t: "rec" { b: boliche, c: cesta }, mandada ao entrar e quando alguém bate o próprio recorde.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, T } = JM, { PI, qAxis, qMul, trs, X, Y, Z, Q0 } = M;
    const PLACAS = { recorde: { titulo: "BOLICHE", p: [-8.8, 3.1, -10.9], q: qAxis(X, .1), w: 2, max: 300, k: "b" }, cesta: { titulo: "BASQUETE", p: [9.5, 4.1, -8.15], q: qMul(qAxis(Y, -PI / 2), qAxis(X, .16)), w: 1.5, max: 499, k: "c" } }, PROP = .5;
    const deles = new Map();   /* id -> { n: nome, b, c } */
    function pintura(o, id) {
        const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d"), f = g.createLinearGradient(0, 0, 0, 512); f.addColorStop(0, "#23171a"); f.addColorStop(1, "#0f0b0d"); g.fillStyle = f; g.fillRect(0, 0, 1024, 512); g.strokeStyle = "#c9a24a"; g.lineWidth = 8; g.strokeRect(16, 16, 992, 480);
        const l = [{ n: JM.opcoes.nome || "Você", v: JM.opcoes[id] }, ...[...deles.values()].map(x => ({ n: x.n, v: x[o.k] }))].filter(x => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 4), m = l[0]; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#f5d27a"; g.font = "700 58px Georgia,serif"; g.fillText(o.titulo + " · RECORDE", 512, 74);
        g.fillStyle = "#ffe9b0"; g.shadowColor = "#ff9a30"; g.shadowBlur = 30; if (!m) { g.font = "600 64px Georgia,serif"; g.fillText("Ninguém jogou ainda", 512, 280, 920); return c; } g.font = "700 230px Georgia,serif"; g.fillText(m.v, 512, l.length > 1 ? 232 : 262); g.shadowBlur = 0; g.fillStyle = "#f3ecd9"; g.font = "600 56px Georgia,serif"; g.fillText(m.n, 512, l.length > 1 ? 368 : 420, 900);
        if (l.length > 1) { g.fillStyle = "#cdbf9c"; g.font = "600 42px Georgia,serif"; g.fillText(l.slice(1).map(x => x.n + " " + x.v).join("   ·   "), 512, 442, 940); } return c;
    }
    let pinta = true; const marca = {};
    function atualizar() { for (const id in PLACAS) { const o = PLACAS[id], k = JSON.stringify([JM.opcoes.nome, JM.opcoes[id], [...deles.values()].map(x => [x.n, x[o.k]])]); if (k === marca[id]) continue; marca[id] = k; const velha = o.it.tex; o.it.tex = JM.canvasTex(pintura(o, id)); if (velha) JM.gl.deleteTexture(velha.tex); } }
    const contar = id => { if (JM.amigos.quantos) JM.amigos.enviar({ t: "rec", b: JM.opcoes.recorde, c: JM.opcoes.cesta }, id); };
    JM.placares = { entrou: contar, saiu(id) { if (id === null) deles.clear(); else deles.delete(id); pinta = true; }, doAmigo(id, nome, m) { const n = (x, a) => Number.isInteger(x) && x > 0 && x <= a ? x : 0; deles.set(id, { n: nome, b: n(m.b, 300), c: n(m.c, 499) }); pinta = true; }, /* para os testes */ get deles() { return [...deles.values()]; } };
    JM.registrar("placares", 91, async function () {
        for (const id in PLACAS) { const o = PLACAS[id], w = o.w, h = w * PROP; JM.adicionar(JM.mesh(b => { b.mat(0x4a2c18, .6, 0, T.madeira).box(0, 0, -.05, w + .16, h + .16, .08, .02); b.mat(0x2d2e30, .5, .8, T.ferro); for (const s of [-1, 1]) b.box(s * w * .36, h / 2 + .13, -.05, .06, .2, .05, .01); b.mat(0xc9a24a, .35, .8); for (const s of [-1, 1]) for (const k of [-1, 1]) b.ball([s * (w / 2 + .04), k * (h / 2 + .04), 0], .03, 10); }), trs(o.p, o.q), { nome: "placar", cen: "salao" }); o.it = JM.adicionar(JM.mesh(b => { b.mat(0xffffff, 1, 0, T.cinema); b.poly([[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]], Z, [[0, 1], [1, 1], [1, 0], [0, 0]]); }), trs(o.p, o.q), { nome: "placar", cen: "salao" }); }
        atualizar(); document.addEventListener("jogo:opcao", e => { if (["nome", "recorde", "cesta"].includes(e.detail)) { pinta = true; if (e.detail !== "nome") contar(); } }); JM.ganchos.push(() => { if (pinta) { pinta = false; atualizar(); } });
    });
})();
