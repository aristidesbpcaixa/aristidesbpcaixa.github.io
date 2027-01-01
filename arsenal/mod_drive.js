/*
==============================================
☁️ MOD: MODELOS DO GOOGLE DRIVE
==============================================

🎯 PARA QUE SERVE
Mostra os modelos 3D de uma pasta do seu
Google Drive. Você toca em um e manda para a
impressora, sem sair do VR.

🔌 COMO LIGAR
O passo a passo está no arquivo
ponte_google_drive.txt. Depois cole o link em
Ajustes.

⚠️ CUIDADOS
> O link é como uma chave. Não publique.
> Cada modelo pode ter até 25 MB.
> Ele só lê a pasta. Não muda nem apaga nada
  no Drive.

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
🟦 SEÇÃO 3: CONVERSA COM O GOOGLE DRIVE 🟦

🟥 1. linkCerto
const linkCerto =
   [Serve para]: confere se o link é mesmo de
   uma ponte do Google

🟥 2. pedir
async function pedir
   [Serve para]: faz um pedido para a ponte e
   devolve a resposta

🟨 3. atualizar
async function atualizar
   [Serve para]: busca a lista de modelos da
   pasta

🟨 4. usarDoDrive
async function usarDoDrive
   [Serve para]: baixa um modelo do Drive e
   entrega para a impressora

🟨 5. salvarLink
async function salvarLink
   [Serve para]: guarda o link da ponte neste
   aparelho

==============================================
🟦 SEÇÃO 4: PÁGINA MODELOS 🟦

🟩 6. montarModelos
function montarModelos
   [Serve para]: monta a página

🟨 7. sairParaEnviar
function sairParaEnviar
   [Serve para]: primeiro toque avisa, segundo
   toque sai do VR com a página de envio
   aberta

🟥 8. voltarVR
function voltarVR
   [Serve para]: botão que volta para o VR, só
   onde há óculos

🟩 9. mostrarModelo
function mostrarModelo
   [Serve para]: mostra o modelo escolhido,
   com foto, tamanhos e cores

🟥 10. mostrarFase
function mostrarFase
   [Serve para]: liga e desliga os botões
   conforme a máquina

🟩 11. desenharLista
function desenharLista
   [Serve para]: mostra os modelos do Drive e
   os itens do baú

==============================================
🟦 SEÇÃO 5: AJUSTE DO LINK 🟦

🟩 12. montarLink
function montarLink
   [Serve para]: parte da página Ajustes que
   liga o Google Drive

🟥 13. mostrarLink
function mostrarLink
   [Serve para]: diz se o Drive está ligado

==============================================
🟦 SEÇÃO 6: LIGAR NO JOGO 🟦

🟨 14. criar
function criar
   [Serve para]: prepara tudo quando o jogo
   abre

🟥 15. quadro
function quadro
   [Serve para]: olha de tempos em tempos se
   algo mudou

==============================================
São 15 funções explicadas.
==============================================
*/
(() => {
'use strict';
if (!window.ARSENAL?.tela) return;
const A = window.ARSENAL, M = A.motor, S = A.tela, { el, botao } = S;

/* ============ 1. AJUSTES ============ */
const FORMATOS = /\.(glb|stl|obj)$/i;
const LIMITE_MB = 25;       // modelo maior que isto não é baixado
const ATUALIZA = 60;        // segundos entre uma olhada e outra na pasta
/* os mesmos tamanhos e cores da impressora, na mesma ordem */
const TAMANHOS = ['Na mão', '1 metro', 'Grande (3 m)', 'Gigante'];
const CORES = [['Do arquivo', -1], ['Laranja', 0, 0xf07a1a], ['Verde', 1, 0x3f9a45], ['Azul', 2, 0x2b6fd0], ['Vermelho', 3, 0xc22a22], ['Branco', 4, 0xe9e6dc], ['Cinza', 5, 0x6d7276]];

/* ============ 2. ESTADO ============ */
let link = '', arquivos = [], estado = '', ultima = 0, baixando = '', faseAnt = '', itensAnt = -1, itensCaixa, listaCaixa, estadoEl, nomeEl, fotoEl, tamCaixa, corCaixa, bImprimir, bPular, linkEl, estadoLink, modeloFoto = null, corFoto = null;
const impressora = () => A.impressora;
const ocupada = () => impressora().estado().fase !== 'parada';

/* ============ 3. CONVERSA COM O GOOGLE DRIVE ============ */
/* 🟥 confere se o link é mesmo de uma ponte do Google */
const linkCerto = t => /^https:\/\/script\.google\.com\/(a\/macros\/[^/]+|macros)\/s\/[\w-]+\/exec$/.test(t);
/* 🟥 faz um pedido para a ponte e devolve a resposta */
async function pedir(id) {
  if (!link) throw Error('Falta o link do Google Drive.'); const c = new AbortController(), t = setTimeout(() => c.abort(), 90000);
  try {
    const r = await fetch(link + (id ? '?id=' + encodeURIComponent(id) : ''), { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }), texto = await r.text(); let j;
    try { j = JSON.parse(texto); } catch { throw Error('A ponte não respondeu como esperado. Confira se ela foi publicada para "Qualquer pessoa".'); }
    if (!j.ok) throw Error(j.erro || 'A ponte devolveu um erro.'); return j;
  } catch (e) { throw e.name === 'AbortError' ? Error('O Google Drive demorou demais.') : e instanceof TypeError ? Error('Não consegui falar com o Google Drive. Veja a internet e o link.') : e; } finally { clearTimeout(t); }
}
/* 🟨 busca a lista de modelos da pasta */
async function atualizar(quieto = false) {
  ultima = performance.now(); if (!link) { arquivos = []; estado = ''; return desenharLista(); } if (!quieto) { estado = 'Procurando modelos...'; desenharLista(); }
  try { const j = await pedir(); arquivos = (j.arquivos || []).filter(a => a && typeof a.id === 'string' && FORMATOS.test(a.nome)); estado = arquivos.length ? '' : 'A pasta está vazia. Ponha nela um arquivo GLB, STL ou OBJ.'; } catch (e) { estado = e.message; }
  desenharLista(); return arquivos;
}
/* 🟨 baixa um modelo do Drive e entrega para a impressora */
async function usarDoDrive(a) {
  if (baixando) return; if (ocupada()) throw Error('Espere a impressão terminar.'); if (a.tamanho > LIMITE_MB * 1048576) throw Error('Este arquivo passa de ' + LIMITE_MB + ' MB.');
  baixando = a.id; desenharLista(); S.recado('Baixando ' + a.nome + '...');
  try {
    const j = await pedir(a.id), b = atob(j.dados), d = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) d[i] = b.charCodeAt(i);
    const m = await impressora().lerArquivo(new File([d], a.nome)); impressora().escolher(m, null); mostrarModelo(); S.recado('Modelo pronto: ' + m.nome); return m;
  } finally { baixando = ''; desenharLista(); }
}
/* 🟨 guarda o link da ponte neste aparelho */
async function salvarLink() {
  const t = linkEl.value.trim(); if (t && !linkCerto(t)) { estadoLink.textContent = 'Este não parece o link da ponte. Ele começa com https://script.google.com/macros/s/ e termina com /exec'; return; }
  link = t; await S.guardar('drive', link); linkEl.value = ''; mostrarLink(); await atualizar();
}

/* ============ 4. PÁGINA MODELOS ============ */
/* 🟩 monta a página */
function montarModelos(p) {
  nomeEl = el('h3'); fotoEl = el('canvas', { width: 480, height: 250 }); tamCaixa = el('div', { className: 'fila' }); corCaixa = el('div', { className: 'fila' });
  bImprimir = botao('Imprimir', () => { M.audio(); impressora().imprimir(); if (!M.noVR) S.fechar(); }, 'sim'); bPular = botao('Pular', () => impressora().pular());
  const arq = el('input', { type: 'file' }); arq.onchange = async () => {
    const f = arq.files[0]; arq.value = ''; if (!f) return; if (ocupada()) return S.recado('Espere a impressão terminar.'); S.recado('Lendo ' + f.name + '...');
    try { impressora().escolher(await impressora().lerArquivo(f), null); mostrarModelo(); S.recado('Modelo pronto para imprimir.'); } catch (e) { S.recado(e.amigavel ? e.message : 'Não consegui ler este arquivo.'); }
  };
  const enviar = el('label', { className: 'arq' }, ['Enviar arquivo deste aparelho', arq]);
  /* dentro do VR o navegador não abre a janela de arquivos: sai, escolhe e volta */
  enviar.addEventListener('click', e => { if (!M.noVR) return; e.preventDefault(); sairParaEnviar(); });
  estadoEl = el('p'); listaCaixa = el('div', { className: 'pagina' }); listaCaixa.style.minHeight = '0'; itensCaixa = listaCaixa.cloneNode();
  p.append(nomeEl, fotoEl, tamCaixa, corCaixa, el('div', { className: 'fila' }, [bImprimir, bPular]), el('h3', { textContent: 'Google Drive' }), estadoEl, listaCaixa, botao('Atualizar a lista', () => atualizar()), el('h3', { textContent: 'Baú' }), itensCaixa, enviar, voltarVR());
}
let saindo = false;
/* 🟨 primeiro toque avisa, segundo toque sai do VR com a página de envio aberta */
function sairParaEnviar() {
  if (!saindo) { saindo = true; setTimeout(() => { saindo = false; }, 6000); S.recado('A janela de arquivos só abre fora do VR. Toque de novo para sair, escolher o arquivo e depois voltar.'); return S.descer(); }
  saindo = false; setTimeout(() => document.getElementById('vr').click(), 30); setTimeout(() => { S.abrir('modelos'); S.recado('Toque em Enviar arquivo deste aparelho. Depois, em Voltar ao VR.'); S.descer(); }, 700);
}
let bVoltar = null;
/* 🟥 botão que volta para o VR, só onde há óculos */
function voltarVR() { bVoltar = botao('Voltar ao VR', () => { S.fechar(); document.getElementById('vr').click(); }); return bVoltar; }
/* 🟩 mostra o modelo escolhido, com foto, tamanhos e cores */
function mostrarModelo() {
  const e = impressora().estado(), m = e.escolhido; if (!m || !nomeEl) return; nomeEl.textContent = m.nome; const c = CORES.find(c => c[1] === e.cor), h = c?.[2], rgb = h ? [h >> 16, h >> 8 & 255, h & 255] : null;
  if (modeloFoto !== m || corFoto !== e.cor) { modeloFoto = m; corFoto = e.cor; S.foto(m, fotoEl, rgb); }
  tamCaixa.replaceChildren(...TAMANHOS.map((t, i) => botao(t, () => { impressora().ajustar(i, impressora().estado().cor); mostrarModelo(); }, i === e.tamanho ? 'sim' : '')));
  corCaixa.replaceChildren(...CORES.filter(c => c[1] >= 0 || m.cor).map(c => botao(c[0], () => { impressora().ajustar(impressora().estado().tamanho, c[1]); mostrarModelo(); }, c[1] === e.cor ? 'sim' : '')));
  mostrarFase();
}
/* 🟥 liga e desliga os botões conforme a máquina */
function mostrarFase() { const f = impressora().estado().fase; bImprimir.disabled = f !== 'parada'; bPular.hidden = f !== 'imprime' && f !== 'desce'; bVoltar.hidden = M.noVR || document.getElementById('vr').disabled; }
/* 🟩 mostra os modelos do Drive e os itens do baú */
function desenharLista() {
  if (!listaCaixa) return; estadoEl.textContent = link ? estado : 'Ainda não está ligado. Cole o link da ponte na página Ajustes.'; estadoEl.hidden = !estadoEl.textContent;
  listaCaixa.replaceChildren(...arquivos.map(a => el('div', { className: 'item' }, [el('b', { textContent: a.nome }), el('span', { textContent: (a.tamanho / 1048576).toFixed(1).replace('.', ',') + ' MB' }), Object.assign(botao(baixando === a.id ? 'Baixando' : 'Usar', () => usarDoDrive(a).catch(e => S.recado(e.amigavel || !(e instanceof TypeError) ? e.message : 'Não consegui ler este arquivo.'))), { disabled: !!baixando })])));
  const its = impressora().itens; itensCaixa.replaceChildren(...(its.length ? its.map(i => el('div', { className: 'item' }, [el('b', { textContent: i.m.nome }), botao('Usar', () => { if (ocupada()) return S.recado('Espere a impressão terminar.'); impressora().escolher(i.m, i.pintura); mostrarModelo(); S.recado('Modelo escolhido: ' + i.m.nome); })])) : [el('p', { textContent: 'O baú está vazio.' })]));
}

/* ============ 5. AJUSTE DO LINK ============ */
/* 🟩 parte da página Ajustes que liga o Google Drive */
function montarLink(p) {
  linkEl = el('input', { type: 'url', placeholder: 'Link da ponte do Google Drive', autocomplete: 'off' }); linkEl.setAttribute('aria-label', 'Link da ponte do Google Drive'); estadoLink = el('p');
  p.append(el('h3', { textContent: 'Google Drive' }), estadoLink, linkEl, el('div', { className: 'fila' }, [botao('Salvar link', salvarLink, 'sim'), botao('Desligar', () => { linkEl.value = ''; salvarLink(); })]));
  mostrarLink();
}
/* 🟥 diz se o Drive está ligado */
function mostrarLink() { if (estadoLink) estadoLink.textContent = link ? 'Ligado neste aparelho.' : 'Desligado. O passo a passo está no arquivo ponte_google_drive.txt'; }

/* ============ 6. LIGAR NO JOGO ============ */
/* 🟨 prepara tudo quando o jogo abre */
function criar() {
  if (!A.impressora) return; S.pagina({ id: 'modelos', nome: 'Modelos', ordem: 2, montar: montarModelos, aoAbrir() { mostrarModelo(); desenharLista(); if (link && (performance.now() - ultima > 15000 || !ultima)) atualizar(); } });
  (A.ajustesExtras ||= []).push(montarLink); S.ler('drive', '').then(l => { link = l || ''; mostrarLink(); });
  /* botão a mais no painel da impressora */
  document.querySelector('#impPainel .envio')?.after(botao('Modelos do Google Drive', () => { impressora().fecharPainel(); S.abrir('modelos'); }));
}
/* 🟥 olha de tempos em tempos se algo mudou */
function quadro() {
  if (!nomeEl || !S.aberta || S.atual !== 'modelos') return; const e = impressora().estado(); if (e.fase !== faseAnt) { faseAnt = e.fase; mostrarFase(); }
  if (e.escolhido !== modeloFoto) mostrarModelo(); if (impressora().itens.length !== itensAnt) { itensAnt = impressora().itens.length; desenharLista(); } if (link && performance.now() - ultima > ATUALIZA * 1000) atualizar(true);
}
A.drive = { atualizar, usarDoDrive, lista: () => arquivos, get ligado() { return !!link; } };
A.ligarMod({ nome: 'Google Drive', criar, quadro });
})();
