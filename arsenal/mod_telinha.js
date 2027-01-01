/*
==============================================
📱 MOD: TELINHA
==============================================

🎯 PARA QUE SERVE
É a tela de menus do Arsenal. No celular e no
PC ela abre na página. No VR ela aparece
parada no ar, na sua frente.

🕹️ COMO USAR NO VR
> Aponte e aperte o gatilho, ou faça a pinça.
> Também dá para encostar o dedo na tela.
> Segure e arraste para rolar.
> Toque em um campo para abrir o teclado.

🔌 É UM MOD DE BASE
Outros mods põem páginas aqui com
ARSENAL.tela.pagina. Sozinha, ela não mostra
nada.

🔒 COFRE
Guarda coisas embaralhadas, só neste aparelho.

==============================================
🗺️ MAPA DAS FUNÇÕES
==============================================

🟩 pode mudar   🟨 cuidado   🟥 base

Para achar uma função, copie a linha do código
e procure no arquivo.

==============================================
🟦 SEÇÃO 1: AJUSTES 🟦

==============================================
🟦 SEÇÃO 2: ESTADO 🟦

==============================================
🟦 SEÇÃO 3: PÁGINA 🟦

🟥 1. el
const el =
   [Serve para]: cria um pedaço da página:
   tipo, dados e o que vai dentro

🟥 2. botao
const botao =
   [Serve para]: cria um botão

🟨 3. montar
function montar
   [Serve para]: monta a telinha uma vez,
   quando o jogo abre

🟨 4. pagina
function pagina
   [Serve para]: outro mod chama isto para
   criar uma página: { id, nome,
   montar(caixa), aoAbrir() }

🟨 5. abrir
function abrir
   [Serve para]: abre a telinha em uma página

🟨 6. fechar
function fechar
   [Serve para]: fecha a telinha

🟩 7. recado
function recado
   [Serve para]: mostra um recado no alto da
   telinha

🟥 8. ajustarModo
function ajustarModo
   [Serve para]: acerta o tamanho da telinha:
   no VR ela tem medida fixa

==============================================
🟦 SEÇÃO 4: COFRE DO APARELHO 🟦

🟥 9. banco
const banco =
   [Serve para]: abre o banco de dados só
   destes mods

🟥 10. chave
async function chave
   [Serve para]: pega a chave secreta do
   aparelho. Ela não pode ser copiada para
   fora do navegador

🟨 11. guardar
async function guardar
   [Serve para]: guarda um valor embaralhado,
   para ninguém ler direto no banco

🟨 12. ler
async function ler
   [Serve para]: lê um valor guardado

==============================================
🟦 SEÇÃO 5: PINTAR A TELINHA PARA O VR 🟦

🟥 13. pintarCaixa
function pintarCaixa
   [Serve para]: desenha fundo e borda de uma
   parte

🟥 14. pintarTexto
function pintarTexto
   [Serve para]: desenha um texto, palavra por
   palavra, no mesmo lugar da página

🟥 15. pintarCampo
function pintarCampo
   [Serve para]: desenha um campo de escrever

🟥 16. pintarParte
function pintarParte
   [Serve para]: desenha uma parte e tudo que
   está dentro dela

🟥 17. pintar
function pintar
   [Serve para]: desenha a telinha inteira e
   manda para a placa de vídeo

🟥 18. criarPrograma
function criarPrograma
   [Serve para]: programa da placa de vídeo
   que mostra a imagem da telinha

🟥 19. desenho
function desenho
   [Serve para]: o motor chama isto em cada
   olho: desenha a telinha no ar

🟩 20. porNaFrente
function porNaFrente
   [Serve para]: põe a telinha na frente do
   rosto, parada no ar

==============================================
🟦 SEÇÃO 6: MÃOS NO VR 🟦

🟥 21. naTela
function naTela
   [Serve para]: passa um ponto do mundo para
   a telinha: x, y em pontos do desenho e z em
   metros

🟥 22. acharEm
function acharEm
   [Serve para]: acha o botão ou campo que
   está em um ponto

🟥 23. acharRolagem
function acharRolagem
   [Serve para]: acha a parte que rola em um
   ponto

🟥 24. mao
function mao
   [Serve para]: o motor chama isto para cada
   mão: apontar, apertar e arrastar

🟥 25. apertar
function apertar
   [Serve para]: faz o que o botão ou o campo
   apontado manda

==============================================
🟦 SEÇÃO 7: TECLADO DO VR 🟦

🟩 26. desenharTeclado
function desenharTeclado
   [Serve para]: mostra as teclas: letras,
   acentos ou símbolos

🟨 27. abrirTeclado
function abrirTeclado
   [Serve para]: abre o teclado para um campo

🟨 28. fecharTeclado
function fecharTeclado
   [Serve para]: fecha o teclado

🟨 29. tecla
async function tecla
   [Serve para]: faz o que cada tecla manda

==============================================
🟦 SEÇÃO 8: FOTO DE UM MODELO 🟦

🟥 30. foto
function foto
   [Serve para]: pinta o modelo em um
   quadrinho. O triângulo da frente cobre o de
   trás

==============================================
🟦 SEÇÃO 9: LIGAR NO JOGO 🟦

🟨 31. quadro
function quadro
   [Serve para]: o motor chama isto muitas
   vezes por segundo

==============================================
São 31 funções explicadas.
==============================================
*/
(() => {
'use strict';
if (!window.ARSENAL) return;
const A = window.ARSENAL, M = A.motor;
const { gl, X, Y, add, sub, mul, dot, norm, clamp, qAxis, qMul, trs, mm, LUGARES } = M;
const { PI, min, max, abs, floor, ceil, hypot, sin, cos } = Math;

/* ============ 1. AJUSTES ============ */
/* tamanho da telinha: pontos do desenho (L, H) e metros no VR (largura) */
const TELA = { L: 640, H: 840, metros: .74, nitidez: 1.7, longe: .8 };
const ALTO = TELA.metros * TELA.H / TELA.L;

/* ============ 2. ESTADO ============ */
const paginas = [];
let caixa, titulo, corpo, abas, recadoEl, teclado, botaoHud, atual = null, aberta = false, suja = true, espera = 0;
let pintura, ctx, tex = null, prog = null, quadrado = null, alvos = [], sobre = null, campo = null, maiuscula = false, simbolos = false;
let olho = [0, 1.6, 0], frente = [0, 0, -1], lugar3D = trs([0, -9, 0]), noVRantes = false, chaveAparelho = null;

/* ============ 3. PÁGINA ============ */
/* 🟥 cria um pedaço da página: tipo, dados e o que vai dentro */
const el = (tipo, dados = {}, dentro = []) => { const e = Object.assign(document.createElement(tipo), dados); e.append(...[dentro].flat()); return e; };
/* 🟥 cria um botão */
const botao = (texto, faz, classe = '') => el('button', { type: 'button', textContent: texto, className: classe, onclick: faz });
/* 🟨 monta a telinha uma vez, quando o jogo abre */
function montar() {
  if (caixa) return;
  document.head.append(el('style', { textContent: ESTILO }));
  titulo = el('h2'); corpo = el('div', { className: 'corpo' }); abas = el('div', { className: 'abas' }); recadoEl = el('p', { className: 'recado', hidden: true }); recadoEl.setAttribute('role', 'status');
  teclado = el('div', { className: 'teclado', hidden: true });
  caixa = el('div', { id: 'arsTela', hidden: true }, [el('div', { className: 'alto' }, [titulo, botao('Fechar', fechar)]), recadoEl, corpo, teclado, abas]);
  botaoHud = botao('Ajudante', () => { M.audio(); abrir(); }); botaoHud.id = 'arsBotao'; botaoHud.hidden = true;
  document.body.append(caixa, botaoHud);
  new MutationObserver(() => { suja = true; }).observe(caixa, { childList: true, subtree: true, characterData: true, attributes: true });
  for (const n of ['input', 'scroll']) caixa.addEventListener(n, () => { suja = true; }, true);
  /* com a telinha aberta, as teclas não mexem no jogo */
  for (const n of ['keydown', 'keyup']) addEventListener(n, e => { if (!aberta || M.noVR) return; e.stopPropagation(); if (n === 'keydown' && e.key === 'Escape') fechar(); }, true);
}
/* 🟨 outro mod chama isto para criar uma página: { id, nome, montar(caixa), aoAbrir() } */
function pagina(p) {
  montar(); p.caixa = el('div', { className: 'pagina', hidden: true }); corpo.append(p.caixa); paginas.push(p); paginas.sort((a, b) => (a.ordem || 9) - (b.ordem || 9));
  p.montar(p.caixa); abas.replaceChildren(...paginas.map(q => { const b = botao(q.nome, () => abrir(q.id)); b.dataset.id = q.id; return b; }));
}
/* 🟨 abre a telinha em uma página */
function abrir(id) {
  const p = paginas.find(q => q.id === id) || atual || paginas[0]; if (!p) return;
  const nova = !aberta; atual = p; fecharTeclado(); recado('');
  if (nova) { if (M.aparelho) M.zera(); caixa.hidden = false; aberta = true; if (M.noVR) porNaFrente(); M.som(420, .05); }
  for (const q of paginas) q.caixa.hidden = q !== p; for (const b of abas.children) b.classList.toggle('sim', b.dataset.id === p.id);
  titulo.textContent = p.nome; corpo.scrollTop = 0; p.aoAbrir?.(); suja = true;
}
/* 🟨 fecha a telinha */
function fechar() { if (!aberta) return; fecharTeclado(); caixa.hidden = true; aberta = false; sobre = null; M.som(260, .05); }
/* 🟩 mostra um recado no alto da telinha */
function recado(texto) { if (!recadoEl) return; recadoEl.textContent = texto; recadoEl.hidden = !texto; suja = true; }
/* 🟥 acerta o tamanho da telinha: no VR ela tem medida fixa */
function ajustarModo() { caixa.classList.toggle('vr', M.noVR); if (!M.noVR) fecharTeclado(); else if (aberta) porNaFrente(); suja = true; }

/* ============ 4. COFRE DO APARELHO ============ */
/* 🟥 abre o banco de dados só destes mods */
const banco = (modo, faz) => new Promise((ok, falha) => {
  const a = indexedDB.open('arsenal_telinha', 1); a.onupgradeneeded = () => a.result.createObjectStore('dados'); a.onerror = () => falha(a.error);
  a.onsuccess = () => { const db = a.result, t = db.transaction('dados', modo), r = faz(t.objectStore('dados')); t.oncomplete = () => { db.close(); ok(r.result); }; t.onerror = t.onabort = () => { db.close(); falha(t.error); }; };
});
/* 🟥 pega a chave secreta do aparelho. Ela não pode ser copiada para fora do navegador */
async function chave() {
  if (chaveAparelho) return chaveAparelho; let c = await banco('readonly', s => s.get('chave'));
  if (!c) { c = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); await banco('readwrite', s => s.put(c, 'chave')); }
  return chaveAparelho = c;
}
/* 🟨 guarda um valor embaralhado, para ninguém ler direto no banco */
async function guardar(nome, valor) { const iv = crypto.getRandomValues(new Uint8Array(12)), d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await chave(), new TextEncoder().encode(JSON.stringify(valor))); await banco('readwrite', s => s.put({ iv, d }, 'v_' + nome)); }
/* 🟨 lê um valor guardado */
async function ler(nome, padrao = null) { try { const r = await banco('readonly', s => s.get('v_' + nome)); return r ? JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: r.iv }, await chave(), r.d))) : padrao; } catch (e) { console.warn('Cofre:', e); return padrao; } }

