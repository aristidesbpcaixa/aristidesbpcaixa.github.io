/* =====================================================================
   caixa de jogos — jogos/boliche/regras.js
   Regras do boliche: dez rodadas, strike e spare. Não usa nada de fora: serve em qualquer jogo.
   ===================================================================== */
/* devolve { q: [{ m: marcas, t: total até aqui ou null }], atual: rodada (0 a 9; 10 = acabou), cheio: a próxima bola tem os dez pinos, total }; null = lista impossível */
function quadros(b) {
    const q = []; let i = 0, soma = 0, certo = true, atual = -1, cheio = true; const tem = n => n < b.length, marca = n => n === 10 ? "X" : n ? String(n) : "–";
    const fecha = (m, partes) => { if (certo && partes.every(tem)) { soma += partes.reduce((s, n) => s + b[n], 0); q.push({ m, t: soma }); } else { certo = false; q.push({ m, t: null }); } };
    for (let f = 0; f < 9; f++) {
        if (!tem(i)) { if (atual < 0) atual = f; q.push({ m: [], t: null }); continue; } if (b[i] === 10) { fecha(["X"], [i, i + 1, i + 2]); i++; continue; }
        if (!tem(i + 1)) { atual = f; cheio = false; q.push({ m: [marca(b[i])], t: null }); i++; continue; } const s = b[i] + b[i + 1]; if (s > 10) return null; if (s === 10) fecha([marca(b[i]), "/"], [i, i + 1, i + 2]); else fecha([marca(b[i]), marca(b[i + 1])], [i, i + 1]); i += 2;
    }
    const r = b.slice(i), m = []; if (atual < 0) {
        const [a, c, d] = r; if (r.length > 3) return null; if (a !== undefined) m.push(marca(a)); if (c !== undefined) { if (a < 10 && a + c > 10) return null; m.push(a < 10 && a + c === 10 ? "/" : marca(c)); } if (d !== undefined) { if (a < 10 && a + c < 10 || a === 10 && c < 10 && c + d > 10) return null; m.push(a === 10 && c < 10 && c + d === 10 ? "/" : marca(d)); }
        const acabou = r.length === 3 || r.length === 2 && a < 10 && a + c < 10; atual = acabou ? 10 : 9; cheio = !r.length || r.length === 1 && a === 10 || r.length === 2 && (a === 10 && c === 10 || a < 10); if (acabou) fecha(m, r.map((_, k) => i + k)); else q.push({ m, t: null });
    } else { if (r.length) return null; q.push({ m: [], t: null }); }
    return { q, atual, cheio, total: soma };
}
const quantos = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };

export { quadros, quantos };
