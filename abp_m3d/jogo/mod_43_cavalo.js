/* =====================================================================
   salamagia — mod_43_cavalo.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Os três cavalos do estábulo: montar, cavalgar, descer. Quem desce tem 10 segundos (ESPERA) para montar de novo; depois disso o cavalo volta sozinho para a baia dele.
   Modos: corre (rival da corrida, guiado pelo mod_45); casa (na baia) -> monta (alguém em cima) -> espera (parado, contando) -> volta (indo para o estábulo) -> casa.
   - Celular e computador: botão "Montar" ao chegar perto; a alavanca guia, "correr" galopa, o botão vira "Descer do cavalo".
   - Quest: apontar para o cavalo (ou encostar a mão) e pinça / gatilho = montar; parado, o mesmo gesto no próprio cavalo = descer.
     Sem controle, os gestos do mod_08: tocar com a mira no chão = o cavalo vai até o ponto; polegar para os lados = para e vira 45°; para a frente = anda 3 m; para trás = para. Na corrida ele segue a mira (mais longe = mais rápido). Com controle: alavanca esquerda guia, A ou X galopa, direita vira.
   - Conforto no VR: a vista NUNCA gira junto com o cavalo, não balança, e uma moldura escura fecha as bordas enquanto anda (opção "conforto").
   - Volta: campo de distâncias calculado uma vez (campo), desviando de árvores, cercas e pedras. Vale mesmo com o jogador dentro do castelo.
   - Amigos: quem montou por último manda na posição do cavalo (mensagem "cv", 10 vezes por segundo) até ele chegar à baia.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl || !JM.fora) return;
    const { M, T } = JM, { PI, sin, cos, min, max, abs, hypot, clamp, add, sub, mul, dot, len, qAxis, qMul, qRot, trs, mm, X, Y, Z, Q0 } = M;
    const ESPERA = 10, OLHOS = 2.35, SELA = .77, FRENTE = 43.4, BAIA = 48.3, OESTE = -PI / 2, S = JM.castelo.SALAS.fora, fixos = S.perto;
    const volta1 = a => a - 2 * PI * Math.round(a / (2 * PI)), k1 = (v, dt) => 1 - Math.exp(-dt * v);
    const novo = (z, cores) => ({ casa: z, cores, x: BAIA, z, a: OESTE, v: 0, modo: "casa", t: 0, meu: false, de: null, alvo: null, passo: 0, fase: 0, pes: 0, para: 0, itens: null });
    const CAV = [novo(-5.8, [0x6a3a1c, 0x1c120c]), novo(-2.6, [0xd8cfc0, 0xf0ece4]), novo(.6, [0x43362e, 0x14100e])];
    let montado = null, noQuest = false, ordem = null, galopa = false, tEnvio = 0, anel = null, aperto = 0, vai = null;   /* vai = { x, z } ponto pedido pela mão, ou { a } rumo, parado. */ /* ordem = { a: rumo, v: velocidade } pedida pelas mãos ou pelo controle neste quadro */

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: DESENHO (olha para +z, pés em y = 0)   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const esc = (b, p, s, f) => { const o = b.M; b.M = mm(o, trs(p, Q0, s)); f(b); b.M = o; };
    function tronco(b, c) {
        const p = () => b.mat(c[0], .7, 0, T.veludo), k = () => b.mat(c[1], 1, 0, T.veludo), couro = () => b.mat(0x4a2814, .5, 0, T.madeira);
        p(); esc(b, [0, 1.18, -.05], [.33, .36, .78], b => b.ball([0, 0, 0], 1, 14)); esc(b, [0, 1.22, -.55], [.34, .36, .34], b => b.ball([0, 0, 0], 1, 11)); esc(b, [0, 1.16, .42], [.28, .33, .3], b => b.ball([0, 0, 0], 1, 11));
        b.tube([[0, 1.3, .5], [0, 1.62, .82], [0, 1.95, 1.02]], [.27, .2, .15], 11).tube([[0, 2, .98], [0, 1.92, 1.24], [0, 1.76, 1.5]], [.15, .135, .085], 10); for (const s of [-1, 1]) b.cyl([s * .07, 2.1, .96], [s * .1, 2.27, .97], .045, .008, 6);
        k(); b.tube([[0, 2.16, .94], [0, 1.95, .8], [0, 1.66, .6], [0, 1.5, .4]], [.05, .075, .08, .04], 6).tube([[0, 1.42, -.84], [0, 1.2, -1.02], [0, .75, -1.06]], [.07, .1, .03], 7); b.mat(0x0c0a08, .2); for (const s of [-1, 1]) b.ball([s * .115, 1.95, 1.18], .028, 7).ball([s * .045, 1.76, 1.575], .014, 5);
        /* manta, sela, estribos e rédeas */
        b.mat(0x6a2030, 1, 0, T.veludo); esc(b, [0, 1.2, -.08], [.35, .365, .34], b => b.ball([0, 0, 0], 1, 14)); couro(); esc(b, [0, 1.52, -.08], [.2, .075, .27], b => b.ball([0, 0, 0], 1, 12)); b.tube([[-.13, 1.57, -.33], [0, 1.68, -.36], [.13, 1.57, -.33]], [.03, .035, .03], 7).cyl([0, 1.55, .15], [0, 1.67, .18], .03, .035, 8).ball([0, 1.68, .18], .042, 8);
        for (const s of [-1, 1]) { b.tube([[s * .22, 1.5, -.05], [s * .36, 1.2, -.02], [s * .38, .84, .02]], [.018, .014, .014], 5); b.mat(0x8a8f98, .4, .7, T.ferro).box(s * .38, .8, .02, .12, .02, .1, .004); couro(); b.tube([[s * .1, 1.8, 1.42], [s * .2, 1.72, .9], [s * .1, 1.68, .3]], [.01, .01, .01], 5); b.tube([[s * .1, 1.8, 1.42], [s * .15, 1.98, 1.14], [s * .1, 2.12, .98]], [.012, .012, .012], 5); }
        b.at([0, 1.82, 1.4], qAxis(X, .55), b => b.ring([0, 0, 0], .098, .115, .03, 14));
    }
    /* cada perna em duas peças: coxa (gira no quadril) e canela (gira no joelho) */
    const coxa = (b, c) => b.mat(c[0], .7, 0, T.veludo).tube([[0, .06, 0], [0, -.2, 0], [0, -.48, 0]], [.135, .1, .066], 8), canela = (b, c) => { b.mat(c[0], .7, 0, T.veludo).tube([[0, .02, 0], [0, -.22, 0], [0, -.46, 0]], [.066, .05, .056], 8); b.mat(0x1c1814, .6).cyl([0, -.56, .025], [0, -.44, 0], .078, .06, 8); };
    const PERNAS = [[.17, .47, 0], [-.17, .47, .5], [.18, -.6, .75], [-.18, -.6, .25]];   /* lado, frente, compasso do passo */
    /* pernas de quem monta: calça escura e bota no estribo */
    const cavaleiro = b => { for (const s of [-1, 1]) { b.mat(0x2a2632, 1, 0, T.veludo).tube([[s * .08, 1.6, -.1], [s * .33, 1.42, .16], [s * .39, 1.12, .06], [s * .39, .98, .02]], [.1, .085, .065, .06], 8); b.mat(0x3a2414, .6).tube([[s * .39, 1.14, .06], [s * .39, .86, .01]], [.07, .055], 8).box(s * .39, .85, .07, .09, .07, .24, .02); } };

    /* o cavaleiro inteiro dos rivais da corrida (mod_45): túnica, capuz e braços nas rédeas */
    const rival = (b, i) => { const c = [0x7a2a34, 0x35507a, 0x5a3a78][i], p = () => b.mat(c, 1, 0, T.veludo); p().tube([[0, 1.5, -.12], [0, 1.78, -.1], [0, 2.02, -.06], [0, 2.14, -.04]], [.21, .18, .2, .1], 12); for (const s of [-1, 1]) { p().tube([[s * .18, 2.04, -.05], [s * .27, 1.82, .1], [s * .13, 1.75, .36]], [.075, .065, .05], 8); b.mat(0xd9b48f, .8).ball([s * .12, 1.75, .4], .045, 8); } b.mat(0xd9b48f, .8).ball([0, 2.28, 0], .115, 12); p(); esc(b, [0, 2.31, -.045], [.15, .16, .15], b => b.ball([0, 0, 0], 1, 12)); b.mat(0x15110f, .4); for (const s of [-1, 1]) b.ball([s * .042, 2.3, .108], .014, 6); b.mat(0xd8b45c, .4, .6, T.ferro).box(0, 1.62, -.11, .38, .05, .36, .01); };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: CAMINHO DE VOLTA                       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const N = 240, casaDe = (x, z) => clamp(Math.round((z + 60) * 2), 0, N - 1) * N + clamp(Math.round((x + 60) * 2), 0, N - 1), lugar = i => [(i % N) / 2 - 60, Math.floor(i / N) / 2 - 60]; let campo = null;
    async function mapear() {
        const cheio = new Uint8Array(N * N), G = JM.fora.chao, F = .12, em = (l, x, z) => l.some(o => x > o[0] - F && x < o[2] + F && z > o[1] - F && z < o[3] + F);
        for (let i = 0; i < N * N; i++) { const [x, z] = lugar(i); if (S.cheio(x, z) || abs(x) > 58 || abs(z) > 58 || em(G, x, z) || em(fixos(x, z), x, z)) cheio[i] = 1; if (i % (N * 30) === 0) await new Promise(ok => setTimeout(ok, 0)); }
        const viz = []; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) if (a || c) viz.push([a, c, hypot(a, c)]); const custo = new Float32Array(N * N).fill(1); for (let i = 0; i < N * N; i++) if (cheio[i]) for (const [a, c] of viz) for (const k of [1, 2]) { const j = i + (a + c * N) * k; if (j >= 0 && j < N * N) custo[j] = max(custo[j], k === 1 ? 3 : 1.6); }
        /* do estábulo para fora: filas por distância (em décimos) */
        const D = new Float32Array(N * N).fill(1e9), fila = [], p0 = casaDe(FRENTE, -2.6), poe = (i, d) => { const k = d * 10 | 0; (fila[k] || (fila[k] = [])).push(i); }; D[p0] = 0; poe(p0, 0);
        for (let k = 0; k < fila.length; k++) { const l = fila[k]; if (!l) continue; for (let n = 0; n < l.length; n++) { const i = l[n]; if ((D[i] * 10 | 0) !== k) continue; const x = i % N, z = i / N | 0; for (const [a, c, h] of viz) { const u = x + a, w = z + c; if (u < 0 || w < 0 || u >= N || w >= N) continue; const j = w * N + u; if (cheio[j] || a && c && (cheio[z * N + u] || cheio[w * N + x])) continue; const d = D[i] + h * custo[j]; if (d < D[j] - 1e-4) { D[j] = d; poe(j, d); } } } }
        campo = D;
    }
    /* o ponto do caminho uns 2 m à frente */
    function rumoCasa(c) {
        let i = casaDe(c.x, c.z); if (!campo) return [FRENTE, -2.6];
        if (campo[i] > 1e8) { let m = 1e9, b = -1; for (let a = -12; a <= 12; a++) for (let e = -12; e <= 12; e++) { const x = i % N + a, z = (i / N | 0) + e; if (x < 0 || z < 0 || x >= N || z >= N) continue; const j = z * N + x, d = hypot(a, e); if (campo[j] < 1e8 && d < m) { m = d; b = j; } } return b < 0 ? [FRENTE, -2.6] : lugar(b); }
        for (let n = 0; n < 4; n++) { let b = i; for (let a = -1; a < 2; a++) for (let e = -1; e < 2; e++) { const x = i % N + a, z = (i / N | 0) + e; if (x < 0 || z < 0 || x >= N || z >= N) continue; const j = z * N + x; if (campo[j] < campo[b]) b = j; } if (b === i) break; i = b; } return lugar(i);
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: ANDAR                                  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* os outros cavalos barram a passagem; o que está comigo em cima, não */
    S.perto = (x, z) => { const l = fixos(x, z); for (const c of CAV) if (c !== montado && c.modo !== "corre" && !(JM.corrida && JM.corrida.ativa) && hypot(c.x - x, c.z - z) < 5) for (const k of [-.6, .55]) { const u = c.x + sin(c.a) * k, w = c.z + cos(c.a) * k; l.push([u - .55, w - .55, u + .55, w + .55]); } return l; };
    const bate = (x, z, a) => JM.castelo.invade(x, z) + JM.castelo.invade(x + sin(a) * .9, z + cos(a) * .9);
    /* vira para o rumo a e anda com a velocidade v; livre = sem conferir obstáculos (na volta quem desvia é o caminho) */
    function guiar(c, a, v, dt, livre) {   /* na corrida, quem manda na velocidade do meu cavalo é o mod_45 */
        if (c === montado && JM.corrida && JM.corrida.ativa) v = JM.corrida.ritmo(v, noQuest ? 6.5 : 9);
        if (a !== null) { const d = volta1(a - c.a), g = (abs(c.v) > 5 ? 1.7 : 2.6) * dt; c.a = volta1(c.a + clamp(d, -g, g)); if (abs(d) > .9) v = min(v, 1.6); }
        c.v += clamp(v - c.v, -9 * dt, 4.5 * dt); if (abs(c.v) < .02 && !v) c.v = 0; if (!c.v) return [0, 0];
        const dx = sin(c.a) * c.v * dt, dz = cos(c.a) * c.v * dt; if (livre) { c.x += dx; c.z += dz; return [dx, dz]; }
        const ja = bate(c.x, c.z, c.a) + 1e-5; for (const [u, w] of [[dx, dz], [dx, 0], [0, dz]]) if ((u || w) && bate(c.x + u, c.z + w, c.a) <= ja) { if (!u || !w) c.v *= 1 - min(1, dt * 3); c.x += u; c.z += w; return [u, w]; } c.v = 0; return [0, 0];
    }
    const eu = () => JM.emVR && JM.cabeca ? JM.cabeca.p : JM.cam.p;
    function sozinho(c, dt) {
        if (c.modo === "espera") { guiar(c, null, 0, dt, true); if ((c.t -= dt) <= 0) { if (c.x > 46.2 && abs(c.z - c.casa) < 1.2) c.fase = 3; else c.fase = 0; c.modo = "volta"; c.t = 0; c.para = 0; } return; }
        if (c.modo !== "volta") return; c.t += dt; if (c.t > 120) return chegou(c);
        /* alguém na frente: espera um pouco antes de seguir */
        if (JM.cenario === "fora" && c.para < 3) { const e = eu(), k = c.fase === 3 ? -1.5 : 1.7; if (hypot(c.x + sin(c.a) * k - e[0], c.z + cos(c.a) * k - e[2]) < .9) { c.para += dt; guiar(c, null, 0, dt, true); return; } }
        const ate = (x, z) => Math.atan2(x - c.x, z - c.z);
        if (c.fase === 0) { if (hypot(c.x - FRENTE, c.z + 2.6) < 1.6) c.fase = 1; else { const [x, z] = rumoCasa(c), a = ate(x, z), d = abs(volta1(a - c.a)); guiar(c, a, d > .5 ? 1.4 : 4.2, dt, true); return; } }
        if (c.fase === 1) { const d = hypot(FRENTE - c.x, c.casa - c.z); if (d < .3) c.fase = 2; else { const a = ate(FRENTE, c.casa); guiar(c, a, abs(volta1(a - c.a)) > .4 ? .35 : min(1.6, .4 + d), dt, true); return; } }
        if (c.fase === 2) { guiar(c, OESTE, 0, dt, true); if (abs(volta1(c.a - OESTE)) < .03 && abs(c.v) < .1) c.fase = 3; return; }
        /* entra de ré na baia */ c.a += volta1(OESTE - c.a) * k1(4, dt); c.z += (c.casa - c.z) * k1(2.5, dt); const f = BAIA - c.x; c.v = -min(1.1, .25 + abs(f)); c.x = min(BAIA, c.x - c.v * dt); if (BAIA - c.x < .02) chegou(c);
    }
    function chegou(c) { Object.assign(c, { x: BAIA, z: c.casa, a: OESTE, v: 0, modo: "casa", t: 0, fase: 0 }); if (c.meu) avisar(c); c.meu = false; c.de = null; }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: MONTAR, DESCER E GUIAR                 */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function montar(c) {
        if (montado || !c || c.modo === "monta" || c.modo === "corre" || JM.cenario !== "fora" || JM.batalha.lutando || JM.campo.lutando || JM.emVR && JM.loco.viajando) return; montado = c; noQuest = !!JM.emVR; galopa = false; ordem = vai = null; Object.assign(c, { modo: "monta", v: 0, t: 0, fase: 0, meu: true, de: null, alvo: null }); JM.cam.correndo = JM.cam.agachado = false; JM.celular.ver(); relincho(c);
        if (noQuest) { const alto = max(.3, OLHOS - JM.cabeca.p[1]), h = [...JM.maos.values()].some(h => h.dedo); JM.loco.ir(c.x, c.z, c.a + PI, () => { if (montado === c) JM.sela = alto; }); JM.aviso(h ? "Mão fechada: toque o polegar no indicador, mire e toque de novo. O cavalo vai até lá. Polegar para trás faz parar." : "Alavanca esquerda guia, A ou X galopa. Aponte para o cavalo e aperte o gatilho para descer."); }
        else { JM.sela = OLHOS - (JM.opcoes.altura / 100 - .12); Object.assign(JM.cam, { fixa: null, yaw: volta1(c.a + PI), pit: -.12 }); JM.cam.p = [c.x, JM.cam.p[1], c.z]; JM.aviso("A alavanca guia o cavalo e o botão de correr faz galopar."); }
        avisar(c);
    }
    /* sai de cima; o cavalo fica esperando. fica = não mexe na pessoa (ela já está indo para outro lugar) */
    function descer(fica, calado) {
        const c = montado; if (!c) return; montado = null; ordem = vai = null; Object.assign(c, { modo: "espera", t: ESPERA, v: 0 }); JM.cam.correndo = false; JM.celular.ver(); avisar(c); if (!calado) JM.aviso("Ele espera " + ESPERA + " segundos e volta sozinho para o estábulo.");
        if (fica || noQuest !== !!JM.emVR) { JM.sela = 0; return; }
        /* ao lado, atrás ou na frente: o primeiro lugar livre */
        let l = null; for (const r of [1.35, 1.9, 2.6]) for (const g of [PI / 2, -PI / 2, PI * .75, -PI * .75, PI, 0]) if (!l) { const x = c.x + sin(c.a + g) * r, z = c.z + cos(c.a + g) * r; if (JM.castelo.invade(x, z) <= 0 && !JM.castelo.solido(x, z)) l = [x, z]; } if (!l) l = JM.castelo.livre(c.x, c.z);
        if (noQuest) JM.loco.ir(l[0], l[1], undefined, () => { if (!montado) JM.sela = 0; }); else { JM.sela = 0; JM.cam.p = [l[0], JM.cam.p[1], l[1]]; }
    }
    const longeDe = (c, p) => { let m = 9e9; for (const k of [-.8, 0, .9]) m = min(m, hypot(c.x + sin(c.a) * k - p[0], c.z + cos(c.a) * k - p[2])); return m; }, livres = () => CAV.filter(c => c.modo !== "monta" && c.modo !== "corre");
    const MONTAR = { id: "cavalo", t: "Montar no cavalo", faz: () => { const c = maisPerto(3.2); if (c) montar(c); } }, DESCER = { id: "cavalo", t: "Descer do cavalo", faz: () => descer() };
    function maisPerto(r) { const p = eu(); let b = null, m = r; for (const c of livres()) { const d = longeDe(c, p); if (d < m) { m = d; b = c; } } return b; }
    /* o botão de usar (mod_28) */
    const perto = () => montado ? DESCER : maisPerto(2.7) ? MONTAR : null;
    /* celular: a = frente, b = lado, da alavanca. O cavalo vai para onde a câmera olha, e a câmera acompanha a curva */
    function naTela(dt, a, b) {
        const c = montado, cam = JM.cam, l = min(1, hypot(a, b)); cam.pular = false; if (l > .08) { if (a < -.55 && abs(b) < .7) guiar(c, null, -1, dt); else { cam.yaw -= b * 1.25 * dt; guiar(c, volta1(cam.yaw + PI - Math.atan2(b * .7, max(a, .35))), l * (cam.correndo || JM.corrida.correndo ? 9 : 4.4), dt); } } else guiar(c, null, 0, dt); cam.p = [c.x, cam.p[1], c.z];
    }
    /* Quest: chamado no começo do quadro, antes das mãos, para elas não ficarem para trás */
    function noVR(dt) { const c = montado, r = JM.rig; if (!noQuest || JM.loco.viajando) return; if (ordem) vai = null; else if (vai) ordem = seguirVai(c, dt); const [x, z] = ordem ? guiar(c, ordem.a, ordem.v, dt) : guiar(c, null, 0, dt); ordem = null; r.p[0] += x; r.p[2] += z; }
    /* gestos da mão (mod_08), montado: p = ponto da mira no chão */
    function gesto(ev, p) { const c = montado; if (!c || JM.corrida.ativa) return; if (ev === "toque") vai = p ? { x: p[0], z: p[1] } : null; else if (ev === "frente") vai = { x: c.x + sin(c.a) * 3, z: c.z + cos(c.a) * 3 }; else if (ev === "tras") vai = null; else vai = { a: volta1(c.a + (ev === "esq" ? 1 : -1) * PI / 4) }; }
    function seguirVai(c, dt) {
        const g = vai; if (g.a !== undefined) { if (abs(volta1(g.a - c.a)) < .03) vai = null; return { a: g.a, v: 0 }; }
        const dx = g.x - c.x, dz = g.z - c.z, d = hypot(dx, dz), a = Math.atan2(dx, dz); if (!(d > g.perto - .1)) { g.perto = d; g.preso = 0; } else g.preso += dt; if (d < .9 || g.preso > 2) { vai = null; return null; } return { a, v: abs(volta1(a - c.a)) > .8 ? 1.3 : clamp(d * .8, 1.3, 6.5) };
    }
    /* na corrida o cavalo segue a mira enquanto ela está no chão */
    function mira(p) { const c = montado; if (!c || !p || !JM.corrida.ativa) return; const dx = p[0] - c.x, dz = p[1] - c.z; ordem = { a: Math.atan2(dx, dz), v: 6.5 * clamp(hypot(dx, dz) / 4, .35, 1) }; }
    /* controle: d = direção no chão, k = quanto a alavanca foi empurrada */
    const puxar = (d, k) => { ordem = { a: Math.atan2(d[0], d[2]), v: min(1, k) * (galopa || JM.corrida.correndo ? 6.5 : 3.6) }; }, galope = () => { galopa = !galopa; JM.aviso(galopa ? "Galope." : "Trote."); };
    /* pinça ou gatilho: a mão encostada ou o raio no cavalo */
    function noAlvo(h, c) {
        const m = JM.vr.mao(h), B = [[-.55, 1.2, .42], [.1, 1.2, .42], [.85, 1.75, .36], [1.2, 1.9, .26]]; let r = null; for (const [k, y, R] of c === montado ? B.slice(0, 2) : B) { const p = [c.x + sin(c.a) * k, y, c.z + cos(c.a) * k]; if (m && c !== montado && len(sub(m, p)) < R + .1) return 0; if (!h.rp) continue; const v = sub(p, h.rp), t = dot(v, h.rd); if (t > 0 && t < 3.6 && len(sub(v, mul(h.rd, t))) < R && (r === null || t < r)) r = t; } return r;
    }
    function apontado(h) { if (JM.corrida.ativa) return null; if (montado) return abs(montado.v) < 1 && noAlvo(h, montado) !== null ? montado : null; let b = null, m = 9; for (const c of livres()) { const d = noAlvo(h, c); if (d !== null && d < m) { m = d; b = c; } } return b; }
    function pegar(h) { const c = JM.loco.viajando ? null : apontado(h); if (!c) return false; JM.pulso(h, .5, 40); c === montado ? descer() : montar(c); return true; }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: AMIGOS                                 */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const MODOS = ["casa", "monta", "espera", "volta"], r2 = v => Math.round(v * 100) / 100;
    const avisar = c => { if (JM.amigos.quantos) JM.amigos.enviar({ t: "cv", i: CAV.indexOf(c), m: MODOS.indexOf(c.modo), l: [r2(c.x), r2(c.z), r2(c.a), r2(c.v), r2(c.t), c.fase] }); };
    function doAmigo(id, m) {
        const c = CAV[m.i], modo = MODOS[m.m], l = m.l; if (!c || !modo || !Array.isArray(l) || l.length !== 6 || !l.every(Number.isFinite) || abs(l[0]) > 62 || abs(l[1]) > 62 || abs(l[3]) > 20) return; const eu = String(JM.amigos.eu), manda = String(id) < eu;
        if (c === montado) { if (modo !== "monta" || !manda) return; descer(false, true); JM.aviso(JM.amigos.nomeDe(id) + " montou primeiro."); } else if (c.meu && modo !== "monta" && !manda) return;   /* os dois ao mesmo tempo: vale o de menor número, nos dois aparelhos */
        c.meu = false; c.de = id; c.modo = modo; c.alvo = [l[0], l[1], volta1(l[2])]; c.v = l[3]; c.t = clamp(l[4], 0, 120); c.fase = clamp(l[5] | 0, 0, 3); if (modo === "casa") { chegou(c); c.alvo = null; }
    }
    /* o amigo saiu da sala: o cavalo dele volta por conta deste aparelho */
    function saiu(id) { for (const c of CAV) if (id === null || c.de === id) { if (c === montado || c.modo === "casa" || c.meu) continue; Object.assign(c, { meu: true, de: null, alvo: null }); if (c.modo === "monta") { c.modo = "espera"; c.t = ESPERA; } } }
    const base = id => CAV.some(c => c.modo === "monta" && c.de === id && !c.meu) ? SELA : 0;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: SOM, QUADRO A QUADRO E REGISTRO        */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function som(f, ate, d, tipo, g) { const a = JM.ia.som(); if (!a || a.state !== "running" || g < .004) return; const t = a.currentTime, o = a.createOscillator(), v = a.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(ate, t + d); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(v).connect(a.destination); o.start(t); o.stop(t + d + .02); }
    const relincho = () => { som(620, 300, .5, "triangle", .05); }, casco = (c, d) => som(150 + 30 * (c.pes % 2), 55, .07, "triangle", .16 / (1 + d * d * .05));
    function desenhar(c, dt, t) {
        const e = eu(), d = hypot(c.x - e[0], c.z - e[2]), some = d > 75; for (const it of c.itens) it.oculto = some; c.itens[9].oculto = some || c.modo !== "monta" && c.modo !== "corre"; c.itens[10].oculto = some || c.modo !== "corre"; if (some || JM.cenario !== "fora") return;
        const v = abs(c.v), larga = v < 2 ? 1.7 : v < 5.2 ? 2.7 : 4.6, amp = v < .05 ? 0 : min(.62, .2 + v * .055), galope = v > 5.2; c.passo += c.v * dt / larga; c.amp = (c.amp || 0) + (amp - (c.amp || 0)) * k1(9, dt);
        const pes = Math.floor(c.passo * 4); if (pes !== c.pes) { c.pes = pes; if (v > .4 && d < 14) casco(c, d); }
        const pulo = c.amp * (galope ? .09 : .035) * abs(sin(c.passo * 2 * PI)), M0 = trs([c.x, c === montado ? 0 : pulo, c.z], qMul(qAxis(Y, c.a), qAxis(X, galope && c !== montado ? .035 * sin(c.passo * 2 * PI) : 0)), [1, 1 + .008 * sin(t * 1.5 + c.casa), 1]); c.itens[0].M = c.itens[9].M = c.itens[10].M = M0;
        PERNAS.forEach(([x, z, f], i) => { const ph = (c.passo + (galope ? [.1, 0, .55, .45][i] : v > 2 ? [0, .5, .5, 0][i] : f)) * 2 * PI, a = -c.amp * sin(ph), jo = c.amp * 1.5 * max(0, cos(ph)), q = mm(M0, trs([x, 1.03, z], qAxis(X, a))); c.itens[1 + i].M = q; c.itens[5 + i].M = mm(q, trs([0, -.47, 0], qAxis(X, jo))); });
    }
    function animar(dt, t) {
        if (montado && (JM.cenario !== "fora" || noQuest !== !!JM.emVR)) descer(true); let envia = false; if (JM.amigos.quantos && (tEnvio -= dt) <= 0) { tEnvio = .1; envia = true; }
        const sobre = new Set(); if (JM.emVR && JM.cenario === "fora" && JM.maos) for (const h of JM.maos.values()) if (!h.ponto && !h.loc && !h.palma && !h.alca) { const c = apontado(h); if (c) sobre.add(c); }
        for (const c of CAV) {
            if (c.meu && c !== montado || !c.meu && !c.alvo && c.modo !== "casa") sozinho(c, dt);
            else if (c.alvo) { const p = c.modo === "monta" && JM.amigos.cabecaDe(c.de), k = k1(12, dt); if (p && hypot(p[0] - c.alvo[0], p[2] - c.alvo[1]) < 2.5) { c.x = p[0]; c.z = p[2]; } else { c.x += (c.alvo[0] - c.x) * k; c.z += (c.alvo[1] - c.z) * k; } c.a = volta1(c.a + volta1(c.alvo[2] - c.a) * k); }
            if (envia && c.meu) avisar(c); desenhar(c, dt, t); c.itens[0].hi = sobre.has(c) ? .1 : 0;
        }
        /* moldura de conforto: fecha com a velocidade, some parado */
        const q = montado && noQuest && JM.opcoes.conforto && JM.cabeca ? min(1, abs(montado.v) / 3) : 0; aperto += (q - aperto) * k1(q > aperto ? 6 : 3, dt); if (aperto > .03 && JM.emVR && JM.cabeca) { const r = 1.6 - .78 * aperto; JM.extras.push([anel, trs(JM.cabeca.p, JM.cabeca.q, [r * .7, r * .7, .7])]); }
    }
    JM.sela = 0;
    JM.cavalos = { get montado() { return montado; }, CAV, montar, descer, largar: () => descer(true, true), perto, pegar, naTela, noVR, gesto, mira, puxar, galope, doAmigo, saiu, base, SELA, ESPERA, get pronto() { return !!campo; } };
    JM.registrar("cavalos", 96, async function () {
        for (const c of CAV) { const u = JM.mesh(b => coxa(b, c.cores)), w = JM.mesh(b => canela(b, c.cores)), poe = m => JM.adicionar(m, null, { nome: "cavalo", cen: "fora" }); c.itens = [poe(JM.mesh(b => tronco(b, c.cores))), ...PERNAS.map(() => poe(u)), ...PERNAS.map(() => poe(w)), poe(JM.mesh(cavaleiro)), poe(JM.mesh(b => rival(b, CAV.indexOf(c))))]; }
        anel = JM.mesh(b => { b.mat(0x000000, 1); const n = 48; for (let i = 0; i < n; i++) { const p = (j, r) => [cos(j / n * 2 * PI) * r, sin(j / n * 2 * PI) * r, -1]; b.poly([p(i, 1), p(i, 9), p(i + 1, 9), p(i + 1, 1)].reverse(), Z); } });
        JM.ganchos.push(animar); mapear();
    });
})();
