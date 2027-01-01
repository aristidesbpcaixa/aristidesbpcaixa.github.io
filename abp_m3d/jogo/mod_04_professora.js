/* =====================================================================
   salamagia — mod_04_professora.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Professora Flora: personagem original, modelada por código (sem arquivos externos).
   Olha para o aluno, pisca, respira, gesticula, aponta a varinha para o quadro e mexe a boca ao falar.
   Uso pelos outros módulos:
     JM.prof.modo = "parada" | "ouvir" | "pensar" | "falar" | "quadro"
     JM.prof.boca = 0..1        (abertura da boca; quem controla é o mod_06_ia.js)
     JM.prof.mesas = { xadrez, dama, sinuca }  (true = vai deslizando até a mesa; volta ao quadro para escrever)
     JM.prof.varinha = [x,y,z]  (ponto que a varinha aponta fora do modo "quadro": a peça que ela move)
     JM.prof.olhar = [x,y,z]    (ponto que ela observa quando está parada; null = olha para o aluno)
     JM.prof.bruxa = true       (vira a bruxa do Desafio: vestido preto, chapéu e foice; JM.prof.luta = { est, k, bate, hi } dá o gesto e JM.prof.mira quem ela olha)
     JM.prof.apontar = [x,y,z]  (ponto do quadro para onde a varinha aponta no modo "quadro")
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, T } = JM;
    const { sin, cos, PI, min, max, abs, sqrt, add, sub, mul, dot, cross, len, norm, mix3, clamp, qAxis, qMul, qInv, qRot, qLerp, qFromTo, trs, mm, lin, X, Y, Z, Q0 } = M;
    const LAR = [-1.4, 0, 2.62], MESAS = { xadrez: [JM.MESA_XADREZ[0], 0, JM.MESA_XADREZ[1] - .76], dama: [JM.MESA_DAMA[0], 0, JM.MESA_DAMA[1] - .9], sinuca: [3.6, 0, -.72] }, CASA = JM.PROF_LUGAR = [...LAR];   /* CASA = onde ela está agora */
    const COR = { pele: 0xc58e6a, labio: 0xa5484a, cabelo: 0x5a2f1c, sobr: 0x3a1d12, manto: 0x4a2352, manto2: 0x6d3a68, capa: 0x37502f, ouro: 0xc9a24a, folha: 0x4f8a3c, flor: 0xe9b7c4, madeira: 0x6a4426 },
        BRUXA = { labio: 0x7a1030, cabelo: 0x2a1418, sobr: 0x1a0c0e, manto: 0x16131c, manto2: 0x3a1244, capa: 0x120f18, ouro: 0x9aa0ac, folha: 0x6a2a8a, madeira: 0x2a1c1a };   /* no Desafio (mod_36) */
    const suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, gau = (x, s) => Math.exp(-x * x / (2 * s * s));
    const mistura = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: SUPERFÍCIE CURVA COM COR POR PONTO     */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* f(u,v) -> ponto; u dá a volta (0..1), v sobe (0..1); cor(u,v,p) -> [r,g,b] linear (opcional) */
    function sup(b, nu, nv, f, cor) {
        const P = [], e = 1e-3, base = b.n, c0 = b.c;
        for (let j = 0; j <= nv; j++) {
            const v = j / nv; let ce = [0, 0, 0]; for (let k = 0; k < 8; k++) ce = add(ce, mul(f(k / 8, clamp(v, .001, .999)), 1 / 8));
            for (let i = 0; i <= nu; i++) {
                const u = i / nu, p = f(u, v), va = clamp(v, 2 * e, 1 - 2 * e), q = f(u, va);
                let n = norm(cross(sub(f(u + e, va), f(u - e, va)), sub(f(u, va + e), f(u, va - e)))); if (dot(n, sub(q, ce)) < 0) n = mul(n, -1);
                if (cor) b.c = cor(u, v, p); b.vx(p, n); P.push([p, n]);
            }
        }
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
            const a = j * (nu + 1) + i, q = [a, a + 1, a + nu + 2, a + nu + 1];
            const c = cross(sub(P[q[1]][0], P[q[3]][0]), sub(P[q[2]][0], P[q[0]][0])), s = dot(c, add(P[q[0]][1], P[q[2]][1])) >= 0;
            if (s) { b.tri(base + q[0], base + q[1], base + q[2]); b.tri(base + q[0], base + q[2], base + q[3]); } else { b.tri(base + q[0], base + q[2], base + q[1]); b.tri(base + q[0], base + q[3], base + q[2]); }
        }
        b.c = c0; return b;
    }
    const esf = (u, v) => { const a = u * 2 * PI, h = (v - .5) * PI; return [sin(a) * cos(h), sin(h), cos(a) * cos(h)]; };   /* u=0 olha para +Z */
    const elip = (b, c, r, nu = 16, nv = 10, cor) => sup(b, nu, nv, (u, v) => { const d = esf(u, v); return [c[0] + d[0] * r[0], c[1] + d[1] * r[1], c[2] + d[2] * r[2]]; }, cor);
    /* perfil suave por chaves [y, ...valores] */
    const perfil = (K, y) => { let i = 0; while (i < K.length - 2 && y > K[i + 1][0]) i++; const a = K[i], c = K[i + 1], t = suave(a[0], c[0], y); return a.slice(1).map((x, k) => x + (c[k + 1] - x) * t); };
    const folha = (b, s, cor) => b.mat(cor, .7, 0, 0, .03).ext([[0, 0], [.2 * s, .22 * s], [.23 * s, .5 * s], [0, s], [-.23 * s, .5 * s], [-.2 * s, .22 * s]], .003);

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: CORPO (vestido, capa, trança)          */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const angFrente = u => { let a = u; if (a > .5) a -= 1; return a * 2 * PI; };
    function corpo(b) {
        const cM = lin(COR.manto), cF = lin(COR.manto2), cO = lin(COR.ouro);
        const K = [[0, .35, .33], [.25, .285, .27], [.6, .215, .2], [.9, .17, .15], [1.04, .13, .105], [1.13, .135, .11], [1.24, .158, .125], [1.33, .16, .1], [1.4, .1, .072], [1.45, .056, .054]];
        b.mat(COR.manto, 1, 0, T.veludo);
        sup(b, 120, 60, (u, v) => {
            const y = v * 1.45, a = u * 2 * PI, [rx, rz] = perfil(K, y), d = suave(1, .1, y), g = 1 + d * (.085 * cos(a * 13 + sin(y * 3) * .6) + .03 * cos(a * 5 + 1));
            return [sin(a) * rx * g, y, cos(a) * rz * g + .012 * suave(1.1, 1.25, y) * suave(1.36, 1.25, y) * cos(a)];
        }, (u, v) => { const y = v * 1.45, a = abs(angFrente(u)); if (y < .045 || (y > .06 && y < .072)) return cO; const g = 2 * PI / 120; if (y < 1.03) { if (abs(a - 7 * g) < g * .4) return cO; if (a < 7 * g) return cF; } if (y > 1.03 && y < 1.075) return cO; return cM; });
        /* capa curta de folhas nos ombros */
        const kC = [[1.13, .225, .16], [1.24, .222, .15], [1.33, .19, .125], [1.39, .125, .09], [1.435, .07, .066]], cC = lin(COR.capa);
        b.mat(COR.capa, 1, 0, T.veludo);
        sup(b, 120, 24, (u, v) => { const a = u * 2 * PI, rec = .035 * abs(sin(a * 6)) + .05 * gau(angFrente(u), .5), y0 = 1.13 + rec, y = y0 + v * (1.435 - y0), [rx, rz] = perfil(kC, y), g = 1 + .035 * cos(a * 12) * (1 - v); return [sin(a) * rx * g, y, cos(a) * rz * g]; },
            (u, v) => v < .06 ? cO : mistura(cC, mul(cC, 1.7), .5 + .5 * cos(u * 2 * PI * 12)));
        /* broche de folha */
        b.at([0, 1.375, .108], qAxis(X, -.45), b => { elip(b.mat(COR.ouro, .3, .8), [0, 0, 0], [.018, .018, .007], 14, 8); for (const s of [-1, 0, 1]) b.at([0, -.008, .004], qAxis(Z, PI + s * .7), b => folha(b, .045, COR.folha)); });
        /* pescoço */
        b.mat(COR.pele, .6, 0, 0, .02).cyl([0, 1.4, 0], [0, 1.53, .008], .047, .042, 24, 0);
        /* trança caindo sobre o ombro direito dela */
        const cb = lin(COR.cabelo), cb2 = mul(cb, 1.9), cam = t => { const a = [[-.05, 1.55, -.07], [-.115, 1.44, -.03], [-.125, 1.38, .09], [-.1, 1.22, .15], [-.095, 1.0, .165]], k = min(3.999, t * 4), i = k | 0; return mix3(a[i], a[i + 1], k - i); };
        b.mat(COR.cabelo, .55); const N = 15;
        for (let i = 0; i < N; i++) { const t = i / (N - 1), p = cam(t), d = norm(sub(cam(min(1, t + .03)), cam(max(0, t - .03)))), r = .03 * (1 - .45 * t); b.at(p, qMul(qFromTo([0, -1, 0], d), qAxis(Z, i % 2 ? .5 : -.5)), b => elip(b, [i % 2 ? .008 : -.008, 0, 0], [r, .032, r * .85], 12, 8, (u, v) => mistura(cb, cb2, .5 + .5 * sin(u * 40 + v * 6)))); }
        b.mat(COR.ouro, .35, .8).cyl(add(cam(1), [0, -.01, 0]), add(cam(1), [0, -.035, 0]), .019, .019, 12); elip(b.mat(COR.cabelo, .6), add(cam(1), [0, -.065, 0]), [.013, .035, .013], 10, 6);
        /* sapatos */
        for (const s of [-1, 1]) elip(b.mat(0x2a1a14, .5), [s * .09, .026, .275], [.042, .026, .075], 12, 6);
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: CABEÇA (rosto, cabelo, coroa de folhas) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* origem = topo do pescoço; centro do crânio em C */
    const C = [0, .108, .012], OLHO = [.0305, .012, 0], ESC = 1.06;
    const rosto = (u, v) => {
        const w = u - .13 * sin(2 * PI * u) / 1, d = esf(w, v); let [x, y, z] = [d[0] * .074, d[1] * .11, d[2] * .09];
        const fr = suave(-.01, .05, z), q = clamp(-y / .11, 0, 1);
        x *= 1 - .36 * q * q * (.4 + .6 * suave(-.05, .05, z)); z *= 1 - .1 * q * q; z += fr * .008 * gau(y + .098, .02) * gau(x, .02);        /* queixo */
        z += fr * (.0185 * gau(x, .0062 + .004 * suave(.02, -.03, y)) * gau(y + .021, .0125) + .009 * gau(x, .0065) * suave(-.03, -.012, y) * suave(.035, .005, y));  /* nariz */
        z += fr * .005 * (gau(x - .013, .006) + gau(x + .013, .006)) * gau(y + .027, .006);                                                   /* asas do nariz */
        z -= fr * .0105 * (gau(x - OLHO[0], .0125) + gau(x + OLHO[0], .0125)) * gau(y - OLHO[1], .011);                                       /* órbitas */
        z += fr * .0035 * gau(abs(x) - .03, .018) * gau(y - .034, .007);                                                                       /* sobrancelha */
        z += fr * .005 * gau(abs(x) - .036, .013) * gau(y + .025, .017);                                                                       /* maçãs do rosto */
        z += fr * .004 * gau(x, .02) * gau(y + .057, .012);                                                                                    /* base da boca */
        return [x, y, z];
    };
    function cabeca(b, bruxa) {
        const cP = lin(COR.pele), cB = lin(0xc9705c);
        b.mat(COR.pele, .62, 0, 0, .025);
        b.at(C, Q0, b => {
            sup(b, 144, 110, rosto, (u, v, p) => {
                const [x, y, z] = p; if (z < 0) return cP; const ax = abs(x);
                let c = mistura(cP, cB, .38 * gau(ax - .038, .013) * gau(y + .024, .013) + .15 * gau(x, .008) * gau(y + .022, .008));
                return mistura(c, mul(cP, .55), .55 * (gau(ax - OLHO[0], .013) * gau(y - OLHO[1], .0085)));
            });
            for (const s of [-1, 1]) { elip(b.mat(COR.pele, .62, 0, 0, .02), [s * .073, -.002, -.004], [.009, .024, .015], 12, 8); elip(b.mat(COR.ouro, .3, .8), [s * .078, -.034, 0], [.004, .009, .004], 8, 6); }
            /* sobrancelhas: assentadas sobre a pele */
            const zPele = (x, y) => { let u = .1, v = .6; for (let k = 0; k < 40; k++) { const p = rosto(u, v), e = 1e-3, pu = rosto(u + e, v), pv = rosto(u, v + e), a = (pu[0] - p[0]) / e, d = (pv[1] - p[1]) / e; u += clamp((x - p[0]) / (a || 1), -.02, .02); v += clamp((y - p[1]) / (d || 1), -.02, .02); } return rosto(u, v)[2]; };
            for (const s of [-1, 1]) b.mat(COR.sobr, .7).tube([0, .15, .35, .6, .8, 1].map(k => { const x = .013 + .036 * k, y = .036 + .0075 * sin(k * 2.3) - .0035 * k; return [s * x, y, zPele(x, y) - .0002]; }), [.0009, .0021, .0024, .002, .0014, .0005], 8);
            /* lábio de cima */
            b.mat(COR.labio, .4, 0, 0, .02).tube([-1, -.7, -.35, -.12, 0, .12, .35, .7, 1].map(k => [k * .0205, -.0535 + .0034 * k * k * k * k + (abs(k) < .2 && k !== 0 ? .0012 : 0), .0925 - .0125 * k * k]), [.0008, .0021, .0031, .0034, .003, .0034, .0031, .0021, .0008], 10);
            /* cabelo: casca que mergulha para dentro na região do rosto */
            const cb = lin(COR.cabelo), cl = mul(cb, 2.1);
            b.mat(COR.cabelo, .5);
            sup(b, 128, 60, (u, v) => {
                const d = esf(u, v), linha = .052 - .055 * suave(.35, .95, abs(d[0])) + .012 * gau(d[0], .12), y = d[1] * .118, face = suave(-.02, .22, d[2]) * suave(linha + .012, linha - .006, y), nuca = suave(-.3, -.62, d[1]);
                const vol = 1 + .018 * sin(u * 2 * PI * 26 + d[1] * 5) * (1 - face), k = vol * (1 - .26 * face) * (1 - .12 * nuca);
                return [d[0] * .0835 * k, d[1] * .121 * k + .003, d[2] * .101 * k - .004];
            }, (u, v) => mistura(cb, cl, .5 + .5 * sin(u * 2 * PI * 26 + v * 9)));
            /* mechas soltas ao lado do rosto */
            for (const s of [-1, 1]) b.mat(COR.cabelo, .5).tube([[s * .062, .062, .052], [s * .078, .02, .046], [s * .078, -.03, .04], [s * .07, -.065, .044], [s * .061, -.085, .054]], [.004, .0062, .0055, .0038, .0008], 8);
            if (bruxa) return chapeu(b);
            /* coroa de folhas e flores */
            b.mat(0x5a4326, .8, 0, 0); const cor = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * 2 * PI; cor.push([sin(a) * .083, .07 - .016 * cos(a) + .002 * sin(a * 9), cos(a) * .096 - .006]); } b.tube(cor, .0035, 6);
            for (let i = 0; i < 22; i++) { const a = i / 22 * 2 * PI, p = [sin(a) * .084, .072 - .016 * cos(a), cos(a) * .098 - .006]; b.at(p, qMul(qMul(qAxis(Y, a), qAxis(X, -.25 + .3 * sin(i * 5))), qAxis(Z, i % 2 ? .85 : -.85)), b => folha(b, .034 + .008 * sin(i * 3), [0x4f8a3c, 0x6aa84a, 0x3d7032][i % 3])); }
            for (const a of [-.95, -.5, .08, .6, 1.05]) { const p = [sin(a) * .088, .076 - .016 * cos(a), cos(a) * .102 - .006]; b.at(p, qAxis(Y, a), b => { b.mat(COR.flor, .7, 0, 0, .06); for (let k = 0; k < 5; k++) { const g = k * 2 * PI / 5; elip(b, [cos(g) * .0075, sin(g) * .0075, 0], [.0062, .0062, .0025], 8, 5); } elip(b.mat(0xf2c640, .6, 0, 0, .1), [0, 0, .002], [.004, .004, .003], 8, 5); }); }
        });
    }
    /* chapéu de bruxa: aba larga e ponta caída para trás */
    function chapeu(b) {
        b.at([0, .072, -.006], qAxis(X, -.12), b => {
            b.mat(0x15121a, 1, 0, T.veludo).lathe([0, 0, 0], Y, [[-.003, .195], [0, .212], [.006, .205], [.012, .108], [.05, .092], [.1, .074]], 40); b.tube([[0, .095, 0], [0, .15, -.006], [.004, .2, -.022], [.014, .24, -.05], [.03, .262, -.088], [.044, .256, -.12]], [.075, .058, .042, .028, .015, .003], 20);
            b.mat(0x4a1458, .8, 0, T.veludo).lathe([0, .013, 0], Y, [[0, .1095], [.03, .1005]], 40); b.mat(COR.ouro, .3, .85); for (const s of [-1, 1]) { b.box(s * .021, .029, .106, .006, .034, .008, .002).box(0, .029 + s * .0165, .106, .046, .006, .008, .002); }
        });
    }
    /* foice: cabo em Y com a mão na origem; a lâmina sai para +X, lá em cima */
    function foice(b) {
        b.mat(0x2a1c1a, .6, 0, T.madeira).tube([[0, -.8, 0], [.012, -.4, 0], [0, 0, 0], [-.012, .5, 0], [0, 1.02, 0]], [.015, .017, .018, .017, .02], 10); b.mat(0x6a7080, .3, .9); for (const y of [-.78, .86, 1]) b.cyl([0, y, 0], [0, y + .035, 0], .024, .024, 14);
        const fora = [], den = [], fio = []; for (let i = 0; i <= 14; i++) { const t = i / 14, a = (100 - 88 * t) * PI / 180, w = .15 * (1 - t) ** .75, c = cos(a), s = sin(a); fora.push([.1 + .7 * c, .36 + .7 * s]); den.push([.1 + (.7 - w) * c, .36 + (.7 - w) * s]); fio.push([.1 + (.704 - w) * c, .36 + (.704 - w) * s, 0]); }
        b.mat(0x8c93a2, .22, .95, T.ferro).ext([...fora, ...den.reverse().slice(1)], .014); b.mat(0xb040ff, .4, 0, 0, 1.1).tube(fio.slice(0, 14), .0045, 6);
    }
    /* olho: íris e pupila pintadas; frente = +Z */
    const olho = (b, i1 = 0x7fae4a, i2 = 0x2f5a2a) => sup(b.mat(0xffffff, .12, 0, 0, .05), 24, 28, (u, v) => { const a = u * 2 * PI, h = v * PI; return [sin(h) * cos(a) * .0142, sin(h) * sin(a) * .0142, cos(h) * .0142]; }, (u, v) => { const h = v * PI; return h < .19 ? [.004, .004, .004] : h < .46 ? mistura(lin(i1), lin(i2), suave(.25, .46, h)) : h < .52 ? lin(0x23361f) : lin(0xe6ded2); });
    /* pálpebra: casca de meia esfera; gira no eixo X */
    const palpebra = b => sup(b.mat(COR.pele, .6, 0, 0, .02), 20, 12, (u, v) => { const a = (u - .5) * PI, h = v * PI / 2; return [sin(a) * .0154, cos(a) * sin(h) * .0154, cos(a) * cos(h) * .0154]; }, (u, v) => v < .1 ? lin(0x1d0f0a) : lin(0xb47c5e));

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: BRAÇOS, MÃOS E VARINHA                 */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const LB = .26, LA = .25;   /* braço e antebraço; todos descem em -Y a partir da junta */
    const braco = b => { const c = lin(COR.manto); elip(b.mat(COR.manto, 1, 0, T.veludo), [0, 0, 0], [.056, .056, .056], 16, 10); sup(b, 24, 10, (u, v) => { const a = u * 2 * PI, r = .054 - .008 * v; return [sin(a) * r, -v * LB, cos(a) * r]; }, () => c); };
    const antebraco = b => {
        const c = lin(COR.manto), o = lin(COR.ouro); elip(b.mat(COR.manto, 1, 0, T.veludo), [0, 0, 0], [.047, .047, .047], 16, 10);
        const manga = (k) => (u, v) => { const a = u * 2 * PI, r = (.046 + .046 * v * v) * k * (1 + .06 * v * cos(a * 7)); return [sin(a) * r, -v * .19, cos(a) * r - .02 * v * v]; };
        sup(b, 42, 16, manga(1), (u, v) => v > .92 ? o : c);
        /* forro (visto por dentro) */
        const f = manga(.97), base = b.n, nu = 24; b.mat(COR.manto2, 1, 0, T.veludo); for (let j = 0; j <= 4; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, .3 + .7 * j / 4); b.vx(p, norm([-p[0], 0, -p[2]])); }
        for (let j = 0; j < 4; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, d = a + nu + 1; b.tri(a, a + 1, d + 1); b.tri(a, d + 1, d); }
        b.mat(COR.pele, .6, 0, 0, .02).cyl([0, -.08, 0], [0, -LA, 0], .03, .021, 16, 0);
    };
    /* mão: punho na origem, dedos para -Y, palma para +Z */
    function mao(b, s, varinha, vazia) {
        b.mat(COR.pele, .6, 0, 0, .02); elip(b, [0, 0, 0], [.022, .022, .018], 12, 8); elip(b, [0, -.045, 0], [.034, .046, .0145], 18, 12);
        const f = varinha ? 1 : .32;
        [[-.024, .062, .0078], [-.008, .07, .0083], [.0085, .066, .008], [.024, .052, .007]].forEach(([x, L, r]) => { const p = [[x * s, -.075, 0]]; let a = f * .35, q = p[0]; for (let k = 0; k < 4; k++) { q = add(q, mul([0, -cos(a), sin(a)], L / 4)); p.push(q); a += f * (varinha ? .72 : .75); } b.tube(p, [r, r, r * .95, r * .9, r * .6], 8); });
        b.tube(varinha ? [[-.026 * s, -.03, .004], [-.036 * s, -.052, .018], [-.02 * s, -.072, .034], [-.004 * s, -.08, .036]] : [[-.026 * s, -.025, .003], [-.042 * s, -.05, .012], [-.043 * s, -.078, .02]], varinha ? [.011, .0095, .009, .006] : [.011, .0095, .006], 8);
        if (varinha && !vazia) { /* varinha de galho, presa entre os dedos, apontando para onde a mão aponta */
            b.at([0, -.078, .024], qAxis(X, .12), b => { b.mat(COR.madeira, .6, 0, T.madeira).tube([[0, .075, 0], [0, .02, 0], [.003, -.08, .002], [-.002, -.18, 0], [0, -.27, .001]], [.0085, .0078, .006, .0045, .0028], 10); for (const y of [.055, .04]) b.mat(COR.ouro, .35, .8).cyl([0, y, 0], [0, y - .005, 0], .0095, .0095, 12); });
        }
    }
    const PONTA = add([0, -.078, .024], qRot(qAxis(X, .12), [0, -.275, .001]));   /* ponta da varinha, na mão */

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: ANIMAÇÃO                              */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const prof = JM.prof = { modo: "parada", mesas: {}, ausente: false, rumo: 0, chega: 1, alto: 0, bruxa: false, luta: null, mira: null, boca: 0, apontar: null, nome: "Professora Flora", ponta: [0, 0, 0] };
    const OMB = { d: [-.145, 1.325, 0], e: [.145, 1.325, 0] };   /* d = mão direita dela (-X); e = esquerda, com a varinha */
    let I = null, yaw = .3, hy = 0, hx = 0, hz = 0, piscar = 2, pis = 0, lugar = 0, mesa = "xadrez", boca = 0, ex = 0, ey = 0;
    const alvo = { d: [-.05, 1.0, .22], e: [.07, .99, .23] };
    const ruido = (t, s) => sin(t * 1.3 + s) * .5 + sin(t * 2.17 + s * 2.3) * .3 + sin(t * .71 + s * 4.1) * .2;
    function ik(S, A, lado) {
        let d = sub(A, S), L = clamp(len(d), .1, LB + LA - .004); const dir = norm(d), a = (LB * LB - LA * LA + L * L) / (2 * L), h = sqrt(max(0, LB * LB - a * a));
        const polo = norm([lado * .75, -.75, -.45]), p = norm(sub(polo, mul(dir, dot(polo, dir)))), E = add(S, add(mul(dir, a), mul(p, h))); return { E, H: add(S, mul(dir, L)) };
    }
    /* gira -Y para "dir" mantendo a palma voltada para "palma" */
    const orienta = (dir, palma) => { const y = mul(dir, -1), z = norm(sub(palma, mul(y, dot(palma, y)))), x = cross(y, z); const m = [x, y, z], t = m[0][0] + m[1][1] + m[2][2]; let q; if (t > 0) { const s = sqrt(t + 1) * 2; q = [(m[1][2] - m[2][1]) / s, (m[2][0] - m[0][2]) / s, (m[0][1] - m[1][0]) / s, s / 4]; } else if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) { const s = sqrt(1 + m[0][0] - m[1][1] - m[2][2]) * 2; q = [s / 4, (m[1][0] + m[0][1]) / s, (m[2][0] + m[0][2]) / s, (m[1][2] - m[2][1]) / s]; } else if (m[1][1] > m[2][2]) { const s = sqrt(1 + m[1][1] - m[0][0] - m[2][2]) * 2; q = [(m[1][0] + m[0][1]) / s, s / 4, (m[2][1] + m[1][2]) / s, (m[2][0] - m[0][2]) / s]; } else { const s = sqrt(1 + m[2][2] - m[0][0] - m[1][1]) * 2; q = [(m[2][0] + m[0][2]) / s, (m[2][1] + m[1][2]) / s, s / 4, (m[0][1] - m[1][0]) / s]; } return M.qNorm(q); };

    /* ao trocar de sala ela some e aparece na outra, crescendo com faíscas. rumo = para onde ela olha (0 = +z); ausente = não há lugar para ela */
    let todos = null, brilhos = [], some = false;
    function aparecer(dt) {
        if (!todos) todos = Object.values(I).flat().filter(x => x && x.mesh && x !== I.foice); prof.chega = min(1, prof.chega + dt / .7); const fora = prof.ausente || prof.chega < .12; if (fora !== some) { some = fora; for (const x of todos) x.oculto = fora; }
        const k = prof.chega; for (const [i, b] of brilhos.entries()) { b.oculto = fora || k >= 1; if (b.oculto) continue; const a = i * 2.4 + k * 5, r = .55 * (1 - k * .5), s = .016 * sin(k * PI); b.M = trs([CASA[0] + cos(a) * r, .1 + 1.75 * ((i / brilhos.length + k) % 1), CASA[2] + sin(a) * r], Q0, [s, s, s]); }
        const s = suave(.1, .8, k); return max(.02, s);
    }
    /* ---- a bruxa ---- */
    let vestida = false; const roupas = { n: null, b: null };
    /* as malhas da bruxa já estão prontas: trocar de roupa é só trocar as malhas */
    function trocarRoupa(v) { vestida = v; const R = roupas[v ? "b" : "n"]; for (const [it, m] of R) it.mesh = m; hy = hx = 0; }
    /* foice: S = lugar da mão no corpo dela, D = para onde vai o cabo, L = para onde aponta a lâmina. est: anda, conjura, chama, golpe, pisca */
    let fS = [.3, 1.08, .24], fD = [0, 1, 0], fL = [1, 0, 0];
    function gestoBruxa(t) {
        const l = prof.luta || { est: "anda", k: 0, bate: .6 }, k = l.k; let S, D, L, td, pd = [.4, .9, .2], duas = false;
        if (l.est === "golpe") { const a0 = suave(0, .5, k), a1 = suave(.5, l.bate + .1, k), a = 2 * a0 - 3.7 * a1, vo = suave(.85, 1, k); duas = true; S = [.06 * sin(a), 1.12 + .12 * a0 - .16 * a1, .27]; D = norm([sin(a), .55 * a0 * (1 - a1) + .02, cos(a)]); L = [-cos(a), 0, sin(a)]; if (vo) { S = mix3(S, [.3, 1.08, .24], vo); D = norm(mix3(D, [0, 1, 0], vo)); } }
        else if (l.est === "chama") { const u = suave(0, .5, k); S = [.24, 1.08 + .4 * u, .24]; D = norm([.1, 1, .12 * u]); L = [1, 0, .2]; td = [-.3, 1.3 + .22 * u + .02 * sin(t * 9), .24]; pd = [.2, .9, .5]; }
        else if (l.est === "conjura") { const u = suave(0, .4, k); S = [.3, 1.1 + .12 * u, .2]; D = norm([.35 * u, 1, -.25 * u]); L = [1, 0, 0]; td = [-.06, 1.3, .22 + .26 * u]; pd = [0, .1, 1]; }
        else { S = [.3, 1.08 + .015 * sin(t * 1.7), .24]; D = norm([.1 + .03 * sin(t), 1, .04]); L = [1, 0, .25]; td = [-.2 + .03 * ruido(t, 2), 1.02 + .03 * ruido(t * 1.2, 3), .22]; }
        fS = S; fD = D; fL = L; if (duas) td = add(S, mul(D, -.2)); return { te: S, td, pe: [-.3, .1, .9], pd };
    }
    function animar(dt, t) {
        if (!I) return; const tam = aparecer(dt);
        const k = v => 1 - Math.exp(-dt * v), bx = prof.bruxa, aluno = bx && prof.mira || (JM.emVR && JM.cabeca ? JM.cabeca.p : JM.cam.p); if (bx !== vestida) trocarRoupa(bx);
        /* caminho entre o quadro e a mesa de xadrez: sai e chega devagar */
        const pede = prof.mesas.xadrez ? "xadrez" : prof.mesas.dama ? "dama" : prof.mesas.sinuca ? "sinuca" : ""; if (pede && lugar <= 0) mesa = pede;   /* só troca de mesa depois de passar pelo quadro */
        const MESA = MESAS[mesa], quer = pede === mesa && prof.modo !== "quadro" ? 1 : 0, passo = dt / (mesa === "xadrez" ? 2.6 : 4.2); lugar += clamp(quer - lugar, -passo, passo); if (bx) lugar = 0; const onde = suave(0, 1, lugar); const L0 = prof.lar || LAR; for (const i of [0, 2]) CASA[i] = L0[i] + (MESA[i] - L0[i]) * onde; if (mesa === "dama") CASA[2] -= .9 * sin(PI * onde);   /* desvia da mesa de xadrez */
        CASA[1] = bx ? prof.alto : 0;
        const m = bx ? "parada" : prof.modo === "quadro" && onde > .15 ? "falar" : prof.modo, ap = bx ? null : m === "quadro" ? prof.apontar : prof.varinha;
        /* corpo vira devagar para o aluno; no modo quadro, um pouco para o quadro */
        const v = sub(aluno, CASA); const base = (prof.rumo || 0) * (1 - onde), rel = Math.atan2(v[0], v[2]) - base; let ay = clamp(Math.atan2(sin(rel), cos(rel)), -.7, 1.9); if (m === "quadro") ay = min(1.75, ay + .55); ay += base;
        if (bx) yaw = prof.rumo; else { yaw -= 2 * PI * Math.round((yaw - ay) / (2 * PI)); yaw += (ay - yaw) * k(2.2); }
        const resp = sin(t * 1.5), bal = sin(t * .55) * .012, Qc = qMul(qAxis(Y, yaw), qAxis(Z, bal)), Mc = trs(CASA, Qc, [tam, tam * (1 + .0025 * resp), tam]);
        I.corpo.M = Mc; const mundo = (p, q, s) => mm(Mc, trs(p, q, s));
        /* cabeça */
        const pc = [0, 1.505 + .001 * resp, .004], olhoM = add(CASA, qRot(Qc, add(pc, [0, .12, .08])));
        let foco = m === "quadro" ? (ap && sin(t * .8) > -.2 ? ap : aluno) : ap || (m === "parada" && prof.olhar) || aluno; if (m === "pensar") foco = add(aluno, [.9, 1.0, 0]);
        const dl = norm(qRot(qInv(Qc), sub(foco, olhoM))), ty = clamp(Math.atan2(dl[0], dl[2]), -1.05, 1.05), tx = clamp(-Math.asin(clamp(dl[1], -1, 1)), -.45, .5);
        const fala = m === "falar" || m === "quadro";
        hy += (ty * .9 + (fala ? .05 * ruido(t, 1) : .02 * ruido(t * .5, 1)) - hy) * k(5); hx += (tx * .85 + (fala ? .06 * ruido(t * 1.6, 5) : 0) - hx) * k(5); hz += ((m === "ouvir" ? .13 : m === "pensar" ? -.1 : .02 * ruido(t * .4, 9)) - hz) * k(4);
        const Qh = qMul(qMul(qAxis(Y, hy), qAxis(X, hx)), qAxis(Z, hz)), Mh = mundo(pc, Qh, [ESC, ESC, ESC]); I.cabeca.M = Mh; const naCab = (p, q, s) => mm(Mh, trs(add(C, p), q, s));
        I.foice.oculto = !bx || I.corpo.oculto; if (bx) { const q = orienta(mul(fD, -1), cross(fL, fD)); I.foice.M = mundo(alvo.e, q); const hi = prof.luta ? prof.luta.hi : 0; for (const x of todos) x.hi = hi; } else if (I.corpo.hi) for (const x of todos) x.hi = 0;
        /* olhos e pálpebras */
        const de = qRot(qInv(Qh), dl); ex += (clamp(Math.atan2(de[0], de[2]), -.4, .4) - ex) * k(18); ey += (clamp(-Math.asin(clamp(de[1], -1, 1)), -.3, .3) - ey) * k(18);
        piscar -= dt; if (piscar < 0) { pis = 1; piscar = 2 + Math.random() * 3.5; } pis = max(0, pis - dt * 5.5); const fecha = sin(min(1, pis) * PI);
        [-1, 1].forEach((s, i) => { const p = [s * OLHO[0], OLHO[1], .0645]; I.olhos[i].M = naCab(p, qMul(qAxis(Y, ex), qAxis(X, ey))); I.palp[i].M = naCab(p, qAxis(X, -.42 + ey * .6 + fecha * 1.15)); I.palpB[i].M = naCab(p, qMul(qAxis(Z, PI), qAxis(X, -.62 + ey * -.4 + fecha * .35))); });
        /* boca */
        boca += (clamp(prof.boca, 0, 1) - boca) * k(26); const ab = boca * .0135, larg = 1 - .18 * boca;
        I.labio.M = naCab([0, -ab, -.0012 * boca], Q0, [larg, 1, 1]); I.interior.M = naCab([0, -.0555 - ab / 2, .0835], Q0, [larg, max(.05, ab / .0135), 1]);
        /* braços */
        let td, te, pd = [0, .2, 1], pe = [0, -.2, 1];
        if (m === "pensar") { td = [-.045, 1.36, .19]; te = [-.03, 1.06, .2]; pd = [.3, .4, -1]; pe = [0, 1, .3]; }
        else if (m === "ouvir") { td = [-.05, 1.06, .23]; te = [.07, 1.04, .24]; pd = [.6, .6, -.4]; pe = [-.6, .5, -.4]; }
        else if (m === "falar") { td = [-.24 + .07 * ruido(t * 1.4, 2), 1.13 + .09 * ruido(t * 1.7, 3), .27 + .05 * ruido(t, 4)]; te = [.22 + .06 * ruido(t * 1.1, 7), 1.06 + .07 * ruido(t * 1.3, 8), .26 + .04 * ruido(t, 6)]; pd = [.4, .9, .2]; pe = [-.3, .4, .9]; }
        else if (ap) { const S = OMB.e, d = norm(sub(qRot(qInv(Qc), sub(ap, CASA)), S)); te = add(S, mul(norm(add(d, [0, .06, .12])), .485)); pe = [0, -1, .2]; td = [-.12 + .05 * ruido(t, 2), 1.05 + .04 * ruido(t * 1.3, 3), .24]; pd = [.4, .9, .2]; }
        else if (bx) { const g = gestoBruxa(t); td = g.td; te = g.te; pd = g.pd; pe = g.pe; }
        else { td = [-.055, 1.0, .225]; te = [.075, .985, .235]; pd = [.8, .3, -.5]; pe = [-.8, .3, -.5]; }
        const kb = bx ? k(22) : k(4.5); alvo.d = mix3(alvo.d, td, kb); alvo.e = mix3(alvo.e, te, kb); I.pd = norm(mix3(I.pd, pd, k(4))); I.pe = norm(mix3(I.pe, pe, k(4)));
        for (const [c, lado, br, an, mo, pal] of [["d", -1, I.bd, I.ad, I.md, I.pd], ["e", 1, I.be, I.ae, I.me, I.pe]]) {
            const { E, H } = ik(OMB[c], alvo[c], lado), d1 = norm(sub(E, OMB[c])), d2 = norm(sub(H, E)), dm = c === "e" && ap ? norm(sub(qRot(qInv(Qc), sub(ap, CASA)), H)) : norm(add(d2, mul(c === "e" ? [-.25, -.1, .35] : [.15, m === "pensar" ? .5 : .05, 0], 1)));
            br.M = mundo(OMB[c], qFromTo([0, -1, 0], d1)); an.M = mundo(E, qFromTo([0, -1, 0], d2));
            const qa = orienta(dm, pal); mo.q = mo.q ? qLerp(mo.q, qa, k(9)) : qa; mo.M = mundo(H, mo.q);
            if (c === "e") { prof.ponta = M.mp(mo.M, PONTA); I.luz.M = trs(prof.ponta, Q0, mul([1, 1, 1], bx ? 1e-4 : (ap ? .011 : m === "pensar" ? .008 : .0045) * (1 + .25 * sin(t * 11)))); }
        }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: REGISTRO NO NÚCLEO                    */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    JM.registrar("professora", 40, async function () {
        const p = (f, n) => JM.adicionar(JM.mesh(f), null, { nome: n || "professora" }), mO = JM.mesh(olho), mP = JM.mesh(palpebra), mB = JM.mesh(braco), mA = JM.mesh(antebraco), a = m => JM.adicionar(m, null, { nome: "professora" });
        I = { corpo: p(corpo), cabeca: p(cabeca), olhos: [a(mO), a(mO)], palp: [a(mP), a(mP)], palpB: [a(mP), a(mP)], bd: a(mB), be: a(mB), ad: a(mA), ae: a(mA), md: p(b => mao(b, -1, false)), me: p(b => mao(b, 1, true)),
            labio: p(b => b.mat(COR.labio, .38, 0, 0, .02).tube([-1, -.7, -.35, 0, .35, .7, 1].map(k => [k * .0195, -.0578 + .0074 * k * k, .0918 - .0125 * k * k]), [.0008, .0026, .0039, .0043, .0039, .0026, .0008], 10)),
            interior: p(b => elip(b.mat(0x2a0808, .8), [0, 0, 0], [.0165, .0075, .006], 14, 8)),
            luz: p(b => elip(b.mat(0xffe28a, .5, 0, 0, 1.6), [0, 0, 0], [1, 1, 1], 10, 8)), pd: [0, 0, 1], pe: [0, 0, 1] };
        /* a mesma Flora com a roupa do Desafio: constrói tudo de novo com as cores BRUXA */
        const antes = Object.assign({}, COR); Object.assign(COR, BRUXA); const N = [], Bx = [], par = (its, f) => { const m = JM.mesh(f); for (const it of its) { N.push([it, it.mesh]); Bx.push([it, m]); } };
        par([I.corpo], corpo); par([I.cabeca], b => cabeca(b, true)); par(I.olhos, b => olho(b, 0xd070ff, 0x5a1a8a)); par([I.bd, I.be], braco); par([I.ad, I.ae], antebraco); par([I.me], b => mao(b, 1, true, true)); par([I.md], b => mao(b, -1, true, true)); par([I.labio], b => b.mat(COR.labio, .38, 0, 0, .02).tube([-1, -.7, -.35, 0, .35, .7, 1].map(k => [k * .0195, -.0578 + .0074 * k * k, .0918 - .0125 * k * k]), [.0008, .0026, .0039, .0043, .0039, .0026, .0008], 10)); Object.assign(COR, antes); roupas.n = N; roupas.b = Bx; I.foice = p(foice, "foice"); I.foice.oculto = true;
        const mL = JM.mesh(b => elip(b.mat(0xffd27a, .5, 0, 0, 1.8), [0, 0, 0], [1, 1, 1], 8, 6)); brilhos = Array.from({ length: 14 }, () => JM.adicionar(mL, null, { nome: "professora brilho", oculto: true }));
        JM.ganchos.push(animar); prof.pronta = true;
    });
})();
