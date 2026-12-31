/* =====================================================================
   modelagem_3d — Programa.js
   O NPC pré-programado: fala e age por um texto simples, sem inteligência artificial e sem internet. Uma regra por linha:
     Ao chegar: Olá, viajante! [acenar]
     Ao tocar: Pois não?
     Pergunta Onde fica o baú?: Logo ali, no chão. [apontar]
     Às vezes: Que dia bonito…
     Ao apanhar: Ei!
   Linha repetida = sorteia uma. Linha sem regra vale como "Ao tocar". O gesto entre colchetes é opcional. Linha que começa com # não conta.
     const p = programa(texto) → { chegar, tocar, vezes, apanhar: [{ t, g }], perguntas: [{ q, t, g }], total } · sorteia(lista) · PEDIDO(gestos) = o que se pede à IA para ela escrever este texto a partir de um prompt
   ===================================================================== */
const REGRAS = [["chegar", /^ao (chegar|come[cç]ar|entrar)$/i], ["tocar", /^(ao (tocar|falar|clicar)|sempre)$/i], ["vezes", /^([aà]s vezes|de vez em quando|parado)$/i], ["apanhar", /^ao (apanhar|levar (um )?(tapa|tiro))$/i]], PERGUNTA = /^(pergunta|se perguntar(em)?)\s+(.+)$/i, MAX = 120;
export const EXEMPLO = "Ao chegar: Seja bem-vindo à minha oficina! [acenar]\nAo tocar: Precisa de alguma coisa?\nAo tocar: Estou ocupado, mas pode falar.\nPergunta Quem é você?: Sou o ferreiro. Faço espadas e escudos.\nPergunta Vamos jogar?: Escolha um jogo no baú! [comemorar]\nÀs vezes: Preciso de mais carvão…\nAo apanhar: Ei! Isso dói!";
function fala(s) { let g = ""; const t = s.replace(/\[([^\]]{1,40})\]/g, (_, x) => { g = g || x.trim(); return ""; }).replace(/\s+/g, " ").trim().slice(0, 240); return t || g ? { t, g } : null; }
export function programa(texto) {
    const p = { chegar: [], tocar: [], vezes: [], apanhar: [], perguntas: [], total: 0 }; for (let l of String(texto || "").split("\n").slice(0, MAX)) {
        l = l.replace(/^\s*[-*•]\s+/, "").replace(/\*\*/g, "").trim(); if (!l || l[0] === "#" || l.startsWith("```")) continue; let onde = p.tocar, q = "", resto = l; const i = l.search(/:(\s|$)/); if (i > 0) { const a = l.slice(0, i).trim(), r = REGRAS.find(r => r[1].test(a)), m = PERGUNTA.exec(a); if (r) onde = p[r[0]]; else if (m) { onde = p.perguntas; q = m[3].trim().slice(0, 80); } if (r || m) resto = l.slice(i + 1); }
        const f = fala(resto); if (!f || onde === p.perguntas && p.perguntas.length > 11) continue; onde.push(q ? { ...f, q } : f); p.total++;
    } return p;
}
export const sorteia = (l, antes) => { const r = l.length > 1 ? l.filter(x => x !== antes) : l; return r[Math.random() * r.length | 0] || null; };
export const PEDIDO = gestos => "Você escreve o comportamento de um personagem de jogo (NPC) que vai funcionar SEM inteligência artificial. Leia o prompt da pessoa e devolva SOMENTE o texto no formato abaixo, sem explicação, sem marcação e sem comentários. Português do Brasil, frases curtas para serem faladas em voz alta, próprias para todas as idades.\nFormato, uma regra por linha:\nAo chegar: (1 ou 2 linhas, a primeira fala quando a pessoa entra)\nAo tocar: (4 a 8 linhas, falas quando a pessoa puxa conversa)\nPergunta <o que a pessoa pode perguntar>: <resposta> (4 a 8 linhas, com perguntas que combinem com o personagem)\nÀs vezes: (3 a 5 linhas, falas soltas)\nAo apanhar: (2 linhas)\nNo fim de uma fala pode haver um gesto entre colchetes. Gestos que existem: " + gestos.join(", ") + ".\nExemplo:\n" + EXEMPLO;
