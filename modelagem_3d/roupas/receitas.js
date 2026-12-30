/* =====================================================================
   modelagem_3d — roupas/receitas.js
   O que a IA pode criar aqui: personagem e roupa. Ela não escreve código: manda uma RECEITA (JSON, num bloco ```jogo), que é conferida. Nada do que ela escreve é executado.
     guia() o texto que ensina a IA · lerReceita(texto) -> receita conferida, ou Error · pessoaDe(r, atual) -> o que muda em criador.o
   ===================================================================== */
import { CABELOS_NOVOS, BARBAS_NOVAS, MAQUIAGEM, SEM_MAQUIAGEM, PRONTOS, padraoNovo, conferirNovo } from "modelagem/novo"; import { MEDIDAS } from "modelagem/medidas"; import { SOBRANCELHAS_NOVAS } from "modelagem/pintura"; import { MOLDES_ROUPA, COM_PEITO, ESTAMPAS, conferirRoupa } from "modelagem/moldes";
/* outros nomes que a IA usa para o mesmo molde */
const APELIDOS = [[/bi[qk]u[ií]ni.*(cima|top|suti)|suti[ãa]|^top\b/i, "biquini_cima"], [/bi[qk]u[ií]ni|sunga|tanga|calcinha/i, "biquini_baixo"], [/\bsaia|minissaia/i, "saia"], [/mai[oôó]|\bbody\b/i, "maio"], [/legging|meia-?cal[çc]a|ciclista/i, "legging"], [/blusa|manga (longa|comprida)|segunda pele/i, "blusa"], [/vestido/i, "vestido"], [/short/i, "short"], [/cal[çc]a|bermuda|jeans/i, "calca"], [/camis|regata|cropped/i, "camiseta"], [/t[eê]nis|sapato/i, "tenis"]], apelido = t => (APELIDOS.find(([x]) => x.test(String(t || "").replace(/_/g, " "))) || [])[1];
const TIPOS_ROUPA = Object.keys(MOLDES_ROUPA);

/* ---------------- os exemplos padrão ---------------- */
export const EXEMPLOS = {
    personagem: { fazer: "personagem", nome: "Zumbi pirata", comecar: "zero", sexo: "h", pronto: "zumbi", cabelo: "longo", barba: "cheia", sobr: "grossa", med: { peso: -4, ombros: 3, macas: 6, bochechas: -8, nariz: 4 }, maq: { lente: "cego", olheiras: "fundas", manchas: "podre", cicatriz: "olho", sangue: "boca" }, cor: { corpo: "#8a9068", cabelo: "#2a211c", barba: "#2a211c", sangue: "#5a0c0c" } },
    roupa: { fazer: "roupa", nome: "Camisa de marujo", base: "camiseta", estampa: "listras", cor: "#e8e2d2", cor2: "#27406b", tamanho: 4, comprimento: 100, mangas: 100, texto: "", emoji: "⚓" }
};

/* ---------------- o que a IA recebe ---------------- */
const lista = o => Object.keys(o).join(", ");
export function guia() {
    const maq = Object.values(MAQUIAGEM).flatMap(g => Object.entries(g)).map(([k, [nome, op]]) => k + " (" + nome + "): " + lista(op)).join("\n"), ex = o => "```jogo\n" + JSON.stringify(o) + "\n```";
    return ["=== OFICINA: O QUE VOCÊ PODE CRIAR AQUI ===", "Quando a pessoa pedir para criar ou mudar o personagem ou uma roupa, faça de verdade: diga em uma ou duas frases o que fez e termine com um bloco ```jogo contendo só um JSON (uma receita). O site confere e já põe no personagem, com um botão para voltar como estava. Não explique o JSON nem peça para a pessoa copiar. Uma receita por bloco; pode mandar mais de um bloco. Fora desses pedidos, não mande bloco ```jogo. Para mudar algo que você já criou, mande a receita inteira de novo com o mesmo nome. Só existem os tipos abaixo. Se pedirem outra coisa (arma, carro, casa), diga que aqui ainda não dá.", "Cores sempre em #rrggbb.",
        "--- personagem ---\ncomecar: \"zero\" (pessoa nova) ou \"atual\" (muda só o que você mandar; use quando pedirem uma mudança). sexo: h ou m. pronto (opcional, dá a base): " + lista(PRONTOS) + ".\ncabelo: " + lista(CABELOS_NOVOS) + ". barba (só h): " + lista(BARBAS_NOVAS) + ". sobr: " + lista(SOBRANCELHAS_NOVAS) + ".\nmed: números inteiros de -10 a 10 (0 = normal). Chaves: " + Object.entries(MEDIDAS).map(([k, [n, g]]) => k + (n.toLowerCase() === k.toLowerCase() ? "" : " (" + n + (g === "corpo" || g === "cabeca" ? "" : ", " + g) + ")")).join(", ") + ".\nmaq:\n" + maq + "\ncor: " + lista(padraoNovo("h").cor) + ". corpo é a pele; base é a roupa de baixo.\nExemplo padrão:\n" + ex(EXEMPLOS.personagem),
        "--- roupa ---\n" + guiaRoupa()].join("\n\n");
}
export function guiaRoupa() { const ex = o => "```jogo\n" + JSON.stringify(o) + "\n```"; return "base (o molde):\n" + Object.entries(MOLDES_ROUPA).map(([k, x]) => k + ": " + x[1]).join("\n") + "\nUse sempre o molde da peça pedida. Biquíni completo = duas receitas, biquini_cima e biquini_baixo. Se nenhum molde serve (casaco, chapéu, bota), diga que ainda não tem esse molde e ofereça o mais parecido; nunca mande outra peça com o nome da que pediram. Se a pessoa mandar uma foto de roupa, copie dela o molde, as cores, a estampa e o comprimento.\nestampa: " + ESTAMPAS.join(", ") + ". cor = fundo, cor2 = desenho. tamanho do desenho 1 (miúdo) a 10 (grande). comprimento 0 a 100 (saia e vestido vão até 200). mangas 0 a 100 (0 = sem manga; só camiseta, blusa e vestido). texto (até 12 letras) ou emoji: aparece no peito, só em " + COM_PEITO.join(", ") + ".\nPara um conjunto, mande uma receita para cada peça.\nExemplo padrão:\n" + ex(EXEMPLOS.roupa); }

