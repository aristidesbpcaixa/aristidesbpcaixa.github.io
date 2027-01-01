# abp_m3d (nome na tela: Bloco Aberto)

Jogo em blocos para ensinar o aluno a programar. HTML, CSS e JavaScript puros, sem biblioteca e sem nada baixado de fora.

## Pastas
- `abp_m3d_v….html`: a página. Tudo começa nela.
- `menu.css`: a cara do menu e dos botões.
- `motor/`: o que todos usam, um assunto por arquivo, na ordem do número.
- `blocos/`: um arquivo para cada bloco, com ficha, pintura e uma linha de aula.
- `cenarios/`: os lugares do jogo, um arquivo para cada: `lobby.js` (onde todo mundo começa) e `castelo.js`. Só um é montado de cada vez.

## Regras
1. Um bloco é a menor coisa do jogo que tem nome próprio e que a pessoa pode colocar, usar, tirar e abrir para ver como funciona.
2. Código legível: uma instrução por linha, nomes em português, explicação no alto de cada arquivo.
3. Cada módulo escreve só no próprio nome (`ABP.mundo`, `ABP.jogador`…). Um não mexe por dentro do outro.
4. Nada que exija PC: publicar é trocar o arquivo no GitHub.

## Mudar alguma coisa pelo celular
1. Abra o arquivo no GitHub e edite. Exemplo: em `blocos/telha.js`, troque os números da última linha para mudar a cor.
2. Na página `abp_m3d_v….html`, troque o número depois de `?v=` no arquivo mexido, para o navegador buscar o novo.

## Bloco novo
Crie `blocos/nome.js` copiando um que já existe e some uma linha em BLOCOS, na página.

## Cenário novo
Crie `cenarios/nome.js` copiando o `lobby.js`, some uma linha em CENÁRIOS na página e um portal para ele em `cenarios/lobby.js`.

## De onde veio
- As medidas do castelo e o desenho dos botões do menu vêm da Sala de Magia, do mesmo autor.
- O código foi escrito com ajuda de IA (Claude, da Anthropic), a pedido do autor, em 31/12/2026.
