/* =====================================================================
   abpvr — nucleo/Arsenal.js
   A arma que a pessoa leva. Vale no parque inteiro; só some da mão dentro dos jogos que não usam arma (os que usam têm static armado = true).
     arsenal.pegar(id) · devolver(id) · trocar(id) · sacar(true ou false) · recarregar()     tem = as que ela leva, atual, balas
   - Celular: Atirar (o mesmo dedo arrasta a mira), Mirar, Trocar, Recarregar e Largar; tocar nas balas guarda ou saca. O tiro vai no centro da tela, com uma ajuda pequena.
   - PC: botão esquerdo atira, direito mira, Q troca, R recarrega, X guarda, T larga.
   - A arma empurra a mira para cima (coice); quem joga puxa para baixo para compensar. Arma largada fica no chão e pode ser pega de novo.
   - VR: gatilho ou pinça da mão direita atira; a esquerda segura as armas longas pela frente, ou troca de arma; botão A recarrega.
   Um bloco recebe tiros por duas portas:
     tiro(o, d, max)   o = de onde, d = para onde (mundo). Devolve { d: distância, cor, pegou(dano, ponto, id) } ou null
     miras()           lugares (mundo) que a mira do celular pode procurar: [{ p: Vector3, r: raio }]
   Tiro nunca machuca pessoas. Amigos veem a arma e os tiros: recados "arma" { a } e "tiro" { a, p, d }.
   ===================================================================== */
import { Vector3, Quaternion, Matrix4, InstancedMesh, SphereGeometry, CylinderGeometry, MeshBasicMaterial, Mesh, Color, DynamicDrawUsage } from "three";
import { arma, capsula, ARMAS } from "abpvr/armas";
const GUARDA = "modelagem_jogo_armas", v = new Vector3(), w = new Vector3(), q = new Quaternion(), M = new Matrix4(), E = new Vector3(), Z = new Vector3(0, 0, 1), UM = new Vector3(1, 1, 1), X = new Vector3(1, 0, 0), C = new Color(), { max, min, abs, sin, cos, PI, hypot } = Math, volta = a => Math.atan2(sin(a), cos(a)), curto = p => p.toArray().map(n => +n.toFixed(2)), num = (n, m) => Number.isFinite(n) && abs(n) <= m;
/* distância até uma caixa [x0, x1, z0, z1, altura], ou null */
export function naCaixa(o, f, [x0, x1, z0, z1, h], r) { let a = 0, b = r; for (const [p, k, m, n] of [[o.x, f.x, x0, x1], [o.z, f.z, z0, z1], [o.y, f.y, -1, h]]) { if (abs(k) < 1e-6) { if (p < m || p > n) return null; continue; } const s = (m - p) / k, t = (n - p) / k; a = max(a, min(s, t)); b = min(b, max(s, t)); } return a <= b && a > .001 ? a : null; }

