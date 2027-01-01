/* =====================================================================
   salamagia — mod_32_sinuca.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Sinuca de lisas e listradas (quinze bolas e a branca) na mesa do salão: contra a Flora ou contra um amigo, no celular ou no VR.
   - No VR (vr, BLOCO 7): o cabo do taco fica sempre virado para quem joga: ande em volta da mesa e ele acompanha (seguirCorpo). Pinça ou gatilho segura o taco; o taco aponta da mão para a branca; puxar para trás dá a força; soltar bate.
   - Mirar: arrastar o dedo gira o taco; vista de cima: tocar no ponto. Força: puxar a barra da direita e soltar. Efeito: normal, puxar ou seguir.
   - BLOCO 1, física: bolas num plano, em passos fixos. Só usa + - * / e raiz, que dão o MESMO resultado em qualquer aparelho: por isso o amigo vê
     a mesma jogada recebendo só a tacada. s = velocidade do giro no ponto de contato (rolando sem deslizar, s = v); é daí que vem o efeito.
   - BLOCO 2, regras: quem encaçapa a primeira depois da saída fica com o grupo (1 a 7 lisas, 9 a 15 listradas); a 8 é a última. Falta = bola branca na
     mão do outro. A 8 antes da hora, ou com falta, perde.
   - Medidas da mesa: x = largura (±LX), z = comprimento (±LZ), origem no centro; BASE leva para o salão. A mesa em si é do mod_23.
   - Amigo (mod_21, mensagens t: "si"): "mira" { d, p } · "tiro" { d, v, e, p, n } · "res" { b, ev, n } · "nova" · "sai"
   Uso: JM.sinuca.usar()   .jogando   .sair()   .comRival(id, nome, lado)
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M } = JM, { PI, min, max, abs, sqrt, add, mul, mix3, clamp, qAxis, qMul, qRot, qInv, qNorm, qFromTo, trs, mm, X, Y, Z, Q0 } = M, gid = i => document.getElementById(i);

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: FÍSICA                                 */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const LX = .61, LZ = 1.11, R = .029, H = 1 / 600, DESLIZA = 1.2, ROLA = .32, VMAX = 6, SAIDA = -.62, PONTO = .5;   /* DESLIZA e ROLA: freio do pano, em m/s² */
    const CACAPAS = [[-.635, -1.135, .072], [.635, -1.135, .072], [-.665, 0, .062], [.665, 0, .062], [-.635, 1.135, .072], [.635, 1.135, .072]], BC = .085, BM = .064;   /* [x, z, raio]; BC, BM = metade das bocas de canto e do meio */
    const QUINAS = []; for (const a of [-1, 1]) for (const b of [-1, 1]) QUINAS.push([a * LX, b * (LZ - BC)], [a * (LX - BC), b * LZ], [a * LX, b * BM]);
    const parada = b => b.vx === 0 && b.vz === 0 && b.sx === 0 && b.sz === 0;
    /* pos = [[x, z] ou null, …]; t = { d: [dx, dz], v, e }: e de -1 (puxar) a 1 (seguir) */
    function nova(pos, t) { const b = pos.map(p => p ? { x: p[0], z: p[1], vx: 0, vz: 0, sx: 0, sz: 0, on: true } : { on: false }), c = b[0]; c.vx = t.d[0] * t.v; c.vz = t.d[1] * t.v; const g = t.e < 0 ? 1.6 : 1.2; c.sx = c.vx * t.e * g; c.sz = c.vz * t.e * g; return { b, t: 0, primeira: null, caiu: [], branca: false, acabou: false, sons: [] }; }
    function passo(S) {
        const B = S.b, n = B.length; S.t += H; let mexe = false;
        for (let i = 0; i < n; i++) {
            const o = B[i]; if (!o.on || parada(o)) continue; const ux = o.vx - o.sx, uz = o.vz - o.sz, u = sqrt(ux * ux + uz * uz);
            if (u > 3.5 * DESLIZA * H) { const k = DESLIZA * H / u; o.vx -= ux * k; o.vz -= uz * k; o.sx += 2.5 * ux * k; o.sz += 2.5 * uz * k; }
            else { let x = (5 * o.vx + 2 * o.sx) / 7, z = (5 * o.vz + 2 * o.sz) / 7; const v = sqrt(x * x + z * z), k = v > ROLA * H ? 1 - ROLA * H / v : 0; o.vx = o.sx = x * k; o.vz = o.sz = z * k; }
            o.x += o.vx * H; o.z += o.vz * H; if (!parada(o)) mexe = true;
        }
        for (let i = 0; i < n; i++) {
            const a = B[i]; if (!a.on) continue; const pa = parada(a);
            for (let j = i + 1; j < n; j++) {
                const b = B[j]; if (!b.on || pa && parada(b)) continue; const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz; if (d2 >= 4 * R * R || d2 === 0) continue; const d = sqrt(d2), nx = dx / d, nz = dz / d, ap = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz, f = (2 * R - d) / 2;
                a.x -= nx * f; a.z -= nz * f; b.x += nx * f; b.z += nz * f; if (ap <= 0) continue; const k = ap * .975; a.vx -= nx * k; a.vz -= nz * k; b.vx += nx * k; b.vz += nz * k; mexe = true; if (i === 0 && S.primeira === null) S.primeira = j; if (ap > .08) S.sons.push([0, ap]);
            }
            if (parada(a)) continue; let caiu = abs(a.x) > LX + .09 || abs(a.z) > LZ + .09; for (const [x, z, r] of CACAPAS) { const dx = a.x - x, dz = a.z - z; if (dx * dx + dz * dz < r * r) caiu = true; }
            if (caiu) { a.on = false; if (i) S.caiu.push(i); else S.branca = true; S.sons.push([2, 1]); continue; }
            const bate = (nx, nz, f) => { a.x += nx * f; a.z += nz * f; const v = a.vx * nx + a.vz * nz; if (v >= 0) return; a.vx -= nx * v * 1.74; a.vz -= nz * v * 1.74; const s = a.sx * nx + a.sz * nz; a.sx -= nx * s * 1.3; a.sz -= nz * s * 1.3; if (v < -.1) S.sons.push([1, -v]); };
            if (abs(a.z) < LZ - BC && abs(a.z) > BM) { if (a.x > LX - R) bate(-1, 0, a.x - LX + R); else if (a.x < R - LX) bate(1, 0, R - LX - a.x); } if (abs(a.x) < LX - BC) { if (a.z > LZ - R) bate(0, -1, a.z - LZ + R); else if (a.z < R - LZ) bate(0, 1, R - LZ - a.z); }
            for (const [x, z] of QUINAS) { const dx = a.x - x, dz = a.z - z, d2 = dx * dx + dz * dz; if (d2 < R * R && d2 > 0) { const d = sqrt(d2); bate(dx / d, dz / d, R - d); } }
        }
        if (!mexe || S.t > 25) S.acabou = true;
    }
    const posicoes = S => S.b.map(o => o.on ? [o.x, o.z] : null), evento = S => ({ primeira: S.primeira, caiu: S.caiu.slice(), branca: S.branca });

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: REGRAS                                 */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* J = { b: posições, vez: 0 ou 1, g: grupo de cada um ("l", "s" ou null), quebra, livre: 0, 1 = branca na mão, 2 = só na linha de saída, fim: quem venceu ou null, n: tacadas } */
    const tipo = n => n === 8 ? "p" : n < 8 ? "l" : "s", NOME = { l: "lisas", s: "listradas" }, ORDEM = [1, 9, 2, 10, 8, 3, 11, 4, 12, 13, 5, 14, 6, 7, 15];
    function mesaNova(vez) { const b = [[0, SAIDA]]; let n = 0; for (let r = 0; r < 5; r++) for (let i = 0; i <= r; i++) b[ORDEM[n++]] = [(i - r / 2) * .0584, PONTO + r * .0507]; return { b, vez: vez || 0, g: [null, null], quebra: true, livre: 2, fim: null, n: 0 }; }
    const restam = (J, g) => J.b.reduce((s, p, i) => s + (i && p && tipo(i) === g ? 1 : 0), 0), livreEm = (b, x, z, menos) => abs(x) <= LX - R && abs(z) <= LZ - R && !b.some((p, i) => i !== menos && p && (p[0] - x) ** 2 + (p[1] - z) ** 2 < (2 * R + .0005) ** 2);
    /* resultado de uma tacada: devolve a situação nova e o que aconteceu */
    function julgar(J, pos, ev) {
        const eu = J.vez, ele = 1 - eu, N = { b: pos.slice(), vez: eu, g: J.g.slice(), quebra: false, livre: 0, fim: null, n: J.n + 1 }, meu = J.g[eu], ultima = meu && !restam(J, meu); let falta = "";
        if (ev.branca) falta = "a branca caiu"; else if (ev.primeira === null) falta = "a branca não acertou nenhuma bola"; else if (!J.quebra) { const t = tipo(ev.primeira); if (ultima ? t !== "p" : meu ? t !== meu : t === "p") falta = ultima ? "era para acertar a 8 primeiro" : meu ? "a primeira bola tinha de ser das " + NOME[meu] : "a 8 não pode ser a primeira"; }
        const oito = ev.caiu.includes(8), outras = ev.caiu.filter(i => i !== 8); if (oito && !J.quebra) { N.fim = ultima && !falta ? eu : ele; return { N, falta, oito: true }; }
        if (oito) { let z = PONTO; while (!livreEm(N.b, 0, z, 8) && z < LZ - R) z += .005; N.b[8] = [0, z]; }
        let ganhou = ""; if (!meu && !J.quebra && !falta && outras.length) { ganhou = tipo(outras[0]); N.g[eu] = ganhou; N.g[ele] = ganhou === "l" ? "s" : "l"; }
        const segue = !falta && (J.quebra ? outras.length > 0 : outras.some(i => tipo(i) === N.g[eu])); if (!segue) N.vez = ele; if (falta) { N.livre = 1; if (!N.b[0]) { let z = SAIDA; while (!livreEm(N.b, 0, z, 0)) z += .01; N.b[0] = [0, z]; } } return { N, falta, ganhou, segue, caiu: ev.caiu };
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: A FLORA ESCOLHE A TACADA               */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const ERRO = { facil: .06, medio: .02, dificil: .004 }, sorteio = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5, norm2 = (x, z) => { const l = sqrt(x * x + z * z) || 1; return [x / l, z / l]; };
    const limpoEntre = (b, p, q, menos) => { const dx = q[0] - p[0], dz = q[1] - p[1], l2 = dx * dx + dz * dz; return !b.some((o, i) => { if (!o || menos.includes(i)) return false; const t = clamp(((o[0] - p[0]) * dx + (o[1] - p[1]) * dz) / l2, 0, 1), x = p[0] + dx * t - o[0], z = p[1] + dz * t - o[1]; return x * x + z * z < (2 * R) ** 2; }); };
    function alvosDe(J) { const g = J.g[J.vez], u = g && !restam(J, g); return J.b.map((p, i) => i && p && (u ? i === 8 : g ? tipo(i) === g : i !== 8) ? i : 0).filter(Boolean); }
    /* tacadas diretas: a bola fantasma encosta na bola-alvo do lado oposto à caçapa */
    function diretas(J, branca) {
        const l = []; for (const i of alvosDe(J)) for (const [cx, cz] of CACAPAS) { const p = J.b[i], c = [clamp(cx, -LX, LX), clamp(cz, -LZ, LZ)], u = norm2(c[0] - p[0], c[1] - p[1]), f = [p[0] - u[0] * 2 * R, p[1] - u[1] * 2 * R]; if (abs(f[0]) > LX - R || abs(f[1]) > LZ - R || !limpoEntre(J.b, p, c, [0, i])) continue; const b = branca || J.b[0], d = norm2(f[0] - b[0], f[1] - b[1]), corte = d[0] * u[0] + d[1] * u[1]; if (corte < .3 || !limpoEntre(J.b, b, f, [0, i])) continue; const s = sqrt((c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2), t = sqrt((f[0] - b[0]) ** 2 + (f[1] - b[1]) ** 2); l.push({ d, v: clamp(sqrt(2 * ROLA * (s + .35) + .6) / corte + t * .35 + .35, 1.2, 4.5), nota: corte * 2 - s - t * .6, f, u }); } return l.sort((a, b) => b.nota - a.nota);
    }
    async function escolher(J, nivel, vale) {
        if (J.quebra) return { d: norm2(sorteio() * .03, 1), v: 5.6, e: 0, p: J.b[0] }; let pos = J.b[0];
        if (J.livre === 1) { let m = null; for (const t of diretas(J, [0, SAIDA]).concat(alvosDe(J).flatMap(i => CACAPAS.map(([cx, cz]) => { const p = J.b[i], u = norm2(cx - p[0], cz - p[1]); return limpoEntre(J.b, p, [clamp(cx, -LX, LX), clamp(cz, -LZ, LZ)], [0, i]) ? { u, f: [p[0] - u[0] * 2 * R, p[1] - u[1] * 2 * R], nota: 2 - sqrt((cx - p[0]) ** 2 + (cz - p[1]) ** 2) } : null; })).filter(Boolean))) for (const k of [.32, .2, .5]) { const x = t.f[0] - t.u[0] * k, z = t.f[1] - t.u[1] * k; if (livreEm(J.b, x, z, 0) && (!m || t.nota > m.nota)) m = { nota: t.nota, p: [x, z] }; } if (m) pos = m.p; }
        const base = Object.assign({}, J, { b: J.b.slice() }); base.b[0] = pos; const testes = []; for (const t of diretas(base).slice(0, 7)) for (const [k, e] of [[1, 0], [1.25, .6]]) testes.push({ d: t.d, v: t.v * k, e });
        if (testes.length < 4) for (let i = 0; i < 36; i++) { const a = i * PI / 18; testes.push({ d: norm2(Math.sin(a), Math.cos(a)), v: 2.2, e: 0 }); }
        let m = null; for (const t of testes) { const S = nova(base.b, t); while (!S.acabou) passo(S); const r = julgar(base, posicoes(S), evento(S)), n = (r.N.fim === J.vez ? 1000 : r.N.fim !== null ? -1000 : 0) + (r.falta ? -200 : 0) + (r.segue ? 120 : 0) + Math.random() * 10 - t.v; if (!m || n > m.n) m = { n, t }; await new Promise(ok => setTimeout(ok, 0)); if (!vale()) return null; }
        const x = m.t.d, k = sorteio() * ERRO[nivel]; return { d: norm2(x[0] - x[1] * k, x[1] + x[0] * k), v: m.t.v, e: m.t.e, p: pos };
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: A PARTIDA                              */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let noVR = false, seg = null, J = mesaNova(0), EU = 0, dentro = false, rival = null, nomeRival = "", sim = null, resto = 0, dir = [0, 1], forca = 0, puxa = 0, efeito = 0, decima = false, vez = 0, tiro = null, espera = null, ultima = 0, mandou = 0;
    const diz = t => JM.aviso(t), outro = () => rival ? nomeRival : "Flora", minha = () => dentro && J.fim === null && J.vez === EU && !sim && !espera, manda = m => { if (rival) JM.amigos.enviar(Object.assign({ t: "si" }, m), rival); }, nivel = () => JM.opcoes.sinuca;
    function iniciar(primeiro) { vez++; J = mesaNova(primeiro); sim = espera = tiro = null; forca = puxa = 0; efeito = 0; dir = [0, 1]; for (const g of giros) g.q = Q0; mostrar(); chamar(); }
    function chamar() {
        if (!dentro || J.fim !== null) return; mirarPerto(); if (minha()) return diz(noVR ? (J.livre && !J.quebra ? "Bola na mão: pegue a branca e ponha onde quiser. Depois, " : "Sua vez: ") + "o taco acompanha você. Segure o cabo com a pinça ou o gatilho, puxe e solte." : J.quebra ? "Você começa. Mire arrastando o dedo e puxe a barra da direita para dar a saída." : J.livre ? "Bola na mão: arraste a branca para onde quiser." : "Sua vez."); diz("Vez " + (rival ? "de " + nomeRival : "da Flora") + "."); if (!rival) vezDela();
    }
    /* começa apontando para a bola boa mais perto */
    function mirarPerto() { const b = J.b[0]; let m = null, md = 1e9; for (const i of alvosDe(J)) { const p = J.b[i], d = (p[0] - b[0]) ** 2 + (p[1] - b[1]) ** 2 + (limpoEntre(J.b, b, p, [0, i]) ? 0 : 9); if (d < md) { md = d; m = p; } } dir = J.quebra || !m ? [0, 1] : norm2(m[0] - b[0], m[1] - b[1]); }
    async function vezDela() {
        const id = ++vez, vale = () => id === vez && dentro; const [t] = await Promise.all([escolher(J, nivel(), vale), new Promise(ok => setTimeout(ok, 1300))]); if (!vale() || !t) return; J.b[0] = t.p; const de = dir, ini = performance.now(); tiro = t;
        await new Promise(ok => { const f = () => { if (!vale()) return ok(); const k = min(1, (performance.now() - ini) / 1100), s = k * k * (3 - 2 * k); dir = norm2(de[0] + (t.d[0] - de[0]) * s + (s < 1 ? 1e-6 : 0), de[1] + (t.d[1] - de[1]) * s); puxa = max(0, k - .5) * 2 * t.v / VMAX; k < 1 ? setTimeout(f, 16) : ok(); }; f(); }); if (!vale()) return; tiro = null; tacar(t, false);
    }
    /* minha = a tacada saiu deste aparelho */
    function tacar(t, meu) { dir = t.d; if (meu) manda({ a: "tiro", d: t.d, v: t.v, e: t.e, p: J.b[0], n: J.n }); som(3, t.v); sim = nova(J.b, t); resto = 0; forca = puxa = 0; espera = null; sim.meu = meu; sim.de = J.b[0].slice(); mostrar(); }
    function terminou(S) { const pos = posicoes(S), ev = evento(S); if (rival && !S.meu) { espera = S.res || { pos, ev, ate: performance.now() + 6000 }; if (S.res) concluir(S.res.pos, S.res.ev); return; } if (rival) manda({ a: "res", b: pos, ev, n: J.n }); concluir(pos, ev); }
    function concluir(pos, ev) {
        espera = null; const eu = J.vez === EU, r = julgar(J, pos, ev), quem = eu ? "" : outro() + ": "; J = r.N; mostrar();
        if (J.fim !== null) { const v = J.fim === EU, t = v ? "Você venceu!" : (rival ? nomeRival : "A Flora") + " venceu."; diz((r.oito && J.fim !== (eu ? EU : 1 - EU) ? (eu ? "Você" : outro()) + " derrubou a 8 antes da hora. " : "A 8 caiu. ") + t); if (!rival) JM.aula.comentar("Sinuca", t, v ? "Você venceu! Que tacada bonita!" : "Venci esta! Vamos jogar outra?"); if (rival) JM.amigos.mostrar(); return; }
        const n = r.caiu.length, tx = r.falta ? quem + "Falta: " + r.falta + "." : r.ganhou ? (eu ? "Você ficou com as " : outro() + " ficou com as ") + NOME[r.ganhou] + "." : n ? quem + n + (n > 1 ? " bolas na caçapa." : " bola na caçapa.") + (r.segue ? eu ? " Jogue de novo." : "" : "") : ""; if (tx) diz(tx); const id = ++vez; setTimeout(() => { if (id === vez) chamar(); }, tx ? 1700 : 250);
    }
    /* ---- amigo: tudo conferido ---- */
    const par = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite), numero = (x, a, b) => Number.isFinite(x) && x >= a && x <= b;
    function comRival(id, nome, lado) { rival = id; nomeRival = nome; EU = lado > 0 ? 0 : 1; entrar(); iniciar(0); }
    function doRival(id, m) {
        if (id !== rival) return; if (m.a === "sai") return semRival(nomeRival + " saiu da sinuca."); if (m.a === "nova") { if (J.fim !== null) { const p = 1 - (J.primeiro || 0); iniciar(p); J.primeiro = p; } return; } if (J.vez === EU || J.fim !== null) return;
        const poe = p => { if (J.livre && par(p) && livreEm(J.b, p[0], p[1], 0) && (J.livre === 1 || abs(p[1] - SAIDA) < .001)) J.b[0] = p.slice(); };
        if (m.a === "mira") { if (sim || espera || !par(m.d) || abs(m.d[0] ** 2 + m.d[1] ** 2 - 1) > .01) return; poe(m.p); dir = m.d.slice(); puxa = numero(m.f, 0, 1) ? m.f : 0; }
        else if (m.a === "tiro") { if (sim || espera || m.n !== J.n || !par(m.d) || abs(m.d[0] ** 2 + m.d[1] ** 2 - 1) > .001 || !numero(m.v, .05, VMAX + .01) || !numero(m.e, -1, 1)) return; poe(m.p); tacar({ d: m.d.slice(), v: m.v, e: m.e }, false); }
        else if (m.a === "res") {
            const e = m.ev; if (m.n !== J.n || !Array.isArray(m.b) || m.b.length !== 16 || !m.b.every((p, i) => p === null || par(p) && abs(p[0]) <= LX + .1 && abs(p[1]) <= LZ + .1 && !!J.b[i]) || !e || !Array.isArray(e.caiu) || !e.caiu.every(i => Number.isInteger(i) && i > 0 && i < 16 && J.b[i] && !m.b[i]) || !(e.primeira === null || Number.isInteger(e.primeira) && e.primeira > 0 && e.primeira < 16)) return;
            const r = { pos: m.b, ev: { primeira: e.primeira, caiu: [...new Set(e.caiu)], branca: !m.b[0] } }; if (sim && !sim.meu) sim.res = r; else if (espera) concluir(r.pos, r.ev);
        }
    }
    function semRival(t) { if (!rival) return; rival = null; nomeRival = ""; EU = 0; fechar(); J = mesaNova(0); sim = espera = null; if (t) mostrarAlerta(t); JM.amigos.mostrar(); }
    function deNovo() { if (J.fim === null) return; const p = rival ? 1 - (J.primeiro || 0) : J.fim === EU ? 0 : 1; manda({ a: "nova" }); iniciar(p); J.primeiro = p; }
    const lugar = () => (EU ? [5.85, -2.05] : [2.15, -2.05]);
    function entrar() { dentro = true; olho = null; noVR = !!JM.emVR; seg = null; if (noVR) { const l = lugar(); JM.vr.entrar(vr, l, EU ? PI / 2 : -PI / 2); mostrar(); return; } JM.preso = true; JM.camera = camera; document.body.classList.add("bolando", "sinucando"); const l = lugar(); JM.cam.p = [l[0], JM.cam.p[1], l[1]]; JM.cam.yaw = EU ? PI / 2 : -PI / 2; JM.cam.pit = 0; JM.cam.fixa = null; JM.tela.esconder(true); mostrar(); }
    function fechar() { if (!dentro) return; dentro = false; vez++; seg = null; JM.vr.sair(vr); JM.preso = false; JM.camera = null; olho = null; JM.prof.mesas.sinuca = false; JM.prof.varinha = null; luminaria.oculto = false; document.body.classList.remove("bolando", "sinucando"); mostrar(); }
    /* sem amigo a mesa fica como está, e "Jogar sinuca" continua */
    function sair() { if (rival) { manda({ a: "sai" }); return semRival("Você saiu da sinuca."); } if (sim) { while (!sim.acabou) passo(sim); const S = sim; sim = null; J = julgar(J, posicoes(S), evento(S)).N; } tiro = null; puxa = 0; fechar(); }
    function usar() { if (dentro) return; JM.ia.som(); entrar(); if (J.fim !== null || !J.n) iniciar(0); else { mostrar(); chamar(); } }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: BOLAS, TACO, MIRA, CÂMERA E SOM        */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const TAMPO = .81, ALT = TAMPO + R, QB = qAxis(Y, PI / 2), BASE = trs([3.95, 0, -2.05], QB), FORA = trs([0, -20, 0]), CORES = [0xf4f0e6, 0xe8c020, 0x2050b0, 0xc02a28, 0x5a2a8a, 0xe07020, 0x1f7a3a, 0x7a1a24, 0x151518], cor = n => CORES[n > 8 ? n - 8 : n];
    const giros = Array.from({ length: 16 }, () => ({ q: Q0, y: 0 })); let bolas = [], taco, linha, linha2, fantasma, mao, luminaria, olho = null, marca = "";
    const mundo = p => { const v = qRot(QB, p); return [v[0] + 3.95, v[1], v[2] - 2.05]; };
    /* o que a branca acerta primeiro nesta direção: { t: distância, i: bola ou null } */
    function mira() {
        const b = J.b[0]; let m = { t: 9, i: null }; J.b.forEach((p, i) => { if (!i || !p) return; const x = p[0] - b[0], z = p[1] - b[1], a = x * dir[0] + z * dir[1], c = x * x + z * z - a * a; if (a <= 0 || c >= 4 * R * R) return; const t = a - sqrt(4 * R * R - c); if (t < m.t) m = { t, i }; });
        for (const [k, L] of [[0, LX - R], [1, LZ - R]]) if (dir[k]) { const t = ((dir[k] > 0 ? L : -L) - b[k]) / dir[k]; if (t < m.t) m = { t, i: null }; } return m;
    }
    function camera() {
        if (!dentro || JM.emVR) return null; let p, q; const b = J.b[0] || [0, 0];
        if (decima) { const pe = innerHeight > innerWidth, h = pe ? 2.8 : 2; q = qMul(qAxis(Y, pe ? -PI / 2 : 0), qAxis(X, -PI / 2 + .0001)); p = add(mundo([0, TAMPO + h, 0]), qRot(q, pe ? [.15, .06, 0] : [.12, .2, 0])); }
        else { const d = dir, a = sim ? 1.35 : 1.02, y = sim ? 1.62 : 1.36, c = sim ? sim.de : b; p = mundo([c[0] - d[0] * a, y, c[1] - d[1] * a]); const f = qRot(QB, [d[0], 0, d[1]]); q = qMul(qAxis(Y, Math.atan2(-f[0], -f[2])), qAxis(X, sim ? -.5 : -.36)); }
        if (!olho) olho = { p, q }; return { p: olho.p, q: olho.q, quer: { p, q } };
    }
    let chiado = null;
    function som(t, f) {
        const a = JM.ia.som(); if (!a || a.state !== "running") return; const T = a.currentTime, g = a.createGain(); g.connect(a.destination);
        if (t === 1 || t === 2) { if (!chiado) { chiado = a.createBuffer(1, a.sampleRate / 4, a.sampleRate); const d = chiado.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = a.createBufferSource(), l = a.createBiquadFilter(); s.buffer = chiado; l.type = "lowpass"; l.frequency.value = t === 1 ? 260 : 420; s.connect(l).connect(g); g.gain.setValueAtTime(t === 1 ? min(.35, f * .12) : .5, T); g.gain.exponentialRampToValueAtTime(.0001, T + (t === 1 ? .1 : .22)); s.start(T); return; }
        const o = a.createOscillator(); o.type = "triangle"; o.frequency.setValueAtTime(t === 3 ? 900 : 2100 + Math.random() * 300, T); o.frequency.exponentialRampToValueAtTime(t === 3 ? 500 : 1500, T + .03); g.gain.setValueAtTime(min(.28, .02 + f * .07), T); g.gain.exponentialRampToValueAtTime(.0001, T + .05); o.connect(g); o.start(T); o.stop(T + .06);
    }
    function animar(dt) {
        if (dentro) {
            const l = lugar(); if (noVR ? JM.vr.fora(vr) : JM.emVR || JM.cenario !== "salao" || abs(JM.cam.p[0] - l[0]) + abs(JM.cam.p[2] - l[1]) > .6) sair(); else if (noVR) { seguirCorpo(dt); luminaria.oculto = true; JM.prof.mesas.sinuca = !rival; } else { const c = camera(), k = 1 - Math.exp(-dt * (sim ? 4 : 9)); olho.p = mix3(olho.p, c.quer.p, k); olho.q = M.qLerp(olho.q, c.quer.q, k); luminaria.oculto = decima; JM.prof.mesas.sinuca = !rival; }
            if (espera && performance.now() > espera.ate) concluir(espera.pos, espera.ev);
        }
        if (sim) {
            const antes = sim.b.map(o => o.on); resto = min(.08, resto + dt); while (resto >= H && !sim.acabou) { passo(sim); resto -= H; } if (JM.cenario === "salao") sim.sons.slice(0, 4).forEach(([t, f]) => som(t, f)); sim.sons.length = 0;
            sim.b.forEach((o, i) => { const g = giros[i]; if (o.on) { const v = sqrt(o.sx * o.sx + o.sz * o.sz); if (v > .002) g.q = qNorm(qMul(qAxis([o.sz / v, 0, -o.sx / v], v * dt / R), g.q)); bolas[i].M = mm(BASE, trs([o.x, ALT, o.z], g.q)); } else if (antes[i]) g.y = .0001; });
            if (sim.acabou) { const S = sim; sim = null; terminou(S); }
        }
        if (!sim) J.b.forEach((p, i) => { if (p) { giros[i].y = 0; bolas[i].M = mm(BASE, trs([p[0], ALT + (i === 0 && J.livre && dentro && minha() ? .012 : 0), p[1]], giros[i].q)); } });
        bolas.forEach((it, i) => { const g = giros[i], some = sim ? !sim.b[i].on : !J.b[i]; if (!some) return; if (g.y > 0 && g.y < .2) { g.y += dt * .9; const M0 = it.M.slice(); M0[13] -= dt * .9; it.M = M0; } else it.M = FORA; });
        const eu = minha(), vejo = dentro && !sim && !espera && J.fim === null && (eu || tiro || rival), b = J.b[0] || [0, 0], f = eu ? forca : puxa; taco.M = vejo ? mm(BASE, trs([b[0] - dir[0] * (R + .012 + f * .24), ALT + .008, b[1] - dir[1] * (R + .012 + f * .24)], qFromTo(Z, M.norm([-dir[0], .09, -dir[1]])))) : FORA;
        const m = vejo && eu ? mira() : null; linha.oculto = fantasma.oculto = !m; linha2.oculto = !(m && m.i); mao.oculto = !(eu && J.livre);
        if (m) {
            const q = v => qFromTo(Z, [v[0], 0, v[1]]), g = [b[0] + dir[0] * m.t, b[1] + dir[1] * m.t], L = max(.001, m.t - R); linha.M = mm(BASE, trs([b[0] + dir[0] * R, TAMPO + .004, b[1] + dir[1] * R], q(dir), [1, 1, L])); fantasma.M = mm(BASE, trs([g[0], ALT, g[1]], qAxis(X, -PI / 2)));
            if (m.i) { const p = J.b[m.i], u = norm2(p[0] - g[0], p[1] - g[1]), bom = alvosDe(J).includes(m.i) || J.quebra; linha2.M = mm(BASE, trs([p[0], TAMPO + .005, p[1]], q(u), [1, 1, .1 + .22 * max(0, u[0] * dir[0] + u[1] * dir[1])])); linha2.hi = fantasma.hi = bom ? 0 : 0; linha2.mesh = bom ? linha2.boa : linha2.ruim; }
        }
        if (!mao.oculto) mao.M = mm(BASE, trs([b[0], TAMPO + .003, b[1]], qAxis(X, -PI / 2)));
        if (eu && rival && performance.now() - mandou > 120) { const k = [dir, b, forca].join(); if (k !== ultima) { ultima = k; mandou = performance.now(); manda({ a: "mira", d: dir, p: b, f: forca }); } }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: DEDO, BARRA DE FORÇA E PLACAR          */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* ponto da mesa embaixo do dedo */
    function noPano(e) { const r = JM.raioTela(e.clientX, e.clientY), t = (ALT - r.rp[1]) / r.rd[1]; if (!(t > 0)) return null; const p = add(r.rp, mul(r.rd, t)), l = qRot(qInv(QB), [p[0] - 3.95, 0, p[2] + 2.05]); return [l[0], l[2]]; }
    function gira(a) { const c = Math.cos(a), s = Math.sin(a); dir = norm2(dir[0] * c - dir[1] * s, dir[0] * s + dir[1] * c); }
    function ligarDedo() {
        const cv = JM.cv; let id = null, x = 0, pega = false;
        cv.addEventListener("pointerdown", e => { if (!dentro || JM.emVR) return; e.stopImmediatePropagation(); if (id !== null) return; id = e.pointerId; x = e.clientX; try { cv.setPointerCapture(id); } catch (k) { } JM.ia.som(); const p = noPano(e), b = J.b[0]; pega = !!(minha() && J.livre && p && (p[0] - b[0]) ** 2 + (p[1] - b[1]) ** 2 < .0125); if (decima && minha() && !pega && p) aponta(p); }, true);
        const aponta = p => { const b = J.b[0], dx = p[0] - b[0], dz = p[1] - b[1]; if (dx * dx + dz * dz > .002) dir = norm2(dx, dz); };
        cv.addEventListener("pointermove", e => { if (!dentro) return; e.stopImmediatePropagation(); if (e.pointerId !== id || !minha()) return; const dx = e.clientX - x; x = e.clientX; if (pega) { const p = noPano(e); if (p) { const nx = clamp(p[0], -LX + R, LX - R), nz = J.livre === 2 ? SAIDA : clamp(p[1], -LZ + R, LZ - R); if (livreEm(J.b, nx, nz, 0)) J.b[0] = [nx, nz]; } } else if (decima) { const p = noPano(e); if (p) aponta(p); } else gira(-dx * (abs(dx) < 3 ? .0014 : .0042) * JM.opcoes.sens / 100); }, true);
        for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, e => { if (e.pointerId !== id) return; id = null; if (dentro) e.stopImmediatePropagation(); }, true);
        /* barra: puxar para baixo e soltar; voltar ao começo desiste */
        const F = gid("sin-forca"); let fd = null, y0 = 0; const por = v => { forca = v; F.style.setProperty("--k", v * 100 + "%"); F.setAttribute("aria-valuenow", Math.round(v * 100)); };
        F.addEventListener("pointerdown", e => { e.preventDefault(); if (fd !== null || !minha()) return; JM.ia.som(); fd = e.pointerId; y0 = e.clientY; try { F.setPointerCapture(fd); } catch (k) { } por(0); }); F.addEventListener("pointermove", e => { if (e.pointerId === fd) por(clamp((e.clientY - y0) / (F.clientHeight * .82), 0, 1)); });
        for (const n of ["pointerup", "pointercancel"]) F.addEventListener(n, e => { if (e.pointerId !== fd) return; fd = null; const v = forca; por(0); if (n === "pointerup" && v > .04 && minha()) bater(v); });
        addEventListener("keydown", e => { if (!dentro || JM.emVR || !document.body.classList.contains("jogando") || !minha()) return; if (e.code === "ArrowLeft" || e.code === "ArrowRight") gira((e.code === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? .002 : .02)); else if (e.code === "ArrowDown" || e.code === "ArrowUp") { e.preventDefault(); por(clamp(forca + (e.code === "ArrowDown" ? .04 : -.04), 0, 1)); } else if (e.code === "Space" && !e.repeat) { e.preventDefault(); const v = forca || .4; por(0); bater(v); } });
    }
    const bater = f => tacar({ d: dir.slice(), v: .25 + f * f * (VMAX - .25) * .55 + f * (VMAX - .25) * .45, e: [0, -.85, 1][efeito] }, true);
    function mostrar() {
        gid("sin").hidden = !dentro; if (!dentro) { marca = ""; return; } const on = J.b.map((p, i) => i && p ? i : 0).filter(Boolean), k = JSON.stringify([on, J.vez, J.g, J.fim, !!rival, nomeRival, nivel(), efeito, decima, !!sim, innerWidth]); if (k === marca) return; marca = k; const cx = gid("sin-placar"); cx.textContent = "";
        for (const i of [EU, 1 - EU]) { const g = J.g[i], d = document.createElement("div"), n = document.createElement("b"), l = document.createElement("span"); d.className = J.vez === i && J.fim === null ? "vez" : ""; n.textContent = (i === EU ? "Você" : outro()) + (g ? ": " + NOME[g] : ""); const v = g ? on.filter(b => tipo(b) === g) : []; for (const b of g ? v.length ? v : [8] : []) { const s = document.createElement("i"); s.style.setProperty("--c", "#" + cor(b).toString(16).padStart(6, "0")); if (b > 8) s.className = "listra"; l.append(s); } l.setAttribute("aria-label", g ? v.length ? "faltam " + v.length : "falta a 8" : ""); d.append(n, l); cx.append(d); }
        gid("sin-vista").textContent = decima ? "Ver de trás" : "Ver de cima"; gid("sin-efeito").textContent = "Efeito: " + ["normal", "puxar", "seguir"][efeito]; gid("sin-nivel").hidden = !!rival; gid("sin-nivel").textContent = "Flora: " + { facil: "fácil", medio: "médio", dificil: "difícil" }[nivel()]; gid("sin-mais").hidden = J.fim === null; gid("sin-mais").textContent = rival ? "Revanche" : "Jogar de novo"; gid("sin-forca").hidden = !minha();
    }
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 7: NO VR (mod_37 cuida das mãos)          */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* seg = { r0: menor distância da mão até a branca, f: força, l: últimas miras } ou { branca: true }. PUXO = metros para a força toda */
    const PUXO = .32, naMesa = p => { const l = qRot(qInv(QB), [p[0] - 3.95, 0, p[2] + 2.05]); return [l[0], l[2]]; };
    /* sem segurar o taco: ele aponta da pessoa para a branca. Bem em cima da bola (menos de 25 cm) não há direção, então fica como está */
    function seguirCorpo(dt) { if (seg || !minha() || !JM.cabeca) return; const b = J.b[0], [x, z] = naMesa(JM.cabeca.p), dx = b[0] - x, dz = b[1] - z, d = sqrt(dx * dx + dz * dz); if (d < .25) return; const k = 1 - Math.exp(-dt * 10), u = [dx / d, dz / d]; if (dir[0] * u[0] + dir[1] * u[1] < -.6) { dir = u; return; } dir = norm2(dir[0] + (u[0] - dir[0]) * k, dir[1] + (u[1] - dir[1]) * k); }
    const vr = {
        centro: [3.95, -2.05], raio: 3.3,
        pegar(h, p) { if (!minha()) return false; const b = J.b[0], [x, z] = naMesa(p), d = sqrt((x - b[0]) ** 2 + (z - b[1]) ** 2); seg = J.livre && d < .13 && abs(p[1] - ALT) < .25 ? { branca: true } : { r0: d, f: 0, l: [] }; return true; },
        mexer(h, p, dt) {
            if (!seg) return; if (!minha()) { seg = null; forca = 0; return; } const b = J.b[0], [x, z] = naMesa(p); if (seg.branca) { const nx = clamp(x, -LX + R, LX - R), nz = J.livre === 2 ? SAIDA : clamp(z, -LZ + R, LZ - R); if (livreEm(J.b, nx, nz, 0)) J.b[0] = [nx, nz]; return; }
            const d = sqrt((x - b[0]) ** 2 + (z - b[1]) ** 2); if (d < .05) return; const k = 1 - Math.exp(-dt * (d < .25 ? 5 : 9)), u = [(b[0] - x) / d, (b[1] - z) / d], a = dir[0] * u[0] + dir[1] * u[1] < -.6 ? 1 : k; dir = norm2(dir[0] + (u[0] - dir[0]) * a, dir[1] + (u[1] - dir[1]) * a); seg.r0 = min(seg.r0, d); forca = seg.f = clamp((d - seg.r0 - .015) / PUXO, 0, 1); seg.l.push([dir, seg.f]); if (seg.l.length > 8) seg.l.shift();
        },
        /* vale a mira de um instante antes: abrir os dedos sempre mexe um pouco a mão */
        soltar(h) { const s = seg; seg = null; forca = 0; if (!s || s.branca || !h || !minha() || !s.l.length) return; const [d, f] = s.l[max(0, s.l.length - 6)]; if (f < .05) return diz("Puxe a mão para trás, para longe da branca, antes de soltar."); dir = d; JM.pulso(h, .3 + f * .7, 50); bater(f); },
        placar() { const on = J.b.map((p, i) => i && p ? i : 0).filter(Boolean); return { p: [3.95, 2.1, -2.05], esc: .62, giro: null, t: J.fim !== null ? (J.fim === EU ? "Você venceu!" : outro() + " venceu") : sim ? "Sinuca" : J.vez === EU ? "Sua vez" : "Vez: " + outro(), l: [EU, 1 - EU].map(i => { const g = J.g[i], n = g ? on.filter(b => tipo(b) === g).length : 0; return (i === EU ? "Você" : outro()) + (g ? " (" + NOME[g] + "): " + (n ? "faltam " + n : "falta a 8") : ""); }).concat(seg && !seg.branca ? ["Força: " + Math.round(forca * 100) + "%"] : []) }; },
        botoes: () => (J.fim !== null ? ["sin-mais"] : minha() ? ["sin-efeito"] : []).map(i => ({ t: gid(i).textContent, faz: () => gid(i).click() }))
    };
    JM.sinuca = { vr, usar, sair, comRival, doRival, semRival, get rival() { return rival; }, get jogando() { return dentro; }, texto: () => J.n && J.fim === null ? "Continuar a sinuca" : "Jogar sinuca", /* para os testes */ nova, passo, posicoes, evento, julgar, mesaNova, escolher, get J() { return J; }, set J(x) { J = x; marca = ""; mostrar(); }, get dir() { return dir; }, set dir(d) { dir = d; }, tacar, get estado() { return { minha: minha(), sim: !!sim, espera: !!espera, vez: J.vez, EU, n: J.n, fim: J.fim, g: J.g, livre: J.livre }; } };
    JM.registrar("sinuca", 91, async function () {
        for (let i = 0; i < 16; i++) bolas.push(JM.adicionar(JM.mesh(b => { b.mat(i > 8 ? CORES[0] : cor(i), .1, .02, 0, .015).ball([0, 0, 0], R, 22); if (i > 8) { const p = []; for (let k = -5; k <= 5; k++) { const y = k * .0031; p.push([y, sqrt(R * R - y * y) + .00025]); } b.mat(cor(i), .1, .02, 0, .015).lathe([0, 0, 0], Y, p, 24); } if (i) for (const s of [-1, 1]) b.mat(CORES[0], .1).cyl([s * (R - .0016), 0, 0], [s * (R + .0004), 0, 0], .0095, .0085, 14); }), FORA, { nome: "sinuca", cen: "salao" }));
        taco = JM.adicionar(JM.mesh(b => { b.mat(0x3a78b8, .8).cyl([0, 0, 0], [0, 0, .006], .0058, .0062, 12); b.mat(0xf0e8d8, .4).cyl([0, 0, .006], [0, 0, .03], .0062, .0065, 12, 0); b.mat(0xc89a58, .35, 0, JM.T.madeira).cyl([0, 0, .03], [0, 0, .85], .0065, .0115, 12, 0); b.mat(0x3a1a12, .3).cyl([0, 0, .85], [0, 0, 1.4], .0115, .0145, 12); }), FORA, { nome: "sinuca", cen: "salao" });
        const fita = (c, w) => JM.mesh(b => { b.mat(c, .5, 0, 0, .8); b.poly([[-w, 0, 0], [w, 0, 0], [w, 0, 1], [-w, 0, 1]], Y); }), poe = (m, x) => JM.adicionar(m, FORA, Object.assign({ nome: "sinuca", cen: "salao", oculto: true }, x)); linha = poe(fita(0xf3ecd9, .0018)); const boa = fita(0x4ac0ff, .003), ruim = fita(0xff4a3a, .003); linha2 = poe(boa, { boa, ruim }); fantasma = poe(JM.mesh(b => b.mat(0xf3ecd9, .5, 0, 0, .8).ring([0, 0, 0], R * .9, R, .001, 28))); mao = poe(JM.mesh(b => b.mat(0x4ac0ff, .5, 0, 0, .9).ring([0, 0, 0], .05, .056, .001, 32)));
        luminaria = JM.adicionar(JM.mesh(JM.luzSinuca), BASE, { nome: "luminaria", cen: "salao" });
        ligarDedo(); gid("sin-sair").onclick = () => JM.menu.sairDoJogo(); gid("sin-vista").onclick = () => { decima = !decima; mostrar(); }; gid("sin-efeito").onclick = () => { efeito = (efeito + 1) % 3; mostrar(); }; gid("sin-mais").onclick = deNovo; gid("sin-nivel").onclick = () => { const l = ["facil", "medio", "dificil"]; JM.opcao("sinuca", l[(l.indexOf(nivel()) + 1) % 3]); mostrar(); }; JM.ganchos.push(animar);
    });
})();
