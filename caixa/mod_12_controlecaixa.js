/* =====================================================================
   aristidesbp_caixa — mod_12_controlecaixa.js
   Módulo: Financeiro (entradas/saídas diretas + previsão)
   Registro no roteador: window.ERP_MODULOS.caixa
   Padrão: Plug & Play (IIFE) + Zero Trust

   Isolamento: este módulo NÃO altera mod_financeiro.js nem mod_pdv.js.
   Usa apenas funções globais já existentes no núcleo (index.html):
   fin, salvarFin, gid, esc, moeda, DEV_ID, comprimirImagem, ctxGravar,
   ctxApagar, mostrarAlerta. Chamadas a funções de OUTROS módulos
   (abrirScanner, de mod_produtos.js) são sempre protegidas por
   typeof === "function", conforme a regra de Isolamento Modular.

   Upload de anexo (boleto/comprovante) e rascunho temporário do
   formulário seguem o MESMO padrão já usado e testado no mod_03_agente.js:
   - PDF: lido inteiro como dataURL (FileReader.readAsDataURL), sem
     reprocessar — igual à função iaAdicionarArquivos (linha ~1595).
   - Rascunho: banco IndexedDB PRÓPRIO e separado ("erp_abp_caixa_rascunho"),
     com debounce de 250ms — igual ao esquema iaConvAbrirDb/iaConvAgendar/
     iaConvDescarregar/iaConvRestaurar do chat do agente.
   ===================================================================== */
