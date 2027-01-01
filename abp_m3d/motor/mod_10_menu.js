/* =====================================================================
   abp_m3d — motor/mod_10_menu.js
   O MENU E A TELINHA. Os botões estão escritos na página (HTML); aqui só se diz o que cada um faz.
   Três situações: "menu" (tela inicial ou pausa), "telinha" e "jogando".
   Uso: ABP.menu.preparar()   .abrir()   .esc()   .recado(texto)
   ===================================================================== */
ABP.menu = (function () {
    "use strict";

    const gid = id => document.getElementById(id);
    const menu = { titulo: true };
    let onde = "menu";
    let relogio = 0;

    function mostrar(nova) {
        onde = nova;
        gid("menu").hidden = nova !== "menu";
        gid("telinha").hidden = nova !== "telinha";
        document.body.classList.toggle("jogando", nova === "jogando");
        gid("menu").classList.toggle("titulo", menu.titulo);
        gid("mn-jogar").textContent = menu.titulo ? "Jogar" : "Continuar";
        gid("mn-fim").textContent = menu.titulo ? "Sair do jogo" : "Voltar à tela inicial";
        if (nova !== "jogando") {
            ABP.controles.soltar();
            if (document.pointerLockElement) {
                document.exitPointerLock();
            }
        }
    }

    menu.recado = function (texto) {
        const caixa = gid("msg");
        caixa.textContent = texto;
        caixa.classList.remove("foi");
        clearTimeout(relogio);
        relogio = setTimeout(() => caixa.classList.add("foi"), 4500);
    };

    menu.abrir = function () {
        mostrar("menu");
        if (!menu.titulo) {
            gid("mn-jogar").focus({ preventScroll: true });
        }
    };

    menu.esc = function () {
        if (onde !== "menu") {
            menu.abrir();
        }
    };

    menu.saiuDoVr = function () {
        menu.abrir();
    };

    /* o nome do lugar aparece embaixo do título e, no jogo, num aviso curto */
    menu.lugar = function (nome) {
        gid("mn-lugar").textContent = nome;
        if (onde === "jogando") {
            menu.recado(nome);
        }
    };

    menu.jogando = () => onde === "jogando";

    function jogar() {
        if (menu.titulo) {
            ABP.inicio.nascer();
        }
        menu.titulo = false;
        mostrar("jogando");
        document.activeElement.blur();
        const pagina = document.documentElement;
        if (matchMedia("(pointer: coarse)").matches && pagina.requestFullscreen && !document.fullscreenElement) {
            pagina.requestFullscreen({ navigationUI: "hide" }).catch(() => { /* sem tela cheia também joga */ });
        }
    }

    function sair() {
        if (!menu.titulo) {
            menu.titulo = true;
            menu.abrir();
            ABP.cenarios.ir("lobby");
            return;
        }
        /* volta para a lista de projetos */
        location.href = "../";
    }

    async function entrarNoVr() {
        if (!await ABP.vr.tem()) {
            menu.recado("Aqui não tem VR. Abra esta página no navegador do Meta Quest.");
            return;
        }
        try {
            if (menu.titulo) {
                ABP.inicio.nascer();
            }
            await ABP.vr.entrar();
            menu.titulo = false;
            mostrar("jogando");
        } catch (erro) {
            console.warn("vr:", erro);
            menu.recado("Não deu para entrar no VR. Tente de novo.");
        }
    }

    /* ---------------- a telinha ---------------- */
    function criar(tipo, classe, texto, pai) {
        const e = document.createElement(tipo);
        if (classe) {
            e.className = classe;
        }
        if (texto) {
            e.textContent = texto;
        }
        pai.append(e);
        return e;
    }

    /* desenha num quadrinho a mesma pintura que o bloco tem no jogo */
    function retrato(n, pai) {
        const lado = ABP.desenho.PONTOS;
        const c = criar("canvas", "", "", pai);
        c.width = c.height = lado;
        const pontos = ABP.desenho.pintura(n);
        const imagem = new ImageData(lado, lado);
        for (let y = 0; y < lado; y++) {
            /* na imagem o y cresce para baixo; no bloco, para cima */
            const linha = pontos.subarray((lado - 1 - y) * lado * 4, (lado - y) * lado * 4);
            imagem.data.set(linha, y * lado * 4);
        }
        c.getContext("2d").putImageData(imagem, 0, 0);
    }

    function paginaBlocos(pai) {
        criar("p", "", "O jogo inteiro é feito com estes blocos. Cada um tem 1 metro.", pai);
        ABP.cadastro.lista.forEach((ficha, n) => {
            if (!ficha) {
                return;
            }
            const carta = criar("article", "carta", "", pai);
            retrato(n, carta);
            const texto = criar("div", "", "", carta);
            criar("h3", "", ficha.nome, texto);
            criar("p", "", ficha.descricao, texto);
            criar("p", "aula", ficha.aula, texto);
            criar("code", "", ficha.id, texto);
        });
    }

    function regua(pai, nome, titulo, menor, maior, passo) {
        const caixa = criar("label", "opcao", "", pai);
        criar("span", "", titulo, caixa);
        const valor = criar("output", "", ABP.opcoes.ler(nome) + "%", caixa);
        const i = criar("input", "", "", caixa);
        Object.assign(i, { type: "range", min: menor, max: maior, step: passo });
        i.value = ABP.opcoes.ler(nome);
        i.addEventListener("input", () => {
            ABP.opcoes.mudar(nome, Number(i.value));
            valor.textContent = i.value + "%";
        });
    }

    function chave(pai, nome, titulo) {
        const caixa = criar("div", "opcao", "", pai);
        criar("span", "", titulo, caixa);
        const b = criar("button", "bl", "", caixa);
        b.type = "button";
        function ver() {
            b.textContent = ABP.opcoes.ler(nome) ? "Ligado" : "Desligado";
            b.setAttribute("aria-pressed", ABP.opcoes.ler(nome));
            b.setAttribute("aria-label", titulo + ": " + b.textContent);
        }
        b.addEventListener("click", () => {
            ABP.opcoes.mudar(nome, !ABP.opcoes.ler(nome));
            ver();
        });
        ver();
    }

    function paginaOpcoes(pai) {
        regua(pai, "sensibilidade", "Velocidade para olhar", 30, 250, 10);
        regua(pai, "nitidez", "Nitidez da imagem (menos = mais leve)", 40, 150, 10);
        chave(pai, "inverter", "Inverter olhar para cima e para baixo");
        chave(pai, "quadros", "Mostrar quadros por segundo");
    }

    function paginaComo(pai) {
        const partes = [
            ["Portais", "Ande para dentro da luz azul. A placa em cima diz para onde ela leva."],
            ["No celular", "Alavanca para andar. Arraste a tela para olhar. Os botões correm e pulam."],
            ["No PC", "W A S D ou setas para andar. Mouse para olhar. Espaço pula, Shift corre, Esc abre o menu."],
            ["No VR com controles", "Alavanca esquerda anda, direita gira. Mire no chão e aperte o gatilho para ir até lá."],
            ["No VR com as mãos", "Mire no chão e junte o polegar e o indicador para ir até lá."]
        ];
        for (const [titulo, texto] of partes) {
            criar("h3", "", titulo, pai);
            criar("p", "", texto, pai);
        }
    }

    const PAGINAS = { blocos: paginaBlocos, opcoes: paginaOpcoes, como: paginaComo };

    function pagina(nome) {
        const corpo = gid("telinha-corpo");
        corpo.textContent = "";
        PAGINAS[nome](corpo);
        corpo.scrollTop = 0;
        for (const b of document.querySelectorAll("#telinha nav button")) {
            b.setAttribute("aria-pressed", b.dataset.pagina === nome);
        }
    }

    menu.preparar = function () {
        gid("mn-jogar").addEventListener("click", jogar);
        gid("mn-sis").addEventListener("click", () => {
            pagina("blocos");
            mostrar("telinha");
        });
        gid("mn-fim").addEventListener("click", sair);
        gid("vr").addEventListener("click", entrarNoVr);
        gid("hud-menu").addEventListener("click", menu.abrir);
        gid("telinha-fechar").addEventListener("click", menu.abrir);
        for (const b of document.querySelectorAll("#telinha nav button")) {
            b.addEventListener("click", () => pagina(b.dataset.pagina));
        }
        menu.abrir();
    };

    return menu;
})();
