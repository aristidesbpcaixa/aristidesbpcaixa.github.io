/* =====================================================================
   salamagia — mod_15_cinema.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Cinema: o telão fixo do salão (medidas em JM.TELA_CINEMA, mod_22). Durante o filme as luzes perto dele baixam.
   - O que passa DENTRO do VR: arquivos do aparelho, vídeos, músicas e imagens guardados nas Fontes, links diretos (.mp4, .webm,
     .jpg…) e a busca de vídeos livres (Internet Archive e Wikimedia Commons).
   - Sites (iframe): o WebXR não consegue desenhar um site dentro do VR. Fora do VR eles abrem por cima da página;
     no VR, a pessoa é avisada e escolhe sair. Netflix e parecidos não aceitam iframe e abrem em outra aba.
   - Os arquivos das Fontes ficam num banco próprio (salamagia_cinema), cifrados com a mesma chave do jogo, em pedaços.
   - Com amigos (BLOCO 6): o que passa no telão vai também para o telão deles, por ligação direta (mod_20). Um passa por vez; o dono tem preferência.
     Site não dá para transmitir: o amigo recebe um convite para abrir o mesmo endereço.
   Uso: JM.cinema.aberto   .abrir(texto)   .fechar()   .guardar(arquivo)   .contexto()
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { gl, M, T } = JM, { min, max, trs, Q0, clamp } = M, gid = i => document.getElementById(i);
    const TELA = JM.TELA_CINEMA, SALA = "salao"; let luz = 0, esperando = false;
    const EXT_VIDEO = /\.(mp4|m4v|webm|ogv|ogg|mov|mkv|m3u8)$/i, EXT_IMAGEM = /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/i, EXT_SOM = /\.(mp3|wav|m4a|aac|flac|opus|oga)$/i;
    const tipoDe = (mime, nome) => /^image\//.test(mime) || !mime && EXT_IMAGEM.test(nome) ? "imagem" : /^audio\//.test(mime) || !mime && EXT_SOM.test(nome) ? "som" : /^video\//.test(mime) || !mime && EXT_VIDEO.test(nome) ? "video" : "";
    const ICONE = { video: "🎬", imagem: "🖼️", som: "🎵" };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: TELA NA SALA                          */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let fundo = null, folha = null, tex = null, aberto = false, prop = 16 / 9, ultimoT = -1, pronta = false, volume = .9, arrastando = 0, relogio = 0;
    const video = document.createElement("video"); video.crossOrigin = "anonymous"; video.playsInline = true; video.preload = "auto";
    let ultimaArte = null; const remoto = document.createElement("video"); remoto.playsInline = true; remoto.autoplay = true;
    function enviarImagem(fonte) { if (fonte !== video && fonte !== remoto) ultimaArte = fonte; gl.bindTexture(gl.TEXTURE_2D, tex.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, fonte); }
    function novaTex(px) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(px)); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return { tex: t }; }
    /* cartão com um texto, para a tela nunca ficar preta sem explicação */
    function cartaz(titulo, linha) {
        const c = document.createElement("canvas"); c.width = 1280; c.height = 720; const g = c.getContext("2d"), d = g.createRadialGradient(640, 300, 40, 640, 360, 760); d.addColorStop(0, "#3a1020"); d.addColorStop(1, "#0b0508"); g.fillStyle = d; g.fillRect(0, 0, 1280, 720);
        g.textAlign = "center"; g.fillStyle = "#f0c86a"; let px = 66; do { g.font = px + "px Georgia,serif"; px -= 4; } while (g.measureText(titulo).width > 1140 && px > 28); g.fillText(titulo, 640, 350); g.fillStyle = "#efe6d2"; px = 34; do { g.font = px + "px Georgia,serif"; px -= 2; } while (g.measureText(linha).width > 1160 && px > 18); g.fillText(linha, 640, 420);
        prop = 16 / 9; enviarImagem(c); pronta = true;
    }
    function quadroAQuadro(dt) {
        if (!folha) return; const passo = dt / .8; luz += clamp((aberto ? 1 : 0) - luz, -passo, passo); JM.ajustes.penumbra = luz * luz * (3 - 2 * luz);
        folha.oculto = !pronta;
        const w = min(TELA.w, TELA.h * prop), h = w / prop; folha.M = trs([TELA.cx, TELA.cy, TELA.z + .004], Q0, [w, h, 1]);
        const fonte = assistindo ? remoto : video;
        if (atual && atual.tipo === "video" && fonte.readyState >= 2 && fonte.videoWidth && fonte.currentTime !== ultimoT) {
            ultimoT = fonte.currentTime; prop = fonte.videoWidth / fonte.videoHeight; try { enviarImagem(fonte); pronta = true; } catch (e) { falhou("O navegador não deixou desenhar este vídeo."); }
        }
        /* abaixa o filme quando a professora fala ou quando o microfone está ligado */
        const quieto = JM.ia.gravando ? .05 : window.speechSynthesis && speechSynthesis.speaking ? .25 : 1, longe = JM.cenario !== SALA && atual && atual.tipo === "video" ? 0 : 1, v = clamp(volume * quieto * longe, 0, 1); if (Math.abs(fonte.volume - v) > .01) fonte.volume = clamp(fonte.volume + clamp(v - fonte.volume, -dt * 2, dt * 2), 0, 1);
        pintarPalco(dt);
        relogio -= dt; if (relogio <= 0) { relogio = .5; controles(); }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: TOCAR E PARAR                         */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let fila = { itens: [], n: 0 };   /* a lista de onde saiu o que está na tela: anterior e próximo andam nela */
    const escolher = (itens, n) => { fila = { itens, n }; itens[n](); controles(); };
    let atual = null, url = null, fluxo = null, vez = 0;   /* atual = { nome, tipo, arquivo } */
    const dizer = t => { gid("cine-estado").textContent = t; };
    function soltarFonte() { assistindo = false; remoto.srcObject = null; video.pause(); video.removeAttribute("src"); video.srcObject = null; video.load(); if (url) URL.revokeObjectURL(url); url = null; if (fluxo) fluxo.getTracks().forEach(t => t.stop()); fluxo = null; atual = null; pronta = false; ultimoT = -1; }
    function abrirTela() { if (JM.cenario !== SALA) JM.cenarios.ir("cinema"); aberto = true; esperando = false; fecharSite(); }
    function fechar() { vez++; soltarFonte(); aberto = false; transmitir(); fecharSite(); convite(); dizer("Escolha o que passar na tela."); controles(); }
    const convite = () => { if (!atual) cartaz("Cinema", "Escolha o que assistir no menu ☰ > Cinema"); };
    /* o jogador mudou de sala (mod_18): fora do salão o filme pausa e continua na volta; música não para */
    function mudouDeSala(id) {
        if (!aberto) return; if (id !== SALA) { if (atual && atual.tipo === "video" && !video.paused && !envio) { esperando = true; video.pause(); } }
        else if (esperando) { esperando = false; video.play().catch(() => { }); }
    }
    function falhou(t) { const nome = atual ? atual.nome : ""; soltarFonte(); transmitir(); dizer("⚠️ " + t); cartaz("Não deu para mostrar", nome || t); controles(); }
    const tempo = s => { s = max(0, s | 0); const h = s / 3600 | 0, m = (s / 60 | 0) % 60, p = n => String(n).padStart(2, "0"); return (h ? h + ":" + p(m) : m) + ":" + p(s % 60); };
    /* só mexe na página quando muda de verdade: cada mexida faz a telinha se redesenhar no VR */
    const por = (id, k, v) => { const e = gid(id); if (e[k] !== v) e[k] = v; };
    const legivel = s => { try { return decodeURIComponent(s); } catch (e) { return s; } };   /* "%" solto no endereço não é erro */
    function controles() {
        const v = !!atual && atual.tipo !== "imagem" && !assistindo, fim = isFinite(video.duration) ? video.duration : 0; por("cine-controles", "hidden", !aberto); por("cine-extra", "hidden", !aberto); por("cine-titulo", "textContent", atual ? (assistindo && projetor ? projetor.nome + ": " : "") + atual.nome : "Cinema"); grupo(); por("cine-guardar", "hidden", !(atual && atual.arquivo && !atual.guardado)); por("cine-ponto", "hidden", !v || !fim);
        for (const i of ["cine-tocar", "cine-antes", "cine-depois"]) por(i, "disabled", !v); const tocando = v && !video.paused; por("cine-tocar", "textContent", tocando ? "⏸" : "▶️"); por("cine-tocar", "ariaLabel", tocando ? "Pausar" : "Tocar"); por("cine-ant", "disabled", assistindo || !(v || fila.n > 0)); por("cine-prox", "disabled", assistindo || fila.n >= fila.itens.length - 1);
        if (v && fim && Date.now() > arrastando) gid("cine-ponto").value = Math.round(video.currentTime / fim * 1000); por("cine-tempo", "textContent", v && fim ? tempo(video.currentTime) + " / " + tempo(fim) : ""); por("cine-vol", "textContent", Math.round(volume * 100) + "%");
    }
    /* o = { nome, tipo, endereco | arquivo | fluxo, guardado } */
    async function passar(o) {
        if (projetor && !so) { if (!JM.amigos.dono) return dizer("⚠️ " + projetor.nome + " está passando “" + projetor.filme + "” para todos. Peça para parar, ou toque em “Passando para os amigos” e veja o seu sozinho."); projetor = null; }
        const id = ++vez; soltarFonte(); abrirTela(); atual = o; cartaz(o.nome, "Carregando…"); dizer("Carregando: " + o.nome); controles(); JM.ia.som();
        const src = o.arquivo ? (url = URL.createObjectURL(o.arquivo)) : o.endereco;
        try {
            if (o.tipo === "imagem") {
                const i = new Image(); i.crossOrigin = "anonymous"; i.src = src; await i.decode(); if (id !== vez) return; const w = i.naturalWidth || 1280, h = i.naturalHeight || 720, k = min(1, 2048 / max(w, h)), c = document.createElement("canvas"); c.width = max(1, Math.round(w * k)); c.height = max(1, Math.round(h * k)); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); prop = c.width / c.height; enviarImagem(c); pronta = true;
            } else {
                if (o.fluxo) { fluxo = o.fluxo; video.srcObject = fluxo; } else video.src = src; if (o.tipo === "som") cartaz(o.nome, "Tocando música");
                await video.play(); if (id === vez && o.tipo === "video" && !o.fluxo && video.readyState >= 2 && !video.videoWidth) return falhou("Só o som deste vídeo abriu: o navegador não conhece o formato da imagem.");
            }
            if (id === vez) { dizer("Na tela: " + o.nome); transmitir(); }
        } catch (e) {
            if (id !== vez || e.name === "AbortError") return; console.warn("Cinema:", e.name, e.message);
            if (e.name === "NotAllowedError") { dizer("Toque em ▶️ para começar: " + o.nome); return controles(); }
            falhou(o.arquivo ? "O navegador não consegue abrir este formato de arquivo. MP4 (H.264) e WebM são os mais garantidos." : "O endereço não abriu. Ou o arquivo não existe mais, ou o site não deixa usar o vídeo em outra página.");
        }
        controles();
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: ARQUIVOS GUARDADOS NAS FONTES (cifrados) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const DB = "blocoaberto_cinema", PEDACO = 8 * 1024 * 1024; let banco = null;
    const abrirBd = () => banco || (banco = new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => { r.result.createObjectStore("itens", { keyPath: "id" }); r.result.createObjectStore("pedacos"); }; r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); banco = null; }; ok(r.result); }; r.onerror = () => { banco = null; no(r.error); }; }));
    async function bd(loja, modo, fn) { const d = await abrirBd(); return new Promise((ok, no) => { const tx = d.transaction(loja, modo), r = fn(tx.objectStore(loja)); tx.oncomplete = () => ok(r && r.result); tx.onerror = tx.onabort = () => no(tx.error || new Error("Falha ao gravar.")); }); }
    const chave = () => { if (!SESSAO.dek) throw new Error("Entre com a sua senha primeiro."); return SESSAO.dek; }, faixaDe = id => IDBKeyRange.bound([id, 0], [id, 1e9]);
    async function apagarItem(id) { await bd("itens", "readwrite", s => s.delete(id)); await bd("pedacos", "readwrite", s => s.delete(faixaDe(id))); }
    async function guardar(f, avisar) {
        const tipo = tipoDe(f.type, f.name); if (!tipo) throw new Error("não é vídeo, música nem imagem"); const k = chave(), id = "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        try { const e = await navigator.storage.estimate(); if (e.quota && e.quota - e.usage < f.size * 1.1) throw new Error("não há espaço livre para " + Math.ceil(f.size / 1048576) + " MB"); } catch (e) { if (/espaço/.test(e.message)) throw e; }
        try {
            let n = 0; for (let p = 0; p < f.size || !n; p += PEDACO, n++) { const iv = cxAleat(12), ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode(id + ":" + n) }, k, await f.slice(p, p + PEDACO).arrayBuffer()), i = n; await bd("pedacos", "readwrite", s => s.put({ iv, ct }, [id, i])); if (avisar) avisar(Math.min(100, Math.round((p + PEDACO) / f.size * 100))); }
            const meta = await cxCifrar(k, { nome: f.name || "sem nome", tipo, mime: f.type, tam: f.size, partes: n, em: Date.now() }, "cine:" + id); await bd("itens", "readwrite", s => s.put(Object.assign({ id }, meta)));
        } catch (e) { await apagarItem(id).catch(() => { }); throw e.name === "QuotaExceededError" ? new Error("não há espaço livre no aparelho") : e; }
        await listar(); return id;
    }
    async function ler(it) {
        const k = chave(), partes = []; for (let n = 0; n < it.partes; n++) { const r = await bd("pedacos", "readonly", s => s.get([it.id, n])); if (!r) throw new Error("Este arquivo está incompleto."); partes.push(new Blob([await crypto.subtle.decrypt({ name: "AES-GCM", iv: r.iv, additionalData: enc.encode(it.id + ":" + n) }, k, r.ct)])); if (n % 4 === 3) dizer("Abrindo " + it.nome + "… " + Math.round(n / it.partes * 100) + "%"); }
        return new File(partes, it.nome, { type: it.mime });
    }
    let itens = [];
    async function carregar() {
        itens = []; if (!SESSAO.dek) return itens; for (const r of await bd("itens", "readonly", s => s.getAll())) try { itens.push(Object.assign(await cxDecifrar(chave(), r.iv, r.ct, "cine:" + r.id), { id: r.id })); } catch (e) { console.warn("Arquivo ilegível no cinema:", r.id); }
        itens.sort((a, b) => b.em - a.em);
        /* imagens ligadas às Fontes de texto e as que estão na conversa aberta */
        try { for (const f of await lerTabela("contexto")) (Array.isArray(f.imagens) ? f.imagens : []).forEach((im, n) => { const u = typeof im === "string" ? im : im && (im.dataUrl || im.b64 && "data:" + (im.mime || "image/png") + ";base64," + im.b64); if (/^data:image\//.test(u || "")) itens.push({ nome: (im && im.nome) || f.titulo + " (imagem " + (n + 1) + ")", tipo: "imagem", dados: u }); }); } catch (e) { console.warn(e); }
        document.querySelectorAll("#ia-chat-mensagens .iac-anexos img").forEach((i, n) => { if (/^data:image\//.test(i.src)) itens.push({ nome: i.alt || "Imagem do chat " + (n + 1), tipo: "imagem", dados: i.src, doChat: true }); }); return itens;
    }
    const mostrarItem = async it => { try { vez++; JM.tela.mudou(); if (it.dados) return await passar({ nome: it.nome, tipo: "imagem", endereco: it.dados }); const id = vez; abrirTela(); dizer("Abrindo " + it.nome + "…"); const f = await ler(it); if (id === vez) await passar({ nome: it.nome, tipo: it.tipo, arquivo: f, guardado: true }); } catch (e) { dizer("⚠️ " + e.message); } };
    function botao(texto, fn, classe) { const b = document.createElement("button"); b.type = "button"; b.textContent = texto; if (classe) b.className = classe; b.onclick = fn; return b; }
    async function listar() {
        const l = await carregar(), cx = gid("cine-fontes"); cx.textContent = ""; const fns = l.map(it => () => mostrarItem(it)); l.forEach((it, n) => cx.appendChild(botao(ICONE[it.tipo] + " " + it.nome, () => escolher(fns, n))));
        if (!l.length) { const p = document.createElement("p"); p.className = "aj"; p.textContent = "Nenhum vídeo ou imagem guardado. Em Fontes, use 📂 Importar arquivos (fora do VR)."; cx.appendChild(p); }
        const f = gid("ia-midias-lista"); if (!f) return; f.textContent = "";
        for (const it of l.filter(x => x.id)) {
            const d = document.createElement("div"), s = document.createElement("span"); d.className = "py-2 flex flex-wrap items-center gap-2"; s.className = "flex-1 min-w-0 text-xs font-bold text-gray-800 truncate"; s.textContent = ICONE[it.tipo] + " " + it.nome + " (" + max(.1, it.tam / 1048576).toFixed(1).replace(".", ",") + " MB)"; d.appendChild(s);
            d.appendChild(botao("🎬 Ver no cinema", () => { JM.cenarios.ir("cinema"); JM.tela.aba("cinema"); escolher(fns, l.indexOf(it)); }, "bg-purple-700 text-white text-xs font-bold px-2 py-1 rounded"));
            d.appendChild(botao("✕", () => { if (confirm("Apagar \"" + it.nome + "\" das Fontes?")) apagarItem(it.id).then(listar).catch(e => mostrarAlerta(e.message, "erro")); }, "bg-red-700 text-white text-xs font-bold px-2 py-1 rounded")); f.appendChild(d);
        }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: INTERNET (busca, links e sites)       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    async function pegar(u) { const c = new AbortController(), t = setTimeout(() => c.abort(), 15000); try { const r = await fetch(u, { signal: c.signal, credentials: "omit" }); if (!r.ok) throw new Error("resposta " + r.status); return await r.json(); } finally { clearTimeout(t); } }
    /* Internet Archive: só coleções de cinema de acesso público, e só o que tem arquivo H.264 (o navegador não abre os MPEG-4 e Ogg antigos) */
    async function buscarFilmes(q) {
        const s = q.replace(/[^\p{L}\p{N} ]/gu, " ").trim(), j = await pegar("https://archive.org/advancedsearch.php?q=" + encodeURIComponent("mediatype:movies AND collection:(feature_films OR short_films OR classic_cartoons OR prelinger) AND format:(\"h.264\" OR \"h.264 IA\") AND (" + s + ")") + "&fl[]=identifier&fl[]=title&fl[]=year&sort[]=" + encodeURIComponent("downloads desc") + "&rows=12&output=json");
        return j.response.docs.map(d => ({ nome: String(d.title) + (d.year ? " (" + d.year + ")" : ""), abrir: () => filme(d.identifier, String(d.title)) }));
    }
    /* /cors/ é o caminho do Archive para uso em outras páginas; o /download/ não libera o vídeo para a tela */
    async function filme(id, nome) {
        const n = ++vez; dizer("Procurando o arquivo de " + (nome || id) + "…"); try {
            const fs = (await pegar("https://archive.org/metadata/" + encodeURIComponent(id) + "/files")).result || [], nota = f => /^h\.264 ia/i.test(f.format) ? 0 : /^h\.264/i.test(f.format) ? 1 : /webm/i.test(f.format) ? 2 : /\.mp4$/i.test(f.name) && !/512kb/i.test(f.format) ? 3 : 9, f = fs.filter(x => nota(x) < 9).sort((a, b) => nota(a) - nota(b))[0]; if (n !== vez) return;
            if (!f) return dizer("⚠️ Este filme não tem um arquivo que o navegador abra."); await passar({ nome: nome || id, tipo: "video", endereco: "https://archive.org/cors/" + encodeURIComponent(id) + "/" + f.name.split("/").map(encodeURIComponent).join("/") });
        } catch (e) { if (n === vez) dizer("⚠️ O Internet Archive não respondeu. Tente de novo."); }
    }
    async function buscarCommons(q) {
        const j = await pegar("https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&generator=search&gsrnamespace=6&gsrlimit=12&gsrsearch=" + encodeURIComponent("filetype:video " + q) + "&prop=videoinfo&viprop=" + encodeURIComponent("url|size|mime|derivatives"));
        return ((j.query || {}).pages || []).sort((a, b) => a.index - b.index).map(p => { const v = (p.videoinfo || [])[0] || {}, ds = (v.derivatives || []).filter(d => /webm/.test(d.type) && d.height <= 1080).sort((a, b) => b.height - a.height), u = ds[0] ? ds[0].src : /webm|ogg|mp4/.test(v.mime || "") ? v.url : ""; return { nome: p.title.replace(/^File:|\.\w+$/g, "") + (v.duration ? " (" + tempo(v.duration) + ")" : ""), u }; }).filter(x => x.u).map(x => ({ nome: x.nome, abrir: () => passar({ nome: x.nome, tipo: "video", endereco: x.u }) }));
    }
    let nBusca = 0;
    async function buscar(q) {
        const n = ++nBusca, cx = gid("cine-achados"); cx.textContent = ""; dizer("Procurando “" + q + "”…"); const r = await Promise.allSettled([buscarFilmes(q), buscarCommons(q)]); if (n !== nBusca) return; let total = 0;
        r.forEach((x, i) => { if (x.status !== "fulfilled") return console.warn("Busca:", x.reason); if (!x.value.length) return; total += x.value.length; const p = document.createElement("p"); p.className = "rot"; p.textContent = ["Filmes e desenhos antigos (Internet Archive)", "Vídeos educativos (Wikimedia Commons)"][i]; cx.appendChild(p); const fns = x.value.map(a => a.abrir); x.value.forEach((a, n) => cx.appendChild(botao("▶ " + a.nome, () => escolher(fns, n)))); });
        dizer(total ? total + " resultado(s). Toque em um para passar na tela." : r.every(x => x.status === "rejected") ? "⚠️ A busca não respondeu. Confira a internet." : "Nada encontrado. Tente outra palavra (em inglês costuma achar mais)."); JM.tela.mudou();
    }
    /* sites que não aceitam aparecer dentro de outra página */
    const SO_ABA = /(^|\.)(netflix|primevideo|disneyplus|max|hbomax|globo|globoplay|instagram|facebook|tiktok|x|twitter|google|amazon|crunchyroll|twitch)\.(com|com\.br|tv)$/i;
    function youtube(u) { const h = u.hostname.replace(/^(www|m|music)\./, ""), p = u.pathname.split("/"), id = h === "youtu.be" ? p[1] : h === "youtube.com" ? u.searchParams.get("v") || (/^(shorts|embed|live)$/.test(p[1]) ? p[2] : "") : ""; return /^[\w-]{11}$/.test(id || "") ? id : ""; }
    function fecharSite() { const c = gid("cine-site"); if (!c || c.hidden) return; c.hidden = true; gid("cine-quadro").removeAttribute("src"); }
    async function site(u, convite) {
        const yt = youtube(u), casa = u.hostname.replace(/^www\./, "");
        if (JM.emVR) return JM.tela.abrirLink(u.href, "Um site não consegue aparecer dentro do VR: o navegador do Quest não permite.");
        if (!yt && (SO_ABA.test(u.hostname) || /(^|\.)youtube\.com$/.test(u.hostname))) { if (!convite && JM.amigos.quantos && !so) JM.amigos.enviar({ t: "site", u: u.href }); const w = window.open(u.href, "_blank", "noopener"); dizer(casa + " não aceita aparecer dentro de outra página, então abre em outra aba."); return w; }
        if (u.origin === location.origin) return dizer("⚠️ Este endereço é do próprio jogo."); fechar(); if (!convite && JM.amigos.quantos && !so) JM.amigos.enviar({ t: "site", u: u.href }); gid("cine-nome").textContent = yt ? "YouTube" : casa; gid("cine-fora").href = u.href; gid("cine-quadro").src = yt ? "https://www.youtube-nocookie.com/embed/" + yt + "?autoplay=1" : u.href; gid("cine-site").hidden = false; dizer("Aberto na página: " + casa + ". Se ficar em branco, use “Abrir em outra aba”.");
    }
    /* o que foi escrito no campo: palavras = busca; endereço = arquivo ou site */
    function abrir(t) {
        t = String(t || "").trim(); if (/\.\w/.test(t)) fila = { itens: [], n: 0 }; if (!t) return dizer("Escreva o que procurar ou cole um endereço."); let u = null; if (!/\s/.test(t) && (/^https?:\/\//i.test(t) || /^[\w-]+(\.[\w-]+)+([/?#:].*)?$/.test(t))) try { u = new URL(/^https?:/i.test(t) ? t : "https://" + t); } catch (e) { }
        if (!u) return buscar(t); if (u.protocol === "http:") u.protocol = "https:"; const nome = legivel(u.pathname.split("/").pop() || u.hostname), ia = /(^|\.)archive\.org$/.test(u.hostname) && /^\/(details|embed)\/([^/]+)/.exec(u.pathname); if (ia) return filme(legivel(ia[2])); if (/(^|\.)archive\.org$/.test(u.hostname)) u.pathname = u.pathname.replace(/^\/download\//, "/cors/");
        const tipo = tipoDe("", u.pathname); return tipo ? passar({ nome, tipo, endereco: u.href }) : site(u);
    }
    /* mostra outra aba ou janela do aparelho na tela (só onde o navegador permite; escolher tem de ser fora do VR) */
    async function espelhar() {
        if (JM.emVR) return dizer("Saia do VR para escolher a aba. Ela continua na tela quando você entrar de novo."); let s; try { s = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true }); } catch (e) { return dizer(e.name === "NotAllowedError" ? "Nenhuma aba escolhida." : "⚠️ Este navegador não deixou mostrar outra aba."); }
        s.getVideoTracks()[0].addEventListener("ended", () => { if (fluxo === s) fechar(); }); passar({ nome: "Outra aba", tipo: "video", fluxo: s });
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: BOTÕES DA TELINHA (menu ☰ > Cinema)   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function ligarTela() {
        gid("f-cine").onsubmit = e => { e.preventDefault(); abrir(gid("cine-busca").value); }; gid("cine-fechar").onclick = fechar; gid("cine-perto").onclick = () => { if (JM.emVR) JM.loco.ir(0, -1.75, 0); };
        gid("cine-tocar").onclick = () => { if (!atual) return; if (video.paused) video.play().then(() => dizer("Na tela: " + atual.nome)).catch(e => mostrarAlerta("Não tocou: " + e.message, "erro")); else video.pause(); controles(); };
        /* alguns endereços só passam do começo ao fim: avisa em vez de travar */
        const irPara = s => { if (!isFinite(video.duration)) return; s = clamp(s, 0, video.duration - .1); const f = video.seekable, b = video.buffered, tem = r => { for (let i = 0; i < r.length; i++) if (s >= r.start(i) && s <= r.end(i)) return true; return false; }; if (!tem(b) && !(tem(f) && !(atual && /archive\.org\/cors/.test(atual.endereco || "")))) return mostrarAlerta("Este filme ainda não carregou até esse ponto. Espere um pouco."); video.currentTime = s; };
        const pular = s => () => irPara(video.currentTime + s); gid("cine-antes").onclick = pular(-10);
        /* anterior: no meio do filme volta ao começo; logo no começo vai para o item de antes */
        gid("cine-ant").onclick = () => { if (fila.n > 0 && !(video.currentTime > 5)) escolher(fila.itens, fila.n - 1); else irPara(0); }; gid("cine-prox").onclick = () => { if (fila.n < fila.itens.length - 1) escolher(fila.itens, fila.n + 1); };
        gid("cine-depois").onclick = pular(30);
        const vol = d => () => { volume = clamp(Math.round((volume + d) * 10) / 10, 0, 1); (assistindo ? remoto : video).volume = volume; controles(); }; gid("cine-menos").onclick = vol(-.1); gid("cine-mais").onclick = vol(.1);
        gid("cine-ponto").oninput = e => { arrastando = Date.now() + 700; irPara(video.duration * e.target.value / 1000); };
        gid("cine-arquivo").onchange = e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; const tipo = tipoDe(f.type, f.name); if (!tipo) return dizer("⚠️ Escolha um vídeo, uma música ou uma imagem."); fila = { itens: [], n: 0 }; passar({ nome: f.name, tipo, arquivo: f }); };
        gid("cine-guardar").onclick = async () => { const o = atual, b = gid("cine-guardar"); if (!o || !o.arquivo) return; b.disabled = true; try { await guardar(o.arquivo, p => { b.textContent = "💾 Guardando… " + p + "%"; }); o.guardado = true; dizer("Guardado nas Fontes: " + o.nome); } catch (e) { dizer("⚠️ Não foi guardado: " + e.message); } b.disabled = false; b.textContent = "💾 Guardar nas Fontes"; controles(); };
        gid("cine-aba").hidden = !(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia); gid("cine-aba").onclick = espelhar; gid("cine-site-x").onclick = fecharSite;
        for (const [n, u] of [["Netflix", "https://www.netflix.com/"], ["YouTube", "https://www.youtube.com/"], ["Prime Video", "https://www.primevideo.com/"], ["Globoplay", "https://globoplay.globo.com/"]]) gid("cine-sites").appendChild(botao(n, () => site(new URL(u))));
        gid("cine-junto").onclick = () => { so = !so; transmitir(); controles(); }; gid("cine-rever").onclick = () => { if (projetor) assistir(); }; video.addEventListener("playing", transmitir);
        for (const e of ["play", "pause", "loadedmetadata"]) video.addEventListener(e, controles); video.addEventListener("ended", () => { if (atual) dizer("Fim: " + atual.nome); controles(); });
        /* erro no meio do filme (a internet caiu); antes de começar, quem avisa é o passar() */
        video.addEventListener("error", () => { if (atual && !assistindo && video.currentTime > 0 && video.error) falhou("O vídeo parou. Confira a internet e abra de novo."); });
        document.addEventListener("erp:liberado", () => listar().catch(e => console.warn(e))); document.addEventListener("erp:bloqueado", () => { fechar(); itens = []; gid("cine-fontes").textContent = gid("cine-achados").textContent = ""; });
        dizer("Escolha o que passar na tela."); controles();
    }
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: O FILME PARA OS AMIGOS DA SALA         */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* envio = o que sai daqui { de: atual, s: MediaStream }; projetor = o amigo que está passando { id, nome, filme }; so = "só para mim" */
    let envio = null, projetor = null, assistindo = false, so = false, palco = null, tPalco = 0, misto = null;
    const vivo = () => envio && envio.de === atual && envio.s.getTracks().length && envio.s.getTracks().every(t => t.readyState === "live");
    /* quadro intermediário: para imagem, capa de música e para o navegador sem captureStream no vídeo (iPhone) */
    function pintarPalco(dt) {
        if (!envio || !envio.palco) return; const f = envio.filma ? video : ultimaArte; if (!f || (tPalco -= dt) > 0) return; tPalco = envio.filma ? .04 : .4; const w = f.videoWidth || f.width, h = f.videoHeight || f.height; if (!w) return;
        const k = min(1, 1280 / max(w, h)), W = max(2, Math.round(w * k)), H = max(2, Math.round(h * k)); if (palco.width !== W || palco.height !== H) { palco.width = W; palco.height = H; } palco.getContext("2d").drawImage(f, 0, 0, W, H);
    }
    const fluxoPalco = fps => { palco = document.createElement("canvas"); palco.width = 1280; palco.height = 720; palco.getContext("2d").fillRect(0, 0, 1280, 720); tPalco = 0; return palco.captureStream(fps).getVideoTracks()[0]; };
    /* som do vídeo sem captureStream: passa por um misturador, que toca aqui e copia para os amigos */
    function somMisto() { if (!misto) { const A = JM.ia.som(), f = A.createMediaElementSource(video), d = A.createMediaStreamDestination(); f.connect(A.destination); f.connect(d); misto = d.stream; } return misto.getAudioTracks()[0].clone(); }
    function capturar() {
        if (atual.fluxo) return { s: new MediaStream(atual.fluxo.getTracks().map(t => t.clone())) }; if (atual.tipo === "imagem") return { palco: true, s: new MediaStream([fluxoPalco(5)]) };
        const direto = !!video.captureStream, s = direto ? video.captureStream() : new MediaStream([somMisto()]); if (atual.tipo === "video" && direto) return { s };
        return { palco: true, filma: atual.tipo === "video", s: new MediaStream([fluxoPalco(atual.tipo === "video" ? 25 : 5), ...s.getAudioTracks()]) };
    }
    const aviso = id => JM.amigos.enviar({ t: "cine", nome: atual ? String(atual.nome).slice(0, 120) : "", tipo: atual ? atual.tipo : "" }, id);
    /* confere o que devia estar saindo e acerta; pode ser chamada a qualquer hora */
    function transmitir() {
        const deve = JM.amigos && JM.amigos.quantos > 0 && !so && aberto && atual && !assistindo && !projetor;
        if (!deve) { if (envio) { envio.s.getTracks().forEach(t => t.stop()); envio = null; JM.amigos.filme(null); JM.amigos.enviar({ t: "cine", nome: "" }); controles(); } return; }
        if (vivo() || atual.tipo !== "imagem" && !video.videoWidth && !video.duration) return;
        try { const velho = envio, n = capturar(); if (!n.s.getVideoTracks().length) { n.s.getTracks().forEach(t => t.stop()); return; } envio = Object.assign(n, { de: atual }); if (velho) velho.s.getTracks().forEach(t => t.stop()); JM.amigos.filme(envio.s, envio.palco ? 720 : video.videoHeight || 720); aviso(); controles(); }
        catch (e) { console.warn("Transmitir:", e); dizer("⚠️ Seus amigos não vão ver este: o navegador não deixou transmitir."); }
    }
    /* alguém entrou: se há filme passando, avisa só ele (as trilhas já vão na ligação) */
    function sala(id) { if (vivo()) aviso(id); else transmitir(); controles(); }
    /* id = null: a sala acabou */
    function saiu(id) { if (projetor && (id === null || projetor.id === id)) parou(); transmitir(); controles(); }
    function parou() { const v = assistindo; projetor = null; if (v) { vez++; soltarFonte(); aberto = false; convite(); dizer("O filme do seu amigo acabou."); } controles(); }
    function chegou(id, nome, dono, filme) {
        if (!filme) { if (projetor && projetor.id === id) parou(); return; } const outro = projetor && projetor.id !== id; if ((outro || envio) && !dono && (outro || JM.amigos.dono)) return;
        const novo = !projetor || projetor.id !== id, via = assistindo; projetor = { id, nome, filme }; if (envio) transmitir(); if (novo) mostrarAlerta("🎬 " + nome + " está passando “" + filme + "” no telão do salão.");
        if (novo ? !(aberto && so && atual) : via) assistir(); controles();
    }
    /* as trilhas do cinema chegaram ou foram refeitas (a ligação caiu e voltou) */
    function trilha(id) { if (assistindo && projetor && projetor.id === id) ligarRemoto(); }
    function ligarRemoto() {
        const s = projetor && JM.amigos.filmeDe(projetor.id); if (!s) return; if (remoto.srcObject !== s) remoto.srcObject = s; remoto.muted = false; remoto.volume = volume;
        remoto.play().catch(e => { if (e.name !== "NotAllowedError") return; remoto.muted = true; remoto.play().catch(() => { }); mostrarAlerta("Toque na tela para ouvir o filme."); addEventListener("pointerup", () => { remoto.muted = false; remoto.play().catch(() => { }); }, { once: true }); });
    }
    function assistir() { vez++; soltarFonte(); fecharSite(); aberto = assistindo = true; esperando = false; atual = { nome: projetor.filme, tipo: "video", remoto: true }; cartaz(projetor.filme, projetor.nome + " está passando. Carregando…"); dizer("Assistindo com " + projetor.nome + "."); ligarRemoto(); controles(); }
    /* o amigo abriu um site: só abre aqui se a pessoa aceitar */
    async function convidado(nome, t) { let u; try { u = new URL(String(t).slice(0, 800)); } catch (e) { return; } if (u.protocol !== "https:" || u.username || u.origin === location.origin) return; if (await JM.tela.perguntar({ texto: nome + " abriu um site no cinema:\n" + u.hostname + "\n\nAbrir também no seu aparelho?", ok: "Abrir" })) site(u, true); }
    function grupo() { const t = !!(JM.amigos && JM.amigos.ligado); por("cine-grupo", "hidden", !t); if (!t) return; por("cine-junto", "textContent", so ? "🙈 Só para mim" : "👥 Passando para os amigos"); por("cine-rever", "hidden", !projetor || assistindo); if (projetor) por("cine-rever", "textContent", "🎬 Ver com " + projetor.nome); }

    JM.cinema = {
        sala, saiu, chegou, trilha, convidado, get remoto() { return remoto; }, get transmitindo() { return !!vivo(); }, get assistindo() { return assistindo; },
        get aberto() { return aberto; }, abrir, fechar, mudouDeSala, original() { fechar(); volume = .9; controles(); }, guardar, tipoDe, listar: () => listar().catch(e => console.warn(e)), contexto() { return aberto && atual ? " Na tela de cinema da sala está: " + atual.nome.replace(/[\n<>"=]/g, " ").slice(0, 120) + "." : ""; },
        /* para os testes */ get video() { return video; }, get estado() { return { pronta, prop }; }
    };
    JM.registrar("cinema", 62, async function () {
        const preto = novaTex([4, 3, 4, 255]); tex = novaTex([0, 0, 0, 255]); const m = JM.mesh(b => { b.mat(0xffffff, 1, 0, T.cinema); b.poly([[-.5, -.5, 0], [.5, -.5, 0], [.5, .5, 0], [-.5, .5, 0]], M.Z, [[0, 1], [1, 1], [1, 0], [0, 0]]); });
        fundo = JM.adicionar(m, null, { nome: "cinema", cen: SALA, tex: preto }); folha = JM.adicionar(m, null, { nome: "cinema", cen: SALA, oculto: true, tex }); fundo.M = trs([TELA.cx, TELA.cy, TELA.z], Q0, [TELA.w, TELA.h, 1]); convite(); ligarTela(); JM.ganchos.push(quadroAQuadro);
    });
})();
