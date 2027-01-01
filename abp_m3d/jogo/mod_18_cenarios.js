/* =====================================================================
   salamagia — mod_18_cenarios.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Troca de sala. Hoje são o Salão das Sombras e a área externa (mod_41_fora.js), ligados pela porta do castelo. O que há em cada uma está no mod_23_salao.js (JM.salas e JM.lugares); as paredes, no mod_22_castelo.js.
   O jogador sempre nasce diante da porta do castelo, no salão. Cada mod pertence à sala em que foi ligado (mod_16).
   - Objeto da cena com  cen: "salao"  pertence a essa sala; sem cen, acompanha o jogador (mod_03_cena).
   - Restaurar: desliga os mods da sala e constrói os móveis de novo a partir do código, que nenhum mod alcança.
   Uso: JM.cenarios.ir(id)  id = sala ("salao") ou lugar do salão ("jogos", "cinema", "forja"…)   .restaurar(id)   .nome(id)   .temQuadro(id)
        JM.cenario = a sala atual
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const LISTA = JM.salas, LUGARES = JM.lugares, INICIO = "salao";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: MONTAR E TROCAR                        */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const prontos = {}; let clarear = 0;
    /* os móveis ficam prontos na abertura do jogo: assim nada trava ao viajar */
    function preparar(id) { if (prontos[id]) return; JM.moveis.recomecar(); prontos[id] = JM.adicionar(JM.mesh(b => LISTA[id].montar(b)), null, { nome: "moveis " + id, cen: id }); }
    function desmontar(id) { const it = prontos[id]; if (!it) return; delete prontos[id]; const i = JM.cena.indexOf(it); if (i >= 0) JM.cena.splice(i, 1); JM.soltarMalha(it.mesh); }
    /* a sala id passa a ser a atual */
    function aplicar(id) {
        const c = LISTA[id]; preparar(id); JM.cenario = id; JM.obstaculos = c.chao.map(o => o.slice()); JM.luzes.length = 0; JM.luzes.push(...c.luzes.map(l => Object.assign({}, l, { p: l.p.slice(), c: l.c.slice() })));
        JM.prof.lar = c.prof.slice(0, 3); JM.prof.rumo = c.prof[3]; JM.prof.varinha = null; JM.prof.chega = 0; JM.cinema.mudouDeSala(id);
        for (const b of document.querySelectorAll("[data-cenario]")) if (LISTA[b.dataset.cenario]) { b.classList.toggle("aqui", b.dataset.cenario === id); b.setAttribute("aria-pressed", b.dataset.cenario === id); }
        document.getElementById("mapa-aqui").textContent = "Você está em: " + c.nome + "."; document.dispatchEvent(new CustomEvent("jogo:mods"));   /* a lista de mods mostra em que sala cada um está */
    }
    const camera = (l, pit) => { JM.cam.p = [l[0], JM.cam.p[1], l[1]]; JM.cam.fixa = null; JM.cam.yaw = l[2] || 0; JM.cam.pit = pit || 0; };
    /* com amigos, cada um nasce num ponto do círculo, para ninguém ficar dentro do outro */
    function chegada(id) { const l = LISTA[id].chega.slice(); if (id === INICIO && JM.amigos && JM.amigos.ligado) { const a = Math.random() * 6.28; l[0] += Math.cos(a) * .5; l[1] += Math.sin(a) * .5; } return l; }
    /* o = { lugar: [x, z, rumo], refazer: true = constrói os móveis de novo } */
    function ir(id, o) {
        o = o || {}; const L = LUGARES[id]; if (L) { id = L.sala; o = Object.assign({ lugar: L.lugar, pit: L.pit }, o); } const c = LISTA[id]; if (!c) return;
        const troca = id !== JM.cenario || o.refazer; if (!troca && !o.lugar) return; if (JM.cavalos) JM.cavalos.largar(); const l = o.lugar || chegada(id), mudar = () => { if (o.refazer) desmontar(id); if (troca) aplicar(id); };
        if (JM.emVR && JM.loco) JM.loco.ir(l[0], l[1], l[2] || 0, troca ? mudar : undefined); else { mudar(); camera(l, o.lugar ? o.pit : c.pit); JM.fade = 0; clarear = .25; }
    }
    async function restaurar(id) {
        const c = LISTA[id]; if (!c) return; const n = JM.mods ? [...JM.mods.vivos.values()].filter(m => m.cen === id).length : 0;
        if (!await JM.tela.perguntar({ texto: "Voltar “" + c.nome + "” ao original?\n\n" + (n ? n + (n > 1 ? " mods ligados aqui serão desligados. " : " mod ligado aqui será desligado. ") : "") + "Móveis, luzes e telinha voltam ao lugar.\n\nNada do que você guardou é apagado.", ok: "Restaurar" })) return;
        if (JM.mods) JM.mods.pararDe(id); if (id === "salao") { JM.aula.parar(); JM.quadro.limpar(); JM.xadrez.arrumar(); JM.dama.arrumar(); JM.cinema.original(); JM.batalha.sair(); }
        JM.tela.lugarPadrao(); if (id === JM.cenario) ir(id, { refazer: true }); else { desmontar(id); preparar(id); } mostrarAlerta(c.nome + ": de volta ao original.");
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: REGISTRO                               */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    JM.cenario = INICIO;
    /* quase tudo se joga no salão: quem está lá fora é levado para dentro antes. Resolve quando a sala já trocou. */
    async function noSalao() { if (JM.cenario === INICIO) return; ir("circulo"); for (let i = 0; i < 60 && JM.cenario !== INICIO; i++) await new Promise(ok => setTimeout(ok, 30)); if (JM.emVR) await new Promise(ok => setTimeout(ok, 260)); }
    JM.cenarios = { LISTA, LUGARES, ir, noSalao, luzes: id => LISTA[id].luzes, restaurar, temQuadro: id => !!(LISTA[id || JM.cenario] || {}).quadro, nome: id => (LISTA[id] || {}).nome || "", descricao: () => LISTA[JM.cenario].nome + ", " + LISTA[JM.cenario].sobre, livre: () => LISTA[JM.cenario].livre };
    JM.registrar("cenarios", 86, async function () {
        for (const id in LISTA) { preparar(id); await new Promise(ok => setTimeout(ok, 0)); } aplicar(INICIO); camera(LISTA[INICIO].chega, LISTA[INICIO].pit);
        JM.ganchos.push(dt => { if (clarear > 0) { clarear -= dt; JM.fade = JM.emVR ? JM.fade : Math.min(1, 1 - Math.max(0, clarear) / .25); } });
        document.getElementById("tela").addEventListener("click", e => {
            const b = e.target.closest("[data-cenario],[data-restaurar]"); if (!b) return; if (b.dataset.restaurar) return void restaurar(b.dataset.restaurar === "aqui" ? JM.cenario : b.dataset.restaurar).catch(x => mostrarAlerta(x.message, "erro"));
            const id = b.dataset.cenario, aba = (LUGARES[id] || LISTA[id]).aba; ir(id === "salao" ? "circulo" : id); if (aba && JM.emVR) JM.tela.aba(aba); else { JM.tela.menu(false); JM.tela.esconder(true); }
        });
    });
})();
