/* =====================================================================
   salamagia — mod_07_aula.js
   A aula: junta professora (04), quadro (05) e IA (06).
   - Conversa: pergunta (voz, teclado ou sugestão) → pensa → escreve no quadro e fala.
   - Primeira aula: funciona sem IA; a "magia" é o código que criou esta sala.
   - Na tela: caixa de pergunta e janela "Conectar IA".  No VR: lousinha flutuante com botões e teclado
     (toque com o indicador, ou aponte e faça a pinça / aperte o gatilho).
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, T } = JM, { sin, cos, PI, min, max, abs, add, sub, mul, dot, len, norm, clamp, qAxis, qMul, qInv, qRot, qLerp, trs, Y, X, Q0 } = M;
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
    let vez = 0, ocupada = false, estado = "", nivel = 0;
    const modo = m => { if (JM.prof) JM.prof.modo = m; };
    const dizer = t => { estado = t; JM.aviso(t); mudou(); };
    function acabar() { ocupada = false; modo("parada"); dizer(JM.ia.pronta ? "Pode perguntar." : "Conecte uma IA para conversar com a professora."); botoes(); }
    function parar() { vez++; JM.ia.parar(); JM.quadro.parar(); if (ocupada) acabar(); }
    /* escreve e fala ao mesmo tempo; devolve false se foi interrompida */
    async function apresentar(id, titulo, escrita, falada) {
        const voz = await JM.ia.preparar(falada || escrita); if (id !== vez) return false;
        modo("quadro"); const q = JM.quadro.mostrar(titulo, escrita, { ritmo: clamp(escrita.length / voz.segundos * 1.15, 9, 32) }).then(() => { if (id === vez) modo("falar"); });
        await Promise.all([q, voz.tocar()]); return id === vez;
    }
    /* fn devolve {pergunta, resposta} */
    async function conversa(titulo, fn) {
        if (ocupada) parar(); const id = ++vez; JM.ia.som();
        if (!JM.ia.pronta) { modo("falar"); dizer("Conecte uma IA para conversar com a professora."); JM.quadro.mostrar("Falta o ingrediente principal", JM.emVR ? "Saia do VR, toque em \"Conectar IA\" e volte. Enquanto isso, escolha a Primeira aula: ela funciona sem IA." : "Toque em \"Conectar IA\". Enquanto isso, escolha a Primeira aula: ela funciona sem IA.", {}).then(() => { if (id === vez) modo("parada"); }); return; }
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
        if (JM.emVR && (await JM.ia.micLiberado()) === false) { if (ocupada) parar(); const id = ++vez; dizer("Microfone ainda não permitido."); JM.quadro.mostrar("Não consigo ouvir você", "Saia do VR, toque em \"Microfone\" para permitir e entre de novo. Ou use o Teclado.", {}).then(() => id); return; }
        conversa("", async id => {
            modo("ouvir"); dizer("Ouvindo… pode falar."); let ult = 0;
            const wav = await JM.ia.ouvir(n => { nivel = n; const a = performance.now(); if (a - ult > 160) { ult = a; mudou(); } }); nivel = 0; if (id !== vez) return null;
            if (!wav) { acabar(); dizer("Não ouvi nada. Tente de novo."); return null; }
            modo("pensar"); dizer("A professora está pensando…"); return JM.ia.perguntarVoz(wav);
        });
    }
    async function aula() {
        if (ocupada) parar(); const id = ++vez; ocupada = true; JM.ia.som(); JM.ia.comecar(); botoes(); dizer("Primeira aula: o feitiço da sala.");
        for (const [t, e, f] of AULA) { if (!await apresentar(id, t, e, f)) return; await new Promise(ok => setTimeout(ok, 1100)); if (id !== vez) return; }
        acabar();
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: LOUSINHA DO VR (desenho e botões)      */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const PW = 960, PH = 600, W = .48, H = .3;
    let cx = null, tex = null, item = null, mini = null, moldura = null, tela = "menu", texto = "", bots = [], refaz = true, hov = "", apert = "", apertT = 0;
    const mudou = () => { refaz = true; }, sobre = new Map();
    function layout() {
        const b = [], L = (id, x, y, w, h, t, o) => b.push(Object.assign({ id, x, y, w, h, t }, o));
        if (tela === "mini") { L("abrir", 330, 480, 300, 100, "Lousinha", { ok: 1 }); return b; }
        if (tela === "menu") {
            L("falar", 30, 110, 290, 130, JM.ia.gravando ? "Terminei" : "Falar", { ok: 1, on: JM.ia.gravando }); L("teclado", 335, 110, 290, 130, "Teclado"); L("aula", 640, 110, 290, 130, "Primeira aula");
            SUGESTOES.forEach((t, i) => L("s" + i, 30, 260 + i * 80, 900, 68, t, { fino: 1 })); L("parar", 30, 510, 290, 74, "Parar", { fraco: !ocupada }); L("limpar", 335, 510, 290, 74, "Apagar quadro"); L("mini", 640, 510, 290, 74, "Esconder"); return b;
        }
        ["1234567890", "qwertyuiop", "asdfghjklç", "zxcvbnm,.?"].forEach((r, j) => [...r].forEach((k, i) => L("k" + k, 24 + i * 92, 118 + j * 94, 84, 86, k, { tecla: 1 })));
        L("voltar", 24, 496, 170, 88, "Voltar"); L("k ", 204, 496, 300, 88, "espaço"); L("apaga", 514, 496, 170, 88, "Apagar"); L("enviar", 694, 496, 242, 88, "Perguntar", { ok: 1, fraco: !texto.trim() }); return b;
    }
    function desenhar() {
        bots = layout(); const g = cx; g.fillStyle = "#14251f"; g.fillRect(0, 0, PW, PH); g.textBaseline = "middle"; g.textAlign = "left";
        g.fillStyle = "#f3f0e2"; const cab = tela === "teclado" ? (texto || "Escreva a sua pergunta") : tela === "mini" ? "" : (estado || "Pode perguntar."); let px = 42, t = cab; do { g.font = "600 " + px + "px Georgia,serif"; px -= 2; } while (g.measureText(t).width > PW - 70 && px > 30); while (g.measureText(t).width > PW - 70) t = tela === "teclado" ? "…" + t.slice(2) : t.slice(0, -2) + "…";
        if (tela === "teclado" && !texto) g.fillStyle = "#9fb3a8"; g.fillText(t, 34, 56); if (tela === "teclado" && texto) { const w = g.measureText(t).width; g.fillRect(38 + w, 34, 4, 44); }
        if (nivel > 0) { g.fillStyle = "#e0b34f"; g.fillRect(34, 88, (PW - 68) * nivel, 8); }
        for (const b of bots) {
            const h = hov.includes("|" + b.id + "|"), a = apert === b.id; g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, 14); g.fillStyle = a ? "#e0b34f" : h ? "#3f6d5b" : b.ok && !b.fraco ? "#7a2238" : "#23423a"; g.fill(); g.lineWidth = h ? 5 : 2.5; g.strokeStyle = h ? "#f5d27a" : b.fraco ? "#3b5a50" : "#c9a24a"; g.stroke();
            g.fillStyle = a ? "#1a1206" : b.fraco ? "#8aa197" : "#f7f2e0"; g.textAlign = "center"; let p = b.tecla ? 50 : b.fino ? 36 : 40; do { g.font = "600 " + p + "px Georgia,serif"; p -= 2; } while (g.measureText(b.t).width > b.w - 24); g.fillText(b.t, b.x + b.w / 2, b.y + b.h / 2 + 2);
        }
        tex.atualizar();
    }
    function acionar(id) {
        apert = id; apertT = .16; mudou(); clique();
        if (id[0] === "k") { if (texto.length < 200) texto += id.slice(1); }
        else if (id[0] === "s" && id.length === 2) perguntar(SUGESTOES[+id[1]]);
        else ({ falar, aula, parar, limpar() { parar(); JM.quadro.limpar(); }, teclado() { tela = "teclado"; }, voltar() { tela = "menu"; }, mini() { tela = "mini"; }, abrir() { tela = "menu"; }, apaga() { texto = texto.slice(0, -1); }, enviar() { if (texto.trim()) { const t = texto; texto = ""; tela = "menu"; perguntar(t); } } }[id] || (() => { }))();
    }
    function clique() { const a = JM.ia.som(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.frequency.value = 620; g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.0001, t + .07); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .08); }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: LOUSINHA DO VR (lugar, toque e raio)   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let pos = [0, -9, 0], q = Q0, alvoP = null, alvoQ = Q0, anc = null, costas = 0;
    const botaoEm = (x, y) => { const px = (x / W + .5) * PW, py = (.5 - y / H) * PH, m = 5; return bots.find(b => px > b.x - m && px < b.x + b.w + m && py > b.y - m && py < b.y + b.h + m); };
    const local = p => qRot(qInv(q), sub(p, pos));
    JM.painelVR = {
        /* chamado pelo mod_08 a cada quadro, para cada mão; devolve o comprimento do raio, se estiver apontando */
        apontar(h) {
            h.painel = null; if (!item || !anc) return null; if (h.fech > 0) { h.arm = false; return null; }
            if (h.dedo && h.ponta) {
                const l = local(h.dedo);
                if (abs(l[0]) < W / 2 + .02 && abs(l[1]) < H / 2 + .02 && abs(l[2]) < .1) { const b = botaoEm(l[0], l[1]); h.painel = b ? b.id : null; h.pertoP = true; if (l[2] > .02) h.arm = true; else if (h.arm && l[2] < .006) { h.arm = false; if (b) acionar(b.id); } return null; }
            }
            h.arm = false; h.pertoP = false;
            const o = local(h.rp), d = qRot(qInv(q), h.rd); if (d[2] > -.05 || o[2] < 0) return null; const t = -o[2] / d[2], x = o[0] + d[0] * t, y = o[1] + d[1] * t; if (t > 2.5) return null;
            const b = botaoEm(x, y); if (!b && (tela === "mini" || abs(x) > W / 2 || abs(y) > H / 2)) return null; h.painel = b ? b.id : null; return t;
        },
        apertar(h) { if (h.painel && !h.pertoP) acionar(h.painel); },
        /* para os testes */ get estado() { return { tela, texto, estado, ocupada, pos, q, bots }; }
    };
    function lousinha(dt) {
        if (!item) return; const v = !!(JM.emVR && JM.cabeca); item.oculto = !v || tela === "mini"; mini.oculto = !v || tela !== "mini"; moldura.oculto = item.oculto; if (!v) { anc = null; return; }
        const c = JM.cabeca, para = norm([pos[0] - c.p[0], 0, pos[2] - c.p[2]]); costas = dot(para, c.fh) < -.2 ? costas + dt : 0;
        if (!anc || len(sub(c.p, anc.p)) > .5 || abs(JM.rig.yaw - anc.yaw) > .01 || costas > 1.2) {
            const novo = !anc; anc = { p: c.p, yaw: JM.rig.yaw }; costas = 0; const d = qRot(qAxis(Y, .34), c.fh); alvoP = add(c.p, add(mul(d, .5), [0, -.33, 0])); const n = norm(sub(c.p, alvoP)); alvoQ = qMul(qAxis(Y, Math.atan2(n[0], n[2])), qAxis(X, -Math.asin(clamp(n[1], -1, 1)))); if (novo) { pos = alvoP; q = alvoQ; }
        }
        const k = 1 - Math.exp(-dt * 12); pos = pos.map((x, i) => x + (alvoP[i] - x) * k); q = qLerp(q, alvoQ, k); item.M = mini.M = moldura.M = trs(pos, q);
        let s = "|"; if (JM.maos) for (const h of JM.maos.values()) if (h.painel) s += h.painel + "|"; if (s !== hov) { hov = s; mudou(); }
        if (apert && (apertT -= dt) <= 0) { apert = ""; mudou(); }
        if (refaz) { refaz = false; desenhar(); }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: BOTÕES DA TELA E JANELA "CONECTAR IA"  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function botoes() { const p = gid("parar"), m = gid("mic"), c = gid("ia"); if (p) p.hidden = !ocupada; if (m) m.disabled = ocupada && !JM.ia.gravando; if (c) c.textContent = JM.ia.pronta ? "IA conectada" : "Conectar IA"; mudou(); }
    function ligarTela() {
        const dlg = gid("dlg"), erro = gid("dlg-erro"), sel = gid("prov"), falhou = e => { erro.textContent = e.message || "Não deu certo."; };
        for (const k in JM.ia.PROV) { const o = document.createElement("option"); o.value = k; o.textContent = JM.ia.PROV[k][0]; sel.appendChild(o); }
        const modelo = () => { gid("modelo").placeholder = JM.ia.PROV[sel.value][1]; }; sel.onchange = modelo; modelo();
        const pronto = () => { gid("senha").value = ""; gid("chave").value = ""; dlg.close(); botoes(); dizer("IA conectada: " + JM.ia.nome + ". Pode perguntar."); };
        gid("ia").onclick = () => { erro.textContent = JM.ia.pronta ? "Conectada agora: " + JM.ia.nome : ""; dlg.showModal(); };
        gid("dlg-x").onclick = () => { gid("senha").value = gid("chave").value = ""; dlg.close(); };
        gid("f-caixa").onsubmit = async e => { e.preventDefault(); const b = e.submitter; b.disabled = true; erro.textContent = "Abrindo as conexões do Caixa…"; try { await JM.ia.doCaixa(gid("senha").value); pronto(); } catch (x) { gid("senha").value = ""; falhou(x); } b.disabled = false; };
        gid("f-chave").onsubmit = async e => { e.preventDefault(); try { await JM.ia.porChave(sel.value, gid("chave").value, gid("modelo").value, gid("lembrar").checked); pronto(); } catch (x) { falhou(x); } };
        gid("esquecer").onclick = async () => { await JM.ia.esquecer(); erro.textContent = "Conexão apagada deste aparelho."; botoes(); };
        gid("f-perg").onsubmit = e => { e.preventDefault(); const c = gid("perg"); if (c.value.trim()) { perguntar(c.value); c.value = ""; c.blur(); } };
        gid("mic").onclick = async () => { if (JM.ia.gravando) return JM.ia.terminarFala(); try { if (!await JM.ia.micLiberado()) await JM.ia.liberarMic(); } catch (e) { return dizer("O microfone não foi permitido neste navegador."); } if (JM.ia.pronta) falar(); else dizer("Microfone permitido. Agora conecte uma IA."); };
        gid("aula").onclick = aula; gid("parar").onclick = parar;
    }
    JM.aula = { perguntar, falar, aula, parar };

    JM.registrar("aula", 60, async function () {
        const cnv = document.createElement("canvas"); cnv.width = PW; cnv.height = PH; cx = cnv.getContext("2d"); tex = JM.canvasTex(cnv); desenhar();
        moldura = JM.adicionar(JM.mesh(b => { b.mat(0x4a2c18, .6, 0, T.madeira); const e = .018; b.box(0, H / 2 + e / 2, -.004, W + e * 2, e, .02, .004).box(0, -H / 2 - e / 2, -.004, W + e * 2, e, .02, .004); for (const s of [-1, 1]) b.box(s * (W / 2 + e / 2), 0, -.004, e, H, .02, .004); b.box(0, 0, -.01, W, H, .008, .002); }), null, { nome: "lousinha", oculto: true });
        item = JM.adicionar(JM.mesh(b => { b.mat(0xffffff, 1, 0, T.quadro); b.poly([[-W / 2, -H / 2, 0], [W / 2, -H / 2, 0], [W / 2, H / 2, 0], [-W / 2, H / 2, 0]], M.Z, [[0, 1], [1, 1], [1, 0], [0, 0]]); }), null, { nome: "lousinha", oculto: true, tex, brilho: 1.1 });
        /* escondida: sobra só o botão "Lousinha" (recorte da mesma textura) */
        const u0 = 322 / PW, u1 = 638 / PW, v0 = 472 / PH, v1 = 588 / PH, xx = u => (u - .5) * W, yy = v => (.5 - v) * H;
        mini = JM.adicionar(JM.mesh(b => { b.mat(0xffffff, 1, 0, T.quadro); b.poly([[xx(u0), yy(v1), 0], [xx(u1), yy(v1), 0], [xx(u1), yy(v0), 0], [xx(u0), yy(v0), 0]], M.Z, [[u0, v1], [u1, v1], [u1, v0], [u0, v0]]); }), null, { nome: "lousinha", oculto: true, tex, brilho: 1.1 });
        JM.ganchos.push(lousinha);
        ligarTela(); if (await JM.ia.lembrada()) estado = "IA conectada. Pode perguntar."; botoes();
        JM.quadro.mostrar("Aula de Arte e Botânica Mágica", "Bem-vindo à minha sala! Eu sou a Professora Flora.\nEscolha \"Primeira aula\" ou me faça uma pergunta.", { ritmo: 30 });
        if (window.speechSynthesis) try { speechSynthesis.getVoices(); } catch (e) { }
    });
})();
