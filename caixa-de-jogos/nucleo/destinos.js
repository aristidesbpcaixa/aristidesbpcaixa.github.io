/* caixa de jogos — nucleo/destinos.js: a lista do mapa. id = pasta em ambientes/, que tem o ambiente.js daquele lugar. Lugar novo: criar a pasta, pôr a linha aqui e rodar ferramentas/versao.py. */
export const DESTINOS = [
    { id: "casa", nome: "Sua casa", icone: "🏠", sobre: "Personagem, atalhos das mãos e ajustes" },
    { id: "boliche", nome: "Boliche", icone: "🎳", sobre: "Dez rodadas na pista" },
    { id: "sinuca", nome: "Sinuca", icone: "🎱", sobre: "Contra o computador ou um amigo" },
    { id: "tabuleiros", nome: "Tabuleiros", icone: "♟️", sobre: "Xadrez e dama" },
    { id: "cinema", nome: "Cinema", icone: "🎬", sobre: "Filmes livres ou os seus vídeos" },
    { id: "ritmo", nome: "Palco do ritmo", icone: "🎵", sobre: "Toque no tempo da música" },
    { id: "basquete", nome: "Basquete", icone: "🏀", sobre: "Arremessos na quadra" },
    { id: "duelo", nome: "Duelo de magia", icone: "🪄", sobre: "Desenhe os feitiços" },
    { id: "batalha", nome: "Batalha", icone: "⚔️", sobre: "Espada, escudo e armas" },
    { id: "corrida", nome: "Corrida", icone: "🏇", sobre: "Três voltas a cavalo" },
    { id: "cavalo", nome: "Passeio", icone: "🐴", sobre: "Um cavalo e o campo aberto" },
    { id: "roda", nome: "Roda-gigante", icone: "🎡", sobre: "Veja tudo do alto" }
];
export const EM_BREVE = ["Invasão zumbi", "Pesca", "Futebol", "Hóquei", "Rally", "Boxe", "Pega-pega na selva", "Montanha-russa", "Casa assombrada", "Vôlei", "Minigolfe"];
export const achar = id => DESTINOS.find(d => d.id === id);
