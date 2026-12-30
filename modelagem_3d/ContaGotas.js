/* =====================================================================
   modelagem_3d — ContaGotas.js
   Descobre a cor do que está na tela. A cor que vale é a do material (tinta, tecido, pele), sem a sombra e a luz da cena.
     const g = new ContaGotas(palco, () => raiz, nomeDaPeca, aviso);
     g.pegar(f)   espera um toque no personagem, mostra a cor com a referência dela e chama f(hex)
     g.modo(f)    a ferramenta para palco.ferramenta: lê a cada toque. f({ hex, n, igual, peca })
   ===================================================================== */
import { Color, Raycaster } from "three"; import { maisPerto, letra } from "modelagem/cores";
const raio = new Raycaster(), LADO = 7; let tela = null;
/* a cor do meio de um quadradinho da pintura: ignora o grão do tecido */
function daPintura(t, uv) {
    const i = t.image, L = i && (i.width || i.naturalWidth), A = i && (i.height || i.naturalHeight); if (!L || !A) return null; if (!tela) { tela = document.createElement("canvas"); tela.width = tela.height = LADO; } const g = tela.getContext("2d", { willReadFrequently: true }), volta = v => v - Math.floor(v), x = Math.floor(volta(uv.x) * L), y = Math.floor((t.flipY ? 1 - volta(uv.y) : volta(uv.y)) * A), m = LADO >> 1;
    g.clearRect(0, 0, LADO, LADO); g.drawImage(i, Math.max(0, Math.min(L - LADO, x - m)), Math.max(0, Math.min(A - LADO, y - m)), LADO, LADO, 0, 0, LADO, LADO); const d = g.getImageData(0, 0, LADO, LADO).data; return [0, 1, 2].map(k => { const l = []; for (let j = k; j < d.length; j += 4) l.push(d[j]); return l.sort((a, b) => a - b)[l.length >> 1]; });
}
export class ContaGotas {
    constructor(palco, raiz, nome, aviso) { Object.assign(this, { palco, raiz, nome, aviso }); }
    ler(x, y) {
        const { o, d } = this.palco.raioMundo(x, y); raio.set(o, d); const vis = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, r = this.raiz(); r.updateMatrixWorld(true); r.traverse(o => { if (o.isSkinnedMesh) o.boundingSphere = o.boundingBox = null; }); const h = raio.intersectObject(r, true).find(h => h.object.isMesh && vis(h.object)); if (!h) return null;
        const m = [].concat(h.object.material)[h.face && h.face.materialIndex || 0] || h.object.material, c = m.color ? m.color.clone() : new Color("#ffffff"); if (m.map && !m.map.userData.neutra && h.uv) { const q = daPintura(m.map, h.uv); if (q) c.multiply(new Color().setRGB(...q.map(v => v / 255), "srgb")); }
        /* o spray por cima da roupa ou do cabelo */ const T = h.object.geometry.attributes.tinta, f = m.userData.tinta; if (T && f && h.barycoord) { const W = f.image.width, A = f.image.height, k = [h.face.a, h.face.b, h.face.c], b = h.barycoord.toArray(), at = j => k.reduce((s, v, i) => s + T.array[v * 2 + j] * b[i], 0), [r, g, z, a] = f.image.getContext("2d").getImageData(Math.floor(at(0) * W), Math.floor((1 - at(1)) * A), 1, 1).data; if (a) { const s = parseInt(c.getHexString(), 16), M = [s >> 16, s >> 8 & 255, s & 255].map((v, i) => (v * (255 - a) + [r, g, z][i] * a) / 255 / 255); c.setRGB(...M, "srgb"); } }
        const hex = "#" + c.getHexString(), z = maisPerto(hex), igual = z.longe <= 9; return { hex: igual ? z.hex : hex, n: z.n, igual, perto: z.hex, peca: this.nome(h.object) };
    }
    texto(r) { return r.igual ? "Nº " + r.n + " · " + r.hex : r.hex + " · parecida com a Nº " + r.n; }
    /* o cartão com a cor achada */
    mostra(r) { if (this.palco.vr) return this.aviso(r.peca + ": " + this.texto(r)); const av = document.getElementById("aviso"); if (av) av.className = ""; let e = document.getElementById("cor-vista"); if (!e) { e = document.createElement("div"); e.id = "cor-vista"; e.setAttribute("role", "status"); document.body.append(e); } e.textContent = ""; const i = document.createElement("i"), t = document.createElement("span"), b = document.createElement("button"); i.style.background = r.hex; i.style.color = letra(r.hex); i.textContent = r.igual ? r.n : "?"; t.textContent = r.peca + "\n" + this.texto(r); b.type = "button"; b.textContent = "✕"; b.setAttribute("aria-label", "Fechar"); b.onclick = () => this.some(); e.append(i, t, b); }
    some() { const e = document.getElementById("cor-vista"); if (e) e.remove(); }
    modo(f) { let q = null; const pos = (x, y) => { q = [x, y]; }; return { comeca: pos, move: pos, cancela() { q = null; }, fim: () => { if (!q) return; const r = this.ler(...q); if (!r) return this.aviso("Toque em cima do personagem."); this.mostra(r); f(r); } }; }
    pegar(f) { const p = this.palco, antes = p.ferramenta; this.aviso("Toque no personagem, na cor que você quer."); const m = this.modo(r => { p.ferramenta = antes; f(r.hex); }); p.ferramenta = m; }
}
