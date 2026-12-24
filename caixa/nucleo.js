/* =====================================================================
   aristidesbp_caixa — nucleo.js
   Núcleo: utilitários, IndexedDB cifrado, login, biometria, menu e roteador.
   Carregado antes dos módulos; tudo aqui é global.
   ===================================================================== */
window.ERP_MODULOS = {};
const NOME_DB = "erp_abp", NOME_STORE = "CatalogoStore", ITER = 200000;
const ITER_NOVO = 600000;
const enc = new TextEncoder();
/* SESSAO: chave = KEK da sessão (compat. com módulos); dek = chave AES-256 que cifra TODO o banco. Setter de chave: se um módulo antigo trocar a senha, o DEK é re-embrulhado. */
const SESSAO = {
    _c: null, dek: null, it: ITER, pend: null,
    get chave() { return this._c; },
    set chave(v) { const antes = this._c; this._c = v; if (v && v !== antes && this.dek) this.pend = cxReembrulhar(v); }
};
const DEV_ID = (function () { try { let d = localStorage.getItem("erp_abp_dev"); if (!d) { d = Math.random().toString(36).slice(2, 8); localStorage.setItem("erp_abp_dev", d); } return d; } catch (e) { return "dev" + Math.random().toString(36).slice(2, 6); } })();
const IMG_VAZIA = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
const FISCAIS = ["ncm", "cest", "cfop", "un", "orig", "csosn", "custo"];
const CFG_FISCAL = ["cnpj", "ie", "uf", "crt", "sobre", "email", "instagram", "horario", "sbUrl", "sbAnon"];
const CONFIG_PADRAO = { agenda: "Seg-Sex: 08:00-12:00, 14:00-18:00\nSáb: 08:00-12:00", agendaSlot: "60", agendaDias: "14", agendaAntec: "24", sbUrl: "", sbAnon: "", sobre: "", email: "", instagram: "", horario: "", cnpj: "", ie: "", uf: "", crt: "1", cep: "", endereco: "", pixChave: "", pixCidade: "", mpAtivo: false, mpLink: "", temaToggle: false, salt: "", nomeLoja: "Meu Estabelecimento", subtitulo: "", whatsapp: "", banner: "", logo: "", mostrarConsole: false, chatFlutuante: false, catIncluirIA: false, fotoPosicao: "esquerda" };

let db = null, lockOk = null, lockNovo = false, lockFalhas = 0, lockOcupado = false, tmrLock = null;
let iaAtividadeContagem = 0, iaWakeLock = null, abaAtual = "dashboard", _em = null;
let catalogoAtual = null;
let fin = { vendas: [], pedidos: [], turnos: [], saidas: [], movs: [] , lancamentos: []};


const gid = function (i) { return document.getElementById(i); };
const b64 = function (b) { return btoa(String.fromCharCode.apply(null, new Uint8Array(b))); };
const unb64 = function (t) { return Uint8Array.from(atob(t), function (c) { return c.charCodeAt(0); }); };
const temCripto = function () { return !!(window.crypto && crypto.subtle); };
const moeda = function (v) { return "R$ " + Number(v || 0).toFixed(2).replace(".", ","); };

function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
}

function chavePublicaSegura(k) {
    if (!k) return true;
    if (/^sb_secret_/i.test(k)) return false;
    try { const p = k.split("."); if (p.length === 3 && JSON.parse(atob(p[1].replace(/-/g, "+").replace(/_/g, "/"))).role === "service_role") return false; } catch (e) {}
    return true;
}
function ehHttps(u) { if (!u) return true; try { return new URL(u).protocol === "https:"; } catch (e) { return false; } }

function mostrarAlerta(msg, tipo) {
    const box = gid("alerta-container"), el = gid("alerta-msg");
    el.textContent = msg;
    el.className = "px-4 py-3 rounded text-sm font-bold shadow border " + (tipo === "erro" ? "bg-red-100 border-red-400 text-red-700" : "bg-green-100 border-green-400 text-green-700");
    box.classList.remove("hidden");
    clearTimeout(mostrarAlerta._t);
    mostrarAlerta._t = setTimeout(function () { box.classList.add("hidden"); }, 5000);
}

function baixar(nome, texto) {
    const a = document.createElement("a");
    const url = URL.createObjectURL(new Blob([texto], { type: /\.html$/i.test(nome) ? "text/html" : /\.json$/i.test(nome) ? "application/json" : "text/plain" }));
    a.href = url; a.download = nome; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
}

