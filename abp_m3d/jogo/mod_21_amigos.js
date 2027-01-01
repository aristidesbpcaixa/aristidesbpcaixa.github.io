/* =====================================================================
   salamagia — mod_21_amigos.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Jogar com amigos: abrir uma sala ou entrar com um código, ver a cabeça e as mãos de cada um, conversar por voz, xadrez, dama e sinuca a dois, e o Desafio da Flora em grupo.
   A ligação é do mod_20_rede.js. O dono da sala e cada visitante continuam com a própria telinha, professora, IA e banco: nada disso é enviado.
   Tudo o que chega de fora é conferido antes de usar (tipos, limites e se a jogada vale).
   Convite por link: endereço fixo do jogo + #sala=CHAVE.   Apelido: registro 16 do banco { nome }.
   A chave da minha sala é fixa (opção "chave"): escolhida pela pessoa ou sorteada na primeira vez. As salas dos amigos em que já se entrou ficam na opção "salas".
   Uso: JM.amigos.ligado   .cabecaDe(id)   .nomeDe(id)   .enviar(obj, id)   .convidar("xadrez"|"dama"|"sinuca"|"duelo")
   Mensagens (canal certo): { t: "cen", c } cenário · "conv"/"sim"/"nao" convite · "xz" xadrez (mod_13) · "da" dama (mod_31) · "si" sinuca (mod_32) · "bt" desafio (mod_36) · "arma" { l } armas na mão (mod_35) · "cine" { nome, tipo } filme passando, nome vazio = parou · "bo" boliche (mod_29) · "bk" basquete (mod_33) · "rec" recordes (mod_34) · "ri" Ritmo Mágico (mod_39) · "cor" { c, x: [rosto, luz] } aparência · "site" { u } site aberto no cinema (mod_15)
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl || !window.SalaRede) return;
    const { M, T } = JM, { sin, cos, PI, min, max, abs, add, sub, mul, dot, len, norm, mix3, clamp, qAxis, qMul, qRot, qLerp, qNorm, trs, X, Y, Z, Q0 } = M, gid = i => document.getElementById(i);
    const CENS = ["aula", "jogos", "cinema", "arena", "patio", "corrO", "corrL", "ginasio", "biblioteca", "boliche", "masmorra", "salao", "estufa", "cozinha", "laboratorio", "dormitorio", "fora"],   /* a ordem vai no pacote de posição: só acrescentar no fim */
        CORES = [0x2f6fb0, 0x3c8a4a, 0xb0622a, 0x8a3c90], ENDERECO = "https://aristidesbpcaixa.github.io/abp_m3d/index.html#sala=";
    let rede = null, dono = false, codigo = "", nome = "", micro = null, micLigado = false, convite = null, ocupado = "", ultCen = "", tEnvio = 0, entrou = false, calado = false;
    const gente = new Map();   /* id -> visitante na cena */

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: COMO O AMIGO APARECE                   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* de capuz e manto: a cabeça (com o capuz) segue a dele; o manto acompanha por baixo. A cor do capuz continua na opção "chapeu" */
    /* C = { chapeu, pele, camisa, baixo, luz: cor dos detalhes, rosto: "nada" | "oculos" | "visor" | "mascara" } */
    /* capuz: arcos da testa (z = -) até a nuca, abertos embaixo, por fora e por dentro. [z, meia largura, altura do topo, altura das pontas] */
    const FATIAS = [[-.105, .112, .148, -.13], [-.112, .128, .168, -.14], [-.06, .14, .178, -.16], [.01, .143, .176, -.175], [.075, .13, .158, -.18], [.13, .098, .122, -.175], [.166, .056, .078, -.18], [.184, .0008, .03, -.172]], NA = 18;
    function capuz(b, cor) {
        const P = FATIAS.map(([z, w, t, p]) => Array.from({ length: NA + 1 }, (_, i) => { const a = -.34 * PI + 1.68 * PI * i / NA, s = Math.sin(a), k = s < 0 ? s / Math.sin(.34 * PI) : 0; return [Math.cos(a) * w * (1 - .12 * -k), s >= 0 ? s * t : p * -k, z + .02 * -k]; }));
        const n = (f, i) => { const u = sub(P[f][min(NA, i + 1)], P[f][max(0, i - 1)]), v = sub(P[min(FATIAS.length - 1, f + 1)][i], P[max(0, f - 1)][i]), c = norm(M.cross(u, v)), o = P[f][i]; return dot(c, [o[0], o[1] - .02, o[2] - .03]) < 0 ? mul(c, -1) : c; }, N = P.map((l, f) => l.map((_, i) => n(f, i)));
        for (const s of [1, -1]) { b.mat(s > 0 ? cor : 0x07080c, .95, 0, T.veludo); const ini = s > 0 ? 1 : 0, K = P.map((l, f) => l.map((p, i) => b.vx(s > 0 ? p : sub(p, mul(N[f][i], .004)), mul(N[f][i], s)))); for (let f = ini; f < P.length - 1; f++) for (let i = 0; i < NA; i++) { const q = [K[f][i], K[f][i + 1], K[f + 1][i + 1], K[f + 1][i]], c = M.cross(sub(P[f][i + 1], P[f][i]), sub(P[f + 1][i + 1], P[f][i])); if (dot(c, N[f][i]) * s < 0) q.reverse(); b.tri(q[0], q[1], q[2]); b.tri(q[0], q[2], q[3]); } }
        b.mat(cor, .95, 0, T.veludo).tube(P[1], .0085, 7);
    }
    /* a beirada do capuz, para o filete de luz */
    const FATIAS_BORDA = () => { const [z, w, t, p] = FATIAS[1]; return Array.from({ length: NA + 1 }, (_, i) => { const a = -.34 * PI + 1.68 * PI * i / NA, s = Math.sin(a), k = s < 0 ? s / Math.sin(.34 * PI) : 0; return [Math.cos(a) * w * (1 + .12 * k), s >= 0 ? s * t : -p * k, z - .009 - .02 * k]; }); };
    const cabeca = (b, C) => {
        const cor = C.chapeu; b.mat(C.pele, .7, 0, 0, .03).ball([0, -.01, 0], .098, 20); b.mat(C.pele, .6).ball([0, -.03, -.1], .016, 8); for (const s of [-1, 1]) { b.mat(0xffffff, .3, 0, 0, .1).ball([s * .036, .012, -.084], .018, 12); b.mat(0x1c1410, .2).ball([s * .036, .012, -.0975], .009, 10); }
        b.mat(0x8a4a42, .6).tube([[-.026, -.052, -.08], [0, -.058, -.086], [.026, -.052, -.08]], [.003, .005, .003], 6);
        /* enfeite do rosto; C.luz = cor dos detalhes */ const L = C.luz;
        if (C.rosto === "oculos") { b.mat(0x15181e, .3, .6); for (const s of [-1, 1]) b.at([s * .036, .012, -.108], qAxis(Y, -s * .25), b => b.ring([0, 0, 0], .022, .028, .008, 20)); b.box(0, .014, -.111, .02, .006, .006, .001); luzDe(b, L, .5); for (const s of [-1, 1]) b.at([s * .036, .012, -.107], qAxis(Y, -s * .25), b => b.cyl([0, 0, .002], [0, 0, -.002], .022, .022, 18)); }
        else if (C.rosto === "visor") { const arco = (y, r, e) => Array.from({ length: 11 }, (_, i) => { const a = (i - 5) * .25; return [sin(a) * r, y, -.005 - cos(a) * r]; }); b.mat(0x15181e, .3, .6).tube(arco(.03, .103), .008, 8).tube(arco(-.006, .103), .008, 8); luzDe(b, L, .9); b.tube(arco(.012, .102), .0125, 8); }
        else if (C.rosto === "mascara") { b.mat(0x2a313c, .35, .6, T.liga); for (let i = 0; i < 8; i++) { const a = (i - 4) * .27, c = a + .27, p = (a, y, r) => [sin(a) * r, y, -.004 - cos(a) * r], m = a + .135, k = abs(i - 3.5) > 3 ? .012 : 0; b.poly([p(c, -.088, .088), p(a, -.088, .088), p(a, -.016 - k, .107), p(c, -.016 - k, .107)], [sin(m), -.2, -cos(m)]); } luzDe(b, L, .9); for (const s of [-1, 1]) for (const y of [-.044, -.056, -.068]) b.at([s * .032, y, -.102 - (y + .044) * .3], qAxis(Y, -s * .3), b => b.box(0, 0, 0, .026, .005, .006, .001)); }
        capuz(b, cor); if (L !== PRATA) { luzDe(b, L, .7); b.tube(FATIAS_BORDA(), .0032, 5); }
    }, PRATA = 0x8fa0b4, luzDe = (b, c, e) => c === PRATA ? b.mat(PRATA, .3, .8) : b.mat(c, .4, 0, 0, e), manto = (b, C) => {
        b.mat(C.baixo, 1, 0, T.veludo).lathe([0, 0, 0], Y, [[0, .3], [.02, .305], [.5, .22], [.95, .165]], 28); luzDe(b, C.luz, .8); b.lathe([0, .02, 0], Y, [[0, .307], [.03, .3]], 28);
        b.mat(C.camisa, 1, 0, T.veludo).lathe([0, .94, 0], Y, [[0, .168], [.12, .172], [.26, .18], [.34, .155], [.42, .078], [.46, .052]], 28).lathe([0, 1.24, .015], Y, [[0, .185], [.05, .168], [.1, .135], [.135, .112]], 26); b.mat(0x3a2414, .6).lathe([0, .92, 0], Y, [[0, .174], [.05, .172]], 26); luzDe(b, C.luz, .8); b.box(0, .945, -.172, .05, .045, .014, .004); for (let i = 0; i < 3; i++) b.ball([0, 1.05 + i * .08, -.172 - .004 * (i === 1)], .009, 8);
    }, bracos = (b, C) => { for (const s of [-1, 1]) { b.mat(C.camisa, 1, 0, T.veludo).ball([s * .16, 1.27, 0], .062, 12).tube([[s * .165, 1.27, 0], [s * .235, 1.08, .01], [s * .24, .96, -.05], [s * .225, .9, -.1]], [.058, .05, .05, .06], 12); luzDe(b, C.luz, .7); b.at([s * .2245, .898, -.102], M.qFromTo(Z, norm([-s * .015, -.06, -.05])), b => b.ring([0, 0, 0], .05, .061, .014, 18)); b.mat(C.pele, .7, 0, 0, .03).ball([s * .222, .868, -.122], .038, 12); } };
    /* cores do jogador, das opções; as dos amigos chegam pela mensagem "cor" */
    const minhas = () => ({ chapeu: JM.opcoes.chapeu, pele: JM.opcoes.pele, camisa: JM.opcoes.camisa, baixo: JM.opcoes.baixo, luz: JM.opcoes.luz, rosto: JM.opcoes.rosto }), extra = C => [C.rosto, C.luz], lista = C => [C.chapeu, C.pele, C.camisa, C.baixo], padrao = cor => ({ chapeu: cor, pele: 0xd9b48f, camisa: cor, baixo: cor, luz: PRATA, rosto: "nada" });
    function placa(t, cor) {
        const c = document.createElement("canvas"); c.width = 512; c.height = 96; const g = c.getContext("2d"); g.fillStyle = "#150d1c"; g.fillRect(0, 0, 512, 96); g.strokeStyle = "#" + cor.toString(16).padStart(6, "0"); g.lineWidth = 8; g.strokeRect(4, 4, 504, 88); g.fillStyle = "#f7f2e0"; g.font = "bold 50px Georgia,serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, 256, 51, 470);
        return { mesh: JM.mesh(b => b.mat(0xffffff, .5, 0, T.cinema).poly([[-.2, -.0375, 0], [.2, -.0375, 0], [.2, .0375, 0], [-.2, .0375, 0]], Z, [[0, 1], [1, 1], [1, 0], [0, 0]])), tex: JM.canvasTex(c) };
    }
    function chegou(p) {
        const usadas = [...gente.values()].map(g => g.i), i = [0, 1, 2, 3].find(n => !usadas.includes(n)) || 0, cor = CORES[i], C = padrao(cor), pl = placa(p.nome, cor), poe = (mesh, m) => JM.adicionar(mesh, null, Object.assign({ nome: "amigo", oculto: true }, m));
        gente.set(p.id, { id: p.id, nome: p.nome, dono: p.dono, i, cen: "", visto: 0, p: null, q: Q0, alvoP: null, alvoQ: Q0, giro: 0, ossos: [[], []], alvoO: [[], []], traco: null, mudo: false, itens: [poe(JM.mesh(b => cabeca(b, C))), poe(JM.mesh(b => manto(b, C))), poe(pl.mesh, { tex: pl.tex }), poe(JM.mesh(b => bracos(b, C)))], mao: maoDe(C.pele), som: null });
    }
    const maoDe = pele => ({ osso: JM.mesh(b => b.mat(pele, .7, 0, 0, .035).cyl([0, 0, 0], [0, 0, -1], 1, 1, 10, 0)), bola: JM.mesh(b => b.mat(pele, .7, 0, 0, .035).ball([0, 0, 0], 1, 10)) });
    function vestir(g, l, x) {
        if (!Array.isArray(l) || l.length !== 4 || !l.every(c => Number.isInteger(c) && c >= 0 && c <= 0xffffff)) return; const C = { chapeu: l[0], pele: l[1], camisa: l[2], baixo: l[3], luz: x && Number.isInteger(x[1]) && x[1] >= 0 && x[1] <= 0xffffff ? x[1] : PRATA, rosto: x && ["oculos", "visor", "mascara"].includes(x[0]) ? x[0] : "nada" }, troca = (it, m) => { JM.soltarMalha(it.mesh); it.mesh = m; }; troca(g.itens[0], JM.mesh(b => cabeca(b, C))); troca(g.itens[1], JM.mesh(b => manto(b, C))); troca(g.itens[3], JM.mesh(b => bracos(b, C))); for (const k in g.mao) JM.soltarMalha(g.mao[k]); g.mao = maoDe(C.pele);
    }
    let avisaCor = 0; document.addEventListener("jogo:opcao", e => { if (["chapeu", "pele", "camisa", "baixo", "luz", "rosto"].includes(e.detail)) { clearTimeout(avisaCor); avisaCor = setTimeout(() => enviar({ t: "cor", c: lista(minhas()), x: extra(minhas()) }), 500); } });
    function saiu(p) {
        const g = gente.get(p.id); if (!g) return; gente.delete(p.id); for (const k in g.mao) JM.soltarMalha(g.mao[k]); for (const it of g.itens) { const i = JM.cena.indexOf(it); if (i >= 0) JM.cena.splice(i, 1); JM.soltarMalha(it.mesh); if (it.tex) JM.gl.deleteTexture(it.tex.tex); }
        if (g.som) { g.som.pause(); g.som.srcObject = null; } if (JM.xadrez.rival === p.id) JM.xadrez.semRival(g.nome + " saiu."); if (JM.dama.rival === p.id) JM.dama.semRival(g.nome + " saiu."); if (JM.sinuca.rival === p.id) JM.sinuca.semRival(g.nome + " saiu."); if (JM.arena.rival === p.id) JM.arena.semRival(g.nome + " saiu."); if (convite && convite.id === p.id) convite = null; mostrarAlerta(g.nome + " saiu da sala."); if (rede && !rede.fim) dizer(""); mostrar();
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: POSIÇÃO, 15 VEZES POR SEGUNDO          */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* pacote: [1, cenário, ato (0 parado, 1 atacando, 2 defendendo), ossos da mão 1, ossos da mão 2, armas do VR (1 = tem a da mão principal, 2 = tem a da outra)] e depois números de 16 bits: cabeça (3), rumo (4), ponto de referência em metros inteiros, somado a todos os lugares (3; um número de 16 bits só alcança 8 m), ossos (2 pontos cada) e, para cada arma, lugar (3) e giro (4) */
    const K = 4000, POSE = 13;
    const camQ = () => qMul(qAxis(Y, JM.cam.yaw), qAxis(X, JM.cam.pit));
    function empacotar() {
        const vr = JM.emVR && JM.cabeca && JM.cabeca.q, p = vr ? JM.cabeca.p : JM.cam.p, q = vr ? JM.cabeca.q : camQ(), m = vr && JM.maos ? [...JM.maos.values()].filter(h => h.ossos && h.ossos.length).slice(0, 2).map(h => h.ossos.slice(0, 40)) : [], n = (m[0] || []).length + (m[1] || []).length, av = JM.neon.poses || JM.armas.posesVR, as = av ? [av.d, av.e] : [null, null], na = as.filter(Boolean).length;
        const b = new ArrayBuffer(6 + 2 * (10 + n * 6 + na * 7)); new Uint8Array(b, 0, 6).set([1, max(0, CENS.indexOf(JM.cenario)), JM.armas.gestoAtual, (m[0] || []).length, (m[1] || []).length, (as[0] ? 1 : 0) + (as[1] ? 2 : 0)]); const v = new Int16Array(b, 6), B = [p[0], 0, p[2]].map(x => abs(x) > 6 ? Math.round(x) : 0), de = x => sub(x, B); let i = 0; const poe = (l, k) => { for (const x of l) v[i++] = clamp(Math.round(x * k), -32767, 32767); };
        poe(de(p), K); poe(q, 32000); poe(B, 1); for (const o of m) for (const [a, c] of o) { poe(de(a), K); poe(de(c), K); } for (const a of as) if (a) { poe(de(a[0]), K); poe(a[1], 32000); } return b;
    }
    function desempacotar(p, b) {
        const g = gente.get(p.id); if (!g || b.byteLength < 26 || b.byteLength % 2) return; const c = new Uint8Array(b, 0, 6), v = new Int16Array(b, 6); if (c[0] !== 1 || c[1] >= CENS.length || c[3] > 40 || c[4] > 40 || c[5] > 3 || v.length !== 10 + (c[3] + c[4]) * 6 + ((c[5] & 1) + (c[5] >> 1)) * 7) return;
        if (abs(v[7]) > 80 || abs(v[8]) > 80 || abs(v[9]) > 80) return; const l3 = i => [v[i] / K + v[7], v[i + 1] / K + v[8], v[i + 2] / K + v[9]], q = [v[3], v[4], v[5], v[6]].map(x => x / 32000); if (abs(Math.hypot(...q) - 1) > .1) return; if (!JM.castelo.SALAS[CENS[c[1]]]) { g.visto = 0; return; }   /* amigo em versão antiga, numa sala que não existe mais */
        const de = g.cen, muda = de !== CENS[c[1]];
        g.cen = CENS[c[1]]; g.visto = performance.now(); g.alvoP = l3(0); g.alvoQ = qNorm(q); let i = 10; g.alvoO = [c[3], c[4]].map(n => Array.from({ length: n }, () => { const o = [l3(i), l3(i + 3)]; i += 6; return o; })); { const w = [1, 2].map(b => { if (!(c[5] & b)) return null; const o = [l3(i), qNorm([v[i + 3], v[i + 4], v[i + 5], v[i + 6]].map(x => x / 32000))]; i += 7; return o[1].every(Number.isFinite) ? o : null; }); g.alvoA = c[5] ? w : null; }
        if (!g.p) { g.p = g.alvoP; g.q = g.alvoQ; }
        else if (muda) { const p = JM.castelo.converter(g.p, de, g.cen), perto = len(sub(p, g.alvoP)) < 2, k = JM.castelo.giro(de, g.cen); g.p = perto ? p : g.alvoP; g.q = perto ? qMul(qAxis(Y, k), g.q) : g.alvoQ; g.giro += k; g.ossos = [[], []]; }   /* passou por uma porta: continua de onde estava, nas medidas da sala nova */
        if (muda) { for (const it of g.itens) it.cen = g.cen; mostrar(); } g.ato = c[2] < 3 ? c[2] : 0;
    }
    /* ossos -> cilindros e bolinhas, com as malhas das mãos do mod_08 */
    function desenharMaos(g, L) {
        const m = g.mao; const simples = gente.size > 1; for (const o of g.ossos) o.forEach(([a, c], i) => { const d = sub(c, a), l = len(d); if (l < .002 || l > .2) return; const r = i % 4 === 3 ? .0078 : .0095; L.push([m.osso, trs(a, M.qFromTo([0, 0, -1], mul(d, 1 / l)), [r, r, l]), 0, g.cen]); if (!simples) L.push([m.bola, trs(c, Q0, [r, r, r]), 0, g.cen]); });
    }
    function animar(dt) {
        const q = !!JM.ia.gravando; if (q !== calado) { calado = q; if (micro) for (const t of micro.getTracks()) t.enabled = !q; }   /* a pergunta para a IA não vai para os amigos */
        if (!rede) { if (JM.visitas && JM.visitas.length) JM.visitas = []; return; }
        const L = [], k = 1 - Math.exp(-dt * 14), eu = JM.emVR && JM.cabeca ? JM.cabeca.p : JM.cam.p, ja = performance.now();
        for (const g of gente.values()) {
            const ve = !!g.p && ja - g.visto < 6000, olho = g.cen ? JM.castelo.converter(eu, JM.cenario, g.cen) : eu; for (const it of g.itens) it.oculto = !ve; if (g.alvoO[0].length || g.alvoO[1].length) g.itens[3].oculto = true;   /* quem usa o Quest já mostra as próprias mãos */
            if (g.som) g.som.volume = g.mudo ? 0 : ve ? clamp(1.25 - len(sub(g.p, olho)) * .06, .3, 1) : .8; if (!ve) continue;
            g.p = mix3(g.p, g.alvoP, k); g.q = qLerp(g.q, g.alvoQ, k); { const n = g.alvoA, a = g.armasVR; g.armasVR = n && n.map((w, i) => w && a && a[i] ? [mix3(a[i][0], w[0], k), qLerp(a[i][1], w[1], k)] : w); } g.alvoO.forEach((o, h) => { const v = g.ossos[h]; g.ossos[h] = v && v.length === o.length ? o.map(([a, c], i) => [mix3(v[i][0], a, k), mix3(v[i][1], c, k)]) : o; });
            const f = qRot(g.q, [0, 0, -1]), rumo = Math.atan2(-f[0], -f[2]); let d = rumo - g.giro; d -= 2 * PI * Math.round(d / (2 * PI)); g.giro += d * (1 - Math.exp(-dt * 4)); const pe = JM.cavalos.base(g.id), alto = max(.5, g.p[1] - pe - .13), tras = qRot(qAxis(Y, g.giro), [0, 0, .04]);
            g.itens[0].M = trs(add(g.p, qRot(g.q, [0, 0, .06])), g.q); g.itens[1].M = trs([g.p[0] + tras[0], pe, g.p[2] + tras[2]], qAxis(Y, g.giro), [1, alto / 1.4, 1]); g.itens[3].M = g.itens[1].M;
            const n = add(g.p, [0, .5, 0]), v = sub(olho, n), e = clamp(len(v) * .45, 1, 2.2); g.itens[2].M = trs(n, qAxis(Y, Math.atan2(v[0], v[2])), [e, e, e]); desenharMaos(g, L); if (!JM.neon.noAmigo(L, g) && g.armas) JM.armas.noAmigo(L, g.armas, g, alto / 1.4, dt);
        }
        JM.visitas = L; if ((tEnvio -= dt) <= 0) { tEnvio = 1 / 15; if (gente.size) rede.rapido(empacotar()); } if (ultCen !== JM.cenario) { ultCen = JM.cenario; mostrar(); }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: SALA, VOZ E CONVITES                   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const dizer = (t, erro) => { gid("am-estado").textContent = (erro && t ? "⚠️ " : "") + t; };
    async function lerNome() { const v = SalaRede.texto(gid("am-nome").value, 20); if (!v) { mostrarAlerta("Escreva o seu apelido.", "erro"); return ""; } if (JM.opcoes.nome !== v) JM.opcao("nome", v); if (v !== nome) { nome = v; if (JM.banco.aberto) await regGravar(16, { nome }).catch(e => console.warn(e)); } return v; }
    async function ligarMic(v) {
        if (v && !micro) try { micro = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch (e) { micro = null; mostrarAlerta("Sem microfone: seu amigo não vai ouvir você. Libere o microfone para este site.", "erro"); }
        micLigado = !!(v && micro); if (!v && micro) { for (const t of micro.getTracks()) t.stop(); micro = null; } if (rede) rede.mic(micLigado ? micro : null); mostrar();
    }
    async function entrar(cod, souDono) {
        if (rede) return; if (!window.RTCPeerConnection) return mostrarAlerta("Este navegador não liga aparelhos direto (WebRTC).", "erro"); if (!await lerNome()) return; JM.ia.som(); dono = souDono; codigo = cod; ultCen = ""; dizer("Ligando…");
        entrou = false; rede = SalaRede.abrir({
            codigo, dono, nome, info: () => ({ c: JM.cenario }), aoEstado(t, erro) { dizer(t, erro); if (erro) mostrarAlerta(t, "erro"); }, aoOla(i) { entrou = true; if (i && CENS.includes(i.c)) JM.cenarios.ir(i.c); },
            aoEntrar(p) { chegou(p); if (p.dono && !dono) lembrar(codigo, p.nome); JM.cinema.sala(p.id); JM.boliche.entrou(p.id); JM.placares.entrou(p.id); JM.batalha.abriuPara(p.id); JM.armas.avisarPara(p.id); enviar({ t: "cor", c: lista(minhas()), x: extra(minhas()) }, p.id); mostrarAlerta(p.nome + (p.dono ? " recebeu você na sala." : " entrou na sala.")); JM.ia.som(); mostrar(); }, aoSair(p) { JM.corrida.saiu(p.id); JM.cavalos.saiu(p.id); JM.batalha.saiu(p.id); JM.boliche.saiu(p.id); JM.basquete.saiu(p.id); JM.neon.saiu(p.id); JM.placares.saiu(p.id); saiu(p); JM.cinema.saiu(p.id); }, aoFilme(p) { JM.cinema.trilha(p.id); }, aoMsg: receber, aoDado: desempacotar,
            aoVoz(p, s) { const liga = () => { const g = gente.get(p.id); if (!g) return setTimeout(() => { if (rede && rede.pares.has(p.id)) liga(); }, 200); g.som = g.som || new Audio(); g.som.srcObject = s; g.som.play().catch(e => console.warn("voz:", e)); }; liga(); },
            aoFim() { rede = null; JM.corrida.saiu(null); JM.cavalos.saiu(null); JM.batalha.saiu(null); JM.boliche.saiu(null); JM.basquete.saiu(null); JM.neon.saiu(null); JM.placares.saiu(null); JM.cinema.saiu(null); convite = null; codigo = ""; ligarMic(false); }
        });
        mostrar(); await ligarMic(true);
    }
    /* ---- a minha chave (fixa) e as salas dos amigos ---- */
    const lembrar = (c, n) => { const s = Object.assign({}, JM.opcoes.salas); delete s[c]; JM.opcao("salas", Object.assign({ [c]: n }, s)); };   /* a mais recente primeiro */
    const esquecer = c => { const s = Object.assign({}, JM.opcoes.salas); delete s[c]; JM.opcao("salas", s); mostrar(); };
    const erroChave = c => !SalaRede.valido(c) ? "A chave precisa ter de 6 a 20 letras e números." : SalaRede.facil(c) ? "Essa chave é fácil demais: qualquer um entraria. Escolha outra." : "";
    function guardarChave(t) { const c = SalaRede.limpar(t), e = erroChave(c); if (e) { mostrarAlerta(e, "erro"); return ""; } JM.opcao("chave", c); mostrar(); return c; }
    function abrirMinha() { const t = gid("am-chave").value.trim(), c = t ? guardarChave(t) : guardarChave(JM.opcoes.chave || SalaRede.novoCodigo()); if (c) entrar(c, true); }
    /* com a sala aberta: quem está nela sai, e a sala reabre com a chave nova */
    async function trocarChave() {
        const t = await JM.tela.perguntar({ tipo: "texto", valor: codigo, texto: "Nova chave da sua sala (de 6 a 20 letras e números)." + (gente.size ? "\n\nQuem está na sala agora vai sair e precisa entrar de novo com a chave nova." : ""), ok: "Trocar" });
        if (typeof t !== "string" || !dono || !rede || SalaRede.limpar(t) === codigo) return; const c = guardarChave(t); if (!c) return; rede.sair(); setTimeout(() => entrar(c, true), 600); mostrarAlerta("Chave trocada para " + c + ".");
    }
    function sair() { if (rede) rede.sair(); dizer("Você saiu da sala."); mostrar(); }
    const enviar = (o, id) => { if (rede) rede.enviar(o, id); }, JOGO = { xadrez: "jogar xadrez", dama: "jogar dama", sinuca: "jogar sinuca", duelo: "duelar com feitiços" }, livre = () => !JM.xadrez.rival && !JM.dama.rival && !JM.sinuca.rival && !JM.batalha.lutando && !JM.arena.rival && !JM.corrida.jogando;
    function convidar(j) {
        if (!rede || !gente.size) return mostrarAlerta("Ninguém entrou na sala ainda.", "erro"); if (!livre()) return mostrarAlerta("Termine o jogo atual primeiro.", "erro"); if (convite) return mostrarAlerta("Espere a resposta do convite.", "erro");
        const id = Math.random().toString(36).slice(2, 10); convite = { n: id, j, meu: true }; enviar({ t: "conv", j, n: id }); dizer("Convite enviado: " + JOGO[j] + ". Esperando…"); setTimeout(() => { if (convite && convite.n === id) { convite = null; dizer("Ninguém aceitou o convite."); } }, 40000);
    }
    /* quem convida joga primeiro */
    async function comecar(j, id, lado) { convite = null; if (j !== "duelo" && JM.cenario !== "salao") { await JM.cenarios.noSalao(); if (!gente.has(id)) return; } if (JM.boliche.jogando) JM.boliche.sair(); if (JM.sinuca.jogando) JM.sinuca.sair(); if (JM.basquete.jogando) JM.basquete.sair(); if (JM.neon.jogando) JM.neon.sair(); if (JM.espelho.aberto) JM.espelho.sair(); if (JM.arena.lutando) JM.arena.parar(); if (JM.corrida.jogando) JM.corrida.sair(); const n = nomeDe(id); dizer(({ xadrez: "Xadrez", dama: "Dama", sinuca: "Sinuca", duelo: "Duelo" })[j] + " com " + n + "."); if (j === "xadrez") JM.xadrez.comRival(id, n, lado); else if (j === "dama") JM.dama.comRival(id, n, lado); else if (j === "duelo") JM.arena.comRival(id, n, lado); else JM.sinuca.comRival(id, n, lado); mostrar(); }
    async function receber(p, m) {
        const g = gente.get(p.id); if (!g) return;
        if (m.t === "cine") return JM.cinema.chegou(p.id, g.nome, g.dono, SalaRede.texto(m.nome, 120)); if (m.t === "site") return g.mudo ? null : JM.cinema.convidado(g.nome, m.u);
        if (m.t === "ri") return JM.neon.doAmigo(p.id, m); if (m.t === "bk") return JM.basquete.doAmigo(p.id, m); if (m.t === "rec") return JM.placares.doAmigo(p.id, g.nome, m); if (m.t === "cor") return vestir(g, m.c, Array.isArray(m.x) ? m.x : null);
        if (m.t === "bo") return JM.boliche.doAmigo(p.id, m); if (m.t === "cv") return JM.cavalos.doAmigo(p.id, m); if (m.t === "cr") return JM.corrida.doAmigo(p.id, m);
        if (m.t === "xz") return JM.xadrez.doRival(p.id, m); if (m.t === "da") return JM.dama.doRival(p.id, m); if (m.t === "si") return JM.sinuca.doRival(p.id, m); if (m.t === "ac") return JM.campo.doAmigo(p.id, m); if (m.t === "ar") return JM.arena.doRival(p.id, m); if (m.t === "bt") return JM.batalha.doAmigo(p.id, m); if (m.t === "arma") { g.armas = JM.armas.certoResumo(m.l); return; }
        if (m.t === "conv" && JOGO[m.j]) {
            const n = String(m.n || "").slice(0, 12); if (!livre() || convite || g.mudo) return enviar({ t: "nao", n, o: 1 }, p.id); convite = { n, id: p.id };
            const ok = await JM.tela.perguntar({ texto: g.nome + " quer " + JOGO[m.j] + " com você.", ok: "Aceitar" }); if (!convite || convite.n !== n) { if (ok) mostrarAlerta("O convite já passou."); return; } convite = null; if (ok && livre()) { convite = { n, id: p.id, j: m.j, aceito: true }; enviar({ t: "sim", n }, p.id); setTimeout(() => { if (convite && convite.n === n) convite = null; }, 8000); } else enviar({ t: "nao", n }, p.id);
        } else if (m.t === "sim" && convite && convite.meu && convite.n === m.n) { enviar({ t: "vai", n: m.n }, p.id); comecar(convite.j, p.id, 1); }   /* o primeiro que aceita joga */
        else if (m.t === "vai" && convite && convite.aceito && convite.n === m.n && convite.id === p.id) comecar(convite.j, p.id, -1);
        else if (m.t === "nao" && convite && convite.meu && convite.n === m.n) { if (gente.size < 2) convite = null; dizer(g.nome + (m.o ? " está ocupado agora." : " não quis jogar agora.")); }
    }
    const nomeDe = id => (gente.get(id) || {}).nome || "Amigo", cabecaDe = id => { const g = gente.get(id); return g && g.p ? g.p : null; };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: TELA E REGISTRO NO NÚCLEO              */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let marca = "";
    function mostrar() {
        const m = JSON.stringify([!!rede, dono, codigo, micLigado, JM.cenario, livre(), JM.opcoes.chave, JM.opcoes.salas, [...gente.values()].map(g => [g.id, g.nome, g.cen, g.mudo])]); if (m === marca) return; marca = m;
        gid("am-fora").hidden = !!rede; gid("am-dentro").hidden = !rede; gid("am-codigo").textContent = codigo; gid("am-trocar").hidden = !dono; if (document.activeElement !== gid("am-chave")) gid("am-chave").value = JM.opcoes.chave; gid("am-mic").textContent = micLigado ? "🎙️ Microfone ligado" : "🔇 Microfone desligado"; gid("am-mic").classList.toggle("on", micLigado); gid("am-sair").textContent = dono ? "🚪 Fechar a sala" : "🚪 Sair da sala";
        const cx = gid("am-gente"); cx.textContent = ""; const bt = (t, fn) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.onclick = fn; return b; };
        for (const g of gente.values()) { const d = document.createElement("div"), p = document.createElement("p"), f = document.createElement("div"); d.className = "pessoa"; f.className = "fila"; p.textContent = "🧙 " + g.nome + (g.dono ? " (dono)" : "") + (g.cen ? " · " + JM.cenarios.nome(g.cen) : ""); if (g.cen && g.cen !== JM.cenario) f.append(bt("🚶 Ir até lá", () => { if (livre()) JM.cenarios.ir(g.cen); else mostrarAlerta("Termine o jogo primeiro.", "erro"); })); f.append(bt(g.mudo ? "🔊 Ouvir" : "🔇 Silenciar", () => { g.mudo = !g.mudo; mostrar(); })); if (dono) f.append(bt("🚫 Expulsar", async () => { if (await JM.tela.perguntar({ texto: "Tirar " + g.nome + " da sala?", ok: "Tirar" })) rede && rede.expulsar(g.id); })); d.append(p, f); cx.append(d); }
        const sl = gid("am-salas"), minhas = Object.entries(JM.opcoes.salas); sl.textContent = ""; gid("am-salas-t").hidden = !minhas.length;
        for (const [c, n] of minhas) { const f = document.createElement("div"), a = bt("🚪 Sala de " + n, () => entrar(c, false)), x = bt("✕", async () => { if (await JM.tela.perguntar({ texto: "Tirar a sala de " + n + " da lista?", ok: "Tirar" })) esquecer(c); }); f.className = "fila"; a.className = "vai"; x.setAttribute("aria-label", "Tirar da lista a sala de " + n); f.append(a, x); sl.append(f); }
        if (rede && !gente.size) { const p = document.createElement("p"); p.textContent = dono ? "Ninguém entrou ainda." : entrou ? "Ligando…" : "Esperando a sala abrir."; cx.append(p); }
    }
    const doLink = () => { const m = /^#sala=([A-Za-z0-9-]{6,24})$/.exec(location.hash), c = m ? SalaRede.limpar(m[1]) : ""; return SalaRede.valido(c) ? c : ""; };
    /* abriu pelo link: já deixa o código escrito */
    function convidado() { const c = doLink(); if (!c || rede) return false; gid("am-cod").value = c; dizer(JM.opcoes.nome ? "Convite recebido. Toque em Entrar." : "Convite recebido. Escreva o seu apelido e toque em Entrar."); return true; }
    JM.amigos = { /* amigos na área externa: { id, p: cabeça } */ get laFora() { const l = []; for (const [id, g] of gente) if (g.p && g.cen === "fora" && !g.itens[0].oculto) l.push({ id, p: g.p }); return l; }, convidado, corpo: () => { const C = minhas(); return [JM.mesh(b => cabeca(b, C)), JM.mesh(b => manto(b, C)), JM.mesh(b => bracos(b, C))]; }, get ligado() { return !!rede; }, get quantos() { return gente.size; }, get dono() { return dono; }, get eu() { return rede ? rede.eu : null; }, filme(s, alt) { if (rede) rede.cine(s, alt); }, filmeDe(id) { const p = rede && rede.pares.get(id); return p && p.filme || null; }, enviar, nomeDe, cabecaDe, convidar, mostrar, sair, /* para os testes */ get estado() { return { codigo, dono, mic: micLigado, gente: [...gente.values()].map(g => ({ id: g.id, nome: g.nome, cen: g.cen, p: g.p, ossos: g.ossos.map(o => o.length), voz: !!(g.som && g.som.srcObject) })) }; } };
    JM.registrar("amigos", 88, async function () {
        JM.ganchos.push(animar); gid("am-abrir").onclick = abrirMinha; gid("am-trocar").onclick = trocarChave; gid("f-chave").onsubmit = e => { e.preventDefault(); const c = guardarChave(gid("am-chave").value); if (c) { gid("am-chave").value = c; mostrarAlerta("Chave guardada: " + c + ". Ela vale até você trocar."); } }; gid("am-sair").onclick = sair; gid("am-magia").onclick = () => convidar("duelo"); gid("am-mic").onclick = () => ligarMic(!micLigado); gid("am-duelo").onclick = () => JM.tela.aba("desafio"); gid("am-xadrez").onclick = () => convidar("xadrez"); gid("am-dama").onclick = () => convidar("dama"); gid("am-sinuca").onclick = () => convidar("sinuca");
        gid("f-amigos").onsubmit = e => { e.preventDefault(); const c = SalaRede.limpar(gid("am-cod").value); if (!SalaRede.valido(c)) return mostrarAlerta("A chave tem de 6 a 20 letras e números.", "erro"); entrar(c, false); };
        gid("am-copiar").onclick = async () => { const t = "Venha para a minha sala no Bloco Aberto!\nChave: " + codigo + "\n" + ENDERECO + codigo; try { await navigator.clipboard.writeText(t); mostrarAlerta("Convite copiado. Cole numa mensagem para o seu amigo."); } catch (e) { mostrarAlerta("Não consegui copiar. Passe a chave: " + codigo, "erro"); } };
        document.addEventListener("erp:liberado", async () => { try { const r = await regLer(16); if (r && r.nome && !JM.opcoes.nome) { nome = SalaRede.texto(r.nome, 20); gid("am-nome").value = nome; JM.opcao("nome", nome); } } catch (e) { console.warn(e); } const c = JM.emVR ? doLink() : ""; if (c && !rede) { gid("am-cod").value = c; setTimeout(() => { JM.tela.aba("amigos"); dizer("Convite recebido. Escreva o seu apelido e toque em Entrar."); }, 300); } });
        document.addEventListener("erp:bloqueando", () => { if (rede) rede.sair(); }); document.addEventListener("erp:bloqueado", () => { nome = ""; }); mostrar();
    });
})();
