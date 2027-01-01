/* abp_m3d — blocos/portal.js: um bloco só. O que cada campo quer dizer está em motor/mod_02_cadastro.js */
ABP.cadastro.registrar({
    id: "abp:portal",
    nome: "Portal",
    descricao: "Leva para outro cenário. Dá para atravessar.",
    aula: "É um bloco como os outros, com duas diferenças: o corpo passa por ele, e a pintura sobe sem parar.",
    brilho: 1,
    luz: 9,
    passa: true,
    mexe: true,
    pinta(x, y, sorte) {
        /* duas ondas que se cruzam. A conta se repete a cada 16 pontinhos, para a pintura emendar nela mesma */
        const volta = Math.PI * 2 / 16;
        const onda = Math.sin(y * volta + Math.sin(x * volta) * 2) + Math.sin(y * volta * 2 - x * volta);
        const forca = 120 + onda * 46 + sorte * 26;
        return [forca * .42, forca * 1.05, forca * 1.5];
    }
});
