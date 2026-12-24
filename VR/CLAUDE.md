# Vr-games

Jogos WebXR para o Meta Quest 3, na pasta `VR/` do repositório `aristidesbpcaixa.github.io` (GitHub Pages, branch `main`). Responder em português.

## Arquivos
- `index.html`: só os links dos jogos. O nome é fixo. Ao criar um jogo ou uma versão, atualizar os links aqui e no `index.html` da raiz do repositório.
- `sala_de_magia_v*.html`: página da Sala de Magia; carrega os `mod_*.js`.
- `mod_*.js`: módulos independentes da Sala de Magia. O `mod_09_inicio.js` é sempre o último a carregar.
- `mod_04_professora.js` (personagem), `mod_05_quadro.js` (giz), `mod_06_ia.js` (conexão, ouvir e falar), `mod_07_aula.js` (conversa, primeira aula e lousinha do VR).
- O `mod_03_agente.js` do Caixa é o módulo Pro, vendido à parte: nunca copiar para este repositório público. O `mod_06_ia.js` só lê as conexões que o usuário já tem no aparelho.
- `mod_08_maos.js`: mãos e locomoção no VR (mesma mecânica do Arsenal). Móvel novo no meio da sala: acrescentar em `JM.obstaculos`.
- `arsenal_v*.html`: Arsenal de ferramentas, um arquivo único por versão.

## Regras
- Sala de Magia: chão todo plano, e nenhum móvel encostando em plantas.
- Nome de versão: `nome_vDDMMAAHHMM.tipo` (horário de Belém). Ex.: `arsenal_v2312262143.html`.
- Sala de Magia: janelas sempre com cortinas fechadas, sem ambiente externo.
- Ao mudar um módulo, atualizar o `?v=` dele na página do jogo, para o Quest não abrir a versão antiga.
- O repositório é público: nunca colocar chaves de IA ou senhas nos arquivos.
