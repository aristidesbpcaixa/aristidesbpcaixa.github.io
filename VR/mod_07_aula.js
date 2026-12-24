/* =====================================================================
   salamagia — mod_07_aula.js
   A aula: junta professora (04), quadro (05) e IA (06).
   - Conversa: pergunta (voz, teclado ou sugestão) → pensa → escreve no quadro e fala.
   - Primeira aula: funciona sem IA; a "magia" é o código que criou esta sala.
   - Os botões e a caixa de pergunta ficam na aba Professora da telinha flutuante (mod_11_tela.js).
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
    const SEM_IA = "Crie uma conexão de IA na aba Configuração para conversar com a professora.";
    const modo = m => { if (JM.prof) JM.prof.modo = m; };
    const dizer = t => { JM.aviso(t); gid("prof-estado").textContent = t; };
    const nivel = n => { gid("nivel").firstElementChild.style.width = Math.round(n * 100) + "%"; };
    function acabar() { ocupada = false; modo("parada"); dizer(JM.ia.pronta ? "Pode perguntar." : SEM_IA); botoes(); }
    function parar() { vez++; JM.ia.parar(); JM.quadro.parar(); if (ocupada) acabar(); }
    /* escreve e fala ao mesmo tempo; devolve false se foi interrompida */
    async function apresentar(id, titulo, escrita, falada) {
        const voz = await JM.ia.preparar(falada || escrita); if (id !== vez) return false;
        modo("quadro"); const q = JM.quadro.mostrar(titulo, escrita, { ritmo: clamp(escrita.length / voz.segundos * 1.15, 9, 32) }).then(() => { if (id === vez) modo("falar"); });
        await Promise.all([q, voz.tocar()]); return id === vez;
    }
    /* comentário curto de outro módulo (xadrez): escreve no quadro e fala, sem ela sair do lugar. Não interrompe uma conversa. */
    let comentando = false;
    async function comentar(titulo, escrita, falada) {
        if (ocupada || comentando) return; const id = ++vez; comentando = true; JM.ia.som(); JM.ia.comecar();
        try { JM.quadro.mostrar(titulo, escrita, { ritmo: 26 }); const voz = await JM.ia.preparar(falada || escrita); if (id !== vez) return; modo("falar"); await voz.tocar(); if (id === vez) modo("parada"); }
        catch (e) { console.warn(e); if (id === vez) modo("parada"); } finally { comentando = false; }
    }
    /* fn devolve {pergunta, resposta} */
    async function conversa(titulo, fn) {
        if (ocupada || comentando) parar(); const id = ++vez; JM.ia.som();
        if (!JM.ia.pronta) { modo("falar"); dizer(SEM_IA); JM.quadro.mostrar("Falta o ingrediente principal", "Na telinha, abra a aba Configuração e crie uma conexão de IA. Enquanto isso, escolha a Primeira aula: ela funciona sem IA.", {}).then(() => { if (id === vez) modo("parada"); }); return; }
        ocupada = true; JM.ia.comecar(); botoes();
        try {
            if (titulo) JM.quadro.mostrar(titulo, "", {});
            const r = await fn(id); if (id !== vez || !r) return;
            dizer("A professora está respondendo…"); if (r.pergunta !== titulo) JM.quadro.mostrar(r.pergunta, "", {});
            await apresentar(id, r.pergunta, r.resposta);
        } catch (e) { if (id !== vez || e.cancelado) return; console.warn(e); const t = explicar(e); modo("falar"); await JM.quadro.mostrar("O feitiço falhou", t, { ritmo: 40 }); if (id === vez) { acabar(); dizer("⚠️ " + t); } return; }
        if (id === vez) acabar();
    }
    function explicar(e) {
        const m = String(e && e.message || e);
        if (/HTTP 40[13]|api key|unauthorized/i.test(m)) return "A chave da IA não foi aceita. Confira a conexão.";
        if (/429|quota|rate limit|exhausted/i.test(m)) return "A cota da IA acabou por enquanto. Espere um pouco ou use outra conexão.";
        if (/HTTP 404|not found/i.test(m)) return "O modelo de IA não foi encontrado. Troque o modelo na conexão.";
        if (/failed to fetch|networkerror/i.test(m)) return "Sem resposta da IA. Confira a internet.";
        return m.slice(0, 220);
    }
    const perguntar = t => { t = String(t || "").trim().slice(0, 600); if (t) conversa(t, () => { modo("pensar"); dizer("A professora está pensando…"); return JM.ia.perguntar(t); }); };
    async function falar() {
        if (JM.ia.gravando) return JM.ia.terminarFala();
        if (JM.emVR && (await JM.ia.micLiberado()) === false) { if (ocupada || comentando) parar(); const id = ++vez; dizer("Microfone ainda não permitido."); JM.quadro.mostrar("Não consigo ouvir você", "Saia do VR, toque em \"Falar\" na página para permitir e entre de novo. Ou escreva a pergunta.", {}).then(() => id); return; }
        conversa("", async id => {
            modo("ouvir"); dizer("Ouvindo… pode falar."); botoes(); let ult = 0;
            const wav = await JM.ia.ouvir(n => { const a = performance.now(); if (a - ult > 160) { if (!ult) botoes(); ult = a; nivel(n); } }); nivel(0); if (id !== vez) return null;
            if (!wav) { acabar(); dizer("Não ouvi nada. Tente de novo."); return null; }
            modo("pensar"); dizer("A professora está pensando…"); botoes(); return JM.ia.perguntarVoz(wav);
        });
    }
    async function aula() {
        if (ocupada || comentando) parar(); const id = ++vez; ocupada = true; JM.ia.som(); JM.ia.comecar(); botoes(); dizer("Primeira aula: o feitiço da sala.");
        for (const [t, e, f] of AULA) { if (!await apresentar(id, t, e, f)) return; await new Promise(ok => setTimeout(ok, 1100)); if (id !== vez) return; }
        acabar();
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: ABA PROFESSORA DA TELINHA              */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function botoes() { const o = JM.ia.gravando; gid("falar").textContent = o ? "Terminei de falar" : "Falar"; gid("falar").classList.toggle("on", o); gid("parar").disabled = !ocupada; }
    /* fora do VR, o primeiro toque em Falar pede a permissão do microfone */
    async function botaoFalar() {
        if (!JM.emVR && !JM.ia.gravando) { try { if (!await JM.ia.micLiberado()) await JM.ia.liberarMic(); } catch (e) { return dizer("O microfone não foi permitido neste navegador."); } }
        return falar();
    }
    async function atualizarIA() { await JM.ia.carregar(); if (!ocupada) dizer(JM.ia.pronta ? "IA conectada: " + JM.ia.nome + ". Pode perguntar." : JM.banco.aberto ? SEM_IA : "Entre com a sua senha na telinha."); botoes(); }
    function ligarTela() {
        gid("falar").onclick = botaoFalar; gid("aula").onclick = aula; gid("parar").onclick = parar; gid("limpar").onclick = () => { parar(); JM.quadro.limpar(); };
        gid("f-perg").onsubmit = e => { e.preventDefault(); const c = gid("perg"); if (c.value.trim()) { perguntar(c.value); c.value = ""; c.blur(); } };
        for (const t of SUGESTOES) { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.onclick = () => perguntar(t); gid("sugestoes").appendChild(b); }
        const seguro = p => p.catch(e => { console.error(e); dizer("⚠️ " + e.message); });
        document.addEventListener("erp:liberado", () => seguro(JM.ia.trazerChaveAntiga().catch(e => console.warn(e)).then(atualizarIA)));
        document.addEventListener("jogo:conexoes", () => seguro(atualizarIA()));
        document.addEventListener("erp:bloqueado", () => { JM.ia.esquecerConversa(); seguro(atualizarIA()); });
    }
    JM.aula = { perguntar, falar, aula, parar, comentar };

    JM.registrar("aula", 60, async function () {
        ligarTela(); botoes();
        JM.quadro.mostrar("Aula de Arte e Botânica Mágica", "Bem-vindo à minha sala! Eu sou a Professora Flora.\nEntre com a sua senha na telinha para começar.", { ritmo: 30 });
        if (window.speechSynthesis) try { speechSynthesis.getVoices(); } catch (e) { }
    });
})();
