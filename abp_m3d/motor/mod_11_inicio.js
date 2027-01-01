/* =====================================================================
   abp_m3d — motor/mod_11_inicio.js
   LIGA TUDO, nesta ordem: pinta os blocos, constrói o castelo, espalha a luz, monta o desenho e começa a repetir.
   Um jogo é uma repetição: ler os controles, mexer, desenhar. Umas 60 vezes por segundo.
   ===================================================================== */
ABP.inicio = (function () {
    "use strict";

    const gid = id => document.getElementById(id);
    const inicio = { gl: null };
    const ABERTURA = 1.13;
    let tela;
    let antes = 0;
    let media = 60;
    let volta = .62;

    inicio.nascer = function () {
        const { lugar, giro } = ABP.castelo.NASCER;
        ABP.jogador.ir(lugar, giro);
        ABP.jogador.inclina = 0;
    };

    /* na tela inicial a câmera dá uma volta bem devagar por fora do castelo */
    function passeio(tempo) {
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
            volta += tempo * .03;
        }
        const longe = innerWidth < innerHeight ? 58 : 40;
        return { lugar: [Math.cos(volta) * longe, 13, Math.sin(volta) * longe], giro: Math.PI / 2 - volta, inclina: -.17 };
    }

    function tamanho() {
        const pontos = Math.min(devicePixelRatio || 1, 1.75) * ABP.opcoes.ler("nitidez") / 100;
        const w = Math.round(tela.clientWidth * pontos);
        const h = Math.round(tela.clientHeight * pontos);
        if (tela.width !== w || tela.height !== h) {
            tela.width = w;
            tela.height = h;
        }
        return [w, h];
    }

    function quadro(agora) {
        requestAnimationFrame(quadro);
        const tempo = Math.min(.05, (agora - antes) / 1000);
        media += (1000 / Math.max(1, agora - antes) - media) * .05;
        antes = agora;
        if (ABP.vr.sessao) {
            return;
        }
        const C = ABP.contas;
        const J = ABP.jogador;
        const gl = inicio.gl;
        if (ABP.menu.jogando()) {
            ABP.controles.quadro(tempo);
        }
        const [w, h] = tamanho();
        const olho = ABP.menu.titulo ? passeio(tempo) : { lugar: J.olho(), giro: J.giro, inclina: J.inclina };
        /* com o celular em pé, abre mais o olho para não parecer um canudo */
        const abertura = w < h ? ABERTURA * 1.2 : ABERTURA;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, w, h);
        ABP.desenho.limpar();
        ABP.desenho.cena(C.perspectiva(abertura, w / h, .05, 600), C.camera(olho.lugar, olho.giro, olho.inclina), olho.lugar);
        gid("fps").textContent = ABP.opcoes.ler("quadros") ? Math.round(media) + " quadros por segundo" : "";
    }

    function ligar() {
        tela = gid("tela");
        inicio.gl = ABP.desenho.preparar(tela);
        ABP.castelo.construir();
        ABP.mundo.iluminar();
        ABP.desenho.mandarMundo();
        inicio.nascer();
        ABP.controles.preparar(tela);
        ABP.menu.preparar();
        gid("carga").hidden = true;
        requestAnimationFrame(agora => {
            antes = agora;
            quadro(agora);
        });
    }

    addEventListener("DOMContentLoaded", () => {
        try {
            ligar();
        } catch (erro) {
            console.error(erro);
            gid("carga").textContent = "Não abriu: " + erro.message;
        }
    });

    return inicio;
})();
