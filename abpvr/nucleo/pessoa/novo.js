/* abpvr — nucleo/pessoa/novo.js: o que se pode escolher no personagem novo (Estatua.js), menos as medidas (medidas.js) e as roupas (roupas/). Só listas e conferência; não usa a cena. */
import { conferirMedidas } from "abpvr/pessoa/medidas"; import { SOBRANCELHAS_NOVAS } from "abpvr/pessoa/pintura";
export const CABELOS_NOVOS = { curto: "Curto", raspado: "Raspado", topete: "Topete", lado: "De lado", cacheado: "Cacheado", afro: "Black power", moicano: "Moicano", rabo: "Rabo de cavalo", coque: "Coque", chanel: "Chanel", longo: "Longo", trancas: "Tranças", nenhum: "Careca" };
/* rala é só pintura; as outras têm malha em modelos/cabeca/ */
export const BARBAS_NOVAS = { nenhuma: "Sem barba", rala: "Rala", bigode: "Bigode", cavanhaque: "Cavanhaque", cheia: "Cheia" };
export const CORES_OLHO = ["#5b3a22", "#2e1b10", "#8a6234", "#6f7a3a", "#3f7a55", "#3d74a8", "#7f98a8", "#6b6b6b", "#7a4a9a", "#b03a30"];
/* a maquiagem: por parte do rosto, id: [nome, opções, a cor que usa]. Quem pinta é pintura.js */
export const MAQUIAGEM = {
    olhos: { sombra: ["Sombra", { nenhum: "Sem", leve: "Leve", forte: "Forte" }, "sombra"], delin: ["Delineador", { nenhum: "Sem", fino: "Fino", gatinho: "Gatinho", grosso: "Grosso" }, "delin"], cilios: ["Cílios", { naturais: "Naturais", longos: "Longos", cheios: "Cheios" }] },
    boca: { batom: ["Batom", { nenhum: "Sem", fosco: "Fosco", brilho: "Brilhante" }, "batom"], contorno: ["Contorno da boca", { nenhum: "Sem", leve: "Leve", forte: "Forte" }] },
    cabeca: { blush: ["Blush", { nenhum: "Sem", leve: "Leve", forte: "Forte" }, "blush"] }
};
export const CORES_MAQ = { sombra: ["#8a5a44", "#b07a5a", "#c98a9a", "#a03f5a", "#7a4a9a", "#3d5fa8", "#2f7f86", "#4f7d3f", "#c9a04a", "#8f949c", "#2a2a30", "#e8d8c8"], delin: ["#17120f", "#4a2d1e", "#24346e", "#1f5a4a", "#5a2a6a", "#a02a3a", "#f2efe8"], batom: ["#b3202c", "#8a1828", "#d0405a", "#e07a8a", "#c9628c", "#a04a5a", "#b5684f", "#d9654a", "#7a2f4a", "#5a1f3a", "#6b4030", "#2a1a20"], blush: ["#d9707a", "#e08a78", "#c95a6a", "#c97a50", "#a04a50", "#9a5aa0"] };
export const CIMENTO = "#a39f95", AZUL = "#3b6184", CORES = [CIMENTO, "#f2efe8", "#5d5f62", "#232427", "#ecc3a0", "#c98d62", "#8a5636", "#4b2d1e", "#b03a30", "#d9772f", "#e3b440", "#4f7d3f", "#2f7f86", AZUL, "#2f5d9e", "#6a4a94", "#c9628c", "#6b4428"];
/* a base: corpo cinza cimento, só com a roupa de baixo. LUGARES = onde uma roupa pode ir, uma por lugar */
export const LUGARES = { cima: "Parte de cima", baixo: "Parte de baixo", corpo: "Corpo inteiro", pes: "Pés" };
export const padraoNovo = (sexo = "h") => ({ ligado: true, sexo, cabelo: sexo === "h" ? "curto" : "rabo", med: {}, veste: {}, sobr: sexo === "h" ? "natural" : "arqueada", barba: "nenhuma", maq: { sombra: "nenhum", delin: sexo === "h" ? "nenhum" : "fino", cilios: "naturais", batom: "nenhum", contorno: "nenhum", blush: "nenhum" }, cor: { corpo: CIMENTO, cabelo: "#4a3324", base: AZUL, olhos: "#5b3a22", sobr: "#3f3027", boca: sexo === "h" ? "#9a6f64" : "#a8584f", barba: "#4a3324", sombra: "#8a5a44", delin: "#17120f", batom: "#b3202c", blush: "#d9707a" }, pano: {} });
const hex = c => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c), nome = c => typeof c === "string" && /^[a-z0-9_]{1,24}$/.test(c);
export function conferirNovo(o) {
    if (!o || typeof o !== "object") return null; const e = padraoNovo(o.sexo === "m" ? "m" : "h"); e.ligado = o.ligado === true; if (Object.hasOwn(CABELOS_NOVOS, o.cabelo)) e.cabelo = o.cabelo; if (Object.hasOwn(SOBRANCELHAS_NOVAS, o.sobr)) e.sobr = o.sobr; if (e.sexo === "h" && Object.hasOwn(BARBAS_NOVAS, o.barba)) e.barba = o.barba; e.med = conferirMedidas(o.med); if (o.maq && typeof o.maq === "object") for (const g in MAQUIAGEM) for (const k in MAQUIAGEM[g]) if (Object.hasOwn(o.maq, k) && Object.hasOwn(MAQUIAGEM[g][k][1], o.maq[k])) e.maq[k] = o.maq[k]; for (const k in e.cor) if (o.cor && hex(o.cor[k])) e.cor[k] = o.cor[k].toLowerCase();
    if (o.veste && typeof o.veste === "object") for (const k in LUGARES) if (Object.hasOwn(o.veste, k) && nome(o.veste[k])) e.veste[k] = o.veste[k]; if (o.pano && typeof o.pano === "object") for (const k of Object.keys(o.pano).slice(0, 60)) if (nome(k) && k !== "constructor" && hex(o.pano[k])) e.pano[k] = o.pano[k].toLowerCase(); return e;
}
/* veste uma roupa: ela tira só o que ocupa o mesmo lugar */
export function vestir(veste, lugar, id) { const v = { ...veste, [lugar]: id }; if (lugar === "corpo") { delete v.cima; delete v.baixo; } else if (lugar === "cima" || lugar === "baixo") delete v.corpo; return v; }
