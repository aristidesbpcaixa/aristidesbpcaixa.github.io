/*
==============================================
📱 MOD: TELINHA
==============================================

🎯 PARA QUE SERVE
É o menu do jogo: uma telinha igual no
celular, no PC e no VR. Nela ficam o chat, a
Config, as Fontes, os modelos, os projetos, as
opções e o backup.

📌 SAIBA TAMBÉM
> Inteligência artificial: mod_03_agente.js.
> Senha e dados guardados: mod_cofre.js.
> Opções do jogo: mod_opcoes.js.
> Meus projetos: mod_projetos.js.
> Visual: painel.css.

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
🟦 SEÇÃO 3: PÁGINAS, SENHA E MENU 🟦

🟥 1. mostrarPagina
function mostrarPagina
   [Serve para]: deixa visível só a página
   pedida

🟨 2. menu
function menu
   [Serve para]: abre e fecha o menu do lado
   direito

🟩 3. acertarBotoes
function acertarBotoes
   [Serve para]: mostra só os botões que
   servem agora

🟨 4. aba
function aba
   [Serve para]: abre uma página. Sem senha,
   só as do jogo abrem

🟥 5. mostrar
function mostrar
   [Serve para]: o mod_03 chama isto quando a
   tela dele ainda não foi desenhada

🟩 6. modoLogin
function modoLogin
   [Serve para]: textos da página da senha:
   criar ou entrar

🟥 7. enviarLogin
async function enviarLogin
   [Serve para]: confere a senha e abre o
   cofre

🟥 8. esqueci
async function esqueci
   [Serve para]: sem a senha, só dá para
   apagar e começar de novo

🟨 9. abrir
function abrir
   [Serve para]: abre a telinha. Sem dizer a
   página, abre a última, ou a senha

🟨 10. fechar
function fechar
   [Serve para]: fecha a telinha

🟩 11. recado
function recado
   [Serve para]: mostra um recado embaixo da
   telinha

🟨 12. trocarVR
function trocarVR
   [Serve para]: entra ou sai do VR

🟥 13. pagina
function pagina
   [Serve para]: uma página feita por outro
   mod: { id, nome, montar(caixa), aoAbrir() }

🟥 14. el
const el =
   [Serve para]: cria um pedaço da página:
   tipo, dados e o que vai dentro

🟥 15. criarBotao
const criarBotao =
   [Serve para]: cria um botão

==============================================
🟦 SEÇÃO 4: JANELA DE PERGUNTA 🟦

🟨 16. perguntar
function perguntar
   [Serve para]: janela de pergunta:
   confirmar, escrever ou escolher

🟥 17. noVR
function noVR
   [Serve para]: responde no lugar do confirm
   e do prompt, que não aparecem no VR

🟥 18. abrirLink
async function abrirLink
   [Serve para]: pergunta antes de abrir um
   endereço fora do VR

==============================================
🟦 SEÇÃO 5: TECLADO DO VR 🟦

🟩 19. montarTeclado
function montarTeclado
   [Serve para]: monta as teclas do teclado do
   VR

🟨 20. abrirTeclado
function abrirTeclado
   [Serve para]: abre o teclado para um campo

🟨 21. fecharTeclado
function fecharTeclado
   [Serve para]: fecha o teclado

🟥 22. escrever
function escrever
   [Serve para]: põe o texto no campo e avisa
   a página

🟨 23. tecla
async function tecla
   [Serve para]: faz o que cada tecla manda

==============================================
🟦 SEÇÃO 6: PINTAR A TELINHA PARA O VR 🟦

🟥 24. caixa
function caixa
   [Serve para]: desenha fundo e borda de uma
   parte

🟥 25. textoEm
function textoEm
   [Serve para]: desenha um texto no mesmo
   lugar da página

🟥 26. linhas
function linhas
   [Serve para]: quebra o texto de um campo em
   linhas

🟥 27. campoEm
function campoEm
   [Serve para]: desenha um campo: texto,
   lista, caixinha ou barra

🟥 28. pintar
function pintar
   [Serve para]: desenha uma parte e tudo que
   está dentro dela

🟥 29. desenhar
function desenhar
   [Serve para]: desenha a telinha inteira

🟥 30. compor
function compor
   [Serve para]: junta o desenho com o
   contorno do botão apontado e manda para a
   placa de vídeo

🟥 31. criarPrograma
function criarPrograma
   [Serve para]: programa da placa de vídeo
   que mostra a telinha e a alça

🟥 32. desenho
function desenho
   [Serve para]: o motor chama isto em cada
   olho: desenha a telinha no ar

🟥 33. por3D
function por3D
   [Serve para]: põe a telinha num ponto,
   virada para o rosto

🟩 34. porNaFrente
function porNaFrente
   [Serve para]: põe a telinha na frente do
   rosto, parada no ar

==============================================
🟦 SEÇÃO 7: MÃOS NO VR 🟦

🟥 35. naTela
function naTela
   [Serve para]: passa um ponto do mundo para
   a telinha: x, y em pontos do desenho e z em
   metros

🟥 36. em
function em
   [Serve para]: acha a parte desenhada em um
   ponto

🟥 37. botaoDe
const botaoDe =
   [Serve para]: acha o botão ou campo de uma
   parte

🟥 38. rolar
function rolar
   [Serve para]: rola a parte que está embaixo
   do dedo

🟥 39. acionar
function acionar
   [Serve para]: faz o que o botão ou o campo
   apontado manda

🟥 40. mao
function mao
   [Serve para]: o motor chama isto para cada
   mão: apontar, apertar, arrastar e levar a
   telinha

==============================================
🟦 SEÇÃO 8: COFRE DO APARELHO 🟦

🟥 41. banco
const banco =
   [Serve para]: abre o banco de dados só
   destes mods

🟥 42. chave
async function chave
   [Serve para]: pega a chave secreta do
   aparelho. Ela não pode ser copiada para
   fora do navegador

🟨 43. guardar
async function guardar
   [Serve para]: guarda um valor embaralhado,
   para ninguém ler direto no banco

🟨 44. ler
async function ler
   [Serve para]: lê um valor guardado

==============================================
🟦 SEÇÃO 9: FOTO DE UM MODELO 🟦

🟥 45. foto
function foto
   [Serve para]: pinta o modelo em um
   quadrinho. O triângulo da frente cobre o de
   trás

==============================================
🟦 SEÇÃO 10: PRIMEIRA TELA DO JOGO 🟦

🟩 46. montarInicio
function montarInicio
   [Serve para]: põe na primeira tela os
   botões da telinha e de sair

==============================================
🟦 SEÇÃO 11: LIGAR NO JOGO 🟦

🟨 47. ligarBotoes
function ligarBotoes
   [Serve para]: liga os botões da telinha.
   Chamada uma vez

🟨 48. ligarBackup
function ligarBackup
   [Serve para]: liga a página de backup

🟥 49. cartoesDoJogo
function cartoesDoJogo
   [Serve para]: põe na Config o cartão do
   Google Drive e deixa só o backup deste
   aparelho

🟨 50. criar
async function criar
   [Serve para]: prepara tudo quando o jogo
   abre

🟨 51. quadro
function quadro
   [Serve para]: o motor chama isto muitas
   vezes por segundo

==============================================
São 51 funções explicadas.
==============================================
*/
(() => {
'use strict';
const A = window.ARSENAL, M = A.motor;
const { gl, X, Y, add, sub, mul, dot, norm, clamp, qAxis, qMul, trs, mm, LUGARES } = M;
const { PI, min, max, abs, hypot, sin, cos, ceil } = Math;
const gid = i => document.getElementById(i);

/* ============ 1. AJUSTES ============ */
/* tamanho da telinha: pontos do desenho (L, H), metros de largura no VR e distância do rosto */
const TELA = { L: 620, H: 660, metros: .7, nitidez: 2, longe: .9 };
const ALTO = TELA.metros * TELA.H / TELA.L;
/* alça dourada, embaixo da telinha, para levar com a mão */
const ALCA = { x: 120, y0: 668, y1: 706 };
/* o que aparece no menu do lado direito. data-aba abre uma página, data-faz chama FAZER, "jogando" só aparece com o jogo aberto */
const MENU = `
<button type="button" data-aba="inicio">🏠 Início</button>
<p>IMPRESSORA 3D</p>
<button type="button" data-aba="modelos">🖨️ Modelos e impressora</button>
<p class="jogando">LUGARES</p>
<button type="button" class="jogando" data-faz="porta"></button>
<button type="button" class="jogando noGalpao" data-faz="bau">🎒 Abrir ou fechar o baú</button>
<p>PERSONALIZADOS</p>
<button type="button" data-aba="projetos">🧩 Meus projetos</button>
<p>AGENTE DE IA</p>
<button type="button" data-aba="chat">💬 Chat</button>
<button type="button" data-faz="falar">🎤 Falar com o Ajudante</button>
<button type="button" data-aba="config">⚙️ Config</button>
<button type="button" data-aba="fontes">📚 Fontes</button>
<p>SEUS DADOS</p>
<button type="button" data-aba="backup">💾 Backup neste aparelho</button>
<p>JOGO</p>
<button type="button" data-aba="opcoes">🎮 Opções do jogo</button>
<button type="button" class="jogando" data-faz="arrumar">🧹 Arrumar as ferramentas</button>
<button type="button" class="jogando" data-faz="luz">💡 Trocar a luz do Arsenal</button>
<button type="button" class="cinza so-vr" data-faz="frente">📍 Telinha na minha frente</button>
<button type="button" class="cinza so-vr" data-faz="esconder">🙈 Esconder telinha</button>
<button type="button" class="cinza so-fora" id="menu-vr" data-faz="vr">🥽 Entrar em VR</button>
<button type="button" class="cinza so-fora jogando" data-faz="titulo">⏏️ Voltar à tela inicial</button>
<button type="button" class="cinza" id="tela-sair" data-faz="bloquear">🔒 Bloquear agora</button>
<button type="button" class="cinza so-vr" data-faz="vr">🚪 Sair do VR</button>`;
/* as páginas da telinha */
const PAGINAS_HTML = `
<div id="tela-topo"><span id="tela-nome"></span><button type="button" class="so-vr rola" data-rolar="-1" aria-label="Rolar para cima">▲</button><button type="button" class="so-vr rola" data-rolar="1" aria-label="Rolar para baixo">▼</button><button id="tela-x" type="button" class="bl">Fechar</button></div>
<div id="tela-corpo">
  <div id="tela-login" class="tela-pag"><form id="f-login">
    <h2 id="login-t">Entrar no Arsenal</h2><p id="login-info"></p>
    <input id="senha" class="campo" type="password" autocomplete="current-password" placeholder="Senha" aria-label="Senha">
    <input id="senha2" class="campo" type="password" autocomplete="new-password" placeholder="Repita a senha" aria-label="Repita a senha" hidden>
    <p id="login-erro" role="status"></p>
    <button id="login-ok" class="ok">Entrar</button><button id="login-pular" type="button">Entrar sem senha (só o jogo)</button><button id="login-esq" type="button" class="link" hidden>Esqueci a senha</button>
  </form></div>
  <div id="tela-inicio" class="tela-pag" hidden><h2>Arsenal</h2>
    <div class="grade"><button type="button" data-aba="modelos">🖨️ Modelos e impressora</button><button type="button" data-aba="projetos">🧩 Meus projetos</button><button type="button" data-aba="chat">💬 Chat</button><button type="button" data-faz="falar">🎤 Falar com o Ajudante</button><button type="button" class="jogando" data-faz="porta"></button><button type="button" class="jogando noGalpao" data-faz="bau">🎒 Baú</button><button type="button" class="jogando" data-faz="arrumar">🧹 Arrumar tudo</button><button type="button" class="jogando" data-faz="luz">💡 Trocar a luz</button><button type="button" data-aba="opcoes">🎮 Opções do jogo</button></div>
    <p class="aj so-vr">Aponte e faça a pinça, ou aperte o gatilho, para tocar nos botões. De perto, toque com o dedo. Segure e arraste para rolar.</p>
    <p class="aj so-vr">Para mudar a telinha de lugar, aponte para a barra dourada embaixo dela, faça a pinça e leve.</p>
    <p class="aj so-vr">Para abrir ou fechar a telinha, toque no robô.</p>
  </div>
  <div id="tela-opcoes" class="tela-pag" hidden><div id="opcoes-linhas" class="linhas"></div></div>
  <div id="tela-projetos" class="tela-pag" hidden></div>
  <div id="tela-backup" class="tela-pag" hidden><h2>Backup neste aparelho</h2>
    <p class="aj">Salva os seus dados num arquivo, sem internet. O arquivo é cifrado: só abre com a sua senha.</p>
    <div class="fila"><label class="marca"><input id="bkp-chaves" type="checkbox"> Levar também as conexões de IA (com as chaves)</label><button id="bkp-salvar" type="button" class="ok">💾 Salvar backup</button><label class="bt-arq">📂 Restaurar de um arquivo<input id="bkp-arquivo" type="file" accept=".json,application/json"></label></div>
    <p id="bkp-estado" role="status"></p>
    <p class="aj">Vai no arquivo: Fontes, configurações, opções do jogo, personagem da IA e o texto da conversa. Não vão: modelos 3D do baú, fotos e áudios.</p>
    <p class="aj">Restaurar soma: nada do que já está aqui é apagado. Escolha o arquivo antes de entrar no VR.</p></div>
  <div id="tela-config" class="tela-pag" hidden><div id="palco"></div></div>
</div>
<div id="tela-alerta" role="status" hidden></div>
<header id="tela-barra"><button type="button" data-clique="alternarMenu" aria-label="Menu">☰</button></header>
<div id="tela-menu-fundo" data-clique="alternarMenu" hidden></div><aside id="tela-menu" hidden>${MENU}</aside>
<div id="tela-modal" role="dialog" aria-modal="true" hidden><div><p id="modal-texto"></p><input id="modal-campo" class="campo" autocomplete="off" aria-label="Resposta" hidden><div id="modal-lista" hidden></div><div class="bt"><button type="button" class="so-vr rola" data-rolar="-1" aria-label="Rolar para cima">▲</button><button type="button" class="so-vr rola" data-rolar="1" aria-label="Rolar para baixo">▼</button><button id="modal-nao" type="button">Cancelar</button><button id="modal-ok" type="button" class="ok">OK</button></div></div></div>
<div id="tela-teclado" hidden></div>`;

/* ============ 2. ESTADO ============ */
/* páginas que abrem sem senha e o nome de cada uma */
const LIVRES = new Set(['inicio', 'opcoes']), NOMES = { login: 'Entrar', inicio: 'Início', opcoes: 'Opções do jogo', chat: 'Chat', config: 'Configurações', fontes: 'Fontes e Skills', projetos: 'Meus projetos', backup: 'Backup' };
const extras = new Map();   // páginas criadas por outros mods
let atual = 'login', novo = false, semSenha = false, depois = null, configPronta = false;
let prog = null, quadrado = null, olho = [0, 1.6, 0], frente = [0, 0, -1], lugar3D = trs([0, -9, 0]), noVRantes = false, chaveAparelho = null, levando = null, miraAlca = false, comErro = false;
const tela = document.createElement('section'); tela.id = 'tela'; tela.className = 'mini'; tela.setAttribute('aria-label', 'Telinha do Arsenal'); tela.innerHTML = PAGINAS_HTML; document.body.append(tela);
const CLICAVEL = 'button,a[href],input,select,textarea,label,summary,audio,[data-clique]', ehMini = () => tela.classList.contains('mini'), jogando = () => !!M.aparelho || M.noVR;
/* 🟥 a ponte entre os mods da telinha: cada um põe aqui o que os outros usam */
const PAINEL = window.PAINEL = { opcoes: {}, get emVR() { return M.noVR; } };

/* ============ 3. PÁGINAS, SENHA E MENU ============ */
/* Config e Fontes moram na mesma página, a do mod_03_agente.js */
const doAgente = n => n === 'config' || n === 'fontes', existe = n => n in NOMES || extras.has(n);
/* 🟥 deixa visível só a página pedida */
function mostrarPagina(n) { atual = n; const id = 'tela-' + (doAgente(n) ? 'config' : n); for (const p of gid('tela-corpo').children) if (p.classList.contains('tela-pag')) p.hidden = p.id !== id; }
/* 🟨 abre e fecha o menu do lado direito */
function menu(abrir) { gid('tela-menu').hidden = gid('tela-menu-fundo').hidden = !abrir; if (abrir) { acertarBotoes(); gid('tela-menu').scrollTop = 0; } }
/* 🟩 mostra só os botões que servem agora */
function acertarBotoes() {
  const j = jogando(), g = M.ondeEstou === 'galpao'; for (const b of tela.querySelectorAll('.jogando')) b.hidden = !j || b.classList.contains('noGalpao') && !g;
  for (const b of tela.querySelectorAll('[data-faz=porta]')) b.textContent = g ? '🧰 Ir para o Arsenal' : '🏭 Ir para o galpão'; gid('menu-vr').disabled = gid('vr').disabled; gid('tela-sair').hidden = !PAINEL.banco?.aberto;
}
/* 🟨 abre uma página. Sem senha, só as do jogo abrem */
function aba(n) {
  if (!existe(n)) n = 'chat'; if (!PAINEL.banco?.aberto && !LIVRES.has(n) && n !== 'login') { depois = n; n = 'login'; }
  fecharTeclado(); menu(false); acertarBotoes(); gid('tela-nome').textContent = NOMES[n] || extras.get(n).nome; for (const b of gid('tela-menu').querySelectorAll('[data-aba]')) b.classList.toggle('ativo', b.dataset.aba === n);
  abaAtual = doAgente(n) ? 'agente' : n; if (n !== atual) gid('tela-config').scrollTop = 0; mostrarPagina(n);
  if (n === 'opcoes') PAINEL.paginaOpcoes(gid('opcoes-linhas')); if (n === 'projetos') PAINEL.projetos.abrir();
  if (n === 'chat' || doAgente(n)) window.agenteIr(n); else window.agenteAoTrocarAba?.(); extras.get(n)?.aoAbrir?.(); mudou();
}
/* 🟥 o mod_03 chama isto quando a tela dele ainda não foi desenhada */
function mostrar(n) {
  if (n !== 'agente') return aba(n); abaAtual = 'agente'; if (!doAgente(atual)) mostrarPagina('config'); if (configPronta) return; configPronta = true;
  const p = gid('palco'); p.textContent = 'Abrindo…'; Promise.resolve().then(() => ERP_MODULOS.agente.desenhar(p)).catch(e => { configPronta = false; console.error(e); p.textContent = '⚠️ ' + e.message; });
}
/* 🟩 textos da página da senha: criar ou entrar */
function modoLogin(n) {
  novo = n; gid('login-t').textContent = n ? 'Crie a sua senha' : 'Entrar no Arsenal'; gid('login-info').textContent = n ? 'Primeiro acesso. A senha protege as suas conexões de IA neste aparelho (mínimo de 8 caracteres). Não há como recuperá-la. O que você já tinha na telinha antiga vem junto.' : 'Digite a sua senha.';
  gid('senha2').hidden = !n; gid('senha').value = gid('senha2').value = ''; gid('senha').autocomplete = n ? 'new-password' : 'current-password'; gid('login-ok').textContent = n ? 'Criar senha e entrar' : 'Entrar'; gid('login-esq').hidden = n; gid('login-erro').textContent = '';
}
/* 🟥 confere a senha e abre o cofre */
async function enviarLogin(e) {
  e.preventDefault(); const s = gid('senha').value, erro = gid('login-erro'), b = gid('login-ok'); if (b.disabled) return; if (novo && s !== gid('senha2').value) { erro.textContent = 'As senhas não conferem.'; return; } b.disabled = true; erro.textContent = 'Abrindo…';
  try { await (novo ? PAINEL.banco.criar(s) : PAINEL.banco.entrar(s)); modoLogin(false); const h = await regLer(11), d = depois; depois = null; aba(d || (h?.conexoes?.length ? 'chat' : 'config')); } catch (x) { erro.textContent = x.message || 'Não deu certo.'; } b.disabled = false;
}
/* 🟥 sem a senha, só dá para apagar e começar de novo */
async function esqueci() { if (!await perguntar({ texto: 'Sem a senha, a única saída é apagar as conexões de IA, as Fontes e a conversa deste aparelho e começar de novo.\nO baú e os outros sistemas não são afetados.\n\nApagar agora?', ok: 'Apagar tudo' })) return; await PAINEL.banco.apagarTudo(); modoLogin(true); }
/* 🟨 abre a telinha. Sem dizer a página, abre a última, ou a senha */
function abrir(id) {
  if (id === 'ajustes') id = 'config'; if (!id) id = atual !== 'login' ? atual : PAINEL.banco?.aberto ? 'chat' : semSenha ? 'inicio' : 'login'; if (id === 'login') depois = null;
  const nova = ehMini(); if (nova) { if (M.aparelho) M.zera(); tela.classList.remove('mini'); if (M.noVR) porNaFrente(); M.som(420, .05); } aba(id);
}
/* 🟨 fecha a telinha */
function fechar() { if (ehMini()) return; fecharTeclado(); menu(false); tela.classList.add('mini'); sobre = null; levando = null; M.som(260, .05); }
/* 🟩 mostra um recado embaixo da telinha */
function recado(t) { if (t) { mostrarAlerta(t); mudou(); } else gid('tela-alerta').hidden = true; }
/* 🟨 entra ou sai do VR */
function trocarVR() { if (!M.noVR) fechar(); setTimeout(() => gid('vr').click(), 30); }
/* 🟩 o que cada botão com data-faz faz */
const FAZER = {
  porta() { fechar(); window.sala.passarPorta(); }, bau() { fechar(); window.sala.abrirBau(); }, arrumar() { window.sala.arrumar(); recado('Tudo no lugar.'); }, luz() { window.sala.luz(); },
  frente() { menu(false); porNaFrente(); }, esconder: () => fechar(), vr: () => trocarVR(), titulo() { fechar(); if (M.aparelho) window.sala.abrirMenu(); },
  falar() { aba('chat'); if (atual === 'chat') gid('ia-anx-audio').click(); },
  bloquear() { PAINEL.banco.sair(); semSenha = false; depois = null; gid('palco').textContent = ''; configPronta = false; modoLogin(false); aba('login'); }
};
/* 🟥 uma página feita por outro mod: { id, nome, montar(caixa), aoAbrir() } */
function pagina(p) {
  const cx = el('div', { className: 'tela-pag extra', hidden: true, id: 'tela-' + p.id }); p.montar(cx); if (p.id === 'chat' || p.id === 'ajustes') return;   /* estas duas agora são do mod_03 */
  gid('tela-corpo').append(cx); extras.set(p.id, p); LIVRES.add(p.id);
}
/* 🟥 cria um pedaço da página: tipo, dados e o que vai dentro */
const el = (tipo, dados = {}, dentro = []) => { const e = Object.assign(document.createElement(tipo), dados); e.append(...[dentro].flat()); return e; };
/* 🟥 cria um botão */
const criarBotao = (texto, faz, classe = '') => el('button', { type: 'button', textContent: texto, className: classe, onclick: faz });

/* ============ 4. JANELA DE PERGUNTA ============ */
/* tipo: nada = confirmar (true/false); "texto" = escrever (texto/null); "lista" = escolher um dos itens (índice/null) */
let fecharModal = null;
/* 🟨 janela de pergunta: confirmar, escrever ou escolher */
function perguntar(o) {
    if (fecharModal) fecharModal(null); fecharTeclado(); if (M.noVR && ehMini()) { tela.classList.remove("mini"); porNaFrente(); } tela.classList.add("pergunta");   /* a pergunta precisa aparecer, mesmo com a telinha fechada */
    return new Promise(ok => {
        const cx = gid("tela-modal"), cp = gid("modal-campo"), li = gid("modal-lista"); gid("modal-texto").textContent = o.texto; cp.hidden = o.tipo !== "texto"; cp.type = o.senha ? "password" : "text"; cp.value = o.valor || ""; li.hidden = o.tipo !== "lista"; li.textContent = "";
        gid("modal-ok").hidden = o.tipo === "lista"; gid("modal-ok").textContent = o.ok || "OK";
        (o.itens || []).forEach((t, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; if (i === o.valor) b.className = "on"; b.onclick = () => fecharModal(i); li.appendChild(b); });
        fecharModal = v => { fecharModal = null; cx.hidden = true; tela.classList.remove("pergunta"); fecharTeclado(); ok(v); };
        gid("modal-ok").onclick = () => fecharModal(o.tipo === "texto" ? cp.value : true); gid("modal-nao").onclick = () => fecharModal(o.tipo ? null : false);
        cx.hidden = false; const on = li.querySelector(".on"); if (on) on.scrollIntoView({ block: "center" });
        if (o.tipo === "texto") { if (M.noVR) abrirTeclado(cp); else cp.focus(); }
    });
}
/* No VR o navegador não mostra confirm() e prompt(). O primeiro toque responde "não" e abre a nossa janela;
   se a pessoa confirmar, o mesmo botão é tocado de novo, já com a resposta. */
let ultimo = null, resposta = null, natConfirm = window.confirm.bind(window), natPrompt = window.prompt.bind(window), natAlert = window.alert.bind(window);
/* 🟥 responde no lugar do confirm e do prompt, que não aparecem no VR */
function noVR(o, vazio) {
    if (resposta) { const r = resposta.v; resposta = null; return r; }
    const el = ultimo;
    perguntar(o).then(v => { if (v === null || v === false || !el || !el.isConnected) return; const r = resposta = { v }; el.click(); setTimeout(() => { if (resposta === r) resposta = null; }, 2000); });
    return vazio;
}
window.confirm = t => M.noVR ? noVR({ texto: String(t) }, false) : natConfirm(t);
window.prompt = (t, v) => M.noVR ? noVR({ texto: String(t), tipo: "texto", valor: v }, null) : natPrompt(t, v);
window.alert = t => M.noVR ? mostrarAlerta(String(t), "erro") : natAlert(t);
/* 🟥 pergunta antes de abrir um endereço fora do VR */
async function abrirLink(url, motivo) {
    if (!await perguntar({ texto: (motivo ? motivo + "\n\n" : "") + "Este endereço abre fora do VR:\n" + url + "\n\nSair do VR e abrir?", ok: "Sair e abrir" })) return;
    const w = window.open(url, "_blank"); if (w) w.opener = null; if (M.noVR) gid("vr").click();
    /* se o navegador não deixar abrir sozinho, o link fica esperando na telinha */
    mostrarAlerta(""); const a = document.createElement("a"), al = gid("tela-alerta"); a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = "Abrir " + url; al.appendChild(a); clearTimeout(mostrarAlerta.t); mostrarAlerta.t = setTimeout(() => { al.hidden = true; }, 60000);
}

/* ============ 5. TECLADO DO VR ============ */
let campo = null, folha = 0, maiusc = false, deixaFoco = false;
const FOLHAS = [["1234567890", "qwertyuiop", "asdfghjklç", "zxcvbnm,.?-_"], ["1234567890", "@#$%&*()-_", "+=/\\|<>[]{", "}:;!\"'~^`."], ["áàâãéêíóô", "õúüñºª°§€£", "“”‘’«»…–—•", "¿¡×÷±²³¹½¼"]];
const digitavel = el => el && (el.tagName === "TEXTAREA" || el.tagName === "INPUT" && !/^(checkbox|radio|button|submit|file|range|color|hidden)$/.test(el.type)) && !el.disabled && !el.readOnly;
/* 🟩 monta as teclas do teclado do VR */
function montarTeclado() {
    const cx = gid("tela-teclado"); cx.textContent = "";
    const linha = l => { const d = document.createElement("div"); for (const [id, t, c] of l) { const b = document.createElement("button"); b.type = "button"; b.dataset.tecla = id; b.textContent = t; if (c) b.className = c; d.appendChild(b); } cx.appendChild(d); };
    FOLHAS[folha].forEach((r, i) => linha([...r].map(k => { k = maiusc ? k.toUpperCase() : k; return ["=" + k, k]; }).concat(i === 3 ? [["apaga", "⌫", "g"]] : [])));
    const sis = false;   /* o teclado do sistema não é usado: o nosso fica na própria telinha */
    linha([["maiusc", maiusc ? "abc" : "ABC", "g"], ["folha", ["@#1", "áéí", "abc"][folha], "g"], ["= ", "espaço", "e"], ["colar", "Colar", "g"]].concat(sis ? [["sistema", "Teclado Quest", "g"]] : [], campo && campo.tagName === "TEXTAREA" ? [["linha", "↵", "g"]] : [], [["limpar", "Limpar", "g"], ["pronto", campo && (campo.form || campo.id === "ia-chat-input") ? "Enviar" : "Pronto", "g ok"]]));
}
/* 🟨 abre o teclado para um campo */
function abrirTeclado(el) {
    if (el.readOnly) return; if (campo) campo.classList.remove("digitando"); campo = el; folha = 0; maiusc = false;
    el.classList.add("digitando"); montarTeclado(); gid("tela-teclado").hidden = false; tela.classList.add("teclando"); el.scrollIntoView({ block: "center" });
}
/* 🟨 fecha o teclado */
function fecharTeclado() { if (!campo) return; const c = campo; campo = null; c.classList.remove("digitando"); c.dispatchEvent(new Event("change", { bubbles: true })); if (document.activeElement === c) c.blur(); gid("tela-teclado").hidden = true; tela.classList.remove("teclando"); }
/* 🟥 põe o texto no campo e avisa a página */
function escrever(v) { const m = campo.maxLength; campo.value = m > 0 ? v.slice(0, m) : v; campo.dispatchEvent(new Event("input", { bubbles: true })); mudou(); }
/* 🟨 faz o que cada tecla manda */
async function tecla(id) {
    const c = campo; if (!c) return;
    if (id[0] === "=") escrever(c.value + id.slice(1));
    else if (id === "apaga") escrever([...c.value].slice(0, -1).join(""));
    else if (id === "limpar") escrever("");
    else if (id === "maiusc") { maiusc = !maiusc; montarTeclado(); }
    else if (id === "folha") { folha = (folha + 1) % 3; montarTeclado(); }
    else if (id === "sistema") { deixaFoco = true; c.focus(); deixaFoco = false; }
    else if (id === "colar") { try { const t = await navigator.clipboard.readText(); if (campo === c) escrever(c.value + (c.tagName === "TEXTAREA" ? t : t.trim())); } catch (e) { mostrarAlerta("O navegador não deixou colar dentro do VR. Saia do VR e cole o texto na telinha da página.", "erro"); } }
    else if (id === "pronto") { const f = c.form; fecharTeclado(); if (f) f.requestSubmit(); else if (c.id === "modal-campo") gid("modal-ok").click(); else if (c.id === "ia-chat-input" && c.value.trim()) gid("ia-chat-enviar").click(); }
    else if (id === "linha") escrever(c.value + "\n");
}

/* ============ 6. PINTAR A TELINHA PARA O VR ============ */
/* Percorre os elementos visíveis de #tela e pinta fundo, borda, texto e campos nas mesmas posições. */
const PW = TELA.L, PH = TELA.H, ESC = TELA.nitidez;
let cnv = null, limpo = null, cx = null, tex = null, alvos = [], ox = 0, oy = 0, refaz = true, repinta = true, espera = 0, sobre = null;
const mudou = () => { refaz = true; };
const vazia = c => c === "transparent" || /, 0\)$/.test(c) && c.startsWith("rgba"), px = v => parseFloat(v) || 0;
const corte = (a, b) => [max(a[0], b[0]), max(a[1], b[1]), min(a[2], b[2]), min(a[3], b[3])];
const fonte = cs => cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
/* 🟥 desenha fundo e borda de uma parte */
function caixa(cs, x, y, w, h) {
    const r = min(px(cs.borderTopLeftRadius), w / 2, h / 2), b = ["Top", "Right", "Bottom", "Left"].map(l => cs["border" + l + "Style"] === "none" ? 0 : px(cs["border" + l + "Width"]));
    if (!vazia(cs.backgroundColor)) { cx.fillStyle = cs.backgroundColor; cx.beginPath(); cx.roundRect(x, y, w, h, r); cx.fill(); }
    if (b.every(v => v && v === b[0])) { cx.strokeStyle = cs.borderTopColor; cx.lineWidth = b[0]; cx.setLineDash(cs.borderTopStyle === "dashed" ? [5, 4] : []); cx.beginPath(); cx.roundRect(x + b[0] / 2, y + b[0] / 2, w - b[0], h - b[0], max(0, r - b[0] / 2)); cx.stroke(); cx.setLineDash([]); }
    else { if (b[0]) { cx.fillStyle = cs.borderTopColor; cx.fillRect(x, y, w, b[0]); } if (b[1]) { cx.fillStyle = cs.borderRightColor; cx.fillRect(x + w - b[1], y, b[1], h); } if (b[2]) { cx.fillStyle = cs.borderBottomColor; cx.fillRect(x, y + h - b[2], w, b[2]); } if (b[3]) { cx.fillStyle = cs.borderLeftColor; cx.fillRect(x, y, b[3], h); } }
    if (cs.outlineStyle === "solid" && px(cs.outlineWidth)) { const o = px(cs.outlineWidth); cx.strokeStyle = cs.outlineColor; cx.lineWidth = o; cx.beginPath(); cx.roundRect(x - o / 2, y - o / 2, w + o, h + o, r); cx.stroke(); }
}
const faixaTxt = document.createRange();
/* 🟥 desenha um texto no mesmo lugar da página */
function textoEm(no, cs, clip) {
    const s = no.data; if (!/\S/.test(s)) return; faixaTxt.selectNodeContents(no); const g = faixaTxt.getBoundingClientRect(); if (!g.width || g.bottom - oy < clip[1] || g.top - oy > clip[3]) return;
    cx.font = fonte(cs); cx.fillStyle = cs.color; cx.textBaseline = "middle"; cx.textAlign = "left"; const sub1 = cs.textDecorationLine.includes("underline"), cx1 = cs.textTransform === "uppercase";
    const pinta = (a, b) => { faixaTxt.setStart(no, a); faixaTxt.setEnd(no, b); const rs = faixaTxt.getClientRects(); if (!rs.length) return; if (rs.length > 1 && b - a > 1) { const l = [...s.slice(a, b)]; let i = a; for (const c of l) { pinta(i, i += c.length); } return; } const r = rs[0], y = r.top - oy; if (y > clip[3] || y + r.height < clip[1]) return; const t = s.slice(a, b); cx.fillText(cx1 ? t.toUpperCase() : t, r.left - ox, y + r.height / 2 + 1); if (sub1) cx.fillRect(r.left - ox, y + r.height * .86, r.width, 1); };
    for (const m of s.matchAll(/\S+/g)) pinta(m.index, m.index + m[0].length);
}
/* quebra o texto do campo em linhas; guarda o resultado, porque uma Fonte pode ter milhares de linhas */
const quebras = new WeakMap(), larguras = new Map();
/* 🟥 quebra o texto de um campo em linhas */
function linhas(el, t, larg, f) {
    const g = quebras.get(el); if (g && g.t === t && g.larg === larg && g.f === f) return g.ls;
    let L = larguras.get(f); if (!L) larguras.set(f, L = new Map()); const w = c => { let n = L.get(c); if (n === undefined) L.set(c, n = cx.measureText(c).width); return n; };
    const ls = []; for (const p of t.split("\n")) { let l = "", n = 0; for (const c of p) { const d = w(c); if (n + d > larg && l) { const k = l.lastIndexOf(" "); if (k > 0) { ls.push(l.slice(0, k)); l = l.slice(k + 1); n = 0; for (const x of l) n += w(x); } else { ls.push(l); l = ""; n = 0; } } l += c; n += d; } ls.push(l); }
    quebras.set(el, { t, larg, f, ls }); return ls;
}
/* 🟥 desenha um campo: texto, lista, caixinha ou barra */
function campoEm(el, cs, x, y, w, h) {
    if (el.type === "checkbox" || el.type === "radio") { cx.fillStyle = el.checked ? "#1d4ed8" : "#fff"; cx.strokeStyle = el.checked ? "#1d4ed8" : "#6b7280"; cx.lineWidth = 1.5; cx.beginPath(); cx.roundRect(x, y, w, h, el.type === "radio" ? w / 2 : 3); cx.fill(); cx.stroke(); if (el.checked) { cx.strokeStyle = "#fff"; cx.lineWidth = 2.2; cx.beginPath(); cx.moveTo(x + w * .22, y + h * .52); cx.lineTo(x + w * .42, y + h * .72); cx.lineTo(x + w * .78, y + h * .28); cx.stroke(); } return; }
    if (el.type === "range") { const k = (el.value - el.min) / (el.max - el.min || 1), m = y + h / 2; cx.fillStyle = "#c7d2fe"; cx.beginPath(); cx.roundRect(x + 8, m - 3, w - 16, 6, 3); cx.fill(); cx.fillStyle = "#4338ca"; cx.beginPath(); cx.roundRect(x + 8, m - 3, (w - 16) * k, 6, 3); cx.fill(); cx.beginPath(); cx.arc(x + 8 + (w - 16) * k, m, 9, 0, 7); cx.fill(); return; }
    const lista = el.tagName === "SELECT", dig = el === campo, val = lista ? (el.selectedOptions[0] ? el.selectedOptions[0].textContent : "") : el.type === "password" ? "•".repeat(el.value.length) : el.value, dica = !val && !dig && el.placeholder;
    const pl = max(6, px(cs.paddingLeft)), larg = w - pl * 2 - (lista ? 18 : 0); cx.save(); cx.beginPath(); cx.rect(x + 2, y + 2, w - 4, h - 4); cx.clip();
    cx.font = fonte(cs); cx.textBaseline = "middle"; cx.textAlign = "left"; cx.fillStyle = cs.color; if (dica) cx.globalAlpha *= .65; const t = dica || val, lh = px(cs.lineHeight) || px(cs.fontSize) * 1.35;
    if (el.tagName === "TEXTAREA") {
        /* quem digita vê o fim do texto; quem lê vê desde o começo e rola com o dedo ou com ▲ ▼ */
        const ls = linhas(el, t, larg, cx.font), cabe = max(1, Math.floor((h - 10) / lh)), curso = el.scrollHeight - el.clientHeight, k = !dig && curso > 2 ? clamp(el.scrollTop / curso, 0, 1) : 0, ini = dig ? max(0, ls.length - cabe) : Math.round(k * max(0, ls.length - cabe)), v = ls.slice(ini, ini + cabe);
        v.forEach((l, i) => cx.fillText(l, x + pl, y + 5 + lh * (i + .5))); if (dig) cx.fillRect(x + pl + 1 + cx.measureText(v[v.length - 1] || "").width, y + 7 + lh * (v.length - 1), 2, lh - 4);
        if (!dig && ls.length > cabe) { const b = max(24, h * cabe / ls.length); cx.fillStyle = "rgba(201,162,74,.95)"; cx.beginPath(); cx.roundRect(x + w - 9, y + (h - b) * k, 6, b, 3); cx.fill(); }
    } else { const tw = cx.measureText(t).width, x0 = x + pl - (dig ? max(0, tw + 4 - larg) : 0); cx.fillText(t, x0, y + h / 2 + 1); if (dig) cx.fillRect(x0 + tw + 1, y + h / 2 - lh * .4, 2, lh * .8); }
    cx.restore(); if (lista) { cx.fillStyle = cs.color; cx.beginPath(); cx.moveTo(x + w - 18, y + h / 2 - 3); cx.lineTo(x + w - 8, y + h / 2 - 3); cx.lineTo(x + w - 13, y + h / 2 + 4); cx.fill(); }
}
/* 🟥 desenha uma parte e tudo que está dentro dela */
function pintar(el, clip) {
    const cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0") return;
    const r = el.getBoundingClientRect(), x = r.left - ox, y = r.top - oy, w = r.width, h = r.height; if (h && w && (y > clip[3] || y + h < clip[1])) return;
    const op = +cs.opacity; if (op < 1) { cx.save(); cx.globalAlpha *= op; }
    if (w && h) { if (cs.display !== "inline" || !vazia(cs.backgroundColor)) caixa(cs, x, y, w, h); if (el !== tela) { const c = corte(clip, [x, y, x + w, y + h]); if (c[2] > c[0] && c[3] > c[1]) alvos.push([el, c]); } }
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) campoEm(el, cs, x, y, w, h);
    else if (el.tagName === "IMG") { if (el.complete && el.naturalWidth && /^(data|blob):/.test(el.src)) cx.drawImage(el, x, y, w, h); }
    else if (el.tagName === "AUDIO") { cx.fillStyle = "#e0e7ff"; cx.beginPath(); cx.roundRect(x, y, w, h, 10); cx.fill(); cx.fillStyle = "#1e1b4b"; cx.font = "700 15px sans-serif"; cx.textAlign = "left"; cx.textBaseline = "middle"; cx.fillText(el.paused ? "▶ Ouvir áudio" : "⏸ Pausar áudio", x + 12, y + h / 2 + 1); }
    else {
        const corta = cs.overflowY !== "visible" || cs.overflowX !== "visible"; let c = clip; if (corta) { c = corte(clip, [x, y, x + w, y + h]); cx.save(); cx.beginPath(); cx.rect(c[0], c[1], max(0, c[2] - c[0]), max(0, c[3] - c[1])); cx.clip(); }
        if (cs.display === "list-item" && cs.listStyleType !== "none" && el.tagName === "LI") { cx.font = fonte(cs); cx.fillStyle = cs.color; cx.textAlign = "right"; cx.textBaseline = "top"; cx.fillText(cs.listStyleType === "decimal" ? [...el.parentNode.children].indexOf(el) + 1 + "." : "•", x - 6, y + 2); }
        const soltos = [];
        for (const f of el.childNodes) {
            if (f.nodeType === 3) textoEm(f, cs, c);
            else if (f.nodeType === 1 && !/^(OPTION|SCRIPT|STYLE|IFRAME)$/.test(f.tagName)) { if (el.tagName === "DETAILS" && !el.open && f.tagName !== "SUMMARY") continue; const p = getComputedStyle(f).position; if (p === "absolute" || p === "fixed") soltos.push(f); else pintar(f, c); }
        }
        soltos.sort((a, b) => (+getComputedStyle(a).zIndex || 0) - (+getComputedStyle(b).zIndex || 0)).forEach(f => pintar(f, c));
        if (corta) { cx.restore(); if (rolavel(el)) { const k = h / el.scrollHeight; cx.fillStyle = "rgba(201,162,74,.85)"; cx.beginPath(); cx.roundRect(x + w - 8, y + el.scrollTop * k, 6, max(24, h * k), 3); cx.fill(); } }
    }
    if (op < 1) cx.restore();
}
const rolavel = el => el.scrollHeight > el.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(el).overflowY);
/* 🟥 desenha a telinha inteira */
function desenhar() {
    const o = tela.getBoundingClientRect(); ox = o.left; oy = o.top; alvos = []; cx = limpo.getContext("2d"); cx.setTransform(ESC, 0, 0, ESC, 0, 0); cx.globalAlpha = 1; cx.fillStyle = "#14251f"; cx.fillRect(0, 0, PW, PH); pintar(tela, [0, 0, PW, PH]);
}

