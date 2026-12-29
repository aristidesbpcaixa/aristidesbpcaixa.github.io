/* =====================================================================
   abpvr — nucleo/pessoa/medidas.js
   As medidas do personagem novo: altura, corpo e rosto. Não usa a cena.
     MEDIDAS   { id: [nome, grupo] }   cada uma vai de -10 a 10; 0 = o corpo base
     fazConta(C, med) devolve  mexe(p, i, ossos, pesos, j, cabelo) : muda no lugar o ponto que começa em p[i]; os ossos dele começam em j. tipo = "cabelo" (não segue a orelha), "olhos" (a bolinha não segue a pálpebra) ou nada
   A mesma conta vale para o corpo, a roupa de baixo, o cabelo, as juntas e QUALQUER roupa: ela olha só o lugar do ponto e os ossos que mandam nele. Por isso roupa nova já acompanha as medidas sem nada a mais.
   Medida nova: uma linha em MEDIDAS e o efeito dela em fazConta.
   ===================================================================== */
export const GRUPOS_MEDIDA = { corpo: "Corpo", cabeca: "Cabeça", olhos: "Olhos", sobr: "Sobrancelha", nariz: "Nariz", boca: "Boca", orelhas: "Orelhas" };
export const MEDIDAS = {
    altura: ["Altura", "corpo"], peso: ["Peso", "corpo"], musculos: ["Músculos", "corpo"], ombros: ["Ombros", "corpo"], peito: ["Peito", "corpo"], cintura: ["Cintura", "corpo"], barriga: ["Barriga", "corpo"], quadril: ["Quadril", "corpo"], bracos: ["Grossura dos braços", "corpo"], pernas: ["Grossura das pernas", "corpo"], compPernas: ["Comprimento das pernas", "corpo"], compTronco: ["Comprimento do tronco", "corpo"], pescoco: ["Grossura do pescoço", "corpo"], compPescoco: ["Altura do pescoço", "corpo"],
    cabeca: ["Tamanho da cabeça", "cabeca"], largCabeca: ["Largura do rosto", "cabeca"], altCabeca: ["Rosto comprido", "cabeca"], bochechas: ["Bochechas", "cabeca"], macas: ["Maçãs do rosto", "cabeca"], maxilar: ["Maxilar", "cabeca"], largQueixo: ["Largura do queixo", "cabeca"], altQueixo: ["Altura do queixo", "cabeca"], queixo: ["Queixo para a frente", "cabeca"],
    olhos: ["Tamanho", "olhos"], largOlhos: ["Largura", "olhos"], abreOlhos: ["Abertura", "olhos"], palpebra: ["Espessura da pálpebra", "olhos"], distOlhos: ["Distância", "olhos"], altOlhos: ["Altura", "olhos"], inclOlhos: ["Inclinação", "olhos"], sobrancelha: ["Altura", "sobr"],
    nariz: ["Largura", "nariz"], compNariz: ["Comprimento", "nariz"], frenteNariz: ["Para a frente", "nariz"], ponte: ["Largura em cima", "nariz"], curvaNariz: ["Curva", "nariz"], pontaNariz: ["Ponta para cima", "nariz"],
    tamBoca: ["Tamanho", "boca"], boca: ["Largura", "boca"], labioCima: ["Espessura do lábio de cima", "boca"], labioBaixo: ["Espessura do lábio de baixo", "boca"], arcoLabio: ["Curva do lábio de cima", "boca"], cantos: ["Cantos para cima", "boca"], frenteBoca: ["Para a frente", "boca"], altBoca: ["Altura no rosto", "boca"],
    orelhas: ["Tamanho", "orelhas"], abreOrelhas: ["Abertura", "orelhas"]
};
export function conferirMedidas(o) { const m = {}; if (o && typeof o === "object") for (const k in MEDIDAS) { const v = Object.hasOwn(o, k) && Number.isFinite(o[k]) ? Math.round(Math.max(-10, Math.min(10, o[k]))) : 0; if (v) m[k] = v; } return m; }
/* uma pessoa qualquer, sem exagero */
export const sortearMedidas = (r = Math.random) => conferirMedidas(Object.fromEntries(Object.keys(MEDIDAS).map(k => [k, ((r() + r() + r()) / 1.5 - 1) * (MEDIDAS[k][1] === "corpo" ? 6 : 8)])));