/* ============ 5. PINTAR A TELINHA PARA O VR ============ */
/* No VR o navegador não mostra a página. Aqui a mesma página é desenhada em uma imagem. */
const px = v => parseFloat(v) || 0;
const junta = (a, b) => [max(a[0], b[0]), max(a[1], b[1]), min(a[2], b[2]), min(a[3], b[3])];
/* 🟥 desenha fundo e borda de uma parte */
function pintarCaixa(cs, x, y, w, h) {
  const r = min(px(cs.borderTopLeftRadius), w / 2, h / 2), b = px(cs.borderTopWidth);
  if (!/, 0\)$|transparent/.test(cs.backgroundColor)) { ctx.fillStyle = cs.backgroundColor; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
  if (b && cs.borderTopStyle !== 'none') { ctx.strokeStyle = cs.borderTopColor; ctx.lineWidth = b; ctx.beginPath(); ctx.roundRect(x + b / 2, y + b / 2, w - b, h - b, r); ctx.stroke(); }
}
const faixa = document.createRange();
/* 🟥 desenha um texto, palavra por palavra, no mesmo lugar da página */
function pintarTexto(no, cs, c) {
  const s = no.data; if (!/\S/.test(s)) return; faixa.selectNodeContents(no); const g = faixa.getBoundingClientRect(); if (g.bottom < c[1] || g.top > c[3]) return;
  ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; ctx.fillStyle = cs.color; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const parte = (a, b) => { faixa.setStart(no, a); faixa.setEnd(no, b); const rs = faixa.getClientRects(); if (!rs.length) return; if (rs.length > 1 && b - a > 1) { const m = (a + b) >> 1; parte(a, m); return parte(m, b); } const r = rs[0]; if (r.bottom >= c[1] && r.top <= c[3]) ctx.fillText(s.slice(a, b), r.left, r.top + r.height / 2 + 1); };
  for (const m of s.matchAll(/\S+/g)) parte(m.index, m.index + m[0].length);
}
/* 🟥 desenha um campo de escrever */
function pintarCampo(e, cs, x, y, w, h) {
  const val = e.type === 'password' ? '•'.repeat(e.value.length) : e.value, t = val || (e === campo ? '' : e.placeholder || ''), p = px(cs.paddingLeft), larg = w - p * 2, alt = px(cs.fontSize) * 1.35;
  ctx.save(); ctx.beginPath(); ctx.rect(x + 2, y + 2, w - 4, h - 4); ctx.clip(); ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = val ? cs.color : '#b9b8ab';
  let ls = [t]; if (e.tagName === 'TEXTAREA') { ls = []; for (const q of t.split('\n')) { let l = ''; for (const w2 of q.split(' ')) { const n = l ? l + ' ' + w2 : w2; if (l && ctx.measureText(n).width > larg) { ls.push(l); l = w2; } else l = n; } ls.push(l); } }
  const cabe = max(1, floor((h - 8) / alt)), v = ls.slice(-cabe), y0 = e.tagName === 'TEXTAREA' ? y + 8 + alt / 2 : y + h / 2; let fimX = x + p;
  v.forEach((l, i) => { const lw = ctx.measureText(l).width, x0 = x + p - max(0, lw - larg); ctx.fillText(l, x0, y0 + i * alt); fimX = x0 + lw; });
  if (e === campo) ctx.fillRect(fimX + 2, y0 + (v.length - 1) * alt - alt * .4, 2, alt * .8); ctx.restore();
}
/* 🟥 desenha uma parte e tudo que está dentro dela */
function pintarParte(e, c) {
  const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return;
  const r = e.getBoundingClientRect(), x = r.left, y = r.top, w = r.width, h = r.height; if (w && h && (y > c[3] || y + h < c[1])) return;
  ctx.globalAlpha = +cs.opacity; if (w && h && cs.display !== 'inline') pintarCaixa(cs, x, y, w, h); const d = junta(c, [x, y, x + w, y + h]); if (d[2] > d[0] && d[3] > d[1]) alvos.push([e, d]);
  if (/^(INPUT|TEXTAREA)$/.test(e.tagName)) return e.type === 'file' ? undefined : pintarCampo(e, cs, x, y, w, h);
  if (e.tagName === 'CANVAS') return void (e.width && ctx.drawImage(e, x, y, w, h));
  const rola = e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(cs.overflowY); if (rola) { ctx.save(); ctx.beginPath(); ctx.rect(d[0], d[1], max(0, d[2] - d[0]), max(0, d[3] - d[1])); ctx.clip(); }
  for (const f of e.childNodes) if (f.nodeType === 3) { ctx.globalAlpha = +cs.opacity; pintarTexto(f, cs, rola ? d : c); } else if (f.nodeType === 1) pintarParte(f, rola ? d : c);
  if (rola) { const k = h / e.scrollHeight; ctx.globalAlpha = 1; ctx.fillStyle = '#f5c518'; ctx.beginPath(); ctx.roundRect(x + w - 7, y + e.scrollTop * k, 5, max(24, h * k), 3); ctx.fill(); ctx.restore(); }
}
/* 🟥 desenha a telinha inteira e manda para a placa de vídeo */
function pintar() {
  if (!pintura) { pintura = el('canvas', { width: TELA.L * TELA.nitidez, height: TELA.H * TELA.nitidez }); ctx = pintura.getContext('2d'); }
  alvos = []; ctx.setTransform(TELA.nitidez, 0, 0, TELA.nitidez, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = '#15170f'; ctx.fillRect(0, 0, TELA.L, TELA.H); pintarParte(caixa, [0, 0, TELA.L, TELA.H]);
  const a = sobre && alvos.find(q => q[0] === sobre); ctx.globalAlpha = 1; if (a) { const c = a[1]; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(c[0] + 1.5, c[1] + 1.5, c[2] - c[0] - 3, c[3] - c[1] - 3, 5); ctx.stroke(); }
  if (!tex) { tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, tex); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, pintura); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0);
}
/* 🟥 programa da placa de vídeo que mostra a imagem da telinha */
function criarPrograma() {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, '#version 300 es\nlayout(location=0)in vec2 p;uniform mat4 uVP,uM;out vec2 u;void main(){u=vec2(p.x+.5,.5-p.y);gl_Position=uVP*uM*vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, '#version 300 es\nprecision mediump float;in vec2 u;uniform sampler2D uT;uniform float uF;out vec4 o;void main(){o=vec4(texture(uT,u).rgb*uF,1.);}']]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); }
  gl.linkProgram(p); prog = { p, vp: gl.getUniformLocation(p, 'uVP'), m: gl.getUniformLocation(p, 'uM'), t: gl.getUniformLocation(p, 'uT'), f: gl.getUniformLocation(p, 'uF') };
  quadrado = gl.createVertexArray(); gl.bindVertexArray(quadrado); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, .5, .5, -.5, -.5, .5, .5, -.5, .5]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
}
/* 🟥 o motor chama isto em cada olho: desenha a telinha no ar */
function desenho(VP, olhoAgora) {
  olho = [...olhoAgora]; frente = norm([VP[3], VP[7], VP[11]]); if (!M.noVR || !aberta || !tex) return; if (!prog) criarPrograma();
  const antes = gl.getParameter(gl.CURRENT_PROGRAM); gl.useProgram(prog.p); gl.uniformMatrix4fv(prog.vp, false, VP); gl.uniformMatrix4fv(prog.m, false, mm(lugar3D, trs([0, 0, 0], [0, 0, 0, 1], [TELA.metros, ALTO, 1]))); gl.uniform1f(prog.f, window.sala?.fade ?? 1);
  gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(prog.t, 5); gl.bindVertexArray(quadrado); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.enable(gl.CULL_FACE); gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(null); gl.useProgram(antes);
}
/* 🟩 põe a telinha na frente do rosto, parada no ar */
function porNaFrente() {
  const f = norm([frente[0], 0, frente[2]]), L = LUGARES[M.ondeEstou], p = add(olho, mul(f, TELA.longe)); p[0] = clamp(p[0], L.min[0] + .15, L.max[0] - .15); p[2] = clamp(p[2], L.min[2] + .15, L.max[2] - .15); p[1] = max(.75, olho[1] - .12);
  const n = norm(sub(olho, p)); lugar3D = trs(p, qMul(qAxis(Y, Math.atan2(n[0], n[2])), qAxis(X, -Math.asin(clamp(n[1], -1, 1))))); suja = true;
}

