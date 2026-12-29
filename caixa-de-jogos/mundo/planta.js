/* =====================================================================
   caixa de jogos — mundo/planta.js
   O mapa do parque, em metros. x cresce para a direita, z para baixo (sul); o centro da praça é 0, 0 e a entrada fica no sul.
   Cada lugar: { id, nome, sobre, x0, x1, z0, z1, porta: lado do portão (N, S, L, O), em: onde ele fica nesse lado, jogos }
     jogos = [{ id, de, x, z, giro }]: id = nome da pasta em jogos/ e da classe; giro 0 = frente para o sul. Sem jogos = "Em breve".
     perto = a quantos metros ele carrega (sem isso, 15); aberto = sem cerca.
   ABRIR UM JOGO NOVO: criar a pasta em jogos/, pôr a linha dele aqui e rodar ferramentas/versao.py. Nenhum outro arquivo muda.
   ===================================================================== */
const L = Math.PI / 2, l = (id, nome, sobre, x0, x1, z0, z1, porta, em, mais = {}) => ({ id, nome, sobre, x0, x1, z0, z1, porta, em, chega: { S: [em, z1 + 1.6, 0], N: [em, z0 - 1.6, Math.PI], L: [x1 + 1.6, em, L], O: [x0 - 1.6, em, -L] }[porta], ...mais }), j = (id, classe, x, z, giro) => ({ id, classe, x, z, giro });

