/* =====================================================================
   salamagia — mod_28_painel.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   O painel da IA, em cima da mesinha na frente do quadro verde, com um microfone de mesa ao lado (tocar nele = falar), e o botão "usar" (o que dá para fazer perto de onde o jogador está).
   - Fora do VR a telinha mora no painel: tocar nele, ou no botão "Usar o painel", abre o chat, a IA, as Fontes, os mods e o backup (com a senha).
     Antes de entrar, ele mostra uma capa. Depois de usado, mostra a última tela (JM.tela.retrato, no mod_11).
   - No VR ele é um espelho da telinha flutuante; os botões fixos dos jogos (mod_37) usam as mesmas COISAS.
   Lugar do painel: LUGAR. Coisa nova para usar: acrescentar em COISAS.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, T } = JM, { PI, hypot, abs, qAxis, qInv, qRot, sub, trs, X, Y, Z } = M, gid = i => document.getElementById(i);
    const LUGAR = { p: [-5.05, 1.2, 2.32], q: M.qMul(qAxis(Y, PI), qAxis(X, -.24)), w: .74, h: .788 }, MESA = [-4.9, 2.3], MICRO = [-4.42, .98, 2.2];   /* a proporção é a da telinha (620 x 660). O chão da mesinha está em CHAO (mod_23) */

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: MOLDURA, CAPA E TOQUE                  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function moldura(b) {
        const { w, h } = LUGAR; b.mat(0x4a2c18, .5, 0, T.madeira).box(0, 0, -.03, w + .1, h + .1, .045, .012); b.mat(0xc9a24a, .35, .8); for (const s of [-1, 1]) { b.box(s * (w / 2 + .018), 0, 0, .02, h + .05, .02, .004).box(0, s * (h / 2 + .018), 0, w + .05, .02, .02, .004); for (const k of [-1, 1]) b.ball([s * (w / 2 + .025), k * (h / 2 + .025), .004], .022, 10); }
        b.mat(0x4ac0ff, .4, 0, 0, .9); for (const s of [-1, 1]) b.box(s * (w / 2 + .003), 0, .008, .005, h, .004, .001);
    }
    /* mesinha, apoio do painel e o microfone antigo de mesa; medidas da sala */
    function mesinha(b) {
        const [x, z] = MESA; b.mat(0x504d52, .92, 0, T.parede).box(x, .3, z, .5, .6, .33, .015); b.mat(0x5a3218, .5, 0, T.madeira).box(x, .74, z, 1.3, .05, .52, .012).box(x, .66, z, 1.16, .11, .4, .01); for (const i of [-1, 1]) for (const k of [-1, 1]) b.lathe([x + i * .54, 0, z + k * .18], Y, [[0, .03], [.06, .04], [.12, .024], [.4, .034], [.6, .028], [.66, .04]], 12); b.mat(0xc9a24a, .35, .8).box(x, .66, z - .203, .2, .035, .012, .004);
        b.mat(0x4a2c18, .5, 0, T.madeira).box(LUGAR.p[0], .8, z + .02, .6, .08, .14, .01).box(LUGAR.p[0], .98, z + .17, .08, .42, .05, .008);
        const [mx, my, mz] = MICRO; b.mat(0x2d2e30, .5, .8, T.ferro).lathe([mx, .765, mz], Y, [[0, .075], [.015, .078], [.025, .06], [.035, .014], [.13, .012], [.14, .02]], 20); b.mat(0xc9a24a, .3, .85).at([mx, my, mz], qAxis(X, -.12), b => { b.ring([0, 0, 0], .082, .094, .02, 28); b.lathe([0, -.045, 0], Y, [[0, .02], [.012, .046], [.078, .046], [.09, .02]], 18); b.mat(0x15161a, .6); for (let i = 0; i < 5; i++) b.cyl([0, -.03 + i * .014, 0], [0, -.026 + i * .014, 0], .0475, .0475, 18, 0); b.mat(0xe01b24, .4, 0, 0, .8).ball([0, .062, 0], .012, 10); });
    }
    function capa() {
        const c = document.createElement("canvas"); c.width = 620; c.height = 660; const g = c.getContext("2d"), f = g.createLinearGradient(0, 0, 0, 660); f.addColorStop(0, "#1b2436"); f.addColorStop(1, "#0d0f18"); g.fillStyle = f; g.fillRect(0, 0, 620, 660); g.textAlign = "center"; g.fillStyle = "#f5d27a"; g.font = "700 62px Georgia,serif"; g.fillText("Painel mágico", 310, 116);
        g.strokeStyle = "#4ac0ff"; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, e = a + PI * 3 / 4; g.moveTo(310 + Math.cos(a) * 66, 218 + Math.sin(a) * 66); g.lineTo(310 + Math.cos(e) * 66, 218 + Math.sin(e) * 66); } g.moveTo(382, 218); g.arc(310, 218, 72, 0, 7); g.stroke();
        g.fillStyle = "#f3ecd9"; g.font = "600 36px Georgia,serif"; ["Conversar com a Flora", "Escolher a IA", "Fontes e mods", "Backup"].forEach((t, i) => g.fillText(t, 310, 356 + i * 52)); g.fillStyle = "#4ac0ff"; g.beginPath(); g.roundRect(110, 554, 400, 72, 8); g.fill(); g.fillStyle = "#07131c"; g.font = "700 36px Georgia,serif"; g.fillText("Toque para usar", 310, 602); return c;
    }
    let vidro = null, capaT = null;
    /* o raio acerta o painel? devolve a distância */
    function acerta({ rp, rd }) { const q = qInv(LUGAR.q), o = qRot(q, sub(rp, LUGAR.p)), d = qRot(q, rd); if (d[2] > -.05 || o[2] < 0) return null; const t = -o[2] / d[2]; return abs(o[0] + d[0] * t) < LUGAR.w / 2 + .1 && abs(o[1] + d[1] * t) < LUGAR.h / 2 + .1 ? t : null; }
    function toque() {
        const cv = JM.cv; let id = null, x = 0, y = 0, t0 = 0, m = 0; cv.addEventListener("pointerdown", e => { if (id !== null) return; id = e.pointerId; x = e.clientX; y = e.clientY; t0 = performance.now(); m = 0; }); cv.addEventListener("pointermove", e => { if (e.pointerId === id) m = Math.max(m, hypot(e.clientX - x, e.clientY - y)); }); cv.addEventListener("pointercancel", e => { if (e.pointerId === id) id = null; });
        addEventListener("pointerup", e => { if (e.pointerId !== id) return; id = null; if (e.target !== cv || JM.emVR || m > 12 || performance.now() - t0 > 450 || JM.cenario !== "salao" || !document.body.classList.contains("jogando")) return; const R = JM.raioTela(x, y), m0 = sub(MICRO, R.rp), md = M.dot(m0, R.rd), dm = M.len(sub(m0, M.mul(R.rd, md))); if (md > 0 && md < 4 && dm < .11) return void setTimeout(() => mic(true), 0); const d = acerta(R); if (d !== null && d < 5) setTimeout(() => JM.tela.painel(), 0); });
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: O QUE DÁ PARA USAR AQUI PERTO          */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* p = [x, z], r = de quantos metros; t = texto do botão (ou função); faz = ação */
    const COISAS = [
        { p: [-4.95, 1.55], r: 1.35, t: "Usar o painel", faz: () => JM.tela.painel() },
        { id: "porta", p: [9.2, -1.6], r: 1.9, t: "Sair do castelo", faz: () => JM.cenarios.ir("portao") },
        { id: "xadrez", p: JM.MESA_XADREZ, r: 1.9, t: () => JM.cam.fixa || JM.emVR && JM.xadrez.alunoNaMesa ? "Opções do xadrez" : "Jogar xadrez", faz: () => JM.cam.fixa || JM.emVR && JM.xadrez.alunoNaMesa ? JM.tela.jogo("xadrez") : gid("xq-ir").click() },
        { id: "cinema", p: [-3.1, -5.6], r: 3.2, t: () => gid("cine-controles").hidden ? "Escolher um filme" : "Controlar o filme", faz: () => JM.tela.jogo("cinema") },
        { id: "aula", p: [-2.9, 1.7], r: 1.9, t: "Aula com a Flora", faz: () => JM.tela.jogo("aula") },
        { id: "boliche", p: [JM.PISTA.x, .8], r: 2.4, t: () => JM.boliche.texto(), faz: () => JM.boliche.usar() },
        { id: "dama", p: JM.MESA_DAMA, r: 1.9, t: () => JM.cam.fixa || JM.emVR && JM.dama.alunoNaMesa ? "Opções da dama" : "Jogar dama", faz: () => JM.cam.fixa || JM.emVR && JM.dama.alunoNaMesa ? JM.tela.jogo("dama") : gid("da-ir").click() },
        { id: "sinuca", p: [3.95, -2.05], r: 2.4, t: () => JM.sinuca.texto(), faz: () => JM.sinuca.usar() },
        { id: "desafio", p: [2.25, -9], r: 2.7, t: () => JM.batalha.texto(), faz: () => JM.batalha.convite ? JM.batalha.usar() : JM.tela.jogo("desafio") },
        { id: "armas", p: [-8.6, 6.7], r: 2.3, t: () => JM.armas.texto(), faz: () => JM.armas.abrir() },
        { id: "armas", p: [9.2, 2.7], r: 1.9, t: "Abrir o baú", faz: () => JM.armas.abrir() },
        { id: "basquete", p: [6.8, -8.15], r: 3, t: () => JM.basquete.texto(), faz: () => JM.basquete.usar() },
        { id: "ritmo", p: [(JM.PISTAS_RITMO[0] + JM.PISTAS_RITMO[1]) / 2, 6.1], r: 2.9, t: () => JM.neon.texto(), faz: () => JM.neon.usar() },
        { id: "espelho", p: [JM.ESPELHO.x, JM.ESPELHO.z - 1.9], r: 2, t: "Mudar a aparência", faz: () => JM.espelho.usar() },
        { id: "forja", p: [-7, 8.4], r: 2.2, t: "Usar a forja", faz: () => JM.oficinas.abrir("forja") },
        { id: "laboratorio", p: [-2.75, 8.2], r: 2.4, t: "Preparar poções", faz: () => JM.oficinas.abrir("laboratorio") }
    ];
    const DUELAR = { id: "arena", t: "Duelo de feitiços", faz: () => JM.tela.jogo("arena") };
    const ENTRAR = { id: "porta", t: "Entrar no castelo", faz: () => JM.cenarios.ir("circulo") };
    let agora = null, texto = "";
    function perto() {
        if (JM.boliche.jogando || JM.sinuca.jogando || JM.basquete.jogando || JM.neon.jogando || JM.espelho.aberto) return null;
        const cr = JM.corrida.perto(); if (cr) return cr; if (JM.corrida.ativa || JM.batalha.lutando) return null; const pr = JM.batalha.premio; if (pr) return pr; const p = JM.emVR && JM.cabeca ? JM.cabeca.p : JM.cam.p; const mo = JM.modelos && !JM.cavalos.montado && JM.modelos.perto(p); if (mo) return mo; if (JM.cenario === "fora") return JM.arena.lutando || JM.arena.rival || JM.campo.lutando ? null : JM.cavalos.montado ? JM.cavalos.perto() : hypot(p[0] - JM.CIRCULOS.fora.p[0], p[2] - JM.CIRCULOS.fora.p[1]) < 5.6 ? DUELAR : hypot(p[0] - 13.4, p[2] + 1.35) < 4 ? ENTRAR : JM.campo.perto() || JM.coleta.perto() || JM.cavalos.perto(); let b = null, bd = 1; for (const c of COISAS) { const d = hypot(p[0] - c.p[0], p[2] - c.p[1]) / c.r; if (d < bd) { bd = d; b = c; } } return b;
    }
    function animar() {
        const t = JM.emVR ? JM.tela.tex : JM.tela.fotografada && JM.banco.aberto ? JM.tela.tex : capaT; if (vidro.tex !== t) vidro.tex = t; if (JM.emVR) return;
        agora = JM.celular.arrumando ? COISAS[0] : perto(); const x = agora ? typeof agora.t === "function" ? agora.t() : agora.t : ""; if (x !== texto) { texto = x; const b = gid("bt-usar"); b.hidden = !x; b.textContent = x; JM.celular.arrumar(); }
        const mj = JM.menu.jogoAtual(), bs = gid("bt-sair"), some = !mj || mj.proprio; if (bs.hidden !== some) bs.hidden = some;
        /* o microfone aparece ao chegar perto da Flora ou da mesinha e fica até a gravação acabar */
        const f = JM.PROF_LUGAR, junto = !JM.prof.ausente && !JM.batalha.lutando && !JM.arena.lutando && !JM.boliche.jogando && !JM.sinuca.jogando && !JM.basquete.jogando && !JM.neon.jogando && !JM.espelho.aberto && (hypot(JM.cam.p[0] - f[0], JM.cam.p[2] - f[2]) < (pertoDela ? 3 : 2.6) || JM.cenario === "salao" && hypot(JM.cam.p[0] - MESA[0], JM.cam.p[2] - MESA[1]) < (pertoDela ? 2.6 : 2.2)); if (junto !== pertoDela) pertoDela = junto;
        const vm = !(junto || JM.ia.gravando || JM.celular.arrumando), hm = gid("hud-mic"); if (hm.hidden !== vm) { hm.hidden = vm; if (!vm) JM.celular.arrumar(); }
        const g = !!JM.ia.gravando; if (g !== fase) { fase = g; const b = gid("hud-mic"); b.classList.toggle("on", g); b.setAttribute("aria-pressed", g); }
        if (querFalar && document.body.classList.contains("jogando")) querFalar = 0;   /* desistiu: fechou a tela da senha */
    }
    /* microfone: só perto da Flora ou da mesinha. Um toque fala com a IA; a resposta sai em voz alta e no quadro, sem abrir a telinha */
    let fase = false, pertoDela = false, querFalar = 0, toques = 0;   /* querFalar = número do toque que espera a senha */
    function mic(daMesa) {
        if (JM.celular.arrumando || !daMesa && gid("hud-mic").hidden) return; if (JM.ia.gravando) return JM.aula.falar();
        if (!JM.banco.aberto) { querFalar = ++toques; JM.tela.painel(); return mostrarAlerta("Entre com a sua senha e já pode falar."); }
        if (!JM.ia.pronta) { JM.tela.painel(); JM.tela.aba("config"); return mostrarAlerta("Conecte uma IA aqui na Config para poder falar com ela.", "erro"); }
        JM.aula.falar();
    }
    async function entrou() { const meu = querFalar; if (!meu) return; for (let i = 0; i < 50 && querFalar === meu && !JM.ia.pronta; i++) await new Promise(ok => setTimeout(ok, 100)); if (querFalar !== meu) return; querFalar = 0; if (JM.ia.pronta) { JM.tela.fechar(); JM.aula.falar(); } else mostrarAlerta("Conecte uma IA aqui na Config para poder falar com ela.", "erro"); }
    JM.painel = { COISAS, perto, LUGAR, acerta, mic, usar() { if (agora && !JM.celular.arrumando) agora.faz(); } };
    JM.registrar("painel", 93, async function () {
        const M0 = trs(LUGAR.p, LUGAR.q), { w, h } = LUGAR; JM.adicionar(JM.mesh(moldura), M0, { nome: "painel", cen: "salao" }); JM.adicionar(JM.mesh(mesinha), null, { nome: "mesinha", cen: "salao" }); capaT = JM.canvasTex(capa());
        vidro = JM.adicionar(JM.mesh(b => { b.mat(0xffffff, 1, 0, T.cinema); b.poly([[-w / 2, -h / 2, .012], [w / 2, -h / 2, .012], [w / 2, h / 2, .012], [-w / 2, h / 2, .012]], Z, [[0, 1], [1, 1], [1, 0], [0, 0]]); }), M0, { nome: "painel tela", cen: "salao", tex: capaT });
        toque(); gid("bt-usar").onclick = () => JM.painel.usar(); gid("hud-mic").onclick = () => mic(); document.addEventListener("erp:liberado", entrou); JM.ganchos.push(animar);
    });
})();