function comprimirImagem(file, maxW, maxH, qualidade) {
    return new Promise(function (resolve, reject) {
        const reader = new FileReader();
        reader.onerror = function () { reject(new Error("Falha ao ler o arquivo")); };
        reader.onload = function (e) {
            const img = new Image();
            img.onerror = function () { reject(new Error("Arquivo não é uma imagem válida")); };
            img.onload = function () {
                const escala = Math.min(1, maxW / img.width, maxH / img.height);
                const w = Math.max(1, Math.round(img.width * escala)), h = Math.max(1, Math.round(img.height * escala));
                const canvas = document.createElement("canvas");
                canvas.width = w; canvas.height = h;
                const ctx = canvas.getContext("2d"); ctx.drawImage(img, 0, 0, w, h);
                let saida = canvas.toDataURL("image/webp", qualidade);
                if (saida.indexOf("data:image/webp") !== 0) {
                    ctx.globalCompositeOperation = "destination-over"; ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h);
                    saida = canvas.toDataURL("image/jpeg", qualidade);
                }
                resolve(saida);
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    });
}

function normalizar(d) {
    d = d || {};
    const produtos = [];
    (Array.isArray(d.produtos) ? d.produtos : []).forEach(function (p, i) {
        if (!p) return;
        produtos.push({
            id: Number(p.id) || novoId(), nome: p.nome || "", preco: Number(p.preco) || 0, tamanho: p.tamanho || "",
            atualizadoEm: p.atualizadoEm || 0, servico: !!p.servico, duracao: Number(p.duracao) || 0, orcamento: !!p.orcamento,
            opcoesTxt: p.opcoesTxt || "", opcoes: Array.isArray(p.opcoes) ? p.opcoes : [], permiteObs: !!p.permiteObs,
            peso: Number(p.peso) || 0, compra: p.compra || "", venc: p.venc || "", controla: !!p.controla, estMin: Number(p.estMin) || 0,
            codigo: p.codigo || "", ncm: p.ncm || "", cest: p.cest || "", cfop: p.cfop || "", un: p.un || "", orig: p.orig || "", csosn: p.csosn || "", custo: p.custo || "",
            categoria: String(p.categoria || "").trim() || "Sem categoria", descricao: p.descricao || "", imagem: p.imagem || ""
        });
    });
    const cfg = Object.assign({}, CONFIG_PADRAO, d.config || {});
    if (!cfg.salt) cfg.salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
    return { versao: 8, produtos: produtos, removidos: d.removidos || {}, clientes: Array.isArray(d.clientes) ? d.clientes : [], config: cfg };
}
catalogoAtual = normalizar({});

function listarCategorias() {
    const cats = [];
    catalogoAtual.produtos.forEach(function (p) { if (cats.indexOf(p.categoria) === -1) cats.push(p.categoria); });
    return cats;
}

/* ---- IndexedDB (erp_abp: CatalogoStore + contexto) ---- */
function dbOuvirVersao() {
    db.onversionchange = function () { try { db.close(); } catch (e) {} mostrarAlerta("O banco foi atualizado em outra aba. Recarregue a página.", "erro"); };
}
function inicializarDB() {
    return new Promise(function (resolve, reject) {
        const req = indexedDB.open(NOME_DB, 1);
        req.onupgradeneeded = function (e) {
            const d = e.target.result;
            if (!d.objectStoreNames.contains(NOME_STORE)) d.createObjectStore(NOME_STORE, { keyPath: "id" });
            if (!d.objectStoreNames.contains("contexto")) d.createObjectStore("contexto", { keyPath: "id", autoIncrement: true });
        };
        req.onsuccess = function (e) { db = e.target.result; dbOuvirVersao(); resolve(); };
        req.onerror = function () { reject(new Error("Não foi possível abrir o IndexedDB")); };
    });
}
/* ---- Criptografia do banco: AES-256-GCM, DEK aleatório embrulhado pela senha (PBKDF2) e opcionalmente pela biometria ---- */
const cxAleat = function (n) { return crypto.getRandomValues(new Uint8Array(n)); };
function cxCifrar(chave, obj, aad) { return cxCifrarTexto(chave, JSON.stringify(obj === undefined ? null : obj), aad); }
async function cxCifrarTexto(chave, texto, aad) {
    const iv = cxAleat(12);
    const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv, additionalData: enc.encode(aad) }, chave, enc.encode(texto));
    return { cif: 1, iv: iv, ct: new Uint8Array(ct) };
}
async function cxDecifrar(chave, iv, ct, aad) {
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: iv, additionalData: enc.encode(aad) }, chave, ct);
    return JSON.parse(new TextDecoder().decode(pt));
}
async function cxEmbrulhar(dek, kek, aad) {
    const iv = cxAleat(12), raw = await crypto.subtle.exportKey("raw", dek);
    const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv, additionalData: enc.encode(aad) }, kek, raw);
    return { iv: b64(iv), ct: b64(ct) };
}
async function cxDesembrulhar(w, kek, aad) {
    const raw = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(w.iv), additionalData: enc.encode(aad) }, kek, unb64(w.ct));
    return crypto.subtle.importKey("raw", raw, "AES-GCM", true, ["encrypt", "decrypt"]);
}
function cxNovoDek() { return crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]); }
function cxAbrir(dek, chave, it) { SESSAO.dek = dek; SESSAO._c = chave; SESSAO.it = it || ITER; }
async function cxReembrulhar(kek) {
    const reg = await regLer(4);
    if (!reg || !SESSAO.dek) return;
    await regGravar(4, { salt: reg.salt, v: reg.v, it: SESSAO.it, wrap: await cxEmbrulhar(SESSAO.dek, kek, "dek") });
}
function rawGet(nome, id) {
    return new Promise(function (ok) {
        try { const r = db.transaction([nome], "readonly").objectStore(nome).get(id); r.onsuccess = function () { ok(r.result || null); }; r.onerror = function () { ok(null); }; } catch (e) { ok(null); }
    });
}
function rawTodos(nome) {
    return new Promise(function (ok) {
        try { const r = db.transaction([nome], "readonly").objectStore(nome).getAll(); r.onsuccess = function () { ok(r.result || []); }; r.onerror = function () { ok([]); }; } catch (e) { ok([]); }
    });
}
function rawGravar(nome, reg) {
    return new Promise(function (ok, no) {
        const tx = db.transaction([nome], "readwrite");
        tx.objectStore(nome).put(reg);
        tx.oncomplete = ok; tx.onerror = function () { no(new Error("Erro ao gravar no banco")); };
    });
}
async function regLer(id) {
    const r = await rawGet(NOME_STORE, id);
    if (!r) return null;
    if (r.cif) { if (!SESSAO.dek) throw new Error("Sessão bloqueada"); return cxDecifrar(SESSAO.dek, r.iv, r.ct, "cat:" + id); }
    return r.dados;
}
async function regGravar(id, dados) {
    if (id === 4 || id === 5) return rawGravar(NOME_STORE, { id: id, dados: dados }); /* 4 = senha (salt/verificador/DEK embrulhado), 5 = biometria (só embrulhado) */
    if (!SESSAO.dek) throw new Error("Sessão bloqueada");
    const c = await cxCifrar(SESSAO.dek, dados, "cat:" + id);
    return rawGravar(NOME_STORE, { id: id, cif: 1, iv: c.iv, ct: c.ct });
}
function regApagar(id) {
    return new Promise(function (ok, no) {
        const tx = db.transaction([NOME_STORE], "readwrite");
        tx.objectStore(NOME_STORE).delete(id);
        tx.oncomplete = ok; tx.onerror = function () { no(new Error("Erro ao apagar do banco")); };
    });
}
async function lerTabela(nome) {
    const linhas = await rawTodos(nome), out = [];
    for (let i = 0; i < linhas.length; i++) {
        const r = linhas[i];
        if (!r || !r.cif) { out.push(r); continue; } /* legado em texto puro: passa direto (re-cifrado no próximo login) */
        if (!SESSAO.dek) throw new Error("Sessão bloqueada");
        try {
            const o = await cxDecifrar(SESSAO.dek, r.iv, r.ct, nome === "contexto" ? "ctx" : "cat:" + r.id);
            out.push(nome === NOME_STORE ? { id: r.id, dados: o } : Object.assign({}, o, { id: r.id }));
        } catch (e) {
            if (nome === NOME_STORE) throw e;
            console.warn("Registro cifrado ilegível em '" + nome + "' (id " + r.id + ")");
        }
    }
    return out;
}
/* Gravação cifrada na tabela 'contexto' (para os módulos). Sem id => novo registro; devolve o id. */
async function ctxGravar(rec) {
    if (!SESSAO.dek) throw new Error("Sessão bloqueada");
    const o = Object.assign({}, rec), id = o.id; delete o.id;
    const reg = await cxCifrar(SESSAO.dek, o, "ctx");
    if (id !== undefined && id !== null) reg.id = id;
    return new Promise(function (ok, no) {
        const tx = db.transaction(["contexto"], "readwrite"), rq = tx.objectStore("contexto").put(reg);
        tx.oncomplete = function () { ok(rq.result); }; tx.onerror = function () { no(new Error("Erro ao gravar contexto")); };
    });
}
function ctxApagar(id) {
    return new Promise(function (ok, no) {
        const tx = db.transaction(["contexto"], "readwrite");
        tx.objectStore("contexto").delete(id);
        tx.oncomplete = ok; tx.onerror = function () { no(new Error("Erro ao apagar contexto")); };
    });
}
/* Cifra tudo que ainda está em texto puro (migração do banco antigo e registros gravados direto por módulos). */
async function cxMigrar(dek) {
    const cat = await rawTodos(NOME_STORE), ctx = await rawTodos("contexto"), a = [], b = [];
    for (let i = 0; i < cat.length; i++) {
        const r = cat[i];
        if (r && !r.cif && r.id !== 4 && r.id !== 5 && r.dados !== undefined) a.push(Object.assign({ id: r.id }, await cxCifrar(dek, r.dados, "cat:" + r.id)));
    }
    for (let i = 0; i < ctx.length; i++) {
        const r = ctx[i];
        if (r && !r.cif) { const o = Object.assign({}, r); delete o.id; b.push(Object.assign({ id: r.id }, await cxCifrar(dek, o, "ctx"))); }
    }
    if (!a.length && !b.length) return 0;
    await new Promise(function (ok, no) {
        const tx = db.transaction([NOME_STORE, "contexto"], "readwrite");
        a.forEach(function (x) { tx.objectStore(NOME_STORE).put(x); });
        b.forEach(function (x) { tx.objectStore("contexto").put(x); });
        tx.oncomplete = ok; tx.onerror = function () { no(new Error("Falha ao cifrar o banco")); };
    });
    return a.length + b.length;
}
async function cxTemCifrado() { return (await rawTodos(NOME_STORE)).some(function (r) { return r && r.cif; }); }
/* Troca de senha segura (para o mod_02): mantém o DEK, muda só o embrulho. */
async function trocarSenhaSegura(atual, nova) {
    const reg = await regLer(4);
    if (!SESSAO.dek || !reg || (await derivar(atual, unb64(reg.salt), reg.it || ITER)).v !== reg.v) throw new Error("Senha atual incorreta.");
    if (String(nova).length < 8) throw new Error("A nova senha precisa ter pelo menos 8 caracteres.");
    const salt = cxAleat(16), d = await derivar(nova, salt, ITER_NOVO);
    await regGravar(4, { salt: b64(salt), v: d.v, it: ITER_NOVO, wrap: await cxEmbrulhar(SESSAO.dek, d.chave, "dek") });
    SESSAO._c = d.chave; SESSAO.it = ITER_NOVO;
}
/* Bancos próprios de módulos (conversas do agente e rascunho do caixa). São cifrados com o mesmo DEK e apagados junto com o banco principal. */
const BANCOS_AUX = ["erp_abp_agente_chat", "erp_abp_caixa_rascunho"];
function auxApagarTudo() {
    return Promise.all(BANCOS_AUX.map(function (nome) {
        return new Promise(function (ok) {
            const rq = indexedDB.deleteDatabase(nome), t = setTimeout(ok, 4000);
            rq.onsuccess = rq.onerror = function () { clearTimeout(t); ok(); };
        });
    }));
}
async function dbLimparTudo() {
    await new Promise(function (ok, no) {
        const nomes = Array.from(db.objectStoreNames), tx = db.transaction(nomes, "readwrite");
        nomes.forEach(function (n) { tx.objectStore(n).clear(); });
        tx.oncomplete = ok; tx.onerror = function () { no(new Error("Falha ao apagar o banco")); };
    });
    SESSAO.apagado = true; SESSAO._c = null; SESSAO.dek = null; /* nenhum módulo grava mais nada até recarregar */
    await auxApagarTudo();
}
async function carregarDoIndexedDB() {
    const dados = await regLer(1);
    if (dados || !catalogoAtual) catalogoAtual = normalizar(dados); /* aparelho novo, desbloqueado antes do primeiro cadastro: começa vazio */
}
async function salvarNoIndexedDB(dados) {
    catalogoAtual = normalizar(dados);
    await regGravar(1, catalogoAtual);
}
/* ---- Financeiro em partes ----
   Vendas, pedidos, saídas e estoque ficam em um registro por mês ("2:vendas:2026-12"); o registro 2 guarda o resto e a
   lista das partes. Só o que mudou é cifrado e regravado, tudo numa única transação. */
