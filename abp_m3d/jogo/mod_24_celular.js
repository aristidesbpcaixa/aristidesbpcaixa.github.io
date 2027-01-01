/* =====================================================================
   salamagia — mod_24_celular.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Controles fora do VR: na tela de toque, alavanca ou setas para andar e os botões pular, agachar e correr; no computador, o teclado.
   Tamanho, lado, visibilidade e lugar dos botões vêm das opções (mod_26). "Mudar os botões de lugar" liga o modo de arrastar.
   Quem anda é o mod_03_cena.js, que lê JM.direcional; pular, agachar e correr ficam em JM.cam.
   Também cuida do jogo instalado como aplicativo (PWA): manifest.webmanifest + sw.js + botão "Instalar o jogo" no menu.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const gid = i => document.getElementById(i), { hypot, min, max, round, atan2, cos, sin, PI } = Math, O = JM.opcoes, cam = JM.cam;
    const BOTOES = { andar: "alavanca", pular: "bt-pular", agachar: "bt-agachar", correr: "bt-correr", usar: "bt-usar", mic: "hud-mic", atacar: "bt-atacar", defender: "bt-defender", trocar: "bt-trocar" };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: ANDAR, PULAR, AGACHAR E CORRER         */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const vibra = () => { if (O.vibrar && navigator.vibrate) try { navigator.vibrate(12); } catch (e) { } };
    let arrumando = false, solta = () => { };
    function andar() {
        const a = gid("alavanca"), b = a.querySelector("i"); let id = null, x0 = 0, y0 = 0, dir = -1;
        const por = (x, y) => { b.style.transform = "translate(" + x + "px," + y + "px)"; };
        solta = e => { if (e && e.pointerId !== id) return; id = null; dir = -1; a.classList.remove("uso"); a.dataset.dir = ""; por(0, 0); JM.direcional.x = JM.direcional.y = 0; };
        const mover = e => {
            if (e.pointerId !== id) return; const R = a.offsetWidth * .36; let x = e.clientX - x0, y = e.clientY - y0; const l = hypot(x, y);
            if (O.controle === "setas") { if (l < R * .3) { dir = -1; a.dataset.dir = ""; JM.direcional.x = JM.direcional.y = 0; return; } const d = (round(atan2(x, -y) / (PI / 4)) + 8) % 8; if (d !== dir) { dir = d; vibra(); a.dataset.dir = " " + ["c", "c d", "d", "b d", "b", "b e", "e", "c e"][d] + " "; } JM.direcional.x = sin(d * PI / 4); JM.direcional.y = cos(d * PI / 4); return; }
            if (l > R) { x *= R / l; y *= R / l; } if (l < 7) x = y = 0; por(x, y); JM.direcional.x = x / R; JM.direcional.y = -y / R;
        };
        a.addEventListener("pointerdown", e => { if (id !== null || arrumando) return; e.preventDefault(); id = e.pointerId; const r = a.getBoundingClientRect(); x0 = r.left + r.width / 2; y0 = r.top + r.height / 2; a.classList.add("uso"); try { a.setPointerCapture(id); } catch (x) { } mover(e); });
        a.addEventListener("pointermove", mover); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) a.addEventListener(n, solta); addEventListener("blur", () => solta());
    }
    const marca = () => { gid("bt-agachar").setAttribute("aria-pressed", cam.agachado); gid("bt-correr").setAttribute("aria-pressed", cam.correndo); };
    const FAZ = { pular: () => { if (cam.agachado) { cam.agachado = false; marca(); } cam.pular = true; }, agachar: () => { cam.agachado = !cam.agachado; if (cam.agachado) cam.correndo = false; marca(); }, correr: () => { cam.correndo = !cam.correndo; if (cam.correndo) cam.agachado = false; marca(); } };
    function botoes() {
        for (const k in FAZ) { const b = gid(BOTOES[k]); b.addEventListener("pointerdown", e => { if (arrumando) return; e.preventDefault(); vibra(); FAZ[k](); }); b.addEventListener("click", e => { if (!e.detail && !arrumando) FAZ[k](); }); }   /* click sem toque = teclado ou leitor de tela */
        gid("hud").addEventListener("contextmenu", e => e.preventDefault()); marca();
        addEventListener("keydown", e => {
            if (JM.emVR || e.ctrlKey || e.metaKey || e.altKey || !document.body.classList.contains("jogando") || e.target.matches("input,textarea,select")) return;
            if (document.body.classList.contains("bolando")) return; if (e.code === "Space") { e.preventDefault(); if (!e.repeat) FAZ.pular(); } else if (e.repeat) return; else if (e.key === "Shift") { cam.agachado = true; marca(); } else if (e.code === "KeyR") FAZ.correr(); else if (e.code === "KeyM") JM.painel.mic(); else if (e.code === "KeyE") JM.painel.usar(); else if (e.code === "KeyV") JM.opcao("visao", O.visao % 3 + 1);
        });
        addEventListener("keyup", e => { if (e.key === "Shift" && cam.agachado) { cam.agachado = false; marca(); } });
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: APARÊNCIA E LUGAR DOS BOTÕES           */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const modo = () => innerWidth > innerHeight ? "paisagem" : "retrato";
    function arrumar() {
        const h = gid("hud"); h.style.setProperty("--esc", O.tamanho / 100); h.style.setProperty("--opac", O.opac / 100); h.classList.toggle("canhoto", O.canhoto); gid("alavanca").classList.toggle("setas", O.controle === "setas"); const L = O.lugares[modo()] || {};
        for (const k in BOTOES) { const b = gid(BOTOES[k]), l = L[k]; if (!l) { b.removeAttribute("style"); continue; } b.style.cssText = "right:auto;bottom:auto;transform:none;left:0;top:0"; const w = b.offsetWidth, y = b.offsetHeight; b.style.left = max(4, min(innerWidth - w - 4, l[0] * innerWidth - w / 2)) + "px"; b.style.top = max(4, min(innerHeight - y - 4, l[1] * innerHeight - y / 2)) + "px"; }
    }
    /* alavanca e botões só existem na tela de toque, com o jogo na tela */
    function ver() { const v = document.body.classList.contains("jogando") && document.body.classList.contains("toque") || arrumando; const a = gid("alavanca"); if (a.hidden === v) { a.hidden = !v; for (const k of ["pular", "agachar", "correr"]) gid(BOTOES[k]).hidden = !v; if (!v) solta(); } if (v) arrumar(); }
    let antesDe = null;
    function personalizar(v, desfaz) {
        if (v) antesDe = JSON.stringify(O.lugares); else if (desfaz) JM.opcao("lugares", JSON.parse(antesDe)); arrumando = v; document.body.classList.toggle("arrumando", v); gid("arrumar").hidden = !v; if (JM.armas) JM.armas.mostrar(); if (v) { JM.menu.fechar(); document.body.classList.add("jogando"); } else JM.tela.sistema("opcoes"); ver(); arrumar();
    }
    function arrastar() {
        let g = null; const h = gid("hud");
        h.addEventListener("pointerdown", e => { if (!arrumando || g) return; const k = Object.keys(BOTOES).find(k => gid(BOTOES[k]).contains(e.target)); if (!k) return; e.preventDefault(); e.stopPropagation(); const r = gid(BOTOES[k]).getBoundingClientRect(); g = { k, id: e.pointerId, dx: r.left + r.width / 2 - e.clientX, dy: r.top + r.height / 2 - e.clientY }; try { h.setPointerCapture(g.id); } catch (x) { } }, true);
        h.addEventListener("pointermove", e => { if (!g || e.pointerId !== g.id) return; const c = v => max(0, min(1, v)), m = modo(), L = O.lugares; JM.opcao("lugares", Object.assign({}, L, { [m]: Object.assign({}, L[m], { [g.k]: [c((e.clientX + g.dx) / innerWidth), c((e.clientY + g.dy) / innerHeight)] }) })); });
        for (const n of ["pointerup", "pointercancel"]) h.addEventListener(n, e => { if (g && e.pointerId === g.id) g = null; });
        gid("arr-pronto").onclick = () => personalizar(false); gid("arr-desfaz").onclick = () => personalizar(false, true); gid("arr-padrao").onclick = () => JM.opcaoPadrao(["lugares"]);
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: INSTALAR COMO APLICATIVO               */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let convite = null; const instalado = () => matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches && !document.fullscreenElement || navigator.standalone === true;
    const botao = () => { const b = gid("menu-instalar"); if (b) b.hidden = instalado(); };
    addEventListener("beforeinstallprompt", e => { e.preventDefault(); convite = e; botao(); }); addEventListener("appinstalled", () => { convite = null; botao(); mostrarAlerta("Jogo instalado. Procure o ícone do castelo na tela inicial."); });
    async function instalar() {
        if (convite) { const c = convite; convite = null; c.prompt(); await c.userChoice; return botao(); }
        const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
        await JM.tela.perguntar({ texto: ios ? "No iPhone ou iPad, abra o jogo no Safari, toque em Compartilhar (o quadrado com a seta) e escolha “Adicionar à Tela de Início”." : "O navegador ainda não liberou a instalação.\n\nAbra o menu ⋮ do Chrome e procure “Instalar app” ou “Adicionar à tela inicial”. Se não aparecer, o jogo já pode estar instalado.", ok: "Entendi" });
    }
    JM.celular = { ver, arrumar, personalizar, get arrumando() { return arrumando; } };
    JM.registrar("celular", 92, async function () {
        andar(); botoes(); arrastar(); arrumar(); addEventListener("resize", arrumar); document.addEventListener("jogo:opcao", e => { if (["controle", "tamanho", "opac", "canhoto", "lugares"].includes(e.detail)) arrumar(); });
        botao(); gid("menu-instalar").onclick = () => instalar().catch(e => console.warn(e));
        if ("serviceWorker" in navigator && isSecureContext) navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(e => console.warn("sw:", e.message));
    });
})();
