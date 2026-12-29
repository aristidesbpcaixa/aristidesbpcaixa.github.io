/* =====================================================================
   abpvr — nucleo/Aparencia.js
   Quem a pessoa é no jogo: sexo, idade, corpo, rosto, cabelo e roupa (nucleo/pessoa). Na primeira vez, sai uma pessoa aleatória; depois ela muda na cabine.
     aparencia.eu            a escolha da pessoa. Guardada em localStorage.abpvr_eu e mandada aos amigos
     aparencia.mudar({...})  muda, veste o jogador e guarda
     aparencia.vestir(alvo, eu)   alvo = Jogador ou Boneco (qualquer coisa com .modelo)
     aparencia.outro(n, sexo)   a pessoa do adversário ou amigo número n; sexo: "h", "m" ou nada para sortear
   O modelo original nunca é mexido: jogador.molde.
   ===================================================================== */
import { MAOS } from "abpvr/MaoControle"; import { Pessoa } from "abpvr/pessoa/Pessoa"; import { conferir, gerar, semente, TONS } from "abpvr/pessoa/opcoes"; export { conferir }; import { aliviarMateriais } from "abpvr/Leve";
const GUARDA = "abpvr_eu";

export class Aparencia {
    constructor(jogo) { this.jogo = jogo; this.eu = null; try { this.eu = conferir(JSON.parse(localStorage.getItem(GUARDA))); } catch (e) { } if (!this.eu) { this.eu = gerar(); this.guardar(); } }
    /* o corpo só aparece já pronto. Sem internet para as peças, fica o modelo simples */
    montar() { const m = this.jogo.jogador.modelo; m.visible = false; return this.vestir(this.jogo.jogador, this.eu).catch(e => console.warn("aparência:", e)).then(() => { m.visible = true; }); }
    outro(n, sexo) { return gerar(semente(101 + n * 7), sexo); }
    /* devolve false se o aparelho não tiver espaço para guardar */
    guardar() { try { localStorage.setItem(GUARDA, JSON.stringify(this.eu)); return true; } catch (e) { return false; } }
    async mudar(m) { this.eu = conferir({ ...this.eu, ...m }) || this.eu; this.mexeu = true; const ok = this.guardar(); await this.vestir(this.jogo.jogador, this.eu); if (!ok) this.jogo.aviso("Sem espaço no aparelho: a aparência vale só até fechar a página."); }
    sortear(sexo) { return this.mudar(gerar(Math.random, sexo)); }
    async vestir(alvo, eu) {
        const J = this.jogo, meu = alvo === J.jogador, vez = alvo.vezVestir = (alvo.vezVestir || 0) + 1; eu = conferir(eu) || this.outro(0); let p = alvo.vestido; if (!p) { p = alvo.vestido = new Pessoa(alvo.modelo, J.jogador.molde, { leve: !meu }); p.parado = (J.jogador.animacoes.find(c => c.name === "parado") || { tracks: [] }).tracks; }
        if (!await p.por(eu) || alvo.vezVestir !== vez && alvo.vezVestir < 0) return; aliviarMateriais(alvo.modelo); if (meu) MAOS.color.set(TONS[eu.tom][1]); if (alvo.aoVestir) alvo.aoVestir();
    }
    despir(alvo) { const p = alvo.vestido; if (!p) return; alvo.vestido = null; p.soltar(); }
}
