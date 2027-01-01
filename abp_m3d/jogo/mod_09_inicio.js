/* =====================================================================
   salamagia — mod_09_inicio.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Inicialização: roda todos os módulos registrados no JM, em ordem.
   Sempre o ÚLTIMO script carregado no index.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    JM.iniciar().then(function () { window.salaPronta = true; });
})();
