/* =====================================================================
   aristidesbp_caixa — mod_gerador.js
   Módulo: Gerador e Personalizador do Catálogo (HTML Público Zero Trust)
   Registro no roteador: window.ERP_MODULOS.gerador
   Padrão: Plug & Play (IIFE) + Zero Trust
   ===================================================================== */
(function () {
    "use strict";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: FUNÇÕES AUTOSSUFICIENTES (INJETADAS) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function criarConsoleMobile() {
        var btn = document.createElement("button");
        btn.textContent = "🛠️ Log";
        btn.style.cssText = "position:fixed;top:10px;left:10px;padding:8px 12px;background:#475569;color:#fff;border:1px solid #fff;border-radius:8px;font-weight:bold;cursor:pointer;box-shadow:0 4px 10px rgba(0,0,0,.6);z-index:100000;";
        var box = document.createElement("div");
        box.style.cssText = "position:fixed;top:52px;left:10px;right:10px;height:260px;background:rgba(0,0,0,.94);color:#00ff00;font-family:monospace;font-size:12px;padding:10px;overflow-y:auto;z-index:99999;display:none;border-radius:10px;border:1px solid #333;word-wrap:break-word;";
        function montar() { document.body.appendChild(box); document.body.appendChild(btn); }
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar); else montar();
        btn.addEventListener("click", function () { box.style.display = box.style.display === "none" ? "block" : "none"; });
        function espelhar(tipo, cor, args) {
            var linha = document.createElement("div");
            linha.style.cssText = "color:" + cor + ";margin-bottom:5px;border-bottom:1px solid #222;padding-bottom:3px;";
            linha.textContent = "[" + tipo + "] " + Array.prototype.map.call(args, function (a) {
                if (a instanceof Error) return a.message;
                if (typeof a === "object") { try { return JSON.stringify(a); } catch (e) { return String(a); } }
                return String(a);
            }).join(" ");
            box.appendChild(linha); box.scrollTop = box.scrollHeight;
        }
        [["log", "LOG", "#10b981"], ["warn", "AVISO", "#f59e0b"], ["error", "ERRO", "#ef4444"]].forEach(function (c) {
            var orig = console[c[0]];
            console[c[0]] = function () { orig.apply(console, arguments); espelhar(c[1], c[2], arguments); };
        });
        window.addEventListener("error", function (e) { console.error("Erro:", e.message); });
    }

    /* hashPedido vem do núcleo (index.html); aqui só o texto dela é copiado para dentro do catálogo */

    function lerCodigo(cb) {
        var ov = document.createElement("div"), v = document.createElement("video"), msg = document.createElement("p"), x = document.createElement("button"), stream = null, aberto = true, rd = null;
        ov.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.92);z-index:100002;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;color:#fff;font-family:sans-serif";
        v.setAttribute("playsinline", ""); v.muted = true; v.style.cssText = "width:100%;max-width:420px;border-radius:14px;background:#000";
        msg.textContent = "Aponte a câmera para o código de barras"; msg.style.cssText = "font-size:14px;margin:0 0 10px";
        x.textContent = "Cancelar"; x.style.cssText = "margin-top:14px;padding:10px 26px;border:0;border-radius:99px;font-weight:bold";
        ov.appendChild(msg); ov.appendChild(v); ov.appendChild(x); document.body.appendChild(ov);
        function fim(txt) { if (!aberto) return; aberto = false; if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); if (rd) { try { rd.reset(); } catch (e) {} } ov.remove(); if (txt) cb(String(txt).trim()); }
        x.onclick = function () { fim(); };
        function erro(e) { if (!aberto) return; fim(); alert("Câmera indisponível: " + (e.message || e) + " (use HTTPS e permita o acesso)."); }
        if ("BarcodeDetector" in window) {
            navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false }).then(function (s) { stream = s; v.srcObject = s; return v.play(); }).then(function () {
                var det = new BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf"] });
                (function laco() { if (!aberto) return; det.detect(v).then(function (r) { if (r.length) fim(r[0].rawValue); else setTimeout(laco, 200); }).catch(function () { setTimeout(laco, 300); }); })();
            }).catch(erro);
        } else {
            var go = function () { rd = new ZXing.BrowserMultiFormatReader(); rd.decodeOnceFromVideoDevice(undefined, v).then(function (r) { fim(r.getText()); }).catch(erro); };
            if (window.ZXing) go(); else { var sc = document.createElement("script"); sc.src = "https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js"; sc.integrity = "sha384-BzBxP10ZE72aitqj5UMmUsbKFliP/DZqA8Wq+BNNhlIJDGoEd1tpkMYXOg9+n6sB"; sc.crossOrigin = "anonymous"; sc.onload = go; sc.onerror = function () { erro(new Error("leitor indisponível (sem internet?)")); }; document.head.appendChild(sc); }
        }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: PREFERÊNCIAS E PRÉVIA VISUAL DO CARD */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const POSICOES_VALIDAS = ["esquerda", "direita", "cima", "fundo"];

    function lerFotoPosicao() {
        const atual = (catalogoAtual.config && catalogoAtual.config.fotoPosicao) || "esquerda";
        return POSICOES_VALIDAS.indexOf(atual) !== -1 ? atual : "esquerda";
    }

    function lerFormOpcoes() {
        const posEl = document.querySelector('input[name="ger-foto-pos"]:checked');
        return {
            modoServicos: gid("ger-modo") ? gid("ger-modo").value === "servicos" : false,
            catIncluirIA: !!window.catalogoChat && (gid("ger-ia") ? gid("ger-ia").checked : !!catalogoAtual.config.catIncluirIA),
            temaToggle: gid("ger-tema") ? gid("ger-tema").checked : !!catalogoAtual.config.temaToggle,
            mostrarConsole: gid("ger-console") ? gid("ger-console").checked : !!catalogoAtual.config.mostrarConsole,
            mpAtivo: gid("ger-mp") ? gid("ger-mp").checked : !!catalogoAtual.config.mpAtivo,
            mpLink: gid("ger-mplink") ? gid("ger-mplink").value.trim() : (catalogoAtual.config.mpLink || ""),
            fotoPosicao: posEl ? posEl.value : lerFotoPosicao()
        };
    }

    async function salvarPreferencias(silencioso) {
        const op = lerFormOpcoes();
        if (op.mpAtivo && (!op.mpLink || !ehHttps(op.mpLink))) {
            mostrarAlerta("Para ativar o Mercado Pago, informe um link válido começando com https://", "erro");
            return false;
        }
        if (op.catIncluirIA && !window.catalogoChat.pronto()) {
            mostrarAlerta(window.catalogoChat.aviso, "erro");
            return false;
        }
        const c = catalogoAtual.config;
        if (window.catalogoChat) c.catIncluirIA = op.catIncluirIA;
        c.temaToggle = op.temaToggle;
        c.mostrarConsole = op.mostrarConsole;
        c.mpAtivo = op.mpAtivo;
        c.mpLink = op.mpLink;
        c.fotoPosicao = op.fotoPosicao;

        await salvarNoIndexedDB(catalogoAtual);
        if (!silencioso) mostrarAlerta("Personalização do catálogo salva!", "sucesso");
        return true;
    }

    function atualizarPreviaCard() {
        const box = gid("ger-previa");
        if (!box) return;
        const pos = lerFormOpcoes().fotoPosicao;
        const fotoSvg = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ea1d2c"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs><rect width="320" height="200" fill="url(#g)"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-size="64">🍔</text></svg>'
        );

        let inner = "";
        if (pos === "esquerda") {
            inner = '<div class="flex items-center gap-3 p-3 bg-white border rounded-lg">' +
                '<img src="' + fotoSvg + '" class="w-20 h-20 rounded-lg object-cover flex-none" alt="Exemplo">' +
                '<div class="flex-1 min-w-0"><b class="text-sm text-gray-800 block">X-Burger Artesanal</b><p class="text-xs text-gray-500">Pão brioche, carne 180g e queijo.</p><b class="text-sm text-adminRed">R$ 24,00</b></div></div>';
        } else if (pos === "direita") {
            inner = '<div class="flex items-center gap-3 p-3 bg-white border rounded-lg">' +
                '<div class="flex-1 min-w-0"><b class="text-sm text-gray-800 block">X-Burger Artesanal</b><p class="text-xs text-gray-500">Pão brioche, carne 180g e queijo.</p><b class="text-sm text-adminRed">R$ 24,00</b></div>' +
                '<img src="' + fotoSvg + '" class="w-20 h-20 rounded-lg object-cover flex-none" alt="Exemplo"></div>';
        } else if (pos === "cima") {
            inner = '<div class="bg-white border rounded-lg overflow-hidden max-w-xs">' +
                '<img src="' + fotoSvg + '" class="w-full h-24 object-cover" alt="Exemplo">' +
                '<div class="p-3"><b class="text-sm text-gray-800 block">X-Burger Artesanal</b><p class="text-xs text-gray-500">Pão brioche, carne 180g e queijo.</p><b class="text-sm text-adminRed">R$ 24,00</b></div></div>';
        } else {
            inner = '<div class="relative rounded-lg overflow-hidden border max-w-xs" style="min-height:130px">' +
                '<img src="' + fotoSvg + '" class="absolute inset-0 w-full h-full object-cover" alt="Exemplo">' +
                '<div class="relative p-3 flex flex-col justify-end" style="min-height:130px;background:linear-gradient(to top,rgba(0,0,0,.84),rgba(0,0,0,.22))">' +
                '<b class="text-sm text-white block">X-Burger Artesanal</b><p class="text-xs text-gray-200">Pão brioche, carne 180g e queijo.</p><b class="text-sm text-green-300">R$ 24,00</b></div></div>';
        }
        box.innerHTML = inner;
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: GERADOR DO HTML PÚBLICO (ZERO TRUST) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function dadosPublicos(modoServicos, fotoPosicao) {
        const c = catalogoAtual.config;
        return {
            versao: c.versaoCatalogo || "0",
            produtos: catalogoAtual.produtos.map(function (p) {
                return {
                    id: p.id, nome: p.nome, categoria: p.categoria, descricao: p.descricao,
                    imagem: p.imagem, preco: p.preco, tamanho: p.tamanho, codigo: p.codigo,
                    peso: p.peso, servico: p.servico, duracao: p.duracao, orcamento: p.orcamento,
                    opcoes: p.opcoes, permiteObs: p.permiteObs,
                    esgotado: !!(p.controla && estoqueDe(p.id) <= 0)
                };
            }),
            config: {
                nomeLoja: c.nomeLoja, subtitulo: c.subtitulo, whatsapp: c.whatsapp,
                cep: c.cep, endereco: c.endereco, banner: c.banner, logo: c.logo,
                temaToggle: !!c.temaToggle, mpAtivo: !!c.mpAtivo, mpLink: c.mpLink || "",
                sobre: c.sobre, email: c.email, instagram: c.instagram, horario: c.horario,
                modo: modoServicos ? "servicos" : "", fotoPosicao: fotoPosicao || "esquerda"
            }
        };
    }

    async function gerarCatalogoPersonalizado(modoForcado, comChat) {
        if (gid("ger-modo")) {
            if (!(await salvarPreferencias(true))) return;
        }
        const op = lerFormOpcoes();
        if (comChat === true) {
            if (!window.catalogoChat || !window.catalogoChat.pronto()) return mostrarAlerta(window.catalogoChat ? window.catalogoChat.aviso : "O chat no catálogo não está instalado.", "erro");
            op.catIncluirIA = true;
        }
        const modoServicos = typeof modoForcado === "boolean" ? modoForcado : op.modoServicos;
        const listaAlvo = catalogoAtual.produtos.filter(function (p) { return modoServicos ? p.servico : !p.servico; });

        if (!listaAlvo.length) {
            return mostrarAlerta(modoServicos ? "Nenhum serviço cadastrado (marque 'É um serviço' no produto)." : "Nenhum produto cadastrado para o catálogo.", "erro");
        }

        catalogoAtual.config.versaoCatalogo = Date.now().toString(36);
        await salvarNoIndexedDB(catalogoAtual);

        const json = JSON.stringify(dadosPublicos(modoServicos, op.fotoPosicao))
            .replace(/</g, "\\u003c")
            .replace(/\u2028/g, "\\u2028")
            .replace(/\u2029/g, "\\u2029");

        const FECHA = "</scr" + "ipt>";
        const nomeArq = nomeVersao(modoServicos ? "servicos" : "catalogo", "html");

        /* Chat opcional no catálogo: só existe quando o módulo do agente está instalado */
        const chat = op.catIncluirIA && window.catalogoChat.pronto() ? window.catalogoChat.gerar(FECHA) : null;
        const origemIA = chat ? chat.origem : "'none'", blocoIA = chat ? chat.bloco : "";

        const blocoConsole = op.mostrarConsole ? "<script>(" + criarConsoleMobile.toString() + ")();" + FECHA : "";
        const csp = "default-src 'none'; script-src 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'unsafe-inline'; img-src 'self' data: blob:; media-src blob:; connect-src " + origemIA + "; object-src 'none'; base-uri 'none'; form-action 'none'";

        const cssFoto = [
            ".card.pos-direita .ch{flex-direction:row-reverse}",
            ".card.pos-cima .ch{flex-direction:column;align-items:stretch;padding:0}",
            ".card.pos-cima .ph{width:100%;height:170px;border-radius:0}",
            ".card.pos-cima .inf{padding:12px}",
            ".card.pos-fundo .ch{position:relative;min-height:150px;padding:0;align-items:flex-end;overflow:hidden}",
            ".card.pos-fundo .ph{position:absolute;inset:0;width:100%;height:100%;border-radius:0;z-index:1}",
            ".card.pos-fundo .inf{position:relative;z-index:2;width:100%;padding:14px;color:#fff;background:linear-gradient(to top,rgba(0,0,0,.85),rgba(0,0,0,.22) 70%,transparent)}",
            ".card.pos-fundo .inf p{color:#e5e7eb}"
        ].join("");

        const html = [
            '<!DOCTYPE html><html lang="pt-BR" data-t="light"><head>',
            '<meta charset="UTF-8">',
            '<meta http-equiv="Content-Security-Policy" content="' + csp + '">',
            '<meta name="viewport" content="width=device-width,initial-scale=1">',
            '<title>' + esc(catalogoAtual.config.nomeLoja) + '</title>',
            blocoConsole,
            '<script>' + hashPedido.toString() + '\n' + lerCodigo.toString() + FECHA,
            '<style>:root{--bg:#f7f7f7;--fg:#1f2937;--mut:#6b7280;--card:#fff;--line:#e5e7eb;--a:#ea1d2c}[data-t=dark]{--bg:#111827;--fg:#f3f4f6;--mut:#9ca3af;--card:#1f2937;--line:#374151}*{box-sizing:border-box;margin:0}body{background:var(--bg);color:var(--fg);font:15px/1.5 system-ui,sans-serif;padding-bottom:90px}.hero{position:relative;height:160px;background:var(--a);display:flex;align-items:flex-end;padding:16px;overflow:hidden}.hero #banner{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.hero::after{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,.75),rgba(0,0,0,.15) 60%,transparent)}.hc{position:relative;z-index:2;display:flex;align-items:center;gap:12px;color:#fff}.logo{width:64px;height:64px;border-radius:50%;background:#fff;border:2px solid #fff;overflow:hidden;display:grid;place-items:center;font-size:30px;flex:none}.logo img{width:100%;height:100%;object-fit:cover}#tema{position:absolute;z-index:3;top:10px;right:10px;width:38px;height:38px;border-radius:50%;border:0;background:rgba(0,0,0,.4);color:#fff;cursor:pointer}.topo{position:sticky;top:0;z-index:20;background:var(--card);border-bottom:1px solid var(--line)}.tabs{display:flex;border-bottom:1px solid var(--line)}.tabs button{flex:1;border:0;border-bottom:2px solid transparent;background:none;color:var(--mut);font:600 14px inherit;padding:12px;cursor:pointer}.tabs button.on{color:var(--a);border-color:var(--a)}main{max-width:680px;margin:auto;padding:0 14px 14px}.pn{display:none}.pn.on{display:block}.filt{max-width:680px;margin:auto;padding:10px 14px 4px}.sb{display:flex;gap:8px;margin-bottom:8px}#q{flex:1;padding:10px 14px;border-radius:8px;border:0;background:var(--bg);color:var(--fg);font:inherit}.sb button{border:0;background:var(--bg);border-radius:8px;padding:0 14px;font-size:18px;cursor:pointer}.chips{display:flex;gap:8px;overflow-x:auto;padding-bottom:8px}.chip{flex:none;border:0;background:var(--bg);color:var(--mut);border-radius:99px;padding:6px 14px;font:500 14px inherit;cursor:pointer}.chip.on{background:var(--a);color:#fff}.grid{display:grid;gap:12px;margin-top:12px}.card{background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden}.ch{display:flex;gap:12px;padding:12px;cursor:pointer;align-items:center}.ph{width:84px;height:84px;border-radius:8px;object-fit:cover;background:var(--line);flex:none;display:grid;place-items:center;font-size:28px}.inf{flex:1;min-width:0}.inf h3{font-size:15px;font-weight:600}.inf p{color:var(--mut);font-size:12.5px}.pr{font-weight:700}.cb{display:none}.card.open .cb{display:block}.cd{padding:8px 12px 14px;border-top:1px dashed var(--line)}.act{display:flex;gap:10px;align-items:center;margin-top:12px}.qty{display:flex;align-items:center;border:1px solid var(--line);border-radius:99px}.qty button{width:36px;height:36px;border:0;background:none;color:var(--fg);font-size:18px;cursor:pointer}.qty b{min-width:24px;text-align:center}.btn{border:0;cursor:pointer;color:#fff;font:600 14px inherit;padding:10px 20px;border-radius:99px;background:var(--a);text-decoration:none;display:inline-block}.btn[disabled]{opacity:.45}.off{opacity:.6}#fab{position:fixed;left:14px;right:14px;bottom:14px;max-width:652px;margin:auto;z-index:30;display:none;justify-content:space-between;padding:14px 20px;border-radius:10px;border:0;color:#fff;font:600 15px inherit;cursor:pointer;background:var(--a);box-shadow:0 6px 18px rgba(0,0,0,.25)}#fab.on{display:flex}#sheet,#cz{position:fixed;inset:0;z-index:40;background:rgba(0,0,0,.55);display:none;align-items:flex-end}#sheet.on,#cz.on{display:flex}.sp{background:var(--bg);width:100%;max-width:560px;margin:auto;max-height:92vh;overflow:auto;border-radius:16px 16px 0 0;padding:18px}.li{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--line);font-size:14px}.sp input:not([type=radio]):not([type=checkbox]),.sp select,.sp textarea{width:100%;padding:11px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--fg);font:inherit;margin-top:8px}.og{margin-top:14px}.op{display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line);font-size:14px;cursor:pointer}.op span:nth-child(2){flex:1}#toast{position:fixed;top:14px;left:50%;transform:translate(-50%,-90px);background:#1f2937;color:#fff;padding:9px 16px;border-radius:99px;z-index:60;transition:.3s;font-size:14px}#toast.on{transform:translate(-50%,0)}' + cssFoto + '</style></head><body>',
            '<header class="hero"><img id="banner" alt="" hidden><div class="hc"><div class="logo"><img id="logo" alt="" hidden><span id="lp">🛍️</span></div><div><h1 id="nome"></h1><p id="sub"></p></div></div><button id="tema" aria-label="Tema">🌙</button></header>',
            '<div class="topo"><nav class="tabs" id="tabs"><button class="on" data-p="menu">' + (modoServicos ? '🛠️ Serviços' : '🍽️ Catálogo') + '</button><button data-p="sobre">ℹ️ Quem somos</button></nav><div class="filt" id="filt"><div class="sb"><input id="q" placeholder="🔍 Nome ou código de barras..."><button id="qcam">📷</button></div><div class="chips" id="chips"></div></div></div>',
            '<main><section id="menu" class="pn on"><div class="grid" id="grid"></div></section><section id="sobre" class="pn"><div id="sobre-c"></div></section></main>',
            '<button id="fab"><span id="fq"></span><span>Ver sacola</span><span id="ft"></span></button>',
            '<div id="sheet"><div class="sp"><div style="display:flex;justify-content:space-between"><h2>Sua sacola</h2><button id="sx" style="background:none;border:0;color:var(--fg);font-size:22px">✕</button></div><div id="cl"></div><div class="li"><b>Total</b><b id="ct"></b></div><input id="fn" placeholder="Seu nome"><input id="fc" inputmode="numeric" maxlength="9" placeholder="CEP * (00000-000)"><input id="fe" maxlength="200" placeholder="Endereço (rua, número, bairro)"><input id="ftr" type="number" placeholder="Troco para? (opcional)"><div id="mp" style="margin-top:12px"></div><button class="btn" id="env" style="width:100%;margin-top:14px;background:#25d366">💬 Enviar pedido no WhatsApp</button></div></div>',
            '<div id="cz"><div class="sp"><div style="display:flex;justify-content:space-between"><h2 id="cz-t"></h2><button id="czx" style="background:none;border:0;color:var(--fg);font-size:22px">✕</button></div><div id="cz-g"></div><div id="cz-obsw"><div class="og"><b>Observações</b></div><input type="text" id="cz-obs" maxlength="120" placeholder="Ex.: sem cebola"></div><p id="cz-av" style="color:var(--a);font-size:13px;margin-top:8px"></p><div class="li"><b>Total</b><b id="cz-tot"></b></div><div class="act"><div class="qty"><button id="cz-mn">−</button><b id="cz-q">1</b><button id="cz-pl">+</button></div><button class="btn" id="cz-add" style="flex:1">Adicionar à sacola</button></div></div></div>',
            '<div id="toast"></div>',
            '<script>(function(){var D=' + json + ',C=D.config||{},SV=C.modo==="servicos",POS=C.fotoPosicao||"esquerda",P=(D.produtos||[]).filter(function(p){return SV?p.servico:!p.servico}),$=function(i){return document.getElementById(i)},R=function(v){return "R$ "+Number(v).toFixed(2).replace(".",",")},h=function(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};var cart={},custom=[],cat="Todas",busca="";var prod=function(id){return P.filter(function(p){return String(p.id)===String(id)})[0]},lab=function(p){return p.nome+(p.tamanho?" ("+p.tamanho+")":"")};function toast(t){var e=$("toast");e.textContent=t;e.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(function(){e.classList.remove("on")},1700)}function cuPreco(z){var A=prod(z.a),v=Math.round(A.preco*100);z.s.forEach(function(x){v+=Math.round(A.opcoes[x[0]].itens[x[1]].preco*100)});return v/100}function cuNome(z){var A=prod(z.a),g={};z.s.forEach(function(x){(g[x[0]]=g[x[0]]||[]).push(A.opcoes[x[0]].itens[x[1]].nome)});var p=Object.keys(g).map(function(k){return A.opcoes[k].nome+": "+g[k].join(", ")});return lab(A)+(p.length?" ["+p.join("; ")+"]":"")}function cuSpec(z){return z.a+z.s.map(function(x){return "_"+x[0]+"-"+x[1]}).join("")}function total(){return (Object.keys(cart).reduce(function(a,k){return a+Math.round(prod(k).preco*100)*cart[k]},0)+custom.reduce(function(a,z){return a+Math.round(cuPreco(z)*100)*z.q},0))/100}function count(){return Object.keys(cart).reduce(function(a,k){return a+cart[k]},0)+custom.reduce(function(a,z){return a+z.q},0)}',
            '$("nome").textContent=C.nomeLoja||"Catálogo";$("sub").textContent=[C.subtitulo,C.endereco].filter(Boolean).join(" • ");if(C.banner){$("banner").src=C.banner;$("banner").hidden=false}if(C.logo){$("logo").src=C.logo;$("logo").hidden=false;$("lp").hidden=true}$("tema").hidden=!C.temaToggle;$("tema").onclick=function(){var n=document.documentElement.dataset.t==="dark"?"light":"dark";document.documentElement.dataset.t=n;$("tema").textContent=n==="dark"?"☀️":"🌙"};',
            '[].forEach.call(document.querySelectorAll("#tabs button"),function(b){b.onclick=function(){[].forEach.call(document.querySelectorAll("#tabs button"),function(x){x.classList.toggle("on",x===b)});[].forEach.call(document.querySelectorAll(".pn"),function(p){p.classList.toggle("on",p.id===b.dataset.p)});$("filt").hidden=b.dataset.p!=="menu"}});',
            'var sb=$("sobre-c");sb.appendChild(h("h2","","Quem somos"));sb.appendChild(h("p","",C.sobre||"Atendimento pelo WhatsApp."));if(C.horario)sb.appendChild(h("p","","🕒 "+C.horario));if(C.endereco)sb.appendChild(h("p","","📍 "+C.endereco));',
            'function chips(){var cs=["Todas"];P.forEach(function(p){if(cs.indexOf(p.categoria)<0)cs.push(p.categoria)});var b=$("chips");b.innerHTML="";cs.forEach(function(c){var x=h("button","chip"+(c===cat?" on":""),c);x.onclick=function(){cat=c;chips();grid()};b.appendChild(x)})}',
            'function grid(){var g=$("grid");g.innerHTML="";var l=P.filter(function(p){return (cat==="Todas"||p.categoria===cat)&&(!busca||(p.nome+" "+(p.descricao||"")+" "+(p.codigo||"")).toLowerCase().indexOf(busca)>=0)});if(!l.length)g.appendChild(h("p","","Nenhum item encontrado."));l.forEach(function(p){var c=h("article","card pos-"+POS+(p.esgotado?" off":"")),q=1,cu=(p.opcoes&&p.opcoes.length)||p.permiteObs,hd=h("div","ch"),ph=p.imagem?h("img","ph"):h("div","ph","🛍️");if(p.imagem){ph.src=p.imagem;ph.alt=p.nome}var inf=h("div","inf");inf.appendChild(h("h3","",p.nome));if(p.descricao)inf.appendChild(h("p","",p.descricao));inf.appendChild(h("span","pr",(p.orcamento?"Sob orçamento":R(p.preco))+(p.tamanho?" • "+p.tamanho:"")));hd.appendChild(ph);hd.appendChild(inf);c.appendChild(hd);var cb=h("div","cb"),cd=h("div","cd"),ac=h("div","act"),ad=h("button","btn",p.esgotado?"Esgotado":cu?"Personalizar":"Adicionar");ad.disabled=!!p.esgotado;ad.onclick=function(){if(cu)abrirCustom(p);else{cart[p.id]=Math.min(99,(cart[p.id]||0)+q);upd();toast("✅ Adicionado")}};ac.appendChild(ad);cd.appendChild(ac);cb.appendChild(cd);c.appendChild(cb);hd.onclick=function(){c.classList.toggle("open")};g.appendChild(c)})}',
            '$("q").oninput=function(){busca=this.value.trim().toLowerCase();grid()};$("qcam").onclick=function(){lerCodigo(function(cod){$("q").value=cod;busca=cod.toLowerCase();cat="Todas";chips();grid()})};',
            'function upd(){var n=count();$("fab").classList.toggle("on",n>0);$("fq").textContent=n+(n===1?" item":" itens");$("ft").textContent=R(total());if($("sheet").classList.contains("on"))lista()}',
            'function linhaS(nome,valor,q,muda){var r=h("div","li"),a=h("div"),b=h("div","qty"),m=h("button","",q>1?"−":"🗑️"),p=h("button","","+");a.style.cssText="flex:1;min-width:0";a.appendChild(h("div","",nome));a.appendChild(h("b","",R(valor)));m.setAttribute("aria-label",q>1?"Diminuir":"Remover");p.setAttribute("aria-label","Aumentar");m.onclick=function(){muda(q-1)};p.onclick=function(){muda(Math.min(99,q+1))};b.appendChild(m);b.appendChild(h("b","",String(q)));b.appendChild(p);r.appendChild(a);r.appendChild(b);return r}',
            'function lista(){var l=$("cl");l.innerHTML="";Object.keys(cart).forEach(function(k){var p=prod(k);l.appendChild(linhaS(lab(p),p.preco*cart[k],cart[k],function(q){if(q>0)cart[k]=q;else delete cart[k];upd()}))});custom.forEach(function(z){l.appendChild(linhaS(cuNome(z)+(z.obs?" — 📝 "+z.obs:""),cuPreco(z)*z.q,z.q,function(q){if(q>0)z.q=q;else custom.splice(custom.indexOf(z),1);upd()}))});if(!count())l.appendChild(h("p","","Sua sacola está vazia."));$("ct").textContent=R(total());var mp=$("mp");mp.innerHTML="";if(C.mpAtivo&&C.mpLink&&/^https:\\/\\//i.test(C.mpLink)){var a=h("a","btn","💳 Pagar com Mercado Pago");a.href=C.mpLink;a.target="_blank";a.rel="noopener noreferrer";a.style.cssText="display:block;text-align:center;background:#009ee3";mp.appendChild(a)}}',
            '$("fab").onclick=function(){lista();$("sheet").classList.add("on")};$("sx").onclick=function(){$("sheet").classList.remove("on")};',
            'var CZ=null;function czSel(){var a=[];Object.keys(CZ.sel).forEach(function(g){CZ.sel[g].slice().sort(function(x,y){return x-y}).forEach(function(i){a.push([+g,i])})});return a}function czUp(){var p=CZ.p,faltam=(p.opcoes||[]).filter(function(o,g){return o.obrig&&!CZ.sel[g].length});$("cz-tot").textContent=R(cuPreco({a:p.id,s:czSel()})*CZ.q);$("cz-q").textContent=CZ.q;$("cz-add").disabled=faltam.length>0;$("cz-av").textContent=faltam.length?"Escolha: "+faltam.map(function(o){return o.nome}).join(", "):""}function abrirCustom(p){CZ={p:p,sel:{},q:1};$("cz-t").textContent=p.nome;var b=$("cz-g");b.innerHTML="";(p.opcoes||[]).forEach(function(o,g){CZ.sel[g]=[];var w=h("div","og");w.appendChild(h("b","",o.nome+(o.obrig?" *":"")));o.itens.forEach(function(it,i){var l=h("label","op"),inp=document.createElement("input");inp.type=o.multi?"checkbox":"radio";inp.name="g"+g;inp.onchange=function(){var s=CZ.sel[g];if(o.multi){if(inp.checked){if(s.length>=o.max){inp.checked=false;return}s.push(i)}else CZ.sel[g]=s.filter(function(x){return x!==i})}else CZ.sel[g]=[i];czUp()};l.appendChild(inp);l.appendChild(h("span","",it.nome));l.appendChild(h("span","pr",it.preco?"+ "+R(it.preco):""));w.appendChild(l)});b.appendChild(w)});$("cz-obsw").hidden=!p.permiteObs;$("cz-obs").value="";czUp();$("cz").classList.add("on")}',
            '$("cz-mn").onclick=function(){CZ.q=Math.max(1,CZ.q-1);czUp()};$("cz-pl").onclick=function(){CZ.q=Math.min(99,CZ.q+1);czUp()};$("czx").onclick=function(){$("cz").classList.remove("on")};$("cz-add").onclick=function(){custom.push({a:CZ.p.id,s:czSel(),q:CZ.q,obs:$("cz-obs").value.trim().slice(0,120)});upd();$("cz").classList.remove("on");toast("✅ Adicionado")};',
            '$("env").onclick=function(){var nome=$("fn").value.trim(),end=$("fe").value.trim(),cep=$("fc").value.replace(/\\D/g,""),num=String(C.whatsapp||"").replace(/\\D/g,"");if(!count())return alert("Sacola vazia.");if(!nome||!end||cep.length!==8)return alert("Preencha nome, endereço e CEP válido.");if(!num)return alert("WhatsApp da loja não configurado.");var cod=Date.now().toString(36).toUpperCase().slice(-6),ks=Object.keys(cart),it=ks.map(function(k){return k+"x"+cart[k]}).concat(custom.map(function(z){return cuSpec(z)+"x"+z.q})).join(";"),ver=String(D.versao||"0"),tv=parseFloat($("ftr").value)||0;if(tv&&tv<total())return alert("O troco deve ser para um valor maior que o total ("+R(total())+").");var li=[],ob=[];ks.forEach(function(k){var p=prod(k);li.push("• "+cart[k]+"x "+lab(p)+" — "+(p.orcamento?"sob orçamento":R(p.preco*cart[k])))});custom.forEach(function(z){var p=prod(z.a),o=z.obs?"📝 "+z.q+"x "+lab(p)+": "+z.obs:"";li.push("• "+z.q+"x "+cuNome(z)+" — "+(p.orcamento?"sob orçamento":R(cuPreco(z)*z.q))+(o?"\\n"+o:""));if(o)ob.push(o)});var corpo="*🧾 Itens:*\\n"+li.join("\\n");if(encodeURIComponent(corpo).length>5000)corpo=ob.length?"*🧾 Observações:*\\n"+ob.join("\\n"):"";var msg="*🛒 NOVO PEDIDO - "+(C.nomeLoja||"LOJA").toUpperCase()+"*\\n*CÓDIGO:* #"+cod+"\\n*👤 Cliente:* "+nome+"\\n*📍 Entrega:* "+end+"\\n*📮 CEP:* "+cep+"\\n\\n"+(corpo?corpo+"\\n\\n":"")+"*💰 TOTAL: "+R(total())+"*"+(tv?"\\n*💵 Troco para:* "+R(tv):"")+"\\n\\n🔐 *PED:* "+ver+"|"+cod+"|"+it+"|"+hashPedido(ver+"|"+cod+"|"+it,"");window.open("https://api.whatsapp.com/send?phone="+num+"&text="+encodeURIComponent(msg),"_blank","noopener,noreferrer");cart={};custom=[];$("ftr").value="";upd();$("sheet").classList.remove("on")};',
            'chips();grid();upd();})();' + FECHA,
            blocoIA,
            '</body></html>'
        ].join("\n");

        baixar(nomeArq, html);
        mostrarAlerta(nomeArq + " gerado (" + Math.round(html.length / 1024) + " KB) • Foto: " + op.fotoPosicao + (blocoIA ? " • Com IA" : "") + "!", "sucesso");
    }

    /* Sobrescreve o atalho global para respeitar sempre a personalização desta tela */
    window.exportarHTMLCompleto = gerarCatalogoPersonalizado;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: RENDERIZAÇÃO DA TELA (ERP_MODULOS)  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    window.ERP_MODULOS.gerador = {
        desenhar: function (root) {
            const c = catalogoAtual.config;
            const pos = lerFotoPosicao();
            const chat = window.catalogoChat, temSb = !!chat && chat.pronto();

            root.innerHTML =
                '<h2 class="text-lg font-bold text-gray-700 mb-1">🚀 Gerar e Personalizar Catálogo</h2>' +
                '<p class="text-xs text-gray-500 mb-4">Escolha os recursos e o layout visual do arquivo HTML público antes de baixar.</p>' +

                '<div class="space-y-4">' +
                    /* Cartão 1: Tipo de catálogo e Recursos */
                    '<div class="bg-white rounded-lg shadow p-4">' +
                        '<h3 class="font-bold text-gray-800 mb-3">🧩 Recursos do site</h3>' +
                        '<div class="mb-3">' +
                            '<label class="block text-xs font-bold text-gray-700 mb-1">Tipo de arquivo</label>' +
                            '<select id="ger-modo" class="w-full sm:w-64 border rounded p-2 text-sm bg-white">' +
                                '<option value="produtos">🛒 Catálogo de Produtos (catalogo.html)</option>' +
                                '<option value="servicos">🛠️ Site de Serviços (servicos.html)</option>' +
                            '</select>' +
                        '</div>' +

                        '<div class="space-y-3 pt-2 border-t text-sm">' +
                            (!chat ? '<button type="button" data-aba="agente" class="w-full text-left flex items-start gap-2"><span class="text-lg leading-none">🔒</span><span><b>🤖 Assistente de IA no catálogo <b class="selo-pro">PRO</b></b><span class="block text-xs text-gray-500">Responde seus clientes e monta pedidos dentro do catálogo. Toque para conhecer.</span></span></button>' : '<label class="flex items-start gap-2 cursor-pointer">' +
                                '<input id="ger-ia" type="checkbox" class="h-5 w-5 mt-0.5">' +
                                '<span><b>🤖 Adicionar Assistente de IA no catálogo</b>' +
                                '<span class="block text-xs ' + (temSb ? 'text-green-700' : 'text-amber-700') + '">' +
                                    (temSb ? 'Supabase configurado (Zero Trust via Edge Function).' : chat.aviso) +
                                '</span></span>' +
                            '</label>') +

                            '<label class="flex items-start gap-2 cursor-pointer">' +
                                '<input id="ger-tema" type="checkbox" class="h-5 w-5 mt-0.5">' +
                                '<span><b>🌙 Botão Claro / Escuro</b><span class="block text-xs text-gray-500">Permite ao cliente alternar entre modo claro e escuro no topo.</span></span>' +
                            '</label>' +

                            '<label class="flex items-start gap-2 cursor-pointer">' +
                                '<input id="ger-console" type="checkbox" class="h-5 w-5 mt-0.5">' +
                                '<span><b>🛠️ Botão Console Mobile</b><span class="block text-xs text-amber-700">Recomendado apenas para testes (exibe logs de erro na tela do celular).</span></span>' +
                            '</label>' +

                            '<div class="pt-2 border-t">' +
                                '<label class="flex items-center gap-2 cursor-pointer mb-2">' +
                                    '<input id="ger-mp" type="checkbox" class="h-5 w-5">' +
                                    '<b>💳 Método de pagamento Mercado Pago</b>' +
                                '</label>' +
                                '<input id="ger-mplink" type="url" placeholder="https://link.mercadopago.com.br/..." class="w-full border rounded p-2 text-sm">' +
                            '</div>' +
                        '</div>' +
                    '</div>' +

                    /* Cartão 2: Posição da foto + Prévia visual */
                    '<div class="bg-white rounded-lg shadow p-4">' +
                        '<h3 class="font-bold text-gray-800 mb-2">🖼️ Posição da foto do produto ou serviço</h3>' +
                        '<div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4 text-sm">' +
                            '<label class="flex items-center gap-2 border rounded p-2 cursor-pointer"><input type="radio" name="ger-foto-pos" value="esquerda"> ⬅️ Esquerda</label>' +
                            '<label class="flex items-center gap-2 border rounded p-2 cursor-pointer"><input type="radio" name="ger-foto-pos" value="direita"> ➡️ Direita</label>' +
                            '<label class="flex items-center gap-2 border rounded p-2 cursor-pointer"><input type="radio" name="ger-foto-pos" value="cima"> ⬆️ Em cima</label>' +
                            '<label class="flex items-center gap-2 border rounded p-2 cursor-pointer"><input type="radio" name="ger-foto-pos" value="fundo"> 🖼️ No fundo</label>' +
                        '</div>' +
                        '<p class="text-xs font-bold text-gray-500 uppercase mb-2">Prévia do card</p>' +
                        '<div id="ger-previa"></div>' +
                    '</div>' +

                    /* Barra de ações */
                    '<div class="flex flex-wrap gap-2">' +
                        '<button id="btn-ger-salvar" type="button" class="bg-adminDark text-white font-bold px-5 py-3 rounded shadow text-sm">💾 Salvar personalização</button>' +
                        '<button id="btn-ger-baixar" type="button" class="bg-green-600 text-white font-bold px-6 py-3 rounded shadow text-sm">🚀 Gerar e baixar catálogo</button>' +
                    '</div>' +
                '</div>';

            /* Preenche estado atual */
            if (gid("ger-ia")) gid("ger-ia").checked = !!c.catIncluirIA;
            gid("ger-tema").checked = !!c.temaToggle;
            gid("ger-console").checked = !!c.mostrarConsole;
            gid("ger-mp").checked = !!c.mpAtivo;
            gid("ger-mplink").value = c.mpLink || "";

            const radioAtual = document.querySelector('input[name="ger-foto-pos"][value="' + pos + '"]');
            if (radioAtual) radioAtual.checked = true;

            /* Eventos */
            document.querySelectorAll('input[name="ger-foto-pos"]').forEach(function (r) {
                r.onchange = atualizarPreviaCard;
            });
            gid("btn-ger-salvar").onclick = function () { salvarPreferencias(false); };
            gid("btn-ger-baixar").onclick = function () { gerarCatalogoPersonalizado(); };

            atualizarPreviaCard();
        }
    };
})();
