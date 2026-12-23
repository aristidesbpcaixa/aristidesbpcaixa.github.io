/* =====================================================================
   aristidesbp_caixa — mod_clientes.js
   Módulo: Cadastro de Clientes, Histórico de Pedidos/PDV e WhatsApp
   Registro no roteador: window.ERP_MODULOS.clientes
   Padrão: Plug & Play (IIFE) + Zero Trust
   ===================================================================== */
(function () {
    "use strict";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: UTILITÁRIOS E RESUMO DO CLIENTE     */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function resumoCliente(c) {
        const ped = (fin.pedidos || []).filter(function (x) {
            return x.clienteId === c.id && (x.status || "concluido") === "concluido";
        });
        const vd = (fin.vendas || []).filter(function (v) {
            return v.clienteId === c.id && vendaValida(v);
        });
        const dt = ped.map(function (x) { return x.data; }).concat(vd.map(function (v) { return v.data; })).sort();
        const total = ped.reduce(function (a, x) { return a + (Number(x.total) || 0); }, 0) +
                      vd.reduce(function (a, v) { return a + (Number(v.total) || 0); }, 0);
        return { n: ped.length + vd.length, total: total, ultima: dt.length ? dt[dt.length - 1] : "" };
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: MODAL, CRUD E WHATSAPP SEGURO       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function clienteFechar() {
        const m = gid("modal-cliente");
        if (!m) return;
        m.classList.add("hidden");
        m.classList.remove("flex");
    }

    function clienteAbrir(id) {
        const cid = Number(id) || 0;
        const c = (catalogoAtual.clientes || []).find(function (x) { return Number(x.id) === cid; }) || {
            id: 0, nome: "", telefone: "", endereco: "", cep: "", email: "", obs: ""
        };

        gid("cli-id").value = c.id || "";
        gid("cli-titulo").textContent = c.id ? "Editar cliente" : "Novo cliente";
        gid("cli-nome").value = c.nome || "";
        gid("cli-tel").value = c.telefone ? fmtTel(c.telefone) : "";
        gid("cli-end").value = c.endereco || "";
        gid("cli-cep").value = c.cep || "";
        gid("cli-email").value = c.email || "";
        gid("cli-obs").value = c.obs || "";

        const hist = c.id
            ? (fin.pedidos || []).filter(function (x) { return x.clienteId === c.id; }).map(function (x) {
                return { d: x.data, t: "Pedido #" + x.id + " • " + moeda(x.total) + " • " + rotuloStatus(x) };
              }).concat((fin.vendas || []).filter(function (v) { return v.clienteId === c.id; }).map(function (v) {
                return { d: v.data, t: "Venda PDV • " + moeda(v.total) + " • " + (v.forma || "") + (vendaValida(v) ? "" : " • ✖ cancelada") };
              })).sort(function (a, b) { return a.d < b.d ? 1 : -1; })
            : [];

        gid("cli-hist").innerHTML = hist.length
            ? hist.slice(0, 30).map(function (x) {
                return '<p class="border-b py-1">' + esc(new Date(x.d).toLocaleDateString("pt-BR")) + " • " + esc(x.t) + "</p>";
              }).join("")
            : '<p class="text-gray-400">Sem histórico ainda.</p>';

        gid("btn-cli-excluir").classList.toggle("hidden", !c.id);
        const m = gid("modal-cliente");
        m.classList.remove("hidden");
        m.classList.add("flex");
    }

    async function clienteSalvar() {
        const nome = gid("cli-nome").value.trim();
        if (!nome) return mostrarAlerta("Informe o nome do cliente.", "erro");

        const id = parseInt(gid("cli-id").value, 10) || 0;
        const dados = {
            nome: nome.slice(0, 80),
            telefone: gid("cli-tel").value.replace(/\D/g, "").slice(0, 15),
            endereco: gid("cli-end").value.trim().slice(0, 200),
            cep: gid("cli-cep").value.trim().slice(0, 9),
            email: gid("cli-email").value.trim().slice(0, 100),
            obs: gid("cli-obs").value.trim().slice(0, 500),
            atualizadoEm: Date.now()
        };

        const c = (catalogoAtual.clientes || []).find(function (x) { return Number(x.id) === id; });
        if (c) {
            Object.assign(c, dados);
        } else {
            catalogoAtual.clientes.push(Object.assign({ id: novoId(), criadoEm: new Date().toISOString() }, dados));
        }

        await salvarNoIndexedDB(catalogoAtual);
        clienteFechar();
        clientesRender();
        mostrarAlerta("Cliente salvo com sucesso!", "sucesso");
    }

    async function clienteExcluir() {
        const id = parseInt(gid("cli-id").value, 10);
        if (!id || !confirm("Excluir este contato? Os pedidos e vendas já registrados continuam no Controle de caixa.")) return;
        catalogoAtual.clientes = (catalogoAtual.clientes || []).filter(function (x) { return Number(x.id) !== id; });
        catalogoAtual.removidos["c" + id] = Date.now();
        await salvarNoIndexedDB(catalogoAtual);
        clienteFechar();
        clientesRender();
        mostrarAlerta("Cliente excluído.", "sucesso");
    }

    function clienteWhats() {
        const d = gid("cli-tel").value.replace(/\D/g, "");
        if (d.length < 10) return mostrarAlerta("Cliente sem número de WhatsApp válido.", "erro");
        const num = d.length <= 11 ? "55" + d : d;
        window.open("https://wa.me/" + num, "_blank", "noopener,noreferrer");
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: LISTA E RENDERIZAÇÃO (ERP_MODULOS)  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function clientesRender() {
        const box = gid("cli-lista");
        if (!box) return;
        const q = (gid("cli-busca") ? gid("cli-busca").value : "").trim().toLowerCase();
        const lista = (catalogoAtual.clientes || []).slice().sort(function (a, b) {
            return String(a.nome || "").localeCompare(String(b.nome || ""));
        });
        const filtrados = lista.filter(function (c) {
            return !q || (c.nome + " " + c.telefone + " " + c.endereco).toLowerCase().indexOf(q) !== -1;
        });

        box.innerHTML = filtrados.length ? filtrados.map(function (c) {
            const r = resumoCliente(c);
            return '<div class="p-3 flex items-center justify-between gap-2 hover:bg-gray-50">' +
                '<div class="min-w-0">' +
                    '<b class="text-sm text-gray-800 block truncate">' + esc(c.nome) + '</b>' +
                    '<p class="text-xs text-gray-500">' + esc(fmtTel(c.telefone) || "Sem telefone") +
                        (r.n ? " • " + r.n + " pedido(s) • " + moeda(r.total) + " • última " + esc(new Date(r.ultima).toLocaleDateString("pt-BR")) : " • sem pedidos") +
                    '</p>' +
                '</div>' +
                '<button type="button" data-cli-abrir="' + Number(c.id) + '" class="text-blue-600 font-bold text-sm px-3 py-1 flex-none">Abrir</button>' +
            '</div>';
        }).join("") : '<p class="p-6 text-center text-gray-500 text-sm">Nenhum cliente encontrado.</p>';
    }

    window.ERP_MODULOS.clientes = {
        desenhar: function (root) {
            root.innerHTML =
                '<div class="flex justify-between items-center mb-2">' +
                    '<h2 class="text-lg font-bold text-gray-700">👥 Clientes</h2>' +
                    '<button id="btn-cli-novo" type="button" class="bg-adminRed text-white px-4 py-2 rounded shadow font-bold text-sm">+ Novo cliente</button>' +
                '</div>' +
                '<p class="text-xs text-gray-500 mb-3">Contatos e histórico de pedidos/PDV. Guarde apenas o necessário com consentimento (LGPD); o backup local contém estes dados.</p>' +
                '<input id="cli-busca" placeholder="Buscar por nome, telefone ou endereço" class="w-full border rounded p-2 text-sm bg-white mb-3">' +
                '<div id="cli-lista" class="bg-white rounded-lg shadow divide-y"></div>' +

                /* Modal Cliente */
                '<div id="modal-cliente" class="fixed inset-0 bg-black/70 z-50 hidden flex-col justify-center items-center p-4">' +
                    '<div class="bg-white w-full max-w-lg rounded-xl shadow-2xl flex flex-col max-h-full">' +
                        '<div class="flex justify-between items-center p-4 border-b">' +
                            '<h3 id="cli-titulo" class="text-lg font-bold">Cliente</h3>' +
                            '<button id="btn-cli-x" type="button" class="text-gray-500 text-xl px-2 font-bold">✕</button>' +
                        '</div>' +
                        '<div class="p-4 overflow-y-auto space-y-3">' +
                            '<input type="hidden" id="cli-id">' +
                            '<input id="cli-nome" placeholder="Nome *" class="w-full border rounded p-2 text-sm">' +
                            '<input id="cli-tel" inputmode="tel" placeholder="WhatsApp com DDD" class="w-full border rounded p-2 text-sm">' +
                            '<input id="cli-end" placeholder="Endereço" class="w-full border rounded p-2 text-sm">' +
                            '<div class="grid grid-cols-2 gap-3">' +
                                '<input id="cli-cep" inputmode="numeric" placeholder="CEP" class="border rounded p-2 text-sm">' +
                                '<input id="cli-email" type="email" placeholder="E-mail" class="border rounded p-2 text-sm">' +
                            '</div>' +
                            '<textarea id="cli-obs" rows="2" placeholder="Observações (preferências, detalhes...)" class="w-full border rounded p-2 text-sm"></textarea>' +
                            '<div><b class="text-sm">Histórico</b><div id="cli-hist" class="text-xs text-gray-600 mt-1 space-y-1"></div></div>' +
                        '</div>' +
                        '<div class="p-4 border-t bg-gray-50 flex flex-wrap justify-end gap-2 rounded-b-xl">' +
                            '<button id="btn-cli-excluir" type="button" class="px-3 py-2 text-red-600 text-sm font-bold">Excluir</button>' +
                            '<button id="btn-cli-whats" type="button" class="px-3 py-2 bg-green-600 text-white rounded text-sm font-bold">💬 WhatsApp</button>' +
                            '<button id="btn-cli-salvar" type="button" class="px-4 py-2 bg-adminRed text-white rounded text-sm font-bold">💾 Salvar</button>' +
                        '</div>' +
                    '</div>' +
                '</div>';

            gid("btn-cli-novo").onclick = function () { clienteAbrir(0); };
            gid("cli-busca").oninput = clientesRender;
            gid("cli-lista").onclick = function (ev) {
                const b = ev.target.closest("[data-cli-abrir]");
                if (b) clienteAbrir(b.getAttribute("data-cli-abrir"));
            };
            gid("btn-cli-x").onclick = clienteFechar;
            gid("btn-cli-excluir").onclick = clienteExcluir;
            gid("btn-cli-whats").onclick = clienteWhats;
            gid("btn-cli-salvar").onclick = clienteSalvar;

            clientesRender();
        }
    };
})();
