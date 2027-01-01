/*
==============================================
🎮 MOD: OPÇÕES DO JOGO
==============================================

🎯 PARA QUE SERVE
Guarda e aplica as opções: controles, câmera e
vídeo. Ficam só neste aparelho e não precisam
de senha.

📌 SAIBA TAMBÉM
> O motor lê ARSENAL.opcoes: campo de visão,
  nitidez, canhoto e setas.

==============================================
🗺️ MAPA DAS FUNÇÕES
==============================================

🟩 pode mudar   🟨 cuidado   🟥 base

Para achar uma função, copie a linha do código
e procure no arquivo.

==============================================
🟦 SEÇÃO 1: AJUSTES 🟦

==============================================
🟦 SEÇÃO 2: GUARDAR E LER 🟦

🟥 1. certo
function certo
   [Serve para]: confere um valor; se estiver
   errado, usa o de fábrica

🟨 2. opcao
function opcao
   [Serve para]: muda uma opção, guarda e
   aplica

==============================================
🟦 SEÇÃO 3: PÁGINA DAS OPÇÕES 🟦

🟩 3. linha
function linha
   [Serve para]: desenha uma linha: botões,
   barra ou liga e desliga

🟩 4. paginaOpcoes
function paginaOpcoes
   [Serve para]: monta a página inteira

==============================================
🟦 SEÇÃO 4: APLICAR NO JOGO 🟦

🟨 5. aplicar
function aplicar
   [Serve para]: põe todas as opções para
   valer

🟥 6. lugares
function lugares
   [Serve para]: põe os botões onde a pessoa
   deixou

🟩 7. criarSetas
function criarSetas
   [Serve para]: cria as quatro setas de andar

🟨 8. arrumar
function arrumar
   [Serve para]: liga e desliga o modo de
   mudar os botões de lugar

🟩 9. criarArrumar
function criarArrumar
   [Serve para]: cria a barra de Padrão e
   Pronto e o arrastar dos botões

🟥 10. ligarCamera
function ligarCamera
   [Serve para]: sensibilidade e inverter:
   corrige o giro logo depois do motor

==============================================
🟦 SEÇÃO 5: LIGAR NO JOGO 🟦

🟨 11. criar
function criar
   [Serve para]: prepara tudo quando o jogo
   abre

🟨 12. quadro
function quadro
   [Serve para]: o motor chama isto muitas
   vezes por segundo: balanço e contador de
   quadros

🟥 13. mao
function mao
   [Serve para]: no VR, a vibração dos
   controles também obedece à opção

==============================================
São 13 funções explicadas.
==============================================
*/
(() => {
'use strict';
const A = window.ARSENAL, M = A.motor, cam = M.cam, O = PAINEL.opcoes, gid = i => document.getElementById(i), { clamp } = M;

/* ============ 1. AJUSTES ============ */
const CHAVE = 'arsenal_opcoes';
/* v = valor de fábrica; lista = valores aceitos; min e max = limites */
const REGRAS = {
  controle: { v: 'alavanca', lista: ['alavanca', 'setas'] }, sens: { v: 100, min: 20, max: 250 }, inverter: { v: false }, canhoto: { v: false }, tamanho: { v: 100, min: 70, max: 150 }, opac: { v: 100, min: 25, max: 100 }, vibrar: { v: true },
  fov: { v: 60, min: 45, max: 90 }, balanco: { v: false }, qualidade: { v: 'media', lista: ['baixa', 'media', 'alta'] }, brilho: { v: 100, min: 60, max: 180 }, cheia: { v: true }, fps: { v: false }, lugares: { v: {}, lugares: true }
};
const pc = v => v + '%';
/* as linhas de cada parte da página. so: 'fora' = só fora do VR */
const PARTES = [
  ['Controles', [{ k: 'controle', so: 'fora', t: 'Andar com', op: [['alavanca', 'Alavanca'], ['setas', 'Setas']] }, { k: 'sens', so: 'fora', t: 'Sensibilidade da câmera', passo: 5, mostra: pc }, { k: 'inverter', so: 'fora', t: 'Inverter olhar para cima e para baixo' }, { k: 'canhoto', so: 'fora', t: 'Canhoto' }, { k: 'tamanho', so: 'fora', t: 'Tamanho dos botões', passo: 5, mostra: pc }, { k: 'opac', so: 'fora', t: 'Visibilidade dos botões', passo: 5, mostra: pc }, { k: 'vibrar', t: 'Vibrar' }, { so: 'fora', bt: 'Mudar os botões de lugar', faz: () => arrumar(true) }]],
  ['Câmera', [{ k: 'fov', so: 'fora', t: 'Campo de visão', passo: 1, mostra: v => v + '°' }, { k: 'balanco', so: 'fora', t: 'Balançar ao andar' }]],
  ['Vídeo', [{ k: 'qualidade', so: 'fora', t: 'Qualidade da imagem', op: [['baixa', 'Leve'], ['media', 'Média'], ['alta', 'Alta']] }, { k: 'brilho', so: 'fora', t: 'Brilho', passo: 5, mostra: pc }, { k: 'cheia', so: 'fora', t: 'Tela cheia ao jogar' }, { k: 'fps', so: 'fora', t: 'Mostrar quadros por segundo' }]]
];

/* ============ 2. GUARDAR E LER ============ */
/* 🟥 confere um valor; se estiver errado, usa o de fábrica */
function certo(k, x) {
  const r = REGRAS[k]; if (r.lista) return r.lista.includes(x) ? x : r.v; if (r.min !== undefined) return Number.isFinite(x) ? clamp(x, r.min, r.max) : r.v; if (!r.lugares) return typeof x === 'boolean' ? x : r.v;
  const o = {}; for (const m of ['retrato', 'paisagem']) { o[m] = {}; for (const i of ['cMao', 'setas']) { const p = x?.[m]?.[i]; if (Array.isArray(p) && p.length === 2 && p.every(n => n >= 0 && n <= 1)) o[m][i] = p; } } return o;
}
/* 🟨 muda uma opção, guarda e aplica */
function opcao(k, x) { if (!Object.hasOwn(REGRAS, k)) return; O[k] = certo(k, x); try { localStorage.setItem(CHAVE, JSON.stringify(O)); } catch { } aplicar(); }
let lido = {}; try { lido = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch { } for (const k in REGRAS) O[k] = certo(k, lido[k]);

/* ============ 3. PÁGINA DAS OPÇÕES ============ */
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }, botao = (t, f, c) => { const b = el('button', c, t); b.type = 'button'; b.onclick = f; return b; };
/* 🟩 desenha uma linha: botões, barra ou liga e desliga */
function linha(o) {
  const d = el('div', 'op'); if (o.bt) { d.append(botao(o.bt, o.faz, 'bl')); return d; } const r = REGRAS[o.k], id = 'op-' + o.k, n = el(o.op ? 'span' : 'label', 'op-t', o.t); n.id = id + '-t'; if (!o.op) n.htmlFor = id; d.append(n);
  if (o.op) { const g = el('div', 'seg'), ver = () => [...g.children].forEach((b, i) => b.setAttribute('aria-pressed', O[o.k] === o.op[i][0])); g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', n.id); for (const [v, t] of o.op) g.append(botao(t, () => { opcao(o.k, v); ver(); }, 'bl')); ver(); d.append(g); }
  else if (r.min !== undefined) {
    const v = el('output', 'op-v'), i = Object.assign(el('input'), { type: 'range', id, min: r.min, max: r.max, step: o.passo, value: O[o.k] }), ver = () => { v.textContent = o.mostra(O[o.k]); i.style.setProperty('--k', (O[o.k] - r.min) / (r.max - r.min) * 100 + '%'); i.setAttribute('aria-valuetext', v.textContent); }; i.oninput = () => { opcao(o.k, +i.value); ver(); }; ver();
    const mexe = s => { i.value = O[o.k] + s * o.passo; i.dispatchEvent(new Event('input')); }, reg = el('div', 'reg'), me = botao('−', () => mexe(-1), 'bl'), ma = botao('+', () => mexe(1), 'bl'); me.setAttribute('aria-label', o.t + ': menos'); ma.setAttribute('aria-label', o.t + ': mais'); reg.append(me, i, ma); d.append(v, reg);
  } else { const b = botao('', () => { opcao(o.k, !O[o.k]); ver(); }, 'bl liga'), ver = () => { b.textContent = O[o.k] ? 'Ligado' : 'Desligado'; b.setAttribute('aria-pressed', O[o.k]); }; b.id = id; b.setAttribute('aria-labelledby', n.id + ' ' + id); ver(); d.append(b); }
  return d;
}
/* 🟩 monta a página inteira */
function paginaOpcoes(cx) {
  cx.textContent = ''; for (const [nome, l] of PARTES) { const ls = l.filter(o => o.so !== 'fora' || !M.noVR); if (!ls.length) continue; cx.append(el('p', 'rot', nome), ...ls.map(linha), botao('Voltar ao padrão', () => { for (const o of ls) if (o.k) opcao(o.k, REGRAS[o.k].v); if (nome === 'Controles') opcao('lugares', {}); paginaOpcoes(cx); }, 'bl fraco')); }
  if (M.noVR) cx.append(el('p', 'aj', 'As outras opções são do celular e do PC. Saia do VR para mudar.'));
}

/* ============ 4. APLICAR NO JOGO ============ */
let setas, barra, fpsEl, conta = 0, tempo = 0, passo = 0, antesX = 0, antesZ = 0, yaw0 = 0, pit0 = 0;
const modo = () => innerWidth < innerHeight ? 'retrato' : 'paisagem';
/* 🟨 põe todas as opções para valer */
function aplicar() {
  const c = document.body.classList, r = document.documentElement.style; c.toggle('canhoto', O.canhoto); c.toggle('com-setas', O.controle === 'setas'); r.setProperty('--esc', O.tamanho / 100); r.setProperty('--opac', O.opac / 100); gid('c').style.filter = O.brilho === 100 ? '' : 'brightness(' + O.brilho + '%)'; if (fpsEl) fpsEl.hidden = !O.fps;
  /* estes três o motor lê a cada quadro */
  A.opcoes = { canhoto: O.canhoto, setas: O.controle === 'setas', fov: O.fov / 60, nitidez: { baixa: .6, media: 1, alta: 1.35 }[O.qualidade] };
  if (!window.sala) return; if (!setas) return; setas.hidden = M.aparelho !== 'cel' && !c.contains('arrumando'); M.zera(); lugares();
}
/* 🟥 põe os botões onde a pessoa deixou */
function lugares() { for (const i of ['cMao', 'setas']) { const e = gid(i), p = O.lugares[modo()]?.[i], z = O.tamanho / 100; if (!e) continue; Object.assign(e.style, p ? { left: clamp(p[0] * innerWidth, 0, Math.max(0, innerWidth - e.offsetWidth * z)) / z + 'px', top: clamp(p[1] * innerHeight, 0, Math.max(0, innerHeight - e.offsetHeight * z)) / z + 'px', right: 'auto', bottom: 'auto' } : { left: '', top: '', right: '', bottom: '' }); } }
/* 🟩 cria as quatro setas de andar */
function criarSetas() {
  setas = el('div'); setas.id = 'setas'; for (const [t, tecla, nome] of [['▲', 'KeyW', 'para a frente'], ['◀', 'KeyA', 'para a esquerda'], ['▶', 'KeyD', 'para a direita'], ['▼', 'KeyS', 'para trás']]) { const b = botao(t, null); b.setAttribute('aria-label', 'Andar ' + nome); const anda = v => { window.sala.tec[tecla] = v; b.classList.toggle('on', !!v); }; b.onpointerdown = e => { M.audio(); try { b.setPointerCapture(e.pointerId); } catch { } anda(1); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => anda(0); setas.append(b); } gid('hud').append(setas);
}
/* 🟨 liga e desliga o modo de mudar os botões de lugar */
function arrumar(sim) {
  if (sim && M.aparelho !== 'cel') return A.tela.recado('Entre no jogo pelo Celular para mudar os botões de lugar.'); document.body.classList.toggle('arrumando', sim); barra.hidden = !sim; if (sim) { A.tela.fechar(); aplicar(); } else { aplicar(); A.tela.abrir('opcoes'); }
}
/* 🟩 cria a barra de Padrão e Pronto e o arrastar dos botões */
function criarArrumar() {
  barra = el('div'); barra.id = 'arrumar'; barra.hidden = true; const d = el('div'); d.append(botao('Padrão', () => opcao('lugares', {}), 'bl'), botao('Pronto', () => arrumar(false), 'bl')); d.style.gridTemplateColumns = '1fr 1fr'; barra.append(el('p', '', 'Arraste os botões para onde quiser.'), d); document.body.append(barra);
  for (const i of ['cMao', 'setas']) { const e = gid(i); let g = null; e.addEventListener('pointerdown', ev => { if (barra.hidden) return; ev.preventDefault(); const r = e.getBoundingClientRect(); g = [ev.clientX - r.left, ev.clientY - r.top]; e.setPointerCapture(ev.pointerId); }); e.addEventListener('pointermove', ev => { if (!g) return; const l = structuredClone(O.lugares); (l[modo()] ||= {})[i] = [clamp((ev.clientX - g[0]) / innerWidth, 0, 1), clamp((ev.clientY - g[1]) / innerHeight, 0, 1)]; O.lugares = certo('lugares', l); lugares(); }); for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, () => { if (g) { g = null; opcao('lugares', O.lugares); } }); }
}
/* 🟥 sensibilidade e inverter: corrige o giro logo depois do motor */
function ligarCamera() {
  addEventListener('pointermove', () => { yaw0 = cam.yaw; pit0 = cam.pit; }, true);
  addEventListener('pointermove', () => { const s = O.sens / 100; if (s === 1 && !O.inverter || !M.aparelho) return; const a = cam.yaw - yaw0, b = cam.pit - pit0; if (!a && !b) return; cam.yaw = yaw0 + a * s; cam.pit = clamp(pit0 + b * s * (O.inverter ? -1 : 1), -1.3, 1.2); });
}

/* ============ 5. LIGAR NO JOGO ============ */
/* 🟨 prepara tudo quando o jogo abre */
function criar() {
  criarSetas(); criarArrumar(); ligarCamera(); fpsEl = el('span'); fpsEl.id = 'fps'; fpsEl.setAttribute('aria-hidden', 'true'); document.body.append(fpsEl); const pulso = M.prev.pulso; M.prev.pulso = (f, ms) => { if (O.vibrar) pulso(f, ms); }; addEventListener('resize', lugares);
  const cheia = () => { const r = document.documentElement; if (O.cheia && matchMedia('(any-pointer:coarse)').matches && !document.fullscreenElement && r.requestFullscreen) r.requestFullscreen({ navigationUI: 'hide' }).catch(() => { }); setTimeout(aplicar, 0); }; gid('oCel').addEventListener('click', cheia); gid('oPc').addEventListener('click', cheia); aplicar(); setTimeout(aplicar, 0);
}
/* 🟨 o motor chama isto muitas vezes por segundo: balanço e contador de quadros */
function quadro(dt) {
  if (M.noVR) { if (fpsEl && !fpsEl.hidden) fpsEl.hidden = true; return; }
  const anda = Math.hypot(cam.p[0] - antesX, cam.p[2] - antesZ); antesX = cam.p[0]; antesZ = cam.p[2]; if (O.balanco && M.aparelho) { if (anda < .5) passo += anda * 7; cam.p[1] = 1.62 + Math.sin(passo) * .022; } else if (cam.p[1] !== 1.62 && M.aparelho) cam.p[1] = 1.62;
  if (!O.fps) return; conta++; tempo += dt; const t = performance.now(); if (t - (quadro.t || 0) > 700) { fpsEl.textContent = quadro.t ? Math.round(conta * 1000 / (t - quadro.t)) + ' fps' : ''; quadro.t = t; conta = 0; fpsEl.hidden = false; }
}
/* 🟥 no VR, a vibração dos controles também obedece à opção */
function mao(h) { if (!h.pulso || h.pulsoArs) return; const p = h.pulso; h.pulsoArs = true; h.pulso = (f, ms) => { if (O.vibrar) p(f, ms); }; }
Object.assign(PAINEL, { opcao, paginaOpcoes });
A.ligarMod({ nome: 'Opções', criar, quadro, mao });
})();