/* 🟥 junta o desenho com o contorno do botão apontado e manda para a placa de vídeo */
function compor() {
  if (!tex) { tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, tex); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  const g = cnv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(limpo, 0, 0); g.setTransform(ESC, 0, 0, ESC, 0, 0); const a = sobre && alvos.find(v => v[0] === sobre); if (a) { const c = a[1]; g.lineWidth = 3.5; g.strokeStyle = '#f5b52a'; g.beginPath(); g.roundRect(c[0] + 1, c[1] + 1, c[2] - c[0] - 2, c[3] - c[1] - 2, 7); g.stroke(); }
  gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cnv); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0);
}
/* 🟥 programa da placa de vídeo que mostra a telinha e a alça */
function criarPrograma() {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, '#version 300 es\nlayout(location=0)in vec2 p;uniform mat4 uVP,uM;out vec2 u;void main(){u=vec2(p.x+.5,.5-p.y);gl_Position=uVP*uM*vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, '#version 300 es\nprecision mediump float;in vec2 u;uniform sampler2D uT;uniform float uF;uniform vec4 uC;out vec4 o;void main(){o=vec4(mix(texture(uT,u).rgb,uC.rgb,uC.a)*uF,1.);}']]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); }
  gl.linkProgram(p); prog = { p }; for (const [k, n] of [['vp', 'uVP'], ['m', 'uM'], ['t', 'uT'], ['f', 'uF'], ['c', 'uC']]) prog[k] = gl.getUniformLocation(p, n);
  quadrado = gl.createVertexArray(); gl.bindVertexArray(quadrado); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, .5, .5, -.5, -.5, .5, .5, -.5, .5]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
}
/* 🟥 o motor chama isto em cada olho: desenha a telinha no ar */
function desenho(VP, olhoAgora) {
  olho = [...olhoAgora]; frente = norm([VP[3], VP[7], VP[11]]); if (!M.noVR || ehMini() || !tex) return; if (!prog) criarPrograma();
  const antes = gl.getParameter(gl.CURRENT_PROGRAM), por = (x, y, l, h, cor) => { gl.uniformMatrix4fv(prog.m, false, mm(lugar3D, trs([x, y, 0], [0, 0, 0, 1], [l, h, 1]))); gl.uniform4f(prog.c, ...cor); gl.drawArrays(gl.TRIANGLES, 0, 6); };
  gl.useProgram(prog.p); gl.uniformMatrix4fv(prog.vp, false, VP); gl.uniform1f(prog.f, window.sala?.fade ?? 1); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(prog.t, 5); gl.bindVertexArray(quadrado); gl.disable(gl.CULL_FACE);
  por(0, 0, TELA.metros, ALTO, [0, 0, 0, 0]); const k = TELA.metros / TELA.L, claro = levando || miraAlca ? 1 : .72; por(0, ALTO / 2 - (ALCA.y0 + ALCA.y1) / 2 * k, ALCA.x * 2 * k, 15 * k, [.96 * claro, .77 * claro, .09 * claro, 1]);
  gl.enable(gl.CULL_FACE); gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(null); gl.useProgram(antes);
}
/* 🟥 põe a telinha num ponto, virada para o rosto */
function por3D(p) { const n = norm(sub(olho, p)); lugar3D = trs(p, qMul(qAxis(Y, Math.atan2(n[0], n[2])), qAxis(X, -Math.asin(clamp(n[1], -1, 1))))); }
/* 🟩 põe a telinha na frente do rosto, parada no ar */
function porNaFrente() {
  const f = norm([frente[0], 0, frente[2]]), L = LUGARES[M.ondeEstou], p = add(olho, mul(f, TELA.longe)); p[0] = clamp(p[0], L.min[0] + .15, L.max[0] - .15); p[2] = clamp(p[2], L.min[2] + .15, L.max[2] - .15); p[1] = max(.75, olho[1] - .12); por3D(p); mudou();
}

