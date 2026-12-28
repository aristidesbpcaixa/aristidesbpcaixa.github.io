/* =====================================================================
   kit — nucleo/Aparencia.js
   A aparência do personagem: pele, olhos, cabelo, barba, óculos, boné, roupa e, se a pessoa quiser, o rosto dela feito a partir de fotos.
   Tudo é feito e guardado no aparelho (localStorage.kitblocos_eu). O rosto só sai dele pela sala, direto para os amigos que estão nela, e só com eu.mostrar.
     aparencia.eu            a escolha da pessoa, ou null (personagem original)
     aparencia.mudar({...})  muda, veste o jogador e guarda
     aparencia.vestir(alvo, eu)   alvo = Jogador ou Boneco (qualquer coisa com .modelo)
   As contas da pintura rodam em segundo plano (rosto/oficina.js). O modelo original nunca é mexido: jogador.molde.
   ===================================================================== */
import { BufferAttribute, BufferGeometry, DataTexture, Mesh, Group, MeshStandardMaterial, SRGBColorSpace, LinearFilter, LinearMipmapLinearFilter, DoubleSide, Color } from "three";
import * as R from "kit/rosto/montar"; import { fazerCabelo, materialCabelo, fazerBone, fazerOculos, ESTILOS, OCULOS } from "kit/rosto/cabelo"; import { MAOS } from "kit/MaoControle";
const GUARDA = "kitblocos_eu", hex = l => l.split(" ").map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), C = R.RECORTE, MEIA = C.a / 2;
export const PELES = hex("#f0cdb4 #e3b596 #d3a07f #c08a68 #a87453 #8f5f42 #7a4c36 #613a29 #492b20 #35201a"), OLHOS = hex("#4a2f1e #6b4a2a #7d6a3a #5b7a4a #5f7f96 #7f97a8 #6d7478"), CABELOS = hex("#17130f #2b2019 #48382d #6b4a30 #8f6a40 #c29a5e #7d3b22 #8d8a86 #d8d5d0"), ROUPAS = hex("#1c1f24 #5b6068 #b9bcc0 #ece9e2 #7a1f24 #b5532a #c69a3c #3f5d3a #1f4f4a #24406e #4a78a8 #5a3a6e #6b4a30");
export const TONS = [0, .22, .5, .9];
const PADRAO = { v: 1, pele: PELES[6], olhos: OLHOS[0], cabelo: "raspado", corCabelo: CABELOS[0], grisalho: 0, barba: "nenhuma", oculos: "nenhum", bone: null, jaqueta: null, camiseta: null, calca: null, tenis: null, mostrar: true, rosto: null };
const cor = c => Array.isArray(c) && c.length === 3 && c.every(x => Number.isInteger(x) && x >= 0 && x < 256) ? c.slice() : null, num = (x, m) => Number.isFinite(x) && Math.abs(x) <= m;
/* vale para o que está guardado, para arquivo e para o que vem dos amigos: só passa o que for conhecido */
export function conferir(o) {
    if (!o || typeof o !== "object") return null; const e = { ...PADRAO }; for (const k of ["pele", "olhos", "corCabelo"]) e[k] = cor(o[k]) || PADRAO[k]; for (const k of ["bone", "jaqueta", "camiseta", "calca", "tenis"]) e[k] = cor(o[k]); if (Object.hasOwn(ESTILOS, o.cabelo)) e.cabelo = o.cabelo; if (Object.hasOwn(R.BARBAS, o.barba)) e.barba = o.barba; if (Object.hasOwn(OCULOS, o.oculos)) e.oculos = o.oculos; if (num(o.grisalho, 1)) e.grisalho = Math.max(0, o.grisalho); e.mostrar = o.mostrar !== false;
    const r = o.rosto; if (r && typeof r === "object" && typeof r.tex === "string" && r.tex.length < 340000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(r.tex) && cor(r.ref) && Array.isArray(r.forma) && r.forma.length === 68 && r.forma.every(p => Array.isArray(p) && p.length === 2 && p.every(x => num(x, 2.3)))) { const p = r.perfil, ok = p && ["nariz", "boca", "queixo"].every(k => num(p[k], 1.7)); e.rosto = { tex: r.tex, ref: cor(r.ref), forma: r.forma.map(q => q.slice()), perfil: ok ? { nariz: p.nariz, boca: p.boca, queixo: p.queixo } : null }; } return e;
}

