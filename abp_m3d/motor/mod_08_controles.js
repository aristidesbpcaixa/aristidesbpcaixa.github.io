/* =====================================================================
   abp_m3d — motor/mod_08_controles.js
   DEDO, MOUSE E TECLADO. Só anota o que a pessoa quer fazer; quem mexe o corpo é o mod_06_jogador.js.
     Celular: alavanca para andar, arrastar a tela para olhar, botões de correr e pular.
     PC: W A S D ou setas, mouse para olhar, Espaço pula, Shift corre, Esc abre o menu.
   Uso: ABP.controles.preparar(tela)   .quadro(tempo)
   ===================================================================== */
ABP.controles = (function () {
    "use strict";

    const gid = id => document.getElementById(id);
    const teclas = new Set();
    let lado = 0;
    let frente = 0;
    let correr = false;

    const jogando = () => document.body.classList.contains("jogando");

    function olhar(dx, dy) {
        const k = .0045 * ABP.opcoes.ler("sensibilidade") / 100;
        ABP.jogador.olhar(dx * k, dy * k * (ABP.opcoes.ler("inverter") ? -1 : 1));
    }

    function alavanca() {
        const base = gid("alavanca");
        const pino = base.querySelector("i");
        let dedo = null;
        function mexe(e) {
            const r = base.getBoundingClientRect();
            const raio = r.width / 2;
            let x = (e.clientX - r.left - raio) / raio;
            let y = (e.clientY - r.top - raio) / raio;
            const longe = Math.max(1, Math.hypot(x, y));
            x /= longe;
            y /= longe;
            lado = x;
            frente = -y;
            pino.style.transform = `translate(${x * raio * .6}px, ${y * raio * .6}px)`;
        }
        function solta(e) {
            if (e.pointerId !== dedo) {
                return;
            }
            dedo = null;
            lado = frente = 0;
            pino.style.transform = "";
            base.classList.remove("uso");
        }
        base.addEventListener("pointerdown", e => {
            dedo = e.pointerId;
            base.setPointerCapture(dedo);
            base.classList.add("uso");
            mexe(e);
        });
        base.addEventListener("pointermove", e => {
            if (e.pointerId === dedo) {
                mexe(e);
            }
        });
        base.addEventListener("pointerup", solta);
        base.addEventListener("pointercancel", solta);
    }

    function arrastar(tela) {
        let dedo = null;
        let x = 0;
        let y = 0;
        tela.addEventListener("pointerdown", e => {
            if (!jogando()) {
                return;
            }
            if (e.pointerType === "mouse" && tela.requestPointerLock) {
                const pedido = tela.requestPointerLock();
                if (pedido && pedido.catch) {
                    pedido.catch(() => { /* sem prender o mouse, arrastar também olha */ });
                }
            }
            if (dedo === null) {
                dedo = e.pointerId;
                x = e.clientX;
                y = e.clientY;
                tela.setPointerCapture(dedo);
            }
        });
        tela.addEventListener("pointermove", e => {
            if (document.pointerLockElement === tela) {
                olhar(e.movementX * .55, e.movementY * .55);
            } else if (e.pointerId === dedo) {
                olhar(e.clientX - x, e.clientY - y);
                x = e.clientX;
                y = e.clientY;
            }
        });
        for (const fim of ["pointerup", "pointercancel"]) {
            tela.addEventListener(fim, e => {
                if (e.pointerId === dedo) {
                    dedo = null;
                }
            });
        }
        /* soltar o mouse com Esc abre o menu */
        document.addEventListener("pointerlockchange", () => {
            if (!document.pointerLockElement && jogando()) {
                ABP.menu.abrir();
            }
        });
    }

    function teclado() {
        addEventListener("keydown", e => {
            if (e.code === "Escape" && !e.repeat) {
                ABP.menu.esc();
            }
            if (!jogando()) {
                return;
            }
            teclas.add(e.code);
            if (e.code === "Space") {
                e.preventDefault();
                ABP.jogador.pular();
            }
        });
        addEventListener("keyup", e => teclas.delete(e.code));
        addEventListener("blur", soltar);
    }

    /* ninguém continua andando sozinho quando o menu abre */
    function soltar() {
        teclas.clear();
    }

    function preparar(tela) {
        alavanca();
        arrastar(tela);
        teclado();
        gid("bt-pular").addEventListener("pointerdown", () => ABP.jogador.pular());
        gid("bt-correr").addEventListener("click", e => {
            correr = !correr;
            e.currentTarget.setAttribute("aria-pressed", correr);
        });
    }

    function quadro(tempo) {
        const tecla = (...nomes) => nomes.some(n => teclas.has(n)) ? 1 : 0;
        const x = lado + tecla("KeyD", "ArrowRight") - tecla("KeyA", "ArrowLeft");
        const z = frente + tecla("KeyW", "ArrowUp") - tecla("KeyS", "ArrowDown");
        ABP.jogador.correndo = correr || !!tecla("ShiftLeft", "ShiftRight");
        ABP.jogador.andar(x, z, tempo);
    }

    return { preparar, quadro, soltar };
})();
