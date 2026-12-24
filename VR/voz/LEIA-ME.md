# Voz da sala (eSpeak-NG)
- `espeak-ng.js` e `espeak-ng.data`: sintetizador de voz eSpeak-NG, licença GPL-3.0 (`COPYING`), que vale para esta pasta. Origem: https://github.com/echogarden-project/espeak-ng-emscripten (0.4.1). Alteração feita aqui: só ficaram os dados do português do Brasil e as variações femininas f1 a f5.
- `trabalhador.js`: roda o sintetizador numa linha à parte (Worker), para o jogo não travar. Quem usa é o `mod_14_voz.js`.
