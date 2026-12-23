# aristidesbp caixa

> Versão `v2312261335` · licença: veja o arquivo `LICENSE`

Sistema de gestão para pequenos negócios. Roda no navegador do celular, tablet ou computador, funciona **sem internet**, pode ser instalado como aplicativo e guarda tudo no próprio aparelho, protegido por senha.

## O que ele faz

| Área | O que é possível fazer |
|---|---|
| **Produtos e serviços** | Foto, preço, validade, código de barras, opções, adicionais e estoque. Importa XML de NF-e de compra. |
| **PDV** | Venda no balcão ou para entrega (endereço, taxa, troco, pago agora ou na entrega), busca ou câmera, opções, preço combinado, conferência de peso e sangria. |
| **Pedidos do WhatsApp** | O cliente monta o pedido no catálogo; você cola a mensagem e o sistema confere itens e preços. |
| **Entregas** | Pendente, entregue e recebido, com baixa de estoque. |
| **Controle de caixa** | Segunda aba da tela do PDV. Turno de caixa, resumo por período, cupom e XML só para conferência (não é nota fiscal). |
| **Financeiro** | Contas a pagar e a receber, parcelas e anexos. |
| **Painel** | Contas e produtos vencendo, estoque baixo, saldo do mês e turno. |
| **Clientes** | Cadastro, histórico e atalho para o WhatsApp. |
| **Catálogo online** | Gera uma página pronta para publicar ou enviar. |
| **Segurança** | Senha, biometria, bloqueio automático e banco criptografado (AES-256). |

## Seus dados e o backup

- Os dados ficam **somente no aparelho** (IndexedDB do navegador). Sem o módulo Pro, o sistema não envia os seus dados para nenhum servidor.
- Limpar o navegador, trocar ou perder o aparelho apaga tudo. **Faça backup todos os dias:** Painel → *Fazer backup agora*.
- Para restaurar ou juntar dois aparelhos: *Configurações → Sincronizar (mesclar)* e escolha o arquivo.
- O arquivo de backup **não é criptografado**. Guarde-o como se fosse uma senha.
- Sem a senha do sistema não há como recuperar os dados do aparelho.

## Versão Pro ⭐

O sistema funciona completo sem ela. O Pro é um arquivo a mais, o `mod_03_agente.js`, que **não faz parte deste repositório** e acrescenta: agente de IA com chat, leitura de boletos, voz e Fontes; atendente de IA no catálogo; e backup criptografado na nuvem (Supabase).

Sem o arquivo, os botões do agente abrem uma tela que apresenta o Pro. Quem compra toca em *Já comprei: instalar o arquivo*; o módulo fica guardado só naquele aparelho e continua valendo depois das atualizações. O sistema só aceita o arquivo original.

## Como usar

Publique todos os arquivos na mesma pasta, em um endereço HTTPS (o GitHub Pages serve). Abra o endereço, crie a senha e comece por *Dados da loja* e *Produtos*.

## Tecnologias

HTML, CSS e JavaScript puro, sem framework. PWA com Service Worker, IndexedDB, WebCrypto e WebAuthn. A leitura de código de barras pode baixar a biblioteca ZXing do jsDelivr.

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `index.html` | Estilos, tela de entrada, barra inferior e menu. |
| `nucleo.js` | Login, criptografia, banco local, estoque, menu e roteador. |
| `mod_01_avisos.js` | Avisos importantes. |
| `mod_02_configs.js` | Configurações, senha, backup, restauração e apagar banco. |
| `mod_03_agente.js` | **Pro, vendido à parte.** Agente de IA e Supabase. |
| `mod_04_pro.js` | Tela da versão Pro e instalação do arquivo. |
| `mod_05_loja.js` | Dados da loja. |
| `mod_06_produtos.js` | Produtos, opções, leitor de código e NF-e de compra. |
| `mod_07_pdv.js` | PDV: venda de balcão, venda com entrega e pedidos do WhatsApp. |
| `mod_08_entregas.js` | Entregas e recebimentos. |
| `mod_09_financeiro.js` | Aba *Controle de caixa*: turnos, cupom, resumo e XML de conferência. |
| `mod_10_clientes.js` | Clientes. |
| `mod_11_gerador.js` | Gerador do catálogo. |
| `mod_12_controlecaixa.js` | Tela *Financeiro*: contas a pagar e a receber. |
| `mod_13_dashboard.js` | Painel. |
| `sandbox_ia.html` | Página isolada que o Pro usa para testar código. |
| `sw.js` | Uso sem internet e carga do módulo Pro instalado. |
| `manifest.webmanifest`, `icon-*.png`, `logo.png` | Instalação como aplicativo, ícones e logo. |

