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

  /* a carta ao lado do celular */
  function textos() {
    M.cell('useCelular', 560, 400, function (w, h) {
      M.ax.fillStyle = '#fff8dc'; M.ax.fillRect(0, 0, w, h);
      M.ax.strokeStyle = '#17180f'; M.ax.lineWidth = 10; M.ax.strokeRect(14, 14, w - 28, h - 28);
      M.tx('📱', w / 2, 62, '64px ' + M.SC, '#17180f');
      M.tx('USE O', w / 2, 150, '92px ' + M.ST, '#17180f', 'center', w - 40);
      M.tx('CELULAR', w / 2, 238, '92px ' + M.ST, '#17180f', 'center', w - 40);
      M.tx('Ele controla tudo:', w / 2, 318, '700 40px ' + M.SC, '#17180f', 'center', w - 40);
      M.tx('IA, impressora e jogos', w / 2, 362, '700 40px ' + M.SC, '#17180f', 'center', w - 40);
    });
  }

  /* móveis da parede superior, desenhados nas coordenadas do galpão */
  function desenharMoveis(b) {
    /* painel perfurado das ferramentas (centro x=-6.5) */
    b.mat(0x5a5f5b, .5, .5, T.perfurado).box(-2.6, 1.6, -6.91, 2.6, 1.16, .03, .002);
    b.mat(0x4d5a35, .45, .3);
    for (var s of [-1, 1]) b.box(-2.6 + s * 1.33, 1.6, -6.9, .06, 1.26, .09, .005);
    b.box(-2.6, 2.2, -6.9, 2.72, .06, .09).box(-2.6, 1, -6.9, 2.72, .05, .07);
    b.mat(0xffe2b0, .5, 0, T.lampada, .8).box(-2.6, 2.248, -6.64, 2.5, .012, .05, .003);
    /* bancada embaixo do painel */
    b.mat(0xc08a50, .55, 0, T.madeira).box(-2.6, .915, -6.56, 2.7, .07, .76, .006);
    b.mat(0x4d5a35, .45, .3);
    for (var x of [-3.85, -3.0, -2.2, -1.35]) for (var z of [-6.25, -6.87]) b.box(x, .44, z, .07, .88, .07, .006);
    b.box(-2.6, .3, -6.56, 2.5, .03, .62).box(-2.6, .86, -6.225, 2.6, .045, .03);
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
      b.mat(0x9fd8ff, .15, 0, 0, .85).box(0, 0, .014, .21, .44, .004, .002);
      b.mat(0xffffff, .3, 0, 0, .7).box(0, .1, .017, .15, .035, .002, .001).box(0, 0, .017, .15, .035, .002, .001).box(0, -.1, .017, .15, .035, .002, .001);
    });
    /* suporte do celular */
    b.mat(0x3a3d40, .45, .9).box(0, .83, -6.68, .3, .05, .12, .005);
    /* carta ao lado do celular */
    b.mat(0x4d5a35, .45, .3).box(1.25, 1.5, -6.94, 1.34, 1.0, .05, .008);
    b.mat(0xe9e6d8, .6); b.label('useCelular', [1.25, 1.5, -6.9], X, Y, 1.24);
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
        o.hp = [-3.75 + iRack * .38, o.hp[1], -6.74]; o.hq = Q0; iRack++;
      } else {
        if (o.hp[2] < -2.3) { o.placa = true; o.placaY = 1.45; }
        o.hp = [Math.max(-3.85, Math.min(-1.35, o.hp[0] * .72 - 2.6)), o.hp[1], -6.7];
      }
      o.p = o.hp.slice(); o.q = o.hq.slice(); o.st = 'home';
    }
    M.BAU.x = 3.55; M.BAU.z = -6.6;
    mMoveis = M.mesh(desenharMoveis);
    /* sólidos: bancada, mesa e faixa de controle onde não se pisa */
    var G = M.LUGARES.galpao;
    G.caixas.push([[-3.95, 0, -6.94], [-1.25, .95, -6.18]]);
    G.caixas.push([[2.2, 0, -6.92], [2.8, 1.05, -6.32]]);
    G.caixas.push([[2.95, 0, -6.94], [4.15, .8, -6.26]]);
    G.caixas.push([[ -.75, 0, -6.95], [.75, .8, -6.15]]);
    G.cheio.push({ x: -2.6, z: -6.56, mx: 1.6, mz: .65 });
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
  function quadro() {
    if (!celular) return;
    var ligado = !!celular.on;
    if (ligado && !celularEstavaLigado && celular.st === 'held') abrirTelinha();
    celularEstavaLigado = ligado;
  }

  A.ligarMod({
    nome: 'Galpão único',
    textos: textos,
    criar: criar,
    quadro: quadro,
    pecas: function () { return mMoveis ? [[mMoveis, I4]] : []; },
    fixos: function () { return [['celular_mesa', [-.5, .72, -6.98], [.5, 1.42, -6.2]]]; },
    usar: function (n) { if (n === 'celular_mesa') abrirTelinha(); }
  });
})();