/* rastro, poeira, clarão fraco e cartuchos: poucas malhas, usadas de novo */
class Efeitos {
    constructor(cena) {
        const im = (g, m, n) => { const o = new InstancedMesh(g, m, n); o.instanceMatrix.setUsage(DynamicDrawUsage); o.frustumCulled = false; o.visible = false; cena.add(o); return o; }; this.r = Array.from({ length: 24 }, () => ({ t: 0, a: new Vector3(), d: new Vector3(), l: 0 })); this.p = Array.from({ length: 110 }, () => ({ t: 0, T: 1, p: new Vector3(), v: new Vector3(), r: .01, g: 0 })); this.c = Array.from({ length: 14 }, () => ({ t: 0, p: new Vector3(), v: new Vector3(), g: 0 }));
        this.mr = im(new CylinderGeometry(1, 1, 1, 5).rotateX(PI / 2), new MeshBasicMaterial({ color: 0xffe0a8, transparent: true, opacity: .5, depthWrite: false }), 24); this.mp = im(new SphereGeometry(1, 7, 5), new MeshBasicMaterial({ color: 0xffffff }), 110); for (let i = 0; i < 110; i++) this.mp.setColorAt(i, C); const k = capsula().children[0]; this.mc = im(k.geometry, k.material, 14); this.i = this.j = this.k = 0; this.fogo = new Mesh(new SphereGeometry(1, 10, 8), new MeshBasicMaterial({ color: 0xe8a050, transparent: true, opacity: .45, depthWrite: false })); this.fogo.visible = false; this.tf = 0; cena.add(this.fogo);
    }
    rastro(a, b) { const r = this.r[this.i = (this.i + 1) % 24]; r.a.copy(a); r.d.copy(b).sub(a); r.l = r.d.length(); r.d.normalize(); r.t = r.T = min(.12, .03 + r.l / 400); }
    poeira(p, cor, n = 7, forca = 1, r = 1) { for (let i = 0; i < n; i++) { const j = this.j = (this.j + 1) % 110, o = this.p[j]; o.t = o.T = .25 + Math.random() * .35; o.p.copy(p); o.v.set(Math.random() - .5, Math.random() * .9, Math.random() - .5).multiplyScalar(2.2 * forca); o.r = (.007 + Math.random() * .013) * r; this.mp.setColorAt(j, C.set(cor).multiplyScalar(.75 + Math.random() * .5)); } this.mp.instanceColor.needsUpdate = true; }
    clarao(p, s) { this.fogo.position.copy(p); this.fogo.scale.setScalar(.022 * s); this.tf = .045; }
    capsula(p, x) { const c = this.c[this.k = (this.k + 1) % 14]; c.t = 1.4; c.p.copy(p); c.v.copy(x).multiplyScalar(1.3 + Math.random() * .6); c.v.y += 1.6 + Math.random() * .5; c.g = Math.random() * 6; }
    animar(dt, chao) {
        this.tf -= dt; this.fogo.visible = this.tf > 0; let n = 0; for (const r of this.r) { if (r.t <= 0) continue; r.t -= dt; const k = 1 - max(0, r.t) / r.T, c = min(r.l * .5, 6), a = min(r.l, k * r.l), l = min(c, r.l - a); if (l < .05) continue; M.compose(v.copy(r.a).addScaledVector(r.d, a + l / 2), q.setFromUnitVectors(Z, r.d), E.set(.0045, .0045, l)); this.mr.setMatrixAt(n++, M); } this.mr.count = n; this.mr.visible = n > 0; if (n) this.mr.instanceMatrix.needsUpdate = true;
        let tem = false; this.p.forEach((o, i) => { if (o.t > 0) { tem = true; o.t -= dt; o.v.y -= 5 * dt; o.p.addScaledVector(o.v, dt); if (o.p.y < .01) o.p.y = .01; M.compose(o.p, q.identity(), E.setScalar(o.r * (.4 + .6 * max(0, o.t / o.T)))); } else M.makeScale(0, 0, 0); this.mp.setMatrixAt(i, M); }); this.mp.visible = tem; if (tem) this.mp.instanceMatrix.needsUpdate = true;
        n = 0; for (const c of this.c) { if (c.t <= 0) continue; c.t -= dt; c.v.y -= 9 * dt; c.p.addScaledVector(c.v, dt); if (c.p.y < .01) { c.p.y = .01; c.v.set(c.v.x * .3, abs(c.v.y) > .6 ? -c.v.y * .3 : 0, c.v.z * .3); } else c.g += dt * 18; M.compose(c.p, q.setFromAxisAngle(X, c.g), UM); this.mc.setMatrixAt(n++, M); } this.mc.count = n; this.mc.visible = n > 0; if (n) this.mc.instanceMatrix.needsUpdate = true;
    }
}

export class Arsenal {
    constructor(jogo) { this.jogo = jogo; this.tem = []; this.atual = null; this.sacada = true; this.balas = {}; this.modelos = new Map(); this.cd = 0; this.rec = 0; this.k = 0; this.tm = 0; this.atira = false; this.mao = null; this.dele = new Map(); this.chao = []; this.sobe = this.desce = this.rajada = 0; this.mira = false; try { const d = JSON.parse(localStorage.getItem(GUARDA)); if (d && Array.isArray(d.tem)) { this.tem = d.tem.filter((x, i, l) => Object.hasOwn(ARMAS, x) && l.indexOf(x) === i); this.atual = this.tem.includes(d.atual) ? d.atual : this.tem[0] || null; this.sacada = d.sacada !== false; } } catch (e) { } this.pose = dt => this.corpo(dt); this.luta = { tecla: (c, a) => this.tecla(c, a), clique: (b, a) => { if (b === 0) a && !this.jogo.painelAberto ? this.aperta() : this.atira = false; if (b === 2) this.mira = a; } }; }
    montar() { this.fx = new Efeitos(this.jogo.cena); }
    guardar() { try { localStorage.setItem(GUARDA, JSON.stringify({ tem: this.tem, atual: this.atual, sacada: this.sacada })); } catch (e) { } }

