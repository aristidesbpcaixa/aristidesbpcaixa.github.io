/*
==============================================
🏃 MOD: PULAR E CORRER
==============================================

🎯 PARA QUE SERVE
Dá a você o pulo e a corrida, no jogo todo.

🕹️ COMO USAR
> Celular: botão Pular. O botão Correr liga e
  desliga.
> PC: barra de espaço pula. Segure Shift para
  correr.
> VR com controle: aperte a alavanca direita
  para pular. Aperte a esquerda para ligar e
  desligar a corrida.

==============================================
🗺️ MAPA DAS FUNÇÕES
==============================================

🟩 pode mudar   🟨 cuidado   🟥 base

🟨 1. pular
function pular
   [Serve para]: começa o pulo, se você está no
   chão

🟨 2. correr
function correr
   [Serve para]: liga e desliga a corrida

🟥 3. criar
function criar
   [Serve para]: cria os botões e liga as
   teclas

🟥 4. quadro
function quadro
   [Serve para]: o motor chama isto muitas
   vezes por segundo: sobe e desce você

==============================================
São 4 funções explicadas.
==============================================
*/
(() => {
'use strict';
const A = window.ARSENAL, S = A?.tela; if (!S) return;
const M = A.motor, gid = i => document.getElementById(i);

/* ============ 1. AJUSTES ============ */
const PULO = 3.9;       // força do pulo: 3.9 sobe uns 75 centímetros
const PESO = 9.8;       // o quanto o chão puxa você
const CORRIDA = 1.9;    // quantas vezes mais rápido
const OLHOS = 1.62;     // altura dos olhos no celular e no PC

/* ============ 2. PULAR E CORRER ============ */
let alto = 0, sobe = 0, noAr = false, ligada = false, shift = false, bPular, bCorrer, botoes = '';
/* 🟨 começa o pulo, se você está no chão */
function pular() { if (noAr || S.aberta) return; noAr = true; sobe = PULO; M.som(260, .04); }
/* 🟨 liga e desliga a corrida */
function correr() { ligada = !ligada; bCorrer.classList.toggle('sim', ligada); bCorrer.setAttribute('aria-pressed', ligada); M.som(ligada ? 420 : 300, .03); }

/* ============ 3. LIGAR NO JOGO ============ */
/* 🟥 cria os botões e liga as teclas */
function criar() {
  document.head.append(S.el('style', { textContent: `
#hud .mov{position:fixed;width:78px;height:78px;min-height:0;padding:0;border-radius:50%;font-size:17px;touch-action:none;-webkit-user-select:none;user-select:none;background:#3d4432e0}
#hud .mov.sim{background:#f5c518;color:#17180f}
#movPular{right:calc(38px + env(safe-area-inset-right));bottom:calc(166px + env(safe-area-inset-bottom))}#movCorrer{left:calc(49px + env(safe-area-inset-left));bottom:calc(172px + env(safe-area-inset-bottom))}
body.com-setas #movCorrer{bottom:calc(206px + env(safe-area-inset-bottom))}
body.canhoto #movPular{right:auto;left:calc(38px + env(safe-area-inset-left))}body.canhoto #movCorrer{left:auto;right:calc(49px + env(safe-area-inset-right))}
body:not(.gobLuta) #hud:has(#cMao:not([hidden])) #movPular{right:calc(156px + env(safe-area-inset-right));bottom:calc(36px + env(safe-area-inset-bottom))}body.canhoto:not(.gobLuta) #hud:has(#cMao:not([hidden])) #movPular{right:auto;left:calc(156px + env(safe-area-inset-left))}
@media(max-height:480px){#movPular{right:calc(150px + env(safe-area-inset-right));bottom:calc(36px + env(safe-area-inset-bottom))}body.canhoto #movPular{left:calc(150px + env(safe-area-inset-left))}}` }));
  bPular = S.botao('Pular', null, 'mov'); bPular.id = 'movPular'; bCorrer = S.botao('Correr', null, 'mov'); bCorrer.id = 'movCorrer'; bCorrer.setAttribute('aria-pressed', false);
  for (const [b, f] of [[bPular, pular], [bCorrer, correr]]) { b.hidden = true; b.addEventListener('pointerdown', e => { e.preventDefault(); M.audio(); f(); }); b.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.repeat) f(); }); gid('hud').append(b); }
  addEventListener('keydown', e => { if (!M.aparelho || M.noVR || S.aberta) return; if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) pular(); } if (e.code.startsWith('Shift')) shift = true; });
  addEventListener('keyup', e => { if (e.code.startsWith('Shift')) shift = false; }); addEventListener('blur', () => { shift = false; });
}
/* 🟥 sobe e desce você, e diz ao motor a velocidade */
function quadro(dt) {
  const mostra = M.aparelho === 'cel' && !M.noVR && !S.aberta; if (bPular.hidden === mostra) bPular.hidden = bCorrer.hidden = !mostra;
  A.passo = ligada || shift ? CORRIDA : 1;
  if (M.noVR) for (const [s, h] of window.sala.maos) { const ap = !!s.gamepad?.buttons?.[3]?.pressed; if (ap && !h.movAp && !S.aberta) { if (s.handedness === 'left') correr(); else pular(); } h.movAp = ap; }
  if (!noAr) return; if (S.aberta) dt = 0; sobe -= PESO * dt; alto += sobe * dt; if (alto <= 0) { alto = 0; noAr = false; M.clank(.2, 0); }
  if (M.noVR) window.sala.rig.p[1] = alto; else M.cam.p[1] = OLHOS + alto;
}
A.movimento = { pular, correr, get alto() { return alto; } };
A.ligarMod({ nome: 'Pular e correr', criar, quadro });
})();
