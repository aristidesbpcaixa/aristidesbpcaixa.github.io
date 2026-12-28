/* =====================================================================
   kit — blocos/dama/Dama.js
   Dama brasileira contra o computador: captura obrigatória, vale a jogada que toma mais peças. Mesa e jogadas: tabuleiro/Tabuleiro.js.
   ===================================================================== */
import { Group, TorusGeometry, CylinderGeometry, SphereGeometry } from "three";
import "kit/dama/regras"; import { Tabuleiro } from "kit/tabuleiro/Tabuleiro"; import { Modelo, madeira, metal, suave } from "kit/Modelar";
const D = globalThis.DamaRegras;

/* pedra torneada, com sulcos e serrilha na borda */
function pedra(m, mat, y = 0) { const k = .001; m.torno(mat, [[0, 0], [21, 0], [22, .8], [22, 7.2], [21, 8.2], [18.6, 8.2], [18.0, 7.3], [16.4, 7.3], [15.8, 8.0], [12.2, 8.0], [11.6, 7.1], [10.2, 7.1], [9.6, 7.8], [0, 7.8]].map(p => [p[0] * k, p[1] * k]).flatMap((p, i, l) => i && i < l.length - 1 ? [p, p] : [p]), 0, y, 0, 36); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; m.caixa(mat, Math.cos(a) * .0218, y + .004, Math.sin(a) * .0218, .0012, .0052, .0024, 0, 0, -a); } }
/* coroa de latão em cima da dama */
function coroa(m, ouro, y) { m.peca(ouro, new CylinderGeometry(.0074, .0068, .004, 28), 0, y + .002, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; m.peca(ouro, new CylinderGeometry(.0002, .0018, .006, 8), Math.cos(a) * .006, y + .0065, Math.sin(a) * .006).peca(ouro, new SphereGeometry(.0011, 10, 8), Math.cos(a) * .006, y + .0098, Math.sin(a) * .006); } m.peca(ouro, new TorusGeometry(.0175, .0007, 8, 48), 0, y + .0002, 0, Math.PI / 2); }
const clara = () => madeira("#dcb67e", "#a87640", { claro: "#f4dcae", verniz: .8, aspero: .4, m: .12 }), negra = () => madeira("#4a1a12", "#1c0705", { claro: "#7a3020", s: 9, verniz: .9, aspero: .36, m: .12 });

export class Dama extends Tabuleiro {
    static id = "dama"; static nome = "Dama"; static icone = "⛀"; static descricao = "Dama brasileira, com pedras torneadas. Contra o computador, em três níveis."; static cor = 0x7a2a1e;
    static mini() { const m = new Modelo(), a = clara(), b = negra(); pedra(m, b); pedra(m, b, .0084); coroa(m, metal(0xd9ab4e, .22), .0164); const g = m.pronto(); const n = new Modelo(); pedra(n, a); const o = n.pronto(); o.position.set(.034, .012, .012); o.rotation.z = 1.15; g.add(o); return g; }
    get R() { return D; }
    get enderecoRegras() { return import.meta.resolve("kit/dama/regras"); }
    mandar() { return { e: this.e }; }
    mesmo(a, b) { return a.cam.join() === b.cam.join() && a.com.join() === b.com.join(); }
    lances() { return D.legais(this.e).map(l => ({ l, cam: l.cam, com: l.com, vira: l.vira, junto: null })); }
    esculpir(tipo, cor) { if (!this.ms) this.ms = { 1: clara(), "-1": negra(), o: metal(0xd9ab4e, .22) }; const m = new Modelo(); pedra(m, this.ms[cor]); if (tipo === 2) { pedra(m, this.ms[cor], .0084); coroa(m, this.ms.o, .0164); } return m.pronto(); }
    aviso() { return !this.acabou && this.legais.length && this.legais[0].com.length ? "CAPTURA OBRIGATÓRIA" : ""; }
    presa() { return this.legais[0] && this.legais[0].com.length ? "Capturar é obrigatório: use a peça que toma mais." : "Esta peça não tem jogada agora."; }
    textoFim(f) { if (f !== "ganhou") return { t: "Empate: " + f + ".", curto: "EMPATE" }; return this.e.v < 0 ? { t: "Você venceu a dama!", curto: "VOCÊ VENCEU!", venceu: true } : { t: "O computador venceu.", curto: "FIM DE JOGO" }; }
}
