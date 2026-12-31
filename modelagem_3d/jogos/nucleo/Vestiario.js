/* =====================================================================
   abpvr — nucleo/Vestiario.js
   Vestir, tirar e largar roupas, como o Arsenal faz com as armas. Não conhece nenhuma roupa pelo nome.
     vestir(id) · tirar(id) (volta para o baú) · largar(id) (fica no chão, para pegar de novo) · usa(id) · noChao()
   Vale para o personagem novo. Quem está com o antigo é avisado e nada muda.
   ===================================================================== */
import { ROUPAS, peca } from "abpvr/roupas"; import { vestir } from "abpvr/pessoa/novo";
export class Vestiario {
    constructor(jogo) { this.jogo = jogo; this.chao = []; }
    get o() { const n = this.jogo.aparencia && this.jogo.aparencia.eu.novo; return n && n.ligado ? n : null; }
    get lista() { return this.o ? Object.values(this.o.veste).filter(id => ROUPAS[id]) : []; }
    usa(id) { return this.lista.includes(id); }
    async mudar(m) { const J = this.jogo, A = J.aparencia; try { await A.mudar({ novo: { ...this.o, ...m } }); } catch (e) { console.warn(e); J.aviso("Não deu para trocar a roupa. Confira a internet."); return false; } if (!J.partida) { A.mexeu = false; J.amigos.mandarEu(); } J.marca = ""; return true; }
    async vestir(id, cor) { const R = ROUPAS[id], J = this.jogo; if (!R) return false; if (!this.o) { J.aviso("Esta roupa é do personagem novo. Abra Menu e Personagem novo."); return false; } J.som.pegar(); return this.mudar({ veste: vestir(this.o.veste, R.lugar, id), pano: cor ? { ...this.o.pano, [id]: cor } : this.o.pano }); }
    tirar(id) { if (!this.usa(id)) return; this.jogo.som.pegar(); return this.mudar({ veste: Object.fromEntries(Object.entries(this.o.veste).filter(([, x]) => x !== id)) }); }
    async largar(id) {
        const J = this.jogo, j = J.jogador; if (!this.usa(id)) return; const cor = this.o.pano[id] || ROUPAS[id].cor, sexo = this.o.sexo; if (!await this.tirar(id)) return; const g = peca(id, cor, sexo, true); g.position.set(j.pos.x - Math.sin(j.rumo) * .8, 0, j.pos.z - Math.cos(j.rumo) * .8); g.position.y = J.piso(g.position) + .012; g.rotation.y = j.rumo + (Math.random() - .5); J.cena.add(g); this.chao.push({ id, g, cor }); if (this.chao.length > 6) this.sumir(this.chao[0]); J.aviso(ROUPAS[id].nome + " no chão."); J.marca = "";
    }
    sumir(c) { this.chao = this.chao.filter(x => x !== c); c.g.removeFromParent(); c.g.geometry.dispose(); c.g.material.dispose(); }
    /* botão para vestir a roupa largada que está perto */
    noChao() { if (!this.chao.length || !this.o || this.jogo.partida || this.jogo.mao || this.jogo.jogador.monta) return null; const p = this.jogo.jogador.pos; let m = null, D = 1.4; for (const c of this.chao) { const d = Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z); if (d < D) { D = d; m = c; } } return m && { texto: "Vestir: " + ROUPAS[m.id].nome, faz: async () => { if (await this.vestir(m.id, m.cor)) this.sumir(m); } }; }
}