export const LIMITE = { x0: -94, x1: 94, z0: -100, z1: 82 };
export const CASA = { id: "casa", nome: "Sua casa", x0: -12.8, x1: -4, z0: 32, z1: 43, porta: "L", em: 39.6, chega: [-9.6, 39.6, -L] };
export const LUGARES = [
    { id: "praca", nome: "Praça", sobre: "Ponto de encontro, com a fonte e o mapa", praca: true, x0: -15, x1: 15, z0: -15, z1: 15, chega: [0, 11.5, 0] },
    l("jogos", "Casa de jogos", "Boliche, sinuca, xadrez e dama", -53.6, -23.1, 27.8, 52.1, "L", 39, { jogos: [j("boliche", "Boliche", -32.4, 31.7, L), j("sinuca", "Sinuca", -33.4, 38.6, L), j("xadrez", "Xadrez", -33, 44.8, L), j("dama", "Dama", -33, 48.4, L)] }),
    l("cinema", "Cinema", "Prédio fechado, com telão", -53.6, -23.1, -20.5, -.9, "L", -9.9, { jogos: [j("cinema", "Cinema", -31.6, -9.9, L)] }),
    l("ritmo", "Palco do ritmo", "Toque os blocos no tempo da música", 23.1, 53.7, -20.5, -.9, "O", -9.9, { jogos: [j("ritmo", "Ritmo", 35, -9.9, -L)] }),
    l("basquete", "Basquete", "Arremessos na quadra", -53.6, -23.1, 3.6, 22.1, "L", 13, { jogos: [j("basquete", "Basquete", -33, 13, L)] }),
    l("duelo", "Arena do duelo", "Duelo de magia", 23.1, 53.7, 3.6, 22.1, "O", 13, { jogos: [j("duelo", "Duelo", 37, 13, -L)] }),
    l("batalha", "Campo de batalha", "Espada, escudo e armas", 23.1, 53.7, 27.8, 52.1, "O", 39.8, { jogos: [j("batalha", "Batalha", 38, 39.8, -L)] }),
    l("hipica", "Hípica", "Corrida de cavalos e passeio", -53.6, 8.9, -61.5, -29.4, "S", -19, { jogos: [j("corrida", "Corrida", -29, -46, 0), j("cavalo", "Cavalo", 1, -39, 0)] }),
    l("roda", "Roda-gigante", "Veja o parque do alto", -7, 7, -23, -14.9, "S", 0, { aberto: true, perto: 75, jogos: [j("roda", "Roda", 0, -20.6, 0)] }),
    l("invasao", "Invasão zumbi", "Com estande de tiro na entrada", 12.9, 53.9, -61.7, -29.2, "S", 33.3),
    l("pesca", "Lago de pesca", "", 2.9, 15.9, 28.8, 50.8, "O", 40), l("futebol", "Campo de futebol", "", 19.2, 92.5, -99, -69.1, "S", 46.1), l("hoquei", "Hóquei no gelo", "", -92.5, -62.4, -61.5, -29.4, "L", -45.7), l("rally", "Rally", "Carro e moto", -92.5, 14.7, -99, -69.1, "S", -38.9),
    l("boxe", "Arena de boxe", "", -92.5, -62.4, -20.5, -.9, "L", -11.2), l("minigolfe", "Minigolfe", "", -92.5, -62.4, 3.6, 22.1, "L", 11.8), l("volei", "Vôlei de areia", "", -92.5, -62.4, 27.8, 52.1, "L", 39.3), l("assombrada", "Casa assombrada", "", 62.4, 92.5, -61.5, -29.4, "O", -45.7),
    l("selva", "Pega-pega na selva", "Correr e escalar com os braços", 62.4, 92.5, -20.5, -.9, "O", -11.2), l("montanha", "Montanha-russa", "", 62.4, 92.5, 3.6, 22.1, "O", 11.8), l("livre", "Terreno livre", "Para o próximo jogo", 62.4, 92.5, 27.8, 52.1, "O", 39.8),
    l("banheiro", "Banheiro", "", -53.6, -36.4, 59.5, 75.6, "N", -45), l("lanchonete", "Lanchonete", "", -34.9, -8.3, 59.5, 75.6, "N", -21.6), l("farmacia", "Farmácia", "", 6.9, 31.3, 59.5, 75.6, "N", 19.1), l("loja", "Loja", "", 32.9, 53.7, 59.5, 75.6, "N", 43.3)
];
/* ruas: [[x, z], …], largura */
export const RUAS = [{ c: [0, 0], r: 14.8 }, { pts: [[-58.1, -65.4], [58, -65.4], [58, 54.8], [-58.1, 54.8], [-58.1, -65.4]], larg: 4.4 }, { pts: [[-58, -25.4], [58, -25.4]], larg: 4.4 }, { pts: [[-18.4, -25.4], [-18.4, 54.8]], larg: 4.4 }, { pts: [[18.3, -25.4], [18.3, 54.8]], larg: 4.4 }, { pts: [[-18.4, 25.6], [18.3, 25.6]], larg: 4 }, { pts: [[-18.4, 0], [18.3, 0]], larg: 4 }, { pts: [[0, 0], [0, 88]], larg: 4.4 }, { pts: [[-4, 39.6], [0, 39.6]], larg: 1.8 }];
for (const g of LUGARES) if (g.porta) { const [x, z] = g.chega, f = { S: [0, 1], N: [0, -1], L: [1, 0], O: [-1, 0] }[g.porta], a = [x - f[0] * 3.4, z - f[1] * 3.4], b = [x + f[0] * 1.6, z + f[1] * 1.6]; if (!g.aberto) RUAS.push({ pts: [a, b], larg: 4 }); }
const trechos = RUAS.filter(r => r.pts).flatMap(r => r.pts.slice(1).map((p, i) => [...r.pts[i], ...p, r.larg / 2]));
export function naRua(x, z, folga = 0) { if (Math.hypot(x, z) < 14.8 + folga) return true; return trechos.some(([a, b, c, d, r]) => { const u = c - a, w = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * w) / (u * u + w * w))); return Math.hypot(x - a - u * t, z - b - w * t) < r + folga; }); }
export const noLote = (x, z, folga = 0) => [...LUGARES, CASA].some(g => x > g.x0 - folga && x < g.x1 + folga && z > g.z0 - folga && z < g.z1 + folga);
/* árvores: [x, z, tamanho]. Espalhadas no que sobra dentro do parque e em volta dele, sempre nos mesmos lugares */
export const ARVORES = (() => { let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, t = []; for (let i = 0; i < 9000 && t.length < 150; i++) { const fora = t.length < 84, x = (r() - .5) * (fora ? 236 : 184), z = -8 + (r() - .5) * (fora ? 232 : 176), e = .8 + r() * .6, dentro = x > LIMITE.x0 - 2 && x < LIMITE.x1 + 2 && z > LIMITE.z0 - 2 && z < LIMITE.z1 + 2; if (fora === dentro || Math.abs(x) < 6 && z > 60) continue; if (dentro && (naRua(x, z, 2.4) || noLote(x, z, 2) || Math.hypot(x, z) < 19)) continue; if (t.some(q => Math.hypot(q[0] - x, q[1] - z) < 5)) continue; t.push([+x.toFixed(1), +z.toFixed(1), +(e * (fora ? 1.25 : .85)).toFixed(2)]); } return t; })();