const FIN_PARTES = ["vendas", "pedidos", "saidas", "movs"];
let _finGravado = {}, _finFila = Promise.resolve(), _finOk = false, _finFalhou = false;

function finVazio() { return { vendas: [], pedidos: [], turnos: [], saidas: [], movs: [] }; }
function finPartes() {
    const base = Object.assign({}, fin), partes = {}, out = {};
    FIN_PARTES.forEach(function (lista) {
        delete base[lista];
        (fin[lista] || []).forEach(function (x) {
            const m = /^\d{4}-\d{2}/.exec(String(x.data || "")), id = "2:" + lista + ":" + (m ? m[0] : "sem-data");
            (partes[id] = partes[id] || []).push(x);
        });
    });
    base.partes = Object.keys(partes).sort();
    base.partes.forEach(function (id) { out[id] = JSON.stringify(partes[id]); });
    out["2"] = JSON.stringify(base);
    return out;
}
async function carregarFin() {
    _finOk = false; _finGravado = {};
    await _finFila;
    const dados = await regLer(2), novo = Object.assign(finVazio(), dados || {});
    const ids = (dados && dados.partes) || [];
    delete novo.partes;
    for (let i = 0; i < ids.length; i++) {
        const parte = await regLer(ids[i]);
        /* Nunca segue com dados pela metade: a próxima gravação apagaria o que faltou */
        if (!Array.isArray(parte)) throw new Error("Parte dos dados financeiros não pôde ser lida (" + ids[i] + ").");
        const lista = ids[i].split(":")[1];
        novo[lista] = (novo[lista] || []).concat(parte);
    }
    fin = novo; _em = null;
    if (dados && dados.partes) _finGravado = finPartes();
    _finOk = true;
}
function salvarFin() {
    _em = null;
    const dek = SESSAO.dek;
    if (!dek) return Promise.reject(new Error("Sessão bloqueada"));
    if (!_finOk) return Promise.reject(new Error("Dados financeiros não carregados: nada foi gravado."));
    const novo = finPartes(), velho = _finGravado;
    const mudou = Object.keys(novo).filter(function (id) { return novo[id] !== velho[id]; });
    const sumiu = Object.keys(velho).filter(function (id) { return !(id in novo); });
    _finGravado = novo;
    const p = _finFila.then(async function () {
        const ids = _finFalhou ? Object.keys(novo) : mudou, regs = [];
        for (let i = 0; i < ids.length; i++) {
            const id = ids[i] === "2" ? 2 : ids[i], c = await cxCifrarTexto(dek, novo[ids[i]], "cat:" + id);
            regs.push({ id: id, cif: 1, iv: c.iv, ct: c.ct });
        }
        await new Promise(function (ok, no) {
            const tx = db.transaction([NOME_STORE], "readwrite"), st = tx.objectStore(NOME_STORE);
            regs.forEach(function (r) { st.put(r); });
            sumiu.forEach(function (id) { st.delete(id); });
            tx.oncomplete = function () { ok(); };
            tx.onerror = tx.onabort = function () { no(tx.error || new Error("Erro ao gravar no banco")); };
        });
        _finFalhou = false;
    });
    _finFila = p.catch(function () { _finFalhou = true; }); /* a próxima gravação refaz tudo */
    return p;
}
function estoqueDe(id) { if (!_em) { _em = {}; fin.movs.forEach(function (m) { _em[m.prod] = (_em[m.prod] || 0) + (Number(m.qtd) || 0); }); } return _em[id] || 0; }
/* Código de conferência do pedido (cyrb53). O Gerador copia esta função para o catálogo: não use nada de fora dela aqui. */
function hashPedido(str, salt) {
    function c(s, seed) {
        var h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
        for (var i = 0; i < s.length; i++) {
            var ch = s.charCodeAt(i);
            h1 = Math.imul(h1 ^ ch, 2654435761);
            h2 = Math.imul(h2 ^ ch, 1597334677);
        }
        h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
        h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
        return 4294967296 * (2097151 & h2) + (h1 >>> 0);
    }
    var t = salt + "|" + str;
    return (c(t, 1).toString(36) + c(t, 7).toString(36)).toUpperCase().slice(0, 14);
}
/* Turno aberto NESTE aparelho (ou assumido por ele). O de outro caixa, vindo de um backup, não serve. */
function turnoAberto() { return (fin.turnos || []).find(function (t) { return !t.fim && (!t.dev || t.dev === DEV_ID || t.assumidoPor === DEV_ID); }); }
/* Venda cancelada continua no histórico, mas não entra em nenhuma soma */
function vendaValida(v) { return v.status !== "cancelada"; }
/* Datas no horário do aparelho: toISOString() usa o de Londres e, à noite no Brasil, já devolve o dia seguinte */
/* Id numérico único: milissegundo + 3 dígitos sorteados, sempre crescente neste aparelho. 'reserva' guarda os seguintes. */
let _ultId = 0;
function novoId(reserva) {
    const n = Math.max(Date.now() * 1000 + crypto.getRandomValues(new Uint16Array(1))[0] % 1000, _ultId + 1);
    _ultId = n + (reserva || 0);
    return n;
}
/* Nome de arquivo no padrão nome_vDDMMAAHHMM.tipo */
function carimbo() { const d = new Date(), p = function (n) { return String(n).padStart(2, "0"); }; return p(d.getDate()) + p(d.getMonth() + 1) + p(d.getFullYear() % 100) + p(d.getHours()) + p(d.getMinutes()); }
function nomeVersao(base, tipo) { return base + "_v" + carimbo() + "." + tipo; }
function fmtData(iso) { const p = String(iso || "").split("-"); return p.length === 3 ? p[2] + "/" + p[1] + "/" + p[0] : String(iso || ""); }
function fmtTel(d) {
    d = String(d || "").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
    return d.length >= 10 ? "(" + d.slice(0, 2) + ") " + d.slice(2, d.length - 4) + "-" + d.slice(-4) : d;
}
function rotuloStatus(x) {
    const st = x.status || "concluido";
    if (x.pago && st === "pendente") return "⏳ aguardando entrega • já pago (" + x.forma + ")";
    return { pendente: "⏳ aguardando entrega", entregue: "🚚 entregue, aguardando recebimento", concluido: "✅ concluído" + (x.forma ? " (" + x.forma + ")" : ""), cancelado: "✖ cancelado" }[st] || st;
}
function dataLocal(d) { const p = function (n) { return String(n).padStart(2, "0"); }; return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); }
function hojeISO() { return dataLocal(new Date()); }
function dataHoraFuso(d) {
    const p = function (n) { return String(n).padStart(2, "0"); }, z = -d.getTimezoneOffset(), a = Math.abs(z);
    return dataLocal(d) + "T" + p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds()) + (z < 0 ? "-" : "+") + p(Math.floor(a / 60)) + ":" + p(a % 60);
}
function movEstoque(prod, qtd, motivo, nf) {
    const m = { id: novoId(), dev: DEV_ID, prod: prod, qtd: qtd, motivo: motivo, data: new Date().toISOString() };
    if (nf) m.nf = nf; /* chave da NF-e: impede lançar a mesma nota duas vezes */
    fin.movs.push(m); _em = null;
}
function baixarEstoque(itens, sinal, motivo) { itens.forEach(function (i) { const p = catalogoAtual.produtos.find(function (x) { return x.id === i.id; }); if (p && p.controla) movEstoque(p.id, sinal * i.qtd, motivo); }); }

