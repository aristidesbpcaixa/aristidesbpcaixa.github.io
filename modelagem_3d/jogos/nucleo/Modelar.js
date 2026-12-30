/* =====================================================================
   abpvr — nucleo/Modelar.js
   Oficina de modelos: materiais realistas feitos por código (madeira, metal, couro, veludo, pano, concreto) e a classe Modelo,
   que junta todas as peças do mesmo material numa malha só (menos trabalho para o Quest).
     const m = new Modelo(); m.caixa(mat, x, y, z, larg, alt, prof); m.torno(mat, perfil, x, y, z); m.peca(mat, geometria, x, y, z, rx, ry, rz); m.pronto(pai);
   Quadro = painel com texto que pode mudar (placar, aviso).
   ===================================================================== */
import { Mesh, Group, MeshStandardMaterial, MeshPhysicalMaterial, CanvasTexture, SRGBColorSpace, RepeatWrapping, RoundedBoxGeometry, BoxGeometry, PlaneGeometry, LatheGeometry, Vector2, Vector3, Euler, Matrix4, Quaternion, mergeGeometries } from "three"; import { LEVE } from "abpvr/Leve";

export const sorte = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export function textura(l, a, pinta, cor = true, repete = true) { let c = document.createElement("canvas"); c.width = l; c.height = a; pinta(c.getContext("2d"), l, a); if (LEVE && l >= 512 && a >= 256) { /* leve: pinta igual e guarda na metade do tamanho */ const d = document.createElement("canvas"); d.width = l / 2; d.height = a / 2; d.getContext("2d").drawImage(c, 0, 0, l / 2, a / 2); c = d; } const t = new CanvasTexture(c); if (cor) t.colorSpace = SRGBColorSpace; if (repete) t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = LEVE ? 2 : 8; return t; }
/* leve: madeira, concreto e afins iguais usam uma pintura só */
const prontas = new Map(), igual = (k, f) => { if (!LEVE) return f(); if (!prontas.has(k)) prontas.set(k, f()); return prontas.get(k); };

