/* =====================================================================
   modelagem_3d — CasteloBloco.js
   As paredes, a porta e tudo o que barra a passagem no castelo (Castelo.js é só o desenho). É um bloco fixo, sempre no mapa; não aparece no baú.
     lado = "salao" | "fora", onde a pessoa está · foco(p) = o que barra perto de p · livre(Classe, x, z, giro) = cabe um bloco aqui? · passar() atravessa a porta
   A porta é por viagem: de um lado a pessoa some, do outro aparece. Assim só metade do mapa é desenhada.
   ===================================================================== */
import { Sphere, Vector3 } from "three"; import { Bloco } from "abpvr/Bloco"; import { ondeFica } from "modelagem/Castelo";
const { floor, abs, hypot, max, min, cos, sin, PI } = Math, v = new Vector3(), PORTA = { salao: { em: [9.75, -1.35], chega: [8.2, -1.35, PI / 2], texto: "Sair do castelo" }, fora: { em: [12.6, -1.35], chega: [15.4, -1.35, -PI / 2], texto: "Entrar no castelo" } };
/* o que dos móveis da Sala continua lá (os outros eram dos jogos de antes): lugares na lista salao de mapa.json, com a altura */
const FICAM = { 14: 3.3, 17: 2.2, 18: .8, 19: .9, 20: 2.8, 21: .84, 22: .9, 23: .92, 24: 2.35, 25: .8, 27: .9, 28: 1.9, 29: 2.4, 30: 2.4 }, PAREDES = [[-14, -9.85, -14, 14, 7], [9.85, 14, -14, 14, 7], [-14, 14, -15, -10.8, 7], [-14, 14, 10.8, 15, 7]], BEIRA = [[-90, -58.4, -90, 90, 3], [58.4, 90, -90, 90, 3], [-90, 90, -90, -58.4, 3], [-90, 90, 58.4, 90, 3]], TORRES = [-1, 1].flatMap(i => [-1, 1].map(k => [i * 12 - 2.4, i * 12 + 2.4, k * 13 - 2.4, k * 13 + 2.4, 11])), CASTELO = [-12.1, 12.1, -13.1, 13.1, 8.4];
export class CasteloBloco extends Bloco {
    static id = "castelo"; static nome = "Castelo"; static fixo = true; static semPlaca = true; static limite = 1; static descricao = "O castelo e a área de fora"; static area = { x0: -.01, x1: .01, z0: 480, z1: 480.02 };
    async montar() {
        const d = this.jogo.cenario.dados; this.lado = "salao"; this.salao = [...PAREDES, ...Object.entries(FICAM).map(([i, h]) => [...d.salao[i], h])]; const alto = r => { const l = r[1] - r[0], p = r[3] - r[2]; return l > 3 || p > 3 ? 2.6 : l > 1 ? 1.4 : 1.1; }; this.fora = [...BEIRA, ...d.fora.map((r, i) => i ? [...r, alto(r)] : CASTELO)];
        this.quadras = new Map(); this.grandes = []; for (const r of this.fora) { if (max(r[1] - r[0], r[3] - r[2]) > 6) { this.grandes.push(r); continue; } const k = this.chave((r[0] + r[1]) / 2, (r[2] + r[3]) / 2); if (!this.quadras.has(k)) this.quadras.set(k, []); this.quadras.get(k).push(r); }
        this.murosS = [...PAREDES, [...d.salao[14], 3.3], [...d.salao[24], 2.35]]; this.murosF = [CASTELO, ...TORRES, [45.4, 54.6, -7.6, -7.2, 3.4], [45.4, 54.6, 5.2, 5.6, 3.4], [54.1, 54.6, -7.6, 5.6, 3.4], [-49, -43.4, 50.4, 53.6, 3.2]]; this.tudo = null;
    }
    chave(x, z) { return (floor(x / 6) + 50) * 100 + floor(z / 6) + 50; }
    perto(x, z) { const l = this.grandes.slice(); for (let i = -1; i < 2; i++) for (let k = -1; k < 2; k++) { const q = this.quadras.get(this.chave(x + i * 6, z + k * 6)); if (q) l.push(...q); } return l; }
    /* quem anda pergunta só do que está em volta dele */
    foco(p, lado) { this.so = !p ? null : lado === "salao" ? this.salao : this.perto(p.x, p.z); }
    /* a sala de verdade (realidade mista) não tem parede de castelo */
    get obstaculos() { if (!this.salao || this.jogo.real) return []; return this.so || (this.lado === "salao" ? this.salao : this.fora); } set obstaculos(x) { }
    get muros() { return !this.salao || this.jogo.real ? [] : this.lado === "salao" ? this.murosS : this.murosF; }
    livre(C, x, z, g) {
        const a = C.area, c = cos(g), s = sin(g), P = [[a.x0, a.z0], [a.x1, a.z0], [a.x1, a.z1], [a.x0, a.z1]].map(([p, q]) => [x + p * c + q * s, z - p * s + q * c]), l = ondeFica(x, z), L = l === "salao" ? [9.8, 10.8] : [58, 58]; if (P.some(p => abs(p[0]) > L[0] || abs(p[1]) > L[1])) return false;
        const r = hypot(max(-a.x0, a.x1), max(-a.z0, a.z1)); return !(l === "salao" ? this.salao : this.fora).some(([x0, x1, z0, z1]) => { if (x0 > x + r || x1 < x - r || z0 > z + r || z1 < z - r) return false; const R = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; for (const n of [[1, 0], [0, 1], [c, -s], [s, c]]) { const pr = Q => { const d = Q.map(p => p[0] * n[0] + p[1] * n[1]); return [min(...d), max(...d)]; }, [a0, a1] = pr(P), [b0, b1] = pr(R); if (a1 <= b0 || b1 <= a0) return false; } return true; });
    }
    /* ---------------- a porta ---------------- */
    get daqui() { return PORTA[this.lado]; }
    acoes(p) { if (this.jogo.real) return []; const [x, z] = this.daqui.em; return hypot(p.x - x, p.z - z) < 2.5 ? [{ texto: this.daqui.texto, faz: () => this.passar() }] : []; }
    passar() { const J = this.jogo; if (J.partida || this.indo) return; const [x, z, r] = PORTA[this.lado === "salao" ? "fora" : "salao"].chega, veu = k => J.fechaOlhos(k); this.indo = true; J.som.nota(150, 90, .5, "sawtooth", .04); J.som.sopro(500, .4, .12); veu(1); setTimeout(() => { J.jogador.ir(v.set(x, 0, z), r); J.conferirLado(); if (!J.jogar.naMao) J.casa.chamar(1.7); setTimeout(() => { veu(0); this.indo = false; }, 60); }, 230); }
    mira(o, d) { const [x, z] = this.daqui.em, s = new Sphere(new Vector3(x, 1.3, z), 1.05), a = s.center.clone().sub(o), t = a.dot(d); return t > 0 && t < 5 && a.lengthSq() - t * t < 1.1 ? t : null; }
    tocado(r) { if (this.jogo.real || this.jogo.partida || this.mira(r.ray.origin, r.ray.direction) === null || !this.acoes(this.jogo.jogador.pos).length) return false; this.passar(); return true; }
    apontado(h) { return this.jogo.real || this.jogo.partida ? null : this.mira(h.origem, h.aponta); }
    pegar(h) { if (this.apontado(h) === null || !this.acoes(this.jogo.jogador.pos).length) return null; this.passar(); const n = () => { }; return { mexer: n, soltar: n, perdeu: n }; }
}
