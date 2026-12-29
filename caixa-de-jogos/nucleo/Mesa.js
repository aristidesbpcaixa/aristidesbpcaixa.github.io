/* =====================================================================
   caixa de jogos — nucleo/Mesa.js
   Jogos de vez para duas pessoas (xadrez, dama, sinuca). Sozinha, a pessoa joga contra o computador; se um amigo se senta do outro lado, ele toma o lugar do computador.
   Quem está de fora assiste: recebe as mesmas jogadas.
   Quem herda define: situacao() (o que o outro precisa saber para continuar), porSituacao(d), mudouRival() (o outro lado mudou), jogada(m, de) (os recados do jogo).
   lado = 0 ou 1 (0 começa) · rival = id do amigo do outro lado, ou null · comanda = é este aparelho que joga pelo computador?
   ===================================================================== */
import { Partida } from "cj/Partida";
export class Mesa extends Partida {
    constructor(jogo) { super(jogo); this.lado = 0; this.cadeiras = [null, null]; }
    get rival() { return this.dentro ? this.cadeiras[1 - this.lado] : null; }
    get comanda() { return this.dentro && !this.rival; }
    get nomeRival() { return this.rival ? this.jogo.amigos.nomeDe(this.rival) : "Computador"; }
    /* nome de quem está em cada lado, para quem joga e para quem assiste */
    nomeDo(l) { return this.dentro && l === this.lado ? "Você" : this.cadeiras[l] ? this.jogo.amigos.nomeDe(this.cadeiras[l]) : "Computador"; }
    convite() { const l = this.cadeiras.find(Boolean); return l ? "Jogar com " + this.jogo.amigos.nomeDe(l) : super.convite(); }
    jogar() { const l = this.cadeiras.findIndex(c => !c); if (l < 0) { this.jogo.aviso("A mesa está cheia. Você pode assistir daqui."); return false; } this.lado = l; const foi = super.jogar(); if (foi) { this.mandar({ k: "senta", l }); if (this.rival) this.jogo.aviso("Você joga com " + this.nomeRival + "."); } return foi; }
    sair() { if (!this.dentro) return; super.sair(); this.mandar({ k: "levanta", d: this.situacao() }); this.lado = 0; }
    amigoEntrou(p) { if (this.dentro) this.mandar({ k: "senta", l: this.lado }, p.id); }
    amigoSaiu(p) { this.levantou(p.id); }
    levantou(id) { const i = this.cadeiras.indexOf(id); if (i < 0) return; const era = this.rival === id; this.cadeiras[i] = null; if (era) this.jogo.aviso(this.jogo.amigos.nomeDe(id) + " saiu. O computador continua no lugar."); this.mudouRival(); }
    receber(m, de) {
        if (m.k === "senta" && (m.l === 0 || m.l === 1)) {
            if (this.dentro && m.l === this.lado) { if (this.jogo.amigos.eu < de) return this.mandar({ k: "senta", l: this.lado }, de); this.sair(); this.jogo.aviso(this.jogo.amigos.nomeDe(de) + " sentou primeiro. Entre de novo para ficar do outro lado."); }
            const novo = this.cadeiras[m.l] !== de; const i = this.cadeiras.indexOf(de); if (i >= 0) this.cadeiras[i] = null; this.cadeiras[m.l] = de; if (this.dentro && novo) { this.mandar({ k: "tudo", d: this.situacao() }, de); this.mandar({ k: "senta", l: this.lado }, de); this.jogo.aviso(this.jogo.amigos.nomeDe(de) + " vai jogar com você."); this.jogo.som.festa(); } this.mudouRival();
        } else if (m.k === "levanta") { if (!this.dentro && m.d) this.porSituacao(m.d); this.levantou(de); } else if (m.k === "tudo" && m.d && typeof m.d === "object") this.porSituacao(m.d); else if (m.k === "quero") this.mandar({ k: "tudo", d: this.situacao() }, de); else this.jogada(m, de);
    }
    situacao() { return null; } porSituacao() { } mudouRival() { } jogada() { }
}
