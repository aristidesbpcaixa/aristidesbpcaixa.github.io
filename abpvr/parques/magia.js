/* abpvr — parques/magia.js: o duelo de feitiços e as ruínas da batalha. Aqui só há lugares, nada de código: mexer neste arquivo só muda este parque.
   Testar sozinho: ?parque=magia · jogos: { id: [x, z, giro] } · construcoes: [nome do arquivo em construcoes/, lista] · ruas: calçadas · chegada: [x, z, rumo] */
const L = Math.PI / 2;
export default {
    id: "magia", nome: "Magia e batalha", chegada: [13.4, 14.6, -L],
    jogos: { duelo: [19.6, 14.6, -L], batalha: [-31, 11, L] },
    construcoes: [
        ["lampiao", [[-20.4, 6]]]
    ],
    ruas: [{ pts: [[-22, 1.6], [-22, 11]], larg: 2.6 }]
};
