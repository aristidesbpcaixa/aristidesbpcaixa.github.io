/* =====================================================================
   kit — nucleo/Jogo.js
   O jogo: junta cenário, pessoa, controles, mãos e blocos, e roda tudo a cada quadro. Ele não sabe o que cada bloco faz: só usa as portas de Bloco.js.
   Colocar: colocar(Classe, { x, z, giro }) · Recolher: recolher(bloco) · Pegar um bloco na mão: levar(Classe)
   ===================================================================== */
import { WebGLRenderer, Scene, PerspectiveCamera, Vector3, Vector2, Vector4, Raycaster, Timer, Group, Mesh, BoxGeometry, PlaneGeometry, RingGeometry, EdgesGeometry, LineSegments, LineBasicMaterial, MeshBasicMaterial, MeshStandardMaterial, CanvasTexture, SRGBColorSpace, ACESFilmicToneMapping, PCFShadowMap, GLTFLoader, DoubleSide, Box3, Color, HemisphereLight, DirectionalLight } from "three";
import { Cenario } from "kit/Cenario"; import { Jogador } from "kit/Jogador"; import { Controles } from "kit/Controles"; import { Maos } from "kit/Maos"; import { Som } from "kit/Som";
const gid = i => document.getElementById(i), CHAVE = "kitblocos", v = new Vector3(), w = new Vector3(), Y = new Vector3(0, 1, 0);

/* botão da tela: vale ao soltar o dedo (alguns celulares não mandam "click" logo depois de arrastar); o click fica para teclado e leitor de tela */
export function aoTocar(b, f) { let id = null; b.addEventListener("pointerdown", e => { id = e.pointerId; }); b.addEventListener("pointercancel", () => { id = null; }); b.addEventListener("pointerup", e => { if (e.pointerId !== id) return; id = null; if (!b.disabled) f(); }); b.addEventListener("click", e => { if (!e.detail && !b.disabled) f(); }); }
/* miniatura do bloco: é o que fica no baú e na mão. Classe.mini() devolve um modelo de qualquer tamanho; sem ele, um cubo com o desenho */
export function cubinho(Classe) { if (Classe.mini) { const o = Classe.mini(), b = new Box3().setFromObject(o), t = b.getSize(new Vector3()), k = .25 / Math.max(t.x, t.y, t.z), g = new Group(); b.getCenter(t); o.scale.multiplyScalar(k); o.position.sub(t).multiplyScalar(k); g.add(o); return g; } const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); g.fillStyle = "#" + Classe.cor.toString(16).padStart(6, "0"); g.fillRect(0, 0, 256, 256); g.fillStyle = "#0004"; g.fillRect(0, 0, 256, 14); g.fillRect(0, 242, 256, 14); g.fillRect(0, 0, 14, 256); g.fillRect(242, 0, 14, 256); g.font = "130px system-ui,'Segoe UI Emoji','Noto Color Emoji',sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(Classe.icone, 128, 138); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; const m = new Mesh(new BoxGeometry(.24, .24, .24), new MeshStandardMaterial({ map: t, roughness: .6 })); m.castShadow = true; return m; }

/* desenho no chão de onde o bloco vai ficar: verde = pode, vermelho = não pode; a seta mostra a frente */
class Fantasma extends Group {
    constructor(Classe) { super(); const a = Classe.area, L = a.x1 - a.x0, P = a.z1 - a.z0; this.mc = new MeshBasicMaterial({ color: 0x40e080, transparent: true, opacity: .22, depthWrite: false, side: DoubleSide }); this.ml = new LineBasicMaterial({ color: 0x40e080 }); const cx = (a.x0 + a.x1) / 2, cz = (a.z0 + a.z1) / 2; const c = new BoxGeometry(L, 1.6, P); const m = new Mesh(c, this.mc), l = new LineSegments(new EdgesGeometry(c), this.ml); m.position.set(cx, .82, cz); l.position.copy(m.position); const s = new Mesh(new PlaneGeometry(.5, .5).rotateX(-Math.PI / 2).rotateY(Math.PI / 4), new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8 })); s.position.set(cx, .05, a.z1 - .5); this.add(m, l, s); }
    pode(sim) { const c = sim ? 0x40e080 : 0xff4438; this.mc.color.setHex(c); this.ml.color.setHex(c); this.vale = sim; }
}

