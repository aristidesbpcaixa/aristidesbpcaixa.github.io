/* =====================================================================
   abp_m3d — cenarios/lobby.js
   O LOBBY: a sala pequena onde todo mundo começa. Cada portal leva a outro cenário.
     por dentro 10 x 10 m · altura 5 m · parede de 1 m
   Portal novo: some uma linha em portais(), dizendo o lugar, o lado, o destino e o texto da placa.
   ===================================================================== */
(function () {
    "use strict";

    /* do meio da sala até o lado de fora da parede */
    const METADE = 6;
    const TETO = 5;
    const LAMPADAS = [-3, 2];

    function sala() {
        for (let x = -METADE; x < METADE; x++) {
            for (let z = -METADE; z < METADE; z++) {
                const naParedeX = x === -METADE || x === METADE - 1;
                const naParedeZ = z === -METADE || z === METADE - 1;
                ABP.mundo.por(x, -1, z, "abp:laje");
                const lampada = LAMPADAS.includes(x) && LAMPADAS.includes(z);
                ABP.mundo.por(x, TETO, z, lampada ? "abp:lampada" : "abp:abobada");
                if (!naParedeX && !naParedeZ) {
                    continue;
                }
                for (let y = 0; y < TETO; y++) {
                    const rodape = y === 0;
                    ABP.mundo.por(x, y, z, rodape ? "abp:pedra" : "abp:tijolo_escuro");
                }
            }
        }
    }

    function portais() {
        ABP.cenarios.portal({ lugar: [-1, -METADE], lado: "sul", para: "castelo", texto: "Castelo" });
    }

    ABP.cenarios.registrar({
        id: "lobby",
        nome: "Lobby",
        aberto: false,
        construir() {
            sala();
            portais();
        },
        chegadas: {
            inicio: { lugar: [0, 0, 1.5], giro: 0 },
            /* quem volta do castelo sai do portal, de costas para ele */
            castelo: { lugar: [0, 0, -3], giro: Math.PI }
        }
    });
})();
