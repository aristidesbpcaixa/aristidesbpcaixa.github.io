/* =====================================================================
   modelagem_3d — Ferramentas.js
   A aba Ferramentas. O personagem fica parado na pose em que a malha foi feita: o ponto do arquivo é o ponto da tela.
     tinta: spray, apagar, mesclar          (camadas de Edicao.js; a pele aberta num plano vem de corpo/pele.js, a das outras peças é feita na hora por corpo/plano.js)
     forma: puxar, encher, afinar, alisar (mesclar), recortar, tesoura   (a malha mexida entra em edicao.malhas pela chave da peça)
   Tudo pode ser modelado: corpo, roupa de baixo, cabelo, barba e roupas. O corpo é uma malha só (corpo/inteiro.js), desenhada em duas: corpo e rosto. Um dedo usa a ferramenta, dois mexem a câmera. Agrupado (criador.o.grupo), o gesto vale em todas as peças ao mesmo tempo, como numa peça só: g.l tem uma entrada por peça. Ferramenta nova: uma linha em LISTA e a função dela em comeca/passo.
   ===================================================================== */
import { Vector3 } from "three"; import { comPlano, soldar } from "modelagem/plano"; import { cortar } from "modelagem/corte"; import { andou, seguir } from "modelagem/inteiro"; import { nomeCor } from "modelagem/cores"; import { fios, refazLuz } from "modelagem/Corpo"; import { MOLDES_ROUPA } from "modelagem/moldes"; import { CORES } from "modelagem/novo";
const LISTA = { girar: ["Girar", "Arraste para girar o personagem."], spray: ["Spray", "Pinta onde o dedo passar: pele, cabelo e roupa."], apagar: ["Apagar tinta", "Tira a tinta do spray."], puxar: ["Puxar", "Segure um ponto e arraste para onde quiser."], encher: ["Encher", "Passe o dedo para deixar mais cheio."], afinar: ["Afinar", "Passe o dedo para deixar mais fino."], mesclar: ["Mesclar", "Alisa a forma. Em Tinta, mistura as cores."], recortar: ["Recortar", "Passe o dedo para apagar um pedaço."], tesoura: ["Tesoura", "Risque uma linha. Um lado dela sai inteiro."], cor: ["Ver cor", "Toque no personagem para saber a referência da cor."] };
const TINTA = ["spray", "apagar"], FORMA = ["puxar", "encher", "afinar", "recortar", "tesoura"], NOMES = { corpo: "Corpo", olhos: "Olhos", base: "Roupa de baixo", baseCima: "Top de baixo", cabelo: "Cabelo", barba: "Barba" }, MAX = 12, som = v => Math.max(0, Math.min(1, v));
export class Ferramentas {
    constructor(criador, corpo, palco, movimento, aviso, ed) { Object.assign(this, { criador, corpo, palco, movimento, aviso, ed, qual: "spray", alvo: null, tam: 4, forca: 5, cor: "#b03a30", espelho: false, volta: [], linha: null }); this.anel = document.getElementById("pincel") || document.createElement("div"); this.anel.id = "pincel"; this.anel.hidden = true; document.body.append(this.anel); }
    /* ---------------- entrar e sair da aba ---------------- */
    entrar() { this.ed.pintar = this.corpo.quieto = true; document.getElementById("painel").classList.add("baixo"); this.movimento.parar(); this.ligar(); return this.criador.refazer().then(() => { this.preparar(); if (this.criador.aba === "ferramentas") this.criador.desenhar(); }); }
    sair() { this.ed.pintar = this.corpo.quieto = false; document.getElementById("painel").classList.remove("baixo"); this.palco.ferramenta = null; this.anel.hidden = true; this.linha = null; this.criador.refazer().then(() => { if (!this.corpo.quieto) this.movimento.tocar(); }); }
    ligar() { this.palco.ferramenta = this.qual === "girar" ? null : this.qual === "cor" ? this.criador.gotas.modo(r => { this.vista = r; this.criador.desenhar(); }) : this; }
    get titulo() { return LISTA[this.qual][0]; }
    get grupo() { return this.criador.o.grupo; }
    todas() { return (this.corpo.partes || []).filter(p => p.chave); }
    /* olho sozinho não se modela: ele só anda com o grupo. Roupa de baixo sozinha não se recorta */
    pecas() { const corta = this.qual === "recortar" || this.qual === "tesoura"; return this.todas().filter(p => p.nome !== "olhos" && !(corta && p.nome.startsWith("base"))); }
    parte() { return this.pecas().find(p => p.chave === this.alvo); }
    nome(p) { if (p.titulo) return p.titulo; return p.nome.startsWith("roupa_") ? MOLDES_ROUPA[p.nome.slice(6)][0] : NOMES[p.nome]; }
    naPele() { return TINTA.includes(this.qual) || this.qual === "mesclar" && this.alvo === "pele"; }
    /* o comprimento e o volume do cabelo viram forma de verdade antes da primeira mexida */
    async preparar() { const l = this.pecas(); if (!l.some(p => p.chave === this.alvo) && !(this.qual === "mesclar" && this.alvo === "pele")) this.alvo = l[0] ? l[0].chave : null; }
    assar(p) { const f = this.criador.o.fios; if (p.nome !== "cabelo" || !f.comp && !f.volume) return false; const m = { ...p.m, p: p.m.p.slice() }, antes = this.ed.malhas.get(p.chave), H = this.criador.hist, o = this.criador.o; fios(m.p, this.corpo.base.H.olhos, f); this.ed.malhas.set(p.chave, m); this.ed.guardar("malha:" + p.chave); H.quieto = true; this.criador.mudar({ fios: { comp: 0, volume: 0 } }, false); H.quieto = false; H.por(() => { this.poe(p.chave, antes); return this.criador.volta(o); }); this.aviso("Cabelo pronto para mexer. Pode começar."); return true; }
    /* ---------------- achar o ponto tocado ---------------- */
    mira(x, y, malhas) {
        const { o, d } = this.palco.raio(x, y, this.corpo.modelo); let melhor = 1e9, r = null; const [ox, oy, oz] = o, [dx, dy, dz] = d;
        for (const m of malhas) { const P = m.geometry.attributes.position.array, I = m.geometry.index.array; for (let i = 0; i < I.length; i += 3) {
            const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, vx = P[c] - ax, vy = P[c + 1] - ay, vz = P[c + 2] - az, hx = dy * vz - dz * vy, hy = dz * vx - dx * vz, hz = dx * vy - dy * vx, det = ux * hx + uy * hy + uz * hz; if (Math.abs(det) < 1e-14) continue;
            const f = 1 / det, sx = ox - ax, sy = oy - ay, sz = oz - az, u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue; const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = f * (dx * qx + dy * qy + dz * qz); if (v < 0 || u + v > 1) continue; const t = f * (vx * qx + vy * qy + vz * qz); if (t > 1e-4 && t < melhor) { melhor = t; r = { m, n: [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] }; } } }
        if (!r) return null; const l = Math.hypot(...r.n) || 1, s = r.n[0] * dx + r.n[1] * dy + r.n[2] * dz > 0 ? -1 / l : 1 / l; return { p: [ox + dx * melhor, oy + dy * melhor, oz + dz * melhor], n: r.n.map(v => v * s), malha: r.m, t: melhor, d };
    }
    raioCm() { return this.tam / 100; }
    mostraAnel(x, y) { const l = this.raioCm() * 2 * this.palco.escala(); Object.assign(this.anel.style, { left: x + "px", top: y + "px", width: l + "px", height: l + "px" }); this.anel.hidden = this.qual === "tesoura"; }
    /* ---------------- o gesto ---------------- */
    comeca(x, y) {
        this.gesto = null; this.linha = null; this.mostraAnel(x, y); if (this.naPele()) { this.gesto = { x, y, resto: 0, pele: true, antes: {} }; this.risca(x, y); return; }
        const l = this.grupo ? this.todas() : [this.parte()].filter(Boolean); if (!l.length) return this.aviso("Escolha uma peça primeiro."); for (const p of l) if (this.assar(p)) return; const g = this.gesto = { x, y, l: l.map(p => ({ p, antes: this.ed.malhas.get(p.chave) })) };
        if (this.qual === "tesoura") { g.fim = [x, y]; this.desenhaLinha(g); return; }
        g.malhas = () => g.l.flatMap(s => s.p.malhas); const h = this.mira(x, y, g.malhas()); if (this.qual !== "puxar") return this.passa(g, h); if (!h) { this.gesto = null; return; } g.h = h; for (const s of g.l) this.segura(s, h);
    }
    move(x, y) {
        this.mostraAnel(x, y); const g = this.gesto; if (!g) return; if (this.qual === "tesoura") { g.fim = [x, y]; this.desenhaLinha(g); return; } if (this.qual === "puxar") { this.puxa(g, x, y); return; }
        /* o dedo anda depressa: carimba no caminho todo */ const passo = Math.max(3, this.raioCm() * this.palco.escala() * .35), l = Math.hypot(x - g.x, y - g.y), n = Math.min(12, Math.floor(l / passo)); if (!n) return; for (let i = 1; i <= n; i++) { const a = g.x + (x - g.x) * i / n, b = g.y + (y - g.y) * i / n; if (g.pele) this.risca(a, b); else this.passa(g, this.mira(a, b, g.malhas())); } g.x = x; g.y = y;
    }
    passa(g, h) { if (!h) return; if (this.qual === "encher" || this.qual === "afinar") return this.incha(g, h); for (const s of g.l) if (this.qual === "recortar") this.fura(s, h); else if (s.p.nome !== "olhos") this.alisa(s, h); }
    fim() {
        this.anel.hidden = true; const g = this.gesto; this.gesto = null; if (!g) return; if (g.pele) { const l = Object.values(g.antes); if (l.length) this.guarda({ tinta: l.map(recorta) }); return; }
        if (this.qual === "tesoura") { this.tiraLinha(); if (Math.hypot(g.fim[0] - g.x, g.fim[1] - g.y) < 24) return; const r = [this.palco.raio(g.x, g.y, this.corpo.modelo), this.palco.raio(...g.fim, this.corpo.modelo)], n = new Vector3().crossVectors(r[0].d, r[1].d).normalize(), o = r[0].o; /* sai o lado de baixo; risco em pé, o de fora */ let s = n.y >= 0 ? 1 : -1; if (Math.abs(n.y) < .35) { const c = n.x * -o.x + n.y * (1.1 - o.y) + n.z * -o.z; s = c >= 0 ? 1 : -1; } this.linha = { l: g.l.map(s => [s.p.chave, s.antes]), n: n.toArray(), o: o.toArray(), s }; this.cortaLinha(); return; }
        if (g.l.some(s => s.mudou)) { this.acerta(g.l); this.fecha(g.l.filter(s => s.mudou).map(s => [s.p.chave, s.antes])); }
    }
    /* o segundo dedo chegou: era para mexer a câmera */
    cancela() { this.anel.hidden = true; const g = this.gesto; this.gesto = null; this.tiraLinha(); if (!g) return; if (g.pele) { for (const a of Object.values(g.antes)) this.devolve(a); return; } if (g.l.some(s => s.mudou)) { for (const s of g.l) if (s.mudou) this.poe(s.p.chave, s.antes); this.criador.refazer(); } }
    /* ---------------- tinta na pele ---------------- */
    risca(x, y) { const h = this.mira(x, y, this.corpo.malhas); if (h) this.pinta(h); }
    /* onde a tinta cai: na peça tocada; agrupado, em todas as que estão embaixo do pincel */
    tintas(h) {
        const r = this.raioCm(), l = []; for (const p of this.corpo.partes) { if (!p.chave || p.nome === "olhos" || !this.grupo && !p.malhas.includes(h.malha)) continue; if (p.nome === "corpo") { for (const [onde, malha] of p.tintas || []) l.push({ onde, s: this.criador.o.sexo, malha, uv: "uv" }); continue; }
            const P = p.malhas[0].geometry.attributes.position.array; if (!perto(P, h.p, r) && !(this.espelho && perto(P, [-h.p[0], h.p[1], h.p[2]], r)) && !p.malhas.includes(h.malha)) continue; if (this.qual !== "spray" && !this.ed.temFolha(p.chave)) continue; if (!p.m.tin) { p.m = comPlano(p.m); this.ed.malhas.set(p.chave, p.m); this.ed.guardar("malha:" + p.chave); p.troca(p.m); } l.push({ onde: "peca", s: p.chave, malha: p.malhas[0], uv: "tinta" }); } return l;
    }
    pinta(h) {
        const l = this.tintas(h), pontos = [[h.p, h.n]]; if (this.espelho && Math.abs(h.p[0]) > .002) pontos.push([[-h.p[0], h.p[1], h.p[2]], [-h.n[0], h.n[1], h.n[2]]]);
        for (const p of l) { const { onde, s } = p, k = onde + "_" + s, D = this.ed.pontos(onde, s), a = this.gesto.antes[k] || { onde, s, d: new Uint8ClampedArray(D.data), N: D.width, x0: 1e9, y0: 1e9, x1: -1, y1: -1 }; for (const [q, n] of pontos) { const c = this.carimba(p, D, q, n); if (!c) continue; this.gesto.antes[k] = a; a.x0 = Math.min(a.x0, c[0]); a.y0 = Math.min(a.y0, c[1]); a.x1 = Math.max(a.x1, c[2]); a.y1 = Math.max(a.y1, c[3]); this.ed.mostrar(onde, s, c[0], c[1], c[2] - c[0] + 1, c[3] - c[1] + 1); } }
    }
    /* pinta, no plano da pele, os pontos que ficam a menos de r do toque. Devolve o pedaço mexido */
    carimba(parte, D, q, nq) {
        const g = parte.malha.geometry, P = g.attributes.position.array, U = g.attributes[parte.uv].array, I = g.index.array, N = D.width, d = D.data, r = this.raioCm(), r2 = r * r, f = this.qual === "spray" ? this.forca * .035 : this.qual === "apagar" ? this.forca * .06 : this.forca * .05, marca = this.marca && this.marca.length === N * N ? this.marca : this.marca = new Uint8Array(N * N), lista = [], peso = [], [cx, cy, cz] = q; let x0 = N, y0 = N, x1 = -1, y1 = -1;
        for (let i = 0; i < I.length; i += 3) {
            const a = I[i], b = I[i + 1], c = I[i + 2], A = a * 3, B = b * 3, C = c * 3, mx = (P[A] + P[B] + P[C]) / 3, my = (P[A + 1] + P[B + 1] + P[C + 1]) / 3, mz = (P[A + 2] + P[B + 2] + P[C + 2]) / 3, lado = Math.hypot(P[A] - mx, P[A + 1] - my, P[A + 2] - mz) + Math.hypot(P[B] - mx, P[B + 1] - my, P[B + 2] - mz); if ((mx - cx) ** 2 + (my - cy) ** 2 + (mz - cz) ** 2 > (r + lado) ** 2) continue;
            /* não atravessa para o outro lado do braço ou da orelha */ const ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], vx = P[C] - P[A], vy = P[C + 1] - P[A + 1], vz = P[C + 2] - P[A + 2]; if ((uy * vz - uz * vy) * nq[0] + (uz * vx - ux * vz) * nq[1] + (ux * vy - uy * vx) * nq[2] < 0) continue;
            const ax = U[a * 2] * N, ay = (1 - U[a * 2 + 1]) * N, bx = U[b * 2] * N, by = (1 - U[b * 2 + 1]) * N, ex = U[c * 2] * N, ey = (1 - U[c * 2 + 1]) * N, T = (bx - ax) * (ey - ay) - (ex - ax) * (by - ay); if (Math.abs(T) < 1e-9) continue; const T1 = Math.abs(T), ta = -1.6 * Math.hypot(ex - bx, ey - by) / T1, tb = -1.6 * Math.hypot(ax - ex, ay - ey) / T1, tc = -1.6 * Math.hypot(bx - ax, by - ay) / T1;
            for (let y = Math.max(0, Math.floor(Math.min(ay, by, ey)) - 2), yf = Math.min(N - 1, Math.ceil(Math.max(ay, by, ey)) + 2); y <= yf; y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, ex)) - 2), xf = Math.min(N - 1, Math.ceil(Math.max(ax, bx, ex)) + 2); x <= xf; x++) {
                const k = y * N + x; if (marca[k]) continue; const px = x + .5, py = y + .5, wb = ((px - ax) * (ey - ay) - (ex - ax) * (py - ay)) / T, wc = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / T, wa = 1 - wb - wc; if (wa < ta || wb < tb || wc < tc) continue;
                const e2 = (P[A] * wa + P[B] * wb + P[C] * wc - cx) ** 2 + (P[A + 1] * wa + P[B + 1] * wb + P[C + 1] * wc - cy) ** 2 + (P[A + 2] * wa + P[B + 2] * wb + P[C + 2] * wc - cz) ** 2; if (e2 >= r2) continue; marca[k] = 1; lista.push(k); peso.push(f * (1 - e2 / r2) ** 2); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
            }
        }
        if (!lista.length) return null; for (const k of lista) marca[k] = 0;
        if (this.qual === "apagar") lista.forEach((k, i) => { d[k * 4 + 3] = Math.floor(d[k * 4 + 3] * (1 - Math.min(1, peso[i] * 2))); });
        else if (this.qual === "spray") { const c = [1, 3, 5].map(i => parseInt(this.cor.slice(i, i + 2), 16)); lista.forEach((k, i) => { const w = peso[i], a0 = d[k * 4 + 3] / 255, a = w + a0 * (1 - w); for (let j = 0; j < 3; j++) d[k * 4 + j] = (c[j] * w + d[k * 4 + j] * a0 * (1 - w)) / a; d[k * 4 + 3] = a * 255; }); }
        else { let S = [0, 0, 0, 0], W = 0; lista.forEach((k, i) => { const w = peso[i], a = d[k * 4 + 3] / 255; for (let j = 0; j < 3; j++) S[j] += d[k * 4 + j] * a * w; S[3] += a * w; W += w; }); if (S[3] < 1e-6) return null; S = S.map(v => v / W); lista.forEach((k, i) => { const w = peso[i], a0 = d[k * 4 + 3] / 255, a = a0 * (1 - w) + S[3] * w; if (a < .002) return; for (let j = 0; j < 3; j++) d[k * 4 + j] = (d[k * 4 + j] * a0 * (1 - w) + S[j] * w) / a; d[k * 4 + 3] = a * 255; }); }
        return [x0, y0, x1, y1];
    }
    devolve(a) { const D = this.ed.pontos(a.onde, a.s); if (a.pedaco) { const { x, y, l, h, d } = a.pedaco; for (let i = 0; i < h; i++) D.data.set(d.subarray(i * l * 4, (i + 1) * l * 4), ((y + i) * D.width + x) * 4); this.ed.mostrar(a.onde, a.s, x, y, l, h); } else { D.data.set(a.d); this.ed.mostrar(a.onde, a.s, 0, 0, D.width, D.height); } }
    /* ---------------- forma do cabelo e da roupa ---------------- */
    poe(chave, m) { if (m) this.ed.malhas.set(chave, m); else this.ed.malhas.delete(chave); this.ed.guardar("malha:" + chave); }
    /* leva para a malha os pontos que mudaram na tela: delta em metros */
    aplica(g, p0, delta) { const p = g.p, m = { ...p.m, p: p0.slice() }; for (const [i, x, y, z] of delta) { m.p[i * 3] += x; m.p[i * 3 + 1] += y; m.p[i * 3 + 2] += z; } p.m = m; this.ed.malhas.set(p.chave, m); const G = p.malhas[0].geometry, P = G.attributes.position; if (m.luz.length < 9000) P.array.set(p.forma(m)); if (m.luz.length >= 9000) { /* corpo: soma na tela o que andou; a conta inteira fica para quando o dedo solta */ if (g.P) P.array.set(g.P); for (const [i, x, y, z] of delta) { P.array[i * 3] += x; P.array[i * 3 + 1] += y; P.array[i * 3 + 2] += z; } } P.needsUpdate = true; refazLuz(G, m); G.attributes.normal.needsUpdate = true; g.mudou = true; }
    /* roupa e cabelo acompanham o corpo sozinhos (Corpo.js, segue). Num gesto do grupo eles já andaram junto: tira a parte que viria em dobro */
    acerta(l) {
        const c = l.find(s => s.p.nome === "corpo"); if (!this.grupo || !c || !c.mudou) return; const n = this.corpo.pontosBase, d0 = this.corpo.desl || new Float32Array(n * 3), d1 = andou(c.p.m, this.corpo.inteira, n) || new Float32Array(n * 3);
        for (const s of l) { if (s === c || s.p.nome === "olhos") continue; const m = seguir(s.p.m, this.corpo.base); let p = null; for (let i = 0; i < m.luz.length; i++) { const v = m.dono[i] * 3, w = m.quanto[i]; if (w) for (let j = 0; j < 3; j++) { const e = (d1[v + j] - d0[v + j]) * w; if (Math.abs(e) > 1e-6) { p = p || m.p.slice(); p[i * 3 + j] -= e; } } } if (p) { s.p.m = { ...m, p }; this.ed.malhas.set(s.p.chave, s.p.m); s.mudou = true; } }
    }
    segura(g, h) {
        const P = g.p.malhas[0].geometry.attributes.position.array.slice(), r = this.raioCm(), pega = [], add = (q, s) => { for (let i = 0; i < P.length; i += 3) { const e = Math.hypot(P[i] - q[0], P[i + 1] - q[1], P[i + 2] - q[2]); if (e < r) { const t = 1 - (e / r) ** 2; pega.push([i / 3, t * t, s]); } } }; add(h.p, 1); if (this.espelho && Math.abs(h.p[0]) > .002) add([-h.p[0], h.p[1], h.p[2]], -1); g.h = h; g.P = P; g.p0 = g.p.m.p; g.pega = pega;
        if (this.grupo || this.corpo.fora || g.p.nome === "corpo") { g.livre = true; return; } /* a pele por perto, para o pano e o cabelo não entrarem nela */ const Q = this.corpo.pele, F = this.corpo.base.malhas.corpo.faces, n = this.nq = normais(Q, F); g.perto = []; const longe = r + .3; for (let i = 0; i < Q.length; i += 3) if (Math.abs(Math.abs(Q[i]) - Math.abs(h.p[0])) < longe && Math.abs(Q[i + 1] - h.p[1]) < longe) g.perto.push(i); g.n = n; g.folga = pega.map(([i]) => Math.min(.004, this.fora(g, P[i * 3], P[i * 3 + 1], P[i * 3 + 2])[0]));
    }
    /* distância até a pele (negativa = dentro) e a direção para fora */
    fora(g, x, y, z) { const Q = this.corpo.pele; let m = 1e9, k = -1; for (const i of g.perto) { const e = (Q[i] - x) ** 2 + (Q[i + 1] - y) ** 2 + (Q[i + 2] - z) ** 2; if (e < m) { m = e; k = i; } } if (k < 0 || m > .0036) return [1, k]; return [(x - Q[k]) * g.n[k] + (y - Q[k + 1]) * g.n[k + 1] + (z - Q[k + 2]) * g.n[k + 2], k]; }
    puxa(g, x, y) {
        if (this.palco.vr) { for (const s of g.l) if (s.pega.length) this.puxaJa(s, x, y); return; } if (this.vezPuxa) { this.vezPuxa = [x, y]; return; } this.vezPuxa = [x, y]; requestAnimationFrame(() => { const [a, b] = this.vezPuxa; this.vezPuxa = null; if (this.gesto === g) for (const s of g.l) if (s.pega.length) this.puxaJa(s, a, b); });
    }
    puxaJa(g, x, y) {
        const { o, d } = this.palco.raio(x, y, this.corpo.modelo), h = g.h, c = h.d, t = this.palco.vr ? /* no VR vai junto com a mão, para perto e para longe também */ h.t + this.palco.vr.estica / this.palco.lugar.scale.x : ((h.p[0] - o.x) * c.x + (h.p[1] - o.y) * c.y + (h.p[2] - o.z) * c.z) / (d.x * c.x + d.y * c.y + d.z * c.z), D = [o.x + d.x * t - h.p[0], o.y + d.y * t - h.p[1], o.z + d.z * t - h.p[2]], l = [], limite = Math.min(1, .3 / (Math.hypot(...D) || 1)), soma = new Map();
        g.pega.forEach(([i, w, s], j) => { let e = [D[0] * w * s * limite, D[1] * w * limite, D[2] * w * limite], q = [0, 1, 2].map(k => g.P[i * 3 + k] + e[k]); if (!g.livre) for (let v = 0; v < 2; v++) { const [f, k] = this.fora(g, ...q); if (f >= g.folga[j]) break; const u = g.folga[j] - f; q = q.map((z, n) => z + g.n[k + n] * u); } e = q.map((z, k) => z - g.P[i * 3 + k]); const a = soma.get(i); if (a) for (let k = 0; k < 3; k++) a[k] += e[k]; else soma.set(i, e); }); for (const [i, e] of soma) l.push([i, ...e]); this.aplica(g, g.p0, l);
    }
    /* cada ponto anda na direção da própria luz: para fora (encher) ou para dentro (afinar) */
    incha(g, h, s = this.qual === "afinar" ? -1 : 1) {
        const r = this.raioCm(), pts = [[h.p, h.n]], k = s * this.forca * .0004 * Math.min(1.6, Math.max(.35, r / .03)); if (this.espelho) pts.push([[-h.p[0], h.p[1], h.p[2]], [-h.n[0], h.n[1], h.n[2]]]);
        /* no grupo, o corpo vai primeiro e o que está colado nele anda igual: a pele não fura a roupa */ let base = null; for (const q of [...g.l].sort((a, b) => (b.p.nome === "corpo") - (a.p.nome === "corpo"))) {
            const nome = q.p.nome; if (nome === "olhos") continue; const G = q.p.malhas[0].geometry, P = G.attributes.position.array, N = this.corpo.fora ? luzJunta(q, P, G.attributes.normal.array) : G.attributes.normal.array, l = [], cola = base && seguir(q.p.m, this.corpo.base);
            for (let i = 0; i < P.length / 3; i++) { let w = 0; for (const [c, n] of pts) { const e = Math.hypot(P[i * 3] - c[0], P[i * 3 + 1] - c[1], P[i * 3 + 2] - c[2]); if (e < r && N[i * 3] * n[0] + N[i * 3 + 1] * n[1] + N[i * 3 + 2] * n[2] > -.2) w = Math.max(w, (1 - (e / r) ** 2) ** 2); } const c = cola ? cola.quanto[i] : 0, v = cola ? cola.dono[i] * 3 : 0; if (!w && !(c && (base[v] || base[v + 1] || base[v + 2]))) continue; l.push([i, ...[0, 1, 2].map(j => N[i * 3 + j] * k * w * (1 - c) + (c ? base[v + j] * c : 0))]); }
            if (nome === "corpo" && g.l.length > 1) { base = new Float32Array(this.corpo.pontosBase * 3); for (const [i, ...e] of l) for (let j = 0; j < 3; j++) base[q.p.m.dono[i] * 3 + j] = e[j]; } if (l.length) this.aplica(q, q.p.m.p, l);
        }
    }
    alisa(g, h) {
        const r = this.raioCm(), P = g.p.malhas[0].geometry.attributes.position.array; if (!perto(P, h.p, r) && !(this.espelho && perto(P, [-h.p[0], h.p[1], h.p[2]], r))) return; const { de, V, borda } = g.viz || (g.viz = vizinhos(g.p.malhas[0].geometry, g.p.m.faces)), pts = [h.p]; if (this.espelho) pts.push([-h.p[0], h.p[1], h.p[2]]); const novo = new Map(), k0 = this.forca * .08, l = [];
        for (const [u, viz] of V) { let w = 0; for (const q of pts) { const e = Math.hypot(P[u * 3] - q[0], P[u * 3 + 1] - q[1], P[u * 3 + 2] - q[2]); if (e < r) w = Math.max(w, (1 - (e / r) ** 2) ** 2); } if (!w) continue; const s = [0, 0, 0]; let n = 0; for (const v of viz) { if (borda.has(u) && !borda.has(v)) continue; for (let j = 0; j < 3; j++) s[j] += P[v * 3 + j]; n++; } if (n > 1) novo.set(u, s.map((x, j) => (x / n - P[u * 3 + j]) * som(w * k0 * 1.6))); }
        if (!novo.size) return; for (let i = 0; i < de.length; i++) { const e = novo.get(de[i]); if (e) l.push([i, ...e]); } this.aplica(g, g.p.m.p, l);
    }
    /* recortar: some o que está dentro da bola. A malha encolhe na hora; a pele que estava escondida aparece ao soltar */
    fura(g, h) { const r = this.raioCm(), P = g.p.malhas[0].geometry.attributes.position.array, q = [h.p]; if (this.espelho) q.push([-h.p[0], h.p[1], h.p[2]]); if (!q.some(c => perto(P, c, r))) return; this.corta(g.p, (x, y, z) => Math.min(...q.map(c => Math.hypot(x - c[0], y - c[1], z - c[2]))) - r); g.mudou = true; }
    corta(p, campo) {
        const G = p.malhas[0].geometry, m = cortar(p.m, G.attributes.position.array, campo, p.m.cobre && this.corpo.pele); /* apareceu pele onde fica a roupa de baixo: ela volta */ if (m.abriu) for (const k of ["base", "baseCima"]) { const c = this.corpo.base.malhas[k]; if (c && c.cobre && m.abriu.some(v => c.cobre[v >> 3] >> (v & 7) & 1)) m.furada = true; } delete m.abriu; p.m = m; this.ed.malhas.set(p.chave, m); p.troca(m); return m;
    }
    cortaLinha() {
        const L = this.linha; for (const [k, m] of L.l) this.poe(k, m); return this.criador.refazer().then(() => {
            const chaves = L.l.map(x => x[0]), l = this.todas().filter(q => chaves.includes(q.chave)).map(p => ({ p })), campo = (x, y, z) => ((x - L.o[0]) * L.n[0] + (y - L.o[1]) * L.n[1] + (z - L.o[2]) * L.n[2]) * L.s; let sobra = 0;
            for (const s of l) { const P = s.p.malhas[0].geometry.attributes.position.array; for (let i = 0; i < P.length && !s.mudou; i += 3) if (campo(P[i], P[i + 1], P[i + 2]) < 0) s.mudou = true; if (s.mudou) this.corta(s.p, campo); sobra += s.p.m.faces.length; } this.acerta(l);
            if (!sobra) this.aviso("Saiu tudo. Toque em Trocar o lado ou Desfazer."); else if (!l.some(s => s.mudou)) this.aviso("O risco não passou pela peça."); if (!L.feita) { L.feita = true; this.fecha(L.l); } else { for (const k of chaves) this.ed.guardar("malha:" + k); this.criador.refazer(); } }); }
    /* l = [[chave, como estava]] */
    fecha(l) { for (const [k] of l) this.ed.guardar("malha:" + k); this.guarda({ pecas: l }); this.criador.refazer(); }
    /* cópia de tudo numa malha só: quem abre é o inicio.js, sem fechar o original */
    async criarMalha() { this.aviso("Criando a malha… pode levar alguns segundos."); await new Promise(r => setTimeout(r, 60)); try { await this.corpo.copiaMalha(false); } catch (e) { console.warn("malha:", e); this.aviso("Não deu para criar: " + (e.message || e), true); } }
    async agrupar() { const sim = !this.grupo; this.linha = null; await this.criador.mudar({ grupo: sim }); this.aviso(sim ? "Agora é uma peça só. As ferramentas mexem em tudo junto." : "Peças separadas de novo. O que você modelou continua."); }
    /* ---------------- desfazer ---------------- */
    /* o botão Desfazer é um só, no topo (Historico.js) */
    guarda(x) { this.volta.push(x); this.criador.hist.por(() => this.desfazer(), null, this); if (this.volta.length > MAX) { this.volta.shift(); this.criador.hist.esquecer(this); } this.criador.desenhar(); }
    desfazer() { const x = this.volta.pop(); this.linha = null; if (!x) return; if (x.tinta) x.tinta.forEach(a => this.devolve(a)); else { for (const [k, m] of x.pecas) this.poe(k, m); this.criador.refazer(); } this.criador.desenhar(); }
    deNovo() {
        this.linha = null; const s = this.criador.o.sexo; if (this.naPele()) { const l = [...["corpo", "rosto"].filter(k => this.ed.tinta[k + "_" + s]).map(k => [k, s]), ...this.todas().filter(p => this.ed.temFolha(p.chave)).map(p => ["peca", p.chave])].map(([onde, s]) => ({ onde, s, d: new Uint8ClampedArray(this.ed.pontos(onde, s).data) })).filter(a => a.d.some(v => v)); if (!l.length) return; l.forEach(a => this.ed.limpar(a.onde, a.s)); this.guarda({ tinta: l }); return; }
        const l = (this.grupo ? this.todas().map(p => p.chave) : [this.alvo]).filter(k => this.ed.malhas.has(k)).map(k => [k, this.ed.malhas.get(k)]); if (!l.length) return; for (const [k] of l) this.poe(k); this.fecha(l);
    }
    desenhaLinha(g) { let r = document.getElementById("risco"); if (!r) { r = document.createElementNS("http://www.w3.org/2000/svg", "svg"); r.id = "risco"; r.append(document.createElementNS("http://www.w3.org/2000/svg", "line")); document.body.append(r); } for (const [k, v] of Object.entries({ x1: g.x, y1: g.y, x2: g.fim[0], y2: g.fim[1] })) r.firstChild.setAttribute(k, v); }
    tiraLinha() { const r = document.getElementById("risco"); if (r) r.remove(); }
    /* ---------------- a tela ---------------- */
    desenhar({ el, bt, fixo, cores, faixa }) {
        this.preparar(); this.ligar(); const uma = this.corpo.fora && this.todas().length < 2, d = fixo("grade dois"); bt(this.grupo ? "Separar peças" : "Agrupar peças", () => this.agrupar(), d, this.grupo, "ficha", uma ? "Este personagem já é uma peça só." : "").id = "agrupar"; bt("Criar malha (cópia)", () => this.criarMalha(), d, undefined, "ficha").id = "criar-malha"; el("p", "nota", (uma ? "Ele já é uma peça só. " : this.grupo ? "Agrupado: as ferramentas mexem em tudo junto. O esqueleto continua, e no arquivo sai uma malha só. " : "Agrupar: as ferramentas passam a mexer em tudo junto, sem perder o esqueleto. ") + "Criar malha: faz uma cópia sólida, sem esqueleto, para você pôr outro.");
        const h3 = t => el("h3", "", t), muda = f => () => { f(); this.linha = null; this.criador.desenhar(); }, g = fixo("grade"), forma = FORMA.includes(this.qual), r = this.vista, l = this.pecas(); for (const k in LISTA) bt(LISTA[k][0], muda(() => { this.qual = k; }), g, this.qual === k); el("p", "nota", LISTA[this.qual][1]);
        if (this.qual === "cor" && r) { const q = el("div", "cor-achada"), i = el("i", "", "", q), x = el("div", "", "", q); i.style.background = r.hex; el("b", "", r.igual ? "Nº " + r.n : r.hex, x); el("span", "", r.peca + (r.igual ? " · " + r.hex : " · parecida com a " + nomeCor(r.perto)), x); }
        faixa("Tamanho", this.tam, x => { this.tam = x; }, { min: .5, max: 20, passo: .5, mostra: x => String(x).replace(".", ",") + " cm" }); faixa("Força", this.forca, x => { this.forca = x; }, { min: 1, max: 10 });
        const e = fixo("grade dois"), semCor = r ? "" : "Escolha a ferramenta Ver cor e toque no personagem."; bt("Igual do outro lado", muda(() => { this.espelho = !this.espelho; }), e, this.espelho); bt("Trocar o lado do corte", () => { this.linha.s *= -1; this.cortaLinha(); }, e, undefined, "ficha", this.linha ? "" : "Só depois de cortar com a Tesoura."); bt("Usar a cor no spray", () => { this.cor = r.hex; this.qual = "spray"; this.criador.desenhar(); }, e, undefined, "ficha", semCor); bt("Copiar código da cor", () => navigator.clipboard.writeText(r.hex).then(() => this.aviso("Copiado: " + r.hex), () => this.aviso("Não deu para copiar. O código é " + r.hex, true)), e, undefined, "ficha", semCor);
        bt(this.naPele() ? "Tirar toda a tinta" : this.grupo ? "Tirar a modelagem" : "Peça como era", () => this.deNovo(), e, undefined, "ficha", ["girar", "cor"].includes(this.qual) ? "Escolha uma ferramenta de tinta ou de forma primeiro." : "");
        cores("Cor da tinta", this.cor, c => { this.cor = c; this.criador.desenhar(); }, CORES);
        const mescla = this.qual === "mesclar", porque = this.grupo && !mescla ? "As peças estão agrupadas: a ferramenta pega todas." : forma || mescla ? "" : "Esta ferramenta pega qualquer peça em que você tocar."; h3("Em qual peça"); const h = el("div", "amostras"); bt("Tinta", muda(() => { this.alvo = "pele"; }), h, mescla && this.alvo === "pele", "ficha", mescla ? "" : "Só para a ferramenta Mesclar."); if (this.grupo) bt("Forma de tudo", muda(() => { this.alvo = null; }), h, this.alvo !== "pele", "ficha", mescla ? "" : porque); for (const p of l) bt(this.nome(p), muda(() => { this.alvo = p.chave; }), h, !porque && this.alvo === p.chave, "ficha", this.grupo ? "As peças estão agrupadas: a ferramenta pega todas." : porque);
        el("p", "nota", "Dois dedos aproximam, giram e levam a vista para cima ou para baixo.");
    }
}
/* em quina viva cada face tem a sua luz; para encher sem abrir fresta, os pontos do mesmo lugar andam juntos */
function luzJunta(q, P, N) { const n = P.length / 3; if (!q.solda || q.solda.length !== n) q.solda = soldar(P); const S = q.solda, r = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) r[S[i] * 3 + j] += N[i * 3 + j]; for (let i = 0; i < n; i++) { const s = S[i] * 3; if (S[i] === i) { const l = Math.hypot(r[s], r[s + 1], r[s + 2]) || 1; r[s] /= l; r[s + 1] /= l; r[s + 2] /= l; } else for (let j = 0; j < 3; j++) r[i * 3 + j] = r[s + j]; } return r; }
/* algum ponto a menos de r do lugar? */
function perto(P, c, r) { for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] - c[1]) < r && Math.hypot(P[i] - c[0], P[i + 1] - c[1], P[i + 2] - c[2]) < r) return true; return false; }
/* guarda para o Desfazer só o pedaço que mudou */
function recorta(a) { const x = a.x0, y = a.y0, l = a.x1 - x + 1, h = a.y1 - y + 1, d = new Uint8ClampedArray(l * h * 4); for (let i = 0; i < h; i++) { const k = ((y + i) * a.N + x) * 4; d.set(a.d.subarray(k, k + l * 4), i * l * 4); } return { onde: a.onde, s: a.s, pedaco: { x, y, l, h, d } }; }
function normais(P, F) { const N = new Float32Array(P.length); for (let i = 0; i < F.length; i += 3) { const a = F[i] * 3, b = F[i + 1] * 3, c = F[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const k of [a, b, c]) { N[k] += x; N[k + 1] += y; N[k + 2] += z; } } for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N; }
/* quem é vizinho de quem, juntando os pontos repetidos na emenda. de[i] = o ponto que vale por i */
function vizinhos(G, I) { const P = G.attributes.position.array, m = new Map(), de = new Uint32Array(P.length / 3), V = new Map(), E = new Map(), borda = new Set(); for (let i = 0; i < de.length; i++) { const k = Math.round(P[i * 3] * 2e4) + "," + Math.round(P[i * 3 + 1] * 2e4) + "," + Math.round(P[i * 3 + 2] * 2e4); if (!m.has(k)) m.set(k, i); de[i] = m.get(k); } for (let i = 0; i < I.length; i += 3) for (let j = 0; j < 3; j++) { const a = de[I[i + j]], b = de[I[i + (j + 1) % 3]]; if (a === b) continue; for (const [x, y] of [[a, b], [b, a]]) { if (!V.has(x)) V.set(x, new Set()); V.get(x).add(y); } const k = a < b ? a + "," + b : b + "," + a; E.set(k, (E.get(k) || 0) + 1); } for (const [k, n] of E) if (n === 1) for (const v of k.split(",")) borda.add(+v); return { de, V, borda }; }
