/*
==============================================
🏭 MOD: GALPÃO ÚNICO
==============================================

🎯 PARA QUE SERVE
Tira o Arsenal: fica só o galpão, sem
porta e sem troca de lugar. Tudo fica
colado na parede superior (z = -7):
painel de ferramentas, baú, mesa com o
celular bem visível, carta "USE O CELULAR"
e o robô fixo. Tocar no celular da mesa
abre a telinha: é ele que controla tudo.

📄 COMO FUNCIONA
> As ferramentas que moravam no Arsenal
  mudam de casa para a parede superior.
> O baú fica na parede superior, à esquerda.
> A impressora continua no centro do galpão.
==============================================
*/
(function () {
  'use strict';
  if (!window.ARSENAL) return;
  var A = window.ARSENAL, M = A.motor;
  var B = M.B, T = M.T, X = M.X, Y = M.Y, Z = M.Z, Q0 = M.Q0, I4 = M.I4;
  var trs = M.trs, qAxis = M.qAxis, qMul = M.qMul;
  var mMoveis = null, celular = null, celularEstavaLigado = false;

  /* letras em blocos 3x5: geometria própria, sem atlas */
  var FONTE={
    U:['# #','# #','# #','# #','###'],S:['###','#  ','###','  #','###'],
    E:['###','#  ','## ','#  ','###'],O:['###','# #','# #','# #','###'],
    C:['###','#  ','#  ','#  ','###'],L:['#  ','#  ','#  ','#  ','###'],
    A:[' # ','# #','###','# #','# #'],R:['## ','# #','## ','# #','# #'],
    M:['# #','###','###','# #','# #'],N:['# #','## #','# ##','# #','# #'],
    I:['###',' # ',' # ',' # ','###'],J:['  #','  #','  #','# #',' # '],
    G:['###','#  ','# #','# #','###'],' ':['   ','   ','   ','   ','   ']};
  function letras(b,texto,cx,cy,z,cel,cor){
    var larg=texto.length*4*cel-cel, x0=cx-larg/2;
    b.mat(cor,.5,0,0,.25);
    for(var i=0;i<texto.length;i++){
      var gl=FONTE[texto[i]]||FONTE[' '];
      for(var r=0;r<5;r++)for(var c=0;c<3;c++)
        if(gl[r][c]==='#')b.box(x0+i*4*cel+c*cel,cy+(2-r)*cel,z,cel*.92,cel*.92,.02,.001);
    }
  }

  /* móveis da parede superior, desenhados nas coordenadas do galpão */
  function desenharMoveis(b) {
    /* painel perfurado das ferramentas (centro x=-1.9, conjunto x -3.2..3.2) */
    b.mat(0x5a5f5b, .5, .5, T.perfurado).box(-1.9, 1.6, -6.91, 2.0, 1.16, .03, .002);
    b.mat(0x4d5a35, .45, .3);
    for (var s of [-1, 1]) b.box(-1.9 + s * 1.03, 1.6, -6.9, .06, 1.26, .09, .005);
    b.box(-1.9, 2.2, -6.9, 2.12, .06, .09).box(-1.9, 1, -6.9, 2.12, .05, .07);
    b.mat(0xffe2b0, .5, 0, T.lampada, .8).box(-1.9, 2.248, -6.64, 1.9, .012, .05, .003);
    /* bancada embaixo do painel */
    b.mat(0xc08a50, .55, 0, T.madeira).box(-1.9, .915, -6.56, 2.1, .07, .76, .006);
    b.mat(0x4d5a35, .45, .3);
    for (var x of [-2.85, -2.2, -1.6, -.95]) for (var z of [-6.25, -6.87]) b.box(x, .44, z, .07, .88, .07, .006);
    b.box(-1.9, .3, -6.56, 1.9, .03, .62).box(-1.9, .86, -6.225, 2.0, .045, .03);
    /* plaquinhas das ferramentas no painel */
    for (var o of M.obs) if (o.placa) { b.mat(0xe9e6d8, .6); b.label(o.nome, [o.hp[0], o.placaY, -6.888], X, Y, .2); }
    /* mesa do celular, no centro da parede */
    b.mat(0xc08a50, .55, 0, T.madeira).box(0, .775, -6.55, 1.5, .05, .8, .006);
    b.mat(0x4d5a35, .45, .3);
    for (var mx of [-.68, .68]) for (var mz of [-6.85, -6.25]) b.box(mx, .375, mz, .05, .75, .05, .005);
    b.box(0, .72, -6.85, 1.3, .06, .03).box(0, .72, -6.25, 1.3, .06, .03);
    /* celular grande e aceso em cima da mesa, bem visível */
    b.at([0, 1.04, -6.62], qAxis(X, -.28), function (b) {
      b.mat(0x2a2e33, .35, .6).box(0, 0, 0, .24, .48, .026, .01);
      b.mat(0x123a5c, .15, 0, 0, .9).box(0, 0, .014, .21, .44, .004, .002);
      b.mat(0xf2b90f, .3, 0, 0, .8).box(0, .185, .017, .19, .04, .002, .001);
      b.mat(0x2fbf71, .3, 0, 0, .8).box(-.055, .09, .017, .075, .075, .002, .001);
      b.mat(0x3fa7ff, .3, 0, 0, .8).box(.055, .09, .017, .075, .075, .002, .001);
      b.mat(0xff7a45, .3, 0, 0, .8).box(-.055, -.02, .017, .075, .075, .002, .001);
      b.mat(0xb07fff, .3, 0, 0, .8).box(.055, -.02, .017, .075, .075, .002, .001);
      b.mat(0xffffff, .3, 0, 0, .85).box(0, -.13, .017, .16, .045, .002, .001);
      b.mat(0xffffff, .3, 0, 0, .85).box(0, -.185, .017, .1, .02, .002, .001);
    });
    /* suporte do celular */
    b.mat(0x3a3d40, .45, .9).box(0, .83, -6.68, .3, .05, .12, .005);
    /* carta ao lado do celular, inteira e limpa: nada pendurado na frente */
    b.mat(0x4d5a35, .45, .3).box(1.05, 1.6, -6.95, 1.3, 1.14, .05, .008);
    b.mat(0xfff8dc, .55, 0, 0, .35).box(1.05, 1.6, -6.915, 1.22, 1.04, .03, .005);
    letras(b, 'USE O', 1.05, 1.87, -6.885, .052, 0x17180f);
    letras(b, 'CELULAR', 1.05, 1.43, -6.885, .04, 0x17180f);
    b.mat(0xf2b90f, .5, 0, 0, .5).box(1.05, 1.16, -6.885, .95, .05, .02, .002);
    /* base do robô, colada na parede, à direita da carta */
    b.mat(0x4d5a35, .45, .3).box(2.05, .5, -6.62, .45, 1.0, .55, .01);
    b.mat(0xf2b90f, .5).box(2.05, 1.02, -6.62, .52, .05, .62, .008);
    /* interruptor das luzes na parede */
    b.mat(0xf2b90f, .45).box(-3.15, 1.3, -6.93, .16, .2, .07, .012);
    /* faixa no chão marcando a parede de controle */
    b.mat(0xf2b90f, .6, 0, T.zebra).box(0, .002, -5.9, 6.4, .004, .09);
  }

  function criar() {
    /* TODAS as ferramentas mudam para a parede superior do galpao.
       No codigo base elas nascem com lar/cen 'galpao' mas nas
       coordenadas do painel antigo (z=-2,4): sem mover, ficam
       flutuando no meio do galpao, na frente da carta. */
    var rack = ['Marreta', 'Machado', 'Pé de cabra', 'Picareta', 'Corta-vergalhão', 'Chave grifo', 'Pá'];
    var pegs = ['Martelo', 'Marreta de borracha', 'Chave inglesa', 'Chave 19', 'Chave 17', 'Chave 13', 'Chave 10',
      'Alicate universal', 'Alicate de corte', 'Fenda 1/4', 'Fenda 3/16', 'Phillips 2', 'Serrote'];
    var iRack = 0, iPeg = 0, iBancada = 0, iGaveta = 0;
    for (var o of M.obs) {
      o.lar = 'galpao'; o.cen = 'galpao';
      if (o.nome === 'Celular') {
        celular = o;
        o.hp = [0, .92, -6.5]; o.hq = qMul(qAxis(Y, .18), qAxis(X, -.5)); o.on = 1;
      } else if (rack.indexOf(o.nome) >= 0) {
        /* ferramentas longas: fileira de baixo do painel, a esquerda */
        o.hp = [-2.72 + iRack * .27, 1.18, -6.74]; o.hq = Q0; iRack++;
      } else if (pegs.indexOf(o.nome) >= 0) {
        /* ferramentas do painel: fileira de cima, so na esquerda
           (x -2,78..-1,02), longe da carta (x 0,3..1,8) */
        o.hp = [-2.78 + iPeg * .147, 1.9, -6.8];
        o.placa = true; o.placaY = 1.58; iPeg++;
      } else if (o.nome === 'Nível') {
        o.hp = [-1.9, 2.08, -6.8]; o.placa = false;
      } else if (o.gaveta) {
        o.hp = [-2.55 + iGaveta * .65, .55, -6.56]; o.hq = Q0; iGaveta++;
      } else {
        /* furadeira, lanterna, trena e qualquer outro objeto:
           em cima da bancada do painel, a esquerda */
        o.hp = [-2.6 + (iBancada % 5) * .35, .99, -6.5 - Math.floor(iBancada / 5) * .2];
        o.placa = false; iBancada++;
      }
      o.p = o.hp.slice(); o.q = o.hq.slice(); o.st = 'home';
    }
    /* zona livre total na frente da carta: x 0,3..1,8, y 0,9..2,3,
       qualquer z entre a parede e o nascimento. Nenhum objeto,
       ferramenta ou plaquinha nesse retangulo. */
    var iCarta = 0;
    for (var q of M.obs) {
      if (q === celular || !q.hp) continue;
      if (q.hp[0] > .3 && q.hp[0] < 1.8 && q.hp[1] > .9 && q.hp[1] < 2.3 && q.hp[2] > -7.05) {
        q.placa = false;
        q.hp = [-2.7 + (iCarta % 6) * .32, .98, -6.45 - Math.floor(iCarta / 6) * .22];
        q.p = q.hp.slice(); q.st = 'home'; iCarta++;
      }
    }
    /* nasce mais perto da parede de controle: z=2,2 (antes 3,2).
       Retrato 540x1170, FOV 1,55: distancia a parede 9,2 m,
       meia-largura visivel 4,16 m; conjunto x -3,2..3,2 cabe
       com margem de 0,96 m de cada lado. */
    M.LUGARES.galpao.chega = [0, 2.2];
    M.LUGARES.galpao.vr0 = [0, 0, 2.2];
    if (M.cam && M.cam.p) M.cam.p = [0, 1.62, 2.2];
    M.BAU.x = 2.9; M.BAU.z = -6.6;
    mMoveis = M.mesh(desenharMoveis);
    /* sólidos: bancada, mesa e faixa de controle onde não se pisa */
    var G = M.LUGARES.galpao;
    G.caixas.push([[-2.95, 0, -6.94], [-.85, .95, -6.18]]);
    G.caixas.push([[1.82, 0, -6.92], [2.28, 1.05, -6.32]]);
    G.caixas.push([[2.32, 0, -6.94], [3.48, .8, -6.26]]);
    G.caixas.push([[ -.75, 0, -6.95], [.75, .8, -6.15]]);
    G.cheio.push({ x: -1.9, z: -6.56, mx: 1.25, mz: .65 });
    G.cheio.push({ x: 0, z: -6.55, mx: 1.05, mz: .7 });
    G.cheio.push({ x: M.BAU.x, z: M.BAU.z, mx: M.BAU.mx + .35, mz: M.BAU.mz + .35 });
  }

  function abrirTelinha() {
    try {
      if (window.PAINEL && PAINEL.tela && PAINEL.tela.abrir) { PAINEL.tela.abrir('inicio'); return; }
    } catch (e) { /* cai para o botão da primeira tela */ }
    var b = document.getElementById('arsInicio');
    if (b) b.click(); else M.dica('A telinha ainda está carregando.');
  }

  /* se usar o celular pegável, abre a telinha também */
  var hudArrumado = false;
  function arrumarHud() {
    if (hudArrumado) return;
    var hud = document.getElementById('hud');
    if (!hud || hud.hidden) return;
    var joy = document.getElementById('joy');
    if (joy) {
      joy.hidden = false;
      if (!joy.style.left) joy.style.left = 'calc(88px + env(safe-area-inset-left))';
      if (!joy.style.top) joy.style.top = 'calc(100% - 96px - env(safe-area-inset-bottom))';
    }
    var botoes = document.querySelectorAll('#hud button, body > button');
    for (var i = 0; i < botoes.length; i++) {
      var t = (botoes[i].textContent || '').trim();
      if (t === 'Correr' || t === 'Pular') botoes[i].hidden = false;
    }
    hudArrumado = true;
  }

  var spawnAjustado = false;
  function quadro() {
    arrumarHud();
    /* ao entrar no jogo, aproxima o nascimento para z=2,2 */
    var hud = document.getElementById('hud');
    if (hud && !hud.hidden) {
      if (!spawnAjustado && M.cam && M.cam.p && M.cam.p[2] > 2.6) M.cam.p[2] = 2.2;
      spawnAjustado = true;
    } else spawnAjustado = false;
    /* robô fixo em x=2.05: o mod do ajudante o põe em 2.5 a cada quadro;
       este mod roda depois dele e corrige a posição antes de desenhar */
    try { var r = A.ajudante && A.ajudante.estado && A.ajudante.estado().robo; if (r) { r[0] = 2.05; r[1] = 1.24; r[2] = -6.62; } } catch (e) {}
    if (!celular) return;
    var ligado = !!celular.on;
    if (ligado && !celularEstavaLigado && celular.st === 'held') abrirTelinha();
    celularEstavaLigado = ligado;
  }

  A.ligarMod({
    nome: 'Galpão único',
    criar: criar,
    quadro: quadro,
    pecas: function () { return mMoveis ? [[mMoveis, I4]] : []; },
    fixos: function () { return [['celular_mesa', [-.5, .72, -6.98], [.5, 1.42, -6.2]]]; },
    usar: function (n) { if (n === 'celular_mesa') abrirTelinha(); }
  });
})();
