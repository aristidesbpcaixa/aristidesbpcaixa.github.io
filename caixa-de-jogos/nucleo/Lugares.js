/* =====================================================================
   caixa de jogos — nucleo/Lugares.js
   Carrega cada jogo só quando a pessoa chega perto do lugar dele, e solta quando ela se afasta. Um jogo que não abre, ou que dá erro, fecha sozinho:
   o portão mostra "Em obras" e os outros continuam. Quem diz o que existe e onde fica é o mundo/planta.js.
   Endereço de teste: ?lugar=boxe começa no portão daquele lugar (serve o id de um jogo também).
   ===================================================================== */
import { LUGARES } from "cj/planta";
const PERTO = 15, FOLGA = 33;
export class Lugares {
    constructor(jogo) { this.jogo = jogo; this.t = 0; this.lista = LUGARES.flatMap(l => (l.jogos || []).map(j => ({ l, j, estado: "longe", b: null }))); }
    distancia(l) { const p = this.jogo.jogador.pos; return Math.hypot(Math.max(l.x0 - p.x, 0, p.x - l.x1), Math.max(l.z0 - p.z, 0, p.z - l.z1)); }
    animar(dt) {
        if ((this.t -= dt) > 0) return; this.t = .3; for (const o of this.lista) if (o.estado === "pronto" && !o.b.ocupado && this.distancia(o.l) > (o.l.perto || PERTO) + FOLGA) { this.jogo.recolher(o.b); o.b = null; o.estado = "longe"; }
        if (this.indo || this.jogo.partida) return; const o = this.lista.filter(o => o.estado === "longe" && this.distancia(o.l) < (o.l.perto || PERTO)).sort((a, b) => this.distancia(a.l) - this.distancia(b.l))[0]; if (o) this.abrir(o);
    }
    async abrir(o) {
        this.indo = true; o.estado = "indo"; try { const m = await import("cj/" + o.j.id + "/" + o.j.classe), C = m[o.j.classe]; if (!C) throw new Error("falta a classe " + o.j.classe); o.b = await this.jogo.colocar(C, { x: o.j.x, z: o.j.z, giro: o.j.giro, uid: o.j.id }); o.estado = "pronto"; this.jogo.amigos.carregou(o.b); }
        catch (e) { console.error("lugar " + o.j.id + ":", e); o.b = null; o.estado = "erro"; } this.indo = false;
    }
    quebrou(id) { const o = this.lista.find(o => o.j.id === id); if (o) { o.b = null; o.estado = "erro"; } }
    emObras(l) { const m = this.lista.filter(o => o.l === l); return m.length > 0 && m.every(o => o.estado === "erro"); }
    achar(id) { return LUGARES.find(l => l.id === id || (l.jogos || []).some(j => j.id === id)); }
}
