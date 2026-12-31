/* abpvr — parques/espetaculo.js: boliche e cinema. Aqui só há lugares, nada de código: mexer neste arquivo só muda este parque.
   Testar sozinho: ?parque=espetaculo · jogos: { id: [x, z, giro] } · construcoes: [nome do arquivo em construcoes/, lista] · ruas: calçadas · chegada: [x, z, rumo] */
const L = Math.PI / 2;
export default {
    id: "espetaculo", nome: "Boliche e cinema", chegada: [-9.6, -12, L],
    jogos: { boliche: [-17, -8, L], cinema: [-17.4, -15.6, L] },
    construcoes: [
        ["lampiao", [[-9, -13]]]
    ],
    ruas: [{ pts: [[-10.5, -17], [-10.5, 1.6]], larg: 2.6 }, { pts: [[-10.5, -17], [0, -20.4], [11.6, -17]], larg: 2.6 }]
};