Cada tela é um módulo que se registra em `window.ERP_MODULOS.<nome> = { desenhar(root) }`.

## Índice de funções JS

Funções com nome, por arquivo. Funções anônimas (cliques e callbacks) não entram; auxiliares internas aparecem junto da função principal. 🌐 = disponível para todos os módulos.

### 1. `nucleo.js` (todas 🌐)

**Utilitários**

| Função | Para que serve |
|---|---|
| `gid` | Busca um elemento pelo id. |
| `b64` / `unb64` | Converte bytes em Base64 e de volta. |
| `temCripto` | Diz se o navegador tem WebCrypto. |
| `moeda` | Formata valor em R$. |
| `esc` | Neutraliza HTML no texto (contra XSS). |
| `chavePublicaSegura` | Recusa chave secreta do Supabase. |
| `ehHttps` | Confere se a URL é HTTPS. |
| `mostrarAlerta` | Mostra aviso por 5 segundos. |
| `baixar` | Baixa um texto como arquivo. |
| `comprimirImagem` | Reduz a imagem e converte para WebP/JPEG. |
| `normalizar` | Padroniza catálogo, clientes e configurações. |
| `listarCategorias` | Lista as categorias em uso. |

**Banco local e criptografia**

| Função | Para que serve |
|---|---|
| `dbOuvirVersao` | Fecha o banco se outra aba o atualizar. |
| `inicializarDB` | Abre/cria o banco `erp_abp`. |
| `cxAleat` | Gera bytes aleatórios. |
| `cxCifrar` / `cxCifrarTexto` / `cxDecifrar` | Cifra e decifra um registro. |
| `cxEmbrulhar` / `cxDesembrulhar` | Protege e recupera a chave de dados. |
| `cxNovoDek` | Cria a chave de dados AES-256. |
| `cxAbrir` | Coloca as chaves na sessão. |
| `cxReembrulhar` | Protege a chave de dados com a nova senha. |
| `cxMigrar` | Cifra registros que ficaram em texto puro. |
| `cxTemCifrado` | Diz se já há registro cifrado. |
| `rawGet` / `rawTodos` / `rawGravar` | Leitura e gravação bruta. |
| `regLer` / `regGravar` / `regApagar` | Lê, grava (cifrado) e apaga registro principal. |
| `lerTabela` | Lê e decifra uma store inteira. |
| `ctxGravar` / `ctxApagar` | Grava (cifrado) e apaga na store `contexto`. |
| `dbLimparTudo` / `auxApagarTudo` | Apaga o banco principal e os das conversas e do rascunho. |
| `carregarDoIndexedDB` / `salvarNoIndexedDB` | Carrega e salva o catálogo. |
| `carregarFin` / `salvarFin` / `finPartes` / `finVazio` | Carregam e salvam o financeiro, dividido por mês. |

**Estoque**

| Função | Para que serve |
|---|---|
| `hashPedido` | Código de conferência do pedido. |
| `turnoAberto` | Acha o turno aberto neste aparelho. |
| `novoId` | Id numérico único. |
| `carimbo` / `nomeVersao` | Nome de arquivo no padrão `nome_vDDMMAAHHMM.tipo`. |
| `fmtData` / `fmtTel` / `rotuloStatus` | Formatam data, telefone e situação do pedido. |
| `vendaValida` | Diz se a venda não foi cancelada. |
| `dataLocal` / `hojeISO` / `dataHoraFuso` | Datas no horário do aparelho. |
| `estoqueDe` | Saldo de um produto. |
| `movEstoque` | Registra entrada ou saída. |
| `baixarEstoque` | Movimenta o estoque de vários itens. |

