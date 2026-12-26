/* =====================================================================
   salamagia — mod_35_armas.js
   Armas: a parede ao lado da forja (uma de cada e duas espadas), as armas mágicas ganhas da Flora (ficam no baú de itens), os encantamentos,
   a arma na mão e os botões Atacar, Defender e Trocar. Quem é atingido, e o que acontece com ele, é com o mod_36_batalha.js.
   - Cada um carrega no máximo LIMITE armas. O escudo vai na mão esquerda e protege com qualquer arma de uma mão; com duas espadas, os golpes saem mais rápido.
   - Pegar: tocar na arma pendurada (no VR, pinça perto dela) ou a tela "armas".
   - Arma = { id, t: tipo, r: raridade 0..3, b: % a mais de dano, e: [encantamentos] }. As da parede têm id "p:…" e r = 0; as do baú, id "m…".
   - Guardado na opção "armas" (mod_26): { mao: [ids], bau: [armas] }, sem senha.
   Uso: JM.armas.ativa  .escudo  .sacar(v)  .sortear(nivel)  .guardar(arma)  .nome(arma)  .poder(arma, "brasa")  .resumo()  (o que os amigos veem)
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
        espada: { nome: "Espada", modo: "corte", dano: 18, cd: .5, alc: 2.1, cone: .75, sobre: "Golpes largos, de perto." },
        lanca: { nome: "Lança", modo: "estoca", dano: 25, cd: .75, alc: 3.1, cone: .3, sobre: "Alcança mais longe, mas precisa de mira." },
        cajado: { nome: "Cajado mágico", modo: "magia", dano: 13, cd: .55, v: 12, sobre: "Atira bolas de magia sem parar." },
        arco: { nome: "Arco e flecha", modo: "arco", dano: 32, cd: .3, v: 24, puxa: .75, sobre: "Segure para puxar e solte. Quanto mais puxa, mais forte." },
        besta: { nome: "Besta", modo: "besta", dano: 38, cd: 1.5, v: 30, sobre: "Um tiro muito forte. Demora para carregar." },
        escudo: { nome: "Escudo", modo: "escudo", guarda: 70, sobre: "Segure Defender para parar golpes e feitiços pela frente." }
    }, RARO = [null, { nome: "Rara", cor: "#6ab8ff" }, { nome: "Épica", cor: "#c98aff" }, { nome: "Lendária", cor: "#ffb84a" }];
    /* p = em que vale: "a" = armas de ataque, "e" = escudo */
    const ENCANTOS = {
        brasa: { nome: "da Brasa", p: "ae", cor: 0xff6a20, diz: "queima o inimigo por 4 segundos", dizE: "queima quem bate no escudo" },
        geada: { nome: "da Geada", p: "ae", cor: 0x8fe4ff, diz: "deixa o inimigo lento", dizE: "deixa lento quem bate no escudo" },
        trovao: { nome: "do Trovão", p: "a", cor: 0xffe14a, diz: "às vezes um raio pula para outro inimigo e tira mais vida" },
        sede: { nome: "da Seiva", p: "a", cor: 0xe0305a, diz: "devolve a você um pouco da vida que tira" },
        egide: { nome: "da Égide", p: "a", cor: 0x58b6ff, diz: "a cada 6 acertos, cria uma proteção em volta de você" },
        eco: { nome: "do Eco", p: "a", cor: 0xb48cff, diz: "às vezes o golpe se repete sozinho" },
        olho: { nome: "do Falcão", p: "a", cor: 0xfff2b8, diz: "um em cada quatro acertos vale o dobro" },
        vento: { nome: "do Vento", p: "a", cor: 0x9affc8, diz: "ataca mais rápido e você anda mais rápido" },
        ferro: { nome: "Quebra-Ferro", p: "a", cor: 0xc8ccd4, diz: "tira 50% a mais das armaduras" },
        espelho: { nome: "do Espelho", p: "e", cor: 0xe8f0ff, diz: "devolve os feitiços para a Flora" },
        espinho: { nome: "dos Espinhos", p: "e", cor: 0x6ad05a, diz: "machuca quem bate no escudo" },
        muralha: { nome: "da Muralha", p: "e", cor: 0xd8a860, diz: "aguenta 60% a mais" },
        folego: { nome: "do Fôlego", p: "e", cor: 0xff9ab8, diz: "cada defesa recupera um pouco de vida" }
    };
    const PAREDE = ["cajado", "espada", "arco", "escudo", "besta", "espada2", "lanca"].map(k => ({ id: "p:" + k, t: k.replace(/\d/, ""), r: 0, b: 0, e: [] }));
    const poder = (a, k) => !!a && a.e.includes(k), sorteio = l => l[Math.random() * l.length | 0], corDe = a => a && a.r ? ENCANTOS[a.e[0]].cor : 0;
    const nome = a => { if (!a.r) return TIPOS[a.t].nome; const n = a.e.map(k => ENCANTOS[k].nome); return TIPOS[a.t].nome + " " + (n.length > 1 ? n.slice(0, -1).join(", ") + " e " + n[n.length - 1] : n[0]); };
    const danoDe = a => (TIPOS[a.t].dano || 0) * (1 + a.b / 100), guardaDe = a => TIPOS.escudo.guarda * (1 + a.b / 100) * (poder(a, "muralha") ? 1.6 : 1), espera = a => TIPOS[a.t].cd * (poder(a, "vento") ? .78 : 1);
    const numeros = a => (a.t === "escudo" ? "Aguenta " + Math.round(guardaDe(a)) : "Dano " + Math.round(danoDe(a))) + (a.r ? " · " + RARO[a.r].nome : ""), efeitos = a => a.e.map(k => ENCANTOS[k].nome.replace(/^d[aoe]s? /, "") + ": " + (a.t === "escudo" && ENCANTOS[k].dizE || ENCANTOS[k].diz) + ".");
    /* chance de cada raridade, pelo nível vencido */
    const SORTE = [null, [.7, .25, .05], [.45, .4, .15], [.2, .5, .3]];
    function sortear(nivel) {
        let x = Math.random(), r = 1; for (const p of SORTE[clamp(nivel, 1, 3)]) { if (x < p) break; x -= p; r++; } r = min(3, r); const t = sorteio(Object.keys(TIPOS)), pode = Object.keys(ENCANTOS).filter(k => ENCANTOS[k].p.includes(t === "escudo" ? "e" : "a")), e = [];
        while (e.length < r) { const k = sorteio(pode); if (!e.includes(k)) e.push(k); } const [a, b] = [0, [10, 25], [20, 40], [35, 60]][r]; return { id: "m" + Math.random().toString(36).slice(2, 11), t, r, b: Math.round(a + Math.random() * (b - a)), e };
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: MODELOS                                */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* a mão fica na origem. Espada, lança e cajado crescem para +Y; arco e besta atiram para -Z; o escudo olha para -Z. cor = brilho do encantamento (0 = comum) */
    const ACO = b => b.mat(0xaab0ba, .25, .9, T.ferro), OURO = b => b.mat(0xc9a24a, .35, .8), PAU = b => b.mat(0x6a4426, .55, 0, T.madeira), COURO = b => b.mat(0x3a1a10, .9), brilha = (b, cor) => b.mat(cor, .4, 0, 0, 1);
    const FAZ = {
        espada(b, cor) {
            ACO(b).ext([[-.03, .12], [.03, .12], [.026, .8], [0, .92], [-.026, .8]], .012); (cor ? brilha(b, cor) : b.mat(0x6c727c, .4, .9)).ext([[-.007, .13], [.007, .13], [.005, .74], [-.005, .74]], .0155); OURO(b).box(0, .11, 0, .24, .032, .042, .008); for (const s of [-1, 1]) b.ball([s * .12, .11, 0], .022, 8);
            COURO(b).cyl([0, -.09, 0], [0, .1, 0], .016, .018, 10); OURO(b).ball([0, -.11, 0], .03, 10); if (cor) brilha(b, cor).ball([0, .11, .02], .016, 8).ball([0, .11, -.02], .016, 8);
        },
        lanca(b, cor) {
            PAU(b).cyl([0, -.85, 0], [0, .95, 0], .016, .016, 10); ACO(b).ext([[-.014, .93], [-.05, 1.03], [0, 1.28], [.05, 1.03], [.014, .93]], .014); if (cor) brilha(b, cor).ext([[-.008, .98], [-.018, 1.04], [0, 1.2], [.018, 1.04], [.008, .98]], .018); OURO(b).cyl([0, .88, 0], [0, .95, 0], .024, .02, 12).cyl([0, -.88, 0], [0, -.82, 0], .006, .022, 10); COURO(b).cyl([0, -.12, 0], [0, .12, 0], .0195, .0195, 10);
            b.mat(cor || 0x7a2238, .9, 0, T.veludo).lathe([0, .8, 0], Y, [[0, .034], [.05, .03], [.08, .018]], 10);
        },
        cajado(b, cor) {
            PAU(b).tube([[0, -.62, 0], [.012, -.2, 0], [0, .1, 0], [-.012, .4, 0], [0, .62, 0]], [.014, .017, .018, .017, .022], 10); for (let i = 0; i < 4; i++) { const a = i * PI / 2; PAU(b).tube([[cos(a) * .012, .6, sin(a) * .012], [cos(a) * .062, .68, sin(a) * .062], [cos(a) * .058, .77, sin(a) * .058], [cos(a) * .022, .83, sin(a) * .022]], [.012, .01, .008, .002], 7); }
            brilha(b, cor || 0x6ad0ff).ball([0, .725, 0], .046, 16); OURO(b).cyl([0, .56, 0], [0, .6, 0], .026, .028, 14).cyl([0, -.64, 0], [0, -.58, 0], .012, .02, 10); COURO(b).cyl([0, -.09, 0], [0, .09, 0], .0215, .0215, 10);
        },
        arco(b, cor) {
            for (const s of [-1, 1]) { PAU(b).tube([[0, s * .06, 0], [0, s * .26, -.02], [0, s * .44, .06], [0, s * .56, .17], [0, s * .6, .165]], [.018, .017, .013, .009, .006], 8); (cor ? brilha(b, cor) : OURO(b)).at([0, s * .3, -.012], Q0, b => b.cyl([0, -.02, 0], [0, .02, 0], .021, .021, 10)); }
            COURO(b).cyl([0, -.08, 0], [0, .08, 0], .02, .02, 10);
        },
        besta(b, cor) {
            PAU(b).box(0, -.005, .02, .045, .05, .62, .01).box(0, -.05, .2, .036, .09, .2, .012); ACO(b).box(0, -.005, -.3, .06, .06, .06, .01); for (const s of [-1, 1]) ACO(b).tube([[0, .005, -.3], [s * .14, .005, -.31], [s * .26, .005, -.25], [s * .3, .005, -.21]], [.014, .013, .01, .006], 8);
            b.mat(0xe8dcc0, .8).cyl([-.3, .012, -.21], [0, .028, -.05], .0025, .0025, 5).cyl([.3, .012, -.21], [0, .028, -.05], .0025, .0025, 5); ACO(b).box(0, .026, -.04, .022, .024, .03, .004).cyl([0, -.03, .1], [0, -.085, .12], .005, .005, 6); (cor ? brilha(b, cor) : OURO(b)).box(0, .021, -.16, .008, .006, .24, .001); OURO(b).box(0, -.005, .33, .05, .06, .012, .004);
        },
        escudo(b, cor) {
            const f = k => [[0, .34], [.13, .32], [.25, .34], [.26, .1], [.2, -.14], [0, -.36], [-.2, -.14], [-.26, .1], [-.25, .34], [-.13, .32]].map(p => [p[0] * k, p[1] * k]); ACO(b).ext(f(1), .02); PAU(b).ext(f(.92), .012, .009); b.mat(0x6a1422, .7, .1, T.veludo).ext(f(.88), .02, -.008); (cor ? brilha(b, cor) : OURO(b)).at([0, .02, -.024], Q0, b => { b.ring([0, 0, 0], .1, .115, .012, 28); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6, c = a + PI * 2 / 3; b.cyl([cos(a) * .1, sin(a) * .1, 0], [cos(c) * .1, sin(c) * .1, 0], .006, .006, 6); } });
            ACO(b).box(0, .2, .017, .42, .03, .008, .002).box(0, -.1, .017, .36, .03, .008, .002).lathe([0, .02, -.018], [0, 0, -1], [[0, .05], [.02, .042], [.035, .01]], 14); COURO(b).tube([[-.1, .02, .01], [-.06, .02, .06], [.06, .02, .06], [.1, .02, .01]], .012, 6);
        }
    };
    const CORES = [0, ...Object.values(ENCANTOS).map(e => e.cor)], guarda = new Map();
    const malha = (t, cor) => { const k = t + cor; let m = guarda.get(k); if (!m) guarda.set(k, m = JM.mesh(b => FAZ[t](b, cor))); return m; };
    let mFlecha = null, mCorda = null;
    const flecha = () => mFlecha || (mFlecha = JM.mesh(b => { b.mat(0xb08a54, .6, 0, T.madeira).cyl([0, 0, .32], [0, 0, -.34], .006, .006, 7); ACO(b).cyl([0, 0, -.33], [0, 0, -.42], .017, .001, 6); b.mat(0xe8e0d0, .9); for (let i = 0; i < 3; i++) b.at([0, 0, .25], qAxis(Z, i * 2.094), b => b.box(0, .022, 0, .002, .036, .1, .0005)); }));
    /* corda do arco: um cilindro de 1 m em -Z, esticado entre dois pontos */
    const corda = () => mCorda || (mCorda = JM.mesh(b => b.mat(0xe8dcc0, .8, 0, 0, .1).cyl([0, 0, 0], [0, 0, -1], 1, 1, 5, 0)));
    const fio = (a, b) => { const d = sub(b, a), l = len(d) || 1e-3; return trs(a, qFromTo([0, 0, -1], mul(d, 1 / l)), [.0022, .0022, l]); };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: O QUE A PESSOA CARREGA                 */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let bau = [], mao = [], vezDe = 0, sacada = false, segurando = false, defende = false, guardaV = 0, quebrado = 0, cd = 0, puxada = 0, golpeT = 9, golpeD = .3, corte = null, ladoE = false, atacou = 0;
    const boa = a => a && TIPOS[a.t] && RARO[a.r] && Array.isArray(a.e) && a.e.length === a.r && a.e.every(k => ENCANTOS[k]) ? a : null, acha = id => PAREDE.find(a => a.id === id) || bau.find(a => a.id === id);
    function ler() { bau = JM.opcoes.armas.bau.filter(boa); mao = JM.opcoes.armas.mao.map(acha).filter(Boolean).slice(0, LIMITE); if (mao.filter(a => a.t === "escudo").length > 1) mao = [mao[0]]; vezDe = 0; }
    const gravar = () => JM.opcao("armas", { mao: mao.map(a => a.id), bau });
    const ataques = () => mao.filter(a => a.t !== "escudo"), ativa = () => { const l = ataques(); return l[vezDe % (l.length || 1)] || null; }, escudo = () => mao.find(a => a.t === "escudo") || null, duas = () => { const l = ataques(); return l.length === 2 && l.every(a => a.t === "espada"); };
    const comEscudo = () => { const a = ativa(); return !!escudo() && !(a && a.t === "arco"); };   /* o arco ocupa as duas mãos: o escudo vai para as costas até a pessoa defender */
    const ocupado = () => JM.boliche.jogando || JM.sinuca.jogando || JM.basquete.jogando || !!JM.cam.fixa && !JM.batalha.lutando || !!JM.emVR && (JM.xadrez.alunoNaMesa || JM.dama.alunoNaMesa) && !JM.batalha.lutando;
    function sacar(v) { v = !!v && mao.length > 0 && !ocupado(); if (v === sacada) return; sacada = v; segurando = defende = false; puxada = 0; if (v) { const e = escudo(); guardaV = e ? guardaDe(e) : 0; quebrado = 0; } mostrar(); avisar(); }
    /* pega ou devolve; devolve true se mudou */
    function pegar(id, fica) {
        const a = acha(id); if (!a) return false; const i = mao.indexOf(a); if (i >= 0) { if (fica) return true; if (JM.batalha.lutando) { JM.aviso("Não dá para largar uma arma no meio da luta."); return false; } mao.splice(i, 1); vezDe = 0; gravar(); JM.aviso(nome(a) + ": devolvida."); if (!mao.length) sacar(false); mudou(); return true; }
        if (JM.batalha.lutando && !fica) { JM.aviso("Escolha as armas antes da luta."); return false; }
        if (a.t === "escudo" && escudo()) { JM.aviso("Você já carrega um escudo. Devolva o outro primeiro."); return false; } if (mao.length >= LIMITE) { JM.aviso("Você já carrega duas armas (" + mao.map(nome).join(" e ") + "). Devolva uma primeiro."); return false; }
        mao.push(a); const l = ataques(); if (a.t !== "escudo") vezDe = l.indexOf(a); if (duas()) vezDe = 0; gravar(); som(620, 900, .14, "triangle", .09); JM.aviso(nome(a) + ": " + (mao.length < LIMITE ? "cabe mais uma arma." : "suas duas mãos estão cheias.")); mudou(); sacar(true); if (JM.emVR) JM.pulso(PRI(), .6, 60); return true;
    }
    function guardar(a) { if (!boa(a)) return false; if (bau.length >= CHEIO) { JM.aviso("O baú está cheio. Descarte uma arma para guardar a nova."); return false; } if (!bau.some(b => b.id === a.id)) bau.unshift(a); gravar(); mudou(); return true; }
    async function descartar(a) { if (JM.batalha.lutando || !await JM.tela.perguntar({ texto: "Jogar fora a " + nome(a) + "?\n\nNão dá para desfazer.", ok: "Jogar fora" })) return; bau = bau.filter(b => b !== a); mao = mao.filter(b => b !== a); vezDe = 0; if (!mao.length) sacar(false); gravar(); mudou(); }
    /* troca a arma da vez; fora da luta, depois da última vem "guardar" */
    function trocar() { if (!mao.length) return; const n = duas() ? 1 : max(1, ataques().length); segurando = false; puxada = 0; if (!sacada) { vezDe = 0; sacar(true); } else if (vezDe + 1 < n) vezDe++; else { vezDe = 0; if (!JM.batalha.lutando) sacar(false); } cd = max(cd, .2); golpeT = 9; som(420, 560, .08, "triangle", .06); mostrar(); avisar(); }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: ATACAR E DEFENDER                      */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const som = (de, ate, d, tipo, g) => { const a = JM.ia.som(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), v = a.createGain(); o.type = tipo || "sine"; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(max(20, ate), t + d); v.gain.setValueAtTime(g || .12, t); v.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(v).connect(a.destination); o.start(t); o.stop(t + d + .02); };
    const pode = () => sacada && !defende && cd <= 0 && !JM.batalha.caido && !JM.batalha.pausado && ativa();
    function apertar() { if (!sacada && mao.length) return trocar(); if (!ativa()) return JM.aviso("O escudo só defende. Pegue também uma arma."); JM.ia.som(); segurando = true; if (ativa().t !== "arco") bater(); }
    function soltar() { if (!segurando) return; segurando = false; const a = ativa(), k = puxada; puxada = 0; if (a && a.t === "arco" && k > .18 && pode()) bater(k); }
    /* k = quanto o arco foi puxado, de 0 a 1 */
    function bater(k, vr) {
        const a = pode(); if (!a) return false; const t = TIPOS[a.t]; cd = espera(a) * (duas() ? .6 : 1); golpeT = 0; golpeD = min(.34, cd * .8); if (duas()) ladoE = !ladoE; atacou = .35;
        if (t.modo === "corte" || t.modo === "estoca") { som(t.modo === "corte" ? 520 : 700, 160, .16, "triangle", .05); if (!vr) corte = { a, t: .09 }; }
        else { if (a.t === "cajado") som(700, 1300, .16, "sine", .08); else som(260, 90, .12, "triangle", .14); JM.batalha.atirar(a, k || 1, pontaDe(a), vr); if (navigator.vibrate && JM.opcoes.vibrar) try { navigator.vibrate(10); } catch (e) { } }
        return true;
    }
    function defender(v) { v = !!v && sacada && !!escudo() && quebrado <= 0; if (v === defende) return; defende = v; if (v) { segurando = false; puxada = 0; } }
    /* o escudo segura o golpe? devolve true e gasta a guarda */
    function aparar(dano) { const e = escudo(); if (!e || quebrado > 0) return false; guardaV -= dano; som(900, 300, .18, "square", .06); if (guardaV <= 0) { guardaV = 0; quebrado = 3; defende = false; JM.aviso("Seu escudo cedeu! Ele volta em 3 segundos."); som(300, 60, .4, "sawtooth", .1); } return true; }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: A ARMA NA MÃO                          */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let its = null, naParede = [], pontaMundo = [0, 1.4, 0]; const suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const PONTA = { espada: [0, .9, 0], lanca: [0, 1.25, 0], cajado: [0, .725, 0], arco: [0, 0, -.35], besta: [0, .02, -.42], escudo: [0, 0, -.05] };
    const pontaDe = () => pontaMundo;
    /* gira em X (para a frente) e em Z (para o lado), conforme o golpe. k de 0 a 1 */
    function gesto(t, k, e) {   /* -> { q, p } relativos à mão parada; e = mão esquerda */
        const s = e ? -1 : 1, v = sin(min(1, k) * PI); if (t === "espada") return k < 1 ? { q: qMul(qAxis(Z, s * (-.9 + 2.3 * suave(0, .75, k)) * (k < .75 ? 1 : (1 - k) * 4)), qAxis(X, -.45 - 1.05 * v)), p: [-s * .14 * v, .05 * v, -.22 * v] } : { q: qMul(qAxis(Z, -s * .16), qAxis(X, -.45)), p: [0, 0, 0] };
        if (t === "lanca") return { q: qMul(qAxis(Y, s * .05), qAxis(X, -1.36)), p: [-s * .03 * v, .02 * v, -.62 * v] }; if (t === "cajado") return { q: qMul(qAxis(Z, s * .1), qAxis(X, -.3 - .5 * v)), p: [0, .02 * v, -.1 * v] };
        return { q: Q0, p: [0, 0, .06 * v] };
    }
    /* põe na lista L [malha, matriz] tudo o que está nas mãos. B = { p, q } do corpo ou da câmera; D e E = lugar das mãos, em relação a B */
    function noQuest(L, R, g) { const P = g.armasVR, [d, e] = P; if (R.d && d) { L.push([malha(...R.d), trs(d[0], d[1]), 0, g.cen]); if (R.d[0] === "arco") for (const s of [-1, 1]) L.push([corda(), fio(add(d[0], qRot(d[1], [0, s * .59, .165])), add(d[0], qRot(d[1], [0, 0, .165]))), 0, g.cen]); } if (R.e && e) L.push([malha(...R.e), trs(e[0], e[1]), 0, g.cen]); }   /* amigo no VR: a arma vai na mão de verdade */
    function montar(L, B, D, E, S) {   /* S = { d: [t, cor], e: [t, cor] | null, k, ladoE, def, puxa } */
        const e = S.fp ? .6 : 1, poe = (m, p, q) => L.push([m, trs(add(B.p, qRot(B.q, p)), qMul(B.q, q), [e, e, e])]); let ponta = null;   /* na mão de quem joga elas são desenhadas menores, para não tapar a vista */ if (S.d) {
            const [t, cor] = S.d; if (t === "arco") {
                const p = S.fp ? [D[0] - .03, D[1] + .06, D[2] - .06] : add(E, [0, .12, -.1]), q = qAxis(Z, -.12), W = v => add(B.p, qRot(B.q, add(p, qRot(q, mul(v, e))))), u = S.puxa || 0, meio = W([0, 0, .165 + .3 * u]); poe(malha(t, cor), p, q); for (const s of [-1, 1]) L.push([corda(), fio(W([0, s * .59, .165]), meio)]); if (u > 0) poe(flecha(), add(p, qRot(q, [0, 0, (.165 + .3 * u - .32) * e])), q); ponta = W(PONTA.arco);
            } else { const g = gesto(t, S.ladoE ? 1 : S.k), p = add(D, g.p), q = t === "besta" && !S.fp ? qAxis(X, 0) : g.q; poe(malha(t, cor), p, q); ponta = add(B.p, qRot(B.q, add(p, qRot(q, mul(PONTA[t], e))))); }
        }
        if (S.e) { const [t, cor] = S.e; if (t === "escudo") { const c = S.fp ? S.def ? [E[0] * .25, -.27, -.5] : [E[0] - .05, -.42, -.5] : S.def ? [-.05, E[1] + .22, E[2] - .16] : add(E, [-.04, 0, -.05]); poe(malha(t, cor), c, S.def ? qAxis(X, .06) : qMul(qAxis(Y, .5), qAxis(Z, .12))); } else { const g = gesto(t, S.ladoE ? S.k : 1, true); poe(malha(t, cor), add(E, g.p), g.q); } }
        return ponta;
    }
    const meuEstado = () => { const a = ativa(), e = escudo(); return { d: a && !(defende && a.t === "arco") ? [a.t, corDe(a)] : null, e: duas() ? ["espada", corDe(ataques()[1])] : e && (comEscudo() || defende) ? ["escudo", corDe(e)] : null, k: golpeT / golpeD, ladoE: duas() && ladoE, def: defende, puxa: puxada }; };
    /* o que os amigos veem: [tipo, cor, tipo da esquerda, cor]; 0 = nada. gestoAtual vai no pacote de posição (mod_21): 0 parado, 1 atacando, 2 defendendo */
    const resumo = () => { if (!sacada) return []; const s = meuEstado(), a = ativa(); return [a ? a.t : 0, a ? corDe(a) : 0, s.e ? s.e[0] : escudo() ? "escudo" : 0, s.e ? s.e[1] : corDe(escudo())]; };
    const certoResumo = l => { if (!Array.isArray(l) || l.length !== 4 || !(l[0] === 0 || TIPOS[l[0]] && l[0] !== "escudo") || !(l[2] === 0 || l[2] === "espada" || l[2] === "escudo") || !CORES.includes(l[1]) || !CORES.includes(l[3])) return null; return { d: l[0] ? [l[0], l[1]] : null, e: l[2] ? [l[2], l[3]] : null, k: 1, lado: 0 }; };
    /* amigo g (mod_21): R = o resumo já conferido, p e giro do corpo, alto = tamanho */
    function noAmigo(L, R, g, alto, dt) { if (g.armasVR) return noQuest(L, R, g); if (g.ato === 1 && !(R.k < 1)) { R.k = 0; if (R.e && R.e[0] === "espada") R.lado = !R.lado; } R.k = min(1, R.k + dt / .32); const l = []; montar(l, { p: [g.p[0], 0, g.p[2]], q: qAxis(Y, g.giro) }, [.222, .868 * alto, -.13], [-.222, .868 * alto, -.13], { d: R.d && !(g.ato === 2 && R.d[0] === "arco") ? R.d : null, e: R.e && (g.ato === 2 || !(R.d && R.d[0] === "arco")) ? R.e : null, k: R.k, ladoE: !!R.lado, def: g.ato === 2, puxa: 0 }); for (const [m, x] of l) L.push([m, x, 0, g.cen]); }

    /* ---- VR ---- a arma da vez na mão direita; escudo, segunda espada ou arco na esquerda (h.base vem do mod_08) */
    let ant = null, antP = {}; const maoDoLado = s => { for (const h of JM.maos ? JM.maos.values() : []) if (h.lado === s && h.base) return h; return null; };
    const PRI = () => JM.opcoes.canhoto ? "left" : "right", SEC = () => JM.opcoes.canhoto ? "right" : "left";   /* mão da arma e a outra */
    let naMaoVR = { d: null, e: null }, miraO = null;   /* onde estão as armas no VR (vai para os amigos) e de onde sai a mira */
    const eixo = (h, t) => t === "lanca" ? h.base.f : norm(add(mul(h.base.u, .85), mul(h.base.f, .5)));
    function montarVR(L, dt) {
        const D = maoDoLado(PRI()), E = maoDoLado(SEC()), a = ativa(), e = escudo(); defende = false; pontaMundo = null; naMaoVR = { d: null, e: null };
        if (a && a.t === "arco") {
            if (E) { const pux = segurando && D ? sub(E.base.p, D.base.p) : null, l = pux ? clamp(len(pux), .05, .6) : 0, f = pux && l > .12 ? norm(pux) : E.base.f, q = M.qMul(qFromTo([0, 0, -1], f), Q0), W = v => add(E.base.p, qRot(q, v)); puxada = pux ? clamp((l - .12) / .4, 0, 1) : 0; L.push([malha("arco", corDe(a)), trs(E.base.p, q)]); const meio = segurando && D ? D.base.p : W([0, 0, .165]); for (const s of [-1, 1]) L.push([corda(), fio(W([0, s * .59, .165]), meio)]); if (segurando && D) L.push([flecha(), trs(add(meio, mul(f, .32)), q)]); pontaMundo = W([0, 0, -.1]); mira = f; miraO = E.base.p; naMaoVR.d = [E.base.p, q]; }
        } else {
            if (D && a) { const x = eixo(D, a.t), q = a.t === "besta" ? qFromTo([0, 0, -1], D.base.f) : qFromTo(Y, x); L.push([malha(a.t, corDe(a)), trs(D.base.p, q)]); pontaMundo = add(D.base.p, qRot(q, PONTA[a.t])); mira = D.rd || D.base.f; miraO = D.rp || D.base.p; naMaoVR.d = [D.base.p, q]; varrer("d", a, D.base.p, pontaMundo, dt); }
            if (E && duas()) { const b = ataques()[1], q = qFromTo(Y, eixo(E, "espada")); L.push([malha("espada", corDe(b)), trs(E.base.p, q)]); naMaoVR.e = [E.base.p, q]; varrer("e", b, E.base.p, add(E.base.p, qRot(q, PONTA.espada)), dt); }
            else if (E && e) { const n = JM.cabeca.fh, q = qMul(qAxis(Y, Math.atan2(-n[0], -n[2])), qAxis(X, clamp((JM.cabeca.p[1] - .5 - E.base.p[1]) * .8, -.9, .2))); L.push([malha("escudo", corDe(e)), trs(E.base.p, q)]); naMaoVR.e = [E.base.p, q]; defende = quebrado <= 0 && E.base.p[1] > JM.cabeca.p[1] - .62 && dot(sub(E.base.p, JM.cabeca.p), n) > .12; }
        }
    }
    let mira = [0, 0, -1], cdL = { d: 0, e: 0 };
    /* golpe de verdade: a lâmina precisa vir rápido */
    function varrer(k, a, base, ponta, dt) { const m = TIPOS[a.t].modo; if (m !== "corte" && m !== "estoca") return; cdL[k] -= dt; const solo = qRot(qAxis(Y, -JM.rig.yaw), sub(ponta, JM.rig.p)), p = antP[k]; antP[k] = solo; if (!p || dt <= 0) return; const v = len(sub(solo, p)) / dt;   /* em relação ao chão do jogador: andar ou girar não é golpear */ if (v > (m === "corte" ? 2.4 : 1.6) && v < 40 && cdL[k] <= 0 && !JM.batalha.caido && JM.batalha.lamina(a, base, ponta)) { cdL[k] = .32; atacou = .3; JM.pulso(k === "d" ? PRI() : SEC(), .9, 70); som(520, 160, .14, "triangle", .06); } }
    /* pinça ou gatilho (mod_08) */
    function pinca(h) {
        const p = h.dedo || h.base && h.base.p; if (!p || JM.cenario !== "salao") return false; for (const a of naParede) if (len(sub(p, a.c)) < .24) { pegar(a.id); return true; } const longe = !h.dedo || h.pin < .04 ? !JM.batalha.lutando && !h.ponto && h.rp && tocada(h) : null; if (longe) { pegar(longe.id); return true; } if (JM.batalha.apanhar(p)) return true; if (!sacada) return false; const a = ativa();
        if (h.lado === SEC() && a && a.t === "arco" && ataques().length < 2) return false; if (h.lado === SEC()) { if (a && a.t !== "arco" && ataques().length > 1 && !duas() || a && a.t === "arco" && ataques().length > 1) { trocar(); return true; } return false; } if (!a) return false; const m = TIPOS[a.t].modo; if (m === "corte" || m === "estoca") return false; segurando = true; h.arma = true; if (m !== "arco" && bater(1, { o: miraO, d: mira })) JM.pulso(h, .7, 50); return true;
    }
    function soltaPinca(h) { h.arma = false; if (!segurando) return; segurando = false; const a = ativa(), k = puxada; puxada = 0; if (a && a.t === "arco" && k > .15) { bater(k, { o: miraO, d: mira }); JM.pulso(h, .8, 60); } }

    /* mira das armas de tiro no VR: um anel onde o tiro vai bater, dourado quando pega em alguém */
    let miraOn = false, miraAlvo = false, pontoVR = null;
    function miraVR(a) {
        const v = sacada && a && TIPOS[a.t].v; pontoVR.oculto = !v || !naMaoVR.d || !miraO; if (pontoVR.oculto) return; const x = JM.batalha.apontado(miraO, mira, v); let p = x && x.q; if (!p) { p = miraO; for (let i = 0; i < 60; i++) { const n = add(p, mul(mira, .2)); if (i > 4 && JM.batalha.solido(n)) break; p = n; } } const d = sub(JM.cabeca.p, p), s = clamp(len(d) * .022, .02, .16); pontoVR.mesh = x ? pontoVR.sim : pontoVR.nao; pontoVR.M = trs(p, qFromTo(Z, norm(d)), [s, s, s]);
    }
    function animar(dt) {
        if (JM.batalha.pausado) dt = 0; if (corte && (corte.t -= dt) <= 0) { const a = corte.a; corte = null; if (sacada) JM.batalha.cortar(a); }   /* a lâmina chega um instante depois do toque */
        if (cd > 0) cd -= dt; if (golpeT < 9) golpeT += dt; if (atacou > 0) atacou -= dt; if (sacada && (ocupado() || JM.cenario !== "salao")) sacar(false); const e = escudo();
        if (quebrado > 0) { if ((quebrado -= dt) <= 0 && e) guardaV = guardaDe(e) * .5; } else if (e && sacada && !defende) guardaV = min(guardaDe(e), guardaV + dt * guardaDe(e) * .22);
        if (segurando && !JM.emVR && !document.body.classList.contains("jogando")) { segurando = false; puxada = 0; } if (segurando && !JM.emVR) { const a = ativa(); if (a && a.t === "arco") puxada = cd > 0 ? 0 : min(1, puxada + dt / TIPOS.arco.puxa * (poder(a, "vento") ? 1.3 : 1)); else bater(); }
        const at = ativa(), tiro = sacada && !JM.emVR && at && !!TIPOS[at.t].v, vejo = tiro || sacada && !JM.emVR && JM.batalha.lutando; if (vejo !== miraOn) { miraOn = vejo; document.body.classList.toggle("mirando", vejo); } if (vejo) { gid("mira").classList.toggle("tiro", tiro); const x = tiro && !!JM.batalha.apontado(JM.cam.p, qRot(qMul(qAxis(Y, JM.cam.yaw), qAxis(X, JM.cam.pit)), [0, 0, -1]), TIPOS[at.t].v); if (x !== miraAlvo) { miraAlvo = x; gid("mira").classList.toggle("alvo", x); } }
        naMaoVR = { d: null, e: null }; const L = []; if (sacada && !(JM.menu.aberto && !JM.emVR)) {
            if (JM.emVR) { if (JM.cabeca) montarVR(L, dt); }
            else { const v = JM.vista; if (v && v.fora) pontaMundo = montar(L, { p: [JM.cam.p[0], JM.cam.y, JM.cam.p[2]], q: qAxis(Y, JM.cam.yaw) }, [.222, .868 * (JM.cam.p[1] - JM.cam.y - .13) / 1.4, -.13], [-.222, .868 * (JM.cam.p[1] - JM.cam.y - .13) / 1.4, -.13], meuEstado()) || pontaMundo; else { const x = min(.24, .5 * (JM.cv.clientWidth / JM.cv.clientHeight) * .62), S = meuEstado(); S.fp = true; pontaMundo = montar(L, { p: JM.cam.p, q: qMul(qAxis(Y, JM.cam.yaw), qAxis(X, JM.cam.pit)) }, [x, -.3, -.56], [-x, -.3, -.56], S) || JM.cam.p; } }
        } else antP = {}; if (JM.emVR && JM.cabeca) miraVR(at); else pontoVR.oculto = true;
        its.forEach((it, i) => { const l = L[i]; it.oculto = !l; if (l) { it.mesh = l[0]; it.M = l[1]; } }); for (const a of naParede) a.it.oculto = mao.some(m => m.id === a.id);
        if (sacada && !JM.emVR) { const g = gid("ar-guarda"), k = e ? guardaV / guardaDe(e) : 0; g.style.setProperty("--k", Math.round(k * 100) + "%"); gid("bt-atacar").style.setProperty("--k", Math.round((ativa() && ativa().t === "arco" ? puxada : 1 - clamp(cd / (ativa() ? espera(ativa()) : 1), 0, 1)) * 100) + "%"); }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: PAREDE, TELA E BOTÕES                  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* painel de madeira na parede oeste (mod_23), z do meio = 6,88; u = para a direita de quem olha. [u, y, giro, para a parede] */
    const QUADRO = { x: -9.74, z: 6.88 }, NO = { cajado: [-.93, 1.5, 0], espada: [-.62, 2.28, PI], arco: [-.22, 1.2, 0], escudo: [0, 2.28, 0], besta: [.3, 1.2, 0], espada2: [.62, 2.28, PI], lanca: [.93, 1.38, 0] };
    function pendurar() {
        const qW = qAxis(Y, PI / 2); for (const a of PAREDE) { const k = a.id.slice(2), [u, y, g] = NO[k], p = [QUADRO.x + (k === "escudo" ? .06 : .04), y, QUADRO.z - u]; let q = qAxis(Z, g); if (k === "arco") q = qAxis(Y, PI / 2); if (k === "besta") q = qAxis(X, PI / 2); if (k === "escudo") q = qAxis(Y, PI);
            const it = JM.adicionar(malha(a.t, 0), trs(p, qMul(qW, q)), { nome: "arma", cen: "salao" }), c = { cajado: .1, espada: -.4, espada2: -.4, lanca: .2 }[k] || 0; naParede.push({ id: a.id, it, c: add(p, [0, c, 0]), h: { cajado: .7, espada: .5, espada2: .5, lanca: 1.05, arco: .55, besta: .3, escudo: .3 }[k] }); }
    }
    /* toque numa arma pendurada: distância do raio à linha em pé que passa pelo meio dela */
    function tocada({ rp, rd }) { let b = null, bd = .2; if (rd[0] > -.05) return null; const t = (QUADRO.x + .05 - rp[0]) / rd[0]; if (t < 0 || t > 4.2) return null; const p = add(rp, mul(rd, t)); for (const a of naParede) { const d = hypot(max(0, abs(p[1] - a.c[1]) - a.h), p[2] - a.c[2]); if (d < bd) { bd = d; b = a; } } return b; }
    function toque() {
        const cv = JM.cv; let id = null, x = 0, y = 0, t0 = 0, m = 0; cv.addEventListener("pointerdown", e => { if (id !== null) return; id = e.pointerId; x = e.clientX; y = e.clientY; t0 = performance.now(); m = 0; }); cv.addEventListener("pointermove", e => { if (e.pointerId === id) m = max(m, hypot(e.clientX - x, e.clientY - y)); });
        for (const n of ["pointerup", "pointercancel"]) addEventListener(n, e => { if (e.pointerId !== id) return; id = null; if (n === "pointercancel" || e.target !== cv || JM.emVR || m > 12 || performance.now() - t0 > 450 || JM.cenario !== "salao" || JM.batalha.lutando || !document.body.classList.contains("jogando")) return; const a = tocada(JM.raioTela(x, y)); if (a) pegar(a.id); });
    }
    const avisar = () => { if (JM.amigos.quantos) JM.amigos.enviar({ t: "arma", l: resumo() }); };
    function mudou() { avisar(); listar(); mostrar(); }
    const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
    function cartao(a) {
        const d = el("div", "arma r" + a.r), tem = mao.includes(a), t = el("p", "arma-n", nome(a)), b = el("button", tem ? "ok" : "", tem ? "Devolver" : "Levar"), f = el("div", "fila"); d.append(t, el("p", "arma-d", numeros(a))); if (a.r) { t.style.color = RARO[a.r].cor; for (const x of efeitos(a)) d.append(el("p", "arma-e", x)); } else d.append(el("p", "arma-e", TIPOS[a.t].sobre)); b.type = "button"; b.onclick = () => pegar(a.id); f.append(b);
        if (a.r) { const j = el("button", "", "Jogar fora"); j.type = "button"; j.onclick = () => descartar(a); f.append(j); } d.append(f); return d;
    }
    function listar() { const m = gid("arm-mao"), p = gid("arm-parede"), b = gid("arm-bau"); m.textContent = mao.length ? "Você leva: " + mao.map(nome).join(" e ") + "." : "Você não leva nenhuma arma. Pode levar duas."; p.textContent = ""; p.append(...PAREDE.map(cartao)); b.textContent = ""; if (bau.length) b.append(...bau.map(cartao)); else b.append(el("p", "aj", "Vazio. Vença a Flora para ganhar uma arma mágica.")); }
    function mostrar() {
        document.body.classList.toggle("armado", sacada); const a = ativa(), l = ataques(), B = gid("bt-trocar"), so = !mao.length; B.hidden = so || !sacada && ocupado() || sacada && JM.batalha.lutando && (l.length < 2 || duas()); const prox = !sacada ? "Sacar arma" : duas() || vezDe + 1 >= l.length ? JM.batalha.lutando ? "Trocar" : "Guardar" : TIPOS[l[vezDe + 1].t].nome.split(" ")[0]; B.textContent = prox;
        gid("bt-atacar").hidden = !sacada || !a; gid("bt-atacar").firstElementChild.textContent = a ? a.t === "arco" ? "Puxar" : a.t === "cajado" || a.t === "besta" ? "Atirar" : "Atacar" : ""; gid("bt-defender").hidden = !sacada || !escudo();
    }
    function botoes() {
        const liga = (id, a, s) => { const b = gid(id); let p = null; b.addEventListener("pointerdown", e => { e.preventDefault(); if (p !== null) return; p = e.pointerId; try { b.setPointerCapture(p); } catch (x) { } a(); }); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(n, e => { if (e.pointerId === p) { p = null; s(); } }); };
        liga("bt-atacar", apertar, soltar); liga("bt-defender", () => defender(true), () => defender(false)); gid("bt-trocar").onclick = trocar;
        const vale = e => !(JM.emVR || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !document.body.classList.contains("jogando") || document.body.classList.contains("bolando") || e.target.matches("input,textarea,select"));
        addEventListener("keydown", e => { if (!vale(e)) return; if (e.code === "KeyF") apertar(); else if (e.code === "KeyG") defender(true); else if (e.code === "KeyQ") trocar(); }); addEventListener("keyup", e => { if (e.code === "KeyF") soltar(); else if (e.code === "KeyG") defender(false); });
    }
    JM.armas = {
        /* no VR, a mão que segura a arma da luta não faz o gesto de andar */ ocupa: lado => !!(JM.emVR && sacada && JM.batalha.lutando && lado === PRI()), get mirando() { return miraOn; }, get posesVR() { return JM.emVR && sacada ? naMaoVR : null; }, TIPOS, ENCANTOS, RARO, PAREDE, malha, flecha, som, poder, nome, danoDe, corDe, numeros, efeitos, sortear, guardar, pegar, sacar, trocar, apertar, soltar, defender, aparar, pinca, soltaPinca, resumo, certoResumo, noAmigo, avisar, mostrar, listar, avisarPara: id => JM.amigos.enviar({ t: "arma", l: resumo() }, id),
        get ativa() { return ativa(); }, get escudo() { return escudo(); }, get duas() { return duas(); }, get levando() { return mao; }, get bau() { return bau; }, get sacada() { return sacada; }, get defendendo() { return defende; }, get gestoAtual() { return defende ? 2 : atacou > 0 ? 1 : 0; }, cheiaGuarda() { const e = escudo(); guardaV = e ? guardaDe(e) : 0; quebrado = 0; }, texto: () => "Escolher armas", abrir: () => { listar(); JM.tela.jogo("armas"); }
    };
    JM.registrar("armas", 89, async function () {
        ler(); pendurar(); { const anel = c => JM.mesh(b => b.mat(c, .5, 0, 0, 1.2).ring([0, 0, 0], .8, 1, .06, 28).ball([0, 0, 0], .16, 8)), nao = anel(0xffffff), sim = anel(0xffb020); pontoVR = JM.adicionar(nao, null, { nome: "mira vr", oculto: true, sim, nao }); } its = Array.from({ length: 6 }, () => JM.adicionar(malha("espada", 0), null, { nome: "arma na mao", oculto: true })); botoes(); toque(); listar(); mostrar(); JM.ganchos.push(animar);
        gid("arm-desafio").onclick = () => JM.tela.aba("desafio"); document.addEventListener("jogo:restaurado", () => { ler(); mudou(); });
    });
})();
