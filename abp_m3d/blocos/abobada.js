/* abp_m3d — blocos/abobada.js: um bloco só. O que cada campo quer dizer está em motor/mod_02_cadastro.js */
ABP.cadastro.registrar({
    id: "abp:abobada",
    nome: "Abóbada",
    descricao: "O teto curvo do salão.",
    aula: "Bloco não faz curva. O teto parece curvo porque sobe em degraus, de um em um metro.",
    pinta(x, y, sorte) {
        const risco = (x + y * 3) % 11 === 0;
        const claro = risco ? 74 : 92 + sorte * 14;
        return [claro * 1.02, claro * .95, claro * .95];
    }
});
