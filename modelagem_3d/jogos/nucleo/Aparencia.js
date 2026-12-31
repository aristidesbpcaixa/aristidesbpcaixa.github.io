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
const GUARDA = "modelagem_jogo_eu";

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
        const J = this.jogo, meu = alvo === J.jogador, minha = eu === this.eu, vez = alvo.vezVestir = (alvo.vezVestir || 0) + 1; eu = conferir(eu) || this.outro(0); /* no criador, a pessoa fica só com a roupa de baixo; o que ela vestia volta quando sai */ if (meu && minha && this.soBase && eu.novo) eu = { ...eu, novo: { ...eu.novo, veste: {} } }; /* personagem novo (Estatua.js). Se ele não abrir, vale o antigo */ let Q = Pessoa; if (eu.novo && eu.novo.ligado) try { Q = (await import("abpvr/pessoa/Estatua")).Estatua; } catch (e) { console.error("personagem novo:", e); } let p = alvo.vestido, antes = null; if (p && p.constructor !== Q) { antes = p; p = null; } if (!p) { p = alvo.vestido = new Q(alvo.modelo, J.jogador.molde, { leve: !meu }); p.parado = (J.jogador.animacoes.find(c => c.name === "parado") || { tracks: [] }).tracks; }
        try { if (!await p.por(eu)) { if (antes) antes.soltar(); return; } } catch (e) { if (antes) { p.soltar(); alvo.vestido = antes; } throw e; } if (antes) antes.soltar(); if (alvo.vezVestir !== vez && alvo.vezVestir < 0) return; aliviarMateriais(alvo.modelo); if (meu) MAOS.color.set(Q === Pessoa ? TONS[eu.tom][1] : eu.novo.cor.corpo); if (alvo.aoVestir) alvo.aoVestir();
    }
    despir(alvo) { const p = alvo.vestido; if (!p) return; alvo.vestido = null; p.soltar(); }
}
