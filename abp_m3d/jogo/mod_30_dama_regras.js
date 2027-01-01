/* =====================================================================
   salamagia — mod_30_dama_regras.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Regras da dama brasileira (64 casas) e o "cérebro" da professora na dama. Não precisa de internet nem de IA.
   O mesmo arquivo roda na página e num Worker, para a professora pensar sem travar o jogo.
   - Só as casas escuras. A pedra anda para a frente e captura para a frente e para trás. A dama anda e captura de longe.
   - Capturar é obrigatório, e vale a jogada que toma MAIS peças (pedra e dama contam igual). As tomadas só saem no fim, e nenhuma é pulada duas vezes.
   - A pedra só vira dama se TERMINAR a jogada na última fila.
   - Empate: mesma posição pela terceira vez; 20 lances de cada um só com damas e sem captura; ou 5 lances de cada um nos finais sem saída (POUCAS).
   Casas: 0 = a1 … 7 = h1 … 63 = h8. Peças: 1 pedra, 2 dama; negativas = pretas. Lance = { cam: [casas por onde passa], com: [casas tomadas], vira }
   Uso: const D = DamaRegras; e = D.novo(); D.legais(e); D.fazer(e, l); D.desfazer(e, u); D.fim(e, hist); D.pensar(e, nivel, hist)
   ===================================================================== */
