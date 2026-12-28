/* =====================================================================
   kit — nucleo/Aparencia.js
   A aparência do personagem. O rosto é sempre o do Aristides (rosto/aristides.js), para todo mundo; cada pessoa muda pele, olhos, cabelo, barba, óculos, boné e roupa.
     aparencia.eu            a escolha da pessoa, ou null (o Aristides como ele é). Guardada em localStorage.kitblocos_eu
     aparencia.mudar({...})  muda, veste o jogador e guarda
     aparencia.vestir(alvo, eu)   alvo = Jogador ou Boneco (qualquer coisa com .modelo)
     aparencia.outro(n)      uma roupa diferente para o adversário ou amigo n
   As contas da pintura rodam em segundo plano (rosto/oficina.js). O modelo original nunca é mexido: jogador.molde.
   ===================================================================== */
import { BufferAttribute, BufferGeometry, DataTexture, Mesh, Group, MeshStandardMaterial, SRGBColorSpace, LinearFilter, LinearMipmapLinearFilter, DoubleSide, Color } from "three";
import { REF, MOLDE, PELE, OLHOS as OLHO, CABELO } from "kit/rosto/aristides"; import * as R from "kit/rosto/montar"; import { fazerCabelo, fazerBarba, materialCabelo, fazerBone, fazerOculos, ESTILOS, OCULOS } from "kit/rosto/cabelo"; import { MAOS } from "kit/MaoControle";
const GUARDA = "kitblocos_eu", GMOLDE = "kitblocos_molde", CRIADOR = "kitblocos_criador", hex = l => l.split(" ").map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), C = R.RECORTE, MEIA = C.a / 2;
export const PELES = [PELE, ...hex("#f0cdb4 #e3b596 #d3a07f #c08a68 #a87453 #8f5f42 #7a4c36 #613a29 #492b20 #35201a")], OLHOS = [OLHO, ...hex("#4a2f1e #6b4a2a #7d6a3a #5b7a4a #5f7f96 #7f97a8")], CABELOS = [CABELO, ...hex("#17130f #2b2019 #48382d #6b4a30 #8f6a40 #c29a5e #7d3b22 #8d8a86 #d8d5d0")], ROUPAS = hex("#1c1f24 #5b6068 #b9bcc0 #ece9e2 #7a1f24 #b5532a #c69a3c #3f5d3a #1f4f4a #24406e #4a78a8 #5a3a6e #6b4a30");
export const TONS = [0, .12, .5, .9];
const PADRAO = { v: 2, pele: PELE, olhos: OLHO, cabelo: "natural", corCabelo: CABELO, grisalho: TONS[1], barba: "dele", oculos: "nenhum", bone: null, jaqueta: null, camiseta: null, calca: null, tenis: null };
const cor = c => Array.isArray(c) && c.length === 3 && c.every(x => Number.isInteger(x) && x >= 0 && x < 256) ? c.slice() : null, num = (x, m) => Number.isFinite(x) && Math.abs(x) <= m;
/* vale para o que está guardado e para o que vem dos amigos: só passa o que for conhecido */
export function conferir(o) {
    if (!o || typeof o !== "object" || o.v !== 2) return null; const e = { ...PADRAO }; for (const k of ["pele", "olhos", "corCabelo"]) e[k] = cor(o[k]) || PADRAO[k]; for (const k of ["bone", "jaqueta", "camiseta", "calca", "tenis"]) e[k] = cor(o[k]); if (Object.hasOwn(ESTILOS, o.cabelo)) e.cabelo = o.cabelo; if (Object.hasOwn(R.BARBAS, o.barba)) e.barba = o.barba; if (Object.hasOwn(OCULOS, o.oculos)) e.oculos = o.oculos; if (num(o.grisalho, 1)) e.grisalho = Math.max(0, o.grisalho); return e;
}

