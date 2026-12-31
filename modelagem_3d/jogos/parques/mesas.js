/* abpvr — parques/mesas.js: os jogos de mesa. Aqui só há lugares, nada de código: mexer neste arquivo só muda este parque.
   Testar sozinho: ?parque=mesas · jogos: { id: [x, z, giro] } · construcoes: [nome do arquivo em construcoes/, lista] · ruas: calçadas · chegada: [x, z, rumo] */
const L = Math.PI / 2;
export default {
    id: "mesas", nome: "Casa de jogos", chegada: [-9.4, 12.6, L],
    jogos: { sinuca: [-13.6, 7.4, L], xadrez: [-12.8, 12.6, L], dama: [-12.8, 16.6, L] },
    construcoes: [
        ["lampiao", [[-9, 14.6]]]
    ],
    ruas: [{ pts: [[-10.5, 18], [-6, 22], [8, 24]], larg: 2.4 }, { pts: [[-10.5, 1.6], [-10.5, 18]], larg: 2.6 }]
};