/* ---------------- materiais ---------------- */
/* userData.m = metros que a figura cobre: o desenho fica do mesmo tamanho em peças grandes e pequenas, com o veio no comprimento */
const veios = (cor, veio, s, claro) => (g, L, A) => {
    const r = sorte(s); g.fillStyle = cor; g.fillRect(0, 0, L, A);
    for (let i = 0; i < 26; i++) { const y = r() * A, h = 10 + r() * 60; g.fillStyle = r() < .5 ? veio : claro; g.globalAlpha = .04 + r() * .09; g.fillRect(0, y, L, h); }
    for (let i = 0; i < 420; i++) { const y = r() * A, a = 1 + r() * 7, k = r() * 6.283, n = 1 + (r() * 2 | 0); g.strokeStyle = veio; g.globalAlpha = .05 + r() * .2; g.lineWidth = .5 + r() * 1.6; g.beginPath(); for (let x = 0; x <= L; x += 16) g.lineTo(x, y + Math.sin(x / L * 6.283 * n + k) * a); g.stroke(); }
    g.strokeStyle = veio; for (let i = 0; i < 1500; i++) { const x = r() * L, y = r() * A; g.globalAlpha = .1 + r() * .25; g.lineWidth = .7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5 + r() * 22, y); g.stroke(); } g.globalAlpha = 1;
};
export function madeira(cor = "#6b4526", veio = "#28140a", { claro = "#c08a50", verniz = .5, aspero = .5, s = 11, m = .9 } = {}) { const x = new MeshPhysicalMaterial({ map: igual("mad" + cor + veio + s + claro, () => textura(1024, 1024, veios(cor, veio, s, claro))), roughness: aspero, clearcoat: verniz * .5, clearcoatRoughness: .25, envMapIntensity: .5, specularIntensity: .6 }); x.userData.m = m; return x; }
export const metal = (cor = 0xb8bcc2, aspero = .28) => new MeshStandardMaterial({ color: cor, metalness: 1, roughness: aspero });
export const liso = (cor, aspero = .5, extra = {}) => new MeshStandardMaterial({ color: cor, roughness: aspero, ...extra });
export const laca = (cor, extra = {}) => new MeshPhysicalMaterial({ color: cor, roughness: .3, clearcoat: 1, clearcoatRoughness: .06, ...extra });
const grao = (s, n, forca) => LEVE ? null : textura(256, 256, (g, L, A) => { const r = sorte(s), d = g.createImageData(L, A); for (let i = 0; i < d.data.length; i += 4) { const k = 128 + (r() - .5) * forca; d.data[i] = d.data[i + 1] = d.data[i + 2] = k; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); for (let i = 0; i < n; i++) { g.globalAlpha = .25; g.fillStyle = r() < .5 ? "#000" : "#fff"; g.beginPath(); g.arc(r() * L, r() * A, 1 + r() * 2.5, 0, 7); g.fill(); } g.globalAlpha = 1; }, false);
export function pano(cor) { const x = new MeshPhysicalMaterial({ color: cor, roughness: .95, bumpMap: grao(3, 0, 200), bumpScale: .5, sheen: .5, sheenRoughness: .6, sheenColor: cor }); x.userData.m = .12; return x; }
export function veludo(cor) { const x = new MeshPhysicalMaterial({ color: cor, roughness: .9, bumpMap: grao(5, 0, 110), bumpScale: .3, sheen: 1, sheenRoughness: .35, sheenColor: 0xff9a8a }); x.userData.m = .3; return x; }
export function couro(cor) { const b = LEVE ? null : textura(512, 512, (g, L, A) => { const r = sorte(8); g.fillStyle = "#999"; g.fillRect(0, 0, L, A); for (let i = 0; i < 2600; i++) { const x = r() * L, y = r() * A, t = 5 + r() * 8; g.strokeStyle = r() < .7 ? "#444" : "#ccc"; g.globalAlpha = .4; g.lineWidth = 1.1; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 5 * 6.28; g.lineTo(x + Math.cos(a) * t * (.6 + r() * .4), y + Math.sin(a) * t * (.6 + r() * .4)); } g.stroke(); } g.globalAlpha = 1; }, false); const x = new MeshPhysicalMaterial({ color: cor, roughness: .52, bumpMap: b, bumpScale: 1.1, clearcoat: .15, clearcoatRoughness: .5 }); x.userData.m = .35; return x; }
export function concreto(cor = "#8d8f8e") { const x = new MeshStandardMaterial({ roughness: .92, map: igual("con" + cor, () => textura(1024, 1024, (g, L, A) => { const r = sorte(14); g.fillStyle = cor; g.fillRect(0, 0, L, A); for (let i = 0; i < 90; i++) { const a = r() * L, b = r() * A, t = 40 + r() * 150, k = g.createRadialGradient(a, b, 0, a, b, t); k.addColorStop(0, r() < .5 ? "#0002" : "#fff1"); k.addColorStop(1, "#0000"); g.fillStyle = k; g.fillRect(0, 0, L, A); } for (let i = 0; i < 16000; i++) { g.globalAlpha = .1 + r() * .22; g.fillStyle = r() < .55 ? "#333" : "#eee"; g.fillRect(r() * L, r() * A, 1 + r() * 1.6, 1 + r() * 1.6); } g.globalAlpha = 1; })) });; x.userData.m = 2; return x; }

