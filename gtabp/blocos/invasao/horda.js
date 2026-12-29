/* =====================================================================
   gtabp — blocos/invasao/horda.js
   Desenha dezenas de zumbis de uma vez. Cada tipo é uma malha só (modelos/zumbis/, feita por ferramentas/fazer_zumbis.js); as animações já vêm prontas numa tabela de ossos por quadro, lida pela placa de vídeo.
     const h = await Horda.abrir(); h.montar(pai, maximo)
     h.por(lista, olho, sombra)   lista = [{ tipo, x, y, z, r, clip, q: segundos, tam, dor }]; olho = lugar da câmera nas medidas do pai
     h.cabeca(z, saida)           onde está a cabeça dele agora     h.altura(z)
   clips: parado, andar, correr, golpe, cai, nasce, a 30 quadros por segundo.
   ===================================================================== */
import { InstancedMesh, BufferGeometry, BufferAttribute, InstancedBufferAttribute, DataTexture, RGBAFormat, HalfFloatType, NearestFilter, MeshStandardMaterial, MeshDepthMaterial, MeshBasicMaterial, RGBADepthPacking, TextureLoader, SRGBColorSpace, CircleGeometry, Matrix4, Quaternion, Vector3, Color, DoubleSide, DynamicDrawUsage, CanvasTexture } from "three";
const V = new URL(import.meta.url).search, RAIZ = new URL("../../modelos/zumbis/", import.meta.url).href, M = new Matrix4(), Q = new Quaternion(), P = new Vector3(), E = new Vector3(), Y = new Vector3(0, 1, 0), C = new Color(), FPS = 30, PERTO = 9;
/* a pele acompanha os ossos do quadro de cada um */
const OSSOS = `attribute float quadro;uniform sampler2D tOssos;
mat4 ossoQ(float b){int x=int(b)*3,y=int(quadro);vec4 a=texelFetch(tOssos,ivec2(x,y),0),c=texelFetch(tOssos,ivec2(x+1,y),0),d=texelFetch(tOssos,ivec2(x+2,y),0);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
mat4 peleQ(){return ossoQ(ossos.x)*pesos.x+ossoQ(ossos.y)*pesos.y+ossoQ(ossos.z)*pesos.z+ossoQ(ossos.w)*pesos.w;}
attribute vec4 ossos;attribute vec4 pesos;`.split("\n").sort((a, b) => b.startsWith("attribute vec4") - a.startsWith("attribute vec4")).join("\n");
const comOssos = (m, t) => { m.onBeforeCompile = s => { s.uniforms.tOssos = { value: t }; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + OSSOS).replace("#include <beginnormal_vertex>", "mat4 pQ=peleQ();vec3 objectNormal=mat3(pQ)*normal;").replace("#include <begin_vertex>", (s.vertexShader.includes("#include <beginnormal_vertex>") && !/ifdef USE_DISPLACEMENTMAP\s+#include <beginnormal_vertex>/.test(s.vertexShader) ? "" : "mat4 pQ=peleQ();") + "vec3 transformed=(pQ*vec4(position*tamP+minP,1.)).xyz;").replace("void main() {", "uniform vec3 tamP,minP;\nvoid main() {"); s.uniforms.tamP = { value: m.userData.tam }; s.uniforms.minP = { value: m.userData.min }; }; m.customProgramCacheKey = () => "kit-horda" + m.type; return m; };

let um = null;
export class Horda {
    static abrir() { return um || (um = Horda.ler().catch(e => { um = null; throw e; })); }
    static async ler() {
        const r = await fetch(RAIZ + "malhas.bin" + V); if (!r.ok) throw new Error("zumbis: " + r.status); let buf = await r.arrayBuffer(); const u = new Uint8Array(buf); if (u[0] === 0x1f && u[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
        const n = new DataView(buf).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), b0 = 4 + n, L = new TextureLoader(), D = (T, em, q) => new T(buf.slice(b0 + em, b0 + em + q * T.BYTES_PER_ELEMENT)); J.clips.fim = 0;
        const tipos = await Promise.all(J.tipos.map(async (t, i) => {
            const map = await L.loadAsync(RAIZ + i + ".webp" + V); map.flipY = false; map.colorSpace = SRGBColorSpace; map.anisotropy = 4; const w = J.ossos * 3, to = new DataTexture(D(Uint16Array, t.qd, w * t.quadros * 4), w, t.quadros, RGBAFormat, HalfFloatType); to.minFilter = to.magFilter = NearestFilter; to.needsUpdate = true;
            const at = { position: new BufferAttribute(D(Uint16Array, t.pos, t.n * 4), 4, true), normal: new BufferAttribute(D(Int8Array, t.nor, t.n * 4), 4, true), uv: new BufferAttribute(D(Uint16Array, t.uv, t.n * 2), 2, true), ossos: new BufferAttribute(D(Uint8Array, t.si, t.n * 4), 4), pesos: new BufferAttribute(D(Uint8Array, t.sw, t.n * 4), 4, true) }; return { map, to, at, lods: t.lods.map(([em, q]) => new BufferAttribute(D(Uint16Array, em, q), 1)), cab: t.cab, olhos: t.olhos, min: new Vector3(...t.mi), tam: new Vector3(...t.ma).sub(new Vector3(...t.mi)) };
        })); const h = new Horda(); h.clips = J.clips; h.tipos = tipos; return h;
    }
    montar(pai, max) {
        this.desmontar(); this.max = max; this.pai = pai; this.malhas = this.tipos.map(t => t.lods.map((ind, l) => {
            const g = new BufferGeometry(); for (const k in t.at) g.setAttribute(k, t.at[k]); g.setIndex(ind); const q = new InstancedBufferAttribute(new Float32Array(max), 1); q.setUsage(DynamicDrawUsage); g.setAttribute("quadro", q); const m = new MeshStandardMaterial({ map: t.map, roughness: .82, side: DoubleSide, alphaTest: .5, envMapIntensity: .7 }); m.userData = { tam: t.tam, min: t.min }; comOssos(m, t.to);
            const o = new InstancedMesh(g, m, max); o.instanceMatrix.setUsage(DynamicDrawUsage); for (let i = 0; i < max; i++) o.setColorAt(i, C.set(0xffffff)); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; const dm = new MeshDepthMaterial({ depthPacking: RGBADepthPacking }); dm.userData = m.userData; o.customDepthMaterial = comOssos(dm, t.to); pai.add(o); return o;
        }));
        /* mancha de sombra embaixo de cada um, onde não há sombra de verdade */
        const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), f = g.createRadialGradient(32, 32, 2, 32, 32, 32); f.addColorStop(0, "#000c"); f.addColorStop(1, "#0000"); g.fillStyle = f; g.fillRect(0, 0, 64, 64); this.pe = new InstancedMesh(new CircleGeometry(.48, 16).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false, opacity: .6 }), max); this.pe.frustumCulled = false; this.pe.count = 0; pai.add(this.pe);
    }
    desmontar() { if (!this.malhas) return; for (const l of this.malhas) for (const o of l) { o.removeFromParent(); o.material.dispose(); o.customDepthMaterial.dispose(); o.dispose(); o.geometry.deleteAttribute("quadro"); o.geometry.dispose(); } this.pe.removeFromParent(); this.pe.geometry.dispose(); this.pe.material.map.dispose(); this.pe.material.dispose(); this.malhas = null; }
    /* o quadro da tabela para um momento da animação; as que não dão a volta param no último */
    quadro(clip, q) { const [i, n] = this.clips[clip], f = Math.floor(q * FPS); return i + (clip === "golpe" || clip === "cai" || clip === "nasce" ? Math.max(0, Math.min(n - 1, f)) : (f % n + n) % n); }
    dura(clip) { return this.clips[clip][1] / FPS; }
    cabeca(z, s = new Vector3()) { const c = this.tipos[z.tipo].cab, i = this.quadro(z.clip, z.q) * 3, a = Math.sin(z.r), b = Math.cos(z.r), k = z.tam || 1; return s.set(z.x + (c[i] * b + c[i + 2] * a) * k, z.y + c[i + 1] * k, z.z + (c[i + 2] * b - c[i] * a) * k); }
    por(l, olho, sombra) {
        if (!this.malhas) return; const n = this.malhas.map(() => [0, 0]); let p = 0; for (const z of l) { const d = Math.hypot(z.x - olho.x, z.z - olho.z), k = d < PERTO ? 0 : 1, o = this.malhas[z.tipo][k], i = n[z.tipo][k]; if (i >= this.max) continue; n[z.tipo][k]++; Q.setFromAxisAngle(Y, z.r); M.compose(P.set(z.x, z.y, z.z), Q, E.setScalar(z.tam || 1)); o.setMatrixAt(i, M); o.geometry.attributes.quadro.array[i] = this.quadro(z.clip, z.q); o.setColorAt(i, z.dor > 0 ? C.setRGB(1.25, .72, .66) : C.setScalar(z.tom || 1)); if (!sombra && z.y > -.2 && p < this.max) { M.compose(P.set(z.x, z.y + .02, z.z), Q.identity(), E.setScalar(1)); this.pe.setMatrixAt(p++, M); } }
        this.malhas.forEach((t, i) => t.forEach((o, k) => { o.count = n[i][k]; o.visible = o.count > 0; o.castShadow = !!sombra; if (!o.count) return; o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = o.geometry.attributes.quadro.needsUpdate = true; })); this.pe.count = p; this.pe.visible = p > 0; if (p) this.pe.instanceMatrix.needsUpdate = true;
    }
}