/* ---- Autenticação Zero Trust (Fail-Closed + PBKDF2 600k + DEK AES-256-GCM + Biometria + Inatividade/IA) ---- */
async function derivar(senha, salt, it) {
    const km = await crypto.subtle.importKey("raw", enc.encode(senha), "PBKDF2", false, ["deriveBits"]);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: salt, iterations: it || SESSAO.it || ITER, hash: "SHA-256" }, km, 512));
    return { v: b64(bits.slice(0, 32)), chave: await crypto.subtle.importKey("raw", bits.slice(32), "AES-GCM", false, ["encrypt", "decrypt"]) };
}
/* Contador de falhas persistido (sobrevive a recarregar a página). Cosmético: quem tem DevTools consegue limpar. */
const LK_CHAVE = "erp_abp_lockfalhas";
function lkLer() { try { const o = JSON.parse(localStorage.getItem(LK_CHAVE) || "null"); if (o && isFinite(o.n) && isFinite(o.ate)) return o; } catch (e) {} return { n: 0, ate: 0 }; }
function lkGravar(n, ate) { try { if (n > 0) localStorage.setItem(LK_CHAVE, JSON.stringify({ n: n, ate: ate })); else localStorage.removeItem(LK_CHAVE); } catch (e) {} }
let tmrEspera = null;
function lockAplicarEspera() {
    const o = lkLer(); lockFalhas = o.n;
    const resta = Math.min(30000, o.ate - Date.now());
    clearTimeout(tmrEspera);
    if (resta > 0) {
        lockOcupado = true; gid("lock-ok").disabled = true;
        gid("lock-erro").textContent = "Aguarde " + Math.ceil(resta / 1000) + "s para tentar novamente.";
        tmrEspera = setTimeout(function () { lockOcupado = false; gid("lock-ok").disabled = false; gid("lock-erro").textContent = ""; }, resta);
    }
}
function lockModo(novo) {
    lockNovo = novo;
    gid("lock-titulo").textContent = novo ? "Crie sua senha" : "Entrar";
    gid("lock-info").textContent = novo ? "Primeiro acesso: crie uma senha forte (mín. 8 caracteres). Todo o banco será cifrado com ela (AES-256). Sem a senha NÃO há recuperação." : "Digite sua senha para continuar.";
    gid("lock-senha2").classList.toggle("hidden", !novo);
    gid("lock-senha").value = ""; gid("lock-senha2").value = ""; gid("lock-erro").textContent = "";
    gid("lock-senha").focus();
    if (!novo) lockAplicarEspera();
    bioBotoes();
}
async function exigirLogin() {
    if (!temCripto()) {
        gid("lock-titulo").textContent = "Ambiente bloqueado";
        gid("lock-info").textContent = "Por segurança (Zero Trust), o aristidesbp_caixa exige HTTPS ou localhost para ativar a criptografia WebCrypto.";
        gid("lock-senha").classList.add("hidden"); gid("lock-senha2").classList.add("hidden"); gid("lock-ok").classList.add("hidden");
        return new Promise(function () {});
    }
    lockModo(!(await regLer(4)));
    return new Promise(function (ok) { lockOk = ok; });
}
async function lockEnviar() {
    if (lockOcupado) return;
    const s = gid("lock-senha").value, erro = gid("lock-erro"), btn = gid("lock-ok");
    erro.textContent = "";
    if (lockNovo) {
        if (s.length < 8) return void (erro.textContent = "Use pelo menos 8 caracteres.");
        if (s !== gid("lock-senha2").value) return void (erro.textContent = "As senhas não conferem.");
    }
    lockOcupado = true; btn.disabled = true;
    try {
        if (lockNovo) {
            /* Aparelho sem nenhum dado: sobras de um usuário anterior não podem aparecer para o novo */
            if (!(await rawTodos(NOME_STORE)).length && !(await rawTodos("contexto")).length) await auxApagarTudo();
            const salt = cxAleat(16), d = await derivar(s, salt, ITER_NOVO), dek = await cxNovoDek();
            await regGravar(4, { salt: b64(salt), v: d.v, it: ITER_NOVO, wrap: await cxEmbrulhar(dek, d.chave, "dek") });
            cxAbrir(dek, d.chave, ITER_NOVO);
        } else {
            const reg = await regLer(4), it = reg.it || ITER, d = await derivar(s, unb64(reg.salt), it);
            if (d.v !== reg.v) {
                lockFalhas = lkLer().n + 1;
                lkGravar(lockFalhas, Date.now() + Math.min(30000, 1000 * Math.pow(2, lockFalhas - 1)));
                lockOcupado = false; btn.disabled = false;
                lockAplicarEspera();
                if (!lockOcupado) { lockOcupado = true; btn.disabled = true; setTimeout(function () { lockOcupado = false; btn.disabled = false; }, 1000); }
                erro.textContent = "Senha incorreta." + (erro.textContent ? " " + erro.textContent : "");
                return;
            }
            if (reg.wrap) {
                cxAbrir(await cxDesembrulhar(reg.wrap, d.chave, "dek"), d.chave, it);
            } else {
                /* Conta antiga (sem DEK): cria DEK e sobe o KDF para 600k. Nunca faz isso se já existir dado cifrado (evita perder dados). */
                if (await cxTemCifrado()) throw new Error("Chave de dados ausente");
                const salt = cxAleat(16), d2 = await derivar(s, salt, ITER_NOVO), dek = await cxNovoDek();
                await regGravar(4, { salt: b64(salt), v: d2.v, it: ITER_NOVO, wrap: await cxEmbrulhar(dek, d2.chave, "dek") });
                cxAbrir(dek, d2.chave, ITER_NOVO);
            }
            lockFalhas = 0; lkGravar(0, 0);
        }
        await concluirLogin();
    } catch (e) {
        console.error(e);
        SESSAO._c = null; SESSAO.dek = null;
        erro.textContent = "Erro ao validar senha."; lockOcupado = false; btn.disabled = false;
    }
}
async function concluirLogin() {
    await cxMigrar(SESSAO.dek);
    gid("lock-senha").value = ""; gid("lock-senha2").value = ""; gid("lock-erro").textContent = ""; gid("lock").classList.add("hidden");
    lockOcupado = false; gid("lock-ok").disabled = false;
    iniciarInatividade();
    /* Pede ao navegador para não apagar os dados por falta de espaço */
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) {}
    document.dispatchEvent(new CustomEvent("erp:liberado"));
    if (lockOk) { const f = lockOk; lockOk = null; f(); return; }
    try { await carregarDoIndexedDB(); await carregarFin(); mostrarAba(abaAtual); }
    catch (e) { mostrarAlerta("Erro ao reabrir os dados: " + e.message, "erro"); }
}
function bloquear() {
    fecharMenu(); if (!temCripto()) return;
    try { document.dispatchEvent(new CustomEvent("erp:bloqueando")); } catch (e) {} /* última chance de os módulos gravarem, ainda com a chave */
    const dek = SESSAO.dek;
    SESSAO._c = null; SESSAO.dek = null; clearTimeout(tmrLock);
    catalogoAtual = null; fin = finVazio(); _em = null; _finOk = false; _finGravado = {};
    const root = gid("app-root"); if (root) root.innerHTML = "";
    document.querySelectorAll('[id^="chat-flut"]').forEach(function (e) { e.remove(); });
    try { if (typeof window.agenteAoBloquear === "function") window.agenteAoBloquear(); document.dispatchEvent(new CustomEvent("erp:bloqueado")); } catch (e) {}
    lockModo(false); gid("lock").classList.remove("hidden");
    if (dek) cxMigrar(dek).catch(function () {}); /* última varredura: cifra o que algum módulo gravou em texto puro */
}