/* ---------------- conferir ---------------- */
const num = (v, a, b, pad) => { v = typeof v === "string" ? parseFloat(v) : v; return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : pad; }, cor = (c, pad) => { c = String(c || "").trim().toLowerCase(); if (/^#[0-9a-f]{3}$/.test(c)) c = "#" + [...c.slice(1)].map(x => x + x).join(""); return /^#[0-9a-f]{6}$/.test(c) ? c : pad; };
const limpo = (t, n) => String(t ?? "").replace(/[<>\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().slice(0, n);
const CONFERE = {
    personagem(o, nome) { const r = { fazer: "personagem", nome, comecar: o.comecar === "atual" ? "atual" : "zero" }; if (o.sexo === "h" || o.sexo === "m") r.sexo = o.sexo; if (Object.hasOwn(PRONTOS, o.pronto)) r.pronto = o.pronto; for (const [k, l] of [["cabelo", CABELOS_NOVOS], ["barba", BARBAS_NOVAS], ["sobr", SOBRANCELHAS_NOVAS]]) if (typeof o[k] === "string" && Object.hasOwn(l, o[k])) r[k] = o[k]; for (const k of ["med", "maq", "cor"]) if (o[k] && typeof o[k] === "object" && !Array.isArray(o[k])) r[k] = { ...o[k] }; if (r.med) for (const k in r.med) if (Object.hasOwn(MEDIDAS, k)) r.med[k] = Math.round(num(r.med[k], -10, 10, 0)); else delete r.med[k]; if (r.cor) for (const k in r.cor) { const c = cor(r.cor[k]); if (c && Object.hasOwn(padraoNovo("h").cor, k)) r.cor[k] = c; else delete r.cor[k]; } if (r.maq) for (const k in r.maq) if (!Object.values(MAQUIAGEM).some(g => Object.hasOwn(g, k) && Object.hasOwn(g[k][1], r.maq[k]))) delete r.maq[k]; return r; },
    roupa(o, nome) {
        let base = TIPOS_ROUPA.includes(o.base) ? o.base : apelido(o.base) || apelido(nome); if (!base) throw new Error("Ainda não tenho molde para esta peça."); const dito = apelido(nome); /* pediram saia e veio o molde da camiseta */ if (base === "camiseta" && dito && dito !== base) base = dito;
const r = { fazer: "roupa", nome, ...conferirRoupa({ ...o, base }) }; return r; }
};
export function conferirReceita(o) { if (!o || typeof o !== "object" || !Object.hasOwn(CONFERE, o.fazer)) throw new Error("Não conheço este tipo de receita."); return CONFERE[o.fazer](o, limpo(o.nome, 24) || { personagem: "Personagem", roupa: "Roupa" }[o.fazer]); }
/* aceita os deslizes comuns de quem escreve JSON à mão: comentários e vírgula sobrando */
export function lerJson(t) { let o; try { o = JSON.parse(t); } catch (e) { try { o = JSON.parse(String(t).replace(/^\s*\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/,\s*([}\]])/g, "$1")); } catch (x) { throw new Error("A receita veio cortada ou com erro."); } } return o; }

export function pessoaDe(r, atual) {
    const zero = r.comecar !== "atual" || !atual, sexo = r.sexo || (zero ? atual ? atual.sexo : "h" : atual.sexo), b = zero || atual.sexo !== sexo ? { ...padraoNovo(sexo), ...zero ? {} : { med: atual.med, maq: atual.maq, cor: atual.cor, cabelo: atual.cabelo } } : atual, [, pc, pm, pd] = PRONTOS[r.pronto] || [];
    return conferirNovo({ ...b, ligado: true, sexo, cabelo: r.cabelo || b.cabelo, barba: r.barba || b.barba, sobr: r.sobr || b.sobr, med: { ...b.med, ...pd, ...r.med }, maq: { ...b.maq, ...pm ? { ...SEM_MAQUIAGEM, ...pm } : {}, ...r.maq }, cor: { ...b.cor, ...pc, ...r.cor } });
}
