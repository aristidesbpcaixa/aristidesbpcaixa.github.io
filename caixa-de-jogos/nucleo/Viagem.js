/* =====================================================================
   caixa de jogos — nucleo/Viagem.js
   Leva a pessoa de um ambiente a outro. Só existe um ambiente de cada vez: a tela escurece, o antigo sai inteiro da memória, o novo é montado e a tela clareia.
   Se um jogo não abrir, o lugar aparece sem ele e avisa. Se o próprio lugar não abrir, a pessoa volta para casa.
   Endereço de teste: ?lugar=boliche começa direto lá.
   ===================================================================== */
import { Vector3 } from "three"; import { achar } from "cj/destinos";
const espera = ms => new Promise(r => setTimeout(r, ms));
export class Viagem {
    constructor(jogo) { this.jogo = jogo; this.id = null; this.indo = false; this.k = 0; this.quer = 0; }
    /* o véu escurece e clareia aos poucos */
    animar(dt) { if (this.k === this.quer) return; const d = dt / .22; this.k = this.quer > this.k ? Math.min(this.quer, this.k + d) : Math.max(this.quer, this.k - d); this.jogo.cobrir(this.k, this.nome); }
    async ir(id, primeira) {
        const J = this.jogo, d = achar(id); if (!d || this.indo) return false; if (id === this.id) { J.aviso("Você já está aqui: " + d.nome + "."); return false; }
        this.indo = true; if (J.partida) J.partida.sair(); J.painel(null); this.nome = d.nome; if (primeira) { this.k = this.quer = 1; J.cobrir(1, d.nome); } else { J.som.nota(420, 840, .3, "sine", .08); this.quer = 1; await espera(330); this.k = 1; J.cobrir(1, d.nome); await espera(60); }
        const falhas = []; let ok = true; try { await this.montar(id, falhas); } catch (e) { console.error("ambiente " + id + ":", e); ok = false; }
        this.indo = false; if (!ok) { this.id = null; if (id === "casa") throw new Error("a casa não abriu"); await this.ir("casa", true); J.aviso(d.nome + " está em obras. Você voltou para casa."); return false; }
        J.amigos.mudei(); await espera(80); this.quer = 0; J.aviso(falhas.length ? falhas.join(", ") + ": em obras." : d.nome); return true;
    }
    async montar(id, falhas) {
        const J = this.jogo; this.id = id; J.limpar(); const A = (await import("cj/" + id + "/ambiente")).default; J.cenario.ajeitar(A); const a = this.agora = await J.colocar(A, { uid: "ambiente" });
        for (const [arquivo, x, z, giro = 0] of A.jogos) { const nome = arquivo.split("/").pop(); try { const C = (await import("cj/" + arquivo))[nome]; if (!C) throw new Error("falta a classe " + nome); J.amigos.carregou(await J.colocar(C, { x, z, giro })); } catch (e) { console.error("jogo " + arquivo + ":", e); falhas.push(nome); } await espera(0); }
        J.mapaNaParede.por(...A.mapa); J.jogador.ir(new Vector3(A.chegada[0], 0, A.chegada[1]), A.chegada[2] || 0); J.jogador.inclina = -.12; J.marca = ""; try { J.renderizador.compile(J.cena, J.camera); } catch (e) { }
    }
}
