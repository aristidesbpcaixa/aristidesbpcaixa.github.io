/* abpvr — parques/entrada.js: a entrada, com o pórtico. Aqui só há lugares, nada de código: mexer neste arquivo só muda este parque.
   Testar sozinho: ?parque=entrada · jogos: { id: [x, z, giro] } · construcoes: [nome do arquivo em construcoes/, lista] · ruas: calçadas · chegada: [x, z, rumo] */
const L = Math.PI / 2;
export default {
    id: "entrada", nome: "Entrada", chegada: [0, 27, 0],
    jogos: {  },
    construcoes: [
        ["portico", [[19.5, "PARQUE DE DIVERSÕES", "VOLTE SEMPRE"]]],
        ["cerca", [[-8.1, -3.9, 19.5], [3.9, 8.1, 19.5]]],
        ["lampiao", [[-2.6, 14.5], [2.6, 14.5], [-2.6, 24], [2.6, 24]]],
        ["bandeirinhas", [[-2.6, 14.5, 2.6, 14.5], [-2.6, 24, 2.6, 24]]],
        ["banco", [[-2.9, 17, L], [2.9, 17, -L]]],
        ["canteiro", [[-5.2, 12.2, 1], [5.2, 12.2, 1], [-6.6, 24.8, .9], [6.4, 20.8, .8]]]
    ],
    ruas: [{ pts: [[0, 0], [0, 32]], larg: 4 }]
};
