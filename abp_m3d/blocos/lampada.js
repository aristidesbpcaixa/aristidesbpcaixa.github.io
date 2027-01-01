/* abp_m3d — blocos/lampada.js: um bloco só. O que cada campo quer dizer está em motor/mod_02_cadastro.js */
ABP.cadastro.registrar({
    id: "abp:lampada",
    nome: "Lâmpada",
    descricao: "Ilumina a sala em volta.",
    aula: "A luz sai daqui com força 14 e perde 1 a cada metro. Por isso o canto longe fica mais escuro.",
    brilho: 1,
    luz: 14,
    pinta(x, y, sorte) {
        const aro = x < 2 || y < 2 || x > 13 || y > 13;
        if (aro) {
            return [92, 80, 66];
        }
        return [255, 236 - sorte * 14, 176 - sorte * 24];
    }
});
