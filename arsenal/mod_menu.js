/*
==============================================
☰ MOD: MENU
==============================================

🎯 PARA QUE SERVE
Arruma a telinha: barra embaixo com Config,
Chat e Fontes, e o menu ☰ do lado direito.
Também põe o botão da telinha na primeira tela
do jogo.

📄 AS PÁGINAS
> Config: ligar e trocar a inteligência
  artificial e o Google Drive.
> Fontes: textos que o ajudante pode ler.
> Meus projetos: mods, repositório e jogos,
  com filtro.

🔒 SEGURANÇA
> As chaves ficam só no aparelho.
> O repositório é só para ler, sem chave.
> Abrir um arquivo do GitHub guarda uma cópia
  nas Fontes. O original não muda.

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
🟦 SEÇÃO 3: PEDAÇOS DA TELA 🟦

🟩 1. cartao
const cartao =
   [Serve para]: cartão com título

🟩 2. marcar
const marcar =
   [Serve para]: caixinha de marcar

🟩 3. campo
const campo =
   [Serve para]: campo com nome em cima

🟩 4. escolha
function escolha
   [Serve para]: lista de escolher: toca e as
   opções abrem embaixo

🟩 5. filtro
function filtro
   [Serve para]: campo de filtro

🟨 6. comCerteza
function comCerteza
   [Serve para]: botão que só age no segundo
   toque

==============================================
🟦 SEÇÃO 4: MENU ☰ 🟦

🟩 7. itensMenu
const itensMenu =
   [Serve para]: o que aparece no menu. Linha
   com um texto só é título

🟨 8. menu
function menu
   [Serve para]: abre e fecha o menu do lado
   direito

🟨 9. irInicio
function irInicio
   [Serve para]: volta para a tela inicial

🟨 10. trocarVR
function trocarVR
   [Serve para]: entra ou sai do VR

🟩 11. montarBarra
function montarBarra
   [Serve para]: barra de baixo: Config, Chat,
   Fontes e ☰

🟩 12. montarInicio
function montarInicio
   [Serve para]: botão na primeira tela do
   jogo

🟩 13. mostrarInicio
function mostrarInicio
   [Serve para]: conta na primeira tela se a
   IA está ligada

==============================================
🟦 SEÇÃO 5: CONFIG 🟦

🟥 14. gravar
async function gravar
   [Serve para]: guarda as conexões,
   embaralhadas, só neste aparelho

🟥 15. erroDe
const erroDe =
   [Serve para]: traduz o erro de conexão

🟩 16. desenharConfig
function desenharConfig
   [Serve para]: monta a página Config, em
   cartões

🟩 17. desenharModelos
function desenharModelos
   [Serve para]: modelos que a chave pode
   usar, filtrados pelo que foi escrito

🟩 18. desenharConexoes
function desenharConexoes
   [Serve para]: conexões guardadas: usar,
   testar, pausar e tirar

🟥 19. chaveNova
const chaveNova =
   [Serve para]: usa a chave escrita, ou a que
   já está guardada para o mesmo provedor

🟨 20. verModelos
async function verModelos
   [Serve para]: pergunta ao provedor quais
   modelos a chave pode usar

🟨 21. criarConexao
async function criarConexao
   [Serve para]: testa a chave e cria a
   conexão

==============================================
🟦 SEÇÃO 6: FONTES 🟦

🟥 22. baixar
function baixar
   [Serve para]: baixa um texto como arquivo

🟨 23. novaFonte
function novaFonte
   [Serve para]: põe um texto novo nas Fontes,
   sem apagar o que tem o mesmo nome

🟨 24. importar
async function importar
   [Serve para]: importa arquivos de texto do
   aparelho

🟩 25. desenharFontes
function desenharFontes
   [Serve para]: monta a página Fontes

🟥 26. fontesVistas
const fontesVistas =
   [Serve para]: Fontes que passam no filtro

🟩 27. desenharListaFontes
function desenharListaFontes
   [Serve para]: mostra as Fontes, com marcar,
   abrir e ligar

🟩 28. editarFonte
function editarFonte
   [Serve para]: abre uma Fonte para ler e
   mudar

🟥 29. contexto
function contexto
   [Serve para]: o que vai das Fontes para a
   IA

==============================================
🟦 SEÇÃO 7: MEUS PROJETOS 🟦

🟩 30. desenharProjetos
function desenharProjetos
   [Serve para]: monta a página, com três abas
   e filtro

🟩 31. desenharListaProj
function desenharListaProj
   [Serve para]: mostra a lista da aba aberta

🟥 32. github
async function github
   [Serve para]: lê a parte pública do GitHub,
   sem chave

🟨 33. abrirRepo
async function abrirRepo
   [Serve para]: abre o repositório ou uma
   pasta dele

🟨 34. abrirItem
async function abrirItem
   [Serve para]: abre uma pasta, guarda um
   texto nas Fontes ou manda um modelo para a
   impressora

🟨 35. buscarJogos
async function buscarJogos
   [Serve para]: lê os links da página inicial
   do site

🟨 36. abrirJogo
function abrirJogo
   [Serve para]: abre outro projeto. O Arsenal
   fecha, por isso pede dois toques

==============================================
🟦 SEÇÃO 8: LIGAR NO JOGO 🟦

🟨 37. criar
function criar
   [Serve para]: prepara tudo quando o jogo
   abre

🟥 38. quadro
function quadro
   [Serve para]: olha se as conexões mudaram,
   para atualizar a primeira tela

==============================================
São 38 funções explicadas.
==============================================
*/
(() => {
'use strict';
if (!window.ARSENAL?.tela || !window.ARSENAL.ajudante) return;
const A = window.ARSENAL, M = A.motor, S = A.tela, J = A.ajudante, { el, botao } = S;

/* ============ 1. AJUSTES ============ */
const MAX_FONTE = 400000;       // letras de uma Fonte importada
const MAX_FIXAS = 20000;        // letras das instruções fixas que vão em toda pergunta
const ABRE_TEXTO = /\.(js|html?|css|json|md|txt|csv|xml|svg|py|gs|yml|yaml)$/i;
const MODELO_3D = /\.(glb|stl|obj)$/i;
/* dono do GitHub: sai do endereço do site */
const DONO = /^([\w-]+)\.github\.io$/.exec(location.hostname)?.[1] || '';

/* ============ 2. ESTADO ============ */
let gaveta, fundo, usarFontes = true, configEl, novaProv = 'gemini', novosModelos = [], filtroCon = 'todas', buscaCon = '';
let fontesEl, buscaFonte = '', marcadas = new Set(), aberta = null, listaFontes;
let projEl, abaProj = 'mods', buscaProj = '', tipoProj = 'Todos', listaProj, repos = null, repo = '', pasta = '', itensRepo = null, jogos = null, avisoProj = '', botaoInicio, estadoInicio;
const limpo = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const ajustes = () => S.guardar('menu', { usarFontes, troca: J.troca }).catch(() => { });

/* ============ 3. PEDAÇOS DA TELA ============ */
/* 🟩 cartão com título */
const cartao = (titulo, dentro) => el('section', { className: 'cartao' }, [el('h3', { textContent: titulo }), ...dentro]);
/* 🟩 caixinha de marcar */
const marcar = (texto, ligado, muda) => { const b = botao((ligado ? '☑ ' : '☐ ') + texto, () => muda(!ligado), 'marca'); b.setAttribute('aria-pressed', ligado); return b; };
/* 🟩 campo com nome em cima */
const campo = (nome, dados) => { const e = el('input', { autocomplete: 'off', ...dados }); e.setAttribute('aria-label', nome); return [el('p', { className: 'rotulo', textContent: nome }), e]; };
/* 🟩 lista de escolher: toca e as opções abrem embaixo */
function escolha(nome, opcoes, valor, muda) {
  const atual = opcoes.find(o => o[0] === valor), cx = el('div', { className: 'escolha' }), ops = el('div', { className: 'opcoes', hidden: true }, opcoes.map(o => botao(o[1], () => { ops.hidden = true; muda(o[0]); }, o[0] === valor ? 'sim' : '')));
  const b = botao((atual ? atual[1] : nome) + '  ▾', () => { ops.hidden = !ops.hidden; b.setAttribute('aria-expanded', !ops.hidden); if (!ops.hidden) cx.scrollIntoView({ block: 'nearest' }); }, 'abre'); b.setAttribute('aria-label', nome); b.setAttribute('aria-expanded', false); cx.append(b, ops); return cx;
}
/* 🟩 campo de filtro */
function filtro(texto, valor, muda) { const e = el('input', { type: 'search', placeholder: '🔍 ' + texto, value: valor, autocomplete: 'off' }); e.setAttribute('aria-label', texto); e.addEventListener('input', () => muda(e.value)); return e; }
/* 🟨 botão que só age no segundo toque */
function comCerteza(texto, faz, classe = 'perigo') { let c = false; const b = botao(texto, () => { if (c) return faz(); c = true; b.textContent = 'Toque de novo para confirmar'; setTimeout(() => { c = false; b.textContent = texto; }, 3500); }, classe); return b; }

/* ============ 4. MENU ☰ ============ */
const jogando = () => !!M.aparelho || M.noVR;
/* 🟩 o que aparece no menu. Linha com um texto só é título */
const itensMenu = () => [
  ['🏠 Início', irInicio],
  ['IMPRESSORA 3D'], ['🖨️ Modelos e impressora', () => S.abrir('modelos')],
  ...(jogando() ? [['LUGARES'], [M.ondeEstou === 'galpao' ? '🧰 Ir para o Arsenal' : '🏭 Ir para o galpão', () => { S.fechar(); window.sala.passarPorta(); }], ...(M.ondeEstou === 'galpao' ? [['🎒 Abrir ou fechar o baú', () => { S.fechar(); window.sala.abrirBau(); }]] : [])] : []),
  ['PERSONALIZADOS'], ['🧩 Meus projetos', () => S.abrir('projetos')],
  ['AGENTE DE IA'], ['💬 Chat', () => S.abrir('chat')], ['⚙️ Config', () => S.abrir('config')], ['📚 Fontes', () => S.abrir('fontes')],
  ['JOGO'], ...(jogando() ? [['🧹 Arrumar as ferramentas', () => { window.sala.arrumar(); S.recado('Tudo no lugar.'); }], ['💡 Trocar a luz do Arsenal', () => window.sala.luz()]] : []),
  ...(!document.getElementById('vr').disabled ? [[M.noVR ? '🚪 Sair do VR' : '🥽 Entrar em VR', trocarVR]] : []), ['🙈 Fechar a telinha', () => S.fechar()]
];
/* 🟨 abre e fecha o menu do lado direito */
function menu(abrir) {
  gaveta.hidden = fundo.hidden = !abrir; if (!abrir) return;
  gaveta.replaceChildren(...itensMenu().map(([t, f]) => f ? botao(t, () => { menu(false); f(); }) : el('p', { textContent: t }))); gaveta.scrollTop = 0;
}
/* 🟨 volta para a tela inicial */
function irInicio() { S.fechar(); if (M.noVR) return trocarVR(); if (M.aparelho) document.getElementById('cMenu').click(); }
/* 🟨 entra ou sai do VR */
function trocarVR() { if (!M.noVR) S.fechar(); setTimeout(() => document.getElementById('vr').click(), 30); }
/* 🟩 barra de baixo: Config, Chat, Fontes e ☰ */
function montarBarra() {
  const cx = document.getElementById('arsTela'), barra = cx.querySelector('.abas'); cx.classList.add('comMenu');
  barra.replaceChildren(...[['config', '⚙️', 'Config'], ['chat', '💬', 'Chat'], ['fontes', '📚', 'Fontes']].map(([id, i, t]) => { const b = el('button', { type: 'button', onclick: () => { menu(false); S.abrir(id); } }, [el('span', { textContent: i }), el('span', { textContent: t })]); b.dataset.id = id; return b; }), Object.assign(botao('☰', () => menu(gaveta.hidden), 'tres')));
  barra.lastChild.setAttribute('aria-label', 'Menu'); fundo = botao('', () => menu(false), 'fundo'); fundo.setAttribute('aria-label', 'Fechar o menu'); gaveta = el('nav', { className: 'gaveta', hidden: true }); fundo.hidden = true; cx.append(fundo, gaveta);
}
/* 🟩 botão na primeira tela do jogo */
function montarInicio() {
  const ops = document.getElementById('ops'); if (!ops) return; botaoInicio = botao('Abrir a telinha (menu)', () => { M.audio(); S.abrir(J.conexoes.length ? 'chat' : 'config'); }); botaoInicio.id = 'arsInicio'; estadoInicio = el('p', { id: 'arsEstado' }); ops.after(botaoInicio, estadoInicio); mostrarInicio();
}
/* 🟩 conta na primeira tela se a IA está ligada */
function mostrarInicio() { if (estadoInicio) estadoInicio.textContent = J.conexoes.length ? 'IA ligada: ' + nomeDe(J.conexoes[J.ativa]) : 'Configure a inteligência artificial antes de jogar: abra a telinha e toque em Config.'; }

/* ============ 5. CONFIG ============ */
const nomeDe = c => c ? (c.nome || J.IAS[c.prov][0]) + ' (' + c.modelo + ')' : '';
/* 🟥 guarda as conexões, embaralhadas, só neste aparelho */
async function gravar(l, ativa) { J.conectar(l, Math.max(0, Math.min(ativa, l.length - 1))); mostrarInicio(); try { await S.guardar('conexoes', { conexoes: l, ativa: J.ativa }); } catch { S.recado('Este aparelho não deixou guardar a chave.'); } desenharConfig(); }
/* 🟥 traduz o erro de conexão */
const erroDe = e => e instanceof TypeError ? 'Não consegui falar com a IA. Veja a internet.' : e.message;
let nova = { nome: '', modelo: '', chave: '' }, testando = false, listaModelos, listaCon;
/* 🟩 monta a página Config, em cartões */
function desenharConfig() {
  if (!configEl) return; const cs = J.conexoes, IA = J.IAS[novaProv]; if (!nova.modelo) nova.modelo = IA[1];
  const liga = (nome, dados, chave) => { const c = campo(nome, { ...dados, value: nova[chave] }); c[1].addEventListener('input', () => { nova[chave] = c[1].value; if (chave === 'modelo') desenharModelos(); }); return c; };
  listaModelos = el('div', { className: 'opcoes' }); listaCon = el('div', { className: 'ajuLista' });
  const drive = el('section', { className: 'cartao' }); for (const f of A.ajustesExtras || []) f(drive);
  configEl.replaceChildren(
    cartao('💬 Conexão Ativa e Contexto', [
      escolha('Nenhuma conexão cadastrada', cs.map((c, i) => [i, nomeDe(c)]), J.ativa, i => gravar(cs, i)), botao('💬 Abrir Chat', () => S.abrir('chat'), 'sim'),
      marcar('Usar Fontes guardadas', usarFontes, v => { usarFontes = v; ajustes(); desenharConfig(); }), marcar('Troca automática de modelo se der erro', J.troca, v => { J.troca = v; ajustes(); desenharConfig(); }), marcar('Ler respostas em voz alta', J.falar, v => { J.falar = v; desenharConfig(); }), botao('🧹 Começar conversa nova', () => { J.limparConversa(); S.abrir('chat'); })]),
    cartao('🔑 Nova Conexão / Chave de API', [
      ...liga('Nome', { type: 'text', placeholder: 'Ex.: Gemini Principal' }, 'nome'), el('p', { className: 'rotulo', textContent: 'Provedor' }), escolha('Provedor', Object.entries(J.IAS).map(([k, v]) => [k, v[0]]), novaProv, k => { novaProv = k; nova.modelo = ''; novosModelos = []; desenharConfig(); }),
      ...liga('API Key', { type: 'password', placeholder: 'Cole sua chave de API' }, 'chave'), botao('🔗 Gerar chave em ' + IA[3], () => { if (M.noVR) return S.recado('Saia do VR e abra ' + IA[3]); window.open('https://' + IA[3], '_blank', 'noopener'); }),
      ...liga('Modelo', { type: 'text' }, 'modelo'), botao('🔍 Ver modelos desta chave', verModelos), listaModelos, Object.assign(botao(testando ? 'Testando...' : '➕ Criar conexão', criarConexao, 'sim'), { disabled: testando }), el('p', { textContent: 'A chave fica só neste aparelho e vai só para o provedor escolhido.' })]),
    cartao('🧩 Minhas conexões', [filtro('Filtrar conexões', buscaCon, v => { buscaCon = v; desenharConexoes(); }), el('div', { className: 'fila' }, [['todas', 'Todas'], ['ativas', '✅ Ativas'], ['pausadas', '⏸ Pausadas']].map(([k, t]) => botao(t, () => { filtroCon = k; desenharConfig(); }, k === filtroCon ? 'sim' : ''))), listaCon]), drive);
  desenharModelos(); desenharConexoes();
}
/* 🟩 modelos que a chave pode usar, filtrados pelo que foi escrito */
function desenharModelos() { const q = limpo(nova.modelo); listaModelos.replaceChildren(...novosModelos.filter(m => limpo(m).includes(q) && m !== nova.modelo).slice(0, 30).map(m => botao(m, () => { nova.modelo = m; desenharConfig(); }))); listaModelos.hidden = !listaModelos.children.length; }
/* 🟩 conexões guardadas: usar, testar, pausar e tirar */
function desenharConexoes() {
  const cs = J.conexoes, l = cs.map((c, i) => [c, i]).filter(([c]) => limpo(nomeDe(c) + ' ' + J.IAS[c.prov][0]).includes(limpo(buscaCon)) && (filtroCon === 'todas' || (filtroCon === 'pausadas') === !!c.pausada));
  listaCon.replaceChildren(...(l.length ? l.map(([c, i]) => el('div', { className: 'linha' }, [el('b', { textContent: (i === J.ativa ? '⭐ ' : c.pausada ? '⏸ ' : '✅ ') + nomeDe(c) }), el('div', { className: 'fila' }, [
    Object.assign(botao(i === J.ativa ? 'Em uso' : 'Usar', () => { c.pausada = false; gravar(cs, i); }, i === J.ativa ? 'sim' : ''), { disabled: i === J.ativa }), botao('Testar', async () => { S.recado('Testando ' + nomeDe(c) + '...'); try { await J.perguntar(c, 'Responda em português.', [{ de: 'eu', texto: 'Responda só: pronto' }]); S.recado('Funcionou: ' + nomeDe(c)); } catch (e) { S.recado(erroDe(e)); } }),
    ...(i === J.ativa ? [] : [botao(c.pausada ? 'Voltar' : 'Pausar', () => { c.pausada = !c.pausada; gravar(cs, J.ativa); })]), comCerteza('Tirar', () => gravar(cs.filter(x => x !== c), J.ativa > i ? J.ativa - 1 : J.ativa))])])) : [el('p', { textContent: cs.length ? 'Nada com este filtro.' : 'Nenhuma conexão ainda. Crie uma em Nova Conexão.' })]));
}
/* 🟥 usa a chave escrita, ou a que já está guardada para o mesmo provedor */
const chaveNova = () => nova.chave.trim() || J.conexoes.find(c => c.prov === novaProv)?.chave || '';
/* 🟨 pergunta ao provedor quais modelos a chave pode usar */
async function verModelos() {
  const c = { prov: novaProv, chave: chaveNova() }; if (!c.chave) return S.recado('Cole a chave primeiro.'); S.recado('Procurando modelos...');
  try { const j = await J.pedir(J.IAS[c.prov][2] + (c.prov === 'gemini' ? '?pageSize=200' : '/models'), { headers: J.cabeca(c) }); novosModelos = (j.models || j.data || []).filter(m => c.prov !== 'gemini' || (m.supportedGenerationMethods || []).includes('generateContent')).map(m => String(m.id || m.name || '').replace(/^models\//, '')).filter(m => m && !J.NAO_TEXTO.test(m)); nova.modelo = ' '; desenharConfig(); S.recado(novosModelos.length + ' modelos. Toque em um, ou escreva parte do nome.'); } catch (e) { S.recado(erroDe(e)); }
}
/* 🟨 testa a chave e cria a conexão */
async function criarConexao() {
  const c = { prov: novaProv, chave: chaveNova(), modelo: nova.modelo.trim() || J.IAS[novaProv][1], nome: nova.nome.trim().slice(0, 40) }; if (!c.chave) return S.recado('Cole a chave primeiro.'); if (testando) return; testando = true; desenharConfig(); S.recado('Testando...'); let erro;
  try { await J.perguntar(c, 'Responda em português.', [{ de: 'eu', texto: 'Responda só: pronto' }]); } catch (e) { erro = erroDe(e); } testando = false; if (erro) { desenharConfig(); return S.recado(erro); }
  const l = [...J.conexoes], i = l.findIndex(x => x.prov === c.prov && x.modelo === c.modelo && x.chave === c.chave); if (i >= 0) l[i] = c; else l.push(c); nova = { nome: '', modelo: '', chave: '' }; novosModelos = []; await gravar(l, i >= 0 ? i : l.length - 1); S.recado('Funcionou! Conexão criada: ' + nomeDe(c));
}

/* ============ 6. FONTES ============ */
const gravarFontes = l => J.guardarArquivos(l).catch(() => S.recado('Falta espaço no aparelho para guardar.'));
/* 🟥 baixa um texto como arquivo */
function baixar(nome, texto) { const u = URL.createObjectURL(new Blob([texto], { type: 'text/plain' })); el('a', { href: u, download: nome }).click(); setTimeout(() => URL.revokeObjectURL(u), 3000); }
/* 🟨 põe um texto novo nas Fontes, sem apagar o que tem o mesmo nome */
function novaFonte(nome, texto) { const l = J.arquivos; let n = nome, k = 2; while (l.some(f => f.nome === n)) n = nome.replace(/(\.\w+)?$/, '_' + k++ + '$1'); const f = { nome: n, texto, ligada: true }; gravarFontes([f, ...l]); return f; }
/* 🟨 importa arquivos de texto do aparelho */
async function importar(fs) { let bom = 0, ruim = []; for (const f of fs) { if (!ABRE_TEXTO.test(f.name) || f.size > MAX_FONTE) { ruim.push(f.name); continue; } novaFonte(f.name, await f.text()); bom++; } S.recado(bom + ' arquivo(s) importado(s).' + (ruim.length ? ' Não entraram (só texto, até 400 KB): ' + ruim.join(', ') : '')); desenharFontes(); }
/* 🟩 monta a página Fontes */
function desenharFontes() {
  if (!fontesEl) return; if (aberta && !J.arquivos.includes(aberta)) aberta = null; if (aberta) return editarFonte();
  const arq = el('input', { type: 'file', multiple: true }); arq.onchange = () => { const f = [...arq.files]; arq.value = ''; importar(f); }; const lab = el('label', { className: 'arq' }, ['📂 Importar arquivos', arq]); lab.addEventListener('click', e => { if (M.noVR) { e.preventDefault(); S.recado('Para importar arquivos, saia do VR.'); } });
  listaFontes = el('div', { className: 'ajuLista' }); const sel = () => J.arquivos.filter(f => marcadas.has(f.nome)), faz = f => () => { const s = sel(); if (!s.length) return S.recado('Marque uma ou mais Fontes.'); f(s); };
  const mudar = d => faz(s => { for (const f of s) Object.assign(f, d); gravarFontes(J.arquivos); desenharFontes(); });
  fontesEl.replaceChildren(cartao('📚 Fontes e Skills', [el('p', { textContent: 'Textos que o ajudante pode ler. Com 📌 Instrução fixa, ele recebe o texto inteiro em toda pergunta, como uma skill.' }), lab, botao('✏️ Escrever uma Fonte nova', () => { aberta = novaFonte('nota.md', ''); desenharFontes(); }), filtro('Filtrar Fontes e Skills', buscaFonte, v => { buscaFonte = v; desenharListaFontes(); }),
    el('div', { className: 'fila' }, [botao('☑ Marcar todas', () => { for (const f of fontesVistas()) marcadas.add(f.nome); desenharListaFontes(); }), botao('☐ Desmarcar todas', () => { marcadas.clear(); desenharListaFontes(); })]),
    el('div', { className: 'fila' }, [botao('🤖 Ligar', mudar({ ligada: true })), botao('🚫 Desligar', mudar({ ligada: false })), botao('📥 Baixar', faz(s => { if (M.noVR) return S.recado('Para baixar, saia do VR.'); s.forEach((f, i) => setTimeout(() => baixar(f.nome, f.texto), i * 400)); })), comCerteza('🗑️ Apagar', faz(s => { gravarFontes(J.arquivos.filter(f => !s.includes(f))); marcadas.clear(); desenharFontes(); }))]), listaFontes]));
  desenharListaFontes();
}
/* 🟥 Fontes que passam no filtro */
const fontesVistas = () => { const q = limpo(buscaFonte); return J.arquivos.filter(f => limpo(f.nome).includes(q) || q.length > 2 && limpo(f.texto).includes(q)); };
/* 🟩 mostra as Fontes, com marcar, abrir e ligar */
function desenharListaFontes() {
  const l = fontesVistas(); for (const n of marcadas) if (!J.arquivos.some(f => f.nome === n)) marcadas.delete(n);
  listaFontes.replaceChildren(el('p', { textContent: marcadas.size + ' marcada(s) de ' + J.arquivos.length }), ...(l.length ? l.map(f => { const m = marcadas.has(f.nome), b = botao(m ? '☑' : '☐', () => { m ? marcadas.delete(f.nome) : marcadas.add(f.nome); desenharListaFontes(); }, m ? 'sim' : ''); b.setAttribute('aria-label', 'Marcar ' + f.nome); return el('div', { className: 'item' }, [b, botao((f.fixa ? '📌 ' : '') + f.nome, () => { aberta = f; desenharFontes(); }, 'nome'), botao(f.ligada === false ? '🚫' : '🤖', () => { f.ligada = f.ligada === false; gravarFontes(J.arquivos); desenharListaFontes(); })]); }) : [el('p', { textContent: J.arquivos.length ? 'Nada com este filtro.' : 'Nenhuma Fonte guardada ainda.' })]));
}
/* 🟩 abre uma Fonte para ler e mudar */
function editarFonte() {
  const f = aberta, n = el('input', { type: 'text', value: f.nome }), t = el('textarea', { value: f.texto, rows: 14 }); n.setAttribute('aria-label', 'Nome da Fonte'); t.setAttribute('aria-label', 'Texto da Fonte');
  const guardar = d => { const nome = n.value.trim().replace(/[\\/]/g, '_').slice(0, 80) || f.nome; if (nome !== f.nome && J.arquivos.some(x => x !== f && x.nome === nome)) return S.recado('Já existe uma Fonte com este nome.'); Object.assign(f, { nome, texto: t.value, ...d }); gravarFontes(J.arquivos); S.recado('Guardado.'); return true; };
  fontesEl.replaceChildren(cartao('✏️ Editar Fonte', [n, t, marcar('📌 Instrução fixa', !!f.fixa, v => { if (guardar({ fixa: v })) desenharFontes(); }), el('div', { className: 'fila' }, [botao('💾 Salvar', () => { if (guardar({})) desenharFontes(); }, 'sim'), ...(/^obj_.*json$/.test(f.nome) ? [botao('🖨️ Usar na impressora', async () => { let r; try { r = await J.fazer({ acao: 'criar_objeto', ...JSON.parse(t.value) }); } catch { r = { erro: 'O texto desta receita está com erro.' }; } S.recado(r.ok ? 'O objeto está na impressora.' : r.erro); })] : []), botao('Voltar', () => { aberta = null; desenharFontes(); })])]));
}
/* 🟥 o que vai das Fontes para a IA */
function contexto() {
  if (!usarFontes) return '\nFontes: desligadas'; const l = J.arquivos.filter(f => f.ligada !== false), fixas = l.filter(f => f.fixa); let t = '\nFontes que você pode ler com ler_fonte: ' + (l.slice(0, 60).map(f => f.nome).join(', ') || 'nenhuma'), sobra = MAX_FIXAS;
  for (const f of fixas) { if (sobra <= 0) break; t += '\n\n# INSTRUÇÃO FIXA DA PESSOA: ' + f.nome + '\n' + f.texto.slice(0, sobra); sobra -= f.texto.length; } return t;
}

/* ============ 7. MEUS PROJETOS ============ */
/* 🟩 monta a página, com três abas e filtro */
function desenharProjetos() {
  if (!projEl) return; listaProj = el('div', { className: 'ajuLista' });
  const abas = el('div', { className: 'fila' }, [['mods', '🧩 Mods'], ['repo', '📦 Repositório'], ['jogos', '🎮 Meus jogos']].map(([k, t]) => botao(t, () => { abaProj = k; buscaProj = ''; avisoProj = ''; desenharProjetos(); if (k === 'repo') abrirRepo(); if (k === 'jogos') buscarJogos(); }, k === abaProj ? 'sim' : '')));
  const extra = abaProj === 'jogos' && jogos ? [el('div', { className: 'fila' }, ['Todos', ...new Set(jogos.map(j => j.tipo))].map(t => botao(t, () => { tipoProj = t; desenharProjetos(); }, t === tipoProj ? 'sim' : '')))] : abaProj === 'repo' ? [...(repos ? [el('div', { className: 'fila' }, repos.map(r => botao(r, () => { repo = r; pasta = ''; abrirRepo(); }, r === repo ? 'sim' : '')))] : []), el('p', { textContent: '📦 ' + repo + '/' + pasta }), ...(pasta ? [botao('⬅ Pasta de cima', () => { pasta = pasta.split('/').slice(0, -1).join('/'); abrirRepo(); })] : [])] : abaProj === 'mods' ? [botao('✨ Criar mod com a IA', () => { S.abrir('chat'); J.escrever('Quero criar um mod que '); }, 'sim')] : [];
  projEl.replaceChildren(abas, filtro('Filtrar', buscaProj, v => { buscaProj = v; desenharListaProj(); }), ...extra, listaProj); desenharListaProj();
}
/* 🟩 mostra a lista da aba aberta */
function desenharListaProj() {
  const q = limpo(buscaProj), passa = t => limpo(t).includes(q), l = []; if (avisoProj) l.push(el('p', { textContent: avisoProj }));
  if (abaProj === 'mods') {
    l.push(el('h3', { textContent: 'Ligados agora' }), ...[...document.scripts].map(s => s.src.split('/').pop().split('?')[0]).filter(n => /^mod_/.test(n) && passa(n)).map(n => el('p', { textContent: '✅ ' + n })));
    const g = J.arquivos.filter(f => /^(mod|obj)_/.test(f.nome) && passa(f.nome)); l.push(el('h3', { textContent: 'Guardados' }), ...(g.length ? g.map(f => botao((/^mod/.test(f.nome) ? '🧩 ' : '🧱 ') + f.nome, () => { aberta = f; S.abrir('fontes'); }, 'nome')) : [el('p', { textContent: 'Nenhum mod ou objeto guardado. Peça um ao ajudante.' })]));
  } else if (abaProj === 'repo') l.push(...(itensRepo || []).filter(i => passa(i.name)).map(i => botao((i.type === 'dir' ? '📁 ' : MODELO_3D.test(i.name) ? '🧱 ' : '📄 ') + i.name + (i.type === 'dir' ? '' : '  ·  ' + (i.size < 1024 ? i.size + ' B' : Math.round(i.size / 1024) + ' KB')), () => abrirItem(i), 'nome')));
  else l.push(...(jogos || []).filter(j => (tipoProj === 'Todos' || j.tipo === tipoProj) && passa(j.nome + ' ' + j.info + ' ' + j.tipo)).map(j => botao('🎮 ' + j.nome + (j.info ? '  ·  ' + j.info : ''), () => abrirJogo(j), 'nome')));
  listaProj.replaceChildren(...l);
}
/* 🟥 lê a parte pública do GitHub, sem chave */
async function github(caminho) { const r = await fetch('https://api.github.com/' + caminho, { headers: { Accept: 'application/vnd.github+json' } }); if (!r.ok) throw Error(r.status === 403 || r.status === 429 ? 'O GitHub pediu para esperar um pouco. Tente daqui a uma hora.' : r.status === 404 ? 'Não achei no GitHub.' : 'O GitHub respondeu com erro ' + r.status + '.'); return r.json(); }
/* 🟨 abre o repositório ou uma pasta dele */
async function abrirRepo() {
  if (!DONO) { avisoProj = 'O repositório só aparece quando o jogo está publicado no GitHub.'; return desenharProjetos(); } avisoProj = 'Abrindo...'; itensRepo = null; desenharProjetos(); const eu = repo + '/' + pasta;
  try { if (!repos) { repos = (await github('users/' + DONO + '/repos?per_page=100&sort=pushed')).map(r => r.name); repo = repo || repos.find(r => r === location.hostname) || repos[0] || ''; } const aqui = repo + '/' + pasta, l = await github('repos/' + DONO + '/' + repo + '/contents/' + pasta.split('/').map(encodeURIComponent).join('/')); if (aqui !== repo + '/' + pasta) return; itensRepo = l.sort((a, b) => (a.type !== 'dir') - (b.type !== 'dir') || a.name.localeCompare(b.name)); avisoProj = l.length ? '' : 'Pasta vazia.'; } catch (e) { avisoProj = e instanceof TypeError ? 'Sem conexão com o GitHub.' : e.message; }
  if (abaProj === 'repo') desenharProjetos();
}
/* 🟨 abre uma pasta, guarda um texto nas Fontes ou manda um modelo para a impressora */
async function abrirItem(i) {
  if (i.type === 'dir') { pasta = i.path; buscaProj = ''; return abrirRepo(); } const tres = MODELO_3D.test(i.name); if (!tres && !ABRE_TEXTO.test(i.name)) return S.recado('Este tipo de arquivo não abre aqui.'); if (i.size > (tres ? 25e6 : MAX_FONTE)) return S.recado('Arquivo grande demais para abrir aqui.'); S.recado('Abrindo ' + i.name + '...');
  try { const r = await fetch(i.download_url); if (!r.ok) throw Error('Não consegui abrir o arquivo.'); if (tres) { const I = A.impressora; if (I.estado().fase !== 'parada') throw Error('Espere a impressão terminar.'); I.escolher(await I.lerArquivo(new File([await r.arrayBuffer()], i.name)), null); S.abrir('modelos'); S.recado('Modelo pronto para imprimir.'); } else { aberta = novaFonte(i.name, await r.text()); S.abrir('fontes'); S.recado('Uma cópia foi guardada nas Fontes. O arquivo do GitHub não muda.'); } } catch (e) { S.recado(e instanceof TypeError ? 'Sem conexão.' : e.message); }
}
/* 🟨 lê os links da página inicial do site */
async function buscarJogos() {
  if (jogos) return desenharProjetos(); avisoProj = 'Procurando...'; desenharProjetos(); try { const r = await fetch('/index.html', { cache: 'no-cache' }); if (!r.ok) throw 0; const d = new DOMParser().parseFromString(await r.text(), 'text/html'); let tipo = 'Outros'; jogos = []; for (const e of d.querySelectorAll('h2, li a[href]')) { if (e.tagName === 'H2') { tipo = e.textContent.trim(); continue; } const u = new URL(e.getAttribute('href'), location.origin + '/'); if (u.origin === location.origin) jogos.push({ tipo, nome: (e.querySelector('b') || e).textContent.trim(), info: e.querySelector('span')?.textContent.trim() || '', url: u.href }); } avisoProj = jogos.length ? '' : 'Nenhum projeto na página inicial.'; } catch { jogos = null; avisoProj = 'Não consegui ler a página inicial do site.'; } if (abaProj === 'jogos') desenharProjetos();
}
let jogoCerto = '';
/* 🟨 abre outro projeto. O Arsenal fecha, por isso pede dois toques */
function abrirJogo(j) { if (jogoCerto !== j.url) { jogoCerto = j.url; setTimeout(() => { jogoCerto = ''; }, 4000); return S.recado('O Arsenal vai fechar. Toque de novo para abrir ' + j.nome + '.'); } if (M.noVR) document.getElementById('vr').click(); setTimeout(() => { location.href = j.url; }, M.noVR ? 500 : 0); }

/* ============ 8. LIGAR NO JOGO ============ */
const ESTILO = `
#arsTela .abas{margin:0 -14px calc(-12px - env(safe-area-inset-bottom));padding:6px 10px calc(6px + env(safe-area-inset-bottom));background:#262b1e}
#arsTela.vr .abas{margin:0 -18px -18px;padding-bottom:8px}
#arsTela .abas button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:54px;background:#262b1e;font-size:16px}
#arsTela .abas button span:first-child{font-size:22px}
#arsTela .abas button.sim{background:#f5c518}#arsTela .abas .tres{flex:.7;font-size:28px}
#arsTela .cartao{display:flex;flex-direction:column;gap:10px;padding:14px;border-radius:6px;background:#22261b}
#arsTela .cartao h3{margin:0}#arsTela .cartao input,#arsTela .cartao textarea{background:#15170f}
#arsTela .cartao .ajuChat,#arsTela .rotulo{font-weight:700}#arsTela .rotulo{margin-bottom:-6px}
#arsTela .marca,#arsTela .nome,#arsTela .abre,#arsTela .opcoes button{text-align:left;line-height:1.25;overflow-wrap:anywhere}
#arsTela .nome,#arsTela .opcoes button,#arsTela .abre{padding-top:9px;padding-bottom:9px}#arsTela .marca{background:#22261b;padding:0 4px}#arsTela .abre{border:2px solid #5b644b;background:#15170f}
#arsTela .escolha,#arsTela .opcoes,#arsTela .linha{display:flex;flex-direction:column;gap:6px}
#arsTela .opcoes{max-height:280px;overflow-y:auto;padding-right:10px}#arsTela .opcoes button{flex:none}
#arsTela .linha{padding:10px 0;border-top:1px solid #5b644b}#arsTela .linha b{overflow-wrap:anywhere}
#arsTela .item .nome{flex:1;min-width:0}#arsTela .perigo{background:#7a2a22}
#arsTela .fundo{position:absolute;inset:0;min-height:0;border-radius:0;background:rgba(0,0,0,.6)}
#arsTela .gaveta{position:absolute;top:0;right:0;bottom:0;width:78%;display:flex;flex-direction:column;gap:8px;overflow-y:auto;padding:18px 20px 18px 16px;background:#262b1e}
#arsTela .gaveta button{flex:none;text-align:left}#arsTela .gaveta p{margin:8px 0 -2px;font-size:15px;font-weight:700;color:#f5c518}
#arsTela .gaveta[hidden],#arsTela .fundo[hidden]{display:none}
#arsInicio{max-width:960px;min-height:60px;font-size:22px;text-align:left;padding:0 16px}`;
/* 🟨 prepara tudo quando o jogo abre */
function criar() {
  document.head.append(el('style', { textContent: ESTILO })); A.paginaConfig = 'config';
  S.pagina({ id: 'config', nome: 'Configurações', ordem: 0, montar: p => { configEl = p; }, aoAbrir: desenharConfig }); S.pagina({ id: 'fontes', nome: 'Fontes e Skills', ordem: 5, montar: p => { fontesEl = p; }, aoAbrir: desenharFontes }); S.pagina({ id: 'projetos', nome: 'Meus projetos', ordem: 6, montar: p => { projEl = p; }, aoAbrir: desenharProjetos });
  montarBarra(); montarInicio(); (A.contextoExtra ||= []).push(contexto); A.aoMudarFontes = () => { if (S.atual === 'fontes' && !aberta) desenharFontes(); };
  S.ler('menu').then(m => { if (m) { usarFontes = m.usarFontes !== false; J.troca = m.troca !== false; } });
}
let quantas = -1;
/* 🟥 olha se as conexões mudaram, para atualizar a primeira tela */
function quadro() { const n = J.conexoes.length * 100 + J.ativa; if (n !== quantas) { quantas = n; mostrarInicio(); if (S.atual === 'config' && S.aberta) desenharConfig(); } if (!S.aberta && gaveta && !gaveta.hidden) menu(false); }
A.menu = { menu, contexto, novaFonte };
A.ligarMod({ nome: 'Menu', criar, quadro });
})();
