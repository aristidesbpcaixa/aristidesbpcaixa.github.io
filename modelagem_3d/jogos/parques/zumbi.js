/* abpvr — parques/zumbi.js: a torre que chama a invasão. Aqui só há lugares, nada de código: mexer neste arquivo só muda este parque.
   Testar sozinho: ?parque=zumbi · jogos: { id: [x, z, giro] } · construcoes: [nome do arquivo em construcoes/, lista] · ruas: calçadas · chegada: [x, z, rumo] */
const L = Math.PI / 2;
export default {
    id: "zumbi", nome: "Invasão zumbi", chegada: [-9.6, 1.6, L],
    jogos: { invasao: [-13.4, 1.6, L] },
    construcoes: [

    ],
    ruas: [{ pts: [[-22, 1.6], [0, 1.6]], larg: 3 }]
};
