/* abpvr — parques/tiro.js: o estande, onde se pegam as armas. Aqui só há lugares, nada de código: mexer neste arquivo só muda este parque.
   Testar sozinho: ?parque=tiro · jogos: { id: [x, z, giro] } · construcoes: [nome do arquivo em construcoes/, lista] · ruas: calçadas · chegada: [x, z, rumo] */
const L = Math.PI / 2;
export default {
    id: "tiro", nome: "Estande de tiro", chegada: [10.5, -5, -L],
    jogos: { estande: [15.6, -5, -L] },
    construcoes: [
        ["canteiro", [[15.6, 0, .75]]]
    ],
    ruas: [{ pts: [[0, 1.6], [13, 1.6]], larg: 3 }, { pts: [[11.6, -8], [11.6, 2]], larg: 2.8 }]
};
