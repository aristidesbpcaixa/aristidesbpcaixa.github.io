/* =====================================================================
   abp_m3d — motor/mod_01_contas.js
   AS CONTAS QUE OS BLOCOS USAM.
   Uso: ABP.contas.sorteio(x, y, z)   .limitar(valor, menor, maior)
   ===================================================================== */
window.ABP = window.ABP || {};

ABP.contas = (function () {
    "use strict";

    /* sorteio que sempre dá o mesmo resultado para o mesmo lugar: assim o castelo fica igual toda vez */
    function sorteio(a, b, c = 0) {
        const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
        return n - Math.floor(n);
    }

    function limitar(valor, menor, maior) {
        return Math.max(menor, Math.min(maior, valor));
    }

    return { sorteio, limitar };
})();
