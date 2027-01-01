/* =====================================================================
   salamagia — mod_35_armas.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Armas: a parede ao lado da forja (duas espadas de energia e uma arma laser), as armas mágicas ganhas da Flora (ficam no baú de itens), os encantamentos,
   a arma na mão e os botões Atacar, Defender (ou Cartucho) e Trocar. Quem é atingido, e o que acontece com ele, é com o mod_36_batalha.js (no salão) ou o mod_44_acampamentos.js (lá fora).
   - Cada um carrega no máximo LIMITE armas, e só uma laser. A espada também defende: a lâmina para golpes e feitiços pela frente. Com duas espadas, os golpes saem mais rápido.
   - A arma laser é uma só; o CARTUCHO muda o tiro (rifle, escopeta, metralhadora) e o cano. Cartucho novo: linha em CARTUCHOS, um desenho em CANO e a ponta em PONTA.
   - Pegar: tocar na arma pendurada (no VR, pinça perto dela) ou a tela "armas".
   - Arma = { id, t: tipo, r: raridade 0..3, b: % a mais de dano, e: [encantamentos] }. As da parede têm id "p:…" e r = 0; as do baú, id "m…".
   - Guardado na opção "armas" (mod_26): { mao: [ids], bau: [armas] }, sem senha. Armas de versões antigas (arco, besta, cajado, lança, escudo) viram as de hoje em ler().
   Uso: JM.armas.ativa  .escudo (a espada que defende)  .sacar(v)  .sortear(nivel)  .guardar(arma)  .nome(arma)  .poder(arma, "brasa")  .ficha(arma)  .resumo()  (o que os amigos veem)
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, T } = JM, { PI, sin, cos, min, max, abs, hypot, add, sub, mul, dot, len, norm, mix3, clamp, qAxis, qMul, qRot, qFromTo, trs, X, Y, Z, Q0 } = M, gid = i => document.getElementById(i);

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: ARMAS E ENCANTAMENTOS (ajuste fino aqui) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* dano por golpe; cd = segundos entre golpes; alc = metros; cone = abertura para cada lado, em radianos; v = velocidade do tiro */
    const LIMITE = 2, CHEIO = 60, TIPOS = {
        espada: { nome: "Espada de energia", modo: "corte", dano: 18, cd: .5, alc: 2.1, cone: .75, guarda: 60, sobre: "Golpes largos, de perto. Segure Defender e a lâmina para golpes e feitiços pela frente." },
        laser: { nome: "Arma laser", modo: "tiro", sobre: "Uma arma e três cartuchos: rifle (forte e certeiro), escopeta (de perto) e metralhadora (muito rápida). Troque quando quiser." }
    }, CARTUCHOS = {   /* dano de cada tiro; n = tiros de uma vez; abre = quanto espalha; vive = segundos até sumir (alcance); peso = quanto conta para os encantamentos */
        rifle: { nome: "Rifle", cor: 0x40e0ff, dano: 26, cd: .95, v: 34, n: 1, abre: 0, vive: 3, peso: 1, som: [1500, 180, .24, "sawtooth", .06] },
        escopeta: { nome: "Escopeta", cor: 0xffa030, dano: 7, cd: 1.2, v: 24, n: 7, abre: .1, vive: .38, peso: .2, som: [420, 45, .3, "sawtooth", .13] },
        metralha: { nome: "Metralhadora", cor: 0xff4ad0, dano: 4.2, cd: .15, v: 28, n: 1, abre: .03, vive: 3, peso: .2, som: [980, 340, .07, "square", .035] }
    }, RARO = [null, { nome: "Rara", cor: "#6ab8ff" }, { nome: "Épica", cor: "#c98aff" }, { nome: "Lendária", cor: "#ffb84a" }];
    /* p = em que vale: "a" = no ataque, qualquer arma; "e" = na defesa, só espada */
    const ENCANTOS = {
        brasa: { nome: "da Brasa", p: "ae", cor: 0xff6a20, diz: "queima o inimigo por 4 segundos", dizE: "queima quem bate na sua defesa" },
        geada: { nome: "da Geada", p: "ae", cor: 0x8fe4ff, diz: "deixa o inimigo lento", dizE: "deixa lento quem bate na sua defesa" },
        trovao: { nome: "do Trovão", p: "a", cor: 0xffe14a, diz: "às vezes um raio pula para outro inimigo e tira mais vida" },
        sede: { nome: "da Seiva", p: "a", cor: 0xe0305a, diz: "devolve a você um pouco da vida que tira" },
        egide: { nome: "da Égide", p: "a", cor: 0x58b6ff, diz: "a cada 6 acertos, cria uma proteção em volta de você" },
        eco: { nome: "do Eco", p: "a", cor: 0xb48cff, diz: "às vezes o golpe se repete sozinho" },
        olho: { nome: "do Falcão", p: "a", cor: 0xfff2b8, diz: "um em cada quatro acertos vale o dobro" },
        vento: { nome: "do Vento", p: "a", cor: 0x9affc8, diz: "ataca mais rápido e você anda mais rápido" },
        ferro: { nome: "Quebra-Ferro", p: "a", cor: 0xc8ccd4, diz: "tira 50% a mais das armaduras" },
        espelho: { nome: "do Espelho", p: "e", cor: 0xe8f0ff, diz: "a lâmina devolve os feitiços para a Flora" },
        espinho: { nome: "dos Espinhos", p: "e", cor: 0x6ad05a, diz: "machuca quem bate na sua defesa" },
        muralha: { nome: "da Muralha", p: "e", cor: 0xd8a860, diz: "a defesa aguenta 60% a mais" },
        folego: { nome: "do Fôlego", p: "e", cor: 0xff9ab8, diz: "cada defesa recupera um pouco de vida" }
    };
    const PAREDE = [{ id: "p:espada", t: "espada", cor: 0 }, { id: "p:laser", t: "laser", cor: 0 }, { id: "p:espada2", t: "espada", cor: 0xff3ac0 }].map(a => Object.assign(a, { r: 0, b: 0, e: [] }));
    let cart = "rifle";   /* cartucho na arma laser */
    const ORDEM = Object.keys(CARTUCHOS), ficha = a => a.t === "laser" ? CARTUCHOS[cart] : TIPOS[a.t], visual = a => a.t === "laser" ? cart : a.t;
    const poder = (a, k) => !!a && a.e.includes(k), sorteio = l => l[Math.random() * l.length | 0], corDe = a => a ? a.r ? ENCANTOS[a.e[0]].cor : a.cor || 0 : 0;
    const nome = a => { if (!a.r) return TIPOS[a.t].nome; const n = a.e.map(k => ENCANTOS[k].nome); return TIPOS[a.t].nome + " " + (n.length > 1 ? n.slice(0, -1).join(", ") + " e " + n[n.length - 1] : n[0]); };
    const danoDe = a => ficha(a).dano * (1 + a.b / 100) * (JM.oficinas ? JM.oficinas.forca : 1), guardaDe = a => TIPOS.espada.guarda * (1 + a.b / 100) * (poder(a, "muralha") ? 1.6 : 1), espera = a => ficha(a).cd * (poder(a, "vento") ? .78 : 1);
    const mais = (a, d) => Math.round(d * (1 + a.b / 100) * 10) / 10, numeros = a => (a.t === "laser" ? "Dano: " + ORDEM.map(k => { const c = CARTUCHOS[k]; return c.nome.toLowerCase() + " " + (c.n > 1 ? c.n + " x " : "") + String(mais(a, c.dano)).replace(".", ","); }).join(", ") : "Dano " + Math.round(danoDe(a)) + " · Defesa " + Math.round(guardaDe(a))) + (a.r ? " · " + RARO[a.r].nome : ""), efeitos = a => a.e.map(k => ENCANTOS[k].nome.replace(/^d[aoe]s? /, "") + ": " + ENCANTOS[k].diz + (a.t === "espada" && ENCANTOS[k].dizE ? " e " + ENCANTOS[k].dizE : "") + ".");
    /* chance de cada raridade, pelo nível vencido */
    const SORTE = [null, [.7, .25, .05], [.45, .4, .15], [.2, .5, .3]];
    function sortear(nivel, tipo, raro) {   /* tipo e raro: a forja (mod_46) escolhe */
        let x = Math.random(), r = 1; for (const p of SORTE[clamp(nivel, 1, 3)]) { if (x < p) break; x -= p; r++; } r = raro || min(3, r); const t = tipo || sorteio(Object.keys(TIPOS)), pode = Object.keys(ENCANTOS).filter(k => (t === "espada" || ENCANTOS[k].p.includes("a"))), e = [];
        while (e.length < r) { const k = sorteio(pode); if (!e.includes(k)) e.push(k); } const [a, b] = [0, [10, 25], [20, 40], [35, 60]][r]; return { id: "m" + Math.random().toString(36).slice(2, 11), t, r, b: Math.round(a + Math.random() * (b - a)), e };
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: MODELOS                                */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* a mão fica na origem. A espada cresce para +Y; a arma laser atira para -Z. cor = brilho do encantamento (0 = comum) */
    const LIGA = b => b.mat(0x9aa8b8, .3, .6, T.liga), ESCURO = b => b.mat(0x465160, .45, .35, T.liga), CABO = b => b.mat(0x0d0f13, .85), brilha = (b, cor, e = 1) => b.mat(cor, .4, 0, 0, e), AZUL = 0x28c8ff;
    /* o que cada cartucho muda no cano */
    const CANO = {
        rifle(b, c) { ESCURO(b).box(0, .052, -.4, .034, .05, .2, .008); LIGA(b).cyl([0, .055, -.48], [0, .055, -.68], .012, .012, 12).cyl([0, .055, -.66], [0, .055, -.72], .018, .018, 12); brilha(b, c).cyl([0, .055, -.721], [0, .055, -.724], .011, .011, 12); for (let i = 0; i < 3; i++) brilha(b, c, .9).box(0, .079, -.35 - i * .05, .02, .004, .03, .001); ESCURO(b).cyl([0, .118, -.2], [0, .118, -.02], .018, .021, 12); brilha(b, c, .7).cyl([0, .118, -.019], [0, .118, -.016], .015, .015, 12); LIGA(b).box(0, .095, -.11, .014, .03, .08, .003); },
        escopeta(b, c) { ESCURO(b).box(0, .05, -.39, .084, .06, .18, .012); LIGA(b); for (const s of [-1, 1]) b.cyl([s * .022, .055, -.44], [s * .022, .055, -.56], .02, .024, 14); brilha(b, c); for (const s of [-1, 1]) b.cyl([s * .022, .055, -.561], [s * .022, .055, -.564], .018, .018, 14).box(s * .0425, .05, -.39, .003, .02, .13, .001); CABO(b).box(0, .008, -.36, .05, .03, .13, .01); },
        metralha(b, c) { ESCURO(b).cyl([0, .055, -.33], [0, .055, -.42], .044, .044, 16); LIGA(b); for (let i = 0; i < 5; i++) { const a = i * PI * .4; b.cyl([cos(a) * .024, .055 + sin(a) * .024, -.4], [cos(a) * .024, .055 + sin(a) * .024, -.62], .008, .008, 8); } for (const z of [-.48, -.59]) b.cyl([0, .055, z], [0, .055, z - .014], .037, .037, 16); brilha(b, c).cyl([0, .055, -.421], [0, .055, -.424], .036, .036, 16).cyl([0, .055, -.6], [0, .055, -.624], .01, .01, 8); }
    };
    function laser(b, cor, k) {
        const c = cor || CARTUCHOS[k].cor; ESCURO(b).box(0, .045, -.12, .046, .07, .38, .012); LIGA(b).box(0, .086, -.13, .026, .016, .32, .004).box(0, .05, .1, .04, .05, .08, .01); CABO(b).at([0, -.035, .012], qAxis(X, -.22), b => b.box(0, 0, 0, .034, .12, .046, .012)); LIGA(b).tube([[0, .012, -.02], [0, -.03, -.045], [0, -.03, -.075], [0, .01, -.09]], .004, 6);
        ESCURO(b).box(0, .045, .19, .026, .035, .12, .008).box(0, .03, .255, .032, .1, .026, .008); /* o cartucho */ LIGA(b).box(0, .005, -.17, .04, .02, .075, .004); brilha(b, c, .8).box(0, -.035, -.17, .028, .075, .056, .006); LIGA(b).box(0, -.075, -.17, .034, .012, .064, .004); brilha(b, c); for (const s of [-1, 1]) b.box(s * .0235, .055, -.12, .002, .007, .28, .0008); CANO[k](b, c);
    }
    const FAZ = {
        espada(b, cor) {
            const c = cor || AZUL; ESCURO(b).box(0, -.005, 0, .036, .2, .044, .01); CABO(b); for (let i = 0; i < 4; i++) b.box(0, -.072 + i * .036, 0, .042, .02, .05, .006); LIGA(b).box(0, -.115, 0, .044, .026, .052, .008).box(0, .102, 0, .1, .03, .048, .008); brilha(b, c, .9).box(0, .05, .0235, .012, .012, .004, .001).box(0, .05, -.0235, .012, .012, .004, .001);
            /* duas garras em volta da lâmina chata */ LIGA(b); for (const s of [-1, 1]) b.ext([[s * .05, .112], [s * .032, .112], [s * .03, .2], [s * .05, .235]], .03); brilha(b, c, 1.1).ext([[-.024, .118], [.024, .118], [.024, .8], [0, .92], [-.024, .8]], .007); brilha(b, 0xffffff, 1.4).ext([[-.0085, .118], [.0085, .118], [.0085, .77], [0, .82], [-.0085, .77]], .012);
        },
        rifle: (b, c) => laser(b, c, "rifle"), escopeta: (b, c) => laser(b, c, "escopeta"), metralha: (b, c) => laser(b, c, "metralha")
    };
    const CORES = [0, ...PAREDE.map(a => a.cor), ...Object.values(ENCANTOS).map(e => e.cor)], guarda = new Map();
    const malha = (t, cor) => { const k = t + cor; let m = guarda.get(k); if (!m) guarda.set(k, m = JM.mesh(b => FAZ[t](b, cor))); return m; };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: O QUE A PESSOA CARREGA                 */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let bau = [], mao = [], vezDe = 0, sacada = false, segurando = false, defende = false, guardaV = 0, quebrado = 0, cd = 0, golpeT = 9, golpeD = .3, corte = null, ladoE = false, atacou = 0;
    const boa = a => a && TIPOS[a.t] && RARO[a.r] && Array.isArray(a.e) && a.e.length === a.r && a.e.every(k => ENCANTOS[k]) ? a : null, acha = id => PAREDE.find(a => a.id === id) || bau.find(a => a.id === id);
    /* armas de antes de 26/12/2026: as de tiro viram a laser; lança e escudo, a espada */
    const ANTIGAS = { cajado: "laser", arco: "laser", besta: "laser", lanca: "espada", escudo: "espada" };
    function ler() {
        const S = JM.opcoes.armas; bau = S.bau.map(a => ANTIGAS[a.t] ? Object.assign({}, a, { t: ANTIGAS[a.t] }) : a).filter(boa); mao = []; for (const i of S.mao) { const v = ANTIGAS[i.slice(2)], a = acha(i[0] === "p" && v ? "p:" + v : i); if (a && !mao.includes(a) && mao.length < LIMITE && !(a.t === "laser" && temLaser())) mao.push(a); } vezDe = 0; if (S.bau.some(a => ANTIGAS[a.t])) gravar();
    }
    const gravar = () => JM.opcao("armas", { mao: mao.map(a => a.id), bau });
    const temLaser = () => mao.find(a => a.t === "laser") || null, ativa = () => mao[vezDe % (mao.length || 1)] || null, duas = () => mao.length === 2 && mao.every(a => a.t === "espada");
    /* quem defende é a espada que está na mão */
    const escudo = () => { const a = ativa(); return a && a.t === "espada" ? a : null; };
    const LU = () => JM.cenario === "fora" && JM.campo || JM.batalha;   /* quem cuida dos golpes: os acampamentos (mod_44) ou o Desafio (mod_36) */
    const ocupado = () => JM.cenario === "fora" && (!!JM.cavalos.montado || JM.arena.lutando || !!JM.arena.rival) || JM.boliche.jogando || JM.sinuca.jogando || JM.basquete.jogando || JM.neon.jogando || !!JM.cam.fixa && !LU().lutando || !!JM.emVR && (JM.xadrez.alunoNaMesa || JM.dama.alunoNaMesa) && !LU().lutando;
    function sacar(v) { v = !!v && mao.length > 0 && !ocupado(); if (v === sacada) return; sacada = v; segurando = defende = false; if (v) { const e = mao.find(a => a.t === "espada"); guardaV = e ? guardaDe(e) : 0; quebrado = 0; } mostrar(); avisar(); }
    /* pega ou devolve; devolve true se mudou */
    function pegar(id, fica) {
        const a = acha(id); if (!a) return false; const i = mao.indexOf(a); if (i >= 0) { if (fica) return true; if (LU().lutando) { JM.aviso("Não dá para largar uma arma no meio da luta."); return false; } mao.splice(i, 1); vezDe = 0; gravar(); JM.aviso(nome(a) + ": devolvida."); if (!mao.length) sacar(false); mudou(); return true; }
        if (LU().lutando && !fica) { JM.aviso("Escolha as armas antes da luta."); return false; }
        if (a.t === "laser" && temLaser()) { JM.aviso("Você já carrega uma arma laser. Devolva a outra primeiro."); return false; } if (mao.length >= LIMITE) { JM.aviso("Você já carrega duas armas (" + mao.map(nome).join(" e ") + "). Devolva uma primeiro."); return false; }
        mao.push(a); vezDe = duas() ? 0 : mao.length - 1; gravar(); som(620, 900, .14, "triangle", .09); JM.aviso(nome(a) + ": " + (mao.length < LIMITE ? "cabe mais uma arma." : "suas duas mãos estão cheias.")); mudou(); sacar(true); if (JM.emVR) JM.pulso(PRI(), .6, 60); return true;
    }
    function guardar(a) { if (!boa(a)) return false; if (bau.length >= CHEIO) { JM.aviso("O baú está cheio. Descarte uma arma para guardar a nova."); return false; } if (!bau.some(b => b.id === a.id)) bau.unshift(a); gravar(); mudou(); return true; }
    /* a forja muda a força (b) ou os encantos (e) de uma arma do baú */
    function mudar(id, o) { const a = bau.find(a => a.id === id); if (!a) return false; Object.assign(a, o); gravar(); mudou(); return true; }
    async function descartar(a) { if (LU().lutando || !await JM.tela.perguntar({ texto: "Jogar fora a " + nome(a) + "?\n\nNão dá para desfazer.", ok: "Jogar fora" })) return; bau = bau.filter(b => b !== a); mao = mao.filter(b => b !== a); vezDe = 0; if (!mao.length) sacar(false); gravar(); mudou(); }
    /* troca a arma da vez; fora da luta, depois da última vem "guardar" */
    function trocar() { if (!mao.length) return; const n = duas() ? 1 : mao.length; segurando = defende = false; if (!sacada) { vezDe = 0; sacar(true); } else if (vezDe + 1 < n) vezDe++; else { vezDe = 0; if (!LU().lutando) sacar(false); } cd = max(cd, .2); golpeT = 9; som(420, 560, .08, "triangle", .06); mostrar(); avisar(); }
    /* outro cartucho: outro tiro */
    function trocarCartucho() { const a = ativa(); if (!sacada || !a || a.t !== "laser") return; cart = ORDEM[(ORDEM.indexOf(cart) + 1) % ORDEM.length]; cd = max(cd, .3); golpeT = 9; som(300, 900, .1, "square", .04); setTimeout(() => som(180, 120, .06, "square", .05), 90); if (JM.emVR) { JM.pulso(PRI(), .6, 50); JM.pulso(SEC(), .6, 50); JM.aviso("Cartucho: " + CARTUCHOS[cart].nome); } mostrar(); avisar(); }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: ATACAR E DEFENDER                      */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const som = (de, ate, d, tipo, g) => { const a = JM.ia.som(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), v = a.createGain(); o.type = tipo || "sine"; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(max(20, ate), t + d); v.gain.setValueAtTime(g || .12, t); v.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(v).connect(a.destination); o.start(t); o.stop(t + d + .02); };
    const pode = () => sacada && !defende && cd <= 0 && !LU().caido && !LU().pausado && ativa();
    function apertar() { if (!sacada && mao.length) return trocar(); if (!ativa()) return; JM.ia.som(); segurando = true; bater(); }
    function soltar() { segurando = false; }
    /* vr = { o, d }: de onde e para onde, quando a mira é a mão */
    function bater(vr) {
        const a = pode(); if (!a) return false; const t = ficha(a); cd = espera(a) * (duas() ? .6 : 1); golpeT = 0; golpeD = min(.34, cd * .8); if (duas()) ladoE = !ladoE; atacou = .35;
        if (a.t === "espada") { som(520, 160, .16, "triangle", .05); som(130, 90, .2, "sawtooth", .03); if (!vr) corte = { a, t: .09 }; }
        else { som(...t.som); LU().atirar(a, pontaDe(), vr); if (navigator.vibrate && JM.opcoes.vibrar) try { navigator.vibrate(10); } catch (e) { } }
        return true;
    }
    function defender(v) { v = !!v && sacada && !!escudo() && quebrado <= 0; if (v === defende) return; defende = v; if (v) segurando = false; }
    /* a lâmina segura o golpe? devolve true e gasta a guarda */
    function aparar(dano) { const e = escudo(); if (!e || quebrado > 0) return false; guardaV -= dano; som(900, 300, .18, "square", .06); if (guardaV <= 0) { guardaV = 0; quebrado = 3; defende = false; JM.aviso("Sua defesa cedeu! Ela volta em 3 segundos."); som(300, 60, .4, "sawtooth", .1); } return true; }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: A ARMA NA MÃO                          */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let its = null, naParede = [], pontaMundo = [0, 1.4, 0]; const suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const PONTA = { espada: [0, .9, 0], rifle: [0, .055, -.74], escopeta: [0, .055, -.58], metralha: [0, .055, -.64] };
    const pontaDe = () => pontaMundo;
    /* gira em X (para a frente) e em Z (para o lado), conforme o golpe. k de 0 a 1; e = mão esquerda; def = defendendo (lâmina atravessada na frente do corpo) */
    function gesto(t, k, e, def) {   /* -> { q, p } relativos à mão parada */
        const s = e ? -1 : 1, v = sin(min(1, k) * PI); if (t !== "espada") return { q: qAxis(X, .09 * v), p: [0, .01 * v, .06 * v] };
        if (def) return { q: qMul(qAxis(Z, s * 1.15), qAxis(X, -.3)), p: [e ? -.02 : 0, .2, -.12] };
        return k < 1 ? { q: qMul(qAxis(Z, s * (-.9 + 2.3 * suave(0, .75, k)) * (k < .75 ? 1 : (1 - k) * 4)), qAxis(X, -.45 - 1.05 * v)), p: [-s * .14 * v, .05 * v, -.22 * v] } : { q: qMul(qAxis(Z, -s * .16), qAxis(X, -.45)), p: [0, 0, 0] };
    }
    /* amigo no VR: a arma vai na mão de verdade */
    function noQuest(L, R, g) { const [d, e] = g.armasVR; if (R.d && d) L.push([malha(...R.d), trs(d[0], d[1]), 0, g.cen]); if (R.e && e) L.push([malha(...R.e), trs(e[0], e[1]), 0, g.cen]); }
    /* põe na lista L [malha, matriz] tudo o que está nas mãos. B = { p, q } do corpo ou da câmera; D e E = lugar das mãos, em relação a B */
    function montar(L, B, D, E, S) {   /* S = { d: [visual, cor], e: [visual, cor] | null, k, ladoE, def } */
        const e = S.fp ? .6 : 1, poe = (m, p, q) => L.push([m, trs(add(B.p, qRot(B.q, p)), qMul(B.q, q), [e, e, e])]); let ponta = null;   /* na mão de quem joga elas são desenhadas menores, para não tapar a vista */
        if (S.d) { const [t, cor] = S.d, g = gesto(t, S.ladoE ? 1 : S.k, false, S.def), p = add(S.fp && t !== "espada" ? [D[0] * .62, D[1] + .13, D[2] + .02] : D, g.p); poe(malha(t, cor), p, g.q); ponta = add(B.p, qRot(B.q, add(p, qRot(g.q, mul(PONTA[t], e))))); }
        if (S.e) { const [t, cor] = S.e, g = gesto(t, S.ladoE ? S.k : 1, true, S.def); poe(malha(t, cor), add(E, g.p), g.q); }
        return ponta;
    }
    const meuEstado = () => { const a = ativa(); return { d: a ? [visual(a), corDe(a)] : null, e: duas() ? ["espada", corDe(mao[1])] : null, k: golpeT / golpeD, ladoE: duas() && ladoE, def: defende }; };
    /* o que os amigos veem: [desenho, cor, desenho da esquerda, cor]; 0 = nada. gestoAtual vai no pacote de posição (mod_21): 0 parado, 1 atacando, 2 defendendo */
    const resumo = () => { if (!sacada) return []; const s = meuEstado(); return [s.d ? s.d[0] : 0, s.d ? s.d[1] : 0, s.e ? s.e[0] : 0, s.e ? s.e[1] : 0]; };
    const certoResumo = l => { if (!Array.isArray(l) || l.length !== 4 || !(l[0] === 0 || l[0] === "espada" || ORDEM.includes(l[0])) || !(l[2] === 0 || l[2] === "espada") || !CORES.includes(l[1]) || !CORES.includes(l[3])) return null; return { d: l[0] ? [l[0], l[1]] : null, e: l[2] ? [l[2], l[3]] : null, k: 1, lado: 0 }; };
    /* amigo g (mod_21): R = o resumo já conferido, p e giro do corpo, alto = tamanho */
    function noAmigo(L, R, g, alto, dt) { if (g.armasVR) return noQuest(L, R, g); if (g.ato === 1 && !(R.k < 1)) { R.k = 0; if (R.e && R.e[0] === "espada") R.lado = !R.lado; } R.k = min(1, R.k + dt / .32); const l = []; montar(l, { p: [g.p[0], JM.cavalos.base(g.id), g.p[2]], q: qAxis(Y, g.giro) }, [.222, .868 * alto, -.13], [-.222, .868 * alto, -.13], { d: R.d, e: R.e, k: R.k, ladoE: !!R.lado, def: g.ato === 2 }); for (const [m, x] of l) L.push([m, x, 0, g.cen]); }

    /* ---- VR ---- a arma da vez na mão direita; a segunda espada na esquerda (h.base vem do mod_08) */
    let ant = null, antP = {}; const maoDoLado = s => { for (const h of JM.maos ? JM.maos.values() : []) if (h.lado === s && h.base) return h; return null; };
    const PRI = () => JM.opcoes.canhoto ? "left" : "right", SEC = () => JM.opcoes.canhoto ? "right" : "left";   /* mão da arma e a outra */
    let naMaoVR = { d: null, e: null }, miraO = null;   /* onde estão as armas no VR (vai para os amigos) e de onde sai a mira */
    const eixo = h => norm(add(mul(h.base.u, .85), mul(h.base.f, .5)));
    /* lâmina atravessada na frente do corpo, na altura do peito ou do rosto = defesa */
    const cruza = (p, x) => { const c = JM.cabeca, m = add(p, mul(x, .5)), d = sub(m, c.p); return abs(x[1]) < .62 && dot(d, c.fh) > .16 && d[1] > -.7 && d[1] < .3 && abs(dot(x, c.fh)) < .75; };
    function montarVR(L, dt) {
        const D = maoDoLado(PRI()), E = maoDoLado(SEC()), a = ativa(); defende = false; pontaMundo = null; naMaoVR = { d: null, e: null };
        if (D && a) {
            const tiro = a.t === "laser", x = tiro ? D.rd || D.base.f : eixo(D), q = qFromTo(tiro ? [0, 0, -1] : Y, x), v = visual(a); L.push([malha(v, corDe(a)), trs(D.base.p, q)]); pontaMundo = add(D.base.p, qRot(q, PONTA[v])); mira = D.rd || D.base.f; miraO = D.rp || D.base.p; naMaoVR.d = [D.base.p, q]; if (!tiro) { varrer("d", a, D.base.p, pontaMundo, dt); defende = quebrado <= 0 && cruza(D.base.p, x); }
        }
        if (E && duas()) { const b = mao[1], x = eixo(E), q = qFromTo(Y, x); L.push([malha("espada", corDe(b)), trs(E.base.p, q)]); naMaoVR.e = [E.base.p, q]; varrer("e", b, E.base.p, add(E.base.p, qRot(q, PONTA.espada)), dt); defende = defende || quebrado <= 0 && cruza(E.base.p, x); }
    }
    let mira = [0, 0, -1], cdL = { d: 0, e: 0 };
    /* golpe de verdade: a lâmina precisa vir rápido */
    function varrer(k, a, base, ponta, dt) { cdL[k] -= dt; const solo = qRot(qAxis(Y, -JM.rig.yaw), sub(ponta, JM.rig.p)), p = antP[k]; antP[k] = solo; if (!p || dt <= 0) return; const v = len(sub(solo, p)) / dt;   /* em relação ao chão do jogador: andar ou girar não é golpear */ if (v > 2.4 && v < 40 && cdL[k] <= 0 && !LU().caido && LU().lamina(a, base, ponta)) { cdL[k] = .32; atacou = .3; JM.pulso(k === "d" ? PRI() : SEC(), .9, 70); som(520, 160, .14, "triangle", .06); } }
    /* pinça ou gatilho (mod_08) */
    function pinca(h) {
        const p = h.dedo || h.base && h.base.p; if (!p) return false; const noSalao = JM.cenario === "salao"; if (noSalao) for (const a of naParede) if (hypot(p[0] - a.c[0], max(0, abs(p[1] - a.c[1]) - a.h), max(0, abs(p[2] - a.c[2]) - a.w)) < .2) { pegar(a.id); return true; } const longe = !noSalao ? null : !h.dedo || h.pin < .04 ? !LU().lutando && !h.ponto && h.rp && tocada(h) : null; if (longe) { pegar(longe.id); return true; } if (LU().apanhar(p)) return true; if (!sacada) return false; const a = ativa(); if (!a) return false;
        /* a outra mão: perto da arma laser, troca o cartucho; longe, troca de arma */
        if (h.lado === SEC()) { const outra = mao.length > 1 && !duas(); if (a.t === "laser" && (!outra || naMaoVR.d && len(sub(p, add(naMaoVR.d[0], mul(mira, .17)))) < .3)) { trocarCartucho(); return true; } if (outra) { trocar(); return true; } return false; }
        if (a.t !== "laser") return false; segurando = true; h.arma = true; atirarVR(h); return true;
    }
    const atirarVR = h => { if (miraO && bater({ o: miraO, d: mira })) JM.pulso(h, cart === "metralha" ? .35 : .8, 45); };
    function soltaPinca(h) { h.arma = false; segurando = false; }

    /* mira das armas de tiro no VR: um anel onde o tiro vai bater, dourado quando pega em alguém */
    let miraOn = false, miraAlvo = false, pontoVR = null;
    function miraVR(a) {
        const v = sacada && a && a.t === "laser" && ficha(a).v; pontoVR.oculto = !v || !naMaoVR.d || !miraO; if (pontoVR.oculto) return; const x = LU().apontado(miraO, mira, v); let p = x && x.q; if (!p) { p = miraO; for (let i = 0; i < 60; i++) { const n = add(p, mul(mira, .2)); if (i > 4 && LU().solido(n)) break; p = n; } } const d = sub(JM.cabeca.p, p), s = clamp(len(d) * .022, .02, .16); pontoVR.mesh = x ? pontoVR.sim : pontoVR.nao; pontoVR.M = trs(p, qFromTo(Z, norm(d)), [s, s, s]);
    }
    function animar(dt) {
        if (LU().pausado) dt = 0; if (corte && (corte.t -= dt) <= 0) { const a = corte.a; corte = null; if (sacada) LU().cortar(a); }   /* a lâmina chega um instante depois do toque */
        if (cd > 0) cd -= dt; if (golpeT < 9) golpeT += dt; if (atacou > 0) atacou -= dt; if (sacada && ocupado()) sacar(false); const e = mao.find(a => a.t === "espada");
        if (quebrado > 0) { if ((quebrado -= dt) <= 0 && e) guardaV = guardaDe(e) * .5; } else if (e && sacada && !defende) guardaV = min(guardaDe(e), guardaV + dt * guardaDe(e) * .22);
        if (segurando && !JM.emVR && !document.body.classList.contains("jogando")) segurando = false; if (segurando) { if (JM.emVR) { const h = maoDoLado(PRI()); if (sacada && h && h.arma) atirarVR(h); else segurando = false; } else bater(); }
        const at = ativa(), tiro = sacada && !JM.emVR && at && at.t === "laser", vejo = tiro || sacada && !JM.emVR && LU().lutando; if (vejo !== miraOn) { miraOn = vejo; document.body.classList.toggle("mirando", vejo); } if (vejo) { gid("mira").classList.toggle("tiro", tiro); const x = tiro && !!LU().apontado(JM.cam.p, qRot(qMul(qAxis(Y, JM.cam.yaw), qAxis(X, JM.cam.pit)), [0, 0, -1]), ficha(at).v); if (x !== miraAlvo) { miraAlvo = x; gid("mira").classList.toggle("alvo", x); } }
        naMaoVR = { d: null, e: null }; const L = []; if (sacada && !(JM.menu.aberto && !JM.emVR)) {
            if (JM.emVR) { if (JM.cabeca) montarVR(L, dt); }
            else { const v = JM.vista, pe = JM.cam.y + (JM.sela ? JM.cavalos.SELA : 0); if (v && v.fora) pontaMundo = montar(L, { p: [JM.cam.p[0], pe, JM.cam.p[2]], q: qAxis(Y, JM.cam.yaw) }, [.222, .868 * (JM.cam.p[1] - pe - .13) / 1.4, -.13], [-.222, .868 * (JM.cam.p[1] - pe - .13) / 1.4, -.13], meuEstado()) || pontaMundo; else { const x = min(.24, .5 * (JM.cv.clientWidth / JM.cv.clientHeight) * .62), S = meuEstado(); S.fp = true; pontaMundo = montar(L, { p: JM.cam.p, q: qMul(qAxis(Y, JM.cam.yaw), qAxis(X, JM.cam.pit)) }, [x, -.3, -.56], [-x, -.3, -.56], S) || JM.cam.p; } }
        } else antP = {}; if (JM.emVR && JM.cabeca) miraVR(at); else pontoVR.oculto = true;
        its.forEach((it, i) => { const l = L[i]; it.oculto = !l; if (l) { it.mesh = l[0]; it.M = l[1]; } }); for (const a of naParede) a.it.oculto = mao.some(m => m.id === a.id);
        if (sacada && !JM.emVR) { const g = gid("ar-guarda"), k = escudo() ? guardaV / guardaDe(escudo()) : 0; g.style.setProperty("--k", Math.round(k * 100) + "%"); gid("bt-atacar").style.setProperty("--k", Math.round((1 - clamp(cd / (ativa() ? espera(ativa()) : 1), 0, 1)) * 100) + "%"); }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: PAREDE, TELA E BOTÕES                  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* painel de madeira na parede oeste (mod_23), z do meio = 6,88; u = para a direita de quem olha. [u, y, giro, para a parede] */
    const QUADRO = { x: -9.74, z: 6.88 }, NO = { espada: [-.78, 1.3], laser: [-.12, 1.78], espada2: [.78, 1.3] };
    function pendurar() {
        const qW = qAxis(Y, PI / 2); for (const a of PAREDE) { const k = a.id.slice(2), [u, y] = NO[k], l = a.t === "laser", p = [QUADRO.x + .05, y, QUADRO.z - u], it = JM.adicionar(malha(visual(a), corDe(a)), trs(p, l ? qMul(qW, qAxis(Y, -PI / 2)) : qW), { nome: "arma", cen: "salao" }); naParede.push({ id: a.id, it, c: add(p, [0, l ? .03 : .4, l ? .24 : 0]), h: l ? .12 : .55, w: l ? .5 : .03 }); }
        /* os três cartuchos, em exposição */ ORDEM.forEach((k, i) => JM.adicionar(JM.mesh(b => { LIGA(b).box(0, .06, 0, .1, .03, .07, .006).box(0, -.06, 0, .1, .03, .07, .006); brilha(b, CARTUCHOS[k].cor, .8).box(0, 0, 0, .08, .1, .055, .008); }), trs([QUADRO.x + .06, 1.24, QUADRO.z + .3 - i * .3], qW), { nome: "cartucho", cen: "salao" }));
    }
    /* toque numa arma pendurada: distância do raio ao retângulo dela (h = meia altura, w = meia largura) */
    function tocada({ rp, rd }) { let b = null, bd = .2; if (rd[0] > -.05) return null; const t = (QUADRO.x + .05 - rp[0]) / rd[0]; if (t < 0 || t > 4.2) return null; const p = add(rp, mul(rd, t)); for (const a of naParede) { const d = hypot(max(0, abs(p[1] - a.c[1]) - a.h), max(0, abs(p[2] - a.c[2]) - a.w)); if (d < bd) { bd = d; b = a; } } return b; }
    function toque() {
        const cv = JM.cv; let id = null, x = 0, y = 0, t0 = 0, m = 0; cv.addEventListener("pointerdown", e => { if (id !== null) return; id = e.pointerId; x = e.clientX; y = e.clientY; t0 = performance.now(); m = 0; }); cv.addEventListener("pointermove", e => { if (e.pointerId === id) m = max(m, hypot(e.clientX - x, e.clientY - y)); });
        for (const n of ["pointerup", "pointercancel"]) addEventListener(n, e => { if (e.pointerId !== id) return; id = null; if (n === "pointercancel" || e.target !== cv || JM.emVR || m > 12 || performance.now() - t0 > 450 || JM.cenario !== "salao" || LU().lutando || !document.body.classList.contains("jogando")) return; const a = tocada(JM.raioTela(x, y)); if (a) pegar(a.id); });
    }
    const avisar = () => { if (JM.amigos.quantos) JM.amigos.enviar({ t: "arma", l: resumo() }); };
    function mudou() { avisar(); listar(); mostrar(); }
    const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
    function cartao(a) {
        const d = el("div", "arma r" + a.r), tem = mao.includes(a), t = el("p", "arma-n", nome(a)), b = el("button", tem ? "ok" : "", tem ? "Devolver" : "Levar"), f = el("div", "fila"); d.append(t, el("p", "arma-d", numeros(a))); if (a.r) { t.style.color = RARO[a.r].cor; for (const x of efeitos(a)) d.append(el("p", "arma-e", x)); } else d.append(el("p", "arma-e", TIPOS[a.t].sobre)); b.type = "button"; b.onclick = () => pegar(a.id); f.append(b);
        if (a.r) { const j = el("button", "", "Jogar fora"); j.type = "button"; j.onclick = () => descartar(a); f.append(j); } d.append(f); return d;
    }
    function listar() { const m = gid("arm-mao"), p = gid("arm-parede"), b = gid("arm-bau"); m.textContent = mao.length ? "Você leva: " + mao.map(nome).join(" e ") + "." : "Você não leva nenhuma arma. Pode levar duas."; p.textContent = ""; p.append(...PAREDE.map(cartao)); b.textContent = ""; if (bau.length) b.append(...bau.map(cartao)); else b.append(el("p", "aj", "Vazio. Vença a Flora ou um acampamento, ou faça uma arma mágica na forja.")); }
    function mostrar() {
        document.body.classList.toggle("armado", sacada); const a = ativa(), l = a && a.t === "laser", B = gid("bt-trocar"), so = !mao.length; B.hidden = so || !sacada && ocupado() || sacada && LU().lutando && (mao.length < 2 || duas()); B.textContent = !sacada ? "Sacar arma" : duas() || vezDe + 1 >= mao.length ? LU().lutando ? "Trocar" : "Guardar" : mao[vezDe + 1].t === "laser" ? "Laser" : "Espada";
        gid("bt-atacar").hidden = !sacada || !a; gid("bt-atacar").firstElementChild.textContent = l ? "Atirar" : "Atacar"; const d = gid("bt-defender"), n = l ? CARTUCHOS[cart].nome : "Defender"; d.hidden = !sacada || !a; d.classList.toggle("cartucho", !!l); d.lastElementChild.textContent = n === "Metralhadora" ? "Metralha" : n; d.setAttribute("aria-label", l ? "Cartucho: " + n + ". Toque para trocar" : "Defender: segure");
    }
    function botoes() {
        const liga = (id, a, s) => { const b = gid(id); let p = null; b.addEventListener("pointerdown", e => { e.preventDefault(); if (p !== null) return; p = e.pointerId; try { b.setPointerCapture(p); } catch (x) { } a(); }); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(n, e => { if (e.pointerId === p) { p = null; s(); } }); };
        liga("bt-atacar", apertar, soltar); const segundo = () => { const a = ativa(); if (a && a.t === "laser") trocarCartucho(); else defender(true); }; liga("bt-defender", segundo, () => defender(false));   /* o mesmo botão: com a espada, defende; com a laser, troca o cartucho */ gid("bt-trocar").onclick = trocar;
        const vale = e => !(JM.emVR || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !document.body.classList.contains("jogando") || document.body.classList.contains("bolando") || e.target.matches("input,textarea,select"));
        addEventListener("keydown", e => { if (!vale(e)) return; if (e.code === "KeyF") apertar(); else if (e.code === "KeyG") segundo(); else if (e.code === "KeyQ") trocar(); }); addEventListener("keyup", e => { if (e.code === "KeyF") soltar(); else if (e.code === "KeyG") defender(false); });
    }
    JM.armas = {
        /* no VR, a mão que segura a arma da luta não faz o gesto de andar */ ocupa: lado => !!(JM.emVR && sacada && LU().lutando && lado === PRI()), get mirando() { return miraOn; }, get posesVR() { return JM.emVR && sacada ? naMaoVR : null; }, TIPOS, CARTUCHOS, ENCANTOS, RARO, PAREDE, malha, visual, ficha, trocarCartucho, som, poder, nome, danoDe, corDe, numeros, efeitos, sortear, guardar, mudar, CHEIO, pegar, sacar, trocar, apertar, soltar, defender, aparar, pinca, soltaPinca, resumo, certoResumo, noAmigo, avisar, mostrar, listar, avisarPara: id => JM.amigos.enviar({ t: "arma", l: resumo() }, id),
        get ativa() { return ativa(); }, get cartucho() { return cart; }, get laser() { return temLaser(); }, get escudo() { return escudo(); }, get duas() { return duas(); }, get levando() { return mao; }, get bau() { return bau; }, get sacada() { return sacada; }, get defendendo() { return defende; }, get gestoAtual() { return defende ? 2 : atacou > 0 ? 1 : 0; }, cheiaGuarda() { const e = mao.find(a => a.t === "espada"); guardaV = e ? guardaDe(e) : 0; quebrado = 0; }, texto: () => "Escolher armas", abrir: () => { listar(); JM.tela.jogo("armas"); }
    };
    JM.registrar("armas", 89, async function () {
        ler(); pendurar(); { const anel = c => JM.mesh(b => b.mat(c, .5, 0, 0, 1.2).ring([0, 0, 0], .8, 1, .06, 28).ball([0, 0, 0], .16, 8)), nao = anel(0xffffff), sim = anel(0xffb020); pontoVR = JM.adicionar(nao, null, { nome: "mira vr", oculto: true, sim, nao }); } its = Array.from({ length: 6 }, () => JM.adicionar(malha("espada", 0), null, { nome: "arma na mao", oculto: true })); botoes(); toque(); listar(); mostrar(); JM.ganchos.push(animar);
        gid("arm-desafio").onclick = () => JM.tela.aba("desafio"); document.addEventListener("jogo:restaurado", () => { ler(); mudou(); });
    });
})();
