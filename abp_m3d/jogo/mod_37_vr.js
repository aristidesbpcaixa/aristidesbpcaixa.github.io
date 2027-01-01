/* =====================================================================
   salamagia — mod_37_vr.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   O que o jogador do Quest vê e toca além da telinha: os botões fixos dos jogos, os avisos curtos e o placar do minijogo.
   Também é daqui o "pegar, mexer e soltar" dos minijogos no VR, igual com controle (gatilho) e sem controle (pinça).
   - Nenhum botão flutua em volta da pessoa. Cada jogo tem um botão preso na mesa ou num bloco de pedra (JM.BOTOES, no mod_22): tocar com a ponta do dedo,
     ou apontar e fazer a pinça / apertar o gatilho, abre a telinha na tela daquele jogo. Jogar, sair, opções e armas ficam todos na telinha (acoes).
   - Minijogo no VR: o módulo dele chama JM.vr.entrar(jogo, [x, z], rumo) e JM.vr.sair(jogo). jogo = {
       pegar(h) -> true se pegou · mexer(h, p, dt) a cada quadro · soltar(h, v, p) v = velocidade da mão, em m/s; h = null se a mão sumiu
       placar() -> { p: [x, y, z], giro: rumo ou null (vira para quem olha), t: título, l: [linhas] } · avisoY = altura do aviso em relação aos olhos (opcional) · botoes() -> [{ t, faz }] · centro: [x, z], raio · limpo() -> true quando os botões não devem responder (opcional) }
   Uso: JM.vr.mao(h) = ponto de pegar   JM.vr.fora(jogo) = a pessoa foi embora do lugar do jogo   JM.vr.aviso(texto)
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, T } = JM, { PI, min, max, abs, hypot, add, sub, mul, dot, len, norm, mix3, clamp, qAxis, qMul, qRot, qInv, qFromTo, trs, X, Y, Z } = M, gid = i => document.getElementById(i);

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: MÃOS (ponto de pegar, velocidade)      */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const mao = h => h.dedo && h.pol ? mul(add(h.dedo, h.pol), .5) : h.p ? add(h.p, mul(h.rd || [0, 0, -1], .05)) : null, ponta = h => h.dedo ? h.ponta ? h.dedo : null : h.pontaDedo || null;
    const historia = new Map(); let relogio = 0, rigA = null;   /* h -> [[tempo, ponto], …] dos últimos 0,25 s */
    function lembrar() {
        const r = JM.rig, pulou = rigA && (hypot(r.p[0] - rigA[0], r.p[2] - rigA[1]) > .25 || abs(r.yaw - rigA[2]) > .1); rigA = [r.p[0], r.p[2], r.yaw]; if (pulou) historia.clear();   /* teleporte ou giro não é movimento da mão */
        const vivas = new Set(JM.maos.values()); for (const h of historia.keys()) if (!vivas.has(h) && h !== (preso && preso.h)) historia.delete(h);
        for (const h of vivas) { const p = mao(h); if (!p) continue; let l = historia.get(h); if (!l) historia.set(h, l = []); l.push([relogio, p]); while (l[0][0] < relogio - .25) l.shift(); }
    }
    /* a maior velocidade média de 60 ms nos últimos 100 ms (antes disso é o recuo): ao abrir os dedos a mão já está freando */
    function velocidade(h) { const l = historia.get(h) || []; let v = [0, 0, 0], m = 0; for (let j = l.length - 1; j > 0 && l[j][0] > l[l.length - 1][0] - .1; j--) { let i = j; while (i > 0 && l[j][0] - l[i][0] < .055) i--; const dt = l[j][0] - l[i][0]; if (dt < .02) continue; const u = mul(sub(l[j][1], l[i][1]), 1 / dt), k = len(u); if (k > m && k < 14) { m = k; v = u; } } return v; }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: MINIJOGO E PEGAR                       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let jogo = null, desde = 0, preso = null;   /* preso = { h, p }: a mão que segura a bola ou o taco */
    function entrar(j, l, rumo) { jogo = j; desde = relogio; preso = null; JM.tela.esconder(true); JM.loco.ir(l[0], l[1], rumo); }
    function sair(j) { if (jogo !== j) return; jogo = null; if (preso) { preso.h.vr = false; preso = null; } }
    const fora = j => jogo !== j || !JM.emVR || !JM.cabeca || JM.cenario !== "salao" || relogio - desde > 1.5 && hypot(JM.cabeca.p[0] - j.centro[0], JM.cabeca.p[2] - j.centro[1]) > j.raio;
    /* começou a pinça ou o gatilho (mod_08) */
    function pegar(h) {
        if (h.botao >= 0) { h.vr = true; apertar(h.botao, h); return true; } if (h.ponto || h.alca || preso) return false; if (JM.cenario === "fora" && JM.campo.pegar(h)) return h.vr = true; if (JM.cenario === "fora" && (JM.campo.lutando || JM.armas.sacada && h.lado === (JM.opcoes.canhoto ? "left" : "right"))) return false;   /* a mão da arma é só da arma */ if (JM.cenario === "fora") return JM.arena.lutando && JM.arena.pegar(h) || JM.cavalos.pegar(h) || JM.arena.pegar(h) || !JM.cavalos.montado && JM.coleta.pegar(h) ? h.vr = true : false; if (!jogo) return false; const p = mao(h); if (!p || !jogo.pegar(h, p)) return false; preso = { h, p }; h.vr = true; JM.pulso(h, .4, 30); return true;
    }
    function soltar(h) { h.vr = false; if (h.traco) return JM.arena.soltar(h); if (!preso || preso.h !== h) return; const p = mao(h) || preso.p, v = velocidade(h); preso = null; if (jogo) jogo.soltar(h, v, p); }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: BOTÕES FIXOS E AÇÕES DA TELINHA        */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const BOT = JM.BOTOES, BW = .1, BH = .055, LONGE = 2.4; let itens = [], raio = null, apertou = -9, qual = "", marca = "";   /* BW, BH = meia largura e meia altura do botão; qual = jogo aberto na página "lugar" */
    const TELA = { xadrez: "xadrez", dama: "dama", cinema: "cinema", aula: "aula", desafio: "desafio", arena: "arena", armas: "armas", ritmo: "ritmo", espelho: "personagem" }, DELE = { boliche: () => JM.boliche.jogando, sinuca: () => JM.sinuca.jogando, basquete: () => JM.basquete.jogando, espelho: () => JM.espelho.aberto };
    /* os botões dormem na luta, com uma peça na mão e no meio da música */
    const aqui = o => (o.cen || "salao") === JM.cenario;
    const dormem = () => JM.corrida.ativa || JM.batalha.lutando || JM.campo.lutando || JM.arena.lutando || !!preso || !!(jogo && jogo.limpo && jogo.limpo()) || relogio - apertou < .5;
    function apertar(i, h) {
        const o = BOT[i]; if (!o || dormem()) return; apertou = relogio; itens[i].fundo = 1; JM.pulso(h, .6, 40); JM.armas.som(620, 620, .07, "sine", .06); JM.ia.som(); if (o.id === "porta") return JM.cenarios.ir(o.cen ? "circulo" : "portao"); abrir(o.id);
    }
    /* página de um jogo na telinha (menu ☰, Início e botões fixos), dentro ou fora do VR */
    function pagina(id) { if (id === "desafio") JM.batalha.mostrar(); if (TELA[id]) return JM.tela.aba(TELA[id]); qual = id; marca = ""; JM.tela.aba("lugar"); listar(); }
    const abrir = id => { pagina(id); JM.tela.naFrente(); };   /* na frente de quem apertou o botão */
    const SOBRE = { boliche: "Dez rodadas, com ou sem amigos. No VR, pegue a bola e lance de verdade.", sinuca: "Lisas e listradas contra a Flora ou um amigo. No VR, o cabo do taco acompanha você: segure, puxe para trás e solte.", basquete: "Sessenta segundos de arremessos. Com amigos, todos jogam ao mesmo tempo.", corrida: "Duas voltas na pista, em volta do castelo. Siga a pista, pegue as cenouras para ganhar velocidade e desvie da lama. Sozinho, você corre contra dois cavaleiros; com amigos na sala, contra eles.", forja: "O material vem da mina, na área externa, e dos baús dos acampamentos.", laboratorio: "As poções marcadas com “Levar: sim” são usadas sozinhas, na luta contra a Flora e nos acampamentos. Cogumelos, ervas, plantas e peixes ficam na área externa." };
    const esconde = f => () => { JM.tela.esconder(true); f(); }, texto = c => typeof c.t === "function" ? c.t() : c.t;
    const btSair = a => ({ t: "Sair " + a.nome, sai: true, faz: () => Promise.resolve(JM.menu.sairDoJogo()).then(ok => { if (ok) JM.tela.esconder(true); }) }), doJogo = () => jogo ? jogo.botoes().map(b => /^Efeito/.test(b.t) ? b : { t: b.t, faz: esconde(b.faz) }) : [];
    /* o que dá para fazer num jogo (id) ou, sem id, agora: jogo em andamento, convite, o que está perto e a arma */
    function acoes(id) {
        const l = [], a = JM.menu.jogoAtual(); if (id === "forja" || id === "laboratorio") return []; if (id === "corrida") { if (JM.corrida.jogando) l.push(btSair(a)); l.unshift(...JM.corrida.acoes()); return l; } if (id) { if (a && DELE[id] && DELE[id]()) l.push(...doJogo(), btSair(a)); else { const c = JM.painel.COISAS.find(c => c.id === id); if (c) l.push({ t: "▶ " + texto(c), faz: async () => { if (JM.menu.jogoAtual() && !await JM.menu.sairDoJogo()) return; JM.tela.esconder(true); if (JM.cenario !== "salao") await JM.cenarios.noSalao(); c.faz(); } }); } return l; }
        if (a) l.push(...doJogo(), btSair(a)); else { const c = JM.painel.perto(); if (JM.batalha.convite) l.push({ t: "Entrar na luta", faz: esconde(() => JM.cenarios.noSalao().then(JM.batalha.usar)) }); if (c && c.id !== "aula" && !(JM.batalha.convite && c.id === "desafio")) l.push({ t: texto(c), faz: c.id && TELA[c.id] ? () => JM.tela.aba(TELA[c.id]) : esconde(c.faz) }); }
        return l.concat(daArma());
    }
    function daArma() {
        const l = [], a = JM.menu.jogoAtual(); if (JM.armas.levando.length && (!a || JM.batalha.lutando || JM.campo.lutando)) { if (!JM.batalha.lutando && !JM.campo.lutando) l.push({ t: JM.armas.sacada ? "Guardar a arma" : "Sacar a arma", faz: esconde(() => JM.armas.sacar(!JM.armas.sacada)) }); if (JM.armas.sacada && JM.armas.ativa && JM.armas.ativa.t === "laser") l.push({ t: "Cartucho: " + JM.armas.CARTUCHOS[JM.armas.cartucho].nome, faz: JM.armas.trocarCartucho }); }
        return l;
    }
    /* escreve as ações na telinha, só quando mudam */
    const CAIXA = { inicio: "ini-agora", lugar: "lug-acoes", armas: "arm-acoes" };
    function listar() {
        const n = JM.tela.atual, id = n === "lugar" ? qual : "", cx = CAIXA[n] && gid(CAIXA[n]); if (!cx) { marca = ""; return; } const l = n === "armas" ? daArma() : acoes(id), k = n + id + l.map(b => b.t).join("|") + (id ? JM.opcoes.sinuca + JM.opcoes.recorde + JM.opcoes.cesta + JM.corrida.melhor() : "") + (id === "forja" || id === "laboratorio" ? JM.oficinas.marca() : ""); if (k === marca) return; marca = k;
        if (id) { JM.oficinas.listar(id); const nome = (BOT.find(b => b.id === id) || { nome: "" }).nome; gid("tela-nome").textContent = nome; gid("lug-sobre").textContent = SOBRE[id] || ""; const rec = id === "boliche" ? JM.opcoes.recorde : id === "basquete" ? JM.opcoes.cesta : 0; gid("lug-recorde").textContent = id === "corrida" ? JM.corrida.melhor() : rec ? "Seu recorde: " + rec + "." : ""; gid("lug-sinuca").hidden = id !== "sinuca"; for (const b of document.querySelectorAll("[data-si-nivel]")) { b.classList.toggle("on", b.dataset.siNivel === JM.opcoes.sinuca); b.setAttribute("aria-pressed", b.dataset.siNivel === JM.opcoes.sinuca); } }
        cx.textContent = ""; cx.hidden = !l.length; for (const a of l) { const b = document.createElement("button"); b.type = "button"; b.textContent = a.t; b.className = a.sai ? "sai" : "ok"; b.onclick = a.faz; cx.append(b); }
    }
    /* começar outro jogo, ou viajar pelo mapa, no meio de um: primeiro sai do atual */
    const TROCA = { "xq-ir": "do xadrez", "da-ir": "da dama", "ri-jogar": "do ritmo", "de-ir": "da luta" };
    function trocarDeJogo(e) {
        const b = e.target.closest("[data-cenario]," + Object.keys(TROCA).map(i => "#" + i).join()), a = b && JM.menu.jogoAtual(); if (b && b.id && TROCA[b.id] && JM.cenario === "fora") { e.preventDefault(); e.stopPropagation(); JM.cenarios.noSalao().then(() => b.click()); return; } if (!a || a.nome === TROCA[b.id]) return; e.preventDefault(); e.stopPropagation(); Promise.resolve(JM.menu.sairDoJogo()).then(ok => { if (ok) b.click(); });
    }
    function animarBotoes(dt) {
        const acorda = !dormem(), sobre = new Set();
        for (const h of JM.maos.values()) {
            h.botao = -1; const d = ponta(h); if (!acorda) { h.pz = null; continue; } let tocando = false;
            for (let i = 0; i < BOT.length; i++) {
                const o = BOT[i]; if (!aqui(o)) continue; if (d) { const l = qRot(qInv(o.q), sub(d, o.p)); if (abs(l[0]) < BW + .015 && abs(l[1]) < BH + .015 && l[2] > -.12 && l[2] < .1) { tocando = true; sobre.add(i); if (h.pz && h.pz[0] === i && h.pz[1] > .045 && l[2] <= .045) { h.pz = null; apertar(i, h); break; } h.pz = [i, l[2]]; continue; } }
                if (h.botao >= 0 || h.loc || h.palma || !h.rp || h.ponto || h.alca || h.peca || h.arma || h.leva) continue; const a = qRot(qInv(o.q), sub(h.rp, o.p)), u = qRot(qInv(o.q), h.rd); if (u[2] > -.05 || a[2] < .05) continue; const t = -a[2] / u[2]; if (t > LONGE || abs(a[0] + u[0] * t) > .17 || a[1] + u[1] * t < -.08 || a[1] + u[1] * t > .2) continue; h.botao = i; sobre.add(i); JM.extras.push([raio, trs(h.rp, qFromTo([0, 0, -1], h.rd), [1, 1, t])]);
            }
            if (!tocando) h.pz = null;
        }
        itens.forEach((it, i) => { it.fundo = max(0, it.fundo - dt * 3); it.hi = sobre.has(i) ? .5 : 0; it.M = trs(add(BOT[i].p, qRot(BOT[i].q, [0, 0, -.026 * min(1, it.fundo * 2)])), BOT[i].q); });
    }
    /* fora do VR: tocar no botão vermelho faz o mesmo que o botão de usar, sem precisar chegar perto da mesa */
    function toqueFora() {
        const cv = JM.cv; let id = null, x = 0, y = 0, t0 = 0, m = 0; cv.addEventListener("pointerdown", e => { if (id !== null) return; id = e.pointerId; x = e.clientX; y = e.clientY; t0 = performance.now(); m = 0; }); cv.addEventListener("pointermove", e => { if (e.pointerId === id) m = max(m, hypot(e.clientX - x, e.clientY - y)); }); cv.addEventListener("pointercancel", e => { if (e.pointerId === id) id = null; });
        addEventListener("pointerup", e => { if (e.pointerId !== id) return; id = null; if (e.target !== cv || JM.emVR || m > 12 || performance.now() - t0 > 450 || JM.preso || JM.cam.fixa || JM.menu.jogoAtual() || !document.body.classList.contains("jogando")) return; const R = JM.raioTela(x, y); let b = null, bt = 3.5; for (const o of BOT) { if (!aqui(o)) continue; const a = qRot(qInv(o.q), sub(R.rp, o.p)), u = qRot(qInv(o.q), R.rd); if (u[2] > -.05 || a[2] < .05) continue; const t = -a[2] / u[2]; if (t < bt && abs(a[0] + u[0] * t) < .17 && abs(a[1] + u[1] * t - .06) < .13) { bt = t; b = o; } } if (b && b.id === "corrida") return void setTimeout(JM.corrida.usar, 0); if (b && b.cen) return void setTimeout(() => JM.cenarios.ir("circulo"), 0); const c = b && JM.painel.COISAS.find(c => c.id === b.id); if (c) setTimeout(c.faz, 0); });
    }
    /* blocos de pedra, placas com o nome e os botões */
    function montarBotoes() {
        for (const o of BOT) o.q = qAxis(Y, o.g); const nomes = [...new Set(BOT.map(o => o.nome))], n = nomes.length, c = document.createElement("canvas"); c.width = 384; c.height = 128 * n; const g = c.getContext("2d"); nomes.forEach((t, i) => JM.tabuleta(g, 0, i * 128, 384, 128, t, 72));
        const texN = JM.canvasTex(c); for (const [cen, blocos] of [["salao", JM.BLOCOS], ["fora", [JM.BLOCO_FORA, JM.BLOCO_LARGADA]]]) JM.adicionar(JM.mesh(b => {
            for (const [x, z] of blocos) { for (const y of [.29, .87]) b.mat(y < .5 ? 0x5d5a60 : 0x504d52, .92, 0, T.parede).box(x, y, z, .4, .56, .4, .012); b.mat(0x4a2c18, .6, 0, T.madeira).box(x, .58, z, .42, .05, .42, .008).box(x, 1.175, z, .44, .06, .44, .012).box(x, .03, z, .44, .06, .44, .012); }
            for (const o of BOT) if ((o.cen || "salao") === cen) b.at(o.p, o.q, b => { b.mat(0x2d2e30, .5, .8, T.ferro).box(0, 0, .004, BW * 2 + .04, BH * 2 + .04, .02, .006); b.mat(0x4a2c18, .6, 0, T.madeira).box(0, .125, .004, .3, .1, .018, .005); const i = nomes.indexOf(o.nome); b.mat(0xffffff, .8, 0, T.quadro).poly([[-.144, .077, .0135], [.144, .077, .0135], [.144, .173, .0135], [-.144, .173, .0135]], Z, [[0, (i + 1) / n], [1, (i + 1) / n], [1, i / n], [0, i / n]]); });
        }), null, { nome: "botoes", cen, tex: texN });
        const m = JM.mesh(b => { b.mat(0xa8262c, .4, .05, 0, .12).box(0, 0, .026, BW * 2, BH * 2, .036, .008); b.mat(0xffe9b4, .5, 0, 0, .3); for (const y of [-.022, 0, .022]) b.box(0, y, .0445, .07, .008, .003, .001); }); BOT.forEach(o => itens.push(Object.assign(JM.adicionar(m, trs(o.p, o.q), { nome: "botao", cen: o.cen || "salao" }), { fundo: 0 })));
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: AVISO NO AR E PLACAR                   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let avT = 0, avI = null, avX = null, avTex = null, avP = null, plI = null, plX = null, plTex = null, plK = "";
    function quebrar(g, t, larg) { const ls = [""]; for (const p of t.split(/\s+/)) { const l = ls[ls.length - 1], n = l ? l + " " + p : p; if (g.measureText(n).width > larg && l) ls.push(p); else ls[ls.length - 1] = n; } return ls.slice(0, 3); }
    function aviso(t) {
        if (!t || !avX) return; const g = avX; g.fillStyle = "#130e18"; g.fillRect(0, 0, 1024, 256); g.strokeStyle = "#c9a24a"; g.lineWidth = 8; g.strokeRect(5, 5, 1014, 246); g.fillStyle = "#f7f2e0"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "600 52px Georgia,serif"; const l = quebrar(g, String(t), 950); l.forEach((x, i) => g.fillText(x, 512, 128 + (i - (l.length - 1) / 2) * 66, 980)); avTex.atualizar(); avT = 2.6 + String(t).length * .045;
    }
    function animarAviso(dt) {
        avT -= dt; avI.oculto = avT <= 0; if (avI.oculto) { avP = null; return; } const c = JM.cabeca, q = add(c.p, add(mul(c.fh, 1.35), [0, jogo && jogo.avisoY || .46, 0])); avP = avP && len(sub(avP, q)) < 2 ? mix3(avP, q, 1 - Math.exp(-dt * 5)) : q; const v = sub(c.p, avP), s = min(1, avT * 4); avI.M = trs(avP, qAxis(Y, Math.atan2(v[0], v[2])), [s, s, s]);
    }
    function animarPlacar() {
        const o = jogo && jogo.placar(); plI.oculto = !o; if (!o) return; const v = sub(JM.cabeca.p, o.p); const e = o.esc || 1; plI.M = trs(o.p, qAxis(Y, o.giro === null ? Math.atan2(v[0], v[2]) : o.giro), [e, e, e]); const k = o.t + "|" + o.l.join("|"); if (k === plK) return; plK = k; const g = plX; g.fillStyle = "#130e18"; g.fillRect(0, 0, 1024, 512); g.strokeStyle = "#c9a24a"; g.lineWidth = 10; g.strokeRect(6, 6, 1012, 500); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#f5d27a"; g.font = "700 84px Georgia,serif"; g.fillText(o.t, 512, 84, 960); g.fillStyle = "#f7f2e0"; g.font = "600 66px Georgia,serif"; o.l.slice(0, 5).forEach((x, i) => g.fillText(x, 512, 190 + i * 74, 960)); plTex.atualizar();
    }

    function animar(dt) {
        relogio += dt; if (!gid("tela").classList.contains("mini")) listar(); else marca = ""; if (!JM.emVR || !JM.cabeca || !JM.maos) { avI.oculto = plI.oculto = true; preso = null; return; } lembrar();
        if (preso) { if (![...JM.maos.values()].includes(preso.h)) { const h = preso.h, v = velocidade(h), p = preso.p; preso = null; if (jogo) jogo.soltar(null, v, p); } else { preso.p = mao(preso.h) || preso.p; if (jogo) jogo.mexer(preso.h, preso.p, dt); } }   /* no arremesso rápido o Quest perde a mão de vista: vale como soltar */
        animarBotoes(dt); animarAviso(dt); animarPlacar();
    }
    JM.vr = { entrar, sair, fora, pegar, soltar, mao, aviso, get jogo() { return jogo; }, get preso() { return preso; }, /* para os testes */ acoes, abrir, pagina, apertar, get sobre() { return itens.map((x, i) => x.hi ? BOT[i].id : 0).filter(Boolean); } };
    JM.registrar("vr", 96, async function () {
        const folha = (w, h, u0, v0, u1, v1) => JM.mesh(b => b.mat(0xffffff, .5, 0, T.cinema).poly([[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]], Z, [[u0, v1], [u1, v1], [u1, v0], [u0, v0]])), tela = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); return [x, JM.canvasTex(c)]; };
        montarBotoes(); toqueFora(); gid("tela").addEventListener("click", trocarDeJogo, true); gid("tela").addEventListener("click", e => { const b = e.target.closest("[data-lugar]"); if (b) { JM.tela.menu(false); pagina(b.dataset.lugar); } }); for (const b of document.querySelectorAll("[data-si-nivel]")) b.onclick = () => { JM.opcao("sinuca", b.dataset.siNivel); listar(); }; [avX, avTex] = tela(1024, 256); avI = JM.adicionar(folha(.8, .2, 0, 0, 1, 1), null, { nome: "vr", oculto: true, tex: avTex }); [plX, plTex] = tela(1024, 512); plI = JM.adicionar(folha(1.5, .75, 0, 0, 1, 1), null, { nome: "vr", oculto: true, tex: plTex });
        raio = JM.mesh(b => b.mat(0x4ac0ff, .5, 0, 0, .9).cyl([0, 0, 0], [0, 0, -1], .0016, .0008, 6)); JM.ganchos.push(animar);
        /* os avisos curtos do jogo (mod_27) e os alertas da telinha fechada também aparecem no ar */
        const antes = JM.aviso, erro = JM.erro, alerta = window.mostrarAlerta; JM.aviso = t => { antes(t); if (JM.emVR) aviso(t); }; JM.erro = t => { erro(t); if (JM.emVR) aviso(t); }; window.mostrarAlerta = function (t, tipo) { alerta(t, tipo); if (t && JM.emVR && gid("tela").classList.contains("mini")) aviso(t); };
    });
})();
