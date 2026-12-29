/* abpvr — parques/diversoes.js: o palco do ritmo e a roda-gigante. Aqui só há lugares, nada de código: mexer neste arquivo só muda este parque.
   Testar sozinho: ?parque=diversoes · jogos: { id: [x, z, giro] } · construcoes: [nome do arquivo em construcoes/, lista] · ruas: calçadas · chegada: [x, z, rumo] */
const L = Math.PI / 2;
export default {
    id: "diversoes", nome: "Palco e roda-gigante", chegada: [11.6, -14, -L],
    jogos: { ritmo: [16.4, -15, -L], roda: [33, -17.5, -1.15] },
    construcoes: [
        ["lampiao", [[9.8, -18.6], [23.4, -13.6]]]
    ],
    ruas: [{ pts: [[11.6, -10.2], [22, -11.4], [28.6, -15]], larg: 2.4 }, { pts: [[11.6, -17], [11.6, -8]], larg: 2.8 }]
};
