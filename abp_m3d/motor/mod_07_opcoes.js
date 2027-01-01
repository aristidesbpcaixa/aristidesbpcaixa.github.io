/* =====================================================================
   abp_m3d — motor/mod_07_opcoes.js
   AS ESCOLHAS DA PESSOA, guardadas neste aparelho.
   Uso: ABP.opcoes.ler("sensibilidade")   .mudar("sensibilidade", 120)
   ===================================================================== */
ABP.opcoes = (function () {
    "use strict";

    const CHAVE = "abp_m3d_opcoes";
    const PADRAO = { sensibilidade: 100, nitidez: 100, inverter: false, quadros: false };
    let agora = { ...PADRAO };
    try {
        agora = { ...PADRAO, ...JSON.parse(localStorage.getItem(CHAVE)) };
    } catch (erro) {
        /* primeira vez, ou o navegador não deixa guardar: vale o padrão */
    }

    function ler(nome) {
        return agora[nome];
    }

    function mudar(nome, valor) {
        agora[nome] = valor;
        try {
            localStorage.setItem(CHAVE, JSON.stringify(agora));
        } catch (erro) {
            /* vale até fechar a página */
        }
    }

    return { ler, mudar };
})();
