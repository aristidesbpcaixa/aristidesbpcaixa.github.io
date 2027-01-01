/* =====================================================================
   salamagia — mod_36_batalha.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   O Desafio da Flora: no próprio salão, ela vira bruxa (vestido preto, chapéu e foice; o desenho é do mod_04), lança os feitiços da antiga arena
   e dá vida às duas armaduras que ficam entre o cinema e o basquete. Os jogadores lutam com as armas do mod_35. A luta é programada, sem IA.
   - Quem começa é o dono da luta: só no aparelho dele a Flora e as armaduras pensam. Os amigos recebem o estado 10 vezes por segundo.
     Cada aparelho decide se o PRÓPRIO jogador foi atingido, e avisa ao dono quando a própria arma acertou alguém.
   - Venceu: cada jogador ganha a própria arma mágica, que já fica guardada no baú e aparece flutuando onde ela caiu.
   - Mensagens "bt" (mod_21): "abre" { n, s } começou · "entra" · "e" estado · "t" feitiço · "s" tiro de um jogador (só para ver) · "h" acerto · "v" vida de cada um · "fim" { g } · "sai".
   Uso: JM.batalha.usar()  .sair()  .lutando  .contexto()      Níveis vencidos: opção "flora" (0 a 3).
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl || !JM.armas) return;
    const { M, T } = JM, { PI, sin, cos, min, max, abs, hypot, add, sub, mul, dot, len, norm, mix3, clamp, cross, qAxis, qMul, qRot, qFromTo, trs, mm, X, Y, Z, Q0 } = M, gid = i => document.getElementById(i), A = JM.armas;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: AJUSTE FINO                            */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* vida, dano (forca multiplica), anda = m/s, tele = segundos de aviso antes do feitiço, pausa = entre ataques, armad = armaduras no começo, volta = segundos até ela poder levantar outra */
    const NIVEIS = [null,
        { nome: "Aprendiz", vida: 260, ferro: 70, forca: .6, anda: 1, tele: 1.25, pausa: [1.9, 3], usa: ["faisca", "faisca", "fogo"], armad: 1, volta: 26, defende: .15 },
        { nome: "Feiticeira", vida: 400, ferro: 90, forca: .8, anda: 1.3, tele: 1, pausa: [1.4, 2.4], usa: ["faisca", "fogo", "gelo"], armad: 1, volta: 18, defende: .3 },
        { nome: "Grã-mestra", vida: 580, ferro: 110, forca: 1, anda: 1.6, tele: .8, pausa: [1, 1.8], usa: ["faisca", "fogo", "gelo", "fogo"], armad: 2, volta: 13, defende: .42 }];
    const FEITICOS = { faisca: { nome: "Faísca", cor: 0xffd84a, v: 8, dano: 12, raio: .06 }, fogo: { nome: "Fogo", cor: 0xff5a1a, v: 6, dano: 24, raio: .12 }, gelo: { nome: "Gelo", cor: 0x9fe8ff, v: 7, dano: 10, raio: .09, prende: 2 } };
    const FOICE = { t: 1.15, bate: .72, alc: 2.55, cone: 1.25, dano: 28 }, ALAB = { t: 1.5, bate: .85, alc: 2, cone: .55, dano: 18 }, VIDA = 100, CAIDO = 12;   /* CAIDO = segundos até voltar, com amigos de pé */
    const FALAS = { comeca: ["Quer me desafiar? Então conheça a bruxa que mora em mim!", "Que a foice decida!", "Sem lições hoje. Só luta!"], chama: ["Levantem-se, guardiões!", "Ferro velho, obedeça!"], acerta: ["Peguei você!", "Levante essa guarda!"], perde: ["Eu venci desta vez. Quer a revanche?", "Foi por pouco. Tente outra arma."], vence: ["Muito bem! Você mereceu esta arma.", "Derrotada! Leve o meu presente."] };
    const CASA = [[1.35, -10.5], [3.2, -10.5]], sorteio = l => l[Math.random() * l.length | 0], entre = (a, b) => a + Math.random() * (b - a), suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: CAMINHOS E OBSTÁCULOS                  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* o que tapa tiro e visão até o alto: muro do quadro e grade do basquete [x0, z0, x1, z1, altura]; os outros móveis só até .8 m */
    const ALTO = [[-6.35, 3.7, -1.25, 4.14, 3.4], [4.25, -11, 4.35, -5.4, 3.1], [-10, 8.9, -8.1, 11, 4], [-.34, 7, -.22, 11, 2.35]], C = .25, NX = 80, NZ = 88;
    let solo = null, campo = new Float32Array(NX * NZ), tCampo = 0;
    const cel = (x, z) => clamp(Math.floor((x + 10) / C), 0, NX - 1) + NX * clamp(Math.floor((z + 11) / C), 0, NZ - 1), meio = i => [(i % NX + .5) * C - 10, (Math.floor(i / NX) + .5) * C - 11];
    function medir() { solo = new Uint8Array(NX * NZ); for (let i = 0; i < NX * NZ; i++) { const [x, z] = meio(i); solo[i] = abs(x) > 9.4 || abs(z) > 10.35 || JM.salas.salao.chao.some(o => x > o[0] && x < o[2] && z > o[1] && z < o[3]) ? 1 : 0; } }
    /* distância, andando, de cada ponto do chão até o jogador mais perto */
    function espalhar(alvos) {
        campo.fill(1e6); const F = []; for (const p of alvos) { let i = cel(p[0], p[2]); if (solo[i]) { let b = -1, bd = 9; for (let k = 0; k < NX * NZ; k++) if (!solo[k]) { const [x, z] = meio(k), d = hypot(x - p[0], z - p[2]); if (d < bd) { bd = d; b = k; } } if (b < 0) continue; i = b; } campo[i] = 0; F.push(i); }
        for (let h = 0; h < F.length; h++) { const i = F[h], x = i % NX, z = Math.floor(i / NX), d = campo[i] + 1; if (x > 0 && !solo[i - 1] && campo[i - 1] > d) { campo[i - 1] = d; F.push(i - 1); } if (x < NX - 1 && !solo[i + 1] && campo[i + 1] > d) { campo[i + 1] = d; F.push(i + 1); } if (z > 0 && !solo[i - NX] && campo[i - NX] > d) { campo[i - NX] = d; F.push(i - NX); } if (z < NZ - 1 && !solo[i + NX] && campo[i + NX] > d) { campo[i + NX] = d; F.push(i + NX); } }
    }
    /* dá para ir em linha reta? */
    function reto(a, b) { const d = hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / .15); for (let i = 1; i < n; i++) if (solo[cel(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)]) return false; return true; }
    const tapa = (x, y, z) => ALTO.some(o => x > o[0] && x < o[2] && z > o[1] && z < o[3] && y < o[4]), solido = p => abs(p[0]) > 9.9 || abs(p[2]) > 10.9 || p[1] < .01 || p[1] > 7 || tapa(...p) || p[1] < .78 && JM.salas.salao.chao.some(o => p[0] > o[0] + .2 && p[0] < o[2] - .2 && p[2] > o[1] + .2 && p[2] < o[3] - .2);
    const ve = (a, b) => { const d = sub(b, a), n = Math.ceil(len(d) / .2); for (let i = 1; i < n; i++) { const p = add(a, mul(d, i / n)); if (tapa(...p)) return false; } return true; };
    /* um passo de e = { x, z } em direção a (x, z) ou, sem caminho reto, pelo chão livre até o jogador; devolve para onde foi */
    function andar(e, alvo, passo) {
        let d = null; if (alvo && reto([e.x, e.z], alvo)) d = [alvo[0] - e.x, alvo[1] - e.z]; else { const i = cel(e.x, e.z), x = i % NX, z = Math.floor(i / NX); let b = campo[i], q = -1; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) { const u = x + a, w = z + c, k = u + w * NX; if (!a && !c || u < 0 || w < 0 || u >= NX || w >= NZ || solo[k] || a && c && (solo[x + a + z * NX] || solo[x + w * NX])) continue; const v = campo[k] + (a && c ? .4 : 0); if (v < b || q < 0 && solo[i]) { b = v; q = k; } } if (q >= 0) { const m = meio(q); d = [m[0] - e.x, m[1] - e.z]; } }
        const l = d ? hypot(...d) : 0; if (l < .02) return null; const k = min(passo, l) / l, nx = e.x + d[0] * k, nz = e.z + d[1] * k; if (!solo[cel(nx, nz)] || solo[cel(e.x, e.z)]) { e.x = nx; e.z = nz; } else if (!solo[cel(nx, e.z)]) e.x = nx; else if (!solo[cel(e.x, nz)]) e.z = nz; else return null; return d;
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: ARMADURAS, TIROS E EFEITOS             */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* pés em y = 0; quadril em .85; ombros em 1.32; olha para +Z, como antes no salão */
    const FERRO = b => b.mat(0x8c929a, .3, .9, T.ferro), ESCURO = b => b.mat(0x2d2e30, .5, .8, T.ferro);
    const PECAS = {
        tronco(b) { FERRO(b).lathe([0, .8, 0], Y, [[0, .17], [.12, .15], [.34, .2], [.5, .19], [.58, .08]], 18).lathe([0, 1.4, 0], Y, [[0, .07], [.05, .11], [.2, .12], [.3, .08], [.34, .01]], 16); for (const s of [-1, 1]) b.ball([s * .25, 1.31, 0], .095, 12); b.mat(0x101014, .8).box(0, 1.54, .11, .15, .025, .03); b.mat(0xc9a24a, .35, .8).cyl([0, .92, 0], [0, .95, 0], .158, .16, 18, 0); b.mat(0x7a2238, 1, 0, T.veludo).lathe([0, 1.72, -.02], Y, [[0, .02], [.1, .045], [.2, .01]], 8); },
        perna(b) { FERRO(b).lathe([0, 0, 0], [0, -1, 0], [[0, .09], [.37, .08], [.45, .065], [.79, .06], [.85, .07]], 12).ball([0, -.4, .02], .078, 10).box(0, -.81, .06, .13, .08, .24, .025); },
        esq(b) { FERRO(b).cyl([0, 0, 0], [.02, -.42, .05], .055, .048, 10).ball([.02, -.42, .05], .055, 10).cyl([.02, -.42, .05], [-.08, -.44, .26], .046, .042, 10).ball([-.09, -.44, .28], .05, 8); },
        dir(b) { FERRO(b).cyl([0, 0, 0], [-.02, -.42, .05], .055, .048, 10).ball([-.02, -.42, .05], .055, 10).cyl([-.02, -.42, .05], [.06, -.44, .26], .046, .042, 10).ball([.07, -.44, .28], .05, 8); b.mat(0x4a2c18, .6, 0, T.madeira).cyl([.07, -1.3, .28], [.07, .95, .28], .018, .018, 8); FERRO(b).lathe([.07, .93, .28], Y, [[0, .024], [.05, .045], [.32, .002]], 8); b.at([.07, .8, .28], qAxis(Y, -PI / 2), b => b.ext([[.01, -.06], [.2, -.16], [.25, 0], [.2, .16], [.01, .06]], .016)); ESCURO(b).cyl([.07, .7, .28], [.07, .9, .28], .026, .026, 8); },
        olhos: b => b.mat(0xff3a5a, .4, 0, 0, 1.6).box(0, 1.54, .128, .13, .014, .006, .001)
    };
    let mP = null, corpos = [], bolas = {}, voos = [], faiscas = [], runas = {}, runa = null, disco = null, minha = null, premio = null, raioLuz = null, raios = [];
    const bola = cor => bolas[cor] || (bolas[cor] = JM.mesh(b => b.mat(cor, .4, 0, 0, 1).ball([0, 0, 0], 1, 10)));
    const novo = (m, mais) => JM.adicionar(m, null, Object.assign({ nome: "batalha", cen: "salao", oculto: true }, mais));
    const FORMA = { faisca: [[-1, -.25], [1, .25]], fogo: [[0, 1], [.95, -.7], [-.95, -.7], [0, 1]], gelo: [[-1, .6], [-.35, -.6], [.35, .6], [1, -.6]] };
    function malhas() {
        mP = {}; for (const k in PECAS) mP[k] = JM.mesh(PECAS[k]); corpos = CASA.map(() => ({ tronco: novo(mP.tronco), p0: novo(mP.perna), p1: novo(mP.perna), esq: novo(mP.esq), dir: novo(mP.dir), olhos: novo(mP.olhos) }));
        for (let i = 0; i < 60; i++) voos.push({ it: novo(bola(0xffd84a)), vivo: false }); for (let i = 0; i < 64; i++) faiscas.push({ it: novo(bola(0xffd84a)), t: 0 });
        for (const k in FORMA) runas[k] = JM.mesh(b => { b.mat(FEITICOS[k].cor, .5, 0, 0, 1.2); FORMA[k].slice(1).forEach((p, i) => b.cyl([...FORMA[k][i], 0], [...p, 0], .05, .05, 6)); b.ring([0, 0, 0], 1.25, 1.3, .03, 36); }); runa = novo(runas.fogo);
        const d = JM.mesh(b => { b.mat(0x58b6ff, .4, 0, 0, 1.2).ring([0, 0, 0], .72, .75, .015, 44).ring([0, 0, 0], .5, .512, .01, 36); for (let i = 0; i < 6; i++) { const a = i * PI / 3, c = a + PI / 3 * 2; b.cyl([cos(a) * .72, sin(a) * .72, 0], [cos(c) * .72, sin(c) * .72, 0], .005, .005, 5); } }); disco = novo(d); minha = novo(d);
        premio = novo(A.malha("espada", 0)); raioLuz = novo(JM.mesh(b => { b.mat(0xffe8a0, .5, 0, 0, .5); for (let i = 0; i < 7; i++) { const a = i * 2 * PI / 7; b.cyl([cos(a) * .42, 0, sin(a) * .42], [cos(a) * .42, 2.6, sin(a) * .42], .006, .001, 5, 0); } b.at([0, .01, 0], qAxis(X, -PI / 2), b => b.ring([0, 0, 0], .44, .47, .01, 36)); }));
        const mr = JM.mesh(b => b.mat(0xffe14a, .4, 0, 0, 1.6).cyl([0, 0, 0], [0, 0, -1], 1, 1, 5, 0)); for (let i = 0; i < 8; i++) raios.push({ it: novo(mr), t: 0 });
    }
    function explodir(p, cor, n) { for (const f of faiscas) { if (n <= 0) break; if (f.t > 0) continue; n--; f.t = f.T = entre(.3, .7); f.p = p.slice(); f.v = mul(norm([entre(-1, 1), entre(-.4, 1), entre(-1, 1)]), entre(.8, 2.8)); f.it.mesh = bola(cor); } }
    function relampago(a, b) { let p = a; for (let i = 0; i < 4; i++) { const r = raios.find(r => r.t <= 0); if (!r) return; const q = i === 3 ? b : add(mix3(a, b, (i + 1) / 4), [entre(-.2, .2), entre(-.2, .2), entre(-.2, .2)]), d = sub(q, p); r.t = .22; r.it.M = trs(p, qFromTo([0, 0, -1], norm(d)), [.012, .012, len(d)]); p = q; } }
    /* desenha a armadura e: parada no pedestal, andando, golpeando ou caída */
    function vestirFerro(e, c, t) {
        const dorme = e.est === "dorme", q = qAxis(Y, e.g), sobe = dorme ? .2 : e.est === "acorda" ? .2 * (1 - suave(.55, 1, e.t / 1.6)) : 0, treme = e.est === "acorda" ? .012 * sin(t * 60) * (1 - e.t / 1.6) : 0, passo = e.anda ? sin(e.passo * 5) : 0, cai = e.est === "cai" ? suave(0, .5, e.t) : 0, bamb = e.anda ? abs(cos(e.passo * 5)) * .03 : dorme ? 0 : .008 * sin(t * 2 + e.x);
        let braco = 0, incl = 0; if (e.est === "golpe") { const k = e.t / ALAB.t, s = suave(0, .45, k), d = suave(.5, ALAB.bate / ALAB.t, k), v = suave(.75, 1, k); braco = -1.5 * s + 2.75 * d - 1.25 * v; incl = -.12 * s + .34 * d - .22 * v; }
        const B = trs([e.x + treme, sobe + bamb * (1 - cai), e.z], qMul(q, qAxis(X, incl)), [1, 1, 1]), P = (p, r) => { if (!cai) return mm(B, trs(p, r)); const i = p[0] * 3 + p[1], a = i * 2.7; return mm(B, trs([p[0] * (1 + cai) + cos(a) * .35 * cai, p[1] * (1 - cai) + .12 * cai, p[2] + sin(a) * .35 * cai], qMul(qAxis(X, (1.4 + .3 * sin(a)) * cai), r))); };
        c.tronco.M = cai ? mm(B, trs([0, .18 * cai, -.8 * cai], qAxis(X, 1.45 * cai))) : B; c.p0.M = P([-.1, .85, 0], qAxis(X, passo * .5)); c.p1.M = P([.1, .85, 0], qAxis(X, -passo * .5)); c.esq.M = P([.27, 1.3, 0], qAxis(X, -passo * .25)); c.dir.M = P([-.27, 1.3, 0], qAxis(X, braco)); c.olhos.M = c.tronco.M;
        const hi = e.brilho > 0 ? e.brilho * 1.6 : e.est === "acorda" ? .5 * sin(e.t / 1.6 * PI) : e.gelo > 0 ? .12 : 0; for (const k in c) { c[k].oculto = k === "olhos" && (dorme || cai > .3); c[k].hi = hi; }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: ESTADO                                 */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* fase: "fora", "conta" (4 s: ela se transforma), "luta", "fim". dono = o id de quem comanda (null = eu). I[0] = Flora; I[1] e I[2] = armaduras */
    const EST = ["dorme", "acorda", "anda", "golpe", "cai", "conjura", "chama", "pisca"], KF = Object.keys(FEITICOS);
    const ferro = i => ({ i, v: 0, m: 1, x: CASA[i - 1][0], z: CASA[i - 1][1], g: 0, est: "dorme", t: 0, n: 0, passo: 0, anda: false, gelo: 0, fogo: 0, fogoD: 0, brilho: 0, esfria: 0 });
    let fase = "fora", dono = null, nivel = 1, I = [null, ferro(1), ferro(2)], vida = VIDA, caido = 0, preso = 0, lento = 1, protege = 0, acertos = 0, t0 = 0, tEnvio = 0, convite = null, ultFala = 0, bravo = 0, tChama = 0, dor = 0, ganhei = false, drop = null, ultV = 0;
    const outros = new Map();   /* amigos na luta: id -> { n: nome, v: vida } */
    const dentro = () => fase === "conta" || fase === "luta", sou = () => dono === null, manda = (m, id) => { if (JM.amigos.quantos) JM.amigos.enviar(Object.assign({ t: "bt" }, m), id); };
    const olho = () => JM.emVR && JM.cabeca ? JM.cabeca.p : JM.cam.p, frente = () => JM.emVR && JM.cabeca ? JM.cabeca.olhar : qRot(qMul(qAxis(Y, JM.cam.yaw), qAxis(X, JM.cam.pit)), [0, 0, -1]), pes = () => JM.emVR ? 0 : JM.cam.y;
    /* sozinho, o menu e a telinha abertos param a luta; com amigos, não */
    const pausado = () => dentro() && !outros.size && (!!(JM.menu.aberto && !JM.emVR) || !gid("tela").classList.contains("mini") || !!(JM.sessao && JM.sessao.visibilityState && JM.sessao.visibilityState !== "visible"));
    const vivos = () => { const l = []; if (caido <= 0) l.push({ id: null, p: olho() }); for (const [id, o] of outros) { const p = JM.amigos.cabecaDe(id); if (o.v > 0 && p) l.push({ id, p }); } return l; };
    const falar = (k, sempre) => { const ja = performance.now(); if (!sempre && ja - ultFala < 12000) return; ultFala = ja; try { JM.aula.comentar("Desafio", sorteio(FALAS[k])); } catch (e) { console.warn(e); } };
    const som = A.som, SONS = { bate: () => som(170, 45, .22, "square", .1), ferro: () => { som(1900, 900, .16, "square", .035); som(240, 90, .16, "triangle", .1); }, leva: () => som(220, 60, .3, "sawtooth", .12), faisca: () => som(900, 260, .16, "square", .05), fogo: () => som(260, 70, .45, "sawtooth", .09), gelo: () => som(1500, 2600, .35, "triangle", .07), chama: () => { som(90, 240, 1.2, "sawtooth", .07); som(320, 640, 1.2, "sine", .06); }, conta: () => som(520, 520, .12, "sine", .1), vence: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => som(f, f, .35, "triangle", .12), i * 150)) };
    const alvoDe = e => e.i ? [e.x, 1.12, e.z] : [e.x, 1.25, e.z], bativel = e => e && e.v > 0 && e.est !== "dorme" && e.est !== "cai" && e.est !== "pisca";
    const troca = (e, est) => { e.est = est; e.t = 0; e.n = (e.n + 1) % 1000; e.fez = false; };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: COMEÇAR, ENTRAR E ACABAR               */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function usar() {
        if (dentro()) return; if (convite) return entrar(); if (!JM.armas.levando.length || !A.ativa) { JM.aviso("Pegue uma arma na parede ao lado da forja antes de desafiar a Flora."); A.abrir(); return; } nivel = clamp(JM.opcoes.nivelFlora, 1, min(3, JM.opcoes.flora + 1)); dono = null; outros.clear(); iniciar(); manda({ a: "abre", n: nivel }); if (JM.amigos.quantos) JM.aviso("Seus amigos foram chamados e podem entrar na luta.");
    }
    function entrar() { const c = convite; if (!c) return; if (!A.ativa) { JM.aviso("Pegue uma arma na parede ao lado da forja para entrar na luta."); A.abrir(); return; } convite = null; nivel = c.n; dono = c.id; outros.clear(); outros.set(c.id, { n: JM.amigos.nomeDe(c.id), v: VIDA }); iniciar(); manda({ a: "entra" }); }
    function iniciar() {
        medir(); JM.tela.menu(false); JM.tela.esconder(true); JM.ia.som(); const j = JM.menu.jogoAtual(); if (j && !j.amigo) j.sair(); JM.cam.fixa = null; JM.prof.mesas = {}; const P = JM.PROF_LUGAR, N = NIVEIS[nivel]; fase = "conta"; t0 = 4.4; vida = ultV = VIDA; caido = preso = acertos = bravo = dor = 0; protege = JM.oficinas.comecou(); lento = 1; drop = null; premio.oculto = raioLuz.oculto = true;
        I = [{ i: 0, v: N.vida, m: N.vida, x: P[0], z: P[2], g: PI, est: "anda", t: 0, n: 0, gelo: 0, fogo: 0, fogoD: 0, brilho: 0, esc: 0, escV: 0, pensa: 1.2, lado: 1, tipo: "faisca", perto: 0 }, ferro(1), ferro(2)]; tChama = 0; for (const v of voos) v.vivo = false;
        JM.prof.bruxa = true; JM.prof.chega = 0; JM.prof.ausente = false; SONS.chama(); A.sacar(true); A.cheiaGuarda(); JM.menu.fechar(); JM.tela.mudou(); mostrar(); A.mostrar(); falar("comeca", true);
    }
    const quantos = () => 1 + outros.size;
    /* mais gente, mais vida para ela */
    function somar(id) { if (outros.has(id)) return; outros.set(id, { n: JM.amigos.nomeDe(id), v: VIDA }); if (sou()) { const f = 1 + .65 / (1 + .65 * (quantos() - 2)); I[0].m *= f; I[0].v *= f; } JM.aviso(JM.amigos.nomeDe(id) + " entrou na luta!"); mostrar(); }
    function levantar() { caido = 0; JM.preso = false; JM.cam.fixa = null; }
    function largar() { JM.prof.bruxa = false; JM.prof.luta = null; JM.prof.mira = null; JM.prof.chega = 0; JM.prof.alto = 0; const c = JM.salas.salao.prof; if (JM.cenario === "salao") JM.prof.lar = c.slice(0, 3); for (const v of voos) v.vivo = false; runa.oculto = disco.oculto = minha.oculto = true; JM.ritmo = 1; JM.cam.agachado = false; for (const i of [1, 2]) { I[i] = ferro(i); } }
    function acabar(g) {
        if (!dentro()) return; if (sou()) manda({ a: "fim", g: g ? 1 : 0 }); ganhei = g; fase = "fim"; t0 = g ? 5 : 6; const f = I[0]; if (caido > 0) levantar(); preso = 0; const onde = [f.x, f.z]; explodir([f.x, 1.2, f.z], 0xb48cff, 24); largar(); falar(g ? "vence" : "perde", true);
        if (g) { SONS.vence(); const sobe = nivel > JM.opcoes.flora; if (sobe) { JM.opcao("flora", nivel); JM.opcao("nivelFlora", min(3, nivel + 1)); } ganhar(onde); if (sobe && nivel < 3) setTimeout(() => JM.aviso("Nível novo: " + NIVEIS[nivel + 1 > 3 ? 3 : nivel + 1].nome + ". As armas mágicas ficam melhores."), 6500); }
        else { SONS.leva(); JM.aviso("A Flora venceu. Respire, troque de arma e tente de novo."); }
        vida = VIDA; mostrar(); A.mostrar();
    }
    function sair() { if (fase === "fora") return; const era = dentro(); if (era) { manda({ a: "sai" }); if (caido > 0) levantar(); largar(); } fase = "fora"; dono = null; outros.clear(); mostrar(); A.sacar(false); A.mostrar(); }
    function ganhar(o) {
        const a = A.sortear(nivel), ok = A.guardar(a), e = olho(), d = norm([e[0] - o[0], 0, e[2] - o[1]]), [x, z] = JM.castelo.livre(o[0] + d[0] * .8, o[1] + d[2] * .8); drop = { a, ok, p: [x, 1.15, z], t: 0 }; premio.mesh = A.malha(A.visual(a), A.corDe(a)); JM.aviso("A Flora deixou cair uma arma mágica! Vá até a luz para pegar.");
    }
    async function apanhado() {
        const d = drop; if (!d) return; if (!d.ok && !(d.ok = A.guardar(d.a))) return; drop = null; premio.oculto = raioLuz.oculto = true; explodir(d.p, A.corDe(d.a), 20); som(660, 1320, .4, "triangle", .12); const troca = d.a.t === "laser" && A.laser || (A.levando.length >= 2 ? A.ativa : null);
        const ok = await JM.tela.perguntar({ texto: A.nome(d.a) + "\n" + A.numeros(d.a) + "\n\n" + A.efeitos(d.a).join("\n") + "\n\n" + "Ela já está guardada no seu baú." + (troca ? "\nPara levar agora, você devolve: " + A.nome(troca) + "." : ""), ok: "Levar agora" }); if (!ok || dentro()) return;
        if (troca && A.levando.includes(troca)) A.pegar(troca.id); A.pegar(d.a.id, true);
    }
    const pertoDrop = p => drop && hypot(p[0] - drop.p[0], p[2] - drop.p[2]) < 1.5, apanhar = p => { if (!drop || len(sub(p, drop.p)) > .5) return false; apanhado(); return true; };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: GOLPES DOS JOGADORES                   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* um acerto meu, com os encantamentos da arma a */
    function acertei(e, dano, a, p, repete) {
        const P = k => A.poder(a, k); if (P("olho") && Math.random() < .25) { dano *= 2; JM.batalha.critico = performance.now(); } if (P("ferro") && e.i) dano *= 1.5; if (e.i === 0 && e.esc > 0 && !P("ferro")) { dano *= .25; explodir(p, 0x58b6ff, 5); }
        const m = { a: "h", i: e.i, d: Math.round(dano * 10) / 10 }; if (P("brasa")) m.f = 1; if (P("geada")) m.g = 1; if (sou()) ferir(m, null); else { manda(m, dono); e.brilho = .16; }
        explodir(p, A.corDe(a) || (e.i ? 0xffd8a0 : 0xc060e0), a.r ? 9 : 6); if (e.i) SONS.ferro(); else SONS.bate(); if (!JM.emVR) { const x = gid("mira"); x.classList.remove("foi"); void x.offsetWidth; x.classList.add("foi"); }
        if (P("sede")) { vida = min(VIDA, vida + dano * .12); } if (P("egide") && (acertos += a.t === "laser" ? A.ficha(a).peso : 1) >= 6) { acertos = 0; protege = 25; som(320, 640, .3, "sine", .12); } if (repete) return;
        if (P("trovao") && Math.random() < .3) { const o = I.find(o => o !== e && bativel(o) && len(sub(alvoDe(o), p)) < 6) || e; relampago(o === e ? add(p, [0, 1.6, 0]) : p, alvoDe(o)); som(1800, 120, .25, "sawtooth", .07); acertei(o, dano * .6, a, alvoDe(o), true); }
        if (P("eco") && Math.random() < .25) setTimeout(() => { if (fase === "luta" && bativel(e)) { explodir(alvoDe(e), 0xb48cff, 8); acertei(e, dano * .7, a, alvoDe(e), true); } }, 220);
    }
    /* golpe de perto, fora do VR: tudo o que está na frente, no alcance */
    function cortar(a) { if (fase !== "luta" || caido > 0) return; const p = olho(), f = frente(), t = A.TIPOS[a.t], g = norm([f[0], 0, f[2]]); let n = 0; for (const e of I) { if (!bativel(e)) continue; const d = [e.x - p[0], 0, e.z - p[2]], l = len(d); if (l > t.alc + .3 || l > .5 && Math.acos(clamp(dot(norm(d), g), -1, 1)) > t.cone + .3 / l || !ve(p, alvoDe(e))) continue; acertei(e, A.danoDe(a), a, add(alvoDe(e), mul(norm(d), -.25))); n++; } }
    /* VR: a lâmina, de base a ponta, encostou em alguém? */
    function lamina(a, base, ponta) { if (fase !== "luta") return false; for (const e of I) { if (!bativel(e)) continue; for (let k = 1; k >= .3; k -= .175) { const p = mix3(base, ponta, k); if (hypot(p[0] - e.x, p[2] - e.z) < .38 && p[1] > .1 && p[1] < 2) { acertei(e, A.danoDe(a), a, p); const h = [...JM.maos.values()].length; return !!h; } } } return false; }
    /* quem está na mira de quem olha de o para f, com tiro de velocidade v? Vale também quando quase acerta. { e, q: onde ele vai estar } ou null */
    function apontado(o, f, v) { let r = null, b = .17; for (const e of fase === "luta" ? I : []) { if (!bativel(e)) continue; const l0 = len(sub(alvoDe(e), o)), q = add(alvoDe(e), mul([e.vx || 0, 0, e.vz || 0], l0 / v)), w = norm(sub(q, o)), an = Math.acos(clamp(dot(w, f), -1, 1)) - .25 / l0; if (an < b && ve(o, q)) { b = an; r = { e, q }; } } return r; }
    /* tiro: mira = { o, d } no VR (de onde e para onde); fora dele, o centro da tela */
    function atirar(a, de, mira) {
        const c = A.ficha(a), o = mira ? mira.o : olho(), f = mira ? mira.d : frente(), x = apontado(o, f, c.v), d = norm(sub(x ? x.q : add(o, mul(f, 12)), de));
        rajada({ meu: true, a, dano: A.danoDe(a) }, de, d, c, A.corDe(a) || c.cor); if (outros.size) manda({ a: "s", k: A.cartucho, p: de.map(n => +n.toFixed(2)), d: d.map(n => +n.toFixed(3)), c: A.corDe(a) });
    }
    /* os raios de um disparo: c = cartucho (mod_35), que diz quantos são e quanto espalham */
    function rajada(mais, de, d, c, cor) { const u = norm(cross(d, abs(d[1]) < .9 ? Y : X)), w = cross(u, d); for (let i = 0; i < c.n; i++) { const g = c.abre * Math.sqrt(Math.random()), t = Math.random() * 2 * PI; voar(Object.assign({}, mais, { p: de, d: add(d, add(mul(u, cos(t) * g), mul(w, sin(t) * g))), v: c.v, vive: c.vive, tam: c.n > 1 || c.cd < .3 ? .11 : .24, tipo: "raio", cor })); } }
    function voar(o) { const v = voos.find(v => !v.vivo); if (!v) return; Object.assign(v, { a: null, dano: 0, meu: false, dela: null, volta: false, vive: 3 }, o, { vivo: true, t: 0, p: o.p.slice(), d: norm(o.d) }); v.it.mesh = bola(o.cor); v.raio = o.dela ? FEITICOS[o.dela].raio : .05; }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 7: O QUE ACONTECE COMIGO                  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* de = de onde veio; e = quem bateu de perto (ou null); devolve "escudo" se a lâmina segurou */
    function levar(dano, de, tipo, e) {
        if (fase !== "luta" || caido > 0) return ""; for (const s of ["left", "right"]) JM.pulso(s, .8, 90); dano *= NIVEIS[nivel].forca; const p = olho(), f = frente(), w = norm([de[0] - p[0], 0, de[2] - p[2]]);
        if (A.defendendo && dot(norm([f[0], 0, f[2]]), w) > .2 && A.aparar(dano)) { const s = A.escudo; explodir(add(p, add(mul(w, .5), [0, -.3, 0])), 0x9ad8ff, 8); if (A.poder(s, "folego")) vida = min(VIDA, vida + 4); if (e) { const m = { a: "h", i: e.i, d: A.poder(s, "espinho") ? Math.round(dano * .8) : 1 }; if (A.poder(s, "brasa")) m.f = 1; if (A.poder(s, "geada")) m.g = 1; if (m.d > 1 || m.f || m.g) { if (sou()) ferir(m, null); else manda(m, dono); } } return "escudo"; }
        if (protege > 0) { const q = min(protege, dano); protege -= q; dano -= q; explodir(add(p, mul(w, .4)), 0x58b6ff, 8); if (dano <= 0) return ""; } vida = JM.oficinas.leva(vida, dano); dor = 1; SONS.leva(); if (navigator.vibrate && JM.opcoes.vibrar) try { navigator.vibrate(60); } catch (x) { } if (tipo === "gelo") { preso = 2; JM.aviso("Você ficou lento com o gelo!"); } if (sou()) falar("acerta");
        if (vida <= 0) { vida = 0; caido = CAIDO; preso = 0; A.soltar(); A.defender(false); JM.preso = true; JM.cam.fixa = .5; SONS.leva(); if (outros.size) JM.aviso("Você caiu! Volta em " + CAIDO + " segundos, se alguém ficar de pé."); } return "";
    }
    /* o golpe do inimigo e chega agora: estou na frente dele? */
    function golpeou(e) { const G = e.i ? ALAB : FOICE, p = olho(), d = [p[0] - e.x, 0, p[2] - e.z], l = len(d); if (!e.i) som(300, 90, .25, "sawtooth", .06); if (l < G.alc + .15 && (l < .6 || Math.acos(clamp(dot(norm(d), [sin(e.g), 0, cos(e.g)]), -1, 1)) < G.cone) && pes() < .75) levar(G.dano, [e.x, 1.2, e.z], "", e); }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 8: ELES PENSAM (só no aparelho do dono)    */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* m = { i, d, f: queima, g: lentidão }; id = amigo que acertou (null = eu) */
    function ferir(m, id) {
        const e = I[m.i]; if (fase !== "luta" || !bativel(e)) return; e.v -= m.d; e.brilho = .16; if (m.f) { e.fogo = 4; e.fogoD = 5; } if (m.g) e.gelo = 2.5; if (m.i === 0) { e.perto += m.d; if (e.est === "anda" && !e.esc && !(e.escP > 0) && Math.random() < NIVEIS[nivel].defende) { e.esc = 2.4; e.escP = 7; som(320, 640, .3, "sine", .1); } } if (e.v <= 0) cair(e);
    }
    function cair(e) { e.v = 0; if (!e.i) return acabar(true); troca(e, "cai"); som(500, 60, .5, "square", .09); explodir([e.x, .9, e.z], 0xffd8a0, 14); }
    const virar = (e, g, k) => { let d = g - e.g; d -= 2 * PI * Math.round(d / (2 * PI)); e.g += clamp(d, -k, k); };
    function acordar() { const e = I.slice(1).find(e => e.est === "dorme" && e.esfria <= 0); if (!e) return false; e.m = e.v = NIVEIS[nivel].ferro * (1 + .35 * (quantos() - 1)); troca(e, "acorda"); return true; }
    function pensar(dt) {
        const V = vivos(), N = NIVEIS[nivel]; if (!V.length) { if (!outros.size || ![...outros.values()].some(o => o.v > 0)) acabar(false); return; } if ((tCampo -= dt) < 0) { tCampo = .3; espalhar(V.map(v => v.p)); }
        const perto = e => V.reduce((a, v) => { const d = hypot(v.p[0] - e.x, v.p[2] - e.z); return !a || d < a.d ? { p: v.p, d, id: v.id } : a; }, null);
        for (const e of I) { const x0 = e.x, z0 = e.z; if (e.fogo > 0) { e.fogo -= dt; if (bativel(e)) { e.v -= e.fogoD * dt; if (Math.random() < dt * 8) explodir(add(alvoDe(e), [entre(-.2, .2), entre(-.5, .4), entre(-.2, .2)]), 0xff6a20, 1); if (e.v <= 0) { cair(e); if (fase !== "luta") return; continue; } } } if (e.gelo > 0) e.gelo -= dt; (e.i ? pensarFerro : pensarFlora)(e, dt * (e.gelo > 0 ? .5 : 1), perto(e), N, V); if (fase !== "luta") return; const k = min(1, dt * 6); e.vx = (e.vx || 0) + ((e.x - x0) / dt - (e.vx || 0)) * k; e.vz = (e.vz || 0) + ((e.z - z0) / dt - (e.vz || 0)) * k; if (e.est === "pisca") e.vx = e.vz = 0; }
        const [, a, b] = I; if (bativel(a) && bativel(b)) { const d = [b.x - a.x, b.z - a.z], l = hypot(...d) || .01; if (l < .95) { const s = (.95 - l) / 2 / l; for (const [e, k] of [[a, -s], [b, s]]) { const x = e.x + d[0] * k, z = e.z + d[1] * k; if (!solo[cel(x, z)]) { e.x = x; e.z = z; } } } }
    }
    function pensarFerro(e, dt, P, N) {
        e.t += dt; e.anda = false; if (e.est === "dorme") { e.esfria -= dt; return; } if (e.est === "acorda") { if (e.t > .9) { e.z += (-9.65 - e.z) * min(1, dt * 5); } if (e.t > 1.6) troca(e, "anda"); return; }
        if (e.est === "cai") { if (e.t > 5) { const i = e.i, c = ferro(i); explodir([e.x, .3, e.z], 0xb48cff, 8); Object.assign(e, c, { n: e.n + 1, esfria: N.volta }); } return; }
        const g = Math.atan2(P.p[0] - e.x, P.p[2] - e.z); if (e.est === "golpe") { if (e.t < ALAB.bate * .6) virar(e, g, dt * 2.5); if (!e.fez && e.t >= ALAB.bate) { e.fez = true; golpeou(e); } if (e.t > ALAB.t) { troca(e, "anda"); e.pausa = entre(.3, .9) / N.forca; } return; }
        e.pausa = (e.pausa || 0) - dt; if (P.d > 1.55) { const d = andar(e, [P.p[0], P.p[2]], N.anda * 1.15 * dt); if (d) { e.anda = true; e.passo += N.anda * 1.15 * dt; virar(e, Math.atan2(d[0], d[1]), dt * 6); } } else virar(e, g, dt * 4); if (P.d < 1.85 && e.pausa <= 0 && ve([e.x, 1.2, e.z], P.p)) troca(e, "golpe");
    }
    function pensarFlora(e, dt, P, N, V) {
        e.t += dt; const g = Math.atan2(P.p[0] - e.x, P.p[2] - e.z), vista = ve([e.x, 1.4, e.z], P.p); if (e.esc > 0) e.esc = max(0, e.esc - dt); if (e.escP > 0) e.escP -= dt; e.perto = max(0, e.perto - dt * 9);
        if (e.est === "golpe") { if (e.t < FOICE.bate * .7) { virar(e, g, dt * 3); if (P.d > 1.7) andar(e, [P.p[0], P.p[2]], 2.4 * dt); } if (!e.fez && e.t >= FOICE.bate) { e.fez = true; golpeou(e); } if (e.t > FOICE.t) { troca(e, "anda"); e.pensa = entre(...N.pausa); } return; }
        if (e.est === "conjura") { virar(e, g, dt * 5); if (e.t >= N.tele) { const f = FEITICOS[e.tipo], de = [e.x + sin(e.g) * .7, 1.45, e.z + cos(e.g) * .7], n = e.tipo === "faisca" && nivel > 1 ? [-.13, 0, .13] : [0]; for (const s of n) { const d = qRot(qAxis(Y, s), norm(sub(add(P.p, [0, -.25, 0]), de))); feitico(e.tipo, de, d); manda({ a: "t", k: e.tipo, p: de, d }); } troca(e, "anda"); e.pensa = entre(...N.pausa); } return; }
        if (e.est === "chama") { virar(e, 0 + Math.atan2(CASA[0][0] - e.x, CASA[0][1] - e.z), dt * 4); if (!e.fez && e.t > .9) { e.fez = true; acordar(); } if (e.t > 1.5) { troca(e, "anda"); e.pensa = entre(.8, 1.6); } return; }
        if (e.est === "pisca") { if (!e.fez && e.t > .3) { e.fez = true; const l = []; for (let k = 0; k < 60; k++) { const x = entre(-7, 8), z = entre(-9, 9), d = hypot(x - P.p[0], z - P.p[2]); if (d > 4 && d < 8 && !solo[cel(x, z)] && ve([x, 1.4, z], P.p)) l.push([x, z]); } if (l.length) [e.x, e.z] = sorteio(l); } if (e.t > .8) { troca(e, "anda"); e.pensa = .7; } return; }
        /* apanhou muito de perto: some e aparece longe */
        if (e.perto > 55) { e.perto = 0; troca(e, "pisca"); explodir([e.x, 1.1, e.z], 0xb48cff, 14); return; }
        /* chama as armaduras: logo no começo e de tempos em tempos */
        tChama -= dt; const pe = I.slice(1).filter(a => a.est !== "dorme").length, quer = e.v < e.m * .55 || N.armad > 1 ? 2 : N.armad; if (tChama <= 0 && pe < quer && I.slice(1).some(a => a.est === "dorme" && a.esfria <= 0)) { tChama = pe ? 6 : 3; troca(e, "chama"); SONS.chama(); falar("chama"); return; }
        /* distância boa: de 3 a 6 metros, vendo o jogador */
        virar(e, g, dt * 4); if (e.avanca > 0) { e.avanca -= dt; andar(e, [P.p[0], P.p[2]], 3.6 * dt); if (P.d < 2.1 && vista) { e.avanca = 0; troca(e, "golpe"); } else if (e.avanca <= 0) e.pensa = .5; return; }
        const v = N.anda * dt; if (!vista || P.d > 6.2) andar(e, vista ? [P.p[0], P.p[2]] : null, v * 1.4); else { const u = [(P.p[0] - e.x) / P.d, (P.p[2] - e.z) / P.d]; if (Math.random() < dt * .4) e.lado *= -1; const r = P.d < 3 ? -1.2 : 0, q = [e.x + (u[0] * r - u[1] * e.lado) * .5, e.z + (u[1] * r + u[0] * e.lado) * .5]; if (solo[cel(...q)] || !andar(e, q, v)) e.lado *= -1; }
        if ((e.pensa -= dt) > 0 || !vista) return; if (P.d < 2.6 && Math.random() < .7) return troca(e, "golpe"); if (Math.random() < .24) { e.avanca = 2.4; som(200, 420, .5, "sawtooth", .06); return; } e.tipo = sorteio(N.usa); troca(e, "conjura"); som(420, 620, .2, "sine", .07);
    }
    function feitico(k, de, d) { voar({ dela: k, p: de, d, v: FEITICOS[k].v, cor: FEITICOS[k].cor, tipo: "bola" }); SONS[k](); }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 9: AMIGOS (tudo conferido)                */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const r2 = n => Math.round(n * 100) / 100, trio = (p, m) => Array.isArray(p) && p.length === 3 && p.every(n => Number.isFinite(n) && abs(n) <= m);
    const estado = () => ({ a: "e", I: I.map(e => [r2(e.x), r2(e.z), r2(e.g), Math.ceil(e.v), Math.round(e.m), EST.indexOf(e.est), r2(e.t), e.n, (e.gelo > 0 ? 1 : 0) + (e.fogo > 0 ? 2 : 0) + (e.esc > 0 ? 4 : 0) + (e.anda ? 8 : 0), KF.indexOf(e.tipo)]), c: fase === "conta" ? r2(t0) : 0 });
    function receberEstado(m) {
        if (!Array.isArray(m.I) || m.I.length !== 3 || !m.I.every(l => Array.isArray(l) && l.length === 10 && l.every(n => Number.isFinite(n)) && abs(l[0]) < 11 && abs(l[1]) < 12 && EST[l[5]])) return; if (fase === "conta") { if (m.c > 0) t0 = min(4.4, m.c); else { t0 = 0; comecou(); } }
        m.I.forEach((l, i) => { const e = I[i]; if (e.v - l[3] > 1) e.brilho = max(e.brilho, .16); e.qx = l[0]; e.qz = l[1]; e.qg = l[2]; e.v = l[3]; e.m = max(1, l[4]); if (l[7] !== e.n) { e.est = EST[l[5]]; e.n = l[7]; e.t = l[6]; e.fez = false; if (e.est === "pisca") explodir([e.x, 1.1, e.z], 0xb48cff, 14); if (e.est === "chama") SONS.chama(); if (e.est === "dorme") Object.assign(e, { x: l[0], z: l[1], g: l[2] }); } e.gelo = l[8] & 1 ? .3 : 0; e.fogo = l[8] & 2 ? .3 : 0; e.esc = l[8] & 4 ? .3 : 0; e.anda = !!(l[8] & 8); if (i === 0 && KF[l[9]]) e.tipo = KF[l[9]]; });
    }
    /* nos aparelhos dos amigos eles só são desenhados: seguem as posições recebidas */
    function seguir(dt) { for (const e of I) { e.t += dt; if (e.qx === undefined) continue; const k = 1 - Math.exp(-dt * 10), dx = (e.qx - e.x) * k, dz = (e.qz - e.z) * k; if (hypot(e.qx - e.x, e.qz - e.z) > 2.5) { e.x = e.qx; e.z = e.qz; e.vx = e.vz = 0; } else { e.x += dx; e.z += dz; e.vx = dx / dt; e.vz = dz / dt; if (e.anda) e.passo += hypot(dx, dz); } virar(e, e.qg, dt * 8); const G = e.i ? ALAB : FOICE; if (e.est === "golpe" && !e.fez && e.t >= G.bate) { e.fez = true; if (e.t < G.bate + .4) golpeou(e); } } }
    function doAmigo(id, m) {
        if (m.a === "abre") { if (dentro() || ![1, 2, 3].includes(m.n)) return; convite = { id, n: m.n, ate: performance.now() + 9e5 }; JM.aviso("⚔️ " + JM.amigos.nomeDe(id) + " desafiou a Flora! Toque em “Entrar na luta”."); return; }
        if (m.a === "fim" || m.a === "sai") { if (convite && convite.id === id) convite = null; if (!dentro()) return; if (m.a === "fim") { if (dono === id) acabar(!!m.g); return; } return saiu(id); }
        if (!dentro()) return; const o = outros.get(id);
        if (m.a === "entra") { if (sou()) { somar(id); manda(estado(), id); manda({ a: "v", v: Math.round(vida) }, id); for (const [k] of outros) if (k !== id) { manda({ a: "com", q: k }, id); manda({ a: "com", q: id }, k); } } return; } if (m.a === "com") { if (id === dono && typeof m.q === "string" && m.q !== JM.amigos.eu && JM.amigos.cabecaDe(m.q) !== undefined && !outros.has(m.q)) somar(m.q); return; }
        if (m.a === "e" && id === dono) return receberEstado(m); if (m.a === "t" && id === dono && FEITICOS[m.k] && trio(m.p, 12) && trio(m.d, 1.01)) return feitico(m.k, m.p, m.d); if (!o) return;
        if (m.a === "v" && Number.isFinite(m.v)) { const antes = o.v; o.v = clamp(m.v, 0, VIDA); if (antes > 0 && o.v <= 0) JM.aviso(o.n + " caiu!"); return mostrar(); }
        if (m.a === "s" && typeof m.k === "string" && Object.hasOwn(A.CARTUCHOS, m.k) && trio(m.p, 12) && trio(m.d, 1.01)) return rajada({}, m.p, m.d, A.CARTUCHOS[m.k], Number.isInteger(m.c) && m.c > 0 && Object.values(A.ENCANTOS).some(e => e.cor === m.c) ? m.c : A.CARTUCHOS[m.k].cor);
        /* acerto de um amigo: limite por golpe e por segundo, para ninguém vencer com números inventados */
        if (m.a === "h" && sou() && I[m.i] && Number.isFinite(m.d) && m.d > 0) { const ja = performance.now(); if (!(ja - o.t0 < 1000)) { o.t0 = ja; o.soma = 0; } const d = min(m.d, 170, 260 - o.soma); if (d <= 0) return; o.soma += d; ferir({ i: m.i, d, f: m.f === 1, g: m.g === 1 }, id); }
    }
    function saiu(id) { if (convite && (id === null || convite.id === id)) convite = null; if (!dentro()) return; if (id === null || dono === id) { const t = dono !== null; if (t) { fase = "fim"; t0 = 0; if (caido > 0) levantar(); largar(); outros.clear(); dono = null; vida = VIDA; mostrar(); A.mostrar(); JM.aviso("Quem começou a luta saiu. O desafio acabou."); } else outros.clear(); return; } const o = outros.get(id); if (outros.delete(id)) { JM.aviso(o.n + " saiu da luta."); mostrar(); } }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 10: A CADA QUADRO                         */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function comecou() { fase = "luta"; som(520, 1040, .3, "triangle", .14); JM.aviso("Lute!"); mostrar(); }
    function mover(dt) {
        for (const v of voos) {
            v.it.oculto = !v.vivo; if (!v.vivo) continue; v.t += dt; const n = max(1, Math.ceil(v.v * dt / .09)); for (let i = 0; i < n && v.vivo; i++) {
                v.p = add(v.p, mul(v.d, v.v * dt / n)); if (v.t > v.vive || solido(v.p)) { v.vivo = false; if (v.t <= v.vive) explodir(v.p, v.cor || 0xffd8a0, v.tam === .11 ? 2 : 4); break; }
                if (v.dela && !v.volta) { const p = olho(); if (caido <= 0 && hypot(v.p[0] - p[0], v.p[2] - p[2]) < .26 + v.raio && v.p[1] > pes() && v.p[1] < p[1] + .14) { v.vivo = false; explodir(v.p, v.cor, 10); const s = A.escudo, r = levar(FEITICOS[v.dela].dano, sub(v.p, mul(v.d, 2)), v.dela, null); if (r && A.poder(s, "espelho")) { voar({ meu: true, a: s, dano: FEITICOS[v.dela].dano * 1.6, volta: true, p: add(p, mul(v.d, -.7)), d: norm(sub(alvoDe(I[0]), p)), v: 11, cor: v.cor, tipo: "bola" }); } } else for (const [id, o] of outros) { const q = JM.amigos.cabecaDe(id); if (o.v > 0 && q && hypot(v.p[0] - q[0], v.p[2] - q[2]) < .26 && v.p[1] < q[1] + .14) { v.vivo = false; explodir(v.p, v.cor, 8); break; } } }
                else if (fase === "luta") for (const e of I) if (bativel(e) && hypot(v.p[0] - e.x, v.p[2] - e.z) < (e.i ? .34 : .32) + v.raio && v.p[1] < 2.05) { v.vivo = false; if (v.meu) acertei(e, v.dano, v.a, v.p); else explodir(v.p, v.cor, 5); break; }
            }
            v.it.oculto = !v.vivo; if (v.vivo) { if (v.tipo === "raio") { const l = min(v.tam, .02 + v.t * v.v * .5); v.it.M = trs(v.p, qFromTo(Z, v.d), [.014, .014, l]); } else { const r = (v.dela ? v.raio : .06) * (1 + .15 * sin(v.t * 40)); v.it.M = trs(v.p, qFromTo(Z, v.d), [r, r, r * 1.6]); if (Math.random() < dt * 30) explodir(v.p, v.cor, 1); } }
        }
    }
    function animar(dt, t) {
        const aqui = JM.cenario === "salao", par = pausado(); if (convite && performance.now() > convite.ate) convite = null;
        for (const f of faiscas) { if (f.t > 0) { f.t -= dt; f.v[1] -= dt * 3; f.p = add(f.p, mul(f.v, dt)); const r = .017 * max(0, f.t / f.T); f.it.M = trs(f.p, Q0, [r, r, r]); } f.it.oculto = f.t <= 0; } for (const r of raios) { r.t -= dt; r.it.oculto = r.t <= 0; }
        if (dentro() && !par) {
            if (!aqui) sair(); else if (fase === "conta") { const a = Math.ceil(t0); t0 -= dt; I[0].t += dt; if (t0 <= 0) { if (sou()) comecou(); else t0 = .01; } else if (Math.ceil(t0) !== a && t0 < 3) SONS.conta(); } else { if (sou()) pensar(dt); else seguir(dt); }
            if (dentro()) {
                if (preso > 0) preso -= dt; if (caido > 0) { const a = Math.ceil(caido); caido -= outros.size ? dt : 0; JM.cam.fixa = .5; if (caido <= 0) { levantar(); vida = 50; JM.aviso("Você voltou para a luta!"); } else if (Math.ceil(caido) !== a) mostrar(); }
                JM.ritmo = (preso > 0 ? .4 : 1) * (A.defendendo ? .6 : 1) * (A.poder(A.ativa, "vento") ? 1.2 : 1) * 1.15; const vv = Math.ceil(vida); if (vv !== ultV) { ultV = vv; manda({ a: "v", v: vv }); } if ((tEnvio -= dt) <= 0 && sou() && outros.size) { tEnvio = .1; manda(estado()); }
            }
        } else if (fase === "fim" && (t0 -= dt) <= 0) { fase = "fora"; outros.clear(); dono = null; mostrar(); A.mostrar(); }
        if (!par) mover(dt); for (const e of I) if (e && e.brilho > 0) e.brilho -= dt; for (const i of [1, 2]) vestirFerro(I[i], corpos[i - 1], t);
        const f = I[0]; if (dentro() && aqui) {
            const P = JM.prof; P.lar = [f.x, 0, f.z]; P.rumo = f.g; P.alto = .1 + .04 * sin(t * 1.7); const N = NIVEIS[nivel]; P.luta = { est: fase === "conta" ? "chama" : f.est, k: f.est === "conjura" ? f.t / N.tele : f.est === "golpe" ? f.t / FOICE.t : f.t / 1.5, bate: FOICE.bate / FOICE.t, hi: f.brilho > 0 ? f.brilho * .9 : 0 }; if (f.est === "pisca") P.chega = clamp(abs(f.t - .3) / .5, .02, 1); let a = null, ad = 1e9; for (const v of vivos()) { const d = hypot(v.p[0] - f.x, v.p[2] - f.z); if (d < ad) { ad = d; a = v.p; } } P.mira = a || olho();
            const con = fase === "luta" && f.est === "conjura", d = [sin(f.g), 0, cos(f.g)]; runa.oculto = !con; if (con) { runa.mesh = runas[f.tipo]; const s = .24 * suave(0, .7, f.t / N.tele); runa.M = trs(add([f.x, 1.45, f.z], mul(d, .75)), qMul(qAxis(Y, f.g), qAxis(Z, f.t * (f.tipo === "faisca" ? 0 : .8))), [s, s, s]); } disco.oculto = !(f.esc > 0); if (f.esc > 0) disco.M = trs(add([f.x, 1.2, f.z], mul(d, .6)), qMul(qAxis(Y, f.g), qAxis(Z, t)), [1, 1, 1]);
            minha.oculto = !(protege > 0 && JM.emVR); if (!minha.oculto) { const p = olho(), w = frente(); minha.M = trs(add(p, add(mul(norm([w[0], 0, w[2]]), .7), [0, -.4, 0])), qMul(qAxis(Y, Math.atan2(w[0], w[2])), qAxis(Z, t)), [.8, .8, .8]); }
        }
        if (drop) { drop.t += dt; const k = suave(0, .8, drop.t), p = drop.p, vis = aqui; premio.oculto = raioLuz.oculto = !vis; premio.M = trs([p[0], p[1] + .06 * sin(t * 2) + (1 - k) * .8 - (drop.a.t === "espada" ? .35 : 0), p[2]], qMul(qAxis(Y, t * 1.2), qAxis(Z, .2)), [k, k, k]); raioLuz.M = trs([p[0], 0, p[2]], qAxis(Y, -t * .4), [k, k, k]); if (Math.random() < dt * 14) explodir(add(p, [entre(-.3, .3), entre(-.5, .5), entre(-.3, .3)]), A.corDe(drop.a), 1); }
        if (dor > 0) dor = max(0, dor - dt * 2.2); if (JM.emVR && !JM.loco.viajando) { const n = (dentro() && caido > 0 ? .35 : 1) * (1 - .5 * dor); if (n < 1 || ultDor < 1) JM.fade = n; ultDor = n; } pintar(t);
    }
    let ultDor = 1;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 11: BARRAS DE VIDA E TELA                 */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let marca = "", quadroVR = null, cx = null, texVR = null, lugarVR = null;
    const larg = (id, k) => gid(id).style.setProperty("--k", clamp(k * 100, 0, 100).toFixed(1) + "%");
    function pintar() {
        const k = dentro() ? [fase, Math.ceil(vida), Math.ceil(protege), Math.ceil(I[0].v), ...[1, 2].map(i => bativel(I[i]) ? Math.ceil(I[i].v) : 0), Math.ceil(caido), Math.ceil(t0), pausado(), preso > 0].join("|") : fase; if (k !== marca) {
            marca = k; if (dentro()) { larg("bat-dela", I[0].v / I[0].m); larg("bat-eu", vida / VIDA); gid("bat-eu").classList.toggle("gelo", preso > 0); gid("bat-eu").classList.toggle("egide", protege > 0); gid("bat-n").textContent = Math.ceil(vida); for (const i of [1, 2]) { const e = I[i], b = gid("bat-a" + i); b.hidden = !bativel(e); larg("bat-a" + i, e.v / e.m); } gid("bat-conta").textContent = fase === "conta" ? t0 < 3 ? Math.max(1, Math.ceil(t0)) : "" : caido > 0 ? outros.size ? "Você volta em " + Math.ceil(caido) : "Você caiu" : ""; }
            if (JM.emVR) pintarVR();
        }
        const o = dor.toFixed(2); if (gid("bat-dor").style.opacity !== o) gid("bat-dor").style.opacity = o; quadroVR.oculto = !(JM.emVR && dentro()); if (!quadroVR.oculto && JM.cabeca) { const c = JM.cabeca, q = add(c.p, add(mul(c.fh, 1.5), [0, -.62, 0])); if (!lugarVR || len(sub(q, lugarVR)) > 2) { lugarVR = q; pintarVR(); } lugarVR = mix3(lugarVR, q, .06); const v = sub(c.p, lugarVR); quadroVR.M = trs(lugarVR, qMul(qAxis(Y, Math.atan2(v[0], v[2])), qAxis(X, -Math.asin(clamp(v[1] / len(v), -1, 1))))); }
    }
    function pintarVR() {
        const F = "Georgia,serif"; cx.fillStyle = "#150d1c"; cx.fillRect(0, 0, 1024, 256); cx.textBaseline = "middle"; if (!I[0]) return; for (const [x, n, k, cor] of [[30, "VOCÊ", vida / VIDA, "#4fd07a"], [534, "FLORA", I[0].v / I[0].m, "#c060e0"]]) { cx.fillStyle = "#f7f2e0"; cx.font = "bold 44px " + F; cx.textAlign = "left"; cx.fillText(n, x, 44); cx.fillStyle = "#3a2a44"; cx.fillRect(x, 76, 460, 44); cx.fillStyle = cor; cx.fillRect(x, 76, 460 * clamp(k, 0, 1), 44); }
        cx.fillStyle = "#f5d27a"; cx.font = "bold 46px " + F; cx.textAlign = "center"; const g = [1, 2].filter(i => bativel(I[i])).length; cx.fillText(fase === "conta" ? "Prepare-se" : pausado() ? "Em pausa: feche a telinha" : caido > 0 ? outros.size ? "Você volta em " + Math.ceil(caido) : "Você caiu" : g ? "Armaduras de pé: " + g : preso > 0 ? "Você está lento" : "Lute!", 512, 188, 980); texVR.atualizar();
    }
    function mostrar() {
        gid("bat").hidden = !dentro(); document.body.classList.toggle("lutando", dentro()); marca = ""; const l = gid("bat-amigos"); l.textContent = ""; if (dentro()) for (const o of outros.values()) { const s = document.createElement("span"); s.textContent = o.n + ": " + (o.v > 0 ? Math.ceil(o.v) : "caído"); s.classList.toggle("caido", o.v <= 0); l.append(s); }
        const v = JM.opcoes.flora, n = clamp(JM.opcoes.nivelFlora, 1, min(3, v + 1)); gid("de-estado").textContent = dentro() ? "A luta está acontecendo." : convite ? JM.amigos.nomeDe(convite.id) + " já está lutando. Você pode entrar para ajudar." : v >= 3 ? "Você já venceu a Flora nos três níveis." : v ? "Você venceu até o nível " + v + "." : "Você ainda não venceu a Flora."; gid("de-ir").textContent = dentro() ? "Continuar" : convite ? "Entrar na luta" : "Desafiar a Flora"; gid("de-sair").hidden = !dentro(); for (const b of document.querySelectorAll("[data-de-nivel]")) { const k = +b.dataset.deNivel; b.disabled = k > v + 1 || dentro(); b.classList.toggle("on", k === n); } if (JM.menu && JM.menu.atualizar) JM.menu.atualizar();
    }
    function contexto() { if (!dentro()) return ""; return "\nVocê está agora no Desafio: virou bruxa, com vestido preto e foice, e luta de brincadeira contra o usuário no salão. Ele tem " + Math.ceil(vida) + " de vida de 100 e você está com " + Math.round(I[0].v / I[0].m * 100) + "%. Responda em uma frase curta, no clima da luta. Quem controla a luta é o jogo, não você."; }
    JM.batalha = {
        doer() { dor = 1; }, apontado, solido, usar, sair, doAmigo, saiu, cortar, atirar, lamina, apanhar, contexto, mostrar, chamar() { if (dentro() && sou()) manda({ a: "abre", n: nivel }); }, abriuPara(id) { if (dentro() && sou()) manda({ a: "abre", n: nivel }, id); }, get lutando() { return dentro(); }, get caido() { return caido > 0; }, get pausado() { return pausado(); }, get comAmigos() { return outros.size > 0; }, get convite() { return !!convite; },
        get premio() { return drop && pertoDrop(olho()) ? { t: "Pegar: " + A.nome(drop.a), faz: apanhado } : null; }, texto: () => convite ? "Entrar na luta" : "Desafiar a Flora",
        /* para os testes */ get estado() { return { fase, nivel, vida, caido, preso, protege, sou: sou(), I: I.map(e => e && { x: e.x, z: e.z, v: e.v, m: e.m, est: e.est, t: e.t, esc: e.esc }), outros: [...outros.values()], drop: drop && drop.a, dropP: drop && drop.p, voos: voos.filter(v => v.vivo).length }; }, I: () => I, levar, ferir, acordar, medir, solo: () => solo, vestirFerro
    };
    JM.registrar("batalha", 90, async function () {
        malhas(); const c = document.createElement("canvas"); c.width = 1024; c.height = 256; cx = c.getContext("2d"); texVR = JM.canvasTex(c); quadroVR = JM.adicionar(JM.mesh(b => b.mat(0xffffff, .5, 0, T.cinema).poly([[-.36, -.09, 0], [.36, -.09, 0], [.36, .09, 0], [-.36, .09, 0]], Z, [[0, 1], [1, 1], [1, 0], [0, 0]])), null, { nome: "batalha vr", oculto: true, tex: texVR });
        JM.ganchos.push(animar); gid("de-ir").onclick = () => { JM.tela.esconder(true); if (dentro()) return; if (A.ativa) JM.cenarios.ir("desafio"); usar(); };   /* de qualquer canto do salão: vai até as armaduras e começa */ gid("de-sair").onclick = () => { sair(); JM.tela.esconder(true); }; gid("de-armas").onclick = () => { A.listar(); JM.tela.aba("armas"); }; for (const b of document.querySelectorAll("[data-de-nivel]")) b.onclick = () => { JM.opcao("nivelFlora", +b.dataset.deNivel); mostrar(); }; mostrar();
    });
})();
