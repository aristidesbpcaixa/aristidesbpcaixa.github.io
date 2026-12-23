/*🟥INICIO BLOCO 1: MÓDULO AVISOS IMPORTANTES (mod_avisos.js)🟥*/
(function () {
/* Isola as variáveis internas do módulo para não sujar o escopo global */

    function executarSeguro(nomeFn, aviso) {
    /* Verifica se uma função de outro módulo já foi carregada antes de chamá-la */
        if (typeof window[nomeFn] === "function") {
        /* Confirma que a função existe no escopo global */
            window[nomeFn]();
            /* Executa a função solicitada */
        } else {
        /* Caso o módulo responsável ainda não tenha sido criado */
            mostrarAlerta(aviso || "Recurso ainda não carregado neste módulo.", "erro");
            /* Exibe um alerta seguro sem quebrar o aplicativo */
        }
        /* Fecha a verificação de existência da função */
    }
    /* Fecha a função executarSeguro */

    window.ERP_MODULOS.avisos = {
    /* Registra o módulo 'avisos' no roteador principal do index.html */
        desenhar: function (root) {
        /* Função chamada automaticamente pelo mostrarAba('avisos') */
            root.innerHTML =
            /* Injeta o conteúdo HTML da tela de avisos dentro do palco principal */
                '<h2 class="text-2xl font-extrabold text-gray-800">⚠️ Avisos importantes</h2>' +
                /* Título principal da tela */
                '<p class="text-sm text-gray-600 mb-4">Leia com atenção antes de usar com dados reais.</p>' +
                /* Subtítulo de orientação */
                '<div class="space-y-3">' +
                /* Container dos cartões de alerta com espaçamento vertical */
                    '<div class="bg-white rounded-lg shadow p-4 border-l-4 border-adminRed">' +
                    /* Cartão 1: Backup essencial */
                        '<h3 class="font-bold text-gray-800">💾 Por que o backup é essencial</h3>' +
                        /* Título do cartão 1 */
                        '<ul class="list-disc ml-5 text-sm text-gray-700 mt-1 space-y-1">' +
                        /* Lista de orientações sobre armazenamento local */
                            '<li>Seus dados ficam <b>somente neste aparelho</b>, no navegador. <b>Não existe servidor com cópia.</b></li>' +
                            /* Item 1 sobre armazenamento offline */
                            '<li>Limpar os dados do navegador, trocar, formatar ou perder o celular pode apagar tudo.</li>' +
                            /* Item 2 sobre risco de perda */
                            '<li>Faça o <b>Backup completo</b> ao fechar o turno ou o dia e guarde em local seguro.</li>' +
                            /* Item 3 sobre rotina de backup */
                        '</ul>' +
                        /* Fecha a lista do cartão 1 */
                    '</div>' +
                    /* Fecha o cartão 1 */
                    '<div class="bg-white rounded-lg shadow p-4 border-l-4 border-adminRed">' +
                    /* Cartão 2: Equipe e sincronização */
                        '<h3 class="font-bold text-gray-800">👥 Equipe e Sincronização</h3>' +
                        /* Título do cartão 2 */
                        '<ul class="list-disc ml-5 text-sm text-gray-700 mt-1 space-y-1">' +
                        /* Lista de orientações para múltiplos aparelhos */
                            '<li>Cada aparelho trabalha sozinho, mesmo sem internet. Para juntar tudo, use o <b>Backup</b> e <b>Sincronizar</b>.</li>' +
                            /* Item 1 sobre trabalho offline */
                            '<li>Vendas, lançamentos e estoque somam; no cadastro de produtos vale a alteração mais recente.</li>' +
                            /* Item 2 sobre regra de mesclagem */
                            '<li>Mantenha a <b>data e hora</b> dos aparelhos corretas e proteja o arquivo de backup como uma senha.</li>' +
                            /* Item 3 sobre segurança e relógio */
                        '</ul>' +
                        /* Fecha a lista do cartão 2 */
                    '</div>' +
                    /* Fecha o cartão 2 */
                    '<div class="bg-white rounded-lg shadow p-4 border-l-4 border-adminRed">' +
                    /* Cartão 3: Responsabilidade */
                        '<h3 class="font-bold text-gray-800">🛡️ Responsabilidade</h3>' +
                        /* Título do cartão 3 */
                        '<ul class="list-disc ml-5 text-sm text-gray-700 mt-1 space-y-1">' +
                        /* Lista de termos de responsabilidade */
                            '<li><b>Não temos acesso aos seus dados</b>, que ficam no seu aparelho. Backup e conferência são de sua responsabilidade.</li>' +
                            /* Item 1 sobre privacidade e responsabilidade */
                            '<li>O XML de venda gerado é apenas para <b>conferência</b> e não substitui nota fiscal oficial.</li>' +
                            /* Item 2 sobre aviso fiscal */
                        '</ul>' +
                        /* Fecha a lista do cartão 3 */
                    '</div>' +
                    /* Fecha o cartão 3 */
                '</div>' +
                /* Fecha o container de cartões */
                '<div class="bg-white rounded-lg shadow p-4 mt-6 border-l-4 border-green-600">' +
                /* Cartão de contato do desenvolvedor */
                    '<h3 class="font-bold text-gray-800">👨‍💻 Contato do desenvolvedor</h3>' +
                    /* Título do cartão de contato */
                    '<p class="text-sm text-gray-700 mt-1"><b>Aristidesbp</b>: para suporte, melhorias e implementação na sua loja.</p>' +
                    /* Descrição do contato */
                    '<a href="https://wa.me/5591992420981?text=Ol%C3%A1%20Aristidesbp!%20Vim%20pelo%20aristidesbp_caixa." target="_blank" rel="noopener noreferrer" class="inline-block mt-2 text-sm font-bold text-green-700 underline">📱 (91) 99242-0981 • WhatsApp</a>' +
                    /* Link seguro para o WhatsApp */
                '</div>' +
                /* Fecha o cartão de contato */
                '<div class="flex flex-wrap gap-2 mt-5">' +
                /* Barra inferior com botões de ação rápida */
                    '<button id="btn-avisos-loja" class="bg-adminRed text-white font-bold px-5 py-3 rounded shadow">Entendi, ir para Dados da loja →</button>' +
                    /* Botão que navega para a aba Dados da Loja */
                    '<button id="btn-avisos-bkp" class="bg-adminDark text-white font-bold px-5 py-3 rounded shadow">💾 Fazer backup agora</button>' +
                    /* Botão de atalho protegido para exportar backup */
                '</div>';
                /* Fecha a barra de botões e finaliza o HTML */

            gid("btn-avisos-loja").onclick = function () { mostrarAba("cfg"); };
            /* Vincula o clique do botão para abrir o módulo de Dados da Loja */
            gid("btn-avisos-bkp").onclick = function () { executarSeguro("exportarBackup", "O módulo de Backup ainda será instalado."); };
            /* Vincula o clique do botão de backup com proteção contra função ausente */
        }
        /* Fecha o método desenhar */
    };
    /* Fecha o registro do módulo avisos */

})();
/* Executa e encerra o escopo isolado do arquivo */
/*🟥FIM BLOCO 1: MÓDULO AVISOS IMPORTANTES (mod_avisos.js)🟥*/
