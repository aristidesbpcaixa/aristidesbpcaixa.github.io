/* =====================================================================
   salamagia — mod_22_castelo.js
   Paredes, abóbada e pilares das salas, onde se pode pisar e o que é desenhado. São duas: o Salão das Sombras
   (20 m x 22 m) e a área externa (120 m x 120 m, sem paredes, no mod_41_fora.js). Móveis e luzes: mod_23_salao.js.
   Cada sala tem as PRÓPRIAS medidas, com a origem no centro do chão. JM.cenario é a sala em que o jogador está.
   O motor também sabe ligar salas por portas abertas (LIGA), desenhando só o que aparece por elas; o castelo de 26/12/2026 usava isso.
   Uso: JM.castelo.converter(p, de, para)  .visiveis(VP, olho)  .invade(x, z)  .livre(x, z)  .solido(x, z)  .andar(p, dx, dz)
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, T } = JM, { PI, min, max, abs, hypot, sqrt, add, clamp, qAxis, qRot, trs, mm, X, Y, Z, Q0 } = M;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: PLANTA                                */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* W, D = meia largura (x) e meio comprimento (z); H1, H2 = arranque e topo da abóbada; r = quartos de volta; o = lugar no mundo;
       piso, parede, teto = [cor, aspereza, metal, material, brilho]; nerv = costelas (z); pisa = [x, z mín, z máx] onde se anda;
       misula = [parede, z] das costelas sem pilar até o chão, porque há um móvel ali */
    const PEDRA = [0x454248, .94, 0, T.pedra], PAREDE = [0x4a474d, .94, 0, T.parede], LAJE = [0x5a575a, .85, 0, T.piso];
    const costelas = (D, n) => Array.from({ length: n }, (_, i) => -D + 2 * D * (i + 1) / (n + 1));
    const SALAS = {
        salao: { W: 10, D: 11, H1: 4.7, H2: 7.8, r: 0, o: [0, 0, 0], nerv: costelas(11, 7), pisa: [9.55, -10.5, 10.5], misula: [["O", -8.25], ["O", -5.5], ["O", -2.75], ["O", 0], ["L", 8.25]] },
        /* área externa (mod_41): sem paredes nem teto; perto(x, z) = troncos, cercas e pedras em volta; cheio(x, z) = dentro do castelo */
        fora: { W: 60, D: 60, H1: 40, H2: 40, r: 0, o: [0, 0, 0], nerv: [], pisa: [58.4, -58.4, 58.4], aberta: true }
    };
    /* portas: [sala, parede, ponto na parede, sala, parede, ponto, largura, altura]. Paredes: N = z mín, S = z máx, O = x mín, L = x máx */
    const LIGA = [];
    /* lugares usados por mais de um módulo, nas medidas da sala */
    JM.PISTAS_RITMO = [2, 4.6]; JM.ESPELHO = { x: 8, z: 10.8, y0: .12, w: 1.5, h: 2.2 };   /* meio de cada pista (mod_39); vidro do espelho (mod_40), virado para -z. Medidas da sala */
    /* BOTÕES DOS JOGOS (mod_37), sempre presos num móvel ou num bloco de pedra. BLOCOS = [x, z] do meio de cada bloco (.42 x .42 x 1,2 m).
       BOTOES = { id do jogo, nome na placa, p: meio do botão, g: rumo para onde ele aponta (0 = +z, PI/2 = +x) } */
    JM.BLOCOS = [[-7.72, -.35], [6.3, -6.15], [-4.6, -4.2], [2.275, -10.1], [-9.45, 5], [9.4, 1.3], [3.3, 6.1], [9.4, -3.5], [-5.1, 8.2]];
    JM.BLOCO_LARGADA = [31.1, -4.6]; JM.BLOCO_FORA = [13, .95];   /* o do botão de entrar no castelo, na área externa */
    { const B = (i, id, nome, g) => { const [x, z] = JM.BLOCOS[i]; return { id, nome, p: [x + .215 * Math.sin(g), .95, z + .215 * Math.cos(g)], g }; }, L = PI / 2;
      JM.BOTOES = [{ id: "xadrez", nome: "Xadrez", p: [1.5, .47, 2.895], g: 0 }, { id: "xadrez", nome: "Xadrez", p: [1.5, .47, 2.305], g: PI }, { id: "dama", nome: "Dama", p: [5.3, .42, 3.06], g: 0 }, { id: "dama", nome: "Dama", p: [5.3, .42, 2.14], g: PI },
        { id: "sinuca", nome: "Sinuca", p: [2.715, .42, -2.05], g: -L }, { id: "sinuca", nome: "Sinuca", p: [5.185, .42, -2.05], g: L }, { id: "aula", nome: "Flora", p: [-4.9, .36, 2.125], g: PI }, { id: "espelho", nome: "Aparência", p: [6.72, .5, 10.295], g: PI },
        B(0, "boliche", "Boliche", 0), B(1, "basquete", "Basquete", PI), B(1, "basquete", "Basquete", 0), B(2, "cinema", "Cinema", 0), B(3, "desafio", "Desafio", 0), B(4, "armas", "Armas", L), B(5, "armas", "Baú", -L), B(6, "ritmo", "Ritmo", PI), B(8, "forja", "Forja", -L), B(8, "laboratorio", "Poções", L), B(7, "porta", "Sair", -L), { id: "porta", nome: "Entrar", cen: "fora", p: [JM.BLOCO_FORA[0] + .215, .95, JM.BLOCO_FORA[1]], g: L }, { id: "corrida", nome: "Corrida", cen: "fora", p: [JM.BLOCO_LARGADA[0], .95, JM.BLOCO_LARGADA[1] + .215], g: 0 }]; }
    JM.TELA_CINEMA = { cx: -3.1, cy: 2.45, w: 6.4, h: 3.6, z: -10.78 };
    JM.MESA_XADREZ = [1.5, 2.6];
    JM.MESA_DAMA = [5.3, 2.6];
    /* pista de boliche: x do meio, linha de falta, primeiro pino, distância entre pinos e fundo (z) */
    JM.PISTA = { x: -8.8, falta: -.1, pino: -9.4, dx: .25, dz: .22, topo: .02, fundo: -10.85 };
    /* círculos mágicos: p = [x, z], r = raio, para = sala de destino (sem ela, é só onde o jogador nasce) */
    JM.CIRCULOS = { salao: { p: [8.85, -1.35], r: 1, some: true }, fora: { p: [0, 25.7], r: 3.6 } };   /* some = sem desenho: hoje ali é a porta do castelo; o de fora é o do duelo */
    const MURO = .5, IDS = Object.keys(SALAS);   /* grossura da parede entre duas salas */
    const vira = (r, [x, y, z]) => [[x, y, z], [z, y, -x], [-x, y, -z], [-z, y, x]][((r % 4) + 4) % 4];
    /* ponto da parede: u ao longo dela, y altura, f = metros para fora */
    const naParede = (s, l, u, y, f) => l === "N" ? [u, y, -s.D - f] : l === "S" ? [u, y, s.D + f] : l === "O" ? [-s.W - f, y, u] : [s.W + f, y, u];
    const FORA = { N: [0, 0, -1], S: [0, 0, 1], O: [-1, 0, 0], L: [1, 0, 0] };
    for (const id of IDS) { const s = SALAS[id]; s.id = id; s.portas = []; s.piso = s.piso || LAJE; s.parede = s.parede || PAREDE; s.teto = s.teto || PEDRA; s.pisa = s.pisa || [s.W - .45, -s.D + .45, s.D - .45]; s.zonas = s.zonas || []; s.misula = s.misula || []; }
    for (const [a, la, ua, b, lb, ub, w, h, sec] of LIGA) { const lig = { aberta: sec ? 0 : 1, secreta: !!sec, w, h }; SALAS[a].portas.push({ l: la, u: ua, w, h, para: b, lig }); SALAS[b].portas.push({ l: lb, u: ub, w, h, para: a, lig }); }
    const giro = (de, para) => { let k = (((SALAS[de].r - SALAS[para].r) % 4) + 4) % 4; if (k > 2) k -= 4; return k * PI / 2; };
    const virar = (v, de, para) => vira(SALAS[de].r - SALAS[para].r, v);
    const converter = (p, de, para) => { if (de === para) return p; const a = SALAS[de], b = SALAS[para], w = add(a.o, vira(a.r, p)); return vira(-b.r, [w[0] - b.o[0], w[1], w[2] - b.o[2]]); };
    const REL = {}, relativa = (de, para) => REL[de + para] || (REL[de + para] = trs(converter([0, 0, 0], de, para), qAxis(Y, giro(de, para))));

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: PAREDES, PORTAS, ABÓBADA E PILARES     */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const vaultY = (s, x) => s.H1 + (s.H2 - s.H1) * sqrt(max(0, 1 - (x / s.W) ** 2));
    const arcoY = (p, u) => { const r = p.w / 2, d = u - p.u; return p.h - r + sqrt(max(0, r * r - d * d)); };
    const contorno = p => { const r = p.w / 2, l = [[p.u - r, 0]]; for (let i = 0; i <= 12; i++) { const a = PI - PI * i / 12; l.push([p.u + r * Math.cos(a), p.h - r + r * Math.sin(a)]); } l.push([p.u + r, 0]); return l; };
    function casca(b, s) {
        const { W, D, H1, H2 } = s, SG = 24; b.mat(...s.piso).poly([[-W, 0, -D], [W, 0, -D], [W, 0, D], [-W, 0, D]], Y);
        for (const l of "NSOL") {
            const ns = l === "N" || l === "S", L = ns ? W : D, ps = s.portas.filter(p => p.l === l), n = FORA[l].map(x => -x), us = [-L, L]; if (ns) for (let i = 1; i < SG; i++) us.push(-W + 2 * W * i / SG);
            for (const p of ps) for (const [u] of contorno(p)) us.push(u); us.sort((a, c) => a - c); const topo = u => ns ? vaultY(s, u) : H1; b.mat(...s.parede);
            for (let i = 1; i < us.length; i++) { const a = us[i - 1], c = us[i], m = (a + c) / 2; if (c - a < 1e-4) continue; const p = ps.find(p => abs(m - p.u) < p.w / 2), y = u => p ? arcoY(p, clamp(u, p.u - p.w / 2, p.u + p.w / 2)) : 0; b.poly([naParede(s, l, a, y(a), 0), naParede(s, l, c, y(c), 0), naParede(s, l, c, topo(c), 0), naParede(s, l, a, topo(a), 0)], n); }
            for (const p of ps) {   /* vão da porta: metade da grossura da parede é desta sala */
                const c = contorno(p), P = (q, f) => naParede(s, l, q[0], q[1], f), pi = [p.u, p.h / 2]; b.mat(0x77746f, .9, 0, T.pedra); for (let i = 1; i < c.length; i++) { const a = c[i - 1], e = c[i], dx = pi[0] - (a[0] + e[0]) / 2, dy = i === 1 || i === c.length - 1 ? 0 : pi[1] - (a[1] + e[1]) / 2, k = hypot(dx, dy) || 1; b.poly([P(a, 0), P(e, 0), P(e, MURO / 2), P(a, MURO / 2)], ns ? [dx / k, dy / k, 0] : [0, dy / k, dx / k]); }
                b.mat(0x6a6762, .8, 0, T.pedra).poly([P([p.u - p.w / 2, 0], 0), P([p.u + p.w / 2, 0], 0), P([p.u + p.w / 2, 0], MURO / 2), P([p.u - p.w / 2, 0], MURO / 2)], Y);
                b.mat(0x77746f, .88, 0, T.pedra).tube(c.slice(1, -1).map(q => P([p.u + (q[0] - p.u) * (1 + .13 / p.w), q[1] + .04], -.02)), .085, 7); for (const e of [-1, 1]) { const q = P([p.u + e * (p.w / 2 + .075), (p.h - p.w / 2) / 2], -.02); b.box(q[0], q[1] + .045, q[2], ns ? .16 : .15, p.h - p.w / 2 + .09, ns ? .15 : .16, .012); }
            }
        }
        b.mat(...s.teto); for (let i = 0; i < SG; i++) { const x0 = -W + 2 * W * i / SG, x1 = -W + 2 * W * (i + 1) / SG, y0 = i ? vaultY(s, x0) : H1, y1 = i === SG - 1 ? H1 : vaultY(s, x1), mx = (x0 + x1) / 2, my = (y0 + y1) / 2; let n = [y0 - y1, x1 - x0, 0]; if (n[0] * -mx + n[1] * (1.5 - my) < 0) n = [-n[0], -n[1], 0]; const k = hypot(n[0], n[1]); b.poly([[x0, y0, -D], [x1, y1, -D], [x1, y1, D], [x0, y0, D]], [n[0] / k, n[1] / k, 0]); }
        const nerv = () => s.ferro ? b.mat(0x2d3a34, .5, .7, T.ferro) : b.mat(0x57545a, .9, 0, T.pedra), g = s.ferro ? .045 : s.W > 6 ? .17 : .14; nerv(); for (const z of s.nerv) { const ps = []; for (let i = 0; i <= 18; i++) { const x = -W + .02 + (2 * W - .04) * i / 18; ps.push([x, vaultY(s, x) - .08, z]); } b.tube(ps, g, 7); } b.tube([[0, H2 - .12, -D + .1], [0, H2 - .12, D - .1]], g * .75, 7);
        /* pilares junto às costelas (menos onde há porta) e nos cantos */
        const pil = (x, z, r) => { b.cyl([x, 0, z], [x, .3, z], r + .1, r + .05, 12, 2); b.cyl([x, .3, z], [x, H1 - .32, z], r, r, 12, 0); b.cyl([x, H1 - .32, z], [x, H1, z], r, r + .13, 12, 0); }, rp = s.ferro ? .07 : .2;
        for (const z of s.nerv) for (const [l, x] of [["O", -(W - .12)], ["L", W - .12]]) if (!s.portas.some(p => p.l === l && abs(p.u - z) < p.w / 2 + .38)) { if (s.misula.some(m => m[0] === l && m[1] === z)) b.lathe([x + (x > 0 ? .06 : -.06), H1 - .75, z], Y, [[0, .03], [.2, .12], [.5, .2], [.75, .34]], 10); else pil(x, z, rp); }
        for (const x of [-1, 1]) for (const z of [-1, 1]) pil(x * (W - .15), z * (D - .15), rp + .04);
    }
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: O QUE DÁ PARA VER PELAS PORTAS         */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* devolve [{ id, rel, olho, r: [x0, y0, x1, y1] }], da mais perto para a mais longe; r = pedaço da tela (-1 a 1) em que a sala aparece */
    const noVao = (s, p, e) => { const [f, u] = p.l === "N" ? [-s.D - e[2], e[0]] : p.l === "S" ? [e[2] - s.D, e[0]] : p.l === "O" ? [-s.W - e[0], e[2]] : [e[0] - s.W, e[2]]; return { f, dentro: abs(u - p.u) < p.w / 2 }; };
    JM.fundura = 5;   /* quantas portas a vista atravessa; o mod_03 diminui se o aparelho não der conta */
    function visiveis(VP, olho) {
        const aqui = JM.cenario, L = new Map([[aqui, { id: aqui, rel: null, olho, r: [-1, -1, 1, 1] }]]);
        const ver = (id, r, caminho) => {
            const s = SALAS[id], e = id === aqui ? olho : converter(olho, aqui, id), m = id === aqui ? VP : mm(VP, relativa(id, aqui));
            for (const p of s.portas) {
                if (!p.lig.aberta || caminho.includes(p.para)) continue; const v = noVao(s, p, e); let q = r;
                if (v.f > -.06) { if (!v.dentro || v.f > MURO) continue; }   /* olho já dentro do vão: a outra sala pode encher a tela */
                else {
                    if (v.f < -30) continue; const h = p.w / 2, c = [[p.u - h, 0], [p.u + h, 0], [p.u + h, p.h], [p.u - h, p.h]].map(([u, y]) => { const [x, yy, z] = naParede(s, p.l, u, y, 0); return [m[0] * x + m[4] * yy + m[8] * z + m[12], m[1] * x + m[5] * yy + m[9] * z + m[13], m[3] * x + m[7] * yy + m[11] * z + m[15]]; });
                    let x0 = 9, y0 = 9, x1 = -9, y1 = -9; const junta = ([x, y, w]) => { x /= w; y /= w; x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); }, W0 = .02;
                    c.forEach((a, i) => { const b = c[(i + 1) % 4]; if (a[2] > W0) junta(a); if (a[2] > W0 !== b[2] > W0) { const t = (W0 - a[2]) / (b[2] - a[2]); junta([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, W0]); } });
                    q = [max(r[0], x0 - .004), max(r[1], y0 - .004), min(r[2], x1 + .004), min(r[3], y1 + .004)]; if (q[0] >= q[2] || q[1] >= q[3]) continue;
                }
                const j = L.get(p.para); if (j) { if (j.r[0] <= q[0] && j.r[1] <= q[1] && j.r[2] >= q[2] && j.r[3] >= q[3]) continue; j.r = [min(j.r[0], q[0]), min(j.r[1], q[1]), max(j.r[2], q[2]), max(j.r[3], q[3])]; }
                else L.set(p.para, { id: p.para, rel: relativa(p.para, aqui), olho: converter(olho, aqui, p.para), r: q });
                if (caminho.length < JM.fundura) ver(p.para, q, [...caminho, p.para]);
            }
        };
        ver(aqui, [-1, -1, 1, 1], [aqui]); return [...L.values()];
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: ONDE SE PODE PISAR                     */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const retangulo = (a, b) => [min(a[0], b[0]), min(a[2], b[2]), max(a[0], b[0]), max(a[2], b[2])], muda = (o, de, para) => retangulo(converter([o[0], 0, o[1]], de, para), converter([o[2], 0, o[3]], de, para));
    const passagem = (s, p, folga, entra) => retangulo(naParede(s, p.l, p.u - p.w / 2 + folga, 0, -entra), naParede(s, p.l, p.u + p.w / 2 - folga, 0, MURO));
    /* pisos desta sala e das vizinhas, nas medidas desta; guardados até uma passagem secreta mudar */
    const guarda = new Map();
    function pisos(id) {
        const s = SALAS[id], k = id + s.portas.map(p => p.lig.aberta > .7 ? 1 : 0).join(""); let g = guarda.get(k); if (g) return g; g = { zonas: [], moveis: [], cascas: [] };
        const poe = (n, vizinha) => { const v = SALAS[n], [x, z0, z1] = v.pisa, c = JM.cenarios && JM.cenarios.LISTA[n]; for (const z of [[-x, z0, x, z1], ...v.zonas, ...v.portas.filter(p => p.lig.aberta > .7).map(p => passagem(v, p, .24, 1.35))]) g.zonas.push(muda(z, n, id)); if (vizinha && c) for (const o of c.chao) g.moveis.push(muda(o, n, id)); g.cascas.push(muda([-v.W, -v.D, v.W, v.D], n, id)); for (const p of v.portas) if (p.lig.aberta > .7) g.cascas.push(muda(passagem(v, p, 0, .1), n, id)); };
        poe(id); for (const p of s.portas) if (p.lig.aberta > .7) poe(p.para, true); guarda.set(k, g); return g;
    }
    const PROF = [0, 0, 0, 0];
    /* a professora anda: o espaço dela acompanha */
    const ocupados = () => { const l = JM.obstaculos.concat(pisos(JM.cenario).moveis), p = JM.PROF_LUGAR; if (p && !JM.prof.ausente) { PROF[0] = p[0] - .6; PROF[1] = p[2] - .62; PROF[2] = p[0] + .6; PROF[3] = p[2] + .6; l.push(PROF); } return l; };
    const soltos = (x, z) => { const s = SALAS[JM.cenario]; return s.perto ? s.perto(x, z) : []; };
    /* quanto o ponto está "dentro" do proibido (0 = livre) */
    const invade = (x, z) => { let d = 1e9; for (const o of pisos(JM.cenario).zonas) d = min(d, max(0, o[0] - x, x - o[2]) + max(0, o[1] - z, z - o[3])); for (const l of [ocupados(), soltos(x, z)]) for (const o of l) if (x > o[0] && x < o[2] && z > o[1] && z < o[3]) d += min(x - o[0], o[2] - x, z - o[1], o[3] - z); return d; };
    /* ponto livre mais próximo */
    function livre(x, z) {
        if (invade(x, z) <= 0) return [x, z]; let b = null, bd = 1e9; const tenta = (a, c) => { const d = hypot(a - x, c - z); if (d < bd && invade(a, c) <= 1e-9) { bd = d; b = [a, c]; } }, oc = ocupados().concat(soltos(x, z));
        for (const o of pisos(JM.cenario).zonas) { const a = clamp(x, o[0], o[2]), c = clamp(z, o[1], o[3]); tenta(a, c); for (const m of oc) for (const [e, f] of [[m[0], c], [m[2], c], [a, m[1]], [a, m[3]]]) tenta(e, f); }
        return b || [0, SALAS[JM.cenario].pisa[2] - .3];
    }
    /* dentro da parede? (o arco da mira para nela) */
    const solido = (x, z) => !!SALAS[JM.cenario].cheio && SALAS[JM.cenario].cheio(x, z) || !pisos(JM.cenario).cascas.some(o => x >= o[0] && x <= o[2] && z >= o[1] && z <= o[3]);
    /* passo de (dx, dz): devolve quanto dá para andar, escorregando pelos móveis e paredes */
    function andar(p, dx, dz) { const ja = invade(p[0], p[2]); for (const [a, c] of [[dx, dz], [dx, 0], [0, dz]]) if ((a || c) && invade(p[0] + a, p[2] + c) <= ja) return [a, c]; return [0, 0]; }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: PASSAR DE UMA SALA PARA OUTRA          */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* quem guarda posições nas medidas da sala atual se inscreve aqui: f(ponto => ponto, direção => direção, giro em radianos) */
    const aoCruzar = [], naSala = (s, p, f) => abs(p[0]) < s.W - f && abs(p[2]) < s.D - f;
    function cruzar(p) {
        const de = JM.cenario, s = SALAS[de]; if (naSala(s, p, -.02)) return false;
        for (const o of s.portas) {
            const para = o.para; if (!o.lig.aberta || !naSala(SALAS[para], converter(p, de, para), .06)) continue;
            const P = q => converter(q, de, para), V = v => virar(v, de, para), g = giro(de, para), Q = qAxis(Y, g);
            JM.rig.p = P(JM.rig.p); JM.rig.yaw += g; JM.cam.p = P(JM.cam.p); JM.cam.yaw += g; const c = JM.cabeca; if (c) JM.cabeca = { p: P(c.p), olhar: V(c.olhar), f: V(c.f), fh: V(c.fh), q: M.qMul(Q, c.q) };
            JM.cenarios.entrar(para); for (const f of aoCruzar) { try { f(P, V, g); } catch (e) { console.error(e); } } return true;
        }
        return false;
    }

    JM.castelo = { SALAS, LIGA, IDS, vaultY, converter, giro, virar, relativa, visiveis, invade, livre, solido, andar, cruzar, aoCruzar, pisos, MURO, esquecer: () => guarda.clear() };
    JM.registrar("castelo", 21, async function () {
        for (const id of IDS) if (!SALAS[id].aberta) JM.adicionar(JM.mesh(b => casca(b, SALAS[id])), null, { nome: "castelo", cen: id });
    });
})();