/* ============ 7. MÃOS NO VR ============ */
/* 🟥 passa um ponto do mundo para a telinha: x, y em pontos do desenho e z em metros */
function naTela(p) { const d = [p[0] - lugar3D[12], p[1] - lugar3D[13], p[2] - lugar3D[14]], e = k => d[0] * lugar3D[k] + d[1] * lugar3D[k + 1] + d[2] * lugar3D[k + 2]; return [(e(0) / TELA.metros + .5) * TELA.L, (.5 - e(4) / ALTO) * TELA.H, e(8)]; }
const dentroDaTela = q => q[0] >= 0 && q[1] >= 0 && q[0] <= TELA.L && q[1] <= TELA.H, naAlca = q => abs(q[0] - TELA.L / 2) < ALCA.x + 15 && q[1] > ALCA.y0 - 2 && q[1] < ALCA.y1;
/* 🟥 acha a parte desenhada em um ponto */
function em(x, y) { for (let i = alvos.length - 1; i >= 0; i--) { const c = alvos[i][1]; if (x >= c[0] && x <= c[2] && y >= c[1] && y <= c[3]) return alvos[i][0]; } return null; }
/* 🟥 acha o botão ou campo de uma parte */
const botaoDe = e => { const b = e && e.closest(CLICAVEL + ',[data-rk-alt]'); return b && tela.contains(b) && !b.disabled ? b : null; };
/* 🟥 rola a parte que está embaixo do dedo */
function rolar(e, dy) { for (; e && e !== tela.parentNode; e = e.parentElement) if (rolavel(e)) { const a = e.scrollTop; e.scrollTop += dy; if (e.scrollTop !== a) return mudou(); } }
/* 🟥 faz o que o botão ou o campo apontado manda */
function acionar(e, x) {
  const b = botaoDe(e); if (!b) return; M.som(620, .03); mudou(); if (b.dataset.tecla) return tecla(b.dataset.tecla); if (digitavel(b)) return abrirTeclado(b);
  if (b.type === 'range') { const a = alvos.find(v => v[0] === b); if (!a) return; const k = clamp((x - a[1][0] - 8) / (a[1][2] - a[1][0] - 16), 0, 1); b.value = Math.round(+b.min + k * (b.max - b.min)); for (const n of ['input', 'change']) b.dispatchEvent(new Event(n, { bubbles: true })); return; }
  if (b.tagName === 'AUDIO') { if (b.paused) b.play().catch(() => { }); else b.pause(); b.onplay = b.onpause = b.onended = mudou; return; }
  const link = b.closest('a[href]'); if (link) { if (/^https?:/.test(link.href) && !link.getAttribute('href').startsWith('#')) abrirLink(link.href); return; }
  if (b.tagName === 'SELECT') { perguntar({ texto: b.title || 'Escolha uma opção', tipo: 'lista', itens: [...b.options].map(o => o.textContent), valor: b.selectedIndex }).then(i => { if (i === null || i === b.selectedIndex) return; b.selectedIndex = i; for (const n of ['input', 'change']) b.dispatchEvent(new Event(n, { bubbles: true })); mudou(); }); return; }
  if (campo && !gid('tela-teclado').contains(b)) fecharTeclado(); if (!b.closest('#tela-modal')) ultimo = b; b.click();
}
/* 🟥 o motor chama isto para cada mão: apontar, apertar, arrastar e levar a telinha */
function mao(h, ponta) {
  const toque = h.tela ||= {}; if (!M.noVR || ehMini() || h.obj || h.loc) { toque.aperta = null; if (levando?.h === h) levando = null; return; }
  const q = naTela(ponta); let alvo = null, perto = false, apertado = false, alca = false, longe = 0;
  if (dentroDaTela(q) && q[2] < .06 && q[2] > -.05) { alvo = q; perto = true; apertado = toque.aperta?.perto ? q[2] < .03 : q[2] < .008; }
  else if (h.rp) {
    apertado = h.mao ? h.pin < (toque.antes ? .034 : .02) : h.gat > (toque.antes ? .25 : .5);
    if (levando?.h === h) { h.alvo = 'ars_tela'; h.longe = levando.t; if (apertado) { const p = add(add(h.rp, mul(h.rd, levando.t)), levando.d); p[1] = clamp(p[1], .4, 2.4); por3D(p); } else { levando = null; h.pulso(.3, 20); } toque.antes = apertado; return; }
    const n = [lugar3D[8], lugar3D[9], lugar3D[10]], c = [lugar3D[12], lugar3D[13], lugar3D[14]], k = dot(h.rd, n), t = k < -.05 ? dot(sub(c, h.rp), n) / k : -1;
    if (t > 0 && t < 4) { const p = naTela(add(h.rp, mul(h.rd, t))); if (dentroDaTela(p)) { alvo = p; h.longe = t; } else if (naAlca(p)) { alca = true; longe = t; h.longe = t; h.alvo = 'ars_tela'; } }
  }
  if (alca !== !!toque.alca) { toque.alca = alca; miraAlca = alca; if (alca) h.pulso(.15, 12); }
  if (alca && apertado && !toque.antes) { levando = { h, t: longe, d: sub([lugar3D[12], lugar3D[13], lugar3D[14]], add(h.rp, mul(h.rd, longe))) }; h.pulso(.7, 30); }
  if (alvo) { h.alvo = 'ars_tela'; const b = botaoDe(em(alvo[0], alvo[1])); if (b !== sobre) { sobre = b; repinta = true; if (b) h.pulso(.15, 12); } } else if (!toque.aperta && sobre && toque.estava) { sobre = null; repinta = true; }
  toque.estava = !!alvo; if (apertado && !toque.antes && alvo) toque.aperta = { y0: alvo[1], y: alvo[1], x: alvo[0], perto, e: em(alvo[0], alvo[1]), andou: false };
  const a = toque.aperta; if (a && alvo && apertado) { if (abs(alvo[1] - a.y0) > 16) a.andou = true; if (a.andou) rolar(a.e, a.y - alvo[1]); a.y = alvo[1]; }
  if (a && !apertado) { toque.aperta = null; if (!a.andou) { h.pulso(.7, 30); acionar(a.e, a.x); } } toque.antes = apertado;
}

