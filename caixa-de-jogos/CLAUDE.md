# Caixa de Jogos

Parque temático em three.js (WebGL + WebXR) para celular, PC (terceira pessoa) e Meta Quest 3 (primeira pessoa, com as mãos). Projeto separado do `kit/` e da `VR/`: nasceu de uma cópia do motor do Kit em 29/12/2026 e não usa nenhum arquivo deles. Responder em português, com palavras simples.

## Ideia do dono
- Um lugar livre, onde a pessoa faz o que quiser. Nada que trave ou obrigue.
- **Cada jogo no seu espaço, com o seu arquivo e as suas regras.** Mexer em um não pode quebrar os outros.
- As ruas e a praça são de todos. O dia e a noite valem para o parque inteiro.
- A casa é o começo: personagem, atalhos das mãos e ajustes.
- Montar um jogo de cada vez. O mapa aprovado é o `mapa_parque_v2912260814.png`.

## Pastas
- `nucleo/`: o motor. `Lugares.js` carrega cada jogo quando a pessoa chega perto e solta quando ela se afasta; `Ajustes.js` guarda atalhos e ajustes; `Jogo.js` fecha sozinho o jogo que der erro (portão "EM OBRAS").
- `mundo/`: `planta.js` (o mapa em metros: lugares, ruas, árvores), `Parque.js` (cercas, portões, prédios, praça, lampiões), `obra.js` (paredes e teto), `Casa.js`, `cabine/` (espelho do personagem).
- `jogos/`: uma pasta por jogo. `combate/` e `tabuleiro/` são peças que mais de um jogo usa.
- `ferramentas/versao.py`: fecha a versão (página, importmap, `index.html` daqui e link na raiz). A página sai de `ferramentas/pagina.html`; não editar a página pronta.

## Abrir um jogo novo
1. Pasta em `jogos/`, com a classe que herda de `Partida` (ou `Mesa`, ou `Bloco`): ver as portas em `nucleo/Bloco.js`.
2. Pôr `jogos: [j("id", "Classe", x, z, giro)]` no lugar dele em `mundo/planta.js`.
3. Rodar `python3 ferramentas/versao.py`.
4. Testar em `?lugar=id`, que começa no portão dele.
- Um jogo não importa outro jogo nem mexe no parque. O que ele guarda fica em `localStorage.caixadejogos_j_<id>`.
- O enfeite do terreno está em `Parque.js` (`enfeite[id]`); quando o jogo existir, passa para a pasta dele.

## Regras
- REGRA DO DONO: andar com as mãos é sempre mão fechada e polegar na lateral do indicador (toque = mira, outro toque = ir, lados = virar, frente ou trás = passo). Não trazer de volta dedão + médio ou anelar para andar. Eles só servem de atalho, com a palma para o rosto. O pega-pega (braços) será a exceção, só dentro da selva.
- Menu no VR: abre a 1 metro, preso ao cenário, e a pessoa move. Raio de escolher = o do próprio Quest (`h.mira`).
- Dia de 10 minutos e noite de 5, pela hora do mundo: igual em todos os aparelhos sem recado nenhum (`Cenario.hora`).
- Todo jogo funciona no celular, no PC e no VR, sozinho e com amigos. O parque é o mesmo para todos; ao carregar um jogo o aparelho manda "oi" e quem está nele conta como está a partida.
- Conferir o celular em 390x760 e 640x300. Peso: menos que o Kit; luz de lampião é desenho no chão, não luz de verdade.
- Repositório público: nenhuma chave ou senha. Só modelos CC0 ou MIT, listados em `lib/LICENCAS.txt`. Nada com nome ou cara de jogo ou filme de outros.

## Falta
Invasão zumbi com o estande (o código está em `kit/blocos/`; precisa ficar presa dentro do muro), e os lugares "Em breve" da `planta.js`.
