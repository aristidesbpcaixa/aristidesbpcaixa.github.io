/* =====================================================================
   modelagem_3d — Modelavel.js
   Deixa um personagem importado (Importado.js) pronto para as mesmas ferramentas do criador (Ferramentas.js).
     const m = new Modelavel(importado, { palco, aviso, gotas, redesenhar });     m.ferramentas = a aba · m.gravaveis() -> o que vai para o arquivo
   Todas as partes passam para um esqueleto só e para o mesmo espaço (metros, na pose em que a malha foi feita): aí o ponto do arquivo é o ponto da tela. Peça solta (espada, capacete) fica presa ao osso em que estava.
   Faz para as Ferramentas o papel de "corpo" (modelo, partes, malhas, quieto) e de "criador" (o, refazer, mudar, desenhar). As mudanças ficam só na memória, até exportar.
   ===================================================================== */
import { Bone, BufferAttribute, DoubleSide, Matrix4, MeshStandardMaterial, Object3D, Quaternion, Skeleton, SkinnedMesh, Vector3 } from "three"; import { Edicao } from "modelagem/Edicao"; import { Ferramentas } from "modelagem/Ferramentas"; import { geometria } from "modelagem/malha"; import { comPlano, soldar } from "modelagem/plano"; import { cobrir } from "modelagem/tinta"; import { fundir } from "modelagem/fundir"; import { acharPontos, ossosDe, pesar } from "modelagem/esqueleto"; import { alvoDe } from "modelagem/Movimento"; import { completo, pelaForma, reconhecer } from "modelagem/ossos"; import { CORTE, MOLDES_ROUPA } from "modelagem/moldes"; import { vestirPorCima } from "modelagem/porcima"; import { pintarTecido } from "modelagem/tecido";
const UM = new Matrix4(), SOLTA = /cape|capa|cloak|hair|cabelo|hat|helmet|capacete|sword|espada|shield|escudo|weapon|arma|axe|machado|wing|asa|bow|arrow|bag|mochila/i;
/* leva os ossos para a pose em que as malhas foram feitas. Um arquivo pode ter vários esqueletos com ossos em comum (FBX do Mixamo): o primeiro manda, os outros se encaixam nele pelo osso que já está no lugar */
function poseDeOrigem(lista) {
    const W = new Map(), fundo = o => { let n = 0; for (; o; o = o.parent) n++; return n; }; for (const S of [...new Set(lista)].sort((a, b) => b.bones.length - a.bones.length)) {
        const inv = i => S.boneInverses[i].clone().invert(); let R = null; const comum = S.bones.findIndex(b => W.has(b)); if (comum >= 0) R = W.get(S.bones[comum]).clone().multiply(S.boneInverses[comum]);
        else { let i = 0; S.bones.forEach((b, k) => { if (fundo(b) < fundo(S.bones[i])) i = k; }); R = S.bones[i].matrixWorld.clone().multiply(S.boneInverses[i]); /* o quadril pode estar inclinado pela animação: endireita para o eixo mais perto */ const p = new Vector3(), q = new Quaternion(), s = new Vector3(); R.decompose(p, q, s); const e = new Matrix4().makeRotationFromQuaternion(q).elements, reto = [0, 0, 0], usados = new Set(); let ok = true; const M = new Matrix4().identity(); for (let c = 0; c < 3; c++) { const v = [e[c * 4], e[c * 4 + 1], e[c * 4 + 2]], m = v.map(Math.abs), k = m.indexOf(Math.max(...m)); if (usados.has(k) || m[k] < .8) ok = false; usados.add(k); reto[c] = [k, Math.sign(v[k])]; } if (ok) { for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) M.elements[c * 4 + r] = r === reto[c][0] ? reto[c][1] : 0; const alvo = new Vector3().setFromMatrixPosition(S.bones[i].matrixWorld); R.compose(new Vector3(), new Quaternion().setFromRotationMatrix(M), s); const osso = new Vector3().setFromMatrixPosition(inv(i)).applyMatrix4(R); R.setPosition(alvo.sub(osso)); } }
        S.bones.forEach((b, i) => { if (!W.has(b)) W.set(b, R.clone().multiply(inv(i))); });
    }
    for (const b of [...W.keys()].sort((a, b) => fundo(a) - fundo(b))) { const m = W.get(b); if (b.parent) { b.parent.updateWorldMatrix(true, false); b.matrix.copy(b.parent.matrixWorld).invert().multiply(m); } else b.matrix.copy(m); b.matrix.decompose(b.position, b.quaternion, b.scale); b.updateMatrixWorld(true); }
}
export class Modelavel {
    constructor(imp, { palco, aviso, gotas, redesenhar }) {
        Object.assign(this, { imp, palco, aviso, gotas, redesenhar, fora: true, quieto: false, aba: "", o: { grupo: false, fios: {}, sexo: "x" }, ed: new Edicao(true) }); this.modelo = new Object3D(); this.converter(); palco.lugar.add(this.modelo); this.medir();
        this.ferramentas = new Ferramentas(this, this, palco, { parar: () => { imp.mixer.stopAllAction(); this.descansar(); }, tocar: () => { if (imp.clip) imp.tocar(imp.clip); } }, aviso, this.ed);
    }
    converter() {
        const I = this.imp, R = I.raiz, pai = R.parent, cena = I.cena; I.mixer.stopAllAction(); I.mixer.uncacheRoot(cena); if (pai) pai.remove(R); const giro = R.rotation.y, esc = R.scale.clone(); R.rotation.y = 0; R.scale.setScalar(I.k); R.updateMatrixWorld(true); poseDeOrigem(I.partes.filter(p => p.o.isSkinnedMesh).map(p => p.o.skeleton)); R.updateMatrixWorld(true);
        const ossos = [], num = new Map(), osso = b => { if (!num.has(b)) { num.set(b, ossos.length); ossos.push(b); } return num.get(b); }, v = new Vector3(), q = new Vector3(); this.todas = [];
        I.partes.forEach((p, k) => {
            const o = p.o, g = o.geometry, A = g.attributes, n = A.position.count, P = new Float32Array(n * 3), oss = new Uint16Array(n * 4), pes = new Float32Array(n * 4), cor = new Uint8Array(n * 3).fill(255); for (let i = 0; i < n; i++) o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).toArray(P, i * 3);
            if (o.isSkinnedMesh) { const mapa = o.skeleton.bones.map(osso); for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < 4; j++) { const w = A.skinWeight.getComponent(i, j); oss[i * 4 + j] = w > 0 ? mapa[A.skinIndex.getComponent(i, j)] || 0 : 0; pes[i * 4 + j] = w; s += w; } if (s > 0) for (let j = 0; j < 4; j++) pes[i * 4 + j] /= s; else pes[i * 4] = 1; } }
            /* no lugar da malha fica um nó igual: as animações que mexem nele continuam valendo */ const no = new Object3D(); no.name = o.name; no.position.copy(o.position); no.quaternion.copy(o.quaternion); no.scale.copy(o.scale); for (const f of [...o.children]) no.add(f); const dono = o.parent; dono.remove(o); if (!o.isSkinnedMesh || no.children.length) dono.add(no); if (!o.isSkinnedMesh) { const b = osso(no); for (let i = 0; i < n; i++) { oss[i * 4] = b; pes[i * 4] = 1; } }
            if (A.color) for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) cor[i * 3 + j] = Math.max(0, Math.min(1, A.color.getComponent(i, j))) * 255; const uv = new Float32Array(n * 2); if (A.uv) for (let i = 0; i < n; i++) { uv[i * 2] = A.uv.getX(i); uv[i * 2 + 1] = A.uv.getY(i); } const faces = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i);
            /* quina viva continua viva: só divide a luz quem já dividia */ const de = soldar(P), mapaN = new Map(), junta = new Uint32Array(n); for (let i = 0; i < n; i++) { const c = de[i] + (A.normal ? "," + [0, 1, 2].map(j => Math.round(A.normal.getComponent(i, j) * 12)).join() : ""); if (!mapaN.has(c)) mapaN.set(c, mapaN.size); junta[i] = mapaN.get(c); }
            const m = { p: P, oss, pes, luz: new Uint8Array(n).fill(255), cor, uv, faces: n > 65535 ? faces : Uint16Array.from(faces), junta }, mat = p.m[0]; mat.vertexColors = true; mat.needsUpdate = true; this.todas.push({ p, m0: m, m, mat, titulo: (o.name || "Parte " + (k + 1)).replace(/[_.]+/g, " ").trim(), veio: o.visible });
        });
        R.updateMatrixWorld(true); this.solto = ossos.map(b => [b, b.position.clone(), b.quaternion.clone(), b.scale.clone()]); const S = this.S = new Skeleton(ossos, ossos.map(b => b.matrixWorld.clone().invert()));
        this.todas.forEach(t => { const velha = t.p.o; this.montar(t); velha.geometry.dispose(); });
        R.rotation.y = giro; R.scale.copy(esc); if (pai) pai.add(R);
    }
    /* a malha da parte, presa ao esqueleto */
    montar(t) { const k = this.conta = (this.conta || 0) + 1, x = new SkinnedMesh(this.geo(t.m), t.mat); x.name = t.p.o ? t.p.o.name : t.titulo; x.visible = t.veio; x.frustumCulled = false; x.castShadow = x.receiveShadow = true; this.imp.cena.add(x); x.bind(this.S, UM); t.p.o = x; t.p.m = [t.mat]; t.nome = "peca_" + k; t.chave = "fora:" + k; t.malhas = [x]; t.forma = m => m.p.slice(); t.troca = m => { x.geometry.dispose(); x.geometry = this.geo(m); this.veste(t, m); }; }
    /* ---------------- esqueleto ---------------- */
    get alvo() { return alvoDe(this); }
    /* qual osso dele é qual: pelo nome e, se o nome não diz nada, pelo lugar em relação ao corpo */
    mapa() {
        if (this.jaMapa && this.jaMapa.S === this.S) return this.jaMapa.m; const B = this.S.bones, todos = new Set(B); for (const b of B) for (let q = b.parent; q && q !== this.imp.cena; q = q.parent) if (!q.isMesh) todos.add(q); let m = reconhecer(B); if (!completo(m)) m = reconhecer([...todos]);
        if (!completo(m) && B.length >= 12) try { const L = new Map(B.map((b, i) => [b, new Vector3().setFromMatrixPosition(this.S.boneInverses[i].clone().invert()).toArray()])), f = pelaForma(B, o => L.get(o), this.pts || acharPontos(this.corpos().map(t => t.m))); if (completo(f)) { m = f; this.porForma = true; } } catch (e) { console.info("ossos pela forma:", e.message); }
        this.jaMapa = { S: this.S, m }; return m;
    }
    /* o personagem girou ou mudou de escala: M leva os pontos de antes para os de agora */
    levar(M) { const v = new Vector3(), feito = new Set(), leva = m => { if (!m || feito.has(m)) return; feito.add(m); const p = new Float32Array(m.p.length); for (let i = 0; i < p.length; i += 3) v.fromArray(m.p, i).applyMatrix4(M).toArray(p, i); m.p = p; leva(m.plano); }; for (const t of this.todas) { leva(t.m0); leva(t.m); leva(this.ed.malhas.get(t.chave)); } const V = M.clone().invert(); for (const x of this.S.boneInverses) x.multiply(V); this.pts = null; this.jaMapa = null; for (const t of this.todas) t.troca(t.m); this.imp.raiz.updateMatrixWorld(true); }
    get temEsqueleto() { return !!this.alvo; }
    /* o corpo, sem as roupas feitas aqui nem o que é solto (capa, espada, chapéu) */
    corpos() { const l = this.partes.filter(t => !t.roupa), c = l.filter(t => !SOLTA.test(t.titulo)); return c.length ? c : l; }
    /* os pontos por onde os ossos passam, achados na malha */
    pontos() { return this.pts || acharPontos(this.corpos().map(t => t.m)); }
    /* cria (ou refaz) o esqueleto e prende todas as partes nele */
    esqueletar(pts = this.pontos()) {
        const I = this.imp, C = I.cena, livre = n => C.getObjectByName(n) ? "DEF_" + n : n; I.parar(); this.descansar(); const antes = { S: this.S, solto: this.solto, pts: this.pts, clips: I.clips, raizes: this.raizes || [] }, M = new Set(); for (const t of this.todas) for (const m of [t.m0, t.m, this.ed.malhas.get(t.chave)]) if (m) { M.add(m); if (m.plano) M.add(m.plano); } const pesos = [...M].map(m => [m, m.oss, m.pes]);
        for (const r of antes.raizes) r.removeFromParent();
        /* o osso fica no lugar certo do mundo, seja qual for o giro e a escala da cena do arquivo */ const pai = I.raiz.parent, gira = I.raiz.rotation.y, esc = I.raiz.scale.clone(); if (pai) pai.remove(I.raiz); I.raiz.rotation.y = 0; I.raiz.scale.setScalar(I.k); I.raiz.updateMatrixWorld(true); const l = ossosDe(pts), ossos = l.map(o => { const b = new Bone(); b.name = livre(o.n); return b; }), v = new Vector3(), q = new Quaternion(), e = new Vector3(); C.matrixWorld.decompose(v, q, e); l.forEach((o, i) => { const b = ossos[i], p = new Vector3(...o.p); if (o.pai < 0) { C.add(b); b.position.copy(C.worldToLocal(p)); b.quaternion.copy(q).invert(); } else { ossos[o.pai].add(b); b.position.copy(p.sub(v.set(...l[o.pai].p))).divide(e); } b.updateMatrixWorld(true); });
        const S = new Skeleton(ossos, ossos.map(b => b.matrixWorld.clone().invert())), prende = s => { this.S = s; for (const t of this.todas) { t.malhas[0].bind(s, UM); t.troca(t.m); } }; for (const m of M) Object.assign(m, pesar(m.p, m.faces, pts)); this.solto = ossos.map(b => [b, b.position.clone(), b.quaternion.clone(), b.scale.clone()]); this.pts = pts; this.raizes = [ossos[0]]; I.clips = []; prende(S); I.raiz.rotation.y = gira; I.raiz.scale.copy(esc); if (pai) pai.add(I.raiz); I.raiz.updateMatrixWorld(true);
        this.hist.por(() => { I.parar(); ossos[0].removeFromParent(); for (const r of antes.raizes) C.add(r); for (const [m, oss, pes] of pesos) Object.assign(m, { oss, pes }); this.solto = antes.solto; this.pts = antes.pts; this.raizes = antes.raizes; I.clips = antes.clips; prende(antes.S); this.descansar(); I.voltarATocar(); });
    }
    /* ---------------- roupas ---------------- saem do corpo dele (roupas/porcima.js) e viram partes como as outras */
    get roupas() { return this.todas.filter(t => t.roupa); }
    vestir(r, nome) {
        if (!this.temEsqueleto) this.esqueletar(); const acha = new Map([...this.mapa()].map(([k, o]) => [o, k])), B = this.S.bones, ossos = B.map((b, i) => { let q = b.parent; while (q && !B.includes(q)) q = q.parent; return { n: acha.get(b) || "", p: new Vector3().setFromMatrixPosition(this.S.boneInverses[i].clone().invert()).toArray(), pai: q ? B.indexOf(q) : -1 }; });
        const l = this.corpos(); let alto = 0; for (const t of l) for (let i = 1; i < t.m.p.length; i += 3) alto = Math.max(alto, t.m.p[i]);
        const m = vestirPorCima(l.map(t => t.m), ossos, alto, r), lugar = CORTE[r.base][0], mat = new MeshStandardMaterial({ map: pintarTecido(r, m.peito), roughness: .92, vertexColors: true, side: DoubleSide }), titulo = nome || MOLDES_ROUPA[r.base][0], t = { p: { cor: "", veio: true, antes: [mat.color.clone()] }, m0: m, m, mat, titulo, veio: true, roupa: r, lugar }; this.montar(t); t.p.roupa = true;
        const tira = lugar === "corpo" ? ["corpo", "cima", "baixo"] : lugar === "pes" ? ["pes"] : [lugar, "corpo"], sai = this.roupas.filter(x => tira.includes(x.lugar)); for (const x of sai) this.tirar(x); this.entra(t); this.hist.por(() => this.tirar(t)); return t;
    }
    entra(t) { this.todas.push(t); this.imp.partes.push(t.p); this.imp.cena.add(t.malhas[0]); t.malhas[0].bind(this.S, UM); }
    tirar(t) { const i = this.todas.indexOf(t); if (i < 0) return; this.todas.splice(i, 1); this.imp.partes.splice(this.imp.partes.indexOf(t.p), 1); t.malhas[0].removeFromParent(); this.hist.por(() => this.entra(t)); }
    geo(m) { const g = geometria(m, m.p.slice()); if (m.oss.BYTES_PER_ELEMENT > 1) g.setAttribute("skinIndex", new BufferAttribute(m.oss, 4)); return g; }
    veste(t, m) { if (m.tin && !t.mat.userData.tinta) cobrir(t.mat, this.ed.folha(t.chave)); }
    /* ---------------- no papel de corpo ---------------- */
    get partes() { return this.todas.filter(t => t.p.o.visible); }
    get malhas() { return this.partes.map(t => t.malhas[0]); }
    descansar() { for (const [b, p, q, s] of this.solto) { b.position.copy(p); b.quaternion.copy(q); b.scale.copy(s); } this.imp.raiz.updateMatrixWorld(true); }
    medir() { const { alto, largo } = this.imp; this.modelo.scale.set(alto * largo, alto, alto * largo); this.modelo.updateMatrixWorld(true); }
    /* ---------------- no papel de criador ---------------- */
    async refazer() { for (const t of this.todas) { let m = this.ed.malhas.get(t.chave) || t.m0; if (!m.tin && this.ed.temFolha(t.chave)) m = m.plano || (m.plano = comPlano(m)); if (m !== t.m) { t.m = m; t.troca(m); } } if (this.quieto) this.descansar(); }
    async mudar(m) { const n = { ...this.o }; this.hist.por(() => { this.o = n; this.desenhar(); }); this.o = { ...n, ...m }; this.desenhar(); }
    get hist() { return this.imp.hist; }
    desenhar() { this.redesenhar(); }
    /* ---------------- gravar ---------------- */
    /* o que entra no arquivo: agrupado, uma malha só; senão, cada parte (com a tinta já na pintura) */
    async comArquivo(f) {
        const vivas = this.partes, novas = [], junta = l => { const x = fundir(l.map(t => t.malhas[0])), o = new SkinnedMesh(x.geometry, x.material); o.name = l.length > 1 || this.o.grupo ? "personagem" : l[0].p.o.name; this.imp.cena.add(o); o.bind(this.S, UM); novas.push(o); for (const t of l) t.malhas[0].visible = false; }; if (!vivas.length) throw new Error("Todas as partes estão escondidas.");
        try { if (this.o.grupo) junta(vivas); else for (const t of vivas) if (t.m.tin) junta([t]); return await f(); } finally { for (const o of novas) { o.removeFromParent(); o.geometry.dispose(); o.material.map.dispose(); o.material.dispose(); } for (const t of vivas) t.malhas[0].visible = true; }
    }
    soltar() { if (this.aba) this.ferramentas.sair(); this.modelo.removeFromParent(); this.S.dispose(); this.ed.esvaziar(); }
}