/* ============ 8. COFRE DO APARELHO ============ */
/* Guarda o que não precisa de senha: link do Drive e outros ajustes dos mods. */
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

/* ============ 9. FOTO DE UM MODELO ============ */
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
  c.putImageData(im, 0, 0); mudou();
}

/* ============ 10. PRIMEIRA TELA DO JOGO ============ */
/* 🟩 põe na primeira tela os botões da telinha e de sair */
function montarInicio() {
  const ops = gid('ops'); if (!ops) return; const b = criarBotao('Abrir a telinha (menu)', () => { M.audio(); abrir(); }); b.id = 'arsInicio';
  ops.after(b, criarBotao('Sair do jogo', () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); window.close(); setTimeout(() => perguntar({ texto: 'O navegador não deixa o jogo se fechar sozinho.\n\nUse o botão de início do celular, ou feche a aba.', ok: 'Entendi' }), 400); }));
}

/* ============ 11. LIGAR NO JOGO ============ */
/* 🟨 liga os botões da telinha. Chamada uma vez */
function ligarBotoes() {
  gid('tela-x').onclick = fechar; gid('f-login').onsubmit = enviarLogin; gid('login-esq').onclick = () => esqueci().catch(e => { gid('login-erro').textContent = e.message; }); gid('login-pular').onclick = () => { semSenha = true; const d = depois; depois = null; aba(d && LIVRES.has(d) ? d : 'inicio'); };
  tela.addEventListener('click', e => {
    const b = e.target.closest('[data-barra],[data-aba],[data-faz],[data-rolar],[data-clique]'); if (!b) return; if (b.dataset.barra) aba(b.dataset.barra); else if (b.dataset.aba) aba(b.dataset.aba); else if (b.dataset.faz) { menu(false); FAZER[b.dataset.faz](); } else if (b.dataset.clique === 'alternarMenu') menu(gid('tela-menu').hidden);
    else if (b.dataset.rolar) { const c = ['modal-lista', 'tela-menu', 'ia-chat-mensagens'].map(gid).concat([...tela.querySelectorAll('.tela-pag')]).find(x => x && x.offsetParent && rolavel(x)); if (c) { c.scrollTop += b.dataset.rolar * 260; mudou(); } }
  });
  /* no VR, escolher arquivo não abre, e o teclado do sistema não pode tapar o nosso */
  tela.addEventListener('click', e => { if (M.noVR && e.target.type === 'file') { e.preventDefault(); recado('Para escolher foto ou arquivo, saia do VR. O anexo fica aqui quando você voltar.'); } }, true);
  const focar = HTMLElement.prototype.focus; HTMLElement.prototype.focus = function (o) { if (M.noVR && !deixaFoco && tela.contains(this)) return; return focar.call(this, o); };
  const rolarAte = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function (o) { return rolarAte.call(this, M.noVR && o && o.behavior ? Object.assign({}, o, { behavior: 'auto' }) : o); };
  new MutationObserver(mudou).observe(tela, { subtree: true, childList: true, attributes: true, characterData: true }); for (const e of ['input', 'change', 'scroll', 'toggle']) tela.addEventListener(e, mudou, true);
  /* o chat e as janelas que o mod_03 cria entram na telinha */
  new MutationObserver(l => { for (const m of l) for (const n of m.addedNodes) if (n.id === 'chat-flut-painel') { gid('tela-corpo').append(n); const c = gid('ia-chat-mensagens'); c.scrollTop = c.scrollHeight; } else if (n.nodeName === 'DIV' && n.style.position === 'fixed') tela.append(n); }).observe(document.body, { childList: true });
  /* com a telinha aberta, as teclas não mexem no jogo; e segurar o dedo num campo mostra Colar */
  for (const n of ['keydown', 'keyup']) { tela.addEventListener(n, e => { if (n === 'keydown' && e.key === 'Escape') fechar(); e.stopPropagation(); }); addEventListener(n, e => { if (ehMini() || M.noVR || tela.contains(e.target)) return; e.stopPropagation(); if (n === 'keydown' && e.key === 'Escape') fechar(); }, true); } tela.addEventListener('contextmenu', e => e.stopPropagation());
}
/* 🟨 liga a página de backup */
function ligarBackup() {
  const diz = t => { gid('bkp-estado').textContent = t; };
  gid('bkp-salvar').onclick = async () => { const b = gid('bkp-salvar'); if (M.noVR) return diz('Para salvar o arquivo, saia do VR.'); b.disabled = true; try { diz('Preparando…'); const t = await PAINEL.banco.salvarBackup(gid('bkp-chaves').checked), n = nomeVersao('arsenal_backup', 'json'); baixar(n, t); diz('Salvo na pasta Download: ' + n + ' (' + max(1, Math.round(t.length / 1024)) + ' KB). Para abrir, use a sua senha de hoje.'); } catch (e) { diz('⚠️ O backup não foi salvo: ' + e.message); } b.disabled = false; };
  gid('bkp-arquivo').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; diz('Abrindo ' + f.name + '…'); try { const ok = await PAINEL.banco.abrirBackup(await f.text(), () => perguntar({ tipo: 'texto', senha: true, texto: 'Este backup foi feito com outra senha ou em outro aparelho.\n\nDigite a senha que ele tinha quando foi salvo:', ok: 'Abrir' })); diz(ok ? 'Backup restaurado: ' + f.name + '. O que já estava aqui foi mantido.' : 'Nada foi restaurado.'); } catch (x) { diz('⚠️ ' + x.message); } };
}
/* 🟥 põe na Config o cartão do Google Drive e deixa só o backup deste aparelho */
function cartoesDoJogo(drive, dados) { for (const f of A.ajustesExtras || []) f(drive); drive.classList.toggle('hidden', !drive.children.length); for (const c of dados.children) if (!c.querySelector('#btn-bkp-local')) c.style.display = 'none'; }
/* 🟨 prepara tudo quando o jogo abre */
async function criar() {
  cnv = el('canvas', { width: PW * ESC, height: PH * ESC }); limpo = el('canvas', { width: PW * ESC, height: PH * ESC }); ligarBotoes(); ligarBackup(); montarInicio(); botaoHud = criarBotao('Telinha', () => { M.audio(); abrir(); }); botaoHud.id = 'arsBotao'; gid('hud').append(botaoHud);
  gid('login-ok').disabled = true; mostrarPagina('login'); try { if (!temCripto()) throw Error('O jogo precisa ser aberto por um endereço https.'); await PAINEL.banco.abrir(); modoLogin(await PAINEL.banco.novo()); gid('login-ok').disabled = false; } catch (e) { gid('login-t').textContent = 'Não foi possível abrir'; gid('login-erro').textContent = e.message; }
}
let botaoHud = null, rolou = 0;
/* 🟨 o motor chama isto muitas vezes por segundo */
function quadro(dt) {
  if (!cnv) return; if (noVRantes !== M.noVR) { noVRantes = M.noVR; tela.classList.toggle('emvr', noVRantes); fecharTeclado(); levando = null; acertarBotoes(); if (noVRantes && !ehMini()) porNaFrente(); mudou(); }
  if (!M.noVR || ehMini()) return; if (!levando && hypot(olho[0] - lugar3D[12], olho[2] - lugar3D[14]) > 3.5) porNaFrente();
  const st = gid('tela-config').scrollTop + (gid('ia-chat-mensagens')?.scrollTop || 0) * 1e4; if (st !== rolou) { rolou = st; mudou(); }
  espera -= dt; if (refaz && espera <= 0) { refaz = false; espera = .08; repinta = true; try { desenhar(); comErro = false; } catch (e) { limpo.width = limpo.width; if (!comErro) console.error('Telinha:', e); comErro = true; } } if (repinta) { repinta = false; compor(); }
}
Object.assign(PAINEL, { tela: { aba, mostrar, perguntar, mudou, fechar, abrir, get atual() { return atual; } }, cartoesDoJogo });
/* é por aqui que os outros mods usam a telinha */
A.tela = { el, botao: criarBotao, pagina, abrir, fechar, recado, guardar, ler, foto, porNaFrente, mudou, get aberta() { return !ehMini(); }, get olho() { return olho; }, get frente() { return frente; }, get atual() { return ehMini() ? '' : atual; }, descer() { const p = gid('tela-' + atual); if (p) p.scrollTop = p.scrollHeight; mudou(); } };
A.ligarMod({ nome: 'Telinha', criar, quadro, desenho, mao });
})();