export class Jogo {
    constructor(catalogo) { this.catalogo = catalogo; this.blocos = []; this.t = 0; this.emVR = false; this.mao = null; this.partida = null; this.agora = []; this.som = new Som(); this.painelAberto = false; }
    async montar(andou = () => { }) {
        const r = this.renderizador = new WebGLRenderer({ canvas: gid("tela"), antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: !!window.TESTE }); r.toneMapping = ACESFilmicToneMapping; r.toneMappingExposure = .62; r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap; r.xr.enabled = true; r.xr.setReferenceSpaceType("local-floor"); this.cena = new Scene(); this.camera = new PerspectiveCamera(58, 1, .05, 1000); this.camera.position.set(0, 1.6, 4);
        this.carregador = new GLTFLoader(); this.controles = new Controles(this); this.jogador = new Jogador(this); this.cenario = new Cenario(this); this.maos = new Maos(this); andou(.15); await new Promise(ok => setTimeout(ok, 30)); this.cenario.montar(); andou(.45); await this.jogador.montar(this.carregador); andou(.8); this.maos.montar(this.carregador); this.controles.ligar(r.domElement); this.montarVR();
        const tam = () => { if (r.xr.isPresenting) return; r.setPixelRatio(Math.min(devicePixelRatio || 1, this.controles.toque ? 1.6 : 2)); r.setSize(innerWidth, innerHeight, false); this.camera.aspect = innerWidth / innerHeight; this.camera.fov = this.camera.aspect < 1 ? 66 : 55; this.camera.updateProjectionMatrix(); }; addEventListener("resize", tam); tam(); this.tam = tam;
        for (const [i, f] of [["bt-usar", () => this.fazer(0)], ["bt-outro", () => this.fazer(1)], ["bt-girar", () => this.girarBloco()], ["bt-sair", () => this.voltar()], ["painel-fechar", () => this.painel(null)]]) aoTocar(gid(i), f);
    }
    iniciar() { const rel = new Timer(); this.renderizador.setAnimationLoop((ms) => { rel.update(ms); this.quadro(Math.max(0, Math.min(.05, rel.getDelta()))); }); }

    /* ---------------- a cada quadro ---------------- */
    quadro(dt) {
        this.t += dt; if (!this.emVR) this.controles.ler(); else this.maos.animar(dt); this.jogador.andar(dt, this.controles); this.cenario.animar(dt, this.t, this.jogador.pos);
        for (const b of this.blocos) { if (b.nasce !== undefined) { b.nasce = Math.min(1, b.nasce + dt / .75); const k = b.nasce, e = 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; b.raiz.scale.setScalar(Math.max(.02, e)); if (k >= 1) { b.raiz.scale.setScalar(1); delete b.nasce; } } b.animar(dt, this.t); for (const x of b.botoes) { x.jogo = this; x.animar(dt, x.mirado === this.t); } }
        this.mostrarLevando(); if (!this.emVR) this.mostrarAcoes(); this.animarAviso(dt); if (this.escuro) { const q = Math.min(1, (this.jogador.velVR || 0) / 2) * .92; this.escuro.material.opacity += (q - this.escuro.material.opacity) * (1 - Math.exp(-dt * 6)); this.escuro.visible = this.emVR && this.escuro.material.opacity > .02; }
        this.renderizador.render(this.cena, this.camera);
    }

