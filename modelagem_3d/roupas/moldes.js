/* =====================================================================
   modelagem_3d — roupas/moldes.js
   As roupas do personagem: os moldes, onde cada um veste e a conferência da receita. Quem corta e pinta é tecido.js.
     o.roupas = { cima, baixo, corpo, pes }   cada uma é uma receita { base, estampa, cor, cor2, tamanho, comprimento, mangas, texto, emoji }
   Molde novo: uma linha em MOLDES_ROUPA e outra em CORTE; se for colado no corpo, a função em JUSTAS (tecido.js).
   ===================================================================== */
/* cada molde: [nome, o que é] */
export const MOLDES_ROUPA = {
    camiseta: ["Camiseta", "larguinha, manga curta. mangas 0 = regata; comprimento 40 = cropped"], blusa: ["Blusa justa", "colada, de manga comprida. mangas 100 = até o punho, 50 = cotovelo; comprimento 0 = cropped"], calca: ["Calça", "comprimento 50 = bermuda"], short: ["Short", "comprimento 100 = normal, 30 = curtinho"], legging: ["Legging", "calça colada. comprimento 50 = no joelho, 10 = short de ciclista"],
    saia: ["Saia", "rodada, da cintura para baixo. comprimento 0 = minissaia, 100 = no joelho, 200 = longa até o pé"], vestido: ["Vestido", "rodado, de manga curta. comprimento 0 = curto, 100 = no joelho, 200 = longo"], maio: ["Maiô", "peça única de banho ou body. comprimento 50 = normal, 100 = mais coberto na perna"], biquini_cima: ["Parte de cima do biquíni", "só a parte de cima"], biquini_baixo: ["Biquíni ou sunga", "parte de baixo do biquíni, ou sunga de homem. comprimento 50 = biquíni, 100 = sunga"], tenis: ["Tênis", "o par"]
};
export const COM_PEITO = ["camiseta", "blusa", "vestido", "maio"], COM_MANGA = ["camiseta", "blusa", "vestido"], ESTAMPAS = ["lisa", "listras", "listras_em_pe", "xadrez", "bolinhas", "camuflada", "estrelas", "flores", "coracoes", "degrade"], NOME_ESTAMPA = { lisa: "Lisa", listras: "Listras", listras_em_pe: "Em pé", xadrez: "Xadrez", bolinhas: "Bolinhas", camuflada: "Camuflada", estrelas: "Estrelas", flores: "Flores", coracoes: "Corações", degrade: "Degradê" };
export const LUGARES = { cima: "Parte de cima", baixo: "Parte de baixo", corpo: "Peça inteira", pes: "Pés" };
/* [lugar, o que cobre, de que malha sai]   "" = do próprio corpo. O que não cobre deixa a roupa de baixo aparecer */
export const CORTE = { camiseta: ["cima", ["cima"], "camiseta"], blusa: ["cima", ["cima"], ""], biquini_cima: ["cima", ["cima"], ""], calca: ["baixo", ["baixo"], "calca"], short: ["baixo", ["baixo"], "short"], legging: ["baixo", ["baixo"], ""], saia: ["baixo", [], "vestido"], biquini_baixo: ["baixo", ["baixo"], ""], vestido: ["corpo", ["cima"], "vestido"], maio: ["corpo", ["cima", "baixo"], ""], tenis: ["pes", ["pes"], "tenis"] };
export const SOLA = { tenis: .0135 }, TEM = Object.hasOwn;
const num = (v, a, b, pad) => { v = typeof v === "string" ? parseFloat(v) : v; return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : pad; }, cor = (c, pad) => { c = String(c || "").trim().toLowerCase(); if (/^#[0-9a-f]{3}$/.test(c)) c = "#" + [...c.slice(1)].map(x => x + x).join(""); return /^#[0-9a-f]{6}$/.test(c) ? c : pad; }, um = (v, l, pad) => l.includes(v) ? v : pad, tres = (v, a, b, pad) => Array.isArray(v) && v.length === 3 ? v.map((x, i) => num(x, a, b, pad[i])) : pad.slice();
const limpo = (t, n) => String(t ?? "").replace(/[<>\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().slice(0, n), arr = x => Math.round(x * 1000) / 1000;
export function conferirRoupa(o) {
    if (!o || typeof o !== "object" || !TEM(CORTE, o.base)) return null; const base = o.base, longa = base === "saia" || base === "vestido";
    return { base, estampa: um(o.estampa, ESTAMPAS, "lisa"), cor: cor(o.cor, "#d8d2c4"), cor2: cor(o.cor2, "#2a2f36"), tamanho: arr(num(o.tamanho, 1, 10, 4)), comprimento: Math.round(num(o.comprimento, 0, longa ? 200 : 100, base === "maio" || base === "biquini_baixo" ? 50 : 100)), mangas: Math.round(num(o.mangas, 0, 100, 100)), texto: limpo(o.texto, 12), emoji: [...limpo(o.emoji, 12)].length <= 4 ? limpo(o.emoji, 12) : "" };
}
export function conferirRoupas(o) { const r = {}; for (const k in LUGARES) { const x = conferirRoupa(o && o[k]); if (x && CORTE[x.base][0] === k) r[k] = x; } if (r.corpo) { delete r.cima; delete r.baixo; } return r; }
/* veste uma peça: sai só o que ocupa o mesmo lugar */
export function vestir(roupas, x) { const l = CORTE[x.base][0], r = { ...roupas, [l]: x }; if (l === "corpo") { delete r.cima; delete r.baixo; } else if (l !== "pes") delete r.corpo; return r; }
/* o que muda o corte; cor e estampa não mudam */
export const chaveDe = (r, sexo) => "roupa:" + [r.base, r.comprimento, r.mangas, sexo].join("_");
