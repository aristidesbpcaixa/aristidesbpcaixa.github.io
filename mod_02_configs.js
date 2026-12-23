/* =====================================================================
   aristidesbp_caixa — mod_02_configs.js
   Módulo: Configurações, senha, backup e restauração por arquivo, apagar banco.
   Tudo local (IndexedDB): este módulo não fala com nenhum servidor.
   Padrão: Plug & Play (IIFE) + Zero Trust
   ===================================================================== */
(function () {
    "use strict";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: CONFIGURAÇÕES GERAIS E SENHA        */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    async function salvarConfigsGerais() {
        const mpLink = gid("cfg-mplink").value.trim(), mpAtivo = gid("cfg-mp").checked;
        if (!ehHttps(mpLink) || (mpAtivo && !mpLink)) return mostrarAlerta("O link do Mercado Pago deve começar com https://", "erro");

        const c = catalogoAtual.config;
        c.mpLink = mpLink;
        c.mpAtivo = mpAtivo;
        c.temaToggle = gid("cfg-tema").checked;
        c.mostrarConsole = gid("cfg-console").checked;

        await salvarNoIndexedDB(catalogoAtual);
        mostrarAlerta("Configurações gerais salvas!", "sucesso");
    }

    /* A troca fica toda no núcleo (trocarSenhaSegura): o registro da senha é gravado
       uma única vez, já com a chave dos dados embrulhada. */
    async function alterarSenhaLocal() {
        if (!SESSAO.dek) return mostrarAlerta("Sessão bloqueada ou sem WebCrypto.", "erro");
        const btn = gid("btn-sen-alt");
        if (btn.disabled) return;
        btn.disabled = true;
        try {
            await trocarSenhaSegura(gid("sen-atual").value, gid("sen-nova").value);
            gid("sen-atual").value = "";
            gid("sen-nova").value = "";
            mostrarAlerta("Senha alterada com sucesso!", "sucesso");
        } catch (e) {
            mostrarAlerta(e.message || "Não foi possível trocar a senha.", "erro");
        } finally {
            btn.disabled = false;
        }
    }

    async function apagarBancoLocal() {
        if (confirm("Deseja baixar um backup antes de apagar tudo?")) {
            await exportarBackup();
        }
        const f = prompt("ATENÇÃO: isso apaga TODO o banco deste aparelho.\nPara confirmar, digite exatamente: quero apagar o banco");
        if (f === null) return;
        if (f.trim().toLowerCase() !== "quero apagar o banco") {
            return mostrarAlerta("Frase incorreta. Nada foi apagado.", "erro");
        }
        await dbLimparTudo();
        location.reload();
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: BACKUP LOCAL, EXEMPLO E MESCLAGEM   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* O backup leva o cadastro e o financeiro. Senha, biometria e chaves de IA NUNCA saem do aparelho. */
    async function montarBackup() {
        return {
            formato: "erp-abp-backup",
            versao: 7,
            geradoEm: new Date().toISOString(),
            registros: [{ id: 1, dados: catalogoAtual }, { id: 2, dados: fin }],
            contextos: await lerTabela("contexto")
        };
    }

    async function exportarBackup() {
        baixar(nomeVersao("backup_aristidesbp_caixa", "json"), JSON.stringify(await montarBackup()));
        mostrarAlerta("Backup gerado! Guarde em local seguro." + (window.agenteIr ? " As chaves de IA não vão no arquivo." : ""), "sucesso");
    }

    /* Só imagem comum ou PDF: o anexo é aberto numa aba do próprio app, então HTML e SVG são recusados. */
    function anexoValido(c) {
        return typeof c.dados === "string" && /^data:(image\/(png|jpe?g|webp|gif|bmp)|application\/pdf);base64,/i.test(c.dados);
    }

    /* Junta as Fontes e os anexos do backup. 'anexosUsados' = { idNoBackup: 1 } dos anexos que
       algum lançamento vai usar. Devolve { n, mapa }, com mapa[idNoBackup] = id neste aparelho. */
    async function mesclarContextos(lista, anexosUsados) {
        const res = { n: 0, mapa: {} };
        if (!Array.isArray(lista) || !lista.length) return res;
        const chaveFonte = function (x) { return (x.titulo || "") + "|" + String(x.conteudo || "").length; };
        const chaveAnexo = function (x) { return x.uid ? "u|" + x.uid : "s|" + x.lancId + "|" + x.criadoEm + "|" + String(x.dados || "").length; };
        const fontes = {}, anexos = {};
        (await lerTabela("contexto")).forEach(function (x) {
            if (x.tipoRegistro === "anexoCaixa") anexos[chaveAnexo(x)] = x.id;
            else fontes[chaveFonte(x)] = 1;
        });
        for (let i = 0; i < lista.length; i++) {
            const c = lista[i];
            if (!c || typeof c !== "object") continue;
            const novo = Object.assign({}, c);
            delete novo.id;
            if (c.tipoRegistro !== "anexoCaixa") {
                novo.titulo = L_TXT(c.titulo); novo.conteudo = typeof c.conteudo === "string" ? c.conteudo : "";
                novo.imagens = L_LISTA(c.imagens); novo.atualizadoEm = L_NUM(c.atualizadoEm);
            }
            if (c.tipoRegistro === "anexoCaixa") {
                if (!anexosUsados || !anexosUsados[c.id] || !anexoValido(c)) continue;
                const ka = chaveAnexo(c);
                if (!(ka in anexos)) anexos[ka] = await ctxGravar(novo);
                res.mapa[c.id] = anexos[ka];
                continue;
            }
            const kf = chaveFonte(c);
            if (fontes[kf]) continue;
            await ctxGravar(novo);
            fontes[kf] = 1;
            res.n++;
        }
        return res;
    }

    /* 🔒 Nada que vem de um arquivo é confiável: cada registro é remontado só com os campos conhecidos e no tipo certo. */
    const L_NUM = function (v) { const n = Number(v); return isFinite(n) ? n : 0; };
    const L_TXT = function (v, max) { return (v == null || typeof v === "object" ? "" : String(v)).slice(0, max || 500); };
    const L_ID = function (v) { return v == null || v === "" ? null : (L_NUM(v) || null); };
    const L_ISO = function (v) { const d = typeof v === "string" || typeof v === "number" ? new Date(v) : null; return d && !isNaN(d) ? d.toISOString() : ""; };
    const L_LISTA = function (v) { return Array.isArray(v) ? v : []; };
    const L_FORMA = function (v) { return ["Dinheiro", "Pix", "Cartão"].indexOf(v) !== -1 ? v : L_TXT(v, 30); };
    const L_IMG = function (v) { return typeof v === "string" && (/^data:image\//i.test(v) || (/^https:/i.test(v) && ehHttps(v))) ? v : ""; };

    function limparItens(lista) {
        return L_LISTA(lista).filter(function (i) { return i && typeof i === "object"; }).map(function (i) {
            return { id: L_NUM(i.id), nome: L_TXT(i.nome, 1000), preco: L_NUM(i.preco), qtd: L_NUM(i.qtd) };
        });
    }

    /* Devolve o registro limpo, ou null quando falta o essencial (id ou data) */
    const LIMPAR_FIN = {
        vendas: function (x) {
            const p = x.peso && typeof x.peso === "object" ? x.peso : null;
            const o = { id: L_ID(x.id), dev: L_TXT(x.dev, 40), turno: L_ID(x.turno), clienteId: L_ID(x.clienteId), data: L_ISO(x.data),
                itens: limparItens(x.itens), total: L_NUM(x.total), forma: L_FORMA(x.forma), recebido: L_NUM(x.recebido), troco: L_NUM(x.troco),
                peso: p ? { esperado: L_NUM(p.esperado), real: L_NUM(p.real), ok: !!p.ok } : null };
            if (x.status === "cancelada") { o.status = "cancelada"; o.canceladaEm = L_ISO(x.canceladaEm); o.motivoCancel = L_TXT(x.motivoCancel, 200); }
            return o;
        },
        pedidos: function (x) {
            const o = { id: L_TXT(x.id, 40), hash: L_TXT(x.hash, 40), total: L_NUM(x.total), data: L_ISO(x.data), dev: L_TXT(x.dev, 40),
                cliente: L_TXT(x.cliente, 120), endereco: L_TXT(x.endereco, 200), cep: L_TXT(x.cep, 9), itens: limparItens(x.itens),
                tel: L_TXT(x.tel, 15), agenda: L_TXT(x.agenda, 60), obs: L_TXT(x.obs, 5000), trocoPara: L_NUM(x.trocoPara), clienteId: L_ID(x.clienteId),
                status: ["pendente", "entregue", "concluido", "cancelado"].indexOf(x.status) !== -1 ? x.status : "concluido", baixa: !!x.baixa };
            if (L_ISO(x.entregueEm)) o.entregueEm = L_ISO(x.entregueEm);
            if (L_ISO(x.pagoEm)) o.pagoEm = L_ISO(x.pagoEm);
            if (x.forma) o.forma = L_FORMA(x.forma);
            if (L_ID(x.turno)) o.turno = L_ID(x.turno);
            if (x.pago && o.forma) o.pago = true;
            return o;
        },
        turnos: function (x) {
            const o = { id: L_ID(x.id), dev: L_TXT(x.dev, 40), inicio: L_ISO(x.inicio), fundo: L_NUM(x.fundo) };
            if (x.assumidoPor) o.assumidoPor = L_TXT(x.assumidoPor, 40);
            if (x.fim) {
                o.fim = L_ISO(x.fim) || o.inicio;
                ["vendasDinheiro", "entregasDinheiro", "sangrias", "esperado", "contado", "diferenca"].forEach(function (k) { o[k] = L_NUM(x[k]); });
            }
            return o;
        },
        saidas: function (x) {
            const o = { id: L_ID(x.id), dev: L_TXT(x.dev, 40), turno: L_ID(x.turno), data: L_ISO(x.data), valor: L_NUM(x.valor), motivo: L_TXT(x.motivo) };
            if (x.estorno) o.estorno = true;
            return o;
        },
        movs: function (x) {
            const o = { id: L_ID(x.id), dev: L_TXT(x.dev, 40), prod: L_ID(x.prod), qtd: L_NUM(x.qtd), motivo: L_TXT(x.motivo), data: L_ISO(x.data) };
            if (x.nf) o.nf = L_TXT(x.nf, 60);
            return o;
        }
    };

    function limparFin(rf, recusados) {
        const out = { lancamentos: rf.lancamentos, lancRemovidos: limparRemovidos(rf.lancRemovidos) };
        Object.keys(LIMPAR_FIN).forEach(function (lista) {
            out[lista] = L_LISTA(rf[lista]).map(function (x) {
                const y = x && typeof x === "object" ? LIMPAR_FIN[lista](x) : null;
                if (y && y.id && (lista === "turnos" ? y.inicio : y.data) && (lista !== "movs" || y.prod)) return y;
                recusados.n++;
                return null;
            }).filter(Boolean);
        });
        return out;
    }

    function limparRemovidos(o) {
        const out = {};
        if (o && typeof o === "object") Object.keys(o).forEach(function (k) { if (k !== "__proto__" && L_NUM(o[k]) > 0) out[k] = L_NUM(o[k]); });
        return out;
    }

    /* Recebe o catálogo já normalizado pelo núcleo e força o tipo de cada campo */
    function limparCatalogo(rc) {
        rc.produtos.forEach(function (p) {
            ["nome", "tamanho", "compra", "venc", "codigo", "ncm", "cest", "cfop", "un", "orig", "csosn", "custo"].forEach(function (k) { p[k] = L_TXT(p[k]); });
            p.categoria = L_TXT(p.categoria, 100) || "Sem categoria";
            p.descricao = L_TXT(p.descricao, 5000);
            p.opcoesTxt = L_TXT(p.opcoesTxt, 20000);
            p.imagem = L_IMG(p.imagem);
            p.atualizadoEm = L_NUM(p.atualizadoEm);
            p.opcoes = L_LISTA(p.opcoes).filter(function (o) { return o && typeof o === "object"; }).map(function (o) {
                return { nome: L_TXT(o.nome, 60), obrig: !!o.obrig, multi: !!o.multi, max: Math.max(1, L_NUM(o.max)),
                    itens: L_LISTA(o.itens).filter(function (i) { return i && typeof i === "object"; }).map(function (i) { return { nome: L_TXT(i.nome, 60), preco: L_NUM(i.preco) }; }) };
            });
        });
        rc.clientes = L_LISTA(rc.clientes).filter(function (c) { return c && typeof c === "object" && L_ID(c.id); }).map(function (c) {
            return { id: L_ID(c.id), nome: L_TXT(c.nome, 200), telefone: L_TXT(c.telefone, 20).replace(/\D/g, ""), endereco: L_TXT(c.endereco), cep: L_TXT(c.cep, 9),
                email: L_TXT(c.email, 200), obs: L_TXT(c.obs, 5000), criadoEm: L_ISO(c.criadoEm), atualizadoEm: L_NUM(c.atualizadoEm) };
        });
        rc.removidos = limparRemovidos(rc.removidos);
        const cfg = {};
        Object.keys(rc.config).forEach(function (k) {
            const v = rc.config[k];
            if (k in CONFIG_PADRAO) {
                if (typeof v !== typeof CONFIG_PADRAO[k]) return;
                if ((k === "mpLink" || k === "sbUrl") && !ehHttps(v)) return;
                if ((k === "logo" || k === "banner") && v !== L_IMG(v)) return;
                if (k === "sbAnon" && !chavePublicaSegura(v)) return;
            } else if (k === "__proto__" || ["string", "number", "boolean"].indexOf(typeof v) === -1) return;
            cfg[k] = v;
        });
        rc.config = cfg;
        return rc;
    }

    /* Confere e limpa um lançamento vindo de arquivo. Devolve null se não servir. */
    function limparLancamento(x) {
        if (!x || typeof x !== "object") return null;
        const num = function (v) { const n = Number(v); return isFinite(n) ? n : 0; };
        const txt = function (v) { return v == null ? "" : String(v); };
        const data = function (v) { return /^\d{4}-\d{2}-\d{2}$/.test(v || "") ? v : ""; };
        const id = num(x.id), p = x.parcela || {};
        if (!id) return null;
        return {
            id: id, dev: txt(x.dev), tipo: x.tipo === "entrada" ? "entrada" : "saida",
            descricao: txt(x.descricao), categoria: txt(x.categoria), codigoBarras: txt(x.codigoBarras),
            valor: num(x.valor), dataVencimento: data(x.dataVencimento), dataPagamento: data(x.dataPagamento),
            status: x.status === "pago" ? "pago" : "previsto",
            grupoId: num(x.grupoId) || null,
            parcela: { numero: num(p.numero) || 1, total: num(p.total) || 1 },
            anexoId: num(x.anexoId) || null,
            anexoTipo: x.anexoTipo === "comprovante" ? "comprovante" : (x.anexoId ? "boleto" : null),
            anexoFormato: x.anexoFormato === "pdf" ? "pdf" : (x.anexoId ? "imagem" : null),
            criadoEm: num(x.criadoEm), atualizadoEm: num(x.atualizadoEm)
        };
    }

    /* Mescla os lançamentos do Controle de Caixa: vence o mais recente (atualizadoEm).
       Não grava nada; devolve a lista final, os que vieram do backup e os anexos que sobraram. */
    function mesclarLancamentos(locais, recebidos, removidos) {
        const chave = function (x) { return (x.dev || "") + ":" + x.id; };
        const mapa = new Map(), sobras = [];
        const r = { lista: [], doBackup: [], sobras: sobras, add: 0, upd: 0 };
        (locais || []).forEach(function (l) { mapa.set(chave(l), l); });
        (Array.isArray(recebidos) ? recebidos : []).forEach(function (bruto) {
            const x = limparLancamento(bruto);
            if (!x) return;
            const k = chave(x), l = mapa.get(k);
            if (removidos[k] >= x.atualizadoEm) return;
            if (!l) r.add++;
            else if (x.atualizadoEm > (l.atualizadoEm || 0)) { r.upd++; if (l.anexoId) sobras.push(l.anexoId); }
            else return;
            mapa.set(k, x);
            r.doBackup.push(x);
        });
        mapa.forEach(function (l, k) {
            if (removidos[k] >= (l.atualizadoEm || 0)) { if (l.anexoId && r.doBackup.indexOf(l) === -1) sobras.push(l.anexoId); }
            else r.lista.push(l);
        });
        r.doBackup = r.doBackup.filter(function (x) { return mapa.get(chave(x)) === x; });
        return r;
    }

    async function mesclarBackupTexto(textoJson) {
        const d = JSON.parse(textoJson);
        if (!d || typeof d !== "object") throw new Error("Arquivo inválido.");
        const formatosOk = ["erp-abp-backup", "cardapio-backup", "agente-ia-backup"];
        if (formatosOk.indexOf(d.formato) === -1) {
            throw new Error("Arquivo inválido: use um Backup gerado pelo aristidesbp_caixa.");
        }

        const reg = function (id) {
            const r = L_LISTA(d.registros).find(function (x) { return x && x.id === id; });
            return r && r.dados && typeof r.dados === "object" ? r.dados : {};
        };

        const recusados = { n: 0 };
        const rc = limparCatalogo(normalizar(reg(1)));
        const rf = limparFin(reg(2), recusados);
        const st = { add: 0, upd: 0, del: 0, mov: 0 };

        /* 1) Produtos: vence o mais recente (atualizadoEm) */
        const rem = {};
        [rc.removidos, catalogoAtual.removidos].forEach(function (o) {
            Object.keys(o || {}).forEach(function (k) { rem[k] = Math.max(rem[k] || 0, o[k]); });
        });

        const mapa = {};
        catalogoAtual.produtos.forEach(function (p) { mapa[p.id] = p; });
        rc.produtos.forEach(function (p) {
            const l = mapa[p.id];
            if (!l) {
                if (!(rem[p.id] >= p.atualizadoEm)) { mapa[p.id] = p; st.add++; }
            } else if (p.atualizadoEm > l.atualizadoEm) {
                mapa[p.id] = p; st.upd++;
            }
        });
        Object.keys(rem).forEach(function (k) {
            if (mapa[k] && rem[k] >= mapa[k].atualizadoEm) { delete mapa[k]; st.del++; }
        });
        catalogoAtual.produtos = Object.keys(mapa).map(function (k) { return mapa[k]; });

        /* 2) Clientes: vence a edição mais recente */
        const cm = {};
        (catalogoAtual.clientes || []).forEach(function (c) { cm[c.id] = c; });
        (rc.clientes || []).forEach(function (c) {
            const l = cm[c.id];
            if (!l) {
                if (!(rem["c" + c.id] >= c.atualizadoEm)) cm[c.id] = c;
            } else if (c.atualizadoEm > l.atualizadoEm) {
                cm[c.id] = c;
            }
        });
        Object.keys(rem).forEach(function (k) {
            if (k[0] === "c" && cm[k.slice(1)] && rem[k] >= cm[k.slice(1)].atualizadoEm) delete cm[k.slice(1)];
        });
        catalogoAtual.clientes = Object.keys(cm).map(function (k) { return cm[k]; });
        catalogoAtual.removidos = rem;

        /* 3) Config: preenche apenas campos vazios */
        Object.keys(rc.config).forEach(function (k) {
            const l = catalogoAtual.config[k];
            if ((l == null || l === "" || l === CONFIG_PADRAO[k]) && rc.config[k] !== CONFIG_PADRAO[k]) {
                catalogoAtual.config[k] = rc.config[k];
            }
        });

        /* 4) Financeiro e Estoque: união de movimentações */
        ["vendas", "pedidos", "turnos", "saidas", "movs"].forEach(function (lista) {
            const R = { pendente: 1, entregue: 2, concluido: 3, cancelado: 3 };
            const key = function (x) { return (x.dev || "") + ":" + x.id + ":" + (x.hash || ""); };
            const idx = {};
            fin[lista].forEach(function (x, i) { idx[key(x)] = i; });
            (rf[lista] || []).forEach(function (x) {
                const k = key(x);
                if (!(k in idx)) {
                    fin[lista].push(x); idx[k] = fin[lista].length - 1; st.mov++;
                } else if (lista === "vendas" && x.status === "cancelada" && fin[lista][idx[k]].status !== "cancelada") {
                    fin[lista][idx[k]] = x;
                } else if (lista === "turnos" && x.fim && !fin[lista][idx[k]].fim) {
                    fin[lista][idx[k]] = x;
                } else if (lista === "pedidos" && (R[x.status || "concluido"] || 3) > (R[fin[lista][idx[k]].status || "concluido"] || 3)) {
                    fin[lista][idx[k]] = x;
                }
            });
        });

        /* 5) Controle de Caixa: vence o lançamento mais recente, e cada um leva o seu anexo */
        const lrem = {};
        [rf.lancRemovidos, fin.lancRemovidos].forEach(function (o) {
            Object.keys(o || {}).forEach(function (k) { const t = Number(o[k]); if (t > 0) lrem[k] = Math.max(lrem[k] || 0, t); });
        });
        const lanc = mesclarLancamentos(fin.lancamentos, rf.lancamentos, lrem);
        const usados = {};
        lanc.doBackup.forEach(function (x) { if (x.anexoId) usados[x.anexoId] = 1; });
        const ctx = await mesclarContextos(d.contextos, usados), ctxN = ctx.n;
        lanc.doBackup.forEach(function (x) {
            x.anexoId = (x.anexoId && ctx.mapa[x.anexoId]) || null;
            if (!x.anexoId) { x.anexoTipo = null; x.anexoFormato = null; }
        });
        fin.lancamentos = lanc.lista;
        fin.lancRemovidos = lrem;

        await salvarNoIndexedDB(catalogoAtual);
        await salvarFin();
        /* Só depois de salvar: apaga anexos que nenhum lançamento usa mais */
        for (let i = 0; i < lanc.sobras.length; i++) {
            const id = lanc.sobras[i];
            if (fin.lancamentos.some(function (l) { return l.anexoId === id; })) continue;
            try { await ctxApagar(id); } catch (e) { console.warn("Anexo antigo não apagado:", e); }
        }

        mostrarAlerta(
            "Sincronizado: +" + st.add + " prod., " + st.upd + " atualiz., " + st.del + " remov., +" + st.mov + " lanç." +
            (lanc.add || lanc.upd ? ", +" + lanc.add + " conta(s), " + lanc.upd + " atualiz. no caixa" : "") +
            (ctxN ? ", +" + ctxN + " contexto(s)" : "") +
            (recusados.n ? ". ⚠️ " + recusados.n + " registro(s) inválido(s) do arquivo foram recusados." : "."),
            "sucesso"
        );
    }

    async function mesclarBackupArquivo(ev) {
        const file = ev.target.files && ev.target.files[0];
        ev.target.value = "";
        if (!file) return;
        try {
            await mesclarBackupTexto(await file.text());
        } catch (err) {
            console.error(err);
            mostrarAlerta("Erro ao sincronizar: " + err.message, "erro");
        }
    }

    /* ---- Backup de Exemplo UNIFICADO (Produtos, Serviços, Estoque, Cliente e Contexto) ---- */
    function baixarExemploUnificado() {
        const t0 = Date.now(), B = 9000000000000;
        const dia = function (n) { return dataLocal(new Date(t0 + n * 864e5)); };

        const produtos = [
            { id: B + 1, nome: "Água Mineral 500 ml (Exemplo)", categoria: "Exemplo: Simples", preco: 3.5, codigo: "7890000000011", peso: 0.5, controla: true, estMin: 10, descricao: "Produto simples com código de barras, peso e controle de estoque.", atualizadoEm: t0 },
            { id: B + 2, nome: "Brigadeiro Gourmet (Exemplo)", categoria: "Exemplo: Simples", preco: 4.5, tamanho: "unidade", compra: dia(0), venc: dia(7), descricao: "Produto simples com controle de validade (alerta de vencimento).", atualizadoEm: t0 },
            { id: B + 3, nome: "X-Burger Artesanal (Exemplo)", categoria: "Exemplo: Personalizáveis", preco: 24.0, permiteObs: true, opcoesTxt: "Ponto*: Ao ponto; Bem passado\nAdicionais (até 3): Bacon + 4; Queijo extra + 3; Ovo + 2.5", opcoes: [{ nome: "Ponto", obrig: true, multi: false, max: 1, itens: [{ nome: "Ao ponto", preco: 0 }, { nome: "Bem passado", preco: 0 }] }, { nome: "Adicionais", obrig: false, multi: true, max: 3, itens: [{ nome: "Bacon", preco: 4 }, { nome: "Queijo extra", preco: 3 }, { nome: "Ovo", preco: 2.5 }] }], descricao: "Produto personalizável com grupos obrigatórios, adicionais e observação.", atualizadoEm: t0 },
            { id: B + 4, nome: "Limpeza de Ar-Condicionado (Exemplo)", categoria: "Exemplo: Serviços", preco: 120.0, servico: true, duracao: 90, permiteObs: true, descricao: "Serviço com preço fixo e duração estimada.", atualizadoEm: t0 },
            { id: B + 5, nome: "Instalação sob Medida (Exemplo)", categoria: "Exemplo: Serviços", preco: 0, servico: true, orcamento: true, duracao: 120, permiteObs: true, descricao: "Serviço sob orçamento.", atualizadoEm: t0 }
        ];

        const clientes = [
            { id: B + 100, nome: "Cliente Exemplo (Teste)", telefone: "91999990000", endereco: "Rua Exemplo, 123 - Centro", cep: "66000-000", email: "cliente@exemplo.com", obs: "Cadastro de teste do backup unificado.", criadoEm: new Date(t0).toISOString(), atualizadoEm: t0 }
        ];

        const movs = [
            { id: t0 * 1000 + 1, dev: "exemplo", prod: B + 1, qtd: 50, motivo: "Estoque inicial (exemplo)", data: new Date(t0).toISOString() }
        ];

        const contextos = [
            { titulo: "Regras da Loja (Exemplo)", conteudo: "Horário de entrega: 18h às 23h.\nTaxa padrão de entrega: R$ 5,00.\nFormas de pagamento: Pix, Dinheiro e Cartão.", imagens: [], ativo: false, atualizadoEm: t0 }
        ];

        const payload = {
            formato: "erp-abp-backup",
            versao: 6,
            exemplo: true,
            geradoEm: new Date(t0).toISOString(),
            registros: [
                { id: 1, dados: { versao: 8, produtos: produtos, clientes: clientes, removidos: {} } },
                { id: 2, dados: { vendas: [], pedidos: [], turnos: [], saidas: [], movs: movs } }
            ],
            contextos: contextos
        };

        baixar(nomeVersao("backup_exemplo", "json"), JSON.stringify(payload));
        mostrarAlerta("Backup de exemplo unificado baixado! Use 'Sincronizar' abaixo para importar.", "sucesso");
    }

    /* Exposição global controlada para os outros módulos */
    window.exportarBackup = exportarBackup;
    window.BackupLocal = { montar: montarBackup, mesclar: mesclarBackupTexto };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: RENDERIZAÇÃO DA TELA (ERP_MODULOS)  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    window.ERP_MODULOS.configs = {
        desenhar: function (root) {
            root.innerHTML =
                '<h2 class="text-lg font-bold text-gray-700 mb-3">⚙️ Configurações</h2>' +
                '<div class="space-y-4">' +
                    /* Cartão 1: Backup, Sincronização e Exemplo Unificado */
                    '<div class="bg-white rounded shadow p-4 border-l-4 border-blue-600">' +
                        '<h3 class="font-bold text-gray-800 mb-2">💾 Backup, Sincronização e Dados de Exemplo</h3>' +
                        '<div class="flex flex-wrap gap-2">' +
                            '<button id="btn-cfg-bkp" type="button" class="bg-blue-600 text-white font-bold rounded px-3 py-2 text-sm">💾 Backup completo</button>' +
                            '<label class="bg-teal-700 text-white font-bold rounded px-3 py-2 text-sm cursor-pointer">🔄 Sincronizar (mesclar)<input id="inp-cfg-sync" type="file" accept=".json" class="hidden"></label>' +
                            '<button id="btn-cfg-ex" type="button" class="bg-amber-600 text-white font-bold rounded px-3 py-2 text-sm">📦 Baixar exemplo unificado</button>' +
                            '<button id="btn-cfg-apagar" type="button" class="bg-red-900 text-white font-bold rounded px-3 py-2 text-sm">🗑️ Apagar banco</button>' +
                        '</div>' +
                    '</div>' +

                    /* Cartão 2: Configurações gerais */
                    '<div class="bg-white rounded shadow p-4">' +
                        '<h3 class="font-bold text-gray-800 mb-3">⚙️ Gerais do catálogo</h3>' +
                        '<div class="grid sm:grid-cols-2 gap-3 mb-3">' +
                            '<div><label class="block text-xs font-bold mb-1">Link Mercado Pago</label><input id="cfg-mplink" type="url" class="w-full border rounded p-2 text-sm"></div>' +
                            '<div class="flex flex-col justify-end gap-2">' +
                                '<label class="flex items-center gap-2 text-sm"><input id="cfg-mp" type="checkbox" class="h-5 w-5"> Botão Mercado Pago</label>' +
                                '<label class="flex items-center gap-2 text-sm"><input id="cfg-tema" type="checkbox" class="h-5 w-5"> Alternância claro/escuro</label>' +
                                '<label class="flex items-center gap-2 text-sm"><input id="cfg-console" type="checkbox" class="h-5 w-5"> Botão do console mobile</label>' +
                            '</div>' +
                        '</div>' +
                        '<button id="btn-cfg-salvar" type="button" class="mt-4 bg-adminRed text-white font-bold px-5 py-2 rounded shadow text-sm">💾 Salvar configurações</button>' +
                    '</div>' +

                    /* Versão Pro (mod_04): conhecer, instalar ou atualizar */
                    '<div id="cfg-pro"></div>' +

                    /* Cartão 3: Segurança (Alterar Senha) */
                    '<div class="bg-white rounded shadow p-4">' +
                        '<h3 class="font-bold text-gray-800 mb-2">🔒 Alterar senha do painel</h3>' +
                        '<div class="grid sm:grid-cols-3 gap-3">' +
                            '<input id="sen-atual" type="password" placeholder="Senha atual" class="border rounded p-2 text-sm">' +
                            '<input id="sen-nova" type="password" placeholder="Nova senha (mín. 8)" class="border rounded p-2 text-sm">' +
                            '<button id="btn-sen-alt" type="button" class="bg-adminDark text-white font-bold rounded p-2 text-sm">Alterar senha</button>' +
                        '</div>' +
                    '</div>' +

                '</div>';

            /* Preenche valores atuais com segurança */
            const c = catalogoAtual.config;
            gid("cfg-mplink").value = c.mpLink || "";
            gid("cfg-mp").checked = !!c.mpAtivo;
            gid("cfg-tema").checked = !!c.temaToggle;
            gid("cfg-console").checked = !!c.mostrarConsole;

            if (typeof window.proCartao === "function") window.proCartao(gid("cfg-pro"));

            /* Vincula eventos */
            gid("btn-cfg-bkp").onclick = exportarBackup;
            gid("inp-cfg-sync").onchange = mesclarBackupArquivo;
            gid("btn-cfg-ex").onclick = baixarExemploUnificado;
            gid("btn-cfg-apagar").onclick = apagarBancoLocal;
            gid("btn-cfg-salvar").onclick = salvarConfigsGerais;
            gid("btn-sen-alt").onclick = alterarSenhaLocal;
        }
    };
})();