/* ---- Biometria (WebAuthn + extensão PRF): a digital/face libera uma chave que abre o DEK. Nada biométrico sai do aparelho. ---- */
async function bioChave(prf) {
    const km = await crypto.subtle.importKey("raw", prf, "HKDF", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: enc.encode("erp_abp_bio_v1"), info: enc.encode("dek-wrap") }, km, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
async function bioPrf(credId, prfSalt) {
    const a = await navigator.credentials.get({ publicKey: { challenge: cxAleat(32), allowCredentials: [{ type: "public-key", id: credId }], userVerification: "required", timeout: 60000, extensions: { prf: { eval: { first: prfSalt } } } } });
    const r = a && a.getClientExtensionResults().prf;
    if (!r || !r.results || !r.results.first) throw new Error("Este aparelho/navegador não suporta biometria com chave (PRF).");
    return bioChave(r.results.first);
}
async function bioAtivar() {
    if (!SESSAO.dek) throw new Error("Sessão bloqueada");
    /* WebAuthn exige um NOME de domínio (localhost vale). Endereço IP (ex.: 127.0.0.1) dá "SecurityError: invalid domain". */
    if (/^(\d{1,3}\.){3}\d{1,3}$/.test(location.hostname) || location.hostname.indexOf(":") >= 0)
        throw new Error("A biometria não funciona com o app aberto por endereço IP (" + location.hostname + "). Abra por http://localhost" + (location.port ? ":" + location.port : "") + " (ou por um domínio https) e ative de novo.");
    if (!(window.PublicKeyCredential && navigator.credentials && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()))
        throw new Error("Este aparelho não tem biometria/bloqueio de tela disponível para o navegador.");
    const prfSalt = cxAleat(32);
    const cred = await navigator.credentials.create({ publicKey: { challenge: cxAleat(32), rp: { name: "aristidesbp_caixa" }, user: { id: cxAleat(16), name: "erp_abp", displayName: "aristidesbp_caixa" }, pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }], authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" }, timeout: 60000, extensions: { prf: { eval: { first: prfSalt } } } } });
    const ext = cred.getClientExtensionResults().prf;
    if (!ext || !ext.enabled) throw new Error("Este aparelho/navegador não suporta biometria com chave (PRF). Continue usando a senha.");
    const credId = new Uint8Array(cred.rawId);
    const k = ext.results && ext.results.first ? await bioChave(ext.results.first) : await bioPrf(credId, prfSalt);
    await regGravar(5, { credId: b64(credId), prfSalt: b64(prfSalt), wrap: await cxEmbrulhar(SESSAO.dek, k, "dekbio") });
}
async function bioEntrar() {
    if (lockOcupado) return;
    const erro = gid("lock-erro"); erro.textContent = ""; lockOcupado = true;
    try {
        const r5 = await regLer(5), reg = await regLer(4);
        if (!r5 || !reg) throw new Error("sem biometria");
        const k = await bioPrf(unb64(r5.credId), unb64(r5.prfSalt));
        cxAbrir(await cxDesembrulhar(r5.wrap, k, "dekbio"), k, reg.it || ITER);
        await concluirLogin();
    } catch (e) {
        console.error(e); SESSAO._c = null; SESSAO.dek = null; lockOcupado = false;
        erro.textContent = "Biometria cancelada ou indisponível. Use a senha." + ((e && e.name && e.name !== "Error") ? " [" + e.name + "]" : "");
    }
}
async function bioMenu() {
    fecharMenu();
    try {
        if (await regLer(5)) {
            if (!confirm("Desativar o desbloqueio por biometria?")) return;
            await regApagar(5); mostrarAlerta("Biometria desativada.", "sucesso");
        } else { await bioAtivar(); mostrarAlerta("Biometria ativada. Use-a na tela de bloqueio.", "sucesso"); }
    } catch (e) { console.error("bioMenu:", e); mostrarAlerta(((e && e.name && e.name !== "Error") ? e.name + ": " : "") + (e.message || "Não foi possível ativar a biometria."), "erro"); }
    bioBotoes();
}
async function bioBotoes() {
    let ativo = false; try { ativo = !!(await regLer(5)); } catch (e) {}
    const b = gid("lock-bio"), m = gid("menu-bio");
    if (b) b.classList.toggle("hidden", lockNovo || !ativo);
    if (m) m.textContent = ativo ? "👆 Desativar biometria" : "👆 Ativar biometria";
}
function iaAtividadeIniciar() {
    iaAtividadeContagem++; clearTimeout(tmrLock);
    if ("wakeLock" in navigator && !iaWakeLock) navigator.wakeLock.request("screen").then(function (wl) { iaWakeLock = wl; }).catch(function () {});
}
function iaAtividadeFinalizar() {
    iaAtividadeContagem = Math.max(0, iaAtividadeContagem - 1);
    if (iaAtividadeContagem > 0) return;
    if (iaWakeLock) { iaWakeLock.release().catch(function () {}); iaWakeLock = null; }
    if (SESSAO.chave) iniciarInatividade();
}
let tmrOculto = null, ocultoEm = 0;
document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") {
        ocultoEm = Date.now(); clearTimeout(tmrOculto);
        tmrOculto = setTimeout(function () { if (SESSAO.dek && iaAtividadeContagem === 0) bloquear(); }, 60000);
    } else {
        clearTimeout(tmrOculto);
        if (ocultoEm && SESSAO.dek && iaAtividadeContagem === 0 && Date.now() - ocultoEm >= 60000) bloquear();
        ocultoEm = 0;
    }
    if (document.visibilityState === "visible" && iaAtividadeContagem > 0 && "wakeLock" in navigator && !iaWakeLock) {
        navigator.wakeLock.request("screen").then(function (wl) { iaWakeLock = wl; }).catch(function () {});
    }
});
function iniciarInatividade() {
    const rearmar = function () { clearTimeout(tmrLock); if (iaAtividadeContagem > 0) return; tmrLock = setTimeout(bloquear, 5 * 60 * 1000); };
    if (!iniciarInatividade.on) {
        ["pointerdown", "keydown", "scroll"].forEach(function (e) { addEventListener(e, function () { if (SESSAO.chave) rearmar(); }, { passive: true }); });
        iniciarInatividade.on = true;
    }
    rearmar();
}
async function lockEsqueci() {
    if (!confirm("Sem a senha, a única saída é APAGAR todo o banco deste aparelho. Continuar?")) return;
    const f = prompt("Digite exatamente: quero apagar o banco");
    if (!f || f.trim().toLowerCase() !== "quero apagar o banco") return void (gid("lock-erro").textContent = "Frase incorreta.");
    await dbLimparTudo(); location.reload();
}

