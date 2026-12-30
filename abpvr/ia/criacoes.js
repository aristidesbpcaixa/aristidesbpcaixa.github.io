/* abpvr — ia/criacoes.js: acha, na resposta da IA, as receitas do que ela criou (blocos ```jogo). Não sabe o que cada receita faz: quem confere e monta é o jogo, pela porta IA.oficina (Ia.preparar). */
const TEM = /"fazer"\s*:\s*"/;
export const ehReceita = (tipo, texto) => /^(jogo|json)?$/i.test(String(tipo).trim()) && TEM.test(texto);
export function receitasEm(t) { const l = []; String(t || "").replace(/\r\n?/g, "\n").replace(/```([^\n`]*)\n([\s\S]*?)```/g, (_, tipo, c) => { if (ehReceita(tipo, c)) l.push(c); return ""; }); return l; }
