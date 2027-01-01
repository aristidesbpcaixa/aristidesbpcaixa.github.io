# abp_m3d (nome na tela: Bloco Aberto)

Jogo em blocos para ensinar o aluno a programar. HTML, CSS e JavaScript puros, sem framework.

## Pastas
- `abp_m3d_v….html`: a página. Tudo começa nela.
- `motor/`: as contas, o cadastro, o mapa e a malha dos blocos.
- `blocos/`: um arquivo para cada bloco, com ficha, pintura e uma linha de aula.
- `cenarios/castelo.js`: o castelo feito com os blocos.
- `jogo/`: os módulos da Sala de Magia (mini jogos, telas, IA, amigos, VR), copiados em 31/12/2026. Novos: `mod_47_blocos.js` liga os blocos a eles; `mod_48_glb.js` lê arquivos .glb; `mod_49_regras.js` faz o personagem falar por regras em português; `mod_50_modelos.js` é a página Meus modelos.
- `reserva/`: blocos prontos, fora do jogo (portal, lâmpada, grama). A página não carrega nada daqui.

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

## O que mudou nos módulos copiados
- Dados separados: bancos e opções começam com `blocoaberto`, não com `salamagia`. Um jogo não mexe nos dados do outro. O backup da Sala de Magia pode ser aberto aqui.
- `mod_22`: as paredes, o teto e os pilares lisos saíram. `mod_41`: as paredes, torres e janelas de fora saíram. No lugar entram os blocos.
- `mod_01` e `mod_03_cena`: material novo, número 26, para os blocos.
- `mod_11`: página "Blocos" na telinha. `mod_20` e `mod_21`: salas de amigos separadas das da Sala de Magia.
- `mod_03_cena`: desenha corpo com esqueleto (material 27) e diminui a nitidez quando o aparelho não dá conta. `mod_27`, `mod_28` e `mod_40`: o modelo escolhido aparece no lugar do jogador e dá para falar com os personagens.
- `mod_23`: as correntes das luminárias sobem até o teto novo.

Estes módulos ainda não seguem a regra 2 (código legível). Eles vão ser reescritos aos poucos, conforme virarem aula.

## Modelos .glb
Ficam só no aparelho, no banco `blocoaberto_modelos`. O modelagem_3d grava no mesmo banco (`modelagem_3d/Castelo.js`), pelo botão Exportar → Levar para o castelo. Mudou a ficha de um lado, mude do outro.

## Versão nova
Trocar o número nos quatro lugares: nome da página, `?v=` dentro dela, `index.html` e `VERSAO` no `sw.js`.

## De onde veio
- A pasta `jogo/` vem da Sala de Magia, do mesmo autor (licença em `jogo/LICENCA_sala_de_magia.txt`).
- A voz offline é o eSpeak NG, de terceiros, com licença GPL (`jogo/voz/COPYING`). O resto não usa biblioteca.
- O código foi escrito com ajuda de IA (Claude, da Anthropic), a pedido do autor, em 31/12/2026.
