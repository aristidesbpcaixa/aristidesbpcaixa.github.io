/* abp_m3d — blocos/laje.js: um bloco só. O que cada campo quer dizer está em motor/mod_02_cadastro.js */
ABP.cadastro.registrar({
    id: "abp:laje",
    nome: "Laje",
    descricao: "O piso do castelo.",
    aula: "A linha escura na beirada separa uma laje da outra. Sem ela, o chão viraria uma mancha só.",
    pinta(x, y, sorte) {
        const beirada = x === 0 || y === 0;
        const claro = beirada ? 74 : 122 + sorte * 16;
        return [claro * 1.02, claro * .97, claro * .92];
    }
});
