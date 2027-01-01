/* =====================================================================
   abp_m3d — motor/mod_01_contas.js
   AS CONTAS DO 3D. A tela é plana, mas o mundo tem três medidas:
     x = para os lados     y = para cima     z = para frente e para trás
   Uma "matriz" é uma tabela de 16 números que diz como mover, girar ou pôr na tela um ponto.
   Uso: ABP.contas.multiplicar(a, b)
   ===================================================================== */
window.ABP = window.ABP || {};

ABP.contas = (function () {
    "use strict";

    /* junta dois movimentos num só: primeiro o b, depois o a */
    function multiplicar(a, b) {
        const saida = new Float32Array(16);
        for (let coluna = 0; coluna < 4; coluna++) {
            for (let linha = 0; linha < 4; linha++) {
                let soma = 0;
                for (let i = 0; i < 4; i++) {
                    soma += a[i * 4 + linha] * b[coluna * 4 + i];
                }
                saida[coluna * 4 + linha] = soma;
            }
        }
        return saida;
    }

    /* faz o que está longe parecer menor. abertura = quanto o olho enxerga para cima e para baixo */
    function perspectiva(abertura, proporcao, perto, longe) {
        const f = 1 / Math.tan(abertura / 2);
        const saida = new Float32Array(16);
        saida[0] = f / proporcao;
        saida[5] = f;
        saida[10] = (longe + perto) / (perto - longe);
        saida[11] = -1;
        saida[14] = 2 * longe * perto / (perto - longe);
        return saida;
    }

    /* muda de lugar e de tamanho */
    function posicao(x, y, z, larg = 1, alt = 1, prof = 1) {
        return new Float32Array([larg, 0, 0, 0, 0, alt, 0, 0, 0, 0, prof, 0, x, y, z, 1]);
    }

    /* gira para os lados, como quem vira o pescoço */
    function giroY(angulo) {
        const c = Math.cos(angulo);
        const s = Math.sin(angulo);
        return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
    }

    /* gira para cima e para baixo, como quem olha o teto */
    function giroX(angulo) {
        const c = Math.cos(angulo);
        const s = Math.sin(angulo);
        return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
    }

    /* andar com a câmera para a direita é o mesmo que o mundo andar para a esquerda: por isso os sinais trocados */
    function camera(lugar, giro, inclina) {
        const vira = multiplicar(giroX(-inclina), giroY(-giro));
        return multiplicar(vira, posicao(-lugar[0], -lugar[1], -lugar[2]));
    }

    /* leva um ponto pelo movimento da matriz */
    function mover(m, [x, y, z]) {
        return [
            m[0] * x + m[4] * y + m[8] * z + m[12],
            m[1] * x + m[5] * y + m[9] * z + m[13],
            m[2] * x + m[6] * y + m[10] * z + m[14]
        ];
    }

    /* sorteio que sempre dá o mesmo resultado para o mesmo lugar: assim o castelo fica igual toda vez */
    function sorteio(a, b, c = 0) {
        const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
        return n - Math.floor(n);
    }

    function limitar(valor, menor, maior) {
        return Math.max(menor, Math.min(maior, valor));
    }

    return { multiplicar, perspectiva, posicao, giroY, giroX, camera, mover, sorteio, limitar };
})();