/* o rosto de fábrica: o que se soma ao corpo do Blender Studio para a expressão ficar leve e os traços aparecerem. As barras partem daqui */
const FABRICA = { h: { olhos: 5, abreOlhos: 1, sobrancelha: 2, cantos: 5, labioCima: 5, labioBaixo: 6, boca: -2, maxilar: 5, largQueixo: 3, queixo: 3, macas: 3, nariz: -2, ponte: -2, altCabeca: -2 }, m: { olhos: 6, abreOlhos: 0, sobrancelha: 4, cantos: 6, labioCima: 9, labioBaixo: 9, boca: -1, maxilar: -5, largQueixo: -5, altQueixo: -3, bochechas: 3, macas: 5, nariz: -6, ponte: -5, compNariz: -3, pontaNariz: 4, frenteNariz: -2, altCabeca: -3 } };
/* formatos prontos: trocam só as barras do próprio grupo */
export const FORMATOS = {
    olhos: [["Natural", {}], ["Amendoado", { inclOlhos: 5, abreOlhos: -2, largOlhos: 5 }], ["Redondo", { abreOlhos: 8, largOlhos: -4, olhos: 3 }], ["Puxado", { inclOlhos: 10, abreOlhos: -5, largOlhos: 7 }], ["Caído", { inclOlhos: -8, palpebra: 5 }], ["Estreito", { abreOlhos: -9, largOlhos: 3 }], ["Grande", { olhos: 9, abreOlhos: 3 }], ["Pequeno", { olhos: -8 }]],
    boca: [["Natural", {}], ["Carnuda", { labioCima: 9, labioBaixo: 9, tamBoca: 2 }], ["Fina", { labioCima: -9, labioBaixo: -9 }], ["Coração", { arcoLabio: 10, boca: -5, labioCima: 5, labioBaixo: 5 }], ["Larga", { boca: 10 }], ["Pequena", { tamBoca: -9 }], ["Sorriso", { cantos: 10, boca: 5 }], ["Séria", { cantos: -10 }], ["Biquinho", { frenteBoca: 9, boca: -6, labioCima: 4, labioBaixo: 5 }]]
};
/* rostos prontos: trocam só as barras do rosto */
export const MODELOS = {
    h: [["Padrão", {}], ["Forte", { maxilar: 8, largQueixo: 7, queixo: 4, sobrancelha: -5, nariz: 3, olhos: -3, bochechas: -4 }], ["Fino", { largCabeca: -6, altCabeca: 4, maxilar: -6, bochechas: -6, macas: 5, nariz: -4, compNariz: 3 }], ["Jovem", { largCabeca: 2, altCabeca: -4, bochechas: 6, olhos: 6, maxilar: -5, altQueixo: -5, nariz: -3 }], ["Largo", { largCabeca: 6, bochechas: 6, nariz: 8, boca: 5, labioCima: 5, labioBaixo: 5, maxilar: 4 }], ["Maduro", { altCabeca: 3, compNariz: 5, curvaNariz: 6, frenteNariz: 4, labioCima: -5, bochechas: -5, orelhas: 4, inclOlhos: -4 }]],
    m: [["Padrão", {}], ["Delicado", { largCabeca: -3, maxilar: -5, largQueixo: -5, olhos: 5, nariz: -5, boca: -4, macas: 3 }], ["Marcante", { macas: 8, maxilar: 4, bochechas: -6, labioCima: 4, labioBaixo: 5, sobrancelha: 3, inclOlhos: 6 }], ["Jovem", { altCabeca: -5, bochechas: 7, olhos: 7, altQueixo: -5, pontaNariz: 4 }], ["Largo", { largCabeca: 5, bochechas: 5, nariz: 9, boca: 6, labioCima: 5, labioBaixo: 5 }], ["Maduro", { altCabeca: 4, compNariz: 5, curvaNariz: 4, labioCima: -4, bochechas: -5, inclOlhos: -4 }]]
};
const macio = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }, sino = (x, c, l) => { x = (x - c) / l; return Math.exp(-x * x); };
/* C = { nomes: [ossos], juntas: { nome: [x, y, z] }, olho: [x, y, z], sexo } */
export function fazConta(C, med) {
    const J = C.juntas, M = Object.fromEntries(Object.keys(MEDIDAS).map(k => [k, ((med[k] || 0) + (FABRICA[C.sexo][k] || 0)) / 10])), mais = x => Math.max(0, x), H = C.sexo === "h", P = M.peso, Q = M.musculos, N = C.nomes;
    /* que parte do corpo cada osso é: 0 tronco, 1 cabeça, 2 pescoço, 3 braço (4 clavícula), 5 perna */
    const parte = N.map(n => n === "Head" ? 1 : n === "Neck" ? 2 : /Shoulder$/.test(n) ? 4 : /Arm$|Hand/.test(n) ? 3 : /Leg$|Foot$|Toe/.test(n) ? 5 : 0), lado = N.map(n => n.startsWith("Right") ? -1 : n.startsWith("Left") ? 1 : 0);
    /* grossura em volta do osso */
    const gBra = .30 * M.bracos + (P > 0 ? .30 : .14) * P + (Q > 0 ? .20 : .10) * Q, gPer = .24 * M.pernas + (P > 0 ? .26 : .13) * P + (Q > 0 ? .10 : .06) * Q, eixo = N.map(n => { const s = n.startsWith("Left") ? "Left" : "Right", r = n.slice(s.length), L = { Arm: ["ForeArm", gBra], ForeArm: ["Hand", gBra * .8], UpLeg: ["Leg", gPer], Leg: ["Foot", gPer * .75] }[r]; if (!L || n !== s + r) return null; const a = J[n], b = J[s + L[0]], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); return { a, d: d.map(x => x / l), k: L[1] }; });
    const yQ = J.LeftUpLeg[1], yC = J.Spine[1] + .06, yP = J.Spine2[1], yO = J.LeftArm[1], yN = J.Neck[1], yH = J.Head[1], zT = J.Spine1[2], olho = C.olho, ab = M.barriga, larg = .035 * M.ombros + .012 * Q + .010 * mais(P);
    const tx = y => { const c = sino(y, yC, .11), q = sino(y, yQ, .13), p = sino(y, yP, .12); return 1 + c * (.16 * M.cintura + (P > 0 ? .30 : .10) * P - .03 * Q) + q * (.13 * M.quadril + (P > 0 ? .17 : .08) * P) + p * (.05 * M.peito + (P > 0 ? .15 : .07) * P + .07 * Q); }, tz = y => { const c = sino(y, yC, .12), q = sino(y, yQ, .13), p = sino(y, yP, .12); return 1 + c * (.12 * M.cintura + (P > 0 ? .28 : .10) * P) + q * (.12 * M.quadril + (P > 0 ? .20 : .08) * P) + p * ((P > 0 ? .16 : .08) * P + .06 * Q); }, foraBraco = (tx(yP) - 1) * .15 + larg + .015 * mais(P) + .008 * mais(Q);
    /* comprimentos */
    const yB = yQ, kL = 1 + .10 * M.compPernas, kT = 1 + .10 * M.compTronco, sobeL = yB * (kL - 1), sobeO = sobeL + (yO - yB) * (kT - 1), sobeN = sobeL + (yN - yB) * (kT - 1), dPes = .028 * M.compPescoco, kA = 1 + .12 * M.altura, kC = 1 + .11 * M.cabeca, gPes = .16 * M.pescoco + .16 * mais(P) + .10 * Q;
    const temRosto = Object.keys(MEDIDAS).some(k => MEDIDAS[k][1] !== "corpo" && M[k]) || P !== 0;
    function rosto(p, i, w, tipo) {
        const x0 = p[i], s = x0 < 0 ? -1 : 1, x = Math.abs(x0), y = p[i + 1] - olho[1], z = p[i + 2]; let X = x, Y = y, Z = z; const g = (cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, d = a * a + b * b + c * c; return d > 9 ? 0 : Math.exp(-d); };
        let f;
        const bo = M.bochechas + .9 * P; if (bo && (f = g(.050, -.048, .100, .032, .034, .045))) { X += f * .0055 * bo; Z += f * .0055 * bo; }
        if (M.macas && (f = g(.052, -.020, .108, .022, .018, .032))) { X += f * .005 * M.macas; Z += f * .005 * M.macas; Y += f * .001 * M.macas; }
        const mx = M.maxilar + .35 * mais(Q) + .3 * mais(P); if (mx && (f = g(.056, -.082, .062, .030, .034, .048))) X += f * .009 * mx;
        if (M.largQueixo && (f = g(.018, -.108, .125, .026, .022, .035))) X += f * x * .45 * M.largQueixo; if (M.altQueixo && (f = macio(-.080, -.118, y) * macio(.02, .09, z))) Y -= f * .010 * M.altQueixo; if (M.queixo && (f = g(0, -.106, .135, .032, .024, .045))) Z += f * .010 * M.queixo;
        /* olho inteiro anda junto, para não entortar a bolinha */
        if (M.olhos || M.distOlhos || M.altOlhos || M.inclOlhos || M.largOlhos) { const dx = x - olho[0], dz = z - olho[2], f = 1 - macio(.0165, .034, Math.hypot(dx, y, dz * .8)); if (f > 0) { const e = .15 * M.olhos * f; X += dx * (e + .15 * M.largOlhos * f) + f * .0045 * M.distOlhos; Y += y * e + f * .005 * M.altOlhos + f * dx * .28 * M.inclOlhos; Z += dz * e; } }
        /* pálpebras: giram em volta da bolinha, que fica parada */
        if (M.abreOlhos && tipo !== "olhos") { const dx = X - olho[0] - .0045 * M.distOlhos, dy = Y - .005 * M.altOlhos, dz = Z - olho[2], R = Math.hypot(dx, dy, dz); if (dz > 0 && R < .022) { const f = (1 - macio(.0165, .022, R)) * (1 - macio(.0095, .0145, Math.abs(dx))), a = .26 * M.abreOlhos * f * (macio(-.004, .005, dy) * 1.5 - .5), c = Math.cos(a), s2 = Math.sin(a); Y += dy * c + dz * s2 - dy; Z += dz * c - dy * s2 - dz; } }
        if (M.palpebra && tipo !== "olhos" && (f = g(olho[0], .0145, .125, .017, .0058, .03))) { Z += f * .0045 * M.palpebra; Y -= f * .0016 * M.palpebra; }
        if (M.sobrancelha && (f = g(.036, .0225, .13, .034, .011, .035))) Y += f * .005 * M.sobrancelha;
        if (M.nariz && (f = g(0, -.037, .15, .026, .017, .028))) X += f * x * .42 * M.nariz; if (M.compNariz && (f = g(0, -.036, .158, .024, .018, .030))) Y -= f * .007 * M.compNariz; if (M.frenteNariz && (f = g(0, -.034, .162, .018, .020, .030))) Z += f * .009 * M.frenteNariz; if (M.ponte && (f = g(0, -.006, .142, .020, .018, .022))) X += f * x * .4 * M.ponte; if (M.curvaNariz && (f = g(0, -.013, .150, .013, .012, .022))) Z += f * .0055 * M.curvaNariz; if (M.pontaNariz && (f = g(0, -.038, .164, .015, .012, .020))) Y += f * .0065 * M.pontaNariz;
        const b = H ? -.0725 : -.0680; if (M.tamBoca && (f = 1 - macio(.6, 1.7, Math.hypot(x / .032, (y - b) / .018))) * macio(.07, .10, z) > 0) { f *= macio(.07, .10, z); X += x * .20 * M.tamBoca * f; Y += (y - b) * .24 * M.tamBoca * f; Z += .0012 * M.tamBoca * f; } if (M.frenteBoca && (f = g(0, b, .150, .026, .013, .030))) Z += f * .0065 * M.frenteBoca; if (M.boca && (f = g(0, b, .145, .042, .014, .034))) X += f * x * .28 * M.boca; if (M.altBoca && (f = g(0, b, .145, .040, .015, .034))) Y += f * .0055 * M.altBoca; if (M.labioCima && (f = g(0, b + .0060, .152, .024, .0058, .020))) { Z += f * .0042 * M.labioCima; Y += f * .0026 * M.labioCima; } if (M.labioBaixo && (f = g(0, b - .0070, .150, .022, .0062, .020))) { Z += f * .0042 * M.labioBaixo; Y -= f * .0028 * M.labioBaixo; } if (M.cantos && (f = g(.026, b, .138, .011, .010, .022))) Y += f * .0055 * M.cantos;
        if (!tipo && (M.orelhas || M.abreOrelhas) && (f = macio(.069, .078, x) * macio(-.075, -.055, y) * macio(.07, .05, y) * macio(-.01, .01, z) * macio(.075, .062, z)) > 0) { X += f * ((x - .073) * .3 * M.orelhas + macio(.05, .018, z) * .011 * M.abreOrelhas); Y += f * (y + .004) * .28 * M.orelhas; Z += f * (z - .045) * .28 * M.orelhas; }
        /* o crânio inteiro */
        if (M.largCabeca) X *= 1 + .09 * M.largCabeca; if (M.altCabeca) Y *= 1 + .09 * M.altCabeca;
        p[i] += (X * s - x0) * w; p[i + 1] += (Y - y) * w; p[i + 2] += (Z - z) * w;
    }
    return function mexe(p, i, oss, pes, j, tipo) {
        let wH = 0, wN = 0, wB = 0, wC = 0, wL = 0, wT = 0, sB = 0; for (let k = 0; k < 4; k++) { const w = pes[j + k]; if (!w) continue; const o = oss[j + k], q = parte[o]; if (q === 1) wH += w; else if (q === 2) wN += w; else if (q === 3) { wB += w; sB += w * lado[o]; } else if (q === 4) { wC += w; sB += w * .5 * lado[o]; } else if (q === 5) wL += w; else wT += w; }
        if (temRosto && wH > .001) rosto(p, i, wH, tipo);
        let x = p[i], y = p[i + 1], z = p[i + 2]; const x0 = x, y0 = y, z0 = z;
        /* braços e pernas: engrossam em volta do osso */
        for (let k = 0; k < 4; k++) { const w = pes[j + k], E = w && eixo[oss[j + k]]; if (!E || !E.k) continue; const { a, d } = E, X = x0 - a[0], Y = y0 - a[1], Z = z0 - a[2], t = X * d[0] + Y * d[1] + Z * d[2], u = E.k * w; x += (X - d[0] * t) * u; y += (Y - d[1] * t) * u; z += (Z - d[2] * t) * u; }
        /* tronco, e o começo das pernas com o quadril */
        const wt = Math.min(1, wT + wL + wC * .5 + wN * .3); if (wt > 0) { x += x0 * (tx(y0) - 1) * wt; z += (z0 - zT) * (tz(y0) - 1) * wt; const fr = z0 > zT ? macio(zT, zT + .07, z0) : 0; if (fr) { const wf = fr * (wT + wC * .4 + wL * .6); z += wf * (.045 * ab + .030 * mais(P) - .008 * mais(-P)) * sino(y0, yC - .015, .105) * sino(x0, 0, .115); const sx = Math.abs(x0) - .068, pt = Math.exp(-(sx * sx) / .0036) * sino(y0, H ? yP - .005 : yP + .0, .062); z += wf * pt * (H ? .014 * M.peito + .012 * Q : .022 * M.peito); } else z -= .018 * M.quadril * sino(y0, yQ - .01, .075) * macio(zT, zT - .06, z0) * (wT + wL); }
        if (wN > 0 && gPes) { x += x0 * gPes * wN; z += (z0 - J.Neck[2]) * gPes * wN; }
        if (sB) x += sB * foraBraco; /* perna grossa não passa para o outro lado */ if (wL > .3 && x0 * x < 0) x = 0;
        /* comprimentos: a perna estica desde o chão; o tronco, desde o quadril; braço e cabeça vão junto */
        const aP = y0 < yB ? (y - y0) + y0 * kL : (y - y0) + y0 + sobeL, aT = y0 > yB ? (y - y0) + yB + sobeL + (y0 - yB) * kT : (y - y0) + y0 + (wL > .02 ? y0 * (kL - 1) : sobeL), aB = y + sobeO, aH = y + sobeN + dPes * macio(yN - .01, yH + .02, y0), s = wL + wT + wB + wC + wN + wH || 1; y = (aP * wL + aT * wT + aB * (wB + wC) + aH * (wN + wH)) / s;
        if (wH > 0 && M.cabeca) { const cy = yH + sobeN + dPes, cz = J.Head[2]; x += x * (kC - 1) * wH; y += (y - cy) * (kC - 1) * wH; z += (z - cz) * (kC - 1) * wH; }
        p[i] = x * kA; p[i + 1] = y * kA; p[i + 2] = z * kA;
    };
}
