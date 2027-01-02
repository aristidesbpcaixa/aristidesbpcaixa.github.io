/*
==============================================
📘 MOD: DOCUMENTAÇÃO E PLANO
==============================================

🎯 PARA QUE SERVE
Guarda a documentação do Arsenal: como ele foi
feito, o plano e o passo a passo para continuar
com qualquer IA. Põe na telinha a página
Documentação, com botão de baixar, e ensina
tudo isso para a IA do jogo.

🕹️ COMO USAR
1. Abra a telinha e toque em 📘 Documentação.
2. Toque em Baixar, ou copie o pedido de uma
   etapa e cole na IA.

✏️ COMO ATUALIZAR
Terminou uma etapa? Troque [ ] por [x] no texto
DOC e mude a linha ONDE PARAMOS. Não use crase
nem cifrão com chave dentro dos textos.

==============================================
🗺️ MAPA DAS FUNÇÕES
==============================================

🟩 pode mudar   🟨 cuidado   🟥 base

🟩 1. pedidoDa
const pedidoDa =
   [Serve para]: monta o pedido de uma etapa,
   pronto para colar em outra IA

🟨 2. copiar
async function copiar
   [Serve para]: copia um texto

🟨 3. baixarDoc
function baixarDoc
   [Serve para]: baixa a documentação

🟩 4. montar
function montar
   [Serve para]: desenha a página na telinha

🟥 5. ensinar
function ensinar
   [Serve para]: junta a documentação ao que a
   IA do jogo já sabe

🟩 6. porBotoes
function porBotoes
   [Serve para]: põe o botão no Início e no
   menu ☰

==============================================
São 6 funções explicadas.
==============================================
*/
(() => {
'use strict';
const A = window.ARSENAL, S = A?.tela; if (!S || !window.PAINEL) return;
const M = A.motor, { el, botao } = S, gid = i => document.getElementById(i);

/* ============ 1. TEXTOS ============ */
/* 🟩 vai em toda pergunta: por isso é curto */
const RESUMO = `

# SOBRE ESTE JOGO
O Arsenal é a versão 2 da Sala de Magia. Novidade: a impressora 3D traz objetos do mundo real para dentro do jogo. O plano tem 8 etapas: 1 telinha, 2 Flora androide, 3 imprimir para jogar, 4 outros jogos, 5 luta, 6 arenas, 7 corpos novos, 8 multiplayer. Nenhuma das 8 está completa: não diga que já existem. Já dá para jogar a Arena dos goblins, com vida e pistolas a laser: telinha > Arena dos goblins > Imprimir. A Flora androide, professora, vai entrar no lugar do robô na etapa 2. Se a pessoa quiser a documentação em arquivo, mande abrir a página Documentação na telinha.`;
/* 🟥 só quando a pergunta fala destes assuntos é que a documentação inteira vai junto */
const ASSUNTO = /document|plano|planej|etapa|estrutur|arquitet|c[oó]digo|program|\bmods?\b|m[oó]dul|github|public|vers[aã]o|continu|motor|arquivo|fun[cç][aã]o|como .{0,30}(feito|funciona|criad)|pr[oó]xim|falta|sala de magia|multiplayer|galp[aã]o|flora|arena|esqueleto/i;

/* 🟩 as 8 etapas: nome, o que fazer, arquivos de referência da pasta VR, como saber que deu certo */
const ETAPAS = [
  ['Telinha, único menu', 'A tela inicial (Celular, PC, VR) fica como está: o autor gosta dela. Nela, pôr caixinhas já marcadas de microfone, câmera e sensores de movimento. Ao escolher como jogar, pedir ao aparelho só o que estiver marcado; se a pessoa negar, o jogo abre mesmo assim. Passar o painel da impressora (impPainel) para dentro da telinha. Tirar o baú: os modelos salvos viram uma lista na telinha, com Imprimir e Apagar, sem perder o que já foi guardado.', 'arsenal/mod_painel.js, arsenal/mod_impressora3d.js, arsenal/mod_drive.js e a seção do menu no arsenal_v*.html', 'Dentro do jogo não existe nenhum menu fora da telinha, e os modelos antigos continuam na lista.'],
  ['Flora androide', 'Trocar o robô Ajudante pela Flora, com visual de androide. Ela faz tudo o que o robô fazia (montar objetos, imprimir, explicar código, escrever mods) e também é a professora. Pôr o quadro verde no galpão e trazer as aulas.', 'VR/mod_04_professora.js, VR/mod_05_quadro.js, VR/mod_07_aula.js, arsenal/mod_ajudante.js, arsenal/mod_papel.js, arsenal/receitas_ajudante.md', 'Tocar na Flora abre a telinha no chat, e ela escreve no quadro.'],
  ['Imprimir para jogar', 'Aumentar o galpão. Criar a página Jogos na telinha. Ao escolher um jogo, a impressora imprime, o jogo fica montado, a pessoa joga e pode Descartar. Só um jogo impresso por vez. Começar com xadrez e dama.', 'VR/mod_12_xadrez_regras.js, VR/mod_13_xadrez_mesa.js, VR/mod_30_dama_regras.js, VR/mod_31_dama_mesa.js', 'Imprimir o xadrez, jogar contra a Flora, descartar e imprimir a dama no mesmo lugar.'],
  ['Outros jogos', 'Trazer, um por um, sinuca, boliche, basquete, Ritmo, cinema e espelho. Cada um é um mod e é impresso.', 'VR/mod_32_sinuca.js, VR/mod_29_boliche.js, VR/mod_33_basquete.js, VR/mod_39_ritmo.js, VR/mod_15_cinema.js, VR/mod_40_espelho.js', 'Cada jogo imprime, funciona no celular e no VR, e some ao descartar.'],
  ['Luta', 'Trazer armas, inventário, forja, poções, duelo desenhado no ar e batalha com a Flora. Os feitiços viram tecnologia, com os mesmos gestos e efeitos. Em vez de invocar, a Flora imprime ajudantes: as armaduras primeiro, depois qualquer bicho salvo na lista de modelos.', 'VR/mod_35_armas.js, VR/mod_36_batalha.js, VR/mod_46_oficinas.js, VR/mod_19_arena.js', 'Vencer a Flora com um ajudante impresso lutando ao lado dela.'],
  ['Arenas', 'Goblins, lobos, esqueletos, golem gigante, cavalo, corrida e coleta. Não há área externa: cada arena é impressa no galpão, em versão menor, só na hora de jogar.', 'VR/mod_44_acampamentos.js, VR/mod_43_cavalo.js, VR/mod_45_corrida.js, VR/mod_42_coleta.js', 'Escolher Golem gigante imprime só a arena dele.'],
  ['Corpos novos', 'Ferramenta para pôr esqueleto e movimentos num modelo escaneado e usá-lo como corpo da Flora, do cavalo, dos monstros e dos personagens. Sem esqueleto, o modelo só avança, gira e pula.', 'arsenal/mod_impressora3d.js (função lerArquivo) e a pasta modelagem_3d', 'Um modelo escaneado anda com as pernas se mexendo.'],
  ['Multiplayer', 'Sala com chave, até 4 pessoas, voz, ver os amigos e jogar juntos, no Quest e no celular. O modelo impresso por um precisa ser enviado para os outros.', 'VR/mod_20_rede.js e VR/mod_21_amigos.js', 'Dois aparelhos na mesma sala se veem, conversam e jogam xadrez.']
];
/* 🟩 as regras que toda IA precisa seguir */
const REGRAS = `1. Diga o que você entendeu e espere o meu "sim" antes de alterar qualquer coisa.
2. Faça só o que foi pedido. Achou outro problema? Avise e pergunte.
3. Não invente função ou arquivo. Se precisar ver um arquivo, peça para eu colar.
4. Coisa nova é um mod novo: mod_nome.js, um arquivo completo, na pasta arsenal.
5. Só HTML, CSS e JavaScript puros. Nada de framework, three.js ou instalação.
6. Escreva em português simples, com o mapa das funções no topo do arquivo.
7. Me entregue o arquivo inteiro, pronto para colar, nunca pedaços soltos.
8. Nunca escreva chaves, senhas ou nomes de pessoas no código: o repositório é público.
9. Nada de luz piscando, neon ou brilho forte: há pessoas sensíveis à luz.
10. Não altere a pasta VR (Sala de Magia). Ela é só para consultar.
11. Diga o que você testou e o que não testou.`;

/* 🟩 a documentação. Os pedidos das etapas entram sozinhos no fim */
const DOC = `# Arsenal de ferramentas: documentação e plano

## 1. Onde paramos
ONDE PARAMOS: documentação pronta. A próxima é a ETAPA 1 (telinha). Da ETAPA 6 já existe a Arena dos goblins (mod_arena_goblins.js), que serve de modelo para os outros jogos: imprimir, jogar e descartar. O resto das 8 etapas ainda não foi feito.

Já funciona hoje: sala de ferramentas, galpão, impressora 3D, telinha com senha, chat com IA, Fontes, voz, opções, backup, Google Drive, leitura do GitHub e o robô Ajudante.

## 2. O que é o jogo
- Um jogo 3D para celular, PC e Quest (WebXR), aberto pelo navegador.
- É a versão 2 da Sala de Magia: terá tudo o que ela tem, mais bonito.
- Novidade: imprimir dentro do jogo objetos do mundo real, feitos em aplicativo ou escaneados.
- Objetivo: uma criança aprender a criar jogos jogando, usando só um celular e a ajuda da IA.

## 3. Decisões do autor
- A tela inicial (Celular, PC, VR) fica.
- Dentro do jogo, a telinha é o único menu.
- O baú sai. Tudo o que foi salvo fica numa lista na telinha.
- A Flora é uma androide, não uma maga. Ela entra no lugar do robô.
- Ela não invoca: imprime ajudantes, usando qualquer modelo salvo.
- Feitiços viram tecnologia, com os mesmos gestos e efeitos.
- Não há área externa. Tudo cabe no galpão, que pode crescer.
- Tudo é impresso só na hora de jogar, um jogo por vez, e pode ser descartado.
- Se um texto antigo do código disser o contrário (por exemplo, para não citar outros jogos), valem estas decisões.

## 4. Como o jogo foi feito
Endereço do código: github.com/aristidesbpcaixa/aristidesbpcaixa.github.io
- Pasta arsenal: este jogo.
- Pasta VR: a Sala de Magia, só para consultar.
- index.html da raiz: página com os links dos jogos.

O arquivo arsenal_v(data e hora).html tem o motor 3D, feito em WebGL 2 puro, e as duas salas. No fim dele há uma linha para cada mod. A ordem das linhas importa.

Os mods:
- mod_impressora3d.js: a máquina, os modelos guardados e a leitura de arquivos 3D
- mod_painel.js e painel.css: a telinha
- mod_cofre.js: senha, dados cifrados e backup
- mod_voz.js e pasta voz: leitura em voz alta
- mod_opcoes.js: opções do jogo
- mod_03_agente.js: Config, Chat e Fontes
- mod_papel.js: quem a IA é e o que ela faz
- mod_projetos.js: Meus projetos
- mod_drive.js: modelos do Google Drive
- mod_ajudante.js: o robô e as ações dele
- mod_doc_planer.js: esta documentação
- mod_movimento.js: pular e correr
- mod_arena_goblins.js: o primeiro jogo impresso, com vida, ondas, pistolas a laser, escolha dos goblins e robôs aliados que obedecem ordens
- O galpão tem 30 x 56 m: o painel e o rolo ficam colados na parede da porta, a máquina anda em trilhos nas paredes e o piso todo é campo de impressão. Peças menores saem no quadrado do centro (x 0, z 21). Um jogo pode ocupar de z -5 a 48
- receitas_ajudante.md: texto que ensina a IA
- mod_telinha.js e mod_menu.js: telinha antiga. Não apague: as versões antigas usam.

## 5. Como criar um mod
Modelo mínimo:

    (() => {
    'use strict';
    const A = window.ARSENAL, M = A.motor, S = A.tela;
    S.pagina({ id: 'teste', nome: 'Teste', montar(caixa) { caixa.append(S.el('p', { textContent: 'Oi!' })); }, aoAbrir() { } });
    A.ligarMod({ nome: 'Teste', criar() { }, quadro(dt) { } });
    })();

- ligarMod aceita: textos, criar, quadro, pecas, fixos, usar, mao, bau, desvia e desenho. Para aprender cada um, leia mod_impressora3d.js.
- A.motor tem as contas e as formas: mesh, novo, obs, LUGARES, som, dica, ondeEstou, aparelho, noVR e outras.
- A.tela tem: pagina, abrir, fechar, recado, guardar, ler, el e botao.
- Se um mod der erro, o jogo o desliga e continua.

ATENÇÃO: os motores são diferentes. Na Sala de Magia tudo passa por window.JM. No Arsenal, por window.ARSENAL. Um arquivo da pasta VR não funciona só copiando: as regras do jogo (xadrez, dama) aproveitam quase tudo, mas o desenho e os toques precisam ser adaptados.

## 6. Passo a passo para continuar sem o Claude
1. Abra a telinha, toque em Documentação e baixe este arquivo.
2. Abra uma IA gratuita no navegador. Sugestão: Google AI Studio (aistudio.google.com) ou o aplicativo Gemini. Escolha o modelo gratuito mais forte da lista. Os limites mudam: confira na hora.
3. Comece uma conversa nova para cada etapa.
4. Anexe este arquivo.
5. Na página Documentação, toque em Copiar no pedido da etapa e cole na conversa.
6. A IA vai dizer o que entendeu e pedir arquivos. Abra cada um no GitHub, toque em Copiar e cole, ou baixe e anexe.
7. Leia o que ela entendeu. Só então responda "sim".
8. Peça uma parte pequena por vez. Exemplo: na etapa 1, primeiro só as caixinhas de permissão.
9. Receba o arquivo inteiro e publique (parte 7).
10. Teste. Deu erro? Conte o que aconteceu, mande um print e peça a correção.
11. Funcionou? Peça para ela atualizar o texto DOC do mod_doc_planer.js, com [x] na etapa pronta.

Você também pode usar o chat do próprio jogo: ligue uma chave gratuita na Config e pergunte à Flora sobre o plano ou o código.

Não mande o mod_03_agente.js inteiro para a IA: é muito grande e gasta o limite gratuito.

## 7. Como publicar pelo celular
Arquivo novo:
1. Abra o repositório no navegador e entre na pasta arsenal.
2. Toque em Add file e em Create new file. Se não aparecer, ative "Site para computador" no navegador.
3. Escreva o nome, como mod_jogos.js, e cole o código.
4. Toque em Commit changes.

Ligar o mod no jogo:
1. Abra o arsenal_v mais novo e copie tudo.
2. Crie um arquivo novo com a data e a hora de agora: arsenal_vDDMMAAHHMM.html. Exemplo: arsenal_v0201270930.html é 02/01/27, às 09:30.
3. Cole e, no fim, acrescente a linha do mod:

    <script src="mod_jogos.js?v=0201270930"></script>

4. No index.html da raiz, troque o endereço e a data do Arsenal.
5. Espere uns 2 minutos e abra pelo index.

Mudou um mod que já existia? Troque o número depois de ?v= na linha dele. Sem isso, o aparelho continua usando o antigo.

## 8. Se algo quebrar
- Abra a versão anterior: os arquivos antigos do jogo continuam na pasta. Mas os mods são os mesmos para todas as versões: se o erro está num mod, volte o mod.
- Para voltar um arquivo: no GitHub, abra o arquivo, toque em History, escolha a data, copie o código antigo e cole de novo.
- Antes de cada etapa, faça o backup na telinha.
- Nunca publique chave de IA nem senha.

## 9. Regras para a IA
${REGRAS}

## 10. As 8 etapas
Faça na ordem. Uma etapa de cada vez.

${ETAPAS.map((e, i) => '### [ ] Etapa ' + (i + 1) + ': ' + e[0] + '\n- O que fazer: ' + e[1] + '\n- Arquivos para consultar: ' + e[2] + '\n- Deu certo quando: ' + e[3]).join('\n\n')}
`;

/* ============ 2. COPIAR E BAIXAR ============ */
/* 🟩 monta o pedido de uma etapa, pronto para colar em outra IA */
const pedidoDa = i => { const e = ETAPAS[i]; return 'Você vai me ajudar a continuar o jogo Arsenal de ferramentas. Leia a documentação que anexei.\n\nQuero fazer só a ETAPA ' + (i + 1) + ': ' + e[0] + '.\n\nO QUE FAZER\n' + e[1] + '\n\nARQUIVOS PARA CONSULTAR\n' + e[2] + '\nEles estão em github.com/aristidesbpcaixa/aristidesbpcaixa.github.io. Se você não conseguir abrir, peça um de cada vez e eu colo.\n\nDEU CERTO QUANDO\n' + e[3] + '\n\nREGRAS\n' + REGRAS + '\n\nAgora não escreva código. Primeiro diga o que você entendeu, divida a etapa em partes pequenas e diga qual arquivo precisa ver.'; };
/* 🟨 copia um texto */
async function copiar(texto, nome) { try { await navigator.clipboard.writeText(texto); S.recado(nome + ': copiado. Agora cole na IA.'); } catch { S.recado('O navegador não deixou copiar. Use o botão Baixar.'); } }
/* 🟨 baixa a documentação, com a data e a hora no nome */
function baixarDoc() {
  if (M.noVR) return S.recado('Para baixar o arquivo, saia do VR.');
  const pedidos = '\n## 11. Pedidos prontos para colar na IA\n\n' + ETAPAS.map((e, i) => '### Pedido da etapa ' + (i + 1) + '\n\n' + pedidoDa(i)).join('\n\n'), n = nomeVersao('arsenal_documentacao', 'md'); baixar(n, DOC + pedidos); S.recado('Salvo na pasta Download: ' + n);
}

/* ============ 3. PÁGINA NA TELINHA ============ */
/* 🟩 desenha a página */
function montar(cx) {
  const aj = t => el('p', { className: 'aj', textContent: t }), fila = l => el('div', { className: 'fila' }, l);
  cx.append(el('h2', { textContent: 'Documentação do jogo' }), aj('Como o Arsenal foi feito, o plano e o passo a passo para continuar com qualquer IA.'),
    fila([botao('⬇️ Baixar documentação', baixarDoc, 'ok'), botao('📋 Copiar tudo', () => copiar(DOC, 'Documentação'))]),
    el('p', { className: 'rot', textContent: 'Pedidos prontos, um por etapa' }), aj('Anexe a documentação na IA, toque na etapa para copiar o pedido e cole na conversa. Faça na ordem.'),
    ...ETAPAS.map((e, i) => fila([botao('📋 Etapa ' + (i + 1) + ': ' + e[0], () => copiar(pedidoDa(i), 'Etapa ' + (i + 1)))])),
    el('p', { className: 'rot', textContent: 'Ler aqui' }), ...DOC.split(/\n(?=## )/).slice(1).map(p => { const k = p.indexOf('\n'), t = el('div', { className: 'aj', textContent: p.slice(k + 1).trim() }); t.style.whiteSpace = 'pre-wrap'; t.style.overflowWrap = 'anywhere'; return el('details', {}, [el('summary', { textContent: p.slice(3, k) }), t]); }));
  for (const s of cx.querySelectorAll('summary')) s.style.cssText = 'min-height:44px;padding:10px 0;font-weight:700;cursor:pointer';
}

/* ============ 4. ENSINAR A IA DO JOGO ============ */
/* 🟥 o resumo vai sempre; a documentação inteira, só quando o assunto pede, para não gastar o limite gratuito */
function ensinar() {
  const P = PAINEL.papel; if (!P?.persona) return console.warn('Documentação: a IA do jogo não foi encontrada.');
  const antes = P.persona; P.persona = pergunta => antes(pergunta) + RESUMO + (ASSUNTO.test(String(pergunta || '')) ? '\n\n# DOCUMENTAÇÃO DO JOGO (use para responder; não leia inteira em voz alta)\n' + DOC : '');
}

/* ============ 5. LIGAR NO JOGO ============ */
/* 🟩 põe o botão no Início e no menu ☰ */
function porBotoes() {
  const novo = () => { const b = el('button', { type: 'button', textContent: '📘 Documentação' }); b.dataset.aba = 'documentacao'; return b; };
  gid('tela-inicio')?.querySelector('.grade')?.append(novo()); const m = gid('tela-menu')?.querySelector('[data-aba=projetos]'); if (m) m.after(novo());
}
S.pagina({ id: 'documentacao', nome: 'Documentação', ordem: 8, montar });
porBotoes(); ensinar();
A.ligarMod({ nome: 'Documentação' });
})();
