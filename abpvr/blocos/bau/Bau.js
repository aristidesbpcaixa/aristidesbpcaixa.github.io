/* =====================================================================
   abpvr — blocos/bau/Bau.js
   O baú: guarda todos os blocos do catálogo. É um bloco como os outros, mas fixo (não vai para dentro dele mesmo).
   Celular e PC: abre uma lista. VR: encoste a mão ou aponte e faça a pinça; os cubinhos flutuam em cima e saem com a pinça.
   ===================================================================== */
import { Group, Mesh, MeshStandardMaterial, RoundedBoxGeometry, CylinderGeometry, BoxGeometry, CanvasTexture, SRGBColorSpace, RepeatWrapping, Vector3, Sphere } from "three";
import { Bloco } from "abpvr/Bloco"; import { cubinho, aoTocar } from "abpvr/Jogo";

export function madeira(cor, veio, n = 512) { const c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d"); g.fillStyle = cor; g.fillRect(0, 0, n, n); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) { const y = r() * n, a = 1 + r() * 5, k = r() * 6; g.strokeStyle = veio; g.globalAlpha = .04 + r() * .16; g.lineWidth = .6 + r() * 2.2; g.beginPath(); for (let x = 0; x <= n; x += 16) g.lineTo(x, y + Math.sin(x / n * 6.283 + k) * a); g.stroke(); } g.globalAlpha = 1; const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8; return t; }
/* em fileiras de quatro, a de trás mais alta */
const POR = 4, lugarMini = (i, n) => { const f = Math.floor(i / POR), nf = Math.min(POR, n - f * POR); return new Vector3((i % POR - (nf - 1) / 2) * .36, .86 + f * .36, .14 - f * .16); };
const v = new Vector3();
export class Bau extends Bloco {
    static id = "bau"; static nome = "Baú"; static icone = "🧰"; static fixo = true; static area = { x0: -.75, x1: .75, z0: -.45, z1: .45 };
    async montar() {
        const mad = new MeshStandardMaterial({ map: madeira("#6b4526", "#2a1608"), roughness: .7 }), fer = new MeshStandardMaterial({ color: 0x3a3d42, metalness: .9, roughness: .42 }), our = new MeshStandardMaterial({ color: 0xc99a3a, metalness: 1, roughness: .32 }), dentro = new MeshStandardMaterial({ color: 0x1a0f08, roughness: 1 }), poe = (g, m, x, y, z, pai = this.raiz) => { const o = new Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; pai.add(o); return o; };
        const L = 1.1, P = .62, A = .46; poe(new RoundedBoxGeometry(L, .06, P, 2, .015), mad, 0, .03, 0); for (const s of [-1, 1]) { poe(new RoundedBoxGeometry(L, A, .05, 2, .012), mad, 0, A / 2, s * (P / 2 - .025)); poe(new RoundedBoxGeometry(.05, A, P, 2, .012), mad, s * (L / 2 - .025), A / 2, 0); } poe(new BoxGeometry(L - .1, .02, P - .1), dentro, 0, .07, 0);
        for (const x of [-.38, 0, .38]) { poe(new BoxGeometry(.07, A + .01, .012), fer, x, A / 2, P / 2 + .004); poe(new BoxGeometry(.07, A + .01, .012), fer, x, A / 2, -P / 2 - .004); } for (const sx of [-1, 1]) for (const sz of [-1, 1]) poe(new RoundedBoxGeometry(.06, A + .02, .06, 2, .01), fer, sx * (L / 2 - .015), A / 2, sz * (P / 2 - .015));
        const T = this.tampa = new Group(); T.position.set(0, A, -P / 2); this.raiz.add(T); const meio = (r, l, c) => new CylinderGeometry(r, r, l, 28, 1, c, 0, Math.PI).rotateZ(Math.PI / 2); poe(meio(P / 2, L, false), mad, 0, .01, P / 2, T); poe(new BoxGeometry(L - .02, .02, P - .02), dentro, 0, .005, P / 2, T);
        for (const x of [-.38, 0, .38]) { const f = meio(P / 2 + .008, .07, false); poe(f, fer, x, .01, P / 2, T); } poe(new RoundedBoxGeometry(.13, .15, .03, 2, .01), our, 0, -.02, P + .012, T);
        this.obstaculos = [[-L / 2, L / 2, -P / 2, P / 2]]; this.aberto = false; this.k = 0; this.minis = this.jogo.catalogo.map((C, i, l) => { const m = cubinho(C); m.userData.lugar = lugarMini(i, l.length); m.visible = false; this.raiz.add(m); return { C, m }; });
    }
    acoes(p) { return Math.hypot(p.x, p.z) < 1.9 ? [{ texto: "Abrir o baú", faz: () => this.abrir() }] : []; }
    abrir(lista = true) {
        this.aberto = true; this.jogo.som.nota(140, 220, .35, "sawtooth", .05); if (!lista) return; this.jogo.painel({ nome: "Baú", faz: cx => { const P = this.jogo.provador; if (P && !this.jogo.partida) { const b = document.createElement("button"); b.type = "button"; b.className = "opcao"; b.textContent = "Meu personagem"; const s = document.createElement("small"); s.textContent = "Corpo, rosto e roupa"; b.append(s); aoTocar(b, () => { this.jogo.painel(null); P.jogar(); }); cx.append(b); } for (const { C } of this.minis) { const n = this.jogo.quantos(C), b = document.createElement("button"); b.type = "button"; b.className = "cartao"; b.disabled = n >= C.limite; const f = document.createElement("img"); f.className = "ic"; f.alt = ""; f.src = this.jogo.retrato(C); b.append(f); for (const [t, c, x] of [ ["b", "", C.nome], ["span", "tx", C.descricao], ["span", "qt", "No mapa: " + n + " de " + C.limite]]) { const e = document.createElement(t); e.className = c; e.textContent = x; b.append(e); } aoTocar(b, () => { this.jogo.painel(null); this.jogo.levar(C); }); cx.append(b); } } });
    }
    painelMudou(aberta) { if (!this.jogo.emVR) this.aberto = aberta; }
    tocado(r) { this.paraMundo(v.set(0, .4, 0), v); if (r.ray.origin.distanceTo(v) > 9 || !r.ray.intersectsSphere(new Sphere(v, .5))) return false; if (this.jogo.jogador.pos.distanceTo(this.raiz.position) > 3) { this.jogo.aviso("Chegue mais perto do baú."); return true; } this.abrir(); return true; }
    animar(dt, t) { this.k += ((this.aberto ? 1 : 0) - this.k) * (1 - Math.exp(-dt * 7)); this.tampa.rotation.x = -1.75 * this.k; for (const { m } of this.minis) { m.visible = this.k > .35 && this.jogo.emVR && m !== this.fora; if (m.visible) { m.position.copy(m.userData.lugar); m.position.y = .3 + (m.userData.lugar.y - .3) * this.k + Math.sin(t * 2) * .015; m.rotation.y = t * .7; } } if (this.jogo.emVR && this.aberto && !this.fora && this.jogo.jogador.pos.distanceTo(this.raiz.position) > 4) this.aberto = false; }
    /* distância do raio da mão até uma bola de raio r em volta de p (mundo), ou null */
    raioAte(h, p, r) { v.copy(p).sub(h.origem); const d = v.dot(h.aponta); return d > 0 && d < 3.2 && v.lengthSq() - d * d < r * r ? d : null; }
    apontado(h) { if (this.aberto) for (const { m } of this.minis) { const d = m.visible && this.raioAte(h, m.getWorldPosition(new Vector3()), .16); if (d) return d; } return this.aberto ? null : this.raioAte(h, this.paraMundo(new Vector3(0, .42, 0)), .42); }
    pegar(h) {
        const p = new Vector3(); if (this.aberto) for (const o of this.minis.slice().sort((a, b) => a.m.getWorldPosition(v).distanceTo(h.pinca) - b.m.getWorldPosition(v).distanceTo(h.pinca))) { if (!o.m.visible) continue; o.m.getWorldPosition(p); if (h.pinca.distanceTo(p) < .17 || this.raioAte(h, p, .16)) { const l = this.jogo.levar(o.C); if (!l) return null; l.vr = h; const m = this.fora = cubinho(o.C); m.scale.setScalar(.45); this.jogo.cena.add(m); this.jogo.aviso("Segure, aponte para o chão e abra os dedos para soltar.");
            const fim = () => { m.removeFromParent(); this.fora = null; }; return { mexer: () => { m.position.copy(h.pinca); m.quaternion.identity(); }, soltar: () => { fim(); if (!this.jogo.soltar()) this.jogo.largar(); }, perdeu: () => { fim(); this.jogo.largar(); } }; } }
        this.paraMundo(p.set(0, .42, 0), p); if (h.pinca.distanceTo(p) < .6 || !this.aberto && this.raioAte(h, p, .42)) { if (this.aberto) this.aberto = false; else this.abrir(false); } return null;
    }
}
