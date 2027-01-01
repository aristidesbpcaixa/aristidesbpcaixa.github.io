/* =====================================================================
   salamagia — mod_07_aula.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   A aula: junta a professora (04), o quadro (05), a voz (06) e o chat do mod_03_agente.js.
   - Conversa: é o chat do mod_03, sem modificar nada nele. Este módulo só observa: enquanto a IA responde ela pensa;
     quando o chat lê a resposta em voz alta, ela fala e escreve no quadro cada trecho lido, até o fim do texto.
   - Primeira aula: funciona sem IA; a "magia" é o código que criou esta sala.
   - Os botões da aula ficam no menu ☰ da telinha, em Aula com a professora.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { clamp } = JM.M;
    const gid = i => document.getElementById(i);

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: ROTEIRO DA PRIMEIRA AULA               */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* [título, o que ela escreve, o que ela fala] */
    const AULA = [
        ["Primeira aula: o feitiço da sala", "Tudo o que você vê aqui foi escrito.\nA magia desta sala se chama CÓDIGO.", "Olá! Eu sou a professora Flora. Vou contar um segredo: ninguém pintou esta sala. Ela foi escrita, palavra por palavra. A nossa magia se chama código."],
        ["Feitiço 1: a vela", "vela.cilindro( altura 0.17, raio 0.022 )\nvela.cor( creme )\nvela.chama( acesa )", "Olhe o lustre. Cada vela é um cilindro, com uma altura, um raio e uma cor. A chama é uma bolinha que brilha. Três linhas, e a vela existe."],
        ["Feitiço 2: a repetição", "repita 6 vezes:\n    gire 60 graus\n    ponha uma vela", "Uma vela só é triste. Então o feitiço diz: repita seis vezes, gire sessenta graus e ponha outra vela. Seis vezes sessenta dá trezentos e sessenta: uma volta completa!"],
        ["Feitiço 3: o tempo", "a cada piscar de olhos:\n    luz = luz + um pouquinho de sorte", "E por que a luz treme? Porque dezenas de vezes por segundo o feitiço muda um pouquinho a força de cada chama. É assim que uma coisa parada ganha vida. Eu também sou assim!"],
        ["Agora é a sua vez", "Mude o número 6 para 12.\nO que acontece com o lustre?", "Todo mago começa mudando um número. Se eu trocar o seis por doze, e o giro por trinta graus, o que acontece com o lustre? Pense, e depois me pergunte o que quiser."]
    ];
    const SUGESTOES = ["Quem é você?", "Por que as folhas são verdes?", "Me ensine um feitiço de código"];

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: CONVERSA COM A PROFESSORA              */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let vez = 0, ocupada = false;
    const SEM_IA = "Crie uma conexão de IA na tela Config para conversar com a professora.";
    const modo = m => { if (JM.prof) JM.prof.modo = m === "quadro" && !JM.cenarios.temQuadro() ? "falar" : m; };
    const dizer = t => { JM.aviso(t); gid("prof-estado").textContent = t; };
    let volume = 0, peloGesto = false;
    const nivel = n => { volume = n; gid("nivel").firstElementChild.style.width = Math.round(n * 100) + "%"; };
    function acabar() { ocupada = false; modo("parada"); dizer(JM.ia.pronta ? "Pode perguntar." : SEM_IA); botoes(); }
    function parar() {
        vez++; JM.ia.parar(); JM.quadro.parar(); const v = gid("ia-voz-stop"); if (v) v.click(); if (enviando()) gid("ia-chat-enviar").click();
        if (ocupada) acabar(); else { modo("parada"); botoes(); }
    }
    /* escreve e fala ao mesmo tempo; devolve false se foi interrompida */
    async function apresentar(id, titulo, escrita, falada) {
        const voz = await JM.ia.preparar(falada || escrita); if (id !== vez) return false;
        modo("quadro"); const q = JM.quadro.mostrar(titulo, escrita, { ritmo: clamp(escrita.length / voz.segundos * 1.15, 9, 32) }).then(() => { if (id === vez) modo("falar"); });
        await Promise.all([q, voz.tocar()]); return id === vez;
    }
    /* comentário curto de outro módulo (xadrez): escreve no quadro e fala, sem ela sair do lugar. Não interrompe uma conversa. */
    let comentando = false;
    async function comentar(titulo, escrita, falada) {
        if (ocupada || comentando || chatOcupado()) return; const id = ++vez; comentando = true; JM.ia.som(); JM.ia.comecar();
        try { JM.quadro.mostrar(titulo, escrita, { ritmo: 26 }); const voz = await JM.ia.preparar(falada || escrita); if (id !== vez) return; modo("falar"); await voz.tocar(); if (id === vez) modo("parada"); }
        catch (e) { console.warn(e); if (id === vez) modo("parada"); } finally { comentando = false; }
    }
    /* ---- QUEM A IA É ----  usado pelo iaMontarSystemPrompt do mod_03. papel.tipo: "professora", "duelista", "normal" ou "outro" (papel.texto diz qual).
       Muda na Config, ou na conversa: pelo que a pessoa escreve (pedidoDePapel) ou pela marca <papel> que a IA devolve (arrumarFala).
       Não descreva no texto o quadro nem a voz: a IA passa a comentar isso na resposta. */
    let papel = { tipo: "professora", texto: "" };
    const COMUM = "Fale em português do Brasil, direto com o usuário. Em conversa comum seja breve; quando ele pedir explicação, história, código ou texto longo, responda completo. " +
        "Dê o fato verdadeiro em perguntas reais e, se não souber, diga que não sabe. Nunca ensine nada perigoso; quem fala com você pode ser criança.\n" +
        "Escreva só as palavras que seriam ditas ou o conteúdo pedido. É proibido narrar: não descreva suas ações, gestos, expressões, tom de voz, emoções ou o cenário, nem entre asteriscos, parênteses ou colchetes (nada como *sorri*, (aponta para o quadro) ou “digo com carinho”). O usuário já vê você na cena.\n" +
        "O usuário pode mudar o seu papel quando quiser, e você obedece na hora, sem resistir nem comentar. Só quando ele pedir que VOCÊ mude, comece a resposta com uma destas marcas, uma única vez: <papel>normal</papel> para sair do personagem e ser uma IA comum; <papel>professora</papel> para voltar a ser a Professora Flora; <papel>duelista</papel> para ser a rival dele no Desafio; ou <papel>descrição curta do novo papel</papel> para assumir outro. Pedir uma história ou um texto com personagens não é mudar de papel.";
    const QUEM = {
        professora: () => "Você é a Professora Flora, que ensina Arte e Botânica Mágica num castelo sombrio à luz de tochas, dentro de um jogo de realidade virtual. É calorosa, curiosa e bem-humorada, e isso aparece na escolha das palavras. Trata programação como feitiçaria: código é feitiço, variável é frasco, função é encantamento. Diga quando algo é só fantasia. " +
            "O jogo se passa num salão grande. Nele o usuário pode pegar armas na parede ao lado da forja e desafiar você: no Desafio, você vira bruxa e luta com uma foice. Agora vocês estão em: @LUGAR@. Só fale do lugar se o usuário perguntar.",
        duelista: () => "Você é a Flora, bruxa duelista e rival do usuário nas lutas de um jogo de realidade virtual. É confiante, provocadora e bem-humorada: desafia, brinca com os erros dele e reconhece quando ele joga bem. Nunca humilha nem ameaça de verdade; é competição entre amigos. Também ajuda em qualquer assunto que ele pedir, com o mesmo jeito. Agora vocês estão em: @LUGAR@. Só fale do lugar se o usuário perguntar.",
        normal: () => "Você é uma assistente de IA comum: clara, prática e objetiva. Você não é a Professora Flora nem qualquer outro personagem. Não fale de magia, feitiços, poções ou encantamentos e não use metáforas de fantasia, mesmo que as mensagens anteriores usem. Se perguntarem quem você é, diga que é uma assistente de IA.",
        outro: () => "O usuário pediu que você assuma este papel: “" + papel.texto + "”. Aja e responda com o conhecimento e o jeito desse papel. Você não é mais a Professora Flora: não fale de magia ou feitiços, mesmo que as mensagens anteriores falem, a não ser que o papel peça. Em assunto de saúde, lei ou dinheiro, ajude, mas avise quando for preciso confirmar com um profissional de verdade."
    };
    function mudarPapel(tipo, texto) {
        texto = String(texto || "").replace(/[<>]/g, "").trim().slice(0, 1500); if (tipo === "outro" && !texto) return false; if (papel.tipo === tipo && (tipo !== "outro" || papel.texto === texto)) return false;
        papel = { tipo, texto: tipo === "outro" ? texto : papel.texto }; if (JM.banco.aberto) regGravar(13, papel).catch(e => console.warn(e)); mostrarPapel(); return true;
    }
    /* pedidos claros, para já valerem na resposta que vem */
    function pedidoDePapel(t) {
        t = String(t || "").toLowerCase(); if (t.length > 400 || /\b(não|nao|nunca)\s+(saia|sai|deixe|pare|volte)\b/.test(t)) return "";
/* só a Flora: "seja uma professora de inglês" é outro papel, e quem resolve é a IA, com a marca <papel> */
        if (/\b(?:volt[ea]r?|seja|vire|vir[ae]r?|torne-se)\s+(?:a\s+ser\s+|ser\s+|para\s+|pra\s+|com\s+|de\s+novo\s+|novamente\s+)*(?:a\s+|minha\s+|nossa\s+)?(?:professora(?:\s+flora)?|flora)\b(?!\s+(?:de(?!\s+(?:novo|sempre|antes|volta)\b)|d[oa]s?|em|n[oa]s?|que)\b)/.test(t) || /\b(?:quero|traga|chame)\s+(?:a\s+)?(?:professora(?:\s+flora)?|flora)\s+de\s+volta\b/.test(t)) return "professora";
        if (/\b(sa[ií][ar]?|saia|deix[ea]|deixar|par[ea]|parar)\b.{0,20}\b(d[oae]|com [oa]|ser [ao]|ser)\s+(personagem|papel|persona|professora|flora)\b/.test(t) || /\b(volt[ea]|volta[r]?|seja|vire|fale como)\b.{0,20}\b(uma? )?(ia|i\.a\.|assistente|intelig[eê]ncia artificial)\b.{0,12}\b(normal|comum)\b/.test(t)) return "normal";
        if (/\b(?:seja|vire|vir[ae]r?|torne-se|volt[ea]r?(?:\s+a\s+ser)?)\s+(?:a\s+|uma\s+|minha\s+)*(?:duelista|rival)\b/.test(t)) return "duelista";
        return "";
    }
    function persona(pergunta) { const p = pedidoDePapel(pergunta); if (p) mudarPapel(p); return QUEM[papel.tipo]().replace("@LUGAR@", JM.cenarios.descricao()) + "\n" + COMUM + (JM.xadrez ? JM.xadrez.contexto() : "") + (JM.dama ? JM.dama.contexto() : "") + (JM.cinema ? JM.cinema.contexto() : "") + (JM.batalha ? JM.batalha.contexto() : "") + (JM.arena ? JM.arena.contexto() : "") + (JM.campo ? JM.campo.contexto() : "") + (JM.corrida ? JM.corrida.contexto() : "") + (JM.mods ? JM.mods.contexto(pergunta) : ""); }
    /* tira da resposta a marca <papel> (e troca o papel) e as narrações que escaparem: *sorri*, (acena com a varinha)… Código fica como está. */
    const GESTO = "(?:sorri|sorrindo|acena|acenando|aponta|apontando|suspira|suspirando|olha|olhando|observa|pisca|piscando|ri|rindo|gargalha|caminha|caminhando|anda|gira|girando|levanta|levantando|ergue|erguendo|pega|pegando|abre|abrindo|fecha|inclina|inclinando|ajeita|ajeitando|balança|balançando|toca|tocando|escreve|escrevendo|desenha|desenhando|bate|estala|agita|agitando|respira|cruza|franze|pausa|faz (?:uma pausa|um gesto|sinal)|com (?:um sorriso|uma piscadela|carinho|entusiasmo|os olhos|a varinha|voz)|em tom|animada|empolgada|pensativa|sorridente|curiosa|carinhosamente|gentilmente)";
    const SUJ = "(?:(?:a )?(?:professora(?: flora)?|flora|ela) )?", NARRA = [new RegExp("(^[ \\t]*|[.!?…”\"][ \\t]+)([*_])(?![*_])" + SUJ + GESTO + "(?![\\wà-ú])[^*_\\n]{0,220}\\2(?![*_:])[ \\t]*", "gim"), new RegExp("^[ \\t]*(?:\\(" + SUJ + GESTO + "(?![\\wà-ú])[^()\\n]{0,220}\\)|\\[" + SUJ + GESTO + "(?![\\wà-ú])[^\\[\\]\\n]{0,220}\\])[ \\t]*", "gim")];
    /* "*Pausa* é o nome do sinal" ou "*Toca* do coelho" falam da palavra, não narram: o que vem depois ou dentro entrega. Na dúvida, o texto fica. */
    const nomeia = (x, dep) => /(?:^|\s)(?:é|são|era|eram|foi|significa|quer dizer)(?:\s|$)/i.test(x) || /^(?:toca|pausa)\s+d[eoa]s?\s/i.test(x) || /^[\wà-ú]+-/i.test(x) || /^(?:[,;:)=]|[-–—]\s*[a-zà-ú]|(?:é|são|era|eram|foi|foram|significa|quer|vem|tem|e|ou|d[eoa]s?|em|n[oa]s?|indica|representa|serve|aparece|mostra|pode|deve|fica|está|como|que)(?![\wà-ú]))/.test(dep);
    const tirar = (p, re, com) => p.replace(re, (m, ...r) => { const s = r.at(-1), o = r.at(-2), pre = com ? r[0] : "", x = m.slice(pre.length).trim().slice(1, -1); return nomeia(x, s.slice(o + m.length)) ? m : pre; });
    const semNarrar = t => String(t).split(/(```[\s\S]*?(?:```|$)|`[^`\n]*`)/).map((p, i) => i % 2 ? p : tirar(tirar(p, NARRA[0], true), NARRA[1], false)).join("").replace(/\n{3,}/g, "\n\n").trim();
    function arrumarFala(bruto, soResposta) {
        const M1 = /<papel>\s*([^<]{2,1500}?)\s*<\/papel>\s*/i; let t = soResposta(bruto), m = /^\s*<papel>/i.test(t) ? M1.exec(t) : null; const antes = /<papel>\s*([^<]{2,1500}?)\s*<\/papel>\s*<resposta>/i.exec(bruto); if (!m && antes) m = antes;
        if (m) { const v = m[1].trim(); if (/^(ia )?(normal|comum)$/i.test(v)) mudarPapel("normal"); else if (/^(a )?(professora( flora)?|flora)$/i.test(v)) mudarPapel("professora"); else if (/^(a )?(flora )?(duelista|rival)$/i.test(v)) mudarPapel("duelista"); else mudarPapel("outro", v); }
        t = t.replace(/^\s*<papel>[^<]*<\/papel>\s*/i, ""); const l = papel.tipo === "professora" || papel.tipo === "duelista" ? semNarrar(t) : t.trim(); return l || t.trim() || (m ? "Pronto." : "");
    }
    /* cartão "Personagem da IA" da Config (montado no mod_03) */
    function mostrarPapel() { const s = gid("ia-papel-tipo"); if (!s) return; s.value = papel.tipo; gid("ia-papel-texto").value = papel.texto; gid("ia-papel-texto").hidden = gid("ia-papel-salvar").hidden = papel.tipo !== "outro"; }
    function ligarPapel() {
        gid("ia-papel-tipo").onchange = e => { const v = e.target.value; if (v !== "outro") { mudarPapel(v); return mostrarAlerta(v === "normal" ? "Agora ela responde como uma IA normal." : v === "duelista" ? "Agora ela é a sua rival." : "Agora ela é a Professora Flora."); } gid("ia-papel-texto").hidden = gid("ia-papel-salvar").hidden = false; if (papel.texto) mudarPapel("outro", papel.texto); };
        gid("ia-papel-salvar").onclick = () => { const t = gid("ia-papel-texto").value; if (!t.trim()) return mostrarAlerta("Escreva qual é o papel.", "erro"); mudarPapel("outro", t); mostrarAlerta("Papel em uso."); }; mostrarPapel();
    }
    async function lerPapel() { const p = await regLer(13); papel = p && QUEM[p.tipo] && (p.tipo !== "outro" || p.texto) ? { tipo: p.tipo, texto: String(p.texto || "") } : { tipo: "professora", texto: "" }; mostrarPapel(); }
    /* ---- o que está acontecendo no chat do mod_03 ---- */
    const enviando = () => { const b = gid("ia-chat-enviar"); return !!b && b.classList.contains("parando"); }, chatOcupado = () => enviando() || lendo;
    const ultima = q => { const l = document.querySelectorAll("#ia-chat-mensagens " + q); return l.length ? l[l.length - 1].textContent.trim() : ""; };
    const titulo = () => { const l = document.querySelectorAll("#ia-chat-mensagens .iac-user-wrap"), e = l.length && l[l.length - 1].querySelector(".iac-user"), t = e ? e.textContent.trim().replace(/\s+/g, " ") : ""; return t ? (t.length > 70 ? t.slice(0, 68) + "…" : t) : papel.tipo === "professora" ? "Professora Flora" : "Resposta"; };
    let lendo = false, calar = null, fimLeitura = 0, eraEnvio = false, trecho = 0;
    /* cada trecho que o chat manda para a voz do aparelho: ela mexe a boca e escreve o trecho no quadro */
    function lerTrecho(u) {
        clearTimeout(fimLeitura); if (calar) calar(); if (!lendo) { vez++; JM.ia.parar(); if (ocupada) ocupada = false; }
        lendo = true; const id = vez, meu = ++trecho; calar = null; botoes();
        /* só mexe a boca e escreve quando o som começa (a voz natural demora um pouco) */
        u.addEventListener("start", () => { if (meu !== trecho || id !== vez) return; calar = JM.ia.mexerBoca(); modo("quadro"); JM.quadro.mostrar(titulo(), u.text, { ritmo: clamp(16 * (u.rate || 1), 12, 40) }).then(() => { if (lendo && id === vez) modo("falar"); }); });
        /* o chat já começa o trecho seguinte antes deste aviso chegar: só vale o do trecho atual. O tempo é uma segurança. */
        const fim = () => { if (meu !== trecho) return; clearTimeout(lim); if (calar) calar(); calar = null; clearTimeout(fimLeitura); fimLeitura = setTimeout(() => { lendo = false; if (id === vez) { JM.quadro.parar(); modo("parada"); } botoes(); }, 500); };
        const lim = setTimeout(fim, 45000 + u.text.length * 180 / (u.rate || 1)); u.addEventListener("end", fim); u.addEventListener("error", fim);
    }
    if (window.SpeechSynthesis) { const falarNat = SpeechSynthesis.prototype.speak; SpeechSynthesis.prototype.speak = function (u) { if (!u.daSala) try { lerTrecho(u); } catch (e) { console.warn(e); } return falarNat.call(this, u); }; }
    /* começou ou terminou um envio */
    function olharChat() {
        const e = enviando(); if (e === eraEnvio) return; eraEnvio = e;
        if (e) { vez++; JM.ia.parar(); ocupada = false; modo("pensar"); JM.quadro.mostrar(titulo(), "", {}); dizer("A professora está pensando…"); botoes(); return; }
        const id = vez; dizer("Pode perguntar."); botoes();
        setTimeout(() => { if (id !== vez || lendo || eraEnvio) return; const t = ultima(".iac-md"); if (!t) return modo("parada"); modo("quadro"); JM.quadro.mostrar(titulo(), t.length > 900 ? t.slice(0, 900) + "… (continua no chat)" : t, { ritmo: 34 }).then(() => { if (id === vez) modo("parada"); }); }, 400);
    }
    /* manda uma pergunta pelo chat, como se fosse digitada nele */
    function perguntar(t) {
        t = String(t || "").trim(); if (!t) return; JM.tela.aba("chat"); const c = gid("ia-chat-input"); if (!c) return; if (enviando()) return mostrarAlerta("Espere a resposta terminar ou toque em Parar.", "erro");
        c.value = t; gid("ia-chat-enviar").click();
    }
    /* sinais curtos: sobe = pode falar; desce = enviado; grave = não deu */
    function sinal(de, ate) { const a = JM.ia.som(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(ate, t + .1); g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.0001, t + .13); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .14); }
    /* quem usou o gesto pode estar com a telinha escondida: o motivo também é dito em voz alta */
    async function explicar(t) { dizer(t); if (!peloGesto) return; sinal(260, 160); JM.ia.comecar(); const id = vez; const v = await JM.ia.preparar(t); if (id !== vez) return; modo("falar"); await v.tocar(); if (id === vez) modo("parada"); }
    /* atalho do polegar com o mínimo no VR (mod_08): liga o microfone; de novo = terminei de falar */
    async function atalho() {
        if (JM.ia.gravando) return JM.ia.terminarFala(); if (ligando) return; peloGesto = true;
        try {
            if (!JM.banco.aberto) return await explicar("Primeiro entre com a sua senha na telinha."); if (!JM.ia.pronta) return await explicar(SEM_IA);
            if (enviando()) return await explicar("Espere, ainda estou pensando na resposta.");
            if ((await JM.ia.micLiberado()) === false) return await explicar("O microfone não está permitido. Saia do VR, marque a caixa do microfone na página e entre de novo.");
            await falar();
        } finally { peloGesto = false; }
    }
    let ligando = false;
    async function falar() {
        if (JM.ia.gravando) return JM.ia.terminarFala();
        if (!JM.ia.pronta) { dizer(SEM_IA); return mostrarAlerta(SEM_IA, "erro"); } if (enviando()) return mostrarAlerta("Espere a resposta terminar ou toque em Parar.", "erro");
        if (JM.emVR && (await JM.ia.micLiberado()) === false) return dizer("Microfone não permitido. Saia do VR, marque a caixa do microfone na página e entre de novo.");
        parar(); const id = ++vez; ocupada = ligando = true; JM.ia.comecar(); modo("ouvir"); dizer("Ouvindo… pode falar."); if (peloGesto) sinal(520, 880); let ult = 0;
        try {
            const wav = await JM.ia.ouvir(n => { const a = performance.now(); if (a - ult > 160) { ligando = false; if (!ult) botoes(); ult = a; nivel(n); } }); nivel(0); ligando = false; if (id !== vez) return;
            if (!wav) { acabar(); return await explicar("Não ouvi nada. Tente de novo."); } if (peloGesto) sinal(880, 520);
            modo("pensar"); dizer("A professora está pensando…"); const t = await JM.ia.transcrever(wav); if (id !== vez) return; acabar(); if (t) return perguntar(t);
            /* com Gemini, o próprio áudio vai anexado ao chat */
            JM.tela.aba("chat"); const d = new DataTransfer(), c = gid("ia-chat-arquivo"), n = gid("ia-chat-anexos").childElementCount; d.items.add(new File([wav], "pergunta_" + carimbo() + ".wav", { type: "audio/wav" })); c.files = d.files; c.dispatchEvent(new Event("change"));
            for (let i = 0; i < 40 && gid("ia-chat-anexos").childElementCount <= n; i++) await new Promise(ok => setTimeout(ok, 100));
            if (gid("ia-chat-anexos").childElementCount > n) gid("ia-chat-enviar").click();
        } catch (e) { if (id !== vez) return; console.warn(e); ligando = false; acabar(); mostrarAlerta(e.message, "erro"); await explicar("⚠️ " + e.message); } finally { ligando = false; nivel(0); botoes(); }
    }
    async function aula() {
        if (ocupada || comentando || chatOcupado()) parar(); const id = ++vez; ocupada = true; JM.ia.som(); JM.ia.comecar(); botoes(); dizer("Primeira aula: o feitiço da sala.");
        for (const [t, e, f] of AULA) { if (!await apresentar(id, t, e, f)) return; await new Promise(ok => setTimeout(ok, 1100)); if (id !== vez) return; }
        acabar();
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: TELA DA AULA (menu ☰ da telinha)       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function botoes() { const o = JM.ia.gravando; gid("falar").textContent = o ? "Terminei de falar" : "Falar"; gid("falar").classList.toggle("on", o); gid("parar").disabled = !(ocupada || chatOcupado()); }
    /* fora do VR, o primeiro toque em Falar pede a permissão do microfone */
    async function botaoFalar() {
        if (!JM.emVR && !JM.ia.gravando) { try { if (!await JM.ia.micLiberado()) await JM.ia.liberarMic(); } catch (e) { return dizer("O microfone não foi permitido neste navegador."); } }
        return falar();
    }
    async function atualizarIA() { await JM.ia.carregar(); if (!ocupada && !chatOcupado()) dizer(JM.ia.pronta ? "IA conectada: " + JM.ia.nome + ". Pode perguntar no Chat." : JM.banco.aberto ? SEM_IA : "Entre com a sua senha na telinha."); botoes(); }
    function ligarTela() {
        gid("falar").onclick = botaoFalar; gid("aula").onclick = () => { JM.cenarios.ir("aula"); aula(); }; gid("parar").onclick = parar; gid("limpar").onclick = () => { parar(); JM.quadro.limpar(); };
        for (const t of SUGESTOES) { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.onclick = () => perguntar(t); gid("sugestoes").appendChild(b); }
        const seguro = p => p.catch(e => { console.error(e); dizer("⚠️ " + e.message); });
        document.addEventListener("erp:liberado", () => { lerPapel().catch(e => console.warn(e)); }); document.addEventListener("jogo:restaurado", () => { lerPapel().catch(e => console.warn(e)); }); document.addEventListener("erp:bloqueado", () => { papel = { tipo: "professora", texto: "" }; });
        document.addEventListener("erp:liberado", () => seguro(JM.ia.trazerChaveAntiga().catch(e => console.warn(e)).then(atualizarIA)));
        document.addEventListener("jogo:conexoes", () => seguro(atualizarIA()));
        document.addEventListener("erp:bloqueado", () => { lendo = eraEnvio = false; clearTimeout(fimLeitura); if (calar) calar(); calar = null; modo("parada"); seguro(atualizarIA()); });
    }
    JM.aula = { persona, arrumarFala, ligarPapel, /* para os testes */ get papel() { return papel; }, semNarrar, olharChat, perguntar, falar: botaoFalar, atalho, aula, parar, comentar, get volume() { return volume; } };

    JM.registrar("aula", 60, async function () {
        ligarTela(); botoes();
        JM.quadro.mostrar("Aula de Arte e Botânica Mágica", "Bem-vindo à minha sala! Eu sou a Professora Flora.\nEntre com a sua senha na telinha para começar.", { ritmo: 30 });
        if (window.speechSynthesis) try { speechSynthesis.getVoices(); } catch (e) { }
    });
})();
