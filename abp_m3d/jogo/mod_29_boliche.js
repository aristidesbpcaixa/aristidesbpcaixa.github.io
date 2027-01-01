/* =====================================================================
   salamagia — mod_29_boliche.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Boliche na pista do salão (medidas em JM.PISTA, mod_22), no celular, no computador e no VR, na mesma partida.
   - No VR: pinça ou gatilho pega a bola; jogar a mão para a frente e soltar (vr, BLOCO 6). Só muda o jeito de fazer o lançamento.
   - Jogar: arrastar o dedo para os lados põe a bola no lugar; deslizar para cima lança. A força vem da velocidade do dedo, a direção vem da inclinação
     e o efeito (a curva) vem de um deslize curvo. No teclado: setas e Espaço.
   - BLOCO 1, regras: dez rodadas, strike e spare. A lista de bolas de um jogador ([10, 7, 3, …]) diz tudo; quadros(b) faz a conta.
   - BLOCO 2, física: a bola e cada pino (cinco esferas e o pé) em passos fixos de 1/240 s, sem sorteio: o mesmo lançamento dá a mesma jogada.
   - Com amigos (mod_21, mensagens t: "bo"): quem começa é o dono da partida e guarda o placar. Quem lança manda o lançamento, que todos veem
     acontecer na própria tela, e depois os pinos que ficaram em pé. O dono confere e manda o placar para todos.
       "quero"/"saio" entrar e sair · "nao" partida em andamento · "lanca" { x, g, v, e } · "res" { m } · "est" placar · "fim"
   Uso: JM.boliche.usar()   .jogando   .texto()   .doAmigo(id, m)   .entrou(id)   .saiu(id)
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, T } = JM, { PI, min, max, abs, hypot, sqrt, add, sub, mul, dot, cross, len, norm, mix3, clamp, qAxis, qMul, qRot, qInv, qNorm, trs, X, Y, Z, Q0 } = M, gid = i => document.getElementById(i);
    const P = JM.PISTA, TODOS = 1023;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: REGRAS E PONTOS                        */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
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

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: FÍSICA                                 */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* medidas em metros e quilos; x = 0 no meio da pista */
    const H = 1 / 240, G = 9.8, RB = .11, MB = 6.2, MP = 1.5, CM = .145, MEIA = .525, LADO = .73, PE = .03;
    const ESF = [[.05, .043], [.115, .056], [.185, .043], [.25, .025], [.335, .031]].map(([y, r]) => [[0, y - CM, 0], r]), RODA = Array.from({ length: 8 }, (_, i) => [PE * Math.round(Math.cos(i * PI / 4) * 1e6) / 1e6, -CM, PE * Math.round(Math.sin(i * PI / 4) * 1e6) / 1e6]), II = [1 / .017, 1 / .0032, 1 / .017];
    const LUGAR = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) LUGAR.push([(i - r / 2) * P.dx, P.topo + CM, P.pino - r * P.dz]);
    const novoPino = (n, de) => ({ n, p: LUGAR[n].slice(), q: Q0, v: [0, 0, 0], w: [0, 0, 0], dorme: true, fora: !de });
    /* l = { x, g: ângulo, v: velocidade, e: efeito de -1 a 1 }; em pé = máscara dos pinos */
    function novaJogada(l, empe) { return { bola: { p: [l.x, P.topo + RB, P.falta - .2], v: [Math.sin(l.g) * l.v, 0, -Math.cos(l.g) * l.v], e: l.e, giro: Q0, calha: 0, fim: false }, pinos: LUGAR.map((_, n) => novoPino(n, empe >> n & 1)), t: 0, bateu: 0, quieto: 0, acabou: false, sons: [] }; }
    const girarI = (o, t) => { const a = qRot(qInv(o.q), t); return qRot(o.q, [a[0] * II[0], a[1] * II[1], a[2] * II[2]]); };
    const velEm = (o, r) => add(o.v, cross(o.w, r)), empurra = (o, r, j) => { o.v = add(o.v, mul(j, 1 / MP)); o.w = add(o.w, girarI(o, cross(r, j))); }, massa = (o, r, n) => 1 / MP + dot(cross(girarI(o, cross(r, n)), r), n);
    /* contato de um pino com algo parado (chão, laterais, fundo): n aponta para o pino, f = quanto entrou */
    function parado(o, r, n, f, quica, atrito) {
        const v = velEm(o, r), vn = dot(v, n), quer = (vn < -.6 ? -vn * quica : 0) + min(1.2, max(0, f - .0006) * 45); if (vn >= quer) return; const j = (quer - vn) / massa(o, r, n); empurra(o, r, mul(n, j));
        const u = velEm(o, r), t = sub(u, mul(n, dot(u, n))), s = len(t); if (s > 1e-4) { const d = mul(t, -1 / s); empurra(o, r, mul(d, min(s / massa(o, r, d), atrito * j))); }
    }
    function passo(S) {
        const b = S.bola, vivos = S.pinos.filter(o => !o.fora); S.t += H;
        if (!b.fim) {
            if (b.calha) { b.p[0] += (b.calha * .63 - b.p[0]) * .08; b.v[0] = 0; } else { if (!S.bateu) b.v[0] += b.e * .42 * H * min(1, S.t * 1.4); if (abs(b.p[0]) > MEIA) { b.calha = Math.sign(b.p[0]); S.sons.push(["calha", 1]); } }
            b.p[1] += ((b.calha ? P.topo + RB - .06 : P.topo + RB) - b.p[1]) * .12; b.v = mul(b.v, 1 - .035 * H); b.p = add(b.p, mul(b.v, H)); const s = hypot(b.v[0], b.v[2]); if (s > .01) b.giro = qNorm(qMul(qAxis([b.v[2] / s, 0, -b.v[0] / s], s * H / RB), b.giro));
            if (b.p[2] < P.fundo + RB) { b.fim = true; S.sons.push(["fundo", s]); } if (abs(b.p[0]) > LADO - RB) { b.p[0] = Math.sign(b.p[0]) * (LADO - RB); b.v[0] *= -.2; }
            if (b.v[2] > -.15 && S.t > 1) b.fim = true;
        }
        for (const o of vivos) if (!o.dorme) { o.v[1] -= G * H; o.v = mul(o.v, 1 - .25 * H); o.w = mul(o.w, 1 - .9 * H); o.es = ESF.map(([c, r]) => [qRot(o.q, c), r]); o.pe = RODA.map(c => qRot(o.q, c)); } else o.es = ESF;
        for (let k = 0; k < 4; k++) {
            if (!b.fim && !b.calha) for (const o of vivos) {
                if (abs(o.p[2] - b.p[2]) > .45 || abs(o.p[0] - b.p[0]) > .45) continue;
                for (const [c, r] of o.es) { const q = add(o.p, c), d = sub(q, b.p), l = len(d); if (l > r + RB || l < 1e-5) continue; const n = mul(d, 1 / l), rr = add(c, mul(n, -r)), vn = dot(sub(velEm(o, rr), b.v), n), quer = (vn < -.4 ? -vn * .45 : 0) + min(1, (r + RB - l) * 20); if (vn >= quer) continue; acorda(S, o); const j = (quer - vn) / (massa(o, rr, n) + 1 / MB); empurra(o, rr, mul(n, j)); b.v[0] -= n[0] * j / MB; b.v[2] -= n[2] * j / MB; if (!S.bateu) S.bateu = S.t; if (vn < -.8) S.sons.push(["pino", -vn]); }
            }
            for (let i = 0; i < vivos.length; i++) for (let m = i + 1; m < vivos.length; m++) {
                const A = vivos[i], B = vivos[m]; if (A.dorme && B.dorme) continue; const D = sub(B.p, A.p); if (dot(D, D) > .17) continue;
                for (const [ca, ra] of A.es) for (const [cb, rb] of B.es) { const d = sub(add(B.p, cb), add(A.p, ca)), l2 = dot(d, d); if (l2 > (ra + rb) ** 2 || l2 < 1e-9) continue; const l = sqrt(l2), n = mul(d, 1 / l), r1 = add(ca, mul(n, ra)), r2 = add(cb, mul(n, -rb)), vn = dot(sub(velEm(B, r2), velEm(A, r1)), n), quer = (vn < -.4 ? -vn * .5 : 0) + min(.8, (ra + rb - l) * 20); if (vn >= quer) continue; acorda(S, A); acorda(S, B); const j = (quer - vn) / (massa(A, r1, n) + massa(B, r2, n)); empurra(A, r1, mul(n, -j)); empurra(B, r2, mul(n, j)); if (vn < -.8) S.sons.push(["pino", -vn * .7]); }
            }
            for (const o of vivos) {
                if (o.dorme) continue; const chao = c => { const y = o.p[1] + c[1] - P.topo; if (y < 0) parado(o, c, Y, -y, .2, .32); }; if (o.pe) for (const c of o.pe) chao(c);
                for (const [c, r] of o.es) { chao([c[0], c[1] - r, c[2]]); const x = o.p[0] + c[0], z = o.p[2] + c[2]; for (const s of [-1, 1]) if (x * s > LADO - r) parado(o, add(c, [s * r, 0, 0]), [-s, 0, 0], x * s - LADO + r, .3, .2); if (z < P.fundo + r) parado(o, add(c, [0, 0, -r]), Z, P.fundo + r - z, .1, .5); }
            }
        }
        let mexe = false; for (const o of vivos) if (!o.dorme) { o.p = add(o.p, mul(o.v, H)); const a = len(o.w); if (a > 30) o.w = mul(o.w, 30 / a); if (a > 1e-5) o.q = qNorm(qMul(qAxis(mul(o.w, 1 / a), min(a, 30) * H), o.q)); if (len(o.v) > .06 || a > .35) mexe = true; }
        S.quieto = mexe ? 0 : S.quieto + H; const desde = S.bateu ? S.t - S.bateu : 0; if (b.fim && S.quieto > .5 || desde > 6 || S.t > 14) S.acabou = true;
    }
    function acorda(S, o) { if (!o.dorme) return; o.dorme = false; o.es = ESF.map(([c, r]) => [c, r]); }
    const dePe = o => !o.fora && (o.dorme || qRot(o.q, Y)[1] > .93 && abs(o.p[1] - P.topo - CM) < .03);
    const sobrou = S => S.pinos.reduce((m, o) => dePe(o) ? m | 1 << o.n : m, 0);

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: A PARTIDA (sozinho ou com amigos)      */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* jogo = { dono: null (eu) ou id do amigo, j: [{ id: null (eu) ou id, n: nome, b: bolas }], vez, m: pinos em pé }; dentro = estou jogando (senão só assisto) */
    let jogo = null, dentro = false, sim = null, resto = 0, depois = null, bolaX = 0, volta = 0, monta = 0, some = 0, arma = null, pedi = 0, noVR = false;
    const online = () => !!(JM.amigos && JM.amigos.quantos), manda = (m, id) => { if (online()) JM.amigos.enviar(Object.assign({ t: "bo" }, m), id); }, sou = () => jogo && !jogo.dono, meuId = () => JM.amigos.eu;
    const vezDe = () => jogo && jogo.j[jogo.vez], minhaVez = () => { const j = vezDe(); return !!(dentro && j && !j.id && !sim && !depois && !acabou()); }, acabou = () => jogo.j.every(j => quadros(j.b).atual === 10), diz = t => JM.aviso(t);
    const difundir = id => { if (sou()) manda({ a: "est", j: jogo.j.map(j => ({ id: j.id || meuId(), n: j.n, b: j.b })), v: jogo.vez, m: jogo.m }, id); };
    function comecar() { jogo = { dono: null, j: [{ id: null, n: JM.opcoes.nome || "Você", b: [] }], vez: 0, m: TODOS }; arrumar(); difundir(); }
    function arrumar() { sim = null; depois = null; pousar(jogo ? jogo.m : TODOS, true); bolaX = 0; volta = 0; }
    function lancar(l) {
        if (!minhaVez()) return; l = limpo(l); manda(Object.assign({ a: "lanca" }, l)); simular(l, m => { if (sou()) registrar(m); else { manda({ a: "res", m }, jogo.dono); depois = () => { }; } });   /* o dono da partida responde com o placar */
    }
    const limpo = l => ({ x: clamp(+l.x || 0, -.42, .42), g: clamp(+l.g || 0, -.09, .09), v: clamp(+l.v || 6, 4, 10), e: clamp(+l.e || 0, -1, 1) });
    function simular(l, fim) { sim = novaJogada(l, jogo ? jogo.m : TODOS); sim.aoFim = fim; resto = 0; monta = 0; }
    /* só no dono da partida: soma a bola, passa a vez e avisa todos */
    function registrar(m) {
        const j = vezDe(); if (!j) return; const antes = quadros(j.b), n = quantos(jogo.m & ~m); j.b.push(n); const q = quadros(j.b), u = q.q[antes.atual], f = u.m[u.m.length - 1]; comentar(j, n, f); proximo(q, antes, m); difundir(); mostrar();
    }
    function proximo(q, antes, m) {
        if (q.atual === antes.atual) { jogo.m = q.cheio ? TODOS : m; } else { jogo.m = TODOS; for (let k = 0; k < jogo.j.length; k++) { jogo.vez = (jogo.vez + 1) % jogo.j.length; if (quadros(vezDe().b).atual < 10) break; } }
        pousar(jogo.m); if (acabou()) fimDeJogo(); else setTimeout(chamarVez, 1900);
    }
    function comentar(j, n, f) { const quem = j.id ? j.n + ": " : ""; diz(quem + (f === "X" ? "STRIKE! Todos os pinos!" : f === "/" ? "SPARE! Derrubou o que faltava." : n ? n + (n > 1 ? " pinos." : " pino.") : "Nenhum pino.")); if (f === "X" || f === "/") festa(); }
    function chamarVez() { if (!jogo || !dentro || sim || acabou()) return; diz(minhaVez() ? noVR ? (jogo.j.length > 1 ? "Sua vez! " : "") + "Pegue a bola, jogue a mão para a frente e solte." : jogo.j.length > 1 ? "Sua vez! Deslize o dedo para cima." : "Deslize o dedo para cima para lançar." : "Vez de " + vezDe().n + "."); }
    function fimDeJogo() {
        const l = jogo.j.map(j => ({ n: j.n, eu: !j.id, t: quadros(j.b).total })).sort((a, b) => b.t - a.t), eu = l.find(x => x.eu); let t = l.length > 1 ? (l[0].t === l[1].t ? "Empate com " + l[0].t + " pontos!" : (l[0].eu ? "Você venceu" : l[0].n + " venceu") + " com " + l[0].t + " pontos!") : "Fim! Você fez " + l[0].t + " pontos.";
        if (dentro && eu && eu.t > JM.opcoes.recorde) { t += " É o seu recorde!"; JM.opcao("recorde", eu.t); } setTimeout(() => { if (dentro) diz(t); }, 1600);
    }
    function pular() { if (!sou() || sim || !vezDe() || !vezDe().id) return; const j = vezDe(), antes = quadros(j.b); let q = antes; while (q.atual === antes.atual) { j.b.push(0); q = quadros(j.b); } proximo(q, antes, 0); difundir(); mostrar(); }

    /* ---- o que chega dos amigos: tudo conferido ---- */
    function lerEstado(m, id) {
        if (!Array.isArray(m.j) || !m.j.length || m.j.length > 4 || !Number.isInteger(m.v) || !m.j[m.v] || !Number.isInteger(m.m) || m.m < 0 || m.m > TODOS) return null; const eu = meuId(), l = [];
        for (const x of m.j) { if (!x || !Array.isArray(x.b) || x.b.length > 21 || !x.b.every(n => Number.isInteger(n) && n >= 0 && n <= 10) || !quadros(x.b)) return null; l.push({ id: x.id === eu ? null : String(x.id).slice(0, 12), n: SalaRede.texto(x.n, 20) || "Amigo", b: x.b.slice() }); } return { dono: id, j: l, vez: m.v, m: m.m };
    }
    function receberEstado(id, m) {
        const n = lerEstado(m, id); if (!n) return; if (jogo && jogo.dono && jogo.dono !== id) return;
        if (sou()) { if (meuId() < id) return difundir(id); if (dentro) diz(JM.amigos.nomeDe(id) + " já está jogando. Toque para entrar na partida."); fechar(true); }   /* duas partidas na mesma pista: vale uma só, a mesma para os dois */
        const aplica = () => {
            depois = null; const velho = jogo; jogo = n; const eu = n.j.some(x => !x.id); if (eu && !dentro && pedi) abrir(); if (!eu && dentro) fechar(true); if (eu) pedi = 0;
            const mudou = velho && n.j.find((x, i) => velho.j[i] && velho.j[i].id === x.id && x.b.length === velho.j[i].b.length + 1), v = mudou && velho.j.find(x => x.id === mudou.id); pousar(n.m, !mudou);
            if (mudou && dentro) { const a = quadros(v.b), q = quadros(mudou.b).q[a.atual]; comentar(mudou, mudou.b[mudou.b.length - 1], q.m[q.m.length - 1]); } if (dentro) { if (acabou()) { if (mudou) fimDeJogo(); } else setTimeout(chamarVez, mudou ? 1900 : 300); } mostrar();
        };
        if (sim) sim.aoFim = aplica; else aplica();
    }
    function doAmigo(id, m) {
        if (m.a === "est") return receberEstado(id, m);
        if (m.a === "fim") { if (jogo && jogo.dono === id) acabouPara(JM.amigos.nomeDe(id) + " fechou a partida."); return; } if (m.a === "nao") { if (pedi) { pedi = 0; mostrarAlerta("A partida já começou. Entre na próxima."); } return; }
        if (!jogo) return; const j = vezDe();
        if (m.a === "lanca") { if (sim || !j || j.id !== id) return; return simular(limpo(m), () => { if (sou()) depois = depois && depois.m !== undefined ? (registrarDe(depois.m), null) : { espera: id }; else depois = () => { }; }); }
        if (!sou()) return;
        if (m.a === "res" && j && j.id === id && Number.isInteger(m.m) && (m.m & ~jogo.m) === 0 && m.m >= 0) { if (sim) depois = { m: m.m }; else if (depois && depois.espera === id) registrarDe(m.m); }
        else if (m.a === "quero") { if (jogo.j.some(x => x.id === id)) return difundir(id); if (jogo.j.length > 3 || !acabou() && jogo.j.some(x => quadros(x.b).atual > 0)) return manda({ a: "nao" }, id); jogo.j.push({ id, n: JM.amigos.nomeDe(id), b: [] }); if (dentro) diz(JM.amigos.nomeDe(id) + " entrou no boliche."); if (jogo.j.every(x => !x.b.length || quadros(x.b).atual === 10)) { for (const x of jogo.j) x.b = []; jogo.vez = 0; jogo.m = TODOS; arrumar(); } difundir(); mostrar(); }
        else if (m.a === "saio") saiu(id);
    }
    function registrarDe(m) { depois = null; registrar(m); }
    function saiu(id) {
        if (!jogo) return; if (id === null) { if (jogo.dono) acabouPara(""); else { jogo.j = jogo.j.filter(x => !x.id); if (!jogo.j.length) jogo = null; else { jogo.vez = 0; const q = quadros(jogo.j[0].b); if (q.cheio) jogo.m = TODOS; arrumar(); } mostrar(); } return; }
        if (jogo.dono === id) return acabouPara(JM.amigos.nomeDe(id) + " saiu do boliche."); if (!sou()) return; const i = jogo.j.findIndex(x => x.id === id); if (i < 0) return; const era = i === jogo.vez; jogo.j.splice(i, 1); if (i < jogo.vez) jogo.vez--; if (era) { jogo.vez %= jogo.j.length; jogo.m = TODOS; arrumar(); } if (dentro) diz(JM.amigos.nomeDe(id) + " saiu do boliche."); difundir(); mostrar();
    }
    function acabouPara(t) { const d = dentro; jogo = null; fechar(true); arrumar(); if (d && t) mostrarAlerta(t); }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: PINOS, BOLA, CÂMERA E SOM              */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let pinos = [], bola = null, seta = null, olho = null, vistos = [], chiado = null, rola = null;
    const mundo = p => [P.x + p[0], p[1], p[2]];
    /* põe em pé os pinos da máscara; os caídos somem; os novos descem do alto */
    function pousar(m, ja) { some = ja ? 0 : 1.1; monta = ja ? 1 : 0; vistos = LUGAR.map((_, n) => m >> n & 1); }
    function ruido(dur) { const a = JM.ia.som(); if (!a) return null; if (!chiado) { chiado = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = chiado.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = a.createBufferSource(); s.buffer = chiado; s.loop = !dur; return [a, s]; }
    function estalo(forca) { const a = JM.ia.som(); if (!a || a.state !== "running") return; const t = a.currentTime, g = min(.2, .03 + forca * .03); for (const f of [780, 1240]) { const o = a.createOscillator(), v = a.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(f * (.85 + Math.random() * .3), t); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + .09); o.connect(v).connect(a.destination); o.start(t); o.stop(t + .1); } }
    function rolar(v) {   /* ronco da bola na madeira */
        if (v > 0 && !rola) { const r = ruido(); if (r) { const [a, s] = r, f = a.createBiquadFilter(), g = a.createGain(); f.type = "lowpass"; f.frequency.value = 190; g.gain.value = 0; s.connect(f).connect(g).connect(a.destination); s.start(); rola = { a, s, g }; } }
        if (rola) { if (v > 0) rola.g.gain.setTargetAtTime(min(.5, v * .06), rola.a.currentTime, .05); else { rola.g.gain.setTargetAtTime(0, rola.a.currentTime, .06); rola.s.stop(rola.a.currentTime + .4); rola = null; } }
    }
    function festa() { const a = JM.ia.som(); if (!a) return; [523, 659, 784, 1047].forEach((f, i) => { const t = a.currentTime + i * .11, o = a.createOscillator(), v = a.createGain(); o.type = "triangle"; o.frequency.value = f; v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(.13, t + .02); v.gain.exponentialRampToValueAtTime(.0001, t + .32); o.connect(v).connect(a.destination); o.start(t); o.stop(t + .34); }); }
    const LARGA = { p: [P.x, 1.45, P.falta + 1.75], pit: -.23 }, AO_LADO = { p: [P.x + 1.15, 1.75, P.falta + .2], pit: -.2, yaw: .09 };
    /* de onde se vê durante o jogo (mod_03 pergunta por JM.camera): atrás da bola, e ela é acompanhada até perto dos pinos */
    function camera() {
        if (!dentro || JM.emVR) return null; const base = minhaVez() || sim || vezDe() && !vezDe().id ? LARGA : AO_LADO, z = sim ? sim.bola.p[2] : some > 0 || depois ? P.fundo : null, longe = z === null ? 0 : clamp((P.falta - .9 - z) / 4, 0, 1);
        const p = longe ? mix3(base.p, [P.x, 1.35, max(z + 2.7, P.pino + 2.35)], longe) : base.p, pit = base.pit - .08 * longe, yaw = (base.yaw || 0) * (1 - longe); if (!olho) olho = { p, pit, yaw }; return { p: olho.p, q: qMul(qAxis(Y, olho.yaw), qAxis(X, olho.pit)), quer: { p, pit, yaw } };
    }
    const FORA = trs([0, -20, 0]);
    function animar(dt) {
        if (dentro) {
            const l = lugarMeu(); if (noVR ? JM.vr.fora(vr) : JM.emVR || JM.cenario !== "salao" || hypot(JM.cam.p[0] - l[0], JM.cam.p[2] - l[1]) > .6) sair(); else { const c = camera(); if (c) { const k = 1 - Math.exp(-dt * (sim ? 7 : 3.5)); olho.p = mix3(olho.p, c.quer.p, k); olho.pit += (c.quer.pit - olho.pit) * k; olho.yaw += (c.quer.yaw - olho.yaw) * k; } }
        }
        if (sim) {
            resto = min(.1, resto + dt); while (resto >= H && !sim.acabou) { passo(sim); resto -= H; } if (JM.cenario === "salao") { sim.sons.slice(0, 3).forEach(([t, f]) => t === "pino" ? estalo(f) : estalo(.4)); rolar(sim.bola.fim ? 0 : hypot(sim.bola.v[0], sim.bola.v[2])); } sim.sons.length = 0;
            for (const o of sim.pinos) pinos[o.n].M = o.fora ? FORA : trs(mundo(sub(o.p, qRot(o.q, [0, CM, 0]))), o.q); bola.M = sim.bola.fim ? FORA : trs(mundo(sim.bola.p), sim.bola.giro); seta.oculto = true;
            if (sim.acabou) { rolar(0); const s = sim; sim = null; volta = 1.4; s.aoFim(sobrou(s)); mostrar(); } return;
        }
        if (some > 0) { some -= dt; if (some <= 0) monta = .0001; } else if (monta > 0) {   /* os caídos já foram varridos; os que faltam descem */
            monta = min(1, monta + dt / .7); const y = (1 - monta) ** 2 * 1.1; LUGAR.forEach((l, n) => { pinos[n].M = vistos[n] ? trs(mundo([l[0], P.topo + (pinos[n].pe && monta < 1 ? 0 : y), l[2]])) : FORA; }); if (monta >= 1) { monta = 0; pinos.forEach((p, n) => { p.pe = !!vistos[n]; }); }
        }
        volta = max(0, volta - dt); const v = minhaVez() && some <= 0 && !volta; bola.M = dentro && v ? noVR ? trs([P.x, 1 + .02 * Math.sin(performance.now() / 400), P.falta + .5]) : trs(mundo([bolaX, P.topo + RB, P.falta - .2])) : FORA; seta.oculto = !v; if (v) seta.M = trs(mundo([bolaX, P.topo + .004, P.falta - .45]));
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: DEDO, TECLADO, PLACAR E REGISTRO       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const pronto = () => minhaVez() && some <= 0 && !volta;
    /* pts = [ms, x, y]; devolve o lançamento, ou null se não foi um deslize para cima */
    function doDeslize(pts, alt) {
        const n = pts.length - 1, solto = pts[n][0]; pts = pts.filter((p, i) => !i || p[1] !== pts[i - 1][1] || p[2] !== pts[i - 1][2]); const f = pts[pts.length - 1]; if (pts.length < 2 || solto - f[0] > 400) return null;   /* parou o dedo antes de soltar */
        /* velocidade nos últimos 160 ms; em celular lento chegam poucos pontos, então valem pelo menos os três últimos trechos */
        const i = pts[max(0, min(pts.length - 4, pts.findIndex(p => f[0] - p[0] < 160)))], vel = (i[2] - f[2]) / alt / max(.016, (f[0] - i[0]) / 1000); let k = pts.length - 1; while (k > 0 && pts[k - 1][2] >= pts[k][2]) k--; const total = (pts[k][2] - f[2]) / alt; if (total < .05 || total < .2 && vel < .35) return null; const s = pts.slice(k), a = s[0], m = s[s.length >> 1], ang = (p, q) => Math.atan2(q[1] - p[1], max(1, p[2] - q[2])), curva = s.length > 4 ? ang(m, f) - ang(a, m) : 0;
        return { x: bolaX, g: clamp(ang(a, f) * .12, -.09, .09), v: clamp(3.6 + vel * 1.9, 4.5, 9.5), e: abs(curva) < .12 ? 0 : clamp(curva * 1.1, -1, 1) };
    }
    function ligarDedo() {
        const cv = JM.cv; let id = null, pts = [], x0 = 0;
        cv.addEventListener("pointerdown", e => { if (!dentro || JM.emVR) return; e.stopImmediatePropagation(); if (id !== null) return; id = e.pointerId; try { cv.setPointerCapture(id); } catch (x) { } JM.ia.som(); pts = [[e.timeStamp, e.clientX, e.clientY]]; x0 = bolaX; }, true);
        cv.addEventListener("pointermove", e => { if (!dentro) return; e.stopImmediatePropagation(); if (e.pointerId !== id) return; pts.push([e.timeStamp, e.clientX, e.clientY]); if (!pronto()) return; const a = pts[0], dx = e.clientX - a[1], sobe = a[2] - e.clientY; if (sobe < 26) { const w = .9 * cv.clientHeight / 2 / Math.tan(.55); bolaX = clamp(x0 + dx / w * 2.2, -.42, .42); } }, true);
        for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, e => { if (e.pointerId !== id) return; id = null; if (!dentro) return; e.stopImmediatePropagation(); if (n === "pointercancel" || !pronto()) return; pts.push([e.timeStamp, e.clientX, e.clientY]); const l = doDeslize(pts, cv.clientHeight); if (l) lancar(l); else if (hypot(e.clientX - pts[0][1], e.clientY - pts[0][2]) < 10) diz("Arraste para os lados para mirar e deslize rápido para cima para lançar."); }, true);
        addEventListener("keydown", e => { if (!dentro || JM.emVR || !document.body.classList.contains("jogando") || !pronto()) return; if (e.code === "ArrowLeft" || e.code === "ArrowRight") bolaX = clamp(bolaX + (e.code === "ArrowLeft" ? -.03 : .03), -.42, .42); else if (e.code === "Space" && !e.repeat) { e.preventDefault(); lancar({ x: bolaX, g: 0, v: 7, e: 0 }); } });
    }
    const lugarMeu = () => { const i = max(0, jogo ? jogo.j.findIndex(j => !j.id) : 0), v = !vezDe() || !vezDe().id; return v ? [P.x, P.falta + .75] : [P.x + 1.7 + i * .7, P.falta + 1]; };   /* onde o corpo fica, para os amigos verem */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: NO VR (mod_37 cuida das mãos)          */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* o lugar da mão ao soltar é onde a bola entra na pista; a velocidade dela dá a força e a direção */
    function daMao(p, v) { const f = -v[2]; if (f < .7) return null; return { x: clamp(p[0] - P.x, -.42, .42), g: clamp(Math.atan2(v[0], f) * .45, -.09, .09), v: clamp(3.8 + f * 1.45, 4.5, 9.5), e: 0 }; }
    const vr = {
        centro: [P.x + .5, P.falta + 1], raio: 3.6, pegar: () => pronto(), mexer(h, p) { bola.M = trs(p); bolaX = clamp(p[0] - P.x, -.42, .42); },
        soltar(h, v, p) { if (!pronto()) return; const l = daMao(p, v); if (l) lancar(l); else diz("Mais força: jogue a mão para a frente e solte."); },
        placar() { if (!jogo) return null; return { p: [P.x, 2.45, -5.6], giro: 0, esc: 1.5, t: "Boliche", l: jogo.j.map((j, i) => { const q = quadros(j.b); return (i === jogo.vez && !acabou() ? "▶ " : "") + (j.id ? j.n : "Você") + ": " + q.total + (q.atual < 10 ? "  (rodada " + (q.atual + 1) + ")" : "  (fim)"); }) }; },
        botoes: () => gid("bol-mais").hidden ? [] : [{ t: gid("bol-mais").textContent, faz: () => gid("bol-mais").click() }]
    };
    function abrir() { dentro = true; olho = null; noVR = !!JM.emVR; if (noVR) { JM.vr.entrar(vr, [P.x, P.falta + 1.05], 0); mostrar(); setTimeout(chamarVez, 900); return; } JM.preso = true; JM.camera = camera; document.body.classList.add("bolando"); const l = lugarMeu(); JM.cam.p = [l[0], JM.cam.p[1], l[1]]; JM.cam.yaw = 0; JM.cam.pit = 0; JM.cam.fixa = null; JM.tela.esconder(true); mostrar(); setTimeout(chamarVez, 200); }
    /* deixa de jogar; calado = sem avisar os amigos */
    function fechar() { if (!dentro) return mostrar(); dentro = false; JM.vr.sair(vr); JM.preso = false; JM.camera = null; olho = null; document.body.classList.remove("bolando"); mostrar(); }
    function sair() { const d = jogo && jogo.dono; if (sou()) { manda({ a: "fim" }); jogo = null; } else if (d) { manda({ a: "saio" }, d); jogo.j = jogo.j.filter(x => x.id); if (!jogo.j.length) jogo = null; else jogo.vez = min(jogo.vez, jogo.j.length - 1); } rolar(0); fechar(); arrumar(); }
    function usar() { if (dentro) return; JM.ia.som(); if (jogo && jogo.dono) { pedi = performance.now(); manda({ a: "quero" }, jogo.dono); return diz("Pedindo para entrar na partida…"); } comecar(); abrir(); }
    function deNovo() { if (!sou()) return; for (const j of jogo.j) j.b = []; jogo.vez = 0; jogo.m = TODOS; arrumar(); difundir(); mostrar(); chamarVez(); }
    let marca = "";
    function mostrar() {
        const cx = gid("bol"); cx.hidden = !dentro; if (!dentro || !jogo) { marca = ""; return; } const l = lugarMeu(); if (!noVR) JM.cam.p = [l[0], JM.cam.p[1], l[1]]; const fim = acabou(), outro = vezDe() && vezDe().id, k = JSON.stringify([jogo.j, jogo.vez, fim, !!sim]); if (k === marca) return; marca = k; const t = gid("bol-placar"); t.textContent = "";
        const el = (n, c, x) => { const e = document.createElement(n); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
        jogo.j.forEach((j, i) => { const q = quadros(j.b), r = el("tr", i === jogo.vez && !fim ? "vez" : ""), n = el("th", "", j.id ? j.n : jogo.j.length > 1 ? "Você" : ""); n.scope = "row"; if (jogo.j.length > 1) r.append(n); q.q.forEach((x, f) => { const c = el("td", f === q.atual ? "agora" : ""); c.append(el("i", "", x.m.join(" ")), el("b", "", x.t === null ? "" : x.t)); r.append(c); }); r.append(el("td", "tot", q.total)); t.append(r); });
        const b = gid("bol-mais"); b.hidden = !(fim ? sou() : sou() && outro); b.textContent = fim ? "Jogar de novo" : "Pular a vez"; b.onclick = fim ? deNovo : pular;
    }
    JM.boliche = {
        usar, doAmigo, saiu, entrou(id) { difundir(id); }, get jogando() { return dentro; }, get comAmigos() { return !!jogo && jogo.j.length > 1; }, texto: () => jogo && jogo.dono ? "Entrar no boliche" : "Jogar boliche",
        /* para os testes */ daMao, vr, quadros, novaJogada, passo, sobrou, doDeslize, lancar, sair, limpo, get estado() { return { jogo, dentro, sim: !!sim, pronto: pronto(), some, volta }; }
    };
    JM.registrar("boliche", 91, async function () {
        const pino = JM.mesh(b => { b.mat(0xe8dcc0, .35).lathe([0, 0, 0], Y, [[0, .026], [.05, .042], [.12, .056], [.2, .04], [.26, .022], [.3, .028], [.345, .03], [.375, .012]], 16); b.mat(0xb02030, .4).cyl([0, .255, 0], [0, .27, 0], .0245, .025, 14, 0); }); pinos = LUGAR.map(l => JM.adicionar(pino, trs(mundo([l[0], P.topo, l[2]])), { nome: "boliche", cen: "salao", pe: true }));
        bola = JM.adicionar(JM.mesh(b => { b.mat(0x6a35c8, .12, .1).ball([0, 0, 0], RB, 24); b.mat(0x140a20, .8); for (const [x, z] of [[-.022, -.01], [.022, -.01], [0, .036]]) b.ball([x, RB * .93, z], .013, 8); }), FORA, { nome: "boliche", cen: "salao" });
        seta = JM.adicionar(JM.mesh(b => { b.mat(0x4ac0ff, .5, 0, 0, .9); for (let i = 0; i < 4; i++) b.at([0, 0, -i * .42], qAxis(X, -PI / 2), b => b.ext([[-.05, 0], [0, .05], [.05, 0], [.05, .05], [0, .1], [-.05, .05]], .003)); }), FORA, { nome: "boliche", cen: "salao", oculto: true });
        ligarDedo(); gid("bol-sair").onclick = () => JM.menu.sairDoJogo(); JM.ganchos.push(animar);
    });
})();
