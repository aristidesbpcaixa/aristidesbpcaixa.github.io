/* =====================================================================
   salamagia — mod_17_projetos.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Tela "Meus projetos" (menu ☰): Mods (criar, testar, guardar), Repositório do GitHub (só leitura) e Meus jogos.
   Os mods guardados são Fontes comuns que começam com "// @mod": ficam cifrados, entram no backup e abrem no editor de Fontes.
   O endereço de onde o arquivo veio fica no próprio registro (origem), para o botão Atualizar buscar a versão nova.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const gid = id => document.getElementById(id), API = "https://api.github.com/", CRU = "https://raw.githubusercontent.com/";
    const PADRAO = { dono: "aristidesbpcaixa", repo: "aristidesbpcaixa.github.io" }, TEXTO = /\.(js|mjs|css|html?|json|md|txt|sql|py|svg|xml|csv|ya?ml|toml|sh|ts|glsl|webmanifest)$|(^|\/)(LICENSE|README|\.gitignore)$/i;
    const dizer = t => { gid("proj-estado").textContent = t || ""; };
    const botao = (t, fn, cls) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; if (cls) b.className = cls; b.onclick = () => Promise.resolve().then(fn).catch(e => { console.warn(e); dizer("⚠️ " + e.message); }); return b; };
    const par = (t, cls) => { const p = document.createElement("p"); p.textContent = t; if (cls) p.className = cls; return p; };
    const fila = (...b) => { const d = document.createElement("div"); d.className = "fila"; d.append(...b.filter(Boolean)); return d; };
    const cartao = (t, ...x) => { const d = document.createElement("div"); d.className = "cartao"; d.append(par(t, "nome"), ...x.filter(Boolean)); return d; };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: MODS                                  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const nomeArq = n => "personalizados_" + (n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || "novo") + ".js";
    async function guardar(m) { await window.agenteFontes.gravar({ titulo: nomeArq(m.nome), conteudo: m.codigo, versao: true }); mostrarAlerta("Mod guardado nas Fontes."); await listarMods(); }
    function corrigir(m) { JM.aula.perguntar("O mod “" + m.nome + "” deu este erro: " + m.erro + "\nCorrija e mande o código inteiro de novo.\n\n```js\n" + m.codigo + "\n```"); }
    async function criar() {
        const t = await JM.tela.perguntar({ tipo: "texto", texto: "O que o mod deve fazer?\nEx.: um alvo que muda de lugar quando eu toco nele.", ok: "Criar" }); if (!t || !t.trim()) return;
        JM.aula.perguntar("Crie um mod da sala: " + t.trim());
    }
    let lendo = 0;
    async function listarMods() {
        const eu = ++lendo, a = gid("proj-vivos"), g = gid("proj-mods"); a.textContent = ""; const vivos = [...JM.mods.vivos.values()];
        for (const m of vivos) a.append(cartao((m.erro ? "⚠️ " : m.vivo ? "🟢 " : "⏳ ") + JM.mods.rotulo(m.nome), par(m.erro || "Cenário: " + JM.cenarios.nome(m.cen), "aj"), fila(m.erro ? botao("🩹 Pedir correção à IA", () => corrigir(m), "ok") : null, botao("🔁 Recomeçar", () => JM.mods.testar(m.codigo)), botao("💾 Guardar", () => guardar(m)), botao("⏹ Parar", () => JM.mods.parar(m.chave)))));
        if (!vivos.length) a.append(par("Nenhum mod ligado.", "aj")); gid("proj-parar").disabled = !vivos.length; if (!JM.banco.aberto || !window.agenteFontes) return;
        const l = (await window.agenteFontes.listar()).filter(f => JM.mods.ehMod(f.conteudo)); if (eu !== lendo) return; g.textContent = "";
        for (const f of l) g.append(cartao(JM.mods.rotulo(JM.mods.ehMod(f.conteudo)), par(f.titulo, "aj"), fila(botao("▶ Testar", () => JM.mods.testar(f.conteudo), "ok"), botao("✏️ Editar", () => window.agenteFontes.editar(f.id)), f.origem ? botao("↻ Atualizar", () => atualizar(f)) : null)));
        if (!l.length) g.append(par("Nenhum mod guardado ainda. Crie com a IA, teste o exemplo ou carregue um arquivo.", "aj"));
    }
    /* menu ☰ > PERSONALIZADOS: liga e desliga os mods guardados, sem abrir a tela */
    let noMenu = "", vezMenu = 0;
    async function menuMods() {
        const eu = ++vezMenu, cx = gid("menu-mods"), l = JM.banco.aberto && window.agenteFontes ? (await window.agenteFontes.listar()).filter(f => JM.mods.ehMod(f.conteudo)) : []; if (eu !== vezMenu) return;
        const itens = new Map(); for (const f of l) { const n = JM.mods.ehMod(f.conteudo), k = n.toLowerCase(); if (!itens.has(k)) itens.set(k, { n, codigo: f.conteudo }); } for (const m of JM.mods.vivos.values()) itens.set(m.chave, { n: m.nome, codigo: m.codigo, on: !m.erro, aqui: m.cen === JM.cenario });
        const v = [...itens].sort((a, b) => !!b[1].on - !!a[1].on).slice(0, 8), marca = JSON.stringify(v); if (marca === noMenu) return; noMenu = marca; cx.textContent = "";   /* só mexe na página quando muda */
        for (const [k, x] of v) { const b = botao((x.on ? "🟢 " : "▶ ") + JM.mods.rotulo(x.n) + (x.on && !x.aqui ? " (em outro cenário)" : ""), () => { if (x.on) JM.mods.parar(k); else { JM.mods.testar(x.codigo); JM.tela.menu(false); } }); b.setAttribute("aria-pressed", !!x.on); cx.append(b); }
    }
    /* busca de novo o arquivo no endereço guardado; se o mod estava ligado, recomeça com o código novo */
    async function atualizar(f) {
        const o = f.origem; dizer("Buscando a versão nova…"); const sha = await ultimo(o), t = await baixar(o, sha, o.caminho); if (t === f.conteudo) { dizer(""); return mostrarAlerta("Já é a versão mais nova."); }
        if (o.editado && !await JM.tela.perguntar({ texto: "Você mudou este mod aqui no jogo. Trocar pela versão do GitHub apaga as suas mudanças.", ok: "Trocar" })) return dizer("");
        await window.agenteFontes.gravar({ id: f.id, titulo: f.titulo, conteudo: t, origem: Object.assign({}, o, { sha, editado: false }) }); dizer(""); mostrarAlerta("Mod atualizado."); if (JM.mods.vivos.has(JM.mods.ehMod(t).toLowerCase())) JM.mods.testar(t); await listarMods();
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: REPOSITÓRIO DO GITHUB (só leitura, sem chave) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let R = Object.assign({}, PADRAO), arvore = [], sha = "", pasta = "", aberto = null, vez = 0;
    const seg = s => String(s).split("/").map(encodeURIComponent).join("/");
    async function pedir(url, texto) {
        const c = new AbortController(), t = setTimeout(() => c.abort(), 20000);
        try {
            const r = await fetch(url, { signal: c.signal, credentials: "omit", cache: "no-store" }); if (r.ok) return texto ? await r.text() : await r.json();
            if ((r.status === 403 || r.status === 429) && r.headers.get("x-ratelimit-remaining") === "0") { const m = Math.max(1, Math.ceil((r.headers.get("x-ratelimit-reset") * 1000 - Date.now()) / 60000)); throw new Error("O GitHub só permite 60 consultas por hora sem conta. Tente de novo em " + m + " min."); }
            throw new Error(r.status === 404 ? "Não encontrei. O repositório pode ser privado ou o nome está errado." : "O GitHub respondeu com erro " + r.status + ".");
        } catch (e) { throw e.name === "AbortError" ? new Error("O GitHub demorou demais.") : e instanceof TypeError ? new Error("Sem conexão com o GitHub.") : e; } finally { clearTimeout(t); }
    }
    const ultimo = async o => (await pedir(API + "repos/" + seg(o.dono) + "/" + seg(o.repo) + "/commits?per_page=1"))[0].sha, baixar = (o, s, cam) => pedir(CRU + seg(o.dono) + "/" + seg(o.repo) + "/" + s + "/" + seg(cam), true);
    async function repos() {
        const s = gid("proj-repo"), eu = ++vez; let l = []; dizer("Lendo os repositórios…"); try { l = (await pedir(API + "users/" + seg(R.dono) + "/repos?per_page=100&sort=pushed")).map(x => x.name); } catch (e) { if (R.dono !== PADRAO.dono) throw e; }
        if (eu !== vez) return; if (R.dono === PADRAO.dono && !l.includes(PADRAO.repo)) l.unshift(PADRAO.repo); if (!l.length) throw new Error("Este usuário não tem repositórios públicos."); if (!l.includes(R.repo)) R.repo = l[0];
        s.textContent = ""; for (const n of l) { const o = document.createElement("option"); o.value = o.textContent = n; o.selected = n === R.repo; s.append(o); } await abrirRepo();
    }
    async function abrirRepo() {
        const eu = ++vez; pasta = ""; fecharArq(); arvore = []; gid("proj-lista").textContent = ""; dizer("Abrindo " + R.repo + "…"); const s = await ultimo(R), t = await pedir(API + "repos/" + seg(R.dono) + "/" + seg(R.repo) + "/git/trees/" + s + "?recursive=1"); if (eu !== vez) return;
        sha = s; arvore = t.tree.filter(x => x.type === "blob"); dizer(t.truncated ? "Repositório muito grande: a lista está incompleta." : ""); desenhar(); if (JM.banco.aberto) regGravar(14, { dono: R.dono, repo: R.repo }).catch(e => console.warn(e));
    }
    const kb = n => n < 1024 ? n + " B" : n < 1048576 ? Math.round(n / 1024) + " KB" : (n / 1048576).toFixed(1).replace(".", ",") + " MB";
    function desenhar() {
        const cx = gid("proj-lista"); cx.textContent = ""; gid("proj-caminho").textContent = R.repo + "/" + pasta; const dirs = new Set(), arqs = [];
        for (const x of arvore) if (x.path.startsWith(pasta)) { const r = x.path.slice(pasta.length), i = r.indexOf("/"); if (i >= 0) dirs.add(r.slice(0, i)); else arqs.push([r, x]); }
        if (pasta) cx.append(botao("⬆️ Voltar", () => { pasta = pasta.replace(/[^/]+\/$/, ""); desenhar(); })); for (const d of [...dirs].sort()) cx.append(botao("📁 " + d, () => { pasta += d + "/"; desenhar(); }));
        for (const [n, x] of arqs) { const b = botao((TEXTO.test(n) ? "📄 " : "▫️ ") + n + "  ·  " + kb(x.size || 0), () => abrirArq(x)); b.disabled = !TEXTO.test(n) || x.size > 3e6; cx.append(b); }
    }
    async function abrirArq(x) {
        const eu = ++vez; dizer("Abrindo " + x.path + "…"); const t = await baixar(R, sha, x.path); if (eu !== vez) return; dizer(""); aberto = { nome: x.path.split("/").pop(), caminho: x.path, texto: t };
        gid("proj-arq-nome").textContent = x.path + "  ·  " + t.split("\n").length + " linhas"; const a = gid("proj-texto"); a.value = t; a.scrollTop = 0; gid("proj-arq-mod").hidden = !JM.mods.ehMod(t); gid("proj-navega").hidden = true; gid("proj-arq").hidden = false; gid("tela-projetos").scrollTop = 0;
    }
    function fecharArq() { aberto = null; gid("proj-texto").value = ""; gid("proj-arq").hidden = true; gid("proj-navega").hidden = false; }
    async function guardarArq() { await window.agenteFontes.gravar({ titulo: aberto.nome, conteudo: aberto.texto, origem: { dono: R.dono, repo: R.repo, caminho: aberto.caminho, sha } }); mostrarAlerta(aberto.nome + " guardado nas Fontes" + (JM.mods.ehMod(aberto.texto) ? " e na lista de mods." : ".")); }
    async function explicar() { const a = aberto, p = await JM.tela.perguntar({ tipo: "texto", texto: "O que você quer saber sobre " + a.nome + "?", valor: "Explique o que este arquivo faz.", ok: "Perguntar" }); if (!p || !p.trim()) return; JM.tela.aba("chat"); window.agenteFontes.anexar(a.nome, a.texto); JM.aula.perguntar(p.trim()); }
    async function mudancas() {
        dizer("Lendo as últimas mudanças…"); const l = await pedir(API + "repos/" + seg(R.dono) + "/" + seg(R.repo) + "/commits?per_page=15"); dizer("");
        await JM.tela.perguntar({ tipo: "lista", texto: "Últimas mudanças em " + R.repo, itens: l.map(c => new Date(c.commit.committer.date).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) + "  ·  " + c.commit.message.split("\n")[0].slice(0, 110)) });
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: MEUS JOGOS E SISTEMAS                 */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* a lista vem dos index.html do próprio site: jogo novo lá aparece aqui sozinho */
    async function jogos() {
        const cx = gid("proj-jogos"), ja = new Set(); cx.textContent = "";
        for (const pag of ["index.html", "../index.html"]) try {
            const base = new URL(pag, location.href), d = new DOMParser().parseFromString(await (await fetch(base, { cache: "no-store" })).text(), "text/html");
            for (const a of d.querySelectorAll("a[href]")) { const u = new URL(a.getAttribute("href"), base); if (u.origin !== location.origin || ja.has(u.href) || u.pathname === location.pathname || /\/VR\/(index\.html)?$/.test(u.pathname)) continue; ja.add(u.href); const b = a.querySelector("b"), s = a.querySelector("span"); cx.append(botao((/\/VR\//.test(u.pathname) ? "🎮 " : "🗂️ ") + (b || a).textContent.trim() + (s && b ? "  ·  " + s.textContent.trim() : ""), () => irPara(u.href, (b || a).textContent.trim()))); }
        } catch (e) { console.warn(e); }
        if (!cx.children.length) cx.append(par("Não consegui ler a lista de jogos.", "aj"));
    }
    async function irPara(url, nome) { if (!await JM.tela.perguntar({ texto: "Abrir " + nome + "?\n\nO Bloco Aberto fecha. Para voltar, abra o jogo de novo e digite a senha.", ok: "Abrir" })) return; if (JM.sessao) try { await JM.sessao.end(); } catch (e) { } location.href = url; }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: LIGAÇÃO COM A TELA                    */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const falha = e => { console.warn(e); dizer("⚠️ " + e.message); };
    function parte(n) {
        for (const b of document.querySelectorAll("[data-proj]")) { b.classList.toggle("on", b.dataset.proj === n); b.setAttribute("aria-pressed", b.dataset.proj === n); gid("proj-p-" + b.dataset.proj).hidden = b.dataset.proj !== n; } dizer("");
        if (n === "mods") listarMods().catch(falha); if (n === "jogos") jogos().catch(falha); if (n === "repo" && !arvore.length) repos().catch(falha);
    }
    JM.projetos = { abrir() { const on = document.querySelector("[data-proj].on"); parte(on ? on.dataset.proj : "mods"); }, parte };
    JM.registrar("projetos", 59, async function () {
        for (const b of document.querySelectorAll("[data-proj]")) b.onclick = () => parte(b.dataset.proj);
        const liga = (id, fn) => { gid(id).onclick = () => Promise.resolve().then(fn).catch(falha); };
        liga("proj-criar", criar); liga("proj-exemplo", () => JM.mods.testar(JM.mods.EXEMPLO)); liga("proj-parar", JM.mods.pararTodos); liga("proj-mudancas", mudancas); liga("proj-arq-volta", fecharArq); liga("proj-arq-guarda", guardarArq); liga("proj-arq-pede", explicar); liga("proj-arq-mod", () => JM.mods.testar(aberto.texto)); liga("proj-recarregar", abrirRepo);
        gid("proj-arquivo").onchange = async e => { try { await window.agenteFontes.importar(e.target.files); await listarMods(); } catch (x) { falha(x); } e.target.value = ""; };
        gid("proj-repo").onchange = e => { R.repo = e.target.value; abrirRepo().catch(falha); };
        liga("proj-dono", async () => { const d = await JM.tela.perguntar({ tipo: "texto", texto: "Usuário do GitHub:", valor: R.dono, ok: "Abrir" }); if (!d || !/^[\w-]{1,39}$/.test(d.trim())) return; R = { dono: d.trim(), repo: d.trim() === PADRAO.dono ? PADRAO.repo : "" }; arvore = []; gid("proj-dono").textContent = "👤 " + R.dono; await repos(); });
        for (const ev of ["jogo:menu", "jogo:mods", "erp:bloqueado"]) document.addEventListener(ev, () => { menuMods().catch(e => console.warn(e)); });
        document.addEventListener("jogo:mods", () => { if (JM.tela.atual === "projetos") listarMods().catch(falha); });
        document.addEventListener("erp:liberado", async () => { try { const d = await regLer(14); if (d && d.dono && d.repo) { R = { dono: String(d.dono), repo: String(d.repo) }; gid("proj-dono").textContent = "👤 " + R.dono; } } catch (e) { console.warn(e); } });
        document.addEventListener("erp:bloqueado", () => { fecharArq(); arvore = []; R = Object.assign({}, PADRAO); for (const i of ["proj-mods", "proj-lista"]) gid(i).textContent = ""; });
    });
})();