export class Aparencia {
    constructor(jogo) { this.jogo = jogo; this.eu = null; this.pedidos = new Map(); this.n = 0; try { this.eu = conferir(JSON.parse(localStorage.getItem(GUARDA))); } catch (e) { } }
    montar() { if (this.eu) this.vestir(this.jogo.jogador, this.eu).catch(e => console.warn("aparência:", e)); }
    base() { return { ...PADRAO }; }
    /* devolve false se o aparelho não tiver espaço para guardar */
    guardar() { try { if (this.eu) localStorage.setItem(GUARDA, JSON.stringify(this.eu)); else localStorage.removeItem(GUARDA); return true; } catch (e) { return false; } }
    async mudar(m) { this.eu = m === null ? null : conferir({ ...(this.eu || PADRAO), ...m }); this.mexeu = true; const ok = this.guardar(); await this.vestir(this.jogo.jogador, this.eu); if (!ok) this.jogo.aviso("Sem espaço no aparelho: a aparência vale só até fechar a página."); }
    sortear() { const s = l => l[Math.random() * l.length | 0], t = k => Object.keys(k), m = { cabelo: s(t(ESTILOS)), corCabelo: s(CABELOS), grisalho: Math.random() < .7 ? 0 : s(TONS), barba: Math.random() < .5 ? "nenhuma" : s(t(R.BARBAS)), oculos: Math.random() < .6 ? "nenhum" : s(t(OCULOS)), bone: Math.random() < .75 ? null : s(ROUPAS), jaqueta: s([null, ...ROUPAS]), camiseta: s([null, ...ROUPAS]), calca: s([null, ...ROUPAS]), tenis: s([null, ...ROUPAS]) }; if (this.eu && this.eu.rosto) delete m.barba; else { m.pele = s(PELES); m.olhos = s(OLHOS); } return this.mudar(m); }

