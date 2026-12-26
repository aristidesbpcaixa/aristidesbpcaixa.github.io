/* =====================================================================
   salamagia — mod_24_celular.js
   Celular e tablet: alavanca na tela para andar (o outro dedo olha em volta) e o jogo instalado como aplicativo (PWA).
   A alavanca só aparece em tela de toque, fora do VR e com a telinha escondida; ela escreve em JM.direcional, que o mod_03_cena.js lê.
   PWA: manifest.webmanifest + sw.js (guarda os arquivos do jogo para abrir sem internet) + botão "Instalar o jogo" no menu ☰.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const gid = i => document.getElementById(i), { hypot, min } = Math;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: ALAVANCA DE ANDAR                      */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const RAIO = 46;   /* quanto o botão corre, em pixels */
    function alavanca() {
        const a = gid("alavanca"), b = a.firstElementChild; let id = null, x0 = 0, y0 = 0;
        const por = (x, y) => { b.style.transform = "translate(" + x + "px," + y + "px)"; JM.direcional.x = x / RAIO; JM.direcional.y = -y / RAIO; };
        const solta = e => { if (e && e.pointerId !== id) return; id = null; a.classList.remove("uso"); por(0, 0); };
        a.addEventListener("pointerdown", e => { if (id !== null) return; e.preventDefault(); id = e.pointerId; const r = a.getBoundingClientRect(); x0 = r.left + r.width / 2; y0 = r.top + r.height / 2; a.classList.add("uso"); try { a.setPointerCapture(id); } catch (x) { } mover(e); });
        const mover = e => { if (e.pointerId !== id) return; let x = e.clientX - x0, y = e.clientY - y0; const l = hypot(x, y); if (l > RAIO) { x *= RAIO / l; y *= RAIO / l; } if (l < 7) x = y = 0; por(x, y); };
        a.addEventListener("pointermove", mover); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) a.addEventListener(n, solta); addEventListener("blur", () => solta()); a.addEventListener("contextmenu", e => e.preventDefault());
        const toque = matchMedia("(any-pointer: coarse)"), ver = () => { const v = toque.matches && !JM.emVR && gid("tela").classList.contains("mini"); if (a.hidden === v) { a.hidden = !v; if (!v) solta(); } };
        new MutationObserver(ver).observe(gid("tela"), { attributes: true, attributeFilter: ["class"] }); toque.addEventListener("change", ver); ver();
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: INSTALAR COMO APLICATIVO               */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let convite = null; const instalado = () => matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true;
    const botao = () => { const b = gid("menu-instalar"); if (b) b.hidden = instalado(); };
    addEventListener("beforeinstallprompt", e => { e.preventDefault(); convite = e; botao(); }); addEventListener("appinstalled", () => { convite = null; botao(); mostrarAlerta("Jogo instalado. Procure o ícone do castelo na tela inicial."); });
    async function instalar() {
        if (convite) { const c = convite; convite = null; c.prompt(); await c.userChoice; return botao(); }
        const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
        await JM.tela.perguntar({ texto: ios ? "No iPhone ou iPad, abra o jogo no Safari, toque em Compartilhar (o quadrado com a seta) e escolha “Adicionar à Tela de Início”." : "O navegador ainda não liberou a instalação.\n\nAbra o menu ⋮ do Chrome e procure “Instalar app” ou “Adicionar à tela inicial”. Se não aparecer, o jogo já pode estar instalado.", ok: "Entendi" });
    }
    JM.registrar("celular", 92, async function () {
        alavanca(); botao(); gid("menu-instalar").onclick = () => { JM.tela.menu(false); instalar().catch(e => console.warn(e)); };
        if ("serviceWorker" in navigator && isSecureContext) navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(e => console.warn("sw:", e.message));
    });
})();
