/* =====================================================================
   aristidesbp_caixa — mod_loja.js
   Módulo: Dados da Loja (Identidade, Contatos, Pix, Fiscal, Banner e Logo)
   Registro no roteador: window.ERP_MODULOS.cfg
   Padrão: Plug & Play (IIFE) + Zero Trust
   ===================================================================== */
(function () {
    "use strict";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: UTILITÁRIOS DE PRÉVIA E IMAGENS     */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const CAMPOS_LOJA = [
        ["cfg-nome", "nomeLoja"],
        ["cfg-subtitulo", "subtitulo"],
        ["cfg-whats", "whatsapp"],
        ["cfg-cep", "cep"],
        ["cfg-endereco", "endereco"],
        ["cfg-pix", "pixChave"],
        ["cfg-pixcidade", "pixCidade"],
        ["cfg-cnpj", "cnpj"],
        ["cfg-ie", "ie"],
        ["cfg-uf", "uf"],
        ["cfg-crt", "crt"],
        ["cfg-sobre", "sobre"],
        ["cfg-email", "email"],
        ["cfg-instagram", "instagram"],
        ["cfg-horario", "horario"]
    ];

    function atualizarPrevia(imgId, vazioId, src) {
        const img = gid(imgId);
        const vazio = gid(vazioId);
        if (!img || !vazio) return;
        if (src) {
            img.src = src;
            img.classList.remove("hidden");
            vazio.classList.add("hidden");
        } else {
            img.removeAttribute("src");
            img.classList.add("hidden");
            vazio.classList.remove("hidden");
        }
    }

    async function trocarImagem(campo, input, maxW, maxH) {
        const file = input.files && input.files[0];
        if (!file) return;
        try {
            catalogoAtual.config[campo] = await comprimirImagem(file, maxW, maxH, 0.8);
            await salvarNoIndexedDB(catalogoAtual);
            atualizarPrevia(
                campo === "banner" ? "cfg-banner-preview" : "cfg-logo-preview",
                campo === "banner" ? "cfg-banner-vazio" : "cfg-logo-vazio",
                catalogoAtual.config[campo]
            );
            mostrarAlerta(campo === "banner" ? "Banner atualizado!" : "Logo atualizada!", "sucesso");
        } catch (err) {
            console.error(err);
            mostrarAlerta("Erro ao processar a imagem: " + err.message, "erro");
        }
        input.value = "";
    }

    async function removerImagem(campo) {
        if (!catalogoAtual.config[campo]) return;
        catalogoAtual.config[campo] = "";
        await salvarNoIndexedDB(catalogoAtual);
        atualizarPrevia(
            campo === "banner" ? "cfg-banner-preview" : "cfg-logo-preview",
            campo === "banner" ? "cfg-banner-vazio" : "cfg-logo-vazio",
            ""
        );
        mostrarAlerta(campo === "banner" ? "Banner removido." : "Logo removida.", "sucesso");
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: SALVAR DADOS DA LOJA (SEM SOBRESCREVER CONFIGS) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    async function salvarDadosLoja() {
        try {
            const c = catalogoAtual.config;
            c.nomeLoja = gid("cfg-nome").value.trim() || CONFIG_PADRAO.nomeLoja;
            c.subtitulo = gid("cfg-subtitulo").value.trim();
            c.whatsapp = gid("cfg-whats").value.replace(/\D/g, "");
            c.cep = gid("cfg-cep").value.trim();
            c.endereco = gid("cfg-endereco").value.trim();
            c.pixChave = gid("cfg-pix").value.trim();
            c.pixCidade = gid("cfg-pixcidade").value.trim();
            c.cnpj = gid("cfg-cnpj").value.trim();
            c.ie = gid("cfg-ie").value.trim();
            c.uf = gid("cfg-uf").value.trim().toUpperCase().slice(0, 2);
            c.crt = gid("cfg-crt").value.trim() || "1";
            c.sobre = gid("cfg-sobre").value.trim();
            c.email = gid("cfg-email").value.trim();
            c.instagram = gid("cfg-instagram").value.trim();
            c.horario = gid("cfg-horario").value.trim();

            await salvarNoIndexedDB(catalogoAtual);
            gid("cfg-whats").value = c.whatsapp;
            gid("cfg-uf").value = c.uf;
            mostrarAlerta("Dados do estabelecimento salvos!", "sucesso");
        } catch (err) {
            console.error(err);
            mostrarAlerta("Erro ao salvar dados da loja: " + err.message, "erro");
        }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: RENDERIZAÇÃO DA TELA (ERP_MODULOS.cfg) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    window.ERP_MODULOS.cfg = {
        desenhar: function (root) {
            root.innerHTML =
                '<section class="bg-white rounded-lg shadow p-4 mb-6">' +
                    '<h2 class="text-lg font-bold text-gray-700 mb-3">🏪 Dados da loja</h2>' +

                    '<div class="grid sm:grid-cols-3 gap-3 mb-4 pb-4 border-b">' +
                        '<div><label class="block text-xs font-bold text-gray-700 mb-1">Nome do estabelecimento</label><input type="text" id="cfg-nome" class="w-full border rounded p-2 text-sm outline-none focus:ring-1 focus:ring-adminRed"></div>' +
                        '<div><label class="block text-xs font-bold text-gray-700 mb-1">Frase / tipo de negócio</label><input type="text" id="cfg-subtitulo" placeholder="Ex.: Pizzaria • Entrega grátis" class="w-full border rounded p-2 text-sm outline-none focus:ring-1 focus:ring-adminRed"></div>' +
                        '<div><label class="block text-xs font-bold text-gray-700 mb-1">WhatsApp dos pedidos</label><input type="tel" id="cfg-whats" placeholder="5591999999999" class="w-full border rounded p-2 text-sm outline-none focus:ring-1 focus:ring-adminRed"></div>' +

                        '<div><label class="block text-xs font-bold text-gray-700 mb-1">CEP</label><input type="text" id="cfg-cep" class="w-full border rounded p-2 text-sm"></div>' +
                        '<div class="sm:col-span-2"><label class="block text-xs font-bold text-gray-700 mb-1">Endereço completo</label><input type="text" id="cfg-endereco" class="w-full border rounded p-2 text-sm"></div>' +

                        '<div><label class="block text-xs font-bold text-gray-700 mb-1">Chave Pix</label><input type="text" id="cfg-pix" class="w-full border rounded p-2 text-sm"></div>' +
                        '<div><label class="block text-xs font-bold text-gray-700 mb-1">Cidade (Pix)</label><input type="text" id="cfg-pixcidade" class="w-full border rounded p-2 text-sm"></div>' +
                        '<div><label class="block text-xs font-bold text-gray-700 mb-1">CNPJ (NF-e)</label><input type="text" id="cfg-cnpj" class="w-full border rounded p-2 text-sm"></div>' +

                        '<div><label class="block text-xs font-bold text-gray-700 mb-1">Inscrição Estadual</label><input type="text" id="cfg-ie" class="w-full border rounded p-2 text-sm"></div>' +
                        '<div><label class="block text-xs font-bold text-gray-700 mb-1">UF (ex.: PA)</label><input type="text" id="cfg-uf" maxlength="2" class="w-full border rounded p-2 text-sm"></div>' +
                        '<div><label class="block text-xs font-bold text-gray-700 mb-1">CRT (1 = Simples)</label><input type="text" id="cfg-crt" class="w-full border rounded p-2 text-sm"></div>' +

                        '<div class="sm:col-span-3"><label class="block text-xs font-bold text-gray-700 mb-1">Quem somos (texto do catálogo)</label><textarea id="cfg-sobre" rows="3" class="w-full border rounded p-2 text-sm"></textarea></div>' +

                        '<div><label class="block text-xs font-bold text-gray-700 mb-1">E-mail de contato</label><input type="email" id="cfg-email" class="w-full border rounded p-2 text-sm"></div>' +
                        '<div><label class="block text-xs font-bold text-gray-700 mb-1">Instagram (@usuario)</label><input type="text" id="cfg-instagram" class="w-full border rounded p-2 text-sm"></div>' +
                        '<div><label class="block text-xs font-bold text-gray-700 mb-1">Horário de atendimento</label><input type="text" id="cfg-horario" class="w-full border rounded p-2 text-sm"></div>' +
                    '</div>' +

                    '<div class="grid sm:grid-cols-2 gap-4">' +
                        '<div>' +
                            '<label class="block text-xs font-bold text-gray-700 mb-1">Banner (capa)</label>' +
                            '<div class="h-24 w-full rounded bg-gray-200 border overflow-hidden flex items-center justify-center mb-2">' +
                                '<img id="cfg-banner-preview" class="hidden w-full h-full object-cover" alt="Banner">' +
                                '<span id="cfg-banner-vazio" class="text-xs text-gray-500">Sem banner</span>' +
                            '</div>' +
                            '<input id="inp-cfg-banner" type="file" accept="image/*" class="text-sm w-full file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-red-50 file:text-adminRed">' +
                            '<button id="btn-rm-banner" type="button" class="mt-2 text-xs text-red-600 font-bold">Remover banner</button>' +
                        '</div>' +

                        '<div>' +
                            '<label class="block text-xs font-bold text-gray-700 mb-1">Logo</label>' +
                            '<div class="h-24 w-24 rounded-full bg-gray-200 border overflow-hidden flex items-center justify-center mb-2">' +
                                '<img id="cfg-logo-preview" class="hidden w-full h-full object-cover" alt="Logo">' +
                                '<span id="cfg-logo-vazio" class="text-xs text-gray-500">Sem logo</span>' +
                            '</div>' +
                            '<input id="inp-cfg-logo" type="file" accept="image/*" class="text-sm w-full file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-red-50 file:text-adminRed">' +
                            '<button id="btn-rm-logo" type="button" class="mt-2 text-xs text-red-600 font-bold">Remover logo</button>' +
                        '</div>' +
                    '</div>' +

                    '<div class="mt-5 pt-4 border-t flex flex-wrap items-center gap-3">' +
                        '<button id="btn-loja-salvar" type="button" class="w-full sm:w-auto bg-adminRed text-white font-bold px-6 py-3 rounded shadow">💾 Salvar dados da loja</button>' +
                        '<button id="btn-loja-produtos" type="button" class="w-full sm:w-auto bg-adminDark text-white font-bold px-5 py-3 rounded shadow">Ir para Produtos →</button>' +
                    '</div>' +
                    '<p class="text-xs text-gray-500 mt-2">Banner e logo são salvos automaticamente ao escolher a imagem. Integrações, backup e senha ficam em <b>⚙️ Configurações</b>.</p>' +
                '</section>';

            /* Preenche os campos com segurança (via .value, sem XSS) */
            const c = catalogoAtual.config;
            CAMPOS_LOJA.forEach(function (par) {
                const el = gid(par[0]);
                if (el) el.value = c[par[1]] || "";
            });
            atualizarPrevia("cfg-banner-preview", "cfg-banner-vazio", c.banner);
            atualizarPrevia("cfg-logo-preview", "cfg-logo-vazio", c.logo);

            /* Vincula eventos sem poluir o escopo global */
            gid("inp-cfg-banner").onchange = function () { trocarImagem("banner", this, 900, 400); };
            gid("btn-rm-banner").onclick = function () { removerImagem("banner"); };
            gid("inp-cfg-logo").onchange = function () { trocarImagem("logo", this, 300, 300); };
            gid("btn-rm-logo").onclick = function () { removerImagem("logo"); };
            gid("btn-loja-salvar").onclick = salvarDadosLoja;
            gid("btn-loja-produtos").onclick = function () { mostrarAba("catalogo"); };
        }
    };
})();
