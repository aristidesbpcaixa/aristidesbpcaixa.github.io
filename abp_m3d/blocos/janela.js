/* abp_m3d — blocos/janela.js: um bloco só. O que cada campo quer dizer está em motor/mod_02_cadastro.js */
ABP.cadastro.registrar({
    id: "abp:janela",
    nome: "Janela",
    descricao: "As janelas altas, com luz de vela.",
    aula: "Este bloco tem brilho: ele ignora a sombra e aparece aceso até no escuro.",
    brilho: .95,
    pinta(x, y, sorte) {
        const ferro = x < 2 || x > 13 || x === 7 || x === 8 || y === 7;
        if (ferro) {
            return [66, 58, 52];
        }
        return [238 - sorte * 14, 184 - sorte * 18, 92];
    }
});
