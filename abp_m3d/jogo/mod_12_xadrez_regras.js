/* =====================================================================
   salamagia — mod_12_xadrez_regras.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Regras completas do xadrez e o "cérebro" da professora no jogo (não precisa de internet nem de IA).
   O mesmo arquivo roda na página e num Worker (uma linha à parte), para a professora pensar sem travar o VR.
   Casas: 0 = a1 … 7 = h1 … 63 = h8. Peças: 1 peão, 2 cavalo, 3 bispo, 4 torre, 5 dama, 6 rei; negativas = pretas.
   Uso: const R = XadrezRegras; e = R.novo(); R.legais(e) -> lances; R.fazer(e, l); R.fim(e); R.pensar(e, nivel)
   ===================================================================== */
(function (G) {
    "use strict";
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: POSIÇÃO                               */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* c = casas; v = de quem é a vez (1 brancas, -1 pretas); r = roques (1 K, 2 Q, 4 k, 8 q); ep = casa do en passant; m = lances sem captura nem peão */
    const LETRAS = "PNBRQK";
    function deFen(f) {
        const [p, v, r, ep, m] = f.split(" "), c = new Int8Array(64); let y = 7, x = 0;
        for (const k of p) { if (k === "/") { y--; x = 0; } else if (k > "0" && k < "9") x += +k; else { const t = LETRAS.indexOf(k.toUpperCase()) + 1; c[y * 8 + x++] = k < "a" ? t : -t; } }
        const e = { c, v: v === "b" ? -1 : 1, r: 0, ep: -1, m: +m || 0 }; [..."KQkq"].forEach((k, i) => { if ((r || "").includes(k)) e.r |= 1 << i; }); if (ep && ep !== "-") e.ep = casa(ep); return e;
    }
    function paraFen(e) {
        let s = ""; for (let y = 7; y >= 0; y--) { let n = 0; for (let x = 0; x < 8; x++) { const p = e.c[y * 8 + x]; if (!p) { n++; continue; } if (n) { s += n; n = 0; } const l = LETRAS[Math.abs(p) - 1]; s += p > 0 ? l : l.toLowerCase(); } if (n) s += n; if (y) s += "/"; }
        return s + " " + (e.v > 0 ? "w" : "b") + " " + ([..."KQkq"].filter((k, i) => e.r & 1 << i).join("") || "-") + " " + (e.ep < 0 ? "-" : nome(e.ep)) + " " + e.m + " 1";
    }
    const nome = s => "abcdefgh"[s & 7] + ((s >> 3) + 1), casa = t => t.charCodeAt(0) - 97 + (t.charCodeAt(1) - 49) * 8;
    const novo = () => deFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    const copia = e => ({ c: Int8Array.from(e.c), v: e.v, r: e.r, ep: e.ep, m: e.m });

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: MOVIMENTO DAS PEÇAS                   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* Lance num número só: de | para<<6 | promoção<<12 | tipo<<15 (1 en passant, 2 roque, 3 peão de duas casas) */
    const DIR = { 2: [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]], 3: [[1, 1], [1, -1], [-1, -1], [-1, 1]], 4: [[1, 0], [0, -1], [-1, 0], [0, 1]] }; DIR[5] = DIR[6] = DIR[3].concat(DIR[4]);
    /* RAIO[tipo][casa] = lista de caminhos (cada caminho é a lista de casas até a borda) */
    const RAIO = {}; for (const t of [2, 3, 4, 5, 6]) RAIO[t] = Array.from({ length: 64 }, (_, s) => DIR[t].map(([dx, dy]) => { const l = []; let x = (s & 7) + dx, y = (s >> 3) + dy; while (x >= 0 && x < 8 && y >= 0 && y < 8) { l.push(y * 8 + x); if (t === 2 || t === 6) break; x += dx; y += dy; } return l; }).filter(l => l.length));
    const de = l => l & 63, para = l => l >> 6 & 63, promo = l => l >> 12 & 7, tipo = l => l >> 15 & 3;
    /* a casa s está atacada pelo lado q? */
    function atacada(c, s, q) {
        const x = s & 7, y = (s >> 3) - q; if (y >= 0 && y < 8) { if (x > 0 && c[y * 8 + x - 1] === q) return true; if (x < 7 && c[y * 8 + x + 1] === q) return true; }
        for (const l of RAIO[2][s]) if (c[l[0]] === 2 * q) return true;
        for (const l of RAIO[6][s]) if (c[l[0]] === 6 * q) return true;
        for (const t of [3, 4]) for (const l of RAIO[t][s]) for (const k of l) { const p = c[k]; if (p) { if (p === t * q || p === 5 * q) return true; break; } }
        return false;
    }
    const rei = (c, q) => c.indexOf(6 * q), xeque = e => atacada(e.c, rei(e.c, e.v), -e.v);
    /* lances sem olhar se o próprio rei fica em xeque; so = só capturas e promoções */
    function gerar(e, so) {
        const { c, v } = e, o = [];
        for (let s = 0; s < 64; s++) {
            const p = c[s] * v; if (p <= 0) continue;
            if (p === 1) {
                const x = s & 7, y = s >> 3, f = s + 8 * v, ult = (v > 0 ? 6 : 1) === y;
                const poe = (d, k) => { if (ult) for (const q of [5, 2, 4, 3]) o.push(s | d << 6 | q << 12); else o.push(s | d << 6 | k << 15); };
                if (!c[f] && (!so || ult)) { poe(f, 0); if (!so && y === (v > 0 ? 1 : 6) && !c[f + 8 * v]) o.push(s | f + 8 * v << 6 | 3 << 15); }
                for (const dx of [-1, 1]) if (x + dx >= 0 && x + dx < 8) { const d = f + dx; if (c[d] * v < 0) poe(d, 0); else if (d === e.ep) o.push(s | d << 6 | 1 << 15); }
            } else for (const l of RAIO[p][s]) for (const d of l) { const a = c[d] * v; if (a > 0) break; if (a < 0) { o.push(s | d << 6); break; } if (!so) o.push(s | d << 6); }
        }
        if (!so && e.r & (v > 0 ? 3 : 12)) {
            const b = v > 0 ? 0 : 56, k = b + 4, livre = (...l) => l.every(i => !c[b + i]), seguro = (...l) => l.every(i => !atacada(c, b + i, -v));
            if (e.r & (v > 0 ? 1 : 4) && livre(5, 6) && seguro(4, 5, 6)) o.push(k | b + 6 << 6 | 2 << 15);
            if (e.r & (v > 0 ? 2 : 8) && livre(1, 2, 3) && seguro(4, 3, 2)) o.push(k | b + 2 << 6 | 2 << 15);
        }
        return o;
    }
    const PERDE = new Uint8Array(64).fill(15); PERDE[4] = 12; PERDE[7] = 14; PERDE[0] = 13; PERDE[60] = 3; PERDE[63] = 11; PERDE[56] = 7;
    /* faz o lance e devolve o que é preciso para desfazer */
    function fazer(e, l) {
        const c = e.c, a = de(l), b = para(l), t = tipo(l), p = c[a], v = e.v, u = { l, p, x: c[b], r: e.r, ep: e.ep, m: e.m };
        c[a] = 0; c[b] = promo(l) ? promo(l) * v : p; if (t === 1) { c[b - 8 * v] = 0; u.x = -v; }
        if (t === 2) { const h = b > a; c[h ? a + 3 : a - 4] = 0; c[h ? a + 1 : a - 1] = 4 * v; }
        e.ep = t === 3 ? a + 8 * v : -1; e.r &= PERDE[a] & PERDE[b]; e.m = u.x || p === v ? 0 : e.m + 1; e.v = -v; return u;
    }
    function desfazer(e, u) {
        const c = e.c, l = u.l, a = de(l), b = para(l), t = tipo(l), v = e.v = -e.v; c[a] = u.p; c[b] = t === 1 ? 0 : u.x; if (t === 1) c[b - 8 * v] = u.x;
        if (t === 2) { const h = b > a; c[h ? a + 1 : a - 1] = 0; c[h ? a + 3 : a - 4] = 4 * v; } e.r = u.r; e.ep = u.ep; e.m = u.m;
    }
    function legais(e) { return gerar(e).filter(l => { const u = fazer(e, l), ok = !atacada(e.c, rei(e.c, -e.v), e.v); desfazer(e, u); return ok; }); }
    /* chave para a regra das três repetições */
    const chave = e => paraFen(e).split(" ").slice(0, 4).join(" ");
    function semMaterial(c) { const l = []; for (let i = 0; i < 64; i++) { const p = Math.abs(c[i]); if (p === 1 || p === 4 || p === 5) return false; if (p === 2 || p === 3) l.push([p, i]); } return l.length < 2 || l.every(([p, i]) => p === 3 && ((i & 7) + (i >> 3)) % 2 === ((l[0][1] & 7) + (l[0][1] >> 3)) % 2); }
    /* null = segue o jogo; senão "mate" ou o motivo do empate. hist = lista das chaves de todas as posições da partida */
    function fim(e, hist) {
        if (!legais(e).length) return xeque(e) ? "mate" : "afogamento"; if (semMaterial(e.c)) return "falta de peças"; if (e.m >= 100) return "50 lances";
        const k = chave(e); if (hist && hist.filter(h => h === k).length >= 3) return "repetição"; return null;
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: COMO A PROFESSORA ESCOLHE O LANCE      */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* prof = quantos lances à frente; ruido = descuido (100 = um peão); ms = tempo máximo pensando */
    const NIVEIS = { facil: { prof: 1, ruido: 130, ms: 400 }, medio: { prof: 2, ruido: 35, ms: 1200 }, dificil: { prof: 9, ruido: 0, ms: 2200 } };
    const VALOR = [0, 100, 320, 330, 500, 900, 0];
    /* bônus por casa, visto pelas brancas (1ª linha do texto = 8ª fileira) */
    const T = {
        1: "0 0 0 0 0 0 0 0 50 50 50 50 50 50 50 50 10 10 20 30 30 20 10 10 5 5 10 25 25 10 5 5 0 0 0 20 20 0 0 0 5 -5 -10 0 0 -10 -5 5 5 10 10 -20 -20 10 10 5 0 0 0 0 0 0 0 0",
        2: "-50 -40 -30 -30 -30 -30 -40 -50 -40 -20 0 0 0 0 -20 -40 -30 0 10 15 15 10 0 -30 -30 5 15 20 20 15 5 -30 -30 0 15 20 20 15 0 -30 -30 5 10 15 15 10 5 -30 -40 -20 0 5 5 0 -20 -40 -50 -40 -30 -30 -30 -30 -40 -50",
        3: "-20 -10 -10 -10 -10 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 10 10 5 0 -10 -10 5 5 10 10 5 5 -10 -10 0 10 10 10 10 0 -10 -10 10 10 10 10 10 10 -10 -10 5 0 0 0 0 5 -10 -20 -10 -10 -10 -10 -10 -10 -20",
        4: "0 0 0 0 0 0 0 0 5 10 10 10 10 10 10 5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 0 0 0 5 5 0 0 0",
        5: "-20 -10 -10 -5 -5 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 5 5 5 0 -10 -5 0 5 5 5 5 0 -5 0 0 5 5 5 5 0 -5 -10 5 5 5 5 5 0 -10 -10 0 5 0 0 0 0 -10 -20 -10 -10 -5 -5 -10 -10 -20",
        6: "-30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -20 -30 -30 -40 -40 -30 -30 -20 -10 -20 -20 -20 -20 -20 -20 -10 20 20 0 0 0 0 20 20 20 30 10 0 0 10 30 20",
        7: "-50 -40 -30 -20 -20 -30 -40 -50 -30 -20 -10 0 0 -10 -20 -30 -30 -10 20 30 30 20 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 20 30 30 20 -10 -30 -30 -30 0 0 0 0 -30 -30 -50 -30 -30 -30 -30 -30 -30 -50"
    }; for (const k in T) T[k] = T[k].split(" ").map(Number);
    function avaliar(e) {
        const c = e.c; let s = 0, f = 0; for (let i = 0; i < 64; i++) { const p = Math.abs(c[i]); if (p > 1 && p < 6) f += VALOR[p]; }
        for (let i = 0; i < 64; i++) { const p = c[i]; if (!p) continue; const a = p > 0 ? p : -p, k = a === 6 && f < 2600 ? 7 : a, v = VALOR[a] + T[k][p > 0 ? i ^ 56 : i]; s += p > 0 ? v : -v; }
        if (f < 1400) { /* fim de jogo: empurrar o rei mais fraco para a borda */ const g = s > 200 ? 1 : s < -200 ? -1 : 0; if (g) { const a = rei(c, -g), b = rei(c, g), d = (p, q) => Math.max(Math.abs((p & 7) - (q & 7)), Math.abs((p >> 3) - (q >> 3))); s += g * (Math.max(Math.abs((a & 7) - 3.5), Math.abs((a >> 3) - 3.5)) * 20 - d(a, b) * 8); } }
        return s * e.v;
    }
    let limite = 0, nos = 0; const ESTOURO = {};
    const peso = (c, l) => { const x = Math.abs(c[para(l)]); return (x ? 1000 + VALOR[x] * 10 - VALOR[Math.abs(c[de(l)])] : 0) + (promo(l) === 5 ? 9000 : 0); };
    const ordenar = (c, ls, pri) => { const w = new Map(ls.map(l => [l, l === pri ? 1e9 : peso(c, l)])); return ls.sort((a, b) => w.get(b) - w.get(a)); };
    function calma(e, a, b) {   /* continua só nas capturas, para não parar no meio de uma troca */
        if ((++nos & 1023) === 0 && Date.now() > limite) throw ESTOURO; const s = avaliar(e); if (s >= b) return b; if (s > a) a = s;
        for (const l of ordenar(e.c, gerar(e, true))) { const u = fazer(e, l); let v = -1e9; if (!atacada(e.c, rei(e.c, -e.v), e.v)) try { v = -calma(e, -b, -a); } catch (x) { desfazer(e, u); throw x; } desfazer(e, u); if (v >= b) return b; if (v > a) a = v; }
        return a;
    }
    function busca(e, n, a, b, alt, vistas) {
        if ((++nos & 1023) === 0 && Date.now() > limite) throw ESTOURO; if (e.m >= 100) return 0; const xq = xeque(e); if (xq) n++; if (n <= 0) return calma(e, a, b);
        let tem = false; for (const l of ordenar(e.c, gerar(e))) {
            const u = fazer(e, l); if (atacada(e.c, rei(e.c, -e.v), e.v)) { desfazer(e, u); continue; } tem = true; let v;
            try { v = -busca(e, n - 1, -b, -a, alt + 1, vistas); } finally { desfazer(e, u); } if (v >= b) return b; if (v > a) a = v;
        }
        return tem ? a : xq ? -30000 + alt : 0;
    }
    /* devolve { lance, nota } (nota positiva = bom para quem vai jogar) */
    function pensar(e0, nivel, hist) {
        const e = copia(e0), N = NIVEIS[nivel] || NIVEIS.medio; let ls = ordenar(e.c, legais(e)); if (!ls.length) return null; limite = Date.now() + N.ms; nos = 0;
        const ja = hist || [], ruido = new Map(ls.map(l => [l, (Math.random() - .5) * 2 * N.ruido])); let melhor = { lance: ls[0], nota: 0 };
        try {
            for (let n = 1; n <= N.prof; n++) {
                let a = -1e9, mi = null; const notas = new Map();
                for (const l of ls) {
                    const u = fazer(e, l); let v; try { const k = chave(e), rep = ja.filter(h => h === k).length; v = rep >= 2 ? 0 : -busca(e, n - 1, -1e9, N.ruido ? 1e9 : -a, 1) - rep * 15; } finally { desfazer(e, u); }
                    if (Math.abs(v) < 20000) v += ruido.get(l); notas.set(l, v); if (v > a) { a = v; mi = l; }
                }
                melhor = { lance: mi, nota: a }; ls.sort((x, y) => notas.get(y) - notas.get(x)); if (a > 20000) break;
            }
        } catch (x) { if (x !== ESTOURO) throw x; }
        return melhor;
    }
    G.XadrezRegras = { novo, deFen, paraFen, copia, legais, fazer, desfazer, xeque, fim, chave, pensar, avaliar, nome, casa, de, para, promo, tipo, rei, NIVEIS };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: QUANDO RODA COMO WORKER                */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    if (typeof document === "undefined" && typeof G.postMessage === "function") G.onmessage = m => { const d = m.data; G.postMessage({ id: d.id, r: pensar(deFen(d.fen), d.nivel, d.hist) }); };
})(typeof self !== "undefined" ? self : globalThis);