    /* ---------------- blocos no mapa ---------------- */
    async colocar(Classe, { x, z, giro = 0, dados = null, uid = null }, novo = true) {
        const b = new Classe(this); if (uid) b.uid = uid; b.raiz.position.set(x, 0, z); b.raiz.rotation.y = giro; await b.montar(); if (dados) try { b.ler(dados); } catch (e) { console.warn(e); } if (novo) { b.nasce = 0; b.raiz.scale.setScalar(.02); } this.cena.add(b.raiz); b.raiz.updateMatrixWorld(true); this.blocos.push(b); this.cenario.marcar(this.blocos); if (novo) { this.som.soltar(); this.salvar(); } return b;
    }
    recolher(b) { if (b.ocupado || b.classe.fixo) return; b.desmontar(); this.blocos = this.blocos.filter(x => x !== b); this.cenario.marcar(this.blocos); this.som.pegar(); this.salvar(); this.aviso(b.classe.nome + ": de volta no baú."); }
    quantos(Classe) { return this.blocos.filter(b => b.classe === Classe).length; }
    /* os quatro cantos da área, no mundo */
    static cantos(a, x, z, g, f = 0) { const c = Math.cos(g), s = Math.sin(g); return [[a.x0 - f, a.z0 - f], [a.x1 + f, a.z0 - f], [a.x1 + f, a.z1 + f], [a.x0 - f, a.z1 + f]].map(([p, q]) => [x + p * c + q * s, z - p * s + q * c]); }
    cabe(Classe, x, z, g) {
        const A = Jogo.cantos(Classe.area, x, z, g, .25); if (A.some(p => Math.hypot(p[0], p[1]) > this.cenario.limite)) return false;
        return !this.blocos.some(b => { const B = Jogo.cantos(b.classe.area, b.raiz.position.x, b.raiz.position.z, b.raiz.rotation.y, .25); for (const R of [A, B]) for (let i = 0; i < 2; i++) { const n = [R[i + 1][1] - R[i][1], R[i][0] - R[i + 1][0]], pr = Q => { const d = Q.map(p => p[0] * n[0] + p[1] * n[1]); return [Math.min(...d), Math.max(...d)]; }, [a0, a1] = pr(A), [b0, b1] = pr(B); if (a1 < b0 || b1 < a0) return false; } return true; });
    }
    salvar() { try { localStorage.setItem(CHAVE, JSON.stringify({ v: 1, blocos: this.blocos.filter(b => !b.classe.fixo).map(b => ({ id: b.classe.id, uid: b.uid, x: +b.raiz.position.x.toFixed(2), z: +b.raiz.position.z.toFixed(2), giro: +b.raiz.rotation.y.toFixed(3), dados: b.guardar() })) })); } catch (e) { } }
    async lerSalvo() { let d = null; try { d = JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { } if (!d || !Array.isArray(d.blocos)) return; for (const o of d.blocos.slice(0, 15)) { const C = this.catalogo.find(c => c.id === o.id); if (C && [o.x, o.z, o.giro].every(Number.isFinite) && this.cabe(C, o.x, o.z, o.giro)) await this.colocar(C, o, false); } }

    /* ---------------- chão e paredes ---------------- */
    piso(p) { let h = 0; for (const b of this.blocos) { if (b.nasce !== undefined || !b.pisos.length) continue; b.paraLocal(v.set(p.x, 0, p.z), v); for (const [x0, x1, z0, z1, y] of b.pisos) if (v.x > x0 && v.x < x1 && v.z > z0 && v.z < z1) h = Math.max(h, y); } return h; }
    barrar(p, r) {
        for (const b of this.blocos) { if (b.nasce !== undefined || !b.obstaculos.length) continue; b.paraLocal(v.set(p.x, 0, p.z), v); let mudou = false; for (const [x0, x1, z0, z1] of b.obstaculos) { const cx = Math.max(x0, Math.min(x1, v.x)), cz = Math.max(z0, Math.min(z1, v.z)), dx = v.x - cx, dz = v.z - cz, d = Math.hypot(dx, dz); if (d >= r) continue; mudou = true; if (d > 1e-5) { v.x = cx + dx / d * r; v.z = cz + dz / d * r; } else { const l = [[v.x - x0, 0], [x1 - v.x, 1], [v.z - z0, 2], [z1 - v.z, 3]].sort((a, b) => a[0] - b[0])[0][1]; if (l === 0) v.x = x0 - r; else if (l === 1) v.x = x1 + r; else if (l === 2) v.z = z0 - r; else v.z = z1 + r; } } if (mudou) { b.paraMundo(v, w); p.x = w.x; p.z = w.z; } }
        const d = Math.hypot(p.x, p.z), R = this.cenario.limite; if (d > R) { p.x *= R / d; p.z *= R / d; }
    }

    /* ---------------- levar um bloco e soltar no mapa ---------------- */
    levar(Classe) { if (this.quantos(Classe) >= Classe.limite) { this.aviso("Já há " + Classe.limite + " no mapa. Guarde um para pegar outro."); return null; } this.largar(); const f = new Fantasma(Classe); this.cena.add(f); this.mao = { Classe, giro: 0, f, cubo: null }; this.som.pegar(); if (!this.emVR) { this.mao.cubo = cubinho(Classe); this.mao.cubo.scale.setScalar(1.35); this.cena.add(this.mao.cubo); this.jogador.pose = () => this.poseCarregar(); this.aviso("Ande até o lugar e solte. Verde = cabe ali."); } return this.mao; }
    largar() { if (!this.mao) return; this.mao.f.removeFromParent(); if (this.mao.cubo) this.mao.cubo.removeFromParent(); this.mao = null; this.jogador.pose = null; }
    girarBloco() { if (this.mao) { this.mao.giro = (this.mao.giro + 1) % 4; this.som.clique(); } }
    poseCarregar() { const j = this.jogador; for (const [l, s] of [["d", 1], ["e", -1]]) { j.apontar(l, 0, j.frente(s * .28, -.9, .34)); j.apontar(l, 1, j.frente(-s * .12, .08, 1)); } if (this.mao && this.mao.cubo) { this.mao.cubo.position.copy(j.pos).add(j.frente(0, 0, 1).multiplyScalar(.5)).setY(j.pos.y + 1.13); this.mao.cubo.rotation.y = j.corpo.rotation.y; } }
    /* onde o bloco cairia: na frente da pessoa, ou onde a mão aponta (VR) */
    mostrarLevando() {
        const m = this.mao; if (!m) return; const j = this.jogador, a = m.Classe.area; let x = j.pos.x, z = j.pos.z, r = j.rumo, folga = 1.3; const g = r + m.giro * Math.PI / 2;
        if (m.vr) { const h = m.vr; if (h.aponta.y < -.06) { const d = -h.origem.y / h.aponta.y, q = v.copy(h.origem).addScaledVector(h.aponta, d), dx = q.x - x, dz = q.z - z, n = Math.hypot(dx, dz); if (n > .5) { r = Math.atan2(-dx, -dz); folga = Math.max(1.2, Math.min(18, n)); } } }
        const alcance = Math.max(...Jogo.cantos(a, 0, 0, g).map(([p, q]) => p * Math.sin(j.rumo) + q * Math.cos(j.rumo))), d = folga + alcance; m.f.position.set(x - Math.sin(r) * d, 0, z - Math.cos(r) * d); m.f.rotation.y = r + m.giro * Math.PI / 2; m.f.pode(this.cabe(m.Classe, m.f.position.x, m.f.position.z, m.f.rotation.y));
    }
    soltar() { const m = this.mao; if (!m) return false; if (!m.f.vale) { this.aviso("Não cabe aqui. Procure um lugar livre."); this.som.nota(200, 140, .15, "square", .05); return false; } const p = m.f.position, o = { x: p.x, z: p.z, giro: m.f.rotation.y }; this.largar(); this.colocar(m.Classe, o); this.aviso(m.Classe.nome + " no lugar!"); return true; }

    /* ---------------- botões da tela ---------------- */
    acoesAgora() {
        if (this.painelAberto) return []; if (this.partida) return this.partida.acoesPartida ? this.partida.acoesPartida() : []; const p = this.jogador.pos; if (this.mao) { const l = [{ texto: "Soltar aqui", faz: () => this.soltar() }]; l.push({ texto: "Devolver", faz: () => { this.largar(); this.som.pegar(); } }); return l; }
        const longe = b => { const a = b.classe.area; b.paraLocal(p, v); return Math.hypot(v.x - Math.max(a.x0, Math.min(a.x1, v.x)), v.z - Math.max(a.z0, Math.min(a.z1, v.z))); };
        for (const b of this.blocos.map(b => [longe(b), b]).sort((a, b) => a[0] - b[0]).map(x => x[1])) { if (b.nasce !== undefined) continue; const l = b.acoes(b.paraLocal(p, v)); if (l.length) { if (!b.classe.fixo && !b.ocupado) l.push({ texto: "Guardar no baú", faz: () => this.recolher(b) }); return l; } } return [];
    }
    mostrarAcoes() { const l = this.agora = this.acoesAgora(), pc = document.body.classList.contains("pc"), k = l.map(a => a.texto).join("|") + pc + !!this.mao + !!this.partida + this.painelAberto; if (k === this.marca) return; this.marca = k; [["bt-usar", 0, "E"], ["bt-outro", 1, "G"]].forEach(([i, n, t]) => { const b = gid(i); b.hidden = !l[n]; if (l[n]) b.textContent = l[n].texto + (pc ? "  [" + t + "]" : ""); }); gid("bt-girar").hidden = !this.mao; gid("bt-sair").hidden = !this.partida; document.body.classList.toggle("partida", !!this.partida); document.body.classList.toggle("levando", !!this.mao); }
    fazer(i) { if (this.agora[i]) this.agora[i].faz(); }
    voltar() { if (this.painelAberto) this.painel(null); else if (this.partida) this.partida.sair(); else if (this.mao) this.largar(); }
    /* toque ou clique no mundo: aperta o botão vermelho que estiver ali */
    tocarTela(x, y) { if (this.partida || this.mao) return; const r = this.rc || (this.rc = new Raycaster()); r.setFromCamera(new Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), this.camera); const o = r.ray.origin, d = r.ray.direction; let m = 9, a = null; for (const b of this.blocos) { for (const t of b.botoes) { const k = t.raio(o, d, 9, .03); if (k !== null && k < m) { m = k; a = t; } } } if (a) return a.apertar(); for (const b of this.blocos) if (b.tocado && b.tocado(r)) return; }
    painel(monta) { const p = gid("painel"), c = gid("painel-corpo"); this.painelAberto = !!monta; p.hidden = !monta; c.textContent = ""; if (monta) { gid("painel-nome").textContent = monta.nome; monta.faz(c); this.controles.teclas.clear(); const b = c.querySelector("button"); if (b) b.focus({ preventScroll: true }); } if (this.blocos[0] && this.blocos[0].painelMudou) this.blocos[0].painelMudou(!!monta); }
    /* placar no alto da tela: { titulo, celas: [{ m, t, agora }], total } ou null */
    placar(d) { const p = gid("placar"); p.hidden = !d; if (!d) return; const l = gid("placar-celas"); l.textContent = ""; l.style.gridTemplateColumns = "repeat(" + (d.celas.length || 1) + ",1fr)"; gid("placar-titulo").textContent = d.titulo; for (const x of d.celas) { const c = document.createElement("div"); c.className = x.agora ? "agora" : ""; const a = document.createElement("i"), b = document.createElement("b"); a.textContent = x.m || "\u00a0"; b.textContent = x.t === null || x.t === undefined ? "\u00a0" : x.t; c.append(a, b); l.append(c); } }

