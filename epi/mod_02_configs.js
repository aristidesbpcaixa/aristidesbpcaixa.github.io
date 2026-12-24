/* =====================================================================
   PEI Colaborativo — mod_02_configs.js · v1912261321
   Módulo: Configurações Gerais, Segurança, Backup/Sync, Nuvem (CBK1) e Assistente Supabase v4
   Padrão: Plug & Play (IIFE) + Zero Trust
   ===================================================================== */
(function () {
    "use strict";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: ESTADO INTERNO E SQL DO SUPABASE    */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const NUVEM = { token: null, uid: null };

    const SQL_BACKUP = [
        "-- supabase_backup.sql — Backup criptografado na nuvem (PEI Colaborativo)",
        "insert into storage.buckets (id, name, public, file_size_limit)",
        "values ('backups', 'backups', false, 52428800)",
        "on conflict (id) do update set public = false;",
        "",
        "drop policy if exists backups_select on storage.objects;",
        "drop policy if exists backups_insert on storage.objects;",
        "drop policy if exists backups_delete on storage.objects;",
        "create policy backups_select on storage.objects for select to authenticated",
        "  using (bucket_id = 'backups' and (storage.foldername(name))[1] = auth.uid()::text);",
        "create policy backups_insert on storage.objects for insert to authenticated",
        "  with check (bucket_id = 'backups' and (storage.foldername(name))[1] = auth.uid()::text);",
        "create policy backups_delete on storage.objects for delete to authenticated",
        "  using (bucket_id = 'backups' and (storage.foldername(name))[1] = auth.uid()::text);"
    ].join("\n");

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: CONFIGURAÇÕES GERAIS E SENHA        */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    async function salvarConfigsGerais() {
        const sbUrl = gid("cfg-sbUrl").value.trim();
        const sbAnon = gid("cfg-sbAnon").value.trim();

        if (!chavePublicaSegura(sbAnon)) {
            return mostrarAlerta("Chave SECRETA (service_role / sb_secret_) bloqueada! Use apenas a chave pública (anon/publishable).", "erro");
        }
        if (!ehHttps(sbUrl)) {
            return mostrarAlerta("A URL do Supabase deve começar com https://", "erro");
        }

        const c = catalogoAtual.config;
        c.sbUrl = sbUrl;
        c.sbAnon = sbAnon;

        await salvarNoIndexedDB(catalogoAtual);
        mostrarAlerta("Configurações gerais salvas!", "sucesso");
    }

    async function alterarSenhaLocal() {
        if (!SESSAO.chave) return mostrarAlerta("Sessão bloqueada ou sem WebCrypto.", "erro");
        const atual = gid("sen-atual").value;
        const nova = gid("sen-nova").value;
        const reg = await regLer(4);

        if (!reg) return mostrarAlerta("Nenhuma senha cadastrada.", "erro");
        if ((await derivar(atual, unb64(reg.salt))).v !== reg.v) {
            return mostrarAlerta("Senha atual incorreta.", "erro");
        }
        if (nova.length < 6) {
            return mostrarAlerta("A nova senha precisa ter pelo menos 6 caracteres.", "erro");
        }

        const salt = crypto.getRandomValues(new Uint8Array(16));
        const d = await derivar(nova, salt);
        await regGravar(4, { salt: b64(salt), v: d.v });
        SESSAO.chave = d.chave;
        gid("sen-atual").value = "";
        gid("sen-nova").value = "";
        mostrarAlerta("Senha alterada com sucesso!", "sucesso");
    }

    async function apagarBancoLocal() {
        if (window.PEI && PEI.podeApagarTudo && !PEI.podeApagarTudo()) return mostrarAlerta("Só a administração master apaga o banco deste aparelho.", "erro");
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
    /* BLOCO 3: BACKUP LOCAL, EXEMPLO E MESCLAGEM   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function filtrarRegistrosBackup(todos, comChaves, comPei) {
        /* id 4 (senha) NUNCA entra no backup. Ids 100+ são os dados do PEI (alunos): só vão em backup CIFRADO (comPei). */
        return todos.filter(function (x) {
            return x.id < 3 || (comChaves && (x.id === 10 || x.id === 11)) || (comPei && x.id >= 100 && x.id < 200);
        });
    }
    function carimboV() { const d = new Date(), p = function (n) { return String(n).padStart(2, "0"); }; return p(d.getDate()) + p(d.getMonth() + 1) + String(d.getFullYear()).slice(2) + p(d.getHours()) + p(d.getMinutes()); }
    /* Backup cifrado só do PEI: gzip + AES-GCM 256 (CBK1) com a Senha do backup. Nome no padrão nome_vDDMMAAHHMM.tipo */
    async function bkpPeiExportar() {
        try {
            if (!window.PEI || !PEI.registrosPei) throw new Error("Os módulos do PEI não estão carregados.");
            if (!temCripto() || typeof CompressionStream === "undefined") throw new Error("Navegador sem suporte a WebCrypto/CompressionStream.");
            const senha = senhaBkp();
            await PEI.flush();
            const txt = JSON.stringify({ formato: "pei-backup", versao: 1, geradoEm: new Date().toISOString(), registros: PEI.registrosPei() });
            const bin = await cifrarArq(await gz(txt), senha);
            baixar("pei_backup_v" + carimboV() + ".cbk", bin);
            mostrarAlerta("Backup cifrado do PEI gerado. Guarde a senha do backup.", "sucesso");
        } catch (e) { console.error(e); mostrarAlerta(e.message, "erro"); }
    }
    async function bkpPeiRestaurar(ev) {
        const f = ev.target.files && ev.target.files[0];
        ev.target.value = "";
        if (!f) return;
        try {
            if (!window.PEI || !PEI.mesclarBackup) throw new Error("Os módulos do PEI não estão carregados.");
            const senha = senhaBkp();
            const d = JSON.parse(await gunz(await decifrarArq(await f.arrayBuffer(), senha)));
            if (d.formato !== "pei-backup") throw new Error("Este arquivo não é um backup do PEI.");
            const n = await PEI.mesclarBackup(d.registros);
            mostrarAlerta("Backup do PEI restaurado: +" + n + " registro(s) novo(s). O que já existia neste aparelho foi mantido.", "sucesso");
        } catch (e) { console.error(e); mostrarAlerta(e.message, "erro"); }
    }

    async function exportarBackup() {
        const comChaves = confirm(
            "Incluir no backup as conexões de IA e chaves de API?\n\n" +
            "OK = incluir (arquivo com chaves legíveis: guarde como senha).\n" +
            "Cancelar = backup seguro sem chaves de API."
        );
        const todos = await lerTabela(NOME_STORE);
        const contextos = await lerTabela("contexto");
        const payload = {
            formato: "erp-abp-backup",
            versao: 6,
            geradoEm: new Date().toISOString(),
            registros: filtrarRegistrosBackup(todos, comChaves),
            contextos: contextos
        };
        baixar("backup-erp-abp-" + DEV_ID + "-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(payload));
        mostrarAlerta("Backup gerado" + (comChaves ? " (com chaves de IA)!" : " (sem chaves)!"), "sucesso");
    }

    function gravarContexto(rec) {
        return new Promise(function (ok, no) {
            const tx = db.transaction(["contexto"], "readwrite");
            tx.objectStore("contexto").put(rec);
            tx.oncomplete = ok;
            tx.onerror = function () { no(new Error("Erro ao gravar contexto")); };
        });
    }

    async function mesclarContextos(lista) {
        if (!Array.isArray(lista) || !lista.length) return 0;
        const atuais = await lerTabela("contexto");
        const vistos = {};
        let n = 0;
        atuais.forEach(function (x) { vistos[(x.titulo || "") + "|" + String(x.conteudo || "").length] = 1; });
        for (let i = 0; i < lista.length; i++) {
            const c = lista[i];
            const k = (c.titulo || "") + "|" + String(c.conteudo || "").length;
            if (vistos[k]) continue;
            const novo = Object.assign({}, c);
            delete novo.id;
            await gravarContexto(novo);
            vistos[k] = 1;
            n++;
        }
        return n;
    }

    async function mesclarBackupTexto(textoJson) {
        const d = JSON.parse(textoJson);
        const formatosOk = ["erp-abp-backup", "cardapio-backup", "agente-ia-backup"];
        if (formatosOk.indexOf(d.formato) === -1) {
            throw new Error("Arquivo inválido: use um Backup gerado por este sistema.");
        }

        const reg = function (id) {
            const r = (d.registros || []).find(function (x) { return x.id === id; });
            return r ? r.dados : {};
        };

        const rc = normalizar(reg(1));
        const rf = reg(2);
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
                } else if (lista === "turnos" && x.fim && !fin[lista][idx[k]].fim) {
                    fin[lista][idx[k]] = x;
                } else if (lista === "pedidos" && (R[x.status || "concluido"] || 3) > (R[fin[lista][idx[k]].status || "concluido"] || 3)) {
                    fin[lista][idx[k]] = x;
                }
            });
        });

        const peiN = (window.PEI && PEI.mesclarBackup) ? await PEI.mesclarBackup(d.registros) : 0;
        const ctxN = await mesclarContextos(d.contextos);
        await salvarNoIndexedDB(catalogoAtual);
        await salvarFin();

        mostrarAlerta(
            "Sincronizado: +" + st.add + " prod., " + st.upd + " atualiz., " + st.del + " remov., +" + st.mov + " lanç." +
            (ctxN ? ", +" + ctxN + " contexto(s)" : "") + (peiN ? ", +" + peiN + " registro(s) do PEI." : "."),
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
        const dia = function (n) { return new Date(t0 + n * 864e5).toISOString().slice(0, 10); };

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

        baixar("backup-exemplo-unificado-erp-abp.json", JSON.stringify(payload));
        mostrarAlerta("Backup de exemplo unificado baixado! Use 'Sincronizar' abaixo para importar.", "sucesso");
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: BACKUP CRIPTOGRAFADO NA NUVEM (CBK1)*/
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function sbBase() {
        const u = (catalogoAtual.config.sbUrl || "").trim();
        if (!u || !ehHttps(u)) throw new Error("Preencha a URL HTTPS do Supabase e clique em Salvar configurações.");
        return u.replace(/\/+$/, "");
    }
    function sbHead(extra) {
        const k = (catalogoAtual.config.sbAnon || "").trim();
        if (!chavePublicaSegura(k)) throw new Error("Chave secreta bloqueada.");
        return Object.assign({ apikey: k, Authorization: "Bearer " + (NUVEM.token || k) }, extra || {});
    }
    async function sbFetch(url, o) {
        let r;
        try { r = await fetch(url, o); } catch (e) { throw new Error("Conexão bloqueada ou sem internet."); }
        if (r.status === 401) { NUVEM.token = null; throw new Error("Sessão Supabase expirada ou recusada."); }
        return r;
    }
    async function nuvemLogin() {
        const r = await sbFetch(sbBase() + "/auth/v1/token?grant_type=password", {
            method: "POST",
            headers: sbHead({ "Content-Type": "application/json" }),
            body: JSON.stringify({ email: gid("nv-email").value.trim(), password: gid("nv-senha").value })
        });
        const j = await r.json();
        if (!r.ok || !j.access_token) throw new Error("Login recusado pelo Supabase (confira e-mail e senha).");
        NUVEM.token = j.access_token;
        NUVEM.uid = j.user && j.user.id;
        gid("nv-senha").value = "";
    }
    async function gz(txt) {
        return new Uint8Array(await new Response(new Blob([txt]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
    }
    async function gunz(buf) {
        return await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
    }
    async function chaveArq(senha, salt, uso) {
        const km = await crypto.subtle.importKey("raw", enc.encode(senha), "PBKDF2", false, ["deriveKey"]);
        return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt, iterations: ITER, hash: "SHA-256" }, km, { name: "AES-GCM", length: 256 }, false, [uso]);
    }
    async function cifrarArq(bytes, senha) {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, await chaveArq(senha, salt, "encrypt"), bytes));
        const out = new Uint8Array(32 + ct.length);
        out.set(enc.encode("CBK1"), 0); out.set(salt, 4); out.set(iv, 20); out.set(ct, 32);
        return out;
    }
    async function decifrarArq(buf, senha) {
        buf = new Uint8Array(buf);
        if (new TextDecoder().decode(buf.slice(0, 4)) !== "CBK1") throw new Error("Arquivo de backup não reconhecido.");
        try {
            return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: buf.slice(20, 32) }, await chaveArq(senha, buf.slice(4, 20), "decrypt"), buf.slice(32)));
        } catch (e) {
            throw new Error("Senha do backup incorreta (ou arquivo corrompido).");
        }
    }
    function senhaBkp() {
        const v = gid("nv-bkp").value;
        if (v.length < 8) throw new Error("A senha do backup precisa ter pelo menos 8 caracteres.");
        return v;
    }

    async function nuvemEnviar() {
        try {
            if (!temCripto() || typeof CompressionStream === "undefined") {
                throw new Error("Navegador sem suporte a WebCrypto/CompressionStream.");
            }
            const senha = senhaBkp();
            if (!NUVEM.token) await nuvemLogin();
            const todos = await lerTabela(NOME_STORE);
            const contextos = await lerTabela("contexto");
            const txt = JSON.stringify({ formato: "erp-abp-backup", versao: 6, geradoEm: new Date().toISOString(), registros: filtrarRegistrosBackup(todos, true, true), contextos: contextos });
            const bin = await cifrarArq(await gz(txt), senha);
            const nome = "backup-" + DEV_ID + "-" + new Date().toISOString().replace(/[:.]/g, "-") + ".cbk";
            const r = await sbFetch(sbBase() + "/storage/v1/object/backups/" + NUVEM.uid + "/" + nome, {
                method: "POST",
                headers: sbHead({ "Content-Type": "application/octet-stream" }),
                body: new Blob([bin])
            });
            if (!r.ok) throw new Error(r.status === 413 ? "Arquivo excede 50 MB." : "Envio recusado (" + r.status + "). Executou o SQL?");
            mostrarAlerta("Backup criptografado enviado (" + (bin.length / 1048576).toFixed(2) + " MB).", "sucesso");
        } catch (e) {
            console.error(e); mostrarAlerta(e.message, "erro");
        }
    }

    async function nuvemListar() {
        try {
            if (!NUVEM.token) await nuvemLogin();
            const r = await sbFetch(sbBase() + "/storage/v1/object/list/backups", {
                method: "POST",
                headers: sbHead({ "Content-Type": "application/json" }),
                body: JSON.stringify({ prefix: NUVEM.uid + "/", limit: 30, offset: 0, sortBy: { column: "created_at", order: "desc" } })
            });
            if (!r.ok) throw new Error("Erro ao listar (" + r.status + ").");
            const l = await r.json(), box = gid("nv-lista");
            box.innerHTML = l.length ? "" : '<p class="text-xs text-gray-500">Nenhum backup na nuvem.</p>';
            l.forEach(function (a) {
                const d = document.createElement("div");
                d.className = "flex items-center justify-between gap-2 bg-gray-50 border rounded p-2";
                const t = document.createElement("span");
                t.className = "text-xs";
                t.textContent = new Date(a.created_at).toLocaleString("pt-BR") + " • " + ((a.metadata && a.metadata.size || 0) / 1048576).toFixed(2) + " MB";
                const b = document.createElement("button");
                b.className = "bg-adminRed text-white text-xs font-bold rounded px-3 py-1";
                b.textContent = "📥 Mesclar";
                b.onclick = function () { nuvemMesclar(a.name); };
                d.appendChild(t); d.appendChild(b); box.appendChild(d);
            });
        } catch (e) {
            console.error(e); mostrarAlerta(e.message, "erro");
        }
    }

    async function nuvemMesclar(nome) {
        try {
            const senha = senhaBkp();
            if (!NUVEM.token) await nuvemLogin();
            const r = await sbFetch(sbBase() + "/storage/v1/object/authenticated/backups/" + NUVEM.uid + "/" + encodeURIComponent(nome), { headers: sbHead() });
            if (!r.ok) throw new Error("Erro ao baixar (" + r.status + ").");
            const texto = await gunz(await decifrarArq(await r.arrayBuffer(), senha));
            await mesclarBackupTexto(texto);
        } catch (e) {
            console.error(e); mostrarAlerta(e.message, "erro");
        }
    }

    /* Exposição global controlada para integração Plug & Play */
    window.exportarBackup = exportarBackup;
    window.baixarExemploUnificado = baixarExemploUnificado;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: ASSISTENTE SUPABASE v4 (ATENDENTE)  */
    /*   (transplantado do abp_v2.html, isolado)    */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* Lê a conexão de IA direto do banco (registro 11 = Hub de IA); não depende do mod_03_agente. */
    const HUB = { conexoes: [] };
    function tipoConexao(c) { return (c && c.tipo) || "texto"; }
    async function agCarregarHub() {
        const h = (await regLer(11)) || {};
        HUB.conexoes = Array.isArray(h.conexoes) ? h.conexoes : [];
    }

    const AG2_PADRAO = { modelo: "gemini-3.5-flash-lite", provedor: "gemini", conexaoId: "", token: "", prompt: "Você é o atendente virtual da loja. Seja simpático e objetivo.", ativo: false };

    /* ---- Templates v4 embutidos (SQL, Edge Function e chat.js) ---- */
    const SQL_BACKUP_NOVO = [
        "-- =============================================================",
        "-- PARTE A: STORAGE DE BACKUP CRIPTOGRAFADO (CBK1)",
        "-- =============================================================",
        "insert into storage.buckets (id, name, public, file_size_limit)",
        "values ('backups', 'backups', false, 52428800)",
        "on conflict (id) do update set public = false, file_size_limit = 52428800;",
        "",
        "drop policy if exists backups_select on storage.objects;",
        "drop policy if exists backups_insert on storage.objects;",
        "drop policy if exists backups_delete on storage.objects;",
        "create policy backups_select on storage.objects for select to authenticated",
        "  using (bucket_id = 'backups' and (storage.foldername(name))[1] = auth.uid()::text);",
        "create policy backups_insert on storage.objects for insert to authenticated",
        "  with check (bucket_id = 'backups' and (storage.foldername(name))[1] = auth.uid()::text);",
        "create policy backups_delete on storage.objects for delete to authenticated",
        "  using (bucket_id = 'backups' and (storage.foldername(name))[1] = auth.uid()::text);"
    ].join("\n");

    const SQL_IA_V2_NOVO = [
        "-- =============================================================",
        "-- PARTE B: AGENTE DE IA DO CATÁLOGO v4 (TABELAS, RLS E RPCs)",
        "-- Suporta produtos simples, personalizáveis, serviços, opções,",
        "-- descrição completa (até 2000 chars) e dados/agenda da loja.",
        "-- Cole no SQL Editor do Supabase e clique em RUN.",
        "-- =============================================================",
        "",
        "-- 1) Configuração do agente e informações/agenda da loja",
        "create table if not exists public.ia_config (",
        "  id             int primary key default 1 check (id = 1),",
        "  ativo          boolean not null default false,",
        "  provedor       text not null default 'gemini',",
        "  modelo         text not null default 'gemini-3.5-flash-lite',",
        "  prompt         text not null default 'Você é o atendente virtual da loja. Seja simpático e objetivo.',",
        "  loja_info      jsonb not null default '{}'::jsonb,",
        "  limite_sessao  int not null default 30,",
        "  limite_global  int not null default 500,",
        "  atualizado_em  timestamptz not null default now()",
        ");",
        "insert into public.ia_config (id) values (1) on conflict (id) do nothing;",
        "alter table public.ia_config add column if not exists provedor text not null default 'gemini';",
        "alter table public.ia_config add column if not exists limite_sessao int not null default 30;",
        "alter table public.ia_config add column if not exists loja_info jsonb not null default '{}'::jsonb;",
        "",
        "-- 2) Catálogo sincronizado (simples, personalizáveis, serviços e orçamentos)",
        "create table if not exists public.catalogo (",
        "  id            bigint primary key,",
        "  nome          text not null check (char_length(nome) <= 120),",
        "  categoria     text not null default '' check (char_length(categoria) <= 60),",
        "  preco         numeric(10,2) not null check (preco >= 0),",
        "  tamanho       text not null default '',",
        "  descricao     text not null default '',",
        "  esgotado      boolean not null default false,",
        "  servico       boolean not null default false,",
        "  orcamento     boolean not null default false,",
        "  duracao       int not null default 0,",
        "  opcoes_txt    text not null default '',",
        "  permite_obs   boolean not null default false,",
        "  venda_direta  boolean not null default true,",
        "  atualizado_em timestamptz not null default now()",
        ");",
        "alter table public.catalogo drop constraint if exists catalogo_descricao_check;",
        "alter table public.catalogo add constraint catalogo_descricao_check check (char_length(descricao) <= 2000);",
        "alter table public.catalogo add column if not exists servico boolean not null default false;",
        "alter table public.catalogo add column if not exists orcamento boolean not null default false;",
        "alter table public.catalogo add column if not exists duracao int not null default 0;",
        "alter table public.catalogo add column if not exists opcoes_txt text not null default '';",
        "alter table public.catalogo add column if not exists permite_obs boolean not null default false;",
        "alter table public.catalogo add column if not exists venda_direta boolean not null default true;",
        "",
        "-- View pública (mantém as 6 colunas originais na ordem e acrescenta os campos v4 no final)",
        "create or replace view public.catalogo_publico as",
        "  select id, nome, categoria, preco, tamanho, esgotado, descricao, servico, orcamento, duracao, opcoes_txt, permite_obs, venda_direta from public.catalogo;",
        "alter view public.catalogo_publico set (security_invoker = off);",
        "grant select on public.catalogo_publico to anon, authenticated;",
        "",
        "-- 3) Pedidos fechados pelo agente",
        "create table if not exists public.ia_pedidos (",
        "  id          text primary key,",
        "  sessao      text not null,",
        "  cliente     text default '',",
        "  telefone    text default '',",
        "  endereco    text default '',",
        "  itens       jsonb not null,",
        "  total       numeric(10,2) not null,",
        "  hash        text not null,",
        "  status      text not null default 'novo' check (status in ('novo','confirmado','cancelado')),",
        "  criado_em   timestamptz not null default now()",
        ");",
        "",
        "-- 4) Histórico das conversas",
        "create table if not exists public.ia_mensagens (",
        "  id        bigint generated always as identity primary key,",
        "  sessao    text not null check (char_length(sessao) between 8 and 64),",
        "  papel     text not null check (papel in ('cliente','agente')),",
        "  conteudo  text not null check (char_length(conteudo) <= 2000),",
        "  criado_em timestamptz not null default now()",
        ");",
        "create index if not exists ia_mensagens_sessao_idx on public.ia_mensagens (sessao, criado_em);",
        "",
        "-- 5) Controle diário de uso",
        "create table if not exists public.ia_uso (",
        "  sessao text not null,",
        "  dia    date not null default ((now() at time zone 'America/Belem')::date),",
        "  total  int  not null default 0,",
        "  primary key (sessao, dia)",
        ");",
        "",
        "-- 6) Token de sincronização (preenchido automaticamente pelo ADM)",
        "create table if not exists public.ia_sync_token (",
        "  id    int primary key default 1 check (id = 1),",
        "  token text not null",
        ");",
        "insert into public.ia_sync_token (id, token) values (1, '@@TOKEN_SYNC@@')",
        "  on conflict (id) do update set token = excluded.token;",
        "",
        "-- Zero Trust: RLS ativado em todas as tabelas base",
        "alter table public.ia_config enable row level security;",
        "alter table public.catalogo enable row level security;",
        "alter table public.ia_pedidos enable row level security;",
        "alter table public.ia_mensagens enable row level security;",
        "alter table public.ia_uso enable row level security;",
        "alter table public.ia_sync_token enable row level security;",
        "revoke all on public.ia_config, public.catalogo, public.ia_pedidos, public.ia_mensagens, public.ia_uso, public.ia_sync_token from anon, authenticated;",
        "",
        "-- 7) RPC: controla limite diário (chamada pela Edge Function com service_role)",
        "create or replace function public.ia_registrar_uso(p_sessao text, p_limite_sessao int, p_limite_global int)",
        "returns boolean language plpgsql security definer set search_path = public as $$",
        "declare v_s int; v_g int;",
        "begin",
        "  insert into ia_uso (sessao, total) values (p_sessao, 1)",
        "    on conflict (sessao, dia) do update set total = ia_uso.total + 1 returning total into v_s;",
        "  insert into ia_uso (sessao, total) values ('*', 1)",
        "    on conflict (sessao, dia) do update set total = ia_uso.total + 1 returning total into v_g;",
        "  return v_s <= p_limite_sessao and v_g <= p_limite_global;",
        "end $$;",
        "revoke all on function public.ia_registrar_uso(text, int, int) from public, anon, authenticated;",
        "grant execute on function public.ia_registrar_uso(text, int, int) to service_role;",
        "",
        "-- 8) RPC: sincroniza todo o catálogo (simples, personalizáveis e serviços) + config/agenda",
        "drop function if exists public.catalogo_sincronizar(text, jsonb);",
        "create or replace function public.catalogo_sincronizar(p_token text, p_itens jsonb, p_config jsonb default null)",
        "returns int language plpgsql security definer set search_path = public as $$",
        "declare",
        "  v_ok boolean;",
        "  v_qtd int := 0;",
        "  v_ids bigint[] := '{}';",
        "  v_item jsonb;",
        "begin",
        "  select exists(",
        "    select 1 from public.ia_sync_token",
        "    where id = 1 and token = p_token and char_length(token) >= 12 and token not like '@@%'",
        "  ) into v_ok;",
        "  if not v_ok then",
        "    raise exception 'Token inválido';",
        "  end if;",
        "",
        "  if p_itens is null or jsonb_typeof(p_itens) <> 'array' then",
        "    raise exception 'Lista de itens inválida';",
        "  end if;",
        "",
        "  for v_item in select * from jsonb_array_elements(p_itens) loop",
        "    insert into public.catalogo (id, nome, categoria, preco, tamanho, descricao, esgotado, servico, orcamento, duracao, opcoes_txt, permite_obs, venda_direta, atualizado_em)",
        "    values (",
        "      (v_item->>'id')::bigint,",
        "      left(coalesce(v_item->>'nome', ''), 120),",
        "      left(coalesce(v_item->>'categoria', ''), 60),",
        "      greatest(0, coalesce((v_item->>'preco')::numeric(10,2), 0)),",
        "      left(coalesce(v_item->>'tamanho', ''), 40),",
        "      left(coalesce(v_item->>'descricao', ''), 2000),",
        "      coalesce((v_item->>'esgotado')::boolean, false),",
        "      coalesce((v_item->>'servico')::boolean, false),",
        "      coalesce((v_item->>'orcamento')::boolean, false),",
        "      greatest(0, coalesce((v_item->>'duracao')::int, 0)),",
        "      left(coalesce(v_item->>'opcoes_txt', ''), 1500),",
        "      coalesce((v_item->>'permite_obs')::boolean, false),",
        "      coalesce((v_item->>'venda_direta')::boolean, true),",
        "      now()",
        "    )",
        "    on conflict (id) do update set",
        "      nome = excluded.nome,",
        "      categoria = excluded.categoria,",
        "      preco = excluded.preco,",
        "      tamanho = excluded.tamanho,",
        "      descricao = excluded.descricao,",
        "      esgotado = excluded.esgotado,",
        "      servico = excluded.servico,",
        "      orcamento = excluded.orcamento,",
        "      duracao = excluded.duracao,",
        "      opcoes_txt = excluded.opcoes_txt,",
        "      permite_obs = excluded.permite_obs,",
        "      venda_direta = excluded.venda_direta,",
        "      atualizado_em = now();",
        "    v_ids := array_append(v_ids, (v_item->>'id')::bigint);",
        "    v_qtd := v_qtd + 1;",
        "  end loop;",
        "",
        "  delete from public.catalogo where not (id = any(v_ids));",
        "",
        "  if p_config is not null and jsonb_typeof(p_config) = 'object' then",
        "    update public.ia_config set",
        "      ativo = coalesce((p_config->>'ativo')::boolean, ativo),",
        "      provedor = case when (p_config->>'provedor') in ('gemini','openai','groq','grok','openrouter') then p_config->>'provedor' else provedor end,",
        "      modelo = left(coalesce(nullif(p_config->>'modelo', ''), modelo), 80),",
        "      prompt = left(coalesce(nullif(p_config->>'prompt', ''), prompt), 2000),",
        "      loja_info = case when jsonb_typeof(p_config->'loja_info') = 'object' then p_config->'loja_info' else loja_info end,",
        "      atualizado_em = now()",
        "    where id = 1;",
        "  end if;",
        "",
        "  return v_qtd;",
        "end $$;",
        "revoke all on function public.catalogo_sincronizar(text, jsonb, jsonb) from public;",
        "grant execute on function public.catalogo_sincronizar(text, jsonb, jsonb) to anon, authenticated;",
        "",
        "-- 9) RPC: fecha pedido direto calculando o preço exclusivamente pelo banco (apenas itens de preço fixo)",
        "create or replace function public.ia_fechar_pedido(",
        "  p_sessao text,",
        "  p_itens jsonb,",
        "  p_cliente text default '',",
        "  p_telefone text default '',",
        "  p_endereco text default ''",
        ")",
        "returns table(id text, total numeric, itens jsonb)",
        "language plpgsql security definer set search_path = public as $$",
        "declare",
        "  v_id text;",
        "  v_total numeric(10,2) := 0;",
        "  v_itens jsonb := '[]'::jsonb;",
        "  v_spec text := '';",
        "  v_el jsonb;",
        "  v_prod record;",
        "  v_q int;",
        "  v_hash text;",
        "begin",
        "  if p_itens is null or jsonb_typeof(p_itens) <> 'array' then",
        "    raise exception 'Itens inválidos';",
        "  end if;",
        "",
        "  for v_el in select * from jsonb_array_elements(p_itens) loop",
        "    v_q := least(99, greatest(1, coalesce((v_el->>'qtd')::int, 1)));",
        "    select c.id, c.nome, c.preco, c.tamanho into v_prod",
        "      from public.catalogo c",
        "      where c.id = (v_el->>'id')::bigint and c.esgotado = false and c.venda_direta = true and c.orcamento = false;",
        "    if found then",
        "      v_total := v_total + (v_prod.preco * v_q);",
        "      v_itens := v_itens || jsonb_build_array(jsonb_build_object(",
        "        'id', v_prod.id,",
        "        'nome', case when v_prod.tamanho <> '' then v_prod.nome || ' (' || v_prod.tamanho || ')' else v_prod.nome end,",
        "        'qtd', v_q,",
        "        'preco', v_prod.preco",
        "      ));",
        "      v_spec := v_spec || case when v_spec <> '' then ';' else '' end || v_prod.id::text || 'x' || v_q::text;",
        "    end if;",
        "  end loop;",
        "",
        "  if jsonb_array_length(v_itens) = 0 then",
        "    raise exception 'Nenhum produto de venda direta válido no pedido';",
        "  end if;",
        "",
        "  v_id := to_char(now() at time zone 'America/Belem', 'YYMMDDHH24MISS') || lpad(floor(random() * 90 + 10)::int::text, 2, '0');",
        "  v_hash := upper(substr(md5(v_id || '|' || v_spec), 1, 14));",
        "",
        "  insert into public.ia_pedidos (id, sessao, cliente, telefone, endereco, itens, total, hash, status)",
        "  values (v_id, left(p_sessao, 64), left(coalesce(p_cliente, ''), 120), left(coalesce(p_telefone, ''), 30), left(coalesce(p_endereco, ''), 200), v_itens, v_total, v_hash, 'novo');",
        "",
        "  return query select v_id, v_total, v_itens;",
        "end $$;",
        "revoke all on function public.ia_fechar_pedido(text, jsonb, text, text, text) from public, anon, authenticated;",
        "grant execute on function public.ia_fechar_pedido(text, jsonb, text, text, text) to service_role;"
    ].join("\n");

    const FN_IA_V2_NOVO = [
        "// supabase/functions/agente-ia-v2/index.ts — versão 4 (Serviços, Personalizáveis, Opções e Agenda)",
        "// Deploy sem JWT obrigatório: supabase functions deploy agente-ia-v2 --no-verify-jwt",
        "// Secret obrigatório no painel (Edge Functions -> Secrets): Name = IA_API_KEY",
        "import { createClient } from \"https://esm.sh/@supabase/supabase-js@2\";",
        "",
        "const CORS: Record<string, string> = {",
        "  \"Access-Control-Allow-Origin\": Deno.env.get(\"ALLOWED_ORIGIN\") ?? \"*\",",
        "  \"Access-Control-Allow-Headers\": \"authorization, x-client-info, apikey, content-type\",",
        "  \"Access-Control-Allow-Methods\": \"POST, OPTIONS\",",
        "};",
        "",
        "function json(body: unknown, status = 200) {",
        "  return new Response(JSON.stringify(body), {",
        "    status,",
        "    headers: { ...CORS, \"Content-Type\": \"application/json; charset=utf-8\" },",
        "  });",
        "}",
        "",
        "function lerJson(bruto: string): Record<string, unknown> {",
        "  const limpo = bruto.trim().replace(/^```(?:json)?\\s*/i, \"\").replace(/\\s*```$/i, \"\").trim();",
        "  try {",
        "    return JSON.parse(limpo);",
        "  } catch {",
        "    const ini = limpo.indexOf(\"{\");",
        "    const fim = limpo.lastIndexOf(\"}\");",
        "    if (ini >= 0 && fim > ini) {",
        "      try { return JSON.parse(limpo.slice(ini, fim + 1)); } catch { /* segue */ }",
        "    }",
        "    return {};",
        "  }",
        "}",
        "",
        "const URLS_OPENAI: Record<string, string> = {",
        "  openai: \"https://api.openai.com/v1/chat/completions\",",
        "  groq: \"https://api.groq.com/openai/v1/chat/completions\",",
        "  grok: \"https://api.x.ai/v1/chat/completions\",",
        "  openrouter: \"https://openrouter.ai/api/v1/chat/completions\",",
        "};",
        "",
        "async function chamarIA(",
        "  provedor: string,",
        "  modelo: string,",
        "  sistema: string,",
        "  msgs: Array<{ role: string; text: string }>,",
        "  exigirJson = true",
        "): Promise<{ ok: boolean; texto: string | null; erro?: string; status?: number }> {",
        "  const apiKey = Deno.env.get(\"IA_API_KEY\") || Deno.env.get(\"GEMINI_API_KEY\") || \"\";",
        "  if (!apiKey) {",
        "    return { ok: false, texto: null, erro: \"Secret IA_API_KEY não configurado no Supabase.\", status: 500 };",
        "  }",
        "",
        "  try {",
        "    if (provedor === \"gemini\") {",
        "      const ep = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`;",
        "      const genCfg: Record<string, unknown> = { temperature: 0.3, maxOutputTokens: 1200 };",
        "      if (exigirJson) genCfg.responseMimeType = \"application/json\";",
        "      const r = await fetch(ep, {",
        "        method: \"POST\",",
        "        headers: { \"Content-Type\": \"application/json\", \"x-goog-api-key\": apiKey },",
        "        body: JSON.stringify({",
        "          systemInstruction: { parts: [{ text: sistema }] },",
        "          contents: msgs.map((m) => ({ role: m.role === \"assistant\" ? \"model\" : \"user\", parts: [{ text: m.text }] })),",
        "          generationConfig: genCfg,",
        "        }),",
        "      });",
        "      const j = await r.json().catch(() => ({}));",
        "      if (!r.ok) {",
        "        const msgErr = String(j?.error?.message || r.statusText || \"Erro Gemini\").slice(0, 220);",
        "        console.error(\"Gemini erro:\", r.status, msgErr);",
        "        return { ok: false, texto: null, erro: `Gemini HTTP ${r.status}: ${msgErr}`, status: r.status };",
        "      }",
        "      const parts = j?.candidates?.[0]?.content?.parts || [];",
        "      const out = parts.map((p: { text?: string }) => p.text || \"\").join(\"\").trim();",
        "      return out ? { ok: true, texto: out } : { ok: false, texto: null, erro: \"Gemini respondeu vazio.\", status: 502 };",
        "    }",
        "",
        "    const url = Deno.env.get(\"IA_BASE_URL\") || URLS_OPENAI[provedor] || URLS_OPENAI.openai;",
        "    const r = await fetch(url, {",
        "      method: \"POST\",",
        "      headers: { \"Content-Type\": \"application/json\", Authorization: `Bearer ${apiKey}` },",
        "      body: JSON.stringify({",
        "        model: modelo,",
        "        temperature: 0.3,",
        "        max_tokens: 1200,",
        "        messages: [{ role: \"system\", content: sistema }, ...msgs.map((m) => ({ role: m.role === \"assistant\" ? \"assistant\" : \"user\", content: m.text }))],",
        "      }),",
        "    });",
        "    const j = await r.json().catch(() => ({}));",
        "    if (!r.ok) {",
        "      const msgErr = String(j?.error?.message || r.statusText || \"Erro provedor\").slice(0, 220);",
        "      console.error(provedor, \"erro:\", r.status, msgErr);",
        "      return { ok: false, texto: null, erro: `${provedor} HTTP ${r.status}: ${msgErr}`, status: r.status };",
        "    }",
        "    const out = String(j?.choices?.[0]?.message?.content || \"\").trim();",
        "    return out ? { ok: true, texto: out } : { ok: false, texto: null, erro: `${provedor} respondeu vazio.`, status: 502 };",
        "  } catch (e) {",
        "    console.error(\"Falha ao chamar IA:\", e);",
        "    return { ok: false, texto: null, erro: String(e).slice(0, 220), status: 502 };",
        "  }",
        "}",
        "",
        "function formatarLojaInfo(info: Record<string, unknown> | null | undefined): string {",
        "  if (!info || typeof info !== \"object\") return \"\";",
        "  const L: string[] = [];",
        "  const str = (k: string) => String(info[k] ?? \"\").trim();",
        "  if (str(\"nomeLoja\")) L.push(\"Nome: \" + str(\"nomeLoja\") + (str(\"subtitulo\") ? \" — \" + str(\"subtitulo\") : \"\"));",
        "  if (str(\"sobre\")) L.push(\"Sobre / Política da loja: \" + str(\"sobre\").slice(0, 1000));",
        "  if (str(\"endereco\") || str(\"cep\")) L.push(\"Endereço: \" + [str(\"endereco\"), str(\"cep\") ? \"CEP \" + str(\"cep\") : \"\"].filter(Boolean).join(\" • \"));",
        "  if (str(\"horario\")) L.push(\"Horário de atendimento: \" + str(\"horario\"));",
        "  if (str(\"agenda\")) {",
        "    L.push(\"Agenda disponível para serviços:\\n\" + str(\"agenda\"));",
        "    const regras = [",
        "      str(\"agendaSlot\") ? `intervalo de ${str(\"agendaSlot\")} min` : \"\",",
        "      str(\"agendaAntec\") ? `antecedência mínima de ${str(\"agendaAntec\")} hora(s)` : \"\",",
        "      str(\"agendaDias\") ? `agendamento com até ${str(\"agendaDias\")} dia(s) de antecedência` : \"\",",
        "    ].filter(Boolean);",
        "    if (regras.length) L.push(\"Regras de agendamento: \" + regras.join(\", \"));",
        "  }",
        "  if (str(\"instagram\")) L.push(\"Instagram: \" + str(\"instagram\"));",
        "  if (str(\"email\")) L.push(\"E-mail: \" + str(\"email\"));",
        "  return L.join(\"\\n\");",
        "}",
        "",
        "Deno.serve(async (req: Request) => {",
        "  if (req.method === \"OPTIONS\") return new Response(\"ok\", { headers: CORS });",
        "  if (req.method !== \"POST\") return json({ error: \"Método não permitido\" }, 405);",
        "",
        "  const sbUrl = Deno.env.get(\"SUPABASE_URL\") || \"\";",
        "  const sbKey = Deno.env.get(\"SUPABASE_SERVICE_ROLE_KEY\") || \"\";",
        "  if (!sbUrl || !sbKey) return json({ texto: \"Servidor não configurado.\" }, 500);",
        "  const sb = createClient(sbUrl, sbKey);",
        "",
        "  const body = await req.json().catch(() => ({}));",
        "",
        "  if (body && body.ping === true) {",
        "    const { data: cfg } = await sb.from(\"ia_config\").select(\"*\").eq(\"id\", 1).maybeSingle();",
        "    const { count } = await sb.from(\"catalogo\").select(\"id\", { count: \"exact\", head: true });",
        "    const { error: errV4 } = await sb.from(\"catalogo\").select(\"id,servico,opcoes_txt,venda_direta\").limit(1);",
        "    const li = (cfg && typeof cfg.loja_info === \"object\" && cfg.loja_info) ? cfg.loja_info as Record<string, unknown> : {};",
        "    return json({",
        "      ok: true,",
        "      v: 4,",
        "      schemaV4: !errV4,",
        "      temChave: Boolean(Deno.env.get(\"IA_API_KEY\") || Deno.env.get(\"GEMINI_API_KEY\")),",
        "      temAgenda: Boolean(li.agenda || li.horario),",
        "      cfg: cfg ? { ativo: cfg.ativo, provedor: cfg.provedor, modelo: cfg.modelo } : null,",
        "      produtos: count || 0,",
        "    });",
        "  }",
        "",
        "  if (body && body.testeReal === true) {",
        "    const { data: cfg } = await sb.from(\"ia_config\").select(\"ativo,provedor,modelo\").eq(\"id\", 1).maybeSingle();",
        "    if (!cfg) return json({ ok: false, erro: \"Tabela ia_config vazia. Execute o SQL primeiro.\" }, 400);",
        "    const prov = String(cfg.provedor || \"gemini\");",
        "    const mod = String(cfg.modelo || \"gemini-3.5-flash-lite\");",
        "    const res = await chamarIA(prov, mod, \"Responda em uma única frase curta em português confirmando que o chat está online.\", [{ role: \"user\", text: \"Olá, teste de conexão!\" }], false);",
        "    return json({ ok: res.ok, provedor: prov, modelo: mod, ativo: Boolean(cfg.ativo), resposta: res.texto, erro: res.erro || null }, res.ok ? 200 : 502);",
        "  }",
        "",
        "  const sessao = String(body?.sessao || \"\").replace(/[^A-Za-z0-9_-]/g, \"\").slice(0, 64);",
        "  const rawMsgs = Array.isArray(body?.mensagens) ? body.mensagens.slice(-12) : [];",
        "  const msgs = rawMsgs",
        "    .map((m: { role?: string; content?: string }) => ({",
        "      role: m?.role === \"assistant\" ? \"assistant\" : \"user\",",
        "      text: String(m?.content || \"\").trim().slice(0, 600),",
        "    }))",
        "    .filter((m: { text: string }) => m.text.length > 0);",
        "",
        "  if (sessao.length < 8 || !msgs.length) {",
        "    return json({ texto: \"Envie uma mensagem para começarmos 😊\", acoes: [], pedido_fechado: null, encaminhar_whatsapp: null }, 400);",
        "  }",
        "",
        "  const { data: cfg } = await sb.from(\"ia_config\").select(\"*\").eq(\"id\", 1).maybeSingle();",
        "  if (!cfg || !cfg.ativo) {",
        "    return json({ texto: \"Nosso assistente virtual está pausado no momento. Faça seu pedido pelo catálogo 😊\", acoes: [], pedido_fechado: null, encaminhar_whatsapp: null });",
        "  }",
        "",
        "  const { data: permitido, error: errUso } = await sb.rpc(\"ia_registrar_uso\", {",
        "    p_sessao: sessao,",
        "    p_limite_sessao: cfg.limite_sessao ?? cfg.limite_diario ?? 30,",
        "    p_limite_global: cfg.limite_global ?? 500,",
        "  });",
        "  if (errUso || !permitido) {",
        "    return json({ texto: \"Atingimos o limite de atendimento automático por hoje. Fale conosco pelo WhatsApp 😊\", acoes: [], pedido_fechado: null, encaminhar_whatsapp: null }, 429);",
        "  }",
        "",
        "  let prodsRes = await sb.from(\"catalogo\").select(\"id,nome,categoria,preco,tamanho,descricao,esgotado,servico,orcamento,duracao,opcoes_txt,permite_obs,venda_direta\").eq(\"esgotado\", false).limit(200);",
        "  if (prodsRes.error) {",
        "    prodsRes = await sb.from(\"catalogo\").select(\"id,nome,categoria,preco,tamanho,descricao,esgotado\").eq(\"esgotado\", false).limit(200) as typeof prodsRes;",
        "  }",
        "  const produtos = Array.isArray(prodsRes.data) ? prodsRes.data as Array<Record<string, unknown>> : [];",
        "  if (!produtos.length) {",
        "    return json({ texto: \"O catálogo do assistente ainda não foi sincronizado. Use o cardápio da página 😊\", acoes: [], pedido_fechado: null, encaminhar_whatsapp: null });",
        "  }",
        "",
        "  const limiteDesc = produtos.length <= 30 ? 1200 : 450;",
        "  const listaCat = produtos.map((p) => {",
        "    const serv = Boolean(p.servico);",
        "    const orc = Boolean(p.orcamento);",
        "    const vd = p.venda_direta !== undefined ? Boolean(p.venda_direta) : (!serv && !orc);",
        "    const tipo = serv ? (orc ? \"SERVIÇO SOB ORÇAMENTO\" : \"SERVIÇO\") : (orc ? \"SOB ORÇAMENTO\" : (vd ? \"PRODUTO SIMPLES - VENDA DIRETA\" : \"PRODUTO PERSONALIZÁVEL\"));",
        "    const precoTxt = orc ? \"Sob orçamento\" : (vd ? `R$${Number(p.preco).toFixed(2)}` : `A partir de R$${Number(p.preco).toFixed(2)}`);",
        "    const partes = [`[${tipo}] id=${p.id}`, String(p.nome || \"\"), `Cat: ${p.categoria || \"\"}`, `Preço: ${precoTxt}`];",
        "    if (p.tamanho) partes.push(`Tam/Un: ${p.tamanho}`);",
        "    if (Number(p.duracao) > 0) partes.push(`Duração estimada: ${Number(p.duracao)} min`);",
        "    if (p.opcoes_txt) partes.push(`Opções/Adicionais: ${String(p.opcoes_txt).replace(/\\n+/g, \" ; \").slice(0, 600)}`);",
        "    if (p.permite_obs) partes.push(\"Aceita observações do cliente\");",
        "    if (p.descricao) partes.push(`Descrição: ${String(p.descricao).replace(/\\s+/g, \" \").slice(0, limiteDesc)}`);",
        "    return partes.join(\" | \");",
        "  }).join(\"\\n\");",
        "",
        "  const dadosLoja = formatarLojaInfo(cfg.loja_info as Record<string, unknown>);",
        "",
        "  const sistema = [",
        "    String(cfg.prompt || \"Você é o atendente virtual da loja. Seja simpático e objetivo.\"),",
        "    \"REGRAS OBRIGATÓRIAS:\",",
        "    \"- Responda dúvidas sobre TODOS os itens abaixo (produtos simples, personalizáveis, serviços, opções, preços, duração, horários e agenda) usando SOMENTE as informações fornecidas. Nunca invente itens, valores ou características.\",",
        "    \"- Se o cliente perguntar algum detalhe técnico que NÃO esteja escrito na descrição ou nos dados da loja (ex.: se inclui remoção, marca dos produtos usados, taxa de deslocamento), seja honesto, informe o que consta no cadastro e ofereça encaminhar a dúvida para a equipe no WhatsApp.\",",
        "    \"- Responda APENAS com um JSON válido neste formato:\",",
        "    '  {\"texto\":\"sua resposta clara em português (máx 1200 chars)\",\"acoes\":[]}',",
        "    \"- Para [PRODUTO SIMPLES - VENDA DIRETA]: antes de fechar pedido, confirme itens, quantidades, nome do cliente e endereço. Quando o cliente confirmar, inclua em acoes:\",",
        "    '  {\"tipo\":\"fechar_pedido\",\"cliente\":\"Nome\",\"endereco\":\"Endereço\",\"itens\":[{\"id\":123,\"qtd\":1}]}',",
        "    \"- Para [SERVIÇO], [SERVIÇO SOB ORÇAMENTO] ou [PRODUTO PERSONALIZÁVEL]: NUNCA use fechar_pedido. Para personalizáveis, informe preço base e opções (e avise que ele também pode montar clicando no item no cardápio). Quando o cliente quiser agendar, pedir orçamento, confirmar um item personalizado ou falar com um atendente, colete os detalhes (nome, endereço/local, opções escolhidas e dia/horário desejado se for serviço) e inclua em acoes:\",",
        "    '  {\"tipo\":\"encaminhar_whatsapp\",\"assunto\":\"Nome do serviço/item\",\"cliente\":\"Nome\",\"endereco\":\"Endereço\",\"horario\":\"Dia/horário desejado\",\"resumo\":\"Detalhes, opções ou dúvida do cliente\"}',",
        "    dadosLoja ? \"DADOS E AGENDA DA LOJA:\\n\" + dadosLoja : \"\",",
        "    \"CATÁLOGO COMPLETO:\",",
        "    listaCat,",
        "  ].filter(Boolean).join(\"\\n\");",
        "",
        "  const resIA = await chamarIA(String(cfg.provedor ?? \"gemini\"), String(cfg.modelo), sistema, msgs, true);",
        "  if (!resIA.ok || !resIA.texto) {",
        "    return json({ texto: \"Não consegui responder agora. Use o cardápio normalmente 😊\", erro: resIA.erro || null, acoes: [], pedido_fechado: null, encaminhar_whatsapp: null }, 502);",
        "  }",
        "",
        "  const bruto = resIA.texto;",
        "  const saida = lerJson(bruto);",
        "  const idsTodos = new Set(produtos.map((p) => Number(p.id)));",
        "  const idsVendaDireta = new Set(",
        "    produtos",
        "      .filter((p) => (p.venda_direta !== undefined ? Boolean(p.venda_direta) : (!p.servico && !p.orcamento)) && !p.orcamento && !p.servico)",
        "      .map((p) => Number(p.id))",
        "  );",
        "  const cru = bruto.trim();",
        "  const texto = typeof saida.texto === \"string\" && saida.texto.trim()",
        "    ? saida.texto.slice(0, 1400)",
        "    : (cru && !cru.startsWith(\"{\") && !cru.startsWith(\"[\") ? cru.slice(0, 1400) : \"Não entendi, pode repetir? 😊\");",
        "  const acoesBrutas = Array.isArray(saida.acoes) ? saida.acoes.slice(0, 10) : [];",
        "",
        "  const acoes = acoesBrutas.flatMap((a: Record<string, unknown>) =>",
        "    a?.tipo === \"add\" && idsTodos.has(Number(a.id))",
        "      ? [{ tipo: \"add\", id: Number(a.id), qtd: Math.min(99, Math.max(1, parseInt(String(a.qtd)) || 1)) }]",
        "      : a?.tipo === \"abrir_sacola\" ? [{ tipo: \"abrir_sacola\" }] : []",
        "  );",
        "",
        "  let pedido_fechado: Record<string, unknown> | null = null;",
        "  const fechar = acoesBrutas.find((a: Record<string, unknown>) => a?.tipo === \"fechar_pedido\" && Array.isArray(a.itens) && a.itens.length) as Record<string, unknown> | undefined;",
        "  if (fechar) {",
        "    const itens = (fechar.itens as Array<Record<string, unknown>>)",
        "      .filter((x) => idsVendaDireta.has(Number(x.id)))",
        "      .map((x) => ({ id: Number(x.id), qtd: Math.min(99, Math.max(1, parseInt(String(x.qtd)) || 1)) }));",
        "    if (itens.length) {",
        "      const { data: ped, error } = await sb.rpc(\"ia_fechar_pedido\", {",
        "        p_sessao: sessao,",
        "        p_itens: itens,",
        "        p_cliente: String(fechar.cliente ?? \"\").slice(0, 120),",
        "        p_telefone: \"\",",
        "        p_endereco: String(fechar.endereco ?? \"\").slice(0, 200),",
        "      });",
        "      if (error) console.error(\"ia_fechar_pedido:\", error.message);",
        "      if (!error && ped && ped[0]) {",
        "        pedido_fechado = { id: ped[0].id, total: ped[0].total, itens: ped[0].itens, cliente: String(fechar.cliente || \"\"), endereco: String(fechar.endereco || \"\") };",
        "      }",
        "    }",
        "  }",
        "",
        "  let encaminhar_whatsapp: Record<string, string> | null = null;",
        "  const enc = acoesBrutas.find((a: Record<string, unknown>) => a?.tipo === \"encaminhar_whatsapp\") as Record<string, unknown> | undefined;",
        "  if (enc) {",
        "    encaminhar_whatsapp = {",
        "      assunto: String(enc.assunto ?? \"Atendimento / Solicitação\").slice(0, 140),",
        "      cliente: String(enc.cliente ?? \"\").slice(0, 120),",
        "      endereco: String(enc.endereco ?? \"\").slice(0, 200),",
        "      horario: String(enc.horario ?? \"\").slice(0, 100),",
        "      resumo: String(enc.resumo ?? \"\").slice(0, 600),",
        "    };",
        "  }",
        "",
        "  await sb.from(\"ia_mensagens\").insert([",
        "    { sessao, papel: \"cliente\", conteudo: msgs[msgs.length - 1].text.slice(0, 1900) },",
        "    { sessao, papel: \"agente\", conteudo: texto.slice(0, 1900) },",
        "  ]);",
        "",
        "  return json({ texto, acoes, pedido_fechado, encaminhar_whatsapp });",
        "});"
    ].join("\n");

    const CHAT_JS_V2_NOVO = [
        "/* chat.js — Assistente de IA do catálogo e serviços (PEI Colaborativo v4) */",
        "(function () {",
        "  \"use strict\";",
        "  var CFG = window.ERP_IA_CONFIG || {};",
        "  if (!CFG.sbUrl || !CFG.sbAnon || !CFG.iaEndpoint) return;",
        "  function hdr(extra) {",
        "    var h = { apikey: CFG.sbAnon };",
        "    if (String(CFG.sbAnon).split(\".\").length === 3) h.Authorization = \"Bearer \" + CFG.sbAnon;",
        "    for (var k in (extra || {})) h[k] = extra[k];",
        "    return h;",
        "  }",
        "  function sessao() {",
        "    var k = \"erpia_sessao\", s;",
        "    try { s = localStorage.getItem(k); } catch (e) {}",
        "    if (!s) {",
        "      s = ((window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (String(Math.random()).slice(2) + Date.now())).replace(/[^A-Za-z0-9_-]/g, \"\");",
        "      try { localStorage.setItem(k, s); } catch (e) {}",
        "    }",
        "    return s;",
        "  }",
        "  function carregarCatalogo() {",
        "    if (Array.isArray(window.CATALOGO_PRODUTOS)) return Promise.resolve(window.CATALOGO_PRODUTOS);",
        "    var url = CFG.sbUrl.replace(/\\/+$/, \"\") + \"/rest/v1/catalogo_publico?select=id,nome,preco,categoria,tamanho,esgotado&esgotado=is.false&limit=150\";",
        "    return fetch(url, { headers: hdr() }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });",
        "  }",
        "  function hashPedido(str, salt) {",
        "    function c(s, seed) {",
        "      var h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;",
        "      for (var i = 0; i < s.length; i++) { var ch = s.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }",
        "      h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);",
        "      h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);",
        "      return 4294967296 * (2097151 & h2) + (h1 >>> 0);",
        "    }",
        "    var t = salt + \"|\" + str;",
        "    return (c(t, 1).toString(36) + c(t, 7).toString(36)).toUpperCase().slice(0, 14);",
        "  }",
        "  var css = \"#eia-btn{position:fixed;right:16px;bottom:84px;z-index:99990;width:54px;height:54px;border-radius:50%;border:0;font-size:24px;color:#fff;background:#16a34a;box-shadow:0 6px 18px rgba(0,0,0,.3);cursor:pointer}#eia-win{position:fixed;right:16px;bottom:146px;z-index:99991;width:min(360px,92vw);height:min(520px,70vh);background:#fff;color:#111;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.3);display:none;flex-direction:column;overflow:hidden;font-family:system-ui,-apple-system,sans-serif}#eia-win.on{display:flex}#eia-h{background:#16a34a;color:#fff;padding:12px 14px;font-weight:700;display:flex;justify-content:space-between;align-items:center}#eia-h button{background:none;border:0;color:#fff;font-size:18px;cursor:pointer}#eia-m{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#f6f7f9}.eia-b{max-width:85%;padding:9px 12px;border-radius:12px;font-size:13.5px;white-space:pre-wrap;line-height:1.4}.eia-b.u{align-self:flex-end;background:#16a34a;color:#fff}.eia-b.a{align-self:flex-start;background:#eef2f7;color:#1c1e21}#eia-i{display:flex;gap:6px;padding:10px;border-top:1px solid #e5e7eb;background:#fff}#eia-i input{flex:1;padding:9px 11px;border:1px solid #e5e7eb;border-radius:20px;font-size:13.5px}#eia-i button{border:0;border-radius:50%;width:38px;height:38px;background:#16a34a;color:#fff;font-size:15px;cursor:pointer}\";",
        "  var st = document.createElement(\"style\"); st.textContent = css; document.head.appendChild(st);",
        "  var btn = document.createElement(\"button\"); btn.id = \"eia-btn\"; btn.setAttribute(\"aria-label\", \"Assistente\"); btn.textContent = \"💬\";",
        "  var win = document.createElement(\"div\"); win.id = \"eia-win\";",
        "  win.innerHTML = '<div id=\"eia-h\"><b>🤖 Assistente</b><button id=\"eia-x\" aria-label=\"Fechar\">✕</button></div><div id=\"eia-m\"></div><div id=\"eia-i\"><input id=\"eia-in\" maxlength=\"400\" placeholder=\"Pergunte sobre produtos, serviços ou horários...\"><button id=\"eia-s\">➤</button></div>';",
        "  document.body.appendChild(btn); document.body.appendChild(win);",
        "  function bolha(t, c) { var d = document.createElement(\"div\"); d.className = \"eia-b \" + c; d.textContent = t; document.getElementById(\"eia-m\").appendChild(d); d.parentNode.scrollTop = 1e9; return d; }",
        "  var hist = [], busy = false, last = 0, catalogo = [], ses = sessao();",
        "  carregarCatalogo().then(function (p) { catalogo = p || []; });",
        "  btn.onclick = function () { win.classList.add(\"on\"); if (!hist.length) bolha(\"Olá! Posso tirar dúvidas sobre produtos, serviços, preços, horários e ajudar no seu pedido ou agendamento. Como posso ajudar? 😊\", \"a\"); };",
        "  document.getElementById(\"eia-x\").onclick = function () { win.classList.remove(\"on\"); };",
        "  function montarMensagemWhatsApp(pedido) {",
        "    var itensTxt = (pedido.itens || []).map(function (i) { return i.qtd + \"x \" + i.nome; }).join(\"\\n\");",
        "    var it = (pedido.itens || []).map(function (i) { return i.id + \"x\" + i.qtd; }).join(\";\");",
        "    var hash = hashPedido(pedido.id + \"|\" + it, \"\");",
        "    return \"*🛒 PEDIDO (assistente de IA) - \" + (CFG.nomeLoja || \"LOJA\").toUpperCase() + \"*\\n*CÓDIGO:* #\" + pedido.id + \"\\n\\n*Itens:*\\n\" + itensTxt + \"\\n\\n*Total: R$ \" + Number(pedido.total).toFixed(2).replace(\".\", \",\") + \"*\" + (pedido.cliente ? \"\\n*Cliente:* \" + pedido.cliente : \"\") + (pedido.endereco ? \"\\n*Entrega:* \" + pedido.endereco : \"\") + \"\\n\\n🔐 *PED-IA:* \" + pedido.id + \"|\" + it + \"|\" + hash;",
        "  }",
        "  function montarSolicitacaoWhatsApp(sol) {",
        "    return \"*📋 SOLICITAÇÃO (assistente de IA) - \" + (CFG.nomeLoja || \"LOJA\").toUpperCase() + \"*\" +",
        "      (sol.assunto ? \"\\n*Assunto:* \" + sol.assunto : \"\") +",
        "      (sol.cliente ? \"\\n*Cliente:* \" + sol.cliente : \"\") +",
        "      (sol.endereco ? \"\\n*Local/Endereço:* \" + sol.endereco : \"\") +",
        "      (sol.horario ? \"\\n*Horário desejado:* \" + sol.horario : \"\") +",
        "      (sol.resumo ? \"\\n\\n*Detalhes:*\\n\" + sol.resumo : \"\");",
        "  }",
        "  function botaoWhats(label, msg) {",
        "    var numero = (CFG.whatsapp || \"\").replace(/\\D/g, \"\");",
        "    var a = document.createElement(\"button\");",
        "    a.textContent = label;",
        "    a.style.cssText = \"margin-top:4px;align-self:flex-start;background:#25d366;color:#fff;border:0;border-radius:10px;padding:9px 12px;font-weight:700;font-size:13px;cursor:pointer\";",
        "    a.onclick = function () { if (!numero) return alert(\"WhatsApp da loja não configurado.\"); window.open(\"https://wa.me/\" + numero + \"?text=\" + encodeURIComponent(msg), \"_blank\", \"noopener,noreferrer\"); };",
        "    var m = document.getElementById(\"eia-m\"); m.appendChild(a); m.scrollTop = 1e9;",
        "  }",
        "  function enviar() {",
        "    var inp = document.getElementById(\"eia-in\"), t = inp.value.trim();",
        "    if (!t || busy || Date.now() - last < 1200) return;",
        "    last = Date.now(); inp.value = \"\"; bolha(t, \"u\"); hist.push({ role: \"user\", content: t }); busy = true;",
        "    var w = bolha(\"…\", \"a\");",
        "    fetch(CFG.iaEndpoint, { method: \"POST\", headers: hdr({ \"Content-Type\": \"application/json\" }), body: JSON.stringify({ sessao: ses, mensagens: hist.slice(-12), produtos: catalogo.slice(0, 150) }) })",
        "      .then(function (r) { return r.json(); })",
        "      .then(function (d) {",
        "        var tx = String(d.texto || \"Não consegui responder agora.\").slice(0, 1500);",
        "        w.textContent = tx; hist.push({ role: \"assistant\", content: tx });",
        "        if (d.pedido_fechado) botaoWhats(\"✅ Confirmar e enviar pedido no WhatsApp\", montarMensagemWhatsApp(d.pedido_fechado));",
        "        if (d.encaminhar_whatsapp) botaoWhats(\"💬 Enviar solicitação no WhatsApp da loja\", montarSolicitacaoWhatsApp(d.encaminhar_whatsapp));",
        "      })",
        "      .catch(function () { w.textContent = \"Assistente indisponível agora. Fale com a gente pelo WhatsApp 😊\"; })",
        "      .then(function () { busy = false; });",
        "  }",
        "  document.getElementById(\"eia-s\").onclick = enviar;",
        "  document.getElementById(\"eia-in\").onkeydown = function (e) { if (e.key === \"Enter\") enviar(); };",
        "})();"
    ].join("\n");

    /* ---- Funções do assistente ---- */
    function copiarTextoSeguro(txt, msgOk) {
        const valor = String(txt || "");
        if (!valor) return mostrarAlerta("Nada para copiar.", "erro");
        const fallback = function () {
            const ta = document.createElement("textarea");
            ta.value = valor; ta.setAttribute("readonly", "");
            ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
            document.body.appendChild(ta); ta.select();
            try {
                const ok = document.execCommand("copy");
                mostrarAlerta(ok ? (msgOk || "Copiado!") : "Não consegui copiar automaticamente.", ok ? "sucesso" : "erro");
            } catch (e) { mostrarAlerta("Não consegui copiar automaticamente.", "erro"); }
            document.body.removeChild(ta);
        };
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(valor).then(function () { mostrarAlerta(msgOk || "Copiado!", "sucesso"); }, fallback);
        } else { fallback(); }
    }

    function agRefDeUrl(url) {
        const m = /^https:\/\/([a-z0-9-]+)\.supabase\.co/i.exec(String(url || "").trim());
        return m ? m[1] : "";
    }
    function agLinkSupabase(url, rota) {
        const ref = agRefDeUrl(url);
        if (!ref) return "https://supabase.com/dashboard/projects";
        return "https://supabase.com/dashboard/project/" + ref + "/" + String(rota || "").replace(/^\/+/, "");
    }

    /* ---- Agente do catálogo: reaproveita URL/chave do Supabase (Configurações) e uma conexão do Hub de IA ---- */
    const AG_PROVEDORES = ["gemini", "openai", "groq", "grok", "openrouter"];
    async function agSb() {
        const sc = catalogoAtual.config || {}, leg = (await regLer(10)) || {};
        const inpUrl = gid("cfg-sbUrl") ? gid("cfg-sbUrl").value.trim() : "";
        const inpAnon = gid("cfg-sbAnon") ? gid("cfg-sbAnon").value.trim() : "";
        const url = String(inpUrl || sc.sbUrl || leg.sburl || "").trim().replace(/\/+$/, "");
        const anon = String(inpAnon || sc.sbAnon || leg.sbanon || "").trim();
        return { url: url, anon: anon, endpoint: url ? url + "/functions/v1/agente-ia-v2" : "" };
    }
    function agHeaders(anon) {
        const h = { "Content-Type": "application/json", apikey: anon };
        if (String(anon || "").split(".").length === 3) h.Authorization = "Bearer " + anon;
        return h;
    }
    function agNovoTokenTexto() {
        const b = new Uint8Array(18);
        if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(b);
        else for (let i = 0; i < b.length; i++) b[i] = Math.floor(Math.random() * 256);
        return Array.from(b, function (x) { return x.toString(16).padStart(2, "0"); }).join("");
    }
    async function agGarantirToken() {
        const c = Object.assign({}, AG2_PADRAO, (await regLer(10)) || {});
        if (!c.token || c.token.length < 12 || c.token === "TROQUE-ESTE-CODIGO-AGORA" || c.token === "TROQUE-ESTE-CODIGO-SECRETO") {
            c.token = agNovoTokenTexto();
            await regGravar(10, c);
        }
        return c.token;
    }
    async function agNovoToken() {
        if (!confirm("Gerar uma nova senha interna de sincronização? Depois você precisará copiar o SQL de novo e rodar no SQL Editor do Supabase.")) return;
        const c = Object.assign({}, AG2_PADRAO, (await regLer(10)) || {}); c.token = agNovoTokenTexto(); await regGravar(10, c);
        await agPreencherTela(); mostrarAlerta("Novo token criado! Clique em 'Copiar SQL' e rode no SQL Editor do Supabase.", "sucesso");
    }
    async function agSqlTexto() {
        const tok = await agGarantirToken();
        return SQL_BACKUP_NOVO + "\n\n" + SQL_IA_V2_NOVO.split("@@TOKEN_SYNC@@").join(tok) + "\n";
    }
    async function agBaixarSql() {
        baixar("supabase_setup_completo.sql", await agSqlTexto());
        await agPreencherTela();
        mostrarAlerta("SQL v4 baixado! Abra o SQL Editor do Supabase, cole o conteúdo e clique em RUN.", "sucesso");
    }
    async function agCopiarSql() {
        const sql = await agSqlTexto();
        await agPreencherTela();
        copiarTextoSeguro(sql, "SQL v4 copiado! Agora abra o SQL Editor do Supabase, cole e clique no botão verde RUN.");
    }
    function agConexoesValidas() { return (HUB.conexoes || []).filter(function (x) { return AG_PROVEDORES.indexOf(x.provedor) !== -1 && tipoConexao(x) === "texto"; }); }
    function agConexaoAtual() { const id = gid("ag2-conexao") ? gid("ag2-conexao").value : ""; return agConexoesValidas().find(function (x) { return x.id === id; }) || null; }
    function agPreencherConexoes(sel) {
        const l = agConexoesValidas(), el = gid("ag2-conexao");
        if (!el) return;
        el.innerHTML = l.length ? l.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.nome) + " (" + esc(x.provedor) + " • " + esc(x.modelo) + ")</option>"; }).join("")
            : '<option value="">Nenhuma IA cadastrada (cadastre uma conexão no Hub de IA do painel e volte aqui)</option>';
        if (sel && l.some(function (x) { return x.id === sel; })) el.value = sel;
    }
    function agEscolherConexao(manter) {
        const x = agConexaoAtual();
        if (x && !manter && gid("ag2-modelo")) gid("ag2-modelo").value = x.modelo;
        if (gid("ag2-dica")) {
            gid("ag2-dica").textContent = x
                ? "Conectado com " + x.nome + " (" + x.provedor + "). Lembre-se: a chave colada nos Secrets do Supabase precisa ser desta mesma IA."
                : "Cadastre primeiro uma conexão com chave grátis (Gemini ou Groq) no Hub de IA do painel.";
        }
    }
    function agCopiarNomeSecret() {
        copiarTextoSeguro("IA_API_KEY", "Nome 'IA_API_KEY' copiado! Cole no campo Name do Supabase Secrets.");
    }
    function agCopiarSomenteChave() {
        const x = agConexaoAtual();
        if (!x || !x.apiKey) return mostrarAlerta("Escolha uma conexão de IA no Passo 1 primeiro.", "erro");
        copiarTextoSeguro(String(x.apiKey).trim(), "Chave da IA copiada! Cole no campo Value do Secret IA_API_KEY no Supabase e clique em Save.");
    }
    async function agCopiarComandoChave() {
        const x = agConexaoAtual();
        if (!x || !x.apiKey) return mostrarAlerta("Escolha uma conexão de IA que tenha a chave salva.", "erro");
        if (!confirm("Isto copia a chave da conexão “" + x.nome + "” para a área de transferência (para colar no terminal). Continuar?")) return;
        const txt = "supabase secrets set IA_API_KEY='" + String(x.apiKey).replace(/'/g, "") + "'\nsupabase functions deploy agente-ia-v2 --no-verify-jwt\n";
        copiarTextoSeguro(txt, "Comandos copiados. Cole no terminal e depois limpe a área de transferência.");
    }
    function agOpcoesParaTexto(p) {
        if (p.opcoesTxt && String(p.opcoesTxt).trim()) return String(p.opcoesTxt).trim();
        if (!Array.isArray(p.opcoes) || !p.opcoes.length) return "";
        return p.opcoes.map(function (g) {
            const cab = g.nome + (g.obrig ? "*" : "") + (g.multi ? " (até " + g.max + ")" : "");
            const its = (g.itens || []).map(function (it) { return it.nome + (it.preco ? " + R$" + Number(it.preco).toFixed(2).replace(".", ",") : ""); }).join("; ");
            return cab + ": " + its;
        }).join("\n");
    }
    async function agSalvarConfig(silencioso) {
        const x = agConexaoAtual(), antigo = (await regLer(10)) || {};
        const c = Object.assign({}, AG2_PADRAO, antigo, {
            conexaoId: x ? x.id : "", provedor: x ? x.provedor : (antigo.provedor || "gemini"),
            modelo: (gid("ag2-modelo").value.trim() || (x ? x.modelo : "") || AG2_PADRAO.modelo).replace(/\.+$/, ""),
            prompt: gid("ag2-prompt").value.trim() || AG2_PADRAO.prompt, ativo: gid("ag2-ativo").checked
        });
        if (!/^[A-Za-z0-9._:\/-]{1,80}$/.test(c.modelo)) { mostrarAlerta("Modelo inválido (use só letras, números e . _ : / -).", "erro"); return false; }
        if (!c.token || c.token.length < 12 || c.token === "TROQUE-ESTE-CODIGO-AGORA" || c.token === "TROQUE-ESTE-CODIGO-SECRETO") c.token = agNovoTokenTexto();
        await regGravar(10, c);

        /* Salva também horários/agenda da loja se o usuário editou no Passo 1 */
        const loja = catalogoAtual.config || {};
        let mudouLoja = false;
        if (gid("ag2-loja-horario") && gid("ag2-loja-horario").value.trim() !== (loja.horario || "")) {
            loja.horario = gid("ag2-loja-horario").value.trim(); mudouLoja = true;
        }
        if (gid("ag2-loja-agenda") && gid("ag2-loja-agenda").value.trim() !== (loja.agenda || "")) {
            loja.agenda = gid("ag2-loja-agenda").value.trim(); mudouLoja = true;
        }
        if (gid("ag2-loja-antec") && gid("ag2-loja-antec").value.trim() !== String(loja.agendaAntec || "")) {
            loja.agendaAntec = gid("ag2-loja-antec").value.trim(); mudouLoja = true;
        }
        if (gid("ag2-loja-dias") && gid("ag2-loja-dias").value.trim() !== String(loja.agendaDias || "")) {
            loja.agendaDias = gid("ag2-loja-dias").value.trim(); mudouLoja = true;
        }
        if (mudouLoja) await salvarNoIndexedDB(catalogoAtual);

        if (gid("ag2-token-info")) gid("ag2-token-info").textContent = "termina em ••••" + c.token.slice(-4) + ".";
        if (!silencioso) {
            if (gid("ag2-salvo")) { gid("ag2-salvo").textContent = "Salvo!"; setTimeout(function () { if (gid("ag2-salvo")) gid("ag2-salvo").textContent = ""; }, 2500); }
            mostrarAlerta("Configuração salva!", "sucesso");
        }
        return true;
    }
    async function agSincronizarCatalogo() {
        const info = gid("ag2-sync-info");
        if (!(await agSalvarConfig(true))) return false;
        const c = (await regLer(10)) || {}, sb = await agSb(), loja = catalogoAtual.config || {};
        if (!sb.url || !sb.anon) { mostrarAlerta("Preencha o endereço (URL) e a chave pública do Supabase logo acima e clique em Salvar.", "erro"); return false; }
        if (!ehHttps(sb.url)) { mostrarAlerta("A URL do Supabase deve começar com https://", "erro"); return false; }
        if (!chavePublicaSegura(sb.anon)) { mostrarAlerta("Essa chave do Supabase é SECRETA. Use só a chave pública (anon/publishable).", "erro"); return false; }
        if (loja.sbUrl !== sb.url || loja.sbAnon !== sb.anon) {
            loja.sbUrl = sb.url; loja.sbAnon = sb.anon;
            await salvarNoIndexedDB(catalogoAtual);
        }
        if (!catalogoAtual.produtos || !catalogoAtual.produtos.length) { mostrarAlerta("Cadastre ao menos 1 produto ou serviço na aba Produtos antes de enviar para o chat.", "erro"); return false; }

        let nSimples = 0, nPers = 0, nServ = 0, nEsg = 0;
        const itens = catalogoAtual.produtos.map(function (p) {
            const temObrig = (p.opcoes || []).some(function (o) { return o.obrig; });
            const vendaDireta = !p.servico && !p.orcamento && !temObrig;
            const esgotado = !!(p.controla && estoqueDe(p.id) <= 0);
            if (p.servico) nServ++;
            else if (!vendaDireta) nPers++;
            else nSimples++;
            if (esgotado) nEsg++;
            return {
                id: p.id,
                nome: p.nome,
                categoria: p.categoria,
                preco: p.preco,
                tamanho: p.tamanho || "",
                descricao: String(p.descricao || "").slice(0, 2000),
                esgotado: esgotado,
                servico: !!p.servico,
                orcamento: !!p.orcamento,
                duracao: Number(p.duracao) || 0,
                opcoes_txt: agOpcoesParaTexto(p).slice(0, 1500),
                permite_obs: !!p.permiteObs,
                venda_direta: vendaDireta
            };
        });

        const lojaInfo = {
            nomeLoja: String(loja.nomeLoja || "").slice(0, 120),
            subtitulo: String(loja.subtitulo || "").slice(0, 160),
            horario: String(loja.horario || "").slice(0, 200),
            endereco: String(loja.endereco || "").slice(0, 220),
            cep: String(loja.cep || "").slice(0, 20),
            sobre: String(loja.sobre || "").slice(0, 1200),
            instagram: String(loja.instagram || "").slice(0, 80),
            email: String(loja.email || "").slice(0, 100),
            agenda: String(loja.agenda || "").slice(0, 600),
            agendaSlot: String(loja.agendaSlot || "60").slice(0, 10),
            agendaDias: String(loja.agendaDias || "14").slice(0, 10),
            agendaAntec: String(loja.agendaAntec || "24").slice(0, 10)
        };

        const config = { ativo: !!c.ativo, provedor: c.provedor || "gemini", modelo: c.modelo, prompt: c.prompt, loja_info: lojaInfo };
        if (info) { info.className = "text-xs text-blue-700 font-bold mt-2"; info.textContent = "⏳ Enviando " + itens.length + " item(ns) + dados/agenda da loja para o chat..."; }
        try {
            const r = await fetch(sb.url + "/rest/v1/rpc/catalogo_sincronizar", { method: "POST", headers: agHeaders(sb.anon), body: JSON.stringify({ p_token: c.token, p_itens: itens, p_config: config }) });
            const txt = await r.text();
            if (!r.ok) throw new Error(txt);
            const detalhes = [
                nSimples ? nSimples + " simples" : "",
                nPers ? nPers + " personalizável(is)" : "",
                nServ ? nServ + " serviço(s)" : "",
                nEsg ? nEsg + " esgotado(s) — oculto(s) até repor estoque" : ""
            ].filter(Boolean).join(", ");
            if (info) {
                info.className = "text-xs text-green-700 font-bold mt-2";
                info.textContent = "✅ Pronto! " + Number(txt) + " item(ns) enviados para o chat (" + detalhes + ") + horários e agenda da loja. Atendente: " + (c.ativo ? "LIGADO" : "DESLIGADO") + " (" + config.modelo + ").";
            }
            mostrarAlerta("Catálogo completo, serviços e agenda enviados para o chat!", "sucesso");
            return true;
        } catch (e) {
            const m = String(e.message || e);
            const dica = /token inv/i.test(m) ? "A senha interna deste aparelho está diferente da do Supabase. Role até o Passo 2 e clique em Testar tudo para copiar o SQL v4."
                : /column|does not exist|PGRST202|Could not find|catalogo_sincronizar|check constraint/i.test(m) ? "O banco do Supabase precisa rodar o SQL v4 (para aceitar serviços, opções e agenda). Role até o Passo 2, clique em Testar tudo → Copiar SQL e rode no SQL Editor."
                : /Failed to fetch|NetworkError/i.test(m) ? "Sem conexão com o Supabase (confira a URL e a internet)." : m.slice(0, 200);
            if (info) { info.className = "text-xs text-red-700 font-bold mt-2"; info.textContent = "❌ Não foi possível enviar: " + dica; }
            mostrarAlerta("Erro ao enviar: " + dica, "erro");
            return false;
        }
    }
    async function agAtivarESincronizarERetestar() {
        if (gid("ag2-ativo")) gid("ag2-ativo").checked = true;
        const ok = await agSincronizarCatalogo();
        if (ok) await agTestarSupabase();
    }
    async function agAplicarModeloRecomendado(sincronizarDepois) {
        if (gid("ag2-modelo")) gid("ag2-modelo").value = "gemini-3.5-flash-lite";
        await agSalvarConfig(true);
        if (sincronizarDepois) {
            const ok = await agSincronizarCatalogo();
            if (ok) await agTestarSupabase();
        } else {
            mostrarAlerta("Modelo alterado para gemini-3.5-flash-lite! Clique em 'Salvar e enviar produtos para o chat'.", "sucesso");
        }
    }
    function agIrParaCredenciaisSb() {
        const el = gid("cfg-sbUrl");
        if (!el) return;
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.focus();
        mostrarAlerta("Preencha a URL e a chave pública do Supabase aqui e clique em 'Salvar credenciais'.", "sucesso");
    }

    /* Estilos inline garantidos para mobile */
    const AG_BTN_BASE = "display:inline-flex;align-items:center;gap:4px;padding:7px 11px;border-radius:7px;font-weight:700;font-size:12px;line-height:1.2;text-decoration:none;border:0;cursor:pointer;";
    /* DIAGNÓSTICO (acrescentado no mod_02, não existe no v2): mostra o código HTTP e a resposta crua do Supabase */
    function agDetalheHttp(status, texto) {
        return '<div style="margin-top:6px;padding:6px 8px;background:#fff;border-radius:6px;font-family:monospace;font-size:11px;color:#991b1b;word-break:break-all">HTTP ' +
            esc(String(status)) + (texto ? " — " + esc(String(texto).slice(0, 300)) : "") + '</div>';
    }
    function agBtnEstilo(corFundo, corTexto) {
        return AG_BTN_BASE + "background:" + corFundo + ";color:" + (corTexto || "#ffffff") + ";";
    }

    /* ---- Diagnóstico ponta a ponta v4 (6 checagens com detecção de SQL v4 e Robô v4) ---- */
    async function agTestarSupabase() {
        const box = gid("ag2-diag-box"), btn = gid("btn-ag2-diag-auto");
        if (!box) return;
        box.classList.remove("hidden");
        box.innerHTML = '<div style="padding:12px;border-radius:8px;border:1px solid #bfdbfe;background:#fff;color:#1d4ed8;font-weight:700">⏳ Conferindo seu servidor Supabase passo a passo...</div>';
        if (btn) { btn.disabled = true; btn.textContent = "⏳ Testando..."; }

        const linhas = [];
        let falhas = 0;
        const estilosCard = {
            ok: "padding:12px;border-radius:8px;border:1px solid #86efac;background:#f0fdf4;color:#14532d",
            erro: "padding:12px;border-radius:8px;border:1px solid #fca5a5;background:#fef2f2;color:#7f1d1d",
            aviso: "padding:12px;border-radius:8px;border:1px solid #fcd34d;background:#fffbeb;color:#78350f",
            pulo: "padding:12px;border-radius:8px;border:1px solid #d1d5db;background:#f3f4f6;color:#374151"
        };
        const add = function (ic, tit, det, tipo, acoesHtml) {
            linhas.push(
                '<div style="' + (estilosCard[tipo] || estilosCard.pulo) + '">' +
                    '<div style="font-weight:700;font-size:13px">' + ic + " " + esc(tit) + '</div>' +
                    '<div style="font-size:12px;margin-top:4px;line-height:1.45;word-break:break-word">' + det + '</div>' +
                    (acoesHtml ? '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">' + acoesHtml + '</div>' : '') +
                '</div>'
            );
            box.innerHTML = linhas.join("");
        };

        try {
            const sb = await agSb();
            const linkSql = esc(agLinkSupabase(sb.url, "sql/new"));
            const linkFn = esc(agLinkSupabase(sb.url, "functions"));
            const linkSec = esc(agLinkSupabase(sb.url, "settings/functions"));
            const linkHome = esc(agLinkSupabase(sb.url, ""));
            const reg10 = Object.assign({}, AG2_PADRAO, (await regLer(10)) || {});

            const botoesSql =
                '<button type="button" data-ag="agCopiarSql" style="' + agBtnEstilo("#1e293b") + '">📋 Copiar SQL v4</button>' +
                '<button type="button" data-ag="agBaixarSql" style="' + agBtnEstilo("#d97706") + '">📥 Baixar SQL v4</button>' +
                '<a href="' + linkSql + '" target="_blank" rel="noopener noreferrer" style="' + agBtnEstilo("#15803d") + '">🌐 Abrir SQL Editor</a>';

            const botoesFn =
                '<button type="button" data-ag="copiarTpl" data-arg="fn-ia-v2" style="' + agBtnEstilo("#1e293b") + '">📋 Copiar código do robô v4</button>' +
                '<button type="button" data-ag="baixarTpl" data-arg="fn-ia-v2" data-arg2="agente-ia-v2-index.ts" style="' + agBtnEstilo("#d97706") + '">📥 Baixar arquivo (.ts)</button>' +
                '<a href="' + linkFn + '" target="_blank" rel="noopener noreferrer" style="' + agBtnEstilo("#15803d") + '">🌐 Abrir Edge Functions</a>';

            const botoesSecrets =
                '<button type="button" data-ag="agCopiarNomeSecret" style="' + agBtnEstilo("#334155") + '">📋 Copiar Name (IA_API_KEY)</button>' +
                '<button type="button" data-ag="agCopiarSomenteChave" style="' + agBtnEstilo("#1e293b") + '">🔑 Copiar Chave (Value)</button>' +
                '<a href="' + linkSec + '" target="_blank" rel="noopener noreferrer" style="' + agBtnEstilo("#15803d") + '">🌐 Abrir Secrets</a>';

            /* 1/6 Credenciais */
            if (!sb.url || !sb.anon || !ehHttps(sb.url) || !chavePublicaSegura(sb.anon)) {
                falhas++;
                add(
                    "❌",
                    "1/6 Conexão com o servidor (Supabase)",
                    "Falta preencher a <b>URL do projeto</b> (começa com <code>https://</code>) e a <b>chave pública</b> (<code>anon</code> ou <code>sb_publishable_</code>) na seção <b>Configurações</b> logo acima e salvar.",
                    "erro",
                    '<button type="button" data-ag="agIrParaCredenciaisSb" style="' + agBtnEstilo("#ea1d2c") + '">⬆️ Ir para Configurações</button>' +
                    '<a href="' + linkHome + '" target="_blank" rel="noopener noreferrer" style="' + agBtnEstilo("#15803d") + '">🌐 Abrir Supabase</a>'
                );
                return;
            }
            add("✅", "1/6 Conexão com o servidor (Supabase)", "Endereço e chave pública salvos com segurança.", "ok");

            /* 2/6 Banco de Dados (Tabelas v4 com serviços, opções e agenda) */
            try {
                const rV4 = await fetch(sb.url + "/rest/v1/catalogo_publico?select=id,servico,opcoes_txt,venda_direta&limit=1", { headers: agHeaders(sb.anon) });
                if (rV4.ok) {
                    add("✅", "2/6 Banco de dados do chat (Tabelas v4)", "Tabelas atualizadas com suporte a serviços, personalizáveis, opções e agenda.", "ok");
                } else {
                    const rV1 = await fetch(sb.url + "/rest/v1/catalogo_publico?select=id&limit=1", { headers: agHeaders(sb.anon) });
                    const tV1 = rV1.ok ? "" : await rV1.text().catch(function () { return ""; });
                    falhas++;
                    if (rV1.ok) {
                        add(
                            "⚠️",
                            "2/6 Banco de dados do chat (precisa atualizar para v4)",
                            "As tabelas antigas existem, mas ainda não têm os novos campos para <b>serviços, opções, descrição longa e agenda</b>.<br><b>Como atualizar:</b> 1) Toque em <b>Copiar SQL v4</b> → 2) Toque em <b>Abrir SQL Editor</b> → 3) Cole em uma aba vazia e aperte <b>RUN</b>.",
                            "aviso",
                            botoesSql
                        );
                    } else {
                        add(
                            "❌",
                            "2/6 Banco de dados do chat (Tabelas)",
                            "As tabelas ainda não foram criadas no Supabase." + agDetalheHttp(rV1.status, tV1) + "<br><b>Como resolver:</b> 1) Toque em <b>Copiar SQL v4</b> abaixo → 2) Toque em <b>Abrir SQL Editor</b> → 3) Cole e aperte <b>RUN</b>.",
                            "erro",
                            botoesSql
                        );
                    }
                }
            } catch (e) {
                falhas++;
                add("❌", "2/6 Banco de dados do chat (Tabelas)", "Não consegui conectar ao Supabase. Confira sua internet e a URL salva acima.", "erro", botoesSql);
            }

            /* 3/6 Senha de sincronização (Token) */
            try {
                const rR = await fetch(sb.url + "/rest/v1/rpc/catalogo_sincronizar", {
                    method: "POST",
                    headers: agHeaders(sb.anon),
                    body: JSON.stringify({ p_token: reg10.token || "", p_itens: null })
                });
                const tR = await rR.text();
                if (/Lista de itens inv/i.test(tR)) {
                    add("✅", "3/6 Senha de sincronização (Token)", "Este aparelho já está autorizado a enviar produtos e serviços para o chat.", "ok");
                } else if (/Token inv/i.test(tR)) {
                    falhas++;
                    add(
                        "❌",
                        "3/6 Senha de sincronização (Token)",
                        "A senha interna deste aparelho está diferente da do servidor.<br><b>Como resolver:</b> 1) Toque em <b>Copiar SQL v4</b> abaixo → 2) Toque em <b>Abrir SQL Editor</b> → 3) Cole e aperte <b>RUN</b>.",
                        "erro",
                        botoesSql
                    );
                } else {
                    falhas++;
                    add(
                        "❌",
                        "3/6 Senha de sincronização (Token)",
                        "A função de sincronização ainda não foi instalada no banco." + agDetalheHttp(rR.status, tR) + "<br><b>Como resolver:</b> copie o SQL v4 abaixo, abra o <b>SQL Editor</b> do Supabase, cole e aperte <b>RUN</b>.",
                        "erro",
                        botoesSql
                    );
                }
            } catch (e) {
                falhas++;
                add("❌", "3/6 Senha de sincronização (Token)", "Erro ao verificar a sincronização: " + esc(e.message), "erro", botoesSql);
            }

            /* 4/6 Robô de atendimento v4 (Edge Function agente-ia-v2) */
            let ping = null;
            try {
                const rP = await fetch(sb.endpoint, {
                    method: "POST",
                    headers: agHeaders(sb.anon),
                    body: JSON.stringify({ ping: true })
                });
                const jP = await rP.json().catch(function () { return null; });
                if (rP.ok && jP && jP.ok && Number(jP.v || 0) >= 4) {
                    ping = jP;
                    add("✅", "4/6 Robô de atendimento online (agente-ia-v2 • v4)", "Robô atualizado (v4) com suporte a serviços, personalizáveis e agenda.", "ok");
                } else if (rP.ok && jP && jP.ok) {
                    ping = jP;
                    falhas++;
                    add(
                        "⚠️",
                        "4/6 Robô de atendimento (atualizar para v4)",
                        "O robô <code>agente-ia-v2</code> está online, mas ainda na <b>versão antiga</b> (sem serviços, opções e agenda).<br><b>Como atualizar:</b> 1) Toque em <b>Copiar código do robô v4</b> → 2) Toque em <b>Abrir Edge Functions</b> → entre em <code>agente-ia-v2</code> → 3) Substitua o código e clique em <b>Deploy</b>.",
                        "aviso",
                        botoesFn
                    );
                } else if (rP.status === 401) {
                    falhas++;
                    add(
                        "❌",
                        "4/6 Robô de atendimento online (agente-ia-v2)",
                        "A trava de login do Supabase está bloqueando o chat.<br><b>Como resolver:</b> toque em <b>Abrir Edge Functions</b> → entre em <code>agente-ia-v2</code> → abra a aba <b>Details</b> e <b>desligue</b> a opção <i>Enforce JWT Verification</i>.",
                        "erro",
                        '<a href="' + linkFn + '" target="_blank" rel="noopener noreferrer" style="' + agBtnEstilo("#15803d") + '">🌐 Abrir Edge Functions</a>' +
                        '<button type="button" data-ag="copiarTpl" data-arg="fn-ia-v2" style="' + agBtnEstilo("#1e293b") + '">📋 Copiar código do robô v4</button>'
                    );
                } else if (rP.ok || rP.status === 400) {
                    falhas++;
                    add(
                        "❌",
                        "4/6 Robô de atendimento online (agente-ia-v2)",
                        "O robô <code>agente-ia-v2</code> já existe no Supabase, mas está usando uma <b>versão antiga</b>.<br><b>Como resolver:</b> 1) Toque em <b>Copiar código do robô v4</b> → 2) Toque em <b>Abrir Edge Functions</b> → entre em <code>agente-ia-v2</code> → 3) Apague o código antigo, cole o novo e clique em <b>Deploy</b>.",
                        "erro",
                        botoesFn
                    );
                } else {
                    falhas++;
                    add(
                        "❌",
                        "4/6 Robô de atendimento online (agente-ia-v2)",
                        "O robô ainda não foi publicado no Supabase (HTTP " + rP.status + ").<br><b>Como resolver:</b> 1) Toque em <b>Copiar código do robô v4</b> → 2) Toque em <b>Abrir Edge Functions</b> → crie a função <code>agente-ia-v2</code> → 3) Cole o código, desligue <i>Enforce JWT</i> e clique em <b>Deploy</b>.",
                        "erro",
                        botoesFn
                    );
                }
            } catch (e) {
                falhas++;
                add(
                    "❌",
                    "4/6 Robô de atendimento online (agente-ia-v2)",
                    "O robô ainda não está publicado no Supabase (ou está bloqueado).<br><b>Como resolver:</b> copie o código v4 abaixo, abra <b>Edge Functions</b>, crie a função <code>agente-ia-v2</code>, cole o código, desligue <i>Enforce JWT</i> e clique em <b>Deploy</b>.",
                    "erro",
                    botoesFn
                );
            }

            /* 5/6 Chave secreta, Catálogo/Serviços e Agenda */
            if (ping) {
                const temChave = !!ping.temChave;
                const qtd = Number(ping.produtos || 0);
                const cs = ping.cfg || {};
                const temAg = !!ping.temAgenda;
                const ok5 = temChave && qtd > 0 && !!cs.ativo;
                if (!ok5) falhas++;

                let det5 =
                    "• Chave secreta (<code>IA_API_KEY</code>): " + (temChave ? "<b>✅ salva</b>" : "<b style='color:#b91c1c'>❌ FALTA SALVAR</b>") +
                    "<br>• Itens no chat (produtos + serviços): <b>" + qtd + "</b>" + (qtd ? " ✅" : " <b style='color:#b91c1c'>❌ nenhum enviado ainda</b>") +
                    "<br>• Horários / Agenda da loja: " + (temAg ? "<b>✅ enviados</b>" : "<span>ℹ️ reenvie no Passo 1 após rodar o SQL v4</span>") +
                    "<br>• Status do atendente: <b>" + (cs.ativo ? "✅ LIGADO" : "❌ PAUSADO") + "</b> (" + esc(cs.provedor || "?") + " / <code>" + esc(cs.modelo || "?") + "</code>)";

                let acoes5 = "";
                if (!temChave) {
                    det5 += "<br><br><b>Para salvar a chave:</b> toque em <b>Abrir Secrets</b> → em <b>Name</b> cole <code>IA_API_KEY</code> → em <b>Value</b> cole a chave da sua IA → clique em <b>Save</b>.";
                    acoes5 += botoesSecrets;
                }
                if (!qtd || !cs.ativo || !temAg) {
                    acoes5 += '<button type="button" data-ag="agAtivarESincronizarERetestar" style="' + agBtnEstilo("#15803d") + '">🔄 Ligar e enviar catálogo + agenda agora</button>';
                }

                add(ok5 ? "✅" : "⚠️", "5/6 Chave secreta, catálogo, agenda e ativação", det5, ok5 ? "ok" : "aviso", acoes5);
            } else {
                falhas++;
                add(
                    "⏭️",
                    "5/6 Chave secreta, catálogo, agenda e ativação",
                    "Aguardando você concluir o <b>Passo 4/6</b> acima. Assim que atualizar o robô, este passo será verificado automaticamente.",
                    "pulo",
                    botoesSecrets
                );
            }

            /* 6/6 Teste Real ao Vivo da IA */
            if (ping && ping.temChave) {
                try {
                    const rReal = await fetch(sb.endpoint, {
                        method: "POST",
                        headers: agHeaders(sb.anon),
                        body: JSON.stringify({ testeReal: true })
                    });
                    const jReal = await rReal.json().catch(function () { return {}; });
                    if (rReal.ok && jReal.ok) {
                        add(
                            "✅",
                            "6/6 Conversa ao vivo com a Inteligência Artificial",
                            "A IA (<code>" + esc(jReal.provedor + " / " + jReal.modelo) + "</code>) respondeu ao vivo:<br><i>“" + esc(String(jReal.resposta || "").slice(0, 180)) + "”</i>",
                            "ok"
                        );
                    } else {
                        falhas++;
                        const errBruto = String(jReal.erro || jReal.texto || ("HTTP " + rReal.status));
                        let dica6 = "O servidor conectou, mas a IA retornou um erro:";
                        let acoes6 = botoesSecrets;
                        if (/503|high demand|overloaded|429|quota/i.test(errBruto)) {
                            dica6 = "O modelo <code>" + esc(jReal.modelo || "?") + "</code> está sobrecarregado ou sem cota no momento. Recomendamos trocar para <code>gemini-3.5-flash-lite</code>:";
                            acoes6 = '<button type="button" data-ag="agModeloRecEnviar" style="' + agBtnEstilo("#15803d") + '">⚡ Trocar para gemini-3.5-flash-lite e enviar</button>' + botoesSecrets;
                        } else if (/401|403|api key|invalid|unauth/i.test(errBruto)) {
                            dica6 = "A chave salva em <code>IA_API_KEY</code> foi recusada pela IA. Confira se você colou a chave certa (sem espaços) em <b>Secrets</b>:";
                        } else if (/404|not found/i.test(errBruto)) {
                            dica6 = "O nome do modelo (<code>" + esc(jReal.modelo || "?") + "</code>) não existe neste provedor:";
                            acoes6 = '<button type="button" data-ag="agModeloRecEnviar" style="' + agBtnEstilo("#15803d") + '">⚡ Usar gemini-3.5-flash-lite e enviar</button>' + botoesSecrets;
                        }
                        add(
                            "❌",
                            "6/6 Conversa ao vivo com a Inteligência Artificial",
                            dica6 + '<div style="margin-top:6px;padding:6px 8px;background:#fff;border-radius:6px;font-family:monospace;font-size:11px;color:#991b1b">' + esc(errBruto) + '</div>',
                            "erro",
                            acoes6
                        );
                    }
                } catch (e) {
                    falhas++;
                    add("❌", "6/6 Conversa ao vivo com a Inteligência Artificial", "Erro ao testar resposta da IA: " + esc(e.message), "erro");
                }
            } else {
                falhas++;
                add(
                    "⏭️",
                    "6/6 Conversa ao vivo com a Inteligência Artificial",
                    "Aguardando os passos 4/6 e 5/6 ficarem verdes para fazer uma pergunta real de teste para a IA.",
                    "pulo"
                );
            }

            /* Rodapé de ação final */
            if (falhas === 0) {
                linhas.push(
                    '<div style="padding:14px;border-radius:10px;background:#15803d;color:#fff;text-align:center">' +
                        '<div style="font-weight:700;font-size:14px;margin-bottom:8px">🎉 Tudo 100% funcionando (v4)! Chat pronto para produtos e serviços.</div>' +
                        '<button type="button" data-ag="exportarHTMLCompleto" style="' + agBtnEstilo("#ffffff", "#166534") + 'padding:9px 16px">🚀 Baixar catalogo.html pronto agora</button>' +
                    '</div>'
                );
                box.innerHTML = linhas.join("");
                mostrarAlerta("🎉 Todos os 6 passos passaram (v4)! Seu chat está pronto.", "sucesso");
            } else {
                linhas.push(
                    '<div style="padding:10px;border-radius:8px;background:#fff;border:1px solid #bfdbfe;text-align:center">' +
                        '<button type="button" data-ag="agTestarSupabase" style="' + agBtnEstilo("#1d4ed8") + 'padding:9px 16px">🔄 Já fiz o ajuste — Testar novamente</button>' +
                    '</div>'
                );
                box.innerHTML = linhas.join("");
                mostrarAlerta("Faltam " + falhas + " ajuste(s). Siga os botões dentro dos quadros vermelhos/amarelos.", "erro");
            }
        } finally {
            if (btn) { btn.disabled = false; btn.textContent = "🩺 Testar tudo e ver o que falta (6 passos)"; }
        }
    }

    async function agGerarConfigPublica() {
        const c = catalogoAtual.config || {}, sb = await agSb();
        if (!sb.url || !sb.anon) return mostrarAlerta("Preencha a URL e a chave pública em Configurações (Supabase).", "erro");
        const txt = "<scr" + "ipt>\n  window.ERP_IA_CONFIG = {\n    sbUrl: \"" + sb.url + "\",\n    sbAnon: \"" + sb.anon + "\",\n    iaEndpoint: \"" + sb.endpoint + "\",\n    whatsapp: \"" + (c.whatsapp || "") + "\",\n    nomeLoja: \"" + String(c.nomeLoja || "").replace(/"/g, "'") + "\"\n  };\n</scr" + "ipt>\n<scr" + "ipt src=\"chat.js\" defer></scr" + "ipt>";
        if (gid("ag2-config-publica")) gid("ag2-config-publica").value = txt;
    }
    function copiarTexto(id) {
        const el = gid(id);
        if (!el) return mostrarAlerta("Campo não encontrado.", "erro");
        copiarTextoSeguro(el.value, "Copiado!");
    }
    function obterTplAtualizado(id) {
        if (id === "fn-ia-v2") return FN_IA_V2_NOVO;
        if (id === "chatjs-v2") return CHAT_JS_V2_NOVO;
        if (id === "sql-backup") return SQL_BACKUP_NOVO;
        const el = gid(id);
        return el ? el.textContent.trim() : "";
    }
    function copiarTpl(id) {
        copiarTextoSeguro(obterTplAtualizado(id), "Copiado!");
    }
    function baixarTpl(id, nome) {
        baixar(nome, obterTplAtualizado(id) + "\n");
        mostrarAlerta(nome + " baixado!", "sucesso");
    }

    /* Preenche a tela do assistente com o que está salvo (registro 10 + config da loja) */
    async function agPreencherTela() {
        if (!gid("ag2-modelo")) return;
        await agCarregarHub();
        const c = Object.assign({}, AG2_PADRAO, (await regLer(10)) || {});
        const loja = catalogoAtual.config || {};
        const sb0 = await agSb();
        if (gid("ag2-resumo-sb")) gid("ag2-resumo-sb").textContent = sb0.url ? sb0.url + " • chave pública " + (sb0.anon ? "OK" : "FALTA") : "ainda não preenchido (coloque URL e chave pública logo acima e salve)";
        if (gid("ag2-resumo-fn")) gid("ag2-resumo-fn").textContent = sb0.endpoint || "—";
        gid("ag2-modelo").value = c.modelo;
        gid("ag2-prompt").value = c.prompt;
        gid("ag2-ativo").checked = !!c.ativo;
        if (gid("ag2-loja-horario")) gid("ag2-loja-horario").value = loja.horario || "";
        if (gid("ag2-loja-agenda")) gid("ag2-loja-agenda").value = loja.agenda || CONFIG_PADRAO.agenda;
        if (gid("ag2-loja-antec")) gid("ag2-loja-antec").value = loja.agendaAntec || CONFIG_PADRAO.agendaAntec;
        if (gid("ag2-loja-dias")) gid("ag2-loja-dias").value = loja.agendaDias || CONFIG_PADRAO.agendaDias;
        if (gid("ag2-token-info")) {
            gid("ag2-token-info").textContent = c.token && c.token.length >= 12 && c.token !== "TROQUE-ESTE-CODIGO-AGORA" && c.token !== "TROQUE-ESTE-CODIGO-SECRETO"
                ? "termina em ••••" + c.token.slice(-4) + "."
                : "será criado ao baixar ou copiar o SQL.";
        }
        agPreencherConexoes(c.conexaoId);
        agEscolherConexao(true);
    }

    /* Botões do assistente: UM listener no cartão (sem onclick inline, sem objeto global) */
    const AG_ACOES = {
        agCopiarSql: function () { return agCopiarSql(); },
        agBaixarSql: function () { return agBaixarSql(); },
        agNovoToken: function () { return agNovoToken(); },
        agCopiarNomeSecret: function () { return agCopiarNomeSecret(); },
        agCopiarSomenteChave: function () { return agCopiarSomenteChave(); },
        agCopiarComandoChave: function () { return agCopiarComandoChave(); },
        agSincronizarCatalogo: function () { return agSincronizarCatalogo(); },
        agTestarSupabase: function () { return agTestarSupabase(); },
        agIrParaCredenciaisSb: function () { return agIrParaCredenciaisSb(); },
        agAtivarESincronizarERetestar: function () { return agAtivarESincronizarERetestar(); },
        agModeloRec: function () { return agAplicarModeloRecomendado(false); },
        agModeloRecEnviar: function () { return agAplicarModeloRecomendado(true); },
        agGerarConfigPublica: function () { return agGerarConfigPublica(); },
        copiarTpl: function (a) { return copiarTpl(a); },
        baixarTpl: function (a, b) { return baixarTpl(a, b); },
        copiarTexto: function (a) { return copiarTexto(a); },
        exportarHTMLCompleto: function () {
            if (typeof window.exportarHTMLCompleto === "function") return window.exportarHTMLCompleto();
            mostrarAlerta("O módulo Gerador de catálogo ainda não está carregado.", "erro");
        }
    };
    function agLigarEventos() {
        const card = gid("card-ag2");
        if (!card) return;
        card.addEventListener("click", function (ev) {
            const el = ev.target.closest ? ev.target.closest("[data-ag]") : null;
            if (!el || !card.contains(el)) return;
            const f = AG_ACOES[el.getAttribute("data-ag")];
            if (!f) return;
            Promise.resolve().then(function () { return f(el.getAttribute("data-arg"), el.getAttribute("data-arg2")); })
                .catch(function (e) { console.error(e); mostrarAlerta("Erro: " + (e && e.message ? e.message : e), "erro"); });
        });
        const sel = gid("ag2-conexao");
        if (sel) sel.onchange = function () { agEscolherConexao(); };
    }

    /* Cartão visual (3 passos + diagnóstico) */
    function agCartaoHtml() {
        const CAMPO = "w-full border rounded p-2 text-sm";
        const LBL = "block text-xs font-bold text-gray-700 mb-1";
        const NUM = 'style="width:24px;height:24px;border-radius:999px;color:#fff;font-size:12px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;background:';
        return '<div id="card-ag2" class="bg-white rounded shadow p-4 space-y-4 border-l-4 border-amber-500">' +
            '<div><h3 class="font-extrabold text-gray-800">🤖 Atendente Virtual do Catálogo e Serviços (v4)</h3>' +
            '<p class="text-xs text-gray-600 mt-0.5">Enxerga <b>produtos, personalizáveis, serviços, opções, descrições completas e agenda</b>. Siga os 3 passos na ordem (use antes a URL e a chave pública do Supabase no cartão acima):</p></div>' +

            '<div style="padding:14px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px" class="space-y-3">' +
                '<div class="flex items-center gap-2"><span ' + NUM + '#ea1d2c">1</span><b class="text-sm text-gray-800">Configure o atendente e envie o catálogo</b></div>' +
                '<div class="grid sm:grid-cols-2 gap-3">' +
                    '<div><label class="' + LBL + '">Qual inteligência artificial vai responder os clientes?</label><select id="ag2-conexao" class="' + CAMPO + '"></select></div>' +
                    '<div><label class="' + LBL + '">Modelo de IA <button type="button" data-ag="agModeloRec" style="margin-left:4px;font-size:11px;text-decoration:underline;color:#1d4ed8;font-weight:700;background:none;border:0;cursor:pointer">(usar recomendado)</button></label><input type="text" id="ag2-modelo" class="' + CAMPO + '" autocomplete="off" autocapitalize="off"></div>' +
                    '<p id="ag2-dica" class="sm:col-span-2 text-xs text-gray-600"></p>' +
                    '<div class="sm:col-span-2"><label class="' + LBL + '">Como o atendente deve conversar (regras gerais, garantias, produtos usados, entregas):</label><textarea id="ag2-prompt" rows="3" class="' + CAMPO + '" placeholder="Ex.: Você é o atendente da loja. Na limpeza de ar-condicionado usamos bactericida biodegradável e fazemos no local..."></textarea></div>' +
                    '<label class="flex items-center gap-2 text-sm font-bold text-gray-800 sm:col-span-2 cursor-pointer" style="padding:10px;background:#f0fdf4;border:1px solid #86efac;border-radius:8px"><input type="checkbox" id="ag2-ativo"> Ligar atendente virtual no meu catálogo</label>' +
                '</div>' +
                '<details style="padding:10px;background:#ffffff;border:1px solid #e5e7eb;border-radius:8px" class="text-xs">' +
                    '<summary class="cursor-pointer font-bold text-gray-700">📅 Horários e agenda de serviços para o chat (clique para editar)</summary>' +
                    '<div class="mt-2 grid sm:grid-cols-2 gap-2">' +
                        '<div class="sm:col-span-2"><label class="' + LBL + '">Horário geral de atendimento</label><input type="text" id="ag2-loja-horario" placeholder="Ex.: Seg a Sex 08h às 18h • Sáb 08h às 12h" class="w-full border rounded p-2 text-xs"></div>' +
                        '<div class="sm:col-span-2"><label class="' + LBL + '">Agenda para agendamento de serviços</label><textarea id="ag2-loja-agenda" rows="2" placeholder="Seg-Sex: 08:00-12:00, 14:00-18:00&#10;Sáb: 08:00-12:00" class="w-full border rounded p-2 text-xs"></textarea></div>' +
                        '<div><label class="' + LBL + '">Antecedência mínima (horas)</label><input type="number" id="ag2-loja-antec" min="0" class="w-full border rounded p-2 text-xs"></div>' +
                        '<div><label class="' + LBL + '">Agendar até quantos dias à frente</label><input type="number" id="ag2-loja-dias" min="1" class="w-full border rounded p-2 text-xs"></div>' +
                    '</div>' +
                '</details>' +
                '<div class="pt-1 flex flex-wrap items-center gap-2">' +
                    '<button type="button" data-ag="agSincronizarCatalogo" style="' + agBtnEstilo("#15803d") + 'padding:10px 16px;font-size:13px">💾 Salvar e enviar catálogo + agenda para o chat</button>' +
                    '<span id="ag2-salvo" class="text-xs font-bold text-green-700"></span>' +
                '</div>' +
                '<div id="ag2-sync-info"></div>' +
            '</div>' +

            '<div style="padding:14px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px" class="space-y-3">' +
                '<div class="flex items-center gap-2"><span ' + NUM + '#1d4ed8">2</span><b class="text-sm text-gray-800">Verificar se está tudo pronto (Teste ponta a ponta)</b></div>' +
                '<p class="text-xs text-gray-600">Toque no botão azul. O sistema confere tudo no Supabase e, no que estiver vermelho ou amarelo, já entrega os botões para resolver.</p>' +
                '<div style="padding:10px;background:#ffffff;border:1px solid #e5e7eb;border-radius:8px" class="text-xs space-y-1">' +
                    '<p><b>Supabase:</b> <span id="ag2-resumo-sb">—</span></p>' +
                    '<p><b>Endereço do robô:</b> <span id="ag2-resumo-fn">—</span></p>' +
                    '<p><b>Código de acesso (token):</b> <span id="ag2-token-info">—</span> <button type="button" data-ag="agNovoToken" style="margin-left:6px;font-size:11px;text-decoration:underline;color:#1d4ed8;font-weight:700;background:none;border:0;cursor:pointer">gerar novo</button></p>' +
                '</div>' +
                '<button id="btn-ag2-diag-auto" type="button" data-ag="agTestarSupabase" style="' + agBtnEstilo("#1d4ed8") + 'padding:10px 16px;font-size:13px">🩺 Testar tudo e ver o que falta (6 passos)</button>' +
                '<div id="ag2-diag-box" class="hidden space-y-2 text-xs leading-relaxed"></div>' +
            '</div>' +

            '<div style="padding:14px;background:#f0fdf4;border:1px solid #86efac;border-radius:10px" class="space-y-2">' +
                '<div class="flex items-center gap-2"><span ' + NUM + '#15803d">3</span><b class="text-sm text-gray-800">Baixar o catálogo pronto com o chat</b></div>' +
                '<p class="text-xs text-gray-700">Quando os <b>6 testes do Passo 2 estiverem verdes</b>, baixe o <code>catalogo.html</code> para publicar (ex.: GitHub Pages).</p>' +
                '<button type="button" data-ag="exportarHTMLCompleto" style="' + agBtnEstilo("#15803d") + 'padding:10px 16px;font-size:13px">🚀 Gerar catálogo com chat (catalogo.html)</button>' +
            '</div>' +

            '<details style="padding:12px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px" class="text-xs">' +
                '<summary class="cursor-pointer font-bold text-gray-600">⚙️ Opções avançadas / Site externo (opcional — só para técnicos)</summary>' +
                '<div class="mt-3 space-y-3 pt-2 border-t">' +
                    '<div><b class="block text-gray-700 mb-2">Arquivos manuais do Supabase (v4)</b>' +
                    '<div style="display:flex;flex-wrap:wrap;gap:8px">' +
                        '<button type="button" data-ag="agCopiarSql" style="' + agBtnEstilo("#1e293b") + '">📋 Copiar SQL v4</button>' +
                        '<button type="button" data-ag="agBaixarSql" style="' + agBtnEstilo("#d97706") + '">📥 Baixar SQL v4</button>' +
                        '<button type="button" data-ag="copiarTpl" data-arg="fn-ia-v2" style="' + agBtnEstilo("#1e293b") + '">📋 Copiar robô v4 (Edge Function)</button>' +
                        '<button type="button" data-ag="baixarTpl" data-arg="fn-ia-v2" data-arg2="agente-ia-v2-index.ts" style="' + agBtnEstilo("#d97706") + '">📥 Baixar robô v4 (.ts)</button>' +
                        '<button type="button" data-ag="agCopiarSomenteChave" style="' + agBtnEstilo("#334155") + '">🔑 Copiar chave da IA</button>' +
                        '<button type="button" data-ag="agCopiarNomeSecret" style="' + agBtnEstilo("#475569") + '">🏷️ Copiar nome do Secret</button>' +
                        '<button type="button" data-ag="agCopiarComandoChave" style="' + agBtnEstilo("#475569") + '">💻 Copiar comandos (terminal)</button>' +
                    '</div></div>' +
                    '<div class="pt-2 border-t"><b class="block text-gray-700 mb-1">Usar o chat em outro site (fora do catalogo.html)</b>' +
                    '<p class="text-[11px] text-gray-500 mb-2">Só se você tiver um site próprio separado e quiser colar o widget nele.</p>' +
                    '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px">' +
                        '<button type="button" data-ag="agGerarConfigPublica" style="' + agBtnEstilo("#1e293b") + '">🧩 Gerar código do site</button>' +
                        '<button type="button" data-ag="baixarTpl" data-arg="chatjs-v2" data-arg2="chat.js" style="' + agBtnEstilo("#d97706") + '">📥 Baixar chat.js v4</button>' +
                        '<button type="button" data-ag="copiarTexto" data-arg="ag2-config-publica" style="' + agBtnEstilo("#475569") + '">📋 Copiar código</button>' +
                    '</div>' +
                    '<textarea id="ag2-config-publica" rows="6" readonly class="w-full border rounded p-2 text-xs font-mono bg-white"></textarea></div>' +
                '</div>' +
            '</details>' +
        '</div>';
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: RENDERIZAÇÃO DA TELA (ERP_MODULOS)  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    window.ERP_MODULOS.configs = {
        desenhar: function (root) {
            root.innerHTML =
                '<h2 class="text-lg font-bold text-gray-700 mb-3">🗄️ Sistema: backup, Supabase e segurança</h2>' +
                '<div class="space-y-4">' +
                    /* Cartão 1: Backup, Sincronização e Exemplo Unificado */
                    '<div class="bg-white rounded shadow p-4 border-l-4 border-blue-600">' +
                        '<h3 class="font-bold text-gray-800 mb-2">💾 Backup, Sincronização e Dados de Exemplo</h3>' +
                        '<div class="flex flex-wrap gap-2">' +
                            '<button id="btn-cfg-bkp" type="button" class="bg-blue-600 text-white font-bold rounded px-3 py-2 text-sm">💾 Backup completo</button>' +
                            '<label class="bg-teal-700 text-white font-bold rounded px-3 py-2 text-sm cursor-pointer">🔄 Sincronizar (mesclar)<input id="inp-cfg-sync" type="file" accept=".json" class="hidden"></label>' +
                            '<button id="btn-pei-bkp" type="button" class="bg-indigo-700 text-white font-bold rounded px-3 py-2 text-sm">🔐 Backup cifrado do PEI</button>' +
                            '<label class="bg-indigo-700 text-white font-bold rounded px-3 py-2 text-sm cursor-pointer">📂 Restaurar backup do PEI<input id="inp-pei-rest" type="file" accept=".cbk" class="hidden"></label>' +
                            '<button id="btn-cfg-apagar" type="button" class="bg-red-900 text-white font-bold rounded px-3 py-2 text-sm">🗑️ Apagar banco</button>' +
                        '</div>' +
                        '<p class="text-xs text-gray-500 mt-2">O <b>Backup completo</b> (arquivo .json legível) <b>não leva</b> os dados dos alunos. Para o PEI use o <b>Backup cifrado</b>: o arquivo .cbk é protegido pela <b>Senha do backup</b> (mín. 8), digitada no cartão ☁️ Backup, mais abaixo. Sem ela o arquivo não abre.</p>' +
                    '</div>' +

                    /* Cartão 2: Configurações Gerais e Supabase */
                    '<div class="bg-white rounded shadow p-4">' +
                        '<h3 class="font-bold text-gray-800 mb-3">⚙️ Gerais e Integração Supabase</h3>' +
                        '<div class="grid sm:grid-cols-2 gap-3 pt-3 border-t">' +
                            '<div><label class="block text-xs font-bold mb-1">URL Supabase (https://...)</label><input id="cfg-sbUrl" type="text" placeholder="https://xxxx.supabase.co" class="w-full border rounded p-2 text-sm"></div>' +
                            '<div><label class="block text-xs font-bold mb-1">Chave Pública (anon / publishable)</label><input id="cfg-sbAnon" type="text" class="w-full border rounded p-2 text-sm"></div>' +
                            '<p class="sm:col-span-2 text-xs text-gray-500 -mt-2">🔗 <a href="https://supabase.com/dashboard/projects" target="_blank" rel="noopener noreferrer" class="underline text-blue-600">Abrir painel Supabase</a> (crie/abra um projeto, vá em <b>Project Settings → Data API</b> para a URL e em <b>API Keys</b> para a chave <b>anon/publishable</b> — nunca a <b>service_role</b>).</p>' +
                        '</div>' +
                        '<button id="btn-cfg-salvar" type="button" class="mt-4 bg-adminRed text-white font-bold px-5 py-2 rounded shadow text-sm">💾 Salvar configurações</button>' +
                    '</div>' +

                    /* Cartão 3: Atendente Virtual / Assistente Supabase v4 */
                    '<details class="bg-white rounded shadow p-4"><summary class="font-bold text-gray-800 cursor-pointer">🧩 Avançado: Assistente Supabase v4 (atendente virtual, modelo da loja)</summary><p class="text-xs text-gray-500 my-2">Gera o SQL e a função de borda do atendente do catálogo do ERP. Ainda não é usado pelas telas do PEI.</p>' + agCartaoHtml() + '</details>' +

                    /* Cartão 5: Backup na Nuvem (CBK1) */
                    '<div class="bg-white rounded shadow p-4">' +
                        '<h3 class="font-bold text-gray-800 mb-1">☁️ Backup Criptografado na Nuvem (Supabase)</h3>' +
                        '<p class="text-xs text-gray-500 mb-3">Compactado (gzip) e criptografado (AES-GCM 256 / CBK1) no aparelho antes do envio.</p>' +
                        '<div class="grid sm:grid-cols-3 gap-3">' +
                            '<input id="nv-email" type="email" placeholder="E-mail Supabase" autocomplete="off" class="border rounded p-2 text-sm">' +
                            '<input id="nv-senha" type="password" placeholder="Senha Supabase" autocomplete="off" class="border rounded p-2 text-sm">' +
                            '<input id="nv-bkp" type="password" placeholder="Senha do backup (mín. 8)" autocomplete="off" class="border rounded p-2 text-sm">' +
                        '</div>' +
                        '<div class="flex flex-wrap gap-2 mt-3">' +
                            '<button id="btn-nv-env" type="button" class="bg-adminDark text-white font-bold rounded px-3 py-2 text-sm">☁️ Enviar backup</button>' +
                            '<button id="btn-nv-lis" type="button" class="bg-adminDark text-white font-bold rounded px-3 py-2 text-sm">📋 Ver backups</button>' +
                            '<button id="btn-nv-sql" type="button" class="bg-amber-500 text-white font-bold rounded px-3 py-2 text-sm">📥 Baixar SQL</button>' +
                        '</div>' +
                        '<div id="nv-lista" class="mt-3 space-y-2"></div>' +
                    '</div>' +
                '</div>';

            /* Preenche valores atuais com segurança */
            const c = catalogoAtual.config;
            gid("cfg-sbUrl").value = c.sbUrl || "";
            gid("cfg-sbAnon").value = c.sbAnon || "";

            /* Vincula eventos */
            gid("btn-cfg-bkp").onclick = exportarBackup;
            gid("inp-cfg-sync").onchange = mesclarBackupArquivo;
            gid("btn-pei-bkp").onclick = bkpPeiExportar;
            gid("inp-pei-rest").onchange = bkpPeiRestaurar;
            gid("btn-cfg-apagar").onclick = apagarBancoLocal;
            gid("btn-cfg-salvar").onclick = salvarConfigsGerais;
            gid("btn-nv-env").onclick = nuvemEnviar;
            gid("btn-nv-lis").onclick = nuvemListar;
            gid("btn-nv-sql").onclick = function () { baixar("supabase_backup.sql", SQL_BACKUP + "\n"); mostrarAlerta("SQL baixado!", "sucesso"); };

            /* Assistente Supabase v4: liga os botões e preenche os campos salvos */
            agLigarEventos();
            agPreencherTela().catch(function (e) { console.error(e); });
        }
    };
})();

