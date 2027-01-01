/* =====================================================================
   abp_m3d — jogo/mod_47_blocos.js
   A PONTE entre os blocos (pastas motor/, blocos/ e cenarios/) e o jogo que veio da Sala de Magia.
   1. Junta a pintura de todos os blocos numa imagem só.
   2. Constrói o castelo no mapa e entrega ao jogo duas malhas: o salão (dentro) e as paredes de fora.
   3. Mostra a página "Blocos" na telinha.
   As velas e o sol do jogo iluminam os blocos como qualquer outro objeto.
   Uso: JM.blocos.listar(elemento)
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl || !window.ABP) {
        return;
    }

    const PONTOS = 16;
    /* cada pintura ocupa um quadro de 32: ela no meio e a própria repetição em volta, para a cor do vizinho não vazar de longe */
    const QUADRO = 32;
    const FOLGA = (QUADRO - PONTOS) / 2;
    const COLUNAS = 4;
    /* quanto a cor da pintura clareia ou escurece dentro e fora */
    const DENTRO = .62;
    const FORA = .8;

    /* a pintura de um bloco, feita pela função pinta da ficha */
    function retrato(n) {
        const ficha = ABP.cadastro.ficha(n);
        const c = document.createElement("canvas");
        c.width = c.height = PONTOS;
        const g = c.getContext("2d");
        const imagem = g.createImageData(PONTOS, PONTOS);
        for (let y = 0; y < PONTOS; y++) {
            for (let x = 0; x < PONTOS; x++) {
                const cor = ficha.pinta(x, y, ABP.contas.sorteio(x, y, n));
                /* na imagem o y cresce para baixo; no bloco, para cima */
                const i = ((PONTOS - 1 - y) * PONTOS + x) * 4;
                for (let k = 0; k < 3; k++) {
                    imagem.data[i + k] = ABP.contas.limitar(Math.round(cor[k]), 0, 255);
                }
                imagem.data[i + 3] = 255;
            }
        }
        g.putImageData(imagem, 0, 0);
        return c;
    }

    /* todas as pinturas numa imagem só */
    function folha() {
        const c = document.createElement("canvas");
        c.width = c.height = QUADRO * COLUNAS;
        const g = c.getContext("2d");
        ABP.cadastro.lista.forEach((ficha, n) => {
            if (!ficha) {
                return;
            }
            const x = n % COLUNAS * QUADRO;
            const y = Math.floor(n / COLUNAS) * QUADRO;
            g.save();
            g.beginPath();
            g.rect(x, y, QUADRO, QUADRO);
            g.clip();
            const desenho = retrato(n);
            for (let i = 0; i < 3; i++) {
                for (let j = 0; j < 3; j++) {
                    g.drawImage(desenho, x + FOLGA + (i - 1) * PONTOS, y + FOLGA + (j - 1) * PONTOS);
                }
            }
            g.restore();
        });
        const pintura = JM.canvasTex(c);
        const gl = JM.gl;
        gl.bindTexture(gl.TEXTURE_2D, pintura.tex);
        /* de perto, pontinhos bem marcados */
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 3);
        return pintura;
    }

    /* o lugar de cada canto do bloco dentro da folha */
    function naFolha(n) {
        const total = QUADRO * COLUNAS;
        const x = n % COLUNAS * QUADRO + FOLGA;
        const y = Math.floor(n / COLUNAS) * QUADRO + FOLGA;
        return [[x, y + PONTOS], [x + PONTOS, y + PONTOS], [x + PONTOS, y], [x, y]].map(([a, b]) => [a / total, b / total]);
    }

    function malha(lados, forca) {
        return JM.mesh(b => {
            for (const { n, frente, cantos, claro } of lados) {
                const brilho = ABP.cadastro.ficha(n).brilho || 0;
                const lugar = naFolha(n);
                b.m = [.92, 0, JM.T.blocos, brilho * .3];
                const k = cantos.map((canto, i) => {
                    const c = claro[i] * forca;
                    b.c = [c, c, c];
                    return b.vx(canto, frente, lugar[i][0], lugar[i][1]);
                });
                /* corta o quadrado pela diagonal mais clara: a sombra da quina fica sem degrau */
                if (claro[0] + claro[2] >= claro[1] + claro[3]) {
                    b.tri(k[0], k[1], k[2]);
                    b.tri(k[0], k[2], k[3]);
                } else {
                    b.tri(k[1], k[2], k[3]);
                    b.tri(k[1], k[3], k[0]);
                }
            }
        });
    }

    function listar(pai) {
        pai.textContent = "";
        ABP.cadastro.lista.forEach((ficha, n) => {
            if (!ficha) {
                return;
            }
            const carta = document.createElement("article");
            carta.className = "bloco-carta";
            const texto = document.createElement("div");
            for (const [tipo, frase] of [["h3", ficha.nome], ["p", ficha.descricao], ["p", ficha.aula], ["code", ficha.id]]) {
                const e = document.createElement(tipo);
                e.textContent = frase;
                texto.append(e);
            }
            carta.append(retrato(n), texto);
            pai.append(carta);
        });
    }

    JM.blocos = { listar };

    JM.registrar("blocos", 21, () => {
        ABP.castelo.construir();
        const { x: larg, z: comp } = ABP.castelo.DENTRO;
        const noSalao = (x, y, z) => Math.abs(x + .5) < larg && Math.abs(z + .5) < comp && y < ABP.castelo.PAREDE;
        const tex = folha();
        JM.adicionar(malha(ABP.malha.lados(noSalao), DENTRO), null, { nome: "castelo", cen: "salao", tex });
        /* de fora, o que está no chão para baixo não aparece */
        const noCampo = (x, y, z) => !noSalao(x, y, z) && y >= 0;
        JM.adicionar(malha(ABP.malha.lados(noCampo), FORA), null, { nome: "castelo de fora", cen: "fora", tex });
    });
})();
