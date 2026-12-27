/* =====================================================================
   salamagia — mod_08_maos.js
   Mãos e locomoção no VR (mesma mecânica do Arsenal de ferramentas v2312262143).
   ANDAR DESLIZANDO (qualquer mão, enquanto os dedos estiverem encostados):
     polegar com o INDICADOR = para a frente (na ponta do dedo ou, de mão fechada, na lateral dele); polegar com o ANELAR = para trás.
     Girar a mão vira a pessoa, para o lado do giro. Dois toques, segurando o segundo = correr. Abrir os dedos = parar.
     A pinça que clica, pega ou atira não anda: só a que não acertou nada, e segurada um instante (G.andaTempo).
   IR APONTANDO (qualquer mão): encostar o polegar no dedo médio, com o indicador esticado → a seta aparece no chão, para onde o indicador aponta.
     Girar a mão gira a seta, e é para lá que a pessoa vai ficar virada. Soltar = ir. Encostar também o indicador (os três juntos) = cancelar.
   ATALHO DO MICROFONE (qualquer mão): encostar o polegar na ponta do dedo mínimo, com os outros dedos abertos, liga o
     microfone para falar com a professora; encostar de novo = terminei de falar.
   COM OS CONTROLES: alavanca esquerda = andar; direita para os lados = girar; para a frente = mirar e
     soltar para ir; para trás = passo para trás. Botão B ou Y = abre ou esconde a telinha. Botão A ou X = trocar de arma.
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
    let mMic, mBone, mBall, mDash, mAlvo, mSeta, mPt, mCabo, mRay;
    function malhas() {
        const pele = [JM.opcoes.pele, .7, 0, 0, .035], ouro = [0xf5c518, .5, 0, 0, .7], claro = [0xe9e6d8, .5, 0, 0, .25];
        mBone = JM.mesh(b => b.mat(...pele).cyl([0, 0, 0], [0, 0, -1], 1, 1, 10, 0));
        mBall = JM.mesh(b => b.mat(...pele).ball([0, 0, 0], 1, 10)); JM.malhasMao = { osso: mBone, bola: mBall };
        mDash = JM.mesh(b => b.mat(...ouro).cyl([0, 0, 0], [0, 0, -1], .007, .007, 8));
        mAlvo = JM.mesh(b => { b.mat(...ouro); b.at([0, 0, 0], qAxis(X, -PI / 2), b => { b.ring([0, 0, .006], .2, .235, .008, 40); b.ring([0, 0, .006], .03, .05, .008, 20); b.ext([[-.07, .27], [.07, .27], [0, .36]], .008, .006); }); });
        mSeta = JM.mesh(b => b.mat(...claro).ext([[-.008, .011], [.008, .011], [0, .022]], .002));
        mPt = JM.mesh(b => b.mat(...claro).cyl([0, 0, -.001], [0, 0, .001], .006, .006, 16));
        mRay = JM.mesh(b => b.mat(...ouro).cyl([0, 0, 0], [0, 0, -1], .0016, .0006, 6));
        /* microfone que aparece sobre a mão que ligou, enquanto ele está ligado */
        mMic = JM.mesh(b => { b.mat(0xe01b24, .5, 0, 0, .9).cyl([0, 0, 0], [0, .02, 0], .009, .009, 16).ball([0, 0, 0], .009, 12).ball([0, .02, 0], .009, 12); b.mat(...claro).cyl([0, -.024, 0], [0, -.009, 0], .002, .002, 8).cyl([0, -.026, 0], [0, -.024, 0], .009, .009, 16); });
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
        let v = mul(norm([d[0], min(d[1], .55), d[2]]), 5.2), p = [...p0]; const ps = [p];
        for (let i = 0; i < 75; i++) { v = [v[0], v[1] - 9.8 * .02, v[2]]; p = add(p, mul(v, .02)); p[1] = min(p[1], 3.2); if (JM.castelo.solido(p[0], p[2])) { p[0] = ps[ps.length - 1][0]; p[2] = ps[ps.length - 1][2]; v[0] = v[2] = 0; } ps.push(p); if (p[1] <= .01) break; }
        const a = dentro(p[0], p[2]);
        for (let i = 0; i < ps.length - 1; i += 2) { const s = sub(ps[i + 1], ps[i]), L = len(s); if (L > 1e-3) JM.extras.push([mDash, trs(ps[i], qFromTo([0, 0, -1], mul(s, 1 / L)), [1, 1, L])]); }
        JM.extras.push([mAlvo, trs([a[0], .004, a[1]], qFromTo([0, 0, -1], cab.f), [s, 1, s])]); return a;
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: GESTOS DAS MÃOS                        */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* Ajuste fino aqui, em metros e segundos. toque = o primeiro toque do correr dura no máximo isto; entre = pausa máxima até o segundo;
       anda e corre = metros por segundo; viraMorto = radianos que a mão pode girar sem virar; vira = força; viraMax = radianos por segundo */
    const G = { toca: .0035, solta: .0095, punho: 1.3, abre: 1.55, pinca: .006, pincaSolta: .022, andaTempo: .18, toque: .3, entre: .4, anda: 1.5, corre: 3.2, viraMorto: .2, vira: 2.2, viraMax: 1.7, mic: .008, micSolta: .022, micTempo: .15, nav: .008, navSolta: .024, navTempo: .12, tres: .009, navMorto: .21, navGiro: 2.2, menu: .006, menuSolta: .025, menuTempo: .1 };
    const DEDOS = ["index-finger", "middle-finger", "ring-finger", "pinky-finger"];
    const livreDe = h => !h.loc && !h.leva && !h.peca && !h.arma && !h.vr && !h.arr && !h.mod && !h.palma && !(h.pertoP && h.ponto);
    /* polegar encostado no dedo mínimo, com indicador, médio e anelar abertos: liga ou desliga o microfone */
    let micLado = "left";
    function atalhoMic(h, t, m, an, cv, dt, lado) {
        const d = m ? len(sub(t.p, m.p)) - t.r - m.r : 9;
        if (d > G.micSolta) { h.mic = 0; return; }
        if (h.mic < 0 || d > G.mic) return; if (an && len(sub(t.p, an.p)) - t.r - an.r < d) { h.mic = 0; return; }   /* já disparou: só vale de novo depois de afastar os dedos */
        if (!livreDe(h) || h.nav || h.pin < .03 || cv[0] < 1.4 || cv[1] < 1.4 || cv[2] < 1.3) { h.mic = 0; return; }
        h.mic = (h.mic || 0) + dt; if (h.mic >= G.micTempo) { h.mic = -1; micLado = lado; JM.aula.atalho(); }
    }
    /* polegar com o dedo médio: a seta vai para onde o indicador aponta. h.nav = { t, fim (cancelado), a0 (giro da mão no começo), giro, l: [[tempo, destino, giro], …] } */
    function navegar(h, t, I, A, K, m, cv, dt, cab, lado) {
        const dm = m ? len(sub(t.p, m.p)) - t.r - m.r : 9, di = h.pin - t.r - I.r, pode = livreDe(h) && !JM.neon.jogando && !(JM.armas && JM.armas.ocupa(lado)); let N = h.nav;
        if (!N) {
            if (dm > G.navSolta) h.navSolto = true; if (!h.navSolto || dm > G.nav || !pode || di < .018 || cv[0] < 1.5 || [...maos.values()].some(o => o !== h && (o.nav || o.loc))) return;
            N = h.nav = { t: 0, fim: false, giro: 0, l: [] }; h.navSolto = false;
        }
        N.t += dt; if (!N.fim && (di < G.tres || !pode)) { N.fim = true; som(200, .05); }
        if (dm > G.navSolta) {   /* soltou: vale o lugar de um instante antes, porque abrir os dedos mexe a mão */
            h.nav = null; h.navSolto = true; if (N.fim || !N.l.length) return; const x = N.l.find(o => o[0] >= N.t - .1) || N.l[N.l.length - 1]; teleportar(x[1]); if (viagem && abs(x[2]) > .01) viagem.g = Math.atan2(-cab.f[0], -cab.f[2]) + x[2]; return;
        }
        if (N.fim || N.t < G.navTempo) return;
        const d = norm(sub(I.p, A.p)); N.dir = N.dir ? norm(mix3(N.dir, d, 1 - Math.exp(-dt * 12))) : d;
        /* giro da mão em volta da direção do indicador; nos primeiros 12 graus nada muda, para a mão poder tremer */
        const F = N.dir, dl = norm(cross(F, abs(F[1]) > .95 ? cab.f : Y)), al = cross(dl, F), n = norm(sub(A.p, K.p)), a = Math.atan2(dot(n, al), dot(n, dl)); if (N.a0 === undefined) { N.a0 = a; som(420, .06); }
        const v = Math.atan2(sin(a - N.a0), cos(a - N.a0)), quer = clamp(abs(v) < G.navMorto ? 0 : (v - Math.sign(v) * G.navMorto) * G.navGiro, -PI, PI); N.giro += (quer - N.giro) * (1 - Math.exp(-dt * 14)); if (abs(N.giro) < .01 && !quer) N.giro = 0;
        const dest = arco(I.p, F, { f: qRot(qAxis(Y, N.giro), cab.f) }, 1.5); N.l.push([N.t, dest, N.giro]); while (N.l[0][0] < N.t - .3) N.l.shift();
    }
    /* palma esquerda para o rosto + pinça com o indicador (os outros dedos abertos): abre ou esconde a telinha */
    function atalhoMenu(h, t, I, w, A, K, cv, dt, cab) {
        const palma = norm(cross(norm(sub(A.p, w.p)), norm(sub(A.p, K.p)))), aberta = cv[1] > 1.35 && cv[2] > 1.35 && cv[3] > 1.25, d = h.pin - t.r - I.r;
        const vira = dot(palma, norm(sub(cab.p, A.p))); h.palma = aberta && vira > (h.palma ? .45 : .6) && !h.leva && !h.peca && !h.arr && !h.arma && !h.vr;   /* com a palma virada, a pinça não clica na telinha nem pega peça */
        if (d > G.menuSolta) h.menu = 0; else if (h.palma && d < G.menu && h.menu >= 0) { h.menu = (h.menu || 0) + dt; if (h.menu >= G.menuTempo) { h.menu = -1; som(480, .07); JM.tela.alternar(mul(add(t.p, I.p), .5)); } } else if (h.menu > 0) h.menu = 0; else if (!h.palma && d < G.menu) h.menu = -1;   /* pinça que começou fora do gesto não conta */
        if (h.palma && d < .06) JM.extras.push([mPt, trs(mul(add(t.p, I.p), .5), qFromTo([0, 0, 1], norm(sub(cab.p, t.p))), [1.3, 1.3, 1.3]), h.menu < 0 ? 2.5 : .6]);
    }
    /* polegar no indicador (frente) ou no anelar (trás): h.loc = andando. T = { qual: 1 ou -1, t: há quanto tempo, corre, a0: giro da mão no começo, v: velocidade } */
    function deslizar(h, qual, giroMao, dt, cab, lado) {
        const livre = livreDe(Object.assign({}, h, { loc: false })) && !h.usou && !h.nav && !JM.neon.jogando && !(JM.armas && JM.armas.ocupa(lado)); let T = h.desl; h.pausaT = (h.pausaT || 0) + dt;
        if (!T) {
            if (!qual) { h.deslSolto = true; return; } if (!h.deslSolto) return; h.deslSolto = false;   /* só vale quando os dedos acabaram de encostar */
            if (!livre || h.ponto || h.alca || h.botao >= 0 || [...maos.values()].some(o => o !== h && (o.desl || o.nav))) return; T = h.desl = { qual, t: 0, v: 0, corre: h.ultToque === qual && h.pausaT < G.entre }; h.ultToque = 0;
        }
        if (qual !== T.qual || !livre) { if (livre && T.t < G.toque) { h.ultToque = T.qual; h.pausaT = 0; } if (h.loc) som(200, .04); h.desl = null; h.loc = false; h.deslSolto = !qual; return; }
        T.t += dt; if (T.t < G.andaTempo) return; if (!h.loc) { h.loc = true; T.a0 = giroMao; som(T.corre ? 520 : 420, .06); }
        T.v += ((T.corre ? G.corre : G.anda) * (T.qual > 0 ? 1 : .8) - T.v) * (1 - Math.exp(-dt * 8)); const k = T.v * T.qual * dt * (JM.ritmo || 1); if (!anda) anda = [cab.f[0] * k, cab.f[2] * k];
        const g = Math.atan2(sin(giroMao - T.a0), cos(giroMao - T.a0)), quer = abs(g) < G.viraMorto ? 0 : clamp((g - Math.sign(g) * G.viraMorto) * G.vira, -G.viraMax, G.viraMax); T.w = (T.w || 0) + (quer - (T.w || 0)) * (1 - Math.exp(-dt * 10)); if (abs(T.w) > .02) giro += T.w * dt;
    }
    function gestos(fr, s, h, dt, cab, W, WQ) {
        const J = n => { const j = s.hand.get(n), p = j && fr.getJointPose(j, ref); return p && { p: W(p.transform.position), q: WQ(p.transform.orientation), r: p.radius || .008 }; };
        const w = J("wrist"), t = J("thumb-tip"), A = J("index-finger-phalanx-proximal"), B = J("index-finger-phalanx-intermediate"), C = J("index-finger-phalanx-distal"), I = J("index-finger-tip"), K = J("pinky-finger-phalanx-proximal");
        if (!w || !t || !A || !B || !C || !I || !K) { h.loc = false; h.desl = h.nav = null; h.fech = 0; return; }
        const cv = DEDOS.map(d => { const a = J(d + "-phalanx-proximal"), b = J(d + "-tip"); return a && b ? len(sub(b.p, w.p)) / len(sub(a.p, w.p)) : 9; });
        h.dedo = I.p; h.pol = t.p; h.ponta = cv[0] > 1.55;   /* ponta do indicador e se ele está esticado (para tocar na telinha) */
        const lim = h.fech ? G.abre : G.punho, fechou = cv[1] < lim && cv[2] < lim && cv[3] < lim && cv[0] < 1.75; h.pin = len(sub(t.p, I.p));
        if (s.handedness === "left") { if (!h.loc && !h.nav) atalhoMenu(h, t, I, w, A, K, cv, dt, cab); else h.palma = false; }
        navegar(h, t, I, A, K, J("middle-finger-tip"), cv, dt, cab, s.handedness); atalhoMic(h, t, J("pinky-finger-tip"), J("ring-finger-tip"), cv, dt, s.handedness);
        {
            if (JM.ia.gravando && s.handedness === micLado) { const e = 1.2 + 1.3 * JM.aula.volume; JM.extras.push([mMic, trs(add(I.p, [0, .075, 0]), Q0, [e, e, e])]); }
        }
        h.fech = fechou ? (h.fech || 0) + dt : 0; h.aberta = fechou ? 0 : (h.aberta || 0) + dt;
        const right = s.handedness !== "left", F = norm(sub(A.p, w.p)), n = norm(sub(A.p, K.p)), La = mul(norm(cross(n, F)), right ? 1 : -1), u = norm(add(mul(norm(sub(C.p, B.p)), .6), La)), f = mul(norm(cross(u, n)), right ? 1 : -1);
        h.base = { p: mix3(w.p, A.p, .8), f: F, u: norm(sub(A.p, K.p)) };   /* para segurar uma arma (mod_35): meio do punho, frente e lado do polegar */
        const sd = (p, a, b) => { const ab = sub(b, a), k = clamp(dot(sub(p, a), ab) / dot(ab, ab), 0, 1); return len(sub(p, add(a, mul(ab, k)))); };
        const d = min(sd(t.p, A.p, B.p), sd(t.p, B.p, C.p)) - t.r - B.r;
        /* andar: a ponta do indicador, a lateral dele com a mão fechada, ou a ponta do anelar com indicador e médio esticados */
        const an = J("ring-finger-tip"), mi = J("pinky-finger-tip"), dp = h.pin - t.r - I.r, da = an ? len(sub(t.p, an.p)) - t.r - an.r : 9, q0 = h.desl ? h.desl.qual : 0, punho = fechou && h.fech > .18;
        if (!punho) h.ladoSolto = false; else if (d > G.solta) h.ladoSolto = true;   /* fechar a mão com o polegar já em cima do dedo não anda */
        const pelaPonta = dp < (q0 > 0 && h.jeito === 1 ? G.pincaSolta : G.pinca), peloLado = punho && (q0 > 0 && h.jeito === 2 ? d < G.solta : h.ladoSolto && d < G.toca), peloAnelar = da < (q0 < 0 ? G.pincaSolta : G.mic) && cv[0] > 1.35 && cv[1] > 1.35 && dp > G.pincaSolta && (q0 < 0 || !mi || da < len(sub(t.p, mi.p)) - t.r - mi.r);   /* no mínimo é o microfone: vale o dedo mais perto */
        const qual = q0 < 0 ? (peloAnelar ? -1 : 0) : pelaPonta || peloLado ? 1 : peloAnelar && !q0 ? -1 : 0; if (qual > 0 && !q0) h.jeito = peloLado ? 2 : 1;
        const dl = norm(cross(F, abs(F[1]) > .95 ? cab.f : Y)), al = cross(dl, F); deslizar(h, qual, Math.atan2(dot(n, al), dot(n, dl)), dt, cab, s.handedness);
        if (h.loc) {   /* setas em cima da mão: mostram para onde está indo; correndo elas crescem */
            const c = add(A.p, [0, .075, 0]), b = norm(sub(cab.p, c)), q = qMul(qAxis(Y, Math.atan2(b[0], b[2])), qAxis(X, -Math.asin(clamp(b[1], -1, 1)))), T = h.desl, e = T.corre ? 1.9 : 1.3, w = T.w || 0;
            [T.qual > 0, w > .15, T.qual < 0, w < -.15].forEach((on, i) => { if (on) JM.extras.push([mSeta, trs(c, qMul(q, qAxis(Z, i * PI / 2)), [e, e, e]), 1]); });
        }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: LEITURA E DESENHO DAS MÃOS E CONTROLES */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const OSSOS = [["wrist", "thumb-metacarpal", "thumb-phalanx-proximal", "thumb-phalanx-distal", "thumb-tip"], ...DEDOS.map(d => ["wrist", d + "-metacarpal", d + "-phalanx-proximal", d + "-phalanx-intermediate", d + "-phalanx-distal", d + "-tip"])];
    function desenharMao(fr, s, h, W) {
        const br = h.loc || h.nav && !h.nav.fim ? .35 : 0, P = {};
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
        const x = gp.axes[2] || 0, y = gp.axes[3] || 0, by = !!(gp.buttons[5] && gp.buttons[5].pressed); if (by && !h.by) { som(480, .07); JM.tela.alternar(); } h.by = by; const ax = !!(gp.buttons[4] && gp.buttons[4].pressed); if (ax && !h.ax && JM.armas && JM.cenario === "salao") JM.armas.trocar(); h.ax = ax;   /* B ou Y: abre ou esconde a telinha; A ou X: troca, saca ou guarda a arma */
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
        if (!JM.painelVR || h.loc || h.nav || !h.rp) { h.painel = h.alca = null; return; }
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
            h.fech = 0; h.loc = h.palma = h.usou = false; h.dedo = h.nav = h.desl = null;   /* trocou a mão pelo controle: esquece os gestos */
            const T0 = (g || r) && (g || r).transform; if (T0) { h.p = W(T0.position); h.q = WQ(T0.orientation); h.base = { p: h.p, f: h.rd || [0, 0, -1], u: qRot(h.q, [0, 0, -1]) }; const n = JM.extras.length; maoDoControle(s, h, dt); guardarOssos(h, n); }
            controle(s, h, dt, cab); if (!h.tp) apontar(h);
        }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: LIGAÇÃO COM O mod_03_cena.js           */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* tremidinha no controle: quem = mão (h) ou lado ("left", "right"); sem controle não faz nada */
    JM.pulso = (quem, forca, ms) => { if (!JM.opcoes.vibrar || !JM.emVR) return; for (const [s, h] of maos) if (h === quem || h.lado === quem) { const a = s.gamepad && s.gamepad.hapticActuators && s.gamepad.hapticActuators[0]; if (a && a.pulse) try { a.pulse(forca, ms); } catch (e) { } } };
    JM.loco = {
        audio, som, get viajando() { return !!viagem; },
        /* passou por uma porta: o que estava guardado vai para as medidas da sala nova (mod_22) */
        cruzou(P, V) { if (viagem && !viagem.foi) { const a = P([viagem.a[0], 0, viagem.a[1]]); viagem.a = [a[0], a[2]]; } if (passoA) passoA.d = V(passoA.d); for (const h of maos.values()) { h.dest = null; if (h.nav) h.nav.l = []; } },
        iniciar(s, r) {
            ses = s; ref = r; zerar();
            /* pinça (mãos) ou gatilho (controles) = arrastar a telinha pela alça, pegar uma peça de xadrez ou apertar na telinha; segurar e arrastar = mover a peça ou rolar */
            s.addEventListener("selectstart", e => {
                const h = maos.get(e.inputSource); if (!h || h.loc || h.nav || h.tp || h.palma || h.fech > 0 && h.pin > .03) return; const m = JM.mods, p = JM.painelVR;
                h.usou = !!(p && p.agarrar(h) || JM.vr && JM.vr.pegar(h) || m && m.vivos.size && m.pegar(h) || JM.xadrez && JM.xadrez.pegar(h) || JM.dama && JM.dama.pegar(h) || JM.armas && !h.ponto && JM.armas.pinca(h)); if (h.usou) return;
                h.usou = !!h.ponto; if (p) p.apertar(h);
            });
            for (const ev of ["select", "selectend"]) s.addEventListener(ev, e => { const h = maos.get(e.inputSource); if (!h) return; if (ev === "selectend") h.usou = false; if (h.vr) { if (ev === "selectend") JM.vr.soltar(h); } else if (h.mod) JM.mods.soltar(h); else if (h.peca) { JM.xadrez.soltar(h); JM.dama.soltar(h); } else if (h.arma) JM.armas.soltaPinca(h); else if (JM.painelVR) JM.painelVR.soltar(h); });
        },
        fim() { ses = ref = null; zerar(); },
        mover, ler, dentro,
        /* leva o jogador até (x, z), olhando para o rumo dado (0 = quadro-negro). meio = o que fazer no escuro (trocar o cenário) */
        ir(x, z, rumo, meio) { if (viagem && viagem.meio && !viagem.foi) viagem.meio(); viagem = null; teleportar([x, z]); viagem.g = rumo; viagem.meio = meio; }
    };
    JM.registrar("maos", 80, async function () { malhas(); document.addEventListener("jogo:opcao", e => { if (e.detail === "pele") malhas(); }); JM.castelo.aoCruzar.push(JM.loco.cruzou); });
})();
