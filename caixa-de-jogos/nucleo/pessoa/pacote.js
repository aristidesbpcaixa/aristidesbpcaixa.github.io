/* =====================================================================
   caixa de jogos — nucleo/pessoa/pacote.js
   Lê as peças das pessoas (modelos/pessoas): corpo, formas, peles, olhos, cabelos e roupas do MakeHuman (CC0). Só baixa o que cada pessoa usa.
   Adaptado do humanforge (MIT, Copyright (c) 2026 humanforge contributors; ver lib/LICENCAS.txt).
     const P = await pacote();  P.forma(pesos, saida)  P.peca("hair-bob02")  P.textura("skins/…", grande)
   ===================================================================== */
import { TextureLoader, SRGBColorSpace, NoColorSpace, RepeatWrapping } from "three";
const RAIZ = new URL("../../modelos/pessoas/", import.meta.url).href, V = "?p=1", TIPOS = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, LE = { 5120: "getInt8", 5121: "getUint8", 5122: "getInt16", 5123: "getUint16", 5125: "getUint32", 5126: "getFloat32" }, QTD = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
async function baixar(nome) {
    const r = await fetch(RAIZ + nome + V); if (!r.ok) throw new Error(nome + ": " + r.status); const b = new Uint8Array(await r.arrayBuffer()); if (b[0] !== 0x1f || b[1] !== 0x8b) return b.buffer;
    return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}
export const real = a => { if (a.d instanceof Float32Array) return a.d; const m = a.norma ? { 1: a.d instanceof Int8Array ? 127 : 255, 2: a.d instanceof Int16Array ? 32767 : 65535 }[a.d.BYTES_PER_ELEMENT] || 1 : 1, r = new Float32Array(a.d.length); for (let i = 0; i < r.length; i++) r[i] = m > 1 ? Math.max(-1, a.d[i] / m) : a.d[i]; return r; };
export const curto = a => a.d instanceof Uint16Array ? a.d : Uint16Array.from(a.d);
/* a primeira malha de um .glb: { a: { NOME: { d, n, norma } }, faces } */
function lerGlb(buf) {
    const v = new DataView(buf); if (v.getUint32(0, true) !== 0x46546c67) throw new Error("não é GLB"); const n = v.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))), ini = 28 + n;
    const ler = i => { const a = J.accessors[i], b = J.bufferViews[a.bufferView], T = TIPOS[a.componentType], q = QTD[a.type], d = new T(a.count * q), s = ini + (b.byteOffset || 0) + (a.byteOffset || 0), B = T.BYTES_PER_ELEMENT, passo = b.byteStride || q * B; if (passo === q * B && s % B === 0) d.set(new T(buf, s, a.count * q)); else for (let e = 0; e < a.count; e++) for (let k = 0; k < q; k++) d[e * q + k] = v[LE[a.componentType]](s + e * passo + k * B, true); return { d, n: q, norma: !!a.normalized }; };
    const p = J.meshes[0].primitives[0], a = {}; for (const k in p.attributes) a[k] = ler(p.attributes[k]); return { a, faces: ler(p.indices).d };
}
/* os números vêm como diferença do anterior, com os bytes separados */
const soma16 = (b, em, n, sinal) => { const o = sinal ? new Int16Array(n) : new Uint16Array(n); let s = 0; for (let i = 0; i < n; i++) o[i] = s = s + (b[em + i] | b[em + n + i] << 8) & 0xffff; return o; }, soma8 = (b, em, n) => { const o = new Int16Array(n); let s = 0; for (let i = 0; i < n; i++) { s = s + b[em + i] & 0xff; o[i] = s > 127 ? s - 256 : s; } return o; };

let um = null; export function pacote() { return um || (um = abrir().catch(e => { um = null; throw e; })); }
async function abrir() {
    const M = await (await fetch(RAIZ + "manifest.json" + V)).json(), [bin, corpo] = await Promise.all([baixar(M.shapes.file), baixar(M.body.file).then(lerGlb)]), b = new Uint8Array(bin), N = M.vertexCount, S = M.shapes, base = new Float32Array(N * 3), formas = new Map(), pecas = new Map(), tex = new Map(), lista = new Map(M.proxies.map(p => [p.kind + "-" + p.id, p])), carrega = new TextureLoader();
    for (let k = 0; k < 3; k++) { const q = soma16(b, S.baseOffset + k * N * 2, N); for (let i = 0; i < N; i++) base[i * 3 + k] = S.baseMin[k] + q[i] * S.baseScale[k]; }
    for (const m of S.morphs) { const d = new Int16Array(m.count * 3); let em = m.offset + m.count * 2; for (let k = 0; k < 3; k++) { const v = m.bits === 8 ? soma8(b, em, m.count) : soma16(b, em, m.count, true); em += m.count * (m.bits === 8 ? 1 : 2); for (let i = 0; i < m.count; i++) d[i * 3 + k] = v[i]; } formas.set(m.name, { i: soma16(b, m.offset, m.count), d, e: m.scale }); }
    return {
        M, base, corpo, lista,
        /* soma as formas: pesos = { nome: quanto } */
        forma(pesos, o = new Float32Array(base.length), zero = false) { if (zero) o.fill(0); else o.set(base); for (const n in pesos) { const m = formas.get(n), w = pesos[n]; if (!m || Math.abs(w) < 1e-4) continue; const s = m.e * w; for (let i = 0; i < m.i.length; i++) { const j = m.i[i] * 3; o[j] += m.d[i * 3] * s; o[j + 1] += m.d[i * 3 + 1] * s; o[j + 2] += m.d[i * 3 + 2] * s; } } return o; },
        peca(id) { let p = pecas.get(id); if (!p) { p = baixar(lista.get(id).file).then(lerGlb); pecas.set(id, p); p.catch(() => pecas.delete(id)); } return p; },
        /* quem pega uma textura devolve com larga(): quando ninguém usa, ela sai da memória da placa */
        textura(nome, ladrilho) { let t = tex.get(nome); if (!t) { t = carrega.loadAsync(RAIZ + nome + ".webp" + V).then(x => { x.colorSpace = nome.endsWith("_n") ? NoColorSpace : SRGBColorSpace; x.flipY = false; x.anisotropy = 6; if (ladrilho) x.wrapS = x.wrapT = RepeatWrapping; x.userData = { n: 0 }; x.needsUpdate = true; return x; }); tex.set(nome, t); t.catch(() => tex.delete(nome)); } return t; }
    };
}
export const pega = t => { if (t) t.userData.n++; return t; }, larga = t => { if (t && --t.userData.n <= 0) { t.userData.n = 0; t.dispose(); } };
/* a miniatura de cada peça, para os botões */
export const miniatura = nome => RAIZ + "previews/" + nome + ".webp" + V;
