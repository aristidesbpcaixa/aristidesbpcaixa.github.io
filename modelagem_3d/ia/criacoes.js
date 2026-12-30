/* modelagem_3d — ia/criacoes.js: acha, na resposta da IA, as receitas do que ela criou (blocos ```jogo). Não sabe o que cada receita faz: quem confere e monta é o jogo, pela porta IA.oficina (Ia.preparar). */
const TEM = /"fazer"\s*:\s*"/;
export const ehReceita = (tipo, texto) => /^(jogo|json)?$/i.test(String(tipo).trim()) && TEM.test(texto);
/* A IA nem sempre escreve o bloco como foi pedido: sem as crases, em lista, duas receitas juntas, sem dizer "fazer". Isto acha cada receita no texto e devolve o texto com um bloco ```jogo para cada uma */
function tipoDe(o) { if (TEM.test(o)) return o; const f = /"pecas"\s*:/.test(o) ? "arma" : /"base"\s*:\s*"/.test(o) && /"(nome|cor|estampa|comprimento)"\s*:/.test(o) ? "roupa" : ""; return f ? o.replace("{", '{"fazer":"' + f + '",') : ""; }
export function arrumarReceitas(t) {
    t = String(t || "").replace(/\r\n?/g, "\n"); const l = []; let s = "", i = 0;
    while (i < t.length) { if (t[i] === "{") { let n = 0, j = i, dentro = false; for (; j < t.length; j++) { const c = t[j]; if (dentro) { if (c === "\\") j++; else if (c === '"') dentro = false; } else if (c === '"') dentro = true; else if (c === "{") n++; else if (c === "}" && !--n) break; } const o = j < t.length && tipoDe(t.slice(i, j + 1)); if (o) { s += "\u0004" + (l.push(o) - 1) + "\u0004"; i = j + 1; continue; } } s += t[i++]; }
    return l.length ? s.replace(/(?:```[ \t]*[a-z]*[ \t]*\n?)?[ \t\n[]*((?:\u0004\d+\u0004[\s,;\]]*)+)(?:```)?/gi, (_, g) => "\n\n" + g.match(/\d+/g).map(n => "```jogo\n" + l[+n] + "\n```").join("\n\n") + "\n\n").replace(/\n{3,}/g, "\n\n").trim() : t;
}
export function receitasEm(t) { const l = []; String(t || "").replace(/\r\n?/g, "\n").replace(/```([^\n`]*)\n([\s\S]*?)```/g, (_, tipo, c) => { if (ehReceita(tipo, c)) l.push(c); return ""; }); return l; }