**Login, bloqueio e biometria**

| Função | Para que serve |
|---|---|
| `derivar` | Transforma a senha em verificador e chave. |
| `trocarSenhaSegura` | Troca a senha com segurança, numa única gravação. |
| `lkLer` / `lkGravar` | Lê e grava as tentativas erradas. |
| `lockAplicarEspera` | Aplica a espera após erro de senha. |
| `lockModo` | Alterna entre criar senha e entrar. |
| `exigirLogin` | Segura o início até haver login. |
| `lockEnviar` | Valida ou cria a senha. |
| `concluirLogin` | Finaliza a entrada e recarrega os dados. |
| `bloquear` | Tranca o painel e limpa a sessão. |
| `lockEsqueci` | Apaga o banco se a senha foi perdida. |
| `iniciarInatividade` (`rearmar`) | Bloqueia após 5 minutos parado. |
| `bioChave` / `bioPrf` | Obtém a chave a partir da biometria. |
| `bioAtivar` / `bioEntrar` | Ativa a biometria e entra com ela. |
| `bioMenu` / `bioBotoes` | Liga/desliga pelo menu e atualiza os botões. |
| `iaAtividadeIniciar` / `iaAtividadeFinalizar` | Pausa e retoma o bloqueio enquanto a IA trabalha. |

**Navegação**

| Função | Para que serve |
|---|---|
| `alternarMenu` / `fecharMenu` | Abre e fecha o menu lateral. |
| `barraAgente` | Abre Chat, Config ou Fontes pela barra. |
| `mostrarAba` (`falhou`) | Roteador: desenha a tela e trata erro do módulo. |
| `telaSoNoPro` | Tela mostrada quando o módulo não está instalado. |
| `garantirAbaUnica` (`tentar`) | Evita duas abas no mesmo banco. |
| `avisoAbaDupla` | Tela de aviso de aba duplicada. |

### 2. `mod_01_avisos.js`

| Função | Para que serve |
|---|---|
| `executarSeguro` | Chama função de outro módulo só se ela existir. |
| `ERP_MODULOS.avisos.desenhar` | Desenha a tela de avisos. |

### 3. `mod_02_configs.js`

| Função | Para que serve |
|---|---|
| `salvarConfigsGerais` | Salva Mercado Pago, tema e console. |
| `alterarSenhaLocal` | Tela de troca de senha; usa `trocarSenhaSegura`. |
| `apagarBancoLocal` | Oferece backup e apaga o banco. |
| `montarBackup` | Monta o backup, sem a senha. |
| `exportarBackup` 🌐 | Baixa o backup em JSON. |
| `anexoValido` | Aceita só anexo de imagem ou PDF. |
| `limparFin` / `limparItens` / `limparCatalogo` / `limparRemovidos` | Conferem cada registro do backup antes de importar. |
| `mesclarContextos` | Junta Fontes e anexos do backup sem repetir. |
| `limparLancamento` / `mesclarLancamentos` | Confere e mescla as contas do Financeiro. |
| `mesclarBackupTexto` | Mescla o backup com os dados atuais. |
| `mesclarBackupArquivo` | Lê o arquivo escolhido e mescla. |
| `baixarExemploUnificado` 🌐 | Baixa dados de exemplo. |
| `ERP_MODULOS.configs.desenhar` | Desenha a tela de configurações. |

### 4. `mod_04_pro.js`

| Função | Para que serve |
|---|---|
| `ativo` | Diz se o módulo Pro está instalado. |
| `sha256` | Calcula a impressão digital do arquivo. |
| `instalar` | Confere se o arquivo é o original e o guarda no aparelho. |
| `ligarInstalacao` / `botaoInstalar` | Botão de escolher o arquivo. |
| `proCartao` 🌐 | Cartão da versão Pro em Configurações. |
| `ERP_MODULOS.agente.desenhar` | Tela que apresenta o Pro, usada só enquanto ele não está instalado. |

### 5. `mod_05_loja.js`

