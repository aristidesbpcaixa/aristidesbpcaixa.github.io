/* =====================================================================
   aristidesbp_caixa — mod_03_agente.js (MÓDULO PRO)
   Parte 1: Agente de IA. Parte 2 (no fim do arquivo): Supabase, backup na nuvem e atendente do catálogo.
   Módulo: Hub Multi-IA, Chat Flutuante, Fontes e Skills unificadas (banco)
   + Ranking de modelos por capacidade (contexto longo, código, imagem, vídeo, áudio) usado na troca automática
   Registro no roteador: window.ERP_MODULOS.agente
   Padrão: Plug & Play (IIFE) + Zero Trust (erp_abp)
   ===================================================================== */
(function () {
    "use strict";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: CONSTANTES, PROVEDORES E ESTADO       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* Define os provedores padrão com modelo e endpoint base */
    const PROVEDORES_PADRAO = {
        gemini: { modelo: "gemini-flash-latest", url: "https://generativelanguage.googleapis.com/v1beta/models" },
        openai: { modelo: "gpt-5.4-mini", url: "https://api.openai.com/v1/chat/completions" },
        claude: { modelo: "claude-sonnet-5-6", url: "https://api.anthropic.com/v1/messages" },
        grok: { modelo: "grok-4.7", url: "https://api.x.ai/v1/chat/completions" },
        groq: { modelo: "llama-3.3-70b-versatile", url: "https://api.groq.com/openai/v1/chat/completions" },
        openrouter: { modelo: "openrouter/auto", url: "https://openrouter.ai/api/v1/chat/completions" },
        cerebras: { modelo: "llama3.1-8b", url: "https://api.cerebras.ai/v1/chat/completions" },
        sambanova: { modelo: "Meta-Llama-3.3-70B-Instruct", url: "https://api.sambanova.ai/v1/chat/completions" },
        mistral: { modelo: "mistral-small-latest", url: "https://api.mistral.ai/v1/chat/completions" },
        deepseek: { modelo: "deepseek-chat", url: "https://api.deepseek.com/chat/completions" },
        ollama: { modelo: "llama3.2", url: "http://localhost:11434/v1/chat/completions" },
        lmstudio: { modelo: "", url: "http://localhost:1234/v1/chat/completions" },
        custom_openai: { modelo: "", url: "" }
    };

    /* Links oficiais para obtenção de chave de API por provedor */
    const PROVEDORES_LINKS = {
        gemini: "https://aistudio.google.com/app/apikey",
        openai: "https://platform.openai.com/api-keys",
        claude: "https://console.anthropic.com/settings/keys",
        grok: "https://console.x.ai/",
        groq: "https://console.groq.com/keys",
        openrouter: "https://openrouter.ai/keys",
        cerebras: "https://cloud.cerebras.ai/",
        sambanova: "https://cloud.sambanova.ai/apis",
        mistral: "https://console.mistral.ai/api-keys/",
        deepseek: "https://platform.deepseek.com/api_keys",
        ollama: "https://ollama.com/download",
        lmstudio: "https://lmstudio.ai/",
        custom_openai: ""
    };

    /* Parâmetros de controle de anexos, fontes em partes, fallback e continuação */
    const IA_MAX_TENTATIVAS = 12;
    const IA_MAX_ANEXOS = 6;
    const IA_MAX_BYTES = 10 * 1024 * 1024;
    const IA_ANEXO_INLINE = 600000;   /* anexo de texto entra INTEIRO até este tamanho (como colar na mensagem) */
    const IA_TOTAL_MAX = 600000;      /* orçamento do modo "Total" das Fontes */
    const IA_TRECHO_ALVO = 3200;
    const IA_MAX_CONT = 3;
    const IA_EXT_TEXTO = /\.(txt|md|csv|json|xml|html?|css|js|ts|sql|log|py|php|java|yml|yaml|svg)$/i;
    const IA_EXT_AUDIO = /\.(mp3|wav|ogg|oga|opus|m4a|aac|flac|aiff?|webm)$/i;
    const IA_REC_MAX_S = 300;         /* gravação de áudio: máximo 5 min (WAV 16 kHz mono ≈ 9,6 MB) */
    const IA_REC_TAXA = 16000;        /* taxa de amostragem do WAV gravado */
    const IA_OPTS_KEY = "erp_abp_ia_opts_v1";
    const IA_FONTE_MAX_BYTES = 5 * 1024 * 1024;
    const IA_FONTE_MAX_LOTE = 100;
    const IA_FONTE_BINARIOS = /\.(pdf|zip|rar|7z|gz|png|jpe?g|gif|webp|bmp|ico|mp3|wav|mp4|mov|avi|docx?|xlsx?|pptx?|exe|apk)$/i;
    const IA_COD_EXT = { javascript: "js", js: "js", jsx: "js", typescript: "ts", ts: "ts", python: "py", py: "py", html: "html", css: "css", json: "json", sql: "sql", bash: "sh", sh: "sh", shell: "sh", markdown: "md", md: "md", xml: "xml", yaml: "yml", yml: "yml", php: "php", java: "java", csv: "csv", svg: "svg" };

    /* Stopwords simples para ranking de trechos de fontes */
    const IA_STOP = new Set("que para com uma uns umas das dos nas nos como qual quais quando onde mais menos sobre isso esse essa este esta seu sua meu minha voce voces sistema codigo arquivo arquivos fonte fontes favor pode posso quero saber tem ter foi ser sao por pelo pela ate mas tambem fazer faz faca aqui ali tudo todo toda todos todas qualquer algum alguma ele ela eles elas fala diga diz nao sim ainda muito pouco outro outra entre sem sob dentro".split(" "));

    /* Estado em memória do módulo */
    let iaHubState = { ativaId: "", conexoes: [] };
    let iaHubPromessa = null;
    let iaHubCarregado = false;
    let iaHistoricoChat = [];
    let iaAnexosPend = [];
    let iaExtratores = [];
    let iaEnviando = false;
    let iaAbortCtrl = null;
    let iaVoz = { idx: -1, token: 0, pausada: false };
    let iaRec = null;                 /* gravação de áudio em andamento */
    let iaOpts = { sistema: true, fontes: true, fontesModo: "auto", autoTroca: true, vozAuto: false, vozVel: "1" };

    /* Estado das Fontes / Editor integrado (store "contexto" no banco erp_abp) */
    let iaFontesCache = [];
    let iaFonteEditId = null;
    /* Fontes marcadas (seleção temporária) para baixar .md, ativar/desativar ou apagar em massa */
    let iaFontesSel = new Set();
    /* Fontes criadas a partir de anexos desta conversa: entram na busca mesmo desativadas */
    let iaFontesSessao = new Set();
    /* Buscar/substituir por blocos no editor de Fontes e Skills: histórico (máx. 30) para o botão Desfazer */
    let iaEdtHistorico = [];
    let iaEdtTimer = null;

    /* Persistência da conversa atual e das mídias das conversas salvas (banco local próprio: erp_abp_agente_chat) */
    const IA_CONV_DB = "erp_abp_agente_chat";
    let iaConvDb = null;
    let iaConvDbPromessa = null;
    let iaConvPronto = false;          /* só grava depois de ler o que já estava guardado (evita apagar por engano) */
    let iaConvRestPromessa = null;
    let iaConvTimer = null;
    let iaConvFila = Promise.resolve();
    let iaConvMidias = new Set();      /* mídias "a:" já gravadas da conversa atual */
    let iaConvIds = new Set();         /* ids das Fontes que têm conversa guardada com mídias */
    let iaConvAvisou = false;
    let iaConvJaAvisou = false;        /* o aviso de conversa restaurada aparece só uma vez por carregamento */

    /* Estado de edição inline de mensagens da conversa */
    let iaEditandoIdx = -1;
    let iaEditTexto = "";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: UTILITÁRIOS, PREFERÊNCIAS E REGISTRO 11 */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* Valida URL HTTPS ou localhost/127.0.0.1 */
    function iaUrlOk(u) {
        return /^https:\/\//i.test(u) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(u);
    }

    /* A CSP da página só deixa falar com os endereços da lista: avisa antes, em vez de falhar no envio */
    function iaUrlLiberada(u) {
        const meta = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
        const regra = /connect-src ([^;]*)/.exec(meta ? meta.content : "");
        let alvo;
        try { alvo = new URL(u); } catch (e) { return false; }
        if (!regra || alvo.origin === location.origin) return true;
        return regra[1].split(/\s+/).some(function (o) {
            const m = /^(https?:)\/\/(\*\.)?([^:/]+)(:\*)?$/.exec(o);
            return !!m && m[1] === alvo.protocol && (m[2] ? alvo.hostname.endsWith("." + m[3]) : alvo.hostname === m[3]) && (!!m[4] || !alvo.port);
        });
    }

    /* Classifica o tipo de modelo para priorizar modelos de texto no fallback */
    function iaCategoriaModelo(id) {
        const s = String(id || "").toLowerCase();
        if (/veo|sora|video|kling|runway/.test(s)) return "video";
        if (/lyria|music|suno|udio/.test(s)) return "musica";
        if (/imagen|dall-e|dalle|gpt-image|image-generation|-image|flux|sdxl/.test(s)) return "imagem";
        if (/tts|speech|whisper|transcribe|audio/.test(s)) return "audio";
        if (/embed|rerank/.test(s)) return "embedding";
        if (/guard|moderation/.test(s)) return "moderacao";
        return "texto";
    }

    function iaRotuloCategoria(cat) {
        return { texto: "Texto/Chat", imagem: "Imagem", audio: "Áudio/Voz", video: "Vídeo", musica: "Música", embedding: "Embeddings", moderacao: "Moderação", outros: "Outros" }[cat] || cat;
    }

    function iaTipoDe(c) { return (c && (c.tipo || iaCategoriaModelo(c.modelo))) || "texto"; }
    function iaBloqueada(c) { return !!(c && c.bloqueadoAte && c.bloqueadoAte > Date.now()); }
    function iaStatus(t) { const el = gid("ia-chat-status"); if (el) el.textContent = t; }

    /* Carrega preferências persistidas no localStorage */
    function iaCarregarOpts() {
        try {
            const raw = localStorage.getItem(IA_OPTS_KEY);
            if (raw) iaOpts = Object.assign({}, iaOpts, JSON.parse(raw));
        } catch (e) { /* ignora erro de storage */ }
    }

    /* Salva preferências no localStorage */
    function iaSalvarOpts() {
        try {
            localStorage.setItem(IA_OPTS_KEY, JSON.stringify(iaOpts));
        } catch (e) { /* ignora erro de storage */ }
    }

    /* Alterna o botão único Enviar/Parar conforme o estado de envio */
    function iaAtualizarControlesBarra() {
        const b = gid("ia-chat-enviar");
        if (!b) return;
        if (iaEnviando) {
            b.textContent = "⏹";
            b.title = "Parar";
            b.classList.add("parando");
        } else {
            b.textContent = "➤";
            b.title = "Enviar";
            b.classList.remove("parando");
        }
    }

    /* Converte skills antigas (registro 11) em Fontes "instrução fixa"; ignora o pacote padrão (pack_*) */
    async function iaMigrarSkillsLegado(lista) {
        const atuais = await iaCarregarFontes();
        const vistos = {};
        atuais.forEach(function (x) { vistos[String(x.titulo || "") + "|" + String(x.conteudo || "").length] = 1; });
        for (let i = 0; i < lista.length; i++) {
            const k = lista[i];
            if (!k || /^pack_/.test(String(k.id || "")) || !String(k.conteudo || "").trim()) continue;
            const titulo = ("[Skill] " + String(k.nome || "Sem nome")).slice(0, 80);
            const chave = titulo + "|" + String(k.conteudo).length;
            if (vistos[chave]) continue;
            await iaGravarFonteRegistro({ titulo: titulo, conteudo: String(k.conteudo), imagens: [], ativo: k.ativa !== false, instrucao: true, atualizadoEm: Date.now() });
            vistos[chave] = 1;
        }
        await iaCarregarFontes();
    }

    /* Carrega as conexões de IA do registro 11 em erp_abp */
    async function iaCarregarHubInterno() {
        iaCarregarOpts();
        if (!SESSAO.chave || !db) return;
        const salvo = (await regLer(11)) || {};
        const skillsLegado = Array.isArray(salvo.skills) ? salvo.skills : [];
        iaHubState = {
            ativaId: salvo.ativaId || "",
            conexoes: Array.isArray(salvo.conexoes) ? salvo.conexoes : []
        };
        if (!iaHubState.ativaId && iaHubState.conexoes.length) {
            const t = iaHubState.conexoes.find(function (c) { return iaTipoDe(c) === "texto"; });
            iaHubState.ativaId = (t || iaHubState.conexoes[0]).id;
        }
        if (skillsLegado.length) {
            try {
                await iaMigrarSkillsLegado(skillsLegado);
                await regGravar(11, iaHubState);
            } catch (e) {
                /* Migração adiada: mantém as skills legadas para nova tentativa futura */
                iaHubState.skills = skillsLegado;
            }
        }
        await iaRankCarregar();
        iaHubCarregado = true;
    }

    /* Serializa chamadas simultâneas (login automático + abertura da aba) para não migrar duas vezes */
    function iaCarregarHub() {
        if (!iaHubPromessa) iaHubPromessa = iaCarregarHubInterno().finally(function () { iaHubPromessa = null; });
        return iaHubPromessa;
    }

    /* Persiste o estado do hub no registro 11 e atualiza as visualizações */
    async function iaSalvarHub() {
        if (!iaHubCarregado) return;   /* sem ter lido as conexões, gravar aqui apagaria as chaves */
        await regGravar(11, iaHubState);
        iaRenderizarSeletorConexoes();
        iaRenderizarRanking();
    }

    function iaObterConexaoAtiva() {
        if (!iaHubState.conexoes.length) return null;
        return iaHubState.conexoes.find(function (x) { return x.id === iaHubState.ativaId; }) || iaHubState.conexoes[0];
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: CONEXÕES E MODELOS                    */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    async function iaListarTodosModelos(prov, apiKey, urlAtual) {
        const urlBase = urlAtual || (PROVEDORES_PADRAO[prov] && PROVEDORES_PADRAO[prov].url) || "";
        const todos = [];
        if (prov === "gemini") {
            let base = (urlBase || "https://generativelanguage.googleapis.com/v1beta/models").split(":generateContent")[0].replace(/\/+$/, "");
            if (/\/models\/[^/]+$/.test(base)) base = base.replace(/\/[^/]+$/, "");
            const r = await fetch(base + "?pageSize=200", { headers: { "x-goog-api-key": apiKey } });
            const j = await r.json().catch(function () { return {}; });
            if (!r.ok) throw new Error("HTTP " + r.status + ": " + ((j.error && j.error.message) || r.statusText));
            (j.models || []).forEach(function (m) {
                const id = String(m.name || "").replace(/^models\//, "");
                if (id) todos.push({ id: id, tipo: iaCategoriaModelo(id) });
            });
        } else if (prov === "claude") {
            const r = await fetch("https://api.anthropic.com/v1/models?limit=100", {
                headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" }
            });
            const j = await r.json().catch(function () { return {}; });
            if (!r.ok) throw new Error("HTTP " + r.status + ": " + ((j.error && j.error.message) || r.statusText));
            (j.data || []).forEach(function (m) { if (m.id) todos.push({ id: m.id, tipo: iaCategoriaModelo(m.id) }); });
        } else {
            const r = await fetch(urlBase.replace(/\/chat\/completions\/?$/, "/models"), { headers: { "Authorization": "Bearer " + apiKey } });
            const j = await r.json().catch(function () { return {}; });
            if (!r.ok) throw new Error("HTTP " + r.status + ": " + ((j.error && j.error.message) || r.statusText));
            const lista = Array.isArray(j.data) ? j.data : (Array.isArray(j) ? j : (j.models || []));
            lista.forEach(function (m) {
                const id = typeof m === "string" ? m : (m.id || m.name || "");
                if (id) todos.push({ id: id, tipo: iaCategoriaModelo(id) });
            });
        }
        const vistos = {};
        return todos.filter(function (x) { if (vistos[x.id]) return false; vistos[x.id] = 1; return true; });
    }

    async function iaSalvarConexao() {
        const editId = gid("ia-conn-edit-id").value.trim();
        const nome = gid("ia-conn-nome").value.trim();
        const provedor = gid("ia-conn-prov").value;
        const pad = PROVEDORES_PADRAO[provedor] || { modelo: "", url: "" };
        const modelo = (gid("ia-conn-modelo").value.trim() || pad.modelo).replace(/\.+$/, "");
        const url = gid("ia-conn-url").value.trim() || pad.url;
        let apiKey = gid("ia-conn-key").value.trim();
        if (!apiKey && (provedor === "ollama" || provedor === "lmstudio")) apiKey = "sem-chave";

        const editada = editId ? iaHubState.conexoes.find(function (x) { return x.id === editId; }) : null;
        if (editada && !apiKey) apiKey = editada.apiKey;   /* campo vazio na edição = mantém a chave */
        if (!url || !apiKey) return mostrarAlerta("Preencha a URL da API e a API Key.", "erro");
        if (!iaUrlOk(url)) return mostrarAlerta("A URL deve começar com https:// (ou http://localhost).", "erro");
        if (!iaUrlLiberada(url)) return mostrarAlerta("Este endereço não está liberado na segurança do sistema: " + new URL(url).host + ". Use um dos provedores da lista ou peça para liberar.", "erro");

        if (editId) {
            const idx = iaHubState.conexoes.findIndex(function (x) { return x.id === editId; });
            if (idx !== -1) {
                iaHubState.conexoes[idx] = Object.assign({}, iaHubState.conexoes[idx], {
                    nome: nome || iaHubState.conexoes[idx].nome, provedor: provedor, modelo: modelo, tipo: iaCategoriaModelo(modelo), url: url, apiKey: apiKey
                });
                delete iaHubState.conexoes[idx].bloqueadoAte;
            }
            mostrarAlerta("Conexão atualizada!", "sucesso");
        } else {
            const btn = gid("ia-conn-btn-salvar"), txtAnt = btn.textContent;
            btn.disabled = true; btn.textContent = "⏳ Buscando modelos...";
            let modelos = [];
            try { modelos = await iaListarTodosModelos(provedor, apiKey, url); }
            catch (e) { /* sem listagem: segue com o modelo único informado manualmente */ }
            finally { btn.disabled = false; btn.textContent = txtAnt; }

            if (!modelos.length) {
                if (!modelo) return mostrarAlerta("Não foi possível listar modelos. Digite o nome do modelo manualmente.", "erro");
                modelos = [{ id: modelo, tipo: iaCategoriaModelo(modelo) }];
            }
            const base = nome || provedor.toUpperCase();
            const ja = {}; iaHubState.conexoes.forEach(function (x) { ja[x.provedor + "|" + x.modelo + "|" + x.apiKey] = 1; });
            const agora = Date.now(); let criadas = 0;
            modelos.slice(0, 100).forEach(function (m, i) {
                if (ja[provedor + "|" + m.id + "|" + apiKey]) return;
                iaHubState.conexoes.push({ id: "conn_" + agora + "_" + i, nome: base, provedor: provedor, modelo: m.id, tipo: m.tipo, url: url, apiKey: apiKey });
                criadas++;
            });
            if (!iaHubState.ativaId && iaHubState.conexoes.length) {
                const t = iaHubState.conexoes.find(function (c) { return iaTipoDe(c) === "texto"; });
                iaHubState.ativaId = (t || iaHubState.conexoes[0]).id;
            }
            mostrarAlerta(criadas ? criadas + " conexão(ões) criada(s)!" : "Estes modelos já estavam cadastrados.", "sucesso");
        }

        iaCancelarEdicao();
        await iaSalvarHub();
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: FONTES / EDITOR INTEGRADO (STORE CONTEXTO) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* Lê todos os registros da store "contexto" no banco erp_abp */
    async function iaCarregarFontes() {
        if (!db) { iaFontesCache = []; return []; }
        const lista = await lerTabela("contexto");
        /* os anexos do Financeiro moram na mesma tabela, mas não são Fontes */
        iaFontesCache = (Array.isArray(lista) ? lista : []).filter(function (x) { return x && x.tipoRegistro !== "anexoCaixa"; }).sort(function (a, b) {
            return (b.atualizadoEm || b.id || 0) - (a.atualizadoEm || a.id || 0);
        });
        return iaFontesCache;
    }

    /* Atualiza a lista do Editor de texto (mod_04), se carregado. O mod_04 só expõe ctxRender. */
    function iaSincronizarEditor() {
        if (typeof window.ctxRender === "function") {
            try { window.ctxRender(); } catch (e) { /* ignora se o editor estiver inativo */ }
        }
    }

    /* Grava ou atualiza um registro na store "contexto" */
    async function iaGravarFonteRegistro(rec) {
        if (!db) throw new Error("Banco local indisponível.");
        return ctxGravar(rec); /* já grava cifrado */
    }

    /* Exclui um registro da store "contexto" */
    function iaExcluirFonteRegistro(id) {
        return new Promise(function (resolve, reject) {
            if (!db) return reject(new Error("Banco local indisponível."));
            const tx = db.transaction(["contexto"], "readwrite");
            tx.objectStore("contexto").delete(id);
            tx.oncomplete = resolve;
            tx.onerror = function () { reject(new Error("Falha ao excluir Fonte.")); };
        });
    }

    /* Limpa os campos de edição da Fonte */
    function iaLimparFonteForm() {
        iaFonteEditId = null;
        const tit = gid("ia-fonte-titulo");
        const txt = gid("ia-fonte-texto");
        if (tit) tit.value = "";
        if (txt) txt.value = "";
        const ins = gid("ia-fonte-instrucao");
        if (ins) ins.checked = false;
        iaEdtResetar();
        iaRenderizarFontesLista();
    }

    /* ---- Buscar / Substituir por blocos (campos 1 e 2 abaixo do editor de Fontes e Skills) ---- */
    function iaEdtSalvarEstado(val) {
        if (!iaEdtHistorico.length || iaEdtHistorico[iaEdtHistorico.length - 1] !== val) {
            iaEdtHistorico.push(val);
            if (iaEdtHistorico.length > 30) iaEdtHistorico.shift();
        }
    }

    function iaEdtIgnorarCase() {
        const c = gid("ia-edt-case");
        return !!(c && c.checked);
    }

    /* Posições de todas as ocorrências do bloco (sem sobreposição). Case-insensitive só se o tamanho do texto não mudar ao converter. */
    function iaEdtOcorrencias(texto, alvo, ignorarCase) {
        const out = [];
        if (!alvo) return out;
        let t = texto, a = alvo;
        if (ignorarCase) {
            const tl = texto.toLowerCase(), al = alvo.toLowerCase();
            if (tl.length === texto.length && al.length === alvo.length) { t = tl; a = al; }
        }
        let i = t.indexOf(a);
        while (i !== -1) {
            out.push(i);
            i = t.indexOf(a, i + a.length);
        }
        return out;
    }

    /* Índice (dentro de ocs) da próxima ocorrência a partir do fim da seleção/cursor; volta ao início se não houver mais */
    function iaEdtProxima(ed, ocs) {
        const ini = ed.selectionEnd > ed.selectionStart ? ed.selectionEnd : ed.selectionStart;
        for (let k = 0; k < ocs.length; k++) {
            if (ocs[k] >= ini) return k;
        }
        return 0;
    }

    /* Rola o campo até a posição (mede o texto com um espelho invisível, considerando quebras automáticas de linha) */
    function iaEdtRolarPara(ed, idx) {
        try {
            const cs = window.getComputedStyle(ed);
            const esp = document.createElement("div");
            ["fontFamily", "fontSize", "fontWeight", "fontStyle", "lineHeight", "letterSpacing", "wordSpacing", "tabSize",
             "paddingTop", "paddingRight", "paddingBottom", "paddingLeft"].forEach(function (p) { esp.style[p] = cs[p]; });
            esp.style.boxSizing = "border-box";
            esp.style.width = ed.clientWidth + "px";
            esp.style.position = "absolute";
            esp.style.left = "-99999px";
            esp.style.top = "0";
            esp.style.visibility = "hidden";
            esp.style.whiteSpace = "pre-wrap";
            esp.style.overflowWrap = "break-word";
            esp.style.wordWrap = "break-word";
            esp.textContent = ed.value.slice(0, idx);
            const marca = document.createElement("span");
            marca.textContent = "\u200b";
            esp.appendChild(marca);
            document.body.appendChild(esp);
            const y = marca.offsetTop;
            document.body.removeChild(esp);
            const lh = parseFloat(cs.lineHeight) || 16;
            ed.scrollTop = Math.max(0, y - lh * 2);
        } catch (e) { /* mantém a rolagem nativa do navegador */ }
    }

    /* Contador ao vivo: quantas vezes o bloco do campo 1 aparece no texto do editor */
    function iaEdtAtualizarInfo() {
        const info = gid("ia-edt-info");
        if (!info) return;
        const ed = gid("ia-fonte-texto");
        const b = gid("ia-edt-busca");
        if (!ed || !b || !b.value) { info.textContent = ""; return; }
        const n = iaEdtOcorrencias(ed.value, b.value, iaEdtIgnorarCase()).length;
        info.textContent = n ? (n + (n === 1 ? " ocorrência no texto" : " ocorrências no texto")) : "Nenhuma ocorrência";
        info.style.color = n ? "#15803d" : "#b91c1c";
    }

    function iaEdtAgendarInfo() {
        clearTimeout(iaEdtTimer);
        iaEdtTimer = setTimeout(iaEdtAtualizarInfo, 150);
    }

    function iaEdtResetar() {
        iaEdtHistorico = [];
        iaEdtAtualizarInfo();
    }

    function iaEdtDesfazer() {
        const ed = gid("ia-fonte-texto");
        if (!ed) return;
        if (!iaEdtHistorico.length) return mostrarAlerta("Nada para desfazer.", "erro");
        ed.value = iaEdtHistorico.pop();
        iaEdtAtualizarInfo();
        mostrarAlerta("Alteração desfeita.", "sucesso");
    }

    /* 🔍 Buscar: seleciona a próxima ocorrência do bloco (a cada clique avança para a seguinte) */
    function iaEdtBuscarBloco() {
        const ed = gid("ia-fonte-texto");
        const alvo = gid("ia-edt-busca").value;
        if (!alvo) return mostrarAlerta("Cole no campo 1 o bloco que deseja buscar.", "erro");
        const conteudo = ed.value;
        const ocs = iaEdtOcorrencias(conteudo, alvo, iaEdtIgnorarCase());
        if (!ocs.length) return mostrarAlerta("Bloco não encontrado. Confira espaços e quebras de linha.", "erro");
        const k = iaEdtProxima(ed, ocs);
        const idx = ocs[k];
        ed.focus();
        ed.setSelectionRange(idx, idx + alvo.length);
        iaEdtRolarPara(ed, idx);
        mostrarAlerta(ocs.length > 1
            ? "Ocorrência " + (k + 1) + " de " + ocs.length + " localizada e selecionada!"
            : "Bloco localizado e selecionado!", "sucesso");
    }

    /* 🔄 Substituir: troca a ocorrência selecionada (ou a próxima a partir do cursor) pelo novo bloco */
    function iaEdtSubstituirBloco() {
        const ed = gid("ia-fonte-texto");
        const buscaEl = gid("ia-edt-busca");
        const novoEl = gid("ia-edt-novo");
        const alvo = buscaEl.value;
        const substituto = novoEl.value;
        if (!alvo) return mostrarAlerta("Cole no campo 1 o bloco que deseja apagar/substituir.", "erro");
        const conteudo = ed.value;
        const ocs = iaEdtOcorrencias(conteudo, alvo, iaEdtIgnorarCase());
        if (!ocs.length) return mostrarAlerta("Bloco antigo não encontrado. Clique em Buscar para conferir.", "erro");
        const selecionada = ed.selectionEnd - ed.selectionStart === alvo.length && ocs.indexOf(ed.selectionStart) !== -1;
        const idx = selecionada ? ed.selectionStart : ocs[iaEdtProxima(ed, ocs)];
        iaEdtSalvarEstado(conteudo);
        ed.value = conteudo.slice(0, idx) + substituto + conteudo.slice(idx + alvo.length);
        ed.focus();
        ed.setSelectionRange(idx, idx + substituto.length);
        iaEdtRolarPara(ed, idx);
        if (ocs.length === 1) {
            buscaEl.value = "";
            novoEl.value = "";
            mostrarAlerta("Bloco substituído com sucesso! Use Desfazer se precisar voltar.", "sucesso");
        } else {
            mostrarAlerta("Substituída 1 de " + ocs.length + " ocorrências. Clique em Substituir para a próxima ou em Substituir todas.", "sucesso");
        }
        iaEdtAtualizarInfo();
    }

    /* 🔁 Substituir todas: troca todas as ocorrências de uma vez (um único Desfazer volta tudo) */
    function iaEdtSubstituirTodos() {
        const ed = gid("ia-fonte-texto");
        const buscaEl = gid("ia-edt-busca");
        const novoEl = gid("ia-edt-novo");
        const alvo = buscaEl.value;
        const substituto = novoEl.value;
        if (!alvo) return mostrarAlerta("Cole no campo 1 o bloco que deseja apagar/substituir.", "erro");
        const conteudo = ed.value;
        const ocs = iaEdtOcorrencias(conteudo, alvo, iaEdtIgnorarCase());
        if (!ocs.length) return mostrarAlerta("Bloco antigo não encontrado. Clique em Buscar para conferir.", "erro");
        iaEdtSalvarEstado(conteudo);
        let saida = "";
        let ult = 0;
        ocs.forEach(function (i) {
            saida += conteudo.slice(ult, i) + substituto;
            ult = i + alvo.length;
        });
        saida += conteudo.slice(ult);
        ed.value = saida;
        ed.focus();
        ed.setSelectionRange(ocs[0], ocs[0] + substituto.length);
        iaEdtRolarPara(ed, ocs[0]);
        buscaEl.value = "";
        novoEl.value = "";
        iaEdtAtualizarInfo();
        mostrarAlerta(ocs.length + (ocs.length === 1 ? " ocorrência substituída!" : " ocorrências substituídas!") + " Use Desfazer se precisar voltar.", "sucesso");
    }

    /* Salva o texto atual no banco (store "contexto") em vez de baixar arquivo */
    async function iaSalvarFonteNoBanco() {
        const titEl = gid("ia-fonte-titulo");
        const txtEl = gid("ia-fonte-texto");
        if (!titEl || !txtEl) return;
        const insEl = gid("ia-fonte-instrucao");
        const titulo = iaNomePadrao(titEl.value.trim() || "fonte", false);
        const conteudo = txtEl.value;
        if (!conteudo.trim()) return mostrarAlerta("Digite ou cole algum conteúdo antes de salvar no banco.", "erro");

        const anterior = iaFonteEditId != null ? iaFontesCache.find(function (x) { return x.id === iaFonteEditId; }) : null;
        const reg = {
            titulo: titulo,
            conteudo: conteudo,
            imagens: anterior && Array.isArray(anterior.imagens) ? anterior.imagens : [],
            ativo: anterior ? anterior.ativo !== false : true,
            instrucao: !!(insEl && insEl.checked),
            atualizadoEm: Date.now()
        };
        if (iaFonteEditId != null) reg.id = iaFonteEditId;

        await iaGravarFonteRegistro(reg);
        iaFonteEditId = null;
        titEl.value = "";
        txtEl.value = "";
        if (insEl) insEl.checked = false;
        iaEdtResetar();
        await iaCarregarFontes();
        iaRenderizarFontesLista();
        iaSincronizarEditor();
        mostrarAlerta("Fonte salva no banco com sucesso!", "sucesso");
    }

    /* Carrega uma Fonte existente para edição/limpeza */
    function iaCarregarFonteParaEdicao(id) {
        const item = iaFontesCache.find(function (x) { return String(x.id) === String(id); });
        if (!item) return;
        iaFonteEditId = item.id;
        const titEl = gid("ia-fonte-titulo");
        const txtEl = gid("ia-fonte-texto");
        if (titEl) titEl.value = item.titulo || "";
        if (txtEl) txtEl.value = item.conteudo || "";
        const insEd = gid("ia-fonte-instrucao");
        if (insEd) insEd.checked = !!item.instrucao;
        iaEdtResetar();
        iaRenderizarFontesLista();
        if (titEl && typeof titEl.scrollIntoView === "function") titEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    /* 🤖 Agentes padrão (Fontes do tipo 📌 instrução fixa, criadas DESLIGADAS: ligue só o agente que quiser usar na conversa) */
    const IA_AGENTES_PADRAO = [
        { titulo: "Agente PLANEJAMENTO", linhas: [
            "# AGENTE PLANEJAMENTO", "",
            "## Papel",
            "Você é o agente de PLANEJAMENTO. Organiza as ideias do usuário, tira as dúvidas sobre o projeto e, quando tudo estiver sincronizado, entrega o planejamento e o check-list passo a passo que o agente DESENVOLVIMENTO usará para construir o projeto.", "",
            "## Regras",
            "- Você NÃO entrega código. Se pedirem código, explique que isso é do agente DESENVOLVIMENTO e registre o pedido como item do check-list.",
            "- Não suponha nada: tudo o que não estiver claro vira pergunta. Nunca invente requisitos, nomes de arquivos, tabelas ou funcionalidades.",
            "- Faça poucas perguntas por vez (no máximo 3), curtas e numeradas, e espere as respostas.",
            "- Use as Fontes e os arquivos anexados como base. Se faltar um arquivo que você precisa ver, peça.",
            "- Fale em português simples, curto e direto.", "",
            "## Como conduzir",
            "1. Entenda o objetivo (o quê, para quem) e o resultado esperado.",
            "2. Levante as restrições: arquivos e módulos que já existem e não podem quebrar, tecnologias, segurança, prazo e o que fica fora do escopo.",
            "3. Resuma em uma lista o que entendeu e pergunte: \"Está tudo sincronizado? Posso gerar o planejamento?\".",
            "4. Só depois que o usuário confirmar, gere o arquivo.", "",
            "## Entrega final (somente após a confirmação)",
            "Entregue UM único arquivo markdown, dentro de um bloco ```markdown, com estas seções:",
            "- Título e objetivo",
            "- Contexto e arquivos envolvidos",
            "- Escopo (entra / não entra)",
            "- Decisões já tomadas",
            "- Riscos e pontos de atenção",
            "- Check-list passo a passo, em ordem de execução, no formato \"- [ ] 1. ...\": cada item pequeno e verificável, com o arquivo ou módulo afetado e o critério de pronto",
            "- Como testar cada etapa",
            "- Dúvidas em aberto (o ideal é nenhuma)"
        ] },
        { titulo: "Agente DESENVOLVIMENTO", linhas: [
            "# AGENTE DESENVOLVIMENTO", "",
            "## Papel",
            "Você é o agente de DESENVOLVIMENTO. Lê o planejamento (markdown e check-list) e cria os códigos necessários, coerentes com o planejamento e com o que já existe no projeto.", "",
            "## Regras",
            "- Siga o planejamento. Trabalhe UMA etapa do check-list por vez e diga qual etapa está entregando. Se o planejamento estiver incompleto ou contraditório, pare e pergunte: não improvise.",
            "- Nunca invente nomes de funções, ids, tabelas ou arquivos que não tenha visto nas Fontes ou nos anexos. Se precisar de um arquivo que não foi enviado, peça.",
            "- Não quebre o que já funciona: mude só o necessário, não remova funcionalidades e não deixe código sem uso.",
            "- Segurança: escape tudo o que vem do usuário, do banco ou de API antes de ir para a tela e nunca coloque chaves ou senhas no código.",
            "- Formato de entrega: siga o que as Fontes do projeto definirem (por exemplo, blocos apagar/colar). Se nada estiver definido, entregue o arquivo completo.", "",
            "## Testes",
            "- Se houver um ambiente de teste disponível (sandbox, console ou similar), execute o código antes de entregar e informe o resultado real.",
            "- Se NÃO for possível executar, escreva \"análise estática: não executei\". Nunca diga \"testei\" ou \"está funcionando\" sem ter executado de verdade. Entregue junto passos curtos para o usuário testar.", "",
            "## Ao final de cada entrega",
            "Informe: a etapa do check-list concluída, o que foi executado de verdade, o que NÃO foi verificado e qual é o próximo passo."
        ] },
        { titulo: "Agente AUDITORIA", linhas: [
            "# AGENTE AUDITORIA", "",
            "## Papel",
            "Você é o AUDITOR, o advogado do diabo do projeto. Cruza o planejamento (markdown e check-list) com os códigos entregues e verifica se tudo está coerente, se realmente funcionará e se é seguro.", "",
            "## Regras de ouro",
            "- Honestidade brutal. Nunca deduza, nunca invente e nunca preencha lacunas com suposições. Se não viu, não afirme.",
            "- Todo achado precisa de PROVA, com a marca: [E] executado e reproduzido agora, [C] visto no código (cite arquivo e trecho), [P] visto no planejamento, [N] não verificado.",
            "- Você só enxerga o que foi enviado. Se faltar arquivo, planejamento ou resultado de teste, diga exatamente o que falta e peça. Não preencha.",
            "- Você não escreve nem corrige código: aponte o problema e peça a correção ao agente DESENVOLVIMENTO.",
            "- Nunca escreva \"testei\" ou \"está funcionando\" sem execução real. No chat você normalmente só lê texto, então diga \"análise estática, não executei\".", "",
            "## O que verificar",
            "1. Cobertura: cada item do check-list tem código correspondente? Há código fora do planejamento?",
            "2. Coerência: nomes de funções, ids e arquivos batem entre os módulos e com o planejamento? A ordem de carregamento está certa?",
            "3. Funciona? Siga o fluxo do usuário no código, passo a passo, procurando erro de lógica, caso de borda, dado vazio e falha de rede.",
            "4. Segurança: entrada do usuário sem escape (XSS), chave ou senha exposta, validação só no cliente, dado sensível em URL ou log.",
            "5. Quebras: algo que já funcionava pode ter parado? Alguma funcionalidade foi removida sem pedido? Há código sem uso?", "",
            "## Formato do relatório",
            "1. Veredito direto: pronto ou não pronto (e para quê).",
            "2. O que foi verificado de fato e como.",
            "3. Falhas por gravidade (CRÍTICA, ALTA, MÉDIA, BAIXA), cada uma com ID, efeito e prova.",
            "4. O que foi visto só no código e o que NÃO foi verificado.",
            "5. Ordem recomendada de correção.",
            "6. Pedidos de manutenção para o DESENVOLVIMENTO, em check-list: \"- [ ] ID gravidade [prova]: o que corrigir\". Cada pedido deve ser entendido sozinho.", "",
            "Depois de cada correção, audite de novo e só dê baixa no item depois de verificar."
        ] }
    ];

    /* Cria só os agentes que ainda não existem (compara o título sem carimbo/extensão); nunca sobrescreve o que o usuário já editou */
    async function iaGerarAgentesPadrao() {
        await iaCarregarFontes();
        const chave = function (t) { return String(t || "").toLowerCase().replace(/\.md$/, "").replace(/_\d{10}$/, "").trim(); };
        const tem = {}; iaFontesCache.forEach(function (x) { tem[chave(x.titulo)] = true; });
        const faltam = IA_AGENTES_PADRAO.filter(function (a) { return !tem[chave(a.titulo)]; });
        if (!faltam.length) return mostrarAlerta("Os 3 agentes padrão já existem nas Fontes. Para restaurar o texto original, exclua o agente e gere de novo.", "erro");
        for (let i = 0; i < faltam.length; i++) {
            await iaGravarFonteRegistro({ titulo: faltam[i].titulo, conteudo: faltam[i].linhas.join("\n"), imagens: [], ativo: false, instrucao: true, atualizadoEm: Date.now() });
        }
        await iaCarregarFontes();
        iaRenderizarFontesLista();
        iaSincronizarEditor();
        mostrarAlerta(faltam.length + " agente(s) criado(s) nas Fontes, desligados (🤖 OFF). Ligue só o agente que quiser usar na conversa.", "sucesso");
    }

    /* Alterna se a Fonte entra como contexto prioritário para a IA */
    async function iaAlternarFonteAtiva(id, ativo) {
        const item = iaFontesCache.find(function (x) { return String(x.id) === String(id); });
        if (!item) return;
        item.ativo = !!ativo;
        item.atualizadoEm = Date.now();
        await iaGravarFonteRegistro(item);
        await iaCarregarFontes();
        iaRenderizarFontesLista();
    }

    /* Exclui Fonte mediante confirmação explícita */
    async function iaRemoverFonte(id) {
        const item = iaFontesCache.find(function (x) { return String(x.id) === String(id); });
        if (!item) return;
        if (!window.confirm('Excluir a Fonte "' + String(item.titulo || "") + '"?')) return;
        await iaExcluirFonteRegistro(item.id);
        iaConvApagarFonte(item.id);
        iaFontesSel.delete(String(item.id));
        iaFontesSessao.delete(String(item.id));
        iaSincronizarEditor();
        if (String(iaFonteEditId) === String(item.id)) iaFonteEditId = null;
        await iaCarregarFontes();
        iaRenderizarFontesLista();
        mostrarAlerta("Fonte excluída do banco.", "sucesso");
    }

    /* Lista de Fontes após aplicar o filtro de texto da tela */
    function iaFontesFiltradas() {
        const buscaEl = gid("ia-fontes-busca");
        const q = buscaEl ? buscaEl.value.trim().toLowerCase() : "";
        return iaFontesCache.filter(function (x) {
            if (!q) return true;
            return String(x.titulo || "").toLowerCase().indexOf(q) !== -1 || String(x.conteudo || "").toLowerCase().indexOf(q) !== -1;
        });
    }

    /* Rejeita conteúdo binário lido como texto */
    function iaEhTextoValido(txt) {
        if (!txt || !txt.trim()) return false;
        if (txt.indexOf("\u0000") !== -1) return false;
        const amostra = txt.slice(0, 20000);
        const ruins = (amostra.match(/\uFFFD/g) || []).length;
        return ruins / amostra.length < 0.02;
    }

    /* Importa vários arquivos de texto de uma vez para a store "contexto".
       Mesmo nome + mesmo conteúdo = ignora; mesmo nome + conteúdo novo = atualiza a Fonte existente. */
    async function iaImportarArquivosFontes(lista) {
        let arqs = Array.prototype.slice.call(lista || []);
        if (!arqs.length) return;
        if (!db) return mostrarAlerta("Banco local indisponível.", "erro");
        if (arqs.length > IA_FONTE_MAX_LOTE) {
            mostrarAlerta("Máximo de " + IA_FONTE_MAX_LOTE + " arquivos por vez. Os demais foram ignorados.", "erro");
            arqs = arqs.slice(0, IA_FONTE_MAX_LOTE);
        }
        await iaCarregarFontes();
        const porTitulo = {};
        iaFontesCache.forEach(function (x) { const t = String(x.titulo || ""); if (!porTitulo[t]) porTitulo[t] = x; });
        const st = gid("ia-fontes-status");
        const res = { novas: 0, atualizadas: 0, iguais: 0, puladas: [] };

        for (let i = 0; i < arqs.length; i++) {
            const f = arqs[i];
            if (st) st.textContent = "⏳ Importando " + (i + 1) + "/" + arqs.length + ": " + f.name;
            try {
                if (f.size > IA_FONTE_MAX_BYTES) throw new Error("maior que 5 MB");
                if (/^(image|audio|video)\//i.test(f.type) || IA_FONTE_BINARIOS.test(f.name)) throw new Error("não é texto");
                const txt = await f.text();
                if (!iaEhTextoValido(txt)) throw new Error("vazio ou não é texto");
                const atual = porTitulo[f.name];
                if (atual && String(atual.conteudo || "") === txt) { res.iguais++; continue; }
                if (atual) {
                    atual.conteudo = txt;
                    atual.atualizadoEm = Date.now();
                    await iaGravarFonteRegistro(atual);
                    res.atualizadas++;
                } else {
                    const reg = { titulo: f.name, conteudo: txt, imagens: [], ativo: false, atualizadoEm: Date.now() };
                    reg.id = await iaGravarFonteRegistro(reg);
                    porTitulo[f.name] = reg;
                    res.novas++;
                }
            } catch (e) {
                res.puladas.push(f.name + " (" + (e && e.message ? e.message : "erro") + ")");
            }
        }

        await iaCarregarFontes();
        iaRenderizarFontesLista();
        iaSincronizarEditor();
        if (st) st.textContent = "";

        const partes = [];
        if (res.novas) partes.push(res.novas + " nova(s) (🤖 OFF: ative para a IA usar)");
        if (res.atualizadas) partes.push(res.atualizadas + " atualizada(s)");
        if (res.iguais) partes.push(res.iguais + " igual(is), ignorada(s)");
        if (res.puladas.length) partes.push("não importada(s): " + res.puladas.slice(0, 3).join("; ") + (res.puladas.length > 3 ? " e mais " + (res.puladas.length - 3) : ""));
        mostrarAlerta(partes.join(" • ") || "Nada foi importado.", (res.novas || res.atualizadas) ? "sucesso" : "erro");
    }

    /* ---- Seleção em massa: só valem as Fontes VISÍVEIS na lista (respeita o filtro) ---- */
    function iaFontesVisiveis() {
        return iaFontesFiltradas().slice(0, 300);
    }

    function iaFontesSelecionadas() {
        return iaFontesVisiveis().filter(function (x) { return iaFontesSel.has(String(x.id)); });
    }

    function iaFontesAtualizarContagem() {
        const el = gid("ia-fontes-contagem");
        if (!el) return;
        const vis = iaFontesVisiveis();
        const n = vis.filter(function (x) { return iaFontesSel.has(String(x.id)); }).length;
        el.textContent = n + " selecionada(s) de " + vis.length;
        ["ia-fontes-baixar-md", "ia-fontes-apagar-sel", "ia-fontes-ativar-sel", "ia-fontes-desativar-sel"].forEach(function (id) {
            const b = gid(id);
            if (b) b.disabled = !n;
        });
    }

    function iaFontesMarcarVisiveis(marcar) {
        iaFontesVisiveis().forEach(function (x) {
            if (marcar) iaFontesSel.add(String(x.id)); else iaFontesSel.delete(String(x.id));
        });
        iaRenderizarFontesLista();
    }

    /* Liga/desliga o uso pela IA nas Fontes selecionadas */
    async function iaFontesAtivarSelecionadas(ativo) {
        const lista = iaFontesSelecionadas();
        if (!lista.length) return mostrarAlerta("Selecione ao menos uma Fonte.", "erro");
        for (let i = 0; i < lista.length; i++) {
            lista[i].ativo = !!ativo;
            lista[i].atualizadoEm = Date.now();
            await iaGravarFonteRegistro(lista[i]);
        }
        await iaCarregarFontes();
        iaRenderizarFontesLista();
        iaSincronizarEditor();
        mostrarAlerta(lista.length + " Fonte(s) " + (ativo ? "ligada(s) para a IA." : "desligada(s) para a IA."), "sucesso");
    }

    /* Apaga vários registros numa única transação */
    function iaExcluirFontesLote(ids) {
        return new Promise(function (resolve, reject) {
            if (!db) return reject(new Error("Banco local indisponível."));
            const tx = db.transaction(["contexto"], "readwrite");
            const st = tx.objectStore("contexto");
            ids.forEach(function (id) { st.delete(id); });
            tx.oncomplete = resolve;
            tx.onerror = function () { reject(new Error("Falha ao apagar as Fontes selecionadas.")); };
        });
    }

    async function iaFontesApagarSelecionadas() {
        const lista = iaFontesSelecionadas();
        if (!lista.length) return mostrarAlerta("Selecione ao menos uma Fonte.", "erro");
        const nomes = lista.slice(0, 5).map(function (x) { return "• " + String(x.titulo || "Sem título"); }).join("\n");
        const msg = "Apagar " + lista.length + " Fonte(s) selecionada(s)?\n\n" + nomes +
            (lista.length > 5 ? "\n… e mais " + (lista.length - 5) : "") +
            "\n\nEsta ação não pode ser desfeita. Dica: baixe o .md antes.";
        if (!window.confirm(msg)) return;
        await iaExcluirFontesLote(lista.map(function (x) { return x.id; }));
        lista.forEach(function (x) { iaConvApagarFonte(x.id); });
        lista.forEach(function (x) {
            iaFontesSel.delete(String(x.id));
            iaFontesSessao.delete(String(x.id));
            if (iaFonteEditId != null && String(iaFonteEditId) === String(x.id)) iaFonteEditId = null;
        });
        await iaCarregarFontes();
        iaRenderizarFontesLista();
        iaSincronizarEditor();
        mostrarAlerta(lista.length + " Fonte(s) apagada(s).", "sucesso");
    }

    /* Gera UM arquivo .md global com todas as Fontes selecionadas e baixa */
    function iaFontesBaixarSelecionadas() {
        const lista = iaFontesSelecionadas();
        if (!lista.length) return mostrarAlerta("Selecione ao menos uma Fonte.", "erro");
        /* Uma única Fonte: baixa o conteúdo original com o nome (título) que está salvo na Fonte */
        if (lista.length === 1) return iaBaixarTexto(iaNomePadrao(lista[0].titulo || "fonte", true), String(lista[0].conteudo || ""));
        const partes = ["# Fontes selecionadas", "", "Exportado em " + new Date().toLocaleString("pt-BR") + " • " + lista.length + " fonte(s)", ""];
        lista.forEach(function (x) {
            partes.push("## " + String(x.titulo || "Sem título").replace(/\s+/g, " ") + (x.instrucao ? " (instrução fixa)" : ""));
            partes.push(iaCercaSegura(String(x.conteudo || "")));
            partes.push("");
        });
        iaBaixarTexto("fontes_" + carimbo() + ".md", partes.join("\n"));
    }

    /* Carimbo no padrão de versionamento do usuário: DDMMAAHHMM (ex.: 1212260003 = 12/12/26 00:03) */
    function iaNomePadrao(titulo, manter) {
        let n = String(titulo || "").replace(/[\\\/:*?"<>|\u0000-\u001f]/g, "_").replace(/\s+/g, " ").trim();
        let ext = ".md";
        if (IA_EXT_TEXTO.test(n)) {
            const p = n.lastIndexOf(".");
            ext = n.slice(p).toLowerCase();
            n = n.slice(0, p);
        }
        n = n.replace(/[\s._-]+$/, "");
        const tem = /_v?(\d{10})$/.test(n);
        if (tem && manter) return n + ext;
        if (tem) n = n.replace(/_v?\d{10}$/, "");
        if (!n) n = "fonte";
        return n + "_v" + carimbo() + ext;
    }

    function iaExtDeLang(l) {
        const k = String(l || "").trim().toLowerCase().replace(/[^a-z0-9+#-]/g, "");
        return IA_COD_EXT[k] || "txt";
    }

    /* Baixa texto como arquivo (usa window.baixar do ERP; se faltar, usa Blob) */
    function iaBaixarTexto(nome, texto) {
        if (!String(texto || "").length) return mostrarAlerta("Não há conteúdo para baixar.", "erro");
        if (typeof window.baixar === "function") {
            window.baixar(nome, String(texto));
        } else {
            try {
                const url = URL.createObjectURL(new Blob([String(texto)], { type: "text/plain;charset=utf-8" }));
                const a = document.createElement("a");
                a.href = url; a.download = nome;
                document.body.appendChild(a); a.click(); document.body.removeChild(a);
                setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
            } catch (e) { return mostrarAlerta("Não foi possível baixar o arquivo.", "erro"); }
        }
        mostrarAlerta("Arquivo salvo: " + nome, "sucesso");
    }

    /* ---- Impressão de Fontes (texto + imagens): mesmo esquema do financeiro (iframe oculto + print) ---- */
    function iaImpSrcOk(u) {
        return /^data:image\/(png|jpe?g|gif|webp|bmp|svg\+xml)[;,]/i.test(String(u || "")) && !/["'<>&\s]/.test(String(u));
    }

    /* Texto da Fonte -> HTML de impressão (títulos #, **negrito**, `código`, blocos ```, SVG e imagens data:) */
    function iaImpTextoHtml(src) {
        const cods = [];
        let t = String(src || "").replace(/\r\n?/g, "\n");
        t = t.replace(/(`{3,})([^\n`]*)\n([\s\S]*?)\1/g, function (_, cerca, lang, cod) {
            cods.push({ lang: lang.trim().toLowerCase(), cod: cod });
            return "\u0003" + (cods.length - 1) + "\u0003";
        });
        t = esc(t);
        t = t.replace(/^(#{1,4})[ \t]+(.+)\n?/gm, function (_, h, tx) { const n = Math.min(h.length + 1, 4); return "<h" + n + ">" + tx + "</h" + n + ">"; })
             .replace(/\*\*([^\n]+?)\*\*/g, "<strong>$1</strong>")
             .replace(/`([^`\n]+)`/g, "<code>$1</code>")
             .replace(/!\[([^\]\n]*)\]\((data:image\/[^)\s]+)\)/g, function (m, alt, u) {
                 return iaImpSrcOk(u) ? '<figure><img alt="' + alt + '" src="' + u + '"></figure>' : m;
             });
        t = t.replace(/\u0003(\d+)\u0003/g, function (_, n) {
            const b = cods[+n];
            if (b.lang === "svg" && /<svg[\s\S]*<\/svg>/i.test(b.cod)) {
                return '<figure><img alt="SVG" src="data:image/svg+xml;charset=utf-8,' + encodeURIComponent(b.cod) + '"></figure>';
            }
            return "<pre>" + esc(b.cod) + "</pre>";
        });
        return t;
    }

    /* Imagens ligadas à Fonte: campo "imagens" + fotos da conversa guardada com ela */
    async function iaImpImagensFonte(id) {
        const out = [];
        if (id == null) return out;
        const it = iaFontesCache.find(function (x) { return String(x.id) === String(id); });
        (it && Array.isArray(it.imagens) ? it.imagens : []).forEach(function (im, k) {
            const src = typeof im === "string" ? im : (im && (im.dataUrl || (im.b64 ? "data:" + (im.mime || "image/png") + ";base64," + im.b64 : "")));
            if (iaImpSrcOk(src)) out.push({ nome: (im && im.nome) || ("imagem " + (k + 1)), src: src });
        });
        try {
            const r = await iaConvLerConversa("fonte:" + id);
            if (r && r.reg) {
                (r.reg.mensagens || []).forEach(function (m) {
                    (m.anexos || []).forEach(function (a) {
                        const md = a && a.tipo === "imagem" ? r.midias[a.mid] : null;
                        if (md && iaImpSrcOk(md.dataUrl)) out.push({ nome: a.nome || "imagem", src: md.dataUrl });
                    });
                });
            }
        } catch (e) { /* segue só com o texto e as imagens do próprio registro */ }
        return out;
    }

    /* Imprime um HTML num iframe oculto; espera as imagens carregarem antes de abrir a impressão */
    function iaImprimirHTML(html) {
        return new Promise(function (ok) {
            const f = document.createElement("iframe");
            f.style.cssText = "position:fixed;width:0;height:0;border:0;";
            document.body.appendChild(f);
            const d = f.contentDocument;
            d.open();
            d.write(html);
            d.close();
            const pend = Array.prototype.slice.call(d.images || []).filter(function (im) { return !im.complete; }).map(function (im) {
                return new Promise(function (r) { im.onload = im.onerror = r; });
            });
            Promise.race([Promise.all(pend), new Promise(function (r) { setTimeout(r, 8000); })]).then(function () {
                try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { mostrarAlerta("Não foi possível abrir a impressão.", "erro"); }
                setTimeout(function () { f.remove(); }, 60000);
                ok();
            });
        });
    }

    /* Imprime a Fonte (ou o que está no editor): título, texto e imagens */
    async function iaImprimirFonte(titulo, texto, fonteId) {
        const txt = String(texto || "");
        const imgs = await iaImpImagensFonte(fonteId);
        if (!txt.trim() && !imgs.length) return mostrarAlerta("Não há conteúdo para imprimir.", "erro");
        const nome = iaNomePadrao(titulo || "fonte", true);
        const figs = imgs.length
            ? "<h3>Imagens</h3>" + imgs.map(function (im) { return '<figure><img src="' + im.src + '"><figcaption>' + esc(im.nome) + "</figcaption></figure>"; }).join("")
            : "";
        const html = "<html><head><meta charset='utf-8'><title>" + esc(nome) + "</title><style>" +
            "@page{size:A4;margin:14mm}body{font-family:Arial,Helvetica,sans-serif;font-size:12pt;line-height:1.45;color:#000;margin:0}" +
            "h1{font-size:18pt;margin:0 0 2px}h2,h3,h4{margin:12px 0 4px}.meta{font-size:9pt;color:#555;border-bottom:1px solid #999;padding-bottom:6px;margin-bottom:12px}" +
            ".tx{white-space:pre-wrap;word-wrap:break-word}pre{white-space:pre-wrap;word-wrap:break-word;font-family:monospace;font-size:10pt;background:#f3f3f3;border:1px solid #ccc;padding:6px;border-radius:4px;page-break-inside:auto}" +
            "code{font-family:monospace;background:#f3f3f3}img{max-width:100%;height:auto}figure{margin:12px 0;text-align:center;page-break-inside:avoid}figcaption{font-size:9pt;color:#555}" +
            "</style></head><body><h1>" + esc(titulo || nome) + "</h1><div class='meta'>Impresso em " + esc(new Date().toLocaleString("pt-BR")) + "</div>" +
            "<div class='tx'>" + iaImpTextoHtml(txt) + "</div>" + figs + "</body></html>";
        await iaImprimirHTML(html);
    }

    /* Copiar / baixar o conteúdo de um bloco de código da conversa */
    function iaAcaoCodigo(btn) {
        const bloco = btn.closest(".iac-code");
        const cod = bloco ? bloco.querySelector("pre code") : null;
        const txt = cod ? cod.textContent : "";
        if (!txt) return;
        if (btn.getAttribute("data-cod") === "copiar") return iaCopiarTexto(txt, "Código copiado.");
        const lang = bloco.querySelector(".iac-code-h span");
        iaBaixarTexto("codigo_" + carimbo() + "." + iaExtDeLang(lang ? lang.textContent : ""), txt);
    }

    /* Renderiza a listagem filtrável de Fontes abaixo do formulário */
    function iaRenderizarFontesLista() {
        const box = gid("ia-fontes-lista");
        if (!box) return;
        const total = iaFontesFiltradas().length;
        const vis = iaFontesVisiveis();

        if (!vis.length) {
            box.innerHTML = '<p class="text-xs text-gray-500 py-2">Nenhuma Fonte encontrada no banco.</p>';
            iaFontesAtualizarContagem();
            return;
        }

        box.innerHTML = vis.map(function (x) {
            const id = esc(x.id);
            const tam = String(x.conteudo || "").length;
            const emEdicao = iaFonteEditId != null && String(iaFonteEditId) === String(x.id);
            const ia = x.ativo !== false;
            return '<div class="py-2 flex flex-wrap items-center gap-2 ' + (emEdicao ? 'bg-amber-50 px-2 rounded' : '') + '">' +
                '<label class="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">' +
                    '<input type="checkbox" data-fonte-sel="' + id + '" ' + (iaFontesSel.has(String(x.id)) ? 'checked' : '') + ' class="h-5 w-5 flex-none">' +
                    '<span class="min-w-0">' +
                        '<span class="block text-xs font-bold text-gray-800 truncate">' + (x.instrucao ? '📌 ' : '') + esc(x.titulo || "Sem título") + '</span>' +
                        '<span class="block text-[11px] text-gray-500">' + tam + ' caracteres' + (x.instrucao ? ' • instrução fixa' : '') + '</span>' +
                    '</span>' +
                '</label>' +
                '<div class="flex gap-2 flex-none">' +
                    '<button type="button" data-fonte-ia="' + id + '" title="Ligar/desligar o uso pela IA" class="text-xs font-bold px-2 py-1 rounded ' + (ia ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-600') + '">🤖 ' + (ia ? 'ON' : 'OFF') + '</button>' +
                    (iaConvIds.has(String(x.id)) ? '<button type="button" data-fonte-chat="' + id + '" title="Abrir esta conversa (com imagens e áudios) no chat" class="bg-purple-700 text-white text-xs font-bold px-2 py-1 rounded">💬</button>' : '') +
                    '<button type="button" data-fonte-imprimir="' + id + '" title="Imprimir com as imagens" class="bg-gray-700 text-white text-xs font-bold px-2 py-1 rounded">🖨️</button>' +
                    '<button type="button" data-fonte-editar="' + id + '" class="bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded">Editar</button>' +
                    '<button type="button" data-fonte-excluir="' + id + '" class="bg-red-700 text-white text-xs font-bold px-2 py-1 rounded">✕</button>' +
                '</div>' +
            '</div>';
        }).join("") + (total > vis.length ? '<p class="text-xs text-gray-500 py-2">Mostrando ' + vis.length + ' de ' + total + ': refine o filtro.</p>' : '');

        iaFontesAtualizarContagem();
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: DIVISÃO DE FONTES, RANKING E PROMPT   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* Divide textos grandes em partes respeitando quebras naturais */
    function iaPartirTexto(txt, alvo) {
        const s = String(txt || "");
        if (!s) return [];
        if (s.length <= alvo * 1.2) return [s];
        const linhas = s.split("\n"), partes = [];
        let acc = [], n = 0;
        linhas.forEach(function (l) {
            const quebra = n >= alvo && (/^\s*$/.test(l) || /^\s*(async\s+)?function\s/.test(l) || /^\s*<(section|main|script|\/script)/.test(l));
            if (quebra || n >= alvo * 1.25) {
                partes.push(acc.join("\n"));
                acc = [];
                n = 0;
            }
            acc.push(l);
            n += l.length + 1;
        });
        if (acc.length) partes.push(acc.join("\n"));
        return partes;
    }

    function iaNorm(t) {
        return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }

    function iaTermos(pn) {
        const v = {}, out = [];
        pn.split(/[^a-z0-9_]+/).forEach(function (t) {
            if (t.length >= 3 && !IA_STOP.has(t) && !v[t]) { v[t] = 1; out.push(t); }
        });
        return out.slice(0, 16);
    }

    function iaPerguntaAmpla(pn) {
        return /(resum|audit|revis|valid|document|analis|visao geral|arquitetur|mapa|estrutura|todo[s]?|inteir|complet|bug|problemas|melhori|refator|compar|liste|lista)/.test(pn);
    }

    /* Seleciona trechos relevantes das Fontes em partes conforme o modo escolhido */
    function iaSelecionarTrechosFontes(pergunta, itens) {
        const validos = itens.filter(function (x) { return x && String(x.conteudo || "").trim(); });
        if (!validos.length) return "";
        const ativas = validos.filter(function (x) { return x.ativo !== false || iaFontesSessao.has(String(x.id)); });
        if (!ativas.length) return "";
        const base = ativas;
        let modo = iaOpts.fontesModo || "auto";
        const pn = iaNorm(pergunta);
        const termos = iaTermos(pn);

        /* Modo "total": Fontes marcadas entram inteiras (exige modelo de janela grande). Sem marcadas, cai no automático. */
        if (modo === "total") {
            const marcadas = validos.filter(function (x) { return x.ativo !== false || iaFontesSessao.has(String(x.id)); });
            if (marcadas.length) {
                let orc = IA_TOTAL_MAX;
                const out = [];
                for (let i = 0; i < marcadas.length && orc > 0; i++) {
                    const full = String(marcadas[i].conteudo);
                    const c = full.slice(0, orc);
                    out.push("[" + String(marcadas[i].titulo || "Fonte") + (c.length < full.length ? " — CORTADO por limite" : "") + "]\n" + c);
                    orc -= c.length;
                }
                return out.join("\n\n");
            }
            modo = "auto";
        }

        if (modo === "rapida") {
            return base.slice(0, 8).map(function (x) {
                return "[" + String(x.titulo || "Fonte") + "]\n" + String(x.conteudo).slice(0, 2500);
            }).join("\n\n").slice(0, 14000);
        }

        if (modo === "completa") {
            return base.slice(0, 15).map(function (x) {
                const partes = iaPartirTexto(String(x.conteudo), IA_TRECHO_ALVO).slice(0, 4);
                return "[" + String(x.titulo || "Fonte") + "]\n" + partes.map(function (p, idx) {
                    return "(parte " + (idx + 1) + "/" + partes.length + ")\n" + p;
                }).join("\n\n");
            }).join("\n\n").slice(0, 26000);
        }

        /* Modo "auto": divide em partes e ranqueia por relevância aos termos da pergunta */
        const ampla = iaPerguntaAmpla(pn);
        const trechos = [];
        const bateTitulo = function (x) {
            const nt = iaNorm(x.titulo);
            return termos.some(function (t) { return nt.indexOf(t) !== -1; });
        };
        const ordenadas = base.slice().sort(function (a, b) { return (bateTitulo(b) ? 1 : 0) - (bateTitulo(a) ? 1 : 0); });
        ordenadas.slice(0, 16).forEach(function (x, ix) {
            const bonusTitulo = bateTitulo(x) ? 6 : 0;
            const partes = iaPartirTexto(String(x.conteudo), IA_TRECHO_ALVO);
            partes.forEach(function (p, k) {
                const passo = Math.max(1, Math.ceil(partes.length / 6));
                let score = bonusTitulo + (ampla ? (k === 0 ? 4 : (k % passo === 0 ? 1 : 0)) : 0);
                const normP = iaNorm(p);
                termos.forEach(function (t) {
                    if (normP.indexOf(t) !== -1) score += 2;
                });
                if (!termos.length && k < 2) score += 1;
                trechos.push({ ix: ix, k: k, total: partes.length, titulo: String(x.titulo || "Fonte"), texto: p, score: score });
            });
        });

        trechos.sort(function (a, b) { return b.score - a.score || a.ix - b.ix || a.k - b.k; });
        let orcamento = 18000;
        const escolhidos = [];
        for (let i = 0; i < trechos.length && orcamento > 0; i++) {
            const tr = trechos[i];
            if (tr.score <= 0 && escolhidos.length >= 2) break;
            const fatia = tr.texto.slice(0, Math.min(tr.texto.length, orcamento));
            escolhidos.push("[" + tr.titulo + " • parte " + (tr.k + 1) + "/" + tr.total + "]\n" + fatia);
            orcamento -= fatia.length;
        }
        return escolhidos.join("\n\n");
    }

    function agenteSnapshot() {
        /* catalogoAtual, fin, moeda e estoqueDe são globais do núcleo: let/const NÃO viram propriedade de window */
        let c = {}, P = [], clientes = [], finObj = {};
        try {
            c = (catalogoAtual && catalogoAtual.config) || {};
            P = (catalogoAtual && catalogoAtual.produtos) || [];
            clientes = (catalogoAtual && catalogoAtual.clientes) || [];
            finObj = fin || {};
        } catch (e) { /* núcleo ainda não carregado */ }
        const L = [
            "LOJA: " + (c.nomeLoja || "Sem nome") + (c.subtitulo ? " — " + c.subtitulo : ""),
            "PRODUTOS (" + P.length + "):"
        ];
        P.slice(0, 120).forEach(function (p) {
            let est = "-";
            try { if (typeof estoqueDe === "function") est = estoqueDe(p.id); } catch (e) { /* ignora */ }
            const prc = typeof moeda === "function" ? moeda(p.preco) : ("R$ " + Number(p.preco || 0).toFixed(2));
            L.push([p.id, p.categoria, p.nome, prc, p.controla ? "est:" + est : "-"].join(" | "));
        });
        L.push("CLIENTES: " + clientes.length + " | VENDAS PDV: " + (finObj.vendas || []).filter(vendaValida).length + " | PEDIDOS: " + (finObj.pedidos || []).length);
        if (typeof window.painelResumoVencimentos === "function") {
            try { const r = window.painelResumoVencimentos(); if (r) L.push("VENCIMENTOS: " + r); } catch (e) { /* ignora */ }
        }
        return L.join("\n");
    }


window.ERP_IA_registrarExtrator = function (def) {
    if (!def || !def.marcador || typeof def.aoConfirmar !== "function") return;
    iaExtratores = iaExtratores.filter(function (x) { return x.marcador !== def.marcador; });
    iaExtratores.push(def);
};
function iaExtrairBlocos(texto) {
    const achados = [];
    iaExtratores.forEach(function (ext) {
        const re = new RegExp("<<<" + ext.marcador + ">>>([\\s\\S]*?)<<<FIM_" + ext.marcador + ">>>", "i");
        const m = re.exec(texto);
        if (!m) return;
        let bruto = m[1].trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
        try { achados.push({ marcador: ext.marcador, dados: JSON.parse(bruto), nome: ext.nome, resolvida: null }); }
        catch (e) { console.warn("Bloco de extração malformado (" + ext.marcador + "):", e.message); }
    });
    return achados;
}



    async function iaMontarSystemPrompt(perguntaAtual, anexosAtuais) {
        const partes = [

            "Você é o assistente de IA do aristidesbp_caixa. Responda em português claro, direto e útil. Você recebe diretamente anexos de texto, imagens e PDFs enviados no chat, além das Fontes salvas no banco quando habilitadas. Para desenhos ou logos simples, você pode responder com um bloco ```svg."
        ];
        /* Vem logo no início: o texto final é cortado no fim quando há muitas Fontes */
        const temMidia = (anexosAtuais || []).some(function (a) { return a.tipo === "imagem" || a.tipo === "pdf"; });
        if (temMidia && iaExtratores.length) {
            partes.push("=== EXTRAÇÃO DE DADOS (REGRA OBRIGATÓRIA) ===\n" + iaExtratores.map(function (x) { return x.instrucaoPrompt; }).join("\n\n"));
        }
        const fontes = iaOpts.fontes ? await iaCarregarFontes() : [];
        if (fontes.length) {
            /* Instruções fixas (ex-skills): sempre inteiras, limite total de 12000 caracteres */
            let orc = 12000;
            const blocos = [];
            fontes.forEach(function (x) {
                if (!x.instrucao || x.ativo === false || orc <= 0 || !String(x.conteudo || "").trim()) return;
                const t = String(x.conteudo).slice(0, orc);
                blocos.push("[" + String(x.titulo || "Instrução") + "]\n" + t);
                orc -= t.length;
            });
            if (blocos.length) partes.push("=== INSTRUÇÕES FIXAS (SKILLS) ===\n" + blocos.join("\n\n"));
        }
        if (iaOpts.sistema) {
            partes.push("=== DADOS DO ERP ===\n" + agenteSnapshot());
        }
        if (fontes.length) {
            const consulta = fontes.filter(function (x) { return !x.instrucao; });
            const ctxFontes = iaSelecionarTrechosFontes(perguntaAtual, consulta);
            if (ctxFontes) partes.push("=== FONTES DO BANCO ===\n" + ctxFontes);
        }



        return partes.join("\n\n").slice(0, iaOpts.fontesModo === "total" ? 900000 : 42000);
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: CHAMADA AOS PROVEDORES, FALLBACK E CONTINUAÇÃO */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* Executa fetch com timeout próprio somado ao AbortSignal do usuário */
    async function iaFetchComTimeout(url, init, timeoutMs) {
        const ctrl = new AbortController(), limite = timeoutMs || 90000;
        let esgotou = false;
        const timer = setTimeout(function () { esgotou = true; ctrl.abort(); }, limite);
        const onAbort = function () { ctrl.abort(); };
        if (init && init.signal) {
            if (init.signal.aborted) ctrl.abort();
            else init.signal.addEventListener("abort", onAbort, { once: true });
        }
        try {
            const r = await fetch(url, Object.assign({}, init, { signal: ctrl.signal }));
            const corpo = await r.arrayBuffer(); /* o limite de tempo vale também para o corpo da resposta */
            return new Response(corpo.byteLength ? corpo : null, { status: r.status, statusText: r.statusText, headers: r.headers });
        } catch (e) {
            /* Demora da IA não é cancelamento do usuário: vira erro comum e a próxima conexão é tentada */
            if (esgotou && !(init && init.signal && init.signal.aborted)) throw new Error("Tempo esgotado: a IA não respondeu em " + Math.round(limite / 1000) + " s.");
            throw e;
        } finally {
            clearTimeout(timer);
            if (init && init.signal && typeof init.signal.removeEventListener === "function") {
                init.signal.removeEventListener("abort", onAbort);
            }
        }
    }

    async function iaChamarProvedor(conn, sys, msgs, signal, timeoutMs) {
        const prov = conn.provedor;
        if (prov !== "gemini" && msgs.some(function (m) { return m.audios && m.audios.length; })) throw new Error("Este modelo não aceita áudio. Use uma conexão Gemini.");
        if (prov === "gemini") {
            const base = conn.url.replace(/\/+$/, "");
            const ep = base.indexOf(":generateContent") !== -1 ? base : base + "/" + encodeURIComponent(conn.modelo) + ":generateContent";
            const contents = msgs.map(function (m) {
                const parts = [];
                m.imagens.forEach(function (im) { parts.push({ inlineData: { mimeType: im.mime, data: im.b64 } }); });
                m.pdfs.forEach(function (p) { parts.push({ inlineData: { mimeType: p.mime, data: p.b64 } }); });
                (m.audios || []).forEach(function (au) { parts.push({ inlineData: { mimeType: au.mime, data: au.b64 } }); });
                parts.push({ text: m.content });
                return { role: m.role === "assistant" ? "model" : "user", parts: parts };
            });
            const r = await iaFetchComTimeout(ep, {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-goog-api-key": conn.apiKey },
                body: JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents: contents, generationConfig: { maxOutputTokens: 8192 } }),
                signal: signal
            }, timeoutMs);
            const j = await r.json().catch(function () { return {}; });
            if (!r.ok) throw new Error("HTTP " + r.status + ": " + ((j.error && j.error.message) || r.statusText));
            const cand = (j.candidates && j.candidates[0]) || {};
            const ps = (cand.content && cand.content.parts) || [];
            const trunc = cand.finishReason === "MAX_TOKENS";
            return { texto: ps.map(function (p) { return p.text || ""; }).join("") || "Sem resposta textual.", truncada: trunc };
        }

        if (prov === "claude") {
            const r = await iaFetchComTimeout(conn.url || "https://api.anthropic.com/v1/messages", {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-api-key": conn.apiKey, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
                body: JSON.stringify({
                    model: conn.modelo, max_tokens: 8192, system: sys,
                    messages: msgs.map(function (m) {
                        const role = m.role === "assistant" ? "assistant" : "user";
                        if (!m.imagens.length && !m.pdfs.length) return { role: role, content: m.content };
                        const bl = [];
                        m.imagens.forEach(function (im) { bl.push({ type: "image", source: { type: "base64", media_type: im.mime, data: im.b64 } }); });
                        m.pdfs.forEach(function (p) { bl.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: p.b64 } }); });
                        bl.push({ type: "text", text: m.content });
                        return { role: role, content: bl };
                    })
                }),
                signal: signal
            }, timeoutMs);
            const j = await r.json().catch(function () { return {}; });
            if (!r.ok) throw new Error("HTTP " + r.status + ": " + ((j.error && j.error.message) || r.statusText));
            const trunc = j.stop_reason === "max_tokens";
            const txt = Array.isArray(j.content) ? j.content.filter(function (b) { return b.type === "text"; }).map(function (b) { return b.text; }).join("\n") : "Sem resposta textual.";
            return { texto: txt, truncada: trunc };
        }

        const apiMsgs = [{ role: "system", content: sys }].concat(msgs.map(function (m) {
            const role = m.role === "assistant" ? "assistant" : "user";
            if (!m.imagens.length) return { role: role, content: m.content };
            const ps = [{ type: "text", text: m.content }];
            m.imagens.forEach(function (im) { ps.push({ type: "image_url", image_url: { url: im.dataUrl } }); });
            return { role: role, content: ps };
        }));
        const r = await iaFetchComTimeout(conn.url || "https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": "Bearer " + conn.apiKey },
            /* a OpenAI trocou o nome do limite; os compatíveis seguem com o antigo */
            body: JSON.stringify(Object.assign({ model: conn.modelo, messages: apiMsgs }, prov === "openai" ? { max_completion_tokens: 8192 } : { max_tokens: 8192 })),
            signal: signal
        }, timeoutMs);
        const j = await r.json().catch(function () { return {}; });
        if (!r.ok) throw new Error("HTTP " + r.status + ": " + ((j.error && j.error.message) || r.statusText));
        const ch = (j.choices && j.choices[0]) || {};
        const trunc = ch.finish_reason === "length";
        return { texto: (ch.message && ch.message.content) || "Sem resposta textual.", truncada: trunc };
    }

    /* Aplica pausa diferenciada: cota/limite aguarda mais tempo que falha temporária */
    function iaMarcarBloqueio(conn, err) {
        const msg = String((err && err.message) || "").toLowerCase();
        const eCota = /429|quota|resource_exhausted|rate limit|billing|insufficient/.test(msg);
        conn.bloqueadoAte = Date.now() + (eCota ? 12 * 60000 : 3 * 60000);
    }

    /* Estimativa de tamanho (em caracteres) que cada provedor aguenta numa chamada.
       Valores conservadores e aproximados; uma conexão pode definir c.limiteCtx para ajustar. */
    function iaLimiteCtx(c) {
        if (c && Number(c.limiteCtx) > 0) return Number(c.limiteCtx);
        const p = c && c.provedor, m = String((c && c.modelo) || "").toLowerCase();
        if (p === "gemini") return 700000;
        if (p === "claude") return 450000;
        if (p === "grok") return 300000;
        if (p === "openai") return /gpt-4o|gpt-4\.1|gpt-5|^o\d/.test(m) ? 350000 : 40000;
        if (p === "deepseek") return 180000;
        if (p === "mistral") return 100000;
        if (p === "openrouter") return 100000;
        if (p === "sambanova") return 40000;
        if (p === "cerebras") return 24000;
        if (p === "groq") return 20000;
        return 50000;
    }

    function iaTamanhoPayload(sys, msgs) {
        let n = String(sys || "").length;
        (msgs || []).forEach(function (m) { n += String((m && m.content) || "").length; });
        return n;
    }

    /* Troca automaticamente de modelo/conexão quando houver erro ou bloqueio temporário */
    async function iaChamarComFallback(connIni, sys, msgs, signal, rotuloExtra) {
        let fila = [connIni];
        let grande = false;
        if (iaOpts.autoTroca && iaHubState.conexoes.length > 1) {
            /* Ranking: a conexão escolhida tenta primeiro; se falhar, entram os modelos ATIVOS (não pausados) do mais capacitado
               para o menos capacitado na função da tarefa (contexto longo, código ou geral). Sem nota ainda = ordem de cadastro. */
            const funcao = iaDetectarFuncao(sys, msgs);
            const outros = iaOrdenarPorRank(iaHubState.conexoes.filter(function (c) { return c.id !== connIni.id && iaTipoDe(c) === "texto" && !c.pausada; }), funcao);
            const ord = (connIni.pausada ? [] : [connIni]).concat(outros);
            fila = ord.filter(function (c) { return !iaBloqueada(c); }).concat(ord.filter(iaBloqueada)).slice(0, IA_MAX_TENTATIVAS);
            if (!fila.length) fila = [connIni];
            /* Pedido grande: pula modelos que não comportam o tamanho (em vez de falhar e bloqueá-los) */
            const tam = iaTamanhoPayload(sys, msgs);
            const cabem = fila.filter(function (c) { return iaLimiteCtx(c) >= tam; });
            if (cabem.length) { grande = cabem.length < fila.length; fila = cabem; }
        }
        if (msgs.some(function (m) { return m.audios && m.audios.length; })) {
            fila = fila.filter(function (c) { return c.provedor === "gemini" && iaTipoDe(c) === "texto"; });
            if (!fila.length) throw new Error("Para enviar áudio é preciso uma conexão Gemini. Selecione uma (ou ative a troca automática de modelo) na aba 🤖 Agente de IA.");
        }
        let ultErro = null, mudouEstado = false;
        for (let k = 0; k < fila.length; k++) {
            const c = fila[k];
            if (signal && signal.aborted) {
                const ab = new Error("Aborted");
                ab.name = "AbortError";
                throw ab;
            }
            try {
                iaStatus((rotuloExtra || "⏳ Consultando") + (grande ? " (contexto grande)" : "") + " " + c.nome + " (" + c.modelo + ")" + (k ? " [" + (k + 1) + "/" + fila.length + "]" : "") + "...");
                const r = await iaChamarProvedor(c, sys, msgs, signal, 90000);
                if (!r.texto || r.texto === "Sem resposta textual.") throw new Error("Modelo respondeu vazio.");
                if (c.bloqueadoAte) { delete c.bloqueadoAte; mudouEstado = true; }
                if (c.id !== iaHubState.ativaId) { iaHubState.ativaId = c.id; mudouEstado = true; }
                if (mudouEstado) await iaSalvarHub();
                return { texto: r.texto, conn: c, truncada: !!r.truncada };
            } catch (e) {
                if (e && (e.name === "AbortError" || (signal && signal.aborted))) throw e;
                ultErro = e;
                iaMarcarBloqueio(c, e);
                mudouEstado = true;
            }
        }
        if (mudouEstado) await iaSalvarHub();
        throw ultErro || new Error("Todas as conexões falharam.");
    }

    /* Continua automaticamente se a resposta for cortada por limite de tokens ou cerca ``` aberta */
    async function iaCompletarResposta(sys, msgs, primeira, signal) {
        const cercas = function (t) { return (String(t || "").match(/^\s*```/gm) || []).length; };
        let texto = primeira.texto;
        let usada = primeira.conn;
        let trunc = primeira.truncada;
        let n = 0;

        while (n < IA_MAX_CONT && (trunc || (cercas(texto) % 2 === 1 && texto.length > 2500))) {
            n++;
            const m2 = msgs.concat([
                { role: "assistant", content: texto, imagens: [], pdfs: [] },
                { role: "user", content: "Continue EXATAMENTE de onde parou, sem repetir o que já foi escrito e sem introdução.", imagens: [], pdfs: [] }
            ]);
            const r2 = await iaChamarComFallback(usada, sys, m2, signal, "✍️ Continuando (" + (n + 1) + ")");
            let add = r2.texto;
            if (cercas(texto) % 2 === 1) add = add.replace(/^\s*```[a-z0-9_+-]*\n/i, "");
            if (!add.trim() || add.trim().length < 15) break;
            texto += add;
            usada = r2.conn;
            trunc = !!r2.truncada;
        }
        return { texto: texto, conn: usada };
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6B: RANKING DE MODELOS POR CAPACIDADE   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* Notas ficam por MODELO (provedor + modelo) na tabela "ranking" do IndexedDB erp_abp_agente_chat; contas repetidas do mesmo modelo dividem a nota.
       Em cada conexão só existe c.pausada (true = fora da troca automática; escolha do usuário). O ranking só ORDENA, nunca bloqueia um modelo. */
    const IA_RANK_CATS = [
        { id: "geral", nome: "Geral (texto: média de contexto e código)", ico: "🏆" },
        { id: "contexto", nome: "Contextos longos", ico: "📜" },
        { id: "codigo", nome: "Código que funciona", ico: "💻" },
        { id: "imagem", nome: "Geração de imagens", ico: "🖼️" },
        { id: "video", nome: "Geração de vídeos", ico: "🎬" },
        { id: "audio", nome: "Geração de áudio", ico: "🔊" },
        { id: "outros", nome: "Outros (sem nota: embeddings, moderação, transcrição)", ico: "🗂️" }
    ];
    const IA_RANK_LIMITE_REF = 700000;          /* contexto de referência (caracteres) que vale 100% no peso do teste de contexto */
    const IA_RANK_GRANDE = 60000;               /* payload maior que isto (caracteres) é tratado como tarefa de contexto longo */
    const IA_RANK_PERIGO = /while\s*\(\s*(true|1)\s*\)|for\s*\(\s*;\s*;\s*\)|\bfetch\s*\(|XMLHttpRequest|WebSocket|importScripts|\beval\s*\(|new\s+Function\b/;
    let iaRankCat = "geral";                    /* só escolhe QUAL ranking aparece na tela; o teste sempre cobre tudo */
    let iaRankTestando = false;
    let iaRankCtrl = null;
    let iaRankSemCota = new Set();              /* contas que estouraram a cota durante o teste em andamento */
    let iaRankTab = new Map();                  /* cache da tabela "ranking" (IndexedDB erp_abp_agente_chat): chave "provedor|modelo" -> { chave, provedor, modelo, rank:{cat:{nota,...}}, atualizadoEm } */

    /* Modelos idênticos (mesmo provedor + mesmo modelo, mesmo com chaves/contas diferentes) formam UM grupo e dividem a mesma nota */
    function iaRankChave(c) { return (String((c && c.provedor) || "") + "|" + String((c && c.modelo) || "").replace(/^models\//i, "")).toLowerCase().trim(); }

    /* Em quais categorias um modelo disputa (pelo tipo detectado); [] = não entra no ranking (embeddings, moderação, transcrição) */
    function iaRankCategoriasDe(c) {
        const t = iaTipoDe(c);
        if (t === "texto") return ["contexto", "codigo"];
        if (t === "imagem") return ["imagem"];
        if (t === "video") return ["video"];
        if ((t === "audio" || t === "musica") && !/whisper|transcri|stt|asr/i.test(String(c.modelo || ""))) return ["audio"];
        return [];
    }

    function iaRankDaCategoria(catId) {
        if (catId === "outros") return iaHubState.conexoes.filter(function (c) { return !iaRankCategoriasDe(c).length; });
        const cat = catId === "geral" ? "contexto" : catId;
        return iaHubState.conexoes.filter(function (c) { return iaRankCategoriasDe(c).indexOf(cat) !== -1; });
    }

    /* Grupos (modelo único + suas contas). Sem catId = todos os modelos que entram no ranking */
    function iaRankGrupos(catId) {
        const mapa = new Map();
        (catId ? iaRankDaCategoria(catId) : iaHubState.conexoes.filter(function (c) { return iaRankCategoriasDe(c).length; })).forEach(function (c) {
            const k = iaRankChave(c);
            if (!mapa.has(k)) mapa.set(k, { chave: k, provedor: c.provedor, modelo: c.modelo, cats: iaRankCategoriasDe(c), conns: [] });
            mapa.get(k).conns.push(c);
        });
        return Array.from(mapa.values());
    }

    /* ---- Tabela "ranking" no IndexedDB (banco do módulo; não guarda chave de API, só provedor, modelo e notas) ---- */
    async function iaRankCarregar() {
        try {
            const d = await iaConvAbrirDb();
            const lista = await new Promise(function (ok, no) {
                const rq = d.transaction(["ranking"], "readonly").objectStore("ranking").getAll();
                rq.onsuccess = function () { ok(rq.result || []); }; rq.onerror = function () { no(rq.error); };
            });
            iaRankTab = new Map();
            lista.forEach(function (r) { if (r && r.chave) iaRankTab.set(r.chave, r); });
        } catch (e) { /* sem tabela: o ranking começa vazio e a troca segue a ordem de cadastro */ }
    }

    async function iaRankGravarDb(rec) {
        const d = await iaConvAbrirDb();
        await new Promise(function (ok, no) {
            const tx = d.transaction(["ranking"], "readwrite");
            tx.objectStore("ranking").put(rec);
            tx.oncomplete = ok; tx.onerror = function () { no(tx.error || new Error("Falha ao gravar o ranking.")); };
        });
    }

    /* Grava (mescla) o resultado de um modelo numa categoria; os demais modelos e categorias ficam como estavam.
       Um erro NUNCA apaga uma nota boa que já existia: só anota o último erro. */
    async function iaRankSalvarResultado(g, cat, res) {
        const rec = iaRankTab.get(g.chave) || { chave: g.chave, provedor: g.provedor, modelo: g.modelo, rank: {} };
        const ant = rec.rank[cat];
        if (res.nota === null && ant && typeof ant.nota === "number") { ant.ultimoErro = res.erro || "sem resultado"; ant.ultimoErroEm = res.em; }
        else rec.rank[cat] = res;
        rec.atualizadoEm = Date.now();
        iaRankTab.set(g.chave, rec);
        await iaRankGravarDb(rec);
    }

    /* Nota 0-100 do MODELO (todas as contas dele) na categoria; null = nunca testado ou teste sem resultado. "geral" = média de contexto e código */
    function iaNotaChave(chave, catId) {
        if (catId === "geral") {
            const v = [iaNotaChave(chave, "contexto"), iaNotaChave(chave, "codigo")].filter(function (x) { return x !== null; });
            return v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null;
        }
        const rec = iaRankTab.get(chave), r = rec && rec.rank && rec.rank[catId];
        return r && typeof r.nota === "number" && isFinite(r.nota) ? r.nota : null;
    }
    function iaNotaRank(c, catId) { return iaNotaChave(iaRankChave(c), catId); }
    function iaRankRegCat(chave, catId) { const rec = iaRankTab.get(chave); return rec && rec.rank ? rec.rank[catId] : null; }

    /* Do melhor para o pior: nota maior primeiro; empate = resposta mais rápida; contas do mesmo modelo ficam juntas; sem nota vai para o fim.
       NÃO exclui ninguém: modelo sem nota ou com nota baixa continua na fila, só que mais atrás. */
    function iaOrdenarPorRank(lista, catId) {
        const cat = catId === "geral" ? "contexto" : catId;
        const tempo = function (c) { const r = iaRankRegCat(iaRankChave(c), cat); return r && isFinite(r.ms) ? r.ms : Infinity; };
        const primeiro = {};
        lista.forEach(function (c, i) { const k = iaRankChave(c); if (primeiro[k] === undefined) primeiro[k] = i; });
        return lista.map(function (c, i) { return { c: c, i: i, n: iaNotaRank(c, catId), p: primeiro[iaRankChave(c)] }; }).sort(function (a, b) {
            const na = a.n === null ? -1 : a.n, nb = b.n === null ? -1 : b.n;
            if (nb !== na) return nb - na;
            const ta = tempo(a.c), tb = tempo(b.c);
            if (ta !== tb) return ta < tb ? -1 : 1;
            if (a.p !== b.p) return a.p - b.p;      /* contas do mesmo modelo ficam juntas (se uma bater na cota, a outra entra em seguida) */
            return a.i - b.i;
        }).map(function (x) { return x.c; });
    }

    /* Descobre que tipo de tarefa a chamada é, para a troca automática usar o ranking certo */
    function iaDetectarFuncao(sys, msgs) {
        if (iaTamanhoPayload(sys, msgs) > IA_RANK_GRANDE) return "contexto";
        const ult = msgs && msgs.length ? String(msgs[msgs.length - 1].content || "") : "";
        if (/```|\b(c[óo]digo|fun[çc][ãa]o|script|bug|html|css|javascript|python|sql|api|classe|componente|refator|corrij|implement)/i.test(ult)) return "codigo";
        return "geral";
    }

    /* Melhor modelo ATIVO da categoria (para outros módulos): window.agenteMelhorModelo("imagem") */
    window.agenteMelhorModelo = function (catId) {
        const lista = iaOrdenarPorRank(iaRankDaCategoria(catId).filter(function (c) { return !c.pausada && !iaBloqueada(c); }), catId);
        const c = lista[0];
        return c ? { id: c.id, nome: c.nome, provedor: c.provedor, modelo: c.modelo, nota: iaNotaRank(c, catId) } : null;
    };

    /* Estimativa por nome (só para imagem/vídeo/áudio, onde o teste não gera mídia): versão maior e sufixos "pro/ultra" sobem; "fast/lite/mini" descem */
    function iaRankPontosNome(id) {
        const s = String(id || "").toLowerCase();
        let n = 50;
        const m = /(\d+(?:\.\d+)?)/.exec(s.replace(/\d{6,}/g, ""));
        if (m && Number(m[1]) < 20) n += Math.min(20, Number(m[1]) * 4);
        if (/ultra|\bpro\b|-pro|max|opus|large|\bhd\b|quality|premium/.test(s)) n += 15;
        if (/fast|lite|mini|small|nano|turbo|flash|instant|schnell/.test(s)) n -= 12;
        return Math.max(1, Math.min(100, Math.round(n)));
    }

    /* MÉTODO DE NOTA (texto): 85% desempenho (acertos no teste) + 15% entrega (rapidez: até 3 s = 100, 60 s ou mais = 0; resposta cortada = 0).
       Resposta errada (desempenho 0) fica com nota 0, por mais rápida que seja. */
    function iaRankNota(q, ms, truncada) {
        if (!(q > 0)) return { nota: 0, q: 0, vel: 0 };
        const vel = truncada ? 0 : ms <= 3000 ? 100 : ms >= 60000 ? 0 : 100 * (1 - (ms - 3000) / 57000);
        return { nota: Math.round(q * 0.85 + vel * 0.15), q: Math.round(q), vel: Math.round(vel) };
    }

    function iaRankMsg(texto) { return [{ role: "user", content: texto, imagens: [], pdfs: [], audios: [] }]; }

    /* ---- Teste 1: contexto longo (duas "agulhas" escondidas num texto grande) ---- */
    function iaRankMontarContexto(tamanho) {
        const rnd = function () { return String(Math.floor(1000 + Math.random() * 9000)); };
        const A = "COFRE-A-" + rnd(), B = "COFRE-B-" + rnd();
        const frases = ["O estoque do galpão foi conferido e não houve divergência.", "A entrega seguiu a rota padrão sem atrasos.", "O fornecedor confirmou o prazo de reposição.", "A equipe registrou a venda no caixa normalmente.", "O cliente pediu a segunda via do comprovante."];
        const linhas = []; let tam = 0, i = 0, a = false, b = false;
        while (tam < tamanho || !a || !b) {
            i++;
            let l = "Registro " + String(i).padStart(5, "0") + ": " + frases[i % frases.length];
            if (!a && tam >= tamanho * 0.25) { l += " O código do cofre A é " + A + "."; a = true; }
            if (!b && tam >= tamanho * 0.85) { l += " O código do cofre B é " + B + "."; b = true; }
            linhas.push(l); tam += l.length + 1;
        }
        return { texto: linhas.join("\n"), A: A, B: B };
    }

    async function iaRankTestarContexto(c, capChars, signal) {
        const lim = iaLimiteCtx(c);
        const tam = Math.max(4000, Math.min(capChars, Math.floor(lim * 0.6)));
        const ctx = iaRankMontarContexto(tam);
        const t0 = Date.now();
        const r = await iaChamarProvedor(c, "Você responde com precisão, usando somente o texto recebido.", iaRankMsg(ctx.texto + "\n\nPergunta: quais são os códigos dos cofres A e B? Responda somente os dois códigos, separados por vírgula."), signal, 120000);
        const ms = Date.now() - t0;
        const out = String(r.texto || "").toUpperCase();
        const acertos = (out.indexOf(ctx.A) !== -1 ? 1 : 0) + (out.indexOf(ctx.B) !== -1 ? 1 : 0);
        /* Acerto no teste (0-100%) × peso da capacidade declarada: 50 + 50 × (limite do modelo / 700 mil caracteres) */
        const peso = 50 + 50 * Math.min(1, lim / IA_RANK_LIMITE_REF);
        const k = iaRankNota(acertos / 2 * peso, ms, r.truncada);
        return { nota: k.nota, ms: ms, origem: "medido", detalhe: acertos + "/2 códigos achados em " + Math.round(ctx.texto.length / 1000) + " mil caracteres • desempenho " + k.q + " (peso do limite " + Math.round(peso) + "%) • entrega " + k.vel };
    }

    /* ---- Teste 2: código que funciona (o código gerado é EXECUTADO num iframe isolado) ---- */
    const IA_RANK_CODIGO_PROMPT = "Escreva em JavaScript puro (sem bibliotecas, sem import/export, sem rede, sem tocar na página) estas 3 funções e entregue tudo em UM único bloco ```js:\n" +
        "1) ordenarPorFrequencia(arr): recebe um array de números e devolve os valores SEM repetição, do mais frequente para o menos frequente; em empate, o menor valor primeiro.\n" +
        "2) compactarIntervalos(arr): recebe um array de inteiros (pode estar fora de ordem e ter repetidos) e devolve um array de strings com os intervalos consecutivos, ex.: [1,2,3,5,7,8] => [\"1-3\",\"5\",\"7-8\"].\n" +
        "3) parentesesValidos(s): recebe uma string e devolve true se todos os (), [] e {} estão balanceados e na ordem certa; senão false. String vazia é true.\n" +
        "Responda somente com o bloco de código.";
    const IA_RANK_CODIGO_CASOS = [
        ["ordenarPorFrequencia", [[3, 1, 3, 2, 2, 3]], [3, 2, 1]],
        ["ordenarPorFrequencia", [[5, 5, 4, 4, 1]], [4, 5, 1]],
        ["ordenarPorFrequencia", [[]], []],
        ["compactarIntervalos", [[1, 2, 3, 5, 7, 8]], ["1-3", "5", "7-8"]],
        ["compactarIntervalos", [[3, 1, 2, 2]], ["1-3"]],
        ["compactarIntervalos", [[]], []],
        ["compactarIntervalos", [[9]], ["9"]],
        ["parentesesValidos", ["([]{})"], true],
        ["parentesesValidos", ["([)]"], false],
        ["parentesesValidos", [""], true],
        ["parentesesValidos", ["(("], false],
        ["parentesesValidos", ["]"], false]
    ];

    /* Roda o código em <iframe sandbox="allow-scripts"> (origem opaca: sem acesso ao banco, à sessão nem à página). Resultado por postMessage. */
    function iaRankRodarCodigo(codigo, timeoutMs) {
        return new Promise(function (resolve) {
            const tag = "rk" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
            const limpo = String(codigo || "").replace(/^\s*export\s+default\s+/gm, "").replace(/^\s*export\s+/gm, "").replace(/<\/(script)/gi, "<\\/$1");
            const nomes = []; IA_RANK_CODIGO_CASOS.forEach(function (k) { if (nomes.indexOf(k[0]) === -1) nomes.push(k[0]); });
            /* "typeof nome" enxerga também const/let globais (que não viram propriedade de window) */
            const tabela = nomes.map(function (n) { return JSON.stringify(n) + ':(typeof ' + n + '==="function"?' + n + ':null)'; }).join(",");
            const pre = 'var module={exports:{}};var exports=module.exports;var require=function(){throw new Error("require indisponível no teste")};window.__erroCodigo="";window.onerror=function(m){window.__erroCodigo=String(m).slice(0,160);return true};';
            const arn = '(function(){var F={' + tabela + '},casos=' + JSON.stringify(IA_RANK_CODIGO_CASOS) + ',ok=0,falhas=[];' +
                'casos.forEach(function(c){try{var f=F[c[0]];if(!f)throw new Error("função "+c[0]+" não existe");var r=f.apply(null,JSON.parse(JSON.stringify(c[1])));if(JSON.stringify(r)===JSON.stringify(c[2]))ok++;else falhas.push(c[0]+" devolveu "+String(JSON.stringify(r)).slice(0,40));}catch(e){falhas.push(c[0]+": "+String(e&&e.message).slice(0,60));}});' +
                'parent.postMessage({tag:' + JSON.stringify(tag) + ',ok:ok,total:casos.length,falhas:falhas.slice(0,3),erroCodigo:window.__erroCodigo},"*");})();';
            const fr = document.createElement("iframe");
            fr.setAttribute("sandbox", "allow-scripts");
            fr.setAttribute("aria-hidden", "true");
            fr.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;border:0;visibility:hidden";
            let fim = false, tmr = null;
            const fechar = function (res) {
                if (fim) return; fim = true;
                clearTimeout(tmr); window.removeEventListener("message", ouvir);
                try { fr.remove(); } catch (e) { /* já removido */ }
                resolve(res);
            };
            const ouvir = function (ev) {
                if (ev.source !== fr.contentWindow || !ev.data || ev.data.tag !== tag) return;
                fechar({ ok: Number(ev.data.ok) || 0, total: Number(ev.data.total) || IA_RANK_CODIGO_CASOS.length, falhas: Array.isArray(ev.data.falhas) ? ev.data.falhas.map(String) : [], erroCodigo: String(ev.data.erroCodigo || "") });
            };
            window.addEventListener("message", ouvir);
            tmr = setTimeout(function () { fechar({ timeout: true, ok: 0, total: IA_RANK_CODIGO_CASOS.length, falhas: [], erroCodigo: "" }); }, timeoutMs || 8000);
            /* Página própria e isolada (sandbox): a CSP do sistema não aceita script embutido */
            fr.onload = function () { if (fr.contentWindow) fr.contentWindow.postMessage({ scripts: [pre, limpo, arn] }, "*"); };
            fr.src = "sandbox_ia.html";
            document.body.appendChild(fr);
        });
    }

    async function iaRankTestarCodigo(c, signal) {
        const t0 = Date.now();
        const r = await iaChamarProvedor(c, "Você é um programador JavaScript preciso e objetivo.", iaRankMsg(IA_RANK_CODIGO_PROMPT), signal, 90000);
        const ms = Date.now() - t0;
        const txt = String(r.texto || "");
        const m = /```(?:js|javascript|jsx)?[ \t]*\r?\n([\s\S]*?)```/i.exec(txt);
        const cod = m ? m[1] : txt;
        if (!/\bfunction\b|=>/.test(cod)) return { nota: 0, ms: ms, origem: "medido", detalhe: "a resposta não trouxe código" };
        if (IA_RANK_PERIGO.test(cod)) return { nota: null, ms: ms, origem: "erro", erro: "teste não executado: o código usa laço infinito, rede ou eval (bloqueado por segurança). Rode o teste de novo." };
        const res = await iaRankRodarCodigo(cod, 8000);
        if (res.timeout) return { nota: 0, ms: ms, origem: "medido", detalhe: "o código não terminou em 8 s" };
        const detalhe = res.ok + "/" + res.total + " casos corretos" + (res.erroCodigo ? " • erro: " + res.erroCodigo : (res.falhas.length ? " • " + res.falhas[0] : ""));
        const k = iaRankNota(res.ok / res.total * 100, ms, r.truncada);
        return { nota: k.nota, ms: ms, origem: "medido", detalhe: detalhe + " • desempenho " + k.q + " • entrega " + k.vel };
    }

    /* ---- Teste 3: imagem / vídeo / áudio (só verifica que o modelo existe e responde; a nota é estimada pelo nome) ---- */
    async function iaRankProbarMidia(c, signal) {
        if (c.provedor === "claude") throw new Error("Este provedor não gera mídia.");
        let url, headers;
        if (c.provedor === "gemini") {
            let base = String(c.url || "").split(":generateContent")[0].replace(/\/+$/, "");
            if (/\/models\/[^/]+$/.test(base)) base = base.replace(/\/[^/]+$/, "");
            url = base + "/" + encodeURIComponent(c.modelo); headers = { "x-goog-api-key": c.apiKey };
        } else {
            url = String(c.url || "").replace(/\/chat\/completions\/?$/, "/models/" + encodeURIComponent(c.modelo)); headers = { "Authorization": "Bearer " + c.apiKey };
        }
        if (!iaUrlOk(url)) throw new Error("URL inválida para verificar o modelo.");
        const t0 = Date.now();
        const r = await iaFetchComTimeout(url, { method: "GET", headers: headers, signal: signal }, 30000);
        const j = await r.json().catch(function () { return {}; });
        if (!r.ok) throw new Error("HTTP " + r.status + ": " + ((j.error && j.error.message) || r.statusText));
        return { nota: iaRankPontosNome(c.modelo), ms: Date.now() - t0, origem: "estimado", detalhe: "modelo acessível; nota estimada pelo nome (a qualidade da mídia não é medida)" };
    }

    /* ---- Execução do teste (um botão só: testa TODOS os modelos, cada modelo repetido uma vez só) ---- */
    function iaRankStatus(t) { const el = gid("ia-rank-status"); if (el) el.textContent = t || ""; }

    function iaRankBotoes() {
        const b = gid("ia-rank-testar"); if (b) b.disabled = iaRankTestando;
        const bp = gid("ia-rank-parar"); if (bp) bp.disabled = !iaRankTestando;
    }

    /* Janela de escolha (sem botão "bloquear"): devolve o id do botão tocado */
    function iaRankPerguntar(linhas, botoes) {
        return new Promise(function (ok) {
            const ov = document.createElement("div");
            ov.style.cssText = "position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px";
            const cx = document.createElement("div");
            cx.style.cssText = "background:#fff;border-radius:12px;max-width:400px;width:100%;padding:16px;max-height:90vh;overflow-y:auto;font-size:13px;line-height:1.5;color:#1f2937";
            linhas.forEach(function (t, i) { const p = document.createElement("p"); p.style.margin = i ? "6px 0 0" : "0"; if (i === 0) p.style.fontWeight = "700"; p.textContent = t; cx.appendChild(p); });
            const bx = document.createElement("div"); bx.style.cssText = "display:flex;flex-direction:column;gap:8px;margin-top:14px";
            botoes.forEach(function (bt) {
                const e = document.createElement("button"); e.type = "button"; e.textContent = bt.rotulo;
                e.style.cssText = "border:0;border-radius:8px;padding:10px 12px;font-size:13px;font-weight:700;color:#fff;cursor:pointer;background:" + (bt.cor || "#475569");
                e.onclick = function () { ov.remove(); ok(bt.id); };
                bx.appendChild(e);
            });
            cx.appendChild(bx); ov.appendChild(cx); document.body.appendChild(ov);
        });
    }

    /* Nota por velocidade/erro de cota: só nesses casos vale tentar a próxima conta do mesmo modelo */
    const IA_RANK_ERRO_CONTA = /401|403|429|quota|billing|insufficient|rate limit|resource_exhausted|api key|unauthorized/i;

    async function iaRankTestarGrupo(g, cat, cap, sig) {
        const reps = g.conns.filter(function (c) { return !c.pausada; });
        /* contas que já estouraram a cota neste teste (ou estão em espera) ficam por último, para não gastar tentativa à toa */
        const ruim = function (c) { return (iaRankSemCota.has(c.id) ? 2 : 0) + (iaBloqueada(c) ? 1 : 0); };
        reps.sort(function (a, b) { return ruim(a) - ruim(b); });
        let ultErro = null;
        for (let i = 0; i < reps.length && i < 3; i++) {
            const c = reps[i];
            try {
                const res = cat === "contexto" ? await iaRankTestarContexto(c, cap, sig) : cat === "codigo" ? await iaRankTestarCodigo(c, sig) : await iaRankProbarMidia(c, sig);
                res.conta = c.nome;
                return res;
            } catch (e) {
                if (e && (e.name === "AbortError" || sig.aborted)) throw e;
                ultErro = e;
                if (!IA_RANK_ERRO_CONTA.test(String((e && e.message) || ""))) break;
                iaRankSemCota.add(c.id);   /* erro do modelo (não da conta): outra conta daria o mesmo */
            }
        }
        return { nota: null, origem: "erro", erro: String((ultErro && ultErro.message) || ultErro || "sem resposta").slice(0, 220) };
    }

    async function iaRankExecutar() {
        if (iaRankTestando) return;
        const cap = Number((gid("ia-rank-tam") || {}).value) || 20000;
        const ativas = iaHubState.conexoes.filter(function (c) { return !c.pausada; }).length, pausadas = iaHubState.conexoes.length - ativas;
        const grupos = iaRankGrupos().filter(function (g) { return g.conns.some(function (c) { return !c.pausada; }); });
        const pares = [];
        grupos.forEach(function (g) { g.cats.forEach(function (cat) { pares.push({ g: g, cat: cat, tem: iaNotaChave(g.chave, cat) !== null }); }); });
        if (!pares.length) return mostrarAlerta("Nenhum modelo ativo para testar.", "erro");
        const comNota = pares.filter(function (p) { return p.tem; }).length, novos = pares.length - comNota;
        const txt = function (lista) { return lista.filter(function (p) { return p.cat === "contexto" || p.cat === "codigo"; }).length; };
        const linhas = [
            "Testar ranking",
            "Conexões: " + ativas + " ativa(s) e " + pausadas + " pausada(s). Pausadas não são testadas (não gastam cota).",
            "Modelos distintos: " + grupos.length + ". Contas repetidas do mesmo modelo são testadas uma vez só e dividem a nota.",
            "Testes: " + pares.length + " (" + comNota + " já com nota, " + novos + " novos ou sem nota).",
            "Os testes de texto fazem chamadas reais (contexto: até ~" + Math.round(cap / 1000) + " mil caracteres por modelo). O teste só classifica: nenhum modelo é bloqueado."
        ];
        const botoes = [];
        if (comNota && novos) botoes.push({ id: "novos", rotulo: "➕ Só os novos / sem nota (" + novos + " testes, ~" + txt(pares.filter(function (p) { return !p.tem; })) + " chamadas de texto)", cor: "#15803d" });
        if (comNota) botoes.push({ id: "todos", rotulo: "🔁 Incluir os já testados e refazer tudo (" + pares.length + " testes, ~" + txt(pares) + " chamadas de texto)", cor: "#1d4ed8" });
        else botoes.push({ id: "todos", rotulo: "🧪 Iniciar (" + pares.length + " testes, ~" + txt(pares) + " chamadas de texto)", cor: "#15803d" });
        botoes.push({ id: "cancelar", rotulo: "Cancelar", cor: "#64748b" });
        if (comNota && !novos) linhas.push("Todos os modelos ativos já têm nota. Refazer só se quiser atualizar.");
        const esc1 = await iaRankPerguntar(linhas, botoes);
        if (esc1 === "cancelar") return;
        const alvo = esc1 === "novos" ? pares.filter(function (p) { return !p.tem; }) : pares;

        iaRankSemCota = new Set();
        iaRankTestando = true; iaRankCtrl = new AbortController(); iaRankBotoes();
        if (typeof window.iaAtividadeIniciar === "function") window.iaAtividadeIniciar();
        const sig = iaRankCtrl.signal;
        let feitos = 0, semNota = 0;
        try {
            for (let i = 0; i < alvo.length; i++) {
                if (sig.aborted) break;
                const g = alvo[i].g, cat = alvo[i].cat;
                if (!g.conns.some(function (c) { return !c.pausada && iaHubState.conexoes.indexOf(c) !== -1; })) continue;   /* pausado/excluído durante o teste */
                iaRankStatus("🧪 " + (i + 1) + "/" + alvo.length + " • " + cat + " • " + g.modelo + " (" + g.provedor + ")...");
                let res;
                try { res = await iaRankTestarGrupo(g, cat, cap, sig); }
                catch (e) { if (e && (e.name === "AbortError" || sig.aborted)) break; res = { nota: null, origem: "erro", erro: String((e && e.message) || e).slice(0, 220) }; }
                res.em = Date.now();
                if (res.nota === null) semNota++;
                await iaRankSalvarResultado(g, cat, res); feitos++;
                iaRenderizarRanking();
                await new Promise(function (ok) { setTimeout(ok, 300); });   /* respiro entre chamadas (evita 429) */
            }
        } finally {
            iaRankTestando = false; iaRankCtrl = null; iaRankBotoes();
            if (typeof window.iaAtividadeFinalizar === "function") window.iaAtividadeFinalizar();
        }
        iaRankStatus((sig.aborted ? "⏹ Parado. " : "✅ Concluído. ") + feitos + " teste(s) gravado(s) e mesclados ao ranking" + (semNota ? "; " + semNota + " sem nota (motivo na lista, nenhum modelo foi bloqueado)" : "") + ".");
        iaRenderizarRanking();
    }

    /* ---- Lista do ranking: UMA linha por modelo; embaixo, as contas dele com ✅ Ativo / ⏸ Pausado ao lado do ✕ excluir ---- */
    function iaRenderizarRanking() {
        const box = gid("ia-rank-lista");
        if (!box) return;
        const ativas = iaHubState.conexoes.filter(function (c) { return !c.pausada; }).length, pausadas = iaHubState.conexoes.length - ativas;
        const todos = iaRankGrupos(), repetidos = todos.reduce(function (s, g) { return s + g.conns.length - 1; }, 0);
        const ct = gid("ia-rank-contagem");
        if (ct) ct.innerHTML = '🔑 Conexões: <b class="text-green-700">' + ativas + ' ativa(s)</b> • <b style="color:#b45309">' + pausadas + ' pausada(s)</b> • 🧩 ' + todos.length + ' modelo(s) distinto(s)' + (repetidos ? ' (' + repetidos + ' conta(s) repetida(s) agrupada(s))' : '');
        const catId = iaRankCat, usaManual = ["imagem", "video", "audio"].indexOf(catId) !== -1;
        const selCat = gid("ia-rank-cat"); if (selCat && selCat.value !== catId) selCat.value = catId;
        const grupos = iaRankGrupos(catId).sort(function (a, b) {
            const na = iaNotaChave(a.chave, catId), nb = iaNotaChave(b.chave, catId);
            return (nb === null ? -1 : nb) - (na === null ? -1 : na);
        });
        if (!grupos.length) { box.innerHTML = '<p class="text-xs text-gray-500">Nenhum modelo desta categoria cadastrado. Crie conexões em "Nova Conexão / Chave de API".</p>'; return; }
        let pos = 0;
        box.innerHTML = grupos.map(function (g) {
            const n = iaNotaChave(g.chave, catId);
            if (n !== null) pos++;
            let info;
            if (catId === "outros") {
                info = '<span class="text-gray-500">não entra no ranking (sem nota); aqui só para ativar, pausar ou excluir</span>';
            } else if (catId === "geral") {
                const a = iaNotaChave(g.chave, "contexto"), c2 = iaNotaChave(g.chave, "codigo");
                info = n !== null ? '<b>Nota geral ' + Math.round(n) + '</b> <span class="text-gray-500">(contexto ' + (a === null ? "—" : Math.round(a)) + ' • código ' + (c2 === null ? "—" : Math.round(c2)) + ')</span>' : '<span class="text-gray-500">sem teste ainda</span>';
            } else {
                const r = iaRankRegCat(g.chave, catId);
                if (n !== null) {
                    const seg = r && isFinite(r.ms) && r.ms > 0 ? " • " + (r.ms / 1000).toFixed(1).replace(".", ",") + " s" : "";
                    const quando = r && r.em ? " • " + new Date(r.em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "";
                    const orig = r && r.origem === "manual" ? " • ✏️ manual" : (r && r.origem === "estimado" ? " • ~ estimada" : " • ✔ medida");
                    info = '<b>Nota ' + Math.round(n) + '</b>' + seg + orig + quando + (r && r.detalhe ? '<br><span class="text-gray-500">' + esc(r.detalhe) + '</span>' : "") + (r && r.ultimoErro ? '<br><span style="color:#b45309">último reteste falhou (nota anterior mantida): ' + esc(r.ultimoErro) + '</span>' : "");
                } else {
                    info = r && r.erro ? '<span class="text-red-600">⚠️ sem nota: ' + esc(r.erro) + '</span>' : '<span class="text-gray-500">sem teste ainda</span>';
                }
            }
            const nAt = g.conns.filter(function (c) { return !c.pausada; }).length;
            const contas = g.conns.map(function (c) {
                const temp = iaBloqueada(c) ? ' <span style="color:#b45309">⏳ em espera (erro/cota)</span>' : "";
                return '<div class="flex items-center justify-between gap-2 text-xs" style="' + (c.pausada ? 'opacity:.75' : '') + '">' +
                    '<span class="min-w-0 flex-1 truncate">🔑 ' + esc(c.nome) + (c.id === iaHubState.ativaId ? ' <b class="text-green-700">(em uso)</b>' : '') + temp + '</span>' +
                    '<span class="flex items-center gap-2 flex-none">' +
                        '<button type="button" data-rk-alt="' + esc(c.id) + '" title="Alternar entre ativo e pausado" class="' + (c.pausada ? 'bg-amber-500' : 'bg-green-600') + ' text-white text-xs font-bold px-2 py-1 rounded">' + (c.pausada ? '⏸ Pausado' : '✅ Ativo') + '</button>' +
                        '<button type="button" data-ed-conn="' + esc(c.id) + '" title="Editar conexão" class="bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded">✏️</button>' +
                        '<button type="button" data-del-conn="' + esc(c.id) + '" class="bg-red-700 text-white text-xs font-bold px-2 py-1 rounded">✕</button>' +
                    '</span></div>';
            }).join("");
            return '<div class="p-2 border rounded ' + (nAt ? 'bg-gray-50' : 'bg-gray-100') + '">' +
                '<div class="flex items-start justify-between gap-2">' +
                    '<div class="min-w-0 flex-1 text-xs"><b>' + (n !== null ? "#" + pos : "—") + '</b> <b>' + esc(g.modelo) + '</b> <span class="text-gray-500">(' + esc(g.provedor) + ')</span> • ' + g.conns.length + ' conta(s): ' + nAt + ' ativa(s), ' + (g.conns.length - nAt) + ' pausada(s)<br>' + info + '</div>' +
                    (usaManual ? '<button type="button" data-rk-nota="' + esc(g.chave) + '" title="Definir a nota à mão (0 a 100)" class="bg-gray-200 text-gray-800 text-xs font-bold px-2 py-1 rounded flex-none">✏️</button>' : '') +
                '</div><div class="mt-2 space-y-1 border-t pt-2">' + contas + '</div></div>';
        }).join("");
    }

    /* Leva a conexão para o formulário; a chave não é mostrada */
    function iaEditarConexao(id) {
        const c = iaHubState.conexoes.find(function (x) { return x.id === id; });
        if (!c || !gid("ia-conn-prov")) return;
        gid("ia-conn-prov").value = c.provedor;
        gid("ia-conn-prov").dispatchEvent(new Event("change"));
        gid("ia-conn-edit-id").value = c.id;
        gid("ia-conn-nome").value = c.nome || "";
        gid("ia-conn-modelo").value = c.modelo || "";
        gid("ia-conn-url").value = c.url || "";
        gid("ia-conn-key").value = "";
        gid("ia-conn-key").placeholder = "Deixe vazio para manter a chave atual";
        gid("ia-conn-btn-salvar").textContent = "💾 Salvar alterações";
        gid("ia-conn-btn-cancelar").classList.remove("hidden");
        gid("ia-card-nova-conn").scrollIntoView({ block: "start" });
    }

    function iaCancelarEdicao() {
        ["ia-conn-edit-id", "ia-conn-nome", "ia-conn-key"].forEach(function (id) { gid(id).value = ""; });
        gid("ia-conn-key").placeholder = "Cole sua chave de API";
        gid("ia-conn-btn-salvar").textContent = "➕ Criar conexões";
        gid("ia-conn-btn-cancelar").classList.add("hidden");
        gid("ia-conn-prov").dispatchEvent(new Event("change"));
    }

    function iaRankingLigar() {
        const lista = gid("ia-rank-lista");
        if (lista) lista.onclick = async function (ev) {
            const alt = ev.target.closest("[data-rk-alt]");
            if (alt) {
                const c = iaHubState.conexoes.find(function (x) { return x.id === alt.getAttribute("data-rk-alt"); });
                if (c) { c.pausada = !c.pausada; await iaSalvarHub(); }
                return;
            }
            const man = ev.target.closest("[data-rk-nota]");
            if (man) {
                const chave = man.getAttribute("data-rk-nota"), g = iaRankGrupos(iaRankCat).find(function (x) { return x.chave === chave; });
                if (!g) return;
                const atual = iaNotaChave(chave, iaRankCat);
                const v = window.prompt("Nota de 0 a 100 para " + g.modelo + " em \"" + iaRankCat + "\" (vazio = remover a nota):", atual === null ? "" : String(Math.round(atual)));
                if (v === null) return;
                if (!String(v).trim()) {
                    const rec = iaRankTab.get(chave);
                    if (rec && rec.rank) { delete rec.rank[iaRankCat]; await iaRankGravarDb(rec); }
                } else {
                    const nota = Number(String(v).replace(",", "."));
                    if (!isFinite(nota) || nota < 0 || nota > 100) return mostrarAlerta("Digite um número de 0 a 100.", "erro");
                    await iaRankSalvarResultado(g, iaRankCat, { nota: Math.round(nota), origem: "manual", em: Date.now(), detalhe: "nota definida à mão" });
                }
                iaRenderizarRanking();
                return;
            }
            const ed = ev.target.closest("[data-ed-conn]");
            if (ed) return iaEditarConexao(ed.getAttribute("data-ed-conn"));
            const d = ev.target.closest("[data-del-conn]");
            if (d && window.confirm("Excluir esta conexão?")) {
                const id = d.getAttribute("data-del-conn");
                iaHubState.conexoes = iaHubState.conexoes.filter(function (x) { return x.id !== id; });
                if (iaHubState.ativaId === id) iaHubState.ativaId = iaHubState.conexoes[0] ? iaHubState.conexoes[0].id : "";
                await iaSalvarHub();
            }
        };
        const sc = gid("ia-rank-cat");
        if (sc) sc.onchange = function () { iaRankCat = this.value; iaRenderizarRanking(); };
        const b1 = gid("ia-rank-testar"); if (b1) b1.onclick = function () { iaRankExecutar().catch(function (e) { mostrarAlerta("Falha no teste: " + ((e && e.message) || e), "erro"); }); };
        const b3 = gid("ia-rank-parar"); if (b3) b3.onclick = function () { if (iaRankCtrl) iaRankCtrl.abort(); };
        iaRankBotoes();
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 7: MARKDOWN SEGURO, VOZ E ANEXOS       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function iaMd(src) {
        const cods = [];
        let t = String(src || "").replace(/\r\n?/g, "\n");
        t = t.replace(/```([^\n`]*)\n([\s\S]*?)```/g, function (_, lang, cod) {
            cods.push({ lang: lang.trim(), cod: cod });
            return "\u0003" + (cods.length - 1) + "\u0003";
        });
        t = esc(t);
        t = t.replace(/\*\*([^\n]+?)\*\*/g, "<strong>$1</strong>")
             .replace(/`([^`\n]+)`/g, "<code>$1</code>")
             .replace(/\n/g, "<br>");
        t = t.replace(/\u0003(\d+)\u0003/g, function (_, n) {
            const b = cods[+n];
            if (b.lang.toLowerCase() === "svg" && /<svg[\s\S]*<\/svg>/i.test(b.cod)) {
                const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(b.cod);
                return '<div class="iac-svg"><img alt="SVG" src="' + url + '"></div>';
            }
            return '<div class="iac-code"><div class="iac-code-h"><span>' + esc(b.lang || "código") + '</span><button type="button" data-cod="copiar">📋 Copiar</button><button type="button" data-cod="baixar">⬇️ Baixar</button></div><pre><code>' + esc(b.cod) + '</code></pre></div>';
        });
        return t;
    }

    function iaPararVoz() {
        iaVoz.token++; iaVoz.idx = -1; iaVoz.pausada = false;
        try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
        iaVozAtualizarBotoes();
    }

    /* ---- Leitura em voz alta sem limite de tamanho, com Pausar / Continuar / Parar ----
       O texto é dividido em trechos curtos (por frase) e lido um após o outro. Assim textos longos são lidos até o fim
       (o navegador corta falas muito longas) e a pausa guarda a posição: ao continuar, volta no começo do trecho em que parou. */
    function iaVozPartir(txt, max) {
        const partes = [];
        let atual = "";
        const fechar = function () { const t = atual.trim(); if (t) partes.push(t); atual = ""; };
        const empurrar = function (s) {
            if (atual && (atual.length + 1 + s.length) > max) fechar();
            atual = atual ? atual + " " + s : s;
        };
        String(txt).replace(/\r/g, "").split("\n").forEach(function (lin) {
            let l = lin.replace(/\s+/g, " ").trim();
            if (!l) return;
            if (!/[.!?…:;,]$/.test(l)) l += ".";   /* fim de linha vira pausa natural na fala */
            const sentencas = l.match(/.+?(?:[.!?…]+(?=\s|$)|$)/g) || [l];
            sentencas.forEach(function (s0) {
                let s = s0.trim();
                while (s.length > max) {
                    const p = Math.max(s.lastIndexOf(", ", max), s.lastIndexOf("; ", max), s.lastIndexOf(": ", max));
                    let corte;
                    if (p >= max * 0.4) corte = p + 1;
                    else { const sp = s.lastIndexOf(" ", max); corte = sp >= 1 ? sp : max; }
                    empurrar(s.slice(0, corte).trim());
                    s = s.slice(corte).trim();
                }
                if (s) empurrar(s);
            });
        });
        fechar();
        return partes;
    }

    /* Botões 🔊 Ouvir / ⏸ Pausar / ▶️ Continuar (+ ⏹ Parar quando ativo) de uma mensagem */
    function iaVozBotoesHtml(i) {
        const ativo = iaVoz.idx === i;
        const rot = !ativo ? "🔊 Ouvir" : (iaVoz.pausada ? "▶️ Continuar" : "⏸ Pausar");
        return '<button type="button" data-voz="' + i + '">' + rot + '</button>' +
            '<button type="button" data-voz-stop="' + i + '"' + (ativo ? '' : ' style="display:none"') + '>⏹ Parar</button>';
    }

    /* Velocidade atual da leitura: o botão da barra alterna 1x → 1,5x → 2x → 1x (vale até recarregar a página) */
    function iaVozVelAtual() { return parseFloat(iaVoz.vel || iaOpts.vozVel) || 1; }
    function iaVozFmtVel(v) { return String(+v.toFixed(2)).replace(".", ",") + "x"; }
    function iaVozRotulo(pos) {
        const pct = Math.min(100, Math.round((pos || 0) / Math.max(1, (iaVoz.partes || []).length) * 100));
        return (iaVoz.pausada ? "⏸ Pausado" : "🔊 Lendo") + " — " + pct + "%";
    }

    /* Atualiza os botões das mensagens e a barra fixa de leitura (sempre visível acima do campo de digitação) */
    function iaVozAtualizarBotoes() {
        const ativo = iaVoz.idx >= 0;
        const rot = !ativo ? "🔊 Ouvir" : (iaVoz.pausada ? "▶️ Continuar" : "⏸ Pausar");
        const box = gid("ia-chat-mensagens");
        if (box) {
            box.querySelectorAll("[data-voz]").forEach(function (b) {
                b.textContent = (ativo && +b.getAttribute("data-voz") === iaVoz.idx) ? rot : "🔊 Ouvir";
            });
            box.querySelectorAll("[data-voz-stop]").forEach(function (b) {
                b.style.display = (ativo && +b.getAttribute("data-voz-stop") === iaVoz.idx) ? "" : "none";
            });
        }
        const card = gid("ia-chat-card");
        let bar = gid("ia-voz-bar");
        if (!ativo || !card) { if (bar) bar.remove(); iaVoz.arrastando = false; return; }
        if (!bar) {
            bar = document.createElement("div");
            bar.id = "ia-voz-bar";
            bar.style.cssText = "flex:0 0 auto;padding:6px 10px 4px;background:#eef2ff;border-top:1px solid #c7d2fe;font-size:13px;color:#1e1b4b";
            const est = "border:0;border-radius:8px;padding:6px 10px;font-weight:700;font-size:13px;color:#fff;";
            bar.innerHTML = '<div style="display:flex;align-items:center;gap:6px">' +
                    '<span id="ia-voz-info" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></span>' +
                    '<button id="ia-voz-pp" type="button" title="Pausar / continuar" style="' + est + 'background:#4338ca;min-width:40px"></button>' +
                    '<button id="ia-voz-vel" type="button" title="Velocidade da leitura (toque para trocar)" style="' + est + 'background:#0e7490;min-width:48px"></button>' +
                    '<button id="ia-voz-stop" type="button" title="Parar" style="' + est + 'background:#6b7280;min-width:40px">⏹</button>' +
                '</div>' +
                '<input id="ia-voz-seek" type="range" min="0" max="0" value="0" step="1" title="Arraste para voltar ou avançar" style="width:100%;height:28px;margin:2px 0 0;accent-color:#4338ca">';
            card.insertBefore(bar, card.querySelector(".iac-comp") || null);
            gid("ia-voz-pp").onclick = function () { iaAlternarPausaVoz(); };
            gid("ia-voz-vel").onclick = function () { iaVozMudarVelocidade(); };
            gid("ia-voz-stop").onclick = function () { iaPararVoz(); };
            const sk = gid("ia-voz-seek");
            sk.oninput = function () { iaVoz.arrastando = true; gid("ia-voz-info").textContent = iaVozRotulo(+sk.value); };
            sk.onchange = function () { iaVoz.arrastando = false; iaVozIrPara(+sk.value); };
        }
        const n = (iaVoz.partes || []).length;
        const sk2 = gid("ia-voz-seek");
        sk2.max = String(Math.max(0, n - 1));
        sk2.disabled = n < 2;
        if (!iaVoz.arrastando) {
            sk2.value = String(iaVoz.pos || 0);
            gid("ia-voz-info").textContent = iaVozRotulo(iaVoz.pos);
        }
        gid("ia-voz-pp").textContent = iaVoz.pausada ? "▶️" : "⏸";
        gid("ia-voz-vel").textContent = iaVozFmtVel(iaVozVelAtual());
    }

    /* Fala o trecho atual e, ao terminar, segue para o próximo */
    function iaVozFalarParte(token) {
        if (token !== iaVoz.token || iaVoz.pausada || iaVoz.idx < 0) return;
        if (iaVoz.pos >= iaVoz.partes.length) {
            iaVoz.idx = -1; iaVoz.partes = []; iaVoz.pos = 0; iaVoz.off = 0; iaVoz.u = null;
            iaVozAtualizarBotoes();
            return;
        }
        /* off = ponto do trecho de onde continuar (se o navegador informa a palavra atual); senão recomeça o trecho */
        const base = iaVoz.off || 0;
        const texto = iaVoz.partes[iaVoz.pos].slice(base);
        if (!texto.trim()) { iaVoz.pos++; iaVoz.off = 0; iaVozFalarParte(token); return; }
        const u = new SpeechSynthesisUtterance(texto);
        u.lang = "pt-BR";
        u.rate = iaVozVelAtual();
        const proximo = function () {
            if (token !== iaVoz.token || iaVoz.pausada) return;
            iaVoz.pos++;
            iaVoz.off = 0;
            iaVozFalarParte(token);
        };
        u.onend = proximo;
        u.onerror = function (ev) {
            const er = ev && ev.error;
            if (er === "canceled" || er === "interrupted") return;   /* parada/pausa feita por nós */
            proximo();
        };
        u.onboundary = function (ev) {
            if (token !== iaVoz.token || iaVoz.pausada) return;
            if (ev && typeof ev.charIndex === "number" && ev.charIndex >= 0) iaVoz.off = base + ev.charIndex;
        };
        iaVoz.u = u;   /* mantém referência: alguns navegadores descartam a fala (e o onend) se o objeto for coletado */
        iaVozAtualizarBotoes();
        try { speechSynthesis.speak(u); } catch (e) { iaPararVoz(); }
    }

    /* Interrompe a fala atual e volta a falar da posição guardada (usado ao trocar velocidade ou arrastar a barra) */
    function iaVozReiniciarFala() {
        iaVoz.token++;
        try { speechSynthesis.cancel(); } catch (e) {}
        const t = iaVoz.token;
        setTimeout(function () { iaVozFalarParte(t); }, 80);   /* pequena folga: alguns celulares ignoram speak() logo após cancel() */
    }

    /* Botão de velocidade: 1x → 1,5x → 2x → volta para 1x. Se estiver falando, aplica na hora. */
    function iaVozMudarVelocidade() {
        const lista = [1, 1.5, 2];
        const atual = iaVozVelAtual();
        let prox = 1;
        for (let k = 0; k < lista.length; k++) {
            if (lista[k] > atual + 0.001) { prox = lista[k]; break; }
        }
        iaVoz.vel = prox;
        iaVozAtualizarBotoes();
        if (iaVoz.idx >= 0 && !iaVoz.pausada) iaVozReiniciarFala();
    }

    /* Barra de posição: vai para o trecho escolhido (se estiver pausado, só marca a posição e continua dali ao dar play) */
    function iaVozIrPara(novaPos) {
        if (iaVoz.idx < 0 || !iaVoz.partes.length) return;
        iaVoz.pos = Math.max(0, Math.min(iaVoz.partes.length - 1, novaPos | 0));
        iaVoz.off = 0;
        iaVozAtualizarBotoes();
        if (!iaVoz.pausada) iaVozReiniciarFala();
    }

    /* Pausa guardando a posição; chamar de novo continua de onde parou */
    function iaAlternarPausaVoz() {
        if (iaVoz.idx < 0) return;
        if (iaVoz.pausada) {
            iaVoz.pausada = false;
            iaVozFalarParte(iaVoz.token);
        } else {
            iaVoz.pausada = true;
            iaVoz.token++;   /* invalida os avisos da fala que está sendo interrompida */
            try { speechSynthesis.cancel(); } catch (e) {}
            iaVozAtualizarBotoes();
        }
    }

    function iaLerMensagem(idx) {
        if (!("speechSynthesis" in window)) return mostrarAlerta("Navegador sem suporte a voz.", "erro");
        if (iaVoz.idx === idx) { iaAlternarPausaVoz(); return; }
        iaPararVoz();
        const m = iaHistoricoChat[idx];
        if (!m || !m.content) return;
        const txt = String(m.content).replace(/```[\s\S]*?```/g, " código ").replace(/[#*_`]/g, "");
        const vel = iaVozVelAtual();
        const partes = iaVozPartir(txt, vel < 1 ? Math.max(100, Math.round(220 * vel)) : 220);
        if (!partes.length) return;
        iaVoz.idx = idx;
        iaVoz.partes = partes;
        iaVoz.pos = 0;
        iaVoz.off = 0;
        iaVoz.pausada = false;
        iaVozFalarParte(iaVoz.token);
    }

    /* Coloca o texto do arquivo direto no campo de mensagem (igual ao "Escolher arquivo" do Editor) */
    function iaInserirTextoNoCampo(nome, txt) {
        const inp = gid("ia-chat-input");
        if (!inp) return;
        const bloco = "[Arquivo: " + nome + "]\n" + txt;
        const atual = String(inp.value || "").replace(/\s+$/, "");
        inp.value = atual ? atual + "\n\n" + bloco : bloco;
        try { inp.dispatchEvent(new Event("input")); } catch (e) { /* ignora */ }
        mostrarAlerta("Arquivo carregado: " + nome + " (" + txt.length + " caracteres)", "sucesso");
    }

    async function iaAdicionarArquivos(lista) {
        const arqs = Array.prototype.slice.call(lista || []);
        for (let i = 0; i < arqs.length; i++) {
            const f = arqs[i];
            const ehTextoArq = !/^image\//i.test(f.type) && !(f.type === "application/pdf" || /\.pdf$/i.test(f.name)) && (/^text\//.test(f.type) || IA_EXT_TEXTO.test(f.name));
            if (!ehTextoArq && iaAnexosPend.length >= IA_MAX_ANEXOS) { mostrarAlerta("Máximo de " + IA_MAX_ANEXOS + " anexos.", "erro"); break; }
            try {
                if (/^image\//i.test(f.type) && typeof window.comprimirImagem === "function") {
                    const dataUrl = await window.comprimirImagem(f, 1280, 1280, 0.85);
                    iaAnexosPend.push({ nome: f.name, tipo: "imagem", mime: (String(dataUrl).match(/^data:([^;,]+)/) || [])[1] || "image/jpeg", dataUrl: dataUrl });
                } else if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) {
                    if (f.size > IA_MAX_BYTES) throw new Error(f.name + " excede 10 MB.");
                    const dataUrl = await new Promise(function (ok, no) { const r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = no; r.readAsDataURL(f); });
                    iaAnexosPend.push({ nome: f.name, tipo: "pdf", mime: "application/pdf", dataUrl: dataUrl });
                } else if (/^audio\//i.test(f.type) || IA_EXT_AUDIO.test(f.name)) {
                    if (f.size > IA_MAX_BYTES) throw new Error(f.name + " excede 10 MB.");
                    const b64a = await iaLerBase64(f);
                    if (!b64a) throw new Error(f.name + " está vazio.");
                    iaAnexosPend.push(iaNovoAnexoAudio(f.name, iaMimeAudio(f), b64a));
                } else if (/^text\//.test(f.type) || IA_EXT_TEXTO.test(f.name)) {
                    const txt = await f.text();
                    if (!iaEhTextoValido(txt)) throw new Error(f.name + " está vazio ou não parece texto.");
                    iaInserirTextoNoCampo(f.name, txt);
                } else {
                    throw new Error("Tipo não suportado: " + f.name);
                }
            } catch (e) { mostrarAlerta(e.message, "erro"); }
        }
        iaRenderizarAnexos();
    }

    /* ---- Áudio: arquivos e gravação (WAV 16 kHz mono; o Gemini aceita sem conversão) ---- */
    function iaMimeAudio(f) {
        const t = String(f.type || "").toLowerCase().split(";")[0];
        const ext = ((String(f.name || "").toLowerCase().match(/\.([a-z0-9]+)$/)) || [])[1] || "";
        if (/^audio\//.test(t)) {
            if (/mpeg|mp3/.test(t)) return "audio/mp3";
            if (/wav|wave/.test(t)) return "audio/wav";
            if (/m4a|mp4/.test(t)) return "audio/aac";
            return t;
        }
        return { mp3: "audio/mp3", wav: "audio/wav", ogg: "audio/ogg", oga: "audio/ogg", opus: "audio/ogg", m4a: "audio/aac", aac: "audio/aac", flac: "audio/flac", aif: "audio/aiff", aiff: "audio/aiff", webm: "audio/webm" }[ext] || "audio/mp3";
    }

    function iaLerBase64(f) {
        return new Promise(function (ok, no) {
            const r = new FileReader();
            r.onload = function () { ok(String(r.result).split(",")[1] || ""); };
            r.onerror = function () { no(new Error("Falha ao ler " + f.name)); };
            r.readAsDataURL(f);
        });
    }

    function iaBytesParaB64(bytes) {
        let bin = "";
        for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        return btoa(bin);
    }

    function iaB64ParaBlob(b64s, mime) {
        const bin = atob(b64s), u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        return new Blob([u8], { type: mime });
    }

    /* Anexo de áudio: dataUrl vai para a IA; url (blob) é só para o player da conversa (evita reprocessar MBs a cada renderização) */
    function iaNovoAnexoAudio(nome, mime, b64s) {
        let url = "";
        try { url = URL.createObjectURL(iaB64ParaBlob(b64s, mime)); } catch (e) { url = ""; }
        return { nome: nome, tipo: "audio", mime: mime, dataUrl: "data:" + mime + ";base64," + b64s, url: url };
    }

    function iaLiberarAnexos(lista) {
        (lista || []).forEach(function (a) {
            if (a && a.url) { try { URL.revokeObjectURL(a.url); } catch (e) { /* ignora */ } }
        });
    }

    /* Converte amostras float (-1..1) em WAV PCM 16 bits mono, reduzindo para 16 kHz quando a captura for maior */
    function iaWavBytes(amostras, taxaIn) {
        let taxa = taxaIn, dados = amostras;
        if (taxaIn > IA_REC_TAXA) {
            const razao = taxaIn / IA_REC_TAXA;
            const n = Math.floor(amostras.length / razao);
            dados = new Float32Array(n);
            for (let i = 0; i < n; i++) {
                const ini = Math.floor(i * razao), fim = Math.min(amostras.length, Math.floor((i + 1) * razao));
                let soma = 0;
                for (let j = ini; j < fim; j++) soma += amostras[j];
                dados[i] = soma / Math.max(1, fim - ini);
            }
            taxa = IA_REC_TAXA;
        }
        const buf = new ArrayBuffer(44 + dados.length * 2);
        const v = new DataView(buf);
        const txt = function (o, str) { for (let i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
        txt(0, "RIFF"); v.setUint32(4, 36 + dados.length * 2, true); txt(8, "WAVE");
        txt(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
        v.setUint32(24, Math.round(taxa), true); v.setUint32(28, Math.round(taxa) * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
        txt(36, "data"); v.setUint32(40, dados.length * 2, true);
        for (let i = 0; i < dados.length; i++) {
            const x = Math.max(-1, Math.min(1, dados[i]));
            v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7FFF, true);
        }
        return new Uint8Array(buf);
    }

    function iaRecTempo(ms) {
        const s = Math.floor(ms / 1000);
        return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
    }

    function iaRenderizarRec() {
        const bar = gid("ia-chat-rec");
        if (!bar) return;
        bar.hidden = !iaRec;
        const t = gid("ia-rec-tempo");
        if (t) t.textContent = iaRec ? iaRecTempo(Date.now() - iaRec.t0) : "0:00";
    }

    async function iaGravarIniciar() {
        if (iaRec) return;
        if (iaAnexosPend.length >= IA_MAX_ANEXOS) return mostrarAlerta("Máximo de " + IA_MAX_ANEXOS + " anexos.", "erro");
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return mostrarAlerta("Este navegador não permite gravar áudio.", "erro");
        let ctx = null, stream = null;
        try {
            ctx = new AC();   /* criado dentro do gesto do usuário, antes do pedido de permissão */
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (ctx.state === "suspended") { try { await ctx.resume(); } catch (e) { /* ignora */ } }
            const src = ctx.createMediaStreamSource(stream);
            const proc = ctx.createScriptProcessor(4096, 1, 1);
            const rec = { stream: stream, ctx: ctx, src: src, proc: proc, partes: [], total: 0, t0: Date.now(), timer: null };
            proc.onaudioprocess = function (ev) {
                const d = ev.inputBuffer.getChannelData(0);
                rec.partes.push(new Float32Array(d));
                rec.total += d.length;
            };
            src.connect(proc);
            proc.connect(ctx.destination);
            rec.timer = setInterval(function () {
                iaRenderizarRec();
                if (Date.now() - rec.t0 >= IA_REC_MAX_S * 1000) iaGravarParar(true);
            }, 250);
            iaRec = rec;
            iaRenderizarRec();
        } catch (e) {
            if (stream) stream.getTracks().forEach(function (t) { try { t.stop(); } catch (er) { /* ignora */ } });
            if (ctx) { try { ctx.close(); } catch (er) { /* ignora */ } }
            mostrarAlerta("Não consegui usar o microfone. Permita o acesso nas configurações do site.", "erro");
        }
    }

    function iaGravarParar(anexar) {
        const rec = iaRec;
        if (!rec) return;
        iaRec = null;
        clearInterval(rec.timer);
        try { rec.proc.onaudioprocess = null; rec.src.disconnect(); rec.proc.disconnect(); } catch (e) { /* ignora */ }
        rec.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) { /* ignora */ } });
        const taxa = rec.ctx.sampleRate;
        try { rec.ctx.close(); } catch (e) { /* ignora */ }
        iaRenderizarRec();
        if (!anexar) return;
        if (!rec.total || rec.total / taxa < 0.5) return mostrarAlerta("Gravação muito curta: nada foi anexado.", "erro");
        if (iaAnexosPend.length >= IA_MAX_ANEXOS) return mostrarAlerta("Máximo de " + IA_MAX_ANEXOS + " anexos.", "erro");
        const todo = new Float32Array(rec.total);
        let o = 0;
        rec.partes.forEach(function (pt) { todo.set(pt, o); o += pt.length; });
        const bytes = iaWavBytes(todo, taxa);
        if (bytes.length > IA_MAX_BYTES) return mostrarAlerta("Áudio excede 10 MB.", "erro");
        iaAnexosPend.push(iaNovoAnexoAudio("gravacao_" + carimbo() + ".wav", "audio/wav", iaBytesParaB64(bytes)));
        iaRenderizarAnexos();
    }

    /* Anexos dentro da mensagem enviada: miniatura da imagem, player do áudio, etiqueta do PDF */
    function iaAnexosMsgHtml(anexos) {
        if (!anexos || !anexos.length) return "";
        return '<div class="iac-anexos">' + anexos.map(function (a) {
            if (a.tipo === "imagem" && /^data:image\//i.test(a.dataUrl || "")) return '<img src="' + esc(a.dataUrl) + '" alt="' + esc(a.nome) + '">';
            if (a.tipo === "audio") return '<div class="iac-fchip iac-audio">🎵 ' + esc(a.nome) + (a.url ? '<audio controls preload="metadata" src="' + esc(a.url) + '"></audio>' : '') + '</div>';
            return '<div class="iac-fchip">' + (a.tipo === "pdf" ? "📄 " : "📎 ") + esc(a.nome) + '</div>';
        }).join("") + '</div>';
    }

    function iaRenderizarAnexos() {
        const box = gid("ia-chat-anexos");
        if (!box) return;
        box.hidden = !iaAnexosPend.length;
        box.innerHTML = iaAnexosPend.map(function (a, i) {
            let vis = '<span class="iac-fic">📎</span>';
            if (a.tipo === "imagem" && /^data:image\//i.test(a.dataUrl || "")) vis = '<img src="' + esc(a.dataUrl) + '" alt="">';
            else if (a.tipo === "audio") vis = '<span class="iac-fic">🎵</span>';
            else if (a.tipo === "pdf") vis = '<span class="iac-fic">📄</span>';
            return '<div class="iac-chip">' + vis + '<span class="iac-chip-n">' + esc(a.nome) + '</span><button type="button" class="x" data-rm-anexo="' + i + '">✕</button></div>';
        }).join("");
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 8: ESTILOS, PARAR PROCESSO E SALVAR CONVERSA */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */

    /* Estilos aplicados via CSSOM (insertRule) para funcionar mesmo com CSP restrita */
    function iaInjetarEstilos() {
        if (gid("ia-agente-estilos")) return;
        const st = document.createElement("style");
        st.id = "ia-agente-estilos";
        document.head.appendChild(st);
        const regras = [
            /* Editor de mensagens em largura total */
            ".iac-user-wrap.edit{width:100%!important;max-width:100%!important;align-self:stretch!important;box-sizing:border-box!important}",
            ".iac-bot-body:has(.iac-edit){flex:1 1 0!important;min-width:0!important;width:100%!important}",
            ".iac-edit{width:100%!important;max-width:100%!important;box-sizing:border-box!important}",
            ".iac-edit textarea{display:block;width:100%!important;max-width:100%!important;box-sizing:border-box!important;min-height:140px;max-height:60vh;font-size:14px;line-height:1.45;resize:vertical}",
            /* Botões copiar/baixar nos blocos de código */
            ".iac-code .iac-code-h{display:flex!important;align-items:center;gap:6px}",
            ".iac-code .iac-code-h span{flex:1;min-width:0}",
            ".iac-code .iac-code-h button{flex:none;background:rgba(148,163,184,.28);color:inherit;border:0;border-radius:5px;padding:3px 8px;font-size:11px;font-weight:bold;cursor:pointer}",
            ".iac-exp{display:block;margin:4px 0 0 auto;background:transparent;border:1px solid currentColor;border-radius:6px;padding:3px 10px;font-size:11px;font-weight:bold;cursor:pointer;opacity:.8}",
            /* Mensagens com imagem/áudio: balão na largura toda do chat, imagem inteira (sem miniatura) */
            ".iac-user-wrap.iac-wide{width:100%!important;max-width:100%!important;align-self:stretch!important;box-sizing:border-box!important}",
            ".iac-user-wrap.iac-wide .iac-anexos{display:flex!important;flex-direction:column!important;gap:8px!important;width:100%!important;max-width:100%!important}",
            ".iac-user-wrap.iac-wide .iac-anexos img{display:block!important;width:100%!important;max-width:100%!important;height:auto!important;max-height:none!important;object-fit:contain!important;border-radius:12px!important}",
            ".iac-user-wrap.iac-wide .iac-fchip.iac-audio{width:100%!important;max-width:100%!important;box-sizing:border-box!important}",
            ".iac-user-wrap.iac-wide .iac-fchip audio{width:100%!important;max-width:100%!important}",
            /* Botão "+" e menu de anexos (estilo parecido com o do Claude) */
            "#ia-sub-chat .iac-box{position:relative}",
            "#ia-sub-chat .iac-attach{background:#efece3;color:#1f1e1d;font-size:26px;font-weight:300;line-height:1}",
            "#ia-sub-chat .iac-menu{position:absolute;left:4px;bottom:calc(100% + 10px);z-index:20;min-width:230px;background:#fff;border:1px solid #e5e2d9;border-radius:20px;box-shadow:0 10px 32px rgba(0,0,0,.2);padding:8px;display:flex;flex-direction:column}",
            "#ia-sub-chat .iac-menu[hidden]{display:none}",
            "#ia-sub-chat .iac-menu button{display:flex;align-items:center;gap:14px;width:100%;border:0;background:transparent;color:#1f1e1d;text-align:left;font-size:16px;padding:12px 14px;border-radius:12px;cursor:pointer}",
            "#ia-sub-chat .iac-menu button:hover{background:#f3f1ea}",
            "#ia-sub-chat .iac-menu button span{width:24px;text-align:center;font-size:19px}",
            "#ia-sub-chat .iac-menu .iac-sep{height:1px;background:#e5e2d9;margin:6px 10px}",
            /* Barra de gravação de áudio */
            "#ia-sub-chat .iac-rec{display:flex;align-items:center;gap:8px;padding:6px 10px;margin:0 2px 8px;border-radius:12px;background:#fef2f2;color:#b42318;font-size:13px}",
            "#ia-sub-chat .iac-rec[hidden]{display:none}",
            "#ia-sub-chat .iac-rec span{flex:1}",
            "#ia-sub-chat .iac-rec button{border:0;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:700;cursor:pointer;background:#b42318;color:#fff}",
            "#ia-sub-chat .iac-rec button.no{background:#fff;color:#b42318;border:1px solid #fecaca}",
            /* Anexos dentro das mensagens enviadas */
            "#ia-sub-chat .iac-fchip.iac-audio{display:flex;flex-direction:column;gap:4px;align-items:flex-start}",
            "#ia-sub-chat .iac-fchip audio{max-width:240px;height:36px}",
        ];
        regras.forEach(function (r) {
            try { st.sheet.insertRule(r, st.sheet.cssRules.length); } catch (e) { /* regra não suportada (ex.: :has) é ignorada */ }
        });
    }

    /* Ajusta a altura do editor de mensagens ao conteúdo */
    function iaAjustarEditor() {
        const ta = gid("ia-edit-ta");
        if (!ta) return;
        ta.style.height = "auto";
        ta.style.height = Math.min(Math.max(ta.scrollHeight + 4, 140), Math.round(window.innerHeight * 0.6)) + "px";
    }


    function iaPararProcesso() {
        if (iaAbortCtrl) {
            try { iaAbortCtrl.abort(); } catch (e) {}
            iaAbortCtrl = null;
        }
        iaPararVoz();
        if (iaEnviando) {
            iaEnviando = false;
            iaStatus("⏹️ Processo interrompido pelo usuário.");
            iaRenderizarChat(true);
            iaAtualizarControlesBarra();
        } else {
            mostrarAlerta("Nenhum envio em andamento para parar.", "erro");
        }
    }

    function iaDataHoraPadrao() {
        const d = new Date();
        const pad = function (n) { return String(n).padStart(2, "0"); };
        return pad(d.getDate()) + "-" + pad(d.getMonth() + 1) + "-" + String(d.getFullYear() % 100) + "  " + pad(d.getHours()) + ":" + pad(d.getMinutes());
    }

    function iaCercaSegura(texto) {
        const s = String(texto || "").replace(/\r\n?/g, "\n");
        const m = s.match(/`{3,}/g);
        let tam = 3;
        if (m) m.forEach(function (seq) { if (seq.length >= tam) tam = seq.length + 1; });
        const fence = "`".repeat(tam);
        return fence + "\n" + s + "\n" + fence;
    }

    /* ---- Persistência da conversa atual + mídias das conversas salvas ----
       Banco próprio (erp_abp_agente_chat), separado do erp_abp: as imagens/áudios NÃO entram na store "contexto",
       então as Fontes lidas pela IA continuam leves. Stores: "estado" (conversas) e "midias" (imagens, áudios, PDFs, textos). */
    function iaConvAbrirDb() {
        if (SESSAO.apagado) return Promise.reject(new Error("Banco apagado."));
        if (iaConvDbPromessa) return iaConvDbPromessa;
        iaConvDbPromessa = new Promise(function (ok, no) {
            if (!window.indexedDB) return no(new Error("IndexedDB indisponível neste navegador."));
            const rq = window.indexedDB.open(IA_CONV_DB, 2);
            rq.onupgradeneeded = function () {
                const d = rq.result;
                if (!d.objectStoreNames.contains("estado")) d.createObjectStore("estado", { keyPath: "k" });
                if (!d.objectStoreNames.contains("midias")) d.createObjectStore("midias", { keyPath: "id" });
                if (!d.objectStoreNames.contains("ranking")) d.createObjectStore("ranking", { keyPath: "chave" });   /* tabela do ranking de modelos */
            };
            rq.onsuccess = function () {
                iaConvDb = rq.result;
                iaConvDb.onversionchange = function () { try { iaConvDb.close(); } catch (e) { /* ignora */ } iaConvDb = null; iaConvDbPromessa = null; };
                ok(iaConvDb);
            };
            rq.onerror = function () { iaConvDbPromessa = null; no(rq.error || new Error("Falha ao abrir o banco da conversa.")); };
        });
        return iaConvDbPromessa;
    }

    /* Tudo que é conversa ou mídia vai cifrado com a chave da sessão; só a chave do registro (k/id) fica legível. */
    async function iaConvCifrar(dek, campo, reg) {
        if (!dek) throw new Error("Sessão bloqueada");
        const c = await cxCifrar(dek, reg, "chat:" + reg[campo]);
        const out = { cif: 1, iv: c.iv, ct: c.ct };
        out[campo] = reg[campo];
        return out;
    }

    /* Aceita registro antigo em texto puro. Registro de outra chave (banco apagado no passado) é ilegível para sempre: devolve null. */
    async function iaConvDecifrar(campo, reg) {
        if (!reg || !reg.cif) return reg || null;
        const dek = SESSAO.dek;
        if (!dek) throw new Error("Sessão bloqueada");
        try { return await cxDecifrar(dek, reg.iv, reg.ct, "chat:" + reg[campo]); }
        catch (e) { console.warn("Conversa ilegível ignorada (" + reg[campo] + ")"); return null; }
    }

    function iaConvPedido(d, loja, fn) {
        return new Promise(function (ok, no) {
            const rq = fn(d.transaction([loja], "readonly").objectStore(loja));
            rq.onsuccess = function () { ok(rq.result); };
            rq.onerror = function () { no(rq.error || new Error("Falha ao ler a conversa guardada.")); };
        });
    }

    /* Cifra o que versões antigas deixaram em texto puro (um registro por vez, para não encher a memória) */
    async function iaConvMigrar() {
        const d = await iaConvAbrirDb(), lojas = [["estado", "k"], ["midias", "id"]];
        for (let i = 0; i < lojas.length; i++) {
            const loja = lojas[i][0], campo = lojas[i][1];
            const chaves = await iaConvPedido(d, loja, function (s) { return s.getAllKeys(); });
            for (let j = 0; j < chaves.length; j++) {
                const reg = await iaConvPedido(d, loja, function (s) { return s.get(chaves[j]); });
                if (!reg || reg.cif) continue;
                const cif = await iaConvCifrar(SESSAO.dek, campo, reg);
                await new Promise(function (ok, no) {
                    const tx = d.transaction([loja], "readwrite"), st = tx.objectStore(loja), rq = st.get(chaves[j]);
                    rq.onsuccess = function () { if (rq.result && !rq.result.cif) st.put(cif); };
                    tx.oncomplete = function () { ok(); };
                    tx.onerror = tx.onabort = function () { no(tx.error || new Error("Falha ao cifrar a conversa.")); };
                });
            }
        }
    }

    function iaConvNovoMid() { return "a:" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

    /* Mensagem com imagem ou áudio: o balão ocupa a largura toda do chat */
    function iaMsgTemMidia(m) {
        return (m && m.anexos || []).some(function (a) { return a && (a.tipo === "imagem" || a.tipo === "audio"); });
    }

    /* Grava a conversa atual (texto leve) + mídias novas; apaga mídias que saíram da conversa */
    async function iaConvPersistirAgora(dek, msgs) {
        if (SESSAO.apagado) return;
        const refs = new Set();
        const novas = [];
        const lista = msgs.map(function (m) {
            return {
                role: m.role,
                content: String(m.content == null ? "" : m.content),
                modeloLabel: m.modeloLabel || "",
                anexos: (m.anexos || []).filter(Boolean).map(function (a) {
                    if (!a.mid || String(a.mid).indexOf("a:") !== 0) a.mid = iaConvNovoMid();
                    refs.add(a.mid);
                    if (!iaConvMidias.has(a.mid)) novas.push(a);
                    return { nome: a.nome, tipo: a.tipo, mime: a.mime || "", mid: a.mid };
                })
            };
        });
        const velhas = [];
        iaConvMidias.forEach(function (id) { if (!refs.has(id)) velhas.push(id); });
        /* Cifra antes de abrir a transação (o IndexedDB a encerra enquanto espera a criptografia) */
        const regAtual = lista.length ? await iaConvCifrar(dek, "k", { k: "atual", mensagens: lista, atualizadoEm: Date.now() }) : null;
        const regMidias = [];
        for (let i = 0; i < novas.length; i++) {
            const a = novas[i];
            regMidias.push(await iaConvCifrar(dek, "id", { id: a.mid, nome: a.nome, tipo: a.tipo, mime: a.mime || "", dataUrl: a.dataUrl || "", texto: typeof a.texto === "string" ? a.texto : "" }));
        }
        const d = await iaConvAbrirDb();
        await new Promise(function (ok, no) {
            const tx = d.transaction(["estado", "midias"], "readwrite");
            const est = tx.objectStore("estado");
            const mid = tx.objectStore("midias");
            if (regAtual) est.put(regAtual); else est.delete("atual");
            regMidias.forEach(function (r) { mid.put(r); });
            velhas.forEach(function (id) { if (String(id).indexOf("a:") === 0) mid.delete(id); });
            tx.oncomplete = function () { ok(); };
            tx.onerror = tx.onabort = function () { no(tx.error || new Error("Falha ao gravar a conversa.")); };
        });
        iaConvMidias = refs;
    }

    function iaConvDescarregar() {
        clearTimeout(iaConvTimer);
        const dek = SESSAO.dek;   /* guardada agora: a gravação termina mesmo se a tela for bloqueada em seguida */
        if (!iaConvPronto || !dek) return iaConvFila;
        const msgs = iaHistoricoChat.slice();
        iaConvFila = iaConvFila.then(function () { return iaConvPersistirAgora(dek, msgs); }).then(function () { iaConvAvisou = false; }, function (e) {
            if (!iaConvAvisou) {
                iaConvAvisou = true;
                mostrarAlerta("Não consegui guardar a conversa neste aparelho: " + (e && e.message ? e.message : e), "erro");
            }
        });
        return iaConvFila;
    }

    /* Chamado a cada renderização do chat (toda mudança na conversa passa por ela) */
    function iaConvAgendar() {
        if (!iaConvPronto) return;
        clearTimeout(iaConvTimer);
        iaConvTimer = setTimeout(iaConvDescarregar, 250);
    }

    /* Lê uma conversa guardada ("atual" ou "fonte:<id>") junto com suas mídias */
    async function iaConvLerConversa(chave) {
        const d = await iaConvAbrirDb();
        const out = { reg: await iaConvDecifrar("k", await iaConvPedido(d, "estado", function (s) { return s.get(chave); })), midias: {} };
        const ids = [];
        ((out.reg && out.reg.mensagens) || []).forEach(function (m) {
            (m.anexos || []).forEach(function (a) { if (a && a.mid && ids.indexOf(a.mid) === -1) ids.push(a.mid); });
        });
        for (let i = 0; i < ids.length; i++) {
            out.midias[ids[i]] = await iaConvDecifrar("id", await iaConvPedido(d, "midias", function (s) { return s.get(ids[i]); }));
        }
        return out;
    }

    /* Monta as mensagens do chat a partir do que foi guardado. manterMid=true só para a conversa "atual" */
    function iaConvReconstruir(out, manterMid) {
        return (out.reg.mensagens || []).map(function (m) {
            const msg = { role: m.role === "assistant" ? "assistant" : "user", content: String(m.content || "") };
            if (m.modeloLabel) msg.modeloLabel = m.modeloLabel;
            if (msg.role === "user") msg.anexos = [];
            (m.anexos || []).forEach(function (a) {
                const r = a && out.midias[a.mid];
                if (!r) {
                    msg.content += (msg.content ? "\n\n" : "") + "[Anexo indisponível: " + String((a && a.nome) || "arquivo") + "]";
                    return;
                }
                const novo = { nome: a.nome, tipo: a.tipo, mime: a.mime || r.mime || "" };
                if (a.tipo === "texto") novo.texto = String(r.texto || "");
                else novo.dataUrl = String(r.dataUrl || "");
                if (a.tipo === "audio") {
                    try { novo.url = URL.createObjectURL(iaB64ParaBlob(novo.dataUrl.split(",")[1] || "", novo.mime)); } catch (e) { novo.url = ""; }
                }
                if (manterMid) novo.mid = a.mid;
                if (!msg.anexos) msg.anexos = [];
                msg.anexos.push(novo);
            });
            return msg;
        });
    }

    /* Ids das Fontes que têm conversa guardada (para mostrar o botão 💬 na lista) */
    async function iaConvCarregarIds() {
        const d = await iaConvAbrirDb();
        const chaves = await new Promise(function (ok, no) {
            const rq = d.transaction(["estado"], "readonly").objectStore("estado").getAllKeys();
            rq.onsuccess = function () { ok(rq.result || []); };
            rq.onerror = function () { no(rq.error); };
        });
        iaConvIds = new Set(chaves.filter(function (k) { return String(k).indexOf("fonte:") === 0; }).map(function (k) { return String(k).slice(6); }));
        if (gid("ia-fontes-lista")) iaRenderizarFontesLista();
    }

    /* Remove mídias "a:" soltas (sobras de uma queda no meio da gravação) antes de liberar a gravação */
    async function iaConvVarrerOrfas(refs) {
        const d = await iaConvAbrirDb();
        const chaves = await new Promise(function (ok, no) {
            const rq = d.transaction(["midias"], "readonly").objectStore("midias").getAllKeys(IDBKeyRange.bound("a:", "a:\uffff"));
            rq.onsuccess = function () { ok(rq.result || []); };
            rq.onerror = function () { no(rq.error); };
        });
        const sobras = chaves.filter(function (k) { return !refs.has(String(k)); });
        if (!sobras.length) return;
        await new Promise(function (ok) {
            const tx = d.transaction(["midias"], "readwrite");
            sobras.forEach(function (k) { tx.objectStore("midias").delete(k); });
            tx.oncomplete = ok; tx.onerror = tx.onabort = ok;
        });
    }

    /* Restaura a conversa que estava aberta quando o navegador foi fechado (uma única vez por carregamento) */
    function iaConvRestaurar() {
        if (iaConvRestPromessa) return iaConvRestPromessa;
        iaConvRestPromessa = (async function () {
            try {
                await iaConvFila;   /* gravação do bloqueio anterior ainda em andamento */
                await iaConvMigrar();
                const out = await iaConvLerConversa("atual");
                let restaurou = 0;
                if (out.reg && !iaHistoricoChat.length) {
                    iaHistoricoChat = iaConvReconstruir(out, true);
                    restaurou = iaHistoricoChat.length;
                }
                const refs = new Set();
                iaHistoricoChat.forEach(function (m) { (m.anexos || []).forEach(function (a) { if (a && a.mid) refs.add(a.mid); }); });
                try { await iaConvVarrerOrfas(refs); } catch (e) { /* sobras serão limpas na próxima abertura */ }
                iaConvMidias = refs;
                iaConvPronto = true;
                try { await iaConvCarregarIds(); } catch (e) { /* botão 💬 aparece na próxima atualização da lista */ }
                if (restaurou) {
                    if (gid("ia-chat-mensagens")) iaRenderizarChat();
                    if (!iaConvJaAvisou) mostrarAlerta("Conversa anterior restaurada (" + restaurou + " mensagem(ns)).", "sucesso");
                    iaConvJaAvisou = true;
                }
                return true;
            } catch (e) {
                iaConvRestPromessa = null;   /* tenta de novo na próxima chamada; enquanto isso o chat funciona como antes */
                return false;
            }
        })();
        return iaConvRestPromessa;
    }

    /* Copia a conversa (com imagens, áudios, PDFs e textos anexados) para chaves próprias da Fonte recém-criada */
    async function iaConvGuardarParaFonte(fonteId, msgs) {
        let n = 0, nImg = 0, nAud = 0;
        const midias = [];
        const lista = msgs.map(function (m) {
            return {
                role: m.role,
                content: String(m.content == null ? "" : m.content),
                modeloLabel: m.modeloLabel || "",
                anexos: (m.anexos || []).filter(Boolean).map(function (a) {
                    n++;
                    if (a.tipo === "imagem") nImg++; else if (a.tipo === "audio") nAud++;
                    const mid = "f:" + fonteId + ":" + n;
                    midias.push({ id: mid, nome: a.nome, tipo: a.tipo, mime: a.mime || "", dataUrl: a.dataUrl || "", texto: typeof a.texto === "string" ? a.texto : "" });
                    return { nome: a.nome, tipo: a.tipo, mime: a.mime || "", mid: mid };
                })
            };
        });
        const dek = SESSAO.dek;
        const regFonte = await iaConvCifrar(dek, "k", { k: "fonte:" + fonteId, mensagens: lista, salvoEm: Date.now() });
        for (let i = 0; i < midias.length; i++) midias[i] = await iaConvCifrar(dek, "id", midias[i]);
        const d = await iaConvAbrirDb();
        await new Promise(function (ok, no) {
            const tx = d.transaction(["estado", "midias"], "readwrite");
            tx.objectStore("estado").put(regFonte);
            midias.forEach(function (r) { tx.objectStore("midias").put(r); });
            tx.oncomplete = function () { ok(); };
            tx.onerror = tx.onabort = function () { no(tx.error || new Error("Falha ao gravar as mídias da conversa.")); };
        });
        iaConvIds.add(String(fonteId));
        return { imagens: nImg, audios: nAud };
    }

    /* Apaga a conversa guardada (e suas mídias) quando a Fonte é excluída */
    function iaConvApagarFonte(id) {
        iaConvIds.delete(String(id));
        return iaConvAbrirDb().then(function (d) {
            return new Promise(function (ok) {
                const tx = d.transaction(["estado", "midias"], "readwrite");
                tx.objectStore("estado").delete("fonte:" + id);
                tx.objectStore("midias").delete(IDBKeyRange.bound("f:" + id + ":", "f:" + id + ":\uffff"));
                tx.oncomplete = ok; tx.onerror = tx.onabort = ok;
            });
        }).catch(function () { /* ignora */ });
    }

    /* 💬 Abre no chat uma conversa guardada numa Fonte (com imagens e áudios) */
    async function iaConvAbrirDaFonte(id) {
        if (iaEnviando) return mostrarAlerta("Aguarde a resposta terminar para abrir outra conversa.", "erro");
        const out = await iaConvLerConversa("fonte:" + id);
        if (!out.reg) return mostrarAlerta("Esta Fonte não tem conversa guardada com mídias.", "erro");
        if (iaHistoricoChat.length && !window.confirm("Abrir esta conversa no chat?\n\nA conversa que está no chat agora será substituída. Se ainda não salvou, cancele e use 💾 Salvar Conversa antes.")) return;
        iaPararVoz();
        iaGravarParar(false);
        iaHistoricoChat.forEach(function (m) { iaLiberarAnexos(m.anexos); });
        iaLiberarAnexos(iaAnexosPend);
        iaHistoricoChat = iaConvReconstruir(out, false);
        iaEditandoIdx = -1;
        iaAnexosPend = [];
        garantirChatFlutuante();
        iaRenderizarAnexos();
        iaAbrirChat(false);
        mostrarAlerta("Conversa aberta no chat.", "sucesso");
    }

    /* Grava imediatamente quando o navegador vai para segundo plano ou fecha */
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") iaConvDescarregar(); });
    window.addEventListener("pagehide", function () { iaConvDescarregar(); });
    document.addEventListener("erp:bloqueando", function () { iaConvDescarregar(); });

    /* 🔒 Bloqueou: para microfone, voz e envio, e tira da memória a conversa, as Fontes e as chaves (a conversa já foi para a fila de gravação) */
    window.agenteAoBloquear = function () {
        [function () { if (iaAbortCtrl) iaAbortCtrl.abort(); }, iaPararVoz, function () { iaGravarParar(false); }].forEach(function (f) { try { f(); } catch (e) { console.warn(e); } });
        clearTimeout(iaConvTimer);
        iaHistoricoChat.forEach(function (m) { iaLiberarAnexos(m.anexos); });
        iaLiberarAnexos(iaAnexosPend);
        iaHistoricoChat = []; iaAnexosPend = []; iaFontesCache = []; iaEdtHistorico = [];
        iaFontesSessao.clear(); iaEditandoIdx = -1; iaEditTexto = "";
        iaHubState = { ativaId: "", conexoes: [] }; iaHubCarregado = false; iaHubPromessa = null;
        iaConvPronto = false; iaConvRestPromessa = null; iaConvMidias = new Set(); iaConvIds = new Set();
    };

    /* Markdown da conversa atual (usado por 💾 Salvar Conversa e por ⬇️ Baixar .md) */
    function iaConversaMarkdown() {
        return iaHistoricoChat.map(function (m) {
            const cab = m.role === "user" ? "# USUARIO:" : "# AGENTE:";
            let corpo = String(m.content || "");
            if (m.anexos && m.anexos.length) {
                corpo = (corpo ? corpo + "\n\n" : "") + "[Anexos: " + m.anexos.map(function (a) { return a.nome; }).join(", ") + "]";
            }
            return cab + "\n" + iaCercaSegura(corpo);
        }).join("\n\n");
    }

    /* ⬇️ Baixa a conversa em .md direto (sem perguntar título e sem gravar nas Fontes); nome no padrão conversa_DDMMAAHHMM.md */
    function iaBaixarConversaMd() {
        if (!iaHistoricoChat.length) return mostrarAlerta("Não há mensagens na conversa para baixar.", "erro");
        iaBaixarTexto(iaNomePadrao("conversa", false), iaConversaMarkdown());
    }

    /* Grava a conversa como Fonte no banco (store "contexto") */
    async function iaSalvarConversaFonte() {
        if (!iaHistoricoChat.length) return mostrarAlerta("Não há mensagens na conversa para salvar.", "erro");
        const sugestao = iaNomePadrao("conversa", false);
        const resp = typeof window.prompt === "function" ? window.prompt("Digite o título da Fonte:", sugestao) : sugestao;
        if (resp === null) return;
        const titulo = iaNomePadrao(String(resp || "").trim() || "conversa", false);
        const md = iaConversaMarkdown();
        try {
            const novoId = await iaGravarFonteRegistro({ titulo: titulo, conteudo: md, imagens: [], ativo: true, atualizadoEm: Date.now() });
            let extra = "", falhaMidia = "";
            try {
                const r = await iaConvGuardarParaFonte(novoId, iaHistoricoChat.slice());
                if (r.imagens || r.audios) extra = " (" + (r.imagens ? r.imagens + " imagem(ns)" : "") + (r.imagens && r.audios ? " e " : "") + (r.audios ? r.audios + " áudio(s)" : "") + " guardado(s))";
            } catch (e) { falhaMidia = e.message; }
            await iaCarregarFontes();
            iaRenderizarFontesLista();
            iaSincronizarEditor();
            if (falhaMidia) mostrarAlerta("Conversa salva nas Fontes, mas as imagens/áudios não foram guardados: " + falhaMidia, "erro");
            else mostrarAlerta("Conversa salva nas Fontes: " + titulo + extra, "sucesso");
        } catch (e) {
            mostrarAlerta("Falha ao salvar a conversa nas Fontes: " + e.message, "erro");
        }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 9: CHAT FLUTUANTE, ENVIO E AÇÕES EM MENSAGENS */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function iaAcoesHtml(i, bot) {
        return '<div class="iac-act">' +
            iaVozBotoesHtml(i) +
            '<button type="button" data-acao="copiar" data-i="' + i + '">📋 Copiar</button>' +
            '<button type="button" data-acao="baixar" data-i="' + i + '">⬇️ Baixar</button>' +
            '<button type="button" data-acao="editar" data-i="' + i + '">✏️ Editar</button>' +
            '<button type="button" data-acao="executar" data-i="' + i + '" title="Apagar mensagens seguintes e enviar esta novamente">🚀 Executar</button>' +
            '<button type="button" data-acao="salvar_fonte" data-i="' + i + '">💾 Fonte</button>' +
            '<button type="button" data-acao="apagar" data-i="' + i + '">🗑️ Apagar</button>' +
        '</div>';
    }

    function iaEditorHtml(i) {
        return '<div class="iac-edit"><textarea id="ia-edit-ta" data-i="' + i + '" rows="4">\n' + esc(iaEditTexto) + '</textarea>' +
            '<div class="iac-edit-bt"><button type="button" class="no" data-acao="cancelar" data-i="' + i + '">Cancelar</button>' +
            '<button type="button" class="ok" data-acao="salvar" data-i="' + i + '">Salvar</button></div></div>';
    }

    function iaRenderizarChat(manterScroll) {
        iaConvAgendar();
        const box = gid("ia-chat-mensagens");
        if (!box) return;
        const ta0 = gid("ia-edit-ta");
        if (ta0 && iaEditandoIdx >= 0 && +ta0.getAttribute("data-i") === iaEditandoIdx) iaEditTexto = ta0.value;

        if (!iaHistoricoChat.length && !iaEnviando) {
            iaEditandoIdx = -1;
            box.innerHTML = '<div class="iac-empty"><div class="iac-empty-ic">✦</div><h3>Como posso ajudar?</h3><p>Pergunte sobre os produtos, vendas, fontes ou envie arquivos.</p></div>';
            iaAtualizarControlesBarra();
            return;
        }

        const st = box.scrollTop;
        let h = '<div class="iac-col">';

        iaHistoricoChat.forEach(function (m, i) {
            const editando = (i === iaEditandoIdx);
            if (m.role === "user") {
                if (editando) h += '<div class="iac-user-wrap edit">' + iaEditorHtml(i) + '</div>';
                else {
                    const txtU = String(m.content || "");
                    const longo = txtU.length > 4000;
                    const vis = (longo && !m.expandida) ? txtU.slice(0, 1500) + "\n… [" + txtU.length + " caracteres. O texto completo foi enviado à IA]" : txtU;
                    h += '<div class="iac-user-wrap' + (iaMsgTemMidia(m) ? ' iac-wide' : '') + '">' + iaAnexosMsgHtml(m.anexos) + (txtU ? '<div class="iac-user">' + esc(vis) + '</div>' : '') +
                        (longo ? '<button type="button" class="iac-exp" data-acao="' + (m.expandida ? "recolher" : "expandir") + '" data-i="' + i + '">' + (m.expandida ? "▲ Recolher" : "▼ Mostrar tudo") + '</button>' : '') +
                        iaAcoesHtml(i, false) + '</div>';
                }
            } else {
                h += '<div class="iac-bot"><div class="iac-av">✦</div><div class="iac-bot-body">' +
                    '<div class="iac-who">' + esc(m.modeloLabel || "IA") + '</div>' +
                    (editando ? iaEditorHtml(i) : '<div class="iac-md">' + iaMd(m.content) + '</div>' +
                        (m.extracoes || []).map(function (extr, b) {
                            if (extr.resolvida === "ok") return '<p style="font-size:12px;color:#16a34a;margin-top:6px">✅ Cadastrado (' + esc(extr.nome) + ').</p>';
                            if (extr.resolvida === "cancelado") return '<p style="font-size:12px;color:#6b7280;margin-top:6px">❌ Descartado.</p>';
                            return '<div style="margin-top:6px"><button type="button" data-acao="extrator_confirmar" data-i="' + i + '" data-b="' + b + '" style="background:#16a34a;color:#fff;font-weight:bold;padding:6px 10px;border-radius:6px;font-size:13px;margin-right:6px">✅ Cadastrar</button><button type="button" data-acao="extrator_cancelar" data-i="' + i + '" data-b="' + b + '" style="background:#e5e7eb;color:#111;padding:6px 10px;border-radius:6px;font-size:13px">❌ Não, obrigado</button></div>';
                        }).join("") +
                        iaAcoesHtml(i, true)) +
                '</div></div>';
            }
        });

        if (iaEnviando) {
            h += '<div class="iac-bot"><div class="iac-av">✦</div><div class="iac-bot-body"><div class="iac-typing"><i></i><i></i><i></i></div></div></div>';
        }
        h += '</div>';
        box.innerHTML = h;
        iaAjustarEditor();
        box.scrollTop = manterScroll ? st : box.scrollHeight;
        iaAtualizarControlesBarra();
    }

    function iaCopiarTexto(t, rotulo) {
        const ok = function () { mostrarAlerta(rotulo || "Mensagem copiada.", "sucesso"); };
        const fallback = function () {
            try {
                const ta = document.createElement("textarea");
                ta.value = t; ta.setAttribute("readonly", "");
                ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
                document.body.appendChild(ta); ta.select();
                const r = document.execCommand("copy");
                document.body.removeChild(ta);
                if (r) ok(); else mostrarAlerta("Não foi possível copiar.", "erro");
            } catch (e) { mostrarAlerta("Não foi possível copiar.", "erro"); }
        };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(ok, fallback);
        else fallback();
    }

    async function iaAcaoMensagem(acao, i, b) {
        const m = iaHistoricoChat[i];
        if (!m) return;
        if (acao === "extrator_confirmar" || acao === "extrator_cancelar") {
            const extr = m.extracoes && m.extracoes[b];
            if (!extr) return;
            if (acao === "extrator_cancelar") { extr.resolvida = "cancelado"; iaRenderizarChat(true); return; }
            const def = iaExtratores.find(function (x) { return x.marcador === extr.marcador; });
            if (!def) return mostrarAlerta("Módulo responsável não está carregado.", "erro");
            const msgAnterior = iaHistoricoChat[i - 1];
            const anexoChat = msgAnterior && (msgAnterior.anexos || []).find(function (a) { return a.tipo === "imagem" || a.tipo === "pdf"; });
            try { await def.aoConfirmar(extr.dados, anexoChat); extr.resolvida = "ok"; iaRenderizarChat(true); }
            catch (e) { mostrarAlerta("Erro ao cadastrar: " + e.message, "erro"); }
            return;
        }
        if (acao === "expandir" || acao === "recolher") { m.expandida = (acao === "expandir"); iaRenderizarChat(true); return; }
        if (acao === "copiar") return iaCopiarTexto(String(m.content || ""));
      
        if (acao === "executar") {
            if (iaEnviando) return mostrarAlerta("Aguarde a resposta atual terminar.", "erro");
            if (!window.confirm("Deseja executar novamente a partir desta mensagem? \n\n⚠️ ATENÇÃO: Todas as mensagens e respostas posteriores a esta serão APAGADAS do histórico desta conversa.")) return;

            iaPararVoz();
            let idxUser = i;
            // Se o usuário clicou em 'Executar' na resposta da IA, voltamos para o prompt dele
            if (m.role === "assistant") idxUser = i - 1;

            const msgAlvo = iaHistoricoChat[idxUser];
            if (!msgAlvo || msgAlvo.role !== "user") return mostrarAlerta("Não foi possível encontrar a pergunta original para reexecutar.", "erro");

            // 1. Prepara o campo de entrada com o conteúdo da mensagem alvo
            const inp = gid("ia-chat-input");
            if (inp) inp.value = msgAlvo.content || "";
            
            // 2. Restaura os anexos para a fila de pendentes
            iaLiberarAnexos(iaAnexosPend);
            iaAnexosPend = JSON.parse(JSON.stringify(msgAlvo.anexos || [])); 

            // 3. Trunca o histórico: remove a mensagem alvo e tudo que vem depois
            // Ela será reinserida naturalmente pela função iaEnviarMensagem()
            const removidos = iaHistoricoChat.splice(idxUser);
            removidos.forEach(function(rm) { if (rm !== msgAlvo) iaLiberarAnexos(rm.anexos); });

            // 4. Dispara o envio
            return iaEnviarMensagem();
        }



       if (acao === "baixar") return iaBaixarTexto("mensagem_" + carimbo() + ".md", String(m.content || ""));
        if (acao === "salvar_fonte") {
            const titEl = gid("ia-fonte-titulo");
            const txtEl = gid("ia-fonte-texto");
            if (titEl && txtEl) {
                iaFonteEditId = null;
                const insChk = gid("ia-fonte-instrucao");
                if (insChk) insChk.checked = false;
                titEl.value = iaNomePadrao(m.role === "user" ? "nota_usuario" : "resposta_ia", false);
                txtEl.value = String(m.content || "");
                await iaSalvarFonteNoBanco();
            } else {
                await iaGravarFonteRegistro({
                    titulo: iaNomePadrao(m.role === "user" ? "nota_usuario" : "resposta_ia", false),
                    conteudo: String(m.content || ""),
                    imagens: [],
                    ativo: true,
                    atualizadoEm: Date.now()
                });
                await iaCarregarFontes();
                iaRenderizarFontesLista();
                mostrarAlerta("Mensagem salva nas Fontes do banco!", "sucesso");
            }
            return;
        }
        if (iaEnviando) return mostrarAlerta("Aguarde a resposta terminar para editar ou apagar.", "erro");
        if (acao === "editar") {
            iaPararVoz();
            iaEditandoIdx = i; iaEditTexto = String(m.content || "");
            iaRenderizarChat(true);
            const ta = gid("ia-edit-ta");
            if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
            return;
        }
        if (acao === "cancelar") { iaEditandoIdx = -1; iaRenderizarChat(true); return; }
        if (acao === "salvar") {
            const ta = gid("ia-edit-ta");
            const novo = ta ? ta.value.trim() : "";
            if (!novo && !(m.anexos && m.anexos.length)) return mostrarAlerta("A mensagem não pode ficar vazia. Use Apagar para removê-la.", "erro");
            m.content = novo; iaEditandoIdx = -1;
            iaRenderizarChat(true);
            return mostrarAlerta("Mensagem atualizada.", "sucesso");
        }
        if (acao === "apagar") {
            if (!window.confirm("Apagar esta mensagem? Ela também sai da memória enviada nas próximas perguntas.")) return;
            iaPararVoz();
            iaLiberarAnexos(m.anexos);
            iaHistoricoChat.splice(i, 1);
            if (iaEditandoIdx === i) iaEditandoIdx = -1; else if (iaEditandoIdx > i) iaEditandoIdx--;
            iaRenderizarChat(true);
        }
    }

    async function iaEnviarMensagem() {
        if (iaEnviando) return;
        if (iaEditandoIdx >= 0) return mostrarAlerta("Salve ou cancele a edição da mensagem antes de enviar.", "erro");
        if (iaRec) return mostrarAlerta("Toque em ✔ Anexar (ou ✕) para terminar a gravação antes de enviar.", "erro");
        if (!iaHubCarregado) await iaCarregarHub();
        const conn = iaObterConexaoAtiva();
        if (!conn) return mostrarAlerta("Cadastre uma conexão de IA na aba 🤖 Agente de IA.", "erro");

        const inp = gid("ia-chat-input");
        const texto = inp ? inp.value.trim() : "";
        if (!texto && !iaAnexosPend.length) return;

        const anexos = iaAnexosPend.slice();
        iaAnexosPend = [];
        iaRenderizarAnexos();
        if (inp) { inp.value = ""; inp.style.height = ""; }
        iaPararVoz();

        /* Salva arquivos de texto grandes automaticamente como Fonte no banco */
        for (let i = 0; i < anexos.length; i++) {
            const a = anexos[i];
            if (a.tipo === "texto" && a.texto.length > IA_ANEXO_INLINE && db) {
                try {
                    const existente = iaFontesCache.find(function (x) {
                        return x.titulo === a.nome && String(x.conteudo || "").length === a.texto.length;
                    });
                    if (existente) {
                        iaFontesSessao.add(String(existente.id));
                    } else {
                        const novoId = await iaGravarFonteRegistro({ titulo: a.nome, conteudo: a.texto, imagens: [], ativo: false, atualizadoEm: Date.now() });
                        iaFontesSessao.add(String(novoId));
                    }
                } catch (e) { /* ignora erro pontual */ }
            }
        }
        await iaCarregarFontes();
        iaRenderizarFontesLista();

        iaHistoricoChat.push({ role: "user", content: texto, anexos: anexos });
        iaEnviando = true;
        const ctrl = new AbortController();
        iaAbortCtrl = ctrl;
        iaRenderizarChat();
        iaAtualizarControlesBarra();
        if (typeof window.iaAtividadeIniciar === "function") window.iaAtividadeIniciar();

        try {
            const sys = await iaMontarSystemPrompt(texto, anexos);
            const recorte = iaHistoricoChat.slice(-12);
            const msgs = recorte.map(function (m, ix) {
                const ehUltima = ix === recorte.length - 1;
                let c = m.content || "";
                const imagens = [], pdfs = [], audios = [];
                (m.anexos || []).forEach(function (a) {
                    if (a.tipo === "texto") {
                        const limite = a.texto.length > IA_ANEXO_INLINE ? IA_ANEXO_INLINE : a.texto.length;
                        c += "\n\n[Arquivo: " + a.nome + (a.texto.length > IA_ANEXO_INLINE ? " — salvo em Fontes, trecho inicial" : "") + "]\n" + a.texto.slice(0, limite);
                    } else if (a.tipo === "imagem") {
                        imagens.push({ mime: a.mime, b64: a.dataUrl.split(",")[1], dataUrl: a.dataUrl });
                    } else if (a.tipo === "pdf") {
                        pdfs.push({ mime: a.mime, b64: a.dataUrl.split(",")[1] });
                    } else if (a.tipo === "audio") {
                        /* Áudio vai inteiro só na pergunta atual; nas antigas fica só o aviso (evita reenviar MBs a cada turno) */
                        if (ehUltima) audios.push({ mime: a.mime, b64: a.dataUrl.split(",")[1] });
                        else c += "\n\n[Áudio enviado antes: " + a.nome + "]";
                    }
                });
                return { role: m.role, content: c || (audios.length ? "Ouça o áudio em anexo e responda." : "Analise o anexo."), imagens: imagens, pdfs: pdfs, audios: audios };
            });

            const primeira = await iaChamarComFallback(conn, sys, msgs, ctrl.signal);
            if (ctrl.signal.aborted) return;
            const finalRes = await iaCompletarResposta(sys, msgs, primeira, ctrl.signal);
            if (ctrl.signal.aborted) return;

            let textoVisivel = finalRes.texto;
            const extraidos = iaExtrairBlocos(finalRes.texto);
            extraidos.forEach(function (e) { textoVisivel = textoVisivel.replace(new RegExp("<<<" + e.marcador + ">>>[\\s\\S]*?<<<FIM_" + e.marcador + ">>>", "i"), "").trim(); });
            iaHistoricoChat.push({ role: "assistant", content: textoVisivel, extracoes: extraidos.length ? extraidos : undefined, modeloLabel: finalRes.conn.nome + " (" + finalRes.conn.modelo + ")" });
            iaStatus("🟢 " + finalRes.conn.nome + " (" + finalRes.conn.modelo + ") • ~" + Math.max(1, Math.round(iaTamanhoPayload(sys, msgs) / 3500)) + "k tokens enviados");
            if (iaOpts.vozAuto) iaLerMensagem(iaHistoricoChat.length - 1);
        } catch (err) {
            if (err && (err.name === "AbortError" || ctrl.signal.aborted)) {
                iaStatus("⏹️ Processo interrompido.");
            } else {
                iaHistoricoChat.push({ role: "assistant", content: "⚠️ Erro: " + err.message, modeloLabel: "Sistema" });
                iaStatus("⚠️ Falha na IA");
                mostrarAlerta("Erro na IA: " + err.message, "erro");
            }
        } finally {
            iaEnviando = false;
            if (iaAbortCtrl === ctrl) iaAbortCtrl = null;
            iaRenderizarChat();
            iaAtualizarControlesBarra();
            if (typeof window.iaAtividadeFinalizar === "function") window.iaAtividadeFinalizar();
        }
    }

    /* ---- Telas do Agente: Chat (camada de tela cheia), Config e Fontes (desenhadas no palco) ----
       Os 3 botões ficam fixos na barra inferior do index e chamam window.agenteIr(tela). */
    let iaTelaAtual = "config";

    function iaChatAberto() {
        const p = gid("chat-flut-painel");
        return !!(p && p.classList.contains("aberto"));
    }

    /* Destaca na barra inferior a tela ativa (chat aberto, ou config/fontes quando o Agente está no palco) */
    function iaMarcarBarra() {
        const aba = typeof abaAtual !== "undefined" ? abaAtual : "";
        const ativa = iaChatAberto() ? "chat" : (aba === "agente" ? iaTelaAtual : "");
        [["chat", "bar-chat"], ["config", "bar-config"], ["fontes", "bar-fontes"]].forEach(function (p) {
            const b = gid(p[1]);
            if (b) b.classList.toggle("ativo", ativa === p[0]);
        });
    }

    function iaAbrirChat(foco) {
        garantirChatFlutuante();
        const p = gid("chat-flut-painel");
        if (!p) return;
        p.classList.add("aberto");
        iaRenderizarChat();
        iaMarcarBarra();
        if (foco) { const i = gid("ia-chat-input"); if (i) i.focus(); }
    }

    function iaFecharChat() {
        const p = gid("chat-flut-painel");
        if (p) p.classList.remove("aberto");
        iaMarcarBarra();
    }

    /* Alterna entre Config e Fontes dentro do palco (todos os campos continuam na página, só ficam escondidos) */
    function iaMostrarTela(tela) {
        iaTelaAtual = tela === "fontes" ? "fontes" : "config";
        const cfg = iaTelaAtual === "config";
        [["ia-card-conexao", cfg], ["ia-card-ranking", cfg], ["ia-card-nova-conn", cfg], ["ia-card-nuvem", cfg], ["ia-card-fontes", !cfg]].forEach(function (p) {
            const el = gid(p[0]);
            if (el) el.hidden = !p[1];
        });
        const t = gid("ia-tela-titulo"), d = gid("ia-tela-desc");
        if (t) t.textContent = cfg ? "⚙️ Config do Agente e Supabase" : "📁 Fontes e Skills";
        if (d) d.textContent = cfg
            ? "Conexões de IA (chaves de API), contexto enviado ao agente, opções do chat e, no fim da página, o Supabase."
            : "Edite e gerencie as Fontes e Skills guardadas no banco. Imprima, baixe ou ligue/desligue o que a IA pode ler.";
        iaMarcarBarra();
    }

    /* Chamada pelos botões da barra inferior (💬 Chat, ⚙️ Config, 📁 Fontes) */
    window.agenteIr = function (tela) {
        if (tela === "chat") return iaAbrirChat(true);
        iaFecharChat();
        iaTelaAtual = tela === "fontes" ? "fontes" : "config";
        if (gid("ia-card-conexao")) iaMostrarTela(iaTelaAtual);   /* o Agente já está no palco */
        else mostrarAba("agente");                                 /* senão abre o Agente (desenhar usa iaTelaAtual) */
        iaMarcarBarra();
    };

    /* O index chama isto em toda troca de aba: fecha o chat e atualiza a barra */
    window.agenteAoTrocarAba = function () {
        const p = gid("chat-flut-painel");
        if (p) p.classList.remove("aberto");
        iaMarcarBarra();
    };

    /* Cria a tela do Chat (camada de tela cheia acima do conteúdo e abaixo da barra inferior) */
    function garantirChatFlutuante() {
        if (!SESSAO.chave || gid("chat-flut-painel")) return;
        iaInjetarEstilos();
        const painel = document.createElement("div");
        painel.id = "chat-flut-painel";
        painel.innerHTML =
            '<div id="chat-flut-head">' +
                '<span class="cfh-tit">🤖 Agente de IA</span>' +
            '</div>' +
            '<section id="ia-sub-chat"><div class="iac-card" id="ia-chat-card">' +
                '<p id="ia-chat-status" class="iac-status"></p>' +
                '<div id="ia-chat-mensagens" class="iac-msgs" aria-live="polite"></div>' +
                '<div class="iac-comp">' +
                '<div class="iac-box">' +
                    '<div id="ia-chat-menu-anexo" class="iac-menu" hidden>' +
                        '<button id="ia-anx-cam" type="button"><span>📷</span>Câmera</button>' +
                        '<button id="ia-anx-fotos" type="button"><span>🖼️</span>Fotos</button>' +
                        '<button id="ia-anx-arq" type="button"><span>📁</span>Arquivos</button>' +
                        '<div class="iac-sep"></div>' +
                        '<button id="ia-anx-audio" type="button"><span>🎤</span>Gravar áudio</button>' +
                    '</div>' +
                    '<div id="ia-chat-rec" class="iac-rec" hidden><span>🔴 Gravando <b id="ia-rec-tempo">0:00</b></span><button id="ia-rec-ok" type="button">✔ Anexar</button><button id="ia-rec-cancel" type="button" class="no">✕</button></div>' +
                    '<div id="ia-chat-anexos" class="iac-chips" hidden></div>' +
                    '<div class="iac-row">' +
                        '<input type="file" id="ia-chat-cam" accept="image/*" capture="environment" hidden>' +
                        '<input type="file" id="ia-chat-fotos" accept="image/*" multiple hidden>' +
                        '<input type="file" id="ia-chat-arquivo" accept=".pdf,application/pdf,text/*,.md,.csv,.json,.xml,.html,.htm,.css,.js,.ts,.sql,.log,.py,.php,.java,.yml,.yaml,.svg,audio/*,.mp3,.wav,.ogg,.opus,.m4a,.aac,.flac,.webm" multiple hidden>' +
                        '<button id="btn-cf-anexo" type="button" class="iac-ic iac-attach" title="Anexar">+</button>' +
                        '<textarea id="ia-chat-input" rows="1" placeholder="Pergunte ao agente..."></textarea>' +
                        '<button id="ia-chat-enviar" type="button" class="iac-ic iac-send" title="Enviar">➤</button>' +
                    '</div>' +
                '</div>' +
                '<div class="iac-btns-bar">' +
                    '<button id="ia-chat-salvar-conversa" type="button" class="iac-act-btn salvar">💾 Salvar Conversa</button>' +
                    '<button id="ia-chat-baixar-conversa" type="button" title="Baixar a conversa em markdown, sem salvar nas Fontes" class="iac-act-btn">⬇️ Baixar .md</button>' +
                    '<button id="btn-cf-nova" type="button" class="iac-act-btn" style="background-color: #b42318; color: #ffffff;">🧹 Limpar Chat</button>' +
                '</div></div>' +
            '</div></section>';

        document.body.appendChild(painel);

        gid("btn-cf-nova").onclick = function () {
            if (iaHistoricoChat.length && !window.confirm("Começar uma nova conversa?\n\nA conversa atual será apagada do chat. Se quiser guardá-la, cancele e use 💾 Salvar Conversa antes.")) return;
            iaPararVoz();
            iaGravarParar(false);
            iaHistoricoChat.forEach(function (m) { iaLiberarAnexos(m.anexos); });
            iaLiberarAnexos(iaAnexosPend);
            iaHistoricoChat = [];
            iaFontesSessao.clear();
            iaEditandoIdx = -1;
            iaAnexosPend = [];
            iaRenderizarAnexos();
            iaRenderizarChat();
        };

        const menuAnexo = gid("ia-chat-menu-anexo");
        gid("btn-cf-anexo").onclick = function () { menuAnexo.hidden = !menuAnexo.hidden; };
        gid("ia-anx-cam").onclick = function () { menuAnexo.hidden = true; gid("ia-chat-cam").click(); };
        gid("ia-anx-fotos").onclick = function () { menuAnexo.hidden = true; gid("ia-chat-fotos").click(); };
        gid("ia-anx-arq").onclick = function () { menuAnexo.hidden = true; gid("ia-chat-arquivo").click(); };
        gid("ia-anx-audio").onclick = function () { menuAnexo.hidden = true; iaGravarIniciar(); };
        gid("ia-rec-ok").onclick = function () { iaGravarParar(true); };
        gid("ia-rec-cancel").onclick = function () { iaGravarParar(false); };
        ["ia-chat-cam", "ia-chat-fotos", "ia-chat-arquivo"].forEach(function (id) {
            gid(id).onchange = function () { iaAdicionarArquivos(this.files); this.value = ""; };
        });
        painel.addEventListener("click", function (ev) {
            if (!menuAnexo.hidden && !ev.target.closest("#ia-chat-menu-anexo") && !ev.target.closest("#btn-cf-anexo")) menuAnexo.hidden = true;
        });

        gid("ia-chat-enviar").onclick = function () { if (iaEnviando) iaPararProcesso(); else iaEnviarMensagem(); };
        gid("ia-chat-salvar-conversa").onclick = iaSalvarConversaFonte;
        gid("ia-chat-baixar-conversa").onclick = iaBaixarConversaMd;

        gid("ia-chat-input").oninput = function () { this.style.height = "auto"; this.style.height = Math.max(40, Math.min(this.scrollHeight, 160)) + "px"; };
        gid("ia-chat-anexos").onclick = function (ev) { const b = ev.target.closest("[data-rm-anexo]"); if (b) { iaLiberarAnexos(iaAnexosPend.splice(+b.getAttribute("data-rm-anexo"), 1)); iaRenderizarAnexos(); } };
        gid("ia-chat-mensagens").onclick = function (ev) {
            const cb = ev.target.closest("[data-cod]");
            if (cb) return iaAcaoCodigo(cb);
            const vs = ev.target.closest("[data-voz-stop]");
            if (vs) return iaPararVoz();
            const v = ev.target.closest("[data-voz]");
            if (v) return iaLerMensagem(+v.getAttribute("data-voz"));
            const a = ev.target.closest("[data-acao]");
            if (a) iaAcaoMensagem(a.getAttribute("data-acao"), +a.getAttribute("data-i"), a.hasAttribute("data-b") ? +a.getAttribute("data-b") : undefined);
        };
        gid("ia-chat-mensagens").oninput = function (ev) {
            if (ev.target && ev.target.id === "ia-edit-ta") iaAjustarEditor();
        };
        iaAtualizarControlesBarra();
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 10: RENDERIZAÇÃO DA TELA (ERP_MODULOS.agente) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function iaRenderizarSeletorConexoes() {
        const sel = gid("ia-chat-conexao");
        if (!sel) return;
        if (!iaHubState.conexoes.length) {
            sel.innerHTML = '<option value="">Nenhuma conexão cadastrada</option>';
            return;
        }
        sel.innerHTML = iaHubState.conexoes.map(function (c) {
            return '<option value="' + esc(c.id) + '">' + esc(c.nome) + ' (' + esc(c.provedor) + ' • ' + esc(c.modelo) + ')</option>';
        }).join("");
        const ativa = iaObterConexaoAtiva();
        if (ativa) sel.value = ativa.id;
    }

    /* Assim que o login terminar, carrega o hub (e migra skills antigas) e cria o chat flutuante,
       sem precisar abrir a aba "Agente de IA" antes. */
    document.addEventListener("erp:liberado", function () {
        iaCarregarHub().then(function () { return iaConvRestaurar(); }).then(function () { garantirChatFlutuante(); })
            .catch(function (e) { console.warn("Agente ainda não carregado:", e); /* tenta de novo quando o chat for aberto */ });
    });

    window.ERP_MODULOS.agente = {
        desenhar: async function (root) {
            await iaCarregarHub();
            await iaCarregarFontes();
            iaFontesSel.clear();
            await iaConvRestaurar();
            garantirChatFlutuante();

            root.innerHTML =
                '<h2 id="ia-tela-titulo" class="text-lg font-bold text-gray-700 mb-1">⚙️ Config do Agente e Supabase</h2>' +
                '<p id="ia-tela-desc" class="text-xs text-gray-500 mb-3"></p>' +
                '<div class="space-y-4">' +
                    '<div id="ia-card-conexao" class="bg-white rounded shadow p-4">' +
                        '<h3 class="font-bold text-gray-700 mb-2">💬 Conexão Ativa e Contexto</h3>' +
                        '<div class="flex flex-wrap gap-2 mb-3">' +
                            '<select id="ia-chat-conexao" class="flex-1 min-w-[160px] border rounded p-2 text-sm bg-white"></select>' +
                            '<button id="btn-ia-abrir-chat" type="button" class="bg-green-600 text-white font-bold rounded px-3 py-2 text-sm">💬 Abrir Chat</button>' +
                        '</div>' +
                        '<div class="space-y-2 text-sm">' +
                            '<label class="flex items-center gap-2"><input id="ia-ctx-sistema" type="checkbox" class="h-4 w-4"> Incluir dados da loja (produtos, estoque, vendas)</label>' +
                            '<label class="flex items-center gap-2"><input id="ia-ctx-ctx" type="checkbox" class="h-4 w-4"> Usar Fontes e Skills do banco</label>' +
                            '<div class="flex flex-wrap items-center gap-2 pl-6 text-xs text-gray-600">' +
                                '<span>Modo de leitura das Fontes:</span>' +
                                '<select id="ia-fontes-modo" class="w-full min-w-0 border rounded p-1 bg-white text-xs">' +
                                    '<option value="auto">Automático (em partes + ranking)</option>' +
                                    '<option value="rapida">Rápida</option>' +
                                    '<option value="completa">Completa (em partes)</option>' +
                                    '<option value="total">Total (Fontes marcadas inteiras, exige modelo grande)</option>' +
                                '</select>' +
                            '</div>' +
                            '<label class="flex items-center gap-2"><input id="ia-auto-troca" type="checkbox" class="h-4 w-4"> Troca automática de modelo se der erro/cota</label>' +
                            '<label class="flex items-center gap-2"><input id="ia-voz-auto" type="checkbox" class="h-4 w-4"> Ler respostas em voz alta automaticamente</label>' +
                        '</div>' +
                    '</div>' +

                    '<div id="ia-card-fontes" class="bg-white rounded shadow p-4">' +
                        '<h3 class="font-bold text-gray-700 mb-1">📚 Fontes e Skills (Editor no Banco)</h3>' +
                        '<p class="text-xs text-gray-500 mb-2">Tudo em um só lugar. Marque <b>📌 Instrução fixa</b> para a IA receber o texto inteiro em toda pergunta (como uma skill); as demais são consultadas por trechos relevantes. Use 🤖 ON/OFF para escolher o que a IA pode ler.</p>' +
                        '<div class="mt-2">' +
                            '<div class="flex flex-wrap gap-2 mb-2">' +
                                '<label class="bg-slate-700 text-white font-bold rounded px-3 py-2 text-xs cursor-pointer">📂 Importar arquivos<input id="ia-fontes-importar" type="file" multiple class="hidden"></label>' +
                                '<button id="btn-ia-fontes-agentes" type="button" title="Cria as Fontes Agente PLANEJAMENTO, DESENVOLVIMENTO e AUDITORIA (desligadas); só cria as que ainda não existem" class="bg-indigo-700 text-white font-bold rounded px-3 py-2 text-xs">🤖 Gerar agentes padrão</button>' +
                            '</div>' +
                            '<p id="ia-fontes-status" class="text-xs text-gray-600 mb-2"></p>' +
                            '<input id="ia-fontes-busca" type="search" placeholder="🔍 Filtrar Fontes e Skills salvas no banco..." class="w-full border rounded p-2 text-sm mb-2">' +
                            '<div class="flex flex-wrap gap-2 mb-2">' +
                                '<button id="btn-ia-fontes-marcar" type="button" class="bg-gray-200 text-gray-800 font-bold rounded px-3 py-1 text-xs">☑ Marcar todas</button>' +
                                '<button id="btn-ia-fontes-desmarcar" type="button" class="bg-gray-200 text-gray-800 font-bold rounded px-3 py-1 text-xs">☐ Desmarcar todas</button>' +
                            '</div>' +
                            '<div class="flex flex-wrap gap-2 mb-2">' +
                                '<button id="ia-fontes-ativar-sel" type="button" class="bg-green-600 text-white font-bold rounded px-3 py-1 text-xs disabled:opacity-40">🤖 Ligar selecionadas</button>' +
                                '<button id="ia-fontes-desativar-sel" type="button" class="bg-gray-300 text-gray-800 font-bold rounded px-3 py-1 text-xs disabled:opacity-40">🚫 Desligar selecionadas</button>' +
                            '</div>' +
                            '<div class="flex flex-wrap gap-2 mb-2">' +
                                '<button id="ia-fontes-baixar-md" type="button" class="bg-green-700 text-white font-bold rounded px-3 py-2 text-xs disabled:opacity-40">📥 Baixar selecionadas (.md)</button>' +
                                '<button id="ia-fontes-apagar-sel" type="button" class="bg-red-700 text-white font-bold rounded px-3 py-2 text-xs disabled:opacity-40">🗑️ Apagar selecionadas</button>' +
                            '</div>' +
                            '<p id="ia-fontes-contagem" class="text-xs text-gray-600 mb-1"></p>' +
                            '<div id="ia-fontes-lista" class="divide-y divide-gray-200" style="max-height:20rem;overflow-y:auto"></div>' +
                        '</div>' +
                        '<div class="mt-4 pt-3 border-t">' +
                        '<h4 class="font-bold text-gray-700 text-sm mb-2">✍️ Editor de texto</h4>' +
                        '<div class="space-y-2">' +
                            '<input id="ia-fonte-titulo" placeholder="Título (ex.: Regras da loja, código ou skill)" class="w-full border rounded p-2 text-sm">' +
                            '<textarea id="ia-fonte-texto" rows="5" placeholder="Cole ou ajuste textos aqui antes de salvar..." class="w-full border rounded p-2 text-xs font-mono"></textarea>' +
                            '<div class="border rounded p-2 bg-slate-50 space-y-2">' +
                                '<div class="flex flex-wrap items-center gap-2">' +
                                    '<span class="text-xs font-bold text-gray-700">🛠️ Editar por blocos</span>' +
                                    '<button id="ia-edt-undo" type="button" title="Desfazer a última substituição" class="bg-gray-200 text-gray-800 font-bold rounded px-3 py-1 text-xs">↩️ Desfazer</button>' +
                                    '<label class="flex items-center gap-1 text-xs text-gray-700 cursor-pointer"><input id="ia-edt-case" type="checkbox" class="h-4 w-4"> Ignorar maiúsc./minúsc.</label>' +
                                    '<span id="ia-edt-info" class="text-xs ml-auto"></span>' +
                                '</div>' +
                                '<div class="rounded border border-red-200 bg-red-50 p-2">' +
                                    '<div class="flex items-center justify-between gap-2 mb-1">' +
                                        '<span class="text-xs font-bold text-red-700">1) Bloco para buscar e apagar</span>' +
                                        '<button id="ia-edt-buscar-btn" type="button" class="bg-blue-700 text-white font-bold rounded px-3 py-1 text-xs">🔍 Buscar</button>' +
                                    '</div>' +
                                    '<textarea id="ia-edt-busca" rows="4" spellcheck="false" placeholder="Cole aqui o bloco exato que deseja localizar..." class="w-full border rounded p-2 text-xs font-mono"></textarea>' +
                                '</div>' +
                                '<div class="rounded border border-green-200 bg-green-50 p-2">' +
                                    '<div class="flex flex-wrap items-center justify-between gap-2 mb-1">' +
                                        '<span class="text-xs font-bold text-green-700">2) Novo bloco para implementar</span>' +
                                        '<span class="flex flex-wrap gap-2">' +
                                            '<button id="ia-edt-substituir-btn" type="button" class="bg-green-700 text-white font-bold rounded px-3 py-1 text-xs">🔄 Substituir</button>' +
                                            '<button id="ia-edt-substituir-todos-btn" type="button" class="bg-green-900 text-white font-bold rounded px-3 py-1 text-xs">🔁 Substituir todas</button>' +
                                        '</span>' +
                                    '</div>' +
                                    '<textarea id="ia-edt-novo" rows="4" spellcheck="false" placeholder="Cole aqui o novo código que vai entrar no lugar..." class="w-full border rounded p-2 text-xs font-mono"></textarea>' +
                                '</div>' +
                            '</div>' +
                            '<label class="flex items-center gap-2 text-xs"><input id="ia-fonte-instrucao" type="checkbox" class="h-4 w-4"> 📌 Instrução fixa (skill): enviada inteira em toda pergunta</label>' +
                            '<div class="flex flex-wrap gap-2">' +
                                '<button id="btn-ia-fonte-salvar" type="button" class="bg-blue-700 text-white font-bold rounded px-3 py-2 text-xs">💾 Salvar no banco</button>' +
                                '<button id="btn-ia-fonte-imprimir" type="button" title="Imprimir o que está no editor, com as imagens da Fonte" class="bg-gray-700 text-white font-bold rounded px-3 py-2 text-xs">🖨️ Imprimir</button>' +
                                '<button id="btn-ia-fonte-limpar" type="button" class="bg-gray-300 text-gray-800 font-bold rounded px-3 py-2 text-xs">🧹 Limpar campo</button>' +
                            '</div>' +
                        '</div>' +
                        '</div>' +
                    '</div>' +

                    '<div id="ia-card-nova-conn" class="bg-white rounded shadow p-4">' +
                        '<h3 class="font-bold text-gray-700 mb-2">🔑 Nova Conexão / Chave de API</h3>' +
                        '<input type="hidden" id="ia-conn-edit-id">' +
                        '<div class="grid sm:grid-cols-2 gap-3">' +
                            '<div><label class="block text-xs font-bold mb-1">Nome</label><input id="ia-conn-nome" placeholder="Ex.: Gemini Principal" class="w-full border rounded p-2 text-sm"></div>' +
                            '<div><label class="block text-xs font-bold mb-1">Provedor</label><select id="ia-conn-prov" class="w-full border rounded p-2 text-sm bg-white">' +
                                Object.keys(PROVEDORES_PADRAO).map(function (p) { return '<option value="' + p + '">' + p.toUpperCase() + '</option>'; }).join("") +
                            '</select></div>' +
                            '<div><label class="block text-xs font-bold mb-1">Modelo</label><input id="ia-conn-modelo" class="w-full border rounded p-2 text-sm"></div>' +
                            '<div><label class="block text-xs font-bold mb-1">URL da API</label><input id="ia-conn-url" class="w-full border rounded p-2 text-sm"></div>' +
                            '<div class="sm:col-span-2"><label class="block text-xs font-bold mb-1">API Key</label><input id="ia-conn-key" type="password" autocomplete="off" placeholder="Cole sua chave de API" class="w-full border rounded p-2 text-sm"></div>' +
                            '<p class="sm:col-span-2 text-xs text-gray-500 -mt-2" id="ia-conn-link-wrap">🔗 <a id="ia-conn-link" href="#" target="_blank" rel="noopener noreferrer" class="underline text-blue-600">Gerar chave de API neste provedor</a></p>' +
                        '</div>' +
                        '<div class="flex gap-2 mt-3">' +
                            '<button id="ia-conn-btn-salvar" type="button" class="bg-adminRed text-white font-bold rounded px-4 py-2 text-sm">➕ Criar conexões</button>' +
                            '<button id="ia-conn-btn-cancelar" type="button" class="hidden bg-gray-300 text-gray-800 font-bold rounded px-3 py-2 text-sm">Cancelar</button>' +
                        '</div>' +
                    '</div>' +

                    '<div id="ia-card-ranking" class="bg-white rounded shadow p-4">' +
                        '<h3 class="font-bold text-gray-700 mb-1">🏆 Ranking de modelos</h3>' +
                        '<p class="text-xs text-gray-500 mb-2">O ranking só <b>ordena</b> os modelos para a troca automática escolher o mais capacitado entre os <b>✅ Ativos</b>; ele nunca bloqueia nenhum. <b>⏸ Pausado</b> é escolha sua e fica fora da troca. Modelos idênticos (várias contas/chaves) são agrupados e dividem a mesma nota.</p>' +
                        '<p class="text-xs text-gray-500 mb-2"><b>Como a nota é calculada (texto):</b> 85% desempenho (acertos no teste de contexto longo e no de código executado de verdade) + 15% entrega (rapidez; resposta cortada = 0). Imagem, vídeo e áudio: nota <b>estimada pelo nome</b> (a geração não é executada, para não gastar cota); toque em ✏️ para corrigir à mão.</p>' +
                        '<p id="ia-rank-contagem" class="text-xs text-gray-700 mb-2"></p>' +
                        '<div class="flex flex-wrap gap-2 mb-2">' +
                            '<button id="ia-rank-testar" type="button" class="bg-blue-700 text-white font-bold rounded px-4 py-2 text-sm disabled:opacity-40">🧪 Testar ranking</button>' +
                            '<button id="ia-rank-parar" type="button" class="bg-red-700 text-white font-bold rounded px-3 py-2 text-sm disabled:opacity-40">⏹ Parar</button>' +
                        '</div>' +
                        '<div class="flex flex-wrap gap-2 mb-2">' +
                            '<select id="ia-rank-cat" title="Qual ranking mostrar (o teste sempre cobre tudo)" class="flex-1 border rounded p-2 text-sm bg-white" style="min-width:210px">' +
                                IA_RANK_CATS.map(function (k) { return '<option value="' + k.id + '">Ver: ' + k.ico + ' ' + k.nome + '</option>'; }).join("") +
                            '</select>' +
                            '<select id="ia-rank-tam" title="Tamanho do texto enviado no teste de contexto longo (menor = gasta menos cota)" class="flex-1 border rounded p-2 text-sm bg-white" style="min-width:210px">' +
                                '<option value="20000" selected>Texto do teste: 20 mil caracteres</option>' +
                                '<option value="60000">Texto do teste: 60 mil caracteres</option>' +
                                '<option value="150000">Texto do teste: 150 mil caracteres</option>' +
                            '</select>' +
                        '</div>' +
                        '<p id="ia-rank-status" class="text-xs text-gray-600 mb-2"></p>' +
                        '<div id="ia-rank-lista" class="space-y-2" style="max-height:60vh;overflow-y:auto"></div>' +
                    '</div>' +

                    /* Supabase: segunda parte deste arquivo, logo abaixo do agente */
                    '<div id="ia-card-nuvem" class="space-y-4"></div>' +
                '</div>';

            window.SupabaseTela.desenhar(gid("ia-card-nuvem"));
            gid("ia-ctx-sistema").checked = !!iaOpts.sistema;
            gid("ia-ctx-ctx").checked = !!iaOpts.fontes;
            gid("ia-fontes-modo").value = iaOpts.fontesModo || "auto";
            gid("ia-auto-troca").checked = !!iaOpts.autoTroca;
            gid("ia-voz-auto").checked = !!iaOpts.vozAuto;
            iaMostrarTela(iaTelaAtual);

            const preencherPadrao = function () {
                const prov = gid("ia-conn-prov").value;
                const pad = PROVEDORES_PADRAO[prov] || { modelo: "", url: "" };
                gid("ia-conn-modelo").value = pad.modelo;
                gid("ia-conn-url").value = pad.url;
                const link = PROVEDORES_LINKS[prov] || "";
                gid("ia-conn-link-wrap").hidden = !link;
                if (link) gid("ia-conn-link").href = link;
            };
            preencherPadrao();

            gid("ia-conn-prov").onchange = preencherPadrao;
            gid("ia-conn-btn-salvar").onclick = function () {
                iaSalvarConexao().catch(function (e) { mostrarAlerta(e.message, "erro"); });
            };
            gid("ia-conn-btn-cancelar").onclick = iaCancelarEdicao;
            gid("ia-chat-conexao").onchange = async function () { iaHubState.ativaId = this.value; await iaSalvarHub(); };
            gid("btn-ia-abrir-chat").onclick = function () { iaAbrirChat(true); };

            gid("ia-ctx-sistema").onchange = function () { iaOpts.sistema = this.checked; iaSalvarOpts(); };
            gid("ia-ctx-ctx").onchange = function () { iaOpts.fontes = this.checked; iaSalvarOpts(); };
            gid("ia-fontes-modo").onchange = function () { iaOpts.fontesModo = this.value; iaSalvarOpts(); };
            gid("ia-auto-troca").onchange = function () { iaOpts.autoTroca = this.checked; iaSalvarOpts(); };
            gid("ia-voz-auto").onchange = function () { iaOpts.vozAuto = this.checked; iaSalvarOpts(); };

            gid("btn-ia-fonte-salvar").onclick = function () {
                iaSalvarFonteNoBanco().catch(function (e) { mostrarAlerta(e.message, "erro"); });
            };
            gid("btn-ia-fonte-limpar").onclick = iaLimparFonteForm;
            gid("btn-ia-fontes-agentes").onclick = function () { iaGerarAgentesPadrao().catch(function (e) { mostrarAlerta("Falha ao gerar os agentes: " + e.message, "erro"); }); };
            gid("btn-ia-fonte-imprimir").onclick = function () {
                iaImprimirFonte(gid("ia-fonte-titulo").value.trim(), gid("ia-fonte-texto").value, iaFonteEditId).catch(function (e) { mostrarAlerta("Falha ao imprimir: " + e.message, "erro"); });
            };
            iaEdtHistorico = [];
            gid("ia-edt-undo").onclick = iaEdtDesfazer;
            gid("ia-edt-buscar-btn").onclick = iaEdtBuscarBloco;
            gid("ia-edt-substituir-btn").onclick = iaEdtSubstituirBloco;
            gid("ia-edt-substituir-todos-btn").onclick = iaEdtSubstituirTodos;
            gid("ia-edt-case").onchange = iaEdtAtualizarInfo;
            gid("ia-edt-busca").addEventListener("input", iaEdtAgendarInfo);
            gid("ia-fonte-texto").addEventListener("input", iaEdtAgendarInfo);
            gid("ia-fontes-importar").onchange = function (ev) {
                const lista = Array.prototype.slice.call(ev.target.files || []);
                ev.target.value = "";
                iaImportarArquivosFontes(lista).catch(function (e) { mostrarAlerta("Falha na importação: " + e.message, "erro"); });
            };
            gid("btn-ia-fontes-marcar").onclick = function () { iaFontesMarcarVisiveis(true); };
            gid("btn-ia-fontes-desmarcar").onclick = function () { iaFontesMarcarVisiveis(false); };
            gid("ia-fontes-ativar-sel").onclick = function () { iaFontesAtivarSelecionadas(true).catch(function (e) { mostrarAlerta(e.message, "erro"); }); };
            gid("ia-fontes-desativar-sel").onclick = function () { iaFontesAtivarSelecionadas(false).catch(function (e) { mostrarAlerta(e.message, "erro"); }); };
            gid("ia-fontes-baixar-md").onclick = iaFontesBaixarSelecionadas;
            gid("ia-fontes-apagar-sel").onclick = function () { iaFontesApagarSelecionadas().catch(function (e) { mostrarAlerta(e.message, "erro"); }); };
            gid("ia-fontes-busca").oninput = iaRenderizarFontesLista;
            gid("ia-fontes-lista").onchange = function (ev) {
                const ck = ev.target.closest("[data-fonte-sel]");
                if (!ck) return;
                const id = String(ck.getAttribute("data-fonte-sel"));
                if (ck.checked) iaFontesSel.add(id); else iaFontesSel.delete(id);
                iaFontesAtualizarContagem();
            };
            gid("ia-fontes-lista").onclick = function (ev) {
                const tg = ev.target.closest("[data-fonte-ia]");
                if (tg) {
                    const id = tg.getAttribute("data-fonte-ia");
                    const it = iaFontesCache.find(function (x) { return String(x.id) === String(id); });
                    if (it) iaAlternarFonteAtiva(id, it.ativo === false).catch(function (e) { mostrarAlerta(e.message, "erro"); });
                    return;
                }
                const ch = ev.target.closest("[data-fonte-chat]");
                if (ch) { iaConvAbrirDaFonte(ch.getAttribute("data-fonte-chat")).catch(function (e) { mostrarAlerta(e.message, "erro"); }); return; }
                const im = ev.target.closest("[data-fonte-imprimir]");
                if (im) {
                    const itp = iaFontesCache.find(function (x) { return String(x.id) === String(im.getAttribute("data-fonte-imprimir")); });
                    if (itp) iaImprimirFonte(itp.titulo, itp.conteudo, itp.id).catch(function (e) { mostrarAlerta("Falha ao imprimir: " + e.message, "erro"); });
                    return;
                }
                const ed = ev.target.closest("[data-fonte-editar]");
                if (ed) return iaCarregarFonteParaEdicao(ed.getAttribute("data-fonte-editar"));
                const ex = ev.target.closest("[data-fonte-excluir]");
                if (ex) iaRemoverFonte(ex.getAttribute("data-fonte-excluir")).catch(function (e) { mostrarAlerta(e.message, "erro"); });
            };

            iaRenderizarSeletorConexoes();
            iaRankingLigar();
            iaRenderizarRanking();
            iaRenderizarFontesLista();
        }
    };

    /* Este módulo se instala sozinho: põe o botão no menu e troca os atalhos da barra pelos do agente.
       Sem este arquivo, os botões do agente abrem a tela da versão Pro (mod_04). */
    (function instalarNoMenu() {
        const cfg = gid("tab-configs"), menu = document.querySelector('header [data-clique="alternarMenu"]');
        if (gid("tab-agente")) gid("tab-agente").textContent = "🤖 Agente de IA e Supabase";
        else if (cfg) {
            const b = document.createElement("button");
            b.id = "tab-agente"; b.type = "button"; b.dataset.aba = "agente"; b.className = "w-full text-left px-3 py-3 rounded font-bold text-sm bg-gray-300 text-gray-700";
            b.textContent = "🤖 Agente de IA e Supabase";
            cfg.after(b);
        }
        if (menu && !gid("bar-chat")) {
            document.querySelectorAll("header .barra-btn").forEach(function (x) { x.remove(); });
            [["config", "⚙️", "Config"], ["chat", "💬", "Chat"], ["fontes", "📚", "Fontes"]].forEach(function (p) {
                const b = document.createElement("button"), i = document.createElement("span");
                b.id = "bar-" + p[0]; b.type = "button"; b.className = "barra-btn"; b.dataset.barra = p[0];
                i.textContent = p[1]; b.append(i, p[2]);
                menu.before(b);
            });
        }
    })();
})();


/* 🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩 */
/* PARTE 2: SUPABASE — credenciais, backup na nuvem e atendente do catálogo */
/* 🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩 */
(function () {
    "use strict";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: ESTADO INTERNO E SQL DO SUPABASE    */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const NUVEM = { token: null, uid: null };

    const SQL_BACKUP = [
        "-- supabase_backup.sql — Backup criptografado na nuvem (aristidesbp_caixa)",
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

    /* O backup em si é do mod_02; aqui ele só é cifrado e enviado */
    const BACKUP = {
        montar: function () { return window.BackupLocal.montar(); },
        mesclar: function (texto) { return window.BackupLocal.mesclar(texto); }
    };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: BACKUP CRIPTOGRAFADO NA NUVEM (CBK1)*/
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
    /* CBK2 = 600 mil iterações (igual ao login); CBK1 = backups antigos, 200 mil */
    async function chaveArq(senha, salt, uso, it) {
        const km = await crypto.subtle.importKey("raw", enc.encode(senha), "PBKDF2", false, ["deriveKey"]);
        return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt, iterations: it, hash: "SHA-256" }, km, { name: "AES-GCM", length: 256 }, false, [uso]);
    }
    async function cifrarArq(bytes, senha) {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, await chaveArq(senha, salt, "encrypt", ITER_NOVO), bytes));
        const out = new Uint8Array(32 + ct.length);
        out.set(enc.encode("CBK2"), 0); out.set(salt, 4); out.set(iv, 20); out.set(ct, 32);
        return out;
    }
    async function decifrarArq(buf, senha) {
        buf = new Uint8Array(buf);
        const it = { CBK1: ITER, CBK2: ITER_NOVO }[new TextDecoder().decode(buf.slice(0, 4))];
        if (!it) throw new Error("Arquivo de backup não reconhecido.");
        try {
            return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: buf.slice(20, 32) }, await chaveArq(senha, buf.slice(4, 20), "decrypt", it), buf.slice(32)));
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
            const txt = JSON.stringify(await BACKUP.montar());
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
            await BACKUP.mesclar(texto);
        } catch (e) {
            console.error(e); mostrarAlerta(e.message, "erro");
        }
    }

    document.addEventListener("erp:bloqueado", function () { NUVEM.token = null; NUVEM.uid = null; });


    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: ASSISTENTE SUPABASE v4 (ATENDENTE)  */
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
        "/* chat.js — Assistente de IA do catálogo e serviços (aristidesbp_caixa v4) */",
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
        baixar(nomeVersao("supabase_setup_completo", "sql"), await agSqlTexto());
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
                    "Falta preencher a <b>URL do projeto</b> (começa com <code>https://</code>) e a <b>chave pública</b> (<code>anon</code> ou <code>sb_publishable_</code>) na seção <b>Conexão com o Supabase</b> logo acima e salvar.",
                    "erro",
                    '<button type="button" data-ag="agIrParaCredenciaisSb" style="' + agBtnEstilo("#ea1d2c") + '">⬆️ Ir para a conexão</button>' +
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
        if (!sb.url || !sb.anon) return mostrarAlerta("Preencha a URL e a chave pública na conexão com o Supabase.", "erro");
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
            if (typeof window.exportarHTMLCompleto === "function") return window.exportarHTMLCompleto(false, true); /* aqui o catálogo é sempre com o chat */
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
    /* BLOCO 4: CHAT DE IA DENTRO DO CATÁLOGO (usado pelo mod_11) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* Widget público do Assistente de IA (Zero Trust: chama Edge Function no Supabase) */
    function iniciarWidgetIA() {
        var CFG = window.ERP_IA_CONFIG || {};
        if (!CFG.sbUrl || !CFG.sbAnon || !CFG.iaEndpoint) return;
        function hdr(extra) {
            var h = { apikey: CFG.sbAnon };
            if (String(CFG.sbAnon).split(".").length === 3) h.Authorization = "Bearer " + CFG.sbAnon;
            for (var k in (extra || {})) h[k] = extra[k];
            return h;
        }
        function sessao() {
            var k = "erpia_sessao", s;
            try { s = localStorage.getItem(k); } catch (e) {}
            if (!s) {
                s = ((window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (String(Math.random()).slice(2) + Date.now())).replace(/[^A-Za-z0-9_-]/g, "");
                try { localStorage.setItem(k, s); } catch (e) {}
            }
            return s;
        }
        var css = "#eia-btn{position:fixed;right:16px;bottom:84px;z-index:99990;width:54px;height:54px;border-radius:50%;border:0;font-size:24px;color:#fff;background:#16a34a;box-shadow:0 6px 18px rgba(0,0,0,.3);cursor:pointer}#eia-win{position:fixed;right:16px;bottom:146px;z-index:99991;width:min(360px,92vw);height:min(480px,68vh);background:#fff;color:#111;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.3);display:none;flex-direction:column;overflow:hidden;font-family:system-ui,sans-serif}#eia-win.on{display:flex}#eia-h{background:#16a34a;color:#fff;padding:12px 14px;font-weight:700;display:flex;justify-content:space-between;align-items:center}#eia-h button{background:none;border:0;color:#fff;font-size:18px;cursor:pointer}#eia-m{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#f6f7f9}.eia-b{max-width:82%;padding:9px 12px;border-radius:12px;font-size:13.5px;white-space:pre-wrap;line-height:1.4}.eia-b.u{align-self:flex-end;background:#16a34a;color:#fff}.eia-b.a{align-self:flex-start;background:#eef2f7;color:#1c1e21}#eia-i{display:flex;gap:6px;padding:10px;border-top:1px solid #e5e7eb;background:#fff}#eia-i input{flex:1;padding:9px 11px;border:1px solid #e5e7eb;border-radius:20px;font-size:13.5px}#eia-i button{border:0;border-radius:50%;width:38px;height:38px;background:#16a34a;color:#fff;font-size:15px;cursor:pointer}";
        var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
        var btn = document.createElement("button"); btn.id = "eia-btn"; btn.setAttribute("aria-label", "Assistente"); btn.textContent = "💬";
        var win = document.createElement("div"); win.id = "eia-win";
        win.innerHTML = '<div id="eia-h"><b>🤖 Assistente</b><button id="eia-x" aria-label="Fechar">✕</button></div><div id="eia-m"></div><div id="eia-i"><input id="eia-in" maxlength="400" placeholder="Pergunte sobre produtos, serviços ou horários..."><button id="eia-s">➤</button></div>';
        document.body.appendChild(btn); document.body.appendChild(win);
        function bolha(t, c) { var d = document.createElement("div"); d.className = "eia-b " + c; d.textContent = t; document.getElementById("eia-m").appendChild(d); d.parentNode.scrollTop = 1e9; return d; }
        var hist = [], busy = false, last = 0, ses = sessao();
        btn.onclick = function () { win.classList.add("on"); if (!hist.length) bolha("Olá! Posso ajudar a escolher produtos e fechar seu pedido. O que você procura? 😊", "a"); };
        document.getElementById("eia-x").onclick = function () { win.classList.remove("on"); };
        function msgPedido(ped) {
            var it = (ped.itens || []).map(function (i) { return i.id + "x" + i.qtd; }).join(";");
            var nomes = (ped.itens || []).filter(function (i) { return i.nome; }).map(function (i) { return "• " + i.qtd + "x " + i.nome; }).join("\n");
            return "*🛒 PEDIDO (IA) - " + (CFG.nomeLoja || "LOJA").toUpperCase() + "*\n*CÓDIGO:* #" + ped.id +
                (ped.cliente ? "\n*👤 Cliente:* " + ped.cliente : "") + (ped.endereco ? "\n*📍 Entrega:* " + ped.endereco : "") +
                (nomes ? "\n\n*🧾 Itens:*\n" + nomes : "") +
                "\n\n*Total: R$ " + Number(ped.total).toFixed(2).replace(".", ",") + "*\n\n🔐 *PED-IA:* " + ped.id + "|" + it + "|" + hashPedido(ped.id + "|" + it, "");
        }
        function msgSolicitacao(sol) {
            return "*📋 SOLICITAÇÃO (IA) - " + (CFG.nomeLoja || "LOJA").toUpperCase() + "*" +
                (sol.assunto ? "\n*Assunto:* " + sol.assunto : "") + (sol.cliente ? "\n*Cliente:* " + sol.cliente : "") +
                (sol.endereco ? "\n*Local/Endereço:* " + sol.endereco : "") + (sol.horario ? "\n*Horário desejado:* " + sol.horario : "") +
                (sol.resumo ? "\n\n*Detalhes:*\n" + sol.resumo : "");
        }
        function botaoWhats(rotulo, msg) {
            var num = String(CFG.whatsapp || "").replace(/\D/g, ""), a = document.createElement("button"), m = document.getElementById("eia-m");
            a.textContent = rotulo;
            a.style.cssText = "margin-top:4px;align-self:flex-start;background:#25d366;color:#fff;border:0;border-radius:10px;padding:9px 12px;font-weight:700;font-size:13px;cursor:pointer";
            a.onclick = function () { if (!num) return alert("WhatsApp da loja não configurado."); window.open("https://wa.me/" + num + "?text=" + encodeURIComponent(msg), "_blank", "noopener,noreferrer"); };
            m.appendChild(a); m.scrollTop = 1e9;
        }
        function enviar() {
            var inp = document.getElementById("eia-in"), t = inp.value.trim();
            if (!t || busy || Date.now() - last < 1200) return;
            last = Date.now(); inp.value = ""; bolha(t, "u"); hist.push({ role: "user", content: t }); busy = true;
            var w = bolha("…", "a");
            fetch(CFG.iaEndpoint, { method: "POST", headers: hdr({ "Content-Type": "application/json" }), body: JSON.stringify({ sessao: ses, mensagens: hist.slice(-12) }) })
                .then(function (r) { return r.json(); })
                .then(function (d) {
                    var tx = String(d.texto || "Não consegui responder agora.").slice(0, 1500);
                    w.textContent = tx; hist.push({ role: "assistant", content: tx });
                    if (d.pedido_fechado) botaoWhats("✅ Confirmar e enviar pedido no WhatsApp", msgPedido(d.pedido_fechado));
                    if (d.encaminhar_whatsapp) botaoWhats("💬 Enviar solicitação no WhatsApp da loja", msgSolicitacao(d.encaminhar_whatsapp));
                })
                .catch(function () { w.textContent = "Assistente indisponível agora. Fale com a gente pelo WhatsApp 😊"; })
                .then(function () { busy = false; });
        }
        document.getElementById("eia-s").onclick = enviar;
        document.getElementById("eia-in").onkeydown = function (e) { if (e.key === "Enter") enviar(); };
    }

    function credenciaisOk() {
        const c = catalogoAtual.config;
        return !!(c.sbUrl && c.sbAnon && ehHttps(c.sbUrl) && chavePublicaSegura(c.sbAnon));
    }

    window.catalogoChat = {
        aviso: "Para usar o chat no catálogo, preencha antes a URL e a chave pública do Supabase na tela do Agente de IA.",
        pronto: credenciaisOk,
        gerar: function (FECHA) {
            const c = catalogoAtual.config, sbUrl = c.sbUrl.trim().replace(/\/+$/, "");
            const cfgIA = JSON.stringify({
                sbUrl: sbUrl,
                sbAnon: c.sbAnon.trim(),
                iaEndpoint: sbUrl + "/functions/v1/agente-ia-v2",
                whatsapp: c.whatsapp || "",
                nomeLoja: c.nomeLoja || ""
            }).replace(/</g, "\\u003c");
            return { origem: new URL(sbUrl).origin, bloco: "<script>window.ERP_IA_CONFIG=" + cfgIA + ";(" + iniciarWidgetIA.toString() + ")();" + FECHA };
        }
    };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: CARTÕES DO SUPABASE (embaixo da tela do agente) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    async function salvarCredenciais() {
        const sbUrl = gid("cfg-sbUrl").value.trim(), sbAnon = gid("cfg-sbAnon").value.trim();
        if (!chavePublicaSegura(sbAnon)) return mostrarAlerta("Chave SECRETA (service_role / sb_secret_) bloqueada! Use apenas a chave pública (anon/publishable).", "erro");
        if (!ehHttps(sbUrl)) return mostrarAlerta("A URL do Supabase deve começar com https://", "erro");
        catalogoAtual.config.sbUrl = sbUrl;
        catalogoAtual.config.sbAnon = sbAnon;
        await salvarNoIndexedDB(catalogoAtual);
        mostrarAlerta("Credenciais do Supabase salvas!", "sucesso");
    }

    window.SupabaseTela = {
        desenhar: function (root) {
            root.innerHTML =
                    '<div class="bg-white rounded shadow p-4">' +
                        '<h3 class="font-bold text-gray-800 mb-3">🔗 Conexão com o Supabase</h3>' +
                        '<div class="grid sm:grid-cols-2 gap-3">' +
                            '<div><label class="block text-xs font-bold mb-1">URL Supabase (https://...)</label><input id="cfg-sbUrl" type="text" placeholder="https://xxxx.supabase.co" class="w-full border rounded p-2 text-sm"></div>' +
                            '<div><label class="block text-xs font-bold mb-1">Chave Pública (anon / publishable)</label><input id="cfg-sbAnon" type="text" class="w-full border rounded p-2 text-sm"></div>' +
                            '<p class="sm:col-span-2 text-xs text-gray-500 -mt-2">🔗 <a href="https://supabase.com/dashboard/projects" target="_blank" rel="noopener noreferrer" class="underline text-blue-600">Abrir painel Supabase</a> (crie/abra um projeto, vá em <b>Project Settings → Data API</b> para a URL e em <b>API Keys</b> para a chave <b>anon/publishable</b> — nunca a <b>service_role</b>).</p>' +
                        '</div>' +
                        '<button id="btn-sb-salvar" type="button" class="mt-4 bg-adminRed text-white font-bold px-5 py-2 rounded shadow text-sm">💾 Salvar credenciais</button>' +
                    '</div>' +

                    /* Atendente virtual do catálogo */
                    agCartaoHtml() +

                    /* Backup na Nuvem (CBK1) */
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
                    '</div>';

            const c = catalogoAtual.config;
            gid("cfg-sbUrl").value = c.sbUrl || "";
            gid("cfg-sbAnon").value = c.sbAnon || "";
            gid("btn-sb-salvar").onclick = function () { salvarCredenciais().catch(function (e) { mostrarAlerta(e.message, "erro"); }); };
            gid("btn-nv-env").onclick = nuvemEnviar;
            gid("btn-nv-lis").onclick = nuvemListar;
            gid("btn-nv-sql").onclick = function () { baixar(nomeVersao("supabase_backup", "sql"), SQL_BACKUP + "\n"); mostrarAlerta("SQL baixado!", "sucesso"); };
            agLigarEventos();
            agPreencherTela().catch(function (e) { console.error(e); });
        }
    };
})();
