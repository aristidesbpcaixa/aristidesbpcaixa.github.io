/* =====================================================================
   abp_m3d — motor/mod_04_malha.js
   DO MAPA PARA O DESENHO. O celular só sabe desenhar triângulos. Este módulo passa pelo mapa e separa cada lado de bloco
   que aparece; quem desenha é o jogo/mod_47_blocos.js.
   O SEGREDO PARA NÃO PESAR: o lado que encosta em outro bloco ninguém vê, então não é desenhado.
   Uso: ABP.malha.lados(quer) devolve uma lista de { n: número do bloco, frente: [x, y, z], cantos: [4 pontos], claro: [4 números] }
        quer(x, y, z) = o quadradinho vazio na frente do lado interessa? Serve para separar dentro e fora do castelo.
   ===================================================================== */
ABP.malha = (function () {
    "use strict";

    /* os seis lados: para onde olha e as duas direções da pintura */
    const LADOS = [
        { frente: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
        { frente: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
        { frente: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
        { frente: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
        { frente: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
        { frente: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] }
    ];
    const CANTOS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

    /* quina cercada de blocos fica mais escura: conta quantos dos quatro quadradinhos que se encontram nela estão vazios */
    function claroDoCanto(x, y, z, { u, v }, i, j) {
        let vazios = 0;
        for (const [a, b] of [[0, 0], [i, 0], [0, j], [i, j]]) {
            const cheio = ABP.mundo.solido(x + u[0] * a + v[0] * b, y + u[1] * a + v[1] * b, z + u[2] * a + v[2] * b);
            vazios += cheio ? 0 : 1;
        }
        return .4 + .6 * vazios / 4;
    }

    function lados(quer) {
        const M = ABP.mundo;
        const lista = [];
        for (let y = M.BAIXO; y < M.BAIXO + M.ALTO; y++) {
            for (let z = -M.MEIO; z < M.MEIO; z++) {
                for (let x = -M.MEIO; x < M.MEIO; x++) {
                    const n = M.ler(x, y, z);
                    if (n) {
                        doBloco(lista, x, y, z, n, quer);
                    }
                }
            }
        }
        return lista;
    }

    function doBloco(lista, x, y, z, n, quer) {
        /* cada bloco sai um pouquinho mais claro ou mais escuro, para a parede não ficar toda igual */
        const tom = .9 + .2 * ABP.contas.sorteio(x, y, z);
        for (const lado of LADOS) {
            const { frente, u, v } = lado;
            const a = x + frente[0];
            const b = y + frente[1];
            const c = z + frente[2];
            if (ABP.mundo.solido(a, b, c) || !quer(a, b, c)) {
                continue;
            }
            /* do meio do bloco, meio metro para a frente e meio metro para cada direção da pintura */
            const ponto = (i, j) => [0, 1, 2].map(k => [x, y, z][k] + .5 + (frente[k] + u[k] * i + v[k] * j) / 2);
            lista.push({
                n,
                frente,
                cantos: CANTOS.map(([i, j]) => ponto(i, j)),
                claro: CANTOS.map(([i, j]) => claroDoCanto(a, b, c, lado, i, j) * tom)
            });
        }
    }

    return { lados };
})();
