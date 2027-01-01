/* =====================================================================
   salamagia — mod_44_acampamentos.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Os quatro acampamentos da área externa (mod_41): goblins, lobos, esqueletos e o golem de pedra. Cada um tem bichos comuns, um chefe e um baú.
   - Começa quando a pessoa entra com a arma na mão (mod_35), ou no botão "Lutar". De arma guardada, eles só olham: dá para passear em paz.
   - Vencidos os comuns, o chefe aparece; vencido o chefe, o baú abre (minério, plantas e, às vezes, arma mágica). Os bichos voltam depois de VOLTA segundos, com a pessoa longe.
   - Quem cai volta ao caminho do acampamento, com a vida cheia. Ninguém perde nada.
   - No máximo ATACAM bichos golpeiam ao mesmo tempo: os outros rodeiam.
   - Amigos: quem acordou o acampamento manda nos bichos ("ac" / "e", 10 vezes por segundo); cada aparelho decide se o próprio jogador foi atingido. Se quem manda some por 4 s, outro assume.
     Mensagens "ac": "e" estado · "h" acerto · "p" pedra ou magia · "s" tiro de um jogador (só para ver) · "fim".
   JM.campo tem as mesmas portas que JM.batalha para as armas (atirar, cortar, lamina, apontado, solido, caido, pausado): o mod_35 escolhe uma ou outra pelo cenário.
   Bicho novo: linha em SERES e desenho em PARTES. Vitórias: opção "campos" { goblins: 2, … }.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl || !JM.fora || !JM.armas) return;
    const { M, T } = JM, { PI, sin, cos, min, max, abs, hypot, add, sub, mul, dot, len, norm, mix3, clamp, cross, qAxis, qMul, qRot, qFromTo, trs, mm, X, Y, Z, Q0 } = M, gid = i => document.getElementById(i), A = JM.armas, S = JM.castelo.SALAS.fora;
    const entre = (a, b) => a + Math.random() * (b - a), inteiro = (a, b) => Math.floor(entre(a, b + 1)), suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: AJUSTE FINO                            */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* v = vida; anda = m/s; alc = alcance do golpe; T = duração do golpe e bate = instante em que acerta (antes disso dá para sair ou defender); raio e alto = tamanho; longe = ataque à distância */
    const VIDA = 100, VOLTA = 240, ATACAM = 2, LONGE = 19, SERES = {
        goblin: { v: 46, anda: 2.4, alc: 1.65, T: 1.1, bate: .6, dano: 10, raio: .3, alto: 1.25, longe: { cor: 0x9a9184, v: 8.5, dano: 8, raio: .08, cada: [3.5, 6] } },
        lobo: { v: 44, anda: 3.8, alc: 2, T: 1, bate: .55, dano: 11, raio: .36, alto: 1.15, salta: 5 },
        esqueleto: { v: 54, anda: 1.8, alc: 1.75, T: 1.35, bate: .78, dano: 14, raio: .28, alto: 1.75, levanta: true },
        golem: { v: 760, anda: 1.15, alc: 3, T: 2.2, bate: 1.25, dano: 26, raio: .95, alto: 3.5, onda: 3.5, longe: { cor: 0x8b857b, v: 9, dano: 18, raio: .24, cada: [4, 6] } }
    };
    const CHEFES = { goblin: { v: 250, dano: 18, alc: 2, anda: 1.9, s: 1.55 }, lobo: { v: 230, dano: 17, alc: 2.5, anda: 3.9, s: 1.45 }, esqueleto: { v: 340, dano: 22, alc: 2.2, anda: 1.5, s: 1.3, levanta: false, longe: { cor: 0x9fe8ff, v: 7, dano: 11, raio: .11, cada: [3, 5], gelo: true } }, golem: { s: 1 } };
    /* seres = [bicho, x, z, para onde olha]; nasce = de onde o chefe sai; premio = [o quê, de, até]; arma = chance de arma mágica depois da primeira vitória */
    const CAMPOS = [
        { id: "goblins", dos: "dos goblins", chefe: "O chefe dos goblins", c: [-44, -44], dentro: 10.4, bau: [-50.6, -51, .9], nivel: 1, arma: .3, tipo: "goblin", nasce: [-46.4, -48.4], seres: [["goblin", -41.6, -45.4, -2.2], ["goblin", -45, -45.8, 1.2], ["goblin", -43.6, -41.8, 3.4], ["goblin", -38.8, -41, 2.4]], premio: [["ferro", 2, 4], ["cogumelo", 1, 3], ["ouro", 0, 1]] },
        { id: "lobos", dos: "dos lobos", chefe: "O lobo líder", c: [45, -44], dentro: 10.8, bau: [51.2, -44, -PI / 2], nivel: 1, arma: .35, tipo: "lobo", nasce: [48, -46], seres: [["lobo", 40.6, -45.6, -.9], ["lobo", 45.2, -46.2, .4], ["lobo", 43.4, -41.4, -1.5]], premio: [["prata", 2, 3], ["erva", 1, 3], ["azulado", 1, 2]] },
        { id: "esqueletos", dos: "dos esqueletos", chefe: "O rei esqueleto", c: [-44, 44], dentro: 10.4, bau: [-51.4, 52, PI * .8], nivel: 2, arma: .4, tipo: "esqueleto", nasce: [-46.2, 49.6], seres: [["esqueleto", -38, 39, .9], ["esqueleto", -43.6, 46, .4], ["esqueleto", -39.4, 47.6, .8]], premio: [["prata", 2, 3], ["ametista", 1, 2], ["roxo", 1, 3]] },
        { id: "golem", dos: "do golem", chefe: "O golem de pedra", c: [44, 44], dentro: 8.4, bau: [50.4, 50.6, -PI * .75], nivel: 3, arma: .55, tipo: "golem", nasce: [44, 44], seres: [], premio: [["safira", 1, 2], ["ametista", 1, 2], ["ouro", 2, 3], ["ferro", 2, 4]] }
    ].map((c, k) => Object.assign(c, { k, fase: "dorme", dono: null, I: [], t: 0, visto: 0, ganhou: false, aberto: 0, vazio: 0, solo: null, campo: null, tC: 0 }));
    const EST = ["parado", "anda", "golpe", "atira", "cai", "fora", "entra", "levanta"];

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: DESENHOS (olham para +z, pés em y = 0) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const esc = (b, p, q, s, f) => { const o = b.M; b.M = mm(o, trs(p, q, s)); f(b); b.M = o; };
    const olhos = (b, x, y, z, r, cor, e = .7) => { b.mat(cor, .4, 0, 0, e); for (const s of [-1, 1]) b.ball([s * x, y, z], r, 6); };
    const OSSO = b => b.mat(0xd8d0b8, .8), OURO = b => b.mat(0xd8a838, .3, .9), pedra = (b, p, s, cor = 0x8b857b) => esc(b, p, qAxis(Y, p[0] * 3 + p[1]), s, b => b.mat(cor, .95, 0, T.pedra).ball([0, 0, 0], 1, 8));
    /* corpo + membros: [desenho, junta, papel]. papel: "pa" e "pb" = pernas alternadas, "br" = braço que bate, "bo" = o outro */
    const PARTES = {
        goblin: ch => {
            const pele = b => b.mat(ch ? 0x4a7430 : 0x5f8a34, .8); return [
                [b => { pele(b); for (const s of [-1, 1]) b.ext([[s * .16, 1.02], [s * .42, 1.12], [s * .17, 1.14]], .025); b.tube([[-.2, .78, 0], [-.3, .6, .04], [-.27, .46, .14]], [.055, .045, .05], 7).ball([0, 1.05, .02], .2, 12).ball([0, .98, .2], .05, 7); b.mat(ch ? 0x7a2230 : 0x6a4426, .9, 0, T.veludo).lathe([0, .38, 0], Y, [[0, .2], [.2, .18], [.42, .2], [.48, .08]], 12); b.mat(0x2a1a10, .8).lathe([0, .52, 0], Y, [[0, .195], [.06, .19]], 12); olhos(b, .075, 1.09, .18, .03, ch ? 0xff7a2a : 0xffd84a, .5);
                    if (ch) { b.mat(0x5a5c62, .45, .8, T.ferro).lathe([0, 1.11, .01], Y, [[0, .212], [.07, .19], [.13, .11], [.16, .01]], 14); OSSO(b); for (const s of [-1, 1]) b.tube([[s * .17, 1.18, 0], [s * .28, 1.24, 0], [s * .31, 1.4, .02]], [.035, .028, .006], 7); b.mat(0x5a5c62, .45, .8, T.ferro); for (const s of [-1, 1]) b.ball([s * .23, .84, 0], .09, 9); } }, [0, 0, 0], ""],
                ...[-1, 1].map(s => [b => { pele(b).tube([[0, 0, 0], [s * .02, -.2, .03], [s * .02, -.38, 0]], [.07, .055, .05], 7).box(s * .02, -.39, .05, .1, .06, .2, .02); }, [s * .1, .42, 0], s > 0 ? "pa" : "pb"]),
                [b => { pele(b).tube([[0, 0, 0], [.06, -.18, .02], [.05, -.36, .06]], [.055, .045, .05], 7); b.mat(0x5a3a20, .7, 0, T.madeira).cyl([.05, -.34, 0], [.05, -.4, .62], .03, .065, 8); if (ch) { b.mat(0x5a5c62, .45, .8, T.ferro); for (let i = 0; i < 6; i++) { const a = i * PI / 3; b.cyl([.05 + cos(a) * .06, -.395 + sin(a) * .06, .54], [.05 + cos(a) * .13, -.395 + sin(a) * .13, .56], .018, .002, 5); } } }, [.2, .8, 0], "br"]];
        },
        lobo: ch => {
            const c = b => b.mat(ch ? 0x33363e : 0x6f747c, 1, 0, T.grama); return [
                [b => { c(b); esc(b, [0, .66, -.05], Q0, [.21, .23, .52], b => b.ball([0, 0, 0], 1, 10)); esc(b, [0, .74, .32], Q0, [.22, .26, .26], b => b.ball([0, 0, 0], 1, 9)); b.tube([[0, .82, .42], [0, .96, .6]], [.17, .13], 8); esc(b, [0, 1, .68], Q0, [.14, .13, .17], b => b.ball([0, 0, 0], 1, 9)); b.mat(ch ? 0x23252b : 0x4a4e55, 1).cyl([0, .96, .78], [0, .94, .98], .075, .045, 8); b.mat(0x141416, .4).ball([0, .96, .99], .03, 6); c(b); for (const s of [-1, 1]) b.cyl([s * .08, 1.1, .64], [s * .1, 1.25, .62], .05, .005, 5); b.tube([[0, .72, -.52], [0, .62, -.72], [0, .42, -.88]], [.08, .09, .02], 7); olhos(b, .07, 1.04, .81, .02, ch ? 0xff5a3a : 0xffc83a, .7); OSSO(b); for (const s of [-1, 1]) b.cyl([s * .03, .92, .95], [s * .03, .86, .96], .012, .001, 5); if (ch) { b.mat(0xb8bcc6, 1, 0, T.grama); for (let i = 0; i < 6; i++) b.cyl([0, .9 - .02 * i, .5 - i * .16], [0, 1.08 - .03 * i, .4 - i * .16], .05, .004, 5); } }, [0, 0, 0], ""],
                ...[[1, .32, 0], [-1, .32, 0], [1, -.42, .06], [-1, -.42, .06]].map(([s, z, k], i) => [b => { c(b).tube([[0, 0, 0], [s * .01, -.28, -k], [s * .01, -.55, .02]], [.085, .05, .04], 6).box(s * .01, -.57, .06, .08, .06, .14, .015); }, [s * .13, .6, z], i === 0 || i === 3 ? "pa" : "pb"])];
        },
        esqueleto: ch => [
            [b => { OSSO(b).ball([0, 1.6, .02], .125, 12).box(0, 1.5, .06, .13, .09, .13, .02).cyl([0, .92, 0], [0, 1.46, 0], .03, .028, 7); for (let i = 0; i < 4; i++) b.at([0, 1.14 + i * .085, .02], qAxis(X, PI / 2), b => b.ring([0, 0, 0], .13 - abs(i - 2) * .012, .148 - abs(i - 2) * .012, .022, 14)); b.box(0, .92, 0, .26, .1, .13, .03).cyl([-.2, 1.42, 0], [.2, 1.42, 0], .02, .02, 6).tube([[-.21, 1.42, 0], [-.27, 1.14, .02], [-.24, .92, .16]], [.024, .02, .02], 6).ball([-.24, .9, .18], .04, 6); b.mat(0x0c0a0e, 1); for (const s of [-1, 1]) b.ball([s * .048, 1.62, .11], .034, 7); olhos(b, .048, 1.62, .13, .013, ch ? 0xb48cff : 0x8ad8ff, 1);
                if (ch) { OURO(b).lathe([0, 1.68, .02], Y, [[0, .118], [.05, .122]], 16, .008); for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI; b.cyl([sin(a) * .118, 1.71, .02 + cos(a) * .118], [sin(a) * .13, 1.82, .02 + cos(a) * .13], .02, .002, 5); } const capa = [[-.2, 1.44, -.06], [.2, 1.44, -.06], [.3, .25, -.3], [-.3, .25, -.3]]; b.mat(0x4a2060, 1, 0, T.veludo).poly(capa, [0, .2, -1]).poly(capa, [0, -.2, 1]); } }, [0, 0, 0], ""],
            ...[-1, 1].map(s => [b => { OSSO(b).tube([[0, 0, 0], [s * .02, -.42, .03], [s * .02, -.85, 0]], [.03, .024, .022], 6).box(s * .02, -.87, .06, .08, .05, .22, .015); }, [s * .09, .9, 0], s > 0 ? "pa" : "pb"]),
            [b => { OSSO(b).tube([[0, 0, 0], [.06, -.28, .02], [.03, -.44, .2]], [.024, .02, .02], 6).ball([.03, -.45, .22], .04, 6); b.at([.03, -.45, .22], qAxis(X, .35), b => { b.mat(ch ? 0x9a7ae0 : 0x8a8f98, .4, .7, T.ferro, ch ? .15 : 0).ext([[-.035, .04], [.035, .04], [.028, .84], [0, .94], [-.028, .84]], .014); b.mat(0x4a3220, .7).box(0, .03, 0, .18, .03, .045, .005).cyl([0, -.1, 0], [0, .03, 0], .016, .016, 6); }); }, [.21, 1.42, 0], "br"]],
        golem: () => [
            [b => { pedra(b, [0, 2.1, 0], [1.05, 1, .8]); pedra(b, [0, 1.2, 0], [.7, .5, .6]); pedra(b, [0, 3.2, .15], [.5, .45, .48]); b.mat(0x4a7a34, 1, 0, T.grama); esc(b, [-.5, 2.95, -.1], Q0, [.6, .16, .5], b => b.ball([0, 0, 0], 1, 7)); olhos(b, .19, 3.25, .58, .07, 0x58b6ff, .9); b.mat(0x58b6ff, .5, 0, 0, .5).at([0, 2.15, .84], Q0, b => b.ring([0, 0, 0], .22, .28, .04, 20)); }, [0, 0, 0], ""],
            ...[-1, 1].map(s => [b => { pedra(b, [0, -.3, 0], [.42, .62, .42]); pedra(b, [s * .02, -.82, .15], [.46, .24, .58]); }, [s * .5, 1, 0], s > 0 ? "pa" : "pb"]),
            ...[-1, 1].map(s => [b => { pedra(b, [0, 0, 0], [.55, .5, .5]); pedra(b, [s * .25, -.85, .15], [.36, .6, .36]); pedra(b, [s * .3, -1.65, .3], [.46, .42, .46]); if (s > 0) { b.mat(0x4a7a34, 1, 0, T.grama); esc(b, [0, .45, 0], Q0, [.42, .12, .38], b => b.ball([0, 0, 0], 1, 7)); } }, [s * 1.2, 2.5, 0], "br"])]
    };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: CHÃO E CAMINHOS DE CADA ACAMPAMENTO    */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const C = .4, N = 74, H = N * C / 2, ALTOS = [[-49, 50.4, -43.4, 53.6], [45, -54.5, 54.5, -47.4]];   /* ALTOS = mausoléu e gruta: tapam tiro até 3 m */
    const cel = (c, x, z) => { const a = Math.floor((x - c.c[0] + H) / C), b = Math.floor((z - c.c[1] + H) / C); return a < 0 || b < 0 || a >= N || b >= N ? -1 : b * N + a; }, meio = (c, i) => [(i % N + .5) * C - H + c.c[0], (Math.floor(i / N) + .5) * C - H + c.c[1]];
    const cheia = (c, x, z) => { const i = cel(c, x, z); return i < 0 || !!c.solo[i]; };
    function medir(c) { const G = JM.fora.chao; c.solo = new Uint8Array(N * N); c.campo = new Float32Array(N * N).fill(1e6); const lim = c.tipo === "golem" ? 7.6 : 14; for (let i = 0; i < N * N; i++) { const [x, z] = meio(c, i), em = l => l.some(o => x > o[0] && x < o[2] && z > o[1] && z < o[3]); if (hypot(x - c.c[0], z - c.c[1]) > lim || abs(x) > 57 || abs(z) > 57 || em(G) || em(S.perto(x, z))) c.solo[i] = 1; } }
    /* distância, andando, de cada ponto do chão até o jogador mais perto */
    function espalhar(c, alvos) {
        const D = c.campo.fill(1e6), F = []; for (const p of alvos) { let i = cel(c, p[0], p[2]); if (i < 0 || c.solo[i]) { let m = 1e9; i = -1; for (let k = 0; k < N * N; k++) if (!c.solo[k]) { const [x, z] = meio(c, k), d = hypot(x - p[0], z - p[2]); if (d < m) { m = d; i = k; } } } if (i >= 0) { D[i] = 0; F.push(i); } }
        for (let h = 0; h < F.length; h++) { const i = F[h], x = i % N, z = i / N | 0, d = D[i] + 1; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = x + a, w = z + b, j = w * N + u; if (u < 0 || w < 0 || u >= N || w >= N || c.solo[j] || D[j] <= d) continue; D[j] = d; F.push(j); } }
    }
    const reto = (c, a, b) => { const d = hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / .2); for (let i = 1; i < n; i++) if (cheia(c, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; };
    /* um passo de e para (x, z), em linha reta ou pelo caminho livre; devolve a direção */
    function andar(c, e, alvo, passo) {
        let d = null; if (reto(c, [e.x, e.z], alvo)) d = [alvo[0] - e.x, alvo[1] - e.z]; else { const i = cel(c, e.x, e.z); if (i >= 0) { const x = i % N, z = i / N | 0; let b = c.campo[i], q = -1; for (let a = -1; a < 2; a++) for (let f = -1; f < 2; f++) { const u = x + a, w = z + f, j = w * N + u; if (!a && !f || u < 0 || w < 0 || u >= N || w >= N || c.solo[j] || a && f && (c.solo[z * N + u] || c.solo[w * N + x])) continue; const v = c.campo[j] + (a && f ? .4 : 0); if (v < b || q < 0 && c.solo[i]) { b = v; q = j; } } if (q >= 0) { const m = meio(c, q); d = [m[0] - e.x, m[1] - e.z]; } } }
        const l = d ? hypot(...d) : 0; if (l < .03) return null; const k = min(passo, l) / l, x = e.x + d[0] * k, z = e.z + d[1] * k, preso = cheia(c, e.x, e.z); if (preso || !cheia(c, x, z)) { e.x = x; e.z = z; } else if (!cheia(c, x, e.z)) e.x = x; else if (!cheia(c, e.x, z)) e.z = z; else return null; return d;
    }
    /* para tiros: troncos, cercas e pedras até 1,7 m; o castelo inteiro */
    function solido(p) {
        const [x, y, z] = p; if (y < .01 || y > 24 || abs(x) > 60 || abs(z) > 60) return true; if (y < 8.4 && S.cheio(x, z)) return true; if (y < 3 && ALTOS.some(o => x > o[0] && x < o[2] && z > o[1] && z < o[3])) return true; if (y > 1.7) return false;
        for (const c of CAMPOS) { const i = c.solo ? cel(c, x, z) : -1; if (i >= 0 && !c.solo[i]) return false; } return S.perto(x, z).some(o => x > o[0] + .22 && x < o[2] - .22 && z > o[1] + .22 && z < o[3] - .22);
    }
    const ve = (a, b) => { const d = sub(b, a), n = Math.ceil(len(d) / .35); for (let i = 1; i < n; i++) if (solido(add(a, mul(d, i / n)))) return false; return true; };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: ESTADO E EFEITOS                       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let atual = null, vida = VIDA, caido = 0, lento = 0, protege = 0, acertos = 0, tE = 0, faiscas = [], voos = [], bolas = {}, tAviso = 0;   /* atual = o acampamento em que eu estou lutando */
    const olho = () => JM.emVR && JM.cabeca ? JM.cabeca.p : JM.cam.p, frente = () => JM.emVR && JM.cabeca ? JM.cabeca.olhar : qRot(qMul(qAxis(Y, JM.cam.yaw), qAxis(X, JM.cam.pit)), [0, 0, -1]), pes = () => JM.emVR ? 0 : JM.cam.y;
    const manda = m => { if (JM.amigos.quantos) JM.amigos.enviar(Object.assign({ t: "ac" }, m)); }, sou = c => c.dono === null, longeDe = (c, p) => hypot(p[0] - c.c[0], p[2] - c.c[1]), ocupado = () => !!JM.cavalos.montado || JM.arena.lutando || !!JM.arena.rival;
    const pausado = () => !!atual && !JM.amigos.quantos && (!!(JM.menu.aberto && !JM.emVR) || !gid("tela").classList.contains("mini") || !!(JM.sessao && JM.sessao.visibilityState && JM.sessao.visibilityState !== "visible"));
    const som = A.som, SONS = { bate: () => som(170, 45, .22, "square", .09), leva: () => som(220, 60, .3, "sawtooth", .11), cai: () => som(380, 50, .45, "square", .07), chefe: () => { som(90, 60, 1, "sawtooth", .1); som(140, 70, 1.2, "square", .04); }, pedra: () => som(260, 120, .2, "triangle", .08), vence: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => som(f, f, .35, "triangle", .11), i * 150)), bau: () => { som(180, 120, .3, "sawtooth", .05); setTimeout(() => som(660, 1320, .5, "triangle", .11), 250); } };
    const bola = cor => bolas[cor] || (bolas[cor] = JM.mesh(b => b.mat(cor, .4, 0, 0, .9).ball([0, 0, 0], 1, 9))), ped = cor => bolas["p" + cor] || (bolas["p" + cor] = JM.mesh(b => b.mat(cor, .95, 0, T.pedra).ball([0, 0, 0], 1, 7)));
    function explodir(p, cor, n) { for (const f of faiscas) { if (n <= 0) break; if (f.t > 0) continue; n--; f.t = f.T = entre(.3, .7); f.p = p.slice(); f.v = mul(norm([entre(-1, 1), entre(-.4, 1), entre(-1, 1)]), entre(.8, 2.8)); f.it.mesh = bola(cor); } }
    const ficha = e => e.chefe ? Object.assign({}, SERES[e.n], CHEFES[e.n]) : SERES[e.n], ser = (n, chefe, x, z, g, i) => { const e = { n, chefe, i, x, z, g, lar: [x, z, g], s: chefe ? CHEFES[n].s : 1, est: "parado", t: 0, num: 0, passo: i * 1.3, anda: false, gelo: 0, fogo: 0, fogoD: 0, brilho: 0, pausa: 0, pausaL: 3, lado: i % 2 ? 1 : -1, caiu: 0 }; e.f = ficha(e); e.v = e.m = e.f.v; return e; };
    function povoar(c) { c.I = c.seres.map(([n, x, z, g], i) => ser(n, false, x, z, g, i)); const b = ser(c.tipo, true, c.nasce[0], c.nasce[1], Math.atan2(-c.c[0], -c.c[1]), c.I.length); if (c.I.length) b.est = "fora"; c.I.push(b); }
    const bativel = e => e.v > 0 && !["fora", "cai", "parado", "entra", "levanta"].includes(e.est), acerta1 = (c, e) => bativel(e) || c.fase === "dorme" && e.est === "parado", alvoDe = e => [e.x, e.f.alto * e.s * .6, e.z], troca = (e, est) => { e.est = est; e.t = 0; e.num = (e.num + 1) % 1000; e.fez = false; };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: COMEÇAR E ACABAR                       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function despertar(c) { if (c.fase !== "dorme" || !c.solo) return; povoar(c); c.fase = "luta"; c.dono = null; c.vazio = 0; for (const e of c.I) if (e.est === "parado") { troca(e, "anda"); e.pausa = entre(.6, 1.6); } SONS.chefe(); JM.aviso(c.I.length > 1 ? "Os bichos " + c.dos + " viram você!" : c.chefe + " acordou!"); entrar(c); }
    function entrar(c) { if (atual === c) return; atual = c; vida = VIDA; caido = lento = acertos = 0; protege = JM.oficinas.comecou(); A.cheiaGuarda(); gid("bat").querySelector("b").textContent = c.chefe; gid("bat-ferros").querySelectorAll(".barra").forEach(b => b.hidden = true); gid("bat-amigos").textContent = ""; marca = ""; tela(); }
    function largar() { if (!atual) return; atual = null; if (caido > 0) JM.preso = false; caido = lento = protege = 0; vida = VIDA; JM.ritmo = 1; gid("bat").querySelector("b").textContent = "Flora"; JM.batalha.mostrar(); tela(); }
    const tela = () => { gid("bat").hidden = !atual; document.body.classList.toggle("lutando", !!atual); A.mostrar(); if (JM.menu.atualizar) JM.menu.atualizar(); };
    function dormir(c) { c.fase = "dorme"; c.dono = null; c.aberto = 0; c.ganhou = false; povoar(c); if (atual === c) largar(); }
    /* o chefe caiu */
    function vencer(c) {
        if (c.fase !== "luta") return; if (sou(c)) manda({ a: "fim", c: c.k }); c.fase = "vencido"; c.t = VOLTA; for (const e of c.I) if (e.est !== "cai" && e.est !== "fora") troca(e, "cai"); if (atual !== c) return; const w = Object.assign({}, JM.opcoes.campos); c.primeira = !w[c.id]; w[c.id] = min(999, (w[c.id] || 0) + 1); JM.opcao("campos", w); c.ganhou = true; SONS.vence(); JM.aviso("Vitória! O baú " + c.dos + " está aberto para você."); largar();
    }
    function abrir(c) {
        if (!c.ganhou) return; c.ganhou = false; c.aberto = .01; SONS.bau(); explodir([c.bau[0], .8, c.bau[1]], 0xffd870, 24); const m = Object.assign({}, JM.opcoes.mochila), l = [], N = JM.coleta.TIPOS; for (const [k, a, b] of c.premio) { const n = inteiro(a, b); if (!n) continue; m[k] = min(999, (m[k] || 0) + n); l.push(n + " " + N[k][1] + " " + N[k][0].toLowerCase()); } JM.opcao("mochila", m); JM.aviso("No baú: " + l.join(", ") + ".");
        if (c.primeira || Math.random() < c.arma) { const a = A.sortear(c.nivel); if (A.guardar(a)) setTimeout(() => { JM.aviso("E uma arma mágica! " + A.nome(a) + ". Está no seu Inventário."); som(660, 1320, .4, "triangle", .12); }, 3600); }
    }
    /* sair da luta pelo menu: volta para o caminho */
    function fugir() { const c = atual; if (!c) return; largar(); JM.cenarios.ir(c.id); if (sou(c) && !gente(c).length) dormir(c); }
    const gente = c => JM.amigos.laFora.filter(g => longeDe(c, g.p) < LONGE);

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: GOLPES DOS JOGADORES                   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const todos = () => { const p = olho(), l = []; for (const c of CAMPOS) if ((c.fase === "luta" || c.fase === "dorme") && longeDe(c, p) < 34) for (const e of c.I) if (acerta1(c, e)) l.push([c, e]); return l; };
    function acertei(c, e, dano, a, p, repete) {
        if (c.fase === "dorme") { despertar(c); e = c.I[e.i]; if (!e || !bativel(e)) return; } const P = k => A.poder(a, k); if (P("olho") && Math.random() < .25) dano *= 2; if (P("ferro") && (e.n === "golem" || e.n === "esqueleto")) dano *= 1.5;
        const m = { a: "h", c: c.k, i: e.i, d: Math.round(dano * 10) / 10 }; if (P("brasa")) m.f = 1; if (P("geada")) m.g = 1; if (sou(c)) ferir(c, m); else { manda(m); e.brilho = .16; }
        explodir(p, A.corDe(a) || (e.n === "golem" ? 0xb8b0a0 : 0xffd8a0), a.r ? 8 : 5); SONS.bate(); if (!JM.emVR) { const x = gid("mira"); x.classList.remove("foi"); void x.offsetWidth; x.classList.add("foi"); }
        if (P("sede")) vida = min(VIDA, vida + dano * .12); if (P("egide") && (acertos += a.t === "laser" ? A.ficha(a).peso : 1) >= 6) { acertos = 0; protege = 25; som(320, 640, .3, "sine", .12); } if (repete) return;
        if (P("trovao") && Math.random() < .3) { const o = c.I.find(o => o !== e && bativel(o) && len(sub(alvoDe(o), p)) < 6) || e; if (bativel(o)) { som(1800, 120, .25, "sawtooth", .06); acertei(c, o, dano * .6, a, alvoDe(o), true); } } if (P("eco") && Math.random() < .25) setTimeout(() => { if (c.fase === "luta" && bativel(e)) acertei(c, e, dano * .7, a, alvoDe(e), true); }, 220);
    }
    function cortar(a) { if (caido > 0) return; const p = olho(), f = frente(), t = A.TIPOS[a.t], g = norm([f[0], 0, f[2]]); for (const [c, e] of todos()) { const d = [e.x - p[0], 0, e.z - p[2]], l = len(d), r = e.f.raio * e.s; if (l > t.alc + r || l > .5 + r && Math.acos(clamp(dot(norm(d), g), -1, 1)) > t.cone + r / l) continue; acertei(c, e, A.danoDe(a), a, add([e.x, min(p[1] - .3, alvoDe(e)[1]), e.z], mul(norm(d), -r))); } }
    function lamina(a, base, ponta) { if (caido > 0) return false; for (const [c, e] of todos()) for (let k = 1; k >= .3; k -= .175) { const p = mix3(base, ponta, k); if (hypot(p[0] - e.x, p[2] - e.z) < e.f.raio * e.s + .1 && p[1] > .05 && p[1] < e.f.alto * e.s + .2) { acertei(c, e, A.danoDe(a), a, p); return true; } } return false; }
    function apontado(o, f, v) { let r = null, b = .15; for (const [c, e] of todos()) { const a0 = alvoDe(e), l0 = len(sub(a0, o)); if (l0 > 30) continue; const q = add(a0, mul([e.vx || 0, 0, e.vz || 0], l0 / v)), w = norm(sub(q, o)), an = Math.acos(clamp(dot(w, f), -1, 1)) - e.f.raio * e.s * .8 / l0; if (an < b && ve(o, q)) { b = an; r = { e, q }; } } return r; }
    function atirar(a, de, mira) { const k = A.ficha(a), o = mira ? mira.o : olho(), f = mira ? mira.d : frente(), x = apontado(o, f, k.v), d = norm(sub(x ? x.q : add(o, mul(f, 18)), de)); rajada({ meu: true, a, dano: A.danoDe(a) }, de, d, k, A.corDe(a) || k.cor); if (atual && JM.amigos.quantos) manda({ a: "s", k: A.cartucho, p: de.map(n => +n.toFixed(2)), d: d.map(n => +n.toFixed(3)), c: A.corDe(a) }); }
    function rajada(mais, de, d, k, cor) { const u = norm(cross(d, abs(d[1]) < .9 ? Y : X)), w = cross(u, d); for (let i = 0; i < k.n; i++) { const g = k.abre * Math.sqrt(Math.random()), t = Math.random() * 2 * PI; voar(Object.assign({}, mais, { p: de, d: add(d, add(mul(u, cos(t) * g), mul(w, sin(t) * g))), v: k.v, vive: k.vive, tam: k.n > 1 || k.cd < .3 ? .11 : .24, cor })); } }
    function voar(o) { const v = voos.find(v => !v.vivo); if (!v) return; Object.assign(v, { a: null, dano: 0, meu: false, dele: null, cai: 0, vive: 3, raio: .05, tam: 0 }, o, { vivo: true, t: 0, p: o.p.slice(), d: norm(o.d) }); v.it.mesh = o.dele && !o.dele.gelo ? ped(o.cor) : bola(o.cor); }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 7: O QUE ACONTECE COMIGO                  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* devolve "escudo" se a lâmina segurou */
    function levar(dano, de, gelo, e) {
        const c = atual; if (!c || caido > 0 || JM.cavalos.montado) return ""; for (const s of ["left", "right"]) JM.pulso(s, .8, 90); const p = olho(), f = frente(), w = norm([de[0] - p[0], 0, de[2] - p[2]]);
        if (A.defendendo && dot(norm([f[0], 0, f[2]]), w) > .2 && A.aparar(dano)) { const s = A.escudo; explodir(add(p, add(mul(w, .5), [0, -.3, 0])), 0x9ad8ff, 8); if (A.poder(s, "folego")) vida = min(VIDA, vida + 4); if (e) { const m = { a: "h", c: c.k, i: e.i, d: A.poder(s, "espinho") ? Math.round(dano * .8) : 1 }; if (A.poder(s, "brasa")) m.f = 1; if (A.poder(s, "geada")) m.g = 1; if (m.d > 1 || m.f || m.g) { if (sou(c)) ferir(c, m); else manda(m); } } return "escudo"; }
        if (protege > 0) { const q = min(protege, dano); protege -= q; dano -= q; explodir(add(p, mul(w, .4)), 0x58b6ff, 8); if (dano <= 0) return ""; } vida = JM.oficinas.leva(vida, dano); JM.batalha.doer(); SONS.leva(); if (navigator.vibrate && JM.opcoes.vibrar) try { navigator.vibrate(60); } catch (x) { } if (gelo) { lento = 2; JM.aviso("Você ficou lento com o gelo!"); }
        if (vida <= 0) { vida = 0; caido = 2.4; lento = 0; A.soltar(); A.defender(false); JM.preso = true; } return "";
    }
    /* o golpe de e chega agora: estou no alcance? Quem pula escapa da pancada do golem no chão */
    function golpeou(e) {
        const p = olho(), d = [p[0] - e.x, 0, p[2] - e.z], l = len(d), F = e.f; if (F.onda) { som(90, 30, .5, "square", .14); for (let i = 0; i < 10; i++) { const a = i * .63; explodir([e.x + sin(e.g) * 1.4 + cos(a) * 1.2, .15, e.z + cos(e.g) * 1.4 + sin(a) * 1.2], 0xb8a888, 1); } if (l < F.onda && pes() < .25) levar(F.dano, [e.x, 1, e.z], false, e); return; }
        som(300, 120, .15, "sawtooth", .04); if (l < F.alc + .15 && (l < .7 || Math.acos(clamp(dot(norm(d), [sin(e.g), 0, cos(e.g)]), -1, 1)) < .8) && pes() < .75) levar(F.dano, [e.x, 1, e.z], false, e);
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 8: ELES PENSAM (só no aparelho de quem manda) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function ferir(c, m) { const e = c.I[m.i]; if (c.fase !== "luta" || !e || !bativel(e)) return; e.v -= m.d; e.brilho = .16; if (m.f) { e.fogo = 4; e.fogoD = 5; } if (m.g) e.gelo = 2.5; if (e.v <= 0) cair(c, e); }
    function cair(c, e) { e.v = 0; troca(e, "cai"); SONS.cai(); explodir(alvoDe(e), 0xffd8a0, 10); if (e.chefe) return vencer(c); }
    const virar = (e, g, k) => { let d = g - e.g; d -= 2 * PI * Math.round(d / (2 * PI)); e.g += clamp(d, -k, k); };
    function pensar(c, dt) {
        const V = gente(c).map(g => ({ p: g.p })), p0 = olho(); if (JM.cenario === "fora" && caido <= 0 && longeDe(c, p0) < LONGE && atual === c) V.push({ p: p0 }); if (!V.length) { if ((c.vazio += dt) > 5) dormir(c); return; } c.vazio = 0; if ((c.tC -= dt) < 0) { c.tC = .35; espalhar(c, V.map(v => v.p)); }
        const boss = c.I[c.I.length - 1]; if (boss.est === "fora" && c.I.every(e => e === boss || e.est === "fora" || e.est === "cai" && (!e.f.levanta || e.caiu))) { const f = 1 + .5 * (V.length - 1); boss.v = boss.m = boss.f.v * f; troca(boss, "entra"); nasceu(c, boss); }
        let bate = c.I.filter(e => e.est === "golpe").length;
        for (const e of c.I) {
            const x0 = e.x, z0 = e.z; if (e.fogo > 0) { e.fogo -= dt; if (bativel(e)) { e.v -= e.fogoD * dt; if (Math.random() < dt * 8) explodir(alvoDe(e), 0xff6a20, 1); if (e.v <= 0) { cair(c, e); if (c.fase !== "luta") return; continue; } } } if (e.gelo > 0) e.gelo -= dt; const era = e.est; um(c, e, dt * (e.gelo > 0 ? .5 : 1), V, bate); if (e.est === "golpe" && era !== "golpe") bate++;
            const k = min(1, dt * 6); e.vx = (e.vx || 0) + ((e.x - x0) / dt - (e.vx || 0)) * k; e.vz = (e.vz || 0) + ((e.z - z0) / dt - (e.vz || 0)) * k;
        }
        for (const a of c.I) for (const b of c.I) if (a.i < b.i && bativel(a) && bativel(b)) { const d = [b.x - a.x, b.z - a.z], l = hypot(...d) || .01, q = (a.f.raio * a.s + b.f.raio * b.s) * 1.35; if (l < q) for (const [e, s] of [[a, -1], [b, 1]]) { const x = e.x + d[0] / l * (q - l) / 2 * s, z = e.z + d[1] / l * (q - l) / 2 * s; if (!cheia(c, x, z)) { e.x = x; e.z = z; } } }
    }
    const nasceu = (c, e) => { SONS.chefe(); explodir([e.x, 1, e.z], 0xb48cff, 20); if (atual === c) JM.aviso(c.chefe + " apareceu!"); };
    function um(c, e, dt, V, bate) {
        const F = e.f; e.t += dt; e.anda = false; if (e.est === "fora") return; if (e.est === "entra") { if (e.t > 1.6) { troca(e, "anda"); e.pausa = .6; } return; }
        if (e.est === "cai") { if (F.levanta && !e.caiu && e.t > 3.2) { e.caiu = 1; e.v = e.m * .5; troca(e, "levanta"); som(300, 500, .4, "sine", .06); } else if (e.t > 4.4) { e.caiu = 1; troca(e, "fora"); } return; } if (e.est === "levanta") { if (e.t > 1) { troca(e, "anda"); e.pausa = .5; } return; }
        let P = null, d = 1e9; for (const v of V) { const l = hypot(v.p[0] - e.x, v.p[2] - e.z); if (l < d) { d = l; P = v.p; } } const g = Math.atan2(P[0] - e.x, P[2] - e.z);
        if (e.est === "golpe") { if (e.t < F.bate * .65) virar(e, g, dt * 3); if (F.salta && e.t > F.bate * .55 && e.t < F.bate && d > 1.35 * e.s) andar(c, e, [P[0], P[2]], F.salta * dt); if (!e.fez && e.t >= F.bate) { e.fez = true; golpeou(e); } if (e.t > F.T) { troca(e, "anda"); e.pausa = e.chefe ? entre(.4, 1.1) : entre(.9, 2.2); } return; }
        if (e.est === "atira") { virar(e, g, dt * 4); if (!e.fez && e.t > .75) { e.fez = true; const L = F.longe, de = [e.x + sin(e.g) * e.f.raio * e.s, F.alto * e.s * .85, e.z + cos(e.g) * e.f.raio * e.s], alvo = [P[0], P[1] - .35, P[2]], l = len(sub(alvo, de)), dir = norm(add(sub(alvo, de), [0, L.gelo ? 0 : l * l / (L.v * L.v) * 1.2, 0])); lancar(e.n, e.chefe, de, dir); manda({ a: "p", c: c.k, i: e.i, p: de.map(n => +n.toFixed(2)), d: dir.map(n => +n.toFixed(3)) }); } if (e.t > 1.2) { troca(e, "anda"); e.pausa = max(e.pausa, .3); } return; }
        e.pausa -= dt; e.pausaL -= dt; const alc = F.alc * .9, vez = e.pausa <= 0 && bate < ATACAM;
        if (F.longe && e.pausaL <= 0 && d > (e.chefe ? 3.6 : 3) && ve([e.x, F.alto * e.s * .85, e.z], P)) { e.pausaL = entre(...F.longe.cada); return troca(e, "atira"); }
        if (vez && d < alc) { virar(e, g, dt * 6); return troca(e, "golpe"); }
        let q = null, v = F.anda; if (vez || d > 5) q = [P[0], P[2]]; else { /* espera a vez rodeando */ if (Math.random() < dt * .3) e.lado *= -1; const u = [(P[0] - e.x) / d, (P[2] - e.z) / d], r = d < 2.6 ? -1 : d > 3.6 ? .8 : 0; q = [e.x + (u[0] * r - u[1] * e.lado) * .8, e.z + (u[1] * r + u[0] * e.lado) * .8]; v *= .55; if (cheia(c, ...q)) { e.lado *= -1; q = null; } }
        if (q && d > alc * .8 || q && !vez) { const w = andar(c, e, q, v * dt); if (w) { e.anda = true; e.passo += v * dt; virar(e, vez || d > 5 ? Math.atan2(w[0], w[1]) : g, dt * 6); return; } } virar(e, g, dt * 5);
    }
    function lancar(n, chefe, de, d) { const L = ficha({ n, chefe }).longe; if (!L) return; voar({ dele: L, p: de, d, v: L.v, cor: L.cor, raio: L.raio, cai: L.gelo ? 0 : 2.4, vive: 4 }); L.gelo ? som(1500, 2600, .3, "triangle", .06) : SONS.pedra(); }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 9: AMIGOS (tudo conferido)                */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const r2 = n => Math.round(n * 100) / 100, trio = (p, m) => Array.isArray(p) && p.length === 3 && p.every(n => Number.isFinite(n) && abs(n) <= m), somas = new Map();
    const estado = c => ({ a: "e", c: c.k, I: c.I.map(e => [r2(e.x), r2(e.z), r2(e.g), Math.ceil(e.v), Math.round(e.m), EST.indexOf(e.est), r2(e.t), e.num, (e.gelo > 0 ? 1 : 0) + (e.fogo > 0 ? 2 : 0) + (e.anda ? 4 : 0) + (e.caiu ? 8 : 0)]) });
    function doAmigo(id, m) {
        const c = CAMPOS[m.c]; if (m.a === "s") { if (typeof m.k === "string" && Object.hasOwn(A.CARTUCHOS, m.k) && trio(m.p, 62) && trio(m.d, 1.01)) rajada({}, m.p, m.d, A.CARTUCHOS[m.k], Number.isInteger(m.c) && m.c > 0 && Object.values(A.ENCANTOS).some(e => e.cor === m.c) ? m.c : A.CARTUCHOS[m.k].cor); return; } if (!c) return;
        if (m.a === "e") {
            const n = c.seres.length + 1; if (!Array.isArray(m.I) || m.I.length !== n || !m.I.every(l => Array.isArray(l) && l.length === 9 && l.every(Number.isFinite) && abs(l[0]) < 62 && abs(l[1]) < 62 && EST[l[5]])) return;
            if (c.fase === "luta" && c.dono === null) { if (String(id) > String(JM.amigos.eu)) return; } else if (c.fase === "luta" && c.dono !== id) return; else if (c.ganhou) return; if (c.fase !== "luta") { povoar(c); c.fase = "luta"; c.aberto = 0; } c.dono = id; c.visto = performance.now();
            m.I.forEach((l, i) => { const e = c.I[i]; if (e.v - l[3] > 1) e.brilho = max(e.brilho, .16); e.qx = l[0]; e.qz = l[1]; e.qg = l[2]; e.v = l[3]; e.m = max(1, l[4]); if (l[7] !== e.num || EST[l[5]] !== e.est) { const antes = e.est; e.est = EST[l[5]]; e.num = l[7]; e.t = l[6]; e.fez = false; if (e.est === "entra") nasceu(c, e); if (e.est === "cai" && antes !== "cai") { SONS.cai(); explodir(alvoDe(e), 0xffd8a0, 10); } if (antes === "fora" || antes === "parado") Object.assign(e, { x: l[0], z: l[1], g: l[2] }); } e.gelo = l[8] & 1 ? .3 : 0; e.fogo = l[8] & 2 ? .3 : 0; e.anda = !!(l[8] & 4); e.caiu = l[8] & 8 ? 1 : 0; }); return;
        }
        if (m.a === "fim") { if (c.fase === "luta" && c.dono === id) vencer(c); return; } if (m.a === "p" && c.dono === id && c.fase === "luta" && c.I[m.i] && trio(m.p, 62) && trio(m.d, 1.01)) return lancar(c.I[m.i].n, c.I[m.i].chefe, m.p, m.d);
        /* acerto de um amigo: limite por segundo, para ninguém vencer com números inventados */
        if (m.a === "h" && c.fase === "luta" && sou(c) && c.I[m.i] && Number.isFinite(m.d) && m.d > 0) { const ja = performance.now(); let o = somas.get(id); if (!o || ja - o.t > 1000) somas.set(id, o = { t: ja, s: 0 }); const d = min(m.d, 170, 260 - o.s); if (d <= 0) return; o.s += d; ferir(c, { i: m.i, d, f: m.f === 1, g: m.g === 1 }); }
    }
    function seguir(c, dt) {
        if (performance.now() - c.visto > 4000) { if (atual === c) { c.dono = null; for (const e of c.I) e.qx = undefined; } else dormir(c); return; }
        for (const e of c.I) { e.t += dt; if (e.qx === undefined) continue; const k = k1(10, dt), dx = (e.qx - e.x) * k, dz = (e.qz - e.z) * k; e.x += dx; e.z += dz; e.vx = dx / dt; e.vz = dz / dt; if (e.anda) e.passo += hypot(dx, dz); virar(e, e.qg, dt * 8); if (e.est === "golpe" && !e.fez && e.t >= e.f.bate) { e.fez = true; if (e.t < e.f.bate + .4) golpeou(e); } }
    }
    const k1 = (v, dt) => 1 - Math.exp(-dt * v);

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 10: BAÚS, BOTÃO DE USAR E QUADRO A QUADRO */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const noBau = (c, p, r) => hypot(p[0] - c.bau[0], p[2] - c.bau[1]) < r;
    function perto() {
        if (JM.cenario !== "fora" || ocupado()) return null; const p = olho(); for (const c of CAMPOS) { if (c.ganhou && noBau(c, p, 2)) return { id: "bau", t: "Abrir o baú", faz: () => abrir(c) }; if (c.fase === "dorme" && longeDe(c, p) < 16.5) return !A.levando.length ? { id: "acampamento", t: "Escolher armas", faz: () => { JM.aviso("Leve uma arma para lutar " + "com os bichos " + c.dos + "."); A.abrir(); } } : !A.sacada ? { id: "acampamento", t: "Lutar: sacar a arma", faz: () => { A.sacar(true); JM.aviso("Entre no acampamento " + c.dos + ". Com a arma guardada, eles não atacam."); } } : null; } return null;
    }
    /* VR: a mão no baú, ou apontando para ele */
    function pegar(h) { if (JM.cenario !== "fora" || ocupado()) return false; const m = JM.vr.mao(h); for (const c of CAMPOS) if (c.ganhou) { const b = [c.bau[0], .5, c.bau[1]]; if (m && len(sub(m, b)) < .85 || h.rp && dot(sub(b, h.rp), h.rd) > 0 && dot(sub(b, h.rp), h.rd) < 3.5 && len(sub(sub(b, h.rp), mul(h.rd, dot(sub(b, h.rp), h.rd)))) < .6) { abrir(c); JM.pulso(h, .8, 80); return true; } } return false; }
    function mover(dt) {
        for (const v of voos) {
            v.it.oculto = !v.vivo; if (!v.vivo) continue; v.t += dt; if (v.cai) v.d[1] -= v.cai * dt / v.v * 1; const n = max(1, Math.ceil(v.v * dt / .12)); for (let i = 0; i < n && v.vivo; i++) {
                v.p = add(v.p, mul(v.d, v.v * dt / n)); if (v.t > v.vive || solido(v.p)) { v.vivo = false; if (v.t <= v.vive) explodir(v.p, v.cor, v.tam === .11 ? 2 : 4); break; }
                if (v.dele) { const p = olho(); if (atual && caido <= 0 && hypot(v.p[0] - p[0], v.p[2] - p[2]) < .26 + v.raio && v.p[1] > pes() && v.p[1] < p[1] + .14) { v.vivo = false; explodir(v.p, v.cor, 8); const s = A.escudo, r = levar(v.dele.dano, sub(v.p, mul(v.d, 2)), v.dele.gelo, null); if (r && A.poder(s, "espelho")) { const b = atual.I[atual.I.length - 1]; voar({ meu: true, a: s, dano: v.dele.dano * 1.6, p: add(p, mul(v.d, -.7)), d: sub(alvoDe(b), p), v: 11, cor: 0xe8f0ff, tam: .2 }); } } }
                else for (const [c, e] of todos()) if (hypot(v.p[0] - e.x, v.p[2] - e.z) < e.f.raio * e.s + .06 && v.p[1] < e.f.alto * e.s + .1) { v.vivo = false; if (v.meu) acertei(c, e, v.dano, v.a, v.p); else explodir(v.p, v.cor, 5); break; }
            }
            v.it.oculto = !v.vivo; if (v.vivo) { if (v.dele) { v.it.M = trs(v.p, qAxis(X, v.t * 6), [v.raio, v.raio, v.raio]); if (v.dele.gelo && Math.random() < dt * 20) explodir(v.p, v.cor, 1); } else { const l = min(v.tam || .2, .02 + v.t * v.v * .5); v.it.M = trs(v.p, qFromTo(Z, v.d), [.014, .014, l]); } }
        }
    }
    function vestir(c, e, its, t) {
        const p = olho(), some = e.est === "fora" || hypot(e.x - p[0], e.z - p[2]) > 62; for (const it of its) it.oculto = some; if (some) return; const F = e.f, k = e.t / F.T, anda = e.anda ? sin(e.passo * (e.n === "lobo" ? 5 : e.n === "golem" ? 2.4 : 6.5) / e.s) : 0, bat = F.bate / F.T;
        const nasce = e.est === "entra" ? suave(0, 1.2, e.t) : 1, cai = e.est === "cai" ? suave(0, .55, e.t) : e.est === "levanta" ? 1 - suave(.1, .9, e.t) : 0, afunda = e.est === "cai" && e.t > 3.4 ? (e.t - 3.4) * .5 : 0; let br = 0, incl = 0, pulo = 0;
        if (e.est === "golpe") { const a = suave(0, bat * .75, k), b = suave(bat * .8, bat * 1.05, k), v = suave(.75, 1, k); br = (-2.3 * a + (F.onda ? 1.5 : 1.7) * b) * (1 - v); incl = (-.12 * a + .34 * b) * (1 - v); if (e.n === "lobo") { incl = (-.3 * a + .42 * b) * (1 - v); pulo = .35 * sin(clamp((k - bat * .5) / (bat * .6), 0, 1) * PI); } } else if (e.est === "atira") br = -2.4 * suave(0, .6, e.t) + 2.1 * suave(.65, .85, e.t);
        const resp = 1 + .012 * sin(t * 1.7 + e.i), bamb = e.anda ? abs(cos(e.passo * 6.5 / e.s)) * .04 : 0, B = trs([e.x, (pulo + bamb) * e.s + .14 * cai * e.s - afunda, e.z], qMul(qAxis(Y, e.g), e.n === "lobo" ? qMul(qAxis(X, incl), qAxis(Z, 1.45 * cai)) : qAxis(X, incl - 1.45 * cai)), [e.s * nasce, e.s * nasce * resp, e.s * nasce]), hi = e.brilho > 0 ? e.brilho * 1.6 : e.gelo > 0 ? .12 : 0;
        its.forEach((it, i) => { const [, j, papel] = it.parte; it.hi = hi; it.M = !papel ? B : mm(B, trs(j, qAxis(X, papel === "pa" ? anda * .6 : papel === "pb" ? -anda * .6 : br || -anda * .3))); });
    }
    let marca = "", quadro = null, cx = null, tex = null, lugarQ = null, checa = 0;
    function animar(dt, t) {
        const aqui = JM.cenario === "fora", p = olho(), par = pausado();
        for (const c of CAMPOS) {
            if (!c.solo) continue; if (c.fase === "luta" && !par) sou(c) ? pensar(c, dt) : seguir(c, dt); if (c.fase === "vencido") { for (const e of c.I) if (e.est === "cai") { e.t += dt; if (e.t > 4.6) e.est = "fora"; } if ((c.t -= dt) < 0 && !c.ganhou && (!aqui || longeDe(c, p) > 24)) dormir(c); } if (c.aberto > 0 && c.aberto < 1) c.aberto = min(1, c.aberto + dt * 1.4);
            if (aqui) { if (c.fase === "dorme") for (const e of c.I) { const d = hypot(p[0] - e.x, p[2] - e.z); virar(e, d < 9 ? Math.atan2(p[0] - e.x, p[2] - e.z) : e.lar[2] + .25 * sin(t * .3 + e.i * 1.7), dt * 1.4); } c.I.forEach((e, i) => { if (e.brilho > 0) e.brilho -= dt; vestir(c, e, c.its[i], t); }); c.tampa.M = trs([c.bau[0], .52, c.bau[1]], qMul(qAxis(Y, c.bau[2]), qAxis(X, -1.5 * suave(0, 1, c.aberto))), [1, 1, 1]); c.tampa.M = mm(trs([c.bau[0], .52, c.bau[1]], qAxis(Y, c.bau[2])), trs([0, 0, -.31], qAxis(X, -1.7 * suave(0, 1, c.aberto)))); c.luz.oculto = !c.ganhou; if (c.ganhou) { c.luz.M = trs([c.bau[0], .02, c.bau[1]], qAxis(Y, t * .4)); if (Math.random() < dt * 6) explodir([c.bau[0] + entre(-.5, .5), .8, c.bau[1] + entre(-.3, .3)], 0xffd870, 1); } }
        }
        for (const f of faiscas) { if (f.t > 0) { f.t -= dt; f.v[1] -= dt * 3; f.p = add(f.p, mul(f.v, dt)); const r = .018 * max(0, f.t / f.T); f.it.M = trs(f.p, Q0, [r, r, r]); } f.it.oculto = f.t <= 0; } if (!par) mover(dt);
        /* entrar e sair da luta */
        if ((checa -= dt) < 0) { checa = .25; if (aqui && !ocupado() && !JM.batalha.lutando) for (const c of CAMPOS) { const d = longeDe(c, p); if (c.fase === "dorme" && c.solo && A.sacada && d < c.dentro) despertar(c); else if (c.fase === "luta" && atual !== c && d < c.dentro + 3 && c.dono !== null) entrar(c); } if (atual && (!aqui || longeDe(atual, p) > LONGE)) largar(); }
        if (atual && !par) {
            if (lento > 0) lento -= dt; if (caido > 0) { caido -= dt; if (caido <= 0) { const c = atual; JM.preso = false; largar(); JM.cenarios.ir(c.id); A.sacar(false); JM.aviso("Você foi vencido, mas não perdeu nada. Respire e tente de novo."); if (sou(c) && !gente(c).length) dormir(c); } }
            JM.ritmo = (lento > 0 ? .45 : 1) * (A.defendendo ? .6 : 1) * (A.poder(A.ativa, "vento") ? 1.2 : 1); if ((tE -= dt) < 0) tE = 0;
        }
        for (const c of CAMPOS) if (c.fase === "luta" && sou(c) && JM.amigos.quantos && !par && (c.tEnvio = (c.tEnvio || 0) - dt) <= 0) { c.tEnvio = .1; manda(estado(c)); }
        pintar();
    }
    const forca = c => { const b = c.I[c.I.length - 1], l = c.I.filter(e => e !== b); return b.est !== "fora" || !l.length ? b.v / b.m : l.reduce((s, e) => s + (e.v + (e.f.levanta && !e.caiu ? e.m * .5 : 0)), 0) / l.reduce((s, e) => s + e.m * (e.f.levanta ? 1.5 : 1), 0); };
    function pintar() {
        quadro.oculto = !(JM.emVR && atual); if (!atual) { if (marca) marca = ""; return; } const c = atual, b = c.I[c.I.length - 1], n = c.I.filter(e => e !== b && e.est !== "fora" && !(e.est === "cai" && (e.caiu || !e.f.levanta))).length, k = [Math.ceil(vida), forca(c).toFixed(2), b.est === "fora", n, caido > 0, lento > 0, protege > 0, pausado()].join("|");
        if (k !== marca) {
            marca = k; const nome = b.est === "fora" ? "Bichos de pé: " + n : c.chefe; const larg = (id, v) => gid(id).style.setProperty("--k", clamp(v * 100, 0, 100).toFixed(1) + "%"); gid("bat").querySelector("b").textContent = nome; larg("bat-dela", forca(c)); larg("bat-eu", vida / VIDA); gid("bat-eu").classList.toggle("gelo", lento > 0); gid("bat-eu").classList.toggle("egide", protege > 0); gid("bat-n").textContent = Math.ceil(vida); gid("bat-conta").textContent = caido > 0 ? "Você caiu" : "";
            if (JM.emVR) { const F = "Georgia,serif"; cx.fillStyle = "#150d1c"; cx.fillRect(0, 0, 1024, 256); cx.textBaseline = "middle"; for (const [x, t, v, cor] of [[30, "VOCÊ", vida / VIDA, "#4fd07a"], [534, nome, forca(c), "#c060e0"]]) { cx.fillStyle = "#f7f2e0"; cx.font = "bold 40px " + F; cx.textAlign = "left"; cx.fillText(t, x, 44, 460); cx.fillStyle = "#3a2a44"; cx.fillRect(x, 76, 460, 44); cx.fillStyle = cor; cx.fillRect(x, 76, 460 * clamp(v, 0, 1), 44); } cx.fillStyle = "#f5d27a"; cx.font = "bold 46px " + F; cx.textAlign = "center"; cx.fillText(pausado() ? "Em pausa: feche a telinha" : caido > 0 ? "Você caiu" : lento > 0 ? "Você está lento" : "Lute!", 512, 188, 980); tex.atualizar(); }
        }
        if (!quadro.oculto && JM.cabeca) { const h = JM.cabeca, q = add(h.p, add(mul(h.fh, 1.5), [0, -.62, 0])); if (!lugarQ || len(sub(q, lugarQ)) > 2) lugarQ = q; lugarQ = mix3(lugarQ, q, .06); const v = sub(h.p, lugarQ); quadro.M = trs(lugarQ, qMul(qAxis(Y, Math.atan2(v[0], v[2])), qAxis(X, -Math.asin(clamp(v[1] / len(v), -1, 1))))); }
    }
    const contexto = () => atual ? "\nO usuário está lutando agora no acampamento " + atual.dos + ", na área externa, com " + Math.ceil(vida) + " de vida de 100. Torça por ele em uma frase curta. Quem controla a luta é o jogo, não você." : "";
    JM.campo = { CAMPOS, atirar, cortar, lamina, apontado, solido, apanhar: () => false, perto, pegar, fugir, doAmigo, despertar, ferir, levar, contexto, abrir, get lutando() { return !!atual; }, get caido() { return caido > 0; }, get pausado() { return pausado(); }, get atual() { return atual; }, get vida() { return vida; } };
    JM.registrar("acampamentos", 97, async function () {
        const novo = (m, mais) => JM.adicionar(m, null, Object.assign({ nome: "acampamento", cen: "fora", oculto: true }, mais)), malhas = {}; for (let i = 0; i < 44; i++) voos.push({ it: novo(bola(0xffd84a)), vivo: false }); for (let i = 0; i < 56; i++) faiscas.push({ it: novo(bola(0xffd84a)), t: 0 });
        const caixa = JM.mesh(b => { b.mat(0x5a3418, .6, 0, T.madeira).box(0, .27, 0, 1, .5, .62, .02); b.mat(0x1a100a, 1).box(0, .515, 0, .9, .02, .52, .002); b.mat(0xc9a24a, .35, .8); for (const s of [-.36, .36]) b.box(s, .27, .315, .08, .5, .02, .004); }), tampa = JM.mesh(b => { const f = []; for (let i = 0; i <= 10; i++) f.push([.31 - cos(PI * i / 10) * .31, sin(PI * i / 10) * .26]); b.at([0, 0, 0], qAxis(Y, -PI / 2), b => b.mat(0x5a3418, .6, 0, T.madeira).ext(f, 1)); b.mat(0xc9a24a, .35, .8).box(0, .02, .63, .16, .16, .03, .008); for (const s of [-.36, .36]) for (let i = 0; i < 10; i++) { const a = PI * (i + .5) / 10; b.at([s, sin(a) * .265, .31 - cos(a) * .315], qAxis(X, PI / 2 - a), b => b.box(0, 0, 0, .08, .015, .105, .002)); } }), luz = JM.mesh(b => { b.mat(0xffe8a0, .5, 0, 0, .5); for (let i = 0; i < 7; i++) { const a = i * 2 * PI / 7; b.cyl([cos(a) * .85, 0, sin(a) * .85], [cos(a) * .85, 2.2, sin(a) * .85], .009, .001, 5, 0); } b.at([0, .01, 0], qAxis(X, -PI / 2), b => b.ring([0, 0, 0], .86, .9, .01, 40)); });
        for (const c of CAMPOS) { povoar(c); medir(c); c.its = c.I.map(e => { const k = e.n + e.chefe, P = PARTES[e.n](e.chefe), l = malhas[k] || (malhas[k] = P.map(x => JM.mesh(x[0]))); return P.map((x, i) => novo(l[i], { parte: x })); }); novo(caixa, { oculto: false }).M = trs([c.bau[0], 0, c.bau[1]], qAxis(Y, c.bau[2])); c.tampa = novo(tampa, { oculto: false }); c.luz = novo(luz); await new Promise(ok => setTimeout(ok, 0)); }
        const q = document.createElement("canvas"); q.width = 1024; q.height = 256; cx = q.getContext("2d"); tex = JM.canvasTex(q); quadro = JM.adicionar(JM.mesh(b => b.mat(0xffffff, .5, 0, T.cinema).poly([[-.36, -.09, 0], [.36, -.09, 0], [.36, .09, 0], [-.36, .09, 0]], Z, [[0, 1], [1, 1], [1, 0], [0, 0]])), null, { nome: "acampamento vr", oculto: true, tex }); JM.ganchos.push(animar);
    });
})();
