/* =====================================================================
   salamagia — mod_28_painel.js
   O botão "usar": o que dá para fazer perto de onde o jogador está. Os botões fixos dos jogos (mod_37) e a telinha usam as mesmas COISAS.
   A mesinha com o painel da IA e o microfone saiu em 28/12/2026: chat, IA, Fontes, mods e backup ficam só na telinha.
   Coisa nova para usar: acrescentar em COISAS.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { hypot } = JM.M, gid = i => document.getElementById(i);

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: O QUE DÁ PARA USAR AQUI PERTO          */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* p = [x, z], r = de quantos metros; t = texto do botão (ou função); faz = ação */
    const COISAS = [
        { id: "porta", p: [9.2, -1.6], r: 1.9, t: "Sair do castelo", faz: () => JM.cenarios.ir("portao") },
        { id: "xadrez", p: JM.MESA_XADREZ, r: 1.9, t: () => JM.cam.fixa || JM.emVR && JM.xadrez.alunoNaMesa ? "Opções do xadrez" : "Jogar xadrez", faz: () => JM.cam.fixa || JM.emVR && JM.xadrez.alunoNaMesa ? JM.tela.jogo("xadrez") : gid("xq-ir").click() },
        { id: "cinema", p: [-3.1, -5.6], r: 3.2, t: () => gid("cine-controles").hidden ? "Escolher um filme" : "Controlar o filme", faz: () => JM.tela.jogo("cinema") },
        { id: "boliche", p: [JM.PISTA.x, .8], r: 2.4, t: () => JM.boliche.texto(), faz: () => JM.boliche.usar() },
        { id: "dama", p: JM.MESA_DAMA, r: 1.9, t: () => JM.cam.fixa || JM.emVR && JM.dama.alunoNaMesa ? "Opções da dama" : "Jogar dama", faz: () => JM.cam.fixa || JM.emVR && JM.dama.alunoNaMesa ? JM.tela.jogo("dama") : gid("da-ir").click() },
        { id: "sinuca", p: [3.95, -2.05], r: 2.4, t: () => JM.sinuca.texto(), faz: () => JM.sinuca.usar() },
        { id: "desafio", p: [2.25, -9], r: 2.7, t: () => JM.batalha.texto(), faz: () => JM.batalha.convite ? JM.batalha.usar() : JM.tela.jogo("desafio") },
        { id: "armas", p: [-8.6, 6.7], r: 2.3, t: () => JM.armas.texto(), faz: () => JM.armas.abrir() },
        { id: "armas", p: [9.2, 2.7], r: 1.9, t: "Abrir o baú", faz: () => JM.armas.abrir() },
        { id: "basquete", p: [6.8, -8.15], r: 3, t: () => JM.basquete.texto(), faz: () => JM.basquete.usar() },
        { id: "ritmo", p: [(JM.PISTAS_RITMO[0] + JM.PISTAS_RITMO[1]) / 2, 6.1], r: 2.9, t: () => JM.neon.texto(), faz: () => JM.neon.usar() },
        { id: "espelho", p: [JM.ESPELHO.x, JM.ESPELHO.z - 1.9], r: 2, t: "Mudar a aparência", faz: () => JM.tela.jogo("personagem") },
        { id: "forja", p: [-7, 8.4], r: 2.2, t: "Usar a forja", faz: () => JM.oficinas.abrir("forja") },
        { id: "laboratorio", p: [-2.75, 8.2], r: 2.4, t: "Preparar poções", faz: () => JM.oficinas.abrir("laboratorio") }
    ];
    const DUELAR = { id: "arena", t: "Duelo de feitiços", faz: () => JM.tela.jogo("arena") };
    const ENTRAR = { id: "porta", t: "Entrar no castelo", faz: () => JM.cenarios.ir("circulo") };
    let agora = null, texto = "";
    function perto() {
        if (JM.boliche.jogando || JM.sinuca.jogando || JM.basquete.jogando || JM.neon.jogando) return null;
        const cr = JM.corrida.perto(); if (cr) return cr; if (JM.corrida.ativa || JM.batalha.lutando) return null; const pr = JM.batalha.premio; if (pr) return pr; const p = JM.emVR && JM.cabeca ? JM.cabeca.p : JM.cam.p; if (JM.cenario === "fora") return JM.arena.lutando || JM.arena.rival || JM.campo.lutando ? null : JM.cavalos.montado ? JM.cavalos.perto() : hypot(p[0] - JM.CIRCULOS.fora.p[0], p[2] - JM.CIRCULOS.fora.p[1]) < 5.6 ? DUELAR : hypot(p[0] - 13.4, p[2] + 1.35) < 4 ? ENTRAR : JM.campo.perto() || JM.coleta.perto() || JM.cavalos.perto(); let b = null, bd = 1; for (const c of COISAS) { const d = hypot(p[0] - c.p[0], p[2] - c.p[1]) / c.r; if (d < bd) { bd = d; b = c; } } return b;
    }
    function animar() {
        if (JM.emVR) return;
        agora = perto(); const x = JM.celular.arrumando ? "Usar" : agora ? typeof agora.t === "function" ? agora.t() : agora.t : ""; if (x !== texto) { texto = x; const b = gid("bt-usar"); b.hidden = !x; b.textContent = x; JM.celular.arrumar(); }
        const mj = JM.menu.jogoAtual(), bs = gid("bt-sair"), some = !mj || mj.proprio; if (bs.hidden !== some) bs.hidden = some;
    }
    JM.painel = { COISAS, perto, usar() { if (agora && !JM.celular.arrumando) agora.faz(); } };
    JM.registrar("painel", 93, async function () {
        gid("bt-usar").onclick = () => JM.painel.usar(); JM.ganchos.push(animar);
    });
})();