/* ---- Menu e Roteador Plug & Play ---- */
function alternarMenu() {
    const m = gid("menu-lateral"), fechado = m.classList.contains("translate-x-full");
    m.classList.toggle("translate-x-full", !fechado); gid("menu-fundo").classList.toggle("hidden", !fechado);
}
function barraAgente(tela) {
    if (typeof window.agenteIr === "function") return window.agenteIr(tela);
    mostrarAba("agente"); /* sem o mod_03, o mod_04 mostra a tela da versão Pro */
}
function fecharMenu() { gid("menu-lateral").classList.add("translate-x-full"); gid("menu-fundo").classList.add("hidden"); }

const TITULOS = { avisos: "⚠️ Avisos importantes", configs: "⚙️ Configurações", agente: "🤖 Agente de IA", cfg: "🏪 Dados da loja", catalogo: "📋 Produtos", pdv: "🧾 PDV", ent: "📦 Entregas", fin: "🧮 Controle de caixa", clientes: "👥 Clientes", gerador: "🚀 Gerar catálogo", dashboard: "📊 Painel", caixa: "💰 Financeiro" };
const ARQUIVOS_MODULOS = { avisos: "mod_01_avisos.js", configs: "mod_02_configs.js", agente: "mod_03_agente.js", cfg: "mod_05_loja.js", catalogo: "mod_06_produtos.js", pdv: "mod_07_pdv.js", ent: "mod_08_entregas.js", fin: "mod_09_financeiro.js", clientes: "mod_10_clientes.js", gerador: "mod_11_gerador.js", caixa: "mod_12_controlecaixa.js", dashboard: "mod_13_dashboard.js" };

