/*
==============================================
👺 MOD: ARENA DOS GOBLINS
==============================================

🎯 PARA QUE SERVE
Um jogo de luta que a impressora monta no
galpão. Os goblins vêm em 3 ondas e você atira
com pistolas a laser.

🕹️ COMO JOGAR
> Telinha > Arena dos goblins > Imprimir.
> Celular: a mira é o meio da tela. Toque em
  Atirar.
> PC: F atira e G troca o modo de tiro.
> VR: uma pistola em cada mão. Aponte e aperte
  o gatilho, ou faça a pinça.
> Na telinha você escolhe quantos goblins
  saem, quantos atiram, se tem chefe e a vida
  de cada um.
> De longe, o chefe joga pedras.
> Robôs aliados: toque num deles para mandar
  defender, seguir você ou atacar.
> Abrir a telinha pausa a luta.
> A energia da pistola volta sozinha, 1 tiro
  por segundo.
> O modo de tiro é de 1 ou de 3 tiros.
> Cada onda vencida devolve um pouco de vida.

==============================================
🗺️ MAPA DAS FUNÇÕES
==============================================

🟩 pode mudar   🟨 cuidado   🟥 base

🟩 1. corGoblin
function corGoblin
   [Serve para]: desenha o corpo do goblin

🟩 2. desenharArena
function desenharArena
   [Serve para]: desenha chão, cerca, portões,
   caixas e barris

🟥 3. porCamadas
function porCamadas
   [Serve para]: põe a arena em ordem, de baixo
   para cima, para imprimir em camadas

🟩 4. desenharPistola
function desenharPistola
   [Serve para]: desenha a pistola a laser

🟨 5. imprimir
function imprimir
   [Serve para]: começa a imprimir a arena

🟨 6. descartar
function descartar
   [Serve para]: tira a arena do galpão

🟨 7. comecar
function comecar
   [Serve para]: começa a luta, com vida cheia

🟨 8. acabar
function acabar
   [Serve para]: termina a luta e abre a
   telinha com o resultado

🟥 9. porNoLugar
function porNoLugar
   [Serve para]: leva você para o começo da
   arena, virado para os portões

🟨 10. nascer
function nascer
   [Serve para]: faz um goblin sair do portão

🟥 11. naCaixa
function naCaixa
   [Serve para]: vê se uma linha bate numa
   caixa

🟨 12. soltarFlecha
function soltarFlecha
   [Serve para]: o arqueiro atira em você

🟥 13. moverFlechas
function moverFlechas
   [Serve para]: move as flechas e vê se
   acertaram você

🟥 14. andar
function andar
   [Serve para]: move um goblin até você,
   desviando das caixas

🟨 15. levarDano
function levarDano
   [Serve para]: tira a sua vida

🟥 16. acertar
function acertar
   [Serve para]: descobre o que o tiro acertou

🟨 17. atirar
function atirar
   [Serve para]: dispara a pistola

🟩 18. placar
function placar
   [Serve para]: mostra vida, onda e pontos

🟩 19. pagina
function pagina
   [Serve para]: desenha a página na telinha

🟥 20. desenharPlacar
function desenharPlacar
   [Serve para]: mostra o placar em cima da
   cerca

🟥 21. quadro
function quadro
   [Serve para]: o motor chama isto muitas
   vezes por segundo: aqui a luta acontece

🟥 22. juntarPecas
function juntarPecas
   [Serve para]: lista o que o motor desenha

🟨 23. gastar
function gastar
   [Serve para]: gasta um tiro do pente

🟨 24. recarregar
function recarregar
   [Serve para]: devolve a energia, um tiro de
   cada vez

🟨 25. jogarPedra
function jogarPedra
   [Serve para]: o chefe joga a pedra em você

🟥 26. moverPedras
function moverPedras
   [Serve para]: move as pedras e vê se
   acertaram você

🟥 27. mao
function mao
   [Serve para]: no VR, cuida da pistola de
   cada mão

🟨 28. ferirGoblin
function ferirGoblin
   [Serve para]: o goblin leva um tiro

🟥 29. alvoDe
function alvoDe
   [Serve para]: o goblin escolhe quem atacar:
   você ou um robô

🟨 30. chamarAliados
function chamarAliados
   [Serve para]: põe os robôs ao seu lado

🟨 31. ferirAliado
function ferirAliado
   [Serve para]: tira a vida de um robô

🟨 32. mandar
function mandar
   [Serve para]: dá a ordem a um robô, ou a
   todos

🟥 33. moverAliado
function moverAliado
   [Serve para]: o robô anda, mira e atira

🟩 34. botoesOrdem
function botoesOrdem
   [Serve para]: cria os botões das ordens

🟩 35. mostrarOrdens
function mostrarOrdens
   [Serve para]: desenha as ordens do robô

🟨 36. abrirOrdens
function abrirOrdens
   [Serve para]: abre as ordens do robô tocado

🟨 37. fecharOrdens
function fecharOrdens
   [Serve para]: fecha as ordens

🟨 38. puxar
function puxar
   [Serve para]: cada aperto pede 1 ou 3 tiros

🟨 39. trocarModo
function trocarModo
   [Serve para]: troca entre 1 e 3 tiros

🟩 40. mostrarModo
function mostrarModo
   [Serve para]: mostra o modo no botão

==============================================
São 40 funções explicadas.
==============================================
*/
(() => {
'use strict';
const A = window.ARSENAL, S = A?.tela; if (!S || A.motor.LUGARES.galpao.max[2] < 45) return;   /* precisa do galpão grande */
const M = A.motor, { T, X, Y, Z, add, sub, mul, len, norm, dot, clamp, qAxis, qMul, trs, mm, mp, LUGARES } = M, { el, botao } = S;
const { PI, sin, cos, min, max, abs, hypot, random } = Math, gid = i => document.getElementById(i);

/* ============ 1. AJUSTES ============ */
/* vida: valor de fábrica, mínimo e máximo de cada campo da telinha.
   Nos goblins, a vida é o número de tiros para derrubar */
const VIDAS = { vida: [100, 10, 9999], soldado: [2, 1, 500], chefao: [16, 1, 5000], aliado: [60, 10, 9999] };
const CURA = .25;            // parte da vida que volta a cada onda vencida
const TEMPO = 9;             // segundos para imprimir a arena
const TIRO = { forca: 1, pausa: .18, rapidez: 70 };   // força, segundos entre tiros e metros por segundo
/* a pedra do chefe: dano, raio do estrago, de que distância ele joga (m) e segundos entre pedras */
const PEDRA = { dano: 22, raio: 1.3, perto: 7, longe: 36, espera: 4.5 };
/* robôs aliados: quantos no máximo, segundos entre tiros, pontaria (0 a 1), até onde atiram (m) e velocidade andando e correndo */
const ALIADO = { max: 6, pausa: 1.5, pontaria: .45, longe: 18, anda: 2.5, corre: 4 };
const ORDENS = { defender: ['🛡️ Defender posição', 'defendendo a posição'], seguir: ['🚶 Me seguir e defender', 'seguindo você'], atacar: ['⚔️ Atacar', 'atacando'] };
const PENTE = 10, RECARGA = 1;   // energia cheia, em tiros, e segundos para voltar 1 tiro
const RAJADA = { tiros: 3, entre: .09 };   // tiros da sequência e segundos entre eles
const FLECHA = { rapidez: 9, dano: 8, longe: 12 };   // metros por segundo, dano e de que distância atiram
/* as 3 ondas: parte do total, quantos juntos, velocidade (m/s) e dano da clava */
const ONDAS = [{ parte: .25, juntos: 3, anda: 1.6, dano: 8 }, { parte: .35, juntos: 5, anda: 1.9, dano: 10 }, { parte: .4, juntos: 7, anda: 2.1, dano: 12 }];
const CHEFE = { anda: 1.35, dano: 22, tam: 1.6 }, JUNTOS = 8;   // mais de 8 ao mesmo tempo pesa no Quest
const TOTAL = { min: 5, max: 60, passo: 5 }, ATIRAM = [[0, 'Nenhum'], [.25, 'Poucos'], [.5, 'Metade'], [1, 'Todos']];
/* a arena: meia largura, começo e fim. Portões: lugar e para onde olham */
const XA = 14.2, ZA = -5.1, ZB = 48, MEIO = (ZA + ZB) / 2, FUNDURA = ZB - ZA, CHAO = .09, COMECO = [0, -3.9];
const PORTOES = [[-9, ZB, PI], [0, ZB, PI], [9, ZB, PI], [-XA, 12, PI / 2], [XA, 12, -PI / 2], [-XA, 30, PI / 2], [XA, 30, -PI / 2]];
const AREA = { x: 13.6, z0: -4.9, z1: 47.2 };   // até onde você anda durante a luta
/* onde se esconder: meio (x, z), metade do tamanho (mx, mz), altura e tipo */
const MEDIDA = { caixas: [.62, .36, 1.5], tronco: [1, .3, .62], barril: [.4, .4, .98] };
const COBERTURA = [[-5, 3, 'caixas'], [5, 3, 'caixas'], [0, 9, 'caixas'], [-10, 8, 'barril'], [10, 8, 'barril'], [-6.5, 15, 'caixas'], [6.5, 15, 'caixas'], [-2.6, 20, 'tronco'], [2.6, 20, 'tronco'], [-11, 21, 'barril'], [11, 21, 'barril'], [0, 26, 'caixas'], [-8, 26.5, 'caixas'], [8, 26.5, 'caixas'], [-4, 32.5, 'tronco'], [4, 32.5, 'tronco'], [-6.5, 38, 'caixas'], [6.5, 38, 'caixas'], [-11.5, 37, 'barril'], [11.5, 37, 'barril'], [0, 42, 'tronco']].map(([x, z, q]) => [x, z, ...MEDIDA[q], q]);

/* ============ 2. ESTADO ============ */
/* fase: nada, indo (até o galpão), imprimindo, pronta, contando, luta */
let fase = 'nada', t = 0, vida = VIDAS.vida[0], pontos = 0, onda = 0, faltam = 0, chefeVem = false, espera = 0, goblins = [], tiros = [], lista = [], armas = [], resultado = '', recarga = 0, olho = [0, 1.6, 0], frente = [0, 0, 1], sombraT = 0, dor = 0, abrirEm = 0, textoAntes = '';
/* escolhas da telinha: total de goblins, chefe e quantos atiram */
const cfg = { total: 20, chefe: true, atiram: .25, vida: VIDAS.vida[0], soldado: VIDAS.soldado[0], chefao: VIDAS.chefao[0], aliado: VIDAS.aliado[0], aliados: 2, rajada: false };
let aliados = [], escolhido = -1, paraTodos = false, popup, cxOrdens; let recordes = {}, flechas = [], pedras = [], faltamAtirar = 0;
try { const c = JSON.parse(localStorage.getItem('arsenal_goblins_escolha')) || {}; if (c.total >= TOTAL.min && c.total <= TOTAL.max && c.total % TOTAL.passo === 0) cfg.total = c.total; if (typeof c.chefe === 'boolean') cfg.chefe = c.chefe; if (ATIRAM.some(a => a[0] === c.atiram)) cfg.atiram = c.atiram; if (typeof c.rajada === 'boolean') cfg.rajada = c.rajada; if (Number.isInteger(c.aliados) && c.aliados >= 0 && c.aliados <= ALIADO.max) cfg.aliados = c.aliados; for (const k in VIDAS) if (Number.isInteger(c[k]) && c[k] >= VIDAS[k][1] && c[k] <= VIDAS[k][2]) cfg[k] = c[k]; recordes = JSON.parse(localStorage.getItem('arsenal_goblins_recordes')) || {}; } catch { }
const qual = () => cfg.total + (cfg.chefe ? 'c' : '') + 'a' + cfg.atiram + (['vida', 'soldado', 'chefao'].some(k => cfg[k] !== VIDAS[k][0]) ? 'v' + cfg.vida + '_' + cfg.soldado + '_' + cfg.chefao : '') + (cfg.aliados ? 'r' + cfg.aliados + (cfg.aliado !== VIDAS.aliado[0] ? '_' + cfg.aliado : '') : ''), recordeAgora = () => +recordes[qual()] || 0, guardar = () => { try { localStorage.setItem('arsenal_goblins_escolha', JSON.stringify(cfg)); localStorage.setItem('arsenal_goblins_recordes', JSON.stringify(recordes)); } catch { } };
const quantos = i => { const a = Math.round(cfg.total * ONDAS[0].parte), b = Math.round(cfg.total * ONDAS[1].parte); return [a, b, cfg.total - a - b][i]; }, restam = () => faltam + (chefeVem ? 1 : 0) + goblins.filter(g => !g.morto).length;
let mArena, mCorpo, mPerna, mBraco, mClava, mPistola, mRaio, mBico, mBarra, mFundo, mPedra, mSombra, mRobo, mOrdem, mBala, mFlecha, mArco, mCapuz, mPonte, cx, hud, hVida, hTexto, bAtirar, mira, borda;
Object.defineProperty(A, 'emLuta', { get: () => fase === 'luta' || fase === 'contando' });
const lutando = () => fase === 'luta' || fase === 'contando', noJogo = () => M.noVR || !!M.aparelho;
const qDe = () => qMul(qAxis(Y, M.cam.yaw), qAxis(X, M.cam.pit));

/* energia de cada pistola: n = tiros, r = quanto já voltou do próximo (0 a 1) */
const nova = () => ({ n: PENTE, r: 0 }); let pente = nova(), dtAgora = .014, fila = 0, bModo;
/* 🟨 gasta um tiro */
function gastar(c) { c.n--; if (c.n <= 0) M.clank(.2, 1); }
/* 🟨 a energia volta sozinha, um tiro de cada vez */
function recarregar(c, dt) { if (c.n >= PENTE) { c.r = 0; return c; } c.r += dt / RECARGA; if (c.r >= 1) { c.r -= 1; c.n++; } return c; }
/* 🟨 cada aperto pede 1 tiro, ou a sequência. Devolve quantos tiros faltam sair */
function puxar(antes, c) { if (antes) return antes; if (!c.n) { M.som(200, .03); return 0; } return cfg.rajada ? RAJADA.tiros : 1; }
/* 🟨 troca entre 1 tiro e sequência de 3 */
function trocarModo() { cfg.rajada = !cfg.rajada; guardar(); mostrarModo(); M.som(cfg.rajada ? 620 : 460, .04); }
/* 🟩 mostra o modo no botão */
function mostrarModo() { bModo.textContent = cfg.rajada ? '3 tiros' : '1 tiro'; bModo.setAttribute('aria-label', 'Modo de tiro: ' + bModo.textContent); bModo.classList.toggle('tres', cfg.rajada); }

/* ============ 3. DESENHOS ============ */
/* 🟩 corpo do goblin, com os pés em y = 0 e a frente em +Z */
function corGoblin(b) {
  const pele = 0x66853a, couro = 0x5a3b22;
  b.mat(couro, .85).lathe([0, .36, 0], Y, [[0, .13], [.05, .18], [.2, .17], [.34, .13], [.38, .07]], 14);
  b.mat(0x2e2016, .8).lathe([0, .47, 0], Y, [[0, .176], [.045, .18]], 14); b.mat(0xb08a3a, .4, .8).box(0, .492, .178, .06, .05, .02, .006);
  b.mat(0x3d2817, .9).box(0, .33, .1, .17, .16, .03, .008).box(0, .33, -.1, .17, .16, .03, .008);
  b.mat(pele, .75).cyl([0, .7, 0], [0, .8, .02], .06, .055, 10); b.at([0, .93, .03], qAxis(X, 0), b => {
    b.ball([0, 0, 0], .165, 16).ball([0, -.07, .06], .115, 12); for (const s of [-1, 1]) { b.cyl([s * .13, .02, 0], [s * .39, .1, -.05], .062, .004, 9); b.ball([s * .062, .03, .135], .04, 9); }
    b.cyl([0, -.005, .15], [0, -.055, .27], .034, .014, 9); b.mat(0x4b6528, .8).box(0, .075, .145, .2, .028, .05, .01);
    b.mat(0xe8c64a, .35).ball([-.062, .028, .158], .026, 9).ball([.062, .028, .158], .026, 9); b.mat(0x15120c, .3).ball([-.06, .027, .179], .011, 7).ball([.06, .027, .179], .011, 7);
    b.mat(0x3a1a16, .8).box(0, -.1, .158, .13, .02, .03, .006); b.mat(0xe6dfc4, .5); for (const s of [-1, 1]) b.cyl([s * .045, -.1, .172], [s * .048, -.05, .182], .011, .002, 6);
    b.mat(0x6e7378, .45, .8, T.metal).lathe([0, .07, -.02], Y, [[0, .168], [.06, .15], [.11, .09], [.13, .01]], 14);
  });
  b.mat(0x6e7378, .45, .8, T.metal); for (const s of [-1, 1]) b.ball([s * .17, .68, 0], .075, 9);
}
/* 🟩 chão, cerca, portões, caixas e barris */
function desenharArena(b) {
  b.mat(0x6b5a43, .95, 0, T.espuma).box(0, CHAO - .035, MEIO + .1, 29.3, .07, FUNDURA + .6, .02);
  let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  b.mat(0x7f7a70, .9); for (let i = 0; i < 130; i++) { const x = (r() - .5) * 27, z = ZA + .4 + r() * (FUNDURA - 1), k = .05 + r() * .1; b.at([x, CHAO, z], qAxis(Y, r() * 6), b => b.box(0, k * .2, 0, k * 2.4, k * .7, k * 1.7, k * .25)); }
  /* cerca de troncos com ponta, no fundo e dos lados */
  const tora = (x, z, h) => { b.mat(r() > .5 ? 0x6a4526 : 0x5b3a20, .85); b.cyl([x, CHAO, z], [x, h, z], .122, .115, 7, 0); b.mat(0xa67c4c, .8).cyl([x, h, z], [x, h + .26, z], .115, .006, 7, 0); };
  for (let x = -XA; x <= XA + .01; x += .24) if (!PORTOES.some(p => p[1] === ZB && abs(x - p[0]) < .68)) tora(x, ZB + (r() - .5) * .04, 2 + r() * .3);
  for (const l of [-1, 1]) for (let z = ZA + .1; z < ZB - .1; z += .24) if (!PORTOES.some(p => p[1] !== ZB && abs(z - p[1]) < .68)) tora(l * XA, z, 1.5 + r() * .26 + (z - ZA) / FUNDURA * .5);
  b.mat(0x3b2716, .85).box(0, 1.5, ZB + .13, XA * 2, .1, .06, .01);
  /* portões: desenhados uma vez e virados para o lado certo */
  for (const [px, pz, g] of PORTOES) b.at([px, 0, pz], qAxis(Y, g - PI), b => {
    for (const l of [-1, 1]) { b.mat(0x4a2f1a, .85).box(l * .68, 1.15, -.04, .2, 2.2, .26, .02); b.mat(0xe2dcc6, .6).ball([l * .68, 2.36, -.1], .12, 10); b.mat(0x1a1510, .8).ball([l * .68 - .04, 2.37, -.205], .026, 7).ball([l * .68 + .04, 2.37, -.205], .026, 7); }
    b.mat(0x4a2f1a, .85).box(0, 2.17, -.04, 1.74, .2, .28, .02); b.mat(0x0e0b08, 1).box(0, 1.1, .2, 1.34, 2.1, .04, .005); b.mat(0x8f2b22, .9).ext([[-.3, 2.06], [.3, 2.06], [.3, 1.72], [0, 1.56], [-.3, 1.72]], .015, -.16);
  });
  for (const [x, z, , , , tipo] of COBERTURA) {
    if (tipo === 'caixas') for (const [dx, n] of [[-.3, 0], [.3, 0], [-.27, 1], [.31, 1], [.02, 2]]) { const y = .25 + n * .5 + CHAO - .01; b.mat(n & 1 ? 0x7d5831 : 0x8a6238, .8, 0, T.madeira).box(x + dx, y, z, .56, .49, .6, .01); b.mat(0x55391f, .8); for (const f of [-1, 1]) { for (const q of [-1, 1]) b.box(x + dx + q * .25, y, z + f * .3, .07, .5, .03, .005); b.box(x + dx, y + .215, z + f * .3, .56, .07, .03, .005).box(x + dx, y - .215, z + f * .3, .56, .07, .03, .005); } }
    else if (tipo === 'tronco') { b.mat(0x5b3a20, .9).cyl([x - .95, .36, z], [x + .95, .36, z], .27, .25, 16, 0); b.mat(0xb48a58, .8).cyl([x - .955, .36, z], [x - .95, .36, z], .25, .25, 16).cyl([x + .95, .36, z], [x + .955, .36, z], .235, .235, 16); b.mat(0x3b2716, .9); for (const l of [-1, 1]) b.box(x + l * .6, .13, z, .14, .12, .6, .01); }
    else { b.mat(0x7a5230, .75, 0, T.madeira).lathe([x, CHAO, z], Y, [[0, .27], [.22, .34], [.45, .36], [.68, .34], [.88, .27]], 20); b.mat(0x55595c, .4, .9, T.metal); for (const y of [.16, .7]) b.lathe([x, CHAO + y, z], Y, [[0, .345], [.05, .35]], 20); }
  }
  /* placar, em cima do portão do meio */
  b.mat(0x3b2716, .85).box(-2.6, 2.9, ZB, .16, 2.6, .16, .01).box(2.6, 2.9, ZB, .16, 2.6, .16, .01).box(0, 4.1, ZB - .05, 6.7, 1.72, .08, .02);
}
/* 🟥 ordena os triângulos de baixo para cima. Cada ponto tem 15 números; o segundo é a altura */
function porCamadas(b) { const l = []; for (let i = 0; i < b.i.length; i += 3) { const k = b.i.slice(i, i + 3); l.push([b.v[k[0] * 15 + 1] + b.v[k[1] * 15 + 1] + b.v[k[2] * 15 + 1], k]); } l.sort((p, q) => p[0] - q[0]); b.i = l.flatMap(q => q[1]); }
/* 🟩 pistola: cano em -Z, mão em 0 */
function desenharPistola(b) {
  b.mat(0xe4e2da, .35, .15).box(0, .055, -.07, .036, .05, .2, .01); b.mat(0x2a2d31, .5, .3).box(0, .03, -.05, .03, .02, .15, .005); b.at([0, -.022, .022], qAxis(X, .28), b => b.box(0, 0, 0, .031, .1, .044, .01));
  b.mat(0x2a2d31, .4, .6).cyl([0, .058, -.17], [0, .058, -.235], .014, .011, 14); b.mat(0x3f8fc4, .4, .1, 0, .25).cyl([0, .058, -.2], [0, .058, -.215], .0165, .0165, 14).box(0, .058, -.09, .038, .008, .1, .003); b.mat(0x2a2d31, .5, .3).box(0, .088, -.15, .005, .014, .012, .001); for (const s of [-1, 1]) b.box(s * .009, .088, .02, .005, .014, .012, .001);
  b.ring([0, .008, -.032], .014, .018, .008, 14);
}

/* ============ 4. IMPRIMIR E DESCARTAR ============ */
/* 🟨 começa a imprimir a arena */
function imprimir() {
  if (!noJogo()) return S.recado('Entre no jogo primeiro: feche a telinha e escolha Celular, PC ou VR.');
  const I = A.impressora; if (I && I.estado().fase !== 'parada') return S.recado('Espere a impressora terminar.'); if (fase !== 'nada') return;
  fase = 'indo'; t = 0; resultado = ''; A.jogoMontado = 'Arena dos goblins'; S.fechar(); if (M.ondeEstou !== 'galpao') window.sala.passarPorta();
}
/* 🟨 tira a arena do galpão */
function descartar() { fase = 'nada'; goblins = []; flechas = []; pedras = []; tiros = []; armas = []; lista = []; resultado = ''; delete A.jogoMontado; const c = LUGARES.galpao.cheio; for (let i = c.length - 1; i >= 0; i--) if (c[i].goblins) c.splice(i, 1); M.mexeu(); M.som(240, .06); pagina(); }

/* ============ 5. A LUTA ============ */
/* 🟥 leva você para o começo da arena */
function porNoLugar() {
  if (!M.noVR) { Object.assign(M.cam, { yaw: PI, pit: -.05, alvo: null }); M.cam.p[0] = COMECO[0]; M.cam.p[2] = COMECO[1]; return; }
  const r = window.sala.rig, g = PI - Math.atan2(-frente[0], -frente[2]), x = r.p[0] - olho[0], z = r.p[2] - olho[2]; r.p = [COMECO[0] + x * cos(g) + z * sin(g), r.p[1], COMECO[1] - x * sin(g) + z * cos(g)]; r.yaw += g;
}
/* 🟨 começa a luta, com vida cheia */
function comecar() {
  if (fase !== 'pronta') return; if (!noJogo()) return S.recado('Entre no jogo primeiro: feche a telinha e escolha Celular, PC ou VR.'); if (M.ondeEstou !== 'galpao') return S.recado('A arena está no galpão. Vá até lá para jogar.');
  if (M.prev.obj) M.casa(M.prev.obj); for (const h of window.sala.maos.values()) if (h.obj) M.soltar(h);
  S.fechar(); vida = cfg.vida; pontos = 0; onda = 0; goblins = []; flechas = []; pedras = []; tiros = []; resultado = ''; recarga = 0; fila = 0; abrirEm = 0; pente = nova(); for (const h of window.sala.maos.values()) { h.gobPente = nova(); h.gobFila = 0; } prepararOnda(); porNoLugar(); chamarAliados(); M.dica(M.noVR ? 'Aponte e aperte o gatilho, ou faça a pinça, para atirar.' : 'Mire com o meio da tela e toque em Atirar.');
}
function prepararOnda() { for (const a of aliados) { a.vida = min(cfg.aliado, a.caido ? Math.ceil(cfg.aliado / 2) : a.vida + Math.ceil(cfg.aliado * CURA)); a.caido = 0; } fase = 'contando'; t = 3.5; faltam = quantos(onda); faltamAtirar = Math.round(faltam * cfg.atiram); chefeVem = cfg.chefe && onda === ONDAS.length - 1; espera = 0; M.som(440, .07); }
/* 🟨 termina a luta */
function acabar(venceu) {
  fase = 'pronta'; aliados = []; fecharOrdens(); fila = 0; armas = []; goblins = goblins.filter(g => g.morto); tiros = []; flechas = []; pedras = []; const novo = pontos > recordeAgora(); if (novo) { recordes[qual()] = pontos; guardar(); }
  resultado = (venceu ? '🏆 Você venceu os goblins!' : '💀 Os goblins venceram desta vez.') + ' Pontos: ' + pontos + '.' + (novo ? ' Novo recorde!' : ''); M.som(venceu ? 660 : 160, .09); abrirEm = 1.6;
}
/* 🟨 faz um goblin sair do portão */
function nascer(chefe) {
  const o = ONDAS[onda], d = chefe ? CHEFE : o, perto = PORTOES.filter(p => { const q = hypot(p[0] - olho[0], p[1] - olho[2]); return q > 9 && q < 30; }), [x, z, g] = (perto.length ? perto : PORTOES)[random() * (perto.length || PORTOES.length) | 0], arco = !chefe && faltamAtirar > 0 && random() < faltamAtirar / (faltam + 1); if (arco) faltamAtirar--;
  goblins.push({ p: [x * .985, CHAO, min(z, ZB - .25)], g, sg: g, vida: chefe ? cfg.chefao : cfg.soldado, cheia: chefe ? cfg.chefao : cfg.soldado, esperaPedra: 1.5, anda: d.anda * (.9 + random() * .2), dano: d.dano, tam: d.tam || .95 + random() * .12, chefe, arco, passo: random() * 6, bate: 0, pausa: .4, recuo: 0, lado: random() < .5 ? 1 : -1, morto: 0, sai: .9 }); M.som(190, .05);
}
/* 🟥 a que distância uma linha bate numa caixa, tronco ou barril */
function naCaixa(o, d, perto) { for (const c of COBERTURA) { let a = 0, b = perto; const lo = [c[0] - c[2], 0, c[1] - c[3]], hi = [c[0] + c[2], c[4], c[1] + c[3]]; for (let i = 0; i < 3; i++) { const v = abs(d[i]) < 1e-6 ? 1e-6 : d[i], p = (lo[i] - o[i]) / v, q = (hi[i] - o[i]) / v; a = max(a, min(p, q)); b = min(b, max(p, q)); } if (a <= b && a > 0) perto = a; } return perto; }
/* 🟥 todos que os goblins podem atacar: você e os robôs de pé. p = lugar dos olhos */
const corpos = () => [{ p: olho, voce: true, alto: A.movimento?.alto || 0 }, ...aliados.filter(a => !a.caido).map(a => ({ p: [a.p[0], 1.66, a.p[2]], a, alto: 0 }))];
const ferir = (c, n) => c.voce ? levarDano(n) : ferirAliado(c.a, n);
/* 🟥 o goblin vai em quem está mais perto, sem ficar trocando toda hora */
function alvoDe(g, cs) { const dist = c => hypot(c.p[0] - g.p[0], c.p[2] - g.p[2]) - ((g.quer === (c.a || 'voce')) ? 1.5 : 0); const c = cs.reduce((m, q) => dist(q) < dist(m) ? q : m); g.quer = c.a || 'voce'; return c; }
/* 🟨 solta a flecha na direção do seu peito */
function soltarFlecha(g, eu) { const p = [g.p[0] + sin(g.g) * .35, g.p[1] + .74 * g.tam, g.p[2] + cos(g.g) * .35], d = norm(sub([eu[0], eu[1] - .35, eu[2]], p)); flechas.push({ p, d, t: 0 }); M.som(420, .05); }
/* 🟨 o chefe joga a pedra para onde você está: quem corre escapa */
function jogarPedra(g, eu) { const p = [g.p[0] + sin(g.g) * .5, g.p[1] + 1.75 * g.tam, g.p[2] + cos(g.g) * .5], fim = [eu[0], CHAO + .2, eu[2]], voo = clamp(hypot(fim[0] - p[0], fim[2] - p[2]) / 14, .9, 2.2), q = mul(sub(fim, p), 1 / voo); pedras.push({ p, v: [q[0], q[1] + 4.9 * voo, q[2]], fim, t: 0, caiu: 0 }); M.som(130, .08); }
/* 🟥 move as pedras: batem nas caixas, ou caem e machucam quem estiver perto */
function moverPedras(dt, cs) {
  for (const k of pedras) {
    k.t += dt; if (k.caiu) { k.caiu += dt; continue; } k.v[1] -= 9.8 * dt; const passo = mul(k.v, dt), n = len(passo) || .001, bateu = naCaixa(k.p, mul(passo, 1 / n), n + .25) < n + .25; k.p = add(k.p, passo); const chao = k.p[1] < CHAO + .25 && k.v[1] < 0, corpo = cs.find(({ p }) => hypot(k.p[0] - p[0], k.p[2] - p[2]) < .6 && k.p[1] > p[1] - 1.7 && k.p[1] < p[1] + .35);
    if (!bateu && !chao && !corpo) continue; k.caiu = .001; M.clank(.9, 0); M.som(90, .09); for (const c of cs) if (c === corpo || chao && hypot(k.p[0] - c.p[0], k.p[2] - c.p[2]) < PEDRA.raio && c.alto < .4) ferir(c, PEDRA.dano);
  }
  pedras = pedras.filter(k => k.caiu < .9);
}
/* 🟥 move as flechas e vê se acertaram você */
function moverFlechas(dt, cs) {
  for (const f of flechas) { const n = FLECHA.rapidez * dt; f.t += dt; if (naCaixa(f.p, f.d, n) < n || f.p[1] < CHAO || f.t > 4) { f.fim = 1; continue; } for (let k = 1; k <= 4; k++) { const q = add(f.p, mul(f.d, n * k / 4)); const c = cs.find(({ p }) => hypot(q[0] - p[0], q[2] - p[2]) < .26 && q[1] > p[1] - .95 && q[1] < p[1] + .14); if (c) { f.fim = 1; ferir(c, FLECHA.dano); break; } } f.p = add(f.p, mul(f.d, n)); }
  flechas = flechas.filter(f => !f.fim);
}
/* 🟥 move um goblin até você, desviando das caixas */
function andar(g, dt, quem) {
  const eu = quem.p;   const dx = eu[0] - g.p[0], dz = eu[2] - g.p[2], d = hypot(dx, dz) || 1, longe = .75 + .3 * g.tam; g.d = d; const de = [g.p[0], g.p[1] + .74 * g.tam, g.p[2]], ate = [eu[0], eu[1] - .35, eu[2]], l = len(sub(ate, de)), mirando = g.arco && !g.sai && d < FLECHA.longe && naCaixa(de, mul(sub(ate, de), 1 / l), l) >= l; g.esperaPedra = max(0, g.esperaPedra - dt); const arremessa = g.chefe && !g.sai && !g.esperaPedra && d > PEDRA.perto && d < PEDRA.longe; g.recuo = max(0, g.recuo - dt * 4); let quer = Math.atan2(dx, dz);
  g.sai = max(0, g.sai - dt); g.mexe = 0;
  if (g.bate > 0) { const antes = g.bate; g.bate -= dt; if (antes > .25 && g.bate <= .25) { if (g.pedra) jogarPedra(g, eu); else if (g.arco) soltarFlecha(g, eu); else if (d < longe + .35 && quem.alto < .4) ferir(quem, g.dano); else M.som(300, .02); } if (g.bate <= 0) g.pedra = false; if (g.bate <= 0) g.pausa = g.arco ? 1.5 + random() * 1.2 : .7 + random() * .5; }
  else { g.pausa = max(0, g.pausa - dt); if (arremessa) { g.pedra = true; g.bate = 1.5; g.esperaPedra = PEDRA.espera + 1.5; M.som(110, .07); } else if (mirando || d < longe) { if (!g.pausa) { g.bate = g.arco ? 1.2 : .9; M.som(150, .04); } } else {
    let vx = dx / d, vz = dz / d; if (g.sai) { vx = sin(g.sg); vz = cos(g.sg); } else for (const o of goblins) if (o !== g && !o.morto) { const a = g.p[0] - o.p[0], b = g.p[2] - o.p[2], q = hypot(a, b) || .01; if (q < .8) { vx += a / q * (.8 - q) * 2; vz += b / q * (.8 - q) * 2; } }
    const caixa = COBERTURA.find(c => abs(g.p[0] + vx * .25 - c[0]) < c[2] + .3 && abs(g.p[2] + vz * .25 - c[1]) < c[3] + .3); if (caixa) { const k = vx; vx = -vz * g.lado; vz = k * g.lado;  }
    const v = hypot(vx, vz) || 1, n = g.anda * dt; g.p[0] += vx / v * n; g.p[2] += vz / v * n; g.mexe = 1; g.passo += g.anda * dt * 6 / g.tam; if (caixa || g.sai) quer = Math.atan2(vx, vz);
  } }
  for (const c of COBERTURA) { const ax = g.p[0] - c[0], az = g.p[2] - c[1], mx = c[2] + .27, mz = c[3] + .27; if (abs(ax) < mx && abs(az) < mz) { if (mx - abs(ax) < mz - abs(az)) g.p[0] = c[0] + (ax < 0 ? -mx : mx); else g.p[2] = c[1] + (az < 0 ? -mz : mz); } }
  g.p[0] = clamp(g.p[0], .15 - XA, XA - .15); g.p[2] = clamp(g.p[2], ZA - .4, ZB - .2); let gira = quer - g.g; gira = Math.atan2(sin(gira), cos(gira)); g.g += gira * min(1, dt * 7);
}
/* 🟨 tira a sua vida */
function levarDano(n) { vida = max(0, vida - n); dor = 1; M.clank(.6, 0); M.som(120, .08); M.prev.pulso?.(1, 60); if (M.noVR) for (const h of window.sala.maos.values()) h.pulso(.8, 90); if (!vida) acabar(false); }
/* ---- robôs aliados ---- */
/* 🟨 põe os robôs ao seu lado, no começo da luta */
function chamarAliados() { aliados = Array.from({ length: cfg.aliados }, (_, i) => ({ i, p: [(i - (cfg.aliados - 1) / 2) * 1.35, CHAO, COMECO[1] + 1.9], g: 0, vida: cfg.aliado, ordem: 'seguir', posto: null, alvo: null, passo: i, mexe: 0, rec: .5 + i * .2, pente: nova(), lado: i % 2 ? 1 : -1, caido: 0, coice: 0 })); escolhido = -1; }
/* 🟨 tira a vida de um robô. Sem vida, ele cai e volta na próxima onda */
function ferirAliado(a, n) { if (a.caido) return; a.vida = max(0, a.vida - n); M.clank(.3, 1); if (!a.vida) { a.caido = .001; M.som(110, .07); if (escolhido === a.i) fecharOrdens(); } }
/* 🟨 dá a ordem a um robô, ou a todos */
function mandar(ordem) { for (const a of aliados) if (paraTodos || a.i === escolhido) { a.ordem = ordem; a.posto = ordem === 'defender' ? [a.p[0], a.p[2]] : null; } M.som(560, .05); fecharOrdens(); }
/* 🟥 escolhe em quem o robô atira e para onde ele anda */
function moverAliado(a, dt) {
  a.coice = max(0, a.coice - dt * 6); a.mexe = 0; if (a.caido) { a.caido += dt; return; } recarregar(a.pente, dt); a.rec = max(0, a.rec - dt);
  const boca = [a.p[0], 1.38, a.p[2]], vivos = goblins.filter(g => !g.morto && !g.sai), ve = g => { const q = sub([g.p[0], g.p[1] + .62 * g.tam, g.p[2]], boca), l = len(q) || 1; return naCaixa(boca, mul(q, 1 / l), l) >= l; }, perto = (x, z) => g => hypot(g.p[0] - x, g.p[2] - z);
  /* quem segue você cuida primeiro de quem está perto de você */
  const centro = a.ordem === 'seguir' ? perto(olho[0] * .5 + a.p[0] * .5, olho[2] * .5 + a.p[2] * .5) : perto(a.p[0], a.p[2]), dele = perto(a.p[0], a.p[2]), fila = vivos.sort((p, q) => centro(p) - centro(q)), alvo = a.alvo = fila.find(g => dele(g) < ALIADO.longe && ve(g)) || null;
  let fim = null, folga = .5; if (a.ordem === 'defender') { fim = a.posto; folga = .25; }
  else if (a.ordem === 'seguir') { const n = aliados.length, k = (n > 1 ? a.i / (n - 1) - .5 : .35) * 2.6, f = M.noVR ? Math.atan2(frente[0], frente[2]) : M.cam.yaw + PI, r = 2; fim = [olho[0] + sin(f + PI * .62 * Math.sign(k || 1) * max(.35, abs(k))) * r, olho[2] + cos(f + PI * .62 * Math.sign(k || 1) * max(.35, abs(k))) * r]; }
  else { const g = alvo || fila[0]; if (g) { const d = dele(g); if (!alvo || d > 7.5) fim = [g.p[0], g.p[2]]; else if (d < 3) fim = [a.p[0] * 2 - g.p[0], a.p[2] * 2 - g.p[2]]; } }
  let quer = alvo ? Math.atan2(alvo.p[0] - a.p[0], alvo.p[2] - a.p[2]) : a.g;
  if (fim) { const dx = fim[0] - a.p[0], dz = fim[1] - a.p[2], d = hypot(dx, dz); if (d > (a.andando ? folga * .4 : folga)) {
    a.andando = true; let vx = dx / d, vz = dz / d; const caixa = COBERTURA.find(c => abs(a.p[0] + vx * .3 - c[0]) < c[2] + .34 && abs(a.p[2] + vz * .3 - c[1]) < c[3] + .34); if (caixa) { const k = vx; vx = -vz * a.lado; vz = k * a.lado; }
    for (const q of [...aliados.filter(q => q !== a && !q.caido).map(q => q.p), olho]) { const x = a.p[0] - q[0], z = a.p[2] - q[2], l = hypot(x, z) || .01; if (l < .75) { vx += x / l * (.75 - l) * 2.5; vz += z / l * (.75 - l) * 2.5; } }
    const v = hypot(vx, vz) || 1, vel = a.ordem === 'seguir' && d > 2.5 ? ALIADO.corre : ALIADO.anda, n = min(vel * dt, d); a.p[0] += vx / v * n; a.p[2] += vz / v * n; a.mexe = 1; a.passo += vel * dt * 3.2; if (!alvo) quer = Math.atan2(vx, vz);
  } else a.andando = false; }
  for (const c of COBERTURA) { const ax = a.p[0] - c[0], az = a.p[2] - c[1], mx = c[2] + .3, mz = c[3] + .3; if (abs(ax) < mx && abs(az) < mz) { if (mx - abs(ax) < mz - abs(az)) a.p[0] = c[0] + (ax < 0 ? -mx : mx); else a.p[2] = c[1] + (az < 0 ? -mz : mz); } }
  a.p[0] = clamp(a.p[0], -AREA.x, AREA.x); a.p[2] = clamp(a.p[2], AREA.z0, AREA.z1); let gira = quer - a.g; gira = Math.atan2(sin(gira), cos(gira)); a.g += gira * min(1, dt * 9);
  if (!alvo || a.rec || !a.pente.n || abs(gira) > .35) return;
  a.rec = ALIADO.pausa * (.85 + random() * .3); a.coice = 1; gastar(a.pente); const cano = [a.p[0] + sin(a.g) * .85, 1.4, a.p[2] + cos(a.g) * .85], certo = random() < ALIADO.pontaria, erra = () => certo ? 0 : (random() < .5 ? -1 : 1) * (.45 + random() * .4), mira = [alvo.p[0] + erra(), alvo.p[1] + .62 * alvo.tam, alvo.p[2] + erra()], d = norm(sub(mira, cano)), ate = certo ? mira : add(cano, mul(d, naCaixa(cano, d, 20)));
  tiros.push({ a: cano, b: ate, t: 0, l: len(sub(ate, cano)) }); M.som(700, .014); if (certo) ferirGoblin(alvo, d);
}
/* 🟩 as três ordens: na tela, uma janelinha; no VR, uma página da telinha, que pausa a luta */
function botoesOrdem() { const a = aliados[escolhido]; return [...Object.entries(ORDENS).map(([k, o]) => { const b = botao(o[0], () => mandar(k)); const s = !paraTodos && a?.ordem === k; b.setAttribute('aria-pressed', s); if (s) b.classList.add('sim'); return b; }), (() => { const b = botao(paraTodos ? '✅ Ordem para todos os robôs' : '⬜ Ordem para todos os robôs', () => { paraTodos = !paraTodos; mostrarOrdens(); }, 'todos'); b.setAttribute('aria-pressed', paraTodos); return b; })()]; }
function mostrarOrdens() { const a = aliados[escolhido], nome = a ? 'Robô ' + (a.i + 1) + ' · vida ' + a.vida : 'Nenhum robô escolhido'; if (M.noVR) return cxOrdens.replaceChildren(el('h3', { textContent: nome }), ...(a ? botoesOrdem() : [el('p', { className: 'aj', textContent: 'Aponte para um robô e aperte o gatilho.' })])); popup.hidden = !a; if (a) popup.replaceChildren(el('div', { className: 'alto' }, [el('b', { textContent: nome }), botao('✕', fecharOrdens)]), ...botoesOrdem()); }
/* 🟨 abre as ordens do robô tocado */
function abrirOrdens(i) { if (!lutando() || !aliados[i] || aliados[i].caido) return; escolhido = i; paraTodos = false; M.som(480, .05); if (M.noVR) S.abrir('ordens'); else mostrarOrdens(); }
function fecharOrdens() { escolhido = -1; if (popup) popup.hidden = true; if (M.noVR && S.atual === 'ordens') S.fechar(); }
/* 🟥 o que o tiro acertou: { g, t } */
function acertar(o, d, folga) {
  let perto = naCaixa(o, d, 70), alvo = null;
  if (d[1] < 0) perto = min(perto, (CHAO - o[1]) / d[1]); if (d[2] > 0) perto = min(perto, max(0, (ZB - o[2]) / d[2])); if (abs(d[0]) > 1e-4) { const k = (Math.sign(d[0]) * XA - o[0]) / d[0]; if (k > 0 && o[1] + d[1] * k < 1.6) perto = min(perto, k); }
  for (const g of goblins) if (!g.morto) for (const [h, r] of [[.95, .24], [.55, .24], [.22, .18]]) { const c = [g.p[0], g.p[1] + h * g.tam, g.p[2]], k = dot(sub(c, o), d); if (k > 0 && k < perto && len(sub(c, add(o, mul(d, k)))) < r * g.tam + folga * min(k, 11)) { perto = k; alvo = g; } }
  return { g: alvo, t: perto };
}
/* 🟨 dispara: boca = ponta do cano; o e d = de onde e para onde você mira */
function atirar(boca, o, d, folga) {
  const r = acertar(o, d, folga), fim = add(o, mul(d, r.t)); tiros.push({ a: boca, b: fim, t: 0, l: len(sub(fim, boca)) }); M.som(820, .035); if (r.g) ferirGoblin(r.g, d);
}
/* 🟨 o goblin leva um tiro */
function ferirGoblin(g, d) {
  g.vida -= TIRO.forca; g.recuo = 1; if (!g.chefe) { g.p[0] += d[0] * .12; g.p[2] += d[2] * .12; } M.clank(.15, 0); if (g.vida <= 0) { g.morto = .001; pontos += g.chefe ? 50 : g.arco ? 15 : 10; M.som(150, .07); }
}

/* ============ 6. PLACAR E PÁGINA ============ */
/* 🟩 mostra vida, onda e pontos */
function placar() {
  const txt = fase === 'contando' ? 'Onda ' + (onda + 1) + ' em ' + Math.ceil(t) : 'Onda ' + (onda + 1) + ' de ' + ONDAS.length + ' · faltam ' + restam() + ' · ' + pontos + ' pts' + (aliados.length ? ' · 🤖' + aliados.filter(a => !a.caido).length : ''), chave = lutando() ? vida + txt : 'parado' + qual() + recordeAgora(); if (chave === textoAntes) return; textoAntes = chave;
  hVida.style.width = vida / cfg.vida * 100 + '%'; hVida.style.background = vida > cfg.vida * .35 ? '#4f9a4a' : '#c2452f'; hTexto.textContent = '❤ ' + vida + '   ' + txt;
  { const c = folha.getContext('2d'), w = folha.width, h = folha.height, escreve = (x, y, f, cor, larg) => { c.font = f; c.fillStyle = cor; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(x, w / 2, y, larg); }; c.fillStyle = '#1b1d14'; c.fillRect(0, 0, w, h); if (!lutando()) { escreve('ARENA DOS GOBLINS', h * .36, '58px ' + M.ST, '#f0c869', w - 40); escreve(cfg.total + ' goblins · recorde: ' + recordeAgora(), h * .74, '700 40px ' + M.SC, '#f2f0e6', w - 40); } else { escreve(txt, h * .32, '700 50px ' + M.SC, '#f2f0e6', w - 40); c.fillStyle = '#3a3d30'; c.fillRect(30, h * .6, w - 60, 40); c.fillStyle = vida > cfg.vida * .35 ? '#4f9a4a' : '#c2452f'; c.fillRect(30, h * .6, (w - 60) * vida / cfg.vida, 40); escreve('VIDA ' + vida, h * .6 + 22, '700 34px ' + M.SC, '#fff', w - 80); } folhaNova = true; }
}
/* 🟩 desenha a página na telinha, conforme o momento */
function pagina() {
  if (!cx) return; const p = (x, c = 'aj') => el('p', { className: c, textContent: x }), l = [], um = (x, f, c) => { const d = el('div', { className: 'fila' }, [botao(x, f, c)]); l.push(d); };
  l.push(p(resultado || { nada: 'A impressora monta a arena no galpão. Você luta com pistolas a laser.', indo: 'Indo para o galpão…', imprimindo: 'Imprimindo a arena…', pronta: 'A arena está pronta.', contando: 'Luta em pausa. Feche a telinha para continuar.', luta: 'Luta em pausa. Feche a telinha para continuar.' }[fase]));
  if (fase === 'nada' || fase === 'pronta') {
    const muda = f => () => { f(); guardar(); resultado = ''; pagina(); placar(); }, linha = l2 => { const d = el('div', { className: 'fila' }, l2); d.style.alignItems = 'center'; l.push(d); }, sim = (b, s, nome) => { b.setAttribute('aria-pressed', s); if (nome) b.setAttribute('aria-label', nome); if (s) b.classList.add('sim'); return b; };
    const n = el('b', { textContent: cfg.total + ' goblins' }); n.style.cssText = 'flex:2 1 110px;text-align:center;font-size:20px'; const me = botao('−', muda(() => { cfg.total = max(TOTAL.min, cfg.total - TOTAL.passo); })), ma = botao('+', muda(() => { cfg.total = min(TOTAL.max, cfg.total + TOTAL.passo); })); me.disabled = cfg.total <= TOTAL.min; ma.disabled = cfg.total >= TOTAL.max; me.setAttribute('aria-label', 'Menos goblins'); ma.setAttribute('aria-label', 'Mais goblins');
    l.push(p('Quantos goblins', 'rot')); linha([me, n, ma]); l.push(p('Quantos atiram flechas', 'rot')); linha(ATIRAM.map(([k, nome]) => sim(botao(nome, muda(() => { cfg.atiram = k; })), cfg.atiram === k))); const nr = el('b', { textContent: cfg.aliados === 1 ? '1 robô' : cfg.aliados ? cfg.aliados + ' robôs' : 'Nenhum' }), mr = botao('−', muda(() => { cfg.aliados = max(0, cfg.aliados - 1); })), pr = botao('+', muda(() => { cfg.aliados = min(ALIADO.max, cfg.aliados + 1); })); nr.style.cssText = n.style.cssText; mr.disabled = !cfg.aliados; pr.disabled = cfg.aliados >= ALIADO.max; mr.setAttribute('aria-label', 'Menos robôs aliados'); pr.setAttribute('aria-label', 'Mais robôs aliados'); l.push(p('Robôs aliados', 'rot')); linha([mr, nr, pr]);
    l.push(p('Vida', 'rot'), p('Nos goblins, a vida é quantos tiros eles aguentam. Toque no número para mudar.'));
    for (const [k, nome] of [['vida', 'Vida do usuário'], ['soldado', 'Vida dos soldados'], ['chefao', 'Vida do chefão'], ['aliado', 'Vida dos aliados']]) {
      const [, menor, maior] = VIDAS[k], i = el('input', { type: 'text', inputMode: 'numeric', autocomplete: 'off', maxLength: 4, value: cfg[k], id: 'gob-' + k }), r = el('label', { textContent: nome, htmlFor: i.id }), grava = () => { const n = parseInt(i.value.replace(/\D/g, ''), 10); if (!Number.isFinite(n)) return; cfg[k] = clamp(n, menor, maior); guardar(); if (fase === 'pronta') placar(); };
      i.style.cssText = 'flex:0 0 110px;width:110px;text-align:center;font-weight:700;font-size:20px'; r.style.flex = '1'; i.addEventListener('input', grava); i.addEventListener('change', () => { grava(); i.value = cfg[k]; }); linha([r, i]); l[l.length - 1].style.flexWrap = 'nowrap';
    }
    um('Voltar às vidas de fábrica', muda(() => { for (const k in VIDAS) cfg[k] = VIDAS[k][0]; }));
    l.push(p('Chefe na última onda', 'rot')); linha([sim(botao('Com chefe', muda(() => { cfg.chefe = true; })), cfg.chefe), sim(botao('Sem chefe', muda(() => { cfg.chefe = false; })), !cfg.chefe)]);
  }
  if (fase === 'nada') um('🖨️ Imprimir e jogar', imprimir, 'ok'); if (fase === 'imprimindo') um('⏩ Pular a impressão', () => { t = TEMPO; S.fechar(); }, 'ok'); if (fase === 'pronta') um(resultado ? '🔁 Jogar de novo' : '▶ Jogar', comecar, 'ok');
  if (lutando() && aliados.length) { l.push(p('Ordem para todos os robôs', 'rot')); for (const k in ORDENS) um(ORDENS[k][0], () => { paraTodos = true; mandar(k); S.fechar(); }); l.push(p('Luta', 'rot')); } if (lutando()) um('🔫 Modo de tiro: ' + (cfg.rajada ? '3 tiros' : '1 tiro'), () => { trocarModo(); pagina(); }); if (lutando()) { um('▶ Continuar', () => S.fechar(), 'ok'); um('⏹ Parar a luta', () => { resultado = 'Você parou a luta. Pontos: ' + pontos + '.'; fase = 'pronta'; goblins = []; flechas = []; pedras = []; tiros = []; armas = []; fila = 0; pagina(); }); } if (fase === 'pronta') um('🗑️ Descartar a arena', descartar);
  l.push(p('Recorde com estas escolhas: ' + recordeAgora() + ' pontos'), p('Como jogar', 'rot'), p('São 3 ondas, com até ' + JUNTOS + ' goblins ao mesmo tempo. O goblin de clava vale 10 pontos, o arqueiro, 15, e o chefe, 50. Quem passa de onda recupera ' + CURA * 100 + '% da vida.'), p('Os arqueiros usam capuz vermelho. Desvie da flecha ou fique atrás das caixas: por cima delas você ainda consegue atirar.'), p('De longe, o chefe joga uma pedra grande. O círculo no chão mostra onde ela vai cair: saia dali.'), p('Celular: o meio da tela é a mira. Toque em Atirar. PC: tecla F atira e G troca o modo.'), p('VR: uma pistola em cada mão. Aponte e aperte o gatilho, ou faça a pinça. Em cima da pistola, o risco verde mostra a sua vida, e o azul, a energia.'), p('A pistola guarda energia para ' + PENTE + ' tiros, e volta 1 tiro por segundo, sozinha. No VR, cada pistola tem a própria energia.'), p('Modo de tiro: 1 tiro ou sequência de 3 a cada toque. No celular, é o botão ao lado de Atirar. No VR, é o botão A ou X do controle, ou a telinha.'), p('Robôs aliados: toque num robô (no VR, aponte e aperte o gatilho) para mandar defender a posição, seguir você ou atacar. Defender vale para o lugar em que o robô está. O anel na cabeça mostra a ordem: amarelo defende, azul segue, vermelho ataca. Robô caído volta na próxima onda.'), p('Quando o goblin levanta a clava, dê um passo para trás ou pule. Pular na hora certa também escapa da flecha.')); cx.replaceChildren(...l);
}

/* ============ 7. LIGAR NO JOGO ============ */
const folha = Object.assign(document.createElement('canvas'), { width: 768, height: 192 }); let folhaNova = false, tex = null, prog = null, vao = null;
/* 🟥 o placar tem imagem própria: a folha de textos do jogo está cheia */
function desenharPlacar(VP) {
  if (M.ondeEstou !== 'galpao' || fase === 'nada' || fase === 'indo' || fase === 'imprimindo') return; const { gl } = M, antes = gl.getParameter(gl.CURRENT_PROGRAM);
  if (!prog) {
    const p = gl.createProgram(); for (const [tipo, x] of [[gl.VERTEX_SHADER, '#version 300 es\nlayout(location=0)in vec2 p;uniform mat4 uVP;out vec2 u;void main(){u=vec2(.5-p.x,.5-p.y);gl_Position=uVP*vec4(p.x*6.4,4.1+p.y*1.55,' + (ZB - .11).toFixed(2) + ',1.);}'], [gl.FRAGMENT_SHADER, '#version 300 es\nprecision mediump float;in vec2 u;uniform sampler2D uT;uniform float uF;out vec4 o;void main(){o=vec4(texture(uT,u).rgb*uF,1.);}']]) { const h = gl.createShader(tipo); gl.shaderSource(h, x); gl.compileShader(h); gl.attachShader(p, h); } gl.linkProgram(p);
    prog = { p, vp: gl.getUniformLocation(p, 'uVP'), t: gl.getUniformLocation(p, 'uT'), f: gl.getUniformLocation(p, 'uF') }; tex = gl.createTexture(); vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, .5, .5, -.5, -.5, .5, .5, -.5, .5]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); folhaNova = true;
  }
  gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, tex); if (folhaNova) { folhaNova = false; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, folha); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
  gl.useProgram(prog.p); gl.uniformMatrix4fv(prog.vp, false, VP); gl.uniform1i(prog.t, 5); gl.uniform1f(prog.f, window.sala.fade); gl.bindVertexArray(vao); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.enable(gl.CULL_FACE); gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(null); gl.useProgram(antes);
}
function criar() {
  mArena = M.mesh(b => { desenharArena(b); porCamadas(b); }); mCorpo = M.mesh(corGoblin); mPistola = M.mesh(desenharPistola);
  mPerna = M.mesh(b => { b.mat(0x66853a, .75).cyl([0, 0, 0], [0, -.2, .01], .068, .052, 10).cyl([0, -.2, .01], [0, -.35, 0], .052, .042, 10); b.mat(0x3d2817, .9).box(0, -.365, .04, .1, .06, .19, .02); });
  mBraco = M.mesh(b => b.mat(0x66853a, .75).cyl([0, 0, 0], [0, -.18, .03], .048, .04, 10).cyl([0, -.18, .03], [0, -.33, .1], .04, .034, 10).ball([0, -.35, .11], .047, 9));
  mClava = M.mesh(b => { b.mat(0x6a4526, .85).lathe([0, -.35, .02], Z, [[0, .018], [.3, .026], [.42, .06], [.56, .066], [.6, .03]], 12); b.mat(0x8d9296, .4, .9, T.metal); for (let i = 0; i < 6; i++) { const a = i * PI / 3; b.cyl([cos(a) * .055, -.35 + sin(a) * .055, .48], [cos(a) * .1, -.35 + sin(a) * .1, .48], .012, .001, 6); } });
  mRaio = M.mesh(b => b.mat(0x58a9dd, .5, 0, 0, .55).cyl([0, 0, 0], [0, 0, 1], .011, .011, 8)); mBico = M.mesh(b => { b.mat(0x55595c, .4, .8, T.metal).cyl([0, .12, 0], [0, 1, 0], .03, .03, 10); b.mat(0xc9a24a, .35, .8).cyl([0, 0, 0], [0, .12, 0], .012, .05, 12); });
  mPedra = M.mesh(b => { b.mat(0x85807a, .95, 0, T.espuma); for (const [x, y, z, r] of [[0, 0, 0, .34], [.13, .1, .05, .25], [-.14, -.06, .09, .25], [.02, -.12, -.14, .25], [-.06, .15, -.1, .22]]) b.ball([x, y, z], r, 9); });
  mSombra = M.mesh(b => b.at([0, 0, 0], qAxis(X, -PI / 2), b => b.mat(0x7a2a20, .9).ring([0, 0, 0], PEDRA.raio - .1, PEDRA.raio, .01, 36)));
  const casco = 0xd9dad4, junta = 0x24272a, peca = f => M.mesh(f);
  mRobo = { tronco: peca(b => {
    b.mat(casco, .35, .25).lathe([0, 1.02, 0], Y, [[0, .15], [.1, .19], [.3, .215], [.4, .17], [.44, .07]], 18).box(0, 1.27, .15, .26, .2, .09, .03).box(0, 1.24, -.17, .24, .3, .09, .03); b.mat(junta, .5, .5).lathe([0, .86, 0], Y, [[0, .13], [.06, .15], [.12, .12], [.17, .13]], 16).cyl([0, 1.44, 0], [0, 1.54, .01], .05, .05, 12);
    b.mat(casco, .35, .25).ball([0, 1.645, .01], .125, 18).box(0, 1.57, .05, .13, .07, .13, .025); b.mat(0x101418, .15, .3).box(0, 1.655, .105, .2, .07, .06, .022); b.mat(0x4a9ccc, .4, 0, 0, .35).box(0, 1.655, .137, .15, .018, .006, .003).box(0, 1.28, .197, .05, .05, .006, .003); b.mat(junta, .5, .5); for (const s of [-1, 1]) b.cyl([s * .115, 1.645, .01], [s * .14, 1.645, .01], .045, .04, 12).ball([s * .25, 1.38, 0], .075, 12);
  }), coxa: peca(b => { b.mat(casco, .35, .25).lathe([0, -.05, 0], [0, -1, 0], [[0, .085], [.1, .09], [.33, .06]], 12); b.mat(junta, .5, .5).ball([0, 0, 0], .075, 10).ball([0, -.43, 0], .06, 10); }),
  canela: peca(b => { b.mat(casco, .35, .25).lathe([0, -.04, 0], [0, -1, 0], [[0, .06], [.1, .075], [.33, .045]], 12); b.mat(junta, .6, .3).box(0, -.415, .05, .11, .07, .25, .025); }),
  braco: peca(b => { b.mat(casco, .35, .25).cyl([0, -.05, 0], [0, -.27, 0], .05, .042, 12).cyl([0, -.34, 0], [0, -.55, 0], .05, .036, 12); b.mat(junta, .5, .5).ball([0, -.3, 0], .048, 10).box(0, -.6, 0, .06, .1, .075, .02); }) };
  mOrdem = Object.fromEntries([['defender', 0xe0b02a], ['seguir', 0x3f8fc4], ['atacar', 0xb33a2c]].map(([k, c]) => [k, M.mesh(b => b.at([0, 0, 0], qAxis(X, -PI / 2), b => b.mat(c, .6, 0, 0, .25).ring([0, 0, 0], .1, .145, .03, 24)))]));
  mBala = M.mesh(b => b.mat(0x3f8fc4, .6, 0, 0, .3).box(.5, 0, 0, 1, .006, .002, .0005));
  mFlecha = M.mesh(b => { b.mat(0x8a6238, .8).cyl([0, 0, -.5], [0, 0, 0], .011, .011, 7); b.mat(0x9aa0a4, .35, .9).cyl([0, 0, 0], [0, 0, .09], .028, .001, 8); b.mat(0xb3362a, .8); for (let i = 0; i < 3; i++) b.at([0, 0, -.44], qAxis(Z, i * PI * 2 / 3), b => b.box(0, .03, 0, .004, .05, .11, .001)); });
  mArco = M.mesh(b => { b.mat(0x6a4526, .7).tube(Array.from({ length: 13 }, (_, i) => { const a = i / 6 - 1; return [0, -.43 + .14 * a * a, .11 + a * .4]; }), .015, 7); b.mat(0xd8d2bd, .8).cyl([0, -.29, -.29], [0, -.29, .51], .004, .004, 5); });
  mCapuz = M.mesh(b => b.mat(0x8f2b22, .9).lathe([0, .97, -.01], Y, [[0, .182], [.07, .172], [.14, .125], [.24, .035], [.3, .004]], 14).lathe([0, .74, 0], Y, [[0, .19], [.07, .14]], 14));
  mPonte = M.mesh(b => { b.mat(0xf2b90f, .45, .3).box(0, 5.1, 0, 29.4, .2, .26, .01); b.mat(0x3b3e36, .5, .6).box(0, 5.25, 0, 29.4, .1, .12, .01); });
  mBarra = M.mesh(b => b.mat(0x4f9a4a, .6, 0, 0, .3).box(.5, 0, 0, 1, .006, .002, .0005)); mFundo = M.mesh(b => b.mat(0x15171a, .7).box(0, 0, 0, .034, .01, .002, .0005));
  document.head.append(el('style', { textContent: `
#gobHud{position:fixed;left:50%;transform:translateX(-50%);top:calc(74px + env(safe-area-inset-top));width:min(360px,calc(100% - 40px));pointer-events:none;text-align:center;font:700 17px/1.3 Georgia,serif;color:#f7f2e0;text-shadow:0 1px 3px #000,0 0 6px #000;white-space:pre-wrap}
#gobHud div{height:12px;margin-bottom:5px;border:2px solid #0d0c0f;border-radius:6px;background:#2a2d24;overflow:hidden}#gobHud i{display:block;height:100%}
#gobMira{position:fixed;left:50%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;border:2px solid #f7f2e0cc;border-radius:50%;box-shadow:0 0 0 1px #0008,inset 0 0 0 1px #0008;pointer-events:none}#gobMira::after{content:"";position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px;border-radius:50%;background:#f7f2e0}
#gobBorda{position:fixed;inset:0;pointer-events:none;box-shadow:inset 0 0 70px 18px #8f2b22;opacity:0}
#hud #gobAtirar{position:fixed;right:calc(22px + env(safe-area-inset-right));bottom:calc(36px + env(safe-area-inset-bottom));width:112px;height:112px;padding:0 12px;border-radius:50%;font-size:21px;line-height:1.1;touch-action:none;-webkit-user-select:none;user-select:none}
body.gobCanhoto #hud #gobAtirar{right:auto;left:calc(22px + env(safe-area-inset-left))}
#gobOrdens{position:fixed;z-index:6;left:50%;transform:translateX(-50%);top:calc(132px + env(safe-area-inset-top));width:min(290px,calc(100% - 40px));display:flex;flex-direction:column;gap:7px;padding:10px;border:2px solid #c9a24a;border-radius:10px;background:#14251ff2;color:#f7f2e0;font:600 17px/1.2 Georgia,serif}#gobOrdens .alto{display:flex;align-items:center;justify-content:space-between;gap:8px}#hud #gobOrdens button{min-height:46px;padding:6px 12px;border:1.5px solid #c9a24a;border-radius:8px;background:#23423a;color:#f7f2e0;font:inherit;text-align:left}#hud #gobOrdens .alto button{min-width:46px;text-align:center}#hud #gobOrdens .sim{background:#1f5f86}#hud #gobOrdens .todos{font-size:15px;background:transparent}@media(max-height:480px){#gobOrdens{top:calc(8px + env(safe-area-inset-top));left:calc(150px + env(safe-area-inset-left));transform:none;gap:5px;padding:8px}#hud #gobOrdens button{min-height:42px}}
#hud #gobModo{position:fixed;right:calc(142px + env(safe-area-inset-right));bottom:calc(46px + env(safe-area-inset-bottom));width:66px;height:66px;min-height:0;padding:0 4px;border-radius:50%;font-size:16px;line-height:1.05;touch-action:none;-webkit-user-select:none;user-select:none}#hud #gobModo.tres{background:#1f5f86}body.gobCanhoto #hud #gobModo{right:auto;left:calc(142px + env(safe-area-inset-left))}@media(max-height:480px){#hud #gobModo{right:calc(156px + env(safe-area-inset-right));bottom:calc(122px + env(safe-area-inset-bottom))}body.gobCanhoto #hud #gobModo{left:calc(156px + env(safe-area-inset-left))}}
body.gobLuta #dica{top:calc(128px + env(safe-area-inset-top))}body.gobLuta #cMao{display:none}` }));
  hVida = el('i'); hTexto = el('span'); hud = el('div', { id: 'gobHud', hidden: true }, [el('div', {}, hVida), hTexto]); mira = el('div', { id: 'gobMira', hidden: true }); borda = el('div', { id: 'gobBorda' }); bAtirar = botao('Atirar', null); bAtirar.id = 'gobAtirar'; bAtirar.hidden = true;
  bModo = botao('', () => { M.audio(); trocarModo(); }); bModo.id = 'gobModo'; bModo.hidden = true; mostrarModo();
  bAtirar.addEventListener('pointerdown', e => { M.audio(); fila = puxar(fila, pente); try { bAtirar.setPointerCapture(e.pointerId); } catch { } }); popup = el('div', { id: 'gobOrdens', hidden: true }); popup.setAttribute('role', 'dialog'); popup.setAttribute('aria-label', 'Ordens do robô'); gid('hud').append(borda, hud, mira, bAtirar, bModo, popup);
  addEventListener('keydown', e => { if (!lutando() || S.aberta || e.code !== 'KeyF') return; e.preventDefault(); M.audio(); if (!e.repeat) fila = puxar(fila, pente); }); addEventListener('keydown', e => { if (lutando() && !S.aberta && e.code === 'KeyG' && !e.repeat) trocarModo(); });
}
/* 🟥 aqui a luta acontece */
function quadro(dt) {
  dtAgora = dt; const aqui = M.ondeEstou === 'galpao', tela = !M.noVR && lutando() && !S.aberta; for (const e of [hud, mira, bAtirar, bModo]) if (e.hidden === tela) e.hidden = !tela; document.body.classList.toggle('gobLuta', tela); document.body.classList.toggle('gobCanhoto', !!A.opcoes?.canhoto);
  if (M.noVR && lutando()) for (const [q, h] of window.sala.maos) { const a = !!q.gamepad?.buttons?.[4]?.pressed; if (a && !h.gobA) trocarModo(); h.gobA = a; }
  A.alcance = lutando() ? 30 : 0; if (!popup.hidden && !tela) fecharOrdens(); dor = max(0, dor - dt * 1.4); borda.style.opacity = tela ? dor * .45 : 0;
  if (fase === 'nada') return; if (!M.noVR) olho = M.cam.p; recarga = max(0, recarga - dt);
  if (fase === 'indo') { t += dt; if (aqui && t > .4) { A.impressora?.limparMesa?.(); fase = 'imprimindo'; t = 0; M.dica('Imprimindo a arena dos goblins…'); } else if (t > 6) descartar(); }
  else if (fase === 'imprimindo' && aqui) { const antes = t; t += dt; if ((antes * 3 | 0) !== (t * 3 | 0)) M.som(260 + t * 20, .012); M.mexeu(); if (t >= TEMPO) { fase = 'pronta'; for (const c of [...COBERTURA.map(c => [c[0], c[1], c[2] + .28, c[3] + .28]), [0, ZB, XA + .2, .4], [-XA, MEIO, .4, FUNDURA / 2], [XA, MEIO, .4, FUNDURA / 2]]) LUGARES.galpao.cheio.push({ x: c[0], z: c[1], mx: c[2], mz: c[3], goblins: 1 }); M.som(620, .08); placar(); pagina(); comecar(); } }
  else if (abrirEm > 0) { abrirEm -= dt; if (abrirEm <= 0 && fase === 'pronta') S.abrir('goblins'); }
  else if (lutando() && !aqui) { fase = 'pronta'; goblins = []; flechas = []; pedras = []; tiros = []; armas = []; resultado = 'Você saiu do galpão e a luta parou.'; }
  const pausa = S.aberta || !noJogo();
  if (!pausa && aqui) {
    if (fase === 'contando') { t -= dt; if (t <= 0) { fase = 'luta'; M.som(520, .08); } }
    if (fase === 'luta') {
      const o = ONDAS[onda], vivos = goblins.filter(g => !g.morto); espera -= dt; if (espera <= 0 && vivos.length < min(JUNTOS, o.juntos + (cfg.total / 20 | 0) - 1)) { if (faltam > 0) { faltam--; nascer(false); espera = .9; } else if (chefeVem) { chefeVem = false; nascer(true); } }
      const cs = corpos(); for (const g of vivos) { if (fase !== 'luta') break; andar(g, dt, alvoDe(g, cs)); } if (fase === 'luta') for (const a of aliados) moverAliado(a, dt); if (fase === 'luta') moverFlechas(dt, cs); if (fase === 'luta') moverPedras(dt, cs);
      if (fase === 'luta' && !faltam && !chefeVem && !goblins.some(g => !g.morto)) { if (onda + 1 < ONDAS.length) { flechas = []; pedras = []; onda++; vida = min(cfg.vida, vida + Math.ceil(cfg.vida * CURA)); prepararOnda(); } else acabar(true); }
    }
    for (const g of goblins) if (g.morto) g.morto += dt; goblins = goblins.filter(g => g.morto < 1.6); for (const s of tiros) s.t += dt; tiros = tiros.filter(s => s.t * TIRO.rapidez < s.l + .6);
    if (tela) { recarregar(pente, dt); const q = qDe(), m = trs(M.cam.p, q), d = norm(sub(mp(m, [0, 0, -1]), M.cam.p)), arma = mm(m, trs([.13, -.17, -.52 + recarga * .06])); armas = [[arma, pente]]; const bt = 'Atirar ' + pente.n; if (bAtirar.textContent !== bt) bAtirar.textContent = bt; if (!pente.n) fila = 0; if (fila && !recarga && lutando()) { fila--; recarga = fila ? RAJADA.entre : TIRO.pausa; gastar(pente); atirar(mp(arma, [0, .058, -.24]), M.cam.p, d, .035); } }
    sombraT -= dt; if (sombraT <= 0 && goblins.length) { sombraT = .05; M.mexeu(); }
  }
  if (!lutando()) armas = []; if (lutando() || textoAntes) placar(); juntarPecas(); if (M.noVR) armas = [];
}
/* 🟥 o que o motor desenha agora: [malha, lugar] */
function juntarPecas() {
  const l = lista = [], I = M.I4; if (fase === 'nada' || fase === 'indo') return;
  if (fase === 'imprimindo') {
    const k = min(1, t / TEMPO), n = (mArena.n / 3 * k | 0) * 3; if (n) l.push([{ vao: mArena.vao, n }, I]); const y = CHAO + k * k * 2.6, x = sin(t * 5.3) * 13.6, z = MEIO - cos(t * 1.4) * FUNDURA / 2; l.push([mPonte, trs([0, -.12, z])], [mBico, trs([x, y, z], [0, 0, 0, 1], [1, max(.5, 4.9 - y), 1])]); return;
  }
  l.push([mArena, I]);
  for (const g of goblins) {
    const cai = g.morto ? min(1, g.morto / .45) : 0, some = g.morto ? clamp((1.6 - g.morto) / .5, .01, 1) : 1, e = g.tam * some, bal = g.mexe && !g.morto ? sin(g.passo) : 0, corpo = mm(trs([g.p[0], g.p[1] + abs(bal) * .025 + cai * .12 * g.tam, g.p[2]], qMul(qAxis(Y, g.g), qAxis(X, -cai * cai * PI / 2 - g.recuo * .22)), [e, e, e]), I); l.push([mCorpo, corpo]);
    if (g.arco) l.push([mCapuz, corpo]); for (const s of [-1, 1]) l.push([mPerna, mm(corpo, trs([s * .085, .4, 0], qAxis(X, -s * bal * .55)))]); const esq = mm(corpo, trs([.2, .69, 0], qAxis(X, g.pedra ? (g.bate > .25 ? -2.9 : -1.2) : g.arco ? (g.bate > 0 ? -1.75 : -.9) : bal * .5 - .2))); l.push([mBraco, esq]); if (g.arco) l.push([mArco, esq]);
    if (g.pedra && g.bate > .25) l.push([mPedra, mm(corpo, trs([0, 1.5 + .12 * min(1, (1.5 - g.bate) * 2), .06], [0, 0, 0, 1], [.62, .62, .62]))]); const b = g.pedra ? (g.bate > .25 ? -2.9 : -1.2) : g.arco ? (g.bate > .25 ? -1.5 : -.5) : g.bate > 0 ? (g.bate > .35 ? -2.5 * min(1, (.9 - g.bate) / .35) : -2.5 + 2.3 * min(1, (.35 - g.bate) / .14)) : -.35 - bal * .35, br = mm(corpo, trs([-.2, .69, 0], qAxis(X, b))); l.push([mBraco, br]); if (!g.arco && !g.pedra) l.push([mClava, mm(br, trs([0, 0, .1]))]);
    if (!g.morto && g.vida < g.cheia) { const p = [g.p[0], g.p[1] + 1.32 * g.tam, g.p[2]], a = Math.atan2(olho[0] - p[0], olho[2] - p[2]), q = qAxis(Y, a), m = trs(p, q); l.push([mFundo, mm(m, trs([0, 0, -.004], [0, 0, 0, 1], [15, 5, 1]))], [mBarra, mm(m, trs([-.24, 0, 0], [0, 0, 0, 1], [.48 * g.vida / g.cheia, 5, 1]))]); }
  }
  if (lutando()) for (const a of aliados) {
    const nome = 'gob_ali_' + a.i, cai = min(1, a.caido / .5), s = a.mexe ? sin(a.passo) : 0, C = mm(trs([a.p[0], a.p[1] + abs(s) * .02 + cai * .16, a.p[2]], qMul(qAxis(Y, a.g), qAxis(X, -cai * cai * PI / 2))), I), vai = (m, lugar) => l.push([m, lugar, nome]); vai(mRobo.tronco, C);
    for (const k of [-1, 1]) { const q = k * s, coxa = mm(C, trs([k * .1, .88, 0], qAxis(X, -q * .6))); vai(mRobo.coxa, coxa); vai(mRobo.canela, mm(coxa, trs([0, -.43, 0], qAxis(X, a.mexe ? max(0, .25 - q * .55) : 0)))); }
    const pronto = a.alvo && a.pente.n ? -PI / 2 - a.coice * .18 : -.65, br = mm(C, trs([-.25, 1.38, 0], qMul(qAxis(Y, .18), qAxis(X, pronto)))); vai(mRobo.braco, br); vai(mRobo.braco, mm(C, trs([.25, 1.38, 0], qMul(qAxis(Y, -.55), qAxis(X, pronto + .12))))); vai(mPistola, mm(br, trs([0, -.62, .03], qMul(qAxis(X, PI / 2), qAxis(Y, PI)), [1.25, 1.25, 1.25])));
    if (!a.caido) { l.push([mOrdem[a.ordem], trs([a.p[0], 1.98, a.p[2]])]); if (a.vida < cfg.aliado) { const m = trs([a.p[0], 2.1, a.p[2]], qAxis(Y, Math.atan2(olho[0] - a.p[0], olho[2] - a.p[2]))); l.push([mFundo, mm(m, trs([0, 0, -.004], [0, 0, 0, 1], [15, 5, 1]))], [mBala, mm(m, trs([-.24, 0, 0], [0, 0, 0, 1], [.48 * a.vida / cfg.aliado, 5, 1]))]); } }
  }
  for (const k of pedras) {
    if (!k.caiu) { l.push([mSombra, trs([k.fim[0], CHAO + .012, k.fim[2]])], [mPedra, trs(k.p, qMul(qAxis(X, k.t * 4), qAxis(Z, k.t * 2)))]); continue; }
    const c = k.caiu, e = .34 * clamp((.9 - c) / .3, .01, 1); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + .4; l.push([mPedra, trs([k.p[0] + cos(a) * c * 1.7, max(CHAO + .07, k.p[1] + 2.4 * c - 4.9 * c * c), k.p[2] + sin(a) * c * 1.7], qAxis(X, c * 7 + i), [e, e, e])]); }
  }
  for (const f of flechas) l.push([mFlecha, trs(f.p, qMul(qAxis(Y, Math.atan2(f.d[0], f.d[2])), qAxis(X, -Math.asin(clamp(f.d[1], -1, 1)))))]);
  for (const s of tiros) { const d = norm(sub(s.b, s.a)), a = clamp(s.t * TIRO.rapidez - .6, 0, s.l), b = clamp(s.t * TIRO.rapidez, 0, s.l); if (b - a > .02) l.push([mRaio, trs(add(s.a, mul(d, a)), qMul(qAxis(Y, Math.atan2(d[0], d[2])), qAxis(X, -Math.asin(clamp(d[1], -1, 1)))), [1, 1, b - a])]); }
  /* nas costas da pistola: verde é a vida; azul, a munição (enche durante a recarga) */
  for (const [a, c] of armas) { l.push([mPistola, a]); const risco = (malha, z, k) => l.push([mFundo, mm(a, trs([0, .0845, z], qAxis(X, -PI / 2)))], [malha, mm(a, trs([-.015, .0855, z], qAxis(X, -PI / 2), [.03 * clamp(k, .01, 1), 1, 1]))]); if (M.noVR) risco(mBarra, .012, vida / cfg.vida); risco(mBala, -.004, (c.n + c.r) / PENTE); }
}
/* 🟥 no VR, a pistola de cada mão */
function mao(h) {
  if (!lutando() || !M.noVR || M.ondeEstou !== 'galpao' || !h.rp || h.obj) { h.gobAp = true; return; } if (S.aberta) { h.gobAp = true; return; }
  const c = recarregar(h.gobPente ||= nova(), dtAgora), arma = trs(h.p, h.rq); armas.push([arma, c]); if (h.loc || h.tp) { h.gobAp = true; return; }
  /* o alvo falso impede que o tiro aperte botões do galpão */
  const ali = aliados.findIndex(a => { if (a.caido) return false; const c = [a.p[0], 1.05, a.p[2]], k = dot(sub(c, h.rp), h.rd), q = add(h.rp, mul(h.rd, k)); return k > .3 && k < 20 && hypot(q[0] - c[0], q[2] - c[2]) < .3 && q[1] > .1 && q[1] < 1.85 && acertar(h.rp, h.rd, 0).t > k - .3; });
  if (ali >= 0 && !h.gobSeg) { h.alvo = 'gob_ali_' + ali; h.longe = hypot(aliados[ali].p[0] - h.rp[0], aliados[ali].p[2] - h.rp[2]); h.gobAp = true; return; }   /* apontando para um robô, o gatilho abre as ordens */
  h.alvo = 'gob_mira'; const ap = h.mao ? h.pin < (h.gobAp ? .034 : .02) : h.gat > (h.gobAp ? .25 : .5); h.longe = acertar(h.rp, h.rd, .02).t; h.gobT = max(0, (h.gobT || 0) - dtAgora);
  if (ap && !h.gobAp) h.gobFila = puxar(h.gobFila || 0, c); if (!c.n) h.gobFila = 0; h.gobSeg = ap; h.gobAp = ap;
  if (h.gobFila && !h.gobT) { h.gobFila--; h.gobT = h.gobFila ? RAJADA.entre : TIRO.pausa; gastar(c); atirar(mp(arma, [0, .058, -.24]), h.rp, h.rd, .02); h.pulso(.4, 30); }
}
/* você não sai da arena no meio da luta */
const desvia = (x, z, lugar) => lugar === 'galpao' && lutando() ? [clamp(x, -AREA.x, AREA.x), clamp(z, AREA.z0, AREA.z1)] : [x, z];
S.pagina({ id: 'ordens', nome: 'Ordens do robô', ordem: 9, montar(c) { cxOrdens = c; }, aoAbrir: () => { if (M.noVR) mostrarOrdens(); else cxOrdens.replaceChildren(el('p', { className: 'aj', textContent: 'Na luta, toque num robô para dar a ordem.' })); } });
S.pagina({ id: 'goblins', nome: 'Arena dos goblins', ordem: 3, montar(c) { cx = c; pagina(); }, aoAbrir: pagina });
{ const b = () => { const e = el('button', { type: 'button', textContent: '👺 Arena dos goblins' }); e.dataset.aba = 'goblins'; return e; }; gid('tela-inicio')?.querySelector('.grade')?.prepend(b()); const m = gid('tela-menu')?.querySelector('[data-aba=modelos]'); if (m) m.after(el('p', { textContent: 'JOGOS' }), b()); }
A.ligarMod({ nome: 'Arena dos goblins', criar, quadro, pecas: () => M.ondeEstou === 'galpao' ? lista : [], mao, desvia,
  fixos: () => !lutando() || M.ondeEstou !== 'galpao' ? [] : aliados.filter(a => !a.caido).map(a => ['gob_ali_' + a.i, [a.p[0] - .32, .05, a.p[2] - .32], [a.p[0] + .32, 1.85, a.p[2] + .32]]), usar(n) { if (n.startsWith('gob_ali_')) abrirOrdens(+n.slice(8)); },
  desenho(VP, e) { if (M.noVR) { olho = [...e]; frente = norm([VP[3], 0, VP[11]]); } desenharPlacar(VP); } });
/* para testes no console do navegador */
A.goblins = { passo: quadro, mao, abrirOrdens, mandar, imprimir, comecar, descartar, pular() { t = TEMPO; }, estado: () => ({ fase, vida, pontos, onda, faltam, goblins, tiros, flechas, pedras, pente, aliados, cfg, recorde: recordeAgora() }) };
})();
