/* =====================================================================
   abpvr — nucleo/pessoa/Estatua.js
   O personagem novo: corpo do Blender Studio (CC0) de uma cor só, como estátua, com cabelo e roupa esculpidos para ele. A pessoa escolhe as cores.
   Usa o mesmo esqueleto e as mesmas animações (herda só o encaixe dos ossos de Pessoa.js); por isso anda, monta e segura armas como o outro. O criador antigo continua inteiro em Pessoa.js.
     eu.novo = { ligado, sexo: "h"|"m", cabelo, roupa, tenis, cor: { corpo, cabelo, cima, baixo, tenis } }   (conferirNovo limpa o que chega de fora)
   Peças: modelos/estatua/h.bin e m.bin, feitos por ferramentas/estatua/. Sem fotos nem texturas: a sombra das dobras vem gravada em cada ponto. Roupa nova = mais uma malha no .bin e uma linha em ROUPAS_NOVAS.
   Está sempre vestido: roupa não pode ser "nenhuma".
   ===================================================================== */
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from "three";
import { Pessoa } from "abpvr/pessoa/Pessoa"; import { ROUPAS_NOVAS } from "abpvr/pessoa/novo";
const RAIZ = new URL("../../modelos/estatua/", import.meta.url).href, V = new URL(import.meta.url).search, BIT = { camiseta: 1, calca: 2, short: 4, vestido: 8, tenis: 16 }, SOLA = .0135, prontos = new Map();
async function baixar(s) {
    const r = await fetch(RAIZ + s + ".bin" + V); if (!r.ok) throw new Error("corpo " + s + ": " + r.status); let b = new Uint8Array(await r.arrayBuffer()); if (b[0] === 0x1f && b[1] === 0x8b) b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
    const n = new DataView(b.buffer).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), i0 = 4 + n, M = {}, nome = o => "mixamorig:" + o; for (const k in H.malhas) {
        const m = H.malhas[k], q = new Uint16Array(b.buffer.slice(i0 + m.pos, i0 + m.pos + m.n * 6)), p = new Float32Array(m.n * 3), luz = b.slice(i0 + m.luz, i0 + m.luz + m.n), cor = new Uint8Array(m.n * 3), uv = new Float32Array(m.n * 2); for (let i = 0; i < m.n; i++) { for (let j = 0; j < 3; j++) { p[i * 3 + j] = m.min[j] + q[i * 3 + j] * m.esc[j]; cor[i * 3 + j] = luz[i]; } uv[i * 2] = (p[i * 3] + p[i * 3 + 2]) * 3; uv[i * 2 + 1] = p[i * 3 + 1] * 3; }
        const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(p, 3)); g.setIndex(new BufferAttribute(new Uint16Array(b.buffer.slice(i0 + m.faces, i0 + m.faces + m.f * 2)), 1)); g.computeVertexNormals(); g.setAttribute("uv", new BufferAttribute(uv, 2)); g.setAttribute("color", new BufferAttribute(cor, 3, true)); g.setAttribute("skinIndex", new BufferAttribute(b.slice(i0 + m.osso, i0 + m.osso + m.n * 4), 4)); g.setAttribute("skinWeight", new BufferAttribute(b.slice(i0 + m.peso, i0 + m.peso + m.n * 4), 4, true)); M[k] = { g, cob: m.cob === undefined ? null : b.slice(i0 + m.cob, i0 + m.cob + m.n) };
    }
    return { M, olhos: H.olhos, bones: H.ossos.map((o, i) => ({ name: nome(o.n), head: [i], tail: [i] })), juntas: H.ossos.flatMap(o => o.p) };
}
const corpo = s => { let p = prontos.get(s); if (!p) { p = baixar(s); prontos.set(s, p); p.catch(() => prontos.delete(s)); } return p; };
/* grão fino do cimento */
let grao = null; function cimento() { if (grao) return grao; const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); g.fillStyle = "#f7f7f7"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 9000; i++) { g.fillStyle = Math.random() < .5 ? "rgba(110,110,110,.055)" : "rgba(255,255,255,.5)"; g.fillRect(Math.random() * 256, Math.random() * 256, 1.2, 1.2); } grao = new CanvasTexture(c); grao.colorSpace = SRGBColorSpace; grao.wrapS = grao.wrapT = RepeatWrapping; grao.anisotropy = 4; return grao; }

export class Estatua extends Pessoa {
    async por(eu) {
        const vez = ++this.vez, o = eu.novo, C = await corpo(o.sexo); if (vez !== this.vez) return false; const velhas = this.malhas; this.malhas = []; this.tex = [];
        try { this.montarNovo(C, o); } catch (e) { this.apagar(this.malhas, []); this.malhas = velhas; throw e; } this.apagar(velhas, []);
        /* tira o corpo que estava antes neste modelo */ const l = []; this.modelo.traverse(x => { if (x.isSkinnedMesh && !this.malhas.includes(x)) l.push(x); }); for (const x of l) x.removeFromParent(); this.eu = eu; return true;
    }
    montarNovo(C, o) {
        const usa = [...ROUPAS_NOVAS[o.roupa][1], ...o.tenis ? ["tenis"] : []], sobe = o.tenis ? SOLA : 0, X = Float32Array.from(C.juntas, (x, i) => i % 3 === 1 ? x + sobe : x), S = this.esqueleto({ M: { bones: C.bones } }, X); this.modelo.userData.olhos = C.olhos + sobe;
        const poe = (k, cor, tira = 0) => {
            const { g: G, cob } = C.M[k], g = G.clone(); if (sobe) g.translate(0, sobe, 0); if (tira) { const f = G.index.array, l = []; for (let i = 0; i < f.length; i += 3) if (!(cob[f[i]] & tira && cob[f[i + 1]] & tira && cob[f[i + 2]] & tira)) l.push(f[i], f[i + 1], f[i + 2]); g.setIndex(l); }
            const pano = k !== "corpo" && !k.startsWith("cab_"); this.malha(g, new MeshStandardMaterial({ color: new Color(cor), map: cimento(), vertexColors: true, roughness: .92, metalness: 0, envMapIntensity: .55, side: pano ? DoubleSide : 0 }), S, k);
        };
        poe("corpo", o.cor.corpo, usa.reduce((s, k) => s | BIT[k], 0)); if (o.cabelo !== "nenhum") poe("cab_" + o.cabelo, o.cor.cabelo); for (const k of usa) poe(k, o.cor[k === "tenis" ? "tenis" : k === "calca" || k === "short" ? "baixo" : "cima"]);
    }
}