    /* barra de força ao lado da tela: { muda(k), solta(k) } com k de 0 a 1, ou null. Puxar para baixo e soltar */
    forca(d) {
        const b = gid("forca"); if (!!d === !b.hidden && d === this.fDono) return; this.fDono = d; b.hidden = !d; if (this.fPronta) return; this.fPronta = true; let id = null, y0 = 0, k = 0; const por = x => { k = x; b.style.setProperty("--k", x * 100 + "%"); if (this.fDono) this.fDono.muda(x); };
        b.addEventListener("pointerdown", e => { e.preventDefault(); if (id !== null) return; id = e.pointerId; y0 = e.clientY; try { b.setPointerCapture(id); } catch (x) { } por(0); }); b.addEventListener("pointermove", e => { if (e.pointerId === id) por(Math.max(0, Math.min(1, (e.clientY - y0) / (b.clientHeight * .82)))); });
        for (const n of ["pointerup", "pointercancel"]) b.addEventListener(n, e => { if (e.pointerId !== id) return; id = null; const x = k, f = this.fDono; por(0); if (f && n === "pointerup" && x > .04) f.solta(x); });
    }
    /* foto da miniatura, para a lista do baú */
    retrato(Classe) {
        if (!this.fotos) this.fotos = new Map(); if (this.fotos.has(Classe)) return this.fotos.get(Classe); const r = this.renderizador, s = new Scene(), m = cubinho(Classe), c = new PerspectiveCamera(30, 1, .01, 5), L = new DirectionalLight(0xfff0d8, 3); s.background = new Color(0x39434f); s.environment = this.cena.environment; L.position.set(.5, 1, .8); s.add(m, L, new HemisphereLight(0xffffff, 0x60584a, 1.6)); m.rotation.y = -.45; c.position.set(0, .16, .62); c.lookAt(0, 0, 0);
        const n = Math.min(160, innerWidth, innerHeight), v0 = r.getViewport(new Vector4()); r.setViewport(0, 0, n, n); r.setScissor(0, 0, n, n); r.setScissorTest(true); r.render(s, c); r.setScissorTest(false); r.setViewport(v0); const k = r.getPixelRatio(), t = document.createElement("canvas"); t.width = t.height = 192; t.getContext("2d").drawImage(r.domElement, 0, r.domElement.height - n * k, n * k, n * k, 0, 0, 192, 192); L.dispose(); m.traverse(o => { if (o.geometry) { o.geometry.dispose(); [].concat(o.material).forEach(x => { for (const p in x) if (x[p] && x[p].isTexture) x[p].dispose(); x.dispose(); }); } }); const u = t.toDataURL(); this.fotos.set(Classe, u); return u;
    }

