# Caixa de Jogos

Ambientes isolados em three.js (WebGL + WebXR) para celular, PC (terceira pessoa) e Meta Quest 3 (primeira pessoa, com as mãos). Projeto separado do `kit/` e da `VR/`: nasceu de uma cópia do motor do Kit em 29/12/2026 e não usa nenhum arquivo deles. Responder em português, com palavras simples.

## Ideia do dono (29/12/2026, 09:09)
- Acabou a ideia de cidade ou parque aberto: ficou pesado. **Um ambiente de cada vez.** Não trazer de volta.
- A pessoa começa em casa, a base dela. **A porta abre o mapa** (29/12/2026, 10:30; antes ele ficava na parede): escolhe o lugar e é levada para lá; só então o lugar carrega.
- Todo ambiente tem uma porta (sala) ou um portão (a céu aberto), que abre o mesmo mapa.
- A casa é a base e tem de parecer uma casa de verdade: quarto, banheiro completo, mini cozinha, sala.
- Cada jogo com o seu arquivo e as suas regras. Mexer em um não pode quebrar os outros. Montar um de cada vez.

## Pastas
- `nucleo/`: o motor. `Viagem.js` troca o ambiente inteiro (escurece, limpa a memória, monta, clareia); `Porta.js` é a porta ou o portão de cada lugar, que abre o mapa (`Jogo.mapa`); `destinos.js` é a lista de lugares; `Ambiente.js` é a classe mãe dos lugares (sala, cerca, piso, lampiões); `Ajustes.js` guarda atalhos e ajustes.
- `ambientes/<id>/`: um lugar por pasta, com `ambiente.js` (cenário, chegada, porta, limite, jogos) e os arquivos do jogo dele. `xadrez/` e `dama/` ficam no ambiente `tabuleiros/`.
- `pecas/`: o que mais de um jogo usa (combate, tabuleiro).
- `ferramentas/versao.py`: fecha a versão (página, importmap, `index.html` daqui e link na raiz). A página sai de `ferramentas/pagina.html`; não editar a página pronta.

## Abrir um lugar novo
1. Pasta em `ambientes/`, com o jogo (herda de `Partida`, `Mesa` ou `Bloco`; ver as portas em `nucleo/Bloco.js`) e o `ambiente.js`.
2. Uma linha em `nucleo/destinos.js` (no fim da lista: a ordem é o número do lugar que os amigos recebem).
3. `python3 ferramentas/versao.py`.
4. Testar em `?lugar=id`, que começa direto lá.
- O que o jogo guarda fica em `localStorage.caixadejogos_j_<id>`. Se o lugar não abre, a pessoa volta para casa; se só o jogo falha, o lugar abre sem ele.

## Regras
- REGRA DO DONO: andar com as mãos é sempre mão fechada e polegar na lateral do indicador (toque = mira, outro toque = ir, lados = virar, frente ou trás = passo). Dedão + médio ou anelar só servem de atalho, com a palma para o rosto. O pega-pega (braços) será a exceção, só dentro dele.
- MENU FIXO (regra do dono, 29/12/2026): celular e PC têm a mesma barra de ícones no alto à direita: Mapa, Amigos, Tela e Aparelho (abre a escolha Celular, PC ou VR); em jogo, Sair e Opções; em sala, Voz. Mudou em um, mudou no outro. Não há botão Menu; "Como jogar" fica no fim do Mapa.
- Menu nos óculos: só na mão esquerda, palma para o rosto e pinça com o indicador, ou o botão ☰ do controle esquerdo (`Maos.botaoMenu`). B não abre; Y só se o navegador não informar o ☰.
- Menu no VR: abre a 1 metro, preso ao cenário, e a pessoa move. Raio de escolher = o do próprio Quest (`h.mira`).
- A porta tem de aparecer para quem chega: até uns 58 graus para o lado.
- Peso: sala fechada (`static fechado = true`) não desenha céu, grama nem árvore; preferir quando couber. No Quest o verniz dos materiais é desligado e a sombra é refeita quadro sim, quadro não. Conferir que a memória não cresce depois de várias viagens (`renderizador.info.memory`). O Menu mostra os quadros por segundo.
- A céu aberto: dia de 10 minutos e noite de 5, pela hora do mundo, igual em todos os aparelhos.
- Amigos: cada um pode estar num lugar diferente; só aparece quem está no mesmo, e o mapa mostra onde está cada um.
- Cinema (pedido do dono, 29/12/2026): com amigos vale o jeito da Sala de Magia, em que UM aparelho abre o filme e transmite aos outros (`ambientes/cinema/juntos.js`). Não voltar ao jeito de cada um abrir o seu e acertar o ponto: travava. `Rede.cine(stream, altura, quem)`: a altura é a do vídeo de verdade, senão ele vai sem reduzir; só recebe quem está no cinema. Um passa por vez, com preferência do dono da sala; "Só para mim" desliga. Ao sair do cinema o filme pausa e na volta continua (`SESSAO`). `guardados.js`: arquivos guardados no aparelho, para escolher dentro do VR.
- Todo jogo funciona no celular, no PC e no VR. Conferir o celular em 390x760 e 640x300.
- Repositório público: nenhuma chave ou senha. Só modelos CC0 ou MIT, listados em `lib/LICENCAS.txt`. Nada com nome ou cara de jogo ou filme de outros.

## Falta
Os lugares de `EM_BREVE`. A invasão zumbi com o estande tem o código em `kit/blocos/`; precisa ficar presa dentro do ambiente dela.
