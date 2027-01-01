/* =====================================================================
   abp_m3d — cenarios/castelo.js
   O CASTELO VAZIO, com as medidas do castelo da Sala de Magia. Cada bloco tem 1 metro.
                        Sala de Magia          aqui, em blocos
     por fora            24 x 26 m              24 x 26
     por dentro          20 x 22 m              20 x 22
     altura do teto      5,7 m junto à parede   6 junto à parede (arredondado)
                         7,8 m no meio          8 no meio (arredondado)
     torres              2,75 m de raio         2,75 de raio
     passagem            2,4 m de largura       3 de largura, 4 no meio do arco (arredondado), sem porta
   O meio do castelo é o ponto 0. Leste é x para mais; sul é z para mais.
   ===================================================================== */
(function () {
    "use strict";

    /* metade da largura (x) e metade do comprimento (z) */
    const FORA = { x: 12, z: 13 };
    const DENTRO = { x: 10, z: 11 };
    const PAREDE = 8;
    const TORRE = { raio: 2.75, altura: 11, telhado: 16 };
    /* fileiras de pedra que atravessam as paredes e o teto, como as costelas do original */
    const COSTELAS = [-9, -6, -3, -1, 0, 2, 5, 8];
    const JANELAS = { norteSul: [-7, -3, 2, 6], lesteOeste: [-8, -5, 3, 7] };
    const PORTA = { de: -3, ate: -1 };
    /* a pessoa sai do portal, no fundo do salão, virada para a passagem */
    const CHEGADA = { lugar: [-7.5, 0, -1], giro: -Math.PI / 2 };

    /* o bloco vai de x até x + 1, então o meio dele é x + 0,5. Distância até o meio do castelo: */
    const longe = n => Math.abs(n + .5);

    /* a altura livre do salão numa coluna. É a conta de um arco: alto no meio, baixo nos lados */
    function alturaDoTeto(x) {
        const arco = Math.sqrt(1 - (longe(x) / DENTRO.x) ** 2);
        return Math.round(4.7 + 3.1 * arco);
    }

    /* passa por todos os blocos de uma caixa */
    function caixa(x0, x1, y0, y1, z0, z1, faz) {
        for (let y = y0; y <= y1; y++) {
            for (let z = z0; z <= z1; z++) {
                for (let x = x0; x <= x1; x++) {
                    faz(x, y, z);
                }
            }
        }
    }

    function chao() {
        const M = ABP.mundo;
        caixa(-M.MEIO, M.MEIO - 1, -1, -1, -M.MEIO, M.MEIO - 1, (x, y, z) => {
            const noCastelo = longe(x) < FORA.x && longe(z) < FORA.z;
            M.por(x, y, z, noCastelo ? "abp:laje" : "abp:grama");
        });
    }

    function paredesETeto() {
        const M = ABP.mundo;
        caixa(-FORA.x, FORA.x - 1, 0, PAREDE, -FORA.z, FORA.z - 1, (x, y, z) => {
            const naBorda = longe(x) > FORA.x - 1 || longe(z) > FORA.z - 1;
            const noSalao = longe(x) < DENTRO.x && longe(z) < DENTRO.z;
            const costela = COSTELAS.includes(z);
            if (noSalao) {
                const teto = alturaDoTeto(x);
                /* a última camada só existe em cima da parte mais alta do teto */
                if (y >= teto && (y < PAREDE || teto === PAREDE)) {
                    M.por(x, y, z, costela ? "abp:pedra" : "abp:abobada");
                }
            } else if (y < PAREDE && naBorda) {
                const faixa = y === 0 || y === PAREDE - 1;
                M.por(x, y, z, faixa ? "abp:pedra" : "abp:tijolo_claro");
            } else if (y < PAREDE) {
                M.por(x, y, z, costela ? "abp:pedra" : "abp:tijolo_escuro");
            }
        });
    }

    /* os dentes em cima do muro: um sim, um não */
    function ameias() {
        for (let x = -FORA.x; x < FORA.x; x += 2) {
            const a = x < 0 ? x : x + 1;
            ABP.mundo.por(a, PAREDE, -FORA.z, "abp:tijolo_claro");
            ABP.mundo.por(a, PAREDE, FORA.z - 1, "abp:tijolo_claro");
        }
        for (let z = -FORA.z; z < FORA.z; z += 2) {
            ABP.mundo.por(-FORA.x, PAREDE, z, "abp:tijolo_claro");
            ABP.mundo.por(FORA.x - 1, PAREDE, z, "abp:tijolo_claro");
        }
    }

    /* um andar redondo: entram os blocos que estão a menos de "raio" do meio da torre */
    function disco(cx, cz, y, raio, id) {
        const r = Math.ceil(raio);
        caixa(cx - r, cx + r - 1, y, y, cz - r, cz + r - 1, (x, yy, z) => {
            if (Math.hypot(x + .5 - cx, z + .5 - cz) <= raio) {
                ABP.mundo.por(x, yy, z, id);
            }
        });
    }

    function torre(cx, cz) {
        for (let y = 0; y < TORRE.altura; y++) {
            const faixa = y === 0 || y === TORRE.altura - 1;
            disco(cx, cz, y, faixa ? TORRE.raio + .35 : TORRE.raio, faixa ? "abp:pedra" : "abp:tijolo_claro");
        }
        /* o telhado: cada andar é um círculo menor */
        const andares = TORRE.telhado - TORRE.altura;
        for (let i = 0; i < andares; i++) {
            const raio = 3.6 - i * 2.9 / (andares - 1);
            disco(cx, cz, TORRE.altura + i, Math.max(raio, .75), "abp:telha");
        }
    }

    function janelas() {
        for (const y of [4, 5]) {
            for (const x of JANELAS.norteSul) {
                ABP.mundo.por(x, y, -FORA.z, "abp:janela");
                ABP.mundo.por(x, y, FORA.z - 1, "abp:janela");
            }
            for (const z of JANELAS.lesteOeste) {
                ABP.mundo.por(-FORA.x, y, z, "abp:janela");
                ABP.mundo.por(FORA.x - 1, y, z, "abp:janela");
            }
        }
    }

    /* abre o caminho no lado leste, com um arco de pedra em volta. Não tem porta */
    function passagem() {
        const meio = (PORTA.de + PORTA.ate) / 2;
        caixa(DENTRO.x, FORA.x - 1, 0, 4, PORTA.de - 1, PORTA.ate + 1, (x, y, z) => {
            const vao = z >= PORTA.de && z <= PORTA.ate && y < 3;
            const pontaDoArco = z === meio && y === 3;
            if (vao || pontaDoArco) {
                ABP.mundo.tirar(x, y, z);
            } else if (y < 4 || z >= PORTA.de && z <= PORTA.ate) {
                ABP.mundo.por(x, y, z, "abp:pedra");
            }
        });
    }

    function construir() {
        chao();
        paredesETeto();
        ameias();
        for (const x of [-FORA.x, FORA.x]) {
            for (const z of [-FORA.z, FORA.z]) {
                torre(x, z);
            }
        }
        janelas();
        passagem();
        /* o caminho de volta, dentro da parede do oeste */
        ABP.cenarios.portal({ lugar: [-DENTRO.x - 1, -2], lado: "leste", para: "lobby", texto: "Lobby" });
    }

    ABP.cenarios.registrar({
        id: "castelo",
        nome: "Castelo vazio",
        aberto: true,
        construir,
        chegadas: { inicio: CHEGADA }
    });
})();