    /* ---------------- recados ---------------- */
    aviso(t) { const a = gid("aviso"); a.textContent = t; a.classList.add("on"); clearTimeout(this.tA); this.tA = setTimeout(() => a.classList.remove("on"), 3600); if (!this.emVR || !this.qa) return; const g = this.qa.g; g.clearRect(0, 0, 1024, 224); g.fillStyle = "#101418e8"; g.beginPath(); g.roundRect(8, 8, 1008, 208, 36); g.fill(); g.fillStyle = "#fff6e0"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 58px system-ui,sans-serif"; const L = [""]; for (const p of t.split(" ")) { const u = L[L.length - 1], n = u ? u + " " + p : p; if (g.measureText(n).width > 930 && u) L.push(p); else L[L.length - 1] = n; } L.slice(0, 3).forEach((x, i, l) => g.fillText(x, 512, 112 + (i - (Math.min(3, l.length) - 1) / 2) * 66)); this.qa.x.needsUpdate = true; this.qa.t = 4; this.qa.novo = true; }
    animarAviso(dt) { const q = this.qa; if (!q) return; q.t -= dt; q.m.visible = this.emVR && q.t > 0; if (!q.m.visible) return; const j = this.jogador; this.camera.getWorldPosition(v); w.set(v.x - Math.sin(j.rumo) * 1.7, v.y - .34, v.z - Math.cos(j.rumo) * 1.7); q.m.position.lerp(w, q.novo ? 1 : 1 - Math.exp(-dt * 3)); q.novo = false; q.m.lookAt(v); }

    /* ---------------- VR ---------------- */
    montarVR() {
        const c = document.createElement("canvas"); c.width = 1024; c.height = 224; const x = new CanvasTexture(c); x.colorSpace = SRGBColorSpace; const m = new Mesh(new PlaneGeometry(1, .22), new MeshBasicMaterial({ map: x, transparent: true, depthTest: false })); m.renderOrder = 9; m.visible = false; this.cena.add(m); this.qa = { g: c.getContext("2d"), x, m, t: 0 };
        this.escuro = new Mesh(new RingGeometry(.58, 4, 40, 1), new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false })); this.escuro.position.z = -.6; this.escuro.renderOrder = 8; this.escuro.visible = false; this.camera.add(this.escuro);
        /* véu preto do teleporte */
        const vm = new Mesh(new PlaneGeometry(6, 6), new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false })); vm.position.z = -.5; vm.renderOrder = 10; vm.visible = false; this.camera.add(vm); this.veu = k => { vm.visible = k > .01; vm.material.opacity = Math.max(0, Math.min(1, k)); };
        const b = gid("bt-vr"), xr = this.renderizador.xr; if (navigator.xr) navigator.xr.isSessionSupported("immersive-vr").then(s => { b.hidden = !s; }).catch(() => { }); b.onclick = async () => { try { this.som.acordar(); const s = await navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor", "hand-tracking", "layers"] }); await xr.setSession(s); } catch (e) { this.aviso("Não deu para entrar no VR: " + (e.message || e)); } };
        xr.addEventListener("sessionstart", () => { if (this.partida) this.partida.sair(); this.painel(null); this.largar(); this.emVR = true; document.body.classList.add("vr"); this.jogador.corpo.visible = false; this.cenario.leve(true); xr.setFoveation(1); this.camera.position.set(0, 1.6, 0); this.camera.rotation.set(0, 0, 0); const j = this.jogador; j.velVR = 0; j.viagem = j.passoVR = null; setTimeout(() => { if (this.emVR) { j.ir(j.pos.clone(), j.rumo); this.aviso("Dedão no dedo médio anda para a frente. Dedão no anelar anda para trás."); } }, 500); });
        xr.addEventListener("sessionend", () => { if (this.partida) this.partida.sair(); this.largar(); this.veu(0); this.emVR = false; document.body.classList.remove("vr"); this.jogador.corpo.visible = true; this.jogador.primeira = true; this.jogador.inclina = -.16; this.cenario.leve(false); this.marca = ""; this.tam(); });
    }
    /* o que a mão está apontando ou tocando: acende e, se for o dedo, aperta */
    mirar(h) { let d = null; h.alvo = null; if (!h.leva && !h.andando && !h.loc) { for (const b of this.blocos) for (const x of b.botoes) { if (x.tocar(h)) x.mirado = this.t; const k = x.raio(h.origem, h.aponta, 5); if (k !== null && (d === null || k < d)) { d = k; h.alvo = x; } } } if (h.alvo) h.alvo.mirado = this.t; let r = d; if (r === null && !h.leva && !h.andando && !h.loc) for (const b of this.blocos) { const k = b.apontado ? b.apontado(h) : null; if (k) r = k; } this.maos.raio(h, h.leva && this.mao && h.aponta.y < -.06 ? Math.min(20, -h.origem.y / h.aponta.y) : r); }
    /* apertou a pinça ou o gatilho */
    pegar(h) { if (h.alvo) { h.alvo.apertar(h); return null; } for (const b of this.blocos) { const l = b.nasce === undefined && b.pegar(h); if (l) return l; } return null; }
}
