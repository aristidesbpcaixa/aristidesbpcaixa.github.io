/* abpvr — parques/cavalos.js: a pista de corrida e o cavalo de passeio. Aqui só há lugares, nada de código: mexer neste arquivo só muda este parque.
   Testar sozinho: ?parque=cavalos · jogos: { id: [x, z, giro] } · construcoes: [nome do arquivo em construcoes/, lista] · ruas: calçadas · chegada: [x, z, rumo] */
const L = Math.PI / 2;
export default {
    id: "cavalos", nome: "Cavalos", chegada: [0, -17, 0],
    jogos: { corrida: [0, -34, 0], cavalo: [11, 24.5, -L] },
    construcoes: [
        ["lampiao", [[-2.6, -14], [2.6, -14]]],
        ["bandeirinhas", [[-2.6, -14, 2.6, -14]]],
        ["banco", [[-3, -11, L], [3, -11, -L]]],
        ["canteiro", [[-7.6, -19.6, .8], [7.6, -19.2, .8]]]
    ],
    ruas: [{ pts: [[0, 0], [0, -21.4]], larg: 4 }, { pts: [[0, -21.4], [-23, -21.4]], larg: 2 }, { pts: [[0, -21.4], [23, -21.4]], larg: 2 }]
};
