/* abp_m3d — blocos/abobada.js: um bloco só. O que cada campo quer dizer está em motor/mod_02_cadastro.js */
ABP.cadastro.registrar({
    id: "abp:abobada",
    nome: "Teto de pedra",
    descricao: "O teto.",
    aula: "Os riscos tortos saem de uma conta com o lado e a altura do pontinho. Sem eles, o teto pareceria de papel.",
    pinta(x, y, sorte) {
        const risco = (x + y * 3) % 11 === 0;
        const claro = risco ? 74 : 92 + sorte * 14;
        return [claro * 1.02, claro * .95, claro * .95];
    }
});
