/* =====================================================================
   caixa de jogos — nucleo/Mapa.js
   O mapa na parede: o mesmo objeto em todos os ambientes, sempre perto de onde a pessoa chega. Escolher um lugar nele leva a pessoa até lá (Viagem.js).
   VR: apontar e fazer a pinça, ou tocar com o dedo. Celular e PC: tocar no lugar, ou o botão "Abrir o mapa" (a mesma lista, em letras grandes).
   Mostra onde a pessoa está e onde estão os amigos.
   ===================================================================== */
import { Mesh, BoxGeometry, PlaneGeometry, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, Vector3 } from "three";
import { Bloco } from "cj/Bloco"; import { DESTINOS, EM_BREVE } from "cj/destinos"; import { liso } from "cj/Modelar";
const L = 2.3, H = 1.6, W = 1150, A = 800, COL = 4, X0 = 24, Y0 = 92, CW = 268, CH = 176, G = 10, v = new Vector3(), w = new Vector3();
export class Mapa extends Bloco {
    static fixo = true; static id = "mapa"; static nome = "Mapa"; static area = { x0: -L / 2, x1: L / 2, z0: -.1, z1: .1 };
    async montar() {
        const c = document.createElement("canvas"); c.width = W; c.height = A; this.g = c.getContext("2d"); this.tx = new CanvasTexture(c); this.tx.colorSpace = SRGBColorSpace; this.tx.anisotropy = 4;
        this.folha = new Mesh(new PlaneGeometry(L, H), new MeshBasicMaterial({ map: this.tx, toneMapped: false, fog: false })); this.folha.position.z = .035; const f = new Mesh(new BoxGeometry(L + .1, H + .1, .06), liso(0x4a2c1a, .6)); this.pes = [-1, 1].map(s => { const p = new Mesh(new BoxGeometry(.07, 1.6, .07), f.material); p.position.set(s * (L / 2 - .1), -.75, -.02); return p; }); this.raiz.add(f, this.folha, ...this.pes); this.raiz.position.y = 1.5; this.dedo = new Map();
    }
    /* giro = para onde a frente do mapa olha; em pé no chão a céu aberto, na parede dentro de casa */
    por(x, z, giro) { this.raiz.position.set(x, 1.5, z); this.raiz.rotation.y = giro; this.raiz.updateMatrixWorld(true); const f = this.jogo.viagem.agora.classe.fechado; for (const p of this.pes) p.visible = !f; this.obstaculos = f ? [] : [[-L / 2, L / 2, -.12, .12]]; this.sobre = null; this.antes = ""; }
    desenhar() {
        const J = this.jogo, onde = J.amigos.onde(), k = J.viagem.id + "|" + this.sobre + "|" + JSON.stringify(onde); if (k === this.antes) return; this.antes = k; const g = this.g, fonte = (t, p = "bold") => { g.font = p + " " + t + "px system-ui,'Segoe UI Emoji','Noto Color Emoji',sans-serif"; };
        g.fillStyle = "#16242c"; g.fillRect(0, 0, W, A); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffd98a"; fonte(46); g.fillText("Para onde vamos?", W / 2, 50);
        DESTINOS.forEach((d, i) => { const x = X0 + (i % COL) * (CW + G), y = Y0 + (i / COL | 0) * (CH + G), aqui = d.id === J.viagem.id, s = this.sobre === d.id; g.fillStyle = aqui ? "#d9a13a" : s ? "#3d7d9a" : "#264452"; g.beginPath(); g.roundRect(x, y, CW, CH, 22); g.fill(); if (s && !aqui) { g.strokeStyle = "#ffe9b8"; g.lineWidth = 6; g.stroke(); } g.fillStyle = aqui ? "#1c1406" : "#fff6e2"; fonte(70, ""); g.fillText(d.icone, x + CW / 2, y + 62); fonte(31); g.fillText(d.nome, x + CW / 2, y + 125, CW - 16); const t = aqui ? "Você está aqui" : (onde[d.id] || []).join(", "); if (t) { g.fillStyle = aqui ? "#4a3508" : "#8fe6a8"; fonte(21); g.fillText(t, x + CW / 2, y + 156, CW - 16); } });
        g.fillStyle = "#9fb6bf"; fonte(23, ""); const li = [""]; for (const n of EM_BREVE) { const u = li[li.length - 1], t = u ? u + " · " + n : "Em breve: " + n; if (g.measureText(t).width > W - 60) li.push(n); else li[li.length - 1] = t; } li.forEach((t, i) => g.fillText(t, W / 2, 692 + i * 32)); this.tx.needsUpdate = true;
    }
    /* que lugar está neste ponto da folha (metros a partir do centro) */
    em(x, y) { const X = (x / L + .5) * W, Y = (.5 - y / H) * A, d = DESTINOS.find((_, i) => { const a = X0 + (i % COL) * (CW + G), b = Y0 + (i / COL | 0) * (CH + G); return X >= a && X <= a + CW && Y >= b && Y <= b + CH; }); return d ? d.id : null; }
    ir(id) { if (id && !this.jogo.partida && !this.jogo.painelAberto) { this.jogo.som.clique(); this.jogo.viagem.ir(id); return true; } return false; }
    tocado(r) { const h = r.intersectObject(this.folha)[0]; return !!h && h.distance < 9 && this.ir(this.em(h.uv.x * L - L / 2, h.uv.y * H - H / 2)); }
    apontado(h) {
        const o = this.raiz.worldToLocal(v.copy(h.origem)), d = this.direcaoLocal(h.aponta, w); h.noMapa = null; if (this.jogo.partida || o.z < .05 || d.z > -.05) return null; const t = (.035 - o.z) / d.z, x = o.x + d.x * t, y = o.y + d.y * t; if (t > 7 || Math.abs(x) > L / 2 || Math.abs(y) > H / 2) return null; h.noMapa = this.em(x, y); this.passou = h.noMapa || this.passou; this.quando = this.jogo.t; return t;
    }
    pegar(h) { return h.noMapa && this.ir(h.noMapa) ? { mexer() { }, soltar() { }, perdeu() { } } : null; }
    acoes(p) { return p.z > -.3 && Math.hypot(p.x, p.z) < 2.6 ? [{ texto: "Abrir o mapa", faz: () => this.jogo.mapa() }] : []; }
    animar() {
        const J = this.jogo; if (J.viagem.indo) return; this.sobre = J.emVR && this.quando !== undefined && J.t - this.quando < .1 ? this.passou : null;
        if (J.emVR && !J.partida) for (const h of J.maos.lista) { if (!h.ativa) continue; const o = this.raiz.worldToLocal(v.copy(h.ponta)), a = this.dedo.get(h), dentro = Math.abs(o.x) < L / 2 && Math.abs(o.y) < H / 2 && o.z > -.08 && o.z < .2; if (dentro) { this.passou = this.sobre = this.em(o.x, o.y); if (a > .05 && o.z <= .05) { this.dedo.delete(h); h.vibrar(.5, 30); if (this.ir(this.sobre)) return; } this.dedo.set(h, o.z); } else this.dedo.delete(h); } this.desenhar();
    }
}
