/* abpvr — parques/esporte.js: a quadra. Aqui só há lugares, nada de código: mexer neste arquivo só muda este parque.
   Testar sozinho: ?parque=esporte · jogos: { id: [x, z, giro] } · construcoes: [nome do arquivo em construcoes/, lista] · ruas: calçadas · chegada: [x, z, rumo] */
const L = Math.PI / 2;
export default {
    id: "esporte", nome: "Esportes", chegada: [10.8, 4.6, -L],
    jogos: { basquete: [16.4, 4.6, -L] },
    construcoes: [
        ["lampiao", [[13.4, 9.6]]],
        ["banco", [[9.6, 9, L]]]
    ],
    ruas: [{ pts: [[11.6, 2], [11.6, 23]], larg: 2.8 }]
};
