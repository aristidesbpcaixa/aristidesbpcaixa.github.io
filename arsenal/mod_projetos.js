/*
==============================================
🧩 MOD: MEUS PROJETOS
==============================================

🎯 PARA QUE SERVE
Página da telinha com os mods, o repositório e
os jogos do autor, com filtro.

📌 SAIBA TAMBÉM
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
🟦 SEÇÃO 3: PÁGINA 🟦

🟩 1. desenharProjetos
function desenharProjetos
   [Serve para]: monta a página, com três
   partes e filtro

🟩 2. desenharLista
function desenharLista
   [Serve para]: mostra a lista da parte
   aberta

🟨 3. abrir
async function abrir
   [Serve para]: abre a página e lê os mods
   guardados

🟨 4. usarReceita
async function usarReceita
   [Serve para]: monta de novo um objeto
   guardado e põe na impressora

==============================================
🟦 SEÇÃO 4: REPOSITÓRIO 🟦

🟥 5. github
async function github
   [Serve para]: lê a parte pública do GitHub,
   sem chave

🟨 6. abrirRepo
async function abrirRepo
   [Serve para]: abre o repositório ou uma
   pasta dele

🟨 7. abrirItem
async function abrirItem
   [Serve para]: abre uma pasta, guarda um
   texto nas Fontes ou manda um modelo para a
   impressora

==============================================
🟦 SEÇÃO 5: MEUS JOGOS 🟦

🟨 8. buscarJogos
async function buscarJogos
   [Serve para]: lê os links da página inicial
   do site

🟨 9. abrirJogo
function abrirJogo
   [Serve para]: abre outro projeto. O Arsenal
   fecha, por isso pede dois toques

==============================================
🟦 SEÇÃO 6: LIGAR NO JOGO 🟦

==============================================
São 9 funções explicadas.
==============================================
*/
(() => {
'use strict';
const A = window.ARSENAL, M = A.motor, S = A.tela, { el, botao } = S, gid = i => document.getElementById(i);

/* ============ 1. AJUSTES ============ */
const MAX_FONTE = 400000;       // letras de um arquivo guardado nas Fontes
const ABRE_TEXTO = /\.(js|html?|css|json|md|txt|csv|xml|svg|py|gs|yml|yaml)$/i;
const MODELO_3D = /\.(glb|stl|obj)$/i;
/* dono do GitHub: sai do endereço do site */
const DONO = /^([\w-]+)\.github\.io$/.exec(location.hostname)?.[1] || '';

/* ============ 2. ESTADO ============ */
let parte = 'mods', busca = '', tipo = 'Todos', lista, repos = null, repo = '', pasta = '', itens = null, jogos = null, aviso = '', guardados = [], certo = '';
const limpo = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/* ============ 3. PÁGINA ============ */
/* 🟩 monta a página, com três partes e filtro */
function desenharProjetos() {
  const cx = gid('tela-projetos'), aba = (k, t) => { const b = botao(t, () => { parte = k; busca = aviso = ''; desenharProjetos(); if (k === 'repo') abrirRepo(); if (k === 'jogos') buscarJogos(); }); b.setAttribute('aria-pressed', k === parte); return b; }; lista = el('div', { className: 'lista' });
  const fila = l => el('div', { className: 'fila' }, l), sim = (b, s) => { b.setAttribute('aria-pressed', s); return b; }, filtro = el('input', { type: 'search', className: 'campo', placeholder: '🔍 Filtrar', value: busca, autocomplete: 'off', oninput: e => { busca = e.target.value; desenharLista(); } }); filtro.setAttribute('aria-label', 'Filtrar'); const extra = [];
  if (parte === 'mods') extra.push(fila([botao('✨ Criar mod com a IA', () => { S.abrir('chat'); const c = gid('ia-chat-input'); c.value = 'Quero criar um mod que '; c.dispatchEvent(new Event('input', { bubbles: true })); c.focus(); }, 'ok')]));
  if (parte === 'repo') { if (repos) extra.push(fila(repos.map(r => sim(botao(r, () => { repo = r; pasta = ''; abrirRepo(); }), r === repo)))); extra.push(el('p', { className: 'aj', textContent: '📦 ' + repo + '/' + pasta })); if (pasta) extra.push(fila([botao('⬅ Pasta de cima', () => { pasta = pasta.split('/').slice(0, -1).join('/'); abrirRepo(); })])); }
  if (parte === 'jogos' && jogos) extra.push(fila(['Todos', ...new Set(jogos.map(j => j.tipo))].map(t => sim(botao(t, () => { tipo = t; desenharProjetos(); }), t === tipo))));
  cx.replaceChildren(el('div', { className: 'partes' }, [aba('mods', '🧩 Mods'), aba('repo', '📦 Repositório'), aba('jogos', '🎮 Meus jogos')]), filtro, ...extra, lista); desenharLista();
}
/* 🟩 mostra a lista da parte aberta */
function desenharLista() {
  const q = limpo(busca), passa = t => limpo(t).includes(q), l = aviso ? [el('p', { className: 'aj', textContent: aviso })] : [];
  if (parte === 'mods') {
    l.push(el('h2', { textContent: 'Ligados agora' }), ...[...document.scripts].map(s => s.src.split('/').pop().split('?')[0]).filter(n => /^mod_/.test(n) && passa(n)).map(n => el('p', { className: 'aj', textContent: '✅ ' + n })));
    const g = guardados.filter(f => /^(mod|obj)_/.test(f.titulo) && passa(f.titulo)); l.push(el('h2', { textContent: 'Guardados nas Fontes' }), ...(g.length ? g.flatMap(f => [botao((/^mod/.test(f.titulo) ? '🧩 ' : '🧱 ') + f.titulo, () => window.agenteFontes.editar(f.id)), ...(/^obj_/.test(f.titulo) ? [botao('🖨️ Usar na impressora', () => usarReceita(f))] : [])]) : [el('p', { className: 'aj', textContent: 'Nenhum mod ou objeto guardado. Peça um ao Ajudante.' })]));
  } else if (parte === 'repo') l.push(...(itens || []).filter(i => passa(i.name)).map(i => botao((i.type === 'dir' ? '📁 ' : MODELO_3D.test(i.name) ? '🧱 ' : '📄 ') + i.name + (i.type === 'dir' ? '' : '  ·  ' + (i.size < 1024 ? i.size + ' B' : Math.round(i.size / 1024) + ' KB')), () => abrirItem(i))));
  else l.push(...(jogos || []).filter(j => (tipo === 'Todos' || j.tipo === tipo) && passa(j.nome + ' ' + j.info + ' ' + j.tipo)).map(j => botao('🎮 ' + j.nome + (j.info ? '  ·  ' + j.info : ''), () => abrirJogo(j)))); lista.replaceChildren(...l); S.mudou();
}
/* 🟨 abre a página e lê os mods guardados */
async function abrir() { desenharProjetos(); try { guardados = await window.agenteFontes.listar(); if (parte === 'mods') desenharLista(); } catch (e) { console.warn(e); } }
/* 🟨 monta de novo um objeto guardado e põe na impressora */
async function usarReceita(f) { let r; try { r = await A.ajudante.fazer({ acao: 'criar_objeto', ...JSON.parse(f.conteudo) }); } catch { r = { erro: 'O texto desta receita está com erro.' }; } if (r.ok) S.abrir('modelos'); S.recado(r.ok ? 'O objeto está na impressora.' : r.erro); }

/* ============ 4. REPOSITÓRIO ============ */
/* 🟥 lê a parte pública do GitHub, sem chave */
async function github(caminho) { const r = await fetch('https://api.github.com/' + caminho, { headers: { Accept: 'application/vnd.github+json' } }); if (!r.ok) throw Error(r.status === 403 || r.status === 429 ? 'O GitHub pediu para esperar um pouco. Tente daqui a uma hora.' : r.status === 404 ? 'Não achei no GitHub.' : 'O GitHub respondeu com erro ' + r.status + '.'); return r.json(); }
/* 🟨 abre o repositório ou uma pasta dele */
async function abrirRepo() {
  if (!DONO) { aviso = 'O repositório só aparece quando o jogo está publicado no GitHub.'; return desenharProjetos(); } aviso = 'Abrindo...'; itens = null; desenharProjetos();
  try { if (!repos) { repos = (await github('users/' + DONO + '/repos?per_page=100&sort=pushed')).map(r => r.name); repo = repo || repos.find(r => r === location.hostname) || repos[0] || ''; } const aqui = repo + '/' + pasta, l = await github('repos/' + DONO + '/' + repo + '/contents/' + pasta.split('/').map(encodeURIComponent).join('/')); if (aqui !== repo + '/' + pasta) return; itens = l.sort((a, b) => (a.type !== 'dir') - (b.type !== 'dir') || a.name.localeCompare(b.name)); aviso = l.length ? '' : 'Pasta vazia.'; } catch (e) { aviso = e instanceof TypeError ? 'Sem conexão com o GitHub.' : e.message; }
  if (parte === 'repo') desenharProjetos();
}
/* 🟨 abre uma pasta, guarda um texto nas Fontes ou manda um modelo para a impressora */
async function abrirItem(i) {
  if (i.type === 'dir') { pasta = i.path; busca = ''; return abrirRepo(); } const tres = MODELO_3D.test(i.name); if (!tres && !ABRE_TEXTO.test(i.name)) return S.recado('Este tipo de arquivo não abre aqui.'); if (i.size > (tres ? 25e6 : MAX_FONTE)) return S.recado('Arquivo grande demais para abrir aqui.'); S.recado('Abrindo ' + i.name + '...');
  try {
    const r = await fetch(i.download_url); if (!r.ok) throw Error('Não consegui abrir o arquivo.'); if (tres) { const I = A.impressora; if (I.estado().fase !== 'parada') throw Error('Espere a impressão terminar.'); I.escolher(await I.lerArquivo(new File([await r.arrayBuffer()], i.name)), null); S.abrir('modelos'); return S.recado('Modelo pronto para imprimir.'); }
    const origem = { dono: DONO, repo, caminho: i.path }; await window.agenteFontes.gravar({ titulo: i.name, conteudo: await r.text(), origem }); const f = (await window.agenteFontes.listar()).find(x => x.origem?.repo === repo && x.origem.caminho === i.path); if (f) await window.agenteFontes.editar(f.id); S.recado('Uma cópia foi guardada nas Fontes. O arquivo do GitHub não muda.');
  } catch (e) { S.recado(e instanceof TypeError ? 'Sem conexão.' : e.message); }
}

/* ============ 5. MEUS JOGOS ============ */
/* 🟨 lê os links da página inicial do site */
async function buscarJogos() {
  if (jogos) return desenharProjetos(); aviso = 'Procurando...'; desenharProjetos();
  try { const r = await fetch('/index.html', { cache: 'no-cache' }); if (!r.ok) throw 0; const d = new DOMParser().parseFromString(await r.text(), 'text/html'); let t = 'Outros'; jogos = []; for (const e of d.querySelectorAll('h2, li a[href]')) { if (e.tagName === 'H2') { t = e.textContent.trim(); continue; } const u = new URL(e.getAttribute('href'), location.origin + '/'); if (u.origin === location.origin) jogos.push({ tipo: t, nome: (e.querySelector('b') || e).textContent.trim(), info: e.querySelector('span')?.textContent.trim() || '', url: u.href }); } aviso = jogos.length ? '' : 'Nenhum projeto na página inicial.'; } catch { jogos = null; aviso = 'Não consegui ler a página inicial do site.'; }
  if (parte === 'jogos') desenharProjetos();
}
/* 🟨 abre outro projeto. O Arsenal fecha, por isso pede dois toques */
function abrirJogo(j) { if (certo !== j.url) { certo = j.url; setTimeout(() => { certo = ''; }, 4000); return S.recado('O Arsenal vai fechar. Toque de novo para abrir ' + j.nome + '.'); } if (M.noVR) gid('vr').click(); setTimeout(() => { location.href = j.url; }, M.noVR ? 500 : 0); }

/* ============ 6. LIGAR NO JOGO ============ */
PAINEL.projetos = { abrir };
})();
