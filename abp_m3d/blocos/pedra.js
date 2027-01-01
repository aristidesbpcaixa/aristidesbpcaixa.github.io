/* abp_m3d — blocos/pedra.js: um bloco só. O que cada campo quer dizer está em motor/mod_02_cadastro.js */
ABP.cadastro.registrar({
    id: "abp:pedra",
    nome: "Pedra",
    descricao: "Base, cantos e arcos do castelo.",
    aula: "Um bloco liso com a borda marcada. Em volta da passagem, avisa ao olho: aqui dá para entrar.",
    pinta(x, y, sorte) {
        const borda = x === 0 || y === 0 || x === 15 || y === 15;
        const claro = borda ? 104 : 134 + sorte * 14;
        return [claro, claro * .95, claro * .88];
    }
});
