/* =====================================================================
   salamagia — mod_09_inicio.js
   Inicialização: roda todos os módulos registrados no JM, em ordem.
   Sempre o ÚLTIMO script carregado no index.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    JM.iniciar().then(function () { window.salaPronta = true; });
})();
