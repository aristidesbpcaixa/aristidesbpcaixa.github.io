# Kit de Blocos

Jogo-base em three.js (WebGL + WebXR) para celular, PC (terceira pessoa) e Meta Quest 3 (primeira pessoa, rastreio de mão). Responder em português, com palavras simples. Cada jogo ou objeto é um **bloco**: uma classe que herda de `nucleo/Bloco.js`. O baú guarda os blocos; a pessoa pega um, solta no mapa e usa.

## Arquivos
- `kit_blocos_vDDMMAAHHMM.html`: a página, com o `importmap` (nome curto -> endereço, com `?v=` da versão em todos). `index.html`: endereço fixo, leva à versão mais nova. A cada versão: trocar o nome da página, os `?v=`, o `index.html` daqui e o link do `index.html` da raiz do repositório.
- `nucleo/`: `Jogo` (junta tudo, coloca e recolhe blocos, salva em `localStorage.kitblocos`), `Bloco` (classe mãe, com a lista das portas), `Jogador`, `Controles`, `Maos` (VR), `Cenario`, `BotaoFisico`, `Som`. O núcleo não conhece nenhum bloco pelo nome.
- `blocos/catalogo.js`: a lista do baú. `blocos/boliche/`: `regras.js`, `fisica.js` e `vetor.js` não usam a cena; `Boliche.js` é o bloco. `blocos/bau/`: o baú, bloco fixo.
- `modelos/pessoa.glb`: avatar Microsoft Rocketbox (MIT) com as animações `parado`, `andar` e `correr`. `lib/tres.min.js`: three.js r188 e complementos. `lib/LICENCAS.txt` acompanha os dois.

## Regras
- Bloco novo: pasta em `blocos/`, classe com `static id, nome, icone, descricao, cor, area, limite`, uma linha no `catalogo.js` e as linhas dele no `importmap`. Não mexer no núcleo por causa de um bloco; se faltar uma porta, criar uma que sirva para todos.
- Medidas do bloco em metros; a frente é +z. `obstaculos` e `pisos` nas medidas do bloco.
- VR: nada de botões flutuando em volta da pessoa; botões vermelhos presos no bloco. Pinça = pegar e apertar; dedão + dedo médio = andar para onde a mão aponta; dedão + anelar = andar para trás; mão fechada com o polegar na lateral do indicador = mira, teleporte, giro e passo (`Gestos.js`, os mesmos valores da Sala de Magia; não mexer nos números sem ele testar no Quest). Bordas escurecem ao andar (conforto). Sem luz piscando.
- Repositório público: nenhuma chave ou senha. Só modelos com licença que permita ficar aqui (CC0, MIT); somar em `LICENCAS.txt`.
