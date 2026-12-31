/* abpvr — nucleo/pessoa/novo.js: o que se pode escolher no personagem novo (Estatua.js), menos as medidas (medidas.js) e as roupas (roupas/). Só listas e conferência; não usa a cena. */
import { conferirMedidas } from "abpvr/pessoa/medidas"; import { SOBRANCELHAS_NOVAS } from "abpvr/pessoa/pintura";
export const CABELOS_NOVOS = { curto: "Curto", raspado: "Raspado", topete: "Topete", lado: "De lado", cacheado: "Cacheado", afro: "Black power", moicano: "Moicano", rabo: "Rabo de cavalo", coque: "Coque", chanel: "Chanel", longo: "Longo", trancas: "Tranças", nenhum: "Careca" };
/* rala é só pintura; as outras têm malha em modelos/cabeca/ */
export const BARBAS_NOVAS = { nenhuma: "Sem barba", rala: "Rala", bigode: "Bigode", cavanhaque: "Cavanhaque", cheia: "Cheia" };
export const CORES_OLHO = ["#5b3a22", "#2e1b10", "#8a6234", "#6f7a3a", "#3f7a55", "#3d74a8", "#7f98a8", "#6b6b6b", "#7a4a9a", "#b03a30"];
/* a maquiagem e os efeitos: id: [nome, opções, a cor que usa]. A primeira opção é "sem". Quem pinta: pintura.js (olhos, boca, blush) e efeitos.js (o resto) */
export const MAQUIAGEM = {
    maquiagem: {
        sombra: ["Sombra nos olhos", { nenhum: "Sem", leve: "Leve", forte: "Forte", esfumada: "Esfumada", colorida: "Até a sobrancelha" }, "sombra"], delin: ["Delineador", { nenhum: "Sem", fino: "Fino", gatinho: "Gatinho", grosso: "Grosso" }, "delin"], cilios: ["Cílios", { naturais: "Naturais", longos: "Longos", cheios: "Cheios" }],
        batom: ["Batom", { nenhum: "Sem", fosco: "Fosco", brilho: "Brilhante" }, "batom"], contorno: ["Contorno da boca", { nenhum: "Sem", leve: "Leve", forte: "Forte" }], blush: ["Blush", { nenhum: "Sem", leve: "Leve", forte: "Forte" }, "blush"],
        contornoRosto: ["Contorno do rosto", { nenhum: "Sem", leve: "Leve", forte: "Forte" }], ilumina: ["Iluminador", { nenhum: "Sem", leve: "Leve", forte: "Forte" }], sardas: ["Sardas", { nenhum: "Sem", poucas: "Poucas", muitas: "Muitas" }], pinta: ["Pinta", { nenhum: "Sem", boca: "Perto da boca", bochecha: "Bochecha", queixo: "Queixo" }]
    },
    efeitos: {
        lente: ["Olhos", { nenhum: "Normais", cansado: "Cansados", cego: "Cegos", vermelho: "Vermelhos", preto: "Pretos", gato: "De gato", branco: "Só brancos" }], olheiras: ["Olheiras", { nenhum: "Sem", leve: "Leve", forte: "Forte", fundas: "Fundas" }, "olheira"], manchas: ["Pele estragada", { nenhum: "Sem", doente: "Doente", podre: "Podre" }], veias: ["Veias", { nenhum: "Sem", leve: "Leve", forte: "Forte" }],
        sangue: ["Sangue", { nenhum: "Sem", boca: "Boca", nariz: "Nariz", testa: "Testa", respingos: "Respingos", muito: "Muito" }, "sangue"], cicatriz: ["Cicatriz", { nenhum: "Sem", olho: "No olho", bochecha: "Bochecha", testa: "Testa costurada", sorriso: "Sorriso costurado", todas: "Várias" }], costura: ["Boca costurada", { nenhum: "Não", sim: "Sim" }], rachaduras: ["Rachaduras", { nenhum: "Sem", poucas: "Poucas", muitas: "Muitas" }],
        pintura: ["Pintura no rosto", { nenhum: "Sem", guerra: "Guerra", faixa: "Faixa nos olhos", metade: "Metade", tigre: "Tigre", gatinho: "Gatinho", palhaco: "Palhaço", caveira: "Caveira" }, "pintura"], lagrimas: ["Lágrimas de tinta", { nenhum: "Sem", sim: "Sim" }, "pintura"]
    }
};
const nada = {}; for (const g in MAQUIAGEM) for (const k in MAQUIAGEM[g]) nada[k] = Object.keys(MAQUIAGEM[g][k][1])[0]; export const SEM_MAQUIAGEM = nada;
export const CORES_MAQ = { sombra: ["#8a5a44", "#b07a5a", "#c98a9a", "#a03f5a", "#7a4a9a", "#3d5fa8", "#2f7f86", "#4f7d3f", "#c9a04a", "#8f949c", "#2a2a30", "#e8d8c8"], delin: ["#17120f", "#4a2d1e", "#24346e", "#1f5a4a", "#5a2a6a", "#a02a3a", "#f2efe8"], batom: ["#b3202c", "#8a1828", "#d0405a", "#e07a8a", "#c9628c", "#a04a5a", "#b5684f", "#d9654a", "#7a2f4a", "#5a1f3a", "#6b4030", "#2a1a20"], blush: ["#d9707a", "#e08a78", "#c95a6a", "#c97a50", "#a04a50", "#9a5aa0"], olheira: ["#4a2a3a", "#2a1a20", "#5a2420", "#3a3a20", "#2a2a4a", "#6a3a5a"], sangue: ["#7a0c0c", "#a01414", "#4a0808", "#2a6a1c", "#1c1c24", "#3a5ab0"], pintura: ["#1a1614", "#b3202c", "#2f5d9e", "#f2efe8", "#4f7d3f", "#e3b440", "#d9772f", "#6a4a94"] };
/* personagens prontos: trocam a cor da pele, a maquiagem e os efeitos. med = o que somar às medidas do rosto */
export const PRONTOS = {
    zumbi: ["Zumbi", { corpo: "#98986a", boca: "#5a4a48", sobr: "#3a3226", olheira: "#3a2a2a", sangue: "#5a0c0c" }, { lente: "cego", olheiras: "forte", manchas: "doente", veias: "leve", sangue: "boca" }, { bochechas: -9, macas: 6, olhos: 2 }],
    podre: ["Zumbi podre", { corpo: "#80804e", boca: "#3a2c2a", sobr: "#2a241c", olheira: "#2a1a18", sangue: "#4a0808" }, { lente: "branco", olheiras: "fundas", manchas: "podre", veias: "forte", sangue: "muito", cicatriz: "todas" }, { bochechas: -10, macas: 9, maxilar: 4 }],
    vampiro: ["Vampiro", { corpo: "#dcd6d0", batom: "#6a1018", sombra: "#4a1a26", sobr: "#1c1614", olheira: "#6a3a4a", sangue: "#8a0c10" }, { lente: "vermelho", sombra: "forte", batom: "fosco", olheiras: "leve", contornoRosto: "forte", sangue: "boca" }, { macas: 6, bochechas: -5 }],
    caveira: ["Caveira", { corpo: "#2a2826" }, { pintura: "caveira", lente: "preto" }, {}],
    palhaco: ["Palhaço", { corpo: "#ecc3a0", pintura: "#2f5d9e", sobr: "#1c1614" }, { pintura: "palhaco" }, {}],
    palhacoMau: ["Palhaço do mal", { corpo: "#c8c4bc", pintura: "#1a1614", olheira: "#1a1214", sobr: "#1c1614" }, { pintura: "palhaco", lente: "gato", olheiras: "forte", cicatriz: "sorriso", lagrimas: "sim" }, { cantos: 9 }],
    demonio: ["Demônio", { olhos: "#e3b440", corpo: "#8f2a22", olheira: "#1c0a0a", batom: "#1c0a0a", sobr: "#140a08" }, { lente: "gato", olheiras: "forte", batom: "fosco", veias: "forte", contornoRosto: "forte" }, { inclOlhos: 8, sobrancelha: -4, macas: 7, queixo: 5 }],
    bruxa: ["Bruxa", { corpo: "#7f9a62", batom: "#2a1a20", sombra: "#5a2a6a", sobr: "#1c1614" }, { sombra: "colorida", delin: "gatinho", batom: "fosco", pinta: "queixo", contornoRosto: "forte" }, { compNariz: 8, frenteNariz: 9, curvaNariz: 8, queixo: 9 }],
    boneca: ["Boneca de porcelana", { corpo: "#ece4dc", batom: "#b3202c", blush: "#d9707a", sombra: "#c98a9a" }, { rachaduras: "muitas", blush: "forte", batom: "brilho", cilios: "cheios", sombra: "leve", delin: "fino" }, { olhos: 8, boca: -7 }],
    fantasma: ["Fantasma", { corpo: "#d4dce4", olheira: "#2a2a4a", boca: "#8a94a4", sobr: "#8a94a4" }, { lente: "branco", olheiras: "fundas" }, { bochechas: -7 }],
    estatua: ["Estátua rachada", { corpo: "#a39f95", boca: "#8d8980", sobr: "#7d7970" }, { lente: "branco", rachaduras: "muitas" }, {}],
    guerreiro: ["Guerreiro", { corpo: "#c98d62", pintura: "#1a1614" }, { pintura: "guerra", cicatriz: "olho" }, { maxilar: 6 }],
    festa: ["Festa", { sombra: "#7a4a9a", batom: "#d0405a" }, { sombra: "esfumada", delin: "gatinho", cilios: "cheios", batom: "brilho", contorno: "leve", blush: "leve", contornoRosto: "leve", ilumina: "forte" }, {}]
};
export const CIMENTO = "#a39f95", AZUL = "#3b6184", CORES = [CIMENTO, "#f2efe8", "#5d5f62", "#232427", "#ecc3a0", "#c98d62", "#8a5636", "#4b2d1e", "#b03a30", "#d9772f", "#e3b440", "#4f7d3f", "#2f7f86", AZUL, "#2f5d9e", "#6a4a94", "#c9628c", "#6b4428"];
/* a base: corpo cinza cimento, só com a roupa de baixo. LUGARES = onde uma roupa pode ir, uma por lugar */
export const LUGARES = { cima: "Parte de cima", baixo: "Parte de baixo", corpo: "Corpo inteiro", pes: "Pés" };
export const padraoNovo = (sexo = "h") => ({ ligado: true, sexo, cabelo: sexo === "h" ? "curto" : "rabo", med: {}, veste: {}, sobr: sexo === "h" ? "natural" : "arqueada", barba: "nenhuma", maq: { ...SEM_MAQUIAGEM, delin: sexo === "h" ? "nenhum" : "fino" }, cor: { corpo: CIMENTO, cabelo: "#4a3324", base: AZUL, olhos: "#5b3a22", sobr: "#3f3027", boca: sexo === "h" ? "#9a6f64" : "#a8584f", barba: "#4a3324", sombra: "#8a5a44", delin: "#17120f", batom: "#b3202c", blush: "#d9707a", olheira: "#4a2a3a", sangue: "#7a0c0c", pintura: "#1a1614" }, pano: {} });
const hex = c => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c), nome = c => typeof c === "string" && /^[a-z0-9_]{1,24}$/.test(c);
export function conferirNovo(o) {
    if (!o || typeof o !== "object") return null; const e = padraoNovo(o.sexo === "m" ? "m" : "h"); e.ligado = o.ligado === true; if (Object.hasOwn(CABELOS_NOVOS, o.cabelo)) e.cabelo = o.cabelo; if (Object.hasOwn(SOBRANCELHAS_NOVAS, o.sobr)) e.sobr = o.sobr; if (e.sexo === "h" && Object.hasOwn(BARBAS_NOVAS, o.barba)) e.barba = o.barba; e.med = conferirMedidas(o.med); if (o.maq && typeof o.maq === "object") for (const g in MAQUIAGEM) for (const k in MAQUIAGEM[g]) if (Object.hasOwn(o.maq, k) && Object.hasOwn(MAQUIAGEM[g][k][1], o.maq[k])) e.maq[k] = o.maq[k]; for (const k in e.cor) if (o.cor && hex(o.cor[k])) e.cor[k] = o.cor[k].toLowerCase();
    if (o.veste && typeof o.veste === "object") for (const k in LUGARES) if (Object.hasOwn(o.veste, k) && nome(o.veste[k])) e.veste[k] = o.veste[k]; if (o.pano && typeof o.pano === "object") for (const k of Object.keys(o.pano).slice(0, 60)) if (nome(k) && k !== "constructor" && hex(o.pano[k])) e.pano[k] = o.pano[k].toLowerCase(); return e;
}
/* veste uma roupa: ela tira só o que ocupa o mesmo lugar */
export function vestir(veste, lugar, id) { const v = { ...veste, [lugar]: id }; if (lugar === "corpo") { delete v.cima; delete v.baixo; } else if (lugar === "cima" || lugar === "baixo") delete v.corpo; return v; }