| Função | Para que serve |
|---|---|
| `atualizarPrevia` | Mostra ou esconde a prévia. |
| `trocarImagem` / `removerImagem` | Troca e remove banner/logo. |
| `salvarDadosLoja` | Salva os dados da loja. |
| `ERP_MODULOS.cfg.desenhar` | Desenha a tela. |

### 6. `mod_06_produtos.js`

| Função | Para que serve |
|---|---|
| `carregarZXing` | Carrega o leitor alternativo. |
| `garantirModalScan` / `mostrarScan` / `fecharScanner` / `scanOk` | Janela da câmera e resultado. |
| `abrirScanner` 🌐 | Lê código de barras/QR. |
| `parseOpcoes` / `opcoesPrev` | Interpreta e pré-visualiza as opções. |
| `vencHtml` | Mostra a validade. |
| `montarFiltroCategorias` / `preencherCategoriasExistentes` | Listas de categorias. |
| `renderizarLista` | Lista de produtos. |
| `mostrarModalProduto` / `abrirModalNovo` / `editarProduto` | Formulário do produto. |
| `tratarFotoProduto` | Processa a foto. |
| `salvarProduto` / `excluirProduto` | Salva e exclui. |
| `agruparVariacoes` (`norm`) | Junta tamanhos em um item. |
| `importarXMLNota` (`tx`) | Lê XML de NF-e. |
| `nfRender` (`cel`) / `nfAplicarMargem` / `nfSalvar` (`v`) | Mostra, aplica margem e grava a nota. |
| `ERP_MODULOS.catalogo.desenhar` | Desenha a tela. |

### 7. `mod_07_pdv.js`

| Função | Para que serve |
|---|---|
| `brNum` | Lê número brasileiro. |
| `acharCliente` / `clienteDoPedido` (`nm`) / `clientePdv` | Acha ou cria o cliente. |
| `resolverItem` | Confere produto, opções e preço. |
| `validarPedido` (`g`) | Valida a mensagem do WhatsApp. |
| `registrarPedido` | Envia o pedido para Entregas. |
| `pdvTotal` / `pdvAchar` / `pdvBuscar` | Total e busca. |
| `pdvAdd` / `pdvEscolher` / `pdvIncluir` / `pdvQtd` | Adiciona item, abre opções e preço combinado, muda quantidade. |
| `pdvQtdDe` / `pdvTemEstoque` | Confere o estoque durante a venda. |
| `pdvPeso` / `pdvPesoUI` | Calcula e mostra o peso. |
| `pdvRender` | Atualiza a venda. |
| `pdvFinalizar` | Registra a venda e baixa o estoque. |
| `ehEntrega` / `pagaNaEntrega` / `pdvTaxa` | Dizem se é entrega, se paga na entrega e o valor da taxa. |
| `val` / `pdvPreencherCliente` / `pdvLimparCampos` | Leem, completam e limpam os campos da venda. |
| `pdvFinalizarEntrega` | Registra a venda para entrega em Entregas. |
| `registrarSangria` | Registra saída de dinheiro. |
| `ERP_MODULOS.pdv.desenhar` | Desenha a tela. |

### 8. `mod_08_entregas.js`

| Função | Para que serve |
|---|---|
| `statusDe` | Situação do pedido. |
| `atualizarBadgeMenu` | Quantidade em aberto no menu. |
| `alterarPedido` | Muda, salva e redesenha. |
| `confirmarEntrega` / `confirmarRecebimento` / `cancelarPedido` | Etapas do pedido. |
| `entRender` | Lista com filtros. |
| `ERP_MODULOS.ent.desenhar` | Desenha a tela. |

### 9. `mod_09_financeiro.js`

