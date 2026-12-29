/* =====================================================================
   salamagia — mod_08_maos.js
   Mãos e locomoção no VR (mesma mecânica do Arsenal de ferramentas v2312262143).
   Tudo segue o padrão do Meta Quest 3S. O navegador do Quest entrega os gestos do próprio sistema como botões da mão (perfil "oculus-hand", NATIVO);
   enquanto nenhum deles chega, vale a leitura das juntas feita aqui (gestos), com os mesmos movimentos.
   COM AS MÃOS: feche a mão e toque o polegar na lateral do indicador → aparece a mira no chão.
     Outro toque = ir até lá. Deslizar o polegar: esquerda/direita = girar 45°; frente/trás = passo de 0,5 m.
     Abrir a mão ou girar o punho = cancelar. Não há outro jeito de andar com as mãos (polegar com médio e polegar com mínimo saíram em 28/12/2026).
   PINÇA (polegar com indicador): escolher, pegar e arrastar. Montado a cavalo: segurar a pinça e apontar = rédea.
   MENU (mão esquerda): palma virada para o rosto e pinça de polegar com indicador = abre ou esconde a telinha,
     o mesmo gesto do menu dos aplicativos do Quest.
   COM OS CONTROLES: alavanca esquerda = andar; direita para os lados = girar; para a frente = mirar e
     soltar para ir; para trás = passo para trás. Botão ☰ (o de menu, na esquerda), B ou Y = abre ou esconde a telinha.
     Gatilho = escolher e pegar; botão lateral = pegar. Botão A ou X = trocar de arma.
   Quem segura o controle vê a própria mão, com os dedos dobrando conforme os botões (maoDoControle).
   Usa só window.JM. O mod_03_cena.js chama JM.loco a cada quadro do VR e desenha JM.extras.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M } = JM;
    const { sin, cos, PI, min, max, abs, hypot, add, sub, mul, dot, cross, len, norm, mix3, clamp, qAxis, qMul, qRot, qFromTo, trs, X, Y, Z, Q0 } = M;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: ONDE PODE PISAR (área livre e móveis) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* a conta é do mod_22_castelo.js, que conhece as portas e as salas vizinhas. JM.obstaculos = móveis da sala atual, já com folga
       para o corpo: [x mín, z mín, x máx, z máx]; o mod_18_cenarios.js troca a lista a cada sala. */
    JM.obstaculos = [];
    const invade = (x, z) => JM.castelo.invade(x, z), dentro = (x, z) => JM.castelo.livre(x, z);

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: MALHAS (mãos, mira, arco e setas) E SOM */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let mBone, mBall, mDash, mAlvo, mSeta, mPt, mCabo, mRay;
    function malhas() {
        const pele = [JM.opcoes.pele, .7, 0, 0, .035], ouro = [0xf5c518, .5, 0, 0, .7], claro = [0xe9e6d8, .5, 0, 0, .25];
        mBone = JM.mesh(b => b.mat(...pele).cyl([0, 0, 0], [0, 0, -1], 1, 1, 10, 0));
        mBall = JM.mesh(b => b.mat(...pele).ball([0, 0, 0], 1, 10)); JM.malhasMao = { osso: mBone, bola: mBall };
        mDash = JM.mesh(b => b.mat(...ouro).cyl([0, 0, 0], [0, 0, -1], .007, .007, 8));
        mAlvo = JM.mesh(b => { b.mat(...ouro); b.at([0, 0, 0], qAxis(X, -PI / 2), b => { b.ring([0, 0, .006], .2, .235, .008, 40); b.ring([0, 0, .006], .03, .05, .008, 20); b.ext([[-.07, .27], [.07, .27], [0, .36]], .008, .006); }); });
        mSeta = JM.mesh(b => b.mat(...claro).ext([[-.008, .011], [.008, .011], [0, .022]], .002));
        mPt = JM.mesh(b => b.mat(...claro).cyl([0, 0, -.001], [0, 0, .001], .006, .006, 16));
        mRay = JM.mesh(b => b.mat(...ouro).cyl([0, 0, 0], [0, 0, -1], .0016, .0006, 6));
        /* cabo do controle, dentro da mão fechada */
        mCabo = JM.mesh(b => { b.mat(0x4a4e5a, .45, .1, 0, .03).tube([[0, 0, .045], [0, 0, .02], [0, 0, -.02], [0, 0, -.045]], [.009, .0115, .012, .012], 14); b.mat(0x6a6f7c, .4, .1, 0, .04).cyl([0, 0, -.045], [0, 0, -.054], .017, .019, 20).cyl([0, 0, -.058], [0, 0, -.068], .006, .008, 12); });
    }
    let ac = null;
    const audio = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) { } };
    const som = (f, g) => { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), a = ac.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + .08); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0001, t + .14); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + .16); };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: LOCOMOÇÃO (teleporte, giro, passo, andar) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* Os pedidos ficam guardados e são aplicados no começo do quadro seguinte, para a mão não "descolar" do corpo. */
    let ses = null, ref = null, viagem = null, passoA = null, giro = 0, anda = null;
    const maos = JM.maos = new Map();
    JM.extras = []; JM.fade = 1;
    const zerar = () => { if (viagem && viagem.meio && !viagem.foi) viagem.meio(); viagem = passoA = anda = null; giro = 0; JM.fade = 1; JM.extras = []; maos.clear(); };
    const teleportar = a => { if (!viagem) { viagem = { a, t: 0, foi: false }; som(520, .09); } };
    const girar = da => { giro += da; som(330, .05); };
    const passo = (d, cab) => {
        const ja = invade(cab.p[0], cab.p[2]);
        for (let k = 1; k > .15; k -= .2) {
            const dx = cab.f[0] * d * k, dz = cab.f[2] * d * k;
            if (invade(cab.p[0] + dx, cab.p[2] + dz) <= ja) { passoA = { d: [dx, 0, dz], t: 0 }; som(240, .05); return; }
        }
    };
    function mover(dt, cab) {
        const rig = JM.rig;
        if (giro) { const o = sub(rig.p, cab.p), n = qRot(qAxis(Y, giro), [o[0], 0, o[2]]); rig.p = [cab.p[0] + n[0], rig.p[1], cab.p[2] + n[2]]; rig.yaw += giro; giro = 0; }
        if (anda) {
            const [a, c] = JM.castelo.andar(cab.p, ...anda); anda = null; rig.p[0] += a; rig.p[2] += c;
        }
        if (passoA) { const a = min(1, passoA.t / .16); passoA.t += dt; const b = min(1, passoA.t / .16); rig.p = add(rig.p, mul(passoA.d, b - a)); if (b >= 1) passoA = null; }
        if (JM.cavalos.montado) { passoA = null; JM.cavalos.noVR(dt); }
        if (viagem) {
            viagem.t += dt;
            if (viagem.t < .09) JM.fade = 1 - viagem.t / .09;
            else {
                if (!viagem.foi) { viagem.foi = true; if (viagem.meio) viagem.meio(); rig.p[0] += viagem.a[0] - cab.p[0]; rig.p[2] += viagem.a[1] - cab.p[2]; JM.fade = 0; if (viagem.g !== undefined) giro = viagem.g - Math.atan2(-cab.f[0], -cab.f[2]); }
                else JM.fade = min(1, (viagem.t - .09) / .14);
                if (JM.fade >= 1) viagem = null;
            }
        }
    }
    /* arco parabólico da mão até o chão; devolve o destino [x,z] */
    function arco(p0, d, cab, s = 1) {
        let v = mul(norm([d[0], min(d[1], .55), d[2]]), JM.cenario === "fora" ? 8.6 : 5.2), p = [...p0]; const ps = [p];
        for (let i = 0; i < 75; i++) { v = [v[0], v[1] - 9.8 * .02, v[2]]; p = add(p, mul(v, .02)); if (JM.cenario !== "fora") p[1] = min(p[1], 3.2); if (JM.castelo.solido(p[0], p[2])) { p[0] = ps[ps.length - 1][0]; p[2] = ps[ps.length - 1][2]; v[0] = v[2] = 0; } ps.push(p); if (p[1] <= .01) break; }
        const a = dentro(p[0], p[2]);
        for (let i = 0; i < ps.length - 1; i += 2) { const s = sub(ps[i + 1], ps[i]), L = len(s); if (L > 1e-3) JM.extras.push([mDash, trs(ps[i], qFromTo([0, 0, -1], mul(s, 1 / L)), [1, 1, L])]); }
        JM.extras.push([mAlvo, trs([a[0], .004, a[1]], qFromTo([0, 0, -1], cab.f), [s, 1, s])]); return a;
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: MICROGESTOS (polegar sobre a lateral do indicador) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* Ajuste fino aqui, em metros e segundos (mesmos valores do Arsenal): */
    const G = { toca: .0035, solta: .0095, desliza: .012, toque: .009, tempo: .45, punho: 1.3, abre: 1.55, rolar: PI / 4, menu: .006, menuSolta: .025, menuTempo: .1 };
    const DEDOS = ["index-finger", "middle-finger", "ring-finger", "pinky-finger"];
    /* gestos do sistema: número do botão da mão -> gesto. O 4 (só na esquerda) é o menu. Vindo do controle, o ☰ é o 7. */
    const NATIVO = { 5: "esq", 6: "dir", 7: "frente", 8: "tras", 9: "toque" }; let tMenu = -9;
    /* o gesto do sistema e o lido aqui podem chegar juntos: o segundo não conta */
    function menu(p) { const t = performance.now() / 1000; if (t - tMenu < .6) return; tMenu = t; som(480, .07); JM.tela.alternar(p); }
    function sistema(s, h) {
        const b = s.gamepad && s.gamepad.buttons; if (!b || b.length < 5) return null; const v = h.bts || (h.bts = []); let ev = null;
        for (let i = 4; i < 10; i++) { const a = !!(b[i] && b[i].pressed); if (a && !v[i]) { if (i > 4) { ev = NATIVO[i]; h.nativo = true; } else if (h.lado === "left") menu(h.dedo); } v[i] = a; } return ev;
    }
    /* palma esquerda para o rosto + pinça com o indicador (os outros dedos abertos): abre ou esconde a telinha */
    function atalhoMenu(h, t, I, w, A, K, cv, dt, cab) {
        const palma = norm(cross(norm(sub(A.p, w.p)), norm(sub(A.p, K.p)))), aberta = cv[1] > 1.35 && cv[2] > 1.35 && cv[3] > 1.25, d = h.pin - t.r - I.r;
        const vira = dot(palma, norm(sub(cab.p, A.p))); h.palma = aberta && vira > (h.palma ? .45 : .6) && !h.leva && !h.peca && !h.arr && !h.arma && !h.vr;   /* com a palma virada, a pinça não clica na telinha nem pega peça */
        if (d > G.menuSolta) h.menu = 0; else if (h.palma && d < G.menu && h.menu >= 0) { h.menu = (h.menu || 0) + dt; if (h.menu >= G.menuTempo) { h.menu = -1; menu(mul(add(t.p, I.p), .5)); } } else if (h.menu > 0) h.menu = 0; else if (!h.palma && d < G.menu) h.menu = -1;   /* pinça que começou fora do gesto não conta */
        if (h.palma && d < .06) JM.extras.push([mPt, trs(mul(add(t.p, I.p), .5), qFromTo([0, 0, 1], norm(sub(cab.p, t.p))), [1.3, 1.3, 1.3]), h.menu < 0 ? 2.5 : .6]);
    }
    function gestos(fr, s, h, dt, cab, W, WQ) {
        const J = n => { const j = s.hand.get(n), p = j && fr.getJointPose(j, ref); return p && { p: W(p.transform.position), q: WQ(p.transform.orientation), r: p.radius || .008 }; };
        const w = J("wrist"), t = J("thumb-tip"), A = J("index-finger-phalanx-proximal"), B = J("index-finger-phalanx-intermediate"), C = J("index-finger-phalanx-distal"), I = J("index-finger-tip"), K = J("pinky-finger-phalanx-proximal");
        if (!w || !t || !A || !B || !C || !I || !K) { h.loc = false; h.tq = null; h.fech = 0; return; }
        const cv = DEDOS.map(d => { const a = J(d + "-phalanx-proximal"), b = J(d + "-tip"); return a && b ? len(sub(b.p, w.p)) / len(sub(a.p, w.p)) : 9; });
        h.dedo = I.p; h.pol = t.p; h.ponta = cv[0] > 1.55;   /* ponta do indicador e se ele está esticado (para tocar na telinha) */
        const lim = h.fech ? G.abre : G.punho, fechou = cv[1] < lim && cv[2] < lim && cv[3] < lim && cv[0] < 1.75; h.pin = len(sub(t.p, I.p));
        if (s.handedness === "left") { if (!h.loc && !h.redea) atalhoMenu(h, t, I, w, A, K, cv, dt, cab); else h.palma = false; }
        if (h.redea) { if (!JM.cavalos.montado) h.redea = false; else if (h.rp) { JM.cavalos.redea(h.rd); JM.extras.push([mDash, trs(h.rp, qFromTo([0, 0, -1], h.rd), [1, 1, .35])]); } }
        h.fech = fechou ? (h.fech || 0) + dt : 0; h.aberta = (h.nativo ? cv[1] < 1.7 || cv[2] < 1.7 || cv[3] < 1.6 : fechou) ? 0 : (h.aberta || 0) + dt;   /* o Quest aceita o gesto com a mão meio fechada */
        const right = s.handedness !== "left", F = norm(sub(A.p, w.p)), n = norm(sub(A.p, K.p)), La = mul(norm(cross(n, F)), right ? 1 : -1), u = norm(add(mul(norm(sub(C.p, B.p)), .6), La)), f = mul(norm(cross(u, n)), right ? 1 : -1);
        h.base = { p: mix3(w.p, A.p, .8), f: F, u: norm(sub(A.p, K.p)) };   /* para segurar uma arma (mod_35): meio do punho, frente e lado do polegar */
        const sd = (p, a, b) => { const ab = sub(b, a), k = clamp(dot(sub(p, a), ab) / dot(ab, ab), 0, 1); return len(sub(p, add(a, mul(ab, k)))); };
        const d = min(sd(t.p, A.p, B.p), sd(t.p, B.p, C.p)) - t.r - B.r;
        /* direção: metade punho, metade linha ombro-mão, suavizada; congela durante o toque */
        const lat = [-cab.f[2], 0, cab.f[0]], om = add(add(cab.p, [0, -.22, 0]), mul(lat, right ? .16 : -.16)), alvo = norm(add(F, norm(sub(A.p, om))));
        if (!h.tq) h.dir = h.dir ? norm(mix3(h.dir, alvo, 1 - Math.exp(-dt * 12))) : alvo;
        const rol = Math.asin(clamp(qRot(w.q, X)[1], -1, 1));
        if (h.loc && (h.aberta > .3 || abs(rol - h.rol0) > G.rolar)) { h.loc = false; h.tq = null; som(200, .04); }
        const pode = fechou && h.fech > .18 && !h.redea && !h.peca && !h.leva && !h.mod && !h.arma && !h.vr && !JM.neon.jogando && !(JM.armas && JM.armas.ocupa(s.handedness));   /* segurando uma peça de xadrez, a telinha ou a arma da luta não é gesto de andar */
        const nat = sistema(s, h), livre = !h.redea && !h.palma && !h.arr && !h.peca && !h.leva && !h.mod && !h.arma && !h.vr && !JM.neon.jogando && !(JM.armas && JM.armas.ocupa(s.handedness)); let ev = null;
        const rel = sub(t.p, B.p), x = dot(rel, u), y = dot(rel, f);
        if (!pode) h.tq = null;
        else if (h.tq) {
            const q = h.tq; q.t += dt; q.dx += (x - q.x - q.dx) * min(1, dt * 45); q.dy += (y - q.y - q.dy) * min(1, dt * 45); const m = hypot(q.dx, q.dy); q.m = max(q.m, m);
            if (!q.fim && m > G.desliza) { q.fim = 1; ev = abs(q.dx) > abs(q.dy) ? ((q.dx > 0) === right ? "esq" : "dir") : (q.dy > 0 ? "frente" : "tras"); }
            if (d > G.solta) { if (!q.fim && q.t < G.tempo && q.m < G.toque) ev = "toque"; h.tq = null; }
        }
        else if (h.solto && d < G.toca && h.pin > .022) h.tq = { x, y, dx: 0, dy: 0, m: 0, t: 0 };
        h.solto = pode && d > G.solta ? true : h.tq ? false : h.solto && pode;
        if (h.nativo) ev = livre ? nat : null;   /* o Quest já mandou um gesto dele: daqui em diante só valem os dele */
        if (ev && JM.cavalos.montado) { if (ev === "esq") girar(PI / 4); else if (ev === "dir") girar(-PI / 4); h.ultEv = ev; ev = null; } if (JM.cavalos.montado) h.loc = false;
        if (ev) {
            if (!h.loc) { if (ev === "toque") { h.loc = true; h.rol0 = rol; som(420, .06); } }
            else {
                h.icone = [ev, .35];
                if (ev === "toque" && h.dest) teleportar(h.dest); else if (ev === "esq") girar(PI / 4); else if (ev === "dir") girar(-PI / 4); else if (ev === "frente") passo(.5, cab); else if (ev === "tras") passo(-.5, cab);
            }
            h.ultEv = ev;
        }
        if (h.icone && (h.icone[1] -= dt) <= 0) h.icone = null;
        if (h.loc) {
            h.dest = arco(A.p, h.dir, cab);
            const c = add(A.p, [0, .075, 0]), b = norm(sub(cab.p, c)), q = qMul(qAxis(Y, Math.atan2(b[0], b[2])), qAxis(X, -Math.asin(clamp(b[1], -1, 1)))), ic = h.icone ? h.icone[0] : "";
            ["frente", "esq", "tras", "dir"].forEach((k, i) => JM.extras.push([mSeta, trs(c, qMul(q, qAxis(Z, i * PI / 2)), [1.3, 1.3, 1.3]), ic === k ? 2.5 : 0]));
            JM.extras.push([mPt, trs(c, q, [1.3, 1.3, 1.3]), h.tq || ic === "toque" ? 2.5 : 0]);
        }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: LEITURA E DESENHO DAS MÃOS E CONTROLES */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const OSSOS = [["wrist", "thumb-metacarpal", "thumb-phalanx-proximal", "thumb-phalanx-distal", "thumb-tip"], ...DEDOS.map(d => ["wrist", d + "-metacarpal", d + "-phalanx-proximal", d + "-phalanx-intermediate", d + "-phalanx-distal", d + "-tip"])];
    function desenharMao(fr, s, h, W) {
        const br = h.loc ? .35 : 0, P = {};
        for (const c of OSSOS) {
            let a = null;
            for (const n of c) {
                const j = s.hand.get(n);
                if (!P[n] && j) { const o = fr.getJointPose(j, ref); if (o) { const r = n === "wrist" ? .02 : (o.radius || .008) * .92; P[n] = { p: W(o.transform.position), r }; JM.extras.push([mBall, trs(P[n].p, Q0, [r, r, r]), br]); } }
                const b = P[n];
                if (a && b) { const d = sub(b.p, a.p), L = len(d), r = min(a.r, b.r) * .96; if (L > .002) JM.extras.push([mBone, trs(a.p, qFromTo([0, 0, -1], mul(d, 1 / L)), [r, r, L]), br]); }
                a = b || a;
            }
        }
    }
    /* Mão de quem segura o controle. O navegador não diz onde estão os dedos: a posição vem do controle e os dedos dobram com os botões
       (gatilho = indicador; botão lateral = médio, anelar e mínimo; botões e alavanca de cima = polegar).
       a = para a frente (raio do controle), b = costas da mão, c = para o lado do polegar. Medidas em metros. */
    const DEDOC = [[.034, .024, .042, .0082], [.04, .008, .046, .0085], [.036, -.009, .043, .008], [.026, -.025, .034, .0072]];   /* nó do dedo: a, c; tamanho; grossura */
    function maoDoControle(s, h, dt) {
        if (!h.q || !h.rd) return; const lado = s.handedness === "left" ? -1 : 1, A = norm(h.rd), bx = qRot(h.q, [lado, 0, 0]), B = norm(sub(bx, mul(A, dot(bx, A)))); let C = norm(cross(A, B)); if (dot(C, qRot(h.q, [0, 0, -1])) < 0) C = mul(C, -1);
        const gp = s.gamepad, bt = i => gp && gp.buttons[i] || {}, ax = gp ? gp.axes : [], k = min(1, dt * 18), d = h.dobra || (h.dobra = [.2, .5, 0]);
        const quer = [.18 + .82 * (bt(0).value || 0), .55 + .45 * (bt(1).value || 0), bt(3).touched || bt(4).touched || bt(5).touched || bt(3).pressed || bt(4).pressed || bt(5).pressed || hypot(ax[2] || 0, ax[3] || 0) > .1 ? 1 : 0]; quer.forEach((v, i) => { d[i] += (v - d[i]) * k; });
        const W = (a, b, c) => add(h.p, add(add(mul(A, a), mul(B, b)), mul(C, c))), junta = (p, r) => JM.extras.push([mBall, trs(p, Q0, [r, r, r])]), osso = (p, q, r) => { const v = sub(q, p), L = len(v); if (L > .002) JM.extras.push([mBone, trs(p, qFromTo([0, 0, -1], mul(v, 1 / L)), [r, r, L])]); };
        const punho = W(-.062, .016, -.006); junta(punho, .024); osso(W(-.105, .016, -.01), punho, .022);
        DEDOC.forEach(([a, c, L, r], i) => {
            const f = i ? d[1] : d[0], no = W(a, .026, c); junta(no, r * 1.12); osso(W(-.05, .018, c * .55), no, .0125); let ang = f * (i ? 1.25 : 1.05), p = [a, .026];   /* dobra no plano frente x palma */
            [1, .62, .48].forEach((m, j) => { const q = [p[0] + cos(ang) * L * m, p[1] - sin(ang) * L * m], P1 = W(p[0], p[1], c), P2 = W(q[0], q[1], c * (1 - .05 * j)); osso(P1, P2, r * (1 - .08 * j)); junta(P2, r * (.98 - .1 * j)); p = q; ang += f * (i ? 1.45 : 1.15); if (!i && j === 2) h.pontaDedo = P2; });
        });
        const t = d[2], P = [W(-.045, .012, .018), W(-.012, .002, .037 - .003 * t), W(.016, -.006, .046 - .008 * t), W(.038, -.012 - .004 * t, .047 - .016 * t)]; for (let i = 0; i < 3; i++) { osso(P[i], P[i + 1], [.0135, .0105, .0095][i]); junta(P[i + 1], [.0112, .0098, .0088][i]); }
        JM.extras.push([mCabo, trs(h.p, h.q)]);
    }
    function controle(s, h, dt, cab) {
        const gp = s.gamepad; if (!gp) return;
        const x = gp.axes[2] || 0, y = gp.axes[3] || 0, by = !!(gp.buttons[5] && gp.buttons[5].pressed), mn = s.handedness === "left" && !!(gp.buttons[7] && gp.buttons[7].pressed); if (by && !h.by || mn && !h.mn) menu(); h.by = by; h.mn = mn; const ax = !!(gp.buttons[4] && gp.buttons[4].pressed); if (ax && !h.ax) { if (JM.cavalos.montado) JM.cavalos.galope(); else if (JM.armas && JM.cenario === "salao") JM.armas.trocar(); } h.ax = ax;   /* ☰, B ou Y: abre ou esconde a telinha; A ou X: troca, saca ou guarda a arma */
        if (JM.cavalos.montado) {   /* esquerda guia o cavalo, direita vira a vista */
            h.tp = 0; if (s.handedness === "left") { if (hypot(x, y) > .15) { const f = cab.f; JM.cavalos.puxar(add(mul(f, -y), mul([-f[2], 0, f[0]], x)), hypot(x, y)); } } else if (!h.gir && abs(x) > .7) { h.gir = 1; girar(-Math.sign(x) * PI / 4); } else if (hypot(x, y) < .4) h.gir = 0; return;
        }
        if (s.handedness === "left") {
            if (hypot(x, y) > .15) { const f = cab.f, d = mul(add(mul(f, -y), mul([-f[2], 0, f[0]], x)), dt * 1.8 * (JM.ritmo || 1)); anda = [d[0], d[2]]; }
        } else {
            if (!h.tp && !h.gir && y < -.7 && abs(x) < .6 && h.rp) h.tp = 1;
            if (h.tp) { if (hypot(x, y) > .3) h.dest = arco(h.rp, h.rd, cab); else { h.tp = 0; if (h.dest) teleportar(h.dest); } }
            else if (!h.gir && abs(x) > .7) { h.gir = 1; girar(-Math.sign(x) * PI / 4); }
            else if (!h.gir && y > .8) { h.gir = 1; passo(-.5, cab); }
            else if (hypot(x, y) < .4) h.gir = 0;
        }
    }
    /* raio até a telinha (mod_11) ou o xadrez (mod_13); só aparece quando está apontando para um deles */
    function apontar(h) {
        if (!JM.painelVR || h.loc || h.redea || !h.rp) { h.painel = h.alca = null; return; }
        const L = JM.painelVR.apontar(h) || !h.alca && (!h.ponto && JM.mods && JM.mods.vivos.size && JM.mods.apontar(h) || JM.xadrez && JM.xadrez.apontar(h) || JM.dama && JM.dama.apontar(h));
        if (L) JM.extras.push([mRay, trs(h.rp, qFromTo([0, 0, -1], h.rd), [1, 1, L])]);
    }
    /* pontas de cada osso desenhado agora, para mandar aos amigos (mod_21) */
    function guardarOssos(h, n) { h.ossos = JM.amigos && JM.amigos.quantos ? JM.extras.slice(n).filter(e => e[0] === mBone).map(([, m]) => [[m[12], m[13], m[14]], [m[12] - m[8], m[13] - m[9], m[14] - m[10]]]) : null; }
    function ler(fr, dt, cab) {
        JM.extras = [];
        const rig = JM.rig, RQ = qAxis(Y, rig.yaw), W = p => add(rig.p, qRot(RQ, [p.x, p.y, p.z])), WQ = q => qMul(RQ, [q.x, q.y, q.z, q.w]);
        const fontes = [...ses.inputSources];
        for (const s of maos.keys()) if (!fontes.includes(s)) maos.delete(s);
        for (const s of fontes) {
            if (!s.targetRayMode || s.targetRayMode === "screen") continue;
            let h = maos.get(s); if (!h) maos.set(s, h = { lado: s.handedness });
            const g = s.gripSpace && fr.getPose(s.gripSpace, ref), r = s.targetRaySpace && fr.getPose(s.targetRaySpace, ref);
            if (r) { h.rp = W(r.transform.position); h.rd = qRot(WQ(r.transform.orientation), [0, 0, -1]); }
            if (s.hand && fr.getJointPose) { gestos(fr, s, h, dt, cab, W, WQ); const n = JM.extras.length; desenharMao(fr, s, h, W); guardarOssos(h, n); apontar(h); continue; }
            h.fech = 0; h.loc = h.palma = false; h.dedo = null; h.redea = false;   /* trocou a mão pelo controle: esquece os gestos */
            const T0 = (g || r) && (g || r).transform; if (T0) { h.p = W(T0.position); h.q = WQ(T0.orientation); h.base = { p: h.p, f: h.rd || [0, 0, -1], u: qRot(h.q, [0, 0, -1]) }; const n = JM.extras.length; maoDoControle(s, h, dt); guardarOssos(h, n); }
            controle(s, h, dt, cab); if (!h.tp) apontar(h);
        }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: LIGAÇÃO COM O mod_03_cena.js           */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* tremidinha no controle: quem = mão (h) ou lado ("left", "right"); sem controle não faz nada */
    JM.pulso = (quem, forca, ms) => { if (!JM.opcoes.vibrar || !JM.emVR) return; for (const [s, h] of maos) if (h === quem || h.lado === quem) { const a = s.gamepad && s.gamepad.hapticActuators && s.gamepad.hapticActuators[0]; if (a && a.pulse) try { a.pulse(forca, ms); } catch (e) { } } };
    const pegarCoisa = h => !!(JM.vr && JM.vr.pegar(h) || JM.mods && JM.mods.vivos.size && JM.mods.pegar(h) || JM.xadrez && JM.xadrez.pegar(h) || JM.dama && JM.dama.pegar(h));
    function largar(h, fim) { if (h.redea) { if (fim) h.redea = false; } else if (h.vr) { if (fim) JM.vr.soltar(h); } else if (h.mod) JM.mods.soltar(h); else if (h.peca) { JM.xadrez.soltar(h); JM.dama.soltar(h); } else if (h.arma) JM.armas.soltaPinca(h); else if (JM.painelVR) JM.painelVR.soltar(h); }
    JM.loco = {
        audio, som, get viajando() { return !!viagem; },
        /* passou por uma porta: o que estava guardado vai para as medidas da sala nova (mod_22) */
        cruzou(P, V) { if (viagem && !viagem.foi) { const a = P([viagem.a[0], 0, viagem.a[1]]); viagem.a = [a[0], a[2]]; } if (passoA) passoA.d = V(passoA.d); for (const h of maos.values()) { h.dir = h.dest = null; } },
        iniciar(s, r) {
            ses = s; ref = r; zerar();
            /* pinça (mãos) ou gatilho (controles) = arrastar a telinha pela alça, pegar uma peça de xadrez ou apertar na telinha; segurar e arrastar = mover a peça ou rolar */
            s.addEventListener("selectstart", e => { const h = maos.get(e.inputSource); if (!h || h.garra || h.loc || h.redea || h.tp || h.palma || h.fech > 0 && h.pin > .03) return; if (JM.painelVR && JM.painelVR.agarrar(h) || pegarCoisa(h)) return; if (e.inputSource.hand && !h.ponto && JM.cavalos.montado) { h.redea = true; som(420, .06); return; } if (JM.armas && !h.ponto && JM.armas.pinca(h)) return; if (JM.painelVR) JM.painelVR.apertar(h); });
            for (const ev of ["select", "selectend"]) s.addEventListener(ev, e => { const h = maos.get(e.inputSource); if (h && !h.garra) largar(h, ev === "selectend"); });
            /* botão lateral do controle: pega e solta como o gatilho, mas não aperta botão, não atira e não desenha feitiço */
            s.addEventListener("squeezestart", e => { const h = maos.get(e.inputSource); if (!h || e.inputSource.hand || h.tp || h.vr || h.mod || h.peca || h.arma || h.arr || h.leva || h.botao >= 0 || JM.arena.lutando || JM.campo.lutando || JM.batalha.lutando) return; h.garra = !!(JM.painelVR && JM.painelVR.agarrar(h) || pegarCoisa(h)); });
            s.addEventListener("squeezeend", e => { const h = maos.get(e.inputSource); if (h && h.garra) { largar(h, true); h.garra = false; } });
        },
        fim() { ses = ref = null; zerar(); },
        mover, ler, dentro,
        /* leva o jogador até (x, z), olhando para o rumo dado (0 = quadro-negro). meio = o que fazer no escuro (trocar o cenário) */
        ir(x, z, rumo, meio) { if (viagem && viagem.meio && !viagem.foi) viagem.meio(); viagem = null; teleportar([x, z]); viagem.g = rumo; viagem.meio = meio; }
    };
    JM.registrar("maos", 80, async function () { malhas(); document.addEventListener("jogo:opcao", e => { if (e.detail === "pele") malhas(); }); JM.castelo.aoCruzar.push(JM.loco.cruzou); });
})();
