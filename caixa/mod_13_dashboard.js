/* =====================================================================
   aristidesbp_caixa — mod_13_dashboard.js
   Módulo: Painel (tela inicial) — contas e produtos vencendo, saldo do
   mês, turno aberto.
   Registro no roteador: window.ERP_MODULOS.dashboard
   Padrão: Plug & Play (IIFE) + Zero Trust

   Isolamento: módulo 100% de LEITURA — não grava nada em lugar nenhum.
   Usa fin, catalogoAtual, gid, esc, moeda, mostrarAba (núcleo) e
   turnoAberto (de mod_pdv.js/mod_financeiro.js, com checagem defensiva,
   já que é de outro módulo).
   ===================================================================== */
(function () {
    "use strict";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: CÁLCULO PURO (testável sem tela)     */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */


    /* Soma 'n' dias a uma data "YYYY-MM-DD". Função pura. */
    function somarDias(dataISO, n) {
        const d = new Date(dataISO + "T00:00:00");
        d.setDate(d.getDate() + n);
        return dataLocal(d);
    }

    function estadoData(dataISO, hoje) {
        if (dataISO < hoje) return "vencido";
        if (dataISO === hoje) return "hoje";
        return "proximo";
    }

    /* Varre fin.lancamentos (Controle de Caixa) e catalogoAtual.produtos
       (campo 'venc') e devolve quem está vencido ou vence dentro de
       'dias'. Função pura — recebe os dados em vez de ler globais
       diretamente, pra dar pra testar sem precisar simular o banco
       inteiro (quem chama de verdade passa fin.lancamentos/produtos). */
    function calcularVencendo(lancamentos, produtos, dias, hoje) {
        hoje = hoje || hojeISO();
        const limite = somarDias(hoje, dias == null ? 7 : dias);
        const lanc = (lancamentos || [])
            .filter(function (l) { return l.status !== "pago" && l.dataVencimento && l.dataVencimento <= limite; })
            .map(function (l) { return Object.assign({}, l, { estado: estadoData(l.dataVencimento, hoje) }); })
            .sort(function (a, b) { return a.dataVencimento.localeCompare(b.dataVencimento); });
        const prod = (produtos || [])
            .filter(function (p) { return p.venc && p.venc <= limite; })
            .map(function (p) { return { id: p.id, nome: p.nome, venc: p.venc, estado: estadoData(p.venc, hoje) }; })
            .sort(function (a, b) { return a.venc.localeCompare(b.venc); });
        return { lancamentos: lanc, produtos: prod };
    }

    /* Resumo em texto curto — é isso que o agente de IA lê (agenteSnapshot). */
    function resumoTexto(dados) {
        const L = dados.lancamentos, P = dados.produtos;
        const partes = [];
        const vencidosL = L.filter(function (x) { return x.estado === "vencido"; }).length;
        const hojeL = L.filter(function (x) { return x.estado === "hoje"; }).length;
        if (L.length) {
            partes.push(L.length + " lançamento(s) vencido(s)/vencendo em até 7 dias" +
                (vencidosL ? " (" + vencidosL + " já vencido(s))" : "") +
                (hojeL ? " (" + hojeL + " vence(m) hoje)" : "") + ": " +
                L.slice(0, 5).map(function (x) { return x.descricao + " " + moeda(x.valor) + " (" + fmtData(x.dataVencimento) + ")"; }).join(", "));
        }
        if (P.length) {
            partes.push(P.length + " produto(s) vencido(s)/vencendo em até 7 dias: " +
                P.slice(0, 5).map(function (x) { return x.nome + " (" + fmtData(x.venc) + ")"; }).join(", "));
        }
        if (dados.estoqueBaixo && dados.estoqueBaixo.length) {
            partes.push(dados.estoqueBaixo.length + " produto(s) com estoque baixo: " +
                dados.estoqueBaixo.slice(0, 5).map(function (x) { return x.nome + " (" + x.estoque + "/" + x.estMin + ")"; }).join(", "));
        }
        return partes.length ? partes.join(" | ") : "Nada vencido ou vencendo nos próximos 7 dias.";
    }

    /* Produtos com estoque baixo (mesmo espírito da validade). Recebe
       'obterEstoque' como função em vez de chamar estoqueDe() direto
       aqui dentro, pra dar pra testar sem precisar simular fin.movs. */
    function produtosEstoqueBaixo(produtos, obterEstoque) {
        return (produtos || [])
            .filter(function (p) { return p.controla && obterEstoque(p.id) <= (p.estMin || 0); })
            .map(function (p) { return { id: p.id, nome: p.nome, estoque: obterEstoque(p.id), estMin: p.estMin || 0 }; })
            .sort(function (a, b) { return a.estoque - b.estoque; });
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: ENCAIXE PARA O AGENTE DE IA (mod_03) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */

    /* Exposta globalmente — o mod_03 chama isso de forma defensiva
       (typeof === "function") dentro de agenteSnapshot(). */
    window.painelResumoVencimentos = function () {
        try {
            const produtos = (typeof catalogoAtual !== "undefined" && catalogoAtual && catalogoAtual.produtos) || [];
            const dados = calcularVencendo((fin && fin.lancamentos) || [], produtos, 7);
            dados.estoqueBaixo = produtosEstoqueBaixo(produtos, function (id) { return typeof estoqueDe === "function" ? estoqueDe(id) : 0; });
            return resumoTexto(dados);
        } catch (e) {
            console.warn("painelResumoVencimentos falhou:", e);
            return "";
        }
    };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: TELA (ERP_MODULOS.dashboard)         */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */

    function cardHtml(cor, numero, rotulo, aba) {
        return '<button type="button" data-ir="' + aba + '" class="bg-white rounded shadow p-3 text-left border-l-4 ' + cor + '">' +
            '<div class="text-2xl font-bold">' + numero + '</div><div class="text-xs text-gray-500">' + rotulo + '</div></button>';
    }

    function linhaLancHtml(l) {
        const cor = l.estado === "vencido" ? "text-red-700 font-bold" : l.estado === "hoje" ? "text-amber-700 font-bold" : "text-gray-700";
        const sinal = l.tipo === "entrada" ? "+" : "−";
        return '<div class="flex justify-between items-center text-sm py-1 border-b last:border-0">' +
            '<span>' + esc(l.descricao) + '</span>' +
            '<span class="' + cor + '">' + sinal + moeda(l.valor) + ' • ' + fmtData(l.dataVencimento) + '</span></div>';
    }

    function linhaProdHtml(p) {
        const cor = p.estado === "vencido" ? "text-red-700 font-bold" : p.estado === "hoje" ? "text-amber-700 font-bold" : "text-gray-700";
        return '<div class="flex justify-between items-center text-sm py-1 border-b last:border-0">' +
            '<span>' + esc(p.nome) + '</span><span class="' + cor + '">' + fmtData(p.venc) + '</span></div>';
    }

    function linhaEstoqueHtml(p) {
        const cor = p.estoque <= 0 ? "text-red-700 font-bold" : "text-amber-700 font-bold";
        return '<div class="flex justify-between items-center text-sm py-1 border-b last:border-0">' +
            '<span>' + esc(p.nome) + '</span><span class="' + cor + '">' + p.estoque + ' / mín. ' + p.estMin + '</span></div>';
    }

    /* Avisos essenciais, versão compacta pro topo do painel — mesmo texto
       da aba "Avisos" (cartões 1 e 3), só que resumido pra caber pouco
       espaço, mais o botão de backup logo abaixo. */
    function avisosCompactoHtml() {
        return '<div class="bg-white rounded-lg shadow p-3 mb-2 border-l-4 border-adminRed text-xs text-gray-700 leading-snug">' +
            '<p><b>💾 Backup:</b> seus dados ficam só neste aparelho — não existe servidor com cópia. Perder/trocar/formatar o celular ou limpar os dados do navegador pode apagar tudo. Faça o backup ao fechar o turno/dia e guarde em local seguro.</p>' +
            '<p class="mt-1"><b>🛡️ Responsabilidade:</b> não temos acesso aos seus dados; backup e conferência são por sua conta. O XML de venda é só para conferência, não substitui nota fiscal oficial.</p>' +
        '</div>' +
        '<button id="btn-dash-bkp" type="button" class="w-full bg-adminDark text-white font-bold py-2 rounded shadow mb-4">💾 Fazer backup agora</button>';
    }

    window.ERP_MODULOS.dashboard = {
        desenhar: function (root) {
            const produtos = (typeof catalogoAtual !== "undefined" && catalogoAtual && catalogoAtual.produtos) || [];
            const dados = calcularVencendo((fin && fin.lancamentos) || [], produtos, 7);
            const estoqueBaixo = produtosEstoqueBaixo(produtos, function (id) { return typeof estoqueDe === "function" ? estoqueDe(id) : 0; });
            const vencidosL = dados.lancamentos.filter(function (x) { return x.estado === "vencido"; }).length;
            const vencidosP = dados.produtos.filter(function (x) { return x.estado === "vencido"; }).length;
            const zerados = estoqueBaixo.filter(function (x) { return x.estoque <= 0; }).length;

            const hoje = hojeISO();
            const mesAtual = hoje.slice(0, 7);
            const pagosNoMes = ((fin && fin.lancamentos) || []).filter(function (l) { return l.status === "pago" && (l.dataPagamento || "").slice(0, 7) === mesAtual; });
            const entradasMes = pagosNoMes.filter(function (l) { return l.tipo === "entrada"; }).reduce(function (s, l) { return s + l.valor; }, 0);
            const saidasMes = pagosNoMes.filter(function (l) { return l.tipo === "saida"; }).reduce(function (s, l) { return s + l.valor; }, 0);

            const noMes = function (iso) { const d = new Date(iso); return !isNaN(d) && dataLocal(d).slice(0, 7) === mesAtual; };
            const soma = function (lista, campo) { return lista.reduce(function (s, x) { return s + (Number(x[campo]) || 0); }, 0); };
            const vendasMes = soma((fin.vendas || []).filter(function (v) { return vendaValida(v) && noMes(v.data); }), "total") +
                soma((fin.pedidos || []).filter(function (x) { return (x.status || "concluido") === "concluido" && noMes(x.pagoEm || x.data); }), "total");
            const caixaMes = soma((fin.saidas || []).filter(function (x) { return !x.estorno && noMes(x.data); }), "valor");

            const turno = typeof turnoAberto === "function" ? turnoAberto() : null;

            root.innerHTML =
                '<h2 class="text-lg font-bold text-gray-700 mb-3">📊 Painel</h2>' +
                avisosCompactoHtml() +

                '<div class="grid grid-cols-2 gap-2 mb-4">' +
                    cardHtml(vencidosL ? "border-red-600" : "border-gray-300", dados.lancamentos.length, "Contas vencendo (7 dias)" + (vencidosL ? " — " + vencidosL + " vencida(s)" : ""), "caixa") +
                    cardHtml(vencidosP ? "border-red-600" : "border-gray-300", dados.produtos.length, "Produtos vencendo (7 dias)" + (vencidosP ? " — " + vencidosP + " vencido(s)" : ""), "catalogo") +
                    cardHtml(estoqueBaixo.length ? "border-red-600" : "border-gray-300", estoqueBaixo.length, "Estoque baixo" + (zerados ? " — " + zerados + " zerado(s)" : ""), "catalogo") +
                    cardHtml("border-green-600", moeda(vendasMes + entradasMes - saidasMes - caixaMes), "Saldo do mês: vendas e contas pagas, menos saídas", "fin") +
                    cardHtml(turno ? "border-amber-500" : "border-gray-300", turno ? "Aberto" : "Fechado", "Turno de caixa", "fin") +
                '</div>' +

                '<div class="bg-white rounded shadow p-3 mb-3">' +
                    '<h3 class="font-bold text-sm mb-2">Contas (próximos 7 dias)</h3>' +
                    (dados.lancamentos.length ? dados.lancamentos.slice(0, 8).map(linhaLancHtml).join("") : '<p class="text-xs text-gray-500">Nada vencendo.</p>') +
                '</div>' +

                '<div class="bg-white rounded shadow p-3 mb-3">' +
                    '<h3 class="font-bold text-sm mb-2">Produtos (próximos 7 dias de validade)</h3>' +
                    (dados.produtos.length ? dados.produtos.slice(0, 8).map(linhaProdHtml).join("") : '<p class="text-xs text-gray-500">Nada vencendo.</p>') +
                '</div>' +

                '<div class="bg-white rounded shadow p-3">' +
                    '<h3 class="font-bold text-sm mb-2">Produtos com estoque baixo</h3>' +
                    (estoqueBaixo.length ? estoqueBaixo.slice(0, 8).map(linhaEstoqueHtml).join("") : '<p class="text-xs text-gray-500">Nenhum produto abaixo do mínimo.</p>') +
                '</div>';

            gid("btn-dash-bkp").onclick = function () { if (typeof window.exportarBackup !== "function") return mostrarAlerta("Backup indisponível: o módulo de Configurações não carregou.", "erro");
                Promise.resolve().then(window.exportarBackup).catch(function (e) {
                    console.error(e);
                    mostrarAlerta("Erro ao gerar o backup: " + e.message, "erro");
                }); };
            root.onclick = function (ev) {
                const b = ev.target.closest("[data-ir]");
                if (b && typeof mostrarAba === "function") mostrarAba(b.getAttribute("data-ir"));
            };
        }
    };

    if (typeof module !== "undefined" && module.exports) {
        module.exports = {
            somarDias: somarDias, estadoData: estadoData, calcularVencendo: calcularVencendo,
            resumoTexto: resumoTexto, produtosEstoqueBaixo: produtosEstoqueBaixo
        };
    }
})();
