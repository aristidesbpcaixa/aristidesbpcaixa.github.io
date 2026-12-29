/* =====================================================================
   caixa de jogos — nucleo/Gestos.js
   Microgestos de andar com a mão, iguais aos da Sala de Magia (e parecidos com os da casa da Meta):
     mão fechada, polegar tocando a lateral do indicador = aparece a mira no chão;
     outro toque = vai até lá · deslizar o polegar para os lados = gira 45° · para a frente ou para trás = um passo;
     abrir a mão ou girar o punho = cancela.
   É o único jeito de se mover com as mãos, em todos os jogos. A cavalo valem os mesmos gestos, e quem vai até o ponto é o cavalo (Montaria.gesto).
   Ajuste fino em G, em metros e segundos: são os valores já testados no Quest.
   ===================================================================== */
import { Group, Mesh, InstancedMesh, MeshBasicMaterial, CylinderGeometry, RingGeometry, CircleGeometry, ShapeGeometry, Shape, Vector3, Quaternion, Matrix4, MathUtils } from "three";
const G = { toca: .0035, solta: .0095, desliza: .012, toque: .009, tempo: .45, punho: 1.3, abre: 1.55, rolar: Math.PI / 4 }, DEDOS = ["index-finger", "middle-finger", "ring-finger", "pinky-finger"], V = () => new Vector3(), Y = new Vector3(0, 1, 0), { clamp } = MathUtils;
const seg = (p, a, b) => { const ab = V().subVectors(b, a), k = clamp(V().subVectors(p, a).dot(ab) / ab.lengthSq(), 0, 1); return p.distanceTo(ab.multiplyScalar(k).add(a)); };

