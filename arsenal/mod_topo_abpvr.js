/*
==============================================
☰ MOD: TOPO ABPVR
==============================================

🎯 PARA QUE SERVE
Troca o menu da parte superior do Arsenal
pelo menu do abpvr: barra no topo com
Menu, IA, Jogos, Amigos e Tela, e a tela
de entrada "Onde você vai jogar?".

📄 COMO LIGA
> Menu: abre a telinha do Arsenal.
> IA: abre a telinha já no Chat.
> Jogos: etapa 2 (trazer do abpvr).
> Amigos: etapa 3 (trazer do abpvr).
> Tela: entra e sai da tela cheia.
A telinha antiga continua existindo por
trás; só quem chama é a barra nova.
==============================================
*/
(function () {
  'use strict';
  var gid = function (i) { return document.getElementById(i); };

  /* ---------- visual, igual ao topo do abpvr ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '#hud .topo{display:none!important}',
    '#topo-abpvr{position:fixed;top:max(10px,env(safe-area-inset-top));left:12px;right:max(12px,env(safe-area-inset-right));display:flex;gap:10px;justify-content:space-between;pointer-events:none;z-index:40}',
    '#topo-abpvr[hidden]{display:none!important}',
    '#topo-abpvr>*{pointer-events:auto}',
    '#topo-abpvr .grupo{display:flex;gap:6px}',
    '#topo-abpvr button{width:54px;height:54px;min-height:0;padding:2px 0 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;background:none;border:0;border-radius:12px;color:#fff;font:600 11px system-ui,sans-serif;cursor:pointer;filter:drop-shadow(0 0 2px #000c) drop-shadow(0 1px 2px #000a)}',
    '#topo-abpvr button:active{background:#0008}',
    '#topo-abpvr .ic{font-size:21px;line-height:1}',
    '#topo-abpvr-recado{position:fixed;top:76px;left:50%;transform:translateX(-50%);z-index:41;background:#111c;color:#fff;padding:10px 16px;border-radius:12px;font:500 15px system-ui,sans-serif;max-width:88vw;text-align:center}',
    '#topo-abpvr-recado[hidden]{display:none!important}'
  ].join('\n');
  document.head.appendChild(css);

  /* ---------- recado curto, sem travar o jogo ---------- */
  var recadoEl = document.createElement('div');
  recadoEl.id = 'topo-abpvr-recado';
  recadoEl.hidden = true;
  document.body.appendChild(recadoEl);
  var recadoT = 0;
  function recado(txt) {
    recadoEl.textContent = txt;
    recadoEl.hidden = false;
    clearTimeout(recadoT);
    recadoT = setTimeout(function () { recadoEl.hidden = true; }, 4500);
  }

  function abrirTelinha(pagina) {
    try {
      if (window.PAINEL && PAINEL.tela && PAINEL.tela.abrir) { PAINEL.tela.abrir(pagina); return; }
    } catch (e) { /* cai para o botão da primeira tela */ }
    var b = gid('arsInicio');
    if (b) b.click(); else recado('A telinha ainda está carregando.');
  }

  function telaCheia() {
    var raiz = document.documentElement;
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      } else {
        var p = (raiz.requestFullscreen || raiz.webkitRequestFullscreen).call(raiz);
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) { recado('Este navegador não liberou a tela cheia.'); }
  }

  /* ---------- a barra do topo, igual à do abpvr ---------- */
  function botao(ic, nome, faz) {
    var b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = '<span class="ic" aria-hidden="true">' + ic + '</span><span>' + nome + '</span>';
    b.setAttribute('aria-label', nome);
    b.onclick = faz;
    return b;
  }
  var barra = document.createElement('div');
  barra.id = 'topo-abpvr';
  barra.hidden = true;
  var esquerda = document.createElement('div'); esquerda.className = 'grupo';
  var direita = document.createElement('div'); direita.className = 'grupo';
  esquerda.appendChild(botao('☰', 'Menu', function () { abrirTelinha('inicio'); }));
  direita.appendChild(botao('🤖', 'IA', function () { abrirTelinha('chat'); }));
  direita.appendChild(botao('🎮', 'Jogos', function () { recado('Jogos chega na etapa 2: vou trazer essa parte do abpvr para o Arsenal.'); }));
  direita.appendChild(botao('👥', 'Amigos', function () { recado('Amigos chega na etapa 3: vou trazer a rede do abpvr para o Arsenal.'); }));
  direita.appendChild(botao('⛶', 'Tela', telaCheia));
  barra.appendChild(esquerda);
  barra.appendChild(direita);
  document.body.appendChild(barra);

  /* a barra só aparece dentro do jogo, como no abpvr */
  function acertarBarra() {
    var hud = gid('hud'), menu = gid('menu');
    barra.hidden = !hud || hud.hidden || (menu && !menu.hidden);
  }
  var obs = new MutationObserver(acertarBarra);
  ['hud', 'menu'].forEach(function (i) {
    var el = gid(i);
    if (el) obs.observe(el, { attributes: true, attributeFilter: ['hidden'] });
  });
  acertarBarra();

  /* ---------- tela de entrada, igual à do abpvr ---------- */
  var menu = gid('menu');
  if (menu) {
    var p = menu.querySelector('p');
    if (p) p.textContent = 'Onde você vai jogar?';
    var cel = gid('oCel'), pc = gid('oPc'), vr = gid('vr');
    if (cel) cel.innerHTML = '<b>Celular</b><span>Toque na tela</span><em>Seu aparelho</em>';
    if (pc) pc.innerHTML = '<b>PC</b><span>Teclado e mouse</span><em>Indicado para este aparelho</em>';
    if (vr) {
      var vrD = gid('vrD');
      vr.innerHTML = '<b id="vrT">VR</b><span id="vrD">' + (vrD ? vrD.textContent : 'Abra esta página nos óculos') + '</span><em>Indicado para este aparelho</em>';
    }
  }
})();