| Função | Para que serve |
|---|---|
| `somaForma` / `somaSaidas` / `somaEntregas` / `somaTotal` | Somas por pagamento, sangria, entregas em dinheiro e total. |
| `xe` | Protege texto no XML. |
| `abrirTurno` / `fecharTurno` / `assumirTurno` | Abre, fecha ou assume o turno. |
| `cancelarVenda` | Cancela a venda e devolve estoque e dinheiro. |
| `finDados` (`dentro`) | Filtra por período. |
| `finLinhas` (`L`, `lin`, `btn`, `mk`) | Monta as linhas da tela. |
| `imprimirHTML` / `imprimirCupom` 🌐 / `imprimirPeriodo` (`tab`) | Impressões. |
| `exportarXMLFiltrado` (`dig`) | XML para conferência. |
| `finRender` | Atualiza a tela. |
| `ERP_MODULOS.fin.desenhar` | Desenha a tela. |

### 10. `mod_10_clientes.js`

| Função | Para que serve |
|---|---|
| `resumoCliente` | Quantidade, total e última compra. |
| `clienteAbrir` / `clienteFechar` | Abre e fecha a ficha. |
| `clienteSalvar` / `clienteExcluir` | Salva e exclui. |
| `clienteWhats` | Abre o WhatsApp. |
| `clientesRender` | Lista com busca. |
| `ERP_MODULOS.clientes.desenhar` | Desenha a tela. |

### 11. `mod_11_gerador.js`

| Função | Para que serve |
|---|---|
| `criarConsoleMobile` (`montar`, `espelhar`) | Log na tela do catálogo (teste). |
| `lerCodigo` (`fim`, `erro`, `laco`, `go`) | Leitor de código incluído no catálogo. |
| `lerFotoPosicao` / `lerFormOpcoes` | Lê posição da foto e opções. |
| `salvarPreferencias` | Salva a personalização. |
| `atualizarPreviaCard` | Prévia do cartão. |
| `dadosPublicos` | Separa o que pode ser público. |
| `gerarCatalogoPersonalizado` 🌐 (como `exportarHTMLCompleto`) | Gera e baixa o catálogo. |
| `ERP_MODULOS.gerador.desenhar` | Desenha a tela. |

**Funções dentro do catálogo gerado** (por `mod_11`)

| Função | Para que serve |
|---|---|
| `$`, `R`, `h`, `prod`, `lab` | Elemento, moeda, criar elemento, produto, nome. |
| `toast` | Aviso rápido. |
| `cuPreco`, `cuNome`, `cuSpec` | Preço, nome e código do item personalizado. |
| `total`, `count`, `upd`, `lista`, `linhaS` | Total, quantidade, botão e sacola. |
| `chips`, `grid` | Categorias e produtos. |
| `czSel`, `czUp`, `abrirCustom` | Tela de personalização. |

### 12. `mod_12_controlecaixa.js`

| Função | Para que serve |
|---|---|
| `garantirArray` | Garante a lista de lançamentos. |
| `somarMeses` | Datas das parcelas. |
| `gerarParcelas` | Cria as parcelas. |
| `statusVisual` / `validarForm` | Situação na tela; valida o formulário. |
| `formatoDeArquivo` / `tamanhoLegivel` | Tipo e tamanho do arquivo. |
| `caixaProcessarArquivo` | Comprime imagem ou lê PDF. |
| `salvarAnexo` / `trocarAnexo` / `carregarAnexo` | Guarda, troca e lê anexo. |
| `dataUrlParaBlob` | Converte o anexo para abrir. |
| `caixaRascAbrirDb` / `caixaRascColeta` / `caixaRascLer` / `caixaRascApagar` | Banco e leitura do rascunho. |
| `caixaRascSalvarAgora` / `caixaRascDescarregar` / `caixaRascAgendar` | Gravação automática do rascunho. |
| `caixaRascRestaurar` / `caixaDescartarRascunho` / `caixaRascMigrar` | Restaura, descarta ou cifra rascunho antigo. |
| `caixaAtualizarStatusAnexo` | Nome do anexo pendente. |
| `caixaSalvarNovo` / `caixaDarBaixa` / `caixaAnexar` / `caixaExcluir` | Cria, paga, anexa comprovante e exclui. |
| `caixaAbrirScanner` / `caixaCopiarCodigo` | Lê e copia o código. |
| `caixaLimparForm` | Limpa o formulário. |
| `caixaFiltrados` / `linhaHtml` / `caixaRender` | Filtra e desenha a lista. |
| `caixaVerAnexo` | Abre o anexo. |
| `caixaRegistrarDeExtracao` | Grava o que a IA leu, após confirmação. |
| `ERP_MODULOS.caixa.desenhar` | Desenha a tela. |