export class Gestos {
    constructor(jogo) { this.jogo = jogo; }
    montar() {
        const cor = c => new MeshBasicMaterial({ color: c, transparent: true, opacity: .95 }), ouro = cor(0xf5c518), R = this.raiz = new Group(); this.arco = new InstancedMesh(new CylinderGeometry(.007, .007, 1, 6).rotateX(Math.PI / 2), ouro, 40); this.arco.frustumCulled = false; const A = this.alvo = new Group(), seta = (l, h) => { const s = new Shape(); s.moveTo(-l, 0); s.lineTo(l, 0); s.lineTo(0, h); s.closePath(); return new ShapeGeometry(s); };
        for (const g of [new RingGeometry(.2, .235, 40), new RingGeometry(.03, .05, 24), seta(.07, .09).translate(0, .27, 0)]) A.add(new Mesh(g.rotateX(-Math.PI / 2), ouro)); const I = this.icones = new Group(); this.setas = {}; ["frente", "esq", "tras", "dir"].forEach((k, i) => { const m = new Mesh(seta(.011, .015).translate(0, .015, 0).rotateZ(i * Math.PI / 2), cor(0xe9e6d8)); m.material.side = 2; this.setas[k] = m; I.add(m); }); this.ponto = new Mesh(new CircleGeometry(.008, 20), cor(0xe9e6d8)); I.add(this.ponto); R.add(this.arco, A, I); R.visible = false; this.jogo.cena.add(R);
    }
    desligar(h) { h.loc = false; h.tq = null; h.fech = 0; h.solto = false; }
    /* j(nome) = { p, q, r } da junta, no mundo, ou null. Chamado a cada quadro para cada mão */
    ler(h, j, dt) {
        const aj = this.jogo.ajustes; if (aj.v.andar !== "duas" && aj.v.andar !== (h.lado === "left" ? "esq" : "dir")) return this.desligar(h);
        const w = j("wrist"), t = j("thumb-tip"), A = j("index-finger-phalanx-proximal"), B = j("index-finger-phalanx-intermediate"), C = j("index-finger-phalanx-distal"), I = j("index-finger-tip"), K = j("pinky-finger-phalanx-proximal"); if (!w || !t || !A || !B || !C || !I || !K) return this.desligar(h);
        /* mão fechada: a ponta de cada dedo perto do punho */
        const cv = DEDOS.map(d => { const a = j(d + "-phalanx-proximal"), b = j(d + "-tip"); return a && b ? b.p.distanceTo(w.p) / a.p.distanceTo(w.p) : 9; }), lim = h.fech ? G.abre : G.punho, fechou = cv[1] < lim && cv[2] < lim && cv[3] < lim && cv[0] < 1.75; h.fech = fechou ? (h.fech || 0) + dt : 0; h.aberta = fechou ? 0 : (h.aberta || 0) + dt;
        /* F = para onde o punho aponta; u e f = os dois lados em que o polegar desliza */
        const J = this.jogo.jogador, dir = h.lado !== "left", s = dir ? 1 : -1, F = V().subVectors(A.p, w.p).normalize(), n = V().subVectors(A.p, K.p).normalize(), La = V().crossVectors(n, F).normalize().multiplyScalar(s), u = V().subVectors(C.p, B.p).normalize().multiplyScalar(.6).add(La).normalize(), f = V().crossVectors(u, n).normalize().multiplyScalar(s), d = Math.min(seg(t.p, A.p, B.p), seg(t.p, B.p, C.p)) - t.r - B.r;
        /* mira: metade punho, metade linha do ombro à mão; não se mexe durante o toque */
        const om = V().set(dir ? .16 : -.16, -.22, 0).applyAxisAngle(Y, J.rumo).add(J.vista), alvo = V().subVectors(A.p, om).normalize().add(F).normalize(); if (!h.dirA) h.dirA = alvo; else if (!h.tq) h.dirA.lerp(alvo, 1 - Math.exp(-dt * 12)).normalize();
        const rol = Math.asin(clamp(V().set(1, 0, 0).applyQuaternion(w.q).y, -1, 1)); if (h.loc && (h.aberta > .3 || Math.abs(rol - h.rol0) > G.rolar)) { h.loc = false; h.tq = null; this.jogo.som.nota(200, 160, .1, "sine", .05); }
        let ev = null; const pode = fechou && h.fech > .18 && !h.leva && !h.segura, rel = V().subVectors(t.p, B.p), x = rel.dot(u), y = rel.dot(f);
        if (!pode) h.tq = null; else if (h.tq) {
            const q = h.tq, k = Math.min(1, dt * 45); q.t += dt; q.dx += (x - q.x - q.dx) * k; q.dy += (y - q.y - q.dy) * k; const m = Math.hypot(q.dx, q.dy); q.m = Math.max(q.m, m); if (!q.fim && m > G.desliza) { q.fim = true; ev = Math.abs(q.dx) > Math.abs(q.dy) ? (q.dx > 0) === dir ? "esq" : "dir" : q.dy > 0 ? "frente" : "tras"; } if (d > G.solta) { if (!q.fim && q.t < G.tempo && q.m < G.toque) ev = "toque"; h.tq = null; }
        } else if (h.solto && d < G.toca && t.p.distanceTo(I.p) > .022) h.tq = { x, y, dx: 0, dy: 0, m: 0, t: 0 };
        h.solto = pode && d > G.solta ? true : h.tq ? false : h.solto && pode;
        if (ev && !h.loc) { if (ev === "toque") { aj.feito("Mira no chão"); for (const o of this.jogo.maos.lista) o.loc = false; h.loc = true; h.rol0 = rol; this.jogo.som.nota(420, 630, .1, "sine", .08); } }
        else if (ev) { h.icone = [ev, .35]; aj.feito({ esq: "Virar à esquerda", dir: "Virar à direita", frente: "Passo à frente", tras: "Passo para trás", toque: "Ir até o ponto" }[ev]); if (ev === "esq" || ev === "dir") J.girarVR(ev === "esq" ? aj.giro : -aj.giro); if (J.monta) J.monta.gesto(ev, h.dest); else if (ev === "toque") { if (h.dest) J.teleportar(h.dest); } else if (ev === "frente" || ev === "tras") J.darPasso(ev === "frente" ? aj.v.passo : -aj.v.passo); }
        if (h.icone && (h.icone[1] -= dt) <= 0) h.icone = null; if (h.loc) this.desenhar(h, A.p);
    }
    /* arco da mão até o chão, círculo no destino e as setinhas em cima da mão */
    desenhar(h, p0) {
        const J = this.jogo.jogador, vel = V().set(h.dirA.x, Math.min(h.dirA.y, .55), h.dirA.z).normalize().multiplyScalar(J.monta ? 11 : 8.6), p = p0.clone(), a = V(), M = new Matrix4(), Q = new Quaternion(), dv = V(), eu = V(); let n = 0; for (let i = 0; i < 80; i++) { a.copy(p); vel.y -= .196; p.addScaledVector(vel, .02); if (i % 2 === 0 && n < 40) { dv.subVectors(p, a); const L = dv.length(); Q.setFromUnitVectors(eu.set(0, 0, 1), dv.divideScalar(L)); M.compose(a.lerp(p, .5), Q, eu.set(1, 1, L)); this.arco.setMatrixAt(n++, M); } if (p.y <= this.jogo.piso(p) + .01) break; }
        this.arco.count = n; this.arco.instanceMatrix.needsUpdate = true; if (!(J.monta && J.monta.corrida)) this.jogo.barrar(p, .3); p.y = this.jogo.piso(p); h.dest = p; this.alvo.position.copy(p); this.alvo.position.y += .025; this.alvo.rotation.y = J.rumo; this.icones.position.copy(p0); this.icones.position.y += .075; this.icones.lookAt(J.vista); const ic = h.icone ? h.icone[0] : ""; for (const k in this.setas) this.setas[k].material.color.setHex(ic === k ? 0xf5c518 : 0xe9e6d8); this.ponto.material.color.setHex(h.tq || ic === "toque" ? 0xf5c518 : 0xe9e6d8);
    }
    fimDoQuadro() { this.raiz.visible = this.jogo.emVR && this.jogo.maos.lista.some(h => h.loc); }
}
