/* =====================================================================
   salamagia — mod_27_menu.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Tela inicial, fora do VR (Jogar, Menu do jogo, Entrar em VR), as linhas de opção e os avisos curtos no alto da tela.
   O menu de verdade é a telinha (mod_11): o botão de pausa e a tecla Esc abrem JM.tela.sistema.
   As páginas Personagem e Opções da telinha são montadas aqui (pagina), iguais dentro e fora do VR; so: "vr" ou "fora" = linha que só vale num deles.
   Opção nova: regra e valor padrão no mod_26_opcoes.js, linha em PAGINAS aqui.
   Uso: JM.menu.abrir()  .fechar()  .aberto  .titulo  .atualizar()  .recado(texto, erro)
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M } = JM, { min, max, PI, qAxis, qMul, trs, X, Y } = M, gid = i => document.getElementById(i), O = JM.opcoes, menu = gid("menu");

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: OPÇÕES                                */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const PANOS = [0x2f6fb0, 0x24406e, 0xa82a30, 0x3c8a4a, 0x7a3c90, 0xd08a2a, 0xe6dfcf, 0x1d1b22], hex = c => "#" + c.toString(16).padStart(6, "0"), pc = v => v + "%", PAGINAS = {
        controles: ["Controles", [
            { k: "controle", so: "fora", t: "Andar com", op: [["alavanca", "Alavanca"], ["setas", "Setas"]] },
            { k: "sens", so: "fora", t: "Sensibilidade da câmera", passo: 5, mostra: pc }, { k: "inverter", so: "fora", t: "Inverter olhar para cima e para baixo" },
            { k: "canhoto", t: "Canhoto" }, { k: "tamanho", so: "fora", t: "Tamanho dos botões", passo: 5, mostra: pc }, { k: "opac", so: "fora", t: "Visibilidade dos botões", passo: 5, mostra: pc }, { k: "vibrar", t: "Vibrar" },
            { so: "fora", bt: "Mudar os botões de lugar", faz: () => JM.celular.personalizar(true) }]],
        camera: ["Câmera", [
            { k: "visao", so: "fora", t: "Visão", op: [[1, "Pelos olhos"], [2, "De costas"], [3, "De frente"]] }, { k: "fov", so: "fora", t: "Campo de visão", passo: 1, mostra: v => v + "°" }, { k: "balanco", so: "fora", t: "Balançar ao andar" }, { k: "conforto", so: "vr", t: "Escurecer as bordas ao cavalgar", dica: "Ajuda a não ficar tonto" }]],
        personagem: ["Personagem", [
            { k: "nome", t: "Apelido", dica: "Como os amigos vão ver você" }, { k: "altura", so: "fora", t: "Altura", passo: 1, mostra: v => (v / 100).toFixed(2).replace(".", ",") + " m" }, { k: "alturaVR", so: "vr", t: "Altura no VR", passo: 5, mostra: v => v ? (v > 0 ? "+" : "−") + Math.abs(v) + " cm" : "a sua de verdade" },
            { k: "chapeu", t: "Capuz", tons: PANOS }, { k: "pele", t: "Pele", tons: [0xf3d5b5, 0xe6bd94, 0xd9b48f, 0xc08a5c, 0x9a6a42, 0x74492b, 0x4f301d, 0x7fb069] }, { k: "camisa", t: "Camisa (parte de cima)", tons: PANOS }, { k: "baixo", t: "Parte de baixo", tons: PANOS }, { k: "rosto", t: "Rosto", op: [["nada", "Nada"], ["oculos", "Óculos"], ["visor", "Visor"], ["mascara", "Máscara"]] }, { k: "luz", t: "Luz dos detalhes", tons: [0x8fa0b4, 0x20c0f0, 0xff2aa0, 0x5aff9a, 0xffa030, 0xb060ff, 0xff4040, 0xffffff] }]],
        video: ["Vídeo", [
            { k: "qualidade", so: "fora", t: "Qualidade da imagem", op: [["baixa", "Leve"], ["media", "Média"], ["alta", "Alta"]] }, { k: "brilho", t: "Brilho do salão", passo: 5, mostra: pc }, { k: "cheia", so: "fora", t: "Tela cheia ao jogar" }, { k: "fps", so: "fora", t: "Mostrar quadros por segundo" }]]
    };
    const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }, botao = (t, fn, c) => { const b = el("button", c, t); b.type = "button"; b.onclick = fn; return b; };
    function linha(o, pre) {
        const d = el("div", "op"); if (o.bt) { d.append(botao(o.bt, o.faz, "bl")); return d; } const id = (typeof pre === "string" ? pre : "op-") + o.k, r = JM.opcaoRegra(o.k), n = el(o.op || o.tons ? "span" : "label", "op-t", o.t); n.id = id + "-t"; if (!o.op && !o.tons) n.htmlFor = id; d.append(n);
        if (o.op) { const g = el("div", "seg"); g.setAttribute("role", "group"); g.setAttribute("aria-labelledby", n.id); const ver = () => [...g.children].forEach((b, i) => b.setAttribute("aria-pressed", O[o.k] === o.op[i][0])); for (const [v, t] of o.op) g.append(botao(t, () => { JM.opcao(o.k, v); ver(); }, "bl")); ver(); d.append(g); }
        else if (o.tons) {   /* cores prontas e, no fim, a escolha livre */
            const g = el("div", "tons"), i = el("input"); g.setAttribute("role", "group"); g.setAttribute("aria-labelledby", n.id); const ver = () => { for (const b of g.querySelectorAll("button")) b.setAttribute("aria-pressed", +b.dataset.c === O[o.k]); i.value = hex(O[o.k]); };
            for (const c of o.tons) { const b = botao("", () => { JM.opcao(o.k, c); ver(); }); b.dataset.c = c; b.style.setProperty("--c", hex(c)); b.setAttribute("aria-label", "Cor " + hex(c)); g.append(b); } i.type = "color"; i.id = id; i.setAttribute("aria-label", o.t + ": outra cor"); i.oninput = () => { JM.opcao(o.k, parseInt(i.value.slice(1), 16)); ver(); }; const l = el("label", "outra", "Outra"); l.append(i); g.append(l); ver(); d.append(g);
        }
        else if (r.texto) { const i = el("input", "campo"); i.id = id; i.maxLength = r.texto; i.autocomplete = "off"; i.placeholder = o.dica; i.value = O[o.k]; i.oninput = () => JM.opcao(o.k, i.value.trim()); d.append(i); }
        else if (r.min !== undefined) { const v = el("output", "op-v", o.mostra(O[o.k])), i = el("input"); i.type = "range"; i.id = id; i.min = r.min; i.max = r.max; i.step = o.passo; i.value = O[o.k]; const enche = () => i.style.setProperty("--k", (O[o.k] - r.min) / (r.max - r.min) * 100 + "%"); enche(); i.oninput = () => { JM.opcao(o.k, +i.value); v.textContent = o.mostra(O[o.k]); i.setAttribute("aria-valuetext", v.textContent); enche(); }; const mexe = s => { i.value = O[o.k] + s * o.passo * (r.max - r.min > 60 * o.passo ? 5 : 1); i.dispatchEvent(new Event("input")); }, reg = el("div", "reg"), me = botao("−", () => mexe(-1), "bl"), ma = botao("+", () => mexe(1), "bl"); me.setAttribute("aria-label", o.t + ": menos"); ma.setAttribute("aria-label", o.t + ": mais"); reg.append(me, i, ma); d.append(v, reg); }
        else { const b = botao("", () => { JM.opcao(o.k, !O[o.k]); ver(); }, "bl liga"), ver = () => { b.textContent = O[o.k] ? "Ligado" : "Desligado"; b.setAttribute("aria-pressed", O[o.k]); }; b.id = id; b.setAttribute("aria-labelledby", n.id + " " + id); ver(); d.classList.add("lado"); d.append(b); }
        return d;
    }
    /* páginas da telinha: "personagem" e "opcoes" (controles, câmera e vídeo juntos) */
    const serve = l => !l.so || l.so === (JM.emVR ? "vr" : "fora");
    function pagina(n, cx) {
        cx.textContent = ""; if (n === "personagem") {
            const d = el("div", "duas"); d.append(botao("🪞 Ir para o espelho", () => { if (JM.emVR) JM.cenarios.ir("espelho"); else { JM.tela.esconder(true); JM.espelho.usar(); } }, "bl"), botao("🎲 Sortear", () => { JM.espelho.sortear(); pagina(n, cx); }, "bl")); cx.append(d);
        }
        for (const p of n === "personagem" ? ["personagem"] : ["controles", "camera", "video"]) {
            const ls = PAGINAS[p][1].filter(serve); if (!ls.length) continue; if (n !== "personagem") cx.append(el("p", "rot", PAGINAS[p][0])); cx.append(...ls.map(l => linha(l, "pg-"))); cx.append(botao("Voltar ao padrão", () => { JM.opcaoPadrao(ls.filter(l => l.k && l.k !== "nome").map(l => l.k).concat(p === "controles" && !JM.emVR ? ["lugares"] : [])); pagina(n, cx); }, "bl fraco"));
        }
    }
    /* as mesmas do Personagem, no painel do espelho (mod_40) */
    function aparencia(cx) { cx.textContent = ""; cx.append(...PAGINAS.personagem[1].filter(l => l.k !== "nome" && serve(l)).sort((a, b) => (a.k === "altura") - (b.k === "altura")).map(l => linha(l, "apa-"))); }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: ABRIR, FECHAR E NAVEGAR                */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let aberto = true, titulo = true, eraVR = false;
    const toque = matchMedia("(any-pointer: coarse)"), naTelinha = () => !gid("tela").classList.contains("mini");
    /* body.jogando = botões do jogo na tela; body.toque = tela de toque */
    function atualizar() {
        const jogando = !JM.emVR && !aberto && !naTelinha(); document.body.classList.toggle("jogando", jogando); document.body.classList.toggle("toque", toque.matches); menu.hidden = !aberto || !!JM.emVR; menu.classList.toggle("titulo", titulo);
        if (jogando) titulo = false; gid("mn-jogar").textContent = titulo ? "Jogar" : "Continuar"; { const j = titulo ? null : jogoAtual(), b = gid("mn-mini"); b.hidden = !j; if (j) b.textContent = "Sair " + j.nome; gid("mn-fim").textContent = titulo ? "Sair do jogo" : "Voltar à tela inicial"; } if (JM.celular) JM.celular.ver();
    }
    function abrir() { if (JM.emVR) return; aberto = true; atualizar(); gid("mn-jogar").focus({ preventScroll: true }); }
    function fechar() { aberto = titulo = false; if (document.activeElement) document.activeElement.blur(); atualizar(); }
    function jogar() {
        const primeira = titulo; titulo = false; JM.ia.som(); fechar();
        if (O.cheia && toque.matches && !JM.oculos && !document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen({ navigationUI: "hide" }).catch(() => { });
        if (primeira) recado(toque.matches ? (O.controle === "setas" ? "Ande pelas setas" : "Ande pela alavanca") + " e arraste o dedo para olhar." : "W A S D anda, o mouse arrastado olha, Espaço pula, E usa, M fala com a Flora quando ela está perto, Esc abre o menu.");
    }
    /* o minijogo em que a pessoa está: { nome, amigo, sair, proprio: tem o próprio botão Sair na tela }. Jogo novo: acrescentar aqui */
    function jogoAtual() {
        if (JM.batalha.lutando) return { nome: "da luta", amigo: JM.batalha.comAmigos, sair: JM.batalha.sair }; if (JM.boliche.jogando) return { nome: "do boliche", amigo: JM.boliche.comAmigos, sair: JM.boliche.sair, proprio: true }; if (JM.sinuca.jogando) return { nome: "da sinuca", amigo: !!JM.sinuca.rival, sair: JM.sinuca.sair, proprio: true };
        if (JM.campo.lutando) return { nome: "da luta", amigo: false, sair: JM.campo.fugir };
        if (JM.corrida.jogando) return { nome: "da corrida", amigo: JM.corrida.comAmigos, sair: () => JM.corrida.sair("Você saiu da corrida.") };
        if (JM.arena.lutando || JM.arena.rival) return { nome: "do duelo", amigo: !!JM.arena.rival, sair: JM.arena.parar };
        if (JM.basquete.jogando) return { nome: "do basquete", amigo: JM.basquete.comAmigos, sair: JM.basquete.sair, proprio: true };
        if (JM.neon.jogando) return { nome: "do ritmo", amigo: JM.neon.comAmigos, sair: JM.neon.sair, proprio: true }; if (JM.espelho.aberto) return { nome: "do espelho", amigo: false, sair: JM.espelho.sair, proprio: true };
        if (JM.xadrez.sentado) return { nome: "do xadrez", amigo: !!JM.xadrez.rival, sair: JM.xadrez.sair }; if (JM.dama.sentado) return { nome: "da dama", amigo: !!JM.dama.rival, sair: JM.dama.sair };
        return null;
    }
    async function sairDoJogo() { const j = jogoAtual(); if (!j) return false; if (j.amigo && !await JM.tela.perguntar({ texto: "Sair " + j.nome + "?\n\nA partida com o seu amigo acaba para você.", ok: "Sair" })) return false; const k = jogoAtual(); if (k && k.nome === j.nome) k.sair(); atualizar(); return true; }
    /* no jogo: volta para a tela inicial (sai do minijogo, da sala e do filme); na tela inicial: fecha o jogo */
    async function encerrar() {
        if (titulo) { if (document.fullscreenElement) await document.exitFullscreen().catch(() => { }); window.close(); setTimeout(() => { JM.tela.perguntar({ texto: "O navegador não deixa o jogo se fechar sozinho.\n\nUse o botão de início do celular, ou feche a aba.", ok: "Entendi" }); }, 400); return; }
        const amigos = JM.amigos.ligado; if (!await JM.tela.perguntar({ texto: "Voltar para a tela inicial?" + (amigos ? "\n\nVocê também sai da sala com os amigos." : ""), ok: "Voltar" })) return; const j = jogoAtual(); if (j) j.sair(); if (amigos) JM.amigos.sair(); if (JM.cinema.aberto) JM.cinema.fechar(); JM.aula.parar(); JM.cenarios.ir("salao"); JM.cenarios.ir("circulo"); if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); titulo = true; abrir("inicio");
    }
    /* abre uma tela do jogo por cima; ao fechar, volta para este menu */
    function ir(n) { aberto = false; JM.tela.sistema(n, true); atualizar(); }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: AVISOS, CÂMERA DO MENU E CORPO DO JOGADOR */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let some = 0; function recado(t, erro) { const m = gid("msg"); m.textContent = t || ""; m.classList.toggle("erro", !!erro); m.classList.remove("foi"); clearTimeout(some); if (t && !erro) some = setTimeout(() => m.classList.add("foi"), 6000); }
    JM.aviso = t => recado(t); JM.erro = t => { console.error(t); recado("⚠️ " + t, true); };
    let corpo = [], boneco = [], refaz = false, girou = 0, fim = 0, conta = 0, antes = 0, mostrou = "";
    /* vista especial do menu: na tela inicial a câmera gira devagar pelo salão; em Personagem, mostra o jogador de frente. null = a vista normal */
    function vista(t) {
        if (!JM.emVR && naTelinha() && JM.tela.atual === "personagem") return { visao: 3, desvio: innerWidth > innerHeight ? [.55, 0] : [0, .5] };   /* mostra o jogador de frente; desvio: o centro da imagem vai para a parte livre da tela */
        if (!aberto || !titulo) return null;
        const g = matchMedia("(prefers-reduced-motion: reduce)").matches ? .9 : .9 + t * .035; return { p: [-.4, 2.1, -.6], q: qMul(qAxis(Y, g), qAxis(X, -.04)) };
    }
    function animar(dt) {
        if (!!JM.emVR !== eraVR) {   /* entrou no VR: some o menu e vale a telinha flutuante; saiu: volta para a pausa, ou fica no painel se ele estava aberto */
            eraVR = !!JM.emVR; if (eraVR) { titulo = false; aberto = false; JM.cam.fixa = null; JM.preso = false; JM.tela.paraVR(); } else if (JM.tela.deVR(), !naTelinha()) aberto = true; atualizar();
        }
        /* troca de cor ou acessório: refaz o corpo aqui, e não com requestAnimationFrame, que no VR do Quest fica parado */
        if (refaz) { refaz = false; JM.amigos.corpo().forEach((m, i) => { JM.soltarMalha(corpo[i].mesh); corpo[i].mesh = boneco[i].mesh = m; }); }
        /* no VR, um boneco pequeno ao lado da telinha mostra como a pessoa está ficando */
        const mostra = !!JM.emVR && naTelinha() && JM.tela.atual === "personagem"; for (const it of boneco) it.oculto = !mostra; if (mostra) { girou += dt; const l = JM.tela.lugar, q = qMul(l.q, qAxis(Y, PI + .55 * Math.sin(girou * .7))), b = trs(M.add(l.pos, M.qRot(l.q, [-l.W / 2 - .17, -l.H / 2 + .02, .03])), q, [.33, .33, .33]); boneco[0].M = M.mm(b, trs([0, 1.53, -.06])); boneco[1].M = boneco[2].M = b; }
        const v = JM.vista, fora = !JM.emVR && v && v.fora; for (const it of corpo) it.oculto = !fora || !!(JM.modelos && JM.modelos.eu); if (fora && corpo.length) { const p = JM.cam.p, pe = JM.cam.y + (JM.sela ? JM.cavalos.SELA : 0), q = qMul(qAxis(Y, JM.cam.yaw), qAxis(X, JM.cam.pit)), tr = M.add(p, M.qRot(q, [0, 0, .06])); corpo[0].M = trs(tr, q); corpo[2].M = corpo[1].M = trs([p[0], pe, p[2]], qAxis(Y, JM.cam.yaw), [1, max(.45, p[1] - pe - .13) / 1.4, 1]); }
        const ja = performance.now(); conta++; if (ja - antes > 700) { const n = Math.round(conta * 1000 / (ja - antes)); antes = ja; conta = 0; const x = O.fps && !JM.emVR ? n + " fps" : ""; if (x !== mostrou) gid("fps").textContent = mostrou = x; }
    }

    JM.menu = { pagina, aparencia, get corpo() { return corpo; }, jogoAtual, sairDoJogo, encerrar, abrir, fechar, atualizar, recado, vista, jogar, ir, get aberto() { return aberto; }, get titulo() { return titulo; } };
    JM.registrar("menu", 95, async function () {
        
        gid("mn-jogar").onclick = jogar; gid("mn-mini").onclick = async () => { if (await sairDoJogo()) fechar(); }; gid("bt-sair").onclick = () => sairDoJogo(); gid("mn-fim").onclick = () => encerrar(); gid("mn-sis").onclick = () => ir(); gid("hud-menu").onclick = () => JM.tela.sistema();
        corpo = JM.amigos.corpo().map(m => JM.adicionar(m, null, { nome: "jogador", oculto: true })); boneco = corpo.map(it => JM.adicionar(it.mesh, null, { nome: "boneco", oculto: true })); document.addEventListener("jogo:opcao", e => { if (["chapeu", "pele", "camisa", "baixo", "luz", "rosto"].includes(e.detail)) refaz = true; });
        /* o que os módulos avisam na telinha também aparece aqui quando ela está fechada */
        const alerta = window.mostrarAlerta; window.mostrarAlerta = function (t, tipo) { alerta(t, tipo); if (t && !JM.emVR && !naTelinha()) recado(t, false); };
        new MutationObserver(atualizar).observe(gid("tela"), { attributes: true, attributeFilter: ["class"] }); toque.addEventListener("change", atualizar); JM.ganchos.push(animar);
        addEventListener("keydown", e => { if (JM.emVR || e.repeat || e.key !== "Escape" || !gid("tela-modal").hidden) return; if (naTelinha()) JM.tela.fechar(); else if (JM.celular.arrumando) JM.celular.personalizar(false); else if (!aberto) JM.tela.sistema(); else if (!titulo) fechar(); });
        const nome = () => { gid("am-nome").value = O.nome; }; if (O.nome) nome(); document.addEventListener("jogo:opcao", e => { if (e.detail === "nome" && gid("am-nome").value !== O.nome) nome(); });
        atualizar(); if (JM.amigos && JM.amigos.convidado && JM.amigos.convidado()) ir("amigos");   /* abriu pelo link do convite */
    });
})();
