/* =====================================================================
   abpvr — ia/papel.js
   Quem a IA é. tipo: "guia" (o guia do jogo), "normal" (IA comum) ou "outro" (papel.texto diz qual). Muda na Config, no que a pessoa pede na conversa (pedido),
   ou pela marca <papel> que a IA devolve (arrumarFala). O que ela sabe do jogo vem de IA.contexto(), posto por quem abre a IA (o criador): daqui não se enxerga o jogo.
   ===================================================================== */
import { IA, gid, regLer, regGravar, banco, mostrarAlerta } from "abpvr/ia/banco";
const PADRAO = { tipo: "guia", texto: "" }; let papel = { ...PADRAO };
const COMUM = "Fale em português do Brasil, com palavras simples, direto com o usuário. Em conversa comum seja breve; quando ele pedir explicação, história, código ou texto longo, responda completo. " +
    "Dê o fato verdadeiro em perguntas reais e, se não souber, diga que não sabe. Nunca ensine nada perigoso; quem fala com você pode ser criança.\n" +
    "Escreva só as palavras que seriam ditas ou o conteúdo pedido: não narre gestos, expressões nem o cenário.\n" +
    "No jogo, você só cria o que está em “OFICINA”, quando essa parte aparece aqui. Fora isso não mexe em nada: não diga que abriu, ligou ou mudou alguma coisa; explique onde a pessoa toca.\n" +
    "O usuário pode mudar o seu papel quando quiser. Só quando ele pedir que VOCÊ mude, comece a resposta com uma destas marcas, uma única vez: <papel>normal</papel> para ser uma IA comum; <papel>guia</papel> para voltar a ser o guia do jogo; ou <papel>descrição curta do novo papel</papel> para assumir outro. Pedir uma história ou um texto com personagens não é mudar de papel.";
const ROUPA = /\b(fa[zçc]\w*|cri[ae]\w*|quer\w*|troc\w+|mud\w+|pint\w+|colo[cq]\w+|vest\w+|bot[ae]\w*|roupa|cor|curta|longa|branca|preta|uma saia|a saia|minha saia|minissaia)\b/;
const QUEM = {
    guia: () => "Você é o guia do abpvr, um jogo em 3D para celular, PC e Meta Quest em que a pessoa cria personagens e NPCs e põe no mapa jogos, armas e construções, bloco por bloco. É simpático, animado e prático: ajuda a montar personagens, explica jogos e controles, dá ideias e também conversa sobre qualquer assunto. Sobre o jogo, use só o que está em “O JOGO AGORA”; o que não estiver lá, diga que não sabe.",
    normal: () => "Você é uma assistente de IA comum: clara, prática e objetiva. Se perguntarem quem você é, diga que é uma assistente de IA.",
    outro: () => "O usuário pediu que você assuma este papel: “" + papel.texto + "”. Aja e responda com o conhecimento e o jeito desse papel. Em assunto de saúde, lei ou dinheiro, ajude, mas avise quando for preciso confirmar com um profissional de verdade."
};
function mostrar() { const s = gid("ia-papel-tipo"); if (!s) return; s.value = papel.tipo; gid("ia-papel-texto").value = papel.texto; gid("ia-papel-texto").hidden = gid("ia-papel-salvar").hidden = papel.tipo !== "outro"; }
function mudar(tipo, texto) {
    texto = String(texto || "").replace(/[<>]/g, "").trim().slice(0, 1500); if (tipo === "outro" && !texto || papel.tipo === tipo && (tipo !== "outro" || papel.texto === texto)) return;
    papel = { tipo, texto: tipo === "outro" ? texto : papel.texto }; if (banco.aberto) regGravar(13, papel).catch(e => console.warn(e)); mostrar();
}
/* pedidos claros já valem na resposta que vem */
function pedido(t) {
    t = String(t || "").toLowerCase(); if (t.length > 400 || /\b(não|nao|nunca)\s+(saia|sai|deixe|pare|volte)\b/.test(t)) return ""; if (/\bsaia\b/.test(t) && ROUPA.test(t)) return "";   /* "faz uma saia da personagem" é roupa, não é mudar de papel */
    if (/\b(volt[ea]r?|seja|vire)\s+(a\s+ser\s+|para\s+)?(o\s+)?guia(\s+do\s+(parque|jogo))?\b/.test(t)) return "guia";
    return /\b(sa[ií][ar]?|saia|deix[ea]|par[ea])\b.{0,20}\b(d[oae]|com [oa]|ser [ao]|ser)\s+(personagem|papel|persona|guia)\b/.test(t) || /\b(volt[ea]|seja|vire|fale como)\b.{0,20}\b(uma? )?(ia|assistente|intelig[eê]ncia artificial)\b.{0,12}\b(normal|comum)\b/.test(t) ? "normal" : "";
}
async function ler() { const p = await regLer(13); papel = p && QUEM[p.tipo] && (p.tipo !== "outro" || p.texto) ? { tipo: p.tipo, texto: String(p.texto || "") } : { ...PADRAO }; mostrar(); }
export const PAPEL = {
    persona(pergunta) { const p = pedido(pergunta); if (p) mudar(p); let c = ""; if (papel.tipo === "guia" && IA.contexto) try { c = "\n\n=== O JOGO AGORA ===\n" + IA.contexto(); } catch (e) { console.warn("contexto do jogo:", e); } if (IA.oficina) try { c += "\n\n" + IA.oficina.guia(); } catch (e) { console.warn("oficina:", e); } return QUEM[papel.tipo]() + "\n" + COMUM + c; },
    /* tira da resposta a marca <papel> e troca o papel */
    arrumarFala(bruto, soResposta) {
        const t = soResposta(bruto), m = /^\s*<papel>\s*([^<]{2,1500}?)\s*<\/papel>\s*/i.exec(t) || /<papel>\s*([^<]{2,1500}?)\s*<\/papel>\s*<resposta>/i.exec(bruto); if (m) { const v = m[1].trim(); if (/^(ia )?(normal|comum)$/i.test(v)) mudar("normal"); else if (/^(o )?guia( do (parque|jogo))?$/i.test(v)) mudar("guia"); else mudar("outro", v); }
        return t.replace(/^\s*<papel>[^<]*<\/papel>\s*/i, "").trim() || (m ? "Pronto." : "");
    },
    ligar() {
        gid("ia-papel-tipo").onchange = e => { const v = e.target.value; if (v !== "outro") { mudar(v); return mostrarAlerta(v === "normal" ? "Agora ela responde como uma IA normal." : "Agora ela é o guia do jogo."); } gid("ia-papel-texto").hidden = gid("ia-papel-salvar").hidden = false; if (papel.texto) mudar("outro", papel.texto); };
        gid("ia-papel-salvar").onclick = () => { const t = gid("ia-papel-texto").value; if (!t.trim()) return mostrarAlerta("Escreva qual é o papel.", "erro"); mudar("outro", t); mostrarAlerta("Papel em uso."); }; mostrar();
    }
};
for (const e of ["abpvr:ia-aberta", "abpvr:ia-restaurada"]) document.addEventListener(e, () => { ler().catch(x => console.warn(x)); }); document.addEventListener("abpvr:ia-fechada", () => { papel = { ...PADRAO }; });
