/* =====================================================================
   modelagem_3d — corpo/cores.js
   O número de referência de cada cor. O número é o lugar na lista, começando em 1, e a pessoa anota: cor nova entra SEMPRE no fim; nunca tirar nem trocar de lugar.
     numero("#c98d62") -> 6 ou 0 · nomeCor(hex) -> "Nº 6 · #c98d62" · acharCor("6" ou "#c98d62") -> hex ou "" · maisPerto(hex) -> { n, hex, longe }   longe: 0 = igual; até 6 o olho não vê diferença
   ===================================================================== */
export const REF = [
    "#a39f95", "#f2efe8", "#5d5f62", "#232427", "#ecc3a0", "#c98d62", "#8a5636", "#4b2d1e", "#b03a30", "#d9772f", "#e3b440", "#4f7d3f",
    "#2f7f86", "#3b6184", "#2f5d9e", "#6a4a94", "#c9628c", "#6b4428", "#5b3a22", "#2e1b10", "#8a6234", "#6f7a3a", "#3f7a55", "#3d74a8",
    "#7f98a8", "#6b6b6b", "#7a4a9a", "#9a6f64", "#a8584f", "#c98a7a", "#8a5a50", "#7a4038", "#5f332c", "#8a5a44", "#b07a5a", "#c98a9a",
    "#a03f5a", "#3d5fa8", "#c9a04a", "#8f949c", "#2a2a30", "#e8d8c8", "#17120f", "#4a2d1e", "#24346e", "#1f5a4a", "#5a2a6a", "#a02a3a",
    "#b3202c", "#8a1828", "#d0405a", "#e07a8a", "#a04a5a", "#b5684f", "#d9654a", "#7a2f4a", "#5a1f3a", "#6b4030", "#2a1a20", "#d9707a",
    "#e08a78", "#c95a6a", "#c97a50", "#a04a50", "#9a5aa0", "#4a2a3a", "#5a2420", "#3a3a20", "#2a2a4a", "#6a3a5a", "#7a0c0c", "#a01414",
    "#4a0808", "#2a6a1c", "#1c1c24", "#3a5ab0", "#1a1614", "#34507a", "#ffffff", "#c9c9c9", "#6b6f76", "#2a2c30", "#c0392b", "#e67e22",
    "#f0bc5a", "#4f9d55", "#2f8f8f", "#e08bb0", "#8a5a38", "#4a3324", "#3f3027"
];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const numero = h => REF.indexOf(String(h).toLowerCase()) + 1, nomeCor = h => (numero(h) ? "Nº " + numero(h) + " · " : "") + h;
export function acharCor(t) { t = String(t || "").trim().toLowerCase().replace(/^n[ºo°.]*\s*/, ""); if (/^\d{1,3}$/.test(t) && REF[t - 1]) return REF[t - 1]; const h = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/.exec(t); return h ? "#" + (h[1].length === 3 ? [...h[1]].map(x => x + x).join("") : h[1]) : ""; }
export function maisPerto(h) { const a = rgb(h); let m = { n: 0, hex: "", longe: 1e9 }; REF.forEach((c, i) => { const b = rgb(c), d = Math.max(...a.map((x, k) => Math.abs(x - b[k]))); if (d < m.longe) m = { n: i + 1, hex: c, longe: d }; }); return m; }
/* letra que se lê por cima da cor */
export const letra = h => { const [r, g, b] = rgb(h); return r * .299 + g * .587 + b * .114 > 140 ? "#15191e" : "#ffffff"; };
