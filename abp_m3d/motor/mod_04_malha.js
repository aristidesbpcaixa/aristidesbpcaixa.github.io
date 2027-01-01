/* =====================================================================
   abp_m3d — motor/mod_04_malha.js
   DO MAPA PARA O DESENHO. O celular só sabe desenhar triângulos. Este módulo passa pelo mapa e transforma cada
   lado de bloco que aparece em dois triângulos.
   O SEGREDO PARA NÃO PESAR: o lado que encosta em outro bloco ninguém vê, então não é desenhado.
   Cada canto leva 7 números: x, y, z, u, v (o lugar na pintura), qual pintura, e quanta luz.
   Em sala fechada, o lado que dá para o escuro total é o lado de fora: também ninguém vê, também não é desenhado.
   Uso: ABP.malha.montar(aberto) devolve { cantos, ordem }
   ===================================================================== */
ABP.malha = (function () {
    "use strict";

    /* os seis lados: para onde olha, as duas direções da pintura e o quanto o sol bate */
    const LADOS = [
        { frente: [1, 0, 0], u: [0, 0, 1], v: [0, 1, 0], sol: .9 },
        { frente: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0], sol: .72 },
        { frente: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], sol: .82 },
        { frente: [0, 0, -1], u: [1, 0, 0], v: [0, 1, 0], sol: .64 },
        { frente: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1], sol: 1 },
        { frente: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1], sol: .6 }
    ];
    const CANTOS = [[0, 0], [1, 0], [1, 1], [0, 1]];

    /* a ordem dos cantos diz qual é a frente do triângulo. Esta conta descobre se é preciso inverter */
    function invertido({ frente: f, u, v }) {
        const x = u[1] * v[2] - u[2] * v[1];
        const y = u[2] * v[0] - u[0] * v[2];
        const z = u[0] * v[1] - u[1] * v[0];
        return x * f[0] + y * f[1] + z * f[2] < 0;
    }
    for (const lado of LADOS) {
        lado.inverte = invertido(lado);
    }

    /* luz de um canto: a média dos quatro quadradinhos que se encontram nele. Quina cercada de blocos fica mais escura */
    function luzDoCanto(px, py, pz, { u, v }, i, j) {
        const M = ABP.mundo;
        const a = i ? 1 : -1;
        const b = j ? 1 : -1;
        let soma = 0;
        for (const [k, l] of [[0, 0], [a, 0], [0, b], [a, b]]) {
            const x = px + u[0] * k + v[0] * l;
            const y = py + u[1] * k + v[1] * l;
            const z = pz + u[2] * k + v[2] * l;
            /* dentro de sala fechada ainda sobra um pouco de luz: 6 de 15 */
            soma += M.solido(x, y, z) ? 0 : 6 + M.luz(x, y, z) * 9 / 15;
        }
        return soma / 4 / M.CLARO;
    }

    function montar(aberto) {
        const M = ABP.mundo;
        const cantos = [];
        const ordem = [];
        for (let y = M.BAIXO; y < M.BAIXO + M.ALTO; y++) {
            for (let z = -M.MEIO; z < M.MEIO; z++) {
                for (let x = -M.MEIO; x < M.MEIO; x++) {
                    const n = M.ler(x, y, z);
                    if (n) {
                        bloco(cantos, ordem, x, y, z, n, aberto);
                    }
                }
            }
        }
        if (aberto) {
            planicie(cantos, ordem);
        }
        return { cantos: new Float32Array(cantos), ordem: new Uint32Array(ordem) };
    }

    function bloco(cantos, ordem, x, y, z, n, aberto) {
        const M = ABP.mundo;
        const ficha = ABP.cadastro.ficha(n);
        const brilho = ficha.brilho || 0;
        /* recado para o pintor: luz acima de 10 quer dizer "esta pintura se mexe" */
        const mexe = ficha.mexe ? 10 : 0;
        /* cada bloco sai um pouquinho mais claro ou mais escuro, para a parede não ficar toda igual */
        const tom = .93 + .14 * ABP.contas.sorteio(x, y, z);
        for (const lado of LADOS) {
            const [fx, fy, fz] = lado.frente;
            const noChaoDoMapa = y + fy < M.BAIXO;
            const naBeirada = y === M.BAIXO && fy === 0 && (Math.abs(x + .5 + fx) > M.MEIO || Math.abs(z + .5 + fz) > M.MEIO);
            const ninguemVe = !aberto && M.luz(x + fx, y + fy, z + fz) === 0;
            if (noChaoDoMapa || naBeirada || ninguemVe || M.solido(x + fx, y + fy, z + fz)) {
                continue;
            }
            const primeiro = cantos.length / 7;
            const luz = [];
            for (const [i, j] of CANTOS) {
                const claro = luzDoCanto(x + fx, y + fy, z + fz, lado, i, j) * lado.sol * tom;
                luz.push(Math.max(claro, brilho));
                cantos.push(
                    x + Math.max(0, fx) + lado.u[0] * i + lado.v[0] * j,
                    y + Math.max(0, fy) + lado.u[1] * i + lado.v[1] * j,
                    z + Math.max(0, fz) + lado.u[2] * i + lado.v[2] * j,
                    i, j, n, luz[luz.length - 1] + mexe
                );
            }
            /* corta o quadrado pela diagonal mais clara: a sombra da quina fica sem degrau */
            const corte = luz[0] + luz[2] >= luz[1] + luz[3] ? [0, 1, 2, 0, 2, 3] : [1, 2, 3, 1, 3, 0];
            if (lado.inverte) {
                corte.reverse();
            }
            for (const c of corte) {
                ordem.push(primeiro + c);
            }
        }
    }

    /* fora do mapa: um quadrado enorme de grama, só para o olho ter horizonte */
    function planicie(cantos, ordem) {
        const primeiro = cantos.length / 7;
        const n = ABP.cadastro.numero("abp:grama");
        for (const [x, z] of [[-400, -400], [-400, 400], [400, 400], [400, -400]]) {
            cantos.push(x, -.03, z, x, z, n, 1);
        }
        ordem.push(primeiro, primeiro + 1, primeiro + 2, primeiro, primeiro + 2, primeiro + 3);
    }

    return { montar };
})();
