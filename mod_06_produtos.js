/* =====================================================================
   aristidesbp_caixa — mod_produtos.js
   Módulo: Produtos, Opções, Scanner, Importação de NF-e (o catálogo é gerado pelo mod_11)
   Registro no roteador: window.ERP_MODULOS.catalogo
   Padrão: Plug & Play (IIFE) + Zero Trust
   ===================================================================== */
(function () {
    "use strict";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: ESTADO INTERNO E FUNÇÕES AUTOSSUFICIENTES */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let scanAberto = false, scanStream = null, scanReader = null, scanCb = null;
    let nfDados = { nota: "", forn: "", data: "", linhas: [] };

    function carregarZXing() {
        return new Promise(function (ok, no) {
            if (window.ZXing) return ok();
            const sc = document.createElement("script");
            sc.src = "https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js";
            sc.integrity = "sha384-BzBxP10ZE72aitqj5UMmUsbKFliP/DZqA8Wq+BNNhlIJDGoEd1tpkMYXOg9+n6sB";
            sc.crossOrigin = "anonymous";
            sc.onload = ok;
            sc.onerror = function () { no(new Error("Leitor indisponível (sem internet?)")); };
            document.head.appendChild(sc);
        });
    }

    function garantirModalScan() {
        let m = gid("modal-scan");
        if (m) return m;
        m = document.createElement("div");
        m.id = "modal-scan";
        m.className = "hidden fixed inset-0 bg-black/90 flex-col items-center justify-center p-4";
        m.style.zIndex = "99995";
        m.innerHTML =
            '<p class="text-white text-sm mb-2">Aponte a câmera para o código de barras</p>' +
            '<video id="scan-video" class="w-full max-w-md rounded bg-black" playsinline muted></video>' +
            '<button id="btn-scan-fechar" type="button" class="mt-4 bg-white text-gray-800 font-bold px-6 py-2 rounded">Cancelar</button>';
        document.body.appendChild(m);
        gid("btn-scan-fechar").onclick = fecharScanner;
        return m;
    }

    function mostrarScan(v) {
        const m = garantirModalScan();
        m.classList.toggle("hidden", !v);
        m.classList.toggle("flex", v);
    }

    function fecharScanner() {
        scanAberto = false;
        scanCb = null;
        if (scanStream) { scanStream.getTracks().forEach(function (t) { t.stop(); }); scanStream = null; }
        if (scanReader) { try { scanReader.reset(); } catch (e) {} scanReader = null; }
        const m = gid("modal-scan");
        if (m) { m.classList.add("hidden"); m.classList.remove("flex"); }
    }

    function scanOk(txt) {
        const cb = scanCb;
        fecharScanner();
        if (navigator.vibrate) navigator.vibrate(100);
        if (cb) cb(String(txt).trim());
    }

    async function abrirScanner(cb) {
        scanCb = cb;
        scanAberto = true;
        mostrarScan(true);
        const v = gid("scan-video");
        try {
            if ("BarcodeDetector" in window) {
                scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
                v.srcObject = scanStream;
                await v.play();
                const det = new BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf", "qr_code"] });
                while (scanAberto) {
                    try { const r = await det.detect(v); if (r.length) return scanOk(r[0].rawValue); } catch (e) {}
                    await new Promise(function (ok) { setTimeout(ok, 200); });
                }
            } else {
                await carregarZXing();
                scanReader = new ZXing.BrowserMultiFormatReader();
                const r = await scanReader.decodeOnceFromVideoDevice(undefined, v);
                if (scanAberto) scanOk(r.getText());
            }
        } catch (e) {
            if (!scanAberto) return;
            fecharScanner();
            mostrarAlerta("Câmera indisponível: " + (e.message || e) + " (use HTTPS e permita o acesso).", "erro");
        }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: OPÇÕES, CRUD E LISTA DE PRODUTOS    */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function parseOpcoes(txt) {
        return String(txt || "").split("\n").map(function (l) { return l.trim(); }).filter(Boolean).slice(0, 8).map(function (l) {
            const i = l.indexOf(":");
            if (i < 1) return null;
            let cab = l.slice(0, i).trim(), obrig = false, multi = false, max = 1, m;
            if (cab.indexOf("*") >= 0) { obrig = true; cab = cab.replace(/\*/g, "").trim(); }
            if ((m = cab.match(/\((?:até|ate)\s*(\d+)\)\s*$/i))) { multi = true; max = Math.max(1, parseInt(m[1], 10)); cab = cab.replace(m[0], "").trim(); }
            const itens = l.slice(i + 1).split(";").map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 30).map(function (x) {
                const j = x.lastIndexOf("+"), pr = j > 0 ? parseFloat(x.slice(j + 1).replace(",", ".")) : NaN;
                return !isNaN(pr) && pr >= 0 ? { nome: x.slice(0, j).trim().slice(0, 40), preco: Math.round(pr * 100) / 100 } : { nome: x.slice(0, 40), preco: 0 };
            });
            return cab && itens.length ? { nome: cab.slice(0, 40), obrig: obrig, multi: multi, max: max, itens: itens } : null;
        }).filter(Boolean);
    }

    function opcoesPrev() {
        const el = gid("prod-opcoes-prev");
        if (!el) return;
        const t = gid("prod-opcoes").value.trim(), o = parseOpcoes(t);
        el.className = "text-xs mt-1 " + (t && !o.length ? "text-red-600" : "text-green-700");
        el.textContent = !t ? "" : !o.length ? "Formato não reconhecido." : o.map(function (g) {
            return "✔ " + g.nome + (g.obrig ? "*" : "") + " (" + g.itens.length + " itens" + (g.multi ? ", até " + g.max : "") + ")";
        }).join("  ");
    }

    function vencHtml(p) {
        if (!p.venc) return "";
        const hoje = hojeISO();
        const em7 = dataLocal(new Date(Date.now() + 7 * 864e5));
        const cls = p.venc < hoje ? "text-red-600 font-bold" : p.venc <= em7 ? "text-amber-600 font-bold" : "";
        return ' • <span class="' + cls + '">Vence: ' + esc(p.venc.split("-").reverse().join("/")) + (p.venc < hoje ? " (vencido)" : "") + '</span>';
    }

    function montarFiltroCategorias() {
        const sel = gid("filtro-admin-cat");
        if (!sel) return;
        const atual = sel.value, cats = listarCategorias();
        sel.innerHTML = '<option value="">Todas as categorias</option>' +
            cats.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join("");
        sel.value = cats.indexOf(atual) !== -1 ? atual : "";
    }

    function preencherCategoriasExistentes() {
        const sel = gid("prod-categoria-existente");
        if (!sel) return;
        const cats = listarCategorias();
        sel.innerHTML = '<option value="">' + (cats.length ? "↳ ou escolha uma categoria existente" : "Nenhuma categoria criada ainda") + '</option>' +
            cats.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join("");
    }

    function renderizarLista() {
        montarFiltroCategorias();
        const lista = gid("lista-admin");
        if (!lista) return;
        const produtos = catalogoAtual.produtos;
        if (!produtos.length) {
            lista.innerHTML = '<p class="p-6 text-center text-gray-500 text-sm">Nenhum produto cadastrado. Adicione ou importe em Configurações (Exemplo Unificado) ou NF-e.</p>';
            return;
        }
        const filtro = gid("filtro-admin-cat").value;
        const q = gid("busca-admin").value.trim().toLowerCase();
        let html = "";
        listarCategorias().forEach(function (cat) {
            if (filtro && cat !== filtro) return;
            const doGrupo = produtos.filter(function (p) {
                return p.categoria === cat && (!q || p.nome.toLowerCase().indexOf(q) !== -1 || String(p.codigo || "").toLowerCase().indexOf(q) !== -1);
            });
            if (!doGrupo.length) return;
            html += '<div class="bg-gray-100 px-4 py-2 font-bold text-gray-700 text-sm uppercase">' + esc(cat) + '</div>';
            doGrupo.forEach(function (prod) {
                const est = prod.controla ? estoqueDe(prod.id) : 0;
                html += '<div class="p-4 flex items-center justify-between hover:bg-gray-50 border-b gap-2">' +
                    '<div class="flex items-center gap-3 min-w-0">' +
                        '<img src="' + (prod.imagem ? esc(prod.imagem) : IMG_VAZIA) + '" class="w-12 h-12 rounded object-cover border bg-white flex-none" alt="">' +
                        '<div class="min-w-0"><h4 class="font-bold text-sm text-gray-800 truncate">' + esc(prod.nome) + '</h4>' +
                        '<p class="text-xs text-gray-500">' + (prod.orcamento ? 'Sob orçamento' : moeda(prod.preco)) +
                            (prod.tamanho ? ' • ' + esc(prod.tamanho) : '') +
                            (prod.peso ? ' • ' + prod.peso + ' kg' : '') +
                            vencHtml(prod) +
                            (prod.controla ? ' • <span class="' + (est <= prod.estMin ? 'text-red-600 font-bold' : '') + '">Estoque: ' + est + '</span>' : '') +
                        '</p></div>' +
                    '</div>' +
                    '<div class="flex gap-2 flex-none">' +
                        '<button type="button" data-edit="' + Number(prod.id) + '" class="text-blue-600 font-bold text-sm px-2 py-1">Editar</button>' +
                        '<button type="button" data-del="' + Number(prod.id) + '" class="text-red-600 font-bold text-sm px-2 py-1">Excluir</button>' +
                    '</div></div>';
            });
        });
        lista.innerHTML = html || '<p class="p-6 text-center text-gray-500 text-sm">Nenhum produto encontrado neste filtro.</p>';
    }

    function mostrarModalProduto(v) {
        const m = gid("modal-produto");
        if (!m) return;
        m.classList.toggle("hidden", !v);
        m.classList.toggle("flex", v);
    }

    function abrirModalNovo() {
        ["prod-id", "prod-nome", "prod-categoria", "prod-descricao", "prod-imagem-base64", "prod-arquivo-img", "prod-arquivo-cam", "prod-preco", "prod-tamanho", "prod-codigo", "prod-ncm", "prod-cest", "prod-cfop", "prod-un", "prod-orig", "prod-csosn", "prod-custo", "prod-estoque", "prod-estmin", "prod-peso", "prod-compra", "prod-venc", "prod-opcoes", "prod-dur"]
            .forEach(function (id) { const e = gid(id); if (e) e.value = ""; });
        gid("prod-categoria").value = gid("filtro-admin-cat").value || "";
        gid("preview-img").src = IMG_VAZIA;
        gid("modal-titulo").textContent = "Novo Produto";
        gid("prod-controla").checked = false;
        gid("prod-obs").checked = false;
        gid("prod-serv").checked = false;
        gid("prod-orc").checked = false;
        opcoesPrev();
        preencherCategoriasExistentes();
        mostrarModalProduto(true);
    }

    function editarProduto(id) {
        const prod = catalogoAtual.produtos.find(function (p) { return Number(p.id) === Number(id); });
        if (!prod) return;
        gid("modal-titulo").textContent = "Editar Produto";
        gid("prod-id").value = prod.id;
        gid("prod-nome").value = prod.nome;
        gid("prod-categoria").value = prod.categoria;
        gid("prod-descricao").value = prod.descricao;
        gid("prod-imagem-base64").value = prod.imagem;
        gid("preview-img").src = prod.imagem || IMG_VAZIA;
        gid("prod-arquivo-img").value = "";
        gid("prod-arquivo-cam").value = "";
        gid("prod-preco").value = prod.preco;
        gid("prod-tamanho").value = prod.tamanho;
        gid("prod-codigo").value = prod.codigo || "";
        gid("prod-peso").value = prod.peso || "";
        gid("prod-compra").value = prod.compra || "";
        gid("prod-venc").value = prod.venc || "";
        gid("prod-controla").checked = !!prod.controla;
        gid("prod-estoque").value = prod.controla ? estoqueDe(prod.id) : "";
        gid("prod-estmin").value = prod.estMin || "";
        gid("prod-serv").checked = !!prod.servico;
        gid("prod-dur").value = prod.duracao || "";
        gid("prod-orc").checked = !!prod.orcamento;
        gid("prod-obs").checked = !!prod.permiteObs;
        gid("prod-opcoes").value = prod.opcoesTxt || "";
        FISCAIS.forEach(function (f) { gid("prod-" + f).value = prod[f] || ""; });
        opcoesPrev();
        preencherCategoriasExistentes();
        mostrarModalProduto(true);
    }

    async function tratarFotoProduto(ev) {
        const file = ev.target.files && ev.target.files[0];
        if (!file) return;
        try {
            const imgB64 = await comprimirImagem(file, 300, 300, 0.8);
            gid("preview-img").src = imgB64;
            gid("prod-imagem-base64").value = imgB64;
        } catch (err) {
            console.error(err);
            mostrarAlerta("Erro ao processar a foto: " + err.message, "erro");
        }
    }

    async function salvarProduto() {
        const idInput = gid("prod-id").value;
        const nome = gid("prod-nome").value.trim();
        let categoria = gid("prod-categoria").value.trim();
        let preco = parseFloat(gid("prod-preco").value);
        if (isNaN(preco) && gid("prod-orc").checked) preco = 0;

        if (!nome || !categoria || isNaN(preco) || preco < 0) {
            return mostrarAlerta("Preencha nome, categoria e preço válido.", "erro");
        }

        const igual = listarCategorias().find(function (c) { return c.toLowerCase() === categoria.toLowerCase(); });
        if (igual) categoria = igual;

        const opTxt = gid("prod-opcoes").value.trim(), opcoes = parseOpcoes(opTxt);
        if (opTxt && !opcoes.length) {
            return mostrarAlerta("Opções em formato inválido. Use: Nome: item; item + preço", "erro");
        }

        const novo = {
            id: idInput ? parseInt(idInput, 10) : novoId(),
            nome: nome,
            categoria: categoria,
            descricao: gid("prod-descricao").value.trim(),
            imagem: gid("prod-imagem-base64").value || "",
            preco: preco,
            tamanho: gid("prod-tamanho").value.trim(),
            codigo: gid("prod-codigo").value.trim(),
            peso: parseFloat(gid("prod-peso").value) || 0,
            compra: gid("prod-compra").value,
            venc: gid("prod-venc").value,
            servico: gid("prod-serv").checked,
            duracao: parseInt(gid("prod-dur").value, 10) || 0,
            orcamento: gid("prod-orc").checked,
            opcoesTxt: opTxt,
            opcoes: opcoes,
            permiteObs: gid("prod-obs").checked,
            controla: gid("prod-controla").checked,
            estMin: parseFloat(gid("prod-estmin").value) || 0,
            atualizadoEm: Date.now()
        };
        FISCAIS.forEach(function (f) { novo[f] = gid("prod-" + f).value.trim(); });

        if (idInput) {
            const idx = catalogoAtual.produtos.findIndex(function (x) { return Number(x.id) === novo.id; });
            if (idx !== -1) catalogoAtual.produtos[idx] = novo; else catalogoAtual.produtos.push(novo);
        } else {
            catalogoAtual.produtos.push(novo);
        }

        try {
            await salvarNoIndexedDB(catalogoAtual);
            if (novo.controla) {
                const dif = (parseFloat(gid("prod-estoque").value) || 0) - estoqueDe(novo.id);
                if (dif) { movEstoque(novo.id, dif, "Ajuste manual"); await salvarFin(); }
            }
            mostrarAlerta("Produto salvo com sucesso!", "sucesso");
            mostrarModalProduto(false);
            renderizarLista();
        } catch (err) {
            console.error(err);
            mostrarAlerta("Erro ao salvar: " + err.message, "erro");
        }
    }

    async function excluirProduto(id) {
        if (!confirm("Excluir este produto?")) return;
        catalogoAtual.removidos[id] = Date.now();
        catalogoAtual.produtos = catalogoAtual.produtos.filter(function (p) { return Number(p.id) !== Number(id); });
        await salvarNoIndexedDB(catalogoAtual);
        renderizarLista();
        mostrarAlerta("Produto removido.", "sucesso");
    }

    async function agruparVariacoes() {
        const norm = function (x) { return String(x || "").trim().toLowerCase(); };
        const grupos = {};
        catalogoAtual.produtos.forEach(function (p) {
            if (!p.opcoes.length && p.tamanho) {
                const k = norm(p.categoria) + "|" + norm(p.nome);
                (grupos[k] = grupos[k] || []).push(p);
            }
        });
        const lista = Object.keys(grupos).map(function (k) { return grupos[k]; }).filter(function (g) { return g.length >= 2; });
        if (!lista.length) return mostrarAlerta("Nenhum grupo com o mesmo nome e tamanhos diferentes.", "erro");
        const baseDe = function (g) { return g.find(function (p) { return p.imagem; }) || g[0]; };
        const perdidos = [];
        lista.forEach(function (g) {
            g.sort(function (a, b) { return a.preco - b.preco; });
            g.forEach(function (p) { if (p !== baseDe(g) && p.codigo) perdidos.push(p.codigo); });
        });
        if (!confirm("Agrupar " + lista.length + " produto(s) com vários tamanhos num só item com a opção Tamanho?\n\n• O estoque dos tamanhos será somado num saldo só." +
            (perdidos.length ? "\n• Estes códigos de barras deixarão de ser lidos: " + perdidos.slice(0, 10).join(", ") + (perdidos.length > 10 ? "..." : "") : "") + "\n\nFaça backup antes. Continuar?")) return;
        const sai = {};
        lista.forEach(function (g) {
            const base = baseDe(g), min = g[0].preco;
            const txt = "Tamanho*: " + g.map(function (p) { return p.tamanho.trim() + (p.preco > min ? " + " + Math.round((p.preco - min) * 100) / 100 : ""); }).join("; ");
            const controla = g.some(function (p) { return p.controla; });
            const estMin = g.reduce(function (a, p) { return a + (p.controla ? Number(p.estMin) || 0 : 0); }, 0);
            g.forEach(function (p) {
                const saldo = estoqueDe(p.id);
                if (p === base || !saldo) return;
                movEstoque(p.id, -saldo, "Agrupado em " + base.nome);
                movEstoque(base.id, saldo, "Agrupamento do tamanho " + p.tamanho);
            });
            Object.assign(base, { controla: controla, estMin: estMin, preco: min, tamanho: "", opcoesTxt: txt, opcoes: parseOpcoes(txt), atualizadoEm: Date.now() });
            g.forEach(function (p) { if (p !== base) { sai[p.id] = 1; catalogoAtual.removidos[p.id] = Date.now(); } });
        });
        catalogoAtual.produtos = catalogoAtual.produtos.filter(function (p) { return !sai[p.id]; });
        await salvarNoIndexedDB(catalogoAtual);
        await salvarFin();
        renderizarLista();
        mostrarAlerta(lista.length + " produto(s) agrupado(s)!", "sucesso");
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: IMPORTAÇÃO DE XML DE NF-E (COMPRA)  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function nfRender() {
        const mg = parseFloat(gid("nf-margem").value) || 0;
        const cel = function (i, k, v, w) { return '<td class="p-1"><input id="nf-' + i + '-' + k + '" value="' + esc(v) + '" class="border rounded p-1 ' + w + '"></td>'; };
        gid("nf-tab").innerHTML = '<tr class="text-left bg-gray-100"><th class="p-1">✓</th><th>Código</th><th>Nome</th><th>NCM</th><th>Un</th><th>Qtd</th><th>Custo</th><th>Venda</th><th></th></tr>' +
            nfDados.linhas.map(function (l, i) {
                const ex = catalogoAtual.produtos.find(function (x) { return x.codigo && x.codigo === l.cod; });
                return '<tr class="border-t"><td class="p-1"><input type="checkbox" id="nf-' + i + '-ok" checked></td>' +
                    cel(i, "cod", l.cod, "w-28") + cel(i, "nome", ex ? ex.nome : l.nome, "w-48") + cel(i, "ncm", l.ncm, "w-24") + cel(i, "un", l.un, "w-12") +
                    cel(i, "qtd", l.qtd, "w-16") + cel(i, "custo", l.custo.toFixed(2), "w-20") + cel(i, "preco", ex ? ex.preco : (l.custo * (1 + mg / 100)).toFixed(2), "w-20") +
                    '<td class="p-1 text-xs">' + (ex ? "🔄 existe" : "🆕 novo") + '</td></tr>';
            }).join("");
    }

    function nfAplicarMargem() {
        const mg = parseFloat(gid("nf-margem").value) || 0;
        nfDados.linhas.forEach(function (l, i) {
            const cu = parseFloat(gid("nf-" + i + "-custo").value) || 0;
            gid("nf-" + i + "-preco").value = (cu * (1 + mg / 100)).toFixed(2);
        });
    }

    async function nfSalvar() {
        if (!nfDados || nfDados.salva) return; /* toque duplo no botão */
        nfDados.salva = true;
        const cat = gid("nf-cat").value.trim() || "Importados NF-e";
        let novos = 0, atual = 0;
        nfDados.linhas.forEach(function (l, i) {
            if (!gid("nf-" + i + "-ok").checked) return;
            const v = function (k) { return gid("nf-" + i + "-" + k).value.trim(); };
            const cod = v("cod"), custo = parseFloat(v("custo")) || 0, qtd = parseFloat(v("qtd")) || 0;
            const campos = { nome: v("nome"), ncm: v("ncm"), un: v("un"), custo: custo.toFixed(2), preco: parseFloat(v("preco")) || 0, compra: nfDados.data || "", controla: true, atualizadoEm: Date.now() };
            let p = catalogoAtual.produtos.find(function (x) { return x.codigo && x.codigo === cod; });
            if (p) { Object.assign(p, campos); atual++; }
            else {
                p = Object.assign({ id: novoId(), categoria: cat, descricao: "Fornecedor: " + nfDados.forn + " • NF " + nfDados.nota, imagem: "", tamanho: "", codigo: cod, cest: l.cest, orig: l.orig, cfop: "", csosn: "", estMin: 0 }, campos);
                catalogoAtual.produtos.push(p); novos++;
            }
            if (qtd) movEstoque(p.id, qtd, "NF-e " + nfDados.nota, nfDados.chave);
        });
        await salvarNoIndexedDB(catalogoAtual);
        await salvarFin();
        const m = gid("modal-nfe"); if (m) { m.classList.add("hidden"); m.classList.remove("flex"); }
        renderizarLista();
        mostrarAlerta("NF-e " + nfDados.nota + ": " + novos + " novo(s), " + atual + " atualizado(s); estoque lançado.", "sucesso");
    }

    async function importarXMLNota(ev) {
        const file = ev.target.files && ev.target.files[0];
        ev.target.value = "";
        if (!file) return;
        const doc = new DOMParser().parseFromString(await file.text(), "application/xml");
        if (doc.getElementsByTagName("parsererror").length) return mostrarAlerta("XML inválido.", "erro");
        const dets = doc.getElementsByTagName("det");
        if (!dets.length) return mostrarAlerta("Nenhum item (det) encontrado: não parece uma NF-e.", "erro");
        const tx = function (el, tag) { const n = el.getElementsByTagName(tag)[0]; return n ? n.textContent.trim() : ""; };
        nfDados = {
            nota: tx(doc, "nNF"),
            forn: tx(doc, "xNome"),
            data: (tx(doc, "dhEmi") || tx(doc, "dEmi")).slice(0, 10),
            linhas: Array.prototype.map.call(dets, function (det) {
                const ean = tx(det, "cEAN");
                return { cod: /^\d{8,14}$/.test(ean) ? ean : tx(det, "cProd"), nome: tx(det, "xProd"), ncm: tx(det, "NCM"), cest: tx(det, "CEST"), un: tx(det, "uCom"), orig: tx(det, "orig"), qtd: parseFloat(tx(det, "qCom")) || 0, custo: parseFloat(tx(det, "vUnCom")) || 0 };
            })
        };
        const inf = doc.getElementsByTagName("infNFe")[0];
        nfDados.chave = (tx(doc, "chNFe") || (inf && inf.getAttribute("Id")) || "").replace(/\D/g, "") || (tx(doc, "CNPJ") + "-" + tx(doc, "serie") + "-" + nfDados.nota);
        const igual = (fin.movs || []).find(function (m) { return m.nf ? m.nf === nfDados.chave : m.motivo === "NF-e " + nfDados.nota; });
        if (igual && !confirm("⚠️ A NF-e " + nfDados.nota + (igual.nf ? " já foi importada" : ": já existe uma nota com este número, importada") + " em " + new Date(igual.data).toLocaleDateString("pt-BR") + ".\n\nImportar de novo SOMA o estoque outra vez. Continuar mesmo assim?")) { nfDados = null; return; }
        gid("nf-titulo").textContent = "NF-e " + nfDados.nota + " • " + nfDados.forn;
        nfRender();
        const m = gid("modal-nfe");
        m.classList.remove("hidden"); m.classList.add("flex");
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: RENDERIZAÇÃO DA TELA (ERP_MODULOS)  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    window.ERP_MODULOS.catalogo = {
        desenhar: function (root) {
            root.innerHTML =
                '<div class="flex flex-wrap justify-between items-center gap-2 mb-4">' +
                    '<h2 class="text-lg font-bold text-gray-700">📋 Produtos</h2>' +
                    '<div class="flex flex-wrap gap-2">' +
                        '<button id="btn-prod-novo" type="button" class="bg-adminRed text-white px-4 py-2 rounded shadow font-bold text-sm">+ Adicionar</button>' +
                        '<button id="btn-prod-agrupar" type="button" class="bg-adminDark text-white px-3 py-2 rounded shadow font-bold text-sm">🔀 Agrupar tamanhos</button>' +
                        '<label class="bg-slate-600 text-white px-3 py-2 rounded shadow font-bold text-sm cursor-pointer">📄 Importar NF-e<input id="inp-nfe-xml" type="file" accept=".xml" class="hidden"></label>' +
                        '<button id="btn-gerar-cat" type="button" class="bg-green-600 text-white px-3 py-2 rounded shadow font-bold text-sm">🚀 Gerar catálogo</button>' +
                    '</div>' +
                '</div>' +

                '<div class="flex gap-2 mb-2">' +
                    '<input id="busca-admin" placeholder="Buscar por nome ou código de barras" class="flex-1 border rounded p-2 text-sm bg-white">' +
                    '<button id="btn-busca-scan" type="button" class="bg-adminDark text-white px-4 rounded text-xl" title="Ler código de barras">📷</button>' +
                '</div>' +
                '<select id="filtro-admin-cat" class="w-full sm:w-64 border rounded p-2 text-sm bg-white mb-3"></select>' +

                '<div class="bg-white rounded-lg shadow overflow-hidden"><div id="lista-admin" class="divide-y divide-gray-200"></div></div>' +

                /* Modal Produto */
                '<div id="modal-produto" class="fixed inset-0 bg-black/70 z-50 hidden flex-col justify-center items-center p-4">' +
                    '<div class="bg-white w-full max-w-lg rounded-xl shadow-2xl flex flex-col max-h-full">' +
                        '<div class="flex justify-between items-center p-4 border-b"><h3 id="modal-titulo" class="text-lg font-bold">Produto</h3><button id="btn-modal-x" type="button" class="text-gray-500 text-xl px-2 font-bold">✕</button></div>' +
                        '<div class="p-4 overflow-y-auto space-y-3">' +
                            '<input type="hidden" id="prod-id"><input type="hidden" id="prod-imagem-base64">' +
                            '<div class="flex items-center gap-4 border p-3 rounded bg-gray-50">' +
                                '<img id="preview-img" class="w-20 h-20 object-cover rounded shadow border bg-white" alt="Prévia">' +
                                '<div class="flex-1"><label class="block text-xs font-bold text-gray-700 mb-1">Foto (opcional)</label><input type="file" id="prod-arquivo-cam" accept="image/*" capture="environment" class="text-xs w-full mb-1"><input type="file" id="prod-arquivo-img" accept="image/*" class="text-xs w-full"></div>' +
                            '</div>' +
                            '<div><label class="block text-xs font-bold mb-1">Nome *</label><input type="text" id="prod-nome" class="w-full border rounded p-2 text-sm"></div>' +
                            '<div><label class="block text-xs font-bold mb-1">Categoria *</label><input type="text" id="prod-categoria" placeholder="Ex.: Pizzas, Bebidas..." class="w-full border rounded p-2 text-sm"><select id="prod-categoria-existente" class="w-full border rounded p-2 text-sm mt-2 bg-white"></select></div>' +
                            '<div><label class="block text-xs font-bold mb-1">Descrição</label><textarea id="prod-descricao" rows="2" class="w-full border rounded p-2 text-sm"></textarea></div>' +
                            '<div><label class="block text-xs font-bold mb-1">Código de barras</label><div class="flex gap-2"><input type="text" id="prod-codigo" class="flex-1 border rounded p-2 text-sm"><button id="btn-prod-scan" type="button" class="bg-adminDark text-white px-3 rounded">📷</button></div></div>' +
                            '<div class="grid grid-cols-2 gap-3"><div><label class="block text-xs font-bold text-adminRed mb-1">Preço (R$) *</label><input type="number" id="prod-preco" step="0.01" min="0" class="w-full border rounded p-2 text-sm"></div><div><label class="block text-xs font-bold mb-1">Tamanho</label><input type="text" id="prod-tamanho" placeholder="Ex.: 500 ml, M" class="w-full border rounded p-2 text-sm"></div></div>' +
                            '<div class="grid grid-cols-3 gap-2"><div><label class="block text-xs font-bold mb-1">Peso (kg)</label><input type="number" id="prod-peso" step="0.001" min="0" class="w-full border rounded p-2 text-sm"></div><div><label class="block text-xs font-bold mb-1">Compra</label><input type="date" id="prod-compra" class="w-full border rounded p-2 text-sm"></div><div><label class="block text-xs font-bold mb-1">Vencimento</label><input type="date" id="prod-venc" class="w-full border rounded p-2 text-sm"></div></div>' +
                            '<div class="border rounded p-3"><label class="flex items-center gap-2 text-sm font-bold"><input type="checkbox" id="prod-controla" class="h-5 w-5"> Controlar estoque</label><div class="grid grid-cols-2 gap-3 mt-2"><div><label class="block text-xs">Quantidade</label><input type="number" id="prod-estoque" step="any" class="w-full border rounded p-2 text-sm"></div><div><label class="block text-xs">Mínimo (alerta)</label><input type="number" id="prod-estmin" step="any" class="w-full border rounded p-2 text-sm"></div></div></div>' +
                            '<div class="border rounded p-3"><label class="flex items-center gap-2 text-sm font-bold"><input type="checkbox" id="prod-serv" class="h-5 w-5"> É um serviço</label><div class="grid grid-cols-2 gap-3 mt-2"><div><label class="block text-xs">Duração (min)</label><input type="number" id="prod-dur" min="0" class="w-full border rounded p-2 text-sm"></div><label class="flex items-center gap-2 text-sm mt-4"><input type="checkbox" id="prod-orc" class="h-5 w-5"> Sob orçamento</label></div></div>' +
                            '<div class="border rounded p-3"><label class="flex items-center gap-2 text-sm font-bold"><input type="checkbox" id="prod-obs" class="h-5 w-5"> Permitir observações</label><p class="text-xs font-bold mt-2">🎛️ Opções de personalização</p><textarea id="prod-opcoes" rows="3" placeholder="Tamanho*: Média; Grande + 8" class="w-full border rounded p-2 text-xs font-mono mt-1"></textarea><p id="prod-opcoes-prev" class="text-xs mt-1"></p><button id="btn-op-ex" type="button" class="text-xs underline text-gray-600">Inserir exemplo</button></div>' +
                            '<details class="border rounded p-3"><summary class="text-xs font-bold cursor-pointer">🧾 Dados fiscais (NF-e)</summary><div class="grid grid-cols-2 gap-2 mt-2"><input id="prod-ncm" placeholder="NCM (8 dígitos)" class="border rounded p-2 text-xs"><input id="prod-cest" placeholder="CEST" class="border rounded p-2 text-xs"><input id="prod-cfop" placeholder="CFOP (5102)" class="border rounded p-2 text-xs"><input id="prod-un" placeholder="Unidade (UN)" class="border rounded p-2 text-xs"><input id="prod-orig" placeholder="Origem (0)" class="border rounded p-2 text-xs"><input id="prod-csosn" placeholder="CSOSN (102)" class="border rounded p-2 text-xs"><input id="prod-custo" placeholder="Custo (R$)" class="border rounded p-2 text-xs"></div></details>' +
                        '</div>' +
                        '<div class="p-4 border-t bg-gray-50 flex justify-end gap-2 rounded-b-xl"><button id="btn-modal-cancel" type="button" class="px-4 py-2 border rounded text-gray-600 text-sm">Cancelar</button><button id="btn-modal-salvar" type="button" class="px-4 py-2 bg-adminRed text-white rounded text-sm font-bold shadow">💾 Guardar</button></div>' +
                    '</div>' +
                '</div>' +

                /* Modal NF-e */
                '<div id="modal-nfe" class="hidden fixed inset-0 bg-black/70 flex-col items-center justify-center p-2" style="z-index:60">' +
                    '<div class="bg-white rounded-xl w-full max-w-5xl max-h-full flex flex-col">' +
                        '<div class="p-3 border-b flex flex-wrap items-center gap-2"><b id="nf-titulo" class="text-sm"></b><input id="nf-cat" value="Importados NF-e" class="border rounded p-1 text-sm w-40"><input id="nf-margem" type="number" value="30" class="border rounded p-1 text-sm w-16"><button id="btn-nf-mg" type="button" class="text-xs bg-gray-200 px-2 py-1 rounded font-bold">Aplicar margem %</button><button id="btn-nf-x" type="button" class="ml-auto text-xl px-2">✕</button></div>' +
                        '<div class="overflow-auto p-2"><table id="nf-tab" class="text-xs w-full"></table></div>' +
                        '<div class="p-3 border-t text-right"><button id="btn-nf-salvar" type="button" class="bg-green-600 text-white font-bold px-4 py-2 rounded text-sm">💾 Salvar no banco</button></div>' +
                    '</div>' +
                '</div>';

            /* Vinculação de eventos */
            gid("btn-prod-novo").onclick = abrirModalNovo;
            gid("btn-prod-agrupar").onclick = agruparVariacoes;
            gid("inp-nfe-xml").onchange = importarXMLNota;
            gid("btn-gerar-cat").onclick = function () {
                if (typeof window.exportarHTMLCompleto !== "function") return mostrarAlerta("O módulo Gerador de catálogo não carregou.", "erro");
                window.exportarHTMLCompleto(false);
            };
            gid("busca-admin").oninput = renderizarLista;
            gid("filtro-admin-cat").onchange = renderizarLista;
            gid("btn-busca-scan").onclick = function () {
                abrirScanner(function (cod) {
                    gid("busca-admin").value = cod;
                    renderizarLista();
                    const p = catalogoAtual.produtos.find(function (x) { return x.codigo === cod; });
                    if (p) editarProduto(p.id); else mostrarAlerta("Código " + cod + " não cadastrado.", "erro");
                });
            };

            gid("lista-admin").onclick = function (ev) {
                const btnEdit = ev.target.closest("[data-edit]");
                if (btnEdit) return editarProduto(btnEdit.getAttribute("data-edit"));
                const btnDel = ev.target.closest("[data-del]");
                if (btnDel) return excluirProduto(btnDel.getAttribute("data-del"));
            };

            gid("btn-modal-x").onclick = function () { mostrarModalProduto(false); };
            gid("btn-modal-cancel").onclick = function () { mostrarModalProduto(false); };
            gid("btn-modal-salvar").onclick = salvarProduto;
            gid("prod-arquivo-img").onchange = tratarFotoProduto;
            gid("prod-arquivo-cam").onchange = tratarFotoProduto;
            gid("prod-categoria-existente").onchange = function () { if (this.value) gid("prod-categoria").value = this.value; this.selectedIndex = 0; };
            gid("btn-prod-scan").onclick = function () { abrirScanner(function (c) { gid("prod-codigo").value = c; }); };
            gid("prod-opcoes").oninput = opcoesPrev;
            gid("btn-op-ex").onclick = function () {
                gid("prod-opcoes").value = "Tamanho*: Pequeno; Médio + 5; Grande + 10\nAdicionais (até 3): Bacon + 4; Queijo extra + 3; Ovo + 2";
                gid("prod-obs").checked = true;
                opcoesPrev();
            };

            gid("btn-nf-mg").onclick = nfAplicarMargem;
            gid("btn-nf-x").onclick = function () { const m = gid("modal-nfe"); m.classList.add("hidden"); m.classList.remove("flex"); };
            gid("btn-nf-salvar").onclick = nfSalvar;

            renderizarLista();
        }
    };
})();
