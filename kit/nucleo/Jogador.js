/* =====================================================================
   kit — nucleo/Jogador.js
   A pessoa: corpo realista em terceira pessoa (celular e PC); no VR, só as mãos e a vista.
   Trocar o personagem = outro .glb em MODELO. O kit conhece dois esqueletos pelos nomes dos ossos (OSSOS); outro esqueleto: somar uma linha.
   As animações do arquivo precisam se chamar parado, andar e correr (ANDA = velocidade natural de cada uma, em m/s).
   ===================================================================== */
import { Group, Vector3, Quaternion, Matrix4, AnimationMixer, MathUtils, Skeleton } from "three";

const MODELO = "modelos/pessoa.glb", ANDA = { andar: 1.01, correr: 2.88 }, RAIO = .28, Y = new Vector3(0, 1, 0);
const OSSOS = [{ d: ["Bip01_R_UpperArm", "Bip01_R_Forearm", "Bip01_R_Hand", "Bip01_R_Finger2"], e: ["Bip01_L_UpperArm", "Bip01_L_Forearm", "Bip01_L_Hand", "Bip01_L_Finger2"] }, { d: ["mixamorigRightArm", "mixamorigRightForeArm", "mixamorigRightHand", "mixamorigRightHandMiddle1"], e: ["mixamorigLeftArm", "mixamorigLeftForeArm", "mixamorigLeftHand", "mixamorigLeftHandMiddle1"] }];
const a = new Vector3(), b = new Vector3(), q1 = new Quaternion(), q2 = new Quaternion(), giro = (d, k) => Math.atan2(Math.sin(d), Math.cos(d)) * k;

/* vira o osso x para que o osso y fique na direção dir (mundo) */
export function virarOsso(x, y, dir, forca = 1) { x.updateWorldMatrix(true, true); a.setFromMatrixPosition(x.matrixWorld); b.setFromMatrixPosition(y.matrixWorld).sub(a).normalize(); q1.setFromUnitVectors(b, dir); x.getWorldQuaternion(q2); q2.premultiply(q1); x.parent.getWorldQuaternion(q1).invert(); q2.premultiply(q1); if (forca < 1) x.quaternion.slerp(q2, forca); else x.quaternion.copy(q2); x.updateWorldMatrix(false, true); }
/* mistura parado, andar e correr pela velocidade v; o passo acompanha o chão, sem patinar */
export function misturar(A, v, dt, chao = true) { const andar = MathUtils.clamp(v / 1.1, 0, 1), corre = MathUtils.clamp((v - 2.1) / 1.4, 0, 1), k = 1 - Math.exp(-dt * 10), poe = (n, w) => A[n] && A[n].setEffectiveWeight(MathUtils.lerp(A[n].getEffectiveWeight(), w, k)); poe("parado", 1 - andar); poe("andar", andar * (1 - corre)); poe("correr", corre); if (A.andar) A.andar.setEffectiveTimeScale(chao ? MathUtils.clamp(v / ANDA.andar, .7, 2) : .15); if (A.correr) A.correr.setEffectiveTimeScale(chao ? MathUtils.clamp(v / ANDA.correr, .7, 1.7) : .15); }
/* agacha o corpo k (0 a 1): o quadril desce e os joelhos dobram, com os pés onde a animação os pôs. j = Jogador ou Boneco. Chamar logo depois de animar() */
export function dobrar(j, k) {
    const m = j.modelo; m.userData.alto ??= m.position.y; const y0 = m.userData.alto; if (k < .01) { if (m.position.y !== y0) { m.position.y = y0; m.updateMatrixWorld(true); } return; } if (m.position.y !== y0) { m.position.y = y0; m.updateMatrixWorld(true); }
    const O = n => m.getObjectByName("Bip01_" + n), P = o => new Vector3().setFromMatrixPosition(o.matrixWorld), l = ["R", "L"].map(s => ({ s: s === "R" ? 1 : -1, c: O(s + "_Thigh"), k: O(s + "_Calf"), p: O(s + "_Foot"), t: O(s + "_Toe0") })); if (l.some(x => !x.c || !x.k || !x.p)) return; for (const x of l) { x.pe = P(x.p); x.A = P(x.c).distanceTo(P(x.k)); x.B = P(x.k).distanceTo(x.pe); }
    m.position.y = y0 - .6 * k; m.updateMatrixWorld(true); const e0 = O("Spine"), e1 = O("Spine1"); if (e0 && e1) virarOsso(e0, e1, j.frente(0, 1, .42 * k)); for (const x of l) { const c = P(x.c), d = x.pe.clone().addScaledVector(j.frente(0, 0, 1), x.s > 0 ? -.16 * k : .1 * k).sub(c), n = Math.min(d.length(), (x.A + x.B) * .995); d.normalize(); const h = Math.acos(Math.max(-1, Math.min(1, (x.A * x.A + n * n - x.B * x.B) / (2 * x.A * n)))), f = j.frente(x.s * .22, 0, 1); f.addScaledVector(d, -f.dot(d)).normalize(); virarOsso(x.c, x.k, d.clone().multiplyScalar(Math.cos(h)).addScaledVector(f, Math.sin(h)).normalize()); const g = c.addScaledVector(d, n).sub(P(x.k)).normalize(); virarOsso(x.k, x.p, g); if (x.t) virarOsso(x.p, x.t, j.frente(x.s * .12, -.25, 1)); }
}
export const acharBracos = s => { const acha = n => s.getObjectByName(n), l = OSSOS.find(o => acha(o.d[0])); return l && { d: l.d.map(acha), e: l.e.map(acha) }; };

