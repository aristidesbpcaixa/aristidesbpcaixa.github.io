/* modelagem_3d — corpo/malha.js: lê os arquivos do personagem novo e das roupas (modelos/estatua, modelos/roupas), feitos por ferramentas/estatua/empacota.py.
   ler(caminho) -> { H: cabeçalho, malhas: { nome: { p, faces, oss, pes, luz, orelha, cobre } } }   orelha = quanto cada ponto é orelha (só no corpo)   cobre = quais pontos do corpo ficam embaixo desta roupa
   geometria(malha, pontos) -> BufferGeometry com sombra gravada e pronta para o esqueleto */
import { BufferAttribute, BufferGeometry } from "three";
const RAIZ = new URL("../modelos/", import.meta.url).href, V = new URL(import.meta.url).search, prontos = new Map();
export function ler(caminho) { let p = prontos.get(caminho); if (!p) { p = baixar(caminho); prontos.set(caminho, p); p.catch(() => prontos.delete(caminho)); } return p; }
async function baixar(caminho) {
    const r = await fetch(RAIZ + caminho + ".bin" + V); if (!r.ok) throw new Error(caminho + ": " + r.status); let b = new Uint8Array(await r.arrayBuffer()); if (b[0] === 0x1f && b[1] === 0x8b) b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
    const n = new DataView(b.buffer).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), i0 = 4 + n, malhas = {}, u16 = (i, n) => new Uint16Array(b.buffer.slice(i0 + i, i0 + i + n * 2)), u8 = (i, n) => b.slice(i0 + i, i0 + i + n);
    for (const k in H.malhas) { const m = H.malhas[k], q = u16(m.pos, m.n * 3), p = new Float32Array(m.n * 3), pes = new Float32Array(m.n * 4), pb = u8(m.peso, m.n * 4); for (let i = 0; i < p.length; i++) p[i] = m.min[i % 3] + q[i] * m.esc[i % 3]; for (let i = 0; i < pes.length; i++) pes[i] = pb[i] / 255; malhas[k] = { p, faces: u16(m.faces, m.f), oss: u8(m.osso, m.n * 4), pes, luz: u8(m.luz, m.n), orelha: m.orelha === undefined ? null : u8(m.orelha, m.n), cobre: m.cobre === undefined ? null : b.slice(i0 + m.cobre) }; } return { H, malhas };
}
/* pontos repetidos na emenda do pano ficam com a mesma luz: junta = de que ponto cada um veio */
export function emendar(g, junta) { const a = g.attributes.normal.array, s = new Float32Array((junta.reduce((m, q) => Math.max(m, q), 0) + 1) * 3); junta.forEach((q, i) => { for (let j = 0; j < 3; j++) s[q * 3 + j] += a[i * 3 + j]; }); junta.forEach((q, i) => { const x = s[q * 3], y = s[q * 3 + 1], z = s[q * 3 + 2], l = Math.hypot(x, y, z) || 1; a[i * 3] = x / l; a[i * 3 + 1] = y / l; a[i * 3 + 2] = z / l; }); }
export function geometria(m, p = m.p, faces = m.faces) {
    const n = m.luz.length, g = new BufferGeometry(); if (!m.cor) { m.cor = new Uint8Array(n * 3); m.uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { m.cor[i * 3] = m.cor[i * 3 + 1] = m.cor[i * 3 + 2] = m.luz[i]; m.uv[i * 2] = (m.p[i * 3] + m.p[i * 3 + 2]) * 3; m.uv[i * 2 + 1] = m.p[i * 3 + 1] * 3; } }
    g.setAttribute("position", new BufferAttribute(p, 3)); g.setIndex(new BufferAttribute(m.faces, 1)); g.computeVertexNormals(); if (m.junta) emendar(g, m.junta); if (faces !== m.faces) g.setIndex(faces); g.setAttribute("uv", new BufferAttribute(m.uv, 2)); g.setAttribute("color", new BufferAttribute(m.cor, 3, true)); g.setAttribute("skinIndex", new BufferAttribute(m.oss, 4)); g.setAttribute("skinWeight", new BufferAttribute(m.pes, 4)); if (m.tin) g.setAttribute("tinta", new BufferAttribute(m.tin, 2)); return g;
}