### 13. `mod_13_dashboard.js`

| Função | Para que serve |
|---|---|
| `somarDias` / `estadoData` | Datas e situação do vencimento. |
| `calcularVencendo` | Contas e produtos vencendo. |
| `produtosEstoqueBaixo` | Produtos no mínimo ou abaixo. |
| `resumoTexto` / `painelResumoVencimentos` 🌐 | Resumo que o agente lê. |
| `cardHtml` / `linhaLancHtml` / `linhaProdHtml` / `linhaEstoqueHtml` / `avisosCompactoHtml` | Partes da tela. |
| `ERP_MODULOS.dashboard.desenhar` | Desenha o painel. |

### 14. `sw.js`

Não tem funções com nome; tem três eventos.

| Evento | Para que serve |
|---|---|
| `install` | Guarda os arquivos do app no cache. |
| `activate` | Apaga caches antigos, menos o do módulo Pro. |
| `fetch` | Busca na rede e usa o cache se falhar. Carrega o módulo Pro guardado no aparelho. |

---

## Checklist de tarefas

Atualizado em 23/12/2026. Os códigos (A1, M1, D1, B1…) são os do relatório da auditoria, guardado fora deste repositório. Para marcar uma tarefa como feita, troque `[ ]` por `[x]`.

> ✅ Etapa 2 concluída. Mesmo assim, faça backup todos os dias: os dados ficam só no aparelho.

### Feito

- [x] Conta do GitHub renomeada e site no ar: <https://aristidesbpcaixa.github.io/>
- [x] Módulos `mod_05` a `mod_13`, `sw.js` e `manifest.webmanifest` enviados
- [x] Nome novo no README

### Etapa 1: acabamento do site

- [x] Criar e enviar os 3 ícones novos (aristidesbp caixa com gráfico) e a logo na entrada e no menu
- [x] Trocar "ERP_ABP" por "aristidesbp_caixa" nas telas e no app instalado, sem mudar o nome interno do banco, para não perder dados
- [x] Remover o Console e a chamada ao `style.css`, que não existia (M23, B1)
- [x] Incluir `mod_12` e `mod_13` na lista offline do `sw.js`
- [x] Tirar o relatório de falhas do README público

### Etapa 2: urgente, antes de usar dados reais

- [x] Troca de senha que pode deixar os dados ilegíveis (A1)
- [x] Restauração que perde lançamentos e anexos (A2, A3)
- [x] Botão "Fazer backup agora" do Painel, que dá erro (A4)
- [x] Conversas do agente e rascunho do caixa sem criptografia (A5)
- [x] Observação e troco que não chegam no pedido (A6)
- [x] Entrega em dinheiro fora do caixa (A7)
- [x] Backup adulterado que executa código (A8)

### Etapa 3: correções do dia a dia

- [x] Data errada após as 21h (M1, M2)
- [x] Caixa e PDV: turno, estoque, cancelamento e baixa (M4 a M13)
- [x] Produtos e catálogo (M14 a M19)
- [x] Agente, backup e segurança (M3, M20 a M22, M25 a M27, M29)
- [x] Botões invisíveis (M24)
- [x] Ajustes menores (B2 a B12)

### Etapa 4: banco online e vários usuários

- [ ] Ajustar tabelas e regras do Supabase (D2 a D5, M28)
- [ ] Login, sincronização e tempo real (D1)
- [ ] Chaves de IA protegidas no servidor (A9, A10)
- [ ] Agente de IA como funcionário

### Etapa 5: vender o sistema

- [x] Um sistema só, com o módulo Pro instalado pelo cliente
- [x] Repositório novo, sem o módulo Pro no histórico
- [ ] Telas de LGPD: consentimento, exportação e exclusão de dados (M30)
- [ ] Site de vendas e cobrança por assinatura
- [ ] Teste completo com dados fictícios
- [ ] Apps Android e iOS