/* ============ 6. MÃOS NO VR ============ */
/* 🟥 passa um ponto do mundo para a telinha: x, y em pontos do desenho e z em metros */
function naTela(p) { const d = [p[0] - lugar3D[12], p[1] - lugar3D[13], p[2] - lugar3D[14]], e = k => d[0] * lugar3D[k] + d[1] * lugar3D[k + 1] + d[2] * lugar3D[k + 2]; return [(e(0) / TELA.metros + .5) * TELA.L, (.5 - e(4) / ALTO) * TELA.H, e(8)]; }
const dentroDaTela = q => q[0] >= 0 && q[1] >= 0 && q[0] <= TELA.L && q[1] <= TELA.H;
/* 🟥 acha o botão ou campo que está em um ponto */
function acharEm(x, y) { for (let i = alvos.length - 1; i >= 0; i--) { const [e, c] = alvos[i]; if (x >= c[0] && x <= c[2] && y >= c[1] && y <= c[3]) return e.closest('button,label,input,textarea'); } return null; }
/* 🟥 acha a parte que rola em um ponto */
function acharRolagem(x, y) { for (let i = alvos.length - 1; i >= 0; i--) { const [e, c] = alvos[i]; if (x >= c[0] && x <= c[2] && y >= c[1] && y <= c[3] && e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return e; } return null; }
/* 🟥 o motor chama isto para cada mão: apontar, apertar e arrastar */
function mao(h, ponta) {
  const toque = h.tela ||= {}; if (!M.noVR || !aberta || h.obj || h.loc) { toque.aperta = null; return; }
  const q = naTela(ponta); let alvo = null, perto = false, apertado = false;
  if (dentroDaTela(q) && q[2] < .06 && q[2] > -.05) { alvo = q; perto = true; apertado = toque.aperta?.perto ? q[2] < .03 : q[2] < .008; }
  else if (h.rp) {
    const n = [lugar3D[8], lugar3D[9], lugar3D[10]], c = [lugar3D[12], lugar3D[13], lugar3D[14]], k = dot(h.rd, n), t = k < -.05 ? dot(sub(c, h.rp), n) / k : -1;
    if (t > 0 && t < 4) { const p = naTela(add(h.rp, mul(h.rd, t))); if (dentroDaTela(p)) { alvo = p; h.longe = t; } }
    apertado = h.mao ? h.pin < (toque.aperta ? .034 : .02) : h.gat > (toque.aperta ? .25 : .5);
  }
  if (alvo) { h.alvo = 'ars_tela'; const b = acharEm(alvo[0], alvo[1]); if (b !== sobre) { sobre = b; suja = true; if (b) h.pulso(.15, 12); } } else if (!toque.aperta && sobre && toque.estava) { sobre = null; suja = true; }
  toque.estava = !!alvo;
  if (apertado && !toque.antes && alvo) toque.aperta = { y0: alvo[1], y: alvo[1], x: alvo[0], perto, rola: acharRolagem(alvo[0], alvo[1]), andou: false };
  const a = toque.aperta;
  if (a && alvo && apertado) { const d = a.y - alvo[1]; if (abs(alvo[1] - a.y0) > 16) a.andou = true; if (a.andou && a.rola) { a.rola.scrollTop += d; suja = true; } a.y = alvo[1]; }
  if (a && !apertado) { toque.aperta = null; if (!a.andou) { h.pulso(.7, 30); apertar(acharEm(a.x, a.y0)); } }
  toque.antes = apertado;
}
/* 🟥 faz o que o botão ou o campo apontado manda */
function apertar(e) {
  if (!e || e.disabled) return; suja = true; M.som(620, .03);
  if (/^(INPUT|TEXTAREA)$/.test(e.tagName) && e.type !== 'file') return abrirTeclado(e);
  if (e.dataset.tecla) return tecla(e.dataset.tecla); if (campo && !teclado.contains(e)) fecharTeclado(); e.click();
}

/* ============ 7. TECLADO DO VR ============ */
/* 🟩 mostra as teclas: letras, acentos ou símbolos */
function desenharTeclado() {
  const fs = simbolos ? ['1234567890', '@#/:.,-_?!', '()[]{}"\'+=', '*&%$;<>|~'] : ['1234567890', 'qwertyuiop', 'asdfghjklç', 'zxcvbnm,.?', 'áãâéêíóõôú'];
  const t = (c, nome, cl = '') => { const b = botao(nome, null, cl); b.dataset.tecla = c; return b; };
  teclado.replaceChildren(...fs.map(f => el('div', {}, [...f].map(c => t(maiuscula ? c.toUpperCase() : c, maiuscula ? c.toUpperCase() : c)))), el('div', {}, [t('maius', 'ABC', maiuscula ? 'sim' : ''), t('simb', simbolos ? 'letras' : '#+=', ''), t('colar', 'Colar'), t(' ', 'espaço', 'largo'), t('apaga', 'Apagar'), t('pronto', 'Pronto', 'sim')]));
}
/* 🟨 abre o teclado para um campo */
function abrirTeclado(e) { campo = e; maiuscula = false; simbolos = false; desenharTeclado(); teclado.hidden = false; abas.hidden = true; e.scrollIntoView({ block: 'center' }); suja = true; }
/* 🟨 fecha o teclado */
function fecharTeclado() { if (!campo) return; campo = null; teclado.hidden = true; abas.hidden = false; suja = true; }
/* 🟨 faz o que cada tecla manda */
async function tecla(c) {
  const e = campo; if (!e) return; let v = e.value;
  if (c === 'maius') { maiuscula = !maiuscula; return desenharTeclado(); } if (c === 'simb') { simbolos = !simbolos; return desenharTeclado(); }
  if (c === 'pronto') { fecharTeclado(); e.dispatchEvent(new Event('pronto')); return; }
  if (c === 'colar') { try { v += (await navigator.clipboard.readText()).trim(); } catch { return recado('O navegador não deixou colar aqui. Cole fora do VR.'); } } else if (c === 'apaga') v = [...v].slice(0, -1).join(''); else v += c;
  if (maiuscula && c.length === 1) { maiuscula = false; desenharTeclado(); } e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); suja = true;
}

