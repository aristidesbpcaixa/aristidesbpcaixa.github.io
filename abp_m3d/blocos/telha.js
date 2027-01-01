/* abp_m3d — blocos/telha.js: um bloco só. O que cada campo quer dizer está em motor/mod_02_cadastro.js */
ABP.cadastro.registrar({
    id: "abp:telha",
    nome: "Telha",
    descricao: "O telhado pontudo das torres.",
    aula: "Cada andar do telhado é um círculo menor que o de baixo. Vários círculos empilhados viram um cone.",
    pinta(x, y, sorte) {
        const fileira = Math.floor(y / 4);
        const fundo = y % 4 === 0 || (x + fileira * 2) % 4 === 0;
        const claro = fundo ? 62 : 98 + sorte * 18;
        return [claro * .94, claro * .78, claro * 1.42];
    }
});
