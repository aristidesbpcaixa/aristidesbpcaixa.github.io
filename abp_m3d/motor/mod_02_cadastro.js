/* =====================================================================
   abp_m3d — motor/mod_02_cadastro.js
   O CADASTRO DOS BLOCOS. Nada existe no jogo antes de ser cadastrado aqui, com um nome único.
   O mapa não guarda o bloco inteiro: guarda só o NÚMERO dele. O molde fica aqui, uma vez só.
   Um bloco é uma ficha:
     id         nome único, com o autor na frente: "abp:grama"
     nome       como aparece na tela
     descricao  o que é
     aula       o que dá para aprender com ele
     brilho     0 = não brilha · 1 = brilha no escuro (opcional)
     luz        de 1 a 15: clareia o que está em volta, e perde 1 a cada metro (opcional)
     passa      true = o corpo atravessa (opcional)
     mexe       true = a pintura fica subindo (opcional)
     pinta      pinta(x, y, sorte) devolve a cor [vermelho, verde, azul] de cada um dos 16 x 16 pontinhos.
                x = 0 à esquerda, y = 0 embaixo, sorte = número de 0 a 1 para variar a cor
   Uso: ABP.cadastro.registrar(ficha)   .numero("abp:grama")   .ficha(1)   .lista
   ===================================================================== */
ABP.cadastro = (function () {
    "use strict";

    /* a posição 0 é o vazio (ar) */
    const lista = [null];
    const numeros = {};

    function registrar(ficha) {
        if (!/^[a-z0-9]+:[a-z0-9_]+$/.test(ficha.id)) {
            throw new Error("O id do bloco tem de ser assim: autor:nome. Veio: " + ficha.id);
        }
        if (numeros[ficha.id]) {
            throw new Error("Já existe um bloco chamado " + ficha.id);
        }
        numeros[ficha.id] = lista.length;
        lista.push(ficha);
    }

    function numero(id) {
        if (!numeros[id]) {
            throw new Error("O bloco " + id + " não foi cadastrado.");
        }
        return numeros[id];
    }

    function ficha(n) {
        return lista[n];
    }

    return { registrar, numero, ficha, lista };
})();