/* ============ 8. FOTO DE UM MODELO ============ */
/* 🟥 pinta o modelo em um quadrinho. O triângulo da frente cobre o de trás */
function foto(m, quadro, cor = null) {
  const l = quadro.width, h = quadro.height, c = quadro.getContext('2d'), im = c.createImageData(l, h), fundo = new Float32Array(l * h).fill(-1e9), { tri, cor: cs } = m, pulo = ceil(tri.length / 9 / 60000) * 9;
  const g = .6, t = .3, [a, b, d] = m.med, e = min(l * .9 / (a * cos(g) + d * sin(g)), h * .9 / (b * cos(t) + (a * sin(g) + d * cos(g)) * sin(t))), luz = norm([.4, .8, .6]), ver = (x, y, z) => { const u = x * cos(g) - z * sin(g), w = x * sin(g) + z * cos(g), v = y - b / 2; return [l / 2 + u * e, h / 2 - (v * cos(t) - w * sin(t)) * e, w * cos(t) + v * sin(t)]; };
  for (let i = 0; i < tri.length; i += pulo) {
    const P = [0, 3, 6].map(k => [tri[i + k], tri[i + k + 1], tri[i + k + 2]]), [p, q, r] = P.map(v => ver(...v)), ar = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]); if (!ar) continue;
    const s = .35 + .65 * abs(dot(norm(M.cross(sub(P[1], P[0]), sub(P[2], P[0]))), luz)), k = cor || (cs ? [cs[i], cs[i + 1], cs[i + 2]] : [240, 122, 26]);
    for (let y = max(0, ceil(min(p[1], q[1], r[1]))); y <= min(h - 1, max(p[1], q[1], r[1])); y++) for (let x = max(0, ceil(min(p[0], q[0], r[0]))); x <= min(l - 1, max(p[0], q[0], r[0])); x++) {
      const u = ((q[0] - x) * (r[1] - y) - (r[0] - x) * (q[1] - y)) / ar, v = ((r[0] - x) * (p[1] - y) - (p[0] - x) * (r[1] - y)) / ar, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue;
      const z = u * p[2] + v * q[2] + w * r[2], o = y * l + x; if (z > fundo[o]) { fundo[o] = z; im.data.set([k[0] * s, k[1] * s, k[2] * s, 255], o * 4); }
    }
  }
  c.putImageData(im, 0, 0); suja = true;
}