(function (G) {
    "use strict";
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: POSIÇÃO E LANCES                       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* c = casas; v = de quem é a vez (1 brancas, -1 pretas); m = jogadas seguidas só de dama e sem captura */
    /* raios: para cada casa e direção (0 e 1 sobem, 2 e 3 descem), as casas em linha */
    const DIR = [[1, 1], [1, -1], [-1, 1], [-1, -1]], RAIO = Array.from({ length: 64 }, (_, s) => DIR.map(([dr, df]) => { const l = []; let r = (s >> 3) + dr, f = (s & 7) + df; while (r >= 0 && r < 8 && f >= 0 && f < 8) { l.push(r * 8 + f); r += dr; f += df; } return l; }));
    const escura = s => ((s >> 3) + (s & 7)) % 2 === 0, nome = s => "abcdefgh"[s & 7] + ((s >> 3) + 1), copia = e => ({ c: Int8Array.from(e.c), v: e.v, m: e.m });
    function novo() { const c = new Int8Array(64); for (let s = 0; s < 64; s++) if (escura(s)) c[s] = s < 24 ? 1 : s > 39 ? -1 : 0; return { c, v: 1, m: 0 }; }
    /* todas as sequências de captura a partir de cam; tomadas continuam no tabuleiro até o fim */
    function capturas(c, v, dama, cam, com, sai) {
        const s = cam[cam.length - 1]; let foi = false;
        for (let d = 0; d < 4; d++) {
            const R = RAIO[s][d]; let i = 0; if (dama) while (i < R.length && !c[R[i]]) i++; const a = R[i]; if (a === undefined || c[a] * v >= 0 || com.includes(a)) continue;
            for (let k = i + 1; k < R.length && !c[R[k]]; k++) { foi = true; com.push(a); cam.push(R[k]); capturas(c, v, dama, cam, com, sai); cam.pop(); com.pop(); if (!dama) break; }
        }
        if (!foi && com.length) sai.push({ cam: cam.slice(), com: com.slice() });
    }
    function legais(e) {
        const { c, v } = e, sai = []; let mais = 0;
        for (let s = 0; s < 64; s++) if (c[s] * v > 0) { const p = c[s]; c[s] = 0; capturas(c, v, p * v > 1, [s], [], sai); c[s] = p; }   /* a casa de saída fica livre durante a captura */
        const vira = (l, p) => { const f = l.cam[l.cam.length - 1] >> 3; l.vira = p === 1 && f === (v > 0 ? 7 : 0); return l; };
        if (sai.length) { for (const l of sai) mais = Math.max(mais, l.com.length); return sai.filter(l => l.com.length === mais).map(l => vira(l, c[l.cam[0]] * v)); }
        for (let s = 0; s < 64; s++) {
            const p = c[s] * v; if (p <= 0) continue; if (p === 1) { for (const d of v > 0 ? [0, 1] : [2, 3]) { const q = RAIO[s][d][0]; if (q !== undefined && !c[q]) sai.push(vira({ cam: [s, q], com: [] }, 1)); } }
            else for (let d = 0; d < 4; d++) for (const q of RAIO[s][d]) { if (c[q]) break; sai.push({ cam: [s, q], com: [], vira: false }); }
        }
        return sai;
    }
    function fazer(e, l) {
        const a = l.cam[0], b = l.cam[l.cam.length - 1], p = e.c[a], u = { a, b, p, m: e.m, x: l.com.map(s => [s, e.c[s]]) }; e.c[a] = 0; for (const s of l.com) e.c[s] = 0; e.c[b] = l.vira ? 2 * e.v : p; e.m = l.com.length || Math.abs(p) === 1 ? 0 : e.m + 1; e.v = -e.v; return u;
    }
    function desfazer(e, u) { e.v = -e.v; e.m = u.m; e.c[u.b] = 0; e.c[u.a] = u.p; for (const [s, p] of u.x) e.c[s] = p; }
    const chave = e => e.c.join("") + e.v;
    function conta(c) { const n = [0, 0, 0, 0]; for (let s = 0; s < 64; s++) { const p = c[s]; if (p) n[p > 0 ? p - 1 : 1 - p]++; } return n; }   /* pedras e damas brancas, pedras e damas pretas */
    /* finais sem saída: [pedras, damas] do mais forte contra [pedras, damas] do mais fraco */
    const POUCAS = ["0,2|0,2", "0,2|0,1", "0,2|1,1", "0,1|0,1", "0,1|1,1", "1,1|0,2", "0,1|0,2", "1,1|0,1"];
    /* "ganhou" = quem jogou por último venceu; ou o motivo do empate; ou null */
    function fim(e, hist, ls) {
        if (!(ls || legais(e)).length) return "ganhou"; if (hist && hist.filter(h => h === hist[hist.length - 1]).length >= 3) return "a mesma posição apareceu três vezes"; if (e.m >= 40) return "20 lances só de damas, sem captura";
        if (e.m >= 10) { const n = conta(e.c); if (POUCAS.includes(n[0] + "," + n[1] + "|" + n[2] + "," + n[3])) return "5 lances sem captura neste final"; } return null;
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: O RACIOCÍNIO DELA                      */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* prof = lances à frente; ruido = erro de propósito; ms = tempo máximo */
    const NIVEIS = { facil: { prof: 2, ruido: 45, ms: 400 }, medio: { prof: 5, ruido: 10, ms: 700 }, dificil: { prof: 20, ruido: 0, ms: 1300 } }, ESTOURO = {}; let limite = 0, nos = 0;
    /* nota para as brancas: pedra 100 e dama 310; avançar, segurar a fila de trás e ocupar o centro valem um pouco */
    function avaliar(c) {
        let n = 0, t = 0; for (let s = 0; s < 64; s++) { const p = c[s]; if (!p) continue; t++; const k = p > 0 ? 1 : -1, r = p > 0 ? s >> 3 : 7 - (s >> 3), f = s & 7, meio = f > 1 && f < 6; if (p * k === 2) n += k * (310 + (meio && r > 1 && r < 6 ? 8 : 0)); else n += k * (100 + [6, 0, 2, 5, 9, 16, 28, 0][r] + (meio ? 3 : 0)); }
        return n + (n > 60 ? 24 - t : n < -60 ? t - 24 : 0);   /* na frente, trocar peças ajuda */
    }
    function busca(e, n, a, b, alt) {
        if ((++nos & 511) === 0 && Date.now() > limite) throw ESTOURO; if (e.m >= 40) return 0; const ls = legais(e); if (!ls.length) return -30000 + alt; if (n <= 0 && !ls[0].com.length || alt > 40) return avaliar(e.c) * e.v;
        if (ls.length > 1) ls.sort((x, y) => (y.vira ? 1 : 0) - (x.vira ? 1 : 0)); const m = ls.length === 1 ? n : n - 1;   /* jogada única não gasta profundidade */
        for (const l of ls) { const u = fazer(e, l); let v; try { v = -busca(e, m, -b, -a, alt + 1); } finally { desfazer(e, u); } if (v >= b) return b; if (v > a) a = v; } return a;
    }
    /* devolve { lance, nota } */
    function pensar(e0, nivel, hist) {
        const e = copia(e0), N = NIVEIS[nivel] || NIVEIS.medio, ls = legais(e); if (!ls.length) return null; if (ls.length === 1) return { lance: ls[0], nota: 0 }; limite = Date.now() + N.ms; nos = 0; const ruido = new Map(ls.map(l => [l, (Math.random() - .5) * 2 * N.ruido])); let melhor = { lance: ls[Math.random() * ls.length | 0], nota: 0 };
        try {
            for (let n = 1; n <= N.prof; n++) {
                let a = -1e9, mi = null; const notas = new Map(); for (const l of ls) { const u = fazer(e, l); let v; try { const k = chave(e), rep = (hist || []).filter(h => h === k).length; v = rep >= 2 ? 0 : -busca(e, n - 1, -1e9, N.ruido ? 1e9 : -a, 1) - rep * 12; } finally { desfazer(e, u); } if (Math.abs(v) < 20000) v += ruido.get(l); notas.set(l, v); if (v > a) { a = v; mi = l; } }
                melhor = { lance: mi, nota: a }; ls.sort((x, y) => notas.get(y) - notas.get(x)); if (Math.abs(a) > 20000) break;
            }
        } catch (x) { if (x !== ESTOURO) throw x; }
        return melhor;
    }
    G.DamaRegras = { novo, copia, legais, fazer, desfazer, fim, chave, conta, pensar, avaliar, nome, escura, NIVEIS };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: QUANDO RODA COMO WORKER                */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    if (typeof document === "undefined" && typeof G.postMessage === "function") G.onmessage = m => { const d = m.data; G.postMessage({ id: d.id, r: pensar(d.e, d.nivel, d.hist) }); };
})(typeof self !== "undefined" ? self : globalThis);