/* Telas que dividem o mesmo botão do menu e aparecem como abas no topo */
const ABAS_JUNTAS = [["pdv", "fin"]];

/* Módulo que não está instalado: mostra que o recurso existe e como contratar */
const WHATS_PRO = "5591992420981";
function telaSoNoPro(nome) {
    return '<div class="bg-white rounded-lg shadow p-6 text-center"><h2 class="font-bold text-gray-800 mb-2">' + esc(TITULOS[nome] || nome) + ' <b class="selo-pro">PRO</b></h2>' +
        '<p class="text-sm text-gray-600 mb-3">Este recurso só está disponível na versão Pro.</p>' +
        '<a href="https://wa.me/' + WHATS_PRO + '?text=' + encodeURIComponent("Olá! Uso o aristidesbp caixa e quero a versão Pro.") + '" target="_blank" rel="noopener noreferrer" class="block text-center bg-green-600 text-white font-bold rounded px-4 py-3">📱 Quero a versão Pro</a>' +
        '<p class="text-xs text-gray-500 mt-3">Já usava este recurso? Recarregue a página: o arquivo <code>' + esc(ARQUIVOS_MODULOS[nome] || ("mod_" + nome + ".js")) + '</code> não foi carregado.</p></div>';
}

function mostrarAba(nome) {
    abaAtual = nome; fecharMenu(); window.scrollTo(0, 0);
    if (typeof window.agenteAoTrocarAba === "function") window.agenteAoTrocarAba(nome);
    const nn = gid("nav-nome"); if (nn) nn.textContent = TITULOS[nome] || nome;
    const grupo = ABAS_JUNTAS.find(function (g) { return g.indexOf(nome) !== -1; });
    const noMenu = grupo ? grupo[0] : nome; /* o grupo tem um botão só no menu e na barra */
    Object.keys(TITULOS).forEach(function (k) {
        const b = gid("tab-" + k); if (!b) return;
        b.classList.toggle("bg-adminRed", k === noMenu); b.classList.toggle("text-white", k === noMenu);
        b.classList.toggle("bg-gray-300", k !== noMenu); b.classList.toggle("text-gray-700", k !== noMenu);
    });
    document.querySelectorAll("header .barra-btn[data-aba]").forEach(function (b) { b.classList.toggle("ativo", b.dataset.aba === noMenu); });
    const root = gid("app-root"), mod = window.ERP_MODULOS[nome];
    const tok = ++mostrarAba._tok;
    root.innerHTML = !grupo ? "" : '<div class="abas-topo">' + grupo.map(function (k) {
        return '<button type="button" data-aba="' + k + '"' + (k === nome ? ' class="ativo"' : "") + '>' + esc(TITULOS[k]) + '</button>';
    }).join("") + '</div>';
    if (mod && typeof mod.desenhar === "function") {
        const tela = document.createElement("div"); tela.id = "aba-atual"; root.appendChild(tela);
        const falhou = function (e) {
            if (tok !== mostrarAba._tok) return; /* aba antiga: o usuário já trocou de tela */
            console.error("Módulo '" + nome + "' falhou:", e);
            tela.innerHTML = '<div class="bg-white rounded-lg shadow p-6 text-center"><h2 class="font-bold text-gray-800 mb-2">' + esc(TITULOS[nome] || nome) + '</h2><p class="text-sm text-red-600">Este módulo encontrou um erro ao abrir.</p><p class="text-xs text-gray-500 mt-2"><code>' + esc((e && e.message) || String(e)) + '</code></p></div>';
        };
        try { const r = mod.desenhar(tela); if (r && typeof r.then === "function") r.catch(falhou); } catch (e) { falhou(e); }
    } else {
        root.insertAdjacentHTML("beforeend", telaSoNoPro(nome));
    }
}
mostrarAba._tok = 0;

