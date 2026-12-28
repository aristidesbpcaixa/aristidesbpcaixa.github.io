/* =====================================================================
   kit — nucleo/Controles.js
   Celular: alavanca à esquerda, arrastar a tela gira a câmera. PC: W A S D, mouse, Shift corre, Espaço pula, E usa, G é a segunda ação, R gira o bloco, Esc sai.
   Um bloco pode ficar com o dedo durante a partida: controles.dono = { baixo(e), move(e), cima(e), tecla(code) }
   ===================================================================== */
import { Vector2 } from "three";
const gid = i => document.getElementById(i);

export class Controles {
    constructor(jogo) { this.jogo = jogo; this.mover = new Vector2(); this.girar = new Vector2(); this.correr = false; this.pular = false; this.dono = null; this.teclas = new Set(); this.dedo = null; this.toque = matchMedia("(pointer:coarse)").matches; }
    ligar(tela) {
        const al = gid("alavanca"), pino = gid("pino"); let id = null; const mexe = e => { const r = al.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / (R * .75), y = -(e.clientY - r.top - R) / (R * .75); const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } this.mover.set(x, y); pino.style.transform = `translate(${x * R * .55}px,${-y * R * .55}px)`; this.correrDedo = n > 1.45; }, larga = () => { id = null; this.mover.set(0, 0); this.correrDedo = false; pino.style.transform = ""; };
        al.addEventListener("pointerdown", e => { e.preventDefault(); id = e.pointerId; al.setPointerCapture(id); this.jogo.som.acordar(); mexe(e); }); al.addEventListener("pointermove", e => { if (e.pointerId === id) mexe(e); }); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) al.addEventListener(n, e => { if (e.pointerId === id) larga(); });
        let g = null; tela.addEventListener("pointerdown", e => { this.jogo.som.acordar(); if (this.jogo.emVR) return; if (e.pointerType !== "touch") this.modoPC(); if (g) return; g = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), dono: this.dono }; try { tela.setPointerCapture(e.pointerId); } catch (x) { } if (g.dono) g.dono.baixo(e); });
        tela.addEventListener("pointermove", e => { if (!g || e.pointerId !== g.id) return; if (g.dono) return g.dono.move(e); const k = e.pointerType === "touch" ? .0062 : .0042; this.girar.x += (e.clientX - g.x) * k; this.girar.y += (e.clientY - g.y) * k * .8; g.x = e.clientX; g.y = e.clientY; });
        const fim = e => { if (!g || e.pointerId !== g.id) return; const o = g; g = null; if (o.dono) return o.dono.cima(e); if (e.type === "pointerup" && performance.now() - o.t < 350 && Math.hypot(e.clientX - o.x0, e.clientY - o.y0) < 10) this.jogo.tocarTela(e.clientX, e.clientY); }; tela.addEventListener("pointerup", fim); tela.addEventListener("pointercancel", fim); tela.addEventListener("contextmenu", e => e.preventDefault());
        tela.addEventListener("wheel", e => { e.preventDefault(); const j = this.jogo.jogador; j.dist = Math.max(1.6, Math.min(6, j.dist + e.deltaY * .002)); }, { passive: false });
        addEventListener("keydown", e => { if (this.jogo.emVR || this.jogo.painelAberto && e.code !== "Escape") return; if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault(); this.modoPC(); if (e.repeat && !this.dono) return; if (this.dono && this.dono.tecla(e.code, e.repeat)) return; if (e.repeat) return; this.teclas.add(e.code); const f = { Space: () => this.pular = true, KeyE: () => this.jogo.fazer(0), KeyG: () => this.jogo.fazer(1), KeyR: () => this.jogo.girarBloco(), Escape: () => this.jogo.voltar() }[e.code]; if (f) f(); });
        addEventListener("keyup", e => this.teclas.delete(e.code)); addEventListener("blur", () => { this.teclas.clear(); larga(); }); gid("bt-correr").addEventListener("pointerdown", () => { this.correrFixo = !this.correrFixo; gid("bt-correr").setAttribute("aria-pressed", this.correrFixo); }); gid("bt-pular").addEventListener("pointerdown", () => { this.pular = true; }); if (!this.toque) this.modoPC();
    }
    modoPC() { if (document.body.classList.contains("pc")) return; document.body.classList.add("pc"); }
    ler() { const t = this.teclas, x = (t.has("KeyD") || t.has("ArrowRight") ? 1 : 0) - (t.has("KeyA") || t.has("ArrowLeft") ? 1 : 0), y = (t.has("KeyW") || t.has("ArrowUp") ? 1 : 0) - (t.has("KeyS") || t.has("ArrowDown") ? 1 : 0); if (x || y || this.porTecla) { this.mover.set(x, y); this.porTecla = !!(x || y); } this.correr = t.has("ShiftLeft") || t.has("ShiftRight") || !!this.correrFixo || !!this.correrDedo; }
}
