/* abpvr — nucleo/pessoa/novo.js: o que se pode escolher no personagem novo (Estatua.js), menos as medidas (medidas.js) e as roupas (roupas/). Só listas e conferência; não usa a cena. */
import { conferirMedidas } from "abpvr/pessoa/medidas";
export const CABELOS_NOVOS = { curto: "Curto", rabo: "Rabo de cavalo", chanel: "Chanel", nenhum: "Careca" };
export const CIMENTO = "#a39f95", AZUL = "#3b6184", CORES = [CIMENTO, "#f2efe8", "#5d5f62", "#232427", "#ecc3a0", "#c98d62", "#8a5636", "#4b2d1e", "#b03a30", "#d9772f", "#e3b440", "#4f7d3f", "#2f7f86", AZUL, "#2f5d9e", "#6a4a94", "#c9628c", "#6b4428"];
/* a base: corpo cinza cimento, só com a roupa de baixo. LUGARES = onde uma roupa pode ir, uma por lugar */
export const LUGARES = { cima: "Parte de cima", baixo: "Parte de baixo", corpo: "Corpo inteiro", pes: "Pés" };
export const padraoNovo = (sexo = "h") => ({ ligado: true, sexo, cabelo: sexo === "h" ? "curto" : "rabo", med: {}, veste: {}, cor: { corpo: CIMENTO, cabelo: CIMENTO, base: AZUL }, pano: {} });
const hex = c => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c), nome = c => typeof c === "string" && /^[a-z0-9_]{1,24}$/.test(c);
export function conferirNovo(o) {
    if (!o || typeof o !== "object") return null; const e = padraoNovo(o.sexo === "m" ? "m" : "h"); e.ligado = o.ligado === true; if (Object.hasOwn(CABELOS_NOVOS, o.cabelo)) e.cabelo = o.cabelo; e.med = conferirMedidas(o.med); for (const k in e.cor) if (o.cor && hex(o.cor[k])) e.cor[k] = o.cor[k].toLowerCase();
    if (o.veste && typeof o.veste === "object") for (const k in LUGARES) if (Object.hasOwn(o.veste, k) && nome(o.veste[k])) e.veste[k] = o.veste[k]; if (o.pano && typeof o.pano === "object") for (const k of Object.keys(o.pano).slice(0, 60)) if (nome(k) && k !== "constructor" && hex(o.pano[k])) e.pano[k] = o.pano[k].toLowerCase(); return e;
}
/* veste uma roupa: ela tira só o que ocupa o mesmo lugar */
export function vestir(veste, lugar, id) { const v = { ...veste, [lugar]: id }; if (lugar === "corpo") { delete v.cima; delete v.baixo; } else if (lugar === "cima" || lugar === "baixo") delete v.corpo; return v; }
