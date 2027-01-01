/* abp_m3d — blocos/tijolo_escuro.js: um bloco só. O que cada campo quer dizer está em motor/mod_02_cadastro.js */
ABP.cadastro.registrar({
    id: "abp:tijolo_escuro",
    nome: "Tijolo escuro",
    descricao: "A parede de dentro.",
    aula: "É a mesma conta do tijolo claro, com outros números. Mudou o número, mudou o bloco.",
    pinta(x, y, sorte) {
        const fileira = Math.floor(y / 8);
        const desvio = fileira % 2 ? 8 : 0;
        const massa = y % 8 === 0 || (x + desvio) % 16 === 0;
        const claro = massa ? 62 : 104 + sorte * 18;
        return [claro * 1.06, claro * .94, claro * .86];
    }
});
