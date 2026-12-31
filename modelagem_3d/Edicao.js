/* =====================================================================
   modelagem_3d — Edicao.js
   O que a pessoa mudou com as ferramentas, guardado neste aparelho (IndexedDB "modelagem_3d"):
     malhas   { chave da peça: malha mexida }     tinta   { "corpo_h", "rosto_h", "corpo_m"...: camada transparente pintada por cima da pele; "peca_<chave>": a de cada roupa ou cabelo }     clips   movimentos trazidos de fora
   folha(chave) -> CanvasTexture: a camada de uma peça, para corpo/tinta.js. new Edicao(true) = só na memória, não guarda nada.
   composta(onde, sexo, fundo, cor) -> CanvasTexture: a pele (cor ou quadro do rosto) com a tinta por cima. pintar = true: há uma ferramenta de tinta aberta.
   ===================================================================== */
import { AnimationClip, CanvasTexture, SRGBColorSpace } from "three";
const CAMPOS = ["p", "oss", "pes", "luz", "cor", "uv", "faces", "junta", "cobre", "orelha", "uv1", "cara", "dono", "novo", "quanto", "tin"], LADO = { corpo: 1536, rosto: 1024, peca: 1024 }, /* o rosto na tela tem o dobro dos pontos da camada de tinta: a maquiagem fica nítida de perto */ DOBRO = { corpo: 1, rosto: 2 }, tela = n => { const c = document.createElement("canvas"); c.width = c.height = n; return c; };
export class Edicao {
    /* banco = o nome no aparelho: cada personagem da dupla tem o seu (Dupla.js) */
    constructor(mudo = false, banco = "modelagem_3d") { this.mudo = mudo; this.nome = banco; }
    /* troca tudo o que tem dentro com a outra, inclusive onde guarda */
    trocarCom(e) { for (const k of ["nome", "db", "folhas", "malhas", "tinta", "clips", "prontas", "lidos"]) { const a = this[k]; this[k] = e[k]; e[k] = a; } }
    folhas = {};
    temFolha(k) { return !!this.tinta["peca_" + k]; }
    folha(k) { const n = "peca_" + k; this.pontos("peca", k); let t = this.folhas[n]; if (!t || t.image !== this.tinta[n]) { if (t) t.dispose(); t = this.folhas[n] = new CanvasTexture(this.tinta[n]); t.premultiplyAlpha = true; } return t; }
    esvaziar() { for (const k in this.folhas) this.folhas[k].dispose(); this.folhas = {}; this.tinta = {}; this.lidos = {}; this.malhas.clear(); }
    malhas = new Map(); tinta = {}; clips = []; pintar = false; prontas = {}; lidos = {};
    temTinta(s) { return !!(this.tinta["corpo_" + s] || this.tinta["rosto_" + s]); }
    /* os pontos da camada, para as ferramentas mexerem; mostrar() leva o pedaço mexido para a tela */
    pontos(onde, s) { const k = onde + "_" + s, c = this.tinta[k] || (this.tinta[k] = tela(LADO[onde])); if (!this.lidos[k] || this.lidos[k].c !== c) this.lidos[k] = { c, d: c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height) }; return this.lidos[k].d; }
    mostrar(onde, s, x, y, l, a) { const k = onde + "_" + s; this.tinta[k].getContext("2d").putImageData(this.lidos[k].d, 0, 0, x, y, l, a); this.refazer(onde, s, x, y, l, a); if (this.folhas[k]) this.folhas[k].needsUpdate = true; this.guardar("tinta:" + k); }
    limpar(onde, s) { const k = onde + "_" + s; if (onde === "peca") { const D = this.pontos(onde, s); D.data.fill(0); this.mostrar(onde, s, 0, 0, D.width, D.height); return; } delete this.tinta[k]; delete this.lidos[k]; this.refazer(onde, s); this.guardar("tinta:" + k); }
    composta(onde, s, fundo, cor) { const k = onde + "_" + s; let q = this.prontas[k]; if (!q || q.t.userData.n < 1) { const c = tela(LADO[onde] * DOBRO[onde]), t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.userData.n = 0; q = this.prontas[k] = { c, t, g: c.getContext("2d") }; } q.fundo = fundo; q.cor = cor; this.refazer(onde, s); return q.t; }
    refazer(onde, s, x = 0, y = 0, l = LADO[onde], a = l) { const k = onde + "_" + s, q = this.prontas[k]; if (!q) return; const g = q.g, D = DOBRO[onde], F = q.fundo && q.fundo.image.width / LADO[onde]; if (q.fundo) g.drawImage(q.fundo.image, x * F, y * F, l * F, a * F, x * D, y * D, l * D, a * D); else { g.fillStyle = q.cor; g.fillRect(x * D, y * D, l * D, a * D); } if (this.tinta[k]) g.drawImage(this.tinta[k], x, y, l, a, x * D, y * D, l * D, a * D); q.t.needsUpdate = true; }
    /* ---------------- guardar ---------------- */
    banco() { return this.db || (this.db = new Promise((ok, no) => { const r = indexedDB.open(this.nome, 1); r.onupgradeneeded = () => r.result.createObjectStore("edicao"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); })); }
    async por(k, v) { const b = await this.banco(); return new Promise((ok, no) => { const t = b.transaction("edicao", "readwrite"), s = t.objectStore("edicao"); v === undefined ? s.delete(k) : s.put(v, k); t.oncomplete = ok; t.onerror = () => no(t.error); }); }
    async abrir() {
        try { const b = await this.banco(), l = await new Promise((ok, no) => { const s = b.transaction("edicao").objectStore("edicao"), r = [], c = s.openCursor(); c.onsuccess = () => { const x = c.result; if (!x) return ok(r); r.push([x.key, x.value]); x.continue(); }; c.onerror = () => no(c.error); });
            for (const [k, v] of l) try { if (k.startsWith("malha:")) this.malhas.set(k.slice(6), v); else if (k.startsWith("tinta:")) { const i = await createImageBitmap(v), n = k.slice(6), c = tela(LADO[n.split("_")[0]]); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); this.tinta[n] = c; } else if (k === "clips") this.clips = v.map(x => AnimationClip.parse(x)); } catch (e) { console.warn("edição " + k + ":", e); } } catch (e) { console.warn("sem banco:", e); }
    }
    /* personagem novo: esquece tudo, aqui e no banco */
    async zerar() { clearTimeout(this.tempo); if (this.fila) this.fila.clear(); this.esvaziar(); this.clips = []; try { const b = await this.banco(); await new Promise((ok, no) => { const t = b.transaction("edicao", "readwrite"); t.objectStore("edicao").clear(); t.oncomplete = ok; t.onerror = () => no(t.error); }); } catch (e) { console.warn("zerar:", e); } }
    /* uma espera curta junta várias mudanças numa gravação */
    guardar(que) { if (this.mudo) return; this.fila = this.fila || new Set(); this.fila.add(que); clearTimeout(this.tempo); this.tempo = setTimeout(() => this.gravar(), 700); }
    /* uma gravação de cada vez: quem espera por gravar() sabe que a anterior também acabou, e pode trocar de banco (Dupla.js, Npcs.js) */
    gravar() { return this.gravando = Promise.resolve(this.gravando).then(() => this.gravaJa()); }
    async gravaJa() {
        const f = [...this.fila || []]; if (this.fila) this.fila.clear(); for (const q of f) try { if (q === "clips") await this.por("clips", this.clips.map(c => AnimationClip.toJSON(c))); else if (q.startsWith("tinta:")) { const c = this.tinta[q.slice(6)]; await this.por(q, c ? await new Promise(ok => c.toBlob(ok, "image/png")) : undefined); } else { const m = this.malhas.get(q.slice(6)); await this.por(q, m ? Object.fromEntries(CAMPOS.map(k => [k, m[k] ?? null]).concat([["furada", !!m.furada]])) : undefined); } } catch (e) { console.warn("guardar " + q + ":", e); }
    }
}
/* a pintura e a modelagem do NPC escolhido (Npcs.js) */
const banco = () => { try { const d = JSON.parse(localStorage.getItem("modelagem_3d_npcs")); return d.x[d.atual].banco || "modelagem_3d"; } catch (e) { return "modelagem_3d"; } };
export const edicao = new Edicao(false, banco());
