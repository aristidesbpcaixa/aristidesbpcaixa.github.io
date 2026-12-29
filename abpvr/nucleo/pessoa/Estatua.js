/* =====================================================================
   abpvr — nucleo/pessoa/Estatua.js
   O personagem novo, estilo PUBG: um corpo base (Blender Studio, CC0) só com a roupa de baixo colada; a pessoa muda as medidas e as cores e veste as roupas, que são objetos separados (roupas/).
   Usa o mesmo esqueleto e as mesmas animações do outro (herda só o encaixe dos ossos de Pessoa.js). O criador antigo continua inteiro em Pessoa.js.
     eu.novo = { ligado, sexo, cabelo, med: { medida: -10 a 10 }, veste: { lugar: id }, cor: { corpo, cabelo, base }, pano: { id da roupa: cor } }   (novo.js confere)
   Não conhece nenhuma roupa pelo nome: pergunta a nucleo/roupas.js. A roupa que não abrir fica de fora, e a pessoa aparece com o resto.
   ===================================================================== */
import { CanvasTexture, Color, DoubleSide, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from "three";
import { Pessoa } from "abpvr/pessoa/Pessoa"; import { ler, geometria } from "abpvr/pessoa/malha"; import { fazConta } from "abpvr/pessoa/medidas"; import { ROUPAS, malhaDe } from "abpvr/roupas";
let grao = null; function cimento() { if (grao) return grao; const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); g.fillStyle = "#f7f7f7"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 9000; i++) { g.fillStyle = Math.random() < .5 ? "rgba(110,110,110,.055)" : "rgba(255,255,255,.5)"; g.fillRect(Math.random() * 256, Math.random() * 256, 1.2, 1.2); } grao = new CanvasTexture(c); grao.colorSpace = SRGBColorSpace; grao.wrapS = grao.wrapT = RepeatWrapping; grao.anisotropy = 4; return grao; }

export class Estatua extends Pessoa {
    async por(eu) {
        const vez = ++this.vez, o = eu.novo, ids = Object.values(o.veste).filter(id => ROUPAS[id]), [C, ...panos] = await Promise.all([ler("estatua/corpo_" + o.sexo), ...ids.map(id => malhaDe(id, o.sexo).catch(e => { console.error("roupa " + id + ":", e); return null; }))]); if (vez !== this.vez) return false; const velhas = this.malhas; this.malhas = []; this.tex = [];
        try { this.montarNovo(C, o, ids.map((id, i) => ({ R: ROUPAS[id], m: panos[i] })).filter(r => r.m)); } catch (e) { this.apagar(this.malhas, []); this.malhas = velhas; throw e; } this.apagar(velhas, []);
        /* tira o corpo que estava antes neste modelo */ const l = []; this.modelo.traverse(x => { if (x.isSkinnedMesh && !this.malhas.includes(x)) l.push(x); }); for (const x of l) x.removeFromParent(); this.eu = eu; return true;
    }
    montarNovo(C, o, roupas) {
        const H = C.H, nomes = H.ossos.map(b => b.n), conta = fazConta({ nomes, juntas: Object.fromEntries(H.ossos.map(b => [b.n, b.p])), olho: H.olhos, sexo: o.sexo }, o.med), sobe = Math.max(0, ...roupas.map(r => r.R.sola || 0)), forma = (m, cab) => { const p = m.p.slice(); for (let i = 0; i < p.length; i += 3) { conta(p, i, m.oss, m.pes, i / 3 * 4, cab); p[i + 1] += sobe; } return p; };
        /* as juntas mudam pela mesma conta: cada uma segue o próprio osso */
        const X = Float32Array.from(H.ossos.flatMap(b => b.p)), um = [1, 0, 0, 0]; nomes.forEach((n, i) => { conta(X, i * 3, [i, 0, 0, 0], um, 0); X[i * 3 + 1] += sobe; }); const S = this.esqueleto({ M: { bones: nomes.map((n, i) => ({ name: "mixamorig:" + n, head: [i], tail: [i] })) } }, X), ol = H.olhos.slice(); conta(ol, 0, [nomes.indexOf("Head"), 0, 0, 0], um, 0); this.modelo.userData.olhos = ol[1] + sobe;
        const poe = (nome, m, cor, faces, pano) => this.malha(geometria(m, forma(m, nome === "cabelo"), faces), new MeshStandardMaterial({ color: new Color(cor), map: cimento(), vertexColors: true, roughness: .92, metalness: 0, envMapIntensity: .55, side: pano ? DoubleSide : 0 }), S, nome);
        /* roupa que cobre tudo dispensa a de baixo. A pele escondida não é desenhada */
        const lugares = new Set(roupas.flatMap(r => r.R.cobre)), base = !(o.sexo === "h" ? lugares.has("baixo") : lugares.has("baixo") && lugares.has("cima")), corpo = C.malhas.corpo, tampas = [...base ? [C.malhas.base] : [], ...roupas.map(r => r.m)].map(m => m.cobre).filter(Boolean), F = corpo.faces, fica = [], some = (t, v) => t[v >> 3] >> (v & 7) & 1;
        const cob = new Uint8Array(corpo.luz.length); for (const t of tampas) for (let v = 0; v < cob.length && v >> 3 < t.length; v++) if (some(t, v)) cob[v] = 1; if (tampas.length) for (let i = 0; i < F.length; i += 3) if (!(cob[F[i]] && cob[F[i + 1]] && cob[F[i + 2]])) fica.push(F[i], F[i + 1], F[i + 2]);
        poe("corpo", corpo, o.cor.corpo, tampas.length ? fica : undefined); if (base) poe("base", C.malhas.base, o.cor.base, undefined, true); const cab = C.malhas["cab_" + o.cabelo]; if (cab) poe("cabelo", cab, o.cor.cabelo); for (const { R, m } of roupas) poe("roupa_" + R.id, m, o.pano[R.id] || R.cor, undefined, true);
    }
}
