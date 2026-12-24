/* =====================================================================
   aristidesbp_caixa — mod_entregas.js
   Módulo: Controle de Entregas e Recebimentos (pendente -> entregue -> concluído)
   Registro no roteador: window.ERP_MODULOS.ent
   Padrão: Plug & Play (IIFE) + Zero Trust
   ===================================================================== */
(function () {
    "use strict";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: RÓTULOS E TRANSIÇÕES DE STATUS      */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function statusDe(x) {
        return x.status || "concluido";
    }

    function atualizarBadgeMenu() {
        const tab = gid("tab-ent");
        if (!tab) return;
        const abertos = (fin.pedidos || []).filter(function (x) {
            const s = statusDe(x);
            return s === "pendente" || s === "entregue";
        }).length;
        tab.textContent = "📦 Entregas" + (abertos ? " (" + abertos + ")" : "");
    }

    async function alterarPedido(id, fn) {
        const x = (fin.pedidos || []).find(function (p) { return String(p.id) === String(id); });
        if (!x) return mostrarAlerta("Pedido não encontrado.", "erro");
        fn(x);
        await salvarFin();
        entRender();
    }

    async function confirmarEntrega(id) {
        await alterarPedido(id, function (x) {
            x.status = x.pago ? "concluido" : "entregue"; /* pago adiantado: não há o que receber */
            x.entregueEm = new Date().toISOString();
            if (!x.baixa) {
                baixarEstoque(x.itens || [], -1, "Pedido #" + x.id);
                x.baixa = true;
            }
        });
        mostrarAlerta("Entrega confirmada! Estoque baixado.", "sucesso");
    }

    async function confirmarRecebimento(id) {
        const sel = gid("ent-forma-" + id);
        const forma = sel ? sel.value : "Dinheiro";
        const t = turnoAberto();
        if (forma === "Dinheiro" && !t && !confirm("Nenhum turno aberto: este dinheiro NÃO vai entrar no fechamento do caixa.\n\nPara contar, cancele e abra o turno no Controle de caixa. Confirmar mesmo assim?")) return;
        await alterarPedido(id, function (x) {
            x.status = "concluido";
            x.forma = forma;
            x.pagoEm = new Date().toISOString();
            x.turno = t ? t.id : null; /* liga o dinheiro ao caixa que o recebeu */
        });
        mostrarAlerta("Recebimento confirmado (" + forma + ")!", "sucesso");
    }

    async function cancelarPedido(id) {
        if (!confirm("Cancelar este pedido? Se já houve baixa de estoque, os itens serão estornados.")) return;
        /* Entrega paga adiantada em dinheiro com o turno já fechado: a devolução sai do turno aberto agora */
        const ped = (fin.pedidos || []).find(function (p) { return String(p.id) === String(id); }), t = turnoAberto();
        const devolver = ped && ped.pago && ped.forma === "Dinheiro" && !(fin.turnos || []).some(function (k) { return k.id === ped.turno && !k.fim; });
        if (devolver && !t) return mostrarAlerta("O turno deste pagamento já foi fechado. Abra um turno para devolver o dinheiro.", "erro");
        if (devolver) fin.saidas.push({ id: novoId(), dev: DEV_ID, turno: t.id, data: new Date().toISOString(), valor: ped.total, motivo: "Devolução do pedido #" + ped.id, estorno: true });
        await alterarPedido(id, function (x) {
            if (x.baixa) {
                baixarEstoque(x.itens || [], 1, "Cancelamento #" + x.id);
                x.baixa = false;
            }
            x.status = "cancelado";
        });
        mostrarAlerta("Pedido cancelado." + (ped && ped.pago ? " Devolva ao cliente " + moeda(ped.total) + " (" + ped.forma + ")." : ""), "sucesso");
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: RENDERIZAÇÃO DA LISTA E FILTROS     */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function entRender() {
        atualizarBadgeMenu();
        const box = gid("ent-lista");
        if (!box) return;

        const de = gid("ent-de").value;
        const ate = gid("ent-ate").value;
        const modo = gid("ent-status").value;
        const q = gid("ent-busca").value.trim().toLowerCase();
        const ini = de ? new Date(de + "T00:00:00") : null;
        const fim = ate ? new Date(ate + "T23:59:59.999") : null;

        const lista = (fin.pedidos || []).filter(function (x) {
            const s = statusDe(x), d = new Date(x.data);
            if (modo === "abertos" ? !(s === "pendente" || s === "entregue") : (modo !== "todos" && s !== modo)) return false;
            if ((ini && d < ini) || (fim && d > fim)) return false;
            const txt = ("#" + x.id + " " + (x.cliente || "") + " " + (x.endereco || "") + " " + (x.cep || "") + " " +
                (x.itens || []).map(function (i) { return i.nome; }).join(" ") + " " + (x.forma || "") + " " + rotuloStatus(x)).toLowerCase();
            return !q || txt.indexOf(q) !== -1;
        });

        const htmlItens = lista.slice().reverse().slice(0, 100).map(function (x) {
            const id = esc(x.id), s = statusDe(x), aberto = s === "pendente" || s === "entregue";
            const acaoPrincipal = !aberto ? "" : (s === "entregue"
                ? '<select id="ent-forma-' + id + '" class="border rounded p-1 text-sm bg-white"><option>Dinheiro</option><option>Pix</option><option>Cartão</option></select>' +
                  '<button type="button" data-ent-receber="' + id + '" class="bg-green-600 text-white px-3 py-1 rounded text-sm font-bold">💰 Confirmar recebimento</button>'
                : '<button type="button" data-ent-entregar="' + id + '" class="bg-adminDark text-white px-3 py-1 rounded text-sm font-bold">🚚 Confirmar entrega</button>');

            return '<div class="bg-white rounded shadow p-4 mb-3 border-l-4 ' + (s === "concluido" ? "border-green-600" : s === "cancelado" ? "border-gray-400" : "border-amber-500") + '">' +
                '<div class="flex flex-wrap items-center gap-2">' +
                    '<b>#' + id + '</b> • <b>' + moeda(x.total) + '</b> ' +
                    '<span class="text-xs font-bold">' + esc(rotuloStatus(x)) + '</span> ' +
                    '<span class="text-xs text-gray-400">' + esc(new Date(x.data).toLocaleString("pt-BR")) + '</span>' +
                '</div>' +
                '<p class="text-sm mt-1">' + esc(x.cliente || "Sem nome") + ' • ' + esc(x.endereco || "") + ' ' + esc(x.cep || "") + '</p>' +
                '<p class="text-xs text-gray-500 mt-1">' + (x.itens || []).map(function (i) { return (Number(i.qtd) || 0) + "x " + esc(i.nome); }).join(", ") + '</p>' +
                (x.trocoPara && aberto ? '<p class="text-xs text-green-700 font-bold mt-1">💵 Troco para ' + moeda(x.trocoPara) + ' (levar ' + moeda(Math.max(0, x.trocoPara - x.total)) + ')</p>' : '') +
                (x.agenda ? '<p class="text-xs text-blue-700 font-bold mt-1">📅 ' + esc(x.agenda) + '</p>' : '') +
                (x.obs ? '<p class="text-xs text-amber-700 font-bold mt-1">📝 ' + esc(x.obs) + '</p>' : '') +
                '<div class="flex flex-wrap items-center gap-2 mt-3">' +
                    acaoPrincipal +
                    '<button type="button" data-ent-cupom="' + id + '" class="text-xs bg-gray-200 px-3 py-1 rounded font-bold">🧾 Cupom</button>' +
                    (aberto ? '<button type="button" data-ent-cancelar="' + id + '" class="text-red-600 text-sm font-bold px-2">Cancelar</button>' : '') +
                '</div></div>';
        }).join("");

        box.innerHTML =
            '<p class="text-xs text-gray-500 mb-2">' + lista.length + ' pedido(s) no filtro</p>' +
            (htmlItens || '<p class="bg-white rounded shadow p-6 text-center text-sm text-gray-500">Nenhum pedido encontrado neste filtro.</p>') +
            (lista.length > 100 ? '<p class="text-xs text-gray-500 mt-1">Mostrando 100: refine o filtro.</p>' : '');
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: REGISTRO NO ROTEADOR (ERP_MODULOS)  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    window.ERP_MODULOS.ent = {
        desenhar: function (root) {
            root.innerHTML =
                '<h2 class="text-lg font-bold text-gray-700 mb-1">📦 Entregas e recebimentos</h2>' +
                '<p class="text-xs text-gray-500 mb-3">Pedidos do WhatsApp e entregas do PDV ficam aqui até confirmar a entrega e o recebimento. Só os concluídos entram nos totais do Controle de caixa.</p>' +
                '<div class="bg-white rounded shadow p-4 mb-3 flex flex-wrap items-end gap-3">' +
                    '<div><label class="block text-xs font-bold mb-1">Data início</label><input type="date" id="ent-de" class="border rounded p-2 text-sm"></div>' +
                    '<div><label class="block text-xs font-bold mb-1">Data final</label><input type="date" id="ent-ate" class="border rounded p-2 text-sm"></div>' +
                    '<select id="ent-status" class="border rounded p-2 text-sm bg-white"><option value="abertos">Em aberto</option><option value="todos">Todos</option><option value="concluido">Concluídos</option><option value="cancelado">Cancelados</option></select>' +
                    '<input id="ent-busca" placeholder="Buscar pedido, cliente, endereço, item..." class="border rounded p-2 text-sm flex-1">' +
                    '<button id="btn-ent-limpar" type="button" class="text-sm text-gray-600 underline">Limpar</button>' +
                '</div>' +
                '<div id="ent-lista"></div>';

            gid("ent-de").onchange = entRender;
            gid("ent-ate").onchange = entRender;
            gid("ent-status").onchange = entRender;
            gid("ent-busca").oninput = entRender;
            gid("btn-ent-limpar").onclick = function () {
                gid("ent-de").value = "";
                gid("ent-ate").value = "";
                gid("ent-busca").value = "";
                gid("ent-status").value = "abertos";
                entRender();
            };

            gid("ent-lista").onclick = function (ev) {
                const bEnt = ev.target.closest("[data-ent-entregar]");
                if (bEnt) return confirmarEntrega(bEnt.getAttribute("data-ent-entregar"));
                const bRec = ev.target.closest("[data-ent-receber]");
                if (bRec) return confirmarRecebimento(bRec.getAttribute("data-ent-receber"));
                const bCan = ev.target.closest("[data-ent-cancelar]");
                if (bCan) return cancelarPedido(bCan.getAttribute("data-ent-cancelar"));
                const bCup = ev.target.closest("[data-ent-cupom]");
                if (bCup) {
                    if (typeof window.imprimirCupom === "function") window.imprimirCupom("p", bCup.getAttribute("data-ent-cupom"));
                    else mostrarAlerta("Módulo Controle de caixa (mod_09_financeiro.js) não carregado para imprimir cupom.", "erro");
                }
            };

            entRender();
        }
    };
})();
