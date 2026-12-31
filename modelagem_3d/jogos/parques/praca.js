/* abpvr — parques/praca.js: a praça do meio, com o baú e a cabine. Aqui só há lugares, nada de código: mexer neste arquivo só muda este parque.
   Testar sozinho: ?parque=praca · jogos: { id: [x, z, giro] } · construcoes: [nome do arquivo em construcoes/, lista] · ruas: calçadas · chegada: [x, z, rumo] */
const L = Math.PI / 2;
export default {
    id: "praca", nome: "Praça", chegada: [0, 7, 0],
    jogos: {  },
    construcoes: [
        ["lampiao", [[3.75, 9.054], [9.054, 3.75], [9.054, -3.75], [3.75, -9.054], [-3.75, -9.054], [-9.054, -3.75], [-9.054, 3.75], [-3.75, 9.054]]],
        ["bandeirinhas", [[3.75, 9.054, 9.054, 3.75], [9.054, 3.75, 9.054, -3.75], [9.054, -3.75, 3.75, -9.054], [-3.75, -9.054, -9.054, -3.75], [-9.054, -3.75, -9.054, 3.75], [-9.054, 3.75, -3.75, 9.054], [-3.75, 9.054, 3.75, 9.054]]],
        ["banco", [[-6.6, 5.6, 2.27], [6.6, 5.6, -2.27], [6.8, -5.4, -.9]]],
        ["canteiro", [[-5.4, -9.8, .9], [5.4, -9.8, .9]]],
        ["pipoca", [[6.4, 1.9]]]
    ],
    ruas: [{ c: [0, 0], r: 9.2 }]
};