    /* ---------------- pegar, trocar, guardar ---------------- */
    get pode() { const J = this.jogo; return !J.naEntrada && !J.mao && !J.jogador.monta && (!J.partida || !!J.partida.classe.armado && !J.partida.semArma); }
    get naMao() { return !!this.atual && this.sacada && this.pode; }
    get A() { return ARMAS[this.atual]; }
    modelo(id) { let m = this.modelos.get(id); if (!m) { m = arma(id); m.visible = false; m.traverse(o => { o.frustumCulled = false; }); this.jogo.cena.add(m); this.modelos.set(id, m); } return m; }
    pegar(id) { if (!Object.hasOwn(ARMAS, id)) return; this.tiraDoChao(id); if (!this.tem.includes(id)) this.tem.push(id); this.balas[id] = ARMAS[id].tiros; this.sacada = true; this.trocar(id); }
    devolver(id) { this.tem = this.tem.filter(x => x !== id); if (this.atual === id) { this.atual = this.tem[0] || null; this.rec = 0; this.mudou(); } this.mec("tira", .3); this.guardar(); }
    /* a arma deixou de existir (criação apagada) */
    esquecer(id) { this.tiraDoChao(id); const m = this.modelos.get(id); if (m) { m.removeFromParent(); this.modelos.delete(id); } for (const [p, x] of this.dele) if (x.a === id) this.largou(p); delete this.balas[id]; if (!this.tem.includes(id)) return; this.tem = this.tem.filter(x => x !== id); if (this.atual === id) { this.atual = this.tem[0] || null; this.rec = 0; this.atira = this.mira = false; } this.guardar(); this.mudou(); }
    trocar(id) { if (!this.tem.length) return; this.atual = id || this.tem[(this.tem.indexOf(this.atual) + 1) % this.tem.length]; this.rec = 0; this.cd = .25; this.mao = null; this.atira = this.atira && !!this.A.auto; this.mira = false; this.mec("ferrolho", .3); this.jogo.aviso(this.A.nome + "."); this.mudou(); this.guardar(); }
    sacar(sim = !this.sacada) { this.sacada = sim; this.atira = this.mira = false; this.mec("seco", .35); this.guardar(); }
    get cheia() { return (this.balas[this.atual] ?? this.A.tiros) >= this.A.tiros; }
    recarregar() { if (!this.atual || this.rec > 0 || this.cheia) return; const A = this.A, s = this.jogo.som, t = A.recarga; this.rec = t; for (const [n, k, r] of A.barulhos || []) this.mec(n, .4, t * k, r); }
    /* som gravado de peça; sem ele, o ferro feito na hora */
    mec(n, vol, espera = 0, ritmo = 1) { const s = this.jogo.som; if (!s.gravado(n, vol, espera, 1, ritmo)) s.ferro(1900, vol * .2, espera); }
    /* larga no chão, na frente da pessoa. As outras ficam guardadas */
    largar() {
        const J = this.jogo, id = this.atual, j = J.jogador; if (!id || !this.naMao) return; this.tiraDoChao(id); const g = arma(id), p = J.emVR ? this.modelo(id).position.clone() : j.pos.clone().add(v.set(-sin(j.rumo) * .55, 1, -cos(j.rumo) * .55)); g.position.copy(p); g.rotation.set(0, Math.random() * 6.28, PI / 2, "YXZ"); J.cena.add(g); this.chao.push({ id, g, vy: 0 }); if (this.chao.length > 5) this.tiraDoChao(this.chao[0].id); this.tem = this.tem.filter(x => x !== id); this.atual = this.tem[0] || null; this.sacada = false; this.rec = 0; this.atira = this.mira = false; this.guardar(); this.mudou(); J.aviso(ARMAS[id].nome + " no chão." + (this.atual ? " As outras estão guardadas." : ""));
    }
    tiraDoChao(id) { const i = this.chao.findIndex(c => c.id === id); if (i < 0) return; const [c] = this.chao.splice(i, 1); c.g.removeFromParent(); c.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    /* botão para pegar a arma largada que está perto */
    noChao() { if (!this.pode) return null; const p = this.jogo.jogador.pos; let m = null, D = 1.5; for (const c of this.chao) { const d = hypot(c.g.position.x - p.x, c.g.position.z - p.z); if (d < D) { D = d; m = c; } } return m && { texto: "Pegar: " + ARMAS[m.id].nome, faz: () => this.pegar(m.id) }; }
    tecla(c, a) { if (c === "KeyQ") { if (a && this.tem.length > 1) this.trocar(); return true; } if (c === "KeyR") { if (a) this.recarregar(); return true; } if (c === "KeyX") { if (a) this.sacar(); return true; } if (c === "KeyT") { if (a) this.largar(); return true; } return false; }
    /* botões atrás de "Opções" */
    opcoes() { if (!this.atual || !this.pode) return []; const l = []; if (this.sacada && !this.cheia) l.push({ texto: "Recarregar", faz: () => this.recarregar() }); if (this.sacada && this.tem.length > 1) l.push({ texto: "Trocar de arma", faz: () => this.trocar() }); l.push({ texto: this.sacada ? "Guardar a arma" : "Sacar a arma", faz: () => this.sacar() }); if (this.sacada) l.push({ texto: "Largar no chão", faz: () => this.largar() }); return l; }
    /* sem arma nenhuma, o corpo tem de soltar a pose na hora: a pessoa se mexe antes do Arsenal em cada quadro */
    mudou() { this.jogo.marca = ""; if (!this.atual && this.jogo.jogador.pose === this.pose) this.jogo.jogador.pose = null; }
    /* defeito numa arma: ela sai da mão e o jogo continua */
    desarmar() { const id = this.atual; this.tem = this.tem.filter(x => x !== id); this.atual = null; this.sacada = false; this.rec = 0; this.atira = this.mira = false; this.mao = null; const m = this.modelos.get(id); if (m) m.visible = false; this.guardar(); this.mudou(); return id && ARMAS[id] ? ARMAS[id].nome : ""; }

    /* ---------------- o tiro ---------------- */
    /* um toque rápido vale um tiro, mesmo que o dedo já tenha saído quando o quadro chega */
    aperta() { this.atira = true; this.pedido = this.jogo.t; }
    /* a primeira coisa no caminho: bloco, parede ou chão */
    caminho(o, d, alc) {
        let r = { d: alc, nada: true }; if (d.y < -.001) { const t = -o.y / d.y; if (t < r.d) r = { d: t, cor: 0x7a6a50 }; } for (const b of this.jogo.blocos) { if (b.nasce !== undefined || !b.raiz.visible) continue; if (b.tiro) { const x = b.tiro(o, d, r.d); if (x && x.d < r.d) r = x; } if (!b.obstaculos.length && !b.muros) continue; const l = b.paraLocal(o, new Vector3()), f = b.direcaoLocal(d, new Vector3()); for (const c of b.muros || []) { const t = naCaixa(l, f, c, r.d); if (t !== null) r = { d: t, cor: 0x9a9288 }; } for (const c of b.obstaculos) { const t = naCaixa(l, f, [c[0], c[1], c[2], c[3], c[4] || .8], r.d); if (t !== null) r = { d: t, cor: 0x8a7458 }; } } return r;
    }
    /* fora do VR: o ponto embaixo da mira. No celular ela procura o alvo mais perto do centro */
    ponto() {
        const J = this.jogo, c = J.camera, j = J.jogador, o = c.getWorldPosition(new Vector3()), d = new Vector3(0, 0, -1).applyQuaternion(c.getWorldQuaternion(q)), alc = this.A.alc; const pula = max(0, w.copy(j.pos).setY(j.pos.y + 1.4).sub(o).dot(d)); o.addScaledVector(d, pula); const r = this.caminho(o, d, alc); /* o centro da tela já está em cima de algo que leva tiro */ if (r.pegou) return o.addScaledVector(d, r.d + .12); if (J.controles.toque) { let m = null, mb = this.mira ? .035 : .07; for (const b of J.blocos) if (b.miras && b.raiz.visible) for (const { p } of b.miras()) { v.copy(p).sub(o); const n = v.length(), a = v.angleTo(d); if (n < min(alc, r.d + 1) && n > 1 && a < mb && w.copy(p).sub(j.pos).dot(d) > 0) { mb = a; m = p; } } if (m) return m.clone(); }
        return o.addScaledVector(d, max(2, r.d));
    }
    boca(id = this.atual) { const m = this.modelo(id); m.updateMatrixWorld(true); return m.localToWorld(new Vector3().copy(m.userData.boca)); }
    disparar() {
        const J = this.jogo, A = this.A, id = this.atual, m = this.modelo(id); this.balas[id] ??= A.tiros; if (this.balas[id] <= 0) { this.cd = .3; this.mec("seco", .4); this.recarregar(); return; } this.balas[id]--; this.cd = A.cd; this.k = 1; this.tp = A.cd; this.tm = 1.3; let de = this.boca(), d; if (J.emVR) d = new Vector3(0, 0, -1).applyQuaternion(m.quaternion); else { const p = this.ponto(); this.mirado = p; const c = w.copy(J.jogador.pos).setY(J.jogador.pos.y + 1.42).clone(); /* o cano ainda pode estar subindo: sai de perto do ombro */ d = p.clone().sub(c).normalize(); de = c.addScaledVector(d, .75).add(v.set(-d.z, 0, d.x).multiplyScalar(.16)); d = p.sub(de).normalize(); }
        J.som.tiro(A.voz || id, A.som, 1, A.forte); this.fx.clarao(this.boca(), A.coice > .9 ? 1.7 : 1); const tiros = []; for (let i = 0; i < A.n; i++) { const e = d.clone().add(v.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(A.abre * 2)).normalize(), r = this.caminho(de, e, A.alc), p = de.clone().addScaledVector(e, r.d); this.fx.rastro(de, p); if (!r.nada) { if (r.pegou) r.pegou(A.dano * (A.n > 1 ? max(.45, 1 - r.d / A.alc * .7) : 1), p, id); if (r.cor !== undefined) this.fx.poeira(p, r.cor, A.n > 1 ? 3 : 7); } tiros.push(p); }
        if (A.ejeta !== false) setTimeout(() => { if (this.atual === id && m.visible) this.fx.capsula(m.localToWorld(v.copy(m.userData.janela)), w.set(1, 0, 0).applyQuaternion(m.quaternion)); }, m.userData.bomba ? 330 : 0);
        if (J.emVR) { for (const h of J.maos.lista) if (h.ativa && (h.lado === "right" || h === this.mao)) h.vibrar(min(1, .35 + A.coice * .5), 30 + A.coice * 45); } else { const k = .036 * A.coice * min(1, .5 + this.rajada++ * .12) * (this.mira ? .75 : 1); this.sobe += k; if (!A.auto) this.desce += k * .65; J.jogador.rumo += (Math.random() - .5) * .009 * A.coice; }
        if (m.userData.bomba) { this.mec("bomba", .45, .26); } J.amigos.enviar({ t: "tiro", a: id, p: curto(de), d: curto(d) }); if (this.balas[id] <= 0) this.vazia = .35;
    }

    /* ---------------- a cada quadro ---------------- */
    animar(dt) {
        const J = this.jogo, on = this.naMao; this.fx.animar(dt); this.cd = max(0, this.cd - dt); this.tm = max(0, this.tm - dt); this.k *= Math.exp(-dt * 13); this.coice(dt, on); this.tp = (this.tp || 0) - dt; if (on !== this.antes || on && this.atual !== this.deu) { this.antes = on; this.deu = this.atual; J.marca = ""; if (on) J.oficina.contar([this.atual]); J.amigos.enviar({ t: "arma", a: on ? this.atual : null }); if (!on) { this.atira = false; this.pedido = undefined; } }
        /* botões e teclas: só quando nenhum jogo está usando */
        if (on && !J.emVR) { if (J.gatAgora !== this.meus || !this.meus) { this.meus = [{ texto: "Atirar", icone: "tiro", arrasta: true, aperta: () => this.aperta(), solta: () => { this.atira = false; } }, { texto: "Trocar de arma", icone: "troca", aperta: () => { if (this.tem.length > 1) this.trocar(); else J.aviso("Pegue mais armas no estande."); } }, { texto: "Recarregar", icone: "bala", aperta: () => this.recarregar() }, { texto: "Mirar", icone: "lente", arrasta: true, aperta: () => { this.mira = !this.mira; } }, { texto: "Largar", aperta: () => this.largar() }]; J.gatilhos(this.meus); } if (!J.controles.luta) J.controles.luta = this.luta; if (!J.jogador.pose) J.jogador.pose = this.pose; } else { if (this.meus && J.gatAgora === this.meus) J.gatilhos(null); this.meus = null; if (J.controles.luta === this.luta) J.controles.luta = null; if (J.jogador.pose === this.pose) J.jogador.pose = null; }
        for (const [id, m] of this.modelos) m.visible = on && id === this.atual && !(J.emVR && !this.vr()); this.contar(on); if (!on) { this.rec = 0; return; } const A = this.A, m = this.modelo(this.atual); if (J.painelAberto && !J.emVR) this.atira = false;
        if (this.rec > 0) { this.rec -= dt; if (this.rec <= 0) { this.rec = 0; this.balas[this.atual] = A.tiros; } } else if (this.vazia > 0) { this.vazia -= dt; if (this.vazia <= 0) this.recarregar(); }
        if (J.emVR) { this.noVR(m); const h = J.maos.lista.find(h => h.lado === "right"), g = h && h.fonte && h.fonte.gamepad, a = !!(g && g.buttons[4] && g.buttons[4].pressed); if (a && !this.ba) this.recarregar(); this.ba = a; } this.pecas(m, A); const pede = this.atira || this.pedido !== undefined && J.t - this.pedido < .35; if (pede && !this.cd && !(this.rec > 0) && (!J.partida || !J.partida.semTiro)) { if (J.emVR ? m.visible : true) this.disparar(); this.pedido = undefined; if (!A.auto) this.atira = false; }
    }
    /* o coice sobe a vista; nas armas de um tiro por vez ela volta um pouco. Mirar aproxima a câmera */
    coice(dt, on) {
        const J = this.jogo, j = J.jogador; for (const c of this.chao) { const y = J.piso(c.g.position) + .025; if (c.g.position.y > y) { c.vy -= 9 * dt; c.g.position.y = max(y, c.g.position.y + c.vy * dt); if (c.g.position.y === y) this.mec("poe_longa", .3); } } if (on && J.som.a && !J.som.gr) J.som.gravados(); if (J.emVR) { this.sobe = this.desce = j.zoom = 0; this.mira = false; J.controles.fino = 1; return; } if (!on || J.painelAberto) this.mira = false; if (!this.atira && !this.cd) this.rajada = 0;
        if (on) { const a = this.sobe * (1 - Math.exp(-dt * 24)); this.sobe -= a; let b = 0; if (this.sobe < .002 && this.desce > 0) { b = this.desce * (1 - Math.exp(-dt * 7)); this.desce -= b; } j.inclina = min(.45, j.inclina + a - b); } else this.sobe = this.desce = 0;
        const z0 = j.zoom || 0, q = this.mira ? 1 : 0; if (z0 !== q) { j.zoom = abs(q - z0) < .004 ? q : z0 + (q - z0) * (1 - Math.exp(-dt * 14)); if (!on && !q && J.partida && !J.partida.classe.livre) j.zoom = 0; J.camera.fov = J.fovBase * (1 - j.zoom * ((this.A || {}).zoom || .32)); J.camera.updateProjectionMatrix(); J.controles.fino = 1 - j.zoom * ((this.A || {}).fino || .35); } const b = this.meus && document.querySelector("#j-gatilhos .d3"); if (b) b.classList.toggle("ligado", this.mira);
    }
    /* ferrolho, bomba e carregador */
    pecas(m, A) { const U = m.userData, u = this.rec > 0 ? 1 - this.rec / A.recarga : -1; if (U.mov) { const p = U.bomba ? this.tp > 0 && u < 0 ? sin(PI * min(1, max(0, (A.cd - this.tp - .24) / .36))) : u >= 0 ? max(0, sin((u - .85) / .15 * PI)) * (u > .85) : 0 : u >= 0 ? (u > .2 && u < .9 ? 1 : 0) : min(1, this.k * 1.4 * (this.k > .25)); U.mov.position.z = U.curso * max(0, p); } if (U.pente) { if (U.tambor) { const a = u < 0 ? 0 : min(1, u * 6) * min(1, (1 - u) * 6); U.pente.position.set(-.034 * a, -.006 * a, 0); } else { U.pente.visible = !(u > .22 && u < .5); U.pente.position.y = u < 0 ? 0 : u < .22 ? -max(0, u - .1) * 1.4 : u > .5 ? -max(0, .62 - u) * 1.4 : 0; } } }
    contar(on) {
        const J = this.jogo, e = this.el || (this.el = document.getElementById("j-balas")); if (!e) return; if (!e.onclick) e.onclick = () => { if (this.atual && this.pode) this.sacar(); }; const cel = J.controles.toque, ver = this.atual && this.pode && !J.emVR && (on || cel), t = !ver ? "" : (on ? (this.rec > 0 ? "…" : this.balas[this.atual] ?? this.A.tiros) + "|/" + this.A.tiros + "|" + (cel ? "Guardar" : this.A.nome) : "||Sacar " + this.A.nome); if (t === this.txt) return; this.txt = t; e.hidden = !t; if (t) t.split("|").forEach((x, i) => { e.children[i].textContent = x; e.children[i].hidden = !x; });
    }

    /* ---------------- VR ---------------- */
    vr() { const h = this.jogo.maos.lista.find(h => h.lado === "right"); return h && h.ativa ? h : null; }
    cima(h) { const j = h.fonte && h.fonte.hand && h.junta.joints, a = j && j["index-finger-phalanx-proximal"], b = j && j["pinky-finger-phalanx-proximal"]; if (a && b) return new Vector3().setFromMatrixPosition(a.matrixWorld).sub(v.setFromMatrixPosition(b.matrixWorld)).normalize(); return new Vector3(0, 1, 0).transformDirection(h.mira.matrixWorld); }
    noVR(m) {
        const h = this.vr(); if (!h) return; const e = this.mao, cima = this.cima(h); if (e && !e.ativa) this.mao = null; let d = h.eixo.clone(); const U = m.userData, ap = U.apoio; if (this.mao) { d = this.mao.pinca.clone().sub(h.pinca); if (d.length() < .08) d = h.eixo.clone(); else d.normalize(); } const x = d.clone().cross(cima).normalize(), y = x.clone().cross(d); M.makeBasis(x, y, d.clone().negate()); m.quaternion.setFromRotationMatrix(M); if (this.mao) m.quaternion.multiply(q.setFromAxisAngle(X, -Math.atan2(ap.y, -ap.z))); m.position.copy(h.pinca).addScaledVector(d, -.03);
        const k = this.k * this.A.coice; m.quaternion.multiply(q.setFromAxisAngle(X, k * (this.mao ? .05 : .11))); m.position.add(v.set(0, 0, 1).applyQuaternion(m.quaternion).multiplyScalar(k * .025)); if (this.rec > 0) { const u = sin(PI * min(1, 1 - this.rec / this.A.recarga)); m.quaternion.multiply(q.setFromAxisAngle(Z, u * .5)).multiply(q.setFromAxisAngle(X, u * .25)); }
    }
    /* a mão apertou no VR e nenhum bloco quis */
    apertou(h) {
        if (!this.naMao) return null; const nada = () => { }; if (h.lado !== "left") { this.aperta(); const s = () => { this.atira = false; }; return { mexer: nada, soltar: s, perdeu: s }; } const m = this.modelo(this.atual), p = m.localToWorld(v.copy(m.userData.apoio)); if (this.A.longa && h.pinca.distanceTo(p) < .24) { this.mao = h; const s = () => { if (this.mao === h) this.mao = null; }; return { mexer: nada, soltar: s, perdeu: s }; } if (this.tem.length > 1) this.trocar(); return { mexer: nada, soltar: nada, perdeu: nada };
    }

    /* ---------------- corpo, no celular e no PC ---------------- */
    corpo(dt) {
        if (!this.atual || !this.A) return;
        const J = this.jogo, j = J.jogador, m = this.modelo(this.atual), A = this.A, d = new Vector3(), p = new Vector3(), luta = this.tm > 0 || this.atira || this.mira, u = this.rec > 0 ? sin(PI * (1 - this.rec / A.recarga)) : 0; if (luta) { if (!this.rec && this.jogo.t !== this.tq) { this.tq = J.t; this.mirado = this.ponto(); } const a = Math.atan2(this.mirado.x - j.pos.x, this.mirado.z - j.pos.z); j.corpo.rotation.y += volta(a - j.corpo.rotation.y) * (1 - Math.exp(-dt * 20)); j.corpo.updateMatrixWorld(true); }
        if (luta && !u) { d.copy(this.mirado).sub(j.maoDireita(p)).normalize(); if (A.longa) { j.apontar("d", 0, j.frente(.45, -.62, .75)); j.apontar("d", 1, j.frente(-.34, .42, 1).lerp(d, .35).normalize()); } else { j.apontar("d", 0, d.clone().add(v.set(0, -.22, 0)).normalize()); j.apontar("d", 1, d); } j.maoDireita(p); d.copy(this.mirado).sub(p).normalize(); d.y += this.k * .16 * A.coice; d.normalize(); } else if (A.longa) { j.apontar("d", 0, j.frente(.35, -1, .02)); j.apontar("d", 1, j.frente(-.3, -.1 + u * .2, 1)); j.maoDireita(p); j.frente(-.5, -.42 + u * .75, 1, d); } else { j.apontar("d", 0, j.frente(.28, -1, .12)); j.apontar("d", 1, j.frente(-.1, -.4 + u * .45, 1)); j.maoDireita(p); j.frente(-.05, -.62 + u * .8, 1, d); }
        m.position.copy(p).addScaledVector(d, -this.k * .03 * A.coice); m.up.set(0, 1, 0); m.lookAt(v.copy(m.position).sub(d)); if (u) m.quaternion.multiply(q.setFromAxisAngle(Z, u * .45)); m.updateMatrixWorld(true); if (A.longa || luta || u) this.outraMao(j, m.localToWorld(p.copy(m.userData.apoio)).add(v.set(0, u * -.06, 0)));
    }
    /* a mão esquerda vai até o apoio da arma */
    outraMao(j, p) { const o = j.braco && j.braco.e; if (!o) return; const s = new Vector3().setFromMatrixPosition(o[0].matrixWorld), c = new Vector3().setFromMatrixPosition(o[1].matrixWorld), f = new Vector3().setFromMatrixPosition(o[2].matrixWorld), a = c.distanceTo(s), b = f.distanceTo(c) + .05, d = p.clone().sub(s), n = min(d.length(), (a + b) * .99), dir = d.normalize(), h = Math.acos(max(-1, min(1, (a * a + n * n - b * b) / (2 * a * n)))), k = j.frente(-.5, -1, -.2), e = k.addScaledVector(dir, -k.dot(dir)).normalize(), cot = s.clone().addScaledVector(dir, cos(h) * a).addScaledVector(e, sin(h) * a); j.apontar("e", 0, cot.sub(s).normalize()); c.setFromMatrixPosition(o[1].matrixWorld); j.apontar("e", 1, s.addScaledVector(dir, n).sub(c).normalize()); }

    /* ---------------- amigos ---------------- */
    contarPara(id) { if (this.naMao) this.jogo.oficina.contar([this.atual], id); if (this.naMao) this.jogo.amigos.enviar({ t: "arma", a: this.atual }, id); }
    ouvir(id, m) {
        const o = this.jogo.amigos.pessoas.get(id); if (!o) return; if (m.t === "arma") { const a = typeof m.a === "string" && Object.hasOwn(ARMAS, m.a) ? m.a : null; this.largou(id); if (a) { const g = arma(a); this.jogo.cena.add(g); this.dele.set(id, { a, g, t: 0, d: new Vector3() }); } return; }
        if (!Object.hasOwn(ARMAS, m.a) || ![m.p, m.d].every(l => Array.isArray(l) && l.length === 3 && l.every(n => num(n, 200)))) return; const A = ARMAS[m.a], p = new Vector3(...m.p), d = new Vector3(...m.d); if (d.lengthSq() < .1) return; d.normalize(); const perto = 1 / (1 + p.distanceTo(this.jogo.jogador.pos) / 9); this.jogo.som.tiro(A.voz || m.a, A.som, perto * .8, A.forte); for (let i = 0; i < min(3, A.n); i++) { const e = d.clone().add(v.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(A.abre * 2)).normalize(), r = this.caminho(p, e, A.alc), f = p.clone().addScaledVector(e, r.d); this.fx.rastro(p, f); if (r.cor !== undefined && !r.nada) this.fx.poeira(f, r.cor, 3); } const x = this.dele.get(id); if (x) { x.t = 1.2; x.d.copy(d); }
    }
    largou(id) { const x = this.dele.get(id); if (!x) return; this.dele.delete(id); x.g.removeFromParent(); x.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    /* corpo do amigo com a arma. vr = lugar da mão direita, ou null */
    noAmigo(id, b, dt, vr) {
        const x = this.dele.get(id); if (!x) return; x.g.visible = b.visible; if (!b.visible) return; x.t = max(0, x.t - dt); const A = ARMAS[x.a], d = x.t > 0 ? x.d.clone() : b.frente(-.1, vr ? -.05 : -.55, 1), p = new Vector3(); if (!vr) { if (x.t > 0) { b.apontar("d", 0, d.clone().add(v.set(0, -.3, 0)).normalize()); b.apontar("d", 1, d); } else { b.apontar("d", 0, b.frente(.3, -1, .08)); b.apontar("d", 1, b.frente(-.2, -.2, 1)); } b.mao("d", p); } else p.copy(vr); x.g.position.copy(p); x.g.up.set(0, 1, 0); x.g.lookAt(v.copy(p).sub(d)); x.g.updateMatrixWorld(true); if (!vr && (A.longa || x.t > 0)) b.alcancar("e", x.g.localToWorld(new Vector3().copy(x.g.userData.apoio)));
    }
}
