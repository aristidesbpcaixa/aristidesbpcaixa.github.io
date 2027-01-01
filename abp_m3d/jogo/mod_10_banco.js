/* =====================================================================
   salamagia — mod_10_banco.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Banco de dados próprio do jogo (IndexedDB "blocoaberto"), senha e a "tomada" onde o mod_03_agente.js se encaixa.
   - Tudo é cifrado com a senha do jogo (PBKDF2 600 mil + AES-256-GCM), no mesmo formato do núcleo do Caixa.
   - O mod_03_agente.js espera algumas funções globais, e elas estão aqui.
   - Nada é lido nem gravado nos bancos do Caixa ou da Escola, que ficam no mesmo endereço (ver BLOCO 1).
   Carregar ANTES do mod_03_agente.js. Avisos: evento "erp:liberado" (entrou), "erp:bloqueado" (saiu),
   "jogo:conexoes" (as conexões de IA mudaram). Uso nos outros módulos: JM.banco.
   ===================================================================== */
"use strict";

/* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
/* BLOCO 1: SEPARAÇÃO DOS OUTROS SISTEMAS          */
/* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
/* O mod_03_agente usa os nomes fixos "erp_abp…". Como o Caixa mora no mesmo endereço, nesta página
   todo nome "erp_abp…" vira "blocoaberto…": o jogo nunca encosta nos dados do Caixa. */
(function () {
    const nome = n => String(n).replace(/^erp_abp/, "blocoaberto");
    const trocar = (proto, f) => { const orig = proto[f]; proto[f] = function (n, ...r) { return orig.call(this, nome(n), ...r); }; };
    ["open", "deleteDatabase"].forEach(f => trocar(IDBFactory.prototype, f));
    ["getItem", "setItem", "removeItem"].forEach(f => trocar(Storage.prototype, f));
    /* Uma vez só: no jogo a professora já começa lendo as respostas (dá para mudar na Config). */
    try { if (!localStorage.getItem("blocoaberto_opts_chat")) { const k = "erp_abp_ia_opts_v1"; localStorage.setItem(k, JSON.stringify(Object.assign(JSON.parse(localStorage.getItem(k) || "{}"), { vozAuto: true }))); localStorage.setItem("blocoaberto_opts_chat", "1"); } } catch (e) { }
})();

/* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
/* BLOCO 2: FUNÇÕES GLOBAIS QUE O mod_03_agente USA */
/* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
window.ERP_MODULOS = {};
const NOME_DB = "blocoaberto", NOME_STORE = "JogoStore", ITER = 200000, ITER_NOVO = 600000;
const enc = new TextEncoder();
const SESSAO = { chave: null, dek: null, apagado: false };
const DEV_ID = "sala" + Math.random().toString(36).slice(2, 6);
const CONFIG_PADRAO = { sbUrl: "", sbAnon: "" };
let db = null, abaAtual = "professora";
let catalogoAtual = { config: Object.assign({}, CONFIG_PADRAO) };

const gid = i => document.getElementById(i);
const b64 = b => btoa(String.fromCharCode.apply(null, new Uint8Array(b)));
const unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
const temCripto = () => !!(window.crypto && crypto.subtle);
function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function chavePublicaSegura(k) {
    if (!k) return true; if (/^sb_secret_/i.test(k)) return false;
    try { const p = k.split("."); if (p.length === 3 && JSON.parse(atob(p[1].replace(/-/g, "+").replace(/_/g, "/"))).role === "service_role") return false; } catch (e) { }
    return true;
}
function ehHttps(u) { if (!u) return true; try { return new URL(u).protocol === "https:"; } catch (e) { return false; } }
/* Nome de arquivo no padrão nome_vDDMMAAHHMM.tipo */
function carimbo() { const d = new Date(), p = n => String(n).padStart(2, "0"); return p(d.getDate()) + p(d.getMonth() + 1) + p(d.getFullYear() % 100) + p(d.getHours()) + p(d.getMinutes()); }
function nomeVersao(base, tipo) { return base + "_v" + carimbo() + "." + tipo; }
function baixar(nome, texto) {
    const a = document.createElement("a"), url = URL.createObjectURL(new Blob([texto], { type: "text/plain" }));
    a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function mostrarAlerta(msg, tipo) {
    const el = gid("tela-alerta"); if (!el) return;
    el.textContent = msg; el.className = tipo === "erro" ? "erro" : ""; el.hidden = false;
    clearTimeout(mostrarAlerta.t); mostrarAlerta.t = setTimeout(() => { el.hidden = true; }, 6000);
}
/* "agente" = Config ou Fontes: o mod_03 pede esta aba quando a tela dele ainda não foi desenhada */
function mostrarAba(nome) { if (window.JM && JM.tela) JM.tela.mostrar(nome); }

/* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
/* BLOCO 3: BANCO CIFRADO                          */
/* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
/* JogoStore: 1 = configuração, 4 = senha (só o verificador e a chave embrulhada), 11 = conexões de IA, 12 = xadrez, 17 = dama, 13 = personagem da IA. contexto: Fontes. */
const cxAleat = n => crypto.getRandomValues(new Uint8Array(n));
async function cxCifrar(chave, obj, aad) {
    const iv = cxAleat(12), ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode(aad) }, chave, enc.encode(JSON.stringify(obj === undefined ? null : obj)));
    return { cif: 1, iv, ct: new Uint8Array(ct) };
}
async function cxDecifrar(chave, iv, ct, aad) { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv, additionalData: enc.encode(aad) }, chave, ct))); }
function abrirBanco() {
    return new Promise((ok, no) => {
        const rq = indexedDB.open(NOME_DB, 1);
        rq.onupgradeneeded = () => { rq.result.createObjectStore(NOME_STORE, { keyPath: "id" }); rq.result.createObjectStore("contexto", { keyPath: "id", autoIncrement: true }); };
        rq.onsuccess = () => { db = rq.result; db.onversionchange = () => { db.close(); }; ok(); };
        rq.onerror = () => no(new Error("Não foi possível abrir o banco do jogo."));
    });
}
/* faz um pedido ao banco e espera terminar de gravar */
function pedido(loja, modo, fn) {
    return new Promise((ok, no) => {
        if (!db) return no(new Error("O banco do jogo não está aberto."));
        const tx = db.transaction([loja], modo), rq = fn(tx.objectStore(loja));
        tx.oncomplete = () => ok(rq.result); tx.onerror = tx.onabort = () => no(tx.error || new Error("Erro no banco do jogo."));
    });
}
const comChave = () => { if (!SESSAO.dek) throw new Error("Entre com a sua senha primeiro."); return SESSAO.dek; };
async function regLer(id) {
    const r = await pedido(NOME_STORE, "readonly", s => s.get(id)); if (!r) return null;
    return r.cif ? cxDecifrar(comChave(), r.iv, r.ct, "cat:" + id) : r.dados;
}
async function regGravar(id, dados) {
    if (id === 4) return pedido(NOME_STORE, "readwrite", s => s.put({ id, dados }));
    const c = await cxCifrar(comChave(), dados, "cat:" + id);
    await pedido(NOME_STORE, "readwrite", s => s.put(Object.assign({ id }, c)));
    if (id === 11) document.dispatchEvent(new CustomEvent("jogo:conexoes"));
}
async function lerTabela(nome) {
    const out = [];
    for (const r of await pedido(nome, "readonly", s => s.getAll())) {
        try { out.push(Object.assign({}, await cxDecifrar(comChave(), r.iv, r.ct, "ctx"), { id: r.id })); } catch (e) { console.warn("Registro ilegível em " + nome + " (id " + r.id + ")"); }
    }
    return out;
}
async function ctxGravar(rec) {
    const o = Object.assign({}, rec), id = o.id; delete o.id;
    const reg = await cxCifrar(comChave(), o, "ctx"); if (id !== undefined && id !== null) reg.id = id;
    return pedido("contexto", "readwrite", s => s.put(reg));
}
async function salvarNoIndexedDB(dados) { catalogoAtual = dados; await regGravar(1, { config: dados.config }); }
/* Usado pelo cartão "Backup na nuvem" e pelo backup local (BLOCO 4: salvarBackup, abrirBackup). As chaves de IA só vão no backup local, e só se a pessoa marcar. */
/* diminui a foto antes de mandar para a IA (WebP; JPEG onde não houver) */
function comprimirImagem(arq, maxW, maxH, qualidade) {
    return new Promise((ok, no) => {
        const url = URL.createObjectURL(arq), img = new Image();
        img.onerror = () => { URL.revokeObjectURL(url); no(new Error("Não consegui abrir a imagem " + arq.name + ".")); };
        img.onload = () => {
            const k = Math.min(1, maxW / img.naturalWidth, maxH / img.naturalHeight), cv = document.createElement("canvas"); cv.width = Math.max(1, Math.round(img.naturalWidth * k)); cv.height = Math.max(1, Math.round(img.naturalHeight * k));
            const g = cv.getContext("2d"); g.drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url); let s = cv.toDataURL("image/webp", qualidade);
            if (!s.startsWith("data:image/webp")) { g.globalCompositeOperation = "destination-over"; g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); s = cv.toDataURL("image/jpeg", qualidade); }
            ok(s);
        };
        img.src = url;
    });
}
/* Vai no backup: Fontes, configurações, personagem (reg. 13), xadrez (reg. 12) e o texto da conversa atual. Não vai: chaves de IA, vídeos, fotos e áudios. */
window.BackupLocal = {
    async montar() { return { jogo: "salamagia", versao: 2, config: catalogoAtual.config, fontes: await lerTabela("contexto"), personagem: await regLer(13) || null, xadrez: await regLer(12) || null, dama: await regLer(17) || null, armas: JM.opcoes.armas.bau, flora: JM.opcoes.flora, arena: JM.opcoes.arena, mochila: JM.opcoes.mochila, campos: JM.opcoes.campos, pocoes: JM.opcoes.pocoes, corrida: JM.opcoes.corrida, conversa: window.agenteConversa ? await window.agenteConversa.exportar() : [] }; },
    async mesclar(texto) {
        const j = JSON.parse(texto); if (!j || j.jogo !== "salamagia") throw new Error("Este backup não é do Bloco Aberto nem da Sala de Magia.");
        const ja = new Set((await lerTabela("contexto")).map(f => f.titulo + "|" + f.conteudo)); let n = 0;
        for (const f of j.fontes || []) if (!ja.has(f.titulo + "|" + f.conteudo)) { const o = Object.assign({}, f); delete o.id; await ctxGravar(o); n++; }
        catalogoAtual.config = Object.assign({}, j.config || {}, Object.fromEntries(Object.entries(catalogoAtual.config).filter(([, v]) => v))); await salvarNoIndexedDB(catalogoAtual);
        /* o que já existe neste aparelho vale mais que o do backup */
        const mais = []; const xz = await regLer(12);
        if (j.personagem && !(await regLer(13))) { await regGravar(13, j.personagem); mais.push("personagem"); }
        if (j.xadrez && !(xz && (xz.lances || []).length)) { await regGravar(12, j.xadrez); mais.push("partida de xadrez"); }
        if (j.dama && !(((await regLer(17)) || {}).lances || []).length) { await regGravar(17, j.dama); mais.push("partida de dama"); }
        /* armas mágicas e nível do Desafio (mod_35 e mod_36): soma, sem repetir */
        if (Array.isArray(j.armas) && j.armas.length) { const a = JM.opcoes.armas, tem = new Set(a.bau.map(x => x.id)), novas = j.armas.filter(x => x && !tem.has(x.id)); if (novas.length) { const n0 = a.bau.length; JM.opcao("armas", { mao: a.mao, bau: a.bau.concat(novas) }); const q = JM.opcoes.armas.bau.length - n0; if (q) mais.push(q + " arma(s) mágica(s)"); } } if (+j.flora > JM.opcoes.flora) { JM.opcao("flora", +j.flora); mais.push("níveis do Desafio"); } { const v = Math.min(3, Math.floor(+(j.arena && typeof j.arena === "object" ? j.arena.vencido : j.arena)) || 0); if (v > JM.opcoes.arena) { JM.opcao("arena", v); mais.push("níveis do duelo"); } }
        if (j.corrida && typeof j.corrida === "object") { const a = JM.opcoes.corrida, t = [a.tempo, j.corrida.tempo].filter(n => n > 0); JM.opcao("corrida", Object.assign({}, t.length ? { tempo: Math.min(...t) } : {}, { vitorias: Math.max(a.vitorias || 0, +j.corrida.vitorias || 0) })); }
        if (j.pocoes && typeof j.pocoes === "object") { const m = Object.assign({}, JM.opcoes.pocoes); for (const c in j.pocoes) if (j.pocoes[c] > (m[c] || 0)) m[c] = j.pocoes[c]; JM.opcao("pocoes", m); }
        if (j.campos && typeof j.campos === "object") { const m = Object.assign({}, JM.opcoes.campos); for (const c in j.campos) if (j.campos[c] > (m[c] || 0)) m[c] = j.campos[c]; JM.opcao("campos", m); }
        /* mochila: fica a maior quantidade de cada coisa */
        if (j.mochila && typeof j.mochila === "object") { const m = Object.assign({}, JM.opcoes.mochila); let q = 0; for (const c in j.mochila) if (j.mochila[c] > (m[c] || 0)) { m[c] = j.mochila[c]; q++; } if (q) { JM.opcao("mochila", m); mais.push("mochila"); } }
        document.dispatchEvent(new CustomEvent("jogo:restaurado"));
        const c = Array.isArray(j.conversa) && j.conversa.length && window.agenteConversa ? await window.agenteConversa.importar(j.conversa) : ""; if (c) mais.push(c);
        mostrarAlerta("Backup mesclado: " + n + " Fonte(s) nova(s)" + (mais.length ? ", " + mais.join(", ") : "") + ".");
    }
};

/* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
/* BLOCO 4: SENHA (criar, entrar, sair, apagar)    */
/* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
(function () {
    const LK = "blocoaberto_lockfalhas";   /* senhas erradas: a espera dobra a cada erro, até 30 s */
    const lkLer = () => { try { const o = JSON.parse(localStorage.getItem(LK) || "null"); if (o && isFinite(o.n) && isFinite(o.ate)) return o; } catch (e) { } return { n: 0, ate: 0 }; };
    async function derivar(senha, salt, it) {
        const km = await crypto.subtle.importKey("raw", enc.encode(senha), "PBKDF2", false, ["deriveBits"]);
        const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: it, hash: "SHA-256" }, km, 512));
        return { v: b64(bits.slice(0, 32)), chave: await crypto.subtle.importKey("raw", bits.slice(32), "AES-GCM", false, ["encrypt", "decrypt"]) };
    }
    async function liberar(dek, chave) {
        SESSAO.dek = dek; SESSAO.chave = chave;
        const r = await regLer(1); catalogoAtual = { config: Object.assign({}, CONFIG_PADRAO, r && r.config) };
        try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); } catch (e) { }
        document.dispatchEvent(new CustomEvent("erp:liberado"));
    }
    /* base64 aos pedaços: o backup pode ter vários MB */
    const b64Longo = u => { let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
    const banco = {
        /* ---- BACKUP LOCAL ---- um arquivo cifrado com a chave do jogo; dentro vai a chave embrulhada pela senha, então ele abre em qualquer aparelho com a senha de quem salvou */
        async salvarBackup(comChaves) {
            const S = await regLer(4), j = await window.BackupLocal.montar(); if (comChaves) j.conexoes = await regLer(11);
            const c = await cxCifrar(comChave(), j, "backup"); return JSON.stringify({ jogo: "salamagia", tipo: "backup-local", versao: 1, em: new Date().toISOString(), salt: S.salt, it: S.it, wrap: S.wrap, iv: b64(c.iv), ct: b64Longo(c.ct) });
        },
        /* pedirSenha só é chamada quando o arquivo é de outro aparelho ou de outra senha */
        async abrirBackup(texto, pedirSenha) {
            comChave(); let a; try { a = JSON.parse(texto); } catch (e) { } if (!a || a.jogo !== "salamagia" || a.tipo !== "backup-local" || a.versao !== 1 || !a.wrap || !(a.it >= 1e5 && a.it <= 5e6)) throw new Error("Este arquivo não é um backup do Bloco Aberto nem da Sala de Magia.");
            const S = await regLer(4); let dek = SESSAO.dek;
            if (a.salt !== S.salt || a.wrap.ct !== S.wrap.ct) {
                const senha = await pedirSenha(); if (!senha) return false; const d = await derivar(senha, unb64(a.salt), a.it);
                try { dek = await crypto.subtle.importKey("raw", await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(a.wrap.iv), additionalData: enc.encode("dek") }, d.chave, unb64(a.wrap.ct)), "AES-GCM", false, ["decrypt"]); } catch (e) { throw new Error("Senha do backup incorreta."); }
            }
            let j; try { j = await cxDecifrar(dek, unb64(a.iv), unb64(a.ct), "backup"); } catch (e) { throw new Error("O arquivo de backup está corrompido."); }
            const novas = j.conexoes && Array.isArray(j.conexoes.conexoes) ? j.conexoes.conexoes.filter(c => c && c.id) : [];
            if (novas.length) { const h = (await regLer(11)) || { ativaId: "", conexoes: [] }, ja = new Set((h.conexoes || []).map(c => c.id)), mais = novas.filter(c => !ja.has(c.id)); if (mais.length) await regGravar(11, Object.assign({}, h, { ativaId: h.ativaId || j.conexoes.ativaId || "", conexoes: (h.conexoes || []).concat(mais) })); }
            delete j.conexoes; await window.BackupLocal.mesclar(JSON.stringify(j)); return true;
        },
        get aberto() { return !!SESSAO.dek; },
        abrir: abrirBanco,
        async novo() { return !(await regLer(4)); },
        async criar(senha) {
            if (senha.length < 8) throw new Error("Use pelo menos 8 caracteres.");
            if (!await banco.novo()) throw new Error("O jogo já tem uma senha. Recarregue a página.");
            const salt = cxAleat(16), d = await derivar(senha, salt, ITER_NOVO), dek = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
            const iv = cxAleat(12), ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode("dek") }, d.chave, await crypto.subtle.exportKey("raw", dek));
            await regGravar(4, { salt: b64(salt), v: d.v, it: ITER_NOVO, wrap: { iv: b64(iv), ct: b64(ct) } });
            await liberar(dek, d.chave);
        },
        async entrar(senha) {
            const lk = lkLer(), resta = Math.min(30000, lk.ate - Date.now()); if (resta > 0) throw new Error("Aguarde " + Math.ceil(resta / 1000) + " s para tentar de novo.");
            const S = await regLer(4), d = await derivar(senha, unb64(S.salt), S.it);
            if (d.v !== S.v) { const n = lk.n + 1; localStorage.setItem(LK, JSON.stringify({ n, ate: Date.now() + Math.min(30000, 1000 * Math.pow(2, n - 1)) })); throw new Error("Senha incorreta."); }
            localStorage.removeItem(LK);
            const raw = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(S.wrap.iv), additionalData: enc.encode("dek") }, d.chave, unb64(S.wrap.ct));
            await liberar(await crypto.subtle.importKey("raw", raw, "AES-GCM", true, ["encrypt", "decrypt"]), d.chave);
        },
        sair() {
            document.dispatchEvent(new CustomEvent("erp:bloqueando")); SESSAO.dek = SESSAO.chave = null;
            catalogoAtual = { config: Object.assign({}, CONFIG_PADRAO) };
            document.querySelectorAll('[id^="chat-flut"]').forEach(e => e.remove());
            if (typeof window.agenteAoBloquear === "function") window.agenteAoBloquear();
            document.dispatchEvent(new CustomEvent("erp:bloqueado"));
        },
        /* esqueceu a senha: só dá para começar de novo (apaga só os bancos do jogo) */
        async apagarTudo() {
            SESSAO.apagado = true; SESSAO.dek = SESSAO.chave = null; if (db) db.close(); db = null; localStorage.removeItem(LK);
            await Promise.all([NOME_DB, "blocoaberto_agente_chat", "blocoaberto_cinema"].map(n => new Promise(ok => { const rq = indexedDB.deleteDatabase(n), t = setTimeout(ok, 4000); rq.onsuccess = rq.onerror = () => { clearTimeout(t); ok(); }; })));
            SESSAO.apagado = false; await abrirBanco();
        }
    };
    if (window.JM) JM.banco = banco;
})();
