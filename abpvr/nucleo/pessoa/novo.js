/* abpvr — nucleo/pessoa/novo.js: o que se pode escolher no personagem novo (Estatua.js). Só listas e conferência; não usa a cena. */
export const CABELOS_NOVOS = { curto: "Curto", rabo: "Rabo de cavalo", chanel: "Chanel", nenhum: "Careca" };
/* [nome, malhas] */
export const ROUPAS_NOVAS = { calca: ["Camiseta e calça", ["camiseta", "calca"]], short: ["Camiseta e short", ["camiseta", "short"]], vestido: ["Vestido", ["vestido"]] };
export const PARTES = { corpo: "Corpo", cabelo: "Cabelo", cima: "Camiseta ou vestido", baixo: "Calça ou short", tenis: "Tênis" };
export const CIMENTO = "#a39f95", CORES = [CIMENTO, "#f2efe8", "#5d5f62", "#232427", "#ecc3a0", "#c98d62", "#8a5636", "#4b2d1e", "#b03a30", "#d9772f", "#e3b440", "#4f7d3f", "#2f7f86", "#2f5d9e", "#6a4a94", "#c9628c", "#6b4428", "#b08a48"];
/* tudo cinza cimento, para a pessoa pintar */
export const padraoNovo = (sexo = "h") => ({ ligado: true, sexo, cabelo: sexo === "h" ? "curto" : "rabo", roupa: "calca", tenis: true, cor: { corpo: CIMENTO, cabelo: CIMENTO, cima: CIMENTO, baixo: CIMENTO, tenis: CIMENTO } });
export function conferirNovo(o) {
    if (!o || typeof o !== "object") return null; const e = padraoNovo(o.sexo === "m" ? "m" : "h"); e.ligado = o.ligado === true; if (Object.hasOwn(CABELOS_NOVOS, o.cabelo)) e.cabelo = o.cabelo; if (Object.hasOwn(ROUPAS_NOVAS, o.roupa)) e.roupa = o.roupa; e.tenis = o.tenis !== false; for (const k in e.cor) if (o.cor && typeof o.cor[k] === "string" && /^#[0-9a-f]{6}$/i.test(o.cor[k])) e.cor[k] = o.cor[k].toLowerCase(); return e;
}