    /* ---------------- oficina ---------------- */
    ligar() { return this.ligada || (this.ligada = this.abrir()); }
    async abrir() {
        const L = this.malhas(this.jogo.jogador.molde), tri = n => L.filter(o => o.material.name === n).flatMap(o => Array.from(o.geometry.index.array)), g = L[0].geometry, F = k => { const a = g.attributes[k], r = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) r[i * a.itemSize + j] = a.getComponent(i, j); return r; };
        this.M = { pos: F("position"), nor: F("normal"), uv: F("uv"), tri: tri("head") }; const px = n => { const c = document.createElement("canvas"), i = L.find(o => o.material.name === n).material.map.image; c.width = c.height = 1024; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(i, 0, 0, 1024, 1024); return x.getImageData(0, 0, 1024, 1024).data; };
        try { const u = new URL(import.meta.resolve("kit/rosto/montar")); u.pathname = u.pathname.replace("montar.js", "oficina.js"); this.w = new Worker(u.href, { type: "module" }); this.w.onmessage = e => { const p = this.pedidos.get(e.data.id); this.pedidos.delete(e.data.id); if (p) e.data.erro ? p[1](new Error(e.data.erro)) : p[0](e.data.r); }; this.w.onerror = () => this.semOficina(); } catch (e) { this.w = null; }
        this.px = [px("head"), px("body")]; R.usarPelo(await this.pedir("preparar", this.M, ...this.px));
    }
    /* sem segundo plano neste navegador: faz aqui mesmo */
    semOficina() { if (!this.w) return; this.w = null; const l = [...this.pedidos.values()]; this.pedidos.clear(); R.preparar(this.M, ...this.px); this.aqui = true; for (const [ok, nao, faz, com] of l) try { ok(R[faz](...com)); } catch (e) { nao(e); } }
    pedir(faz, ...com) { if (!this.w) { if (!this.aqui && faz !== "preparar") R.preparar(this.M, ...this.px); this.aqui = true; return Promise.resolve().then(() => R[faz](...com)); } return new Promise((ok, nao) => { const id = ++this.n; this.pedidos.set(id, [ok, nao, faz, com]); this.w.postMessage({ id, faz, com }); }); }
    malhas(m) { const l = []; m.traverse(o => { if (o.isSkinnedMesh) l.push(o); }); return l; }

    /* ---------------- rosto da foto ---------------- */
    /* F = { frente, lado, pontos, perfil }, com as fotos como ImageData. Devolve o que mudar() recebe */
    async doRosto(F) {
        await this.ligar(); const forma = R.formaDaFoto(F.pontos), perfil = F.lado ? R.perfilDaFoto(F.perfil, forma) : null, k = await this.pedir("camadaDaFoto", F, R.deformar(this.M, forma, perfil)), c = document.createElement("canvas"); c.width = C.l; c.height = C.a + MEIA; const g = c.getContext("2d"), a = g.createImageData(C.l, C.a), m = g.createImageData(C.l, C.a);
        for (let i = 0; i < k.d.length; i += 4) { a.data[i] = k.d[i]; a.data[i + 1] = k.d[i + 1]; a.data[i + 2] = k.d[i + 2]; m.data[i] = m.data[i + 1] = m.data[i + 2] = k.d[i + 3]; a.data[i + 3] = m.data[i + 3] = 255; } g.putImageData(m, 0, 0); const t = document.createElement("canvas"); t.width = C.l; t.height = C.a; t.getContext("2d").drawImage(c, 0, 0); g.drawImage(t, 0, C.a, C.l / 2, MEIA); g.putImageData(a, 0, 0); let tex = ""; for (const q of [.88, .75, .6, .45]) { tex = c.toDataURL("image/jpeg", q); if (tex.length < 200000) break; }
        /* fotos de dentro de casa saem escuras e avermelhadas para o sol do jogo */ return { pele: [1.1, 1.17, 1.17].map((x, i) => Math.min(245, Math.round(k.ref[i] * x))), olhos: k.olhos, barba: "nenhuma", rosto: { tex, ref: k.ref, forma, perfil } };
    }
    async camada(r) { if (this.cam && this.cam.tex === r.tex) return this.cam; const i = new Image(); i.src = r.tex; await i.decode(); if (i.naturalWidth !== C.l || i.naturalHeight !== C.a + MEIA) throw new Error("rosto com medida errada"); const c = document.createElement("canvas"); c.width = C.l; c.height = C.a; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(i, 0, 0); const a = g.getImageData(0, 0, C.l, C.a); g.drawImage(i, 0, C.a, C.l / 2, MEIA, 0, 0, C.l, C.a); const m = g.getImageData(0, 0, C.l, C.a).data; for (let k = 0; k < m.length; k += 4) a.data[k + 3] = m[k] < 6 ? 0 : m[k]; return this.cam = { tex: r.tex, d: a.data }; }

    /* ---------------- vestir ---------------- */
    async vestir(alvo, eu) {
        const vez = alvo.vezVestir = (alvo.vezVestir || 0) + 1, J = this.jogo, meu = alvo === J.jogador; if (!eu) { this.despir(alvo); if (meu) MAOS.color.set(MAOS.userData.original); return; } await this.ligar(); if (alvo.vezVestir !== vez) return;
        const S = alvo.vestido || (alvo.vestido = { s: {} }), r = eu.rosto, nada = ESTILOS[eu.cabelo].pele, tom = eu.corCabelo.map(x => Math.round(x * (1 - eu.grisalho * .6) + 122 * eu.grisalho * .6)), s = { forma: r ? JSON.stringify([r.forma, r.perfil]) : "", cabeca: JSON.stringify([eu.pele, eu.olhos, nada ? null : tom, eu.barba, r && [r.tex.length, r.tex.slice(-60), r.ref]]), corpo: JSON.stringify([eu.pele, eu.jaqueta, eu.camiseta, eu.calca, eu.tenis]) }; s.cabelo = s.forma + JSON.stringify([eu.cabelo, eu.corCabelo, eu.grisalho, eu.bone, eu.oculos]);
        const nova = S.nova && S.s.forma === s.forma ? S.nova : R.deformar(this.M, r && r.forma, r && r.perfil), cam = r && S.s.cabeca !== s.cabeca ? await this.camada(r) : null; const [cab, cor] = await Promise.all([S.s.cabeca === s.cabeca ? null : this.pedir("pintarCabeca", { pele: eu.pele, olhos: eu.olhos, raiz: nada ? null : tom.map(x => x * .8), barba: eu.barba, corBarba: tom }, cam && { d: cam.d, ref: r.ref }), S.s.corpo === s.corpo ? null : this.pedir("pintarCorpo", { pele: eu.pele, jaqueta: eu.jaqueta, camiseta: eu.camiseta, calca: eu.calca, tenis: eu.tenis })]);
        if (alvo.vezVestir !== vez) return; const L = this.malhas(alvo.modelo), O = this.malhas(J.jogador.molde);
        if (!S.mat) { S.mat = {}; S.dono = []; for (const n of ["head", "body"]) S.mat[n] = O.find(o => o.material.name === n).material.clone(); L.forEach((o, i) => { o.material = S.mat[O[i].material.name]; }); }
        for (const [n, d] of [["head", cab], ["body", cor]]) if (d) { const m = S.mat[n], t = new DataTexture(new Uint8Array(d.buffer), 1024, 1024), v = m.map; Object.assign(t, { colorSpace: SRGBColorSpace, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: 8, wrapS: v.wrapS, wrapT: v.wrapT, needsUpdate: true }); m.map = t; if (S["t" + n]) S["t" + n].dispose(); S["t" + n] = t; }
        if (S.s.forma !== s.forma) { const a = new BufferAttribute(nova, 3); L.forEach((o, i) => { const g = new BufferGeometry(), q = O[i].geometry; for (const k in q.attributes) g.setAttribute(k, k === "position" ? a : q.attributes[k]); g.setIndex(q.index); if (S.geo) S.geo[i].dispose(); (S.novas = S.novas || [])[i] = o.geometry = g; }); S.geo = S.novas; S.novas = null; }
        if (S.s.cabelo !== s.cabelo) { this.semCabelo(S); S.g = this.pecas(nova, eu, r); const osso = alvo.modelo.getObjectByName("Bip01_Head"), k = L[0].skeleton, i = k.bones.indexOf(osso); S.g.matrixAutoUpdate = false; S.g.matrix.copy(k.boneInverses[i]).multiply(L[0].bindMatrix); osso.add(S.g); }
        S.mat.head.color.setRGB(...R.tomDaPele(eu.pele)); S.mat.head.envMapIntensity = 1.25; S.nova = nova; S.s = s; if (meu) { MAOS.color.set(new Color().setRGB(...eu.pele.map(x => x / 255 * .9), SRGBColorSpace)); } if (alvo.aoVestir) alvo.aoVestir();
    }
    /* cabelo, boné e óculos, nas medidas do molde */
    pecas(nova, eu, r) {
        const g = new Group(), poe = (geo, m) => { const o = new Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); }, q = fazerCabelo(this.M, nova, { estilo: eu.cabelo, cor: eu.corCabelo, grisalho: eu.grisalho, bone: !!eu.bone }); if (q) poe(q, materialCabelo()); if (eu.bone) poe(fazerBone(this.M, nova), new MeshStandardMaterial({ color: new Color().setRGB(...eu.bone.map(x => x / 255), SRGBColorSpace), roughness: .85, side: DoubleSide }));
        if (eu.oculos !== "nenhum") { const P = R.PONTOS, f = r ? r.forma : null, m = e => [42, 43, 44, 45, 46, 47].reduce((t, i) => t + P[i][e] + (f ? (e ? (f[i][e] + f[i - 6][e]) / 2 : f[i][e] / 2 - f[i - 6][e] / 2) : 0), 0) / 6; g.add(fazerOculos(nova, this.uso || (this.uso = [...new Set(this.M.tri)]), [m(0), m(1)], eu.oculos)); } return g;
    }
    semCabelo(S) { if (!S.g) return; S.g.removeFromParent(); S.g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material !== materialCabelo()) o.material.dispose(); } }); S.g = null; }
    despir(alvo, larga) { const S = alvo.vestido; if (!S) return; alvo.vestido = null; this.semCabelo(S); if (!S.mat) return; const L = larga ? [] : this.malhas(alvo.modelo), O = this.malhas(this.jogo.jogador.molde); L.forEach((o, i) => { o.geometry = O[i].geometry; o.material = O[i].material; }); if (S.geo) S.geo.forEach(g => g.dispose()); for (const k of ["thead", "tbody"]) if (S[k]) S[k].dispose(); for (const n in S.mat) S.mat[n].dispose(); if (alvo.aoVestir) alvo.aoVestir(); }

    /* ---------------- pela sala ---------------- */
    /* em pedaços, porque cada recado tem um limite. oferta = para usar no outro aparelho */
    pedacos(oferta) { const e = this.eu; if (!e) return [{ t: "eu", n: 0 }]; const j = JSON.stringify(oferta || e.mostrar ? e : { ...e, rosto: null }), l = [], id = Math.random().toString(36).slice(2, 8), T = 14000; for (let i = 0; i < j.length; i += T) l.push(j.slice(i, i + T)); return l.map((s, i) => ({ t: "eu", id, i, n: l.length, o: oferta ? 1 : 0, s })); }
    /* junta os pedaços que chegam de uma pessoa; devolve { eu, oferta } quando fica completo */
    juntar(p, m) { if (m.n === 0) return { eu: null }; if (!Number.isInteger(m.n) || m.n < 1 || m.n > 30 || !Number.isInteger(m.i) || m.i < 0 || m.i >= m.n || typeof m.s !== "string" || typeof m.id !== "string" || m.id.length > 12) return null; if (!p.pecas || p.pecas.id !== m.id) p.pecas = { id: m.id, l: [] }; p.pecas.l[m.i] = m.s; for (let i = 0; i < m.n; i++) if (p.pecas.l[i] === undefined) return null; const t = p.pecas.l.join(""); p.pecas = null; let o = null; try { o = conferir(JSON.parse(t)); } catch (e) { } return o && { eu: o, oferta: m.o === 1 }; }
}
