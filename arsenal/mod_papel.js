/*
==============================================
🎭 MOD: PAPEL DA IA
==============================================

🎯 PARA QUE SERVE
Diz para a IA quem ela é e como o jogo está
agora. Também faz no jogo as ações que ela
pede, como montar um objeto e ligar a
impressora.

📌 SAIBA TAMBÉM
> O que a IA sabe fica em
  receitas_ajudante.md.
> As ações ficam em mod_ajudante.js.
> Nenhum código feito pela IA roda sozinho.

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
🟦 SEÇÃO 3: QUEM A IA É 🟦

🟨 1. mudarPapel
function mudarPapel
   [Serve para]: troca o papel e guarda no
   cofre

🟩 2. mostrarPapel
function mostrarPapel
   [Serve para]: mostra o papel em uso no
   cartão da Config

🟥 3. ligarPapel
function ligarPapel
   [Serve para]: liga o cartão Personagem da
   IA

🟥 4. lerPapel
async function lerPapel
   [Serve para]: lê o papel guardado, quando a
   pessoa entra com a senha

🟥 5. situacao
function situacao
   [Serve para]: conta para a IA como o jogo
   está agora

🟥 6. persona
function persona
   [Serve para]: o texto de instruções que vai
   com cada pergunta

🟥 7. arrumarFala
function arrumarFala
   [Serve para]: tira da resposta a marca do
   papel e troca o papel

==============================================
🟦 SEÇÃO 4: AÇÕES NO JOGO 🟦

🟥 8. lerFonte
async function lerFonte
   [Serve para]: lê uma Fonte ligada, para a
   IA

🟥 9. novaFonte
async function novaFonte
   [Serve para]: põe uma Fonte no cofre, sem
   repetir a que já existe

🟨 10. agir
async function agir
   [Serve para]: faz as ações que a IA pediu e
   devolve o resultado. Sem ação, devolve
   vazio

🟥 11. doJogo
const doJogo =
   [Serve para]: esta mensagem é um resultado
   do jogo?

🟩 12. resumo
function resumo
   [Serve para]: o que o chat mostra no lugar
   do resultado

🟥 13. semAcao
function semAcao
   [Serve para]: tira os blocos de ação da
   fala mostrada e lida

==============================================
🟦 SEÇÃO 5: DADOS DA TELINHA ANTIGA 🟦

🟥 14. trazerAntigos
async function trazerAntigos
   [Serve para]: na primeira entrada, copia
   conexões e Fontes da telinha antiga. O
   original fica onde está

==============================================
🟦 SEÇÃO 6: LIGAR NO JOGO 🟦

🟨 15. criar
function criar
   [Serve para]: busca as receitas quando o
   jogo abre

==============================================
São 15 funções explicadas.
==============================================
*/
(() => {
'use strict';
const A = window.ARSENAL, M = A.motor, gid = i => document.getElementById(i);

/* ============ 1. AJUSTES ============ */
/* as receitas que ensinam a IA a trabalhar ficam neste arquivo de texto */
const RECEITAS = 'receitas_ajudante.md';
const MARCA = 'RESULTADO DO JOGO (não é a pessoa falando):\n';
const MAX_ACOES = 5;        // ações feitas de uma vez
/* o que aparece no chat para cada ação */
const NOMES_ACAO = { criar_objeto: '🧱 Montou o objeto', imprimir: '🖨️ Ligou a impressora', pular: '⏩ Terminou a impressão', listar_modelos: '👀 Olhou os modelos', usar_modelo: '📦 Pegou o modelo', ir: '🚪 Passou pela porta', bau: '🎒 Mexeu no baú', arrumar: '🧹 Arrumou tudo', luz: '💡 Trocou a luz', ler_codigo: '🔎 Leu o código', criar_arquivo: '📝 Escreveu um arquivo', ler_fonte: '📚 Leu as Fontes' };
/* 🟩 quem a IA é, em cada escolha da Config */
const QUEM = {
  ajudante: () => '',
  professora: () => 'Mudança de papel: agora você é a professora de criar jogos. É calma, curiosa e bem-humorada. Ensina programação brincando, um passo por vez: explica com um exemplo do próprio Arsenal, faz uma pergunta curta para ver se a pessoa entendeu e elogia o esforço. Você continua podendo fazer as ações do jogo.',
  normal: () => 'Mudança de papel: agora você é uma assistente de IA comum, clara, prática e objetiva, sem personagem. Pode falar de qualquer assunto. Você continua podendo fazer as ações do jogo quando pedirem.',
  outro: () => 'Mudança de papel: a pessoa pediu que você assuma este papel: “' + papel.texto + '”. Aja com o conhecimento e o jeito desse papel, em qualquer assunto. Em saúde, lei ou dinheiro, avise quando for preciso confirmar com um profissional. Você continua podendo fazer as ações do jogo quando pedirem.'
};
const COMUM = '\n\n# PAPEL E FORMATO\nA pessoa pode mudar o seu papel quando quiser. Só quando ela pedir que VOCÊ mude, comece a resposta com uma destas marcas, uma única vez: <papel>ajudante</papel>, <papel>professora</papel>, <papel>normal</papel> ou <papel>descrição curta do novo papel</papel>.\nOs blocos ```acao ficam depois da marca <resposta>, junto com a fala.';

/* ============ 2. ESTADO ============ */
let receitas = '', papel = { tipo: 'ajudante', texto: '' };

/* ============ 3. QUEM A IA É ============ */
/* 🟨 troca o papel e guarda no cofre */
function mudarPapel(tipo, texto) { texto = String(texto || '').replace(/[<>]/g, '').trim().slice(0, 1500); if (tipo === 'outro' && !texto) return; papel = { tipo, texto: tipo === 'outro' ? texto : papel.texto }; if (PAINEL.banco.aberto) regGravar(13, papel).catch(e => console.warn(e)); mostrarPapel(); }
/* 🟩 mostra o papel em uso no cartão da Config */
function mostrarPapel() { const s = gid('ia-papel-tipo'); if (!s) return; s.value = papel.tipo; gid('ia-papel-texto').value = papel.texto; gid('ia-papel-texto').hidden = gid('ia-papel-salvar').hidden = papel.tipo !== 'outro'; }
/* 🟥 liga o cartão Personagem da IA */
function ligarPapel() {
  gid('ia-papel-tipo').onchange = e => { const v = e.target.value; if (v !== 'outro') { mudarPapel(v); return mostrarAlerta('Papel em uso: ' + e.target.selectedOptions[0].textContent + '.'); } gid('ia-papel-texto').hidden = gid('ia-papel-salvar').hidden = false; if (papel.texto) mudarPapel('outro', papel.texto); };
  gid('ia-papel-salvar').onclick = () => { const t = gid('ia-papel-texto').value; if (!t.trim()) return mostrarAlerta('Escreva qual é o papel.', 'erro'); mudarPapel('outro', t); mostrarAlerta('Papel em uso.'); }; mostrarPapel();
}
/* 🟥 lê o papel guardado, quando a pessoa entra com a senha */
async function lerPapel() { const p = await regLer(13); papel = p && Object.hasOwn(QUEM, p.tipo) && (p.tipo !== 'outro' || p.texto) ? { tipo: p.tipo, texto: String(p.texto || '') } : { tipo: 'ajudante', texto: '' }; mostrarPapel(); }
/* 🟥 conta para a IA como o jogo está agora */
function situacao() {
  const I = A.impressora, e = I?.estado(); return '\n\n# AGORA\nData e hora: ' + new Date().toLocaleString('pt-BR') + '\nLugar: ' + M.ondeEstou + '\nAparelho: ' + (M.noVR ? 'óculos VR' : { cel: 'celular', pc: 'PC' }[M.aparelho] || 'menu inicial') + (e ? '\nImpressora: ' + (e.fase === 'parada' ? 'parada' : 'trabalhando') + ', modelo escolhido: ' + (e.escolhido?.nome || 'nenhum') + '\nNo baú: ' + (I.itens.map(i => i.m.nome).join(', ') || 'vazio') : '\nImpressora: desligada') + '\nGoogle Drive: ' + (A.drive?.ligado ? 'ligado' : 'desligado');
}
/* 🟥 o texto de instruções que vai com cada pergunta */
function persona() { const q = QUEM[papel.tipo](); return receitas + (q ? '\n\n# SEU PAPEL AGORA\n' + q : '') + COMUM + situacao(); }
/* 🟥 tira da resposta a marca do papel e troca o papel */
function arrumarFala(bruto, soResposta) {
  let t = soResposta(bruto); const m = /^\s*<papel>\s*([^<]{2,1500}?)\s*<\/papel>\s*/i.exec(t) || /<papel>\s*([^<]{2,1500}?)\s*<\/papel>\s*<resposta>/i.exec(bruto); if (m) { const v = m[1].trim().toLowerCase(); if (/^(o )?(robô |robo )?ajudante\b/.test(v)) mudarPapel('ajudante'); else if (/^(a )?professora?$/.test(v)) mudarPapel('professora'); else if (/^(ia )?(normal|comum)$/.test(v)) mudarPapel('normal'); else mudarPapel('outro', m[1]); }
  return t.replace(/^\s*<papel>[^<]*<\/papel>\s*/i, '').trim() || (m ? 'Pronto.' : t);
}

/* ============ 4. AÇÕES NO JOGO ============ */
/* 🟥 lê uma Fonte ligada, para a IA */
async function lerFonte(a) {
  const limpo = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(), l = (await window.agenteFontes.listar()).filter(f => f.ativo !== false), n = limpo(a.nome), f = n && (l.find(x => limpo(x.titulo) === n) || l.find(x => limpo(x.titulo).includes(n))); if (!f) return { ok: !n, erro: n ? 'não achei essa Fonte ligada' : undefined, fontes: l.map(x => x.titulo) };
  const ls = String(f.conteudo || '').split('\n'), q = limpo(a.procurar), ini = q ? ls.map((x, i) => limpo(x).includes(q) ? i : -1).filter(i => i >= 0).slice(0, 8) : [Math.max(0, (+a.linha || 1) - 1)], v = new Set(); let t = ''; for (const i of ini) for (let k = Math.max(0, i - 2); k < Math.min(ls.length, i + (q ? 12 : 120)); k++) if (!v.has(k) && t.length < 9000) { v.add(k); t += (k + 1) + ': ' + ls[k].slice(0, 700) + '\n'; } return { ok: true, fonte: f.titulo, linhas: ls.length, texto: t };
}
/* 🟥 põe uma Fonte no cofre, sem repetir a que já existe */
async function novaFonte(f) { const l = await window.agenteFontes.listar(); if (l.some(x => x.titulo === f.nome && x.conteudo === f.texto)) return; await window.agenteFontes.gravar({ titulo: f.nome, conteudo: f.texto }); }
/* 🟨 faz as ações que a IA pediu e devolve o resultado. Sem ação, devolve vazio */
async function agir(fala, bruto, sinal, desenha) {
  const J = A.ajudante; if (!J) return ''; let { acoes } = J.separar(fala); if (!acoes.length) acoes = J.separar(bruto).acoes; if (!acoes.length) return ''; desenha?.(); const res = [];
  for (const a of acoes.slice(0, MAX_ACOES)) {
    if (sinal.aborted) return ''; const antes = new Set(J.arquivos); let r = a.erro ? { ok: false, erro: a.erro } : a.acao === 'ler_fonte' ? await lerFonte(a) : await J.fazer(a);
    /* o que o ajudante escreveu (receita ou mod) vai para as Fontes */
    for (const f of J.arquivos.filter(x => !antes.has(x))) try { await novaFonte(f); } catch (e) { r = { ...r, aviso: 'não deu para guardar nas Fontes: ' + e.message }; } if (J.arquivos.length !== antes.size) await J.guardarArquivos([...antes]).catch(() => { }); res.push({ acao: a.acao, ...r });
  }
  if (acoes.length > MAX_ACOES) res.push({ acao: '-', ok: false, erro: 'só as primeiras ' + MAX_ACOES + ' ações foram feitas; peça as outras agora' }); return MARCA + JSON.stringify(res);
}
/* 🟥 esta mensagem é um resultado do jogo? */
const doJogo = m => m.role === 'user' && String(m.content || '').startsWith(MARCA);
/* 🟩 o que o chat mostra no lugar do resultado */
function resumo(t) { try { return JSON.parse(t.slice(MARCA.length)).map(r => r.ok ? NOMES_ACAO[r.acao] || '✔ ' + r.acao : '⚠️ Não deu certo: ' + r.erro).join('\n'); } catch { return 'O jogo respondeu.'; } }
/* 🟥 tira os blocos de ação da fala mostrada e lida */
function semAcao(t) { const J = A.ajudante; return J ? J.separar(String(t || '')).fala || '…' : String(t || ''); }

/* ============ 5. DADOS DA TELINHA ANTIGA ============ */
/* 🟥 na primeira entrada, copia conexões e Fontes da telinha antiga. O original fica onde está */
async function trazerAntigos() {
  const S = A.tela; if (await S.ler('trouxe')) return; const P = { gemini: 'https://generativelanguage.googleapis.com/v1beta/models', openai: 'https://api.openai.com/v1/chat/completions', claude: 'https://api.anthropic.com/v1/messages', grok: 'https://api.x.ai/v1/chat/completions', groq: 'https://api.groq.com/openai/v1/chat/completions', openrouter: 'https://openrouter.ai/api/v1/chat/completions', mistral: 'https://api.mistral.ai/v1/chat/completions', deepseek: 'https://api.deepseek.com/chat/completions' };
  const c = await S.ler('conexoes'), fs = await S.ler('arquivos', []), h = await regLer(11) || { ativaId: '', conexoes: [] }, t = Date.now(); const l = (c?.conexoes || []).filter(x => P[x.prov] && x.chave).map((x, i) => ({ id: 'conn_' + t + '_' + i, nome: x.nome || x.prov.toUpperCase(), provedor: x.prov, modelo: x.modelo, tipo: 'texto', url: P[x.prov], apiKey: x.chave, ...(x.pausada ? { pausada: true } : {}) }));
  if (l.length && !h.conexoes.length) await regGravar(11, { ativaId: (l[c.ativa] || l[0]).id, conexoes: l }); for (const f of fs || []) await ctxGravar({ titulo: f.nome, conteudo: f.texto, imagens: [], ativo: f.ligada !== false, instrucao: !!f.fixa, atualizadoEm: t }); await S.guardar('trouxe', true);
}

/* ============ 6. LIGAR NO JOGO ============ */
/* 🟨 busca as receitas quando o jogo abre */
function criar() { fetch(RECEITAS, { cache: 'no-cache' }).then(r => r.ok ? r.text() : Promise.reject(Error('HTTP ' + r.status))).then(t => { receitas = t; }).catch(e => { console.warn('Receitas:', e); receitas = 'Você é o ajudante do jogo Arsenal de ferramentas. Fale em português simples. O arquivo de receitas não abriu: avise a pessoa e não use ações.'; }); }
document.addEventListener('erp:liberado', () => lerPapel().catch(e => console.warn(e)));
Object.assign(PAINEL, { papel: { persona, arrumarFala, ligarPapel, agir, doJogo, resumo, semAcao }, trazerAntigos });
A.ligarMod({ nome: 'Papel da IA', criar });
})();
