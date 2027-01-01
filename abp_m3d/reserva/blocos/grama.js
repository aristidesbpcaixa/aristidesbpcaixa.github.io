/* abp_m3d — blocos/grama.js: um bloco só. O que cada campo quer dizer está em motor/mod_02_cadastro.js */
ABP.cadastro.registrar({
    id: "abp:grama",
    nome: "Grama",
    descricao: "O chão do lado de fora.",
    aula: "Verde não é uma cor só: a sorte clareia ou escurece cada pontinho, e o olho vê grama.",
    pinta(x, y, sorte) {
        const claro = 74 + sorte * 42;
        return [claro * .78, claro * 1.18, claro * .5];
    }
});
