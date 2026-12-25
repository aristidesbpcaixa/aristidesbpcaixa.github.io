# Vr-games

Jogos WebXR para o Meta Quest 3, na pasta `VR/` do repositório `aristidesbpcaixa.github.io` (GitHub Pages, branch `main`). Responder em português.

## Arquivos
- `index.html`: só os links dos jogos. O nome é fixo. Ao criar um jogo ou uma versão, atualizar os links aqui e no `index.html` da raiz do repositório.
- `sala_de_magia_v*.html`: página da Sala de Magia; carrega os `mod_*.js`.
- `sala_de_magia.html`: endereço fixo, leva à versão mais nova (trocar os dois endereços dentro dele a cada versão). `404.html`, na raiz, manda para ele os favoritos de versões antigas.
- `mod_*.js`: módulos independentes da Sala de Magia. O `mod_09_inicio.js` é sempre o último a carregar.
- `mod_04_professora.js` (personagem), `mod_05_quadro.js` (giz), `mod_06_ia.js` (microfone e voz do aparelho para frases curtas), `mod_07_aula.js` (primeira aula, personagem da IA e ligação da professora com o chat).
- A conversa com a IA é o chat do `mod_03_agente.js` (troca automática de modelo, leitura longa). O `mod_07_aula.js` só observa: `lerTrecho` acompanha cada trecho que o chat manda para `speechSynthesis`, e `olharChat` vê quando ele envia e termina. Não criar outra chamada de IA à parte.
- `mod_10_banco.js`: banco próprio do jogo (IndexedDB `salamagia`, cifrado com a senha do jogo) e as funções globais de que o `mod_03_agente.js` precisa. Troca todo nome `erp_abp…` por `salamagia…`, para o jogo nunca encostar nos dados do Caixa. Carregar antes do `mod_03_agente.js`.
- `mod_14_voz.js` + `voz/`: a voz. O navegador do Quest não tem `speechSynthesis`; este módulo põe um no lugar, com o mesmo uso: voz do aparelho quando existe em português, senão o eSpeak-NG da pasta `voz/` (GPL-3.0, só português, num Worker). Voz, ritmo e volume no BLOCO 1. No BLOCO 3B fica a voz natural (Gemini TTS, com a chave do usuário), escolhida na Config; sem cota, o trecho sai na voz rápida. Carregar antes do `mod_03_agente.js` e do `mod_07_aula.js`.
- `mod_03_agente.js`: veio do Caixa, mas desde 24/12/2026 é uma versão própria do jogo, que pode ser mudada (o do Caixa, em `caixa/`, não). Saíram o atendente do catálogo, os dados da loja e a extração de cadastros. Não perder: chat, troca automática de modelo, ranking, Fontes e Skills, anexos, leitura longa e backup no Supabase. A resposta da IA passa por `iaSemPensamento` e `iaSoResposta` (marca `<resposta>`), para rascunhos do modelo não irem para o quadro. São as telas Config, Chat e Fontes; ele mesmo põe os três botões na barra `#tela-barra`. `sandbox_ia.html` é usada pelo teste de ranking dele.
- `mod_11_tela.js` + `tela.css`: a telinha flutuante, com a navegação do index do Caixa (barra embaixo e menu ☰). Fora do VR é HTML comum (`#tela`); no VR o mesmo HTML é desenhado num quadro 3D e os toques voltam para ele. Tela nova: acrescentar em `#tela`, sem desenhar nada à mão. A alça dourada embaixo e a moldura arrastam a telinha (`agarrar`, `arrastar`, `largar`); depois de movida ela para de seguir a cabeça e o lugar fica no `localStorage` (`salamagia_telinha`). "Telinha no lugar de sempre", no menu ☰, desfaz.
- `mod_12_xadrez_regras.js`: regras do xadrez e o raciocínio da professora; roda na página e como Worker. Ao mexer, conferir as contagens de lances (perft).
- `mod_13_xadrez_mesa.js`: mesa de xadrez no centro da sala, peças, pegar e soltar, partida guardada no registro 12 do banco do jogo. A professora vai até a mesa (`JM.prof.naMesa`) e volta ao quadro para escrever.
- `mod_15_cinema.js`: menu ☰ > Cinema. O controle (`#cine-controles`: anterior, voltar, tocar, avançar, próximo, volume, parar) é uma barra fixa, visível em qualquer tela enquanto o cinema está aberto. Tela 16:9 na frente do quadro (material `T.cinema`, sem luz da sala; `JM.ajustes.penumbra` baixa as velas). Passa vídeo, música e imagem de arquivos, das Fontes (banco `salamagia_cinema`, cifrado em pedaços de 8 MB), de links diretos e da busca (Internet Archive e Wikimedia Commons, que liberam CORS). Site ou iframe NÃO aparece dentro do VR (limite do WebXR): fora do VR abre em `#cine-site`; Netflix e parecidos, em outra aba.
- Personagem da IA (`mod_07_aula.js`): `papel` é professora, normal ou outro (registro 13). Muda na Config ou na conversa (`pedidoDePapel` e a marca `<papel>` que a IA devolve). `semNarrar` tira narrações como *sorri* que escaparem.
- Conversa enviada à IA (`iaRecortarConversa`, mod_03): as 12 últimas mensagens sempre, até 40 enquanto couberem; das outras vai um resumo das perguntas. Avisos de erro nunca vão. A troca automática cobre a falha, mas não muda o modelo escolhido.
- Backup (`BackupLocal`, mod_10): Fontes, configurações, personagem, xadrez e texto da conversa. Sem chaves de IA, vídeos, fotos e áudios.
- Falhas: gancho com erro descansa e volta (`preparaQuadro`); se a placa de vídeo cair (`webglcontextlost`, mod_01), o jogo avisa em `#queda`, sai do VR e recarrega.
- Na telinha, só mexer no HTML quando o valor mudar: cada mexida redesenha tudo no VR.
- Entrada no VR (`mod_03_cena.js`, BLOCO 6): o botão só liga depois de marcar a caixa do microfone (`#liberar`), porque dentro do VR o navegador não mostra pedidos de permissão. Se já estava permitido, a caixa vem marcada.
- `mod_08_maos.js`: mãos e locomoção no VR (mesma mecânica do Arsenal). Apertar e soltar na telinha também saem daqui. Menu: palma esquerda para o rosto e pinça com o indicador (`atalhoMenu`) chama `JM.tela.alternar`, que abre a telinha logo acima da mão (`naMao`); com as mãos, a telinha escondida some de vez. Atalho do microfone: polegar na ponta do dedo médio da mão esquerda (`atalhoMic`, ajuste fino em `G`) chama `JM.aula.atalho`, com a telinha aberta ou escondida. Móvel novo no meio da sala: acrescentar em `JM.obstaculos`.
- `arsenal_v*.html`: Arsenal de ferramentas, um arquivo único por versão.

## Regras
- Sala de Magia: chão todo plano, e nenhum móvel encostando em plantas.
- Nome de versão: `nome_vDDMMAAHHMM.tipo` (horário de Belém). Ex.: `arsenal_v2312262143.html`.
- Sala de Magia: janelas sempre com cortinas fechadas, sem ambiente externo.
- Ao mudar um módulo, atualizar o `?v=` dele na página do jogo, para o Quest não abrir a versão antiga.
- O repositório é público: nunca colocar chaves de IA ou senhas nos arquivos.
