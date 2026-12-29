/* =====================================================================
   caixa de jogos — jogos/cavalo/montaria.js
   Montar e guiar um cavalo, igual para o passeio e para a corrida, nos três aparelhos.
     m = new Montaria(jogo, corpo); m.subir(); m.guiar(dt, { topo, freio, pode }); m.descer()
   PC: W A S D na direção da câmera, Shift galopa. Celular: círculo guia, até o fim ou "Correr" galopa.
   VR: alavanca esquerda guia, A ou X galopa; com as mãos, os gestos do Gestos.js: tocar com a mira no chão = o cavalo vai até o ponto;
   polegar para os lados = para e vira 45°; para a frente = anda 3 m; para trás = para. Na corrida o cavalo segue a mira o tempo todo (mais longe = mais rápido) e abrir a mão freia.
   ===================================================================== */
import { MathUtils, Vector3 } from "three";
import { cavalgar, NA_SELA } from "cj/Boneco";
const v = new Vector3(), Y = new Vector3(0, 1, 0), volta = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = MathUtils.clamp;
export const PASSO = 1.6, TROTE = 3.6, TOPO = 7.5;

export class Montaria {
    constructor(jogo, corpo, x = 0, z = 0, a = 0) { this.jogo = jogo; this.corpo = corpo; this.x = x; this.z = z; this.a = a; this.v = 0; this.quer = null; this.recuo = NA_SELA.z; this.sobe = NA_SELA.y; this.em = false; this.come = 0; this.por(); }
    por() { this.corpo.position.set(this.x, 0, this.z); this.corpo.rotation.y = this.a; }
    subir() { const J = this.jogo, j = J.jogador; this.em = true; this.vai = null; this.ant = null; j.monta = this; j.passoVR = j.viagem = null; if (!J.emVR) { j.primeira = false; j.rumo = this.a + Math.PI; j.inclina = -.2; j.corpo.visible = true; } }
    descer() { const J = this.jogo, j = J.jogador; if (!this.em) return; this.em = false; j.monta = null; j.velVR = 0; v.set(this.x + Math.cos(this.a) * .95, 0, this.z - Math.sin(this.a) * .95); J.barrar(v, .3); v.y = J.piso(v); if (J.emVR) j.rig.position.y = v.y; j.ir(v, J.emVR ? j.rumo : this.a + Math.PI); if (!J.emVR) j.primeira = false; }
    pose() { cavalgar(this.jogo.jogador, Math.sin(this.corpo.fase * 12.57) * .02 * Math.min(1, Math.abs(this.v) / 3)); }
    /* gesto da mão, montado no VR (Gestos.js). vai = { x, z } um ponto, ou { a } um rumo, parado */
    gesto(ev, p) { if (this.corrida) return; if (ev === "toque") this.vai = p ? { x: p.x, z: p.z } : null; else if (ev === "frente") this.vai = { x: this.x + Math.sin(this.a) * 3, z: this.z + Math.cos(this.a) * 3 }; else if (ev === "tras") this.vai = null; else this.vai = { a: volta(this.a + (ev === "esq" ? 1 : -1) * Math.PI / 4) }; }
    /* caminho até o ponto pedido; para ao chegar ou se ficar preso */
    seguirVai(dt, topo) {
        const g = this.vai; if (!g) return null; if (g.a !== undefined) { if (Math.abs(volta(g.a - this.a)) < .03) this.vai = null; return [g.a, 0]; }
        const dx = g.x - this.x, dz = g.z - this.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz); if (!(d > g.perto - .1)) { g.perto = d; g.preso = 0; } else g.preso += dt; if (d < .9 || g.preso > 2) { this.vai = null; return null; } return [a, Math.abs(volta(a - this.a)) > .8 ? PASSO : clamp(d * .8, PASSO, topo)];
    }
    /* o que a pessoa pede agora: [rumo, velocidade] */
    pedido(topo, dt = 0) {
        const J = this.jogo, j = J.jogador, para = (x, z, vel) => [Math.atan2(x, z), vel]; if (J.emVR) {
            for (const h of J.maos.lista) { if (h.alavanca && h.lado === "left") { const n = Math.hypot(h.alavanca.x, h.alavanca.y); if (n > .15) { this.vai = null; const g = J.maos.lista.some(x => x.fonte && x.fonte.gamepad && x.fonte.gamepad.buttons[4] && x.fonte.gamepad.buttons[4].pressed); v.set(h.alavanca.x, 0, h.alavanca.y).applyAxisAngle(Y, j.rumo); return para(v.x, v.z, g || topo > 7 && this.corrida ? topo * Math.min(1, n * 1.1) : n > .85 ? TROTE : PASSO); } } if (this.corrida && h.loc && h.dest) { const x = h.dest.x - this.x, z = h.dest.z - this.z; return para(x, z, topo * clamp(Math.hypot(x, z) / 4, .35, 1)); } } return this.seguirVai(dt, topo);
        }
        const C = J.controles, n = Math.min(1, C.mover.length()); if (n < .08 || J.painelAberto) return null; v.set(C.mover.x, 0, -C.mover.y).applyAxisAngle(Y, j.rumo); return para(v.x, v.z, C.correr || this.corrida ? topo * (this.corrida ? Math.max(.5, n) : 1) : n > .8 ? TROTE : PASSO);
    }
    /* anda pelo mapa; freio multiplica a velocidade (lama, fora da pista); pode(this) corrige o lugar */
    guiar(dt, { topo = TOPO, freio = 1, pedido, pode } = {}) {
        const p = pedido === undefined ? this.pedido(topo, dt) : pedido, quer = p ? p[1] * freio : 0; let g = 0; if (p) { const d = volta(p[0] - this.a), k = MathUtils.lerp(2.9, 1.75, Math.min(1, this.v / TOPO)); g = clamp(d * 3, -1, 1); this.a = volta(this.a + g * k * dt); if (Math.abs(d) > 2 && this.v > 3) this.v = Math.max(3, this.v - 9 * dt); } this.v += clamp(quer - this.v, -(p ? 5 : 6.5) * dt, 4.2 * dt); if (this.v < .02) this.v = 0;
        this.x += Math.sin(this.a) * this.v * dt; this.z += Math.cos(this.a) * this.v * dt; if (pode) pode(this); else { v.set(this.x, 0, this.z); this.jogo.barrar(v, .75); const d = Math.hypot(v.x - this.x, v.z - this.z); if (d > .001) this.v = Math.max(0, this.v - d * 14); this.x = v.x; this.z = v.z; } this.giro = g; this.mover(dt);
    }
    mover(dt) { this.por(); this.corpo.updateMatrixWorld(true); this.corpo.animar(dt, this.v, this.giro || 0, this.come); if (this.corpo.pisou && (this.em || this.jogo.jogador.pos.distanceTo(this.corpo.position) < 9)) this.jogo.som.nota(130 + Math.random() * 40, 55, .07, "sine", this.em ? .12 : .06); }
    get lugar() { return [this.x, this.z, this.a, this.v].map(n => +n.toFixed(2)); }
}
/* lugar recebido de um amigo, conferido */
export const lugarBom = l => Array.isArray(l) && l.length === 4 && l.every(n => Number.isFinite(n) && Math.abs(n) < 60);
/* o cavalo que outro aparelho guia: segue o último lugar recebido */
export function seguir(m, l, dt) { const k = 1 - Math.exp(-dt * 7); if (Math.hypot(l[0] - m.x, l[1] - m.z) > 6) [m.x, m.z, m.a] = l; m.x += (l[0] + Math.sin(l[2]) * l[3] * .1 - m.x) * k; m.z += (l[1] + Math.cos(l[2]) * l[3] * .1 - m.z) * k; m.giro = volta(l[2] - m.a); m.a = volta(m.a + m.giro * k); m.v = MathUtils.lerp(m.v, l[3], k); m.mover(dt); }
