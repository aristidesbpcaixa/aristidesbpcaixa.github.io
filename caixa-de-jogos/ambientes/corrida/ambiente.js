/* caixa de jogos — ambientes/corrida/ambiente.js: a pista de corrida de cavalos. */
import { Ambiente } from "cj/Ambiente";
export default class extends Ambiente {
    static nome = "Corrida"; static jogos = [["corrida/Corrida", 0, 0]]; static chegada = [0, 15.6]; static porta = [3.2, 12.9, -.8]; static limite = { x0: -22, x1: 22, z0: -13.5, z1: 18 }; static arvores = 34;
    fazer() { this.cerca(); this.lampioes([[-10, 13.4], [10, 13.4], [-21, 13], [21, 13]]); }
}