/* cópia com esqueleto próprio */
export function copiar(orig) { const c = orig.clone(true), de = [], para = []; orig.traverse(o => de.push(o)); c.traverse(o => para.push(o)); const mapa = new Map(de.map((o, i) => [o, para[i]])); de.forEach((o, i) => { if (!o.isSkinnedMesh) return; const n = para[i]; n.skeleton = new Skeleton(o.skeleton.bones.map(b => mapa.get(b)), o.skeleton.boneInverses); n.bindMatrix.copy(o.bindMatrix); }); return c; }

export class Jogador {
    /* pos = pés; rumo = para onde a vista aponta (0 = -z); corpo.rotation.y = para onde o corpo aponta */
    constructor(jogo) { this.jogo = jogo; this.pos = new Vector3(0, 0, 0); this.rumo = 0; this.inclina = -.16; this.vel = new Vector3(); this.vy = 0; this.chao = true; this.corpo = new Group(); this.rig = new Group(); this.preso = false; this.pose = null; this.vista = new Vector3(); this.olha = null; this.alt = 0; this.dist = 3.1; this.agachado = false; this.ag = 0; /* 0 em pé, 1 agachado */ }
    /* celular e PC. No VR a pessoa se abaixa de verdade */
    agachar(sim = !this.agachado) { const P = this.jogo.partida; if (this.jogo.emVR || this.monta || this.preso || P && !P.classe.livre) sim = false; if (sim && !this.chao) return; if (sim === this.agachado) return; this.agachado = sim; const b = document.getElementById("bt-agachar"); if (b) b.setAttribute("aria-pressed", sim); }
    async montar(carregador) {
        const { cena, camera } = this.jogo; this.rig.add(camera); cena.add(this.rig, this.corpo); const g = await carregador.loadAsync(MODELO); this.modelo = g.scene; this.animacoes = g.animations; this.corpo.add(g.scene); g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; for (const m of [].concat(o.material)) { m.envMapIntensity = .8; if (m.map) m.map.anisotropy = 8; } } });
        this.molde = copiar(g.scene); /* o personagem original: é dele que saem os outros */
        this.mixer = new AnimationMixer(g.scene); this.anim = {}; for (const c of g.animations) { const k = this.mixer.clipAction(c); k.play(); k.setEffectiveWeight(c.name === "parado" ? 1 : 0); this.anim[c.name] = k; }
        this.braco = acharBracos(g.scene);
    }
    /* vira o osso i do braço para que o próximo osso fique na direção dir (mundo) */
    apontar(lado, i, dir, forca = 1) { const o = this.braco && this.braco[lado]; if (o && o[i + 1]) virarOsso(o[i], o[i + 1], dir, forca); }
    /* direção no mundo a partir do corpo: x = direita dele, y = cima, z = frente */
    frente(x, y, z, s = new Vector3()) { return s.set(-x, y, z).normalize().applyAxisAngle(Y, this.corpo.rotation.y); }
    maoDireita(s = new Vector3()) { const o = this.braco && this.braco.d; if (!o) return s.copy(this.pos).setY(this.pos.y + 1); s.setFromMatrixPosition(o[2].matrixWorld); a.setFromMatrixPosition(o[3].matrixWorld); return s.lerp(a, .75); }
    /* leva a pessoa para um lugar, olhando para rumo (também no VR) */
    ir(p, rumo) {
        this.pos.copy(p); this.vel.set(0, 0, 0); this.vy = 0; this.rumo = rumo; this.corpo.rotation.y = rumo + Math.PI; if (!this.jogo.emVR) { this.primeira = true; return; }
        const c = this.jogo.camera; a.set(0, 0, -1).applyQuaternion(c.quaternion); this.rig.rotation.y = rumo - Math.atan2(-a.x, -a.z); this.rig.position.set(0, p.y, 0); this.rig.updateMatrixWorld(true); b.copy(c.position).applyAxisAngle(Y, this.rig.rotation.y); this.rig.position.set(p.x - b.x, p.y, p.z - b.z); this.rig.updateMatrixWorld(true);
    }
    /* montado: quem manda no lugar é o cavalo. monta = { x, z, a: rumo do cavalo, v, sobe: altura da sela } (blocos/cavalo/montaria.js). No VR a vista nunca gira nem balança com o cavalo */
    montado(dt, C) {
        const m = this.monta, c = this.jogo.camera; if (this.jogo.emVR) {
            const mx = m.x - Math.sin(m.a) * .24, mz = m.z - Math.cos(m.a) * .24; if (!m.ant) { m.ant = [mx, mz]; this.rig.position.y = 0; this.ir(this.pos.set(mx, 0, mz), m.a + Math.PI); m.olhos = 2.35 - c.position.y; } this.rig.position.x += mx - m.ant[0]; this.rig.position.z += mz - m.ant[1]; m.ant = [mx, mz]; this.rig.position.y = m.olhos; this.rig.updateMatrixWorld(true); c.getWorldPosition(this.vista); this.pos.set(this.vista.x, m.olhos, this.vista.z); a.set(0, 0, -1).applyQuaternion(c.getWorldQuaternion(q1)); this.rumo = Math.atan2(-a.x, -a.z); this.velVR = Math.abs(m.v);
            for (const h of this.jogo.maos.lista) if (h.alavanca && h.lado === "right") { const g = Math.abs(h.alavanca.x) > .7; if (g && !this.girou) this.ir(this.pos.clone(), this.rumo - Math.sign(h.alavanca.x) * Math.PI / 6); this.girou = g; } return;
        }
        this.rumo -= C.girar.x; this.inclina = MathUtils.clamp(this.inclina - C.girar.y, -1.1, .45); if (C.girar.lengthSq() > 1e-8) this.solta = 1.5; C.girar.set(0, 0); this.solta = Math.max(0, (this.solta || 0) - dt); if (!this.solta && m.v > .5) this.rumo += giro(m.a + Math.PI - this.rumo, 1 - Math.exp(-dt * 1.6)); this.pos.set(m.x, 0, m.z); this.vel.set(0, 0, 0); this.corpo.rotation.y = m.a; this.corpo.position.set(m.x + Math.sin(m.a) * m.recuo, m.sobe, m.z + Math.cos(m.a) * m.recuo); this.animar(dt); this.filmar(dt);
    }
    andar(dt, C) {
        const { jogo } = this; if (this.agachado && (this.monta || this.preso || jogo.emVR || jogo.partida && !jogo.partida.classe.livre)) this.agachar(false); this.ag += ((this.agachado ? 1 : 0) - this.ag) * (1 - Math.exp(-dt * 12)); if (this.ag < .004 && !this.agachado) this.ag = 0; if (this.monta) return this.montado(dt, C); if (jogo.emVR) return this.andarVR(dt, C);
        this.rumo -= C.girar.x; this.inclina = MathUtils.clamp(this.inclina - C.girar.y, -1.1, .45); C.girar.set(0, 0); let quer = 0; const m = C.mover, n = Math.min(1, m.length());
        if (!this.preso && n > .08) { quer = this.agachado ? 1.1 * Math.max(.45, n) : C.correr ? 4.6 : 1.9 * Math.max(.45, n); a.set(m.x, 0, -m.y).applyAxisAngle(Y, this.rumo).normalize(); this.corpo.rotation.y += giro(Math.atan2(a.x, a.z) - this.corpo.rotation.y, 1 - Math.exp(-dt * 11)); a.multiplyScalar(quer); } else { a.set(0, 0, 0); if (jogo.mao) this.corpo.rotation.y += giro(this.rumo + Math.PI - this.corpo.rotation.y, 1 - Math.exp(-dt * 7)); }
        this.vel.lerp(a, 1 - Math.exp(-dt * 9)); const piso = jogo.piso(this.pos); if (C.pular && this.agachado) { this.agachar(false); C.pular = false; } if (C.pular && this.chao && !this.preso) { this.vy = 4.3; this.chao = false; } C.pular = false;
        this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; if (!this.preso) jogo.barrar(this.pos, RAIO); if (!this.chao) { this.vy -= 12 * dt; this.pos.y += this.vy * dt; if (this.pos.y <= piso && this.vy <= 0) { this.pos.y = piso; this.vy = 0; this.chao = true; } } else this.pos.y += (piso - this.pos.y) * (1 - Math.exp(-dt * 14));
        this.corpo.position.copy(this.pos); this.animar(dt); this.filmar(dt);
    }
    animar(dt) { misturar(this.anim, Math.hypot(this.vel.x, this.vel.z) + (this.passo || 0), dt, this.chao); this.mixer.update(dt); this.corpo.updateMatrixWorld(true); dobrar(this, this.monta ? 0 : this.ag); if (this.pose) this.pose(dt); if (this.monta && this.monta.pose) this.monta.pose(dt); }
    /* câmera atrás do ombro. Um bloco pode mandar na câmera: jogador.olha = { p, alvo } */
    /* até onde a câmera pode ir para trás sem entrar num muro */
    livre(p, dir, d) {
        let r = d; for (const B of this.jogo.blocos) { const L = B.muros; if (!L) continue; const o = B.paraLocal(p, new Vector3()), f = B.direcaoLocal(dir, new Vector3()); for (const [x0, x1, z0, z1, h] of L) { let a = 0, b = r; for (const [q, w, m, n] of [[o.x, f.x, x0 - .12, x1 + .12], [o.z, f.z, z0 - .12, z1 + .12], [o.y, f.y, -1, h]]) { if (Math.abs(w) < 1e-6) { if (q < m || q > n) b = -1; continue; } const s = (m - q) / w, t = (n - q) / w; a = Math.max(a, Math.min(s, t)); b = Math.min(b, Math.max(s, t)); } if (a <= b && a > .05) r = Math.min(r, a); } } return Math.max(.7, r);
    }
    filmar(dt) {
        const c = this.jogo.camera, ret = c.aspect < 1, k = this.primeira ? 1 : 1 - Math.exp(-dt * 12); this.primeira = false; this.rig.position.set(0, 0, 0); this.rig.rotation.set(0, 0, 0);
        if (this.olha) { const s = 1 - Math.exp(-dt * (this.olha.k || 4)); c.position.lerp(this.olha.p, s); this.vista.lerp(this.olha.alvo, s); c.lookAt(this.vista); return; }
        const M = this.monta, z = M ? 0 : this.zoom || 0, d = MathUtils.lerp(this.dist * (ret ? 1.12 : 1), .95, z) + (M ? 2.2 : 0); b.set(this.pos.x, this.pos.y + (M ? 2.1 : 1.45 - .6 * this.ag), this.pos.z); a.set(M ? 0 : MathUtils.lerp(ret ? .22 : .5, ret ? .3 : .42, z), z * .1, 0).applyAxisAngle(Y, this.rumo); b.add(a); this.vista.lerp(b, this.jogo.t < .5 ? 1 : k); a.set(0, 0, 1).applyAxisAngle(new Vector3(1, 0, 0), this.inclina).applyAxisAngle(Y, this.rumo); const q = this.livre(this.vista, a, d); this.dCam = this.dCam === undefined || q < this.dCam ? q : Math.min(q, this.dCam + dt * 5); c.position.copy(this.vista).addScaledVector(a, Math.min(d, this.dCam)); if (c.position.y < .25) c.position.y = .25; c.lookAt(this.vista);
    }
    /* VR: com as mãos, salto, giro e passo (Gestos.js); no controle, alavanca esquerda anda e a direita gira */
    teleportar(p) { if (this.viagem || this.preso) return; this.viagem = { p: p.clone(), t: 0, foi: false }; this.jogo.som.nota(520, 780, .14, "sine", .09); }
    girarVR(g) { this.ir(this.pos.clone(), this.rumo + g); this.jogo.som.nota(330, 495, .1, "sine", .05); }
    darPasso(d) { if (this.preso || this.passoVR) return; const p = this.pos.clone(); p.x -= Math.sin(this.rumo) * d; p.z -= Math.cos(this.rumo) * d; this.jogo.barrar(p, RAIO); this.passoVR = { x: p.x - this.pos.x, z: p.z - this.pos.z, t: 0 }; this.jogo.som.nota(240, 360, .1, "sine", .05); }
    andarVR(dt, C) {
        const c = this.jogo.camera, M = this.jogo.maos; c.getWorldPosition(this.vista); this.pos.set(this.vista.x, this.rig.position.y, this.vista.z); a.set(0, 0, -1).applyQuaternion(c.getWorldQuaternion(q1)); this.rumo = Math.atan2(-a.x, -a.z); let v = 0; b.set(0, 0, 0);
        if (!this.preso) for (const h of M.lista) { if (h.alavanca && h.lado === "left") { const n = Math.hypot(h.alavanca.x, h.alavanca.y); if (n > .15) { b.set(h.alavanca.x, 0, h.alavanca.y).applyAxisAngle(Y, this.rumo).normalize(); v = 2.6 * Math.min(1, n); } } }
        this.velVR = MathUtils.lerp(this.velVR || 0, v, 1 - Math.exp(-dt * 8)); if (v) this.dirVR = b.clone(); if (this.velVR > .03 && this.dirVR) { const x = this.pos.x, z = this.pos.z; this.pos.addScaledVector(this.dirVR, this.velVR * dt); this.jogo.barrar(this.pos, RAIO); this.rig.position.x += this.pos.x - x; this.rig.position.z += this.pos.z - z; }
        for (const h of M.lista) if (h.alavanca && h.lado === "right") { const g = Math.abs(h.alavanca.x) > .7; if (g && !this.girou) this.ir(this.pos.clone(), this.rumo - Math.sign(h.alavanca.x) * Math.PI / 6); this.girou = g; }
        if (this.passoVR) { const p = this.passoVR, k = Math.min(1, p.t / .16); p.t += dt; const n = Math.min(1, p.t / .16); this.rig.position.x += p.x * (n - k); this.rig.position.z += p.z * (n - k); if (n >= 1) this.passoVR = null; }
        if (this.viagem) { const g = this.viagem; g.t += dt; if (g.t >= .09 && !g.foi) { g.foi = true; this.rig.position.x += g.p.x - this.pos.x; this.rig.position.z += g.p.z - this.pos.z; this.rig.position.y = g.p.y; this.pos.copy(g.p); } this.jogo.veu(g.foi ? 1 - (g.t - .09) / .14 : g.t / .09); if (g.t > .23) { this.viagem = null; this.jogo.veu(0); } }
        this.rig.position.y += (this.jogo.piso(this.pos) - this.rig.position.y) * (1 - Math.exp(-dt * 10));
    }
}
