/* =====================================================================
   salamagia — mod_19_arena.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Arena: duelo de feitiços contra a professora, no círculo de duelo da área externa (mod_41). O jogador desenha no ar com a pinça dos dedos (ou o gatilho do controle; fora do
   VR, com o dedo ou o mouse na tela). O desenho é reconhecido aqui mesmo, sem IA e sem internet.
     risco reto = Faísca   círculo = Escudo   triângulo = Fogo   zigue-zague = Gelo
   A luta é programada (nunca usa IA). Três níveis: vencer o 1 ensina o Fogo, o 2 ensina o Gelo e o 3 dá o troféu.
   Com a telinha aberta, ou com o menu do Quest na frente, o duelo fica em pausa.
   Contra um amigo (mod_21): comRival. Cada aparelho calcula só os golpes no próprio jogador e avisa o outro.
   Uso: JM.arena.comecar(nivel)  .treinar()  .parar()  .contexto()   JM.arena.pegar(h) / soltar(h) = começa e termina um traço (mod_08)
   O = centro do círculo: tudo na luta é medido a partir dele. A Flora fica ao norte (z menor) e o jogador ao sul.
   Quem sai do círculo (mais de LONGE metros) sai do duelo.   Progresso: opção "arena" (0 a 3), neste aparelho, sem senha.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, T, B } = JM, gl = JM.gl, { sin, cos, PI, min, max, abs, hypot, add, sub, mul, dot, cross, len, norm, mix3, clamp, qFromTo, trs, X, Y, Z, Q0 } = M, O = [JM.CIRCULOS.fora.p[0], 0, JM.CIRCULOS.fora.p[1]], LONGE = 7, CASA = -3.1;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: FEITIÇOS E NÍVEIS (ajuste fino aqui)   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* v = metros por segundo; espera = segundos até poder repetir; prende = segundos sem lançar feitiço; vence = nível que ensina */
    const FEITICOS = {
        faisca: { nome: "Faísca", ic: "⚡", traco: "risco reto", cor: 0xffd84a, v: 8, dano: 10, espera: .5, raio: .05, vence: 0 },
        escudo: { nome: "Escudo", ic: "🛡️", traco: "círculo", cor: 0x58b6ff, dura: 3, espera: 4, vence: 0 },
        fogo: { nome: "Fogo", ic: "🔥", traco: "triângulo", cor: 0xff5a1a, v: 5.2, dano: 22, espera: 1.4, raio: .1, vence: 1 },
        gelo: { nome: "Gelo", ic: "❄️", traco: "zigue-zague", cor: 0x9fe8ff, v: 6.5, dano: 8, espera: 2.2, raio: .075, prende: 2, vence: 2 }
    };
    /* tele = segundos que ela leva desenhando (dá tempo de reagir); pausa = entre feitiços; defende = chance de se proteger; forca = multiplica o dano */
    const NIVEIS = [null,
        { nome: "Aprendiz", usa: ["faisca", "faisca", "fogo"], tele: 1.5, pausa: [2.2, 3.4], defende: .2, anda: .45, forca: .6 },
        { nome: "Feiticeira", usa: ["faisca", "fogo", "fogo", "gelo"], tele: 1.15, pausa: [1.5, 2.6], defende: .36, anda: .75, forca: .68 },
        { nome: "Grã-mestra", usa: ["faisca", "fogo", "gelo"], tele: .95, pausa: [1.3, 2.3], defende: .48, anda: 1.05, forca: .78 }];
    const FALAS = {
        comeca: ["Varinhas a postos. Mostre o que aprendeu!", "Vamos ver se o seu traço está firme.", "Sem piedade desta vez. Preparado?"],
        acerta: ["Peguei você!", "Cuidado com a guarda.", "Desenhe o círculo para se defender!"],
        leva: ["Ai! Boa mira.", "Muito bem, essa doeu.", "Olha só, está aprendendo."],
        perde: ["Foi por pouco. Respire e tente de novo.", "Hoje eu venci. Quer a revanche?"]
    }, sorteio = l => l[Math.random() * l.length | 0], entre = (a, b) => a + Math.random() * (b - a);

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: RECONHECER O DESENHO                   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const dist = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s); };
    /* n pontos à mesma distância ao longo do traço (2D ou 3D) */
    function iguais(P, n) {
        let L = 0; for (let i = 1; i < P.length; i++) L += dist(P[i], P[i - 1]); const r = [P[0].slice()], passo = L / (n - 1); let falta = passo, i = 1, a = P[0];
        while (r.length < n - 1 && i < P.length) { const d = dist(P[i], a); if (d >= falta && d > 0) { const k = falta / d; a = a.map((x, j) => x + (P[i][j] - x) * k); r.push(a); falta = passo; } else { falta -= d; a = P[i++]; } }
        while (r.length < n) r.push(P[P.length - 1].slice()); return r;
    }
    const alisar = P => P.map((p, i) => i && i < P.length - 1 ? p.map((x, j) => (P[i - 1][j] + 2 * x + P[i + 1][j]) / 4) : p);
    /* pontos 2D -> nome do feitiço ou null. Não depende do tamanho, da inclinação nem do sentido do desenho. */
    /* se não entender, tenta de novo sem a sobra do começo ou do fim do traço */
    function reconhecer(P) { if (P.length < 5) return null; const Q = iguais(P, 60); for (const [a, b] of [[0, 60], [8, 60], [0, 52], [8, 52], [16, 60], [0, 44]]) { const r = ler1(Q.slice(a, b)); if (r) return r; } return null; }
    function ler1(P) {
        if (P.length < 5) return null; const Q = alisar(alisar(iguais(P, 48))); let L = 0, A = 0; for (let i = 1; i < Q.length; i++) L += dist(Q[i], Q[i - 1]); if (!L) return null;
        const vao = dist(Q[0], Q[47]); if (vao / L > .88) return "faisca";
        /* curvas: soma as que viram para o mesmo lado; quando muda de lado começa outra */
        const C = iguais(Q, 26), viradas = []; let ant = null; const giros = [];
        for (let i = 1; i < C.length; i++) { const g = Math.atan2(C[i][1] - C[i - 1][1], C[i][0] - C[i - 1][0]); if (ant !== null) { let d = g - ant; d -= 2 * PI * Math.round(d / (2 * PI)); giros.push(d); const u = viradas[viradas.length - 1]; if (u && u.s === Math.sign(d)) u.v += abs(d); else viradas.push({ s: Math.sign(d), v: abs(d) }); } ant = g; }
        /* tremidas pequenas não contam como virada: junta com as vizinhas */
        const fortes = []; for (const v of viradas) { if (v.v < .5) continue; const u = fortes[fortes.length - 1]; if (u && u.s === v.s) u.v += v.v; else fortes.push({ s: v.s, v: v.v }); } const grandes = fortes.filter(v => v.v > .95);
        if (grandes.length >= 2 && vao / L > .12) return "gelo";
        const total = max(0, ...fortes.map(v => v.v)); if (total < 3 || vao / L > .3) return null;
        for (let i = 0; i < 48; i++) { const a = Q[i], b = Q[(i + 1) % 48]; A += a[0] * b[1] - b[0] * a[1]; } const redondo = 4 * PI * abs(A / 2) / (L + vao) ** 2;
        /* quanto das curvas está em poucas quinas: no triângulo, quase tudo */
        const g = giros.map(abs), j = g.map((x, i) => x + (g[i + 1] || 0)); let quinas = 0; for (let k = 0; k < 3; k++) { const i = j.indexOf(max(...j)); if (j[i] > .7) quinas += j[i]; for (let q = i - 1; q <= i + 1; q++) if (q >= 0 && q < j.length) j[q] = 0; }
        const canto = quinas / (g.reduce((a, b) => a + b, 0) || 1);
        return redondo < .7 && canto > .4 || redondo < .8 && canto > .62 ? "fogo" : redondo > .55 ? "escudo" : null;
    }
    /* desenho de cada feitiço, para ela traçar no ar e para o placar */
    const FORMA = {
        faisca: [[-1, -.25], [1, .25]], escudo: Array.from({ length: 33 }, (_, i) => [sin(i / 32 * 2 * PI), cos(i / 32 * 2 * PI)]),
        fogo: [[0, 1], [.95, -.7], [-.95, -.7], [0, 1]], gelo: [[-1, .6], [-.35, -.6], [.35, .6], [1, -.6]]
    };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: LUZES DOS FEITIÇOS (fitas, bolas, escudos, placar) E SOM */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const NP = 48, LADOS = 5, na = (mesh, nome, mais) => JM.adicionar(mesh, null, Object.assign({ nome, cen: "fora", oculto: true }, mais));
    /* fita: um tubo fininho que é refeito a cada quadro na mesma memória, para gastar um desenho só */
    function novaFita() {
        const monta = (b, P, r, cor) => b.mat(cor, .5, 0, 0, .95).tube(iguais(P, NP), r, LADOS), it = na(JM.mesh(b => monta(b, [[0, 0, 0], [0, 0, 1]], .005, 0xffffff)), "traco");
        return { it, por(P, cor, r) { if (P.length < 2 || dist(P[0], P[P.length - 1]) + P.length * 1e-4 < 1e-3) { it.oculto = true; return; } const b = new B(); monta(b, P, r || .006, cor); gl.bindBuffer(gl.ARRAY_BUFFER, it.mesh.bufs[0]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(b.v)); it.oculto = false; }, tirar() { it.oculto = true; } };
    }
    let fitaDela = null, fitasMinhas = [], bolas = {}, voos = [], faiscas = [], discos = {}, trofeu = null, cv = null, cx = null, tex = null, marca = "", placares = [];
    const som = (de, ate, d, tipo, g) => { const a = JM.ia.som(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), v = a.createGain(); o.type = tipo || "sine"; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(max(20, ate), t + d); v.gain.setValueAtTime(g || .12, t); v.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(v).connect(a.destination); o.start(t); o.stop(t + d + .02); };
    const SONS = { faisca: () => som(900, 260, .16, "square", .06), fogo: () => som(260, 70, .45, "sawtooth", .1), gelo: () => som(1500, 2600, .35, "triangle", .08), escudo: () => som(320, 640, .3, "sine", .14), erro: () => som(190, 130, .14, "sine", .08), bate: () => som(150, 40, .28, "square", .11), para: () => som(700, 1100, .18, "triangle", .12), conta: () => som(520, 520, .12, "sine", .1), vence: () => { som(523, 523, .3, "triangle", .12); setTimeout(() => som(659, 659, .3, "triangle", .12), 160); setTimeout(() => som(784, 1046, .6, "triangle", .14), 320); } };
    function explodir(p, tipo, n) { for (const f of faiscas) { if (n <= 0) break; if (f.t > 0) continue; n--; f.t = f.T = entre(.3, .7); f.p = p.slice(); f.v = mul(norm([entre(-1, 1), entre(-.6, 1), entre(-1, 1)]), entre(.6, 2.2)); f.it.mesh = bolas[tipo]; f.it.oculto = false; } }
    function malhas() {
        for (const k in FEITICOS) bolas[k] = JM.mesh(b => b.mat(FEITICOS[k].cor, .4, 0, 0, 1).ball([0, 0, 0], 1, 10));
        fitaDela = novaFita(); fitasMinhas = [novaFita(), novaFita()];
        for (let i = 0; i < 8; i++) voos.push({ it: na(bolas.faisca, "feitico"), vivo: false }); for (let i = 0; i < 30; i++) faiscas.push({ it: na(bolas.faisca, "brasa"), t: 0 });
        const disco = JM.mesh(b => { b.mat(0x58b6ff, .4, 0, 0, 1.3).ring([0, 0, 0], .43, .45, .012, 40).ring([0, 0, 0], .3, .308, .008, 32); for (let i = 0; i < 6; i++) { const a = i * PI / 3, c = a + PI / 3 * 2; b.cyl([cos(a) * .43, sin(a) * .43, 0], [cos(c) * .43, sin(c) * .43, 0], .003, .003, 5); } });
        discos = { eu: na(disco, "escudo"), ela: na(disco, "escudo") };
        trofeu = na(JM.mesh(b => { b.mat(0x55555c, .9, 0, T.pedra).box(2.9, .45, -4.35, .42, .9, .42, .02); b.mat(0xe0b040, .25, .9).lathe([2.9, .9, -4.35], Y, [[0, .09], [.03, .09], [.05, .025], [.14, .02], [.18, .07], [.3, .11], [.34, .115]], 24); for (const s of [-1, 1]) b.tube([[2.9 + s * .1, 1.2, -4.35], [2.9 + s * .17, 1.18, -4.35], [2.9 + s * .16, 1.1, -4.35], [2.9 + s * .07, 1.06, -4.35]], .009, 8); b.mat(0xb48cff, .3, 0, 0, 1.2).ball([2.9, 1.32, -4.35], .045, 12); }), "trofeu"); trofeu.M = trs(O);
        cv = document.createElement("canvas"); cv.width = 1024; cv.height = 400; cx = cv.getContext("2d"); tex = JM.canvasTex(cv);
        const w = 1.75, y0 = 2.35, y1 = y0 + 2 * w * 400 / 1024, z = -5;
        /* um placar em cada ponta: o segundo só aparece para quem duela com um amigo do outro lado */
        placares = [0, PI].map((g, i) => { const gira = f => b => b.at([0, 0, 0], M.qAxis(Y, g), f); return [
            na(JM.mesh(gira(b => b.mat(0xffffff, .5, 0, T.cinema).poly([[-w, y0, z], [w, y0, z], [w, y1, z], [-w, y1, z]], Z, [[0, 1], [1, 1], [1, 0], [0, 0]]))), "placar", { oculto: !!i, tex }),
            na(JM.mesh(gira(b => { b.mat(0x4a2c18, .6, 0, T.madeira); for (const s of [-1, 1]) { b.box(s * (w + .04), (y0 + y1) / 2, z - .02, .08, y1 - y0 + .16, .08, .01); b.box(0, s > 0 ? y1 + .04 : y0 - .04, z - .02, 2 * w, .08, .08, .01).box(s * (w + .04), y0 / 2, z - .02, .13, y0, .13, .01); } b.box(0, (y0 + y1) / 2, z - .05, 2 * w + .1, y1 - y0 + .1, .04, .005); })), "placar", { oculto: !!i })]; }); for (const it of placares.flat()) it.M = trs(O);
    }
    /* só redesenha quando algo muda */
    function placar() {
        const m = [E.fase, E.nivel, nomeRival, !!rival, Math.ceil(E.eu.vida), Math.ceil(E.ela.vida), recado, vencido, E.eu.preso > 0, pausado()].join("|"); if (m === marca) return; marca = m;
        const F = "Georgia,serif"; cx.fillStyle = "#150d1c"; cx.fillRect(0, 0, 1024, 400); cx.textBaseline = "middle"; const luta = E.fase === "duelo" || E.fase === "contagem" || E.fase === "fim";
        if (luta) for (const [x, nome, vida, cor, dir] of [[40, "VOCÊ", E.eu.vida, "#4fd07a", 0], [574, (rival ? nomeRival : JM.prof.nome.replace("Professora ", "")).toUpperCase(), E.ela.vida, "#e0566f", 1]]) {
            cx.fillStyle = "#f7f2e0"; cx.font = "bold 40px " + F; cx.textAlign = dir ? "right" : "left"; cx.fillText(nome, dir ? x + 410 : x, 44); cx.fillStyle = "#3a2a44"; cx.beginPath(); cx.roundRect(x, 74, 410, 40, 12); cx.fill();
            const l = 410 * clamp(vida / 100, 0, 1); if (l > 4) { cx.fillStyle = cor; cx.beginPath(); cx.roundRect(dir ? x + 410 - l : x, 74, l, 40, 12); cx.fill(); }
        } else { cx.fillStyle = "#f5d27a"; cx.font = "bold 56px " + F; cx.textAlign = "center"; cx.fillText("Arena de feitiços", 512, 70); }
        cx.textAlign = "center"; cx.fillStyle = "#f5d27a"; cx.font = "bold 46px " + F; cx.fillText(pausado() && luta ? "Em pausa: feche a telinha" : recado, 512, 178, 980);
        /* os feitiços e os desenhos */
        const l = Object.keys(FEITICOS); l.forEach((k, i) => { const f = FEITICOS[k], ok = sabe(k), x = 128 + i * 256; cx.globalAlpha = ok ? 1 : .35; cx.strokeStyle = "#" + f.cor.toString(16).padStart(6, "0"); cx.lineWidth = 7; cx.lineJoin = cx.lineCap = "round"; cx.beginPath(); FORMA[k].forEach(([a, b], j) => cx[j ? "lineTo" : "moveTo"](x + a * 38, 276 - b * 38)); cx.stroke(); cx.fillStyle = "#f7f2e0"; cx.font = "34px " + F; cx.fillText(ok ? f.nome : "Nível " + f.vence, x, 356); cx.globalAlpha = 1; });
        tex.atualizar();
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: O DUELO                                */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* fase: "livre" (só desenhar), "treino", "contagem", "duelo", "fim" */
    const novo = () => ({ vida: 100, escudo: null, preso: 0, espera: {} });
    const LIVRE = "Desenhe um feitiço no ar";
    let E = { fase: "livre", nivel: 1, eu: novo(), ela: novo() }, vencido = 0, recado = LIVRE, entrou = false, rival = null, nomeRival = "", t0 = 0, mente = null, clarao = 0, ultFala = 0;
    const gid = i => document.getElementById(i), olho = () => JM.emVR && JM.cabeca ? JM.cabeca.p : JM.cam.p, naArena = () => { const p = olho(); return JM.cenario === "fora" && hypot(p[0] - O[0], p[2] - O[2]) < LONGE; };
    const frente = () => JM.emVR && JM.cabeca ? JM.cabeca.olhar : M.qRot(M.qMul(M.qAxis(Y, JM.cam.yaw), M.qAxis(X, JM.cam.pit)), [0, 0, -1]);
    /* contra um amigo não há pausa: o jogo dele não para */
    const pausado = () => !rival && !!(JM.menu && JM.menu.aberto && !JM.emVR) || !rival && !gid("tela").classList.contains("mini") || !rival && !!(JM.sessao && JM.sessao.visibilityState && JM.sessao.visibilityState !== "visible");
    /* lugar da cabeça do adversário: a professora ou o amigo */
    const cabecaDela = () => rival ? JM.amigos.cabecaDe(rival) || add(O, [0, 1.6, -2.6 * lado]) : add(JM.PROF_LUGAR, [0, 1.6, 0]); let lado = 1;
    const peito = () => add(cabecaDela(), [0, -.42, 0]), sabe = k => !!rival || FEITICOS[k].vence <= vencido;
    const falar = (l, sempre) => { const ja = performance.now(); if (!sempre && ja - ultFala < 9000) return; ultFala = ja; const t = Array.isArray(l) ? sorteio(l) : l; try { JM.aula.comentar("Arena", t); } catch (e) { console.warn(e); } };
    function zerar() { for (const v of voos) { v.vivo = false; v.it.oculto = true; } for (const q of ["eu", "ela"]) discos[q].oculto = true; fitaDela.tirar(); mente = null; JM.prof.varinha = null; }
    function mostrar() {
        const luta = E.fase === "duelo" || E.fase === "contagem"; gid("ar-estado").textContent = rival ? "Duelo com " + nomeRival + "." : luta ? "Duelo em pausa. Esconda a telinha para continuar." : vencido >= 3 ? "Você venceu os três níveis. O troféu está ao lado do círculo." : "Nível " + (vencido + 1) + ": " + NIVEIS[vencido + 1].nome + (vencido < 2 ? ". Vencer ensina um feitiço novo." : ". Vencer dá o troféu.");
        gid("ar-parar").disabled = E.fase === "livre" && !rival; gid("ar-parar").textContent = rival ? "⏹ Sair do duelo" : "⏹ Parar"; gid("ar-treino").disabled = !!rival; gid("ar-duelo").textContent = rival ? "🔁 Revanche" : "⚔️ Começar o duelo"; gid("ar-duelo").disabled = !!rival && E.fase !== "fim" && E.fase !== "livre"; for (const b of document.querySelectorAll("[data-ar-nivel]")) { const n = +b.dataset.arNivel; b.disabled = n > vencido + 1; b.classList.toggle("on", n === E.nivel); }
        const cx = gid("ar-feiticos"); cx.textContent = ""; for (const k in FEITICOS) { const f = FEITICOS[k], p = document.createElement("p"); p.textContent = f.ic + " " + f.nome + ": " + (sabe(k) ? f.traco : "vença o nível " + f.vence + " para aprender"); cx.append(p); }
        if (trofeu) trofeu.oculto = vencido < 3;
    }
    function preparar(fase) { zerar(); E = { fase, nivel: E.nivel, eu: novo(), ela: novo() }; JM.ia.som(); entrou = naArena(); if (rival) irParaOLado(); else JM.cenarios.ir("fora", { lugar: [O[0], O[2] + 2.6, 0], pit: .06 }); JM.tela.menu(false); JM.tela.esconder(true); JM.tela.mudou(); mostrar(); }
    /* ---- contra um amigo ---- cada aparelho decide se o próprio jogador foi atingido e avisa o outro; assim quem desvia, desvia de verdade */
    function irParaOLado() { const g = lado > 0 ? 0 : PI; JM.cenarios.ir("fora", { lugar: [O[0], O[2] + (JM.emVR ? 2.6 : 2.9) * lado, g], pit: 0 }); }
    function comRival(id, nome, l) { rival = id; nomeRival = nome; lado = l; devolver(); rodada(); }
    function rodada() { preparar("contagem"); t0 = 4.5; recado = "Prepare-se"; }
    /* durante o duelo ela sai do portão e fica no círculo; contra um amigo é a juíza, do lado de fora. A metade do adversário fica fechada para andar */
    let casa = null, muro = null;
    function ajeitar() {
        if (E.fase === "livre" && !casa) return; if (JM.prof.lar !== casa) { casa = JM.prof.lar = rival ? [O[0] - 4.7, 0, O[2]] : [O[0], 0, O[2] + CASA]; JM.prof.rumo = rival ? PI / 2 : 0; JM.prof.chega = 0; muro = null; }
        const luta = E.fase === "duelo" || E.fase === "contagem" || E.fase === "treino"; if (luta && !(muro && JM.obstaculos.includes(muro))) JM.obstaculos.push(muro = lado > 0 ? [O[0] - 5, O[2] - 5.4, O[0] + 5, O[2] - .2] : [O[0] - 5, O[2] + .2, O[0] + 5, O[2] + 5.4]); else if (!luta) abrir();
    }
    const abrir = () => { const i = JM.obstaculos.indexOf(muro); if (i >= 0) JM.obstaculos.splice(i, 1); muro = null; };
    function devolver() { abrir(); if (casa && JM.prof.lar === casa) { const c = JM.salas.fora.prof; JM.prof.lar = c.slice(0, 3); JM.prof.rumo = c[3]; JM.prof.chega = 0; } casa = null; }
    const p3 = v => Array.isArray(v) && v.length === 3 && v.every(x => Number.isFinite(x) && abs(x) < 62);
    function doRival(id, m) {
        if (id !== rival) return; if (m.tr !== undefined) return tracoDoRival(id, p3(m.tr) && len(sub(m.tr, cabecaDela())) < 2.5 ? m.tr : null); if (m.sai) return semRival(nomeRival + " saiu do duelo."); if (m.nova) { if (E.fase === "fim" || E.fase === "livre") rodada(); return; } if (E.fase !== "duelo" && E.fase !== "contagem") return;
        if (m.f && FEITICOS[m.f] && p3(m.p) && len(sub(m.p, cabecaDela())) < 2.5) {
            const f = FEITICOS[m.f], ja = performance.now(); if (!m.d || !p3(m.d) || ja - (E.ela["u" + m.f] || -1e4) < f.espera * 700) return; E.ela["u" + m.f] = ja;   /* não aceita feitiço mais rápido que o permitido */
            if (m.f === "escudo") return erguer("ela", mul(norm(m.p.map((x, i) => x - cabecaDela()[i])), .72), norm(m.d)); lancar("ela", m.f, m.p, add(m.p, m.d));
        } else if (Number.isFinite(m.v) && E.fase === "duelo") { const antes = E.ela.vida; E.ela.vida = clamp(m.v, 0, antes); if (FEITICOS[m.q]) { explodir(add(cabecaDela(), [0, -.35, 0]), m.q, 12); SONS.bate(); if (m.q === "gelo") E.ela.preso = FEITICOS.gelo.prende; } if (E.ela.vida <= 0) acabar(true); }
    }
    function semRival(t) { if (!rival) return; rival = null; nomeRival = ""; lado = 1; parar(); if (t) mostrarAlerta(t); JM.amigos.mostrar(); }
    function comecar(n) { if (rival) { JM.amigos.enviar({ t: "ar", nova: 1 }, rival); return rodada(); } E.nivel = clamp(n || E.nivel, 1, min(3, vencido + 1)); preparar("contagem"); t0 = 3.6; recado = "Prepare-se"; falar(FALAS.comeca[E.nivel - 1], true); }
    function treinar() { if (rival) return; preparar("treino"); recado = "Treino: desenhe um feitiço"; }
    function parar() { if (rival) { JM.amigos.enviar({ t: "ar", sai: 1 }, rival); return semRival("Você saiu do duelo."); } zerar(); E = { fase: "livre", nivel: E.nivel, eu: novo(), ela: novo() }; recado = LIVRE; devolver(); mostrar(); }
    async function acabar(ganhei) {
        zerar(); E.fase = "fim"; t0 = 6; const n = E.nivel; if (rival) { recado = ganhei ? "Você venceu!" : nomeRival + " venceu"; SONS[ganhei ? "vence" : "bate"](); falar(ganhei ? "Que duelo! A vitória é sua." : "Vitória de " + nomeRival + ". Quer a revanche?", true); return mostrar(); } if (!ganhei) { recado = "A professora venceu"; SONS.bate(); falar(FALAS.perde, true); mostrar(); return; }
        SONS.vence(); const sobe = n > vencido; if (sobe) { vencido = n; if (n < 3) E.nivel = n + 1; JM.opcao("arena", vencido); }
        const novoF = sobe && Object.values(FEITICOS).find(f => f.vence === n); recado = novoF ? "Você aprendeu " + novoF.nome + ": " + novoF.traco : sobe ? "O troféu é seu!" : "Você venceu!"; falar(novoF ? "Você venceu! Agora aprenda o feitiço " + novoF.nome + ". Desenhe um " + novoF.traco + "." : sobe ? "Você me venceu no nível mais alto. O troféu do círculo é seu!" : "Você venceu de novo. Parabéns!", true); mostrar();
    }
    /* quem = "eu" ou "ela" */
    function lancar(quem, tipo, de, para) { const v = voos.find(v => !v.vivo); if (!v) return; const f = FEITICOS[tipo]; Object.assign(v, { vivo: true, quem, tipo, p: de.slice(), v: mul(norm(sub(para, de)), f.v), t: 0 }); v.it.mesh = bolas[tipo]; v.it.oculto = false; SONS[tipo](); explodir(de, tipo, 4); if (quem === "eu" && rival) JM.amigos.enviar({ t: "ar", f: tipo, p: de, d: norm(v.v) }, rival); else if (quem === "eu" && E.fase === "duelo") ameaca(v); }
    function erguer(quem, p, n) { if (quem === "eu" && rival) JM.amigos.enviar({ t: "ar", f: "escudo", p: add(olho(), p), d: n }, rival); E[quem].escudo = { t: FEITICOS.escudo.dura, p, n, forca: 2 }; SONS.escudo(); }
    /* de cima a baixo do corpo: distância do ponto à linha vertical */
    const noCorpo = (p, topo, baixo) => hypot(p[0] - topo[0], p[1] - clamp(p[1], baixo, topo[1]), p[2] - topo[2]);
    function ferir(quem, v) {
        const f = FEITICOS[v.tipo], A = E[quem]; explodir(v.p, v.tipo, 12); SONS.bate(); if (quem === "eu") clarao = .22; if (E.fase !== "duelo" || rival && quem === "ela") return;
        A.vida = max(0, A.vida - f.dano * (rival ? .8 : quem === "eu" ? NIVEIS[E.nivel].forca : 1)); if (rival) JM.amigos.enviar({ t: "ar", v: A.vida, q: v.tipo }, rival); if (f.prende) { A.preso = f.prende * (quem === "eu" ? .7 : 1); if (quem === "ela" && mente) { mente.tipo = null; mente.t = f.prende + .4; fitaDela.tirar(); JM.prof.varinha = null; } if (quem === "eu") { largarTracos(); recado = "Congelado!"; } }
        if (A.vida <= 0) return acabar(quem === "ela"); if (!rival) falar(quem === "eu" ? FALAS.acerta : FALAS.leva);
    }
    function voar(dt) {
        for (const v of voos) {
            if (!v.vivo) continue; const f = FEITICOS[v.tipo], alvo = v.quem === "eu" ? "ela" : "eu", n = max(1, Math.ceil(f.v * dt / .06)); v.t += dt;
            for (let i = 0; i < n && v.vivo; i++) {
                const a = v.p, p = v.p = add(a, mul(v.v, dt / n)), S = E[alvo].escudo;
                if (S) { const c = centro(alvo), d0 = dot(sub(a, c), S.n), d1 = dot(sub(p, c), S.n); if (d0 > 0 && d1 <= 0 && len(sub(p, c)) < .58) { v.vivo = false; explodir(p, "escudo", 8); SONS.para(); S.forca -= v.tipo === "fogo" ? 2 : 1; if (S.forca <= 0) S.t = 0; break; } }
                const topo = alvo === "eu" ? olho() : cabecaDela(), gente = alvo === "eu" || rival; if (noCorpo(p, topo, gente ? topo[1] - 1 : .2) < (gente ? .22 : .3) + f.raio) { v.vivo = false; ferir(alvo, v); if (E.fase === "fim") return; break; }
                if (v.t > 3 || hypot(p[0] - O[0], p[2] - O[2]) > 9 || p[1] < .02 || p[1] > 6) { v.vivo = false; explodir(p, v.tipo, 5); }
            }
            v.it.oculto = !v.vivo; if (v.vivo) { const r = f.raio * (1 + .05 * sin(v.t * 9)); v.it.M = trs(v.p, qFromTo(Z, norm(v.v)), [r, r, r * (v.tipo === "faisca" ? 3.2 : 1.3)]); if (Math.random() < dt * 30) explodir(v.p, v.tipo, 1); }
        }
    }
    const centro = q => { const S = E[q].escudo; return add(q === "eu" ? olho() : rival ? cabecaDela() : JM.PROF_LUGAR, S.p); };
    /* ---- a professora ---- */
    /* um feitiço meu saiu: ela decide se se protege, com um tempo de reação */
    function ameaca(v) { if (!mente || E.ela.preso > 0 || Math.random() > NIVEIS[E.nivel].defende) return; mente.reage = { t: entre(.08, .22), escudo: !E.ela.escudo && !(E.ela.espera.escudo > 0) && Math.random() < .6 }; }
    function pensar(dt) {
        const N = NIVEIS[E.nivel], eu = olho(); if (!mente) mente = { t: entre(...N.pausa), tipo: null, x: 0, tx: 0, foge: 0 }; const q = mente, P = JM.PROF_LUGAR; for (const k in E.ela.espera) E.ela.espera[k] -= dt;
        if (E.ela.preso > 0) { E.ela.preso -= dt; if (Math.random() < dt * 14) explodir(add(P, [entre(-.25, .25), entre(.4, 1.6), entre(-.2, .25)]), "gelo", 1); return; }
        /* anda de um lado para o outro; mais rápido quando foge */
        if ((q.tx -= dt) < 0) { q.x = entre(-1.5, 1.5); q.tx = entre(1.4, 3); } const lar = JM.prof.lar, d = O[0] + q.x - lar[0], pv = (q.foge > 0 ? 2.6 : N.anda) * dt; q.foge -= dt; lar[0] += clamp(d, -pv, pv);
        if (q.reage && (q.reage.t -= dt) < 0) { if (q.reage.escudo) { const n = norm(sub([eu[0], 0, eu[2]], [P[0], 0, P[2]])); erguer("ela", add(mul(n, .62), [0, 1.2, 0]), n); E.ela.espera.escudo = FEITICOS.escudo.espera; } else { { const x = lar[0] - O[0], s = x > .9 ? -1 : x < -.9 ? 1 : Math.random() < .5 ? -1 : 1; q.x = clamp(x + s * 1.1, -1.6, 1.6); } q.foge = .5; q.tx = .8; } q.reage = null; }
        if ((q.t -= dt) > 0 && !q.tipo) return;
        if (!q.tipo) { q.tipo = sorteio(N.usa); q.t = q.T = N.tele; som(420, 620, .2, "sine", .07); }
        /* desenha no ar o mesmo traço que o jogador usa: dá para ler o que vem */
        const n = norm(sub(eu, add(P, [0, 1.45, 0]))), r = norm(cross(Y, n)), u = cross(n, r), c = add(add(P, [0, 1.42, 0]), mul(n, .72)), k = clamp(1 - q.t / q.T, 0, 1), F = iguais(FORMA[q.tipo], 40).slice(0, max(2, Math.ceil(40 * min(1, k * 1.12)))).map(([a, b]) => add(c, add(mul(r, a * .26), mul(u, b * .26))));
        fitaDela.por(F, FEITICOS[q.tipo].cor, .009); JM.prof.varinha = F[F.length - 1];
        if (q.t <= 0) { const tipo = q.tipo; fitaDela.tirar(); lancar("ela", tipo, c, add(eu, [0, -.22, 0])); q.tipo = null; q.t = entre(...N.pausa); setTimeout(() => { if (mente && !mente.tipo) JM.prof.varinha = null; }, 350); }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: O TRAÇO DO JOGADOR                     */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const tracos = new Set(), dentro = () => { const p = olho(); return hypot(p[0] - O[0], p[2] - O[2]) < 3.8; }; let tManda = 0, manda1 = false;
    /* o amigo está desenhando: mostra o traço dele crescendo no ar (a ponta chega com a posição, mod_21) */
    let tracoDele = [];
    function tracoDoRival(id, p) { if (id !== rival) return; if (!p) { if (tracoDele.length) { tracoDele = []; fitaDela.tirar(); } return; } tracoDele.push(p); if (tracoDele.length > 200) tracoDele.shift(); if (tracoDele.length > 1) fitaDela.por(tracoDele, 0xfff2b8, .007); }
    /* ponta que desenha: entre o polegar e o indicador; no controle, a ponta do dedo; na página, 1 m à frente do toque */
    const ponta = h => h.mouse ? add(h.rp, h.rd) : h.dedo && h.pol ? mul(add(h.dedo, h.pol), .5) : h.pontaDedo || (h.p ? add(h.p, mul(h.rd || [0, 0, -1], .1)) : null);
    function pegar(h) {
        if (!naArena() || JM.cavalos.montado || JM.batalha.lutando || h.traco || E.fase === "livre" && !dentro() || E.fase === "contagem" || h.mouse && E.fase !== "duelo" && E.fase !== "treino") return false; if (E.eu.preso > 0) { SONS.erro(); return true; } const p = ponta(h), f = fitasMinhas.find(f => !f.uso); if (!p || !f) return false; f.uso = true; h.traco = { P: [p], f }; tracos.add(h); return true;
    }
    function anotar(h) { const p = ponta(h), q = h.traco; if (p && dist(p, q.P[q.P.length - 1]) > .008 && q.P.length < 400) q.P.push(p); q.f.por(q.P, 0xfff2b8, .006); }
    function largar(h) { const q = h.traco; if (!q) return null; h.traco = null; tracos.delete(h); q.f.uso = false; q.f.tirar(); return q.P; }
    const largarTracos = () => { for (const h of [...tracos]) largar(h); };
    function soltar(h) {
        const P = largar(h); if (!P || P.length < 5 || !naArena() || pausado()) return; let L = 0; for (let i = 1; i < P.length; i++) L += dist(P[i], P[i - 1]); if (L < .16) return;   /* toque sem querer */
        /* olha o desenho de frente, como o jogador vê */
        const e = olho(), c = mul(P.reduce(add, [0, 0, 0]), 1 / P.length), n = norm(sub(c, e)), r = norm(cross(n, abs(n[1]) > .95 ? X : Y)), u = cross(r, n), tipo = reconhecer(P.map(p => [dot(sub(p, c), r), dot(sub(p, c), u)]));
        if (!tipo) { SONS.erro(); explodir(c, "faisca", 3); recado = "Não entendi o desenho"; return; } const f = FEITICOS[tipo];
        if (!sabe(tipo)) { SONS.erro(); recado = f.nome + ": vença o nível " + f.vence; return; } if (E.eu.espera[tipo] > 0) { SONS.erro(); recado = f.nome + " ainda está carregando"; return; }
        E.eu.espera[tipo] = f.espera; recado = f.nome + "!"; if (tipo === "escudo") { const d = norm([n[0], 0, n[2]]); return erguer("eu", add(mul(d, .7), [0, clamp(c[1] - e[1], -.45, -.1), 0]), d); }
        /* vai para onde o jogador olha; perto da professora, a mira ajuda */
        const o = frente(), a = peito(), d = norm(sub(a, c)); lancar("eu", tipo, c, dot(o, d) > .9 ? a : add(c, o));
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: A CADA QUADRO E LIGAÇÃO COM A TELA     */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function animar(dt) {
        if (!naArena()) { if (tracos.size) largarTracos(); if (entrou) { const l = rival || E.fase === "duelo" || E.fase === "contagem"; entrou = false; parar(); if (l) JM.aviso("Você saiu do círculo: o duelo acabou."); } return; } entrou = true; ajeitar(); if (rival && (tManda -= dt) < 0) { tManda = .066; const p = JM.arena.ponta; if (p || manda1) JM.amigos.enviar({ t: "ar", tr: p ? p.map(x => +x.toFixed(3)) : 0 }, rival); manda1 = !!p; } if (placares[1]) for (const it of placares[1]) it.oculto = !(rival && lado < 0);
        const maos = JM.maos ? new Set(JM.maos.values()) : new Set(); for (const h of [...tracos]) if (!h.mouse && !maos.has(h) || pausado()) largar(h); else anotar(h);   /* a câmera perdeu a mão: descarta o traço */
        for (const f of faiscas) if (f.t > 0) { f.t -= dt; f.v[1] -= dt * 1.6; f.p = add(f.p, mul(f.v, dt)); const r = .014 * max(0, f.t / f.T); f.it.oculto = f.t <= 0; f.it.M = trs(f.p, Q0, [r, r, r]); }
        if (clarao > 0) { clarao -= dt; if (JM.fade > .5 || clarao <= 0) JM.fade = clarao > 0 ? .55 + .45 * (1 - clarao / .22) : 1; }
        const luta = E.fase === "duelo" || E.fase === "contagem"; if (!(luta && pausado())) {
            if (E.fase === "contagem") { const a = Math.ceil(t0); t0 -= dt; const n = Math.ceil(t0); if (t0 <= 0) { E.fase = "duelo"; recado = "Lute!"; som(520, 1040, .3, "triangle", .14); } else if (n !== a || recado === "Prepare-se" && t0 < 3) { recado = String(n); SONS.conta(); } }
            if (E.fase === "fim" && !rival && (t0 -= dt) < 0) { E.fase = "livre"; E.eu = novo(); E.ela = novo(); mostrar(); }
            for (const k in E.eu.espera) E.eu.espera[k] -= dt; if (E.eu.preso > 0 && (E.eu.preso -= dt) <= 0) recado = "Livre!";
            if (E.fase === "duelo" && !rival) pensar(dt); voar(dt);
        }
        for (const q of ["eu", "ela"]) { const S = E[q].escudo; if (S && (S.t -= luta && pausado() ? 0 : dt) <= 0) E[q].escudo = null; const it = discos[q]; it.oculto = !E[q].escudo; if (E[q].escudo) { const e = min(1, (FEITICOS.escudo.dura - S.t) * 6) * (S.t < .3 ? S.t / .3 : 1); it.M = trs(centro(q), M.qMul(qFromTo(Z, S.n), M.qAxis(Z, S.t)), [e, e, e]); } }
        placar();
    }
    function contexto() { if (!naArena()) return ""; if (rival) return "\nO usuário está no círculo de duelo, lutando com um amigo, e você é a juíza. Torça com bom humor pelos dois."; return "\nVocês estão no círculo de duelo, do lado de fora do castelo, onde você é a rival do usuário em duelos de brincadeira. " + (E.fase === "duelo" ? "Duelo em andamento, nível " + E.nivel + ": ele tem " + Math.ceil(E.eu.vida) + " de vida e você tem " + Math.ceil(E.ela.vida) + ". Responda em uma frase curta, no clima da luta. " : "") + "Feitiços que ele já sabe: " + Object.values(FEITICOS).filter(f => f.vence <= vencido).map(f => f.nome + " (" + f.traco + ")").join(", ") + ". Quem controla a luta é o jogo, não você."; }
    function ler() { vencido = clamp(JM.opcoes.arena, 0, 3); E.nivel = min(3, vencido + 1); mostrar(); }
    /* quem já tinha vencido níveis na arena antiga (registro 15 do banco) não perde nada */
    async function antigos() { const r = await regLer(15), v = clamp(Math.floor(+(r && r.vencido) || 0), 0, 3); if (v > JM.opcoes.arena) { JM.opcao("arena", v); if (E.fase === "livre") ler(); } }
    /* sai do outro jogo antes de começar */
    const pode = async () => { const a = JM.menu.jogoAtual(); return !a || a.nome === "do duelo" || await JM.menu.sairDoJogo(); };
    JM.arena = { comRival, doRival, semRival, tracoDoRival, get rival() { return rival; }, get ponta() { for (const h of tracos) return h.traco.P[h.traco.P.length - 1]; return null; }, get lutando() { return naArena() && ["treino", "contagem", "duelo"].includes(E.fase); }, comecar, treinar, parar, pegar, soltar, contexto, /* para os testes */ reconhecer, get estado() { return Object.assign({ vencido, recado, pausado: pausado(), voos: voos.filter(v => v.vivo).length }, E); }, FORMA, ferir };
    JM.registrar("arena", 87, async function () {
        malhas(); JM.ganchos.push(animar); mostrar(); placar();   /* o placar já aparece escrito para quem olha pela porta */
        ler(); gid("ar-duelo").onclick = async () => { if (await pode()) comecar(); }; gid("ar-treino").onclick = async () => { if (await pode()) treinar(); }; gid("ar-parar").onclick = parar; for (const b of document.querySelectorAll("[data-ar-nivel]")) b.onclick = () => { if (rival) return; if (E.fase === "duelo" || E.fase === "contagem") parar(); E.nivel = +b.dataset.arNivel; mostrar(); };
        gid("ar-zerar").onclick = async () => { if (!await JM.tela.perguntar({ texto: "Recomeçar os duelos do nível 1?\n\nVocê perde o Fogo, o Gelo e o troféu até vencer de novo.", ok: "Recomeçar" })) return; vencido = 0; E.nivel = 1; JM.opcao("arena", 0); if (JM.banco.aberto) await regGravar(15, { vencido }); parar(); };
        document.addEventListener("erp:liberado", () => { antigos().catch(e => console.warn(e)); }); document.addEventListener("jogo:restaurado", () => { if (E.fase === "livre") ler(); });
        /* fora do VR: desenha com o dedo ou o mouse */
        const cv = JM.cv, h = { mouse: true }, raio = e => Object.assign(h, JM.raioTela(e.clientX, e.clientY)); let id = null;
        cv.addEventListener("pointerdown", e => { if (JM.emVR || id !== null || !naArena()) return; raio(e); if (pegar(h)) { id = e.pointerId; try { cv.setPointerCapture(id); } catch (x) { } e.stopImmediatePropagation(); } }, true);
        cv.addEventListener("pointermove", e => { if (e.pointerId !== id) return; e.stopImmediatePropagation(); for (const x of e.getCoalescedEvents ? e.getCoalescedEvents() : [e]) { raio(x); if (h.traco) anotar(h); } }, true);
        const solta = e => { if (e.pointerId !== id) return; id = null; e.stopImmediatePropagation(); if (e.type === "pointercancel") largar(h); else soltar(h); }; cv.addEventListener("pointerup", solta, true); cv.addEventListener("pointercancel", solta, true);
    });
})();
