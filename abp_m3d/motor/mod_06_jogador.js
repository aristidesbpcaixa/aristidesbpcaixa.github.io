/* =====================================================================
   abp_m3d — motor/mod_06_jogador.js
   O CORPO DA PESSOA. Para o jogo, ela é uma caixa de 0,6 m de largura e 1,75 m de altura.
   A cada quadro: soma a gravidade, tenta mexer num sentido de cada vez e, se a caixa entrar num bloco, volta.
   Uso: ABP.jogador.lugar = [x, y, z] dos pés   .giro   .inclina   .andar(lado, frente, tempo)   .pular()   .olho()
   ===================================================================== */
ABP.jogador = (function () {
    "use strict";

    const LARGO = .3;
    const ALTURA = 1.75;
    const OLHOS = 1.6;
    const GRAVIDADE = 22;
    const PULO = 7.4;
    const PASSO = 4;
    const CORRIDA = 7;

    const eu = { lugar: [0, 0, 0], giro: 0, inclina: 0, queda: 0, noChao: true, correndo: false };

    function bate([x, y, z]) {
        for (let a = Math.floor(x - LARGO); a <= Math.floor(x + LARGO); a++) {
            for (let b = Math.floor(y); b <= Math.floor(y + ALTURA); b++) {
                for (let c = Math.floor(z - LARGO); c <= Math.floor(z + LARGO); c++) {
                    if (ABP.mundo.barra(a, b, c)) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    /* tenta mexer só num sentido (0 = x, 1 = y, 2 = z). Devolve falso se bateu */
    function mexer(sentido, quanto) {
        const novo = eu.lugar.slice();
        novo[sentido] += quanto;
        const beira = ABP.mundo.MEIO - 1;
        if (sentido !== 1) {
            novo[sentido] = ABP.contas.limitar(novo[sentido], -beira, beira);
        }
        if (bate(novo)) {
            return false;
        }
        eu.lugar = novo;
        return true;
    }

    /* lado e frente vão de -1 a 1; rumo = para onde a pessoa está virada */
    eu.andar = function (lado, frente, tempo, rumo = eu.giro) {
        const forca = Math.max(1, Math.hypot(lado, frente));
        const metros = (eu.correndo ? CORRIDA : PASSO) * tempo / forca;
        mexer(0, (lado * Math.cos(rumo) - frente * Math.sin(rumo)) * metros);
        mexer(2, (-lado * Math.sin(rumo) - frente * Math.cos(rumo)) * metros);

        eu.queda -= GRAVIDADE * tempo;
        if (!mexer(1, eu.queda * tempo)) {
            eu.noChao = eu.queda < 0;
            if (eu.noChao) {
                /* encosta os pés bem em cima do bloco */
                eu.lugar[1] = Math.round(eu.lugar[1]);
            }
            eu.queda = 0;
        } else {
            eu.noChao = false;
        }
    };

    /* no VR, a pessoa anda de verdade pelo quarto: o corpo do jogo vai junto */
    eu.empurrar = function (dx, dz) {
        /* em pedaços pequenos: um salto grande de uma vez passaria por cima da parede */
        const vezes = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / .2);
        for (let i = 0; i < vezes; i++) {
            mexer(0, dx / vezes);
            mexer(2, dz / vezes);
        }
    };

    eu.pular = function () {
        if (eu.noChao) {
            eu.queda = PULO;
            eu.noChao = false;
        }
    };

    eu.olhar = function (dx, dy) {
        eu.giro -= dx;
        eu.inclina = ABP.contas.limitar(eu.inclina - dy, -1.5, 1.5);
    };

    eu.olho = function () {
        return [eu.lugar[0], eu.lugar[1] + OLHOS, eu.lugar[2]];
    };

    /* cabe uma pessoa em pé aqui? */
    eu.cabe = function (lugar) {
        return !bate(lugar);
    };

    eu.ir = function (lugar, giro = eu.giro) {
        eu.lugar = lugar.slice();
        eu.giro = giro;
        eu.queda = 0;
    };

    return eu;
})();
