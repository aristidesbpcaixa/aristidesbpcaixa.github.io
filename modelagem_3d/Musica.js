/* =====================================================================
   modelagem_3d — Musica.js
   A música de fundo do lobby e do editor, com o botão de som do topo. A música é nossa (ferramentas/fazer_musica.py).
     const m = new Musica(botao); m.quer(sim) a cada quadro: true no lobby e no editor, false no jogo · o botão liga e desliga, e o aparelho lembra
   O navegador só deixa tocar depois do primeiro toque na página. Para sozinha com a página escondida, e abaixa quando a IA escuta ou fala.
   ===================================================================== */
import { aoTocar } from "modelagem/Opcoes";
const CHAVE = "modelagem_3d_musica", VOLTA = 43.63636, COMECO = 1, VOL = .32;
export class Musica {
    constructor(b) {
        this.b = b; this.on = true; try { this.on = localStorage.getItem(CHAVE) !== "0"; } catch (e) { /* ligada */ } this.pede = false; this.baixa = false; this.a = null; this.marca();
        aoTocar(b, () => { this.on = !this.on; try { localStorage.setItem(CHAVE, this.on ? "1" : "0"); } catch (e) { /* vale até fechar */ } this.marca(); this.acorda(); this.aplica(); });
        const t = () => { if (this.on) this.acorda(); }; for (const n of ["pointerup", "keydown", "touchend"]) addEventListener(n, t, true); document.addEventListener("visibilitychange", () => this.aplica()); document.addEventListener("modelagem:mic", e => { this.mic = e.detail === "ouvindo"; this.aplica(); }); document.addEventListener("modelagem:fala", e => { this.fala = !!e.detail; this.aplica(); });
    }
    marca() { this.b.setAttribute("aria-pressed", this.on); this.b.setAttribute("aria-label", this.on ? "Desligar a música" : "Ligar a música"); }
    get deve() { return this.on && this.pede && !document.hidden; }
    quer(sim) { if (sim === this.pede) return; this.pede = sim; this.aplica(); }
    /* chamado num toque: cria o som, e baixa a música só se ela vai tocar */
    acorda() { if (!this.a) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; this.a = new A(); this.v = this.a.createGain(); this.v.gain.value = 0; this.v.connect(this.a.destination); } if (this.deve && this.a.state !== "running") this.a.resume().catch(() => { }); if (this.deve) this.carrega(); }
    async carrega() {
        if (this.indo) return; this.indo = true; try { const r = await fetch(new URL("musica/lobby.mp3" + new URL(import.meta.url).search, import.meta.url)); if (!r.ok) throw new Error(r.status); const d = await r.arrayBuffer(), b = await new Promise((ok, no) => this.a.decodeAudioData(d, ok, no)), s = this.a.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = COMECO; s.loopEnd = COMECO + VOLTA; s.connect(this.v); s.start(0, COMECO); this.s = s; this.aplica(); }
        catch (e) { console.warn("música:", e); this.indo = false; }
    }
    aplica() { const a = this.a; if (!a) return; clearTimeout(this.t); const g = this.v.gain; g.cancelScheduledValues(a.currentTime); if (this.deve) { a.resume().catch(() => { }); g.setTargetAtTime(this.mic ? 0 : this.fala ? VOL * .25 : VOL, a.currentTime, .35); if (this.a.state === "running") this.carrega(); } else { g.setTargetAtTime(0, a.currentTime, .15); /* parada de verdade: não gasta bateria */ this.t = setTimeout(() => { if (!this.deve) a.suspend().catch(() => { }); }, document.hidden ? 0 : 900); } }
}
