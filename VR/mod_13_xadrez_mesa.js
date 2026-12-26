/* =====================================================================
   salamagia — mod_13_xadrez_mesa.js
   Mesa de xadrez do salão (lugar em JM.MESA_XADREZ, mod_22): o aluno joga com as brancas, a Professora Flora com as pretas.
   COM AS MÃOS: pinça perto da peça = pegar; abrir os dedos = soltar na casa.
   DE LONGE (mão ou controle): apontar para a peça, pinça/gatilho e arrastar; ou tocar na peça e depois na casa.
   NA PÁGINA: arrastar a peça com o mouse ou o dedo, ou tocar na peça e depois na casa.
   As regras e o raciocínio estão no mod_12_xadrez_regras.js. A partida fica no banco do jogo (registro 12).
   Uso: JM.xadrez.irParaMesa()  .nova()  .voltar()  .dica()  .nivel("facil"|"medio"|"dificil")
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl || !window.XadrezRegras) return;
    const R = XadrezRegras, { M, T } = JM, { PI, sin, cos, min, max, abs, hypot, add, sub, mul, dot, len, norm, mix3, clamp, qAxis, trs, X, Y, Q0 } = M;
    const gid = i => document.getElementById(i);

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: MEDIDAS E DESENHO DA MESA             */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const [OX, OZ] = JM.MESA_XADREZ, TOPO = .8, CASA = .06, MEIO = .29;   /* altura do tampo, lado da casa e meia largura do tabuleiro com a moldura (metros) */
    const ALT = [0, .052, .07, .08, .058, .092, .104], NOMES = ["", "peão", "cavalo", "bispo", "torre", "dama", "rei"];
    const centro = s => [OX + ((s & 7) - 3.5) * CASA, TOPO + .002, OZ + (3.5 - (s >> 3)) * CASA];
    const casaEm = (x, z) => { const f = Math.floor((x - OX) / CASA + 4), r = Math.floor(4 - (z - OZ) / CASA); return f >= 0 && f < 8 && r >= 0 && r < 8 ? r * 8 + f : -1; };
    function mesa(b) {
        b.mat(0x3a4452, .45, .4, T.liga); b.box(0, TOPO - .02, 0, .86, .035, .62, .008).box(0, TOPO - .055, 0, .74, .04, .5, .006);
        b.lathe([0, .1, 0], Y, [[0, .07], [.05, .09], [.1, .05], [.16, .038], [.3, .062], [.38, .04], [.46, .036], [.52, .07], [.63, .13]], 20);
        for (let i = 0; i < 4; i++) b.at([0, 0, 0], qAxis(Y, PI / 4 + i * PI / 2), b => { b.tube([[0, .14, 0], [.12, .13, 0], [.22, .06, 0], [.3, .03, 0]], [.034, .03, .024, .02], 10).ball([.305, .028, 0], .028, 10); });
        b.mat(0x20c0f0, .4, 0, 0, .75); for (const [y, r] of [[.255, .042], [.555, .04]]) b.cyl([0, y, 0], [0, y + .012, 0], r, r, 20);
        for (const s of [-1, 1]) { b.box(0, TOPO - .02, s * .311, .84, .006, .004, .001); b.box(s * .431, TOPO - .02, 0, .004, .006, .6, .001); }
    }
    /* tampo do tabuleiro pintado num canvas: moldura, casas e letras */
    function pintura() {
        const c = document.createElement("canvas"), n = c.width = c.height = 1024, g = c.getContext("2d"), m = n * (MEIO - 4 * CASA) / (2 * MEIO), q = (n - 2 * m) / 8;
        let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, veio = (x, y, w, h, k) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let i = 0; i < k; i++) { g.strokeStyle = "rgba(0,0,0," + (.03 + rnd() * .07) + ")"; g.lineWidth = .6 + rnd() * 1.6; const v = y + rnd() * h, a = rnd() * 9 - 4; g.beginPath(); g.moveTo(x, v); g.bezierCurveTo(x + w * .3, v + a, x + w * .7, v - a, x + w, v + a); g.stroke(); } g.restore(); };
        g.fillStyle = "#6b3d1f"; g.fillRect(0, 0, n, n); veio(0, 0, n, n, 260);
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#365040" : "#c4a974"; g.fillRect(m + x * q, m + y * q, q + .5, q + .5); veio(m + x * q, m + y * q, q, q, 9); }
        g.strokeStyle = "#d9b45c"; g.lineWidth = 5; g.strokeRect(m - 5, m - 5, 8 * q + 10, 8 * q + 10); g.strokeRect(8, 8, n - 16, n - 16);
        g.fillStyle = "#f0dca0"; g.font = "600 42px Georgia,serif"; g.textAlign = "center"; g.textBaseline = "middle";
        for (let i = 0; i < 8; i++) { const p = m + (i + .5) * q; g.fillText("abcdefgh"[i], p, n - m / 2); g.fillText(8 - i, m / 2, p); g.save(); g.translate(p, m / 2); g.rotate(PI); g.fillText("abcdefgh"[i], 0, 0); g.restore(); g.save(); g.translate(n - m / 2, p); g.rotate(PI); g.fillText(8 - i, 0, 0); g.restore(); }
        return c;
    }
    /* peças torneadas; a origem é o centro da base */
    function peca(b, t, branca) {
        const cor = branca ? [0xf0dfb8, .38, 0, 0, .03] : [0x33191a, .28, 0, 0, .02], anel = branca ? [0x8c2f45, .4, .1] : [0xd0a545, .3, .8], r = [0, .017, .0195, .019, .02, .0215, .0225][t], h = ALT[t];
        const gira = (...p) => b.mat(...cor).lathe([0, 0, 0], Y, p, 22), aro = (y, k) => b.mat(...anel).cyl([0, y, 0], [0, y + .0022, 0], k, k, 22);
        const pe = [[0, r], [.004, r], [.007, r * .92], [.011, r * .7]]; aro(.0042, r * 1.02);
        if (t === 1) { gira(...pe, [.02, r * .42], [.031, r * .36], [.033, r * .62], [.036, r * .62], [.038, r * .3]); b.ball([0, .0435, 0], .0092, 14); }
        else if (t === 4) { gira(...pe, [.02, r * .56], [.04, r * .5], [.043, r * .72], [.05, r * .74], [.0505, r * .5]); for (let i = 0; i < 6; i++) b.at([0, .053, 0], qAxis(Y, i * PI / 3), b => b.box(0, 0, r * .58, .0095, .008, .006, .001)); aro(.041, r * .62); }
        else if (t === 3) { gira(...pe, [.022, r * .44], [.043, r * .32], [.045, r * .6], [.048, r * .6], [.05, r * .34], [.056, r * .5], [.063, r * .46], [.071, r * .22], [.074, .001]); b.ball([0, .0765, 0], .0032, 10); aro(.046, r * .63); b.mat(...anel).box(.0045, .0625, 0, .0022, .013, .014, .0005); }
        else if (t === 5) { gira(...pe, [.024, r * .46], [.058, r * .3], [.06, r * .6], [.063, r * .6], [.065, r * .36], [.082, r * .62], [.083, r * .4], [.087, r * .16]); b.ball([0, .089, 0], .0038, 10); for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.ball([sin(a) * r * .56, .0835, cos(a) * r * .56], .0026, 8); } aro(.061, r * .63); }
        else if (t === 6) { gira(...pe, [.026, r * .48], [.064, r * .32], [.066, r * .62], [.069, r * .62], [.071, r * .38], [.087, r * .6], [.091, r * .3], [.092, .001]); b.box(0, .098, 0, .0036, .014, .0036, .0006).box(0, .099, 0, .0105, .0036, .0036, .0006); aro(.067, r * .65); }
        else { /* cavalo: perfil recortado, focinho para +X (gira na hora de pôr no tabuleiro) */
            gira(...pe, [.016, r * .66], [.018, r * .5]);
            const f = [[-.0125, .015], [.0105, .015], [.0085, .025], [.004, .034], [.0065, .0375], [.0145, .036], [.0175, .0395], [.0165, .045], [.0085, .055], [.0045, .0615], [.0035, .0695], [-.0005, .063], [-.0075, .057], [-.0125, .046], [-.0145, .032]]; b.ext(f, .0105).ext(f.map(([x, y]) => [x * .8 - .0004, .015 + (y - .015) * .93]), .0145);
            b.mat(...anel); for (const s of [-1, 1]) b.ball([.0062, .0505, s * .0055], .0017, 8); b.tube([[-.0135, .03, 0], [-.0125, .0455, 0], [-.0075, .0575, 0], [-.001, .0635, 0]], [.0016, .0026, .0024, .001], 8);
        }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: A PARTIDA                             */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let jogo = R.novo(), hist = [R.chave(jogo)], feitos = [], legais = R.legais(jogo), acabou = null, nivel = "medio", ativa = false, pensando = 0, vez = 0;
    /* contra um amigo (mod_21): EU = 1 joga com as brancas, -1 com as pretas; rival = id dele. A partida com a professora fica guardada e volta depois. */
    let EU = 1, rival = null, nomeRival = "", semGuardar = false;
    let pecas = [], malha = {}, sel = null, segura = null, dicaL = null, dicaAte = 0, marcas = null, refazMarcas = true;
    const RQ = { 1: Q0, [-1]: Q0 };
    const viva = s => pecas.find(p => p.casa === s), naSala = () => JM.cenario === "salao", dizer = t => { if (naSala()) JM.aviso(t); const e = gid("xq-estado"); if (e && e.textContent !== t) e.textContent = t; };
    const conta = q => pecas.filter(p => p.casa < 0 && p.cor === q).length;
    /* lugar das capturadas: as da professora ao lado direito do aluno; as do aluno, do outro lado */
    const fora = p => { const n = p.ordem, l = p.cor < 0 ? 1 : -1; return [OX + l * (.325 + (n >> 3) * .05), TOPO, OZ + l * (.24 - (n & 7) * .062)]; };
    const casaDe = p => p.casa < 0 ? fora(p) : centro(p.casa);
    const voa = (p, seg, arco, espera) => { p.ini = p.pos; p.fim = casaDe(p); p.t = -(espera || 0) / seg; p.seg = seg; p.arco = arco; };
    function toc(f, g) { const a = JM.ia.som(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), v = a.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .55, t + .06); v.gain.setValueAtTime(g || .16, t); v.gain.exponentialRampToValueAtTime(.0001, t + .09); o.connect(v).connect(a.destination); o.start(t); o.stop(t + .1); }

    function montar() {
        for (const p of pecas) JM.cena.splice(JM.cena.indexOf(p.it), 1); pecas = [];
        const e = R.novo(); for (let s = 0; s < 64; s++) { const v = e.c[s]; if (!v) continue; const p = { casa: s, cor: Math.sign(v), tipo: abs(v), pos: centro(s), t: 1, ordem: 0 }; p.it = JM.adicionar(malha[v], trs(p.pos, RQ[p.cor]), { nome: "xadrez", cen: "salao" }); pecas.push(p); }
    }
    /* move as peças de madeira conforme o lance (já conferido) e atualiza a partida */
    function aplicar(l, jeito) {
        const a = R.de(l), b = R.para(l), p = viva(a), v = jogo.v, alvo = R.tipo(l) === 1 ? b - 8 * v : b, x = viva(alvo), reg = { l, p, tipo: p.tipo, x, xc: alvo };
        const seg = jeito === "ela" ? .95 : jeito === "rival" ? .6 : jeito === "ja" ? 0 : .16;
        if (x) { x.ordem = conta(x.cor); x.casa = -1; if (seg) voa(x, .7, .16, jeito === "ela" ? .7 : 0); else x.pos = casaDe(x); }
        p.casa = b; if (R.promo(l)) { p.tipo = R.promo(l); p.it.mesh = malha[p.tipo * p.cor]; } if (seg) voa(p, seg, jeito === "ela" ? .13 : 0); else p.pos = casaDe(p);
        if (R.tipo(l) === 2) { const h = b > a, t = viva(h ? a + 3 : a - 4); reg.t = t; reg.tc = t.casa; t.casa = h ? a + 1 : a - 1; if (seg) voa(t, .7, .1, .15); else t.pos = casaDe(t); }
        reg.u = R.fazer(jogo, l); feitos.push(reg); hist.push(R.chave(jogo)); legais = R.legais(jogo); acabou = R.fim(jogo, hist); sel = null; dicaL = null; refazMarcas = true; return reg;
    }
    function desfazer1() {
        const g = feitos.pop(); R.desfazer(jogo, g.u); hist.pop(); g.p.casa = R.de(g.l); if (g.p.tipo !== g.tipo) { g.p.tipo = g.tipo; g.p.it.mesh = malha[g.tipo * g.p.cor]; } voa(g.p, .4, .06);
        if (g.x) { g.x.casa = g.xc; voa(g.x, .5, .1); } if (g.t) { g.t.casa = g.tc; voa(g.t, .4, .06); } legais = R.legais(jogo); acabou = null; sel = null; dicaL = null; refazMarcas = true;
    }
    function descrever(g) { return R.tipo(g.l) === 2 ? "roque" : NOMES[g.tipo] + " " + R.nome(R.de(g.l)) + (g.x ? " toma " : " para ") + R.nome(R.para(g.l)) + (R.promo(g.l) ? " e vira " + NOMES[R.promo(g.l)] : ""); }
    function anunciar(g, ela) {
        const xq = R.xeque(jogo), quem = ela ? (rival ? nomeRival : "Professora") + ": " : "Você: ", fala = (t, e) => { if (!rival) JM.aula.comentar("Xadrez", e || t, t); };
        if (acabou === "mate") { dizer(quem + descrever(g) + ". Xeque-mate! " + (ela ? (rival ? nomeRival : "A professora") + " venceu." : "Você venceu!")); fala(ela ? "Xeque-mate! Foi uma bela partida. Vamos jogar de novo?" : "Xeque-mate! Você me venceu. Que feitiço brilhante!"); }
        else if (acabou) { dizer(quem + descrever(g) + ". Empate: " + acabou + "."); fala("Empatamos! Uma partida muito equilibrada."); }
        else { dizer(quem + descrever(g) + (xq ? ". Xeque!" : ".") + (ela ? " Sua vez." : rival ? " Vez de " + nomeRival + "." : " A professora está pensando…")); if (xq && ela) fala("Xeque! Cuide do seu rei."); }
    }
    const guardar = () => { if (JM.banco.aberto && !rival && !semGuardar) regGravar(12, { nivel, lances: feitos.map(g => g.l) }).catch(e => console.warn("Partida não guardada:", e.message)); };
    function comecar() { if (ativa) return; ativa = true; if (!feitos.length && !rival) JM.aula.comentar("Xadrez", "Você joga com as brancas e começa. Boa sorte!", "Vamos jogar! Você tem as brancas e começa. Boa sorte!"); }
    function jogar(l, naMao) { comecar(); const g = aplicar(l, naMao ? "mao" : ""); toc(g.x ? 210 : 300); anunciar(g, false); guardar(); if (rival) { JM.amigos.enviar({ t: "xz", l, n: feitos.length }, rival); if (acabou) JM.amigos.mostrar(); return; } if (!acabou) vezDela(); }

    /* A professora pensa numa linha à parte (Worker); se o navegador não deixar, pensa na própria página. */
    let trab = null, pedidos = new Map(), nPed = 0;
    function pensar(nv) {
        const d = { id: ++nPed, fen: R.paraFen(jogo), nivel: nv, hist: hist.slice() }, aqui = () => new Promise(ok => setTimeout(() => ok(R.pensar(R.deFen(d.fen), nv === "dificil" ? "medio" : nv, d.hist)), 30));
        if (trab === null) try { trab = new Worker(JM.xadrez.arquivo); trab.onmessage = m => { const f = pedidos.get(m.data.id); pedidos.delete(m.data.id); if (f) f.ok(m.data.r); }; trab.onerror = () => { trab = false; for (const f of pedidos.values()) f.aqui().then(f.ok); pedidos.clear(); }; } catch (e) { trab = false; }
        if (!trab) return aqui(); return new Promise(ok => { pedidos.set(d.id, { ok, aqui }); trab.postMessage(d); });
    }
    const espera = ms => new Promise(ok => setTimeout(ok, ms));
    async function vezDela() {
        const id = ++vez; pensando = id;
        try { const [r] = await Promise.all([pensar(nivel), espera(1300)]); if (id !== vez || !r) return; pensando = 0; const g = aplicar(r.lance, "ela"); JM.prof.varinha = g.p.pos; anunciar(g, true); guardar(); }
        catch (e) { console.error(e); if (id === vez) dizer("⚠️ A professora não conseguiu jogar. Use Voltar jogada."); } finally { if (pensando === id) pensando = 0; }
    }
    function largar() { if (!segura) return; const { p, h } = segura; h.peca = null; segura = null; voa(p, .2, 0); refazMarcas = true; }
    function voltar() {
        if (rival) return dizer("Contra um amigo não dá para voltar jogada."); largar(); if (!feitos.length) return dizer("Ainda não há jogada para voltar."); vez++; pensando = 0; JM.prof.varinha = null;
        do desfazer1(); while (jogo.v < 0 && feitos.length); dizer("Jogada desfeita. Sua vez."); guardar();
    }
    function zerar() { largar(); vez++; pensando = 0; if (JM.prof) JM.prof.varinha = null; jogo = R.novo(); hist = [R.chave(jogo)]; feitos = []; legais = R.legais(jogo); acabou = null; sel = null; dicaL = null; refazMarcas = true; montar(); }
    /* ---- contra um amigo ---- */
    function comRival(id, nome, lado) { zerar(); rival = id; nomeRival = nome; EU = lado; ativa = true; irParaMesa(); dizer(EU > 0 ? "Você joga com as brancas. Comece!" : "Você joga com as pretas. Vez de " + nome + "."); }
    /* o que chega de fora só vale se for a vez dele e a jogada existir */
    function doRival(id, m) {
        if (id !== rival) return; if (m.sai) return semRival(nomeRival + " saiu da partida."); if (m.nova && acabou) { EU = -EU; zerar(); ativa = true; irParaMesa(); return dizer("Nova partida: agora você joga com as " + (EU > 0 ? "brancas. Comece!" : "pretas.")); }
        if (!Number.isInteger(m.l) || jogo.v * EU > 0 || acabou || m.n !== feitos.length + 1 || !legais.includes(m.l)) return; const g = aplicar(m.l, "rival"); toc(g.x ? 210 : 300); anunciar(g, true);
    }
    function semRival(t) { if (!rival) return; rival = null; EU = 1; semGuardar = true; zerar(); ativa = false; semGuardar = false; mudarBotoes(); carregar().catch(e => console.warn(e)).then(() => { if (t) { dizer(t); mostrarAlerta(t); } }); JM.amigos.mostrar(); }
    const mudarBotoes = () => { gid("xq-nova").textContent = rival ? "Revanche" : "Nova partida"; gid("xq-voltar").textContent = rival ? "Sair da partida" : "Voltar jogada"; gid("xq-dica").disabled = !!rival; };
    function nova() { if (rival) { if (!acabou) return dizer("Termine a partida ou toque em Sair da partida."); JM.amigos.enviar({ t: "xz", nova: 1 }, rival); EU = -EU; zerar(); ativa = true; irParaMesa(); return dizer("Revanche: agora você joga com as " + (EU > 0 ? "brancas. Comece!" : "pretas.")); } zerar(); ativa = false; comecar(); dizer("Nova partida. Você joga com as brancas: comece."); guardar(); }
    async function dica() {
        if (rival) return; if (acabou || jogo.v < 0) return dizer(acabou ? "A partida acabou. Toque em Nova partida." : "Espere a professora jogar."); const n = feitos.length; dizer("Procurando uma boa jogada…");
        const r = await pensar("dificil"); if (!r || n !== feitos.length) return; dicaL = r.lance; dicaAte = 9; sel = null; refazMarcas = true; dizer("Dica: " + NOMES[abs(jogo.c[R.de(dicaL)])] + " " + R.nome(R.de(dicaL)) + " para " + R.nome(R.para(dicaL)) + ".");
    }
    function mudarNivel(n, calado) { if (!R.NIVEIS[n]) return; nivel = n; for (const b of document.querySelectorAll("[data-nivel]")) { b.classList.toggle("on", b.dataset.nivel === n); b.setAttribute("aria-pressed", b.dataset.nivel === n); } if (!calado) { dizer("Nível: " + { facil: "fácil", medio: "médio", dificil: "difícil" }[n] + "."); guardar(); } }
    /* ao entrar com a senha: continua a partida guardada (se ainda não começou outra) */
    async function carregar() {
        if (rival) return; if (feitos.length) return guardar(); const d = await regLer(12); if (!d || feitos.length) return; mudarNivel(d.nivel, true);
        for (const l of d.lances || []) { if (acabou || !legais.includes(l)) break; aplicar(l, "ja"); }
        if (!feitos.length) return; ativa = !acabou; dizer(acabou ? "A última partida acabou. Toque em Nova partida." : jogo.v > 0 ? "Partida retomada. Sua vez." : "Partida retomada. A professora está pensando…"); if (!acabou && jogo.v < 0) vezDela();
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: PEGAR, ARRASTAR E SOLTAR               */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* h = mão, controle (mod_08) ou o mouse: rp/rd = raio; dedo/pol = pontas do indicador e do polegar */
    const pontoMao = h => h.mouse ? null : h.dedo && h.pol ? mul(add(h.dedo, h.pol), .5) : h.dedo ? null : h.rp;
    const perto = p => p && abs(p[0] - OX) < .45 && abs(p[2] - OZ) < .34 && p[1] > TOPO - .04 && p[1] < TOPO + .17;
    const destinos = s => legais.filter(l => R.de(l) === s), lance = (a, b) => destinos(a).find(l => R.para(l) === b);   /* a 1ª promoção da lista é a dama */
    function noTampo(h, y) { if (!h.rp || h.rd[1] > -.02) return null; const t = (y - h.rp[1]) / h.rd[1]; return t > 0 ? add(h.rp, mul(h.rd, t)) : null; }
    /* o que o raio acerta primeiro: uma peça ou uma casa vazia */
    function mirar(h) {
        const pl = noTampo(h, TOPO); if (!pl) return null; let m = null; const tp = len(sub(pl, h.rp)), bom = p => p.cor * EU > 0 && legais.some(l => R.de(l) === p.casa);   /* com peças enfileiradas, vale a que pode jogar */
        for (const p of pecas) { if (p.casa < 0 || segura && segura.p === p) continue; const pior = bom(p) ? 0 : .14; for (const k of [.15, .4, .65, .9]) { const c = add(p.pos, [0, ALT[p.tipo] * k, 0]), v = sub(c, h.rp), t = dot(v, h.rd); if (t < 0 || t > tp + .05) continue; if (len(sub(v, mul(h.rd, t))) < (k < .3 ? .021 : .0145) && (!m || t + pior < m.n)) m = { s: p.casa, t, n: t + pior }; } }
        if (m) return m; const s = casaEm(pl[0], pl[2]); return s < 0 ? null : { s, t: tp };
    }
    /* peça do aluno mais próxima dos dedos */
    function aoAlcance(q) { let m = null, d = .036; for (const p of pecas) if (p.casa >= 0 && p.cor * EU > 0) { const x = hypot(p.pos[0] - q[0], p.pos[2] - q[2]); if (x < d && q[1] < p.pos[1] + ALT[p.tipo] + .035) { d = x; m = p; } } return m; }
    function pegar(h) {
        if (!naSala()) return false;
        if (segura) return segura.h === h; const q = pontoMao(h), mao = perto(q); if (!mao && h.ponto) return false;
        const m = mao ? null : mirar(h); if (!mao && (!m || m.t > (h.mouse ? 2.4 : 3))) return false;
        const p = mao ? aoAlcance(q) : viva(m.s), s = mao ? casaEm(q[0], q[2]) : m.s;
        if (acabou) { dizer("A partida acabou. Toque em Nova partida."); return true; }
        if (jogo.v * EU < 0) { if (p) dizer(rival ? "Espere: é a vez de " + nomeRival + "." : "Espere: a professora está pensando."); return true; }
        if (sel !== null && !(p && p.cor * EU > 0)) { const l = lance(sel, s); if (l !== undefined) { jogar(l); return true; } }
        if (!p || p.cor * EU < 0) { if (sel !== null) { sel = null; refazMarcas = true; } return true; }
        comecar(); segura = { p, h, mao, antes: sel === p.casa, y: mao ? min(q[1] - p.pos[1], ALT[p.tipo]) : 0, dx: mao ? 0 : null }; h.peca = p; sel = p.casa; dicaL = null; refazMarcas = true; toc(420, .06);
        if (!destinos(sel).length) dizer("Essa peça não tem jogada agora." + (R.xeque(jogo) ? " Seu rei está em xeque." : "")); return true;
    }
    function soltar(h) {
        if (!segura || segura.h !== h) return; const { p, antes } = segura, s = segura.sobre; h.peca = null; segura = null; refazMarcas = true;
        const l = s >= 0 ? lance(p.casa, s) : undefined; if (l !== undefined) return jogar(l, true);
        voa(p, .2, 0); if (s === p.casa || s === undefined) { if (antes) sel = null; toc(300, .05); return; }
        sel = null; toc(130, .1); if (destinos(p.casa).length) dizer(R.xeque(jogo) ? "Não pode: seu rei está em xeque." : "Essa jogada não vale. As luzes mostram as casas permitidas.");
    }
    /* chamado pelo mod_08 em cada quadro do VR: realce e comprimento do raio */
    function apontar(h) {
        h.xq = null; if (!naSala()) return null; if (h.peca) return segura && !segura.mao && segura.ponto ? len(sub(segura.ponto, h.rp)) : null;
        const q = pontoMao(h); if (perto(q)) { h.xq = aoAlcance(q); return null; } if (h.ponto) return null;
        const m = mirar(h); if (!m || m.t > 3) return null; const p = viva(m.s); h.xq = p && p.cor * EU > 0 ? p : null; return m.t;
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: ANIMAÇÃO E LUZES DAS CASAS             */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function luzes() {
        for (const g of Object.values(marcas)) for (const it of g) it.oculto = true; const n = {}, poe = (k, s, y) => { const it = marcas[k][n[k] = n[k] === undefined ? 0 : n[k] + 1]; if (it) { it.oculto = false; it.M = trs([centro(s)[0], TOPO + (y || .0028), centro(s)[2]]); } };
        const u = feitos[feitos.length - 1]; if (u) { poe("ultimo", R.de(u.l)); poe("ultimo", R.para(u.l)); }
        if (sel !== null) { poe("sel", sel, .0034); for (const s of new Set(destinos(sel).map(R.para))) poe(viva(s) ? "toma" : "livre", s, .0034); }
        if (dicaL !== null) { poe("sel", R.de(dicaL), .0034); poe("sel", R.para(dicaL), .0034); }
        if (!acabou && R.xeque(jogo)) poe("xeque", R.rei(jogo.c, jogo.v), .003); if (segura && segura.sobre >= 0 && lance(segura.p.casa, segura.sobre) !== undefined) poe("sel", segura.sobre, .0036);
    }
    function animar(dt) {
        if (segura && !naSala()) largar();
        if (segura) {
            const { p, h, mao } = segura; if (!h.mouse && !(JM.maos && [...JM.maos.values()].includes(h))) largar();
            else {
                const q = mao ? pontoMao(h) : noTampo(h, TOPO + .03); let a = null; if (q) a = mao ? [q[0], max(TOPO + .003, q[1] - segura.y), q[2]] : [clamp(q[0], OX - .42, OX + .42), TOPO + .03, clamp(q[2], OZ - .3, OZ + .3)];
                if (a) { segura.ponto = a; p.pos = mix3(p.pos, a, 1 - Math.exp(-dt * 32)); const s = !mao || a[1] < TOPO + .2 ? casaEm(a[0], a[2]) : -1; if (s !== segura.sobre) { segura.sobre = s; refazMarcas = true; } }
            }
        }
        const tocadas = JM.maos ? [...JM.maos.values()].map(h => h.xq) : [];
        for (const p of pecas) {
            if (p.t < 1) { p.t = min(1, p.t + dt / p.seg); if (p.t >= 0 && !(segura && segura.p === p)) { const k = p.t * p.t * (3 - 2 * p.t); p.pos = add(mix3(p.ini, p.fim, k), [0, sin(PI * k) * p.arco, 0]); if (p.t >= 1 && p.arco) toc(260, .13); } if (p.t < 1 && p.seg > .9) JM.prof.varinha = add(p.pos, [0, .06, 0]); else if (p.t >= 1 && p.seg > .9) { JM.prof.varinha = null; p.seg = .5; } }
            p.it.M = trs(p.pos, RQ[p.cor]); p.it.hi = jogo.v * EU > 0 && (tocadas.includes(p) || segura && segura.p === p) ? .5 : 0;
        }
        if (dicaL !== null && (dicaAte -= dt) < 0) { dicaL = null; refazMarcas = true; } if (refazMarcas) { refazMarcas = false; luzes(); }
        /* a professora fica à mesa enquanto o aluno está por perto e a partida segue */
        const al = JM.emVR && JM.cabeca ? JM.cabeca.p : JM.cam.p, d = hypot(al[0] - OX, al[2] - OZ); JM.prof.mesas.xadrez = ativa && !rival && naSala() && d < (JM.prof.mesas.xadrez ? 2.6 : 1.9); JM.prof.olhar = pensando && d < 5 ? [OX, TOPO, OZ] : null;
        JM.xadrez.alunoNaMesa = naSala() && d < 1.15;
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: MOUSE E TOQUE (fora do VR), BOTÕES E REGISTRO */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function ligarMouse() {
        const h = { mouse: true }, cv = JM.cv, raio = e => Object.assign(h, JM.raioTela(e.clientX, e.clientY)); let id = null;
        cv.addEventListener("pointerdown", e => { if (JM.emVR || id !== null) return; raio(e); if (pegar(h)) { JM.ia.som(); id = e.pointerId; cv.setPointerCapture(id); e.stopImmediatePropagation(); } }, true);
        cv.addEventListener("pointermove", e => { if (id === null) { if (e.pointerType === "mouse" && !JM.emVR && !e.buttons) { raio(e); const m = naSala() && mirar(h), p = m && m.t < 2.4 && viva(m.s); cv.style.cursor = p && p.cor * EU > 0 && jogo.v * EU > 0 && !acabou ? "grab" : ""; } return; } if (e.pointerId === id) { raio(e); e.stopImmediatePropagation(); } }, true);
        const solta = e => { if (e.pointerId !== id) return; id = null; e.stopImmediatePropagation(); if (e.type === "pointercancel") largar(); else soltar(h); }; cv.addEventListener("pointerup", solta, true); cv.addEventListener("pointercancel", solta, true);
    }
    function irParaMesa() {
        JM.cenarios.ir("jogos", { lugar: [OX, OZ + .64 * EU, EU > 0 ? 0 : PI] }); mudarBotoes(); comecar(); if (!JM.emVR) { Object.assign(JM.cam, { yaw: EU > 0 ? 0 : PI, pit: -.66, fixa: 1.55 }); JM.cam.p = [OX, 1.55, OZ + .8 * EU]; JM.tela.esconder(true); }
        dizer(acabou ? "A partida acabou. Toque em Nova partida." : jogo.v * EU > 0 ? "Sua vez: pegue uma peça." : rival ? "Vez de " + nomeRival + "." : "A professora está pensando…");
    }
    /* levanta da mesa. Com amigo, a partida acaba; com a Flora ela fica guardada e continua ao voltar */
    function sair() { largar(); if (rival) { JM.amigos.enviar({ t: "xz", sai: 1 }, rival); semRival("Você saiu da partida."); } ativa = false; const s = JM.cam.p[2] < OZ ? -1 : 1; if (!JM.emVR && sentado()) { JM.cam.fixa = null; JM.cam.p = [OX, JM.cam.p[1], OZ + 1.5 * s]; JM.cam.pit = -.12; } }
    const sentado = () => !!JM.cam.fixa && naSala() && hypot(JM.cam.p[0] - OX, JM.cam.p[2] - OZ) < 1.1;
    JM.xadrez = {
        sair, get sentado() { return sentado() || !!rival; },
        arquivo: "mod_12_xadrez_regras.js", pegar, soltar, apontar, irParaMesa, nova, voltar, dica, nivel: mudarNivel, peca, arrumar() { largar(); for (const p of pecas) { p.pos = casaDe(p); p.t = 1; } refazMarcas = true; }, alunoNaMesa: false, comRival, doRival, semRival, get rival() { return rival; },
        /* texto que vai junto com as perguntas para a IA, para ela poder comentar a partida */
        contexto() { if (rival) return " O usuário está jogando xadrez com um amigo, não com você. Posição em FEN: " + R.paraFen(jogo) + ". Só fale da partida se ele perguntar."; if (!feitos.length) return ""; return " Você e o aluno têm uma partida de xadrez no salão: ele joga com as brancas e você com as pretas. Posição em FEN: " + R.paraFen(jogo) + ". Último lance: " + descrever(feitos[feitos.length - 1]) + "." + (acabou ? " A partida acabou (" + acabou + ")." : "") + " Só fale da partida se ele perguntar."; },
        /* para os testes */ get estado() { return { fen: R.paraFen(jogo), lances: feitos.length, acabou, sel, pensando, nivel, ativa }; }, centro, get pecas() { return pecas; }
    };
    JM.registrar("xadrez", 85, async function () {
        const s = document.currentScript || document.querySelector('script[src^="mod_12_xadrez"]'); if (s) JM.xadrez.arquivo = s.getAttribute("src");
        RQ[1] = qAxis(Y, PI / 2 - .6); RQ[-1] = qAxis(Y, -PI / 2 - .6);   /* cavalos olham para o adversário, um pouco de lado para mostrar o perfil */
        JM.adicionar(JM.mesh(mesa), trs([OX, 0, OZ]), { nome: "mesa de xadrez", cen: "salao" });
        JM.adicionar(JM.mesh(b => { b.mat(0xffffff, .5, 0, T.quadro); b.poly([[-MEIO, TOPO + .002, MEIO], [MEIO, TOPO + .002, MEIO], [MEIO, TOPO + .002, -MEIO], [-MEIO, TOPO + .002, -MEIO]], Y, [[0, 1], [1, 1], [1, 0], [0, 0]]); }), trs([OX, 0, OZ]), { nome: "tabuleiro", cen: "salao", tex: JM.canvasTex(pintura()), brilho: -.06 });
        for (const q of [1, -1]) for (let t = 1; t <= 6; t++) malha[t * q] = JM.mesh(b => peca(b, t, q > 0));
        const quadro = (cor, e, w) => JM.mesh(b => { b.mat(cor, .6, 0, 0, e); const m = CASA / 2 - w / 2 - .001; for (const k of [-1, 1]) { b.box(k * m, 0, 0, w, .0008, CASA - .002, .0001); b.box(0, 0, k * m, CASA - .002, .0008, w, .0001); } }), disco = JM.mesh(b => b.mat(0x22c04a, .6, 0, 0, .3).cyl([0, -.0004, 0], [0, .0006, 0], .0125, .0125, 24));
        const varias = (m, n) => Array.from({ length: n }, () => JM.adicionar(m, null, { nome: "xadrez luz", oculto: true, cen: "salao" }));
        marcas = { ultimo: varias(quadro(0xd98a2b, .22, .004), 2), sel: varias(quadro(0xffe08a, .7, .0045), 3), livre: varias(disco, 28), toma: varias(quadro(0x22c04a, .35, .0055), 16), xeque: varias(quadro(0xff3b2f, .8, .006), 1) };
        montar(); JM.ganchos.push(animar); ligarMouse(); mudarNivel(nivel, true);
        gid("xq-ir").onclick = irParaMesa; gid("xq-nova").onclick = nova; gid("xq-voltar").onclick = () => { if (!rival) return voltar(); JM.amigos.enviar({ t: "xz", sai: 1 }, rival); semRival("Você saiu da partida."); }; gid("xq-dica").onclick = dica; for (const b of document.querySelectorAll("[data-nivel]")) b.onclick = () => mudarNivel(b.dataset.nivel);
        document.addEventListener("erp:liberado", () => carregar().catch(e => console.warn("Partida guardada ilegível:", e.message)));
        document.addEventListener("jogo:restaurado", () => { if (!feitos.length) carregar().catch(e => console.warn(e)); });
        document.addEventListener("erp:bloqueado", () => { zerar(); ativa = false; });
    });
})();
