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
    /* painel perfurado das ferramentas (centro x=-6.5) */
    b.mat(0x5a5f5b, .5, .5, T.perfurado).box(-2.3, 1.6, -6.91, 2.6, 1.16, .03, .002);
    b.mat(0x4d5a35, .45, .3);
    for (var s of [-1, 1]) b.box(-2.3 + s * 1.33, 1.6, -6.9, .06, 1.26, .09, .005);
    b.box(-2.3, 2.2, -6.9, 2.72, .06, .09).box(-2.3, 1, -6.9, 2.72, .05, .07);
    b.mat(0xffe2b0, .5, 0, T.lampada, .8).box(-2.3, 2.248, -6.64, 2.5, .012, .05, .003);
    /* bancada embaixo do painel */
    b.mat(0xc08a50, .55, 0, T.madeira).box(-2.3, .915, -6.56, 2.7, .07, .76, .006);
    b.mat(0x4d5a35, .45, .3);
    for (var x of [-3.55, -2.7, -1.9, -1.05]) for (var z of [-6.25, -6.87]) b.box(x, .44, z, .07, .88, .07, .006);
    b.box(-2.3, .3, -6.56, 2.5, .03, .62).box(-2.3, .86, -6.225, 2.6, .045, .03);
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
    /* carta ao lado do celular */
    b.mat(0x4d5a35, .45, .3).box(1.25, 1.6, -6.95, 1.44, 1.1, .05, .008);
    b.mat(0xfff8dc, .55, 0, 0, .35).box(1.25, 1.6, -6.915, 1.34, 1.0, .03, .005);
    letras(b, 'USE O', 1.25, 1.86, -6.885, .058, 0x17180f);
    letras(b, 'CELULAR', 1.25, 1.42, -6.885, .044, 0x17180f);
    b.mat(0xf2b90f, .5, 0, 0, .5).box(1.25, 1.16, -6.885, 1.1, .05, .02, .002);
    /* base do robô, colada na parede, à direita da carta */
    b.mat(0x4d5a35, .45, .3).box(2.5, .5, -6.62, .55, 1.0, .55, .01);
    b.mat(0xf2b90f, .5).box(2.5, 1.02, -6.62, .62, .05, .62, .008);
    /* interruptor das luzes na parede */
    b.mat(0xf2b90f, .45).box(-4.15, 1.3, -6.93, .16, .2, .07, .012);
    /* faixa no chão marcando a parede de controle */
    b.mat(0xf2b90f, .6, 0, T.zebra).box(0, .002, -5.9, 8.6, .004, .09);
  }

  function criar() {
    /* ferramentas do Arsenal mudam para a parede superior do galpão */
    var rack = ['Marreta', 'Machado', 'Pé de cabra', 'Picareta', 'Corta-vergalhão', 'Chave grifo', 'Pá'];
    var iRack = 0;
    for (var o of M.obs) {
      if (o.lar !== 'arsenal') continue;
      o.lar = 'galpao'; o.cen = 'galpao';
      if (o.nome === 'Celular') {
        celular = o;
        o.hp = [0, .92, -6.5]; o.hq = qMul(qAxis(Y, .18), qAxis(X, -.5)); o.on = 1;
      } else if (rack.indexOf(o.nome) >= 0) {
        o.hp = [-3.45 + iRack * .38, o.hp[1], -6.74]; o.hq = Q0; iRack++;
      } else {
        if (o.hp[2] < -2.3) { o.placa = true; o.placaY = 1.45; }
        o.hp = [Math.max(-3.85, Math.min(-1.35, o.hp[0] * .72 - 2.6)), o.hp[1], -6.7];
      }
      o.p = o.hp.slice(); o.q = o.hq.slice(); o.st = 'home';
    }
    M.BAU.x = 3.3; M.BAU.z = -6.6;
    mMoveis = M.mesh(desenharMoveis);
    /* sólidos: bancada, mesa e faixa de controle onde não se pisa */
    var G = M.LUGARES.galpao;
    G.caixas.push([[-3.65, 0, -6.94], [-.95, .95, -6.18]]);
    G.caixas.push([[2.2, 0, -6.92], [2.8, 1.05, -6.32]]);
    G.caixas.push([[2.7, 0, -6.94], [3.9, .8, -6.26]]);
    G.caixas.push([[ -.75, 0, -6.95], [.75, .8, -6.15]]);
    G.cheio.push({ x: -2.3, z: -6.56, mx: 1.6, mz: .65 });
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

  function quadro() {
    arrumarHud();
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