/* ---------------- juntar peças ---------------- */
const M = new Matrix4(), E = new Euler(), Q = new Quaternion(), P = new Vector3(), U = new Vector3(1, 1, 1);
/* desenho em metros: cada face usa o plano dela, com o veio na maior medida da peça */
function projetar(g, m) {
    g.computeBoundingBox(); const b = g.boundingBox, t = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z], ord = [0, 1, 2].sort((a, c) => t[c] - t[a]), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, d = (b.min.x * 3.1 + t[0] * 7.7 + t[1] * 1.9 + t[2] * 5.3) % 1;
    for (let i = 0; i < p.count; i += 3) { const s = [0, 0, 0]; for (let k = 0; k < 3; k++) { s[0] += Math.abs(n.getX(i + k)); s[1] += Math.abs(n.getY(i + k)); s[2] += Math.abs(n.getZ(i + k)); } const f = s.indexOf(Math.max(...s)), [a, c] = ord.filter(k => k !== f); for (let k = 0; k < 3; k++) uv.setXY(i + k, p.getComponent(i + k, a) / m + d, p.getComponent(i + k, c) / m + d * 2); }
}
export class Modelo {
    constructor() { this.l = new Map(); }
    peca(mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
        const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k in g.attributes) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k); g.clearGroups(); if (mat.userData.m) projetar(g, mat.userData.m);
        g.applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), U)); if (!this.l.has(mat)) this.l.set(mat, []); this.l.get(mat).push(g); return this;
    }
    caixa(mat, x, y, z, a, b, c, r = .008, rx = 0, ry = 0, rz = 0) { r = Math.min(r, a / 2.1, b / 2.1, c / 2.1); return this.peca(mat, r > .0005 ? new RoundedBoxGeometry(a, b, c, 2, r) : new BoxGeometry(a, b, c), x, y, z, rx, ry, rz); }
    /* perfil = [[raio, altura], …] de baixo para cima */
    torno(mat, perfil, x = 0, y = 0, z = 0, lados = 32, rx = 0, ry = 0, rz = 0) { return this.peca(mat, new LatheGeometry(perfil.map(p => new Vector2(p[0], p[1])), lados), x, y, z, rx, ry, rz); }
    /* cria as malhas em pai (ou num grupo novo) */
    pronto(pai = new Group(), sombra = true) { for (const [mat, l] of this.l) { const o = new Mesh(l.length > 1 ? mergeGeometries(l) : l[0], mat); o.castShadow = sombra; o.receiveShadow = true; pai.add(o); } this.l.clear(); return pai; }
}
/* perfil suave passando pelos pontos, para peças torneadas; [r, y, 1] = canto vivo */
export function suave(pts, n = 5) { const s = []; for (let i = 0; i < pts.length - 1; i++) { const p1 = pts[i], p2 = pts[i + 1], p0 = p1[2] ? p1 : pts[Math.max(0, i - 1)], p3 = p2[2] ? p2 : pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, f = j => .5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t); s.push([Math.max(0, f(0)), f(1)]); } } s.push(pts[pts.length - 1].slice(0, 2)); return s; }

/* ---------------- painel de texto ---------------- */
export class Quadro extends Mesh {
    constructor(larg, alt, { px = 900, fundo = "#12171d", tinta = "#fff2d8", brilho = .55 } = {}) { const c = document.createElement("canvas"); c.width = px; c.height = Math.round(px * alt / larg); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; super(new PlaneGeometry(larg, alt), new MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: brilho, roughness: .5 })); this.c = c; this.t = t; this.cores = { fundo, tinta }; this.receiveShadow = true; }
    /* linhas = textos, ou [texto, cor, tamanho] (1 = normal) */
    escrever(linhas) { const k = JSON.stringify(linhas); if (k === this.antes) return; this.antes = k; const g = this.c.getContext("2d"), L = this.c.width, A = this.c.height, l = linhas.map(x => Array.isArray(x) ? x : [x]), soma = l.reduce((s, x) => s + (x[2] || 1), 0); g.fillStyle = this.cores.fundo; g.fillRect(0, 0, L, A); g.textAlign = "center"; g.textBaseline = "middle"; let y = A * .06; const un = A * .88 / soma; for (const [t, cor, tam = 1] of l) { g.fillStyle = cor || this.cores.tinta; g.font = "bold " + Math.round(un * tam * .7) + "px system-ui,sans-serif"; g.fillText(t, L / 2, y + un * tam / 2, L * .92); y += un * tam; } this.t.needsUpdate = true; }
}
