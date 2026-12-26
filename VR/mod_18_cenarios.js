/* =====================================================================
   salamagia — mod_18_cenarios.js
   Os ambientes do castelo: o que há em cada um, luzes, móveis que não deixam pisar, lugar da professora e ponto de chegada.
   Aqui ficam a Sala de aula, a Sala de jogos (xadrez), o Cinema e a Arena (duelo, mod_19); os outros vêm do mod_23_alas.js. As paredes, as portas e a
   passagem andando de uma sala para outra são do mod_22_castelo.js. O menu e o mapa são só atalhos. Cada mod pertence à sala em que foi ligado (mod_16).
   - Objeto da cena com  cen: "aula jogos"  pertence a essas salas (medidas delas); sem cen, acompanha o jogador (mod_03_cena).
   - Restaurar: desliga os mods da sala e constrói os móveis de novo a partir deste código, que nenhum mod alcança.
   Uso: JM.cenarios.ir(id)   .entrar(id) = passou pela porta   .restaurar(id)   .nome(id)   .descricao()   .temQuadro(id)   JM.cenario = a sala atual
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, T } = JM, { PI, sin, qAxis, qMul, mm, trs, X, Y, Q0 } = M, CHAVE = "salamagia_cenario";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: MÓVEIS                                */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* carteira com banco, virada para o quadro (-z) */
    function carteira(b, x, z) {
        b.mat(0x6a4426, .6, 0, T.madeira); b.box(x, .72, z, 1.05, .04, .48, .008).box(x, .56, z - .02, .95, .03, .36, .006);
        for (const s of [-1, 1]) b.box(x + s * .47, .36, z, .05, .7, .42, .008);
        b.box(x, .43, z + .52, 1.05, .045, .28, .008); for (const s of [-1, 1]) b.box(x + s * .44, .21, z + .52, .05, .42, .24, .008);
        b.mat(0x5a2a1a, .8, 0, 0).box(x - .22, .755, z, .22, .03, .16, .004); b.mat(0xe6dcc0, .9, 0, T.papel).box(x + .14, .743, z + .02, .2, .006, .28, .001);
        b.mat(0x22252c, .4, .3).lathe([x + .36, .74, z - .12], Y, [[0, .025], [.03, .03], [.045, .015]], 12); b.mat(0xf2ead8, .8).tube([[x + .36, .77, z - .12], [x + .39, .88, z - .1], [x + .44, .97, z - .06]], [.002, .008, .003], 6);
    }
    /* poltrona de veludo; olha para -z */
    function poltrona(b, x, z, cor, giro) {
        b.at([x, 0, z], giro ? qAxis(Y, giro) : Q0, b => {
            b.mat(cor, 1, 0, T.veludo); b.box(0, .36, 0, .54, .18, .52, .04).box(0, .78, .25, .54, .72, .14, .05);
            b.mat(0x4a2c18, .6, 0, T.madeira); for (const s of [-1, 1]) b.box(s * .31, .33, .02, .07, .62, .56, .015).box(s * .31, .66, .02, .1, .045, .56, .015);
            b.mat(0xc9a24a, .35, .8).box(0, 1.15, .25, .56, .025, .1, .008);
        });
    }
    const taca = (b, x, y, z, s) => b.mat(0xd9ae45, .28, .9).lathe([x, y, z], Y, [[0, .05 * s], [.02 * s, .05 * s], [.03 * s, .014 * s], [.09 * s, .012 * s], [.12 * s, .05 * s], [.2 * s, .062 * s]], 16);
    /* estante dos jogos, encostada na parede oeste */
    function estanteDeJogos(b) {
        const x = -3.36, z0 = -2.1, L = 1.9; b.mat(0x4a2c18, .6, 0, T.madeira); for (const s of [-1, 1]) b.box(x, 1.2, z0 + s * L / 2, .42, 2.4, .07, .008);
        for (const y of [.12, .8, 1.4, 2, 2.4]) b.box(x, y, z0, .42, .05, L, .008); b.box(x - .19, 1.2, z0, .04, 2.4, L, .008);
        const C = [0x7a2238, 0x27506b, 0x8a6a1e, 0x2f5e3a, 0x5a3a7a]; for (const [y, a] of [[.825, 0], [1.425, 2]]) for (let i = 0; i < 4; i++) { const h = .07 + .02 * (i % 3); for (let k = 0, t = y; k < 3; k++, t += h) b.mat(C[(i + k + a) % 5], .7).box(x + .01, t + h / 2, z0 - .68 + i * .45, .28, h - .006, .34, .005); }
        for (let i = 0; i < 4; i++) taca(b, x, 2.025, z0 - .66 + i * .44, 1 + .25 * (i % 2)); for (let i = 0; i < 3; i++) { b.mat(0xefe4c8, .5).box(x + .02, .235, z0 - .5 + i * .5, .18, .18, .18, .02); b.mat(0x241015, .5); for (const [u, v] of i === 0 ? [[0, 0]] : i === 1 ? [[-.04, -.04], [.04, .04]] : [[-.045, -.045], [0, 0], [.045, .045]]) b.ball([x + .108, .235 + u, z0 - .5 + i * .5 + v], .014, 8); }
    }
    /* tapeçaria xadrez na parede leste */
    function tapecaria(b, z) {
        const x = 3.7; b.mat(0x3a3b3e, .4, .9, T.ferro).cyl([x - .03, 3.02, z - .5], [x - .03, 3.02, z + .5], .018, .018, 10); b.mat(0x4a0e1f, 1, 0, T.veludo).box(x, 2.2, z, .02, 1.62, .9, .004);
        for (let i = 0; i < 7; i++) for (let k = 0; k < 4; k++) if ((i + k) % 2) b.mat(0xc9a24a, 1, 0, T.veludo).box(x - .013, 2.84 - i * .2, z - .3 + k * .2, .006, .19, .19, .001);
    }
    function pecaGigante(b, x, z, tipo, branca) { const o = b.M; b.M = mm(o, trs([x, 0, z], qAxis(Y, -PI / 2), [11, 11, 11])); JM.xadrez.peca(b, tipo, branca); b.M = o; }
    function telaDeCinema(b) {
        const z = JM.QUADRO.z, { w, h, cy } = CINE.tela; b.mat(0x3a2114, .5, 0, T.madeira); for (const s of [-1, 1]) { b.box(0, cy + s * (h / 2 + .07), z + .08, w + .28, .14, .16, .015); b.box(s * (w / 2 + .07), cy, z + .08, .14, h, .16, .015); }
        b.mat(0xc9a24a, .35, .8); for (const s of [-1, 1]) { b.box(0, cy + s * (h / 2 + .012), z + .165, w + .04, .02, .014, .003); b.box(s * (w / 2 + .012), cy, z + .165, .02, h, .014, .003); }
        /* cortinas do palco, abertas dos dois lados */
        for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const x = s * (w / 2 + .2 + i * .075), ps = []; for (let k = 0; k < 7; k++) { const y = 3.8 - k * .62; ps.push([x + .02 * sin(i * 2 + y * 1.4), k === 6 ? .06 : y, z + .16 + (i % 2) * .05]); } b.mat(i % 2 ? 0x6a1226 : 0x560d1d, 1, 0, T.veludo).tube(ps, i % 2 ? .055 : .045, 8); }
        for (let i = 0; i < 9; i++) { const x = -2.8 + i * .7; b.mat(i % 2 ? 0x6a1226 : 0x560d1d, 1, 0, T.veludo).tube([[x - .36, 3.98, z + .26], [x - .2, 3.86, z + .3], [x, 3.8, z + .32], [x + .2, 3.86, z + .3], [x + .36, 3.98, z + .26]], [.05, .075, .085, .075, .05], 8); }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: AS QUATRO SALAS COM JOGO E AULA        */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* aba = tela que abre junto (vazio = nenhuma); chega = onde o jogador aparece no VR; cam = câmera fora do VR; prof = lugar da professora;
       luzes = velas (no máximo 8); quadro = tem quadro-negro; chao = móveis que não deixam pisar: [x mín, z mín, x máx, z máx], com folga para o corpo */
    const CANDELABRO = [-3.2, -2.5, -2.25, -1.8], QUADRO_PROF = [-2.35, 0, -3.95];
    const CINE = { tela: { cx: 0, cy: 2.17, w: 5.6, h: 3.15 }, filas: [.2, 1.75], cols: [-1.75, -1.02, 1.02, 1.75] };
    const LISTA = {
        aula: {
            nome: "Sala de aula", quadro: true, aba: "aula", chega: [0, 2.4], cam: { p: [0, 1.62, 3.9], pit: -.06 }, prof: QUADRO_PROF,
            sobre: "quadro-negro, carteiras de madeira, frascos de poção, estante, ervas penduradas, baú e lustre de velas", livre: "Há 4 carteiras de madeira em x=±1.35, z=-1 e z=0.7; o corredor do meio (x de -0.7 a 0.7) é livre.",
            chao: [[-3.6, 3.7, -1.0, 4.9], CANDELABRO, [-2.1, -1.45, -.62, -.1], [.62, -1.45, 2.1, -.1], [-2.1, .25, -.62, 1.6], [.62, .25, 2.1, 1.6]],
            luzes: s => s.aula, montar(b) { JM.moveis.gotica(b); JM.moveis.aula(b); JM.moveis.tonel(b, -1.75, -4.62); for (const x of [-1.35, 1.35]) for (const z of [-1, .7]) carteira(b, x, z); }
        },
        jogos: {
            nome: "Sala de jogos", quadro: true, aba: "xadrez", chega: [0, 1.7], cam: { p: [0, 1.62, 2.7], pit: -.2 }, prof: QUADRO_PROF,
            sobre: "mesa de xadrez no centro sobre um tapete, quadro-negro, estante de jogos com troféus, poltrona, tapeçarias e duas peças de xadrez gigantes", livre: "No centro (0,0,0) há uma mesa de xadrez de 0,76 m de altura.",
            chao: [[-.64, -.52, .64, .52]],
            luzes: s => s.aula.map((l, i) => i === 6 ? { p: [-3.0, 1.1, 1.25], c: [1.3, .75, .24], fl: 1.5 } : i === 7 ? { p: [0, 2.9, 1.2], c: [1.5, .95, .42], fl: 1 } : l),
            montar(b) {
                const m = JM.moveis; m.gotica(b); m.quadro(b); m.porta(b); m.arandela(b, -2.45, 2.45, -5, 0); m.arandela(b, 2.4, 2.45, -5, 0);
                b.mat(0x1f4a38, 1, 0, T.veludo).cyl([0, .001, 0], [0, .006, 0], 1.75, 1.75, 48); b.mat(0xc9a24a, 1, 0, T.veludo).at([0, .007, 0], qAxis(X, -PI / 2), b => b.ring([0, 0, 0], 1.5, 1.57, .004, 48).ring([0, 0, 0], .95, .98, .004, 48));
                estanteDeJogos(b); poltrona(b, -3.02, .35, 0x4a0e1f, -PI / 2); poltrona(b, -3.02, 2.2, 0x1f4a38, -PI / 2);
                b.mat(0x5a3218, .5, 0, T.madeira).lathe([-3.05, 0, 1.28], Y, [[0, .17], [.04, .15], [.08, .035], [.55, .03], [.6, .24], [.63, .24]], 20); m.vela(b, -3.05, .63, 1.28, .14); b.mat(0xefe4c8, .8, 0, T.papel).box(-2.92, .64, 1.2, .09, .016, .063, .002);
                tapecaria(b, -2.1); tapecaria(b, .7); pecaGigante(b, 3.02, -2.1, 6, true); pecaGigante(b, 3.02, .7, 5, false); m.planta(b, 3.2, 0, 3.4, 1.4); m.planta(b, -3.2, 0, 3.6, 1.2);
            }
        },
        cinema: {
            nome: "Cinema", aba: "cinema", chega: [0, .95], cam: { p: [0, 1.62, 3.9], pit: .03 }, prof: [-3.0, 0, -3.35],
            sobre: "tela grande de cinema com cortinas de veludo, oito poltronas vermelhas em duas filas e um tapete no corredor", livre: "A tela de cinema ocupa a parede do fundo (z=-4.8). Há poltronas em x=±1 e ±1.75, z=0.2 e z=1.75; o corredor do meio (x de -0.6 a 0.6) é livre.",
            chao: CINE.filas.flatMap(z => [[-2.2, z - .42, -.6, z + .45], [.6, z - .42, 2.2, z + .45]]),
            luzes: s => [s.aula[0], s.aula[3], s.aula[4], s.aula[5], { p: [0, 3.2, -3.4], c: [1.3, .75, .38], fl: 1 }],
            montar(b) {
                JM.moveis.gotica(b); telaDeCinema(b); for (const z of CINE.filas) for (const x of CINE.cols) poltrona(b, x, z, 0x7a1428);
                b.mat(0x6a1024, 1, 0, T.veludo).box(0, .004, .2, 1.05, .006, 7.2, .001); b.mat(0xc9a24a, 1, 0, T.veludo); for (const s of [-1, 1]) b.box(s * .49, .006, .2, .03, .006, 7.2, .001);
                JM.moveis.planta(b, -3.2, 0, 3.6, 1.4);
            }
        },
        arena: {
            nome: "Arena", aba: "arena", chega: [0, 2.6], cam: { p: [0, 1.62, 3.4], pit: .06 }, prof: [0, 0, -3.1],
            sobre: "arena de duelos de feitiços, com dois círculos mágicos no chão, tochas, estandartes e um placar na parede", livre: "O jogador fica em z de 0 a 4 e a professora em z=-3.1. O espaço entre os dois é livre.",
            chao: [[-2.7, -4.4, 2.7, -.2]],   /* a metade dela */
            luzes: s => [s.aula[0], s.aula[3], s.aula[4], s.aula[5], { p: [-2.95, 1.75, -.7], c: [2.6, 1.1, .3], fl: 1.7 }, { p: [2.95, 1.75, -.7], c: [2.6, 1.1, .3], fl: 1.9 }, { p: [0, 2.6, -2.2], c: [1.1, .6, 1.5], fl: .6 }],
            montar(b) {
                const m = JM.moveis; m.gotica(b); for (const [z, cor] of [[2.6, 0x58b6ff], [-3.1, 0xc060e0]]) b.at([0, .004, z], qAxis(X, -PI / 2), b => { b.mat(cor, .6, 0, 0, .55).ring([0, 0, 0], .86, .89, .004, 48).ring([0, 0, 0], .66, .672, .004, 40); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + .52, c = a + PI * 2 / 3; b.cyl([Math.cos(a) * .66, sin(a) * .66, 0], [Math.cos(c) * .66, sin(c) * .66, 0], .005, .005, 6); } });
                b.mat(0xc9a24a, .5, .4, 0, .1).box(0, .004, -.2, 5.2, .005, .05, .001);
                for (const x of [-2.95, 2.95]) for (const z of [-.7]) { b.mat(0x3a3b3e, .4, .9, T.ferro).lathe([x, 0, z], Y, [[0, .2], [.05, .18], [.09, .04], [1.25, .035], [1.3, .13], [1.46, .2], [1.48, .2]], 16); for (const [dx, h, r] of [[0, 1.6, .1], [.07, 1.55, .07], [-.07, 1.54, .07], [.02, 1.72, .055]]) b.mat(0xff9a30, .5, 0, T.chama, 1).ball([x + dx, h, z + dx * .5], r, 10); }
                for (const x of [-2.55, 2.55]) { b.mat(x < 0 ? 0x27407a : 0x5a1f6a, 1, 0, T.veludo).box(x, 2.45, -4.9, .7, 1.7, .02, .004); b.mat(0xc9a24a, 1, 0, T.veludo).box(x, 1.62, -4.885, .7, .04, .012, .002).box(x, 3.28, -4.885, .7, .04, .012, .002); b.at([x, 2.5, -4.88], Q0, b => { b.mat(0xe8c860, .6, 0, 0, .15).ring([0, 0, 0], .17, .19, .01, 30); for (let i = 0; i < 5; i++) { const a = PI / 2 + i * PI * 4 / 5, c = a + PI * 4 / 5; b.cyl([Math.cos(a) * .17, sin(a) * .17, 0], [Math.cos(c) * .17, sin(c) * .17, 0], .006, .006, 6); } }); }
                tapecaria(b, -2.1); tapecaria(b, .7); m.planta(b, 3.2, 0, 3.6, 1.4); m.planta(b, -3.2, 0, 3.6, 1.4);
            }
        }
    };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: TROCAR E RESTAURAR                     */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    Object.assign(LISTA, JM.alas({ poltrona, taca, carteira, tapecaria }));
    const prontos = {}; let clarear = 0, original = null;
    /* os móveis ficam prontos na abertura do jogo: assim nada trava ao passar por uma porta */
    function preparar(id) { if (prontos[id]) return; JM.moveis.recomecar(); prontos[id] = JM.adicionar(JM.mesh(b => LISTA[id].montar(b)), null, { nome: "moveis " + id, cen: id }); }
    function desmontar(id) { const it = prontos[id]; if (!it) return; delete prontos[id]; const i = JM.cena.indexOf(it); if (i >= 0) JM.cena.splice(i, 1); JM.soltarMalha(it.mesh); }
    /* a sala id passa a ser a atual */
    const luzesDe = {}, luzes = id => luzesDe[id] || (luzesDe[id] = LISTA[id].luzes(original).slice(0, 8));
    function aplicar(id) {
        const c = LISTA[id]; preparar(id); JM.cenario = id; JM.obstaculos = c.chao.map(o => o.slice()); JM.luzes.length = 0; JM.luzes.push(...luzes(id).map(l => ({ p: l.p.slice(), c: l.c.slice(), fl: l.fl })));
        if (JM.prof) { JM.prof.ausente = !c.prof; if (c.prof) JM.prof.lar = c.prof.slice(); JM.prof.varinha = null; JM.prof.chega = 0; } if (JM.cinema) JM.cinema.mudouDeSala(id);
        for (const b of document.querySelectorAll("[data-cenario]")) { b.classList.toggle("aqui", b.dataset.cenario === id); b.setAttribute("aria-pressed", b.dataset.cenario === id); }
        const ma = document.getElementById("mapa-aqui"); if (ma) ma.textContent = "Você está em: " + c.nome + ".";
        try { localStorage.setItem(CHAVE, id); } catch (e) { } document.dispatchEvent(new CustomEvent("jogo:mods"));   /* a lista de mods mostra em que cenário cada um está */
    }
    const camera = c => { JM.cam.p = c.cam.p.slice(); JM.cam.yaw = 0; JM.cam.pit = c.cam.pit; };
    /* o = { lugar: [x, z, rumo] no VR, refazer: true = constrói os móveis de novo } */
    function ir(id, o) {
        const c = LISTA[id]; if (!c) return; o = o || {}; if (id === JM.cenario && !o.refazer) { if (o.lugar && JM.emVR && JM.loco) JM.loco.ir(o.lugar[0], o.lugar[1], o.lugar[2] || 0); return; }
        const troca = () => { if (o.refazer) desmontar(id); aplicar(id); };
        if (JM.emVR && JM.loco) { const l = o.lugar || c.chega; JM.loco.ir(l[0], l[1], l[2] || 0, troca); } else { troca(); camera(c); JM.fade = 0; clarear = .25; }
    }
    /* passou andando por uma porta (mod_22): a posição já foi convertida, aqui só muda a sala */
    function entrar(id) { aplicar(id); JM.aviso(LISTA[id].nome); }
    async function restaurar(id) {
        const c = LISTA[id]; if (!c) return; const n = JM.mods ? [...JM.mods.vivos.values()].filter(m => m.cen === id).length : 0;
        if (!await JM.tela.perguntar({ texto: "Voltar “" + c.nome + "” ao original?\n\n" + (n ? n + (n > 1 ? " mods ligados neste cenário serão desligados. " : " mod ligado neste cenário será desligado. ") : "") + "Móveis, luzes e telinha voltam ao lugar.\n\nNada do que você guardou é apagado.", ok: "Restaurar" })) return;
        if (JM.mods) JM.mods.pararDe(id); if (id === "aula") { JM.aula.parar(); JM.quadro.limpar(); } if (id === "jogos") JM.xadrez.arrumar(); if (id === "cinema") JM.cinema.original(); if (id === "arena") JM.arena.parar();
        JM.tela.lugarPadrao(); if (id === JM.cenario) ir(id, { refazer: true }); else { desmontar(id); preparar(id); } if (c.aba) JM.tela.aba(c.aba); mostrarAlerta(c.nome + ": de volta ao original.");
    }

    JM.cenario = "aula"; try { const g = localStorage.getItem(CHAVE); if (LISTA[g]) JM.cenario = g; } catch (e) { }
    JM.cenarios = {
        LISTA, ir, entrar, luzes, restaurar, temQuadro: id => !!(LISTA[id || JM.cenario] || {}).quadro, nome: id => (LISTA[id] || {}).nome || "", descricao: () => LISTA[JM.cenario].nome + ", com " + LISTA[JM.cenario].sobre, livre: () => LISTA[JM.cenario].livre
    };
    JM.registrar("cenarios", 86, async function () {
        original = { aula: JM.luzes.slice() }; JM.cinema.grande = CINE.tela; for (const id in LISTA) { preparar(id); await new Promise(ok => setTimeout(ok, 0)); } aplicar(JM.cenario); camera(LISTA[JM.cenario]);
        JM.ganchos.push(dt => { if (clarear > 0) { clarear -= dt; JM.fade = JM.emVR ? JM.fade : Math.min(1, 1 - Math.max(0, clarear) / .25); } });
        document.getElementById("tela").addEventListener("click", e => {
            const b = e.target.closest("[data-cenario],[data-restaurar]"); if (!b) return; if (b.dataset.restaurar) return void restaurar(b.dataset.restaurar === "aqui" ? JM.cenario : b.dataset.restaurar).catch(x => mostrarAlerta(x.message, "erro"));
            ir(b.dataset.cenario); if (LISTA[b.dataset.cenario].aba) JM.tela.aba(LISTA[b.dataset.cenario].aba); else { JM.tela.menu(false); JM.tela.esconder(true); }
        });
    });
})();