/* ============ 9. LIGAR NO JOGO ============ */
/* 🟨 o motor chama isto muitas vezes por segundo */
function quadro(dt) {
  if (!caixa) return; if (noVRantes !== M.noVR) { noVRantes = M.noVR; ajustarModo(); }
  botaoHud.hidden = M.noVR || !M.aparelho || aberta || !paginas.length; if (!M.noVR || !aberta) return;
  if (hypot(olho[0] - lugar3D[12], olho[2] - lugar3D[14]) > 3.5) porNaFrente();
  espera -= dt; if (suja && espera <= 0) { suja = false; espera = .08; pintar(); }
}
const ESTILO = `
#arsTela{position:fixed;z-index:20;inset:0 0 0 auto;width:min(100%,520px);display:flex;flex-direction:column;gap:10px;padding:max(14px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));background:#15170f;color:#f2f0e6;font-size:18px;line-height:1.35;touch-action:pan-y;-webkit-user-select:text;user-select:text}
#arsTela.vr{inset:0 auto auto 0;width:640px;height:840px;padding:18px;font-size:20px}
#arsTela h2{margin:0;flex:1;font:400 30px/1.05 "Saira Stencil One","Arial Black",Impact,sans-serif}
#arsTela h3{margin:10px 0 0;font-size:20px;line-height:1.2;color:#f5c518}
#arsTela p{margin:0;max-width:none;overflow-wrap:anywhere}
#arsTela .alto,#arsTela .fila,#arsTela .item{display:flex;gap:8px;align-items:center}
#arsTela .fila{flex-wrap:wrap}#arsTela .fila>button{flex:1 1 auto}
#arsTela .item b{flex:1;min-width:0;overflow-wrap:anywhere}
#arsTela .corpo{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding-right:10px}
#arsTela .pagina{display:flex;flex-direction:column;gap:10px;min-height:100%}
#arsTela .abas{display:flex;gap:8px}#arsTela .abas button{flex:1;padding:0 6px}
#arsTela .sim{background:#f5c518;color:#17180f}
#arsTela .recado{padding:10px 12px;border-radius:4px;background:#3d4432}
#arsTela input,#arsTela textarea{width:100%;min-height:50px;padding:10px 12px;border:2px solid #5b644b;border-radius:4px;background:#22261b;color:#f2f0e6;font:500 18px/1.35 "Saira Condensed","Roboto Condensed","Arial Narrow",sans-serif;resize:none;-webkit-user-select:text;user-select:text}
#arsTela input:focus,#arsTela textarea:focus{outline:3px solid #f5c518;outline-offset:0}
#arsTela label.arq{display:flex;align-items:center;justify-content:center;min-height:52px;border-radius:4px;background:#f5c518;color:#17180f;font-weight:700;cursor:pointer}
#arsTela label.arq input{position:absolute;width:1px;height:1px;min-height:0;opacity:0}
#arsTela label.arq:focus-within{outline:3px solid #fff;outline-offset:3px}
#arsTela canvas{display:block;width:100%;height:auto;border-radius:4px;background:#22261b}
#arsTela button:disabled{opacity:.5;cursor:default}
#arsTela a{color:#f5c518}
#arsTela .teclado{display:flex;flex-direction:column;gap:5px}#arsTela .teclado div{display:flex;gap:5px}
#arsTela .teclado button{flex:1;min-height:50px;padding:0 2px;font-size:21px}#arsTela .teclado .largo{flex:2.4}
#arsBotao{position:fixed;z-index:4;right:calc(12px + env(safe-area-inset-right));top:calc(150px + env(safe-area-inset-top));background:#f5c518;color:#17180f;touch-action:none}
@media(max-height:480px){#arsBotao{top:calc(118px + env(safe-area-inset-top))}}`;
A.tela = { el, botao, pagina, abrir, fechar, recado, guardar, ler, foto, porNaFrente, get aberta() { return aberta; }, get olho() { return olho; }, get frente() { return frente; }, get atual() { return atual?.id; }, mudou: () => { suja = true; }, descer: () => { corpo.scrollTop = corpo.scrollHeight; suja = true; } };
A.ligarMod({ nome: 'Telinha', quadro, mao, desenho });
})();
