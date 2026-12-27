/* =====================================================================
   salamagia — mod_11_tela.js
   A telinha flutuante, com a mesma navegação do index do Caixa: barra embaixo (Config, Chat, Fontes e o menu ☰).
   Config, Chat e Fontes são as telas do mod_03_agente.js, sem modificar nada dele: é ele mesmo que põe os três botões
   na barra. No menu ☰ ficam os cenários (mod_18), os mods personalizados (mod_17), o backup, bloquear e esconder.
   - É o MENU PRINCIPAL do jogo, igual dentro e fora do VR: tudo o que existe no salão também se faz por aqui (os móveis e botões são só outro jeito de chegar).
     Barra embaixo sempre com Config, Chat, Fontes e ☰; o que se escolhe no ☰ ocupa o lugar do chat. Pede a senha ao abrir; "Entrar sem senha" libera só os jogos.
   - Fora do VR ela é uma janela da página (#tela), aberta pelo botão de pausa (JM.tela.sistema).
   - No VR a página não aparece. Então este módulo DESENHA a mesma janela num quadro flutuante, a cada mudança, e
     devolve para ela os toques: indicador na tela, ou apontar e fazer a pinça / apertar o gatilho.
     Segurar e arrastar = rolar. Pegar a alça dourada (embaixo) ou a moldura e arrastar = mover a telinha. Campo de texto = abre o teclado. Lista, confirmação e link = janela própria.
   Uso: JM.tela.aba("chat" | "config" | "fontes" | "aula" | "xadrez" | "cinema")   JM.tela.perguntar({texto, tipo, valor, itens}) -> Promise
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, T } = JM, { min, max, abs, add, sub, mul, dot, len, norm, clamp, qAxis, qMul, qInv, qRot, qLerp, trs, Y, X, Q0 } = M;
    const gid = i => document.getElementById(i), tela = gid("tela"), CLICAVEL = "button,a[href],input,select,textarea,label,summary,audio,[data-clique]";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: LOGIN E ABAS                          */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let novo = false, atual = "login", configPronta = false;
    /* telas de jogo: não precisam de senha e, fora do VR, abrem com a cara do menu */
    const DE_JOGO = { inicio: "Início", personagem: "Personagem", opcoes: "Opções do jogo", amigos: "Jogar com amigos", mapa: "Mapa", xadrez: "Xadrez", dama: "Dama", desafio: "Desafio da Flora", arena: "Duelo de feitiços", armas: "Inventário", cinema: "Cinema", aula: "Aula com a Flora", ritmo: "Ritmo Mágico", lugar: "Jogo" }, NOMES = Object.assign({ login: "Entrar", chat: "Chat", config: "Configurações", fontes: "Fontes e Skills", projetos: "Meus projetos", backup: "Backup" }, DE_JOGO);
    let semSenha = false, depois = null;   /* semSenha = a pessoa preferiu só jogar; depois = página que se abre ao entrar */
    const trancada = () => !JM.banco.aberto && !semSenha;
    const PAGINAS = ["login", "inicio", "personagem", "opcoes", "aula", "xadrez", "dama", "cinema", "desafio", "arena", "armas", "mapa", "amigos", "ritmo", "lugar", "projetos", "backup", "config"], doAgente = n => n === "config" || n === "fontes";
    /* deixa visível só a página pedida (Config e Fontes moram na mesma, a do mod_03) */
    function pagina(n) { atual = n; const p = doAgente(n) ? "config" : n; for (const k of PAGINAS) gid("tela-" + k).hidden = k !== p; }
    function menu(abrir) { gid("tela-menu").hidden = gid("tela-menu-fundo").hidden = !abrir; if (abrir) document.dispatchEvent(new CustomEvent("jogo:menu")); }
    function aba(nome) {
        if (!JM.banco.aberto && !DE_JOGO[nome]) nome = "login"; else if (!NOMES[nome]) nome = "chat";
        fecharTeclado(); menu(false); if (nome === "personagem" || nome === "opcoes") JM.menu.pagina(nome, gid(nome + "-linhas")); if (nome === "armas") JM.armas.listar(); if (nome === "cinema") gid("cine-login").hidden = JM.banco.aberto; tela.classList.toggle("meia", nome === "personagem"); gid("tela-nome").textContent = NOMES[nome]; for (const b of gid("tela-menu").querySelectorAll("[data-aba]")) b.classList.toggle("ativo", b.dataset.aba === nome);
        abaAtual = doAgente(nome) ? "agente" : nome; const ir = window.agenteIr;
        if ((nome === "chat" || doAgente(nome)) && typeof ir !== "function") { pagina("config"); gid("palco").textContent = "⚠️ O arquivo mod_03_agente.js não foi carregado."; return; }
        if (nome !== atual) gid("tela-config").scrollTop = 0; pagina(nome); if (nome === "cinema" && JM.cinema) JM.cinema.listar(); if (nome === "projetos" && JM.projetos) JM.projetos.abrir(); if (nome === "chat" || doAgente(nome)) ir(nome); else if (typeof window.agenteAoTrocarAba === "function") window.agenteAoTrocarAba();
    }
    /* o mod_03 chama mostrarAba("agente") quando a tela dele ainda não foi desenhada */
    function mostrar(nome) {
        if (nome !== "agente") return aba(nome); abaAtual = "agente"; if (!doAgente(atual)) pagina("config"); if (configPronta) return; configPronta = true;
        const p = gid("palco"); p.textContent = "Abrindo…"; Promise.resolve().then(() => ERP_MODULOS.agente.desenhar(p)).catch(e => { configPronta = false; console.error(e); p.textContent = "⚠️ " + e.message; });
    }
    function modoLogin(n) {
        novo = n; gid("login-t").textContent = n ? "Crie a senha do jogo" : "Entrar na sala";
        gid("login-info").textContent = n ? "Primeiro acesso. A senha protege as suas conexões de IA neste aparelho (mínimo de 8 caracteres). Não há como recuperá-la." : "Digite a senha do jogo.";
        gid("senha2").hidden = !n; gid("senha").value = gid("senha2").value = ""; gid("senha").autocomplete = n ? "new-password" : "current-password"; gid("login-ok").textContent = n ? "Criar senha e entrar" : "Entrar"; gid("login-esq").hidden = n; gid("login-erro").textContent = "";
    }
    async function enviarLogin(e) {
        e.preventDefault(); const s = gid("senha").value, erro = gid("login-erro"), b = gid("login-ok"); if (b.disabled) return;
        if (novo && s !== gid("senha2").value) { erro.textContent = "As senhas não conferem."; return; }
        b.disabled = true; erro.textContent = "Abrindo…";
        try { await (novo ? JM.banco.criar(s) : JM.banco.entrar(s)); modoLogin(false); const hub = await regLer(11); const d = depois; depois = null; aba(d || (hub && hub.conexoes && hub.conexoes.length ? "chat" : "config")); } catch (x) { erro.textContent = x.message || "Não deu certo."; }
        b.disabled = false;
    }
    async function esqueci() {
        if (!await perguntar({ texto: "Sem a senha, a única saída é apagar os dados do jogo neste aparelho (conexões de IA e configuração) e começar de novo.\nO Caixa e a Escola não são afetados.\n\nApagar agora?", ok: "Apagar tudo" })) return;
        await JM.banco.apagarTudo(); modoLogin(true);
    }
    const esconder = v => { fecharTeclado(); if (v && !JM.emVR && !tela.classList.contains("mini")) retrato(); tela.classList.toggle("mini", v); if (v) voltarAoMenu = false; if (v && !JM.emVR && JM.menu && JM.menu.aberto) JM.menu.fechar(); };   /* um jogo aceito com o menu aberto (xadrez, duelo) também fecha o menu */
    /* ---- fora do VR: quem abre a telinha é o painel da parede (mod_28) ou o menu do jogo (mod_27) ---- */
    let voltarAoMenu = false;
    function jogo(n, menuDepois) { voltarAoMenu = !!menuDepois; aba(n); esconder(false); }
    function painel() { voltarAoMenu = false; if (atual === "login" || DE_JOGO[atual] || !JM.banco.aberto) aba("chat"); esconder(false); }
    function fechar() { const v = voltarAoMenu; voltarAoMenu = false; menu(false); esconder(true); if (v) JM.menu.abrir("inicio"); }
    /* a telinha como menu: pede a senha se ainda não entrou; no meio de um jogo vai ao Início, onde está o Sair. n = página pedida */
    function escolher(n) { if (n) return aba(n); if (JM.menu.jogoAtual()) return aba("inicio"); if (trancada()) { depois = "inicio"; return aba("login"); } if (atual === "login") aba("inicio"); }
    function sistema(n, menuDepois) { voltarAoMenu = !!menuDepois; escolher(n); esconder(false); }
    /* pede a senha e depois abre a página n */
    function entrar(n) { depois = n; aba("login"); }
    function paraVR() { tela.classList.remove("pergunta"); voltarAoMenu = false; if (trancada()) escolher(); else if (DE_JOGO[atual] || atual === "login") aba("inicio"); esconder(false); }
    function deVR() { if (DE_JOGO[atual] || atual === "login") esconder(true); }
    /* pinta a tela aberta na textura, para o painel da parede mostrar a última coisa que a pessoa viu */
    let fotografada = false;
    function retrato() { if (!tex || !JM.banco.aberto || DE_JOGO[atual] || atual === "login") return; const c = tela.className; tela.className = "emvr"; try { desenhar(); compor(); fotografada = true; } catch (e) { console.warn(e); } tela.className = c; }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: JANELA DE PERGUNTA, CONFIRMAÇÃO E LINK */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* tipo: nada = confirmar (true/false); "texto" = escrever (texto/null); "lista" = escolher um dos itens (índice/null) */
    let fecharModal = null;
    function perguntar(o) {
        if (fecharModal) fecharModal(null); fecharTeclado(); if (JM.emVR && ehMini()) alternar(); tela.classList.add("pergunta");   /* a pergunta precisa aparecer, mesmo com a telinha fechada */
        return new Promise(ok => {
            const cx = gid("tela-modal"), cp = gid("modal-campo"), li = gid("modal-lista"); gid("modal-texto").textContent = o.texto; cp.hidden = o.tipo !== "texto"; cp.type = o.senha ? "password" : "text"; cp.value = o.valor || ""; li.hidden = o.tipo !== "lista"; li.textContent = "";
            gid("modal-ok").hidden = o.tipo === "lista"; gid("modal-ok").textContent = o.ok || "OK";
            (o.itens || []).forEach((t, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; if (i === o.valor) b.className = "on"; b.onclick = () => fecharModal(i); li.appendChild(b); });
            fecharModal = v => { fecharModal = null; cx.hidden = true; tela.classList.remove("pergunta"); fecharTeclado(); ok(v); };
            gid("modal-ok").onclick = () => fecharModal(o.tipo === "texto" ? cp.value : true); gid("modal-nao").onclick = () => fecharModal(o.tipo ? null : false);
            cx.hidden = false; const on = li.querySelector(".on"); if (on) on.scrollIntoView({ block: "center" });
            if (o.tipo === "texto") { if (JM.emVR) abrirTeclado(cp); else cp.focus(); }
        });
    }
    /* No VR o navegador não mostra confirm() e prompt(). O primeiro toque responde "não" e abre a nossa janela;
       se a pessoa confirmar, o mesmo botão é tocado de novo, já com a resposta. */
    let ultimo = null, resposta = null, natConfirm = window.confirm.bind(window), natPrompt = window.prompt.bind(window), natAlert = window.alert.bind(window);
    function noVR(o, vazio) {
        if (resposta) { const r = resposta.v; resposta = null; return r; }
        const el = ultimo;
        perguntar(o).then(v => { if (v === null || v === false || !el || !el.isConnected) return; const r = resposta = { v }; el.click(); setTimeout(() => { if (resposta === r) resposta = null; }, 2000); });
        return vazio;
    }
    window.confirm = t => JM.emVR ? noVR({ texto: String(t) }, false) : natConfirm(t);
    window.prompt = (t, v) => JM.emVR ? noVR({ texto: String(t), tipo: "texto", valor: v }, null) : natPrompt(t, v);
    window.alert = t => JM.emVR ? mostrarAlerta(String(t), "erro") : natAlert(t);
    async function abrirLink(url, motivo) {
        if (!await perguntar({ texto: (motivo ? motivo + "\n\n" : "") + "Este endereço abre fora do VR:\n" + url + "\n\nSair do VR e abrir?", ok: "Sair e abrir" })) return;
        const w = window.open(url, "_blank"); if (w) w.opener = null; if (JM.emVR) gid("vr").click();
        /* se o navegador não deixar abrir sozinho, o link fica esperando na telinha */
        mostrarAlerta(""); const a = document.createElement("a"), al = gid("tela-alerta"); a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = "Abrir " + url; al.appendChild(a); clearTimeout(mostrarAlerta.t); mostrarAlerta.t = setTimeout(() => { al.hidden = true; }, 60000);
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: TECLADO DO VR                         */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let campo = null, folha = 0, maiusc = false, deixaFoco = false;
    const FOLHAS = [["1234567890", "qwertyuiop", "asdfghjklç", "zxcvbnm,.?-_"], ["1234567890", "@#$%&*()-_", "+=/\\|<>[]{", "}:;!\"'~^`."], ["áàâãéêíóô", "õúüñºª°§€£", "“”‘’«»…–—•", "¿¡×÷±²³¹½¼"]];
    const digitavel = el => el && (el.tagName === "TEXTAREA" || el.tagName === "INPUT" && !/^(checkbox|radio|button|submit|file|range|color|hidden)$/.test(el.type)) && !el.disabled && !el.readOnly;
    function montarTeclado() {
        const cx = gid("tela-teclado"); cx.textContent = "";
        const linha = l => { const d = document.createElement("div"); for (const [id, t, c] of l) { const b = document.createElement("button"); b.type = "button"; b.dataset.tecla = id; b.textContent = t; if (c) b.className = c; d.appendChild(b); } cx.appendChild(d); };
        FOLHAS[folha].forEach((r, i) => linha([...r].map(k => { k = maiusc ? k.toUpperCase() : k; return ["=" + k, k]; }).concat(i === 3 ? [["apaga", "⌫", "g"]] : [])));
        const sis = JM.sessao && JM.sessao.isSystemKeyboardSupported;
        linha([["maiusc", maiusc ? "abc" : "ABC", "g"], ["folha", ["@#1", "áéí", "abc"][folha], "g"], ["= ", "espaço", "e"], ["colar", "Colar", "g"]].concat(sis ? [["sistema", "Teclado Quest", "g"]] : [], campo && campo.tagName === "TEXTAREA" ? [["linha", "↵", "g"]] : [], [["limpar", "Limpar", "g"], ["pronto", campo && (campo.form || campo.id === "ia-chat-input") ? "Enviar" : "Pronto", "g ok"]]));
    }
    function abrirTeclado(el) {
        if (el.readOnly) return; if (campo) campo.classList.remove("digitando"); campo = el; folha = 0; maiusc = false;
        el.classList.add("digitando"); montarTeclado(); gid("tela-teclado").hidden = false; tela.classList.add("teclando"); el.scrollIntoView({ block: "center" });
    }
    function fecharTeclado() { if (!campo) return; const c = campo; campo = null; c.classList.remove("digitando"); c.dispatchEvent(new Event("change", { bubbles: true })); if (document.activeElement === c) c.blur(); gid("tela-teclado").hidden = true; tela.classList.remove("teclando"); }
    function escrever(v) { const m = campo.maxLength; campo.value = m > 0 ? v.slice(0, m) : v; campo.dispatchEvent(new Event("input", { bubbles: true })); mudou(); }
    async function tecla(id) {
        const c = campo; if (!c) return;
        if (id[0] === "=") escrever(c.value + id.slice(1));
        else if (id === "apaga") escrever([...c.value].slice(0, -1).join(""));
        else if (id === "limpar") escrever("");
        else if (id === "maiusc") { maiusc = !maiusc; montarTeclado(); }
        else if (id === "folha") { folha = (folha + 1) % 3; montarTeclado(); }
        else if (id === "sistema") { deixaFoco = true; c.focus(); deixaFoco = false; }
        else if (id === "colar") { try { const t = await navigator.clipboard.readText(); if (campo === c) escrever(c.value + (c.tagName === "TEXTAREA" ? t : t.trim())); } catch (e) { mostrarAlerta("O navegador não deixou colar dentro do VR. Saia do VR e cole o texto na telinha da página.", "erro"); } }
        else if (id === "pronto") { const f = c.form; fecharTeclado(); if (f) f.requestSubmit(); else if (c.id === "modal-campo") gid("modal-ok").click(); else if (c.id === "ia-chat-input" && c.value.trim()) gid("ia-chat-enviar").click(); }
        else if (id === "linha") escrever(c.value + "\n");
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: DESENHO DA JANELA NO QUADRO DO VR      */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* Percorre os elementos visíveis de #tela e pinta fundo, borda, texto e campos nas mesmas posições. */
    const PW = 620, PH = 660, ESC = 2, W = .58, H = W * PH / PW;
    let cnv = null, limpo = null, cx = null, tex = null, alvos = [], ox = 0, oy = 0, refaz = true, repinta = true, espera = 0;
    const mudou = () => { refaz = true; };
    const vazia = c => c === "transparent" || /, 0\)$/.test(c) && c.startsWith("rgba"), px = v => parseFloat(v) || 0;
    const corte = (a, b) => [max(a[0], b[0]), max(a[1], b[1]), min(a[2], b[2]), min(a[3], b[3])];
    const fonte = cs => cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
    function caixa(cs, x, y, w, h) {
        const r = min(px(cs.borderTopLeftRadius), w / 2, h / 2), b = ["Top", "Right", "Bottom", "Left"].map(l => cs["border" + l + "Style"] === "none" ? 0 : px(cs["border" + l + "Width"]));
        if (!vazia(cs.backgroundColor)) { cx.fillStyle = cs.backgroundColor; cx.beginPath(); cx.roundRect(x, y, w, h, r); cx.fill(); }
        if (b.every(v => v && v === b[0])) { cx.strokeStyle = cs.borderTopColor; cx.lineWidth = b[0]; cx.setLineDash(cs.borderTopStyle === "dashed" ? [5, 4] : []); cx.beginPath(); cx.roundRect(x + b[0] / 2, y + b[0] / 2, w - b[0], h - b[0], max(0, r - b[0] / 2)); cx.stroke(); cx.setLineDash([]); }
        else { if (b[0]) { cx.fillStyle = cs.borderTopColor; cx.fillRect(x, y, w, b[0]); } if (b[1]) { cx.fillStyle = cs.borderRightColor; cx.fillRect(x + w - b[1], y, b[1], h); } if (b[2]) { cx.fillStyle = cs.borderBottomColor; cx.fillRect(x, y + h - b[2], w, b[2]); } if (b[3]) { cx.fillStyle = cs.borderLeftColor; cx.fillRect(x, y, b[3], h); } }
        if (cs.outlineStyle === "solid" && px(cs.outlineWidth)) { const o = px(cs.outlineWidth); cx.strokeStyle = cs.outlineColor; cx.lineWidth = o; cx.beginPath(); cx.roundRect(x - o / 2, y - o / 2, w + o, h + o, r); cx.stroke(); }
    }
    const faixaTxt = document.createRange();
    function textoEm(no, cs, clip) {
        const s = no.data; if (!/\S/.test(s)) return; faixaTxt.selectNodeContents(no); const g = faixaTxt.getBoundingClientRect(); if (!g.width || g.bottom - oy < clip[1] || g.top - oy > clip[3]) return;
        cx.font = fonte(cs); cx.fillStyle = cs.color; cx.textBaseline = "middle"; cx.textAlign = "left"; const sub1 = cs.textDecorationLine.includes("underline"), cx1 = cs.textTransform === "uppercase";
        const pinta = (a, b) => { faixaTxt.setStart(no, a); faixaTxt.setEnd(no, b); const rs = faixaTxt.getClientRects(); if (!rs.length) return; if (rs.length > 1 && b - a > 1) { const l = [...s.slice(a, b)]; let i = a; for (const c of l) { pinta(i, i += c.length); } return; } const r = rs[0], y = r.top - oy; if (y > clip[3] || y + r.height < clip[1]) return; const t = s.slice(a, b); cx.fillText(cx1 ? t.toUpperCase() : t, r.left - ox, y + r.height / 2 + 1); if (sub1) cx.fillRect(r.left - ox, y + r.height * .86, r.width, 1); };
        for (const m of s.matchAll(/\S+/g)) pinta(m.index, m.index + m[0].length);
    }
    /* quebra o texto do campo em linhas; guarda o resultado, porque uma Fonte pode ter milhares de linhas */
    const quebras = new WeakMap(), larguras = new Map();
    function linhas(el, t, larg, f) {
        const g = quebras.get(el); if (g && g.t === t && g.larg === larg && g.f === f) return g.ls;
        let L = larguras.get(f); if (!L) larguras.set(f, L = new Map()); const w = c => { let n = L.get(c); if (n === undefined) L.set(c, n = cx.measureText(c).width); return n; };
        const ls = []; for (const p of t.split("\n")) { let l = "", n = 0; for (const c of p) { const d = w(c); if (n + d > larg && l) { const k = l.lastIndexOf(" "); if (k > 0) { ls.push(l.slice(0, k)); l = l.slice(k + 1); n = 0; for (const x of l) n += w(x); } else { ls.push(l); l = ""; n = 0; } } l += c; n += d; } ls.push(l); }
        quebras.set(el, { t, larg, f, ls }); return ls;
    }
    function campoEm(el, cs, x, y, w, h) {
        if (el.type === "checkbox" || el.type === "radio") { cx.fillStyle = el.checked ? "#1d4ed8" : "#fff"; cx.strokeStyle = el.checked ? "#1d4ed8" : "#6b7280"; cx.lineWidth = 1.5; cx.beginPath(); cx.roundRect(x, y, w, h, el.type === "radio" ? w / 2 : 3); cx.fill(); cx.stroke(); if (el.checked) { cx.strokeStyle = "#fff"; cx.lineWidth = 2.2; cx.beginPath(); cx.moveTo(x + w * .22, y + h * .52); cx.lineTo(x + w * .42, y + h * .72); cx.lineTo(x + w * .78, y + h * .28); cx.stroke(); } return; }
        if (el.type === "range") { const k = (el.value - el.min) / (el.max - el.min || 1), m = y + h / 2; cx.fillStyle = "#c7d2fe"; cx.beginPath(); cx.roundRect(x + 8, m - 3, w - 16, 6, 3); cx.fill(); cx.fillStyle = "#4338ca"; cx.beginPath(); cx.roundRect(x + 8, m - 3, (w - 16) * k, 6, 3); cx.fill(); cx.beginPath(); cx.arc(x + 8 + (w - 16) * k, m, 9, 0, 7); cx.fill(); return; }
        const lista = el.tagName === "SELECT", dig = el === campo, val = lista ? (el.selectedOptions[0] ? el.selectedOptions[0].textContent : "") : el.type === "password" ? "•".repeat(el.value.length) : el.value, dica = !val && !dig && el.placeholder;
        const pl = max(6, px(cs.paddingLeft)), larg = w - pl * 2 - (lista ? 18 : 0); cx.save(); cx.beginPath(); cx.rect(x + 2, y + 2, w - 4, h - 4); cx.clip();
        cx.font = fonte(cs); cx.textBaseline = "middle"; cx.textAlign = "left"; cx.fillStyle = cs.color; if (dica) cx.globalAlpha *= .65; const t = dica || val, lh = px(cs.lineHeight) || px(cs.fontSize) * 1.35;
        if (el.tagName === "TEXTAREA") {
            /* quem digita vê o fim do texto; quem lê vê desde o começo e rola com o dedo ou com ▲ ▼ */
            const ls = linhas(el, t, larg, cx.font), cabe = max(1, Math.floor((h - 10) / lh)), curso = el.scrollHeight - el.clientHeight, k = !dig && curso > 2 ? clamp(el.scrollTop / curso, 0, 1) : 0, ini = dig ? max(0, ls.length - cabe) : Math.round(k * max(0, ls.length - cabe)), v = ls.slice(ini, ini + cabe);
            v.forEach((l, i) => cx.fillText(l, x + pl, y + 5 + lh * (i + .5))); if (dig) cx.fillRect(x + pl + 1 + cx.measureText(v[v.length - 1] || "").width, y + 7 + lh * (v.length - 1), 2, lh - 4);
            if (!dig && ls.length > cabe) { const b = max(24, h * cabe / ls.length); cx.fillStyle = "rgba(201,162,74,.95)"; cx.beginPath(); cx.roundRect(x + w - 9, y + (h - b) * k, 6, b, 3); cx.fill(); }
        } else { const tw = cx.measureText(t).width, x0 = x + pl - (dig ? max(0, tw + 4 - larg) : 0); cx.fillText(t, x0, y + h / 2 + 1); if (dig) cx.fillRect(x0 + tw + 1, y + h / 2 - lh * .4, 2, lh * .8); }
        cx.restore(); if (lista) { cx.fillStyle = cs.color; cx.beginPath(); cx.moveTo(x + w - 18, y + h / 2 - 3); cx.lineTo(x + w - 8, y + h / 2 - 3); cx.lineTo(x + w - 13, y + h / 2 + 4); cx.fill(); }
    }
    function pintar(el, clip) {
        const cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0") return;
        const r = el.getBoundingClientRect(), x = r.left - ox, y = r.top - oy, w = r.width, h = r.height; if (h && w && (y > clip[3] || y + h < clip[1])) return;
        const op = +cs.opacity; if (op < 1) { cx.save(); cx.globalAlpha *= op; }
        if (w && h) { if (cs.display !== "inline" || !vazia(cs.backgroundColor)) caixa(cs, x, y, w, h); if (el !== tela) { const c = corte(clip, [x, y, x + w, y + h]); if (c[2] > c[0] && c[3] > c[1]) alvos.push([el, c]); } }
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) campoEm(el, cs, x, y, w, h);
        else if (el.tagName === "IMG") { if (el.complete && el.naturalWidth && /^(data|blob):/.test(el.src)) cx.drawImage(el, x, y, w, h); }
        else if (el.tagName === "AUDIO") { cx.fillStyle = "#e0e7ff"; cx.beginPath(); cx.roundRect(x, y, w, h, 10); cx.fill(); cx.fillStyle = "#1e1b4b"; cx.font = "700 15px sans-serif"; cx.textAlign = "left"; cx.textBaseline = "middle"; cx.fillText(el.paused ? "▶ Ouvir áudio" : "⏸ Pausar áudio", x + 12, y + h / 2 + 1); }
        else {
            const corta = cs.overflowY !== "visible" || cs.overflowX !== "visible"; let c = clip; if (corta) { c = corte(clip, [x, y, x + w, y + h]); cx.save(); cx.beginPath(); cx.rect(c[0], c[1], max(0, c[2] - c[0]), max(0, c[3] - c[1])); cx.clip(); }
            if (cs.display === "list-item" && cs.listStyleType !== "none" && el.tagName === "LI") { cx.font = fonte(cs); cx.fillStyle = cs.color; cx.textAlign = "right"; cx.textBaseline = "top"; cx.fillText(cs.listStyleType === "decimal" ? [...el.parentNode.children].indexOf(el) + 1 + "." : "•", x - 6, y + 2); }
            const soltos = [];
            for (const f of el.childNodes) {
                if (f.nodeType === 3) textoEm(f, cs, c);
                else if (f.nodeType === 1 && !/^(OPTION|SCRIPT|STYLE|IFRAME)$/.test(f.tagName)) { if (el.tagName === "DETAILS" && !el.open && f.tagName !== "SUMMARY") continue; const p = getComputedStyle(f).position; if (p === "absolute" || p === "fixed") soltos.push(f); else pintar(f, c); }
            }
            soltos.sort((a, b) => (+getComputedStyle(a).zIndex || 0) - (+getComputedStyle(b).zIndex || 0)).forEach(f => pintar(f, c));
            if (corta) { cx.restore(); if (rolavel(el)) { const k = h / el.scrollHeight; cx.fillStyle = "rgba(201,162,74,.85)"; cx.beginPath(); cx.roundRect(x + w - 8, y + el.scrollTop * k, 6, max(24, h * k), 3); cx.fill(); } }
        }
        if (op < 1) cx.restore();
    }
    const rolavel = el => el.scrollHeight > el.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(el).overflowY);
    function desenhar() {
        const o = tela.getBoundingClientRect(); ox = o.left; oy = o.top; alvos = []; cx = limpo.getContext("2d"); cx.setTransform(ESC, 0, 0, ESC, 0, 0); cx.globalAlpha = 1; cx.fillStyle = "#14251f"; cx.fillRect(0, 0, PW, PH); pintar(tela, [0, 0, PW, PH]);
    }
    /* cópia limpa + contorno no botão apontado */
    function compor() {
        const g = cnv.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(limpo, 0, 0); g.setTransform(ESC, 0, 0, ESC, 0, 0);
        for (const el of sobre) { const a = alvos.find(v => v[0] === el); if (!a) continue; const c = a[1]; g.lineWidth = 3.5; g.strokeStyle = el === apertado ? "#fff" : "#f5b52a"; g.beginPath(); g.roundRect(c[0] + 1, c[1] + 1, c[2] - c[0] - 2, c[3] - c[1] - 2, 7); g.stroke(); }
        tex.atualizar();
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: TOQUES DO VR (apontar, apertar, arrastar) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let sobre = [], apertado = null, pos = [0, -9, 0], q = Q0, alvoP = null, alvoQ = Q0, anc = null, costas = 0, alca = null, item = null, moldura = null, estava = false, rolou = 0;
    const local = p => qRot(qInv(q), sub(p, pos)), ehMini = () => tela.classList.contains("mini"), paraPx = (x, y) => [(x / W + .5) * PW, (.5 - y / H) * PH];
    function em(x, y) { for (let i = alvos.length - 1; i >= 0; i--) { const c = alvos[i][1]; if (x >= c[0] && x <= c[2] && y >= c[1] && y <= c[3]) return alvos[i][0]; } return null; }
    const botao = el => { const b = el && el.closest(CLICAVEL + ",[data-rk-alt]"); return b && tela.contains(b) && !b.disabled ? b : null; };
    function clique() { const a = JM.ia.som(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.frequency.value = 620; g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.0001, t + .07); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .08); }
    function acionar(el, x) {
        const b = botao(el); if (!b) return; clique(); mudou();
        if (b.dataset.tecla) return tecla(b.dataset.tecla);
        if (digitavel(b)) return abrirTeclado(b);
        if (b.type === "range") { const a = alvos.find(v => v[0] === b); if (!a || x === undefined) return; const k = clamp((x - a[1][0] - 8) / (a[1][2] - a[1][0] - 16), 0, 1); b.value = Math.round(+b.min + k * (b.max - b.min)); b.dispatchEvent(new Event("input", { bubbles: true })); b.dispatchEvent(new Event("change", { bubbles: true })); return; }
        if (b.tagName === "AUDIO") { if (b.paused) b.play().catch(() => { }); else b.pause(); b.onplay = b.onpause = b.onended = mudou; return; }
        const link = b.closest("a[href]"); if (link) { if (/^https?:/.test(link.href) && !link.getAttribute("href").startsWith("#")) abrirLink(link.href); return; }
        if (b.tagName === "SELECT") { const ops = [...b.options]; perguntar({ texto: b.title || "Escolha uma opção", tipo: "lista", itens: ops.map(o => o.textContent), valor: b.selectedIndex }).then(i => { if (i === null || i === b.selectedIndex) return; b.selectedIndex = i; b.dispatchEvent(new Event("input", { bubbles: true })); b.dispatchEvent(new Event("change", { bubbles: true })); mudou(); }); return; }
        if (campo && !gid("tela-teclado").contains(b)) fecharTeclado();
        if (!b.closest("#tela-modal")) ultimo = b; b.click();
    }
    function rolar(el, dy) { for (let e = el; e && e !== tela.parentNode; e = e.parentElement) if (rolavel(e)) { const a = e.scrollTop; e.scrollTop += dy; if (e.scrollTop !== a) { mudou(); return; } } }
    function apertarEm(h) { const p = h.ponto; if (!p) return; const el = em(...p), b = botao(el); if (b && b.dataset.tecla) return acionar(b); h.arr = { el, y: p[1], x: p[0], y0: p[1], andou: false }; apertado = b; repinta = true; }
    function soltar(h) { const a = h.arr; if (!a) return; h.arr = null; apertado = null; repinta = true; if (!a.andou) acionar(a.el, a.x); }
    function mirar(h, p) {
        h.ponto = p; const a = h.arr;
        if (a) { if (!a.andou && abs(p[1] - a.y0) > 16) a.andou = true; if (a.andou) { rolar(a.el, a.y - p[1]); } a.y = p[1]; h.painel = null; return; }
        h.painel = botao(em(...p));
    }
    JM.painelVR = {
        /* chamado pelo mod_08 a cada quadro, para cada mão; devolve o comprimento do raio, se estiver apontando */
        apontar(h) {
            h.painel = h.alca = null; if (sumida() || h.palma && !h.arr && !h.leva) { h.arm = false; h.ponto = null; return null; } if (levando && levando.h === h) { h.alca = true; return levando.mao ? null : arrastar(); }
            if (!item || !anc || h.fech > 0 && !h.arr && !(h.pin < .03)) { h.arm = false; h.ponto = null; return null; }
            if (!h.arr && !h.toque && !h.peca) { const a = naAlca(h); if (a) { h.alca = a; h.ponto = null; h.arm = false; return a.t || null; } }
            if (h.dedo && h.ponta || h.toque) {
                const l = local(h.dedo || [0, -9, 0]);
                if (abs(l[0]) < W / 2 + .02 && abs(l[1]) < H / 2 + .02 && abs(l[2]) < .1) {
                    h.pertoP = true; mirar(h, paraPx(l[0], l[1]));
                    if (h.toque) { if (l[2] > .014) { h.toque = false; soltar(h); } } else if (l[2] > .02) h.arm = true; else if (h.arm && l[2] < .006) { h.arm = false; apertarEm(h); h.toque = !!h.arr; }
                    return null;
                }
                if (h.toque) { h.toque = false; h.arr = null; apertado = null; repinta = true; }
            }
            h.arm = false; h.pertoP = false;
            const o = local(h.rp), d = qRot(qInv(q), h.rd); if (d[2] > -.05 || o[2] < 0) { h.ponto = null; return null; } const t = -o[2] / d[2], x = o[0] + d[0] * t, y = o[1] + d[1] * t;
            if (t > 2.5 || !h.arr && (abs(x) > W / 2 || abs(y) > H / 2)) { h.ponto = null; return null; }
            mirar(h, paraPx(x, y)); if (ehMini() && !h.painel && !h.arr) { h.ponto = null; return null; } return t;
        },
        /* começou a pinça ou o gatilho em cima da alça ou da moldura: leva a telinha */
        agarrar(h) {
            if (h.leva) return true; const a = h.alca; if (!a) return false; clique(); if (levando) levando.h.leva = false; h.leva = true;
            levando = a.mao ? { h, mao: true, d: sub(pos, a.mao) } : { h, t0: a.t, r0: max(.12, len(sub(h.rp, JM.cabeca.p))), d: sub(pos, add(h.rp, mul(h.rd, a.t))) }; return true;
        },
        /* pinça ou gatilho: apertou / soltou */
        apertar(h) { if (h.ponto && !h.pertoP) apertarEm(h); },
        soltar(h) { if (levando && levando.h === h) return largar(); if (!h.toque) soltar(h); }
    };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: LUGAR DO QUADRO FLUTUANTE NA SALA      */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* Fica à direita e um pouco abaixo dos olhos (a professora está à esquerda) e acompanha o jogador. */
    const LUGAR = { giro: -.62, longe: .62, baixo: -.2 }, NA_MESA = -1.2;   /* à mesa de xadrez ela vai mais para o lado, para não tapar o tabuleiro */
    let giroT = LUGAR.giro;
    /* ---- mover a telinha, como as janelas do Quest ----
       Depois de movida ela não segue mais a cabeça: fica onde foi deixada e só acompanha o teleporte e o giro.
       meu = lugar em relação ao chão do jogador (JM.rig). guardado = [direita, altura, frente] a partir da cabeça, para a próxima entrada no VR. */
    const CHAVE = "salamagia_telinha", ALCA = [.12, .042];   /* meia largura da alça e distância dela até a borda */
    let levando = null, meu = null, guardado = null;
    try { const g = JSON.parse(localStorage.getItem(CHAVE)); if (Array.isArray(g) && g.length === 3 && g.every(Number.isFinite)) guardado = g; } catch (e) { }
    const giroRig = () => qAxis(Y, JM.rig.yaw), paraRig = p => qRot(qInv(giroRig()), sub(p, JM.rig.p)), doRig = p => add(JM.rig.p, qRot(giroRig(), p)), ladoDe = f => [-f[2], 0, f[0]];
    const alcaY = () => (ehMini() ? (.5 - 506 / PH) * H : -H / 2 - .014) - ALCA[1];   /* 506 = base do botão "Abrir telinha" (tela.css) */
    const virada = (p, c) => { const n = norm(sub(c, p)); return qMul(qAxis(Y, Math.atan2(n[0], n[2])), qAxis(X, -Math.asin(clamp(n[1], -1, 1)))); };
    const dedos = h => h.dedo && h.pol ? mul(add(h.dedo, h.pol), .5) : h.dedo ? null : h.p;
    /* o ponto (no plano da telinha) está na alça ou na moldura? f = folga */
    const pega = (x, y, f) => abs(x) < ALCA[0] + f && abs(y - alcaY()) < .02 + f || !ehMini() && abs(x) < W / 2 + .03 + f && abs(y) < H / 2 + .03 + f && (abs(x) > W / 2 + .004 || abs(y) > H / 2 + .004);
    /* { mao: ponto } = os dedos estão nela, quase fechando a pinça; { t } = o raio aponta para ela */
    function naAlca(h) {
        const m = dedos(h); if (m && (!h.dedo || h.pin < .04)) { const l = local(m); if (abs(l[2]) < .06 && pega(l[0], l[1], .015)) return { mao: m }; }
        if (h.dedo && h.ponta) { const l = local(h.dedo); if (abs(l[0]) < W / 2 + .02 && abs(l[1]) < H / 2 + .02 && abs(l[2]) < .1) return null; }   /* o dedo vai tocar na tela */
        const o = local(h.rp), d = qRot(qInv(q), h.rd); if (d[2] > -.05 || o[2] < 0) return null; const t = -o[2] / d[2]; return t < 2.5 && pega(o[0] + d[0] * t, o[1] + d[1] * t, .008) ? { t } : null;
    }
    /* leva a telinha com a mão; devolve o comprimento do raio. Esticar ou recolher o braço afasta ou aproxima. */
    function arrastar() {
        const { h, mao, d, t0, r0 } = levando, c = JM.cabeca.p; let t = null, p;
        if (mao) { const m = dedos(h); if (!m) return null; p = add(m, d); }
        else { const k = clamp(len(sub(h.rp, c)) / r0, .4, 2.2); t = clamp(t0 * k * k, .15, 2.4); p = add(add(h.rp, mul(h.rd, t)), d); }
        const v = sub(p, c), l = len(v) || 1; p = add(c, mul(v, clamp(l, .3, 2) / l)); p[1] = clamp(p[1], .3, 2.6); alvoP = p; alvoQ = virada(p, c); return t;
    }
    function largar() {
        levando.h.leva = false; levando = null; fixar(alvoP, alvoQ);
    }
    /* deixa a telinha parada neste lugar e lembra dele para a próxima entrada no VR */
    function fixar(p, g) {
        const c = JM.cabeca, v = sub(p, c.p); meu = { p: paraRig(p), q: qMul(qInv(giroRig()), g) };
        guardado = [dot(v, ladoDe(c.fh)), v[1], dot(v, c.fh)]; try { localStorage.setItem(CHAVE, JSON.stringify(guardado)); } catch (e) { }
    }
    const esquecer = () => { if (levando) levando.h.leva = false; levando = meu = anc = null; };
    /* escondida, a telinha some de vez. Quem abre: o gesto do menu (mod_08), o botão B ou Y do controle ou o botão fixo de um jogo (mod_37). */
    const sumida = () => ehMini();
    /* gesto do menu: abre logo acima da mão (m = ponto da pinça), virada para o rosto, ou esconde. Sem a mão, abre no último lugar. */
    function alternar(m) { if (!JM.emVR) return; const abrir = ehMini(); if (abrir) { escolher(); esquecer(); if (m) naMao(m); } esconder(!abrir); mudou(); }   /* no meio de um jogo ela abre no Início, onde está o Sair */
    /* aberta por um botão fixo: na frente da pessoa, ao alcance da mão */
    function naFrente() { if (!JM.emVR || !JM.cabeca) return; const c = JM.cabeca; esquecer(); naMao(add(c.p, [c.fh[0] * .5, -.5, c.fh[2] * .5])); esconder(false); mudou(); }
    function naMao(m) {
        const c = JM.cabeca, v = [m[0] - c.p[0], 0, m[2] - c.p[2]], l = len(v), f = l > .05 ? mul(v, 1 / l) : c.fh, longe = clamp(l + .05, .48, .7);   /* um pouco atrás da mão, para a mão não ficar tapada */
        const p = [c.p[0] + f[0] * longe, clamp(m[1] + H / 2 + .13, .5, c.p[1] - .05), c.p[2] + f[2] * longe]; fixar(p, virada(p, c.p));
    }
    function lugarPadrao() { esquecer(); guardado = null; try { localStorage.removeItem(CHAVE); } catch (e) { } }
    /* enquanto não foi movida: acompanha a cabeça */
    function seguir(dt, c) {
        const para = norm([pos[0] - c.p[0], 0, pos[2] - c.p[2]]); costas = dot(para, c.fh) < -.2 ? costas + dt : 0;
        const gq = JM.xadrez && JM.xadrez.alunoNaMesa || JM.dama && JM.dama.alunoNaMesa ? NA_MESA : LUGAR.giro; if (gq !== giroT) { giroT = gq; if (anc) anc.p = [0, -9, 0]; }
        if (!anc || len(sub(c.p, anc.p)) > .5 || abs(JM.rig.yaw - anc.yaw) > .01 || costas > 1.2) {
            const primeira = !anc; anc = { p: c.p, yaw: JM.rig.yaw }; costas = 0; alvoP = add(c.p, add(mul(qRot(qAxis(Y, giroT), c.fh), LUGAR.longe), [0, LUGAR.baixo, 0])); const n = norm(sub(c.p, alvoP)); alvoQ = qMul(qAxis(Y, Math.atan2(n[0], n[2])), qAxis(X, -Math.asin(clamp(n[1], -1, 1)))); if (primeira) { pos = alvoP; q = alvoQ; }
        }
    }
    /* o jogador passou por uma porta: a telinha vai junto, no mesmo lugar em relação a ele */
    function cruzou(P, V, g) { const Q = qAxis(Y, g); pos = P(pos); q = qMul(Q, q); if (alvoP) alvoP = P(alvoP); alvoQ = qMul(Q, alvoQ); if (anc) anc = { p: P(anc.p), yaw: anc.yaw + g }; if (levando) levando.d = V(levando.d); }
    function flutuar(dt) {
        if (!item) return; const v = !!(JM.emVR && JM.cabeca);
        if (!!JM.emVR !== estava) { estava = !!JM.emVR; tela.classList.toggle("emvr", estava); if (!estava) { fecharTeclado(); esquecer(); } mudou(); }
        const m = ehMini(); item.oculto = moldura.oculto = !v || m; alca.oculto = !v || sumida(); if (!v) return;
        const c = JM.cabeca, maos = JM.maos ? [...JM.maos.values()] : []; let k = 1 - Math.exp(-dt * 12);
        if (levando && !maos.includes(levando.h)) largar();   /* a mão sumiu da vista: a telinha fica onde está */
        if (levando) { arrastar(); k = 1 - Math.exp(-dt * 28); }
        else if (guardado) {
            if (!meu) { const p = add(c.p, add(add(mul(ladoDe(c.fh), guardado[0]), [0, guardado[1], 0]), mul(c.fh, guardado[2]))); meu = { p: paraRig(p), q: qMul(qInv(giroRig()), virada(p, c.p)) }; }
            alvoP = doRig(meu.p); alvoQ = qMul(giroRig(), meu.q); if (!anc || anc.yaw !== JM.rig.yaw || len(sub(anc.p, JM.rig.p)) > 1e-5) k = 1;   /* andou, girou ou teleportou: vai junto na hora */
            anc = { p: JM.rig.p.slice(), yaw: JM.rig.yaw };
        } else seguir(dt, c);
        pos = pos.map((x, i) => x + (alvoP[i] - x) * k); q = qLerp(q, alvoQ, k); item.M = moldura.M = trs(pos, q);
        alca.M = trs(add(pos, qRot(q, [0, alcaY(), 0])), q); alca.hi = levando ? 1.2 : maos.some(h => h.alca) ? .6 : 0;
        const s = []; for (const h of maos) if (h.painel) s.push(h.painel); if (s.length !== sobre.length || s.some((e, i) => e !== sobre[i])) { sobre = s; repinta = true; }
        const st = gid("tela-config").scrollTop + (gid("ia-chat-mensagens") ? gid("ia-chat-mensagens").scrollTop : 0) * 1e4; if (st !== rolou) { rolou = st; mudou(); }   /* no VR a página não avisa quando rola */
        espera -= dt; if (refaz && espera <= 0 && !m) { refaz = false; espera = .07; repinta = true; try { desenhar(); } catch (e) { limpo.width = limpo.width; refaz = true; throw e; } }   /* escondida não se redesenha; com erro, tenta de novo */
        if (repinta) { repinta = false; compor(); }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 7: LIGAÇÃO COM A PÁGINA                   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    JM.tela = { aba, menu, jogo, sistema, entrar, painel, fechar, paraVR, deVR, get tex() { return tex; }, get fotografada() { return fotografada; }, lugarPadrao, mostrar, esconder, alternar, naFrente, abrirLink, perguntar, mudou, get atual() { return atual; }, /* para os testes */ get canvas() { return cnv; }, get lugar() { return { pos, q, W, H, PW, PH, alcaY: alcaY(), movida: !!guardado }; } };
    JM.registrar("tela", 55, async function () {
        cnv = document.createElement("canvas"); limpo = document.createElement("canvas"); cnv.width = limpo.width = PW * ESC; cnv.height = limpo.height = PH * ESC; tex = JM.canvasTex(cnv);
        moldura = JM.adicionar(JM.mesh(b => { b.mat(0x4a2c18, .6, 0, T.madeira); const e = .014; b.box(0, H / 2 + e / 2, -.004, W + e * 2, e, .02, .004).box(0, -H / 2 - e / 2, -.004, W + e * 2, e, .02, .004); for (const s of [-1, 1]) b.box(s * (W / 2 + e / 2), 0, -.004, e, H, .02, .004); b.box(0, 0, -.01, W, H, .008, .002); }), null, { nome: "telinha", oculto: true });
        const folhaDe = (u0, v0, u1, v1) => { const xx = u => (u - .5) * W, yy = v => (.5 - v) * H; return JM.adicionar(JM.mesh(b => { b.mat(0xffffff, 1, 0, T.cinema); b.poly([[xx(u0), yy(v1), 0], [xx(u1), yy(v1), 0], [xx(u1), yy(v0), 0], [xx(u0), yy(v0), 0]], M.Z, [[u0, v1], [u1, v1], [u1, v0], [u0, v0]]); }), null, { nome: "telinha", oculto: true, tex }); };
        item = folhaDe(0, 0, 1, 1);
        alca = JM.adicionar(JM.mesh(b => { b.mat(0xf5c518, .5, 0, 0, .35).cyl([-ALCA[0], 0, 0], [ALCA[0], 0, 0], .0075, .0075, 14); for (const l of [-1, 1]) b.ball([l * ALCA[0], 0, 0], .0075, 10); }), null, { nome: "telinha", oculto: true });
        gid("tela-lugar-padrao").onclick = () => { menu(false); lugarPadrao(); };
        JM.ganchos.push(flutuar); JM.castelo.aoCruzar.push(cruzou);
        /* qualquer mudança na janela pede um desenho novo */
        /* rolagem animada não anda no VR (a página fica parada): lá ela é imediata */
        const rolarAte = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function (o) { return rolarAte.call(this, JM.emVR && o && o.behavior ? Object.assign({}, o, { behavior: "auto" }) : o); };
        new MutationObserver(() => { mudou(); JM.aula.olharChat(); }).observe(tela, { subtree: true, childList: true, attributes: true, characterData: true }); for (const e of ["input", "change", "scroll", "toggle"]) tela.addEventListener(e, mudou, true);
        /* o chat e as janelas que o mod_03_agente abre por cima da página entram na telinha */
        new MutationObserver(l => { for (const m of l) for (const n of m.addedNodes) if (n.id === "chat-flut-painel") { gid("tela-corpo").appendChild(n); const l = gid("ia-chat-mensagens"); l.scrollTop = l.scrollHeight; } else if (n.nodeName === "DIV" && n.style.position === "fixed") tela.appendChild(n); }).observe(document.body, { childList: true });
        tela.addEventListener("click", e => {
            const b = e.target.closest("[data-barra],[data-aba],[data-rolar],[data-clique]"); if (!b) return;
            if (b.dataset.barra) aba(b.dataset.barra); else if (b.dataset.aba) aba(b.dataset.aba); else if (b.dataset.clique === "alternarMenu") menu(gid("tela-menu").hidden);
            else if (b.dataset.rolar) { const cxs = ["modal-lista", "tela-menu", "ia-chat-mensagens"].map(gid).concat([...document.querySelectorAll("#tela .tela-pag")]).filter(x => x && x.offsetParent && rolavel(x)); if (cxs[0]) { cxs[0].scrollTop += b.dataset.rolar * 260; mudou(); } }
        });
        /* no VR: escolher arquivo ou câmera não abre, e pôr o cursor num campo chamaria o teclado do Quest por cima do nosso */
        tela.addEventListener("click", e => { if (JM.emVR && e.target.type === "file") { e.preventDefault(); mostrarAlerta("Para anexar foto ou arquivo, saia do VR. O anexo fica no chat quando você voltar.", "erro"); } }, true);
        const focar = HTMLElement.prototype.focus; HTMLElement.prototype.focus = function (o) { if (JM.emVR && !deixaFoco && tela.contains(this)) return; return focar.call(this, o); };
        gid("login-pular").onclick = () => { semSenha = true; const d = depois; depois = null; aba(DE_JOGO[d] ? d : "inicio"); }; gid("cine-entrar").onclick = () => entrar("cinema"); gid("menu-vr").onclick = () => { const b = gid("vr"); if (!b.hidden && !b.disabled) { esconder(true); return b.click(); } esconder(true); JM.menu.abrir("inicio"); }; gid("menu-titulo").onclick = () => JM.menu.encerrar();
        gid("menu-falar").onclick = () => { aba("aula"); JM.aula.falar(); };
        gid("tela-sair-vr").onclick = () => { menu(false); if (JM.sessao) JM.sessao.end(); };
        gid("tela-esconder").onclick = () => { menu(false); esconder(true); }; gid("tela-x").onclick = fechar;
        gid("tela-sair").onclick = () => { JM.aula.parar(); JM.banco.sair(); semSenha = false; depois = "inicio"; gid("palco").textContent = ""; configPronta = false; modoLogin(false); aba("login"); };
        /* backup local: menu ☰ > Backup */
        const diz = t => { gid("bkp-estado").textContent = t; };
        gid("bkp-salvar").onclick = async () => {
            const b = gid("bkp-salvar"); b.disabled = true;
            try {
                if (JM.emVR) { if (!await perguntar({ texto: "Para salvar o arquivo é preciso sair do VR.\n\nSair e salvar agora?", ok: "Sair e salvar" })) return; await JM.sessao.end(); }
                diz("Preparando…"); const t = await JM.banco.salvarBackup(gid("bkp-chaves").checked), n = nomeVersao("salamagia_backup", "json"); baixar(n, t); diz("Salvo na pasta Download: " + n + " (" + max(1, Math.round(t.length / 1024)) + " KB). Para abrir, use a sua senha do jogo de hoje.");
            } catch (e) { diz("⚠️ O backup não foi salvo: " + e.message); } finally { b.disabled = false; }
        };
        gid("bkp-arquivo").onchange = async e => {
            const f = e.target.files[0]; e.target.value = ""; if (!f) return; diz("Abrindo " + f.name + "…");
            try { const ok = await JM.banco.abrirBackup(await f.text(), () => perguntar({ tipo: "texto", senha: true, texto: "Este backup foi feito com outra senha ou em outro aparelho.\n\nDigite a senha que o jogo tinha quando ele foi salvo:", ok: "Abrir" })); diz(ok ? "Backup restaurado: " + f.name + ". O que já estava aqui foi mantido." : "Nada foi restaurado."); }
            catch (x) { diz("⚠️ " + x.message); }
        };
        gid("f-login").onsubmit = enviarLogin; gid("login-esq").onclick = () => esqueci().catch(e => { gid("login-erro").textContent = e.message; });
        gid("login-ok").disabled = true; aba("login");
        try { if (!temCripto()) throw new Error("O jogo precisa ser aberto por um endereço https."); await JM.banco.abrir(); modoLogin(await JM.banco.novo()); gid("login-ok").disabled = false; }
        catch (e) { gid("login-t").textContent = "Não foi possível abrir"; gid("login-erro").textContent = e.message; }
    });
})();
