/* =====================================================================
   abp_m3d — motor/mod_03_mundo.js
   O MAPA. O mundo é uma grade: cada quadradinho tem 1 metro e guarda um número (o bloco que está ali, ou 0 = vazio).
   O chão fica na altura y = -1, para a pessoa pisar em y = 0.
   Uso: ABP.mundo.por(x, y, z, "abp:grama")   .tirar(x, y, z)   .ler(x, y, z)   .solido(x, y, z)   .barra(x, y, z)   .limpar()
   ===================================================================== */
ABP.mundo = (function () {
    "use strict";

    /* o mapa vai de -32 a 31 nos lados e de -1 a 18 na altura */
    const MEIO = 32;
    const LADO = MEIO * 2;
    const BAIXO = -1;
    const ALTO = 20;

    const blocos = new Uint8Array(LADO * ALTO * LADO);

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
    }

    return { por, tirar, ler, solido, barra, limpar, MEIO, BAIXO, ALTO };
})();