(function () {
    "use strict";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: ESTADO E UTILITÁRIOS PUROS           */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */

    const CAIXA_MAX_PDF_BYTES = 10 * 1024 * 1024;   /* mesmo limite usado pelo mod_03 para PDFs */
    const CAIXA_MAX_IMG_BYTES = 15 * 1024 * 1024;   /* arquivo original, antes de comprimir */

    /* Garante o array mesmo se o núcleo ainda não tiver o campo
       (defensivo — funciona mesmo antes do patch do carregarFin). */
    function garantirArray() {
        if (!fin.lancamentos || !Array.isArray(fin.lancamentos)) fin.lancamentos = [];
    }

    let anexoCache = {};        /* id do anexo já salvo -> dataURL, só em memória */
    let caixaAnexoPendente = null; /* { dataUrl, formato, nome, tamanho } — ainda não salvo */


    /* Soma 'n' meses a uma data "YYYY-MM-DD" preservando o dia (cai pro
       último dia do mês quando o mês destino é mais curto). Função pura
       — testável isoladamente, sem DOM. */
    function somarMeses(dataISO, n) {
        const d = new Date(dataISO + "T00:00:00");
        const diaOrig = d.getDate();
        d.setMonth(d.getMonth() + n);
        if (d.getDate() !== diaOrig) d.setDate(0); /* estourou o mês: volta pro último dia válido */
        return dataLocal(d);
    }

    /* Gera as N parcelas de um lançamento. Função pura — testável sem DOM.
       'valorParcela' é o valor de CADA parcela (não o total). */
    function gerarParcelas(base, valorParcela, totalParcelas, grupoId) {
        const out = [];
        for (let i = 1; i <= totalParcelas; i++) {
            out.push(Object.assign({}, base, {
                id: grupoId + i,
                grupoId: totalParcelas > 1 ? grupoId : null,
                parcela: { numero: i, total: totalParcelas },
                valor: valorParcela,
                dataVencimento: somarMeses(base.dataVencimento, i - 1),
                dataPagamento: "",
                status: "previsto",
                anexoId: i === 1 ? base.anexoId : null,
                anexoTipo: i === 1 ? base.anexoTipo : null,
                anexoFormato: i === 1 ? base.anexoFormato : null,
                criadoEm: base.criadoEm,
                atualizadoEm: base.criadoEm
            }));
        }
        return out;
    }

    /* Status calculado para exibição (não altera o campo 'status' gravado,
       que só vira 'pago' quando o usuário confirma o pagamento). */
    function statusVisual(l) {
        if (l.status === "pago") return { txt: "✅ pago em " + fmtData(l.dataPagamento), cls: "text-green-700" };
        if (l.dataVencimento && l.dataVencimento < hojeISO()) return { txt: "⚠️ vencido", cls: "text-red-700 font-bold" };
        return { txt: "⏳ previsto", cls: "text-amber-700" };
    }

    function validarForm(v) {
        if (!v.tipo) return "Selecione entrada ou saída.";
        if (!v.descricao) return "Informe a descrição.";
        if (!(v.valor > 0)) return "Informe um valor maior que zero.";
        if (!v.dataVencimento) return "Informe a data de vencimento.";
        if (v.parcelas < 1 || v.parcelas > 360) return "Número de parcelas inválido.";
        return null;
    }

    /* Decide se um arquivo é imagem ou PDF pelo mime/nome. Função pura —
       testável sem FileReader. Retorna null para qualquer outro tipo. */
    function formatoDeArquivo(mime, nome) {
        const n = String(nome || "").toLowerCase();
        if (/^image\//i.test(mime || "") || /\.(png|jpe?g|webp|gif|bmp)$/i.test(n)) return "imagem";
        if (mime === "application/pdf" || /\.pdf$/i.test(n)) return "pdf";
        return null;
    }

    function tamanhoLegivel(bytes) {
        if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + " KB";
        return (bytes / (1024 * 1024)).toFixed(1) + " MB";
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: ANEXOS (boleto/comprovante, imagem ou PDF) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */

    /* Lê o arquivo escolhido e devolve { dataUrl, formato, nome, tamanho }.
       Imagem: comprimida em resolução maior que a de produto (1000x1400),
       já que boleto/comprovante precisa ficar legível.
       PDF: lido inteiro como dataURL, sem reprocessar — igual ao
       mod_03_agente.js (iaAdicionarArquivos, linha ~1595). */
    async function caixaProcessarArquivo(file) {
        const formato = formatoDeArquivo(file.type, file.name);
        if (!formato) throw new Error("Tipo de arquivo não suportado (use imagem ou PDF).");
        if (formato === "imagem") {
            if (file.size > CAIXA_MAX_IMG_BYTES) throw new Error("Imagem muito grande (" + tamanhoLegivel(file.size) + "). Máximo 15 MB.");
            const dataUrl = await comprimirImagem(file, 1000, 1400, 0.75);
            return { dataUrl: dataUrl, formato: "imagem", nome: file.name, tamanho: file.size };
        }
        if (file.size > CAIXA_MAX_PDF_BYTES) throw new Error("PDF muito grande (" + tamanhoLegivel(file.size) + "). Máximo 10 MB.");
        const dataUrl = await new Promise(function (ok, no) {
            const r = new FileReader();
            r.onload = function () { ok(r.result); };
            r.onerror = function () { no(new Error("Falha ao ler " + file.name)); };
            r.readAsDataURL(file);
        });
        return { dataUrl: dataUrl, formato: "pdf", nome: file.name, tamanho: file.size };
    }

    /* Grava o anexo como registro PRÓPRIO no store 'contexto' (não dentro
       do blob fin), com 'uid' explícito para a mesclagem de backup
       reconhecer duplicatas corretamente. */
    async function salvarAnexo(processado, tipo, lancId) {
        const uid = DEV_ID + ":" + Date.now() + ":" + Math.random().toString(36).slice(2, 8);
        const novoId = await ctxGravar({
            tipoRegistro: "anexoCaixa",
            uid: uid,
            lancId: lancId,
            anexoTipo: tipo,
            formato: processado.formato,
            dados: processado.dataUrl,
            criadoEm: Date.now()
        });
        anexoCache[novoId] = processado;
        return novoId;
    }

    async function trocarAnexo(lanc, file, tipo) {
        const processado = await caixaProcessarArquivo(file);
        const novoId = await salvarAnexo(processado, tipo, lanc.id);
        if (lanc.anexoId) {
            try { await ctxApagar(lanc.anexoId); } catch (e) { console.warn("Não foi possível apagar anexo antigo:", e); }
        }
        lanc.anexoId = novoId;
        lanc.anexoTipo = tipo;
        lanc.anexoFormato = processado.formato;
    }

    async function carregarAnexo(id) {
        if (anexoCache[id]) return anexoCache[id];
        if (typeof lerTabela !== "function") return null;
        const todos = await lerTabela("contexto");
        const r = todos.find(function (x) { return x.id === id; });
        if (!r) return null;
        const processado = { dataUrl: r.dados, formato: r.formato || "imagem" };
        anexoCache[id] = processado;
        return processado;
    }

    /* Converte dataURL em Blob (aceita abrir imagem OU PDF numa aba nova,
       sem o limite de tamanho de URL que 'window.open(dataURL)' tem). */
    function dataUrlParaBlob(dataUrl) {
        const m = /^data:([^;,]+);base64,(.*)$/.exec(dataUrl) || [];
        const bin = atob(m[2] || "");
        const u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        return new Blob([u8], { type: m[1] || "application/octet-stream" });
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: RASCUNHO TEMPORÁRIO (não perder o que já foi digitado) */
    /* mesmo padrão do mod_03_agente.js: banco IndexedDB próprio,      */
    /* debounce de 250ms, restaura ao abrir a aba, apaga ao salvar.    */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */

    const CAIXA_RASC_DB = "erp_abp_caixa_rascunho";
    let caixaRascDb = null;
    let caixaRascDbPromessa = null;
    let caixaRascPronto = false;   /* só grava depois de tentar restaurar (evita apagar por engano) */
    let caixaRascTimer = null;
    let caixaRascFila = Promise.resolve();

    function caixaRascAbrirDb() {
        if (SESSAO.apagado) return Promise.reject(new Error("Banco apagado."));
        if (caixaRascDbPromessa) return caixaRascDbPromessa;
        caixaRascDbPromessa = new Promise(function (ok, no) {
            if (!window.indexedDB) return no(new Error("IndexedDB indisponível neste navegador."));
            const rq = window.indexedDB.open(CAIXA_RASC_DB, 1);
            rq.onupgradeneeded = function () {
                const d = rq.result;
                if (!d.objectStoreNames.contains("estado")) d.createObjectStore("estado", { keyPath: "k" });
            };
            rq.onsuccess = function () {
                caixaRascDb = rq.result;
                caixaRascDb.onversionchange = function () { try { caixaRascDb.close(); } catch (e) { /* ignora */ } caixaRascDb = null; caixaRascDbPromessa = null; };
                ok(caixaRascDb);
            };
            rq.onerror = function () { caixaRascDbPromessa = null; no(rq.error || new Error("Falha ao abrir o banco do rascunho.")); };
        });
        return caixaRascDbPromessa;
    }

    /* Lê os campos do formulário tal como estão na tela agora. */
    function caixaRascColeta() {
        const campo = function (id) { return gid(id) ? gid(id).value : ""; };
        return {
            tipo: campo("caixa-tipo"), descricao: campo("caixa-descricao"), categoria: campo("caixa-categoria"),
            dataVencimento: campo("caixa-vencimento"), valor: campo("caixa-valor"), parcelas: campo("caixa-parcelas"),
            codigoBarras: campo("caixa-codbarras"), anexo: caixaAnexoPendente
        };
    }

    /* Grava o rascunho cifrado com a chave da sessão ('v' e 'dek' são colhidos antes de entrar na fila) */
    async function caixaRascSalvarAgora(v, dek) {
        const vazio = !v.descricao && !v.categoria && !v.valor && !v.codigoBarras && !v.anexo;
        const c = vazio ? null : await cxCifrar(dek, { valores: v, atualizadoEm: Date.now() }, "rascunho");
        const d = await caixaRascAbrirDb();
        await new Promise(function (ok, no) {
            const tx = d.transaction(["estado"], "readwrite");
            if (vazio) tx.objectStore("estado").delete("rascunho");
            else tx.objectStore("estado").put({ k: "rascunho", cif: 1, iv: c.iv, ct: c.ct });
            tx.oncomplete = ok; tx.onerror = tx.onabort = function () { no(tx.error || new Error("Falha ao gravar o rascunho.")); };
        });
    }

    function caixaRascDescarregar() {
        clearTimeout(caixaRascTimer);
        /* Sem o formulário na tela (outra aba ou tela bloqueada) não há o que ler: gravar aqui apagaria o rascunho */
        if (!caixaRascPronto || !SESSAO.dek || !gid("caixa-descricao")) return caixaRascFila;
        const v = caixaRascColeta(), dek = SESSAO.dek;
        caixaRascFila = caixaRascFila.then(function () { return caixaRascSalvarAgora(v, dek); })
            .catch(function (e) { console.warn("Rascunho não gravado:", e); });
        return caixaRascFila;
    }

    /* Chamada a cada tecla digitada / arquivo escolhido (debounce de 250ms,
       igual ao chat do agente — evita gravar a cada letra). */
    function caixaRascAgendar() {
        if (!caixaRascPronto) return;
        clearTimeout(caixaRascTimer);
        caixaRascTimer = setTimeout(caixaRascDescarregar, 250);
    }

    async function caixaRascLer() {
        await caixaRascFila;
        const d = await caixaRascAbrirDb();
        const reg = await new Promise(function (ok, no) {
            const rq = d.transaction(["estado"], "readonly").objectStore("estado").get("rascunho");
            rq.onsuccess = function () { ok(rq.result || null); };
            rq.onerror = function () { no(rq.error || new Error("Falha ao ler o rascunho.")); };
        });
        if (!reg || !reg.cif) return reg;
        if (!SESSAO.dek) throw new Error("Sessão bloqueada");
        return cxDecifrar(SESSAO.dek, reg.iv, reg.ct, "rascunho");
    }

    /* Cifra o rascunho que uma versão antiga deixou em texto puro */
    async function caixaRascMigrar() {
        const reg = await caixaRascLer();
        if (reg && reg.k && reg.valores && SESSAO.dek) await caixaRascSalvarAgora(reg.valores, SESSAO.dek);
    }
    document.addEventListener("erp:liberado", function () {
        caixaRascMigrar().catch(function (e) { console.warn("Rascunho antigo não migrado:", e); });
    });
    document.addEventListener("erp:bloqueando", function () { caixaRascDescarregar(); });
    document.addEventListener("erp:bloqueado", function () { anexoCache = {}; caixaAnexoPendente = null; });

    async function caixaRascApagar() {
        clearTimeout(caixaRascTimer);
        await caixaRascFila;
        const d = await caixaRascAbrirDb();
        await new Promise(function (ok) {
            const tx = d.transaction(["estado"], "readwrite");
            tx.objectStore("estado").delete("rascunho");
            tx.oncomplete = ok; tx.onerror = tx.onabort = ok;
        });
    }

    function caixaAtualizarStatusAnexo() {
        const p = gid("caixa-anexo-status");
        if (!p) return;
        p.textContent = caixaAnexoPendente ? "📎 " + caixaAnexoPendente.nome + " (" + tamanhoLegivel(caixaAnexoPendente.tamanho || 0) + ")" : "";
    }

    /* Restaura o rascunho salvo (se houver) ao abrir a aba. Chamada uma
       única vez por desenhar(). O <input type="file"> não pode ser
       preenchido por código (segurança do navegador), então o anexo
       restaurado fica só em memória (caixaAnexoPendente) até salvar. */
    async function caixaRascRestaurar() {
        try {
            const reg = await caixaRascLer();
            caixaRascPronto = true;
            if (!reg || !reg.valores) return;
            const v = reg.valores;
            if (gid("caixa-tipo") && v.tipo) gid("caixa-tipo").value = v.tipo;
            if (gid("caixa-descricao")) gid("caixa-descricao").value = v.descricao || "";
            if (gid("caixa-categoria")) gid("caixa-categoria").value = v.categoria || "";
            if (gid("caixa-vencimento")) gid("caixa-vencimento").value = v.dataVencimento || "";
            if (gid("caixa-valor")) gid("caixa-valor").value = v.valor || "";
            if (gid("caixa-parcelas")) gid("caixa-parcelas").value = v.parcelas || "1";
            if (gid("caixa-codbarras")) gid("caixa-codbarras").value = v.codigoBarras || "";
            caixaAnexoPendente = v.anexo || null;
            caixaAtualizarStatusAnexo();
            mostrarAlerta("Rascunho anterior restaurado — revise e salve, ou descarte.", "sucesso");
        } catch (e) {
            caixaRascPronto = true; /* mesmo sem conseguir ler, passa a gravar dali pra frente */
            console.warn("Não foi possível restaurar o rascunho:", e);
        }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: AÇÕES (criar, pagar, excluir, scanner)  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */

    let caixaOcupado = false;

    async function caixaSalvarNovo() {
        if (caixaOcupado) return;
        garantirArray();
        const v = {
            tipo: gid("caixa-tipo").value,
            descricao: gid("caixa-descricao").value.trim(),
            categoria: gid("caixa-categoria").value.trim() || "Sem categoria",
            dataVencimento: gid("caixa-vencimento").value,
            valor: parseFloat(gid("caixa-valor").value),
            parcelas: parseInt(gid("caixa-parcelas").value, 10) || 1,
            codigoBarras: gid("caixa-codbarras").value.trim()
        };
        const erro = validarForm(v);
        if (erro) return mostrarAlerta(erro, "erro");

        caixaOcupado = true;
        gid("btn-caixa-salvar").disabled = true;
        try {
            const grupoId = novoId(361);
            let anexoId = null, anexoTipo = null, anexoFormato = null;
            if (caixaAnexoPendente) {
                anexoTipo = "boleto";
                anexoId = await salvarAnexo(caixaAnexoPendente, anexoTipo, grupoId + 1);
                anexoFormato = caixaAnexoPendente.formato;
            }
            const base = {
                dev: DEV_ID, tipo: v.tipo, descricao: v.descricao, categoria: v.categoria,
                dataVencimento: v.dataVencimento, codigoBarras: v.codigoBarras,
                anexoId: anexoId, anexoTipo: anexoTipo, anexoFormato: anexoFormato, criadoEm: Date.now()
            };
            const novos = gerarParcelas(base, v.valor, v.parcelas, grupoId);
            fin.lancamentos.push.apply(fin.lancamentos, novos);
            await salvarFin();
            await caixaRascApagar();
            caixaLimparForm();
            caixaRender();
            mostrarAlerta(v.parcelas > 1 ? novos.length + " parcelas lançadas." : "Lançamento registrado.", "sucesso");
        } catch (e) {
            console.error(e);
            mostrarAlerta("Erro ao salvar lançamento: " + e.message, "erro");
        } finally {
            caixaOcupado = false;
            gid("btn-caixa-salvar").disabled = false;
        }
    }

    async function caixaDarBaixa(id) {
        garantirArray();
        const l = fin.lancamentos.find(function (x) { return x.id === id; });
        if (!l || l.status === "pago") return;
        if (!confirm("Marcar \"" + l.descricao + "\" (" + moeda(l.valor) + ") como " + (l.tipo === "entrada" ? "recebido" : "pago") + " hoje?\n\nO comprovante é opcional: use o botão 📎 da conta.")) return;
        try {
            l.dataPagamento = hojeISO();
            l.status = "pago";
            l.atualizadoEm = Date.now();
            await salvarFin();
            caixaRender();
            mostrarAlerta("Lançamento marcado como pago.", "sucesso");
        } catch (e) {
            console.error(e);
            mostrarAlerta("Erro ao dar baixa: " + e.message, "erro");
        }
    }

    /* Anexa ou troca o boleto/comprovante a qualquer momento */
    function caixaAnexar(id) {
        garantirArray();
        const l = fin.lancamentos.find(function (x) { return x.id === id; });
        if (!l) return;
        const input = document.createElement("input");
        input.type = "file"; input.accept = "image/*,application/pdf,.pdf";
        input.onchange = async function () {
            const file = input.files && input.files[0];
            if (!file) return;
            if (l.anexoId && !confirm("Trocar o anexo atual por este arquivo?")) return;
            try {
                await trocarAnexo(l, file, l.status === "pago" ? "comprovante" : "boleto");
                l.atualizadoEm = Date.now();
                await salvarFin();
                caixaRender();
                mostrarAlerta("Anexo salvo.", "sucesso");
            } catch (e) {
                console.error(e);
                mostrarAlerta("Erro ao anexar: " + e.message, "erro");
            }
        };
        input.click();
    }

    async function caixaExcluir(id) {
        garantirArray();
        const l = fin.lancamentos.find(function (x) { return x.id === id; });
        if (!l) return;
        if (!confirm("Excluir este lançamento" + (l.parcela && l.parcela.total > 1 ? " (só esta parcela)" : "") + "?")) return;
        if (l.anexoId) { try { await ctxApagar(l.anexoId); } catch (e) { console.warn(e); } }
        fin.lancamentos = fin.lancamentos.filter(function (x) { return x.id !== id; });
        fin.lancRemovidos = fin.lancRemovidos || {};
        fin.lancRemovidos[(l.dev || "") + ":" + l.id] = Date.now(); /* para a mesclagem de backup não trazer de volta */
        await salvarFin();
        caixaRender();
        mostrarAlerta("Lançamento excluído.", "sucesso");
    }

    function caixaAbrirScanner() {
        if (typeof window.abrirScanner !== "function") {
            return mostrarAlerta("Leitor de código (mod_produtos.js) não carregado.", "erro");
        }
        window.abrirScanner(function (cod) {
            gid("caixa-codbarras").value = cod;
            caixaRascAgendar();
            mostrarAlerta("Código lido.", "sucesso");
        });
    }

    function caixaCopiarCodigo() {
        const val = gid("caixa-codbarras").value;
        if (!val) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(val).then(function () { mostrarAlerta("Código copiado.", "sucesso"); });
        } else {
            mostrarAlerta("Não foi possível copiar automaticamente: selecione e copie manualmente.", "erro");
        }
    }

    function caixaLimparForm() {
        ["caixa-descricao", "caixa-categoria", "caixa-vencimento", "caixa-valor", "caixa-codbarras"].forEach(function (id) {
            if (gid(id)) gid(id).value = "";
        });
        if (gid("caixa-parcelas")) gid("caixa-parcelas").value = "1";
        if (gid("caixa-anexo")) gid("caixa-anexo").value = "";
        if (gid("caixa-tipo")) gid("caixa-tipo").value = "saida";
        caixaAnexoPendente = null;
        caixaAtualizarStatusAnexo();
    }

    async function caixaDescartarRascunho() {
        caixaLimparForm();
        await caixaRascApagar();
        mostrarAlerta("Rascunho descartado.", "sucesso");
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: FILTROS E LISTAGEM                  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */

    function caixaFiltrados() {
        garantirArray();
        const de = gid("caixa-de") ? gid("caixa-de").value : "";
        const ate = gid("caixa-ate") ? gid("caixa-ate").value : "";
        const tipo = gid("caixa-ftipo") ? gid("caixa-ftipo").value : "";
        const status = gid("caixa-fstatus") ? gid("caixa-fstatus").value : "";
        const busca = (gid("caixa-busca") ? gid("caixa-busca").value : "").toLowerCase().trim();
        return fin.lancamentos.filter(function (l) {
            if (de && l.dataVencimento < de) return false;
            if (ate && l.dataVencimento > ate) return false;
            if (tipo && l.tipo !== tipo) return false;
            if (status && l.status !== status) return false;
            if (busca && (l.descricao + " " + l.categoria).toLowerCase().indexOf(busca) === -1) return false;
            return true;
        }).sort(function (a, b) { return (a.dataVencimento || "").localeCompare(b.dataVencimento || ""); });
    }

    function linhaHtml(l) {
        const sv = statusVisual(l);
        const sinal = l.tipo === "entrada" ? "+" : "−";
        const cor = l.tipo === "entrada" ? "text-green-700" : "text-red-700";
        const parcelaTxt = l.parcela && l.parcela.total > 1 ? " (" + l.parcela.numero + "/" + l.parcela.total + ")" : "";
        const iconeAnexo = l.anexoFormato === "pdf" ? "📄" : "📎";
        return (
            '<div class="border rounded p-3 mb-2 flex flex-wrap items-center gap-2" data-lanc-id="' + l.id + '">' +
                '<div class="flex-1 min-w-[180px]">' +
                    '<b>' + esc(l.descricao) + '</b>' + esc(parcelaTxt) +
                    '<p class="text-xs text-gray-500">' + esc(l.categoria) + ' • vence ' + fmtData(l.dataVencimento) + '</p>' +
                    '<p class="text-xs ' + sv.cls + '">' + sv.txt + '</p>' +
                '</div>' +
                '<div class="font-bold ' + cor + '">' + sinal + ' ' + moeda(l.valor) + '</div>' +
                (l.anexoId ? '<button type="button" class="text-xs underline" data-ver-anexo="' + l.anexoId + '">' + iconeAnexo + ' ver anexo</button>' : '') +
                (l.status !== "pago" ? '<button type="button" class="bg-green-600 text-white text-xs font-bold px-2 py-1 rounded" data-pagar="' + l.id + '">Dar baixa</button>' : '') +
                '<button type="button" class="text-xs underline" data-anexar="' + l.id + '">📎 ' + (l.anexoId ? 'trocar anexo' : l.status === "pago" ? 'comprovante' : 'anexar') + '</button>' +
                '<button type="button" class="text-xs text-red-600 underline" data-excluir="' + l.id + '">excluir</button>' +
            '</div>'
        );
    }

    function caixaRender() {
        const lista = caixaFiltrados();
        const box = gid("caixa-lista");
        if (!box) return;
        const totalEntradas = lista.filter(function (l) { return l.tipo === "entrada"; }).reduce(function (s, l) { return s + l.valor; }, 0);
        const totalSaidas = lista.filter(function (l) { return l.tipo === "saida"; }).reduce(function (s, l) { return s + l.valor; }, 0);
        gid("caixa-resumo").innerHTML =
            '<span class="text-green-700 font-bold">Entradas: ' + moeda(totalEntradas) + '</span> · ' +
            '<span class="text-red-700 font-bold">Saídas: ' + moeda(totalSaidas) + '</span> · ' +
            '<span class="font-bold">Saldo do filtro: ' + moeda(totalEntradas - totalSaidas) + '</span>';
        box.innerHTML = lista.length
            ? lista.map(linhaHtml).join("")
            : '<p class="text-sm text-gray-500">Nenhum lançamento neste filtro.</p>';
    }

    async function caixaVerAnexo(id) {
        const processado = await carregarAnexo(id);
        if (!processado) return mostrarAlerta("Anexo não encontrado.", "erro");
        try {
            const blob = dataUrlParaBlob(processado.dataUrl);
            const url = URL.createObjectURL(blob);
            window.open(url, "_blank");
            setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
        } catch (e) {
            console.error(e);
            mostrarAlerta("Não foi possível abrir o anexo.", "erro");
        }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: REGISTRO NO AGENTE DE IA (mod_03)   */
    /* Chamada só pelo botão "✅ Cadastrar" do chat — nunca sozinha.  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */

    /* 'anexoChat' é o anexo cru do chat ({nome, tipo, mime, dataUrl}),
       não comprimido ainda — aqui comprimimos (se for imagem) e salvamos
       pelo MESMO caminho (ctxGravar) usado pelo formulário manual. */
    async function caixaRegistrarDeExtracao(dados, anexoChat) {
        garantirArray();
        const v = {
            tipo: dados.tipo === "entrada" ? "entrada" : "saida",
            descricao: String(dados.descricao || "").trim() || "Lançamento via IA",
            categoria: String(dados.categoria || "").trim() || "Sem categoria",
            dataVencimento: /^\d{4}-\d{2}-\d{2}$/.test(dados.dataVencimento || "") ? dados.dataVencimento : hojeISO(),
            valor: parseFloat(dados.valor),
            codigoBarras: String(dados.codigoBarras || "").trim()
        };
        if (!(v.valor > 0)) throw new Error("Não foi possível identificar um valor válido no documento — confira e lance manualmente.");

        let anexoId = null, anexoTipo = null, anexoFormato = null;
        if (anexoChat && anexoChat.dataUrl) {
            let processado;
            if (anexoChat.tipo === "pdf") {
                processado = { dataUrl: anexoChat.dataUrl, formato: "pdf", nome: anexoChat.nome || "documento.pdf", tamanho: anexoChat.dataUrl.length };
            } else {
                const blob = dataUrlParaBlob(anexoChat.dataUrl);
                const comprimido = await comprimirImagem(blob, 1000, 1400, 0.75);
                processado = { dataUrl: comprimido, formato: "imagem", nome: anexoChat.nome || "anexo.jpg", tamanho: blob.size };
            }
            anexoTipo = "boleto";
            anexoId = await salvarAnexo(processado, anexoTipo, Date.now());
            anexoFormato = processado.formato;
        }
        const grupoId = novoId(361);
        const base = {
            dev: DEV_ID, tipo: v.tipo, descricao: v.descricao, categoria: v.categoria,
            dataVencimento: v.dataVencimento, codigoBarras: v.codigoBarras,
            anexoId: anexoId, anexoTipo: anexoTipo, anexoFormato: anexoFormato, criadoEm: Date.now()
        };
        const novo = gerarParcelas(base, v.valor, 1, grupoId)[0];
        fin.lancamentos.push(novo);
        await salvarFin();
        caixaRender();
        return novo;
    }

    /* Registra no "encaixe" genérico do mod_03 — se o mod_03 ainda não
       carregou (ordem de script), simplesmente não registra; a conversa
       com anexo continua funcionando normal, só sem a extração. */
    if (typeof window.ERP_IA_registrarExtrator === "function") {
        window.ERP_IA_registrarExtrator({
            nome: "Financeiro",
            marcador: "CAIXA_EXTRACAO",
            instrucaoPrompt:
                "Se o anexo enviado (imagem ou PDF) for um boleto, comprovante de pagamento ou conta a pagar/receber, " +
                "extraia os dados visíveis e responda primeiro com um resumo legível em português para o usuário conferir. " +
                "Em seguida, inclua OBRIGATORIAMENTE (sem usar ``` nem qualquer markdown ao redor) um bloco exatamente neste formato:\n" +
                "<<<CAIXA_EXTRACAO>>>\n" +
                '{"tipo":"entrada ou saida","descricao":"...","valor":0.00,"dataVencimento":"AAAA-MM-DD","categoria":"...","codigoBarras":"..."}\n' +
                "<<<FIM_CAIXA_EXTRACAO>>>\n" +
                "Se não tiver certeza de algum campo, deixe-o vazio (ou 0 para valor) em vez de inventar. " +
                "Se o anexo não parecer um boleto/comprovante/conta, NÃO inclua esse bloco. " +
                "IMPORTANTE: você nunca deve afirmar que já cadastrou, salvou ou lançou algo — isso só acontece se o usuário " +
                "clicar no botão de confirmação que o aplicativo mostra depois da sua resposta.",
            aoConfirmar: caixaRegistrarDeExtracao
        });
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 7: TELA (ERP_MODULOS.caixa)             */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */

    window.ERP_MODULOS.caixa = {
        desenhar: function (root) {
            garantirArray();
            caixaRascPronto = false; /* nova montagem da tela: só volta a gravar depois de tentar restaurar */
            root.innerHTML =
                '<h2 class="text-lg font-bold text-gray-700 mb-3">💰 Financeiro</h2>' +

                '<div class="bg-white rounded shadow p-4 mb-4">' +
                    '<h3 class="font-bold mb-2">Novo lançamento</h3>' +
                    '<div class="flex flex-col gap-2">' +
                        '<select id="caixa-tipo" class="w-full border rounded p-2 text-sm bg-white">' +
                            '<option value="saida">Saída (gasto)</option><option value="entrada">Entrada (recebimento)</option>' +
                        '</select>' +
                        '<input id="caixa-descricao" placeholder="Descrição" class="w-full border rounded p-2 text-sm">' +
                        '<input id="caixa-categoria" list="caixa-categorias" placeholder="Categoria" class="w-full border rounded p-2 text-sm">' +
                        '<datalist id="caixa-categorias"></datalist>' +
                        '<div class="flex gap-2">' +
                            '<input id="caixa-vencimento" type="date" class="flex-1 min-w-0 border rounded p-2 text-sm">' +
                            '<input id="caixa-valor" type="number" step="0.01" placeholder="Valor da parcela" class="flex-1 min-w-0 border rounded p-2 text-sm">' +
                        '</div>' +
                        '<label class="text-xs text-gray-600">Número de parcelas' +
                            '<input id="caixa-parcelas" type="number" min="1" max="360" value="1" class="w-full border rounded p-2 text-sm mt-1">' +
                        '</label>' +
                        '<label class="text-xs text-gray-600">Código de barras / Pix copia-e-cola' +
                            '<div class="flex gap-2 mt-1">' +
                                '<input id="caixa-codbarras" class="flex-1 min-w-0 border rounded p-2 text-sm">' +
                                '<button id="btn-caixa-scan" type="button" class="shrink-0 w-11 h-11 flex items-center justify-center bg-adminDark text-white rounded text-lg leading-none" title="Ler código">📷</button>' +
                                '<button id="btn-caixa-copiar" type="button" class="shrink-0 w-11 h-11 flex items-center justify-center bg-gray-300 rounded text-lg leading-none" title="Copiar">📋</button>' +
                            '</div>' +
                        '</label>' +
                        '<label class="text-xs text-gray-600">Anexo — imagem ou PDF (boleto; depois de pagar, você pode trocar pelo comprovante)' +
                            '<input id="caixa-anexo" type="file" accept="image/*,application/pdf,.pdf" class="w-full border rounded p-2 text-sm mt-1">' +
                        '</label>' +
                        '<p id="caixa-anexo-status" class="text-xs text-gray-500"></p>' +
                    '</div>' +
                    '<div class="flex gap-2 mt-3">' +
                        '<button id="btn-caixa-salvar" type="button" class="flex-1 bg-adminDark text-white font-bold py-2 rounded text-sm">Salvar lançamento</button>' +
                        '<button id="btn-caixa-limpar" type="button" class="bg-gray-300 text-gray-800 font-bold py-2 px-3 rounded text-sm">Limpar</button>' +
                    '</div>' +
                '</div>' +

                '<div class="bg-white rounded shadow p-4 mb-3 flex flex-wrap items-end gap-2">' +
                    '<div><label class="block text-xs font-bold mb-1">De</label><input type="date" id="caixa-de" class="border rounded p-2 text-sm"></div>' +
                    '<div><label class="block text-xs font-bold mb-1">Até</label><input type="date" id="caixa-ate" class="border rounded p-2 text-sm"></div>' +
                    '<select id="caixa-ftipo" class="border rounded p-2 text-sm bg-white"><option value="">Todos</option><option value="entrada">Entradas</option><option value="saida">Saídas</option></select>' +
                    '<select id="caixa-fstatus" class="border rounded p-2 text-sm bg-white"><option value="">Previsto e pago</option><option value="previsto">Só previsto</option><option value="pago">Só pago</option></select>' +
                    '<input id="caixa-busca" placeholder="Buscar..." class="border rounded p-2 text-sm flex-1">' +
                '</div>' +
                '<p id="caixa-resumo" class="text-sm mb-2"></p>' +
                '<div id="caixa-lista"></div>';

            /* Preenche sugestões de categoria com o que já foi usado */
            const cats = Array.from(new Set(fin.lancamentos.map(function (l) { return l.categoria; }).filter(Boolean)));
            gid("caixa-categorias").innerHTML = cats.map(function (c) { return '<option value="' + esc(c) + '">'; }).join("");

            gid("btn-caixa-salvar").onclick = caixaSalvarNovo;
            gid("btn-caixa-limpar").onclick = caixaDescartarRascunho;
            gid("btn-caixa-scan").onclick = caixaAbrirScanner;
            gid("btn-caixa-copiar").onclick = caixaCopiarCodigo;
            ["caixa-de", "caixa-ate", "caixa-ftipo", "caixa-fstatus"].forEach(function (id) { gid(id).onchange = caixaRender; });
            gid("caixa-busca").oninput = caixaRender;

            /* Autosave do rascunho a cada alteração (debounce de 250ms) */
            ["caixa-tipo", "caixa-descricao", "caixa-categoria", "caixa-vencimento", "caixa-valor", "caixa-parcelas", "caixa-codbarras"].forEach(function (id) {
                gid(id).addEventListener("input", caixaRascAgendar);
                gid(id).addEventListener("change", caixaRascAgendar);
            });
            gid("caixa-anexo").onchange = async function (ev) {
                const file = ev.target.files && ev.target.files[0];
                if (!file) return;
                try {
                    caixaAnexoPendente = await caixaProcessarArquivo(file);
                    caixaAtualizarStatusAnexo();
                    caixaRascAgendar();
                } catch (e) {
                    mostrarAlerta(e.message, "erro");
                    ev.target.value = "";
                }
            };

            gid("caixa-lista").onclick = function (ev) {
                const pagar = ev.target.closest("[data-pagar]");
                const excluir = ev.target.closest("[data-excluir]");
                const anexar = ev.target.closest("[data-anexar]");
                const anexo = ev.target.closest("[data-ver-anexo]");
                if (pagar) caixaDarBaixa(Number(pagar.getAttribute("data-pagar")));
                else if (anexar) caixaAnexar(Number(anexar.getAttribute("data-anexar")));
                else if (excluir) caixaExcluir(Number(excluir.getAttribute("data-excluir")));
                else if (anexo) caixaVerAnexo(Number(anexo.getAttribute("data-ver-anexo")));
            };

            caixaRender();
            caixaRascRestaurar(); /* assíncrono: preenche o formulário se houver rascunho salvo */
        }
    };

    /* Exposto só para o harness de teste (Protocolo de Teste Real);
       não é usado por nenhum outro módulo em produção. */
    if (typeof module !== "undefined" && module.exports) {
        module.exports = {
            somarMeses: somarMeses, gerarParcelas: gerarParcelas, validarForm: validarForm,
            statusVisual: statusVisual, formatoDeArquivo: formatoDeArquivo, tamanhoLegivel: tamanhoLegivel
        };
    }
})();