export class Aparencia {
    constructor(jogo) { this.jogo = jogo; this.eu = null; this.pedidos = new Map(); this.n = 0; try { this.eu = conferir(JSON.parse(localStorage.getItem(GUARDA))); if (/#criador$/.test(location.hash)) { localStorage.setItem(CRIADOR, "1"); history.replaceState(null, "", location.pathname + location.search); } this.criador = localStorage.getItem(CRIADOR) === "1"; } catch (e) { } this.molde = R.conferirMolde(MOLDE); if (this.criador) try { this.molde = R.conferirMolde(JSON.parse(localStorage.getItem(GMOLDE)) || MOLDE); } catch (e) { } }
    /* o corpo só aparece já com o rosto certo */
    montar() { const m = this.jogo.jogador.modelo; m.visible = false; return this.vestir(this.jogo.jogador, this.eu).catch(e => console.warn("aparência:", e)).then(() => { m.visible = true; }); }
    outro(n) { return { ...PADRAO, ...[{ jaqueta: ROUPAS[9] }, { jaqueta: ROUPAS[4], calca: ROUPAS[0] }, { jaqueta: ROUPAS[7], calca: ROUPAS[12] }, { jaqueta: ROUPAS[5] }][n % 4] }; }
    /* MODO CRIADOR: as medidas do rosto, só neste aparelho. Não vão para os amigos: o rosto de todos é o do aristides.js. null volta ao oficial */
    async moldar(m) {
        this.molde = R.conferirMolde(m || MOLDE); try { if (m) localStorage.setItem(GMOLDE, JSON.stringify(this.molde)); else localStorage.removeItem(GMOLDE); } catch (e) { } await this.ligar(); const J = this.jogo, S = J.jogador.vestido; this.nova = R.deformar(this.M, this.molde); const velhas = this.geos; this.geometrias(this.malhas(J.jogador.molde)); if (S) { S.geo = null; S.s = { ...S.s, cabelo: null }; } await this.vestir(J.jogador, this.eu); if (!this.jogo.amigos.pessoas.size) for (const g of velhas) g.dispose();
    }
    base() { return { ...PADRAO }; }
    /* devolve false se o aparelho não tiver espaço para guardar */
    guardar() { try { if (this.eu) localStorage.setItem(GUARDA, JSON.stringify(this.eu)); else localStorage.removeItem(GUARDA); return true; } catch (e) { return false; } }
    async mudar(m) { this.eu = m === null ? null : conferir({ ...(this.eu || PADRAO), ...m }); this.mexeu = true; const ok = this.guardar(); await this.vestir(this.jogo.jogador, this.eu); if (!ok) this.jogo.aviso("Sem espaço no aparelho: a aparência vale só até fechar a página."); }
    sortear() { const s = l => l[Math.random() * l.length | 0], t = k => Object.keys(k), m = { cabelo: s(t(ESTILOS)), corCabelo: s(CABELOS), grisalho: Math.random() < .7 ? 0 : s(TONS), barba: Math.random() < .4 ? "dele" : s(t(R.BARBAS)), oculos: Math.random() < .6 ? "nenhum" : s(t(OCULOS)), bone: Math.random() < .75 ? null : s(ROUPAS), jaqueta: s([null, ...ROUPAS]), camiseta: s([null, ...ROUPAS]), calca: s([null, ...ROUPAS]), tenis: s([null, ...ROUPAS]) }; m.pele = s(PELES); m.olhos = s(OLHOS); return this.mudar(m); }

    /* ---------------- oficina ---------------- */
    ligar() { return this.ligada || (this.ligada = this.abrir()); }
    async abrir() {
        const L = this.malhas(this.jogo.jogador.molde), tri = n => L.filter(o => o.material.name === n).flatMap(o => Array.from(o.geometry.index.array)), g = L[0].geometry, F = k => { const a = g.attributes[k], r = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) r[i * a.itemSize + j] = a.getComponent(i, j); return r; };
        this.M = { pos: F("position"), nor: F("normal"), uv: F("uv"), tri: tri("head") }; const px = n => { const c = document.createElement("canvas"), i = L.find(o => o.material.name === n).material.map.image; c.width = c.height = 1024; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(i, 0, 0, 1024, 1024); return x.getImageData(0, 0, 1024, 1024).data; };
        try { const u = new URL(import.meta.resolve("kit/rosto/montar")); u.pathname = u.pathname.replace("montar.js", "oficina.js"); this.w = new Worker(u.href, { type: "module" }); this.w.onmessage = e => { const p = this.pedidos.get(e.data.id); this.pedidos.delete(e.data.id); if (p) e.data.erro ? p[1](new Error(e.data.erro)) : p[0](e.data.r); }; this.w.onerror = () => this.semOficina(); } catch (e) { this.w = null; }
        this.px = [px("head"), px("body")]; const [pelo, cam] = await Promise.all([this.pedir("preparar", this.M, ...this.px), Promise.all([this.camada("rosto"), this.camada("liso")])]); R.usarPelo(pelo); this.cam = cam; this.nova = R.deformar(this.M, this.molde); this.geometrias(L);
    }
    /* sem segundo plano neste navegador: faz aqui mesmo */
    semOficina() { if (!this.w) return; this.w = null; const l = [...this.pedidos.values()]; this.pedidos.clear(); R.preparar(this.M, ...this.px); this.aqui = true; for (const [ok, nao, faz, com] of l) try { ok(R[faz](...com)); } catch (e) { nao(e); } }
    pedir(faz, ...com) { if (!this.w) { if (!this.aqui && faz !== "preparar") R.preparar(this.M, ...this.px); this.aqui = true; return Promise.resolve().then(() => R[faz](...com)); } return new Promise((ok, nao) => { const id = ++this.n; this.pedidos.set(id, [ok, nao, faz, com]); this.w.postMessage({ id, faz, com }); }); }
    malhas(m) { const l = []; m.traverse(o => { if (o.isSkinnedMesh) l.push(o); }); return l; }

    /* as malhas com a forma do Aristides, uma vez só para todos os corpos. A cabeça ganha mais pontos, para o queixo e as orelhas ficarem redondos */
    geometrias(L) {
        const nova = { position: new BufferAttribute(this.nova.pos, 3), normal: new BufferAttribute(this.nova.nor, 3) }, G = L[0].geometry, D = {}; for (const k of ["position", "normal", "uv", "skinIndex", "skinWeight"]) { const a = nova[k] || G.attributes[k], d = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) d[i * a.itemSize + j] = a.getComponent(i, j); D[k] = { d, n: a.itemSize }; }
        const F = R.subdividir(D, this.M.tri, this.M.uv), fina = {}; for (const k in F.atr) fina[k] = k === "skinIndex" ? new BufferAttribute(Uint16Array.from(F.atr[k]), 4) : new BufferAttribute(F.atr[k], D[k].n); let de = 0; this.geos = L.map(o => { const g = new BufferGeometry(), q = o.geometry; if (o.material.name === "head") { for (const k in fina) g.setAttribute(k, fina[k]); const n = q.index.count * 4; g.setIndex(F.tri.slice(de, de += n)); } else { for (const k in q.attributes) g.setAttribute(k, nova[k] || q.attributes[k]); g.setIndex(q.index); } return g; });
    }
    /* a pele do rosto: em cima as cores, embaixo quanto cada ponto vale */
    async camada(nome) { const i = new Image(); i.src = new URL("../modelos/aristides/" + nome + ".jpg" + new URL(import.meta.url).search, import.meta.url).href; await i.decode(); const c = document.createElement("canvas"); c.width = C.l; c.height = C.a; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(i, 0, 0); const a = g.getImageData(0, 0, C.l, C.a); g.drawImage(i, 0, C.a, C.l / 2, MEIA, 0, 0, C.l, C.a); const m = g.getImageData(0, 0, C.l, C.a).data; for (let k = 0; k < m.length; k += 4) a.data[k + 3] = m[k] < 6 ? 0 : m[k]; return a.data; }

    /* ---------------- vestir ---------------- */
    async vestir(alvo, eu) {
        const vez = alvo.vezVestir = (alvo.vezVestir || 0) + 1, J = this.jogo, meu = alvo === J.jogador, leve = !meu; eu = eu || PADRAO; await this.ligar(); if (alvo.vezVestir !== vez) return;
        const S = alvo.vestido || (alvo.vestido = { s: {} }), nada = ESTILOS[eu.cabelo].pele, tom = eu.corCabelo.map(x => Math.round(x * (1 - eu.grisalho * .6) + 122 * eu.grisalho * .6)), s = { cabeca: JSON.stringify([eu.pele, eu.olhos, nada ? null : tom, eu.barba]), corpo: JSON.stringify([eu.pele, eu.jaqueta, eu.camiseta, eu.calca, eu.tenis]) }; s.cabelo = JSON.stringify([eu.cabelo, eu.corCabelo, eu.grisalho, eu.bone, eu.oculos, eu.barba]);
        const nova = this.nova.pos, [cab, cor] = await Promise.all([S.s.cabeca === s.cabeca ? null : this.pedir("pintarCabeca", { pele: eu.pele, olhos: eu.olhos, raiz: nada ? null : tom.map(x => x * .8), barba: eu.barba, corBarba: tom }, { d: this.cam[0], liso: this.cam[1], ref: REF }), S.s.corpo === s.corpo ? null : this.pedir("pintarCorpo", { pele: eu.pele, jaqueta: eu.jaqueta, camiseta: eu.camiseta, calca: eu.calca, tenis: eu.tenis })]);
        if (alvo.vezVestir !== vez) return; const L = this.malhas(alvo.modelo), O = this.malhas(J.jogador.molde);
        if (!S.mat) { S.mat = {}; S.dono = []; for (const n of ["head", "body"]) S.mat[n] = O.find(o => o.material.name === n).material.clone(); /* o relevo fino do modelo é de outro rosto */ S.mat.head.normalScale.setScalar(.3); L.forEach((o, i) => { o.material = S.mat[O[i].material.name]; }); }
        for (const [n, d] of [["head", cab], ["body", cor]]) if (d) { const m = S.mat[n], t = new DataTexture(new Uint8Array(d.buffer), 1024, 1024), v = m.map; Object.assign(t, { colorSpace: SRGBColorSpace, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: 8, wrapS: v.wrapS, wrapT: v.wrapT, needsUpdate: true }); m.map = t; if (S["t" + n]) S["t" + n].dispose(); S["t" + n] = t; }
        if (!S.geo) { S.geo = this.geos; L.forEach((o, i) => { o.geometry = this.geos[i]; }); }
        if (S.s.cabelo !== s.cabelo) { this.semCabelo(S); S.g = this.pecas(nova, eu, leve); const osso = alvo.modelo.getObjectByName("Bip01_Head"), k = L[0].skeleton, i = k.bones.indexOf(osso); S.g.matrixAutoUpdate = false; S.g.matrix.copy(k.boneInverses[i]).multiply(L[0].bindMatrix); osso.add(S.g); }
        S.mat.head.color.setRGB(...R.tomDaPele(eu.pele)); S.mat.head.envMapIntensity = 1.1; /* um pouco de claridade própria: na sombra o rosto ainda se reconhece */ S.mat.head.emissive.setRGB(.16, .15, .14); S.mat.head.emissiveMap = S.mat.head.map; S.mat.head.needsUpdate = true; S.s = s; if (meu) { MAOS.color.set(new Color().setRGB(...eu.pele.map(x => x / 255 * .9), SRGBColorSpace)); } if (alvo.aoVestir) alvo.aoVestir();
    }
    /* cabelo, barba, boné e óculos, nas medidas do molde. leve: menos fios e mais grossos, para as outras pessoas */
    pecas(nova, eu, leve) {
        const g = new Group(), poe = (geo, m) => { const o = new Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); }, q = fazerCabelo(this.M, nova, { estilo: eu.cabelo, cor: eu.corCabelo, grisalho: eu.grisalho, bone: !!eu.bone, leve }), b = fazerBarba(this.M, nova, this.nova.nor, { tipo: eu.barba, cor: eu.corCabelo, grisalho: eu.grisalho, leve }); if (q) { poe(q, materialCabelo(ESTILOS[eu.cabelo].fino)); g.children[0].receiveShadow = false; } if (b) { const o = new Mesh(b, materialCabelo("barba")); g.add(o); } if (eu.bone) poe(fazerBone(this.M, nova), new MeshStandardMaterial({ color: new Color().setRGB(...eu.bone.map(x => x / 255), SRGBColorSpace), roughness: .85, side: DoubleSide }));
        if (eu.oculos !== "nenhum") { g.add(fazerOculos(nova, this.uso || (this.uso = [...new Set(this.M.tri)]), [3.31, 168.5], eu.oculos)); } return g;
    }
    semCabelo(S) { if (!S.g) return; S.g.removeFromParent(); S.g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (![undefined, true, "barba"].some(k => o.material === materialCabelo(k))) o.material.dispose(); } }); S.g = null; }
    despir(alvo, larga) { const S = alvo.vestido; if (!S) return; alvo.vestido = null; this.semCabelo(S); if (!S.mat) return; const L = larga ? [] : this.malhas(alvo.modelo), O = this.malhas(this.jogo.jogador.molde); L.forEach((o, i) => { o.geometry = O[i].geometry; o.material = O[i].material; }); for (const k of ["thead", "tbody"]) if (S[k]) S[k].dispose(); for (const n in S.mat) S.mat[n].dispose(); if (alvo.aoVestir) alvo.aoVestir(); }
}
