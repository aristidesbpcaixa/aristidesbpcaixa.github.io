/* abp_m3d — blocos/tijolo_claro.js: um bloco só. O que cada campo quer dizer está em motor/mod_02_cadastro.js */
ABP.cadastro.registrar({
    id: "abp:tijolo_claro",
    nome: "Tijolo claro",
    descricao: "A parede de fora.",
    aula: "As fileiras são desencontradas: a conta soma meio tijolo de dois em dois. É o que dá cara de muro.",
    pinta(x, y, sorte) {
        const fileira = Math.floor(y / 4);
        const desvio = fileira % 2 ? 4 : 0;
        const massa = y % 4 === 0 || (x + desvio) % 8 === 0;
        const claro = massa ? 118 : 166 + sorte * 20;
        return [claro, claro * .94, claro * .84];
    }
});
