/* =====================================================================
   salamagia — mod_45_corrida.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Corrida de cavalos na pista da área externa: VOLTAS voltas, saindo do pórtico. Sozinho, contra dois cavaleiros; com amigos na sala, contra eles.
   Fases: fora -> espera (só com amigos: a largada fica aberta) -> conta (3, 2, 1) -> corre -> fim -> fora.
   - Todos têm a mesma velocidade máxima (TOPO), no Quest e no celular. Fora da pista o cavalo fica lento; cenoura dá impulso; lama atrasa.
   - Lugar na pista: s = metros ao longo da curva JM.fora.PISTA, procurado só perto do lugar anterior: cortar caminho não conta.
   - Os rivais usam os cavalos que sobram no estábulo (modo "corre" no mod_43) e ficam um pouco mais rápidos a cada vitória (opção "corrida").
   - Amigos, mensagens "cr": "chama" (largada aberta) · "quero" (pede vaga) · "vaga" / "cheia" · "vai" (todos largam) · "eu" (metros e tempo de cada um) · "sai".
     Quem chama distribui as vagas e os cavalos. Cada aparelho mede o próprio tempo.
   Uso: JM.corrida.usar()   .perto()   .ritmo(v, maximo)   .sair()   .doAmigo(id, m)   .saiu(id)
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl || !JM.fora || !JM.cavalos) return;
    const { M, T } = JM, { PI, sin, cos, min, max, abs, hypot, clamp, add, sub, mul, len, mix3, qAxis, qMul, trs, X, Y, Z } = M, floor = Math.floor, gid = i => document.getElementById(i);
    const VOLTAS = 2, TOPO = 7.5, LARGA = [0, -2, 2], ESPERA = 25, NOMES = ["Cavaleiro Bento", "Dama Rosa"], ouro = "#f5d27a";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: A PISTA EM METROS                      */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const P = JM.fora.PISTA, SO = [0]; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; SO.push(SO[i] + hypot(b[0] - a[0], b[1] - a[1])); }
    const L = SO[P.length], volta = s => ((s % L) + L) % L, curta = d => d - L * Math.round(d / L);
    /* s -> [x, z, rumo], com desvio para o lado */
    function ponto(s, lado) { s = volta(s); let a = 0, b = P.length; while (b - a > 1) { const m = (a + b) >> 1; if (SO[m] <= s) a = m; else b = m; } const p = P[a], q = P[(a + 1) % P.length], c = max(1e-6, SO[a + 1] - SO[a]), k = (s - SO[a]) / c, dx = (q[0] - p[0]) / c, dz = (q[1] - p[1]) / c; return [p[0] + (q[0] - p[0]) * k - dz * (lado || 0), p[1] + (q[1] - p[1]) * k + dx * (lado || 0), Math.atan2(dx, dz)]; }
    /* o lugar da pista mais perto de (x, z), até `raio` metros de s0: { s, d } */
    function acha(x, z, s0, raio) { let bs = 0, bd = 1e9; for (let i = 0; i < P.length; i++) { if (raio && abs(curta(SO[i] - s0)) > raio) continue; const p = P[i], q = P[(i + 1) % P.length], ax = q[0] - p[0], az = q[1] - p[1], k = clamp(((x - p[0]) * ax + (z - p[1]) * az) / (ax * ax + az * az || 1), 0, 1), d = hypot(p[0] + ax * k - x, p[1] + az * k - z); if (d < bd) { bd = d; bs = SO[i] + (SO[i + 1] - SO[i]) * k; } } return { s: bs, d: bd }; }
    const S0 = acha(35.8, -5.7).s, GRADE = -2.6;   /* linha de largada; os cavalos ficam GRADE metros antes dela */
    /* cenouras e lama: [metros depois da largada, lado]. Iguais para todos */
    const CENOURAS = [[22, 1.5], [47, -1.6], [74, 0], [98, 1.7], [121, -1.4], [146, 1.2], [170, -1.7], [193, .4], [214, 1.5]].filter(c => c[0] < L - 8), LAMA = [[35, -.9], [61, 1.4], [87, -1.3], [110, .9], [134, -.6], [158, .4], [182, 1.2], [204, -1.2]].filter(c => c[0] < L - 8);

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: ENTRAR, LARGAR E SAIR                  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let fase = "fora", vaga = 0, dono = null, t = 0, tempo = 0, prog = 0, impulso = 0, preso = 0, longe = 0, errado = 0, ultimo = 0, tEnvio = 0, tChama = 0, colocar = null, chamado = null, meuFim = 0, resultado = "", conta = "", tConta = 0, confere = 0;
    const outros = new Map(), rivais = [], pegas = new Map();   /* outros: id -> { vaga, s, f }; rivais: { c, s, lado, quer, k, f, nome }; pegas: cenoura -> volta em que peguei */
    const C = JM.cavalos, manda = (m, id) => { if (JM.amigos.quantos) JM.amigos.enviar(Object.assign({ t: "cr" }, m), id); }, nas = () => fase !== "fora", ativa = () => fase === "espera" || fase === "conta" || fase === "corre";
    const relogio = s => floor(s / 60) + ":" + String((s % 60).toFixed(1)).padStart(4, "0"), melhor = () => (JM.opcoes.corrida.tempo || 0) / 10, vitorias = () => JM.opcoes.corrida.vitorias || 0, guarda = o => JM.opcao("corrida", Object.assign({}, JM.opcoes.corrida, o));
    function som(f, ate, d, tipo, g) { const a = JM.ia.som(); if (!a || a.state !== "running") return; const q = a.currentTime, o = a.createOscillator(), v = a.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, q); o.frequency.exponentialRampToValueAtTime(ate, q + d); v.gain.setValueAtTime(g, q); v.gain.exponentialRampToValueAtTime(.0001, q + d); o.connect(v).connect(a.destination); o.start(q); o.stop(q + d + .02); }
    const pulso = (f, d) => { if (JM.emVR) for (const l of ["left", "right"]) JM.pulso(l, f, d); };
    function mostrar() { gid("cor").hidden = !nas(); document.body.classList.toggle("correndo", nas()); marca = ""; if (JM.menu.atualizar) JM.menu.atualizar(); }
    const livre = i => { const c = C.CAV[i]; return c && c.modo !== "monta" && c.modo !== "corre"; }, ocupados = () => new Set([...outros.values()].map(o => o.cav));
    /* leva a pessoa para a vaga v, no cavalo i */
    function naGrade(v, i) {
        vaga = v; prog = GRADE; meuFim = tempo = impulso = preso = longe = errado = 0; pegas.clear(); const m = C.montado;
        if (m && C.CAV.indexOf(m) !== i) C.descer(true, true); colocar = { i, t: 0 }; if (JM.cenario !== "fora" || !C.montado) { JM.cenarios.ir("corrida"); } JM.tela.esconder(true); if (JM.armas.sacada) JM.armas.sacar(false);
    }
    /* quando a viagem acaba: põe o cavalo na vaga e a pessoa em cima */
    function assentar(dt) {
        const o = colocar, c = C.CAV[o.i]; if ((o.t += dt) > 8) { colocar = null; return sair("Não deu para chegar à largada. Tente de novo."); } if (JM.cenario !== "fora" || JM.emVR && JM.loco.viajando) return;
        const [x, z, a] = ponto(S0 + GRADE, LARGA[vaga]); if (c === C.montado || livre(o.i)) { colocar = null; const ja = c === C.montado; Object.assign(c, { x, z, a, v: 0, fase: 0 }); if (!ja) C.montar(c); else if (JM.emVR) JM.loco.ir(x, z, a + PI); else { JM.cam.p = [x, JM.cam.p[1], z]; JM.cam.yaw = a + PI; } JM.aviso(!JM.emVR ? "Na largada, empurre a alavanca para a frente e guie o cavalo pela pista." : [...JM.maos.values()].some(h => h.dedo) ? "Na largada, feche a mão e toque o polegar no indicador: o cavalo segue a mira." : "Na largada, guie com a alavanca esquerda. O galope é automático."); } else { const l = C.CAV.findIndex((q, i) => livre(i) && !ocupados().has(i)); if (l < 0) { colocar = null; return sair("Os cavalos estão todos ocupados."); } o.i = l; }
    }
    const meuCavalo = () => { if (C.montado) return C.CAV.indexOf(C.montado); const usados = ocupados(); return C.CAV.findIndex((c, i) => livre(i) && !usados.has(i)); };
    const impedido = () => JM.campo.lutando ? "Termine a luta primeiro." : JM.batalha.lutando || JM.arena.lutando || JM.arena.rival ? "Termine o jogo atual primeiro." : "";
    /* o botão: entra na corrida do amigo, larga já, ou abre uma corrida */
    function usar() {
        if (fase === "espera") { if (dono === null) largar(); return; } if (nas() && fase !== "fim") return; const x = impedido(); if (x) return JM.aviso(x); if (fase === "fim") limpar();
        if (chamado) { manda({ a: "quero", c: C.montado ? C.CAV.indexOf(C.montado) : -1 }, chamado.id); JM.aviso("Entrando na corrida…"); return; }
        const i = meuCavalo(); if (i < 0) return JM.aviso("Os cavalos estão todos ocupados."); dono = null; outros.clear();
        if (JM.amigos.quantos) { fase = "espera"; t = ESPERA; tChama = 0; } else { fase = "conta"; t = 4.6; } naGrade(0, i); if (fase === "conta") porRivais(i); mostrar();
    }
    function porRivais(meu) {
        rivais.length = 0; let n = 0; for (let i = 0; i < C.CAV.length && n < 2; i++) { const c = C.CAV[i]; if (i === meu || c.modo !== "casa") continue; const k = min(n ? 1.04 : 1.1, (n ? .86 : .92) + .02 * vitorias()), lado = LARGA[n + 1]; Object.assign(c, { modo: "corre", meu: false, de: null, alvo: null, v: 0 }); rivais.push({ c, s: GRADE, lado, quer: lado, k, f: 0, nome: NOMES[n], fuga: 0 }); n++; } arrumarRivais(0);
    }
    function largar() { if (!outros.size) { fase = "conta"; t = 4; porRivais(meuCavalo()); manda({ a: "sai" }); } else { fase = "conta"; t = 4; manda({ a: "vai", l: [[JM.amigos.eu, vaga], ...[...outros].map(([id, o]) => [id, o.vaga])] }); } mostrar(); }
    function soltarRivais() { for (const r of rivais) if (r.c.modo === "corre") Object.assign(r.c, { modo: "volta", t: 0, fase: 0, para: 0 }); rivais.length = 0; }
    function limpar() { soltarRivais(); outros.clear(); fase = "fora"; dono = null; colocar = null; resultado = conta = ""; confere = 0; mostrar(); }
    function sair(txt) { if (!nas()) return; if (fase !== "fim") manda({ a: "sai" }); limpar(); if (typeof txt === "string") JM.aviso(txt); }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: CORRER                                 */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* sozinho, abrir a telinha ou o menu pausa */
    const pausa = () => !outros.size && fase !== "espera" && (!gid("tela").classList.contains("mini") || !JM.emVR && !document.body.classList.contains("jogando"));
    /* a velocidade que o meu cavalo pode ter agora (mod_43 pergunta a cada passo); maximo = o maior v que o jeito de guiar pede */
    function ritmo(v, maximo) { if (fase === "espera" || fase === "conta" || pausa()) return 0; if (fase !== "corre" || v < 0) return v; return min(1, v / maximo) * TOPO * (preso > 0 ? .5 : longe > 3.5 ? .55 : impulso > 0 ? 1.28 : 1); }
    /* 1 = na frente. Quem já chegou vale pelo tempo */
    const todos = () => [{ eu: true, nome: "Você", s: prog, f: meuFim }, ...rivais.map(r => ({ nome: r.nome, s: r.s, f: r.f })), ...[...outros].map(([id, o]) => ({ nome: JM.amigos.nomeDe(id), s: o.s, f: o.f }))].sort((a, b) => a.f && b.f ? a.f - b.f : a.f ? -1 : b.f ? 1 : b.s - a.s);
    const lugar = () => todos().findIndex(o => o.eu) + 1;
    function correr(dt) {
        const c = C.montado; if (!c) return sair("Você desceu do cavalo e saiu da corrida."); tempo += dt; impulso = max(0, impulso - dt); preso = max(0, preso - dt);
        const a = acha(c.x, c.z, volta(S0 + prog), 14); longe = a.d; if (a.d < 9) { const d = curta(a.s - volta(S0 + prog)); prog += d; } else if (errado <= 0) { errado = 3; JM.aviso("Volte para a pista."); }
        /* sentido errado */
        errado -= dt; const rumo = ponto(S0 + prog)[2], dif = cos(rumo - c.a); if (errado <= 0 && c.v > 2 && dif < -.4) { errado = 3; JM.aviso("Você está indo no sentido errado."); }
        const v = floor(prog / L), m = prog - v * L; if (prog > 0) {
            CENOURAS.forEach(([s, l], i) => { if (abs(m - s) > 1.6 || pegas.get(i) === v) return; const p = ponto(S0 + s, l); if (hypot(p[0] - c.x - sin(c.a) * .8, p[1] - c.z - cos(c.a) * .8) < 1.35) { pegas.set(i, v); impulso = 2.2; preso = 0; som(500, 1200, .22, "triangle", .12); pulso(.5, 60); } });
            for (const [s, l] of LAMA) if (abs(m - s) < 1.6 && impulso <= 0) { const p = ponto(S0 + s, l); if (hypot(p[0] - c.x, p[1] - c.z) < 1.05) { if (preso <= 0) { som(160, 60, .25, "sawtooth", .07); pulso(.3, 90); } preso = .35; } }
        }
        if (v > ultimo && v < VOLTAS) { ultimo = v; dizer("Última volta!"); som(660, 660, .2, "square", .05); }
        if (prog >= VOLTAS * L) chegar();
    }
    const dizer = x => { conta = x; tConta = 1.8; marca = ""; };
    function chegar() {
        meuFim = max(.1, tempo); fase = "fim"; t = 15; manda({ a: "eu", s: +prog.toFixed(1), f: +meuFim.toFixed(2) }); if (!outros.size) return premiar(); resultado = "Chegou"; dizer("Chegou!"); confere = 1.5; mostrar();
    }
    /* com amigos, espera um instante: se os dois chegaram quase juntos, o tempo do outro ainda está a caminho */
    function premiar() {
        const l = lugar(), n = todos().length, rec = !melhor() || Math.round(meuFim * 10) < JM.opcoes.corrida.tempo;
        const P = n < 2 ? [] : l === 1 ? [["ouro", 2], ["dourado", 1]] : l === 2 ? [["prata", 2]] : [["ferro", 1]]; if (rec) { P.push(["safira", 1]); guarda({ tempo: Math.round(meuFim * 10) }); } if (l === 1 && rivais.length) guarda({ vitorias: min(99, vitorias() + 1) });
        const m = Object.assign({}, JM.opcoes.mochila); for (const [q, k] of P) m[q] = min(999, (m[q] || 0) + k); JM.opcao("mochila", m);
        resultado = l + "º lugar"; dizer(l === 1 && n > 1 ? "Você venceu!" : resultado); tConta = 6; [523, 659, 784, l === 1 ? 1047 : 784].forEach((f, i) => setTimeout(() => som(f, f, .25, "triangle", .12), i * 130)); pulso(.8, 200);
        JM.aviso(resultado + " em " + relogio(meuFim) + "." + (rec ? " Seu melhor tempo!" : "") + (P.length ? " Ganhou: " + P.map(([q, k]) => k + " " + JM.coleta.TIPOS[q][0].toLowerCase()).join(", ") + "." : "")); mostrar();
    }
    function arrumarRivais(dt) {
        const eu = C.montado; for (const r of rivais) {
            const c = r.c; if (c.modo !== "corre") { r.k = 0; continue; } let v = 0;
            if (fase === "corre" || fase === "fim" && !r.f) { v = TOPO * r.k * (1 + .05 * sin(r.s * .11 + r.k * 40)); const d = prog - r.s; v *= clamp(1 + d * .003, .95, 1.05); }
            c.v += clamp(v - c.v, -9 * dt, 4.5 * dt); r.s += c.v * dt; const falta = r.s >= VOLTAS * L;
            /* desvia de quem está na frente */
            r.fuga -= dt; if (eu && r.fuga <= 0) { const e = acha(eu.x, eu.z, volta(S0 + r.s), 8), f = curta(e.s - volta(S0 + r.s)), q = ponto(S0 + r.s + f), le = -(eu.x - q[0]) * cos(q[2]) + (eu.z - q[1]) * sin(q[2]); if (f > 0 && f < 6 && abs(le - r.quer) < 1.5) { r.quer = le > 0 ? le - 2 : le + 2; r.quer = clamp(r.quer, -2.3, 2.3); r.fuga = 1; } }
            r.lado += clamp(r.quer - r.lado, -1.3 * dt, 1.3 * dt) * min(1, c.v / 3); const [x, z, a] = ponto(S0 + r.s, r.lado); c.x = x; c.z = z; c.a = a;
            if (falta && !r.f) { r.f = tempo; marca = ""; Object.assign(c, { modo: "volta", t: 0, fase: 0, para: 0 }); }
        }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: AMIGOS                                 */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function doAmigo(id, m) {
        const n = JM.amigos.nomeDe(id);
        if (m.a === "chama") { if (fase === "espera" && dono === null) { if (String(id) < String(JM.amigos.eu) && !outros.size) { const i = C.montado ? C.CAV.indexOf(C.montado) : -1; limpar(); chamado = { id, t: 6 }; manda({ a: "quero", c: i }, id); } return; } if (nas() && fase !== "fim") return; const novo = !chamado || chamado.id !== id; chamado = { id, t: 6 }; if (novo) { JM.aviso("🐎 " + n + " abriu uma corrida de cavalos. " + (JM.emVR ? "Abra a telinha e toque em Correr." : "Toque no botão para entrar.")); som(523, 784, .3, "triangle", .1); } return; }
        if (m.a === "quero") { if (fase !== "espera" || dono !== null) return; let o = outros.get(id); if (!o) { const vs = new Set([vaga, ...[...outros.values()].map(o => o.vaga)]), v = [0, 1, 2].find(k => !vs.has(k)), us = ocupados(); us.add(C.montado ? C.CAV.indexOf(C.montado) : colocar ? colocar.i : -1); const cav = Number.isInteger(m.c) && C.CAV[m.c] && !us.has(m.c) ? m.c : C.CAV.findIndex((c, i) => livre(i) && !us.has(i)); if (v === undefined || cav < 0) return manda({ a: "cheia" }, id); o = { vaga: v, cav, s: GRADE, f: 0 }; outros.set(id, o); JM.aviso(n + " entrou na corrida."); t = min(t, 9); marca = ""; } return manda({ a: "vaga", v: o.vaga, c: o.cav }, id); }
        if (m.a === "vaga") { if (!chamado || chamado.id !== id || !LARGA[m.v] && m.v !== 0 || !C.CAV[m.c] || nas() && fase !== "fim" || impedido()) return; if (nas()) limpar(); chamado = null; dono = id; outros.clear(); outros.set(id, { vaga: 0, s: GRADE, f: 0, cav: -1 }); fase = "espera"; t = 60; naGrade(m.v, m.c); mostrar(); return; }
        if (m.a === "cheia") return JM.aviso("Os três cavalos já têm dono nesta corrida.");
        if (m.a === "vai") { if (chamado && chamado.id === id) chamado = null; if (fase !== "espera" || dono !== id || !Array.isArray(m.l)) return; outros.clear(); for (const x of m.l.slice(0, 4)) if (Array.isArray(x) && String(x[0]) !== String(JM.amigos.eu)) outros.set(x[0], { vaga: clamp(x[1] | 0, 0, 2), s: GRADE, f: 0, cav: -1 }); fase = "conta"; t = 4; mostrar(); return; }
        if (m.a === "eu") { const o = outros.get(id); if (o && Number.isFinite(m.s) && Number.isFinite(m.f)) { if (m.f > 0 && !o.f) { marca = ""; if (fase === "corre") JM.aviso(n + " chegou!"); } o.s = m.s; o.f = max(0, m.f); } return; }
        if (m.a === "sai") saiu(id, true);
    }
    function saiu(id, quis) {
        if (chamado && (id === null || chamado.id === id)) chamado = null; if (id === null ? !outros.size : !outros.has(id)) return; const n = id === null ? "Seu amigo" : JM.amigos.nomeDe(id); if (id === null) outros.clear(); else if (!(outros.get(id).f)) outros.delete(id); marca = "";
        if (fase === "espera" && dono !== null && (id === null || id === dono)) return sair(n + " fechou a corrida."); if (ativa() && quis) JM.aviso(n + " saiu da corrida.");
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: PLACAR, BOTÕES E QUADRO A QUADRO       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let marca = "", quadro = null, tex = null, cx = null, lugarQ = null, itC = [], itL = null;
    function linhas() {
        if (fase === "espera") return ["Corrida de cavalos", dono === null ? outros.size ? "Largada em " + Math.ceil(t) + " s" : "Esperando seu amigo: " + Math.ceil(t) + " s" : "Esperando a largada"];
        if (fase === "conta") return [VOLTAS + " voltas", melhor() ? "Seu melhor: " + relogio(melhor()) : "Siga a pista e pegue as cenouras"]; if (fase === "fim") return [resultado + " · " + relogio(meuFim), todos().map((o, i) => (i + 1) + "º " + o.nome).join("  ")];
        const n = todos().length; return ["Volta " + clamp(floor(prog / L) + 1, 1, VOLTAS) + "/" + VOLTAS + " · " + relogio(tempo), (n > 1 ? lugar() + "º de " + n : "") + (preso > 0 ? " · Lama!" : longe > 3.5 ? " · Fora da pista" : impulso > 0 ? " · Impulso!" : "")];
    }
    function pintar() {
        quadro.oculto = !(JM.emVR && nas()); if (!nas()) return; const [a, b] = linhas(), g = fase === "conta" ? t > 1 && t < 4.05 ? String(Math.ceil(t - 1)) : t <= 1 ? "Já!" : "" : conta, k = a.replace(/\.\d/, "") + b + g; if (k !== marca || !JM.emVR && fase === "corre") {
            marca = k; if (gid("cor-a").textContent !== a) gid("cor-a").textContent = a; if (gid("cor-b").textContent !== b) gid("cor-b").textContent = b; if (gid("cor-conta").textContent !== g) gid("cor-conta").textContent = g;
            if (JM.emVR) { const F = "Georgia,serif"; cx.fillStyle = "#150d1c"; cx.fillRect(0, 0, 1024, 256); cx.textBaseline = "middle"; cx.textAlign = "center"; if (g) { cx.fillStyle = ouro; cx.font = "bold 150px " + F; cx.fillText(g, 512, 134, 980); } else { cx.fillStyle = ouro; cx.font = "bold 76px " + F; cx.fillText(a.replace(/\.\d$/, ""), 512, 82, 980); cx.fillStyle = "#f7f2e0"; cx.font = "bold 54px " + F; cx.fillText(b, 512, 184, 980); } tex.atualizar(); }
        }
        if (!quadro.oculto && JM.cabeca) { const h = JM.cabeca, q = add(h.p, add(mul(h.fh, 1.7), [0, .3, 0])); if (!lugarQ || len(sub(q, lugarQ)) > 1) lugarQ = q; lugarQ = mix3(lugarQ, q, .25); const v = sub(h.p, lugarQ); quadro.M = trs(lugarQ, qMul(qAxis(Y, Math.atan2(v[0], v[2])), qAxis(X, -Math.asin(clamp(v[1] / len(v), -1, 1))))); }
    }
    const eu = () => JM.emVR && JM.cabeca ? JM.cabeca.p : JM.cam.p;
    const texto = () => fase === "espera" ? "Largar agora" : chamado ? "Correr com " + JM.amigos.nomeDe(chamado.id) : "Corrida de cavalos", BT = { id: "corrida", t: texto, faz: usar };
    /* o botão de usar (mod_28): convite em qualquer lugar; senão, perto da largada, a pé ou montado */
    function perto() { if (fase === "espera") return dono === null ? BT : null; if (nas() && fase !== "fim") return null; if (chamado) return impedido() || JM.menu.jogoAtual() ? null : BT; if (JM.cenario !== "fora" || impedido()) return null; const p = eu(); return C.montado ? abs(p[0] - 35.75) < 3.7 && p[2] > -8 && p[2] < 0 ? BT : null : hypot(p[0] - JM.BLOCO_LARGADA[0], p[2] - JM.BLOCO_LARGADA[1]) < 2.4 ? BT : null; }
    /* botões da página da telinha */
    function acoes() { if (fase === "espera" && dono !== null || fase === "conta" || fase === "corre") return []; return [{ t: "▶ " + (fase === "espera" || chamado ? texto() : JM.amigos.quantos ? "Chamar para correr" : "Correr"), faz: async () => { if (fase !== "espera" && JM.menu.jogoAtual() && !await JM.menu.sairDoJogo()) return; JM.tela.esconder(true); usar(); } }]; }
    function animar(dt, tt) {
        if (chamado && (chamado.t -= dt) <= 0) chamado = null; if (tConta > 0 && (tConta -= dt) <= 0) { conta = ""; marca = ""; }
        const ver = nas() && JM.cenario === "fora"; itL.oculto = !ver; itC.forEach((it, i) => { const v = floor(prog / L); it.oculto = !ver || pegas.get(i) === v && prog - v * L < CENOURAS[i][0] + 6; if (it.oculto) return; const p = it.lugar; it.M = trs([p[0], 1.45 + .08 * sin(tt * 2 + i), p[1]], qAxis(Y, tt * 1.2 + i)); });
        if (!nas()) return pintar(); if (colocar) { assentar(dt); if (!nas()) return; }
        const parado = pausa();
        if (!colocar && ativa() && !C.montado) sair("Você desceu do cavalo e saiu da corrida."); if (!nas()) return pintar();
        if (!parado && !colocar) {
            if (fase !== "corre") { const a = Math.ceil(t); t -= dt; if (fase === "conta") { if (t <= 0) { fase = "corre"; tempo = 0; ultimo = 0; } else if (Math.ceil(t) !== a && t < 4) { const ja = t <= 1; som(ja ? 880 : 440, ja ? 880 : 440, ja ? .5 : .18, "square", .06); pulso(ja ? .8 : .4, ja ? 160 : 60); } } else if (fase === "espera") { if (t <= 0) dono === null ? largar() : sair("A corrida não começou."); } else if (t <= 0) return limpar(); } else correr(dt);
            if (confere > 0 && (confere -= dt) <= 0) premiar(); if (fase === "fim" && outros.size) for (const o of outros.values()) if (!o.f) t = max(t, 6); if (nas()) arrumarRivais(dt); if (fase === "fim") tempo += dt;
        }
        if (JM.amigos.quantos) { if (fase === "espera" && dono === null && (tChama -= dt) <= 0) { tChama = 1.5; manda({ a: "chama" }); } if ((fase === "corre" || fase === "fim") && outros.size && (tEnvio -= dt) <= 0) { tEnvio = .25; manda({ a: "eu", s: +prog.toFixed(1), f: +meuFim.toFixed(2) }); } }
        pintar();
    }
    const contexto = () => nas() ? "\nO usuário está numa corrida de cavalos na área externa" + (fase === "corre" ? ", em " + lugar() + "º lugar" : "") + ". Torça por ele em uma frase curta. Quem controla a corrida é o jogo, não você." : "";
    JM.corrida = { usar, perto, ritmo, sair, doAmigo, saiu, acoes, contexto, get ativa() { return ativa(); }, get correndo() { return fase === "corre"; }, get jogando() { return nas() && fase !== "fim"; }, get comAmigos() { return outros.size > 0; }, melhor: () => melhor() ? "Seu melhor tempo: " + relogio(melhor()) + ". Vitórias: " + vitorias() + "." : "",
        /* para os testes */ L, S0, ponto, acha, CENOURAS, LAMA, rivais, outros, adiantar(m) { const c = C.montado, p = ponto(S0 + (prog += m)); if (JM.emVR) { JM.rig.p[0] += p[0] - c.x; JM.rig.p[2] += p[1] - c.z; } c.x = p[0]; c.z = p[1]; c.a = p[2]; }, get estado() { return { fase, vaga, t, tempo, prog, lugar: nas() ? lugar() : 0, meuFim, impulso, preso, longe, resultado, chamado: chamado && chamado.id, dono }; } };
    JM.registrar("corrida", 97, async function () {
        const m = JM.mesh(b => { b.mat(0xe8741c, .6, 0, 0, .18).cyl([0, .22, 0], [0, -.38, 0], .13, .012, 12).ball([0, .22, 0], .128, 12); b.mat(0x4aa03a, .8, 0, 0, .1); for (let i = 0; i < 5; i++) { const a = i * 1.257; b.tube([[0, .3, 0], [cos(a) * .07, .45, sin(a) * .07], [cos(a) * .18, .58, sin(a) * .18]], [.02, .03, .006], 5); } });
        itC = CENOURAS.map(([s, l]) => { const p = ponto(S0 + s, l); return Object.assign(JM.adicionar(m, trs([p[0], 1.45, p[1]]), { nome: "cenoura", cen: "fora", oculto: true }), { lugar: p }); });
        itL = JM.adicionar(JM.mesh(b => { LAMA.forEach(([s, l], j) => { const [x, z] = ponto(S0 + s, l), roda = (r, y) => { const q = []; for (let i = 0; i < 16; i++) { const a = -i / 16 * 2 * PI, k = r * (1 + .12 * sin(a * 3 + j) + .07 * cos(a * 5 + j * 2)); q.push([x + cos(a) * k, y, z + sin(a) * k]); } return q; }; b.mat(0x3a2614, .55).poly(roda(1.05, .03), Y); b.mat(0x1e130a, .18).poly(roda(.72, .04), Y); }); }), null, { nome: "lama", cen: "fora", oculto: true });
        const q = document.createElement("canvas"); q.width = 1024; q.height = 256; cx = q.getContext("2d"); tex = JM.canvasTex(q); quadro = JM.adicionar(JM.mesh(b => b.mat(0xffffff, .5, 0, T.cinema).poly([[-.36, -.09, 0], [.36, -.09, 0], [.36, .09, 0], [-.36, .09, 0]], Z, [[0, 1], [1, 1], [1, 0], [0, 0]])), null, { nome: "corrida vr", oculto: true, tex }); JM.ganchos.push(animar); mostrar();
    });
})();
