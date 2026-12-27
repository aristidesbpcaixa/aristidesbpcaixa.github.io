/* =====================================================================
   salamagia — mod_41_fora.js
   A área externa: 120 m x 120 m, com o castelo no meio (planta aprovada em 26/12/2026).
   Medidas: metros, origem no centro do castelo; x para o leste, z para o sul (o norte da planta é -z).
   - O chão é um desenho só (pintar), esticado no terreno: grama, caminhos, pista e a sombra das árvores.
   - Tudo o que é parado vira uma malha por quadra de 15 m (SETOR). Só se desenham as quadras à vista (ver): é o que deixa leve no Quest.
   - Árvores, cercas e pedras entram em "perto" (quadriculado): barram a passagem sem pesar na conta.
   - Quem mora aqui: bichos dos acampamentos e baús (mod_44), cavalos (mod_43), coleta (mod_42) e o duelo de feitiços (mod_19). A corrida de cavalos é do mod_45.
   Mudou um lugar? Mudar em P (e em JM.lugares, no fim). A porta é por viagem (mod_18), não por vão aberto.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, T } = JM, { PI, sin, cos, min, max, abs, hypot, clamp, qAxis, qMul, trs, mm, X, Y, Z, Q0 } = M, MEIO = 60, SETOR = 15, N = 2 * MEIO / SETOR;
    let sd = 41; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, entre = (a, b) => a + (b - a) * rnd(), um = l => l[rnd() * l.length | 0];

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: PLANTA                                 */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const PORTA = [12.6, -1.35], P = { goblins: [-44, -44], lobos: [44, -44], esqueletos: [-44, 44], golem: [44, 44], fonte: [0, -24.5], duelo: [0, 25.7], mina: [1, -52], lago: [0, 51.5], bosque: [-49, 0], estabulo: [50, -1], curral: [48.5, 11.5] };
    /* curva fechada ou aberta que passa pelos pontos */
    function curva(l, fecha, k = 8) { const n = l.length, g = i => fecha ? l[(i + n) % n] : l[clamp(i, 0, n - 1)], o = []; for (let i = 0; i < (fecha ? n : n - 1); i++) for (let j = 0; j < k; j++) { const t = j / k, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; o.push([0, 1].map(e => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t))); } o.push(fecha ? o[0] : l[n - 1]); return o; }
    const PISTA = curva([[1, -36.1], [-6, -35.2], [-13, -31.5], [-24, -27.6], [-32, -20.5], [-36.2, -12], [-37, -5.5], [-35, 1], [-33, 6.3], [-35.2, 12], [-35.5, 16], [-33, 21.4], [-27, 27.3], [-17.3, 29.2], [-7, 35], [2.5, 36.3], [8.5, 35.3], [15.3, 31.5], [25, 27.5], [29.5, 22.2], [35.2, 12.5], [36, 8], [34, 1], [35.8, -5], [36.9, -11.3], [34, -19.2], [25, -26.7], [12, -33.3]], true);
    const VOLTA = curva([[-19, -13], [-13.5, -19], [0, -19.2], [13.5, -19], [19, -13], [19.2, 0], [19, 13], [13.5, 19], [0, 19.4], [-13.5, 19], [-19, 13], [-19.2, 0]], true);
    const CAMINHOS = [curva([[12.5, -1.35], [19, -1.3], [26, -.6], [32, .4]]), curva([[36, 3], [42, 1.6], [46, .6]]), curva([[1, -36], [.8, -42], [1.2, -48]]), curva([[0, 36], [0, 40], [0, 45]]), curva([[-35, -.5], [-41, .4], [-47, 2]]), curva([[-28, -25], [-33, -32], [-38.5, -38.5]]), curva([[28, -24.5], [33, -32], [38.5, -38.5]]), curva([[-29, 26], [-33, 32], [-38, 37]]), curva([[28.5, 26.5], [33, 32], [38, 38]])];
    const doTrecho = (x, z, l) => { let m = 1e9; for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, d] = l[i], u = c - a, v = d - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v || 1), 0, 1); m = min(m, hypot(x - a - u * t, z - b - v * t)); } return m; };
    /* lugares sem árvore: [x, z, raio] */
    const LIMPO = [[-44, -44, 13], [45, -44, 13], [-45, 45, 13], [44, 44, 13.5], [0, -24.5, 8], [0, 25.7, 6], [1, -50, 12], [0, 51, 0], [50, -1, 8.5], [48.5, 11.5, 8]], noLago = (x, z, f = 0) => ((x - P.lago[0]) / (13 + f)) ** 2 + ((z - P.lago[1]) / (5.6 + f)) ** 2 < 1;
    const vazio = (x, z, f) => !(abs(x) < 21 + f && abs(z) < 21 + f) && !LIMPO.some(([a, b, r]) => r && hypot(x - a, z - b) < r) && !noLago(x, z, 2.2) && doTrecho(x, z, PISTA) > 4.3 + f && CAMINHOS.every(c => doTrecho(x, z, c) > 1.9 + f) && !(x < -43 && abs(z) < 9);
    const ARVORES = [];
    {
        const poe = (x, z, r, borda) => { if (ARVORES.some(a => hypot(a.x - x, a.z - z) < (a.r + r) * (borda ? .62 : .95))) return; const roxa = x < -28 && z > 24; ARVORES.push({ x, z, r, t: roxa ? "roxa" : rnd() < (z < -30 ? .6 : .3) ? "pinho" : "copa", c: rnd(), g: rnd() * 6.28 }); };
        for (let i = 0; i < 900; i++) { const l = i % 4, u = entre(-59, 59), d = entre(54.6, 59), [x, z] = l === 0 ? [u, -d] : l === 1 ? [u, d] : l === 2 ? [-d, u] : [d, u]; if (abs(x - 1) < 9 && z < 0 && abs(x) < 50 || noLago(x, z, 1.4) || x > 40 && abs(z + 1) < 9.6) continue; poe(x, z, entre(1.5, 2.3), true); }
        for (let i = 0; i < 1500 && ARVORES.length < 430; i++) { const x = entre(-54, 54), z = entre(-54, 54), r = entre(1, 1.9); if (vazio(x, z, r * .5)) poe(x, z, r); }
        for (const [x, z] of [[-26, -14], [-28, -10], [-24, 24], [26, -16], [28, -12], [-25, 20], [27, 17], [-30, 2], [5.5, 30.5], [-27, 14]]) if (doTrecho(x, z, PISTA) > 5) poe(x, z, 1.4);
        for (let i = ARVORES.length - 1; i >= 0; i--) { const a = ARVORES[i]; if (a.x > 37 && a.x < 46 && a.z > -10 && a.z < 7) ARVORES.splice(i, 1); }   /* saída das baias livre para os cavalos */
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: O CHÃO PINTADO                         */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function pintar() {
        const S = 2048, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d"), e = S / (2 * MEIO), px = v => (v + MEIO) * e; g.fillStyle = "#587a38"; g.fillRect(0, 0, S, S);
        const mancha = (x, z, r, cor, a) => { const G = g.createRadialGradient(px(x), px(z), 0, px(x), px(z), r * e); G.addColorStop(0, cor + Math.round(a * 255).toString(16).padStart(2, "0")); G.addColorStop(1, cor + "00"); g.fillStyle = G; g.fillRect(px(x) - r * e, px(z) - r * e, 2 * r * e, 2 * r * e); };
        for (let i = 0; i < 420; i++) mancha(entre(-60, 60), entre(-60, 60), entre(2, 7), um(["#3f6229", "#6f9146", "#4a6e30", "#7d9a4c"]), entre(.12, .4));
        mancha(-44, -44, 17, "#8a6a3c", .85); mancha(-44, -44, 11, "#8a6a3c", .6); mancha(44, -44, 17, "#6d7276", .8); mancha(-44, 44, 19, "#4c4654", .9); mancha(-44, 44, 13, "#4c4654", .6); mancha(44, 44, 16, "#8b8072", .8); mancha(1, -50, 11, "#80786c", .75); mancha(50, -1, 9, "#8a7146", .7);
        const linha = (l, w, cor) => { g.strokeStyle = cor; g.lineWidth = w * e; g.lineCap = g.lineJoin = "round"; g.beginPath(); l.forEach(([x, z], i) => i ? g.lineTo(px(x), px(z)) : g.moveTo(px(x), px(z))); g.stroke(); };
        for (const l of [VOLTA, ...CAMINHOS]) { linha(l, 3.1, "#5e5232a0"); linha(l, 2.5, "#a8946a"); } linha(PISTA, 7, "#54452ac0"); linha(PISTA, 6.3, "#d9cfb4"); linha(PISTA, 6, "#9a7648"); g.globalAlpha = .3; for (const d of [-1.7, -.6, .6, 1.7]) { const l = PISTA.map((p, i) => { const q = PISTA[(i + 1) % PISTA.length], o = PISTA[(i - 1 + PISTA.length) % PISTA.length], a = q[0] - o[0], b = q[1] - o[1], n = hypot(a, b) || 1; return [p[0] - b / n * d, p[1] + a / n * d]; }); linha(l, .3, "#6c4f2c"); } g.globalAlpha = 1;
        /* largada */ for (let i = 0; i < 12; i++) for (let k = 0; k < 2; k++) { g.fillStyle = (i + k) % 2 ? "#1b1a18" : "#e8e2d0"; g.fillRect(px(32.8 + i * .5), px(-6.2 + k * .5), .5 * e + 1, .5 * e + 1); }
        /* terra batida, curral, margem do lago */ const disco = (x, z, r, cor) => { g.fillStyle = cor; g.beginPath(); g.arc(px(x), px(z), r * e, 0, 7); g.fill(); }; disco(44, 44, 10.8, "#8e8577"); disco(0, 25.7, 4.1, "#7a7684"); disco(0, -24.5, 4.3, "#8f887a"); disco(-43, -44, 3.4, "#5a4427"); g.fillStyle = "#9b7f4e"; g.fillRect(px(42.7), px(7), 11.8 * e, 9 * e); g.fillStyle = "#8a7448"; g.beginPath(); g.ellipse(px(0), px(51.5), 14.2 * e, 6.7 * e, 0, 0, 7); g.fill(); g.fillStyle = "#20352f"; g.beginPath(); g.ellipse(px(0), px(51.5), 13 * e, 5.6 * e, 0, 0, 7); g.fill();
        /* sombras: o sol vem do sudoeste, alto; elas caem para o nordeste */ g.fillStyle = "#1a2410"; g.globalAlpha = .38; for (const a of ARVORES) { g.beginPath(); g.ellipse(px(a.x + a.r * .55), px(a.z - a.r * .5), a.r * 1.05 * e, a.r * .85 * e, -.7, 0, 7); g.fill(); } g.beginPath(); g.moveTo(px(-12.5), px(-13.5)); g.lineTo(px(-8.5), px(-17.5)); g.lineTo(px(17), px(-17.5)); g.lineTo(px(17), px(9)); g.lineTo(px(12.5), px(13.5)); g.lineTo(px(12.5), px(-13.5)); g.closePath(); g.fill(); g.globalAlpha = 1; return c;
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: PEÇAS                                  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* desenha f dentro de uma escala */
    const esc = (b, p, q, s, f) => { const o = b.M; b.M = mm(o, trs(p, q, s)); f(b); b.M = o; };
    const MAD = b => b.mat(0x5a3a20, .7, 0, T.madeira), MADC = b => b.mat(0x8a6236, .7, 0, T.madeira), PED = b => b.mat(0x8a857c, .92, 0, T.pedra), FER = b => b.mat(0x2d2e30, .5, .8, T.ferro), OSSO = b => b.mat(0xd8d0b8, .8), BLOCO = b => b.mat(0x8c8478, .92, 0, T.parede);
    function arvore(b, a) {
        const { x, z, r, t, c, g } = a, h = r * (t === "pinho" ? 3.4 : 2.1); b.mat(t === "roxa" ? 0x3a3038 : 0x5a4028, .95, 0, T.pedra).cyl([x, 0, z], [x + r * .1, h * .62, z], r * .17, r * .1, 5, 0);
        if (t === "pinho") { const cor = c < .5 ? 0x2c5a34 : 0x376638; for (let i = 0; i < 3; i++) b.mat(cor, 1, 0, T.grama).cyl([x, h * (.22 + .24 * i), z], [x, h * (.58 + .24 * i), z], r * (.95 - .24 * i), r * .03, 7, 1); return; }
        const cores = t === "roxa" ? [0x54406a, 0x6a4a78, 0x463858] : c < .33 ? [0x4f7d30, 0x5f8d38, 0x426c2a] : c < .66 ? [0x3f7034, 0x4c8040, 0x34602c] : [0x7a8c34, 0x8a9a3e, 0x66782c];
        [[0, .95, 0, .8], [.52, .72, .16, .58], [-.42, .78, .36, .56], [-.08, .74, -.52, .58]].forEach(([dx, dy, dz, k], i) => { const u = cos(g) * dx - sin(g) * dz, v = sin(g) * dx + cos(g) * dz; esc(b, [x + u * r, h * dy, z + v * r], qAxis(Y, g + i), [k * r, k * r * .86, k * r], b => b.mat(cores[i % 3], 1, 0, T.grama).ball([0, 0, 0], 1, 7)); });
    }
    const rocha = (b, x, z, s, cor = 0x87827a, y = 0) => esc(b, [x, y + s * .28, z], qMul(qAxis(Y, rnd() * 6), qAxis(X, rnd() * .5)), [s, s * entre(.6, .9), s * entre(.75, 1.1)], b => b.mat(cor, .95, 0, T.pedra).ball([0, 0, 0], 1, 7));
    const cerca = (b, a, c, h = 1.1) => { const n = max(1, Math.round(hypot(c[0] - a[0], c[1] - a[1]) / 2)); MADC(b); for (let i = 0; i <= n; i++) { const x = a[0] + (c[0] - a[0]) * i / n, z = a[1] + (c[1] - a[1]) * i / n; b.cyl([x, 0, z], [x, h, z], .06, .05, 5, 2); } for (const y of [h * .45, h * .85]) b.cyl([a[0], y, a[1]], [c[0], y, c[1]], .035, .035, 4, 0); };
    const fogueira = (b, x, z) => { for (let i = 0; i < 9; i++) { const a = i * .7; rocha(b, x + cos(a) * .8, z + sin(a) * .8, .2, 0x6a655e); } MAD(b); for (let i = 0; i < 5; i++) { const a = i * 1.26; b.cyl([x + cos(a) * .55, .08, z + sin(a) * .55], [x - cos(a) * .1, .5, z - sin(a) * .1], .06, .05, 5); } b.mat(0xff8a28, .5, 0, T.chama, .9); for (const [dx, h, r] of [[0, .3, .28], [.2, .2, .2], [-.2, .18, .18], [.04, .62, .16], [-.04, .86, .09]]) b.ball([x + dx, h, z], r, 7); };

    /* castelo por fora: 24 m x 26 m, quatro torres, porta no leste */
    function castelo(b) {
        const w = 12, d = 13, h = 8.2; b.mat(0x9a9184, .92, 0, T.parede); for (const s of [-1, 1]) { b.poly([[s * w, 0, -d], [s * w, 0, d], [s * w, h, d], [s * w, h, -d]], [s, 0, 0]); b.poly([[-w, 0, s * d], [w, 0, s * d], [w, h, s * d], [-w, h, s * d]], [0, 0, s]); }
        b.mat(0x6f685e, .95, 0, T.pedra); for (const s of [-1, 1]) { b.box(s * w, .35, 0, .5, .7, 2 * d + .5, .06).box(0, .35, s * d, 2 * w + .5, .7, .5, .06).box(s * w, h - .1, 0, .7, .34, 2 * d + .7, .06).box(0, h - .1, s * d, 2 * w + .7, .34, .7, .06); }
        BLOCO(b); const am = (x, z, a) => { const o = [-.45, .45, 0]; b.at([x, h + .5, z], qAxis(Y, a), b => b.box(0, 0, 0, 1, 1, .55, .03)); }; for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) am(i * 1.9, s * d, 0); for (let i = -6; i <= 6; i++) for (const s of [-1, 1]) am(s * w, i * 1.85, PI / 2);
        b.mat(0x4a4458, .9, 0, T.pedra).poly([[-w, h - .3, -d], [w, h - .3, -d], [w, h - .3, d], [-w, h - .3, d]], Y);
        for (const i of [-1, 1]) for (const k of [-1, 1]) { const x = i * w, z = k * d; b.mat(0xa0978a, .92, 0, T.parede).cyl([x, 0, z], [x, 11, z], 2.75, 2.6, 18, 0); b.mat(0x6f685e, .95, 0, T.pedra).cyl([x, 0, z], [x, .8, z], 3.05, 2.85, 18, 2).cyl([x, 10.6, z], [x, 11.3, z], 2.65, 3.1, 18, 1); b.mat(0x4a3a72, .9, 0, T.veludo).cyl([x, 11.3, z], [x, 16.2, z], 3.3, .06, 18, 1); b.mat(0xc9a24a, .35, .8).cyl([x, 16, z], [x, 17.4, z], .05, .04, 6).ball([x, 16.5, z], .16, 8); b.mat(0x8a2238, 1, 0, T.veludo).poly([[x, 17.35, z], [x + 1.3, 17.05, z + .1], [x, 16.75, z]], Z).poly([[x, 17.35, z], [x + 1.3, 17.05, z + .1], [x, 16.75, z]], [0, 0, -1]); for (const a of [.4, 2.5, 4.4]) b.at([x + sin(a) * 2.62, 7.6, z + cos(a) * 2.62], qAxis(Y, a), b => b.mat(0xffc878, .5, 0, 0, .35).box(0, 0, .02, .34, 1.1, .06, .01)); }
        /* janelas altas com luz de vela */ for (const s of [-1, 1]) { for (const u of [-6.4, -2.2, 2.2, 6.4]) b.at([u, 5, s * d], qAxis(Y, s > 0 ? 0 : PI), janela); for (const u of [-7.6, -4.6, 3, 7]) b.at([s * w, 5, u], qAxis(Y, s * PI / 2), janela); }
        /* porta */ b.at([w, 0, PORTA[1]], qAxis(Y, PI / 2), b => { PED(b); for (const s of [-1, 1]) b.box(s * 1.45, 1.5, .1, .5, 3, .7, .04); for (let i = 0; i < 9; i++) { const a = PI * (i + .5) / 9; b.at([cos(a) * 1.45, 3 + sin(a) * 1.1, .1], qAxis(Z, Math.atan2(sin(a) * 1.1, cos(a) * 1.45)), b => b.box(0, 0, 0, .5, .56, .7, .04)); } portao(b, 2.4, 3, .28); b.mat(0x6f685e, .95, 0, T.pedra).box(0, .06, .8, 3.6, .12, 1.2, .03); });
        for (const s of [-1, 1]) b.at([w + .02, 5.4, PORTA[1] + s * 2.6], qAxis(Y, PI / 2), b => { FER(b).cyl([-.5, .02, .1], [.5, .02, .1], .025, .025, 6); b.mat(0x4a2a72, 1, 0, T.veludo).ext([[-.42, 0], [.42, 0], [.42, -2], [0, -2.5], [-.42, -2]], .03, .1); b.mat(0xd8b45c, .5, .3).at([0, -1, .125], Q0, b => b.ring([0, 0, 0], .2, .24, .012, 20)); });
    }
    const janela = b => { b.mat(0x6f685e, .95, 0, T.pedra).box(0, 0, .02, 1.05, 2.1, .16, .03); b.mat(0xe8a850, .6, 0, 0, .28).box(0, 0, .1, .66, 1.66, .04, .01); FER(b).box(0, 0, .13, .04, 1.66, .02, .004).box(0, .1, .13, .66, .04, .02, .004); };
    /* duas folhas de madeira com ferragens; w, h = vão */
    const portao = (b, w, h, z) => { for (const s of [-1, 1]) { const f = [[0, 0], [s * w / 2, 0], [s * w / 2, h], ...[1, 2, 3, 4].map(i => { const a = i * PI / 8; return [s * w / 2 * cos(a), h + sin(a) * .8]; })]; b.mat(0x5a3a20, .7, 0, T.madeira).ext(f, .12, z); FER(b); for (const y of [.5, 1.5, 2.5]) b.box(s * w / 4, y, z + .07, w / 2 - .1, .1, .03, .006); b.at([s * .22, 1.25, z + .1], Q0, b => b.ring([0, 0, 0], .08, .11, .025, 14)); } };
    JM.portao = portao;

    /* acampamentos */
    function goblins(b) {
        const [x, z] = P.goblins; MAD(b); for (let i = 0; i < 46; i++) { const a = i / 46 * 2 * PI; if (abs(a - .72) < .3) continue; const px = x + cos(a) * 11, pz = z + sin(a) * 11, h = 1.9 + .3 * rnd(); b.cyl([px, 0, pz], [px, h, pz], .17, .15, 6, 0).cyl([px, h, pz], [px, h + .35, pz], .15, .01, 6, 0); }
        for (const [a, c, s] of [[-47.2, -51, 1], [-49.4, -47, 1.05], [-51, -41.8, 1.1]]) { b.mat(0x8a4a30, 1, 0, T.veludo).cyl([a, 0, c], [a, 2.7 * s, c], 2.1 * s, .12, 8, 0); MADC(b); for (let i = 0; i < 4; i++) { const g = i * PI / 2 + .4; b.cyl([a, 2.55 * s, c], [a + cos(g) * .5, 3.1 * s, c + sin(g) * .5], .035, .03, 5); } b.at([a, 0, c], qAxis(Y, Math.atan2(-43 - a, -44 - c)), b => b.mat(0x120c08, 1).poly([[-.6, 0, 1.92 * s], [.6, 0, 1.92 * s], [0, 1.7 * s, .85 * s]], [0, .5, 1])); }
        fogueira(b, -43, -44);  MADC(b); for (const [a, c] of [[-41, -46.6], [-45.6, -41.6]]) b.at([a, .22, c], qAxis(Y, a), b => b.cyl([-.8, 0, 0], [.8, 0, 0], .22, .22, 8)); for (const s of [-1, 1]) { const a = .72 + s * .33, px = x + cos(a) * 11, pz = z + sin(a) * 11; MAD(b).cyl([px, 0, pz], [px, 3.4, pz], .2, .16, 7); OSSO(b).ball([px, 3.55, pz], .2, 8); }
    }
    function lobos(b) {
        for (let i = 0; i < 17; i++) { const a = i / 17 * 2 * PI; if (abs(a - 2.36) < .42) continue; rocha(b, 45 + cos(a) * 11.4, -44 + sin(a) * 11.4, entre(1, 1.9)); } esc(b, [49.5, .4, -50.5], Q0, [5.2, 3.8, 3.6], b => b.mat(0x716d68, .95, 0, T.pedra).ball([0, 0, 0], 1, 12)); for (const [a, c, s] of [[45, -51.5, 2], [54, -49, 2.2], [47, -52.5, 2.4]]) rocha(b, a, c, s, 0x716d68);
        b.at([48.6, 0, -47.1], qAxis(Y, -.25), b => { b.mat(0x060506, 1); const f = []; for (let i = 0; i <= 12; i++) f.push([cos(PI * i / 12) * 1.9, sin(PI * i / 12) * 2.1, .3]); b.poly(f, Z); }); OSSO(b); for (const [a, c] of [[46, -44.5], [42.8, -47], [47.4, -42.2]]) b.at([a, .05, c], qAxis(Y, a * 3), b => b.cyl([-.25, 0, 0], [.25, 0, 0], .03, .03, 5).ball([-.27, 0, .02], .05, 6).ball([.27, 0, .02], .05, 6)); 
    }
    function esqueletos(b) {
        FER(b); const f = (a, c) => { const n = Math.round(hypot(c[0] - a[0], c[1] - a[1]) / .5); for (let i = 0; i <= n; i++) { const x = a[0] + (c[0] - a[0]) * i / n, z = a[1] + (c[1] - a[1]) * i / n; b.cyl([x, 0, z], [x, 1.5, z], .022, .022, 4, 0).cyl([x, 1.5, z], [x, 1.66, z], .04, .004, 4, 0); } for (const y of [.25, 1.35]) b.cyl([a[0], y, a[1]], [c[0], y, c[1]], .025, .025, 4, 0); }; f([-54, 34], [-37.4, 34]); f([-34, 37.4], [-34, 54]); f([-54, 34], [-54, 54]); f([-54, 54], [-34, 54]);
        for (const x of [-50, -45.8, -41.6]) for (const z of [39.2, 43.8, 48.4]) { if (x < -49 && z > 48 || x > -42 && z < 40) continue; const q = qMul(qAxis(Y, entre(-.08, .08)), qAxis(Z, entre(-.09, .09))); b.mat(0x3a2e24, 1, 0, T.pedra); esc(b, [x, 0, z + 1.1], Q0, [.62, .22, 1.1], b => b.ball([0, 0, 0], 1, 8)); b.at([x, 0, z], q, b => { b.mat(0x8f8b92, .95, 0, T.pedra).box(0, .5, 0, .85, 1, .18, .02).cyl([0, 1, -.09], [0, 1, .09], .425, .425, 14); b.mat(0x55525a, 1).box(0, .92, .095, .06, .4, .01, .002).box(0, .98, .095, .24, .06, .01, .002); }); }
        b.at([-46.2, 0, 52], qAxis(Y, PI), b => { b.mat(0x77737c, .92, 0, T.parede).box(0, 1.4, 0, 5.2, 2.8, 2.8, .04); b.mat(0x5c5862, .95, 0, T.pedra).box(0, .15, .2, 5.8, .3, 3.6, .04).box(0, 2.95, 0, 5.8, .3, 3.3, .04); b.poly([[-2.8, 3.1, 1.6], [2.8, 3.1, 1.6], [0, 4.4, 1.6]], Z); b.poly([[-2.8, 3.1, 1.6], [0, 4.4, 1.6], [0, 4.4, -1.6], [-2.8, 3.1, -1.6]], [-.42, .9, 0]); b.poly([[2.8, 3.1, 1.6], [0, 4.4, 1.6], [0, 4.4, -1.6], [2.8, 3.1, -1.6]], [.42, .9, 0]); for (const s of [-1, 1]) b.cyl([s * 1.9, .3, 1.55], [s * 1.9, 2.8, 1.55], .2, .17, 10); b.mat(0x0a090c, 1).box(0, 1.2, 1.41, 1.3, 2.1, .04, .01); b.mat(0x8a5ac8, .5, 0, 0, .3).at([0, 3.5, 1.63], Q0, b => b.ring([0, 0, 0], .26, .32, .02, 20)); }); 
    }
    function golem(b) {
        const [x, z] = P.golem; for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI + .3; b.at([x + cos(a) * 9.2, 0, z + sin(a) * 9.2], qMul(qAxis(Y, -a), qAxis(Z, entre(-.12, .12))), b => b.mat(0x968e82, .95, 0, T.pedra).box(0, 1.5 * (.7 + .4 * rnd()), 0, .7, 3, 1.5, .08)); } b.mat(0x58b6ff, .5, 0, 0, .3).at([x, .02, z], qAxis(X, -PI / 2), b => b.ring([0, 0, 0], 4.3, 4.42, .02, 56)); 
    }
    /* coleta e passeio */
    function mina(b) {
        for (const [x, z, s] of [[-13, -56.5, 3.4], [-8, -56, 4.4], [-3.5, -57.5, 5.6], [5.5, -57.5, 5.4], [10, -56, 4.2], [14.5, -57, 3.2], [1, -59, 6.6], [-6, -53.6, 2], [7.6, -53.4, 2.1]]) rocha(b, x, z, s, 0x7a756e); b.mat(0x050405, 1).box(1, 1.3, -53.2, 2.5, 2.6, .2, .01); MAD(b); for (const s of [-1, 1]) b.box(1 + s * 1.4, 1.45, -52.9, .3, 2.9, .4, .03); b.box(1, 2.95, -52.9, 3.4, .32, .46, .03); FER(b); for (const s of [-.4, .4]) b.box(1 + s, .06, -50.2, .07, .08, 5.4, .01); MAD(b); for (let i = 0; i < 8; i++) b.box(1, .03, -52.6 + i * .7, 1.2, .06, .18, .01); b.at([1, 0, -49], Q0, b => { MADC(b).box(0, .55, 0, 1, .55, 1.4, .03); FER(b); for (const i of [-1, 1]) for (const k of [-1, 1]) b.cyl([i * .36, .2, k * .45], [i * .46, .2, k * .45], .18, .18, 10); for (let i = 0; i < 6; i++) rocha(b, entre(-.3, .3), entre(-.5, .5), .2, 0x6a655e, .78); });
    }
    function lago(b) {
        const n = 40, m = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; m.push([cos(a) * 13, .03, P.lago[1] + sin(a) * 5.6]); } b.mat(0x1c4450, .12, .1, T.agua, .004).poly(m, Y); for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI + rnd() * .1; if (abs(a - 4.712) < .2) continue; rocha(b, cos(a) * 13.6, P.lago[1] + sin(a) * 6.1, entre(.25, .55)); }
        MADC(b); for (let i = 0; i < 16; i++) b.box(0, .34, 44.8 + i * .31, 1.7, .06, .27, .008); MAD(b); for (const s of [-1, 1]) { for (const z of [45, 47.3, 49.6]) b.cyl([s * .8, 0, z], [s * .8, z > 49 ? .9 : .42, z], .08, .08, 6); b.box(s * .72, .27, 47.2, .09, .08, 5, .01); } for (let i = 0; i < 22; i++) { const s = rnd() < .5 ? -1 : 1, x = s * entre(9, 12.6), z = P.lago[1] + entre(-3.4, 3.4); if (!noLago(x, z, .3)) continue; b.mat(0x5a7a34, 1).cyl([x, 0, z], [x + .06, entre(.8, 1.4), z], .018, .01, 4, 0); if (i % 3 === 0) b.mat(0x6a4426, .9).cyl([x + .05, 1, z], [x + .06, 1.25, z], .035, .035, 6); }
    }
    const fonte = b => b.at([P.fonte[0], 0, P.fonte[1]], Q0, b => { PED(b).lathe([0, 0, 0], Y, [[0, 3.1], [.14, 3.1]], 32); b.at([0, .34, 0], qAxis(X, PI / 2), b => { PED(b).ring([0, 0, 0], 2.5, 2.85, .56, 32); }); b.mat(0x2c6070, .12, .1, T.agua, .004).cyl([0, .46, 0], [0, .48, 0], 2.52, 2.52, 32, 2); PED(b).lathe([0, .1, 0], Y, [[0, .5], [.3, .34], [1.1, .24], [1.3, 1.1], [1.42, 1.15], [1.45, .3], [2, .2], [2.2, .55], [2.28, .58], [2.3, .1], [2.7, .05]], 20); b.mat(0x3c7484, .12, .1, T.agua, .004).cyl([0, 1.5, 0], [0, 1.52, 0], 1.04, 1.04, 20, 2); b.mat(0xbfe4f0, .2, 0, T.vidro, .12); for (let i = 0; i < 8; i++) { const a = i * PI / 4, k = [0, .25, .5, .75, 1].map(t => [cos(a) * (1.1 + .75 * t), 1.52 + .3 * t - 1.35 * t * t, sin(a) * (1.1 + .75 * t)]); b.tube(k, .025, 5); } });
    function jardim(b) {
        const sebe = (x, z, w, d) => b.mat(0x3f6a2c, 1, 0, T.grama).box(x, .45, z, w, .9, d, .12); for (const s of [-1, 1]) { sebe(s * 9, -23.6, 7, .9); for (const z of [-10.5, 12.5]) sebe(s * 23.4, z, .9, 6); for (let i = 0; i < 13; i++) { const x = s * 9 - 3.2 + i * .53, z = -22.2 + .25 * (i % 2); b.mat(0x4a7a34, 1).cyl([x, 0, z], [x, .3, z], .015, .012, 4, 0); b.mat(um([0xd85a78, 0xe8b440, 0xf0ece0, 0x9a6ad0]), .8).ball([x, .34, z], .08, 6); } }
        for (const [x, z, g] of [[4.6, -24.5, -PI / 2], [-4.6, -24.5, PI / 2], [16.4, 3.4, 0], [16.4, -6.1, PI]]) b.at([x, 0, z], qAxis(Y, g), b => { MADC(b).box(0, .45, 0, 1.7, .07, .45, .012).box(0, .82, -.2, 1.7, .3, .05, .012); FER(b); for (const s of [-1, 1]) b.box(s * .7, .22, 0, .07, .44, .42, .01).box(s * .7, .66, -.2, .06, .5, .05, .008); });
        for (const [x, z] of [[14.6, -4.4], [14.6, 1.7], [30, -3.6], [30, 3], [-3.4, 21.4], [3.4, 21.4], [-3.4, 39.6], [3.4, 39.6], [-2.6, -40], [4.2, -40]]) { FER(b).cyl([x, 0, z], [x, 2.4, z], .06, .045, 7).box(x, .08, z, .3, .16, .3, .02).box(x, 2.92, z, .4, .05, .4, .01); for (const i of [-1, 1]) for (const k of [-1, 1]) b.cyl([x + i * .14, 2.42, z + k * .14], [x + i * .14, 2.9, z + k * .14], .015, .015, 4, 0); b.mat(0xffc878, .5, 0, 0, .55).box(x, 2.65, z, .2, .34, .2, .02); }
    }
    function estabulo(b) {
        b.at([P.estabulo[0], 0, P.estabulo[1]], qAxis(Y, -PI / 2), b => {   /* a frente (+z daqui) olha para a pista, a oeste */
            const w = 6.4, d = 4.3; b.mat(0x7a5232, .8, 0, T.madeira).box(0, 1.7, -d, 2 * w, 3.4, .16, .02); for (const s of [-1, 1]) { b.box(s * w, 1.7, 0, .16, 3.4, 2 * d, .02); b.poly([[s * (w + .08), 3.4, -d], [s * (w + .08), 3.4, d], [s * (w + .08), 5.4, 0]], [s, 0, 0]); } MAD(b); for (let i = 0; i <= 4; i++) { const x = -w + i * w / 2; b.box(x, 1.7, d, .26, 3.4, .26, .02); if (i === 3) b.box(x + w / 4, .75, d, w / 2 - .3, .1, .08, .01).box(x + w / 4, 1.15, d, w / 2 - .3, .1, .08, .01).box(x + w / 4, .35, d, w / 2 - .3, .1, .08, .01); if (i && i < 4) b.box(x, .9, 0, .1, 1.8, 2 * d - .4, .01); } b.box(0, 3.3, d, 2 * w + .3, .26, .3, .02);
            for (const s of [-1, 1]) b.mat(0x5a2a1c, .9, 0, T.madeira).poly([[-w - .6, 3.05, s * (d + .75)], [w + .6, 3.05, s * (d + .75)], [w + .6, 5.5, 0], [-w - .6, 5.5, 0]], [0, .88, s * .47]).poly([[-w - .6, 3, s * (d + .75)], [w + .6, 3, s * (d + .75)], [w + .6, 5.44, 0], [-w - .6, 5.44, 0]], [0, -.88, -s * .47]); b.mat(0xc8a850, 1, 0, T.papel).box(-4.8, .4, -2.6, 1.6, .8, 1, .05).box(-4.8, 1.1, -2.7, 1.3, .6, .9, .05).box(4.6, .4, -2.8, 1.5, .8, 1, .05);
        });
        cerca(b, [42.7, 7], [54.5, 7]); cerca(b, [54.5, 7], [54.5, 16]); cerca(b, [54.5, 16], [42.7, 16]); cerca(b, [42.7, 16], [42.7, 12.6]); cerca(b, [42.7, 10.4], [42.7, 7]); MADC(b).box(52.8, .4, 8.4, 2, .5, .7, .03); b.mat(0x3a7084, .12, .1, T.agua, .02).box(52.8, .62, 8.4, 1.8, .02, .54, .002);
        /* pórtico da largada */ MAD(b); for (const x of [32.2, 39.3]) b.box(x, 2, -5.7, .26, 4, .26, .02); b.box(35.75, 3.9, -5.7, 7.4, .3, .3, .02); for (let i = 0; i < 9; i++) b.mat([0x8a2238, 0xd8b45c, 0x2f5a94][i % 3], 1, 0, T.veludo).poly([[32.7 + i * .72, 3.75, -5.7], [33.2 + i * .72, 3.75, -5.7], [32.95 + i * .72, 3.2, -5.7]], Z).poly([[32.7 + i * .72, 3.75, -5.7], [33.2 + i * .72, 3.75, -5.7], [32.95 + i * .72, 3.2, -5.7]], [0, 0, -1]);
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: ONDE NÃO SE PISA                       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const F = .25, quad = (x, z, r) => [x - r - F, z - r - F, x + r + F, z + r + F], ret = (a, b, c, d) => [a - F, b - F, c + F, d + F];
    const GRANDES = [ret(-12.3, -13.3, 12.3, 13.3), ...[-1, 1].flatMap(i => [-1, 1].map(k => quad(i * 12, k * 13, 2.7))), quad(0, -24.5, 2.6), ret(-13.4, 49.6, -.85, 57.2), ret(.85, 46.4, 13.4, 57.2), ret(-13.4, 46.4, -.85, 50), ret(-.9, 49.7, .9, 57.2), ret(-16, -60, 16, -52.9), ret(-49, 50.4, -43.4, 53.6), ret(45, -54.5, 54.5, -47.4), ret(54.2, -7.6, 54.6, 5.6), ret(45.6, -7.6, 54.4, -7.3), ret(45.6, 5.3, 54.4, 5.6), ...[-7.4, -4.2, -1, 2.2, 5.4].map(z => ret(45.55, z - .15, 45.85, z + .15)), ...[-4.2, -1, 2.2].map(z => ret(45.9, z - .05, 54.1, z + .05)), ret(45.6, 2.2, 45.8, 5.4), ret(51.8, -6.8, 53.4, -5)];
    const grade = new Map(), chave = (x, z) => (Math.floor(x / 6) + 50) * 100 + Math.floor(z / 6) + 50, guarda = r => { const k = chave((r[0] + r[2]) / 2, (r[1] + r[3]) / 2); if (!grade.has(k)) grade.set(k, []); grade.get(k).push(r); };
    for (const a of ARVORES) guarda(quad(a.x, a.z, a.r * .16)); const muro = (a, b, k) => { const n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / .8); for (let i = 0; i <= n; i++) guarda(quad(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, k || .3)); };
    for (let i = 0; i < 90; i++) { const a = i / 90 * 2 * PI; if (abs(a - .72) > .27) guarda(quad(-44 + cos(a) * 11, -44 + sin(a) * 11, .3)); if (abs(a - 2.36) > .38) guarda(quad(45 + cos(a) * 11.4, -44 + sin(a) * 11.4, .5)); }
    muro([-54, 34], [-37.4, 34]); muro([-34, 37.4], [-34, 54]); muro([42.7, 7], [54.5, 7]); muro([42.7, 16], [54.5, 16]); muro([42.7, 16], [42.7, 12.6]); muro([42.7, 10.4], [42.7, 7]); for (const s of [-1, 1]) { muro([s * 9 - 3.5, -23.6], [s * 9 + 3.5, -23.6], .4); for (const z of [-10.5, 12.5]) muro([s * 23.4, z - 3], [s * 23.4, z + 3], .4); }
    for (const [x, z, r] of [[-47.2, -51, 1.7], [-49.4, -47, 1.8], [-51, -41.8, 1.9], [-43, -44, .9], [-50.6, -51, .5], [51.2, -44, .5], [-51.4, 52, .5], [50.4, 50.6, .5], [1, -49, .8]]) guarda(quad(x, z, r)); guarda(quad(...JM.BLOCO_FORA, .21)); guarda(quad(...JM.BLOCO_LARGADA, .21)); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI + .3; guarda(quad(44 + cos(a) * 9.2, 44 + sin(a) * 9.2, .6)); } for (const x of [-50, -45.8, -41.6]) for (const z of [39.2, 43.8, 48.4]) guarda(quad(x, z, .35));
    const S = JM.castelo.SALAS.fora; S.perto = (x, z) => { const l = []; for (let i = -1; i < 2; i++) for (let k = -1; k < 2; k++) { const g = grade.get(chave(x + i * 6, z + k * 6)); if (g) l.push(...g); } return l; };
    S.cheio = (x, z) => abs(x) < 12.2 && abs(z) < 13.2 || abs(x) > 60 || abs(z) > 60 || hypot(abs(x) - 12, abs(z) - 13) < 2.8;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: A SALA, OS LUGARES E O DESENHO         */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    JM.salas.fora = { nome: "Área externa", quadro: false, chega: [16, PORTA[1], -PI / 2], pit: 0, prof: [15.4, 0, 2.6, PI / 2], chao: GRANDES, montar() { },
        luzes: [{ p: [-43, 1.2, -44], c: [7, 2.9, .8], fl: 1 }, { p: [14, 2.6, -4.4], c: [2.2, 1.4, .6] }, { p: [14, 2.6, 1.7], c: [2.2, 1.4, .6] }],
        /* luz do dia: fim de tarde, sol do sudoeste. sol = direção; cor; amb = claridade geral; nevoa = [r, g, b, densidade] */
        dia: { sol: M.norm([-.5, .72, .48]), cor: [1.5, 1.22, .86], amb: [.3, .34, .4], nevoa: [.5, .5, .46, .0052] },
        sobre: "o terreno em volta do castelo, no fim da tarde, com 120 m de lado: jardim com fonte, círculo de duelo (onde se luta com feitiços desenhados no ar, contra você ou um amigo), uma pista de cavalos que dá a volta no castelo, estábulo com três cavalos, lago com píer, mina, bosque de cogumelos e, nos quatro cantos, os acampamentos dos goblins, dos lobos, dos esqueletos e do golem de pedra. Dá para colher cogumelos e ervas, minerar, pescar e montar nos cavalos do estábulo (quem desce tem 10 segundos para montar de novo; depois o cavalo volta sozinho). Quem entra num acampamento com a arma na mão luta com os bichos e depois com o chefe, e ganha o que está no baú; com a arma guardada eles não atacam. Na pista há corrida de cavalos de duas voltas, contra dois cavaleiros ou contra amigos, com cenouras que dão impulso e poças de lama que atrasam",
        livre: "O terreno vai de x=-58 a 58 e de z=-58 a 58; o castelo ocupa de x=-12 a 12 e de z=-13 a 13. Boa área livre para mods: em volta de (22, 0, 22), com raio de 3 m." };
    const L = (nome, x, z, rumo, pit) => ({ nome, sala: "fora", lugar: [x, z, rumo], pit: pit || 0 });
    Object.assign(JM.lugares, { portao: L("Portão do castelo", 17, PORTA[1], -PI / 2), fonte: L("Fonte", 0, -30, PI), duelo: L("Círculo de duelo", 0, 30.6, 0), mina: L("Mina", 1, -44.4, 0), bosque: L("Bosque", -42.8, .8, PI / 2), lago: L("Lago", 0, 43.4, PI), estabulo: L("Estábulo", 41.8, -2.6, -PI / 2), corrida: L("Largada", 31.1, -2.6, 0), goblins: L("Goblins", -33.4, -33.6, PI / 4), lobos: L("Lobos", 34, -33.8, -PI / 4), esqueletos: L("Esqueletos", -32.6, 32.6, PI * .75), golem: L("Golem de pedra", 33.6, 33.6, -PI * .75) });
    JM.lugares.duelo.aba = "arena"; const setores = [];
    /* esconde as quadras fora da vista: a conta usa a cabeça (ou a câmera) e uma folga para os dois olhos */
    function ver() {
        const aqui = JM.cenario === "fora"; if (!aqui) return; const vr = JM.emVR && JM.cabeca, v = vr ? { p: JM.cabeca.p, q: JM.cabeca.q } : JM.vista || { p: JM.cam.p, q: Q0 }, f = M.qRot(v.q, [0, 0, -1]), ab = vr ? 1.05 : .5 * JM.opcoes.fov * PI / 180 * 1.28 * max(1, innerWidth / innerHeight * .8) + .12;
        for (const s of setores) { const dx = s.x - v.p[0], dy = s.y - v.p[1], dz = s.z - v.p[2], d = hypot(dx, dy, dz); s.it.oculto = d > s.r && Math.acos(clamp((dx * f[0] + dy * f[1] + dz * f[2]) / d, -1, 1)) > ab + Math.asin(min(1, s.r / d)); }
    }
    function animar(dt, t) {
        if (JM.cenario !== "fora") return; ver();
    }
    JM.fora = { P, PISTA, ARVORES, setores, get chao() { return GRANDES; } };
    JM.registrar("fora", 87, async function () {
        const respiro = () => new Promise(ok => setTimeout(ok, 0)), tex = JM.canvasTex(pintar()), m = MEIO, E = 140;
        /* terreno em 8 x 8 pedaços e uma saia de grama até o horizonte */
        JM.adicionar(JM.mesh(b => { b.mat(0xffffff, 1, 0, T.terreno); for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) { const p = (a, c) => [-m + a * 2 * m / 8, 0, -m + c * 2 * m / 8]; b.poly([p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1)], Y, [[i / 8, k / 8], [(i + 1) / 8, k / 8], [(i + 1) / 8, (k + 1) / 8], [i / 8, (k + 1) / 8]]); } }), null, { nome: "terreno", cen: "fora", tex });
        JM.adicionar(JM.mesh(b => { b.mat(0x3c5a28, 1, 0, T.grama); for (const [a, c, d, e] of [[-E, -E, E, -m], [-E, m, E, E], [-E, -m, -m, m], [m, -m, E, m]]) b.poly([[a, -.02, c], [d, -.02, c], [d, -.02, e], [a, -.02, e]], Y); /* mata ao longe, em duas camadas */ for (const [R, h, cor] of [[74, 9, 0x35552c], [96, 15, 0x4a6440]]) { const n = 150; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, c = (i + 1) / n * 2 * PI, y = j => h * (.72 + .3 * abs(sin(j * 1.7)) + .16 * sin(j * .37)), u = [cos(a) * R, sin(a) * R], v = [cos(c) * R, sin(c) * R]; b.mat(cor, 1, 0, T.grama).poly([[u[0], -.1, u[1]], [v[0], -.1, v[1]], [v[0], y((i + 1) % n), v[1]], [u[0], y(i), u[1]]], [-cos(a), .3, -sin(a)]); } } }), null, { nome: "horizonte", cen: "fora" });
        JM.adicionar(JM.mesh(b => { const n = 20, k = 9, R = 150; b.mat(0xffffff, 1, 0, T.ceu); for (let i = 0; i < k; i++) for (let j = 0; j < n; j++) { const f = (a, c) => { const u = -.12 + (PI / 2 + .12) * a / k, v = c / n * 2 * PI; return [cos(u) * cos(v) * R, sin(u) * R, cos(u) * sin(v) * R]; }, l = [f(i, j), f(i, j + 1), f(i + 1, j + 1), f(i + 1, j)]; b.poly(i === k - 1 ? l.slice(0, 3) : l, M.mul(M.norm(l[0]), -1)); } }), null, { nome: "ceu", cen: "fora" });
        /* cada quadra junta as árvores e as obras dela numa malha só */
        const poe = (x, y, z, r, f, nome) => { const it = JM.adicionar(JM.mesh(f), null, { nome: nome || "quadra", cen: "fora" }); setores.push({ x, y, z, r, it }); };
        for (let i = 0; i < N; i++) { for (let k = 0; k < N; k++) { const x0 = -m + i * SETOR, z0 = -m + k * SETOR, l = ARVORES.filter(a => a.x >= x0 && a.x < x0 + SETOR && a.z >= z0 && a.z < z0 + SETOR); if (l.length) poe(x0 + SETOR / 2, 3, z0 + SETOR / 2, 13.5, b => l.forEach(a => arvore(b, a))); } await respiro(); }
        poe(0, 7, 0, 22, castelo, "castelo fora"); for (const [n, f, r] of [["goblins", goblins, 14], ["lobos", lobos, 15], ["esqueletos", esqueletos, 16], ["golem", golem, 12], ["mina", mina, 17], ["lago", lago, 15], ["fonte", fonte, 4]]) { poe(P[n][0], 1.5, P[n][1], r, f, n); await respiro(); } poe(0, 1, 0, 60, jardim, "jardim"); poe(45, 2, 3, 18, estabulo, "estábulo");
        /* a porta, por dentro do salão */ JM.adicionar(JM.mesh(b => b.at([10, 0, PORTA[1]], qAxis(Y, -PI / 2), b => { b.mat(0x77746f, .9, 0, T.pedra); for (const s of [-1, 1]) b.box(s * 1.08, 1.05, .12, .3, 2.1, .3, .03); for (let i = 0; i < 9; i++) { const a = PI * (i + .5) / 9; b.at([cos(a) * 1.08, 2.1 + sin(a) * .8, .12], qAxis(Z, Math.atan2(sin(a) * .8, cos(a) * 1.08)), b => b.box(0, 0, 0, .3, .42, .3, .03)); } b.at([0, 0, 0], Q0, b => { const o = b.M; b.M = mm(o, trs([0, 0, 0], Q0, [.76, .7, 1])); portao(b, 2.4, 3, .12); b.M = o; }); })), null, { nome: "porta", cen: "salao" });
        JM.ganchos.push(animar);
    });
})();
