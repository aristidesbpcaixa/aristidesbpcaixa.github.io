/* =====================================================================
   abp_m3d — motor/mod_03_mundo.js
   O MAPA. O mundo é uma grade: cada quadradinho tem 1 metro e guarda um número (o bloco que está ali, ou 0 = vazio).
   O chão fica na altura y = -1, para a pessoa pisar em y = 0.
   Uso: ABP.mundo.por(x, y, z, "abp:grama")   .tirar(x, y, z)   .ler(x, y, z)   .solido(x, y, z)   .barra(x, y, z)   .limpar()   .iluminar(aberto)   .luz(x, y, z)
   ===================================================================== */
ABP.mundo = (function () {
    "use strict";

    /* o mapa vai de -32 a 31 nos lados e de -1 a 18 na altura */
    const MEIO = 32;
    const LADO = MEIO * 2;
    const BAIXO = -1;
    const ALTO = 20;
    const CLARO = 15;

    const blocos = new Uint8Array(LADO * ALTO * LADO);
    const luzes = new Uint8Array(LADO * ALTO * LADO);

    function dentro(x, y, z) {
        return x >= -MEIO && x < MEIO && z >= -MEIO && z < MEIO && y >= BAIXO && y < BAIXO + ALTO;
    }

    /* três números viram um só: é o endereço do quadradinho na lista */
    function endereco(x, y, z) {
        return (x + MEIO) + (z + MEIO) * LADO + (y - BAIXO) * LADO * LADO;
    }

    function por(x, y, z, id) {
        if (dentro(x, y, z)) {
            blocos[endereco(x, y, z)] = ABP.cadastro.numero(id);
        }
    }

    function tirar(x, y, z) {
        if (dentro(x, y, z)) {
            blocos[endereco(x, y, z)] = 0;
        }
    }

    function ler(x, y, z) {
        return dentro(x, y, z) ? blocos[endereco(x, y, z)] : 0;
    }

    function solido(x, y, z) {
        return ler(x, y, z) !== 0;
    }

    /* o corpo bate aqui? Quase todo bloco barra a pessoa; o portal, não */
    function barra(x, y, z) {
        const n = ler(x, y, z);
        return n !== 0 && !ABP.cadastro.ficha(n).passa;
    }

    function limpar() {
        blocos.fill(0);
        luzes.fill(0);
    }

    /* fora do mapa é sempre dia */
    function luz(x, y, z) {
        return dentro(x, y, z) ? luzes[endereco(x, y, z)] : CLARO;
    }

    /* A LUZ
       1. Em lugar aberto, cai reto do céu até bater num bloco, com força 15.
       2. Os blocos que têm luz própria, como a lâmpada, também entram na conta.
       3. Tudo isso se espalha para os vizinhos vazios e perde 1 de força a cada metro.
       É por isso que o castelo fica claro perto da passagem e escuro no fundo. */
    function iluminar(aberto) {
        luzes.fill(0);
        const fila = [];
        for (let x = -MEIO; x < MEIO; x++) {
            for (let z = -MEIO; z < MEIO; z++) {
                for (let y = BAIXO + ALTO - 1; aberto && y >= BAIXO && !solido(x, y, z); y--) {
                    luzes[endereco(x, y, z)] = CLARO;
                    fila.push([x, y, z]);
                }
                for (let y = BAIXO; y < BAIXO + ALTO; y++) {
                    const n = ler(x, y, z);
                    if (n && ABP.cadastro.ficha(n).luz) {
                        luzes[endereco(x, y, z)] = ABP.cadastro.ficha(n).luz;
                        fila.push([x, y, z]);
                    }
                }
            }
        }
        const vizinhos = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
        for (let i = 0; i < fila.length; i++) {
            const [x, y, z] = fila[i];
            const forca = luzes[endereco(x, y, z)] - 1;
            if (forca < 1) {
                continue;
            }
            for (const [dx, dy, dz] of vizinhos) {
                const a = x + dx;
                const b = y + dy;
                const c = z + dz;
                if (dentro(a, b, c) && !solido(a, b, c) && luzes[endereco(a, b, c)] < forca) {
                    luzes[endereco(a, b, c)] = forca;
                    fila.push([a, b, c]);
                }
            }
        }
    }

    return { por, tirar, ler, solido, barra, limpar, luz, iluminar, MEIO, BAIXO, ALTO, CLARO };
})();
