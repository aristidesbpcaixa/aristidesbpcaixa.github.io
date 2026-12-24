/* =====================================================================
   aristidesbp_caixa — mod_financeiro.js
   Módulo: Controle de caixa — Turnos, Resumo por Período, Cupom e Exportação XML NF-e
   Registro no roteador: window.ERP_MODULOS.fin
   Padrão: Plug & Play (IIFE) + Zero Trust
   ===================================================================== */
(function () {
    "use strict";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: CÁLCULOS E UTILITÁRIOS FINANCEIROS  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function somaForma(vendas, forma) {
        return (vendas || []).filter(function (v) { return vendaValida(v) && v.forma === forma; }).reduce(function (a, v) { return a + (Number(v.total) || 0); }, 0);
    }

    function somaSaidas(t) {
        return (fin.saidas || []).filter(function (x) { return x.turno === t.id; }).reduce(function (a, x) { return a + (Number(x.valor) || 0); }, 0);
    }

    /* Entregas pagas em dinheiro durante o turno: na entrega ou adiantado no balcão */
    function somaEntregas(t) {
        return (fin.pedidos || []).filter(function (x) {
            return x.turno === t.id && x.forma === "Dinheiro" && ((x.status || "concluido") === "concluido" || (x.pago && x.status !== "cancelado"));
        }).reduce(function (a, x) { return a + (Number(x.total) || 0); }, 0);
    }

    function somaTotal(arr) {
        return (arr || []).filter(vendaValida).reduce(function (s, v) { return s + (Number(v.total) || 0); }, 0);
    }

    function xe(t) {
        return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: ABERTURA E FECHAMENTO DE TURNO      */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    async function abrirTurno() {
        if (turnoAberto()) return mostrarAlerta("Já existe um turno aberto.", "erro");
        const fundo = parseFloat(gid("fin-fundo").value) || 0;
        fin.turnos.push({
            id: novoId(),
            dev: DEV_ID,
            inicio: new Date().toISOString(),
            fundo: fundo
        });
        await salvarFin();
        finRender();
        mostrarAlerta("Turno aberto!", "sucesso");
    }

    async function fecharTurno() {
        const t = turnoAberto();
        if (!t) return mostrarAlerta("Nenhum turno aberto.", "erro");
        const txt = gid("fin-contado").value.trim(), contado = parseFloat(txt);
        if (!txt || !(contado >= 0)) return mostrarAlerta("Conte o dinheiro da gaveta e digite o valor (se estiver vazia, digite 0).", "erro");
        const vs = fin.vendas.filter(function (v) { return v.turno === t.id; });
        const esperado = Math.round((t.fundo + somaForma(vs, "Dinheiro") + somaEntregas(t) - somaSaidas(t)) * 100) / 100;
        const dif = Math.round((contado - esperado) * 100) / 100;
        if (!confirm("Fechar o turno?\n\nEsperado: " + moeda(esperado) + "\nContado: " + moeda(contado) + "\nDiferença: " + moeda(dif) + "\n\nDepois de fechado, o turno não pode ser alterado.")) return;
        t.fim = new Date().toISOString();
        t.vendasDinheiro = somaForma(vs, "Dinheiro");
        t.sangrias = somaSaidas(t);
        t.entregasDinheiro = somaEntregas(t);
        t.esperado = esperado;
        t.contado = contado;
        t.diferenca = dif;
        await salvarFin();
        finRender();
        mostrarAlerta("Turno fechado! Diferença: " + moeda(t.diferenca), "sucesso");
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2B: CANCELAMENTO DE VENDA E TURNO DE OUTRO APARELHO */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let cancelando = false;
    async function cancelarVenda(id) {
        const v = (fin.vendas || []).find(function (x) { return String(x.id) === String(id); });
        if (!v || !vendaValida(v) || cancelando) return;
        const t = turnoAberto(), dinheiro = v.forma === "Dinheiro", outroTurno = !t || t.id !== v.turno;
        const jaFechado = !(fin.turnos || []).some(function (x) { return x.id === v.turno && !x.fim; });
        if (dinheiro && outroTurno && jaFechado && !t) return mostrarAlerta("O turno desta venda já foi fechado. Abra um turno para devolver o dinheiro.", "erro");
        const saiDaGaveta = dinheiro && outroTurno && jaFechado;
        const motivo = prompt("Cancelar a venda de " + moeda(v.total) + " (" + v.forma + ")?\nO estoque volta" + (saiDaGaveta ? " e o dinheiro sai do turno aberto agora" : "") + ".\n\nDigite o motivo:", "");
        if (motivo === null) return;
        cancelando = true;
        try {
            v.status = "cancelada";
            v.canceladaEm = new Date().toISOString();
            v.motivoCancel = motivo.trim().slice(0, 200) || "Sem motivo informado";
            baixarEstoque(v.itens || [], 1, "Cancelamento da venda " + v.id);
            if (saiDaGaveta) fin.saidas.push({ id: novoId(), dev: DEV_ID, turno: t.id, data: v.canceladaEm, valor: v.total, motivo: "Devolução da venda " + v.id, estorno: true });
            await salvarFin();
            finRender();
            mostrarAlerta("Venda cancelada e estoque devolvido.", "sucesso");
        } catch (e) {
            console.error(e);
            mostrarAlerta("Erro ao cancelar a venda: " + e.message, "erro");
        } finally { cancelando = false; }
    }

    /* Turno que ficou aberto em outro aparelho (ou neste, antes de limpar o navegador) */
    async function assumirTurno(id) {
        const t = (fin.turnos || []).find(function (x) { return String(x.id) === String(id) && !x.fim; });
        if (!t || turnoAberto()) return;
        if (!confirm("Assumir este turno neste aparelho?\n\nFaça isso só se o outro aparelho não for mais fechar este caixa.")) return;
        t.assumidoPor = DEV_ID;
        await salvarFin();
        finRender();
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: FILTROS DE PERÍODO E LINHAS         */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function finDados() {
        const de = gid("fin-de") ? gid("fin-de").value : "";
        const ate = gid("fin-ate") ? gid("fin-ate").value : "";
        const ini = de ? new Date(de + "T00:00:00") : null;
        const fimD = ate ? new Date(ate + "T23:59:59.999") : null;
        const dentro = function (iso) {
            const d = new Date(iso);
            return (!ini || d >= ini) && (!fimD || d <= fimD);
        };
        return {
            filtrado: !!(de || ate),
            rotulo: (de ? ini.toLocaleDateString("pt-BR") : "início") + " a " + (ate ? new Date(ate + "T00:00:00").toLocaleDateString("pt-BR") : "hoje"),
            vs: (fin.vendas || []).filter(function (v) { return dentro(v.data); }),
            ps: (fin.pedidos || []).filter(function (x) { return dentro(x.data); }),
            ts: (fin.turnos || []).filter(function (x) { return x.fim && dentro(x.fim); }),
            ss: (fin.saidas || []).filter(function (x) { return dentro(x.data); })
        };
    }

    function finLinhas() {
        const P = finDados();
        const q = gid("fin-busca") ? gid("fin-busca").value.trim().toLowerCase() : "";
        const L = function (t) { return new Date(t).toLocaleString("pt-BR"); };
        const lin = function (t, extra) { return '<p class="text-sm border-b py-1 flex flex-wrap items-center justify-between gap-2"><span>' + esc(t) + '</span>' + (extra || "") + '</p>'; };
        const btn = function (k, id) { return '<button type="button" data-cupom-tipo="' + k + '" data-cupom-id="' + esc(id) + '" class="text-xs bg-gray-200 px-2 py-1 rounded font-bold">🧾 Cupom</button>'; };
        const mk = function (arr, fn) {
            return arr.map(function (x) { const r = fn(x); r.ref = x; return r; }).filter(function (r) {
                return !q || r.txt.toLowerCase().indexOf(q) !== -1;
            });
        };
        return {
            P: P,
            turnos: mk(P.ts, function (x) {
                const t = L(x.fim) + " • esperado " + moeda(x.esperado) + " • contado " + moeda(x.contado) + " • dif. " + moeda(x.diferenca);
                return { txt: t, html: lin(t) };
            }),
            pedidos: mk(P.ps, function (x) {
                const t = "#" + x.id + " • " + (x.cliente || "") + " • " + moeda(x.total) + " • " + L(x.data) + " • " + rotuloStatus(x);
                return { txt: t, html: lin(t, btn("p", x.id)) };
            }),
            entradas: mk(P.vs, function (v) {
                const t = L(v.data) + " • " + v.forma + " • " + (v.itens || []).map(function (i) { return i.qtd + "x " + i.nome; }).join(", ") + " • " + moeda(v.total) + (vendaValida(v) ? "" : " • ✖ CANCELADA: " + (v.motivoCancel || ""));
                return { txt: t, html: lin(t, btn("v", v.id) + (vendaValida(v) ? '<button type="button" data-venda-cancelar="' + esc(v.id) + '" class="text-xs text-red-600 font-bold px-2 py-1">Cancelar venda</button>' : "")) };
            }),
            saidas: mk(P.ss, function (x) {
                const t = L(x.data) + " • " + x.motivo + " • " + moeda(x.valor);
                return { txt: t, html: lin(t) };
            })
        };
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: IMPRESSÃO (CUPOM/PERÍODO) E XML NF-E*/
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function imprimirHTML(html) {
        const f = document.createElement("iframe");
        f.style.cssText = "position:fixed;width:0;height:0;border:0;";
        document.body.appendChild(f);
        f.contentDocument.open();
        f.contentDocument.write(html);
        f.contentDocument.close();
        f.contentWindow.focus();
        f.contentWindow.print();
        setTimeout(function () { f.remove(); }, 60000);
    }

    function imprimirCupom(tipo, id) {
        const c = catalogoAtual.config;
        const L = function (t) { return new Date(t).toLocaleString("pt-BR"); };
        const d = tipo === "v"
            ? (fin.vendas || []).find(function (v) { return String(v.id) === String(id); })
            : (fin.pedidos || []).find(function (x) { return String(x.id) === String(id); });
        if (!d) return mostrarAlerta("Registro não encontrado para cupom.", "erro");

        const itens = d.itens || [];
        const html = "<html><head><meta charset='utf-8'><title>Cupom</title><style>body{font-family:monospace;font-size:12px;width:72mm;margin:0 auto;padding:4px}table{width:100%}td:last-child{text-align:right}hr{border:0;border-top:1px dashed #000}</style></head><body>" +
            "<b>" + esc(c.nomeLoja) + "</b><br>" + esc(c.endereco) + " " + esc(c.cep) + (c.cnpj ? "<br>CNPJ " + esc(c.cnpj) : "") + "<hr>" +
            L(d.data) + "<br>" + (tipo === "p" ? "Pedido #" + esc(d.id) : "Venda #" + esc(d.id)) +
            (tipo === "p" ? "<br>Cliente: " + esc(d.cliente) + "<br>Entrega: " + esc(d.endereco) + " " + esc(d.cep) : "") +
            "<hr><table>" +
            itens.map(function (i) { return "<tr><td>" + (Number(i.qtd) || 0) + "x " + esc(i.nome) + "</td><td>" + moeda(i.preco * i.qtd) + "</td></tr>"; }).join("") +
            "</table>" + (d.obs ? "<hr>📝 " + esc(d.obs) : "") +
            "<hr><b>TOTAL " + moeda(d.total) + "</b><br>" +
            (d.status === "cancelada" || d.status === "cancelado" ? "<b>*** CANCELADO ***</b>" : tipo === "p" && (d.pago || (d.status || "concluido") === "concluido") ? "Pago" + (d.forma ? " em " + esc(d.forma) : "") : tipo === "v" ? esc(d.forma) + (d.forma === "Dinheiro" ? " • recebido " + moeda(d.recebido) + " • troco " + moeda(d.troco) : "") : "Pagamento na entrega/conferir" + (d.trocoPara ? "<br>Troco para " + moeda(d.trocoPara) : "")) +
            "<hr>Obrigado pela preferência!</body></html>";
        imprimirHTML(html);
    }

    function imprimirPeriodo() {
        const P = finDados();
        const L = function (t) { return new Date(t).toLocaleString("pt-BR"); };
        const tab = function (tit, cab, linhas) {
            return "<h3>" + tit + "</h3><table><tr>" + cab.map(function (c) { return "<th>" + c + "</th>"; }).join("") + "</tr>" +
                (linhas.length ? linhas.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>"; }).join("") : '<tr><td colspan="' + cab.length + '">Sem movimentação</td></tr>') +
                "</table>";
        };
        const conc = P.ps.filter(function (x) { return (x.status || "concluido") === "concluido"; });
        const html = "<html><head><meta charset='utf-8'><title>Movimentações</title><style>body{font-family:Arial,sans-serif;font-size:12px;padding:16px}table{width:100%;border-collapse:collapse;margin-bottom:12px}th,td{border:1px solid #999;padding:4px;text-align:left}h2,h3{margin:8px 0}</style></head><body>" +
            "<h2>" + esc(catalogoAtual.config.nomeLoja) + " — Movimentações</h2><p>Período: " + esc(P.rotulo) + " • Emitido em " + L(new Date()) + "</p>" +
            "<p><b>Vendas PDV:</b> " + moeda(somaTotal(P.vs)) + " (Dinheiro " + moeda(somaForma(P.vs, "Dinheiro")) + " • Pix " + moeda(somaForma(P.vs, "Pix")) + " • Cartão " + moeda(somaForma(P.vs, "Cartão")) + ")<br><b>Pedidos concluídos:</b> " + moeda(somaTotal(conc)) + "</p>" +
            tab("Vendas (PDV)", ["Data", "Forma", "Itens", "Total"], P.vs.map(function (v) { return [L(v.data), esc(v.forma) + (vendaValida(v) ? "" : " (CANCELADA)"), esc((v.itens || []).map(function (i) { return i.qtd + "x " + i.nome; }).join(", ")), moeda(v.total)]; })) +
            tab("Pedidos e entregas", ["Pedido", "Data", "Total"], P.ps.map(function (x) { return ["#" + esc(x.id), L(x.data), moeda(x.total)]; })) +
            tab("Turnos fechados", ["Fechamento", "Esperado", "Contado", "Diferença"], P.ts.map(function (x) { return [L(x.fim), moeda(x.esperado), moeda(x.contado), moeda(x.diferenca)]; })) +
            tab("Saídas", ["Data", "Motivo", "Valor"], P.ss.map(function (x) { return [L(x.data), esc(x.motivo), moeda(x.valor)]; })) +
            "</body></html>";
        imprimirHTML(html);
    }

    function exportarXMLFiltrado() {
        const Lh = finLinhas(), tipo = gid("fin-tipo").value, c = catalogoAtual.config, docs = [];
        if (!tipo || tipo === "entradas") {
            Lh.entradas.filter(function (r) { return vendaValida(r.ref); }).forEach(function (r) { docs.push({ data: r.ref.data, forma: r.ref.forma, total: r.ref.total, itens: r.ref.itens || [], cliente: "" }); });
        }
        if (!tipo || tipo === "pedidos") {
            Lh.pedidos.forEach(function (r) {
                if (r.ref.itens && r.ref.itens.length && (r.ref.status || "concluido") === "concluido") {
                    docs.push({ data: r.ref.pagoEm || r.ref.data, forma: r.ref.forma || "Outros", total: r.ref.total, itens: r.ref.itens, cliente: r.ref.cliente || "" });
                }
            });
        }
        if (!docs.length) return mostrarAlerta("Nada para exportar: use entradas ou pedidos concluídos com itens.", "erro");

        const dig = function (t) { return String(t || "").replace(/\D/g, ""); };
        const pag = { Dinheiro: "01", Pix: "17", "Cartão": "03", Outros: "99" };
        let semNCM = 0;
        let x = '<?xml version="1.0" encoding="UTF-8"?>\n<!-- aristidesbp_caixa: XML apenas para conferência (sem assinatura, tpAmb 2). Não substitui NF-e oficial. -->\n<enviNFe xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><idLote>1</idLote>';

        docs.forEach(function (d, k) {
            x += '<NFe><infNFe versao="4.00"><ide><natOp>VENDA</natOp><mod>55</mod><serie>1</serie><nNF>' + (k + 1) + '</nNF><dhEmi>' + dataHoraFuso(new Date(d.data)) + '</dhEmi><tpNF>1</tpNF><tpAmb>2</tpAmb><finNFe>1</finNFe></ide>' +
                '<emit><CNPJ>' + dig(c.cnpj) + '</CNPJ><xNome>' + xe(c.nomeLoja) + '</xNome><enderEmit><xLgr>' + xe(c.endereco) + '</xLgr><CEP>' + dig(c.cep) + '</CEP><UF>' + xe(c.uf) + '</UF></enderEmit><IE>' + dig(c.ie) + '</IE><CRT>' + xe(c.crt || "1") + '</CRT></emit>' +
                '<dest><xNome>' + xe(d.cliente || "CONSUMIDOR") + '</xNome></dest>';
            d.itens.forEach(function (i, n) {
                const p = catalogoAtual.produtos.find(function (q) { return q.id === i.id; }) || {};
                if (!p.ncm) semNCM++;
                const ean = /^\d{8,14}$/.test(p.codigo || "") ? p.codigo : "SEM GTIN";
                const un = xe(p.un || "UN"), vp = (i.preco * i.qtd).toFixed(2);
                x += '<det nItem="' + (n + 1) + '"><prod><cProd>' + xe(p.codigo || i.id || n + 1) + '</cProd><cEAN>' + ean + '</cEAN><xProd>' + xe(i.nome) + '</xProd><NCM>' + xe(p.ncm || "00000000") + '</NCM>' +
                    (p.cest ? '<CEST>' + xe(p.cest) + '</CEST>' : '') +
                    '<CFOP>' + xe(p.cfop || "5102") + '</CFOP><uCom>' + un + '</uCom><qCom>' + Number(i.qtd).toFixed(4) + '</qCom><vUnCom>' + Number(i.preco).toFixed(4) + '</vUnCom><vProd>' + vp + '</vProd><cEANTrib>' + ean + '</cEANTrib><uTrib>' + un + '</uTrib><qTrib>' + Number(i.qtd).toFixed(4) + '</qTrib><vUnTrib>' + Number(i.preco).toFixed(4) + '</vUnTrib><indTot>1</indTot></prod>' +
                    '<imposto><ICMS><ICMSSN102><orig>' + xe(p.orig || "0") + '</orig><CSOSN>' + xe(p.csosn || "102") + '</CSOSN></ICMSSN102></ICMS></imposto></det>';
            });
            x += '<total><ICMSTot><vProd>' + Number(d.total).toFixed(2) + '</vProd><vNF>' + Number(d.total).toFixed(2) + '</vNF></ICMSTot></total><pag><detPag><tPag>' + (pag[d.forma] || "99") + '</tPag><vPag>' + Number(d.total).toFixed(2) + '</vPag></detPag></pag></infNFe></NFe>';
        });
        x += '</enviNFe>';

        baixar(nomeVersao("vendas_nfe", "xml"), x);
        mostrarAlerta(docs.length + " documento(s) exportado(s)." + (semNCM ? " Atenção: " + semNCM + " item(ns) sem NCM." : ""), semNCM ? "erro" : "sucesso");
    }

    /* Exposição controlada para reuso no módulo de Entregas */
    window.imprimirCupom = imprimirCupom;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: RENDERIZAÇÃO DA TELA (ERP_MODULOS)  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function finRender() {
        const box = gid("fin-conteudo");
        if (!box) return;
        const t = turnoAberto();
        const antes = {}; /* a tela é refeita a cada busca: guarda o que já foi digitado */
        ["fin-fundo", "fin-contado"].forEach(function (id) { if (gid(id)) antes[id] = gid(id).value; });
        let h = "";
        if (!t) {
            h += '<div class="bg-white rounded shadow p-4 mb-3 border-l-4 border-green-600"><b>Nenhum turno aberto</b>' +
                '<input id="fin-fundo" type="number" step="0.01" placeholder="Fundo de caixa (R$)" class="w-full border rounded p-2 mt-2 text-sm">' +
                '<button id="btn-fin-abrir" type="button" class="bg-green-600 text-white font-bold px-4 py-2 rounded mt-2 text-sm">Abrir turno</button></div>';
        } else {
            const vs = fin.vendas.filter(function (v) { return v.turno === t.id; });
            const esp = t.fundo + somaForma(vs, "Dinheiro") + somaEntregas(t) - somaSaidas(t);
            h += '<div class="bg-white rounded shadow p-4 mb-3 border-l-4 border-adminRed"><b>Turno aberto</b> desde ' + esc(new Date(t.inicio).toLocaleString("pt-BR")) +
                '<p class="text-sm mt-1">Fundo: ' + moeda(t.fundo) + ' • Dinheiro: ' + moeda(somaForma(vs, "Dinheiro")) + ' • Pix: ' + moeda(somaForma(vs, "Pix")) + ' • Cartão: ' + moeda(somaForma(vs, "Cartão")) + ' • Entregas em dinheiro: ' + moeda(somaEntregas(t)) + '</p>' +
                '<p class="text-sm font-bold mt-1">Dinheiro esperado na gaveta: ' + moeda(esp) + ' (já descontadas as sangrias)</p>' +
                '<input id="fin-contado" type="number" step="0.01" placeholder="Dinheiro contado (R$)" class="w-full border rounded p-2 mt-2 text-sm">' +
                '<button id="btn-fin-fechar" type="button" class="bg-adminRed text-white font-bold px-4 py-2 rounded mt-2 text-sm">Conferir e fechar turno</button></div>';
        }

        (fin.turnos || []).filter(function (x) { return !x.fim && x !== t; }).forEach(function (x) {
            h += '<div class="bg-white rounded shadow p-3 mb-3 text-sm text-gray-600">Turno aberto em outro aparelho (' + esc(x.dev || "?") + ') desde ' + esc(new Date(x.inicio).toLocaleString("pt-BR")) +
                (t ? "" : ' <button type="button" data-turno-assumir="' + esc(x.id) + '" class="text-blue-600 font-bold underline">Assumir aqui</button>') + '</div>';
        });

        const Lh = finLinhas(), tipo = gid("fin-tipo").value, P = Lh.P;
        const conc = P.ps.filter(function (x) { return (x.status || "concluido") === "concluido"; });
        const totSaidas = P.ss.reduce(function (a, x) { return a + (Number(x.valor) || 0); }, 0);

        h += '<div class="bg-white rounded shadow p-4 mb-3"><b>Resumo (' + esc(P.rotulo) + ')</b>' +
            '<p class="text-sm mt-1">' + P.vs.filter(vendaValida).length + ' venda(s) PDV: <b>' + moeda(somaTotal(P.vs)) + '</b> • Dinheiro ' + moeda(somaForma(P.vs, "Dinheiro")) + ' • Pix ' + moeda(somaForma(P.vs, "Pix")) + ' • Cartão ' + moeda(somaForma(P.vs, "Cartão")) + '</p>' +
            '<p class="text-sm">' + conc.length + ' pedido(s) concluído(s): <b>' + moeda(somaTotal(conc)) + '</b> (' + (P.ps.length - conc.length) + ' em aberto/cancelado) • ' + P.ss.length + ' saída(s): <b>' + moeda(totSaidas) + '</b></p></div>';

        [["turnos", "Turnos fechados"], ["pedidos", "Pedidos e entregas"], ["entradas", "Entradas (PDV)"], ["saidas", "Saídas (sangrias)"]].forEach(function (sec) {
            if (tipo && tipo !== sec[0]) return;
            const rows = Lh[sec[0]].slice().reverse();
            h += '<div class="bg-white rounded shadow p-4 mb-3"><b>' + sec[1] + ' (' + rows.length + ')</b><div class="mt-2">' +
                (rows.slice(0, 100).map(function (r) { return r.html; }).join("") || '<p class="text-sm text-gray-500">Nada neste filtro.</p>') +
                (rows.length > 100 ? '<p class="text-xs text-gray-500 mt-1">Mostrando 100 de ' + rows.length + ': refine o filtro.</p>' : '') +
                '</div></div>';
        });

        box.innerHTML = h;
        Object.keys(antes).forEach(function (id) { if (gid(id)) gid(id).value = antes[id]; });
        if (gid("btn-fin-abrir")) gid("btn-fin-abrir").onclick = abrirTurno;
        if (gid("btn-fin-fechar")) gid("btn-fin-fechar").onclick = fecharTurno;
    }

    window.ERP_MODULOS.fin = {
        desenhar: function (root) {
            root.innerHTML =
                '<h2 class="text-lg font-bold text-gray-700 mb-3">🧮 Controle de caixa</h2>' +
                '<div class="bg-white rounded shadow p-4 mb-3 flex flex-wrap items-end gap-3">' +
                    '<div><label class="block text-xs font-bold mb-1">Data início</label><input type="date" id="fin-de" class="border rounded p-2 text-sm"></div>' +
                    '<div><label class="block text-xs font-bold mb-1">Data final</label><input type="date" id="fin-ate" class="border rounded p-2 text-sm"></div>' +
                    '<button id="btn-fin-limpar" type="button" class="text-sm text-gray-600 underline">Limpar</button>' +
                    '<select id="fin-tipo" class="border rounded p-2 text-sm bg-white"><option value="">Todos os tipos</option><option value="turnos">Turnos fechados</option><option value="pedidos">Pedidos e entregas</option><option value="entradas">Entradas</option><option value="saidas">Saídas</option></select>' +
                    '<input id="fin-busca" placeholder="Buscar..." class="border rounded p-2 text-sm flex-1">' +
                    '<button id="btn-fin-xml" type="button" class="bg-green-700 text-white px-4 py-2 rounded text-sm font-bold">📤 Exportar XML (NF-e)</button>' +
                    '<button id="btn-fin-imp" type="button" class="bg-adminDark text-white px-4 py-2 rounded text-sm font-bold">🖨️ Imprimir período</button>' +
                '</div>' +
                '<div id="fin-conteudo" class="mb-6"></div>';

            gid("fin-de").onchange = finRender;
            gid("fin-ate").onchange = finRender;
            gid("fin-tipo").onchange = finRender;
            gid("fin-busca").oninput = finRender;
            gid("btn-fin-limpar").onclick = function () { gid("fin-de").value = ""; gid("fin-ate").value = ""; gid("fin-busca").value = ""; finRender(); };
            gid("btn-fin-xml").onclick = exportarXMLFiltrado;
            gid("btn-fin-imp").onclick = imprimirPeriodo;
            gid("fin-conteudo").onclick = function (ev) {
                const c = ev.target.closest("[data-venda-cancelar]");
                if (c) return cancelarVenda(c.getAttribute("data-venda-cancelar"));
                const a = ev.target.closest("[data-turno-assumir]");
                if (a) return assumirTurno(a.getAttribute("data-turno-assumir"));
                const b = ev.target.closest("[data-cupom-id]");
                if (b) imprimirCupom(b.getAttribute("data-cupom-tipo"), b.getAttribute("data-cupom-id"));
            };

            finRender();
        }
    };
})();
