/* =====================================================================
   salamagia — mod_33_basquete.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Basquete na cesta do salão: 60 segundos para fazer o máximo de pontos, sozinho ou com amigos ao mesmo tempo, no celular ou no VR.
   - No VR: pinça ou gatilho pega a bola; arremessar com a mão e soltar (vr, BLOCO 5). A pessoa fica onde quiser: de perto vale 2, de longe vale 3.
   - Arremesso: deslizar o dedo para cima. A velocidade dá a força, a inclinação dá a direção; perto do certo, o jogo ajuda (AJUDA).
   - Depois de cada cesta a pessoa muda de lugar (PONTOS). De perto vale 2, de longe vale 3; sem encostar no aro nem na tabela, +1.
   - Amigos (mod_21, mensagens t: "bk"): "abre" { s } começou, faltam s segundos · "entra" · "estou" · "ja" começar logo · "arr" { p, v } arremesso
     (só para ver a bola) · "pts" { p } total de cada um · "sai". Cada aparelho conta os próprios pontos.
   Uso: JM.basquete.usar()   .jogando   .sair()   .texto()   .doAmigo(id, m)   .saiu(id)
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M } = JM, { PI, min, max, abs, hypot, sin, cos, add, sub, mul, dot, len, norm, mix3, clamp, qAxis, qMul, qNorm, trs, X, Y, Z, Q0 } = M, gid = i => document.getElementById(i);

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: MEDIDAS E FÍSICA                       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* aro e tabela são do mod_23 (basquete); medidas da sala. DESCE = inclinação com que a bola certa chega ao aro (1 = 45°) */
    const ARO = [9.29, 2.7, -8.15], RA = .2375, TUBO = .014, R = .12, TAB = { x: 9.54, y0: 2.525, y1: 3.575, z: .8 }, H = 1 / 240, G = 9.8, DESCE = 1.25, OLHO = 1.62;
    const PONTOS = [[6.9, -8.15], [7.7, -6.75], [7.7, -9.55], [5.75, -8.15], [6.5, -5.95], [6.55, -10.3]], longe = s => hypot(ARO[0] - s[0], ARO[2] - s[1]), vale = s => longe(s) > 3 ? 3 : 2;
    const TEMPO = 60, AJUDA = { ideal: 1.9, forca: .16, lado: .22 };   /* ideal = alturas de tela por segundo */
    const frente = s => { const d = longe(s); return [(ARO[0] - s[0]) / d, 0, (ARO[2] - s[1]) / d]; }, naMao = s => add([s[0], OLHO - .27, s[1]], mul(frente(s), .95));
    /* f = força (1 = certa); a = desvio para o lado, em radianos */
    const arremesso = (s, f, a) => arremessoDe(naMao(s), frente(s), f, a);
    function arremessoDe(p, u, f, a) {
        const d = hypot(ARO[0] - p[0], ARO[2] - p[2]), h = ARO[1] - p[1], sobe = Math.atan(2 * h / d + DESCE), v = Math.sqrt(G * d * d / (2 * cos(sobe) ** 2 * (d * Math.tan(sobe) - h))) * f, c = cos(a), n = sin(a), w = [u[0] * c - u[2] * n, 0, u[0] * n + u[2] * c]; return { p, v: [w[0] * v * cos(sobe), v * sin(sobe), w[2] * v * cos(sobe)] };
    }
    const novaBola = l => ({ p: l.p.slice(), v: l.v.slice(), q: Q0, t: 0, tocou: false, fez: false, sons: [] });
    function passo(b) {
        const y = b.p[1]; b.t += H; b.v[1] -= G * H; b.p = add(b.p, mul(b.v, H)); const bate = (n, e, f, s) => { const k = dot(b.v, n); if (k >= 0) return; b.v = add(b.v, mul(n, -k * (1 + e))); b.v = add(mul(n, dot(b.v, n)), mul(sub(b.v, mul(n, dot(b.v, n))), f)); if (-k > .35) b.sons.push([s, -k]); };
        if (b.p[0] + R > TAB.x && b.p[0] < TAB.x + .12 && abs(b.p[2] - ARO[2]) < TAB.z + .05 && b.p[1] > TAB.y0 - .05 && b.p[1] < TAB.y1 + .05) { b.p[0] = TAB.x - R; bate([-1, 0, 0], .6, .92, 1); b.tocou = true; }
        const dx = b.p[0] - ARO[0], dz = b.p[2] - ARO[2], l = hypot(dx, dz);
        if (l > 1e-4 && abs(b.p[1] - ARO[1]) < R + TUBO) { const q = [ARO[0] + dx / l * RA, ARO[1], ARO[2] + dz / l * RA], d = sub(b.p, q), k = len(d); if (k < R + TUBO && k > 1e-5) { const n = mul(d, 1 / k); b.p = add(q, mul(n, R + TUBO)); bate(n, .5, .96, 2); b.tocou = true; } }
        if (!b.fez && y > ARO[1] && b.p[1] <= ARO[1] && l < .165) { b.fez = true; b.v = [b.v[0] * .3, b.v[1] * .6, b.v[2] * .3]; b.sons.push([3, 1]); }
        if (b.p[1] < R) { b.p[1] = R; bate(Y, .7, .93, 0); if (b.v[1] < .4) b.v[1] = 0; } if (b.p[0] > 10 - R) { b.p[0] = 10 - R; bate([-1, 0, 0], .5, .9, 0); } if (b.p[2] < R - 10.9) { b.p[2] = R - 10.9; bate(Z, .5, .9, 0); } if (b.p[0] < 4.35 + R && b.p[2] < -5.4) { b.p[0] = 4.35 + R; bate(X, .4, .9, 0); }
        const v = hypot(b.v[0], b.v[2]); if (v > .02) b.q = qNorm(qMul(qAxis([b.v[2] / v, 0, -b.v[0] / v], (b.p[1] > R + .01 ? -3.5 : v / R) * H), b.q));
    }
    /* pts = [ms, x, y] do dedo; null = não foi um arremesso */
    function doDeslize(pts, alt) {
        const solto = pts[pts.length - 1][0]; pts = pts.filter((p, i) => !i || p[1] !== pts[i - 1][1] || p[2] !== pts[i - 1][2]); const f = pts[pts.length - 1]; if (pts.length < 2 || solto - f[0] > 400) return null; const i = pts[max(0, min(pts.length - 4, pts.findIndex(p => f[0] - p[0] < 180)))], sobe = (i[2] - f[2]) / alt; if ((pts[0][2] - f[2]) / alt < .06 || sobe <= 0) return null;
        const vel = sobe / max(.016, (f[0] - i[0]) / 1000), r = vel / AJUDA.ideal, a = Math.atan2(f[1] - i[1], max(1, i[2] - f[2])); return { r, f: clamp(1 + (r - 1) * AJUDA.forca, .84, 1.22), a: abs(a) < .05 ? 0 : clamp(a * AJUDA.lado, -.3, .3) };
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: A PARTIDA                              */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* fase: "fora", "espera" (contagem até t0), "vale" (até t0 + 60 s), "fim". outros = amigos jogando: id -> { n, p } */
    let noVR = false, fase = "fora", t0 = 0, meus = 0, lugar = 0, seguidas = 0, convite = null, sou = false, contou = 0; const outros = new Map(), agora = () => performance.now(), manda = (m, id) => { if (JM.amigos.quantos) JM.amigos.enviar(Object.assign({ t: "bk" }, m), id); }, diz = t => JM.aviso(t), dentro = () => fase !== "fora";
    const faltam = () => max(0, Math.ceil((fase === "espera" ? t0 - agora() : t0 + TEMPO * 1000 - agora()) / 1000));
    function comecar(s) { fase = "espera"; t0 = agora() + s * 1000; meus = seguidas = contou = 0; lugar = 0; bolas.forEach(b => { if (b.meu) b.b = null; }); prontoEm = 0; mostrar(); }
    function entrar() { olho = null; noVR = !!JM.emVR; if (noVR) { JM.vr.entrar(vr, [6.7, -8.15], -PI / 2); return; } JM.preso = true; JM.camera = camera; document.body.classList.add("bolando", "cestando"); JM.cam.fixa = null; irPonto(); JM.tela.esconder(true); }
    function irPonto() { if (noVR) return; const s = PONTOS[lugar], f = frente(s); JM.cam.p = [s[0], JM.cam.p[1], s[1]]; JM.cam.yaw = Math.atan2(-f[0], -f[2]); JM.cam.pit = 0; }
    function usar() {
        if (dentro() && fase !== "fim") return; JM.ia.som(); if (convite && convite.ate > agora() + 500) { const s = (convite.ate - agora()) / 1000; outros.clear(); outros.set(convite.id, { n: JM.amigos.nomeDe(convite.id), p: 0 }); sou = false; comecar(s); entrar(); manda({ a: "entra" }); return diz("Você entrou. Prepare-se!"); }
        if (convite && convite.ate + TEMPO * 1000 > agora()) return diz("Seus amigos já estão jogando. Entre na próxima."); const n = JM.amigos.quantos; outros.clear(); sou = true; comecar(n ? 12 : 3.4); entrar(); if (n) { manda({ a: "abre", s: 12 }); diz("Esperando os amigos entrarem. Toque em “Começar já” se não quiser esperar."); } else diz(noVR ? "Pegue a bola, arremesse com a mão e solte." : "Deslize o dedo para cima para arremessar.");
    }
    function comecarJa() { if (fase !== "espera" || !sou) return; t0 = min(t0, agora() + 3400); manda({ a: "ja" }); mostrar(); }
    function pontuar(b) {
        const v = b.vale + (b.tocou ? 0 : 1); meus += v; seguidas++; diz((b.tocou ? "" : "Sem tocar em nada! ") + "+" + v + " pontos." + (seguidas > 2 ? " " + seguidas + " seguidas!" : "")); manda({ a: "pts", p: meus }); lugar = (lugar + 1) % PONTOS.length; irPonto(); mostrar();
    }
    function acabou() {
        fase = "fim"; const l = [{ n: "Você", eu: true, p: meus }, ...[...outros.values()].map(o => ({ n: o.n, p: o.p }))].sort((a, b) => b.p - a.p); let t = l.length > 1 ? l[0].p === l[1].p ? "Empate com " + l[0].p + " pontos!" : (l[0].eu ? "Você venceu" : l[0].n + " venceu") + " com " + l[0].p + " pontos!" : "Fim! Você fez " + meus + " pontos.";
        if (meus > JM.opcoes.cesta) { JM.opcao("cesta", meus); t += " É o seu recorde!"; } diz(t); apito(); mostrar();
    }
    function sair() { if (!dentro()) return; manda({ a: "sai" }); fase = "fora"; outros.clear(); sou = false; JM.vr.sair(vr); JM.preso = false; JM.camera = null; olho = null; document.body.classList.remove("bolando", "cestando"); mostrar(); }
    /* ---- amigos: tudo conferido ---- */
    const trio = (p, m) => Array.isArray(p) && p.length === 3 && p.every(n => Number.isFinite(n) && abs(n) < m), poe = id => { if (!outros.has(id)) outros.set(id, { n: JM.amigos.nomeDe(id), p: 0 }); mostrar(); };
    function doAmigo(id, m) {
        if (m.a === "abre") { const s = clamp(+m.s || 0, 1, 20); convite = { id, ate: agora() + s * 1000 }; if (fase === "espera") { poe(id); t0 = min(t0, convite.ate); manda({ a: "estou" }, id); } else if (!dentro() || fase === "fim") diz("🏀 " + JM.amigos.nomeDe(id) + " vai jogar basquete. Chegue na cesta e entre!"); }
        else if (m.a === "ja") { if (convite && convite.id === id) convite.ate = min(convite.ate, agora() + 3400); if (fase === "espera" && outros.has(id)) { t0 = min(t0, agora() + 3400); mostrar(); } }
        else if (m.a === "entra") { if (fase === "espera") { poe(id); manda({ a: "estou" }, id); if (sou) diz(JM.amigos.nomeDe(id) + " entrou."); } } else if (m.a === "estou") { if (fase === "espera" || fase === "vale") poe(id); }
        else if (m.a === "arr") { if (trio(m.p, 30) && trio(m.v, 20)) lancarBola({ p: m.p, v: m.v }, false); }
        else if (m.a === "pts") { const o = outros.get(id); if (o && Number.isInteger(m.p) && m.p > o.p && m.p <= o.p + 4 && m.p < 500) { o.p = m.p; mostrar(); } } else if (m.a === "sai") saiu(id);
    }
    function saiu(id) { if (id === null) { outros.clear(); convite = null; } else { if (convite && convite.id === id) convite = null; if (outros.delete(id) && dentro() && fase !== "fim") diz(JM.amigos.nomeDe(id) + " saiu do basquete."); } mostrar(); }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: BOLAS, CÂMERA E SOM                    */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const FORA = trs([0, -20, 0]), PARADA = trs([5.3, R, -8.15]); let bolas = [], olho = null, prontoEm = 0, resto = 0, marca = "", chiado = null;
    const pronto = () => fase === "vale" && agora() > prontoEm;
    function lancarBola(l, meu, valor) { const f = bolas.filter(b => b.meu === meu), b = f.find(b => !b.b) || f.reduce((a, c) => c.b.t > a.b.t ? c : a); b.b = novaBola(l); b.b.vale = valor; b.feito = false; }
    function lancar(d) { if (!pronto()) return; const s = PONTOS[lugar], l = arremesso(s, d.f, d.a); lancarBola(l, true, vale(s)); manda({ a: "arr", p: l.p, v: l.v }); prontoEm = agora() + 850; dica = d.r > 1.45 ? "Forte demais." : d.r < .6 ? "Mais força!" : abs(d.a) > .06 ? "Mire reto para a cesta." : ""; }
    let dica = "";
    function camera() {
        if (!dentro() || JM.emVR) return null; const s = PONTOS[lugar], f = frente(s), p = [s[0] - f[0] * .12, OLHO, s[1] - f[2] * .12], yaw = Math.atan2(-f[0], -f[2]), pit = Math.atan((ARO[1] - OLHO) / longe(s)) * .45, q = qMul(qAxis(Y, yaw), qAxis(X, pit)); if (!olho) olho = { p, q }; return { p: olho.p, q: olho.q, quer: { p, q } };
    }
    function som(t, f) {   /* 0 quique, 1 tabela, 2 aro, 3 rede */
        const a = JM.ia.som(); if (!a || a.state !== "running") return; const T = a.currentTime, g = a.createGain(), v = min(.4, f * .06); g.connect(a.destination);
        if (t === 3) { if (!chiado) { chiado = a.createBuffer(1, a.sampleRate / 2, a.sampleRate); const d = chiado.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = a.createBufferSource(), l = a.createBiquadFilter(); s.buffer = chiado; l.type = "bandpass"; l.frequency.value = 2600; s.connect(l).connect(g); g.gain.setValueAtTime(.35, T); g.gain.exponentialRampToValueAtTime(.0001, T + .3); s.start(T); return; }
        const o = a.createOscillator(); o.type = t === 2 ? "square" : "sine"; o.frequency.setValueAtTime([150, 220, 620][t], T); o.frequency.exponentialRampToValueAtTime([60, 110, 560][t], T + .12); g.gain.setValueAtTime(t === 2 ? v * .25 : v, T); g.gain.exponentialRampToValueAtTime(.0001, T + (t === 2 ? .22 : .14)); o.connect(g); o.start(T); o.stop(T + .24);
    }
    function apito() { const a = JM.ia.som(); if (!a) return; const T = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = "square"; o.frequency.value = 310; g.gain.setValueAtTime(.09, T); g.gain.setValueAtTime(.09, T + .6); g.gain.exponentialRampToValueAtTime(.0001, T + .75); o.connect(g).connect(a.destination); o.start(T); o.stop(T + .8); }
    function animar(dt) {
        if (dentro()) {
            const s = PONTOS[lugar]; if (noVR ? JM.vr.fora(vr) : JM.emVR || JM.cenario !== "salao" || hypot(JM.cam.p[0] - s[0], JM.cam.p[2] - s[1]) > .6) sair(); else if (!noVR) { const c = camera(), k = 1 - Math.exp(-dt * 7); olho.p = mix3(olho.p, c.quer.p, k); const v = M.qRot(M.qLerp(olho.q, c.quer.q, k), [0, 0, -1]); olho.q = qMul(qAxis(Y, Math.atan2(-v[0], -v[2])), qAxis(X, Math.asin(clamp(v[1], -1, 1)))); }   /* refaz sem inclinar para o lado */
            if (fase === "espera" && agora() >= t0) { fase = "vale"; convite = null; diz(noVR ? "Valendo!" : "Valendo! Deslize o dedo para cima."); som(2, 3); } else if (fase === "vale" && agora() >= t0 + TEMPO * 1000 && (!bolas.some(b => b.meu && b.b && !b.b.fez && b.b.t < 1.6 && b.b.v[1] > -7) || agora() > t0 + TEMPO * 1000 + 1800)) acabou();
            const f = faltam(); if (f !== contou) { contou = f; mostrar(); }
        }
        resto = min(.05, resto + dt); let n = 0; while (resto >= H) { resto -= H; n++; }
        for (const b of bolas) {
            const o = b.b; if (!o) { b.it.M = FORA; continue; } for (let i = 0; i < n; i++) passo(o); if (JM.cenario === "salao") o.sons.slice(0, 2).forEach(([t, f]) => som(t, f)); o.sons.length = 0;
            if (b.meu && !b.feito) { if (o.fez) { b.feito = true; if (fase === "vale") pontuar(o); } else if (o.p[1] < 1 && o.v[1] < 0 || o.t > 3) { b.feito = true; seguidas = 0; if (fase === "vale" && dica) diz(dica); } }
            if (o.t > 4.5) { b.b = null; continue; } const s = o.t > 4 ? (4.5 - o.t) * 2 : 1; b.it.M = trs(o.p, o.q, [s, s, s]);
        }
        parada.M = !dentro() ? PARADA : fase === "fim" || fase === "vale" && !pronto() ? FORA : noVR ? trs(add(JM.cabeca.p, add(mul(JM.cabeca.fh, .48), [0, -.5, 0]))) : trs(naMao(PONTOS[lugar]), qAxis(Y, .6));
    }
    let parada = null;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: DEDO, PLACAR E REGISTRO                */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function ligarDedo() {
        const cv = JM.cv; let id = null, pts = [];
        cv.addEventListener("pointerdown", e => { if (!dentro() || JM.emVR) return; e.stopImmediatePropagation(); if (id !== null) return; id = e.pointerId; try { cv.setPointerCapture(id); } catch (x) { } JM.ia.som(); pts = [[e.timeStamp, e.clientX, e.clientY]]; }, true);
        cv.addEventListener("pointermove", e => { if (!dentro()) return; e.stopImmediatePropagation(); if (e.pointerId === id) pts.push([e.timeStamp, e.clientX, e.clientY]); }, true);
        for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, e => { if (e.pointerId !== id) return; id = null; if (!dentro()) return; e.stopImmediatePropagation(); if (n === "pointercancel") return; pts.push([e.timeStamp, e.clientX, e.clientY]); const d = doDeslize(pts, cv.clientHeight); if (d) lancar(d); }, true);
        addEventListener("keydown", e => { if (dentro() && !JM.emVR && document.body.classList.contains("jogando") && e.code === "Space" && !e.repeat) { e.preventDefault(); lancar({ r: 1, f: 1 + (Math.random() - .5) * .07, a: (Math.random() - .5) * .07 }); } });
    }
    function mostrar() {
        const cx = gid("ces"); cx.hidden = !dentro(); if (!dentro()) { marca = ""; return; } const f = faltam(), k = JSON.stringify([fase, f, meus, lugar, sou, [...outros.values()]]); if (k === marca) return; marca = k; gid("ces-tempo").textContent = fase === "fim" ? "Fim" : fase === "espera" ? "Começa em " + f : f + " s"; gid("ces-tempo").classList.toggle("pouco", fase === "vale" && f <= 10);
        gid("ces-meus").textContent = meus; gid("ces-vale").textContent = fase === "vale" ? "Vale " + vale(PONTOS[lugar]) : ""; const l = gid("ces-outros"); l.textContent = ""; for (const o of [...outros.values()].sort((a, b) => b.p - a.p)) { const s = document.createElement("span"); s.textContent = o.n + ": " + o.p; l.append(s); }
        const b = gid("ces-mais"), ja = fase === "espera" && sou && JM.amigos.quantos && f > 3; b.hidden = !(ja || fase === "fim"); b.textContent = ja ? "Começar já" : "Jogar de novo"; b.onclick = ja ? comecarJa : usar;
    }
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: NO VR (mod_37 cuida das mãos)          */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* a mão dá a direção e a força; perto do certo, o jogo ajuda. Sem mirar na cesta, a bola vai mesmo para onde foi jogada */
    const MAO = { ganho: 1.75, forca: .22, lado: .2, mira: .75 };
    function daMao(p, v) {
        const h = hypot(v[0], v[2]), k = len(v); if (k < 1) return null; const d = hypot(ARO[0] - p[0], ARO[2] - p[2]), livre = { p, v: mul(v, MAO.ganho) }; if (d < .35 || v[1] < -.2) return livre; const u = [(ARO[0] - p[0]) / d, 0, (ARO[2] - p[2]) / d], a = Math.atan2(u[0] * v[2] - u[2] * v[0], u[0] * v[0] + u[2] * v[2]); if (h > .3 && abs(a) > MAO.mira) return livre;
        const certo = len(arremessoDe(p, u, 1, 0).v), q = k * MAO.ganho / certo; dica = q > 1.6 ? "Forte demais." : q < .55 ? "Mais força!" : abs(a) > .25 ? "Mire reto para a cesta." : ""; return arremessoDe(p, u, clamp(1 + (q - 1) * MAO.forca, .8, 1.25), h > .3 ? a * MAO.lado : 0);
    }
    const vr = {
        centro: [7, -8.15], raio: 4.2, avisoY: -.42, pegar: () => pronto(), mexer(h, p) { parada.M = trs(p); },
        soltar(h, v, p) { if (!pronto()) return; const l = daMao(p, v); if (!l) return; lancarBola(l, true, vale([p[0], p[2]])); manda({ a: "arr", p: l.p, v: l.v }); prontoEm = agora() + 600; },
        placar() { if (!dentro()) return null; const f = faltam(); return { p: [9.4, 2.9, -6.35], giro: -PI / 2, t: fase === "fim" ? "Fim" : fase === "espera" ? "Começa em " + f : f + " s", l: ["Você: " + meus, ...[...outros.values()].map(o => o.n + ": " + o.p)] }; },
        botoes: () => gid("ces-mais").hidden ? [] : [{ t: gid("ces-mais").textContent, faz: () => gid("ces-mais").click() }]
    };
    JM.basquete = { usar, sair, doAmigo, saiu, get jogando() { return dentro(); }, get comAmigos() { return outros.size > 0; }, texto: () => convite && convite.ate > agora() ? "Entrar no basquete" : "Jogar basquete", /* para os testes */ daMao, vr, PONTOS, arremesso, novaBola, passo, doDeslize, lancar, comecarJa, get estado() { return { fase, faltam: faltam(), meus, lugar, outros: [...outros.values()], pronto: pronto() }; }, adiantar(s) { t0 -= s * 1000; } };
    JM.registrar("basquete", 91, async function () {
        const m = JM.mesh(b => { b.mat(0xd8702a, .7).ball([0, 0, 0], R, 22); b.mat(0x1a100a, .8); for (const q of [Q0, qAxis(X, PI / 2), qAxis(Y, PI / 2)]) b.at([0, 0, 0], q, b => b.ring([0, 0, 0], R - .002, R + .0015, .005, 30)); }); parada = JM.adicionar(m, PARADA, { nome: "basquete", cen: "salao" });
        for (let i = 0; i < 7; i++) bolas.push({ meu: i < 3, b: null, it: JM.adicionar(m, FORA, { nome: "basquete", cen: "salao" }) }); ligarDedo(); gid("ces-sair").onclick = () => JM.menu.sairDoJogo(); JM.ganchos.push(animar);
    });
})();