/* ---- Aba única (evita duas abas gravando no mesmo IndexedDB) ---- */
function garantirAbaUnica() {
    if (!navigator.locks || !navigator.locks.request) return Promise.resolve();
    return new Promise(function (ok) {
        function tentar() {
            navigator.locks.request("erp_abp_aba_unica", { ifAvailable: true }, function (lk) {
                if (lk) { ok(); return new Promise(function () {}); } /* segura o lock até a aba fechar */
                avisoAbaDupla(tentar, ok);
            }).catch(function () { ok(); });
        }
        tentar();
    });
}
function avisoAbaDupla(tentar, liberar) {
    const d = document.createElement("div");
    d.style.cssText = "position:fixed;inset:0;z-index:100020;background:#111;color:#fff;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center";
    d.innerHTML = '<div style="max-width:360px"><h2 style="font-size:18px;font-weight:bold;margin-bottom:12px">aristidesbp_caixa já está aberto em outra aba</h2><p style="font-size:14px;margin-bottom:16px">Duas abas gravando no mesmo banco podem sobrescrever dados. Feche a outra aba e toque em “Tentar novamente”.</p><button id="aba-tentar" style="padding:10px 16px;background:#16a34a;color:#fff;border:0;border-radius:6px;font-weight:bold;margin:4px">Tentar novamente</button><button id="aba-forcar" style="padding:10px 16px;background:#475569;color:#fff;border:0;border-radius:6px;margin:4px">Usar mesmo assim (arriscado)</button></div>';
    document.body.appendChild(d);
    d.querySelector("#aba-tentar").onclick = function () { d.remove(); tentar(); };
    d.querySelector("#aba-forcar").onclick = function () {
        if (confirm("Risco de perder dados se as duas abas salvarem. Continuar mesmo assim?")) { d.remove(); liberar(); }
    };
}

/* ---- Botões do index.html (sem código dentro do HTML, para a CSP poder bloquear scripts embutidos) ---- */
const CLIQUES = { lockEnviar: lockEnviar, bioEntrar: bioEntrar, lockEsqueci: lockEsqueci, alternarMenu: alternarMenu, bioMenu: bioMenu, bloquear: bloquear };
document.addEventListener("click", function (ev) {
    const el = ev.target.closest ? ev.target.closest("[data-aba],[data-barra],[data-clique]") : null;
    if (!el) return;
    if (el.dataset.aba) mostrarAba(el.dataset.aba);
    else if (el.dataset.barra) barraAgente(el.dataset.barra);
    else if (CLIQUES[el.dataset.clique]) CLIQUES[el.dataset.clique]();
});
["lock-senha", "lock-senha2"].forEach(function (id) {
    gid(id).addEventListener("keydown", function (ev) { if (ev.key === "Enter") lockEnviar(); });
});

/* ---- Inicialização ---- */
window.addEventListener("beforeunload", function (e) {
    if (!SESSAO.dek || iaAtividadeContagem <= 0) return; /* só avisa se a IA estiver trabalhando */
    e.preventDefault();
    e.returnValue = "Você realmente deseja atualizar a página? Alterações não salvas podem ser perdidas.";
    return e.returnValue;
});

/* PWA: registra o service worker (só em HTTPS/localhost) */
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
}

window.addEventListener("DOMContentLoaded", function () {
    garantirAbaUnica()
        .then(inicializarDB)
        .then(exigirLogin)
        .then(carregarDoIndexedDB)
        .then(carregarFin)
        .then(function () {
            mostrarAba("avisos");
        })
        .catch(function (e) {
            console.error(e);
            mostrarAlerta("Erro ao iniciar banco local: " + e.message, "erro");
        });
});
