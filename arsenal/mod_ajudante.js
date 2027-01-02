/*
==============================================
🤖 MOD: AJUDANTE
==============================================

🎯 PARA QUE SERVE
Um robô com inteligência artificial que voa
perto de você. Ele monta objetos, imprime,
explica o código e escreve mods.

🕹️ COMO USAR
1. Toque no robô ou no botão Ajudante.
2. Em Config, escolha o provedor e cole a
   chave.
3. Toque em Criar conexão.
4. Peça: "faça uma cadeira".

📖 COMO ELE APRENDE
As regras e receitas estão no arquivo
receitas_ajudante.md. Mude o texto e ele muda
o jeito de trabalhar.

🔒 SEGURANÇA
> A chave fica só no aparelho.
> Ele não apaga nada e não muda os arquivos do
  jogo.
> Mod escrito por ele não roda sozinho: você
  baixa, confere e testa.
> O que você escreve ou fala vai para a IA
  escolhida. Não conte dados pessoais.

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
🟦 SEÇÃO 3: RECEITA VIRA OBJETO 🟦

🟥 1. num
const num =
   [Serve para]: confere se é um número e
   prende entre dois limites

🟥 2. ponto
const ponto =
   [Serve para]: confere um ponto [x, y, z]

🟥 3. graus
const graus =
   [Serve para]: confere três ângulos em graus

🟥 4. giroDe
const giroDe =
   [Serve para]: transforma graus em giro

🟥 5. curva
const curva =
   [Serve para]: curva que passa por todos os
   pontos

🟨 6. desenharPeca
function desenharPeca
   [Serve para]: desenha uma peça da receita
   com as formas do Arsenal

🟨 7. montarReceita
function montarReceita
   [Serve para]: monta a receita inteira e
   devolve um arquivo OBJ, que a impressora
   sabe ler

==============================================
🟦 SEÇÃO 4: O QUE ELE SABE FAZER 🟦

🟥 8. carimbo
const carimbo =
   [Serve para]: carimbo de data e hora:
   DDMMAAHHMM

🟥 9. maquina
const maquina =
   [Serve para]: entrega a impressora, ou
   avisa que ela não está ligada

🟥 10. ate
const ate =
   [Serve para]: espera até algo acontecer

🟥 11. fazer
async function fazer
   [Serve para]: faz uma ação e devolve o
   resultado para a IA

==============================================
🟦 SEÇÃO 5: CONVERSA COM A IA 🟦

🟥 12. pedir
async function pedir
   [Serve para]: faz um pedido pela internet e
   traduz os erros mais comuns

🟥 13. cabeca
const cabeca =
   [Serve para]: cabeçalhos com a chave. Ela
   vai só para a IA escolhida

🟥 14. perguntar
async function perguntar
   [Serve para]: manda as mensagens e devolve
   o texto da resposta

🟨 15. perguntarComReserva
async function perguntarComReserva
   [Serve para]: tenta a IA escolhida. Se ela
   falhar, tenta as outras que estão guardadas

🟥 16. situacao
function situacao
   [Serve para]: conta para a IA como o jogo
   está agora

🟥 17. separar
function separar
   [Serve para]: separa a resposta em fala e
   ações

🟨 18. enviar
async function enviar
   [Serve para]: o pedido inteiro: pergunta,
   faz as ações, conta o resultado e pergunta
   de novo

🟥 19. paraIA
function paraIA
   [Serve para]: escolhe as mensagens que vão
   para a IA, sempre começando pela pessoa

==============================================
🟦 SEÇÃO 6: VOZ 🟦

🟨 20. dizer
function dizer
   [Serve para]: lê a resposta em voz alta,
   com a voz do aparelho

🟥 21. fazerWav
function fazerWav
   [Serve para]: junta o som do microfone em
   um arquivo WAV

🟥 22. transcrever
async function transcrever
   [Serve para]: passa a fala gravada para
   texto

🟨 23. microfone
async function microfone
   [Serve para]: primeiro toque grava, segundo
   toque envia. Para sozinho depois de 30
   segundos

==============================================
🟦 SEÇÃO 7: PÁGINA DO CHAT 🟦

🟩 24. montarChat
function montarChat
   [Serve para]: monta a página do chat

🟩 25. desenharChat
function desenharChat
   [Serve para]: desenha as mensagens

🟥 26. falaEl
function falaEl
   [Serve para]: mostra a fala com negrito,
   listas e código

==============================================
🟦 SEÇÃO 8: PÁGINA AJUSTES 🟦

🟩 27. montarAjustes
function montarAjustes
   [Serve para]: monta a página de ajustes

🟩 28. mostrarProvedor
function mostrarProvedor
   [Serve para]: botões para escolher a IA

🟨 29. buscarModelos
async function buscarModelos
   [Serve para]: pergunta para a IA quais
   modelos a chave pode usar

🟩 30. mostrarModelos
function mostrarModelos
   [Serve para]: lista de modelos, filtrada
   pelo que foi escrito

🟨 31. salvarConexao
async function salvarConexao
   [Serve para]: testa a chave e guarda a
   conexão

🟩 32. mostrarConexoes
function mostrarConexoes
   [Serve para]: mostra as IAs guardadas

🟨 33. guardarArquivo
async function guardarArquivo
   [Serve para]: guarda um arquivo feito pelo
   ajudante, sem nunca ligar no jogo

🟩 34. mostrarArquivos
function mostrarArquivos
   [Serve para]: mostra os arquivos, com botão
   de baixar

==============================================
🟦 SEÇÃO 9: O ROBÔ 🟦

🟩 35. desenharCorpo
function desenharCorpo
   [Serve para]: desenha o corpo do robô

🟥 36. criarRobo
function criarRobo
   [Serve para]: cria as peças do robô uma vez

🟩 37. moverRobo
function moverRobo
   [Serve para]: o robô voa perto de você e
   vem junto quando você se afasta

🟥 38. pecas
function pecas
   [Serve para]: lista do que o motor desenha:
   corpo, hélice e olhos

==============================================
🟦 SEÇÃO 10: LIGAR NO JOGO 🟦

🟨 39. criar
function criar
   [Serve para]: prepara tudo quando o jogo
   abre

🟥 40. fixos
const fixos =
   [Serve para]: caixa em volta do robô, para
   apontar nele

🟨 41. usar
function usar
   [Serve para]: tocar no robô abre ou fecha a
   telinha

==============================================
São 41 funções explicadas.
==============================================
*/
(() => {
'use strict';
if (!window.ARSENAL?.tela) return;
const A = window.ARSENAL, M = A.motor, S = A.tela, { el, botao } = S;
const { B, T, X, Y, Z, add, sub, mul, norm, cross, clamp, qAxis, qMul, trs, mm, mp, LUGARES } = M;
const { PI, sin, cos, min, max, abs, hypot, round } = Math;

/* ============ 1. AJUSTES ============ */
/* as receitas que ensinam a IA a trabalhar ficam neste arquivo de texto */
const RECEITAS = 'receitas_ajudante.md';
const PASSOS = 8;           // quantas ações seguidas ele pode fazer por pedido
const LEMBRA = 24;          // quantas mensagens antigas vão junto com o pedido
const TRI_MAX = 60000;      // triângulos de um objeto criado por receita
/* nome, modelo inicial, endereço e onde pegar a chave */
const IAS = {
  gemini: ['Gemini', 'gemini-flash-latest', 'https://generativelanguage.googleapis.com/v1beta/models', 'aistudio.google.com/apikey'],
  groq: ['Groq', 'llama-3.3-70b-versatile', 'https://api.groq.com/openai/v1', 'console.groq.com/keys'],
  openrouter: ['OpenRouter', 'openrouter/auto', 'https://openrouter.ai/api/v1', 'openrouter.ai/keys'],
  claude: ['Claude', 'claude-sonnet-5-6', 'https://api.anthropic.com/v1', 'console.anthropic.com/settings/keys'],
  openai: ['OpenAI', 'gpt-5.4-mini', 'https://api.openai.com/v1', 'platform.openai.com/api-keys'],
  mistral: ['Mistral', 'mistral-small-latest', 'https://api.mistral.ai/v1', 'console.mistral.ai/api-keys'],
  deepseek: ['DeepSeek', 'deepseek-chat', 'https://api.deepseek.com', 'platform.deepseek.com/api_keys'],
  grok: ['Grok', 'grok-4.7', 'https://api.x.ai/v1', 'console.x.ai']
};
const NAO_TEXTO = /veo|sora|video|imagen|image|dall|flux|tts|speech|whisper|transcri|audio|embed|rerank|guard|moderation|live|lyria/i;

/* ============ 2. ESTADO ============ */
let receitas = '', conversa = [], conexoes = [], ativa = 0, falar = false, pensando = null, prov = 'gemini', modelos = [], arquivos = [];
let chatEl, campoEl, bEnviar, bMic, provEl, chaveEl, modeloEl, listaMod, listaCon, listaArq, estadoIA, ondeChave;
let mCorpo, mHelice, mOlhos, robo = [0, 1.5, 0], alvoRobo = null, angRobo = 0, tempo = 0, lugarRobo = '', gravando = null, falando = false;

/* ============ 3. RECEITA VIRA OBJETO ============ */
/* 🟥 confere se é um número e prende entre dois limites */
const num = (v, padrao, a = -50, b = 50) => { const n = typeof v === 'number' ? v : parseFloat(v); return Number.isFinite(n) ? clamp(n, a, b) : padrao; };
/* 🟥 confere um ponto [x, y, z] */
const ponto = (v, p = [0, 0, 0]) => Array.isArray(v) ? p.map((q, i) => num(v[i], q)) : p;
/* 🟥 confere três ângulos em graus */
const graus = v => Array.isArray(v) ? [0, 1, 2].map(i => num(v[i], 0, -3600, 3600)) : [0, 0, 0];
/* 🟥 transforma graus em giro */
const giroDe = g => { const r = g.map(x => x * PI / 180); return qMul(qAxis(Y, r[1]), qMul(qAxis(X, r[0]), qAxis(Z, r[2]))); };
/* 🟥 curva que passa por todos os pontos */
const curva = (ps, n) => { const o = []; for (let i = 0; i < ps.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, p = j => ps[clamp(i + j, 0, ps.length - 1)], [a, b, c, d] = [p(-1), p(0), p(1), p(2)]; o.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } o.push(ps[ps.length - 1]); return o; };
/* 🟨 desenha uma peça da receita com as formas do Arsenal */
function desenharPeca(b, p) {
  const r = (v, d = .05) => num(v, d, .001, 20), lados = num(p.lados, 20, 3, 48) | 0, pts = Array.isArray(p.pontos) ? p.pontos : [], eixo = { x: X, y: Y, z: Z }[p.eixo] || Y;
  switch (p.tipo) {
    case 'caixa': { const m = ponto(p.medida, [.1, .1, .1]).map(v => max(.001, abs(v))); return b.box(0, 0, 0, ...m, num(p.canto, .004, .0001, 5)); }
    case 'cilindro': { const de = ponto(p.de), ate = ponto(p.ate, [0, .1, 0]); if (M.len(sub(ate, de)) < 1e-4) throw Error('cilindro precisa de dois pontos diferentes em "de" e "ate"'); return b.cyl(de, ate, r(p.raio), p.raio2 === undefined ? r(p.raio) : num(p.raio2, .05, 0, 20), lados); }
    case 'torno': { const f = (Array.isArray(p.perfil) ? p.perfil : []).map(q => [num(q?.[0], 0), num(q?.[1], .01, .0002, 20)]).filter((q, i, l) => !i || abs(q[0] - l[i - 1][0]) > 1e-5); if (f.length < 2) throw Error('torno precisa de "perfil" com pelo menos dois pares [distancia, raio]'); return b.lathe([0, 0, 0], eixo, f, lados); }
    case 'tubo': {
      if (pts.length < 2) throw Error('tubo precisa de "pontos" com pelo menos dois pontos'); const rs = Array.isArray(p.raio) ? p.raio : pts.map(() => p.raio);
      let c = pts.map((q, i) => [...ponto(q), r(rs[min(i, rs.length - 1)], .02)]); if (p.liso !== false && c.length > 2) c = curva(c, 6);
      c = c.filter((q, i) => !i || M.len(sub(q, c[i - 1])) > 1e-5); if (c.length < 2) throw Error('os pontos do tubo estão todos no mesmo lugar'); return b.tube(c.map(q => q.slice(0, 3)), c.map(q => max(.0005, q[3])), min(lados, 24));
    }
    case 'anel': { const f = r(p.fora, .1), d = min(r(p.dentro, .05), f * .98); return b.ring([0, 0, 0], d, f, r(p.grosso, .02), max(8, lados)); }
    case 'recorte': { const f = pts.map(q => [num(q?.[0], 0), num(q?.[1], 0)]); if (f.length < 3 || f.length > 200) throw Error('recorte precisa de 3 a 200 "pontos" [x, y]'); return b.ext(f, r(p.grosso, .02)); }
    case 'bola': return b.ball([0, 0, 0], r(p.raio, .1), max(8, lados));
    default: throw Error('não conheço o tipo "' + p.tipo + '". Use caixa, cilindro, torno, tubo, anel, recorte ou bola');
  }
}
/* 🟨 monta a receita inteira e devolve um arquivo OBJ, que a impressora sabe ler */
function montarReceita(rec) {
  const pecas = Array.isArray(rec?.pecas) ? rec.pecas : []; if (!pecas.length) throw Error('a receita não tem "pecas"'); if (pecas.length > 300) throw Error('a receita passa de 300 peças');
  const v = [], f = []; let tris = 0;
  pecas.forEach((p, n) => {
    try {
      const b = new B(); desenharPeca(b, p || {}); const h = /^#?([0-9a-f]{6})$/i.exec(p.cor || '')?.[1] || 'c9c6ba', cor = [0, 2, 4].map(i => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(' ');
      const esc = ponto(p.achatar, [1, 1, 1]).map(e => clamp(abs(e), .01, 20)), q = giroDe(graus(p.giro)), lugar = ponto(p.lugar), rep = p.repetir || {}, vezes = num(rep.vezes, 1, 1, 60) | 0, anda = ponto(rep.mover), gira = graus(rep.girar), esp = ['x', 'y', 'z'].indexOf(p.espelhar);
      for (let k = 0; k < vezes; k++) for (const lado of esp < 0 ? [1] : [1, -1]) {
        const base = mm(trs(mul(anda, k), giroDe(mul(gira, k))), trs(lugar, q)), ini = v.length + 1;
        for (let i = 0; i < b.v.length; i += 15) { const w = mp(base, [b.v[i] * esc[0], b.v[i + 1] * esc[1], b.v[i + 2] * esc[2]]); if (lado < 0) w[esp] *= -1; v.push('v ' + w.map(x => x.toFixed(4)).join(' ') + ' ' + cor); }
        for (let i = 0; i < b.i.length; i += 3) f.push('f ' + (lado > 0 ? [0, 1, 2] : [0, 2, 1]).map(j => b.i[i + j] + ini).join(' ')); tris += b.i.length / 3; if (tris > TRI_MAX) throw Error('o objeto ficou pesado demais; use menos peças ou menos "lados"');
      }
    } catch (e) { throw Error('peça ' + (n + 1) + ' (' + (p?.nome || p?.tipo || '?') + '): ' + e.message); }
  });
  return { obj: v.join('\n') + '\n' + f.join('\n'), tris };
}

/* ============ 4. O QUE ELE SABE FAZER ============ */
const TAM = { mao: 0, '1m': 1, grande: 2, gigante: 3 };
const CORES = ['laranja', 'verde', 'azul', 'vermelho', 'branco', 'cinza'];
const limpo = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const sala = () => window.sala;
/* 🟥 carimbo de data e hora: DDMMAAHHMM */
const carimbo = () => { const d = new Date(), n = x => String(x).padStart(2, '0'); return n(d.getDate()) + n(d.getMonth() + 1) + n(d.getFullYear() % 100) + n(d.getHours()) + n(d.getMinutes()); };
/* 🟥 entrega a impressora, ou avisa que ela não está ligada */
const maquina = () => { if (!A.impressora) throw Error('o mod da impressora não está ligado'); return A.impressora; };
const livre = () => { if (maquina().estado().fase !== 'parada') throw Error('a impressora está trabalhando; espere terminar ou use a ação pular'); return maquina(); };
/* 🟥 espera até algo acontecer */
const ate = async (teste, ms) => { const f = performance.now() + ms; while (!teste()) { if (performance.now() > f) return false; await new Promise(r => setTimeout(r, 120)); } return true; };
/* 🟨 cada ação que a IA pode pedir. Para ensinar uma ação nova, acrescente aqui e explique nas receitas */
const ACOES = {
  async criar_objeto(a) {
    const I = livre(), nome = String(a.nome || 'Objeto').replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 40).trim() || 'Objeto', { obj, tris } = montarReceita(a);
    const m = await I.lerArquivo(new File([obj], nome + '.obj')); I.escolher(m, null);
    await guardarArquivo('obj_' + limpo(nome).replace(/[^a-z0-9]+/g, '_') + '.json', JSON.stringify({ nome, pecas: a.pecas }, null, 1), m);
    return { ok: true, nome, pecas: a.pecas.length, triangulos: round(tris), proporcao: { largura: +m.med[0].toFixed(2), altura: +m.med[1].toFixed(2), profundidade: +m.med[2].toFixed(2) }, dica: 'O objeto está na impressora, mas ainda não foi impresso. Use imprimir.' };
  },
  async imprimir(a) {
    const I = livre(), e = I.estado(), t = a.tamanho === undefined ? e.tamanho : TAM[limpo(a.tamanho)]; if (t === undefined) throw Error('tamanho deve ser mao, 1m, grande ou gigante');
    let c = e.cor; if (a.cor !== undefined) { c = limpo(a.cor) === 'original' ? (e.escolhido.cor ? -1 : 0) : CORES.indexOf(limpo(a.cor)); if (c < 0 && limpo(a.cor) !== 'original') throw Error('cor deve ser original, ' + CORES.join(', ')); }
    I.ajustar(t, c); I.imprimir(); await ate(() => ['desce', 'imprime'].includes(I.estado().fase), 20000); return { ok: true, modelo: e.escolhido.nome, aviso: I.estado().aviso, dica: M.ondeEstou === 'galpao' ? 'A pessoa já está no galpão.' : 'A máquina fica no galpão. A pessoa está no Arsenal.' };
  },
  async pular() { maquina().pular(); return { ok: true }; },
  async listar_modelos() { const I = maquina(); let d = []; if (A.drive?.ligado) d = A.drive.lista().length ? A.drive.lista() : await A.drive.atualizar(); return { ok: true, escolhido: I.estado().escolhido?.nome, bau: I.itens.map(i => i.m.nome), drive: A.drive?.ligado ? d.map(x => x.nome) : 'desligado' }; },
  async usar_modelo(a) {
    const I = livre(), n = limpo(a.nome); if (!n) throw Error('diga o nome do modelo'); const i = I.itens.find(x => limpo(x.m.nome) === n) || I.itens.find(x => limpo(x.m.nome).includes(n)); if (i) { I.escolher(i.m, i.pintura); return { ok: true, modelo: i.m.nome, de: 'baú' }; }
    const d = (A.drive?.lista() || []).find(x => limpo(x.nome).includes(n)); if (d) { const m = await A.drive.usarDoDrive(d); return { ok: true, modelo: m.nome, de: 'Google Drive' }; } throw Error('não achei esse modelo no baú nem no Drive');
  },
  async ir(a) { const l = limpo(a.lugar); if (!LUGARES[l]) throw Error('lugar deve ser arsenal ou galpao'); if (M.ondeEstou !== l) { sala().passarPorta(); await ate(() => M.ondeEstou === l && sala().fade >= 1, 6000); } return { ok: true, lugar: M.ondeEstou }; },
  async bau() { if (M.ondeEstou !== 'galpao') throw Error('o baú fica no galpão; use ir primeiro'); sala().abrirBau(); return { ok: true }; },
  async arrumar() { sala().arrumar(); return { ok: true }; },
  async luz() { sala().luz(); return { ok: true, modo: ['normal', 'emergência', 'apagada'][sala().modo] }; },
  async ler_codigo(a) {
    const jogo = location.pathname.split('/').pop(), todos = [jogo, ...[...document.scripts].map(s => s.src).filter(s => s.startsWith(location.origin)).map(s => s.split('/').pop().split('?')[0]), RECEITAS], n = String(a.arquivo || '').trim(); if (!n) return { ok: true, arquivos: todos };
    const nome = todos.find(t => t === n) || (/^(jogo|arsenal)/.test(limpo(n)) ? jogo : null); if (!nome) throw Error('arquivo não encontrado. Existem: ' + todos.join(', '));
    const r = await fetch(nome); if (!r.ok) throw Error('não consegui abrir ' + nome); const ls = (await r.text()).split('\n'), q = limpo(a.procurar), corta = (l, i) => (i + 1) + ': ' + (l.length > 700 ? l.slice(0, 700) + '…' : l); let o = [];
    if (q) ls.forEach((l, i) => { if (limpo(l).includes(q)) o.push(i); }); else o = [num(a.linha, 1, 1, ls.length) - 1]; if (!o.length) return { ok: true, arquivo: nome, achou: 0 };
    const vistas = new Set(); let t = ''; for (const i of o.slice(0, 8)) for (let k = max(0, i - 2); k < min(ls.length, i + (q ? 8 : 60)); k++) if (!vistas.has(k) && t.length < 7000) { vistas.add(k); t += corta(ls[k], k) + '\n'; } return { ok: true, arquivo: nome, linhas: ls.length, achou: q ? o.length : undefined, texto: t };
  },
  async ler_fonte(a) {
    const l = arquivos.filter(f => f.ligada !== false), n = limpo(a.nome), f = l.find(x => limpo(x.nome) === n) || (n && l.find(x => limpo(x.nome).includes(n))); if (!f) return { ok: !n, erro: n ? 'não achei essa Fonte' : undefined, fontes: l.map(x => x.nome) };
    const ls = f.texto.split('\n'), q = limpo(a.procurar), ini = q ? ls.map((x, i) => limpo(x).includes(q) ? i : -1).filter(i => i >= 0).slice(0, 8) : [num(a.linha, 1, 1, 1e6) - 1]; let t = ''; const v = new Set(); for (const i of ini) for (let k = max(0, i - 2); k < min(ls.length, i + (q ? 12 : 120)); k++) if (!v.has(k) && t.length < 9000) { v.add(k); t += (k + 1) + ': ' + ls[k].slice(0, 700) + '\n'; } return { ok: true, fonte: f.nome, linhas: ls.length, texto: t };
  },
  async criar_arquivo(a) {
    let n = String(a.nome || '').toLowerCase().replace(/[^a-z0-9_.-]/g, '_').replace(/^\.+/, '').slice(0, 60); if (!/\.(js|html|css|json|md|txt)$/.test(n)) throw Error('o nome deve terminar em .js, .html, .css, .json, .md ou .txt'); const t = String(a.texto ?? ''); if (!t.trim()) throw Error('falta o texto do arquivo');
    if (!/^(mod|obj)_/.test(n)) n = n.replace(/(_v\d{10})?(\.\w+)$/, '_v' + carimbo() + '$2'); let erro; if (n.endsWith('.js')) try { new Function(t); } catch (e) { erro = e.message; }
    await guardarArquivo(n, t); return { ok: !erro, arquivo: n, erro_no_codigo: erro, aviso: 'O arquivo está em Fontes, para baixar. Ele não foi ligado no jogo e não foi testado.' };
  }
};
/* 🟥 faz uma ação e devolve o resultado para a IA */
async function fazer(a) { const n = a?.acao; if (!Object.hasOwn(ACOES, n)) return { ok: false, erro: 'não conheço a ação "' + n + '". Existem: ' + Object.keys(ACOES).join(', ') }; try { return await ACOES[n](a); } catch (e) { return { ok: false, erro: e.message || String(e) }; } }

/* ============ 5. CONVERSA COM A IA ============ */
/* 🟥 faz um pedido pela internet e traduz os erros mais comuns */
async function pedir(url, op) {
  const r = await fetch(url, { ...op, signal: pensando?.signal, referrerPolicy: 'no-referrer' }), j = await r.json().catch(() => ({})); if (r.ok) return j;
  const m = j.error?.message || j.message || (typeof j.error === 'string' ? j.error : '') || r.statusText; throw Object.assign(Error((r.status === 401 || r.status === 403 ? 'A chave não foi aceita. ' : r.status === 429 ? 'O limite de uso acabou por agora. ' : r.status === 404 ? 'Modelo não encontrado. ' : 'Erro ' + r.status + '. ') + String(m).slice(0, 200)), { status: r.status });
}
/* 🟥 cabeçalhos com a chave. Ela vai só para a IA escolhida */
const cabeca = c => c.prov === 'gemini' ? { 'Content-Type': 'application/json', 'x-goog-api-key': c.chave } : c.prov === 'claude' ? { 'Content-Type': 'application/json', 'x-api-key': c.chave, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' } : { 'Content-Type': 'application/json', Authorization: 'Bearer ' + c.chave };
/* 🟥 manda as mensagens e devolve o texto da resposta */
async function perguntar(c, sistema, msgs, audio) {
  const url = IAS[c.prov][2];
  if (c.prov === 'gemini') {
    const cont = msgs.map(m => ({ role: m.de === 'ia' ? 'model' : 'user', parts: [{ text: m.texto }] })); if (audio) cont[cont.length - 1].parts.unshift({ inlineData: { mimeType: 'audio/wav', data: audio } });
    const j = await pedir(url + '/' + encodeURIComponent(c.modelo) + ':generateContent', { method: 'POST', headers: cabeca(c), body: JSON.stringify({ systemInstruction: { parts: [{ text: sistema }] }, contents: cont, generationConfig: { maxOutputTokens: 16000 } }) });
    return (j.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
  }
  const ms = msgs.map(m => ({ role: m.de === 'ia' ? 'assistant' : 'user', content: m.texto }));
  if (c.prov === 'claude') { const j = await pedir(url + '/messages', { method: 'POST', headers: cabeca(c), body: JSON.stringify({ model: c.modelo, max_tokens: 16000, system: sistema, messages: ms }) }); return (j.content || []).filter(p => p.type === 'text').map(p => p.text).join('\n'); }
  const j = await pedir(url + '/chat/completions', { method: 'POST', headers: cabeca(c), body: JSON.stringify({ model: c.modelo, messages: [{ role: 'system', content: sistema }, ...ms], [c.prov === 'openai' ? 'max_completion_tokens' : 'max_tokens']: c.prov === 'groq' ? 6000 : 8000 }) });
  return String(j.choices?.[0]?.message?.content || '');
}
/* 🟨 tenta a IA escolhida. Se ela falhar, tenta as outras que estão guardadas */
async function perguntarComReserva(sistema, msgs) {
  let erro; const fila = [conexoes[ativa], ...conexoes.filter((c, i) => A.ajudante.troca && i !== ativa && !c.pausada)].filter(Boolean);
  for (const c of fila) try { const t = (await perguntar(c, sistema, msgs)).replace(/<think>[\s\S]*?<\/think>/g, '').trim(); if (t) return t; erro = Error(IAS[c.prov][0] + ' respondeu vazio.'); } catch (e) { if (e.name === 'AbortError') throw e; console.warn(c.prov, e.message); erro = erro || Error(IAS[c.prov][0] + ': ' + (e instanceof TypeError ? 'sem conexão.' : e.message)); }
  throw erro;
}
/* 🟥 conta para a IA como o jogo está agora */
function situacao() {
  const e = A.impressora?.estado(); return '\n\n# AGORA\nData e hora: ' + new Date().toLocaleString('pt-BR') + '\nLugar: ' + M.ondeEstou + '\nAparelho: ' + (M.noVR ? 'óculos VR' : { cel: 'celular', pc: 'PC' }[M.aparelho] || 'menu inicial') + (e ? '\nImpressora: ' + (e.fase === 'parada' ? 'parada' : 'trabalhando') + ', modelo escolhido: ' + (e.escolhido?.nome || 'nenhum') + '\nNo baú: ' + (A.impressora.itens.map(i => i.m.nome).join(', ') || 'vazio') : '\nImpressora: desligada') + '\nGoogle Drive: ' + (A.drive?.ligado ? 'ligado' : 'desligado') + (A.contextoExtra || []).map(f => f()).join('');
}
/* 🟥 separa a resposta em fala e ações */
function separar(t) {
  const acoes = []; const fala = t.replace(/```(\w*)[ \t]*\n?([\s\S]*?)(```|$)/g, (tudo, tipo, dentro, fim) => {
    if (tipo !== 'acao' && !/^\s*\{\s*"acao"/.test(dentro)) return tudo;
    try { acoes.push(JSON.parse(dentro)); } catch (e) { acoes.push({ acao: '?', erro: fim ? 'o JSON da ação está com erro: ' + e.message : 'a resposta foi cortada no meio; faça uma receita menor' }); } return '';
  }).replace(/\n{3,}/g, '\n\n').trim(); return { fala, acoes };
}
/* 🟨 o pedido inteiro: pergunta, faz as ações, conta o resultado e pergunta de novo */
async function enviar(texto) {
  texto = String(texto || '').trim(); if (!texto || pensando) return; if (!conexoes.length) { S.abrir(A.paginaConfig || 'ajustes'); return S.recado('Primeiro ligue uma inteligência artificial: escolha uma, cole a chave e salve.'); }
  conversa.push({ de: 'eu', texto }); pensando = new AbortController(); desenharChat(); let ultima = '';
  try {
    for (let p = 0; p < PASSOS; p++) {
      const r = await perguntarComReserva(receitas + situacao(), paraIA()), { fala, acoes } = separar(r); ultima = fala || ultima; conversa.push({ de: 'ia', texto: r, fala, feitos: acoes.map(a => a.acao) }); desenharChat(); if (!acoes.length) break;
      const res = []; for (const a of acoes.slice(0, 5)) { if (pensando.signal.aborted) throw new DOMException('', 'AbortError'); res.push({ acao: a.acao, ...(a.erro ? { ok: false, erro: a.erro } : await fazer(a)) }); }
      conversa.push({ de: 'jogo', texto: 'RESULTADO DO JOGO (não é a pessoa falando):\n' + JSON.stringify(res), erros: res.filter(x => !x.ok).map(x => x.erro) }); desenharChat(); if (p === PASSOS - 1) conversa.push({ de: 'aviso', texto: 'Parei aqui para não fazer passos demais. Diga "continue" se quiser.' });
    }
  } catch (e) { conversa.push({ de: 'aviso', texto: e.name === 'AbortError' ? 'Parei.' : e.message || 'Não consegui falar com a IA.' }); }
  pensando = null; desenharChat(); salvarConversa(); if (falar && ultima) dizer(ultima);
}
/* 🟥 escolhe as mensagens que vão para a IA, sempre começando pela pessoa */
function paraIA() {
  let l = conversa.filter(m => m.de !== 'aviso').slice(-LEMBRA); while (l.length && l[0].de !== 'eu') l.shift(); const o = [];
  l.forEach((m, i) => { const de = m.de === 'ia' ? 'ia' : 'eu', t = i < l.length - 6 && m.texto.length > 3000 ? m.texto.slice(0, 1500) + '\n[parte cortada]' : m.texto; if (o.length && o[o.length - 1].de === de) o[o.length - 1].texto += '\n\n' + t; else o.push({ de, texto: t }); }); return o;
}
const salvarConversa = () => S.guardar('conversa', conversa.slice(-60)).catch(() => { });

/* ============ 6. VOZ ============ */
/* 🟨 lê a resposta em voz alta, com a voz do aparelho */
function dizer(t) { const v = window.speechSynthesis; if (!v) return; const u = new SpeechSynthesisUtterance(t.replace(/```[\s\S]*?```/g, ' código ').replace(/[*#_`>]/g, '').slice(0, 1200)); u.lang = 'pt-BR'; u.onstart = () => { falando = true; }; u.onend = u.onerror = () => { falando = false; }; v.cancel(); v.speak(u); }
/* 🟥 junta o som do microfone em um arquivo WAV */
function fazerWav(partes, taxa) {
  const n = partes.reduce((s, p) => s + p.length, 0), passo = max(1, taxa / 16000), t = new Float32Array(n); let o = 0; for (const p of partes) { t.set(p, o); o += p.length; } const c = Math.floor(n / passo), hz = round(taxa / passo), v = new DataView(new ArrayBuffer(44 + c * 2)), w = (p, s) => [...s].forEach((q, i) => v.setUint8(p + i, q.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + c * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, hz, true); v.setUint32(28, hz * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, c * 2, true);
  for (let i = 0; i < c; i++) v.setInt16(44 + i * 2, clamp(t[Math.floor(i * passo)], -1, 1) * 32767, true); return new Uint8Array(v.buffer);
}
/* 🟥 passa a fala gravada para texto */
async function transcrever(wav) {
  const c = [conexoes[ativa], ...conexoes].find(x => x && /gemini|groq|openai/.test(x.prov)); if (!c) throw Error('Para usar a voz, ligue uma conexão Gemini, Groq ou OpenAI.');
  if (c.prov === 'gemini') { let b = ''; for (let i = 0; i < wav.length; i += 8192) b += String.fromCharCode(...wav.subarray(i, i + 8192)); return (await perguntar(c, 'Você transcreve áudio em português. Responda só com o que foi dito, sem comentar.', [{ de: 'eu', texto: 'Transcreva este áudio.' }], btoa(b))).trim(); }
  const f = new FormData(); f.append('file', new Blob([wav], { type: 'audio/wav' }), 'fala.wav'); f.append('model', c.prov === 'groq' ? 'whisper-large-v3-turbo' : 'gpt-4o-mini-transcribe'); f.append('language', 'pt'); return String((await pedir(IAS[c.prov][2] + '/audio/transcriptions', { method: 'POST', headers: { Authorization: 'Bearer ' + c.chave }, body: f })).text || '').trim();
}
/* 🟨 primeiro toque grava, segundo toque envia. Para sozinho depois de 30 segundos */
async function microfone() {
  if (gravando) return gravando.fim(); if (pensando) return; if (!conexoes.length) return enviar('.'); window.speechSynthesis?.cancel(); let s;
  try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch { return S.recado('O microfone não foi permitido. Fora do VR, toque em Falar e permita.'); }
  const ac = new (window.AudioContext || window.webkitAudioContext)(), src = ac.createMediaStreamSource(s), pr = ac.createScriptProcessor(4096, 1, 1), partes = [];
  const fim = async () => { if (!gravando) return; clearTimeout(gravando.t); gravando = null; pr.onaudioprocess = null; src.disconnect(); pr.disconnect(); s.getTracks().forEach(t => t.stop()); const taxa = ac.sampleRate; ac.close(); bMic.textContent = 'Falar'; bMic.classList.remove('sim'); if (!partes.length) return; S.recado('Entendendo a sua fala...'); try { const t = await transcrever(fazerWav(partes, taxa)); S.recado(''); if (t) enviar(t); else S.recado('Não ouvi nada. Tente de novo.'); } catch (e) { S.recado(e.message); } };
  gravando = { fim, t: setTimeout(fim, 30000) }; pr.onaudioprocess = e => partes.push(new Float32Array(e.inputBuffer.getChannelData(0))); src.connect(pr); pr.connect(ac.destination); bMic.textContent = 'Parar e enviar'; bMic.classList.add('sim');
}

/* ============ 7. PÁGINA DO CHAT ============ */
const NOMES = { criar_objeto: 'Montando o objeto', imprimir: 'Ligando a impressora', pular: 'Terminando a impressão', listar_modelos: 'Olhando os modelos', usar_modelo: 'Pegando o modelo', ir: 'Passando pela porta', bau: 'Mexendo no baú', arrumar: 'Arrumando tudo', luz: 'Trocando a luz', ler_codigo: 'Lendo o código', criar_arquivo: 'Escrevendo um arquivo', ler_fonte: 'Lendo as Fontes' };
/* 🟩 monta a página do chat */
function montarChat(p) {
  p.style.height = '100%'; chatEl = el('div', { className: 'ajuChat' }); campoEl = el('textarea', { placeholder: 'Peça um objeto ou faça uma pergunta', rows: 2 }); campoEl.setAttribute('aria-label', 'Mensagem para o ajudante');
  const manda = () => { const t = campoEl.value; if (!t.trim() || pensando) return; campoEl.value = ''; enviar(t); }; campoEl.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && M.aparelho === 'pc') { e.preventDefault(); manda(); } }); campoEl.addEventListener('pronto', manda);
  bMic = botao('Falar', microfone); bEnviar = botao('Enviar', () => pensando ? pensando.abort() : manda(), 'sim'); p.append(chatEl, campoEl, el('div', { className: 'fila' }, [bMic, bEnviar]));
}
/* 🟩 desenha as mensagens */
function desenharChat() {
  if (!chatEl) return; bEnviar.textContent = pensando ? 'Parar' : 'Enviar'; const l = [];
  if (!conversa.length) { l.push(el('p', { textContent: conexoes.length ? 'Oi! Eu monto objetos, imprimo, explico o código e escrevo mods. O que vamos fazer?' : 'Oi! Para eu funcionar, ligue uma inteligência artificial em Config.' })); if (conexoes.length) l.push(el('div', { className: 'fila' }, ['Faça uma cadeira', 'Faça um robô gigante', 'Me explique como a porta abre'].map(t => botao(t, () => enviar(t))))); else l.push(botao('Ir para Config', () => S.abrir(A.paginaConfig || 'ajustes'), 'sim')); }
  for (const m of conversa) {
    if (m.de === 'eu') l.push(el('p', { className: 'eu', textContent: m.texto })); else if (m.de === 'aviso') l.push(el('p', { className: 'aviso', textContent: m.texto }));
    else if (m.de === 'ia') { if (m.fala) l.push(falaEl(m.fala)); for (const a of m.feitos || []) if (NOMES[a]) l.push(el('p', { className: 'feito', textContent: NOMES[a] })); } else for (const e of m.erros || []) l.push(el('p', { className: 'feito', textContent: 'Não deu certo: ' + e }));
  }
  if (pensando) l.push(el('p', { className: 'feito', textContent: 'Pensando...' })); chatEl.replaceChildren(...l); chatEl.scrollTop = chatEl.scrollHeight; S.mudou();
}
/* 🟥 mostra a fala com negrito, listas e código */
function falaEl(t) {
  const d = el('div', { className: 'ia' }); t.split(/```\w*\n?([\s\S]*?)(?:```|$)/).forEach((p, i) => { if (i % 2) return d.append(el('pre', { textContent: p.trim() })); for (const l of p.split('\n')) { if (!l.trim()) continue; const q = el('p'), x = l.replace(/^#{1,4}\s*/, '').replace(/^\s*[-*]\s+/, '• '); x.split(/\*\*(.+?)\*\*/).forEach((s, k) => s && q.append(k % 2 ? el('b', { textContent: s }) : s)); d.append(q); } }); return d;
}

/* ============ 8. PÁGINA AJUSTES ============ */
/* 🟩 monta a página de ajustes */
function montarAjustes(p) {
  provEl = el('div', { className: 'fila' }); chaveEl = el('input', { type: 'password', placeholder: 'Chave da IA', autocomplete: 'off' }); modeloEl = el('input', { type: 'text', placeholder: 'Modelo', autocomplete: 'off' }); for (const [e, n] of [[chaveEl, 'Chave da IA'], [modeloEl, 'Modelo']]) e.setAttribute('aria-label', n);
  estadoIA = el('p'); ondeChave = el('p'); listaMod = el('div', { className: 'ajuMod', hidden: true }); listaCon = el('div', { className: 'ajuLista' }); listaArq = el('div', { className: 'ajuLista' }); const bFalar = botao('', () => { falar = !falar; bFalar.textContent = 'Ler respostas em voz alta: ' + (falar ? 'sim' : 'não'); if (!falar) window.speechSynthesis?.cancel(); S.guardar('falar', falar); });
  modeloEl.addEventListener('input', mostrarModelos);
  p.append(el('h3', { textContent: 'Inteligência artificial' }), estadoIA, provEl, ondeChave, chaveEl, modeloEl, listaMod, el('div', { className: 'fila' }, [botao('Ver modelos', buscarModelos), botao('Testar e salvar', salvarConexao, 'sim')]), listaCon, el('p', { textContent: 'A chave fica só neste aparelho. Não empreste o aparelho com a chave guardada.' }), bFalar, botao('Começar conversa nova', () => { if (pensando) return; conversa = []; salvarConversa(); desenharChat(); S.abrir('chat'); }));
  for (const f of A.ajustesExtras || []) f(p); p.append(el('h3', { textContent: 'Arquivos do ajudante' }), listaArq); S.ler('falar', false).then(v => { falar = v; bFalar.textContent = 'Ler respostas em voz alta: ' + (falar ? 'sim' : 'não'); }); mostrarProvedor(); mostrarConexoes(); mostrarArquivos();
}
/* 🟩 botões para escolher a IA */
function mostrarProvedor() { provEl.replaceChildren(...Object.entries(IAS).map(([k, v]) => botao(v[0], () => { prov = k; modelos = []; modeloEl.value = ''; mostrarProvedor(); }, k === prov ? 'sim' : ''))); if (!modeloEl.value) modeloEl.value = IAS[prov][1]; ondeChave.textContent = 'Pegue a chave em ' + IAS[prov][3]; mostrarModelos(); }
/* 🟨 pergunta para a IA quais modelos a chave pode usar */
async function buscarModelos() {
  const c = { prov, chave: chaveEl.value.trim() || conexoes.find(x => x.prov === prov)?.chave }; if (!c.chave) return S.recado('Cole a chave primeiro.'); S.recado('Procurando modelos...');
  try { const j = await pedir(IAS[prov][2] + (prov === 'gemini' ? '?pageSize=200' : '/models'), { headers: cabeca(c) }); modelos = (j.models || j.data || []).filter(m => prov !== 'gemini' || (m.supportedGenerationMethods || []).includes('generateContent')).map(m => String(m.id || m.name || '').replace(/^models\//, '')).filter(m => m && !NAO_TEXTO.test(m)); modeloEl.value = ''; S.recado(modelos.length + ' modelos. Toque em um, ou escreva parte do nome.'); mostrarModelos(); } catch (e) { S.recado(e instanceof TypeError ? 'Não consegui falar com a IA. Veja a internet.' : e.message); }
}
/* 🟩 lista de modelos, filtrada pelo que foi escrito */
function mostrarModelos() { const q = limpo(modeloEl.value), l = modelos.filter(m => limpo(m).includes(q) && m !== modeloEl.value).slice(0, 40); listaMod.hidden = !l.length; listaMod.replaceChildren(...l.map(m => botao(m, () => { modeloEl.value = m; mostrarModelos(); }))); }
/* 🟨 testa a chave e guarda a conexão */
async function salvarConexao() {
  const c = { prov, chave: chaveEl.value.trim() || conexoes.find(x => x.prov === prov)?.chave, modelo: modeloEl.value.trim() || IAS[prov][1] }; if (!c.chave) return S.recado('Cole a chave primeiro.'); S.recado('Testando...');
  try { await perguntar(c, 'Responda em português.', [{ de: 'eu', texto: 'Responda só: pronto' }]); } catch (e) { return S.recado(e instanceof TypeError ? 'Não consegui falar com a IA. Veja a internet.' : e.message); }
  const i = conexoes.findIndex(x => x.prov === c.prov && x.modelo === c.modelo); if (i >= 0) conexoes[i] = c; else conexoes.push(c); ativa = i >= 0 ? i : conexoes.length - 1; chaveEl.value = ''; try { await gravarConexoes(); S.recado('Funcionou! O ajudante está pronto.'); } catch { S.recado('Funcionou, mas este aparelho não deixou guardar a chave.'); } mostrarConexoes(); desenharChat();
}
const gravarConexoes = () => S.guardar('conexoes', { conexoes, ativa });
/* 🟩 mostra as IAs guardadas */
function mostrarConexoes() {
  estadoIA.textContent = conexoes.length ? 'Usando: ' + IAS[conexoes[ativa].prov][0] + ', ' + conexoes[ativa].modelo + '. Se falhar, tenta as outras.' : 'Nenhuma ligada ainda.';
  listaCon.replaceChildren(...conexoes.map((c, i) => el('div', { className: 'item' }, [el('b', { textContent: IAS[c.prov][0] + ': ' + c.modelo }), botao(i === ativa ? 'Em uso' : 'Usar', () => { ativa = i; gravarConexoes(); mostrarConexoes(); }, i === ativa ? 'sim' : ''), botao('Tirar', () => { conexoes.splice(i, 1); ativa = max(0, ativa > i ? ativa - 1 : min(ativa, conexoes.length - 1)); gravarConexoes(); mostrarConexoes(); desenharChat(); })])));
}
/* 🟨 guarda um arquivo feito pelo ajudante, sem nunca ligar no jogo */
async function guardarArquivo(nome, texto) { let n = nome, k = 2; while (arquivos.some(a => a.nome === n && a.texto !== texto)) n = nome.replace(/(\.\w+)$/, '_' + k++ + '$1'); if (!arquivos.some(a => a.nome === n)) arquivos.unshift({ nome: n, texto }); await S.guardar('arquivos', arquivos).catch(() => { }); mostrarArquivos(); A.aoMudarFontes?.(); }
/* 🟩 mostra os arquivos, com botão de baixar */
function mostrarArquivos() {
  if (!listaArq) return; listaArq.replaceChildren(...(arquivos.length ? arquivos.map(a => el('div', { className: 'item' }, [el('b', { textContent: a.nome }), ...(/^obj_.*json$/.test(a.nome) ? [botao('Usar', async () => { const r = await fazer({ acao: 'criar_objeto', ...JSON.parse(a.texto) }); S.recado(r.ok ? 'O objeto está na impressora.' : r.erro); })] : []), botao('Baixar', () => { if (M.noVR) return S.recado('Para baixar, saia do VR.'); const u = URL.createObjectURL(new Blob([a.texto], { type: 'text/plain' })); el('a', { href: u, download: a.nome }).click(); setTimeout(() => URL.revokeObjectURL(u), 3000); })])) : [el('p', { textContent: 'O que o ajudante escrever aparece aqui, para você baixar.' })]));
}

/* ============ 9. O ROBÔ ============ */
/* 🟩 desenha o corpo do robô */
function desenharCorpo(b) {
  b.mat(0xe9e6d8, .35, .1).ball([0, 0, 0], .13, 28); b.mat(0xf2b90f, .4, .2).lathe([0, -.018, 0], Y, [[0, .133], [.036, .133]], 32); b.mat(0x15181b, .15).at([0, .018, .062], giroDe([-8, 0, 0]), b => b.box(0, 0, .03, .165, .1, .08, .03));
  for (const s of [-1, 1]) { b.mat(0x3a3d40, .45, .9, T.metal).cyl([s * .12, 0, 0], [s * .158, 0, 0], .03, .026, 16); b.mat(0x3a3d40, .5, .6).tube([[s * .15, -.02, 0], [s * .18, -.07, .02], [s * .165, -.115, .055]], .009, 8); b.mat(0xf2b90f, .45).ball([s * .163, -.125, .062], .02, 12); }
  b.mat(0x3a3d40, .45, .9, T.metal).cyl([0, .125, 0], [0, .178, 0], .012, .008, 10); b.mat(0x3a3d40, .5, .5).lathe([0, -.165, 0], Y, [[0, .03], [.045, .055]], 20);
}
/* 🟥 cria as peças do robô uma vez */
function criarRobo() {
  mCorpo = M.mesh(desenharCorpo); mHelice = M.mesh(b => { b.mat(0xf2b90f, .4, .2); for (const s of [-1, 1]) b.at([s * .05, 0, 0], giroDe([s * 14, 0, 0]), b => b.box(0, 0, 0, .1, .004, .024, .0015)); b.mat(0x3a3d40, .4, .9).ball([0, 0, 0], .012, 10); });
  mOlhos = M.mesh(b => { b.mat(0x6fe3ff, .4, 0, 0, .9); for (const s of [-1, 1]) b.cyl([s * .036, 0, 0], [s * .036, 0, .004], .017, .017, 18); });
}
/* 🟩 o robô voa perto de você e vem junto quando você se afasta */
function moverRobo(dt) {
  tempo += dt; const o = S.olho, f = S.frente, L = LUGARES[M.ondeEstou], novo = lugarRobo !== M.ondeEstou, d = hypot(robo[0] - o[0], robo[2] - o[2]);
  if (novo || d > 2.8 || d < .55 || !alvoRobo) { const emPe = !M.noVR && innerWidth < innerHeight, a = Math.atan2(f[0], f[2]) - (emPe ? .27 : .5), r = emPe ? 1.9 : 1.45; alvoRobo = [clamp(o[0] + sin(a) * r, L.min[0] + .35, L.max[0] - .35), clamp(o[1] + .02, 1.1, 1.75), clamp(o[2] + cos(a) * r, L.min[2] + .35, L.max[2] - .35)]; if (novo) { lugarRobo = M.ondeEstou; robo = [...alvoRobo]; } }
  const k = 1 - Math.exp(-dt * 2.2); robo = robo.map((v, i) => v + (alvoRobo[i] - v) * k); const q = Math.atan2(o[0] - robo[0], o[2] - robo[2]); let g = q - angRobo; g = Math.atan2(sin(g), cos(g)); angRobo += g * (1 - Math.exp(-dt * 4));
}
/* 🟥 lista do que o motor desenha: corpo, hélice e olhos */
function pecas() {
  if (!mCorpo) return []; const b = mm(trs(add(robo, [0, sin(tempo * 1.8) * .025, 0])), trs([0, 0, 0], qMul(qAxis(Y, angRobo), qAxis(Z, sin(tempo * 1.1) * .05)))), pisca = tempo % 4.3 < .12 ? .12 : falando ? .7 + .3 * sin(tempo * 18) : 1;
  return [[mCorpo, b, 'ars_robo'], [mHelice, mm(b, trs([0, .18, 0], qAxis(Y, tempo * (pensando ? 30 : 14))))], [mOlhos, mm(b, trs([0, .026, .1325], giroDe([-8, 0, 0]), [1, pisca, 1])), 'olhos', pensando ? .5 + .5 * sin(tempo * 8) : 0]];
}

/* ============ 10. LIGAR NO JOGO ============ */
/* 🟨 prepara tudo quando o jogo abre */
function criar() {
  document.head.append(el('style', { textContent: `
#arsTela .ajuChat{flex:1;min-height:120px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding-right:10px}
#arsTela .ajuChat .eu{align-self:flex-end;max-width:88%;padding:9px 12px;border-radius:10px 10px 2px 10px;background:#3d4432;white-space:pre-wrap}
#arsTela .ajuChat .ia{display:flex;flex-direction:column;gap:7px}#arsTela .ajuChat .aviso{color:#ffb4a2}
#arsTela .ajuChat .feito{color:#b9b8ab;padding-left:10px;border-left:3px solid #f5c518}
#arsTela pre{margin:0;padding:10px;max-height:260px;overflow:auto;border-radius:4px;background:#0c0e08;font:14px/1.4 monospace;white-space:pre-wrap;overflow-wrap:anywhere}
#arsTela .ajuLista{display:flex;flex-direction:column;gap:8px}#arsTela .ajuMod{display:flex;flex-direction:column;gap:6px;max-height:240px;overflow-y:auto;padding-right:10px}#arsTela .ajuMod button{flex:none;text-align:left}` }));
  criarRobo(); S.pagina({ id: 'chat', nome: 'Ajudante', ordem: 1, montar: montarChat, aoAbrir: desenharChat }); S.pagina({ id: 'ajustes', nome: 'Ajustes', ordem: 3, montar: montarAjustes });
  /* as receitas ficam em um arquivo de texto, que você pode mudar */
  fetch(RECEITAS, { cache: 'no-cache' }).then(r => r.ok ? r.text() : Promise.reject(Error('HTTP ' + r.status))).then(t => { receitas = t; }).catch(e => { console.warn('Receitas:', e); receitas = 'Você é o ajudante do jogo Arsenal de ferramentas. Fale em português simples. O arquivo de receitas não abriu: avise a pessoa e não use ações.'; });
  Promise.all([S.ler('conexoes'), S.ler('conversa', []), S.ler('arquivos', [])]).then(([c, v, a]) => { if (c) { conexoes = (c.conexoes || []).filter(x => IAS[x.prov]); ativa = clamp(c.ativa || 0, 0, max(0, conexoes.length - 1)); } conversa = v; arquivos = a; mostrarConexoes(); mostrarArquivos(); desenharChat(); });
}
/* 🟥 caixa em volta do robô, para apontar nele */
const fixos = () => M.aparelho || M.noVR ? [['ars_robo', sub(robo, [.17, .18, .17]), add(robo, [.17, .2, .17])]] : [];
let ultimo = 0;
/* 🟨 tocar no robô abre ou fecha a telinha */
function usar(n) { if (n !== 'ars_robo' || performance.now() - ultimo < 350) return; ultimo = performance.now(); if (S.aberta) S.fechar(); else S.abrir('chat'); }
A.ajudante = { IAS, NAO_TEXTO, perguntar, pedir, cabeca, troca: true, get conexoes() { return conexoes; }, get ativa() { return ativa; }, get falar() { return falar; }, set falar(v) { falar = !!v; S.guardar('falar', falar); if (!falar) window.speechSynthesis?.cancel(); }, get arquivos() { return arquivos; }, guardarArquivos: l => { arquivos = l; mostrarArquivos(); return S.guardar('arquivos', l); }, escrever: t => { campoEl.value = t; campoEl.focus(); S.mudou(); }, limparConversa: () => { if (pensando) return; conversa = []; salvarConversa(); desenharChat(); },
  enviar, fazer, separar, montarReceita, paraIA, dizer, acoes: Object.keys(ACOES), conectar: (c, a = 0) => { conexoes = c; ativa = a; mostrarConexoes(); desenharChat(); }, estado: () => ({ conversa, conexoes: conexoes.length, pensando: !!pensando, receitas: receitas.length, arquivos, robo }) };
/* durante uma luta o robô some, para não tapar a mira */
A.ligarMod({ nome: 'Ajudante', criar, quadro: moverRobo, pecas: () => A.emLuta ? [] : pecas(), fixos: () => A.emLuta ? [] : fixos(), usar });
})();
