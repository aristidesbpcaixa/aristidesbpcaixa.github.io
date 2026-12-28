/* =====================================================================
   kit — nucleo/Amigos.js
   Jogar com amigos: Quest, celular e PC na mesma sala, até 4 pessoas. A ligação é do Rede.js; aqui ficam a sala, os corpos, a voz e os recados dos blocos.
   - A chave da sala é da pessoa e fica no aparelho. Convite: endereço com #sala=CHAVE.
   - O mapa é o do dono da sala: quem entra vê os jogos dele, e volta ao próprio mapa quando sai. Todos podem pôr e guardar jogos.
   - Recados (canal certo): "mapa" { l } · "por" { o } · "tira" { u } · "eu" { id, i, n, s } (aparência, em pedaços) · "b" { u, m } (do bloco u para o mesmo bloco no outro aparelho)
     Lugar de cada um (canal veloz), 15 vezes por segundo: [1, x, y, z, rumo, velocidade, vr, cabeça x y z, giro x y z w, mão esquerda x y z, mão direita x y z, sentado]
   Tudo o que chega é conferido antes de usar.
   ===================================================================== */
import { Vector3, Quaternion, Mesh, PlaneGeometry, MeshBasicMaterial, MathUtils } from "three";
import { abrir, novoCodigo, limpar, valido, texto, MAX } from "kit/Rede"; import { Boneco, cavalgar, NA_SELA } from "kit/Boneco"; import { textura } from "kit/Modelar"; import { aoTocar } from "kit/Jogo";
const GUARDA = "kitblocos_amigos", N = 21, CORES = ["#ffffff", "#8fc3ff", "#ffb3a0", "#b8f0a8"], v = new Vector3(), w = new Vector3(), q = new Quaternion(), num = (x, m) => Number.isFinite(x) && Math.abs(x) <= m;

export class Amigos {
    constructor(jogo) { this.jogo = jogo; this.rede = null; this.pessoas = new Map(); this.visitante = false; this.estado = ""; this.erro = false; this.t = 0; this.pend = []; let d = {}; try { d = JSON.parse(localStorage.getItem(GUARDA)) || {}; } catch (e) { } this.nome = texto(d.nome, 20); this.chave = valido(d.chave) ? d.chave : novoCodigo(); this.guardar(); }
    guardar() { try { localStorage.setItem(GUARDA, JSON.stringify({ nome: this.nome, chave: this.chave })); } catch (e) { } }
    get lista() { return [...this.pessoas.values()].map(p => p.par); }
    get eu() { return this.rede ? this.rede.eu : "eu"; }
    nomeDe(id) { const p = this.pessoas.get(id); return p ? p.par.nome : "Amigo"; }
    link() { return new URL("./", location.href).href + "#sala=" + this.codigo; }

    /* ---------------- sala ---------------- */
    entrar(codigo, dono) {
        if (this.rede) this.sair(); this.codigo = codigo; this.erro = false; this.visitante = !dono; this.minhas = dono ? null : this.jogo.blocos.filter(b => !b.classe.fixo).length; let R = null; this.jogo.som.acordar();
        R = this.rede = abrir({ codigo, dono, nome: this.nome || "Jogador", aoEstado: (t, e) => { this.estado = t; this.erro = e; this.mostrar(); if (t && !this.jogo.painelAberto) this.jogo.aviso(t); }, aoEntrar: p => this.chegou(p), aoSair: p => this.foi(p), aoMsg: (p, m) => { try { this.ouvir(p, m); } catch (e) { console.warn("amigos:", e); } }, aoDado: (p, b) => this.lugar(p, b), aoVoz: (p, s) => this.voz(p, s), aoFilme: p => { for (const b of this.jogo.blocos) if (b.filmeDe) b.filmeDe(p); }, aoFim: () => { if (this.rede === R) this.acabou(); } }); if (this.som) R.mic(this.som); this.mostrar();
    }
    sair() { const r = this.rede; if (r) r.sair(); }
    async acabou() { this.rede = null; for (const id of [...this.pessoas.keys()]) this.foi({ id }); if (this.som) { this.som.getTracks().forEach(t => t.stop()); this.som = null; } const vis = this.visitante; this.visitante = false; this.mostrar(); if (vis && this.trocou) { this.trocou = false; this.limparMapa(); await this.jogo.lerSalvo(); this.jogo.aviso("Você voltou ao seu mapa."); } }
    limparMapa() { const J = this.jogo; if (J.partida) J.partida.sair(); J.largar(); for (const b of J.blocos.filter(b => !b.classe.fixo)) J.recolher(b, true); }
    chegou(p) {
        const b = new Boneco(this.jogo), i = this.pessoas.size + 1; b.pintar(CORES[i % CORES.length]); b.visible = false; this.jogo.cena.add(b); const nome = new Mesh(new PlaneGeometry(.7, .14), new MeshBasicMaterial({ transparent: true, depthWrite: false, map: textura(640, 128, g => { g.fillStyle = "#12161bcc"; g.beginPath(); g.roundRect(4, 4, 632, 120, 40); g.fill(); g.fillStyle = "#fff6e0"; g.font = "bold 66px system-ui,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(p.nome, 320, 68, 590); }, true, false) })); nome.renderOrder = 4; this.jogo.cena.add(nome); this.pessoas.set(p.id, { par: p, b, nome, d: null, vel: 0, pos: new Vector3(), cab: new Vector3(0, 1.6, 0) });
        this.jogo.aviso(p.nome + " entrou."); this.jogo.som.festa(); if (this.jogo.aparencia.eu) this.mandarEu(p.id); if (!this.visitante) this.enviar({ t: "mapa", l: this.jogo.blocos.filter(b => !b.classe.fixo).map(b => this.dados(b)) }, p.id); this.mostrar();
    }
    foi(p) { const o = this.pessoas.get(p.id); if (!o) return; this.pessoas.delete(p.id); o.b.vezVestir = -1; this.jogo.aparencia.despir(o.b, true); o.b.desmontar(); o.nome.removeFromParent(); o.nome.geometry.dispose(); o.nome.material.map.dispose(); o.nome.material.dispose(); if (o.audio) { o.audio.srcObject = null; o.audio.remove(); } for (const x of this.jogo.blocos) x.amigoSaiu(o.par); this.jogo.aviso(o.par.nome + " saiu."); this.mostrar(); }

    /* ---------------- recados ---------------- */
    enviar(m, id) { if (this.rede) this.rede.enviar(m, id); }
    doBloco(b, m, id) { if (this.rede && this.pessoas.size) this.enviar({ t: "b", u: b.uid, m }, id); }
    dados(b) { return { id: b.classe.id, uid: b.uid, x: b.raiz.position.x, z: b.raiz.position.z, giro: b.raiz.rotation.y, dados: b.guardar() }; }
    pos(b) { if (this.rede && !this.recebendo) this.enviar({ t: "por", o: this.dados(b) }); }
    tirou(b) { if (this.rede) this.enviar({ t: "tira", u: b.uid }); }
    async por(o, novo) { const J = this.jogo, C = o && J.catalogo.find(c => c.id === o.id); if (!C || ![o.x, o.z, o.giro].every(x => num(x, 500)) || !/^[a-z0-9]{3,12}$/.test(o.uid) || J.blocos.some(b => b.uid === o.uid) || J.blocos.length > 16) return; const b = await J.colocar(C, { x: o.x, z: o.z, giro: o.giro, uid: o.uid, dados: o.dados && typeof o.dados === "object" ? o.dados : null }, false); J.arrumarFixos(); if (novo) { b.nasce = 0; b.raiz.scale.setScalar(.02); J.som.soltar(); } this.jogo.salvar(); }
    /* a aparência de cada um. oferta = "use este personagem no seu aparelho" */
    mandarEu(id, oferta) { if (this.rede && this.pessoas.size) for (const m of this.jogo.aparencia.pedacos(oferta)) this.enviar(m, id); }
    async chegouEu(p, m) {
        const o = this.pessoas.get(p.id), A = this.jogo.aparencia, r = o && A.juntar(o, m); if (!r) return; if (!r.oferta) { o.eu = r.eu; if (r.eu) await A.vestir(o.b, r.eu); else { A.despir(o.b); o.b.pintar(CORES[1]); } return; }
        this.oferta = { de: p.nome, eu: r.eu }; if (this.jogo.partida || this.jogo.painelAberto) this.jogo.aviso(p.nome + " mandou um personagem. Está no Menu, em Meu personagem."); else this.verOferta();
    }
    verOferta() { const f = this.oferta; if (!f) return; const J = this.jogo; J.painel({ nome: "Personagem de " + f.de, faz: c => { const p = document.createElement("p"), l = document.createElement("div"); p.className = "nota"; p.textContent = f.de + " mandou o personagem dele para este aparelho. Usar no lugar do seu?"; l.className = "linha"; for (const [t, k, x] of [["Usar", "jogar", () => { J.painel(null); J.aparencia.mudar(f.eu).then(() => { J.aviso("Personagem trocado."); this.mandarEu(); }); }], ["Não usar", "", () => J.painel(null)]]) { const b = document.createElement("button"); b.type = "button"; b.className = k; b.textContent = t; aoTocar(b, () => { this.oferta = null; x(); }); l.append(b); } c.append(p, l); } }); }
    /* uma coisa de cada vez: montar um bloco demora, e os recados dele têm de esperar */
    ouvir(p, m) { this.fila = (this.fila || Promise.resolve()).then(() => this.tratar(p, m)).catch(e => console.warn("amigos:", e)); }
    async tratar(p, m) {
        const J = this.jogo; if (m.t === "mapa" && p.dono && this.visitante && Array.isArray(m.l)) { this.limparMapa(); this.trocou = true; for (const o of m.l.slice(0, 15)) await this.por(o, false); J.aviso("Você está no mapa de " + p.nome + "."); this.mandarOi(); }
        else if (m.t === "oi") { for (const x of J.blocos) x.amigoEntrou(p); } else if (m.t === "por") await this.por(m.o, true); else if (m.t === "tira") { const b = J.blocos.find(b => b.uid === m.u); if (b) J.recolher(b, true); } else if (m.t === "b") { const b = J.blocos.find(b => b.uid === m.u); if (b && m.m && typeof m.m === "object") b.receber(m.m, p.id); } else if (m.t === "eu") this.chegouEu(p, m).catch(e => console.warn("aparência:", e));
    }
    /* mapa montado: quem está jogando conta como está a partida */
    mandarOi() { this.enviar({ t: "oi" }); }

    /* ---------------- corpos ---------------- */
    lugar(p, buf) { const o = this.pessoas.get(p.id); if (!o || buf.byteLength !== N * 4) return; const a = new Float32Array(buf); if (a[0] !== 1 || !a.every(x => num(x, 1000))) return; const antes = o.d; o.d = a; o.v = performance.now(); if (!antes) o.pos.set(a[1], a[2], a[3]); }
    meuLugar() {
        const J = this.jogo, j = J.jogador, a = new Float32Array(N); a[0] = 1; a[1] = j.pos.x; a[2] = j.monta ? 0 : j.pos.y; a[3] = j.pos.z; a[4] = j.monta ? j.monta.a : J.emVR ? j.rumo + Math.PI : j.corpo.rotation.y; a[5] = J.emVR ? j.velVR || 0 : Math.hypot(j.vel.x, j.vel.z) + (j.passo || 0); a[6] = J.emVR ? 1 : 0; J.camera.getWorldPosition(v); J.camera.getWorldQuaternion(q); if (!J.emVR) v.copy(j.pos).setY(j.pos.y + 1.62); a.set([v.x, v.y, v.z, q.x, q.y, q.z, q.w], 7);
        if (J.emVR) for (const h of J.maos.lista) a.set(h.ativa ? h.pinca.toArray() : [0, -9, 0], h.lado === "left" ? 14 : 17); a[20] = j.monta ? 2 : 0; return a;
    }
    /* cabeça do amigo, no mundo */
    cabeca(id) { const o = this.pessoas.get(id); return o && o.d ? o.cab : null; }
    animar(dt) {
        if (!this.rede) return; if (this.pessoas.size && (this.t += dt) > .066) { this.t = 0; this.rede.rapido(this.meuLugar().buffer); } const J = this.jogo; J.camera.getWorldPosition(w);
        for (const o of this.pessoas.values()) {
            const a = o.d, b = o.b; b.visible = o.nome.visible = !!a && Math.hypot(o.pos.x - w.x, o.pos.z - w.z) > .42; if (!a) continue; const k = 1 - Math.exp(-dt * 12), vr = a[6] > .5; v.set(a[1], a[2], a[3]); if (v.distanceTo(o.pos) > 4) o.pos.copy(v); else o.pos.lerp(v, k); o.cab.set(a[7], a[8], a[9]).add(o.pos).sub(v); o.vel = MathUtils.lerp(o.vel, a[5], k); b.position.copy(o.pos); const mont = a[20] === 2; if (mont) { b.position.x += Math.sin(a[4]) * NA_SELA.z; b.position.z += Math.cos(a[4]) * NA_SELA.z; b.position.y += NA_SELA.y; } const g = a[4] - b.rotation.y; b.rotation.y += Math.atan2(Math.sin(g), Math.cos(g)) * k; b.animar(dt, mont ? 0 : o.vel); if (mont) cavalgar(b);
            if (vr) for (const [l, i] of [["e", 14], ["d", 17]]) if (a[i + 1] > -5) b.alcancar(l, v.set(a[i], a[i + 1], a[i + 2])); if (o.pose) o.pose(b, dt); o.nome.position.set(o.pos.x, o.pos.y + (mont ? 2.75 : 2.05), o.pos.z); o.nome.lookAt(w); if (o.audio) o.audio.volume = MathUtils.clamp(1.15 - w.distanceTo(o.pos) / 30, .15, 1);
        }
    }

    /* ---------------- voz ---------------- */
    voz(p, s) { const o = this.pessoas.get(p.id), a = document.createElement("audio"); a.autoplay = true; a.srcObject = s; document.body.append(a); a.play().catch(() => { }); if (o) o.audio = a; else { const t = setInterval(() => { const o = this.pessoas.get(p.id); if (o) { o.audio = a; clearInterval(t); } else if (!this.rede) { a.remove(); clearInterval(t); } }, 500); } }
    async microfone() {
        if (this.som) { this.som.getTracks().forEach(t => t.stop()); this.som = null; if (this.rede) this.rede.mic(null); return this.mostrar(); }
        try { this.som = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); if (this.rede) this.rede.mic(this.som); } catch (e) { this.estado = this.jogo.emVR ? "Saia do VR para permitir o microfone: o pedido não aparece aqui dentro." : "O microfone não foi permitido."; this.erro = true; } this.mostrar();
    }

    /* ---------------- painel ---------------- */
    mostrar() { if (this.cx && this.cx.isConnected) this.desenhar(this.cx); this.jogo.marca = ""; }
    painel() { this.jogo.painel({ nome: "Jogar com amigos", faz: c => { this.cx = document.createElement("div"); c.append(this.cx); this.desenhar(this.cx); } }); }
    desenhar(cx) {
        const foco = document.activeElement && cx.contains(document.activeElement) ? document.activeElement.id : "", txt = cx.querySelector("#am-chave"), dig = txt ? txt.value : ""; cx.textContent = ""; const el = (t, c, x, pai = cx) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; pai.append(e); return e; }, bt = (x, f, c, pai = cx) => { const b = el("button", c, x, pai); b.type = "button"; aoTocar(b, f); return b; };
        if (this.rede) {
            el("p", "nota", "Chave da sala"); el("p", "chave", this.codigo); if (this.estado) el("p", this.erro ? "nota erro" : "nota", this.estado).setAttribute("role", "status"); const l = el("div", "linha"); bt("Mandar convite", () => this.convidar(), "jogar", l); bt(this.som ? "Desligar microfone" : "Ligar microfone", () => this.microfone(), "", l); el("h3", "", "Na sala (até " + MAX + ")"); el("p", "nota", [(this.nome || "Você") + " (você)", ...this.lista.map(p => p.nome + (p.dono ? " (dono)" : ""))].join(", ")); if (!this.visitante) for (const p of this.lista) bt("Tirar " + p.nome, () => this.rede.expulsar(p.id), "opcao"); bt("Sair da sala", () => this.sair(), "opcao");
        } else {
            if (this.estado) el("p", this.erro ? "nota erro" : "nota", this.estado).setAttribute("role", "status"); el("h3", "", "Seu nome"); const n = el("input", "campo"); n.type = "text"; n.id = "am-nome"; n.maxLength = 20; n.placeholder = "Como os amigos vão ver você"; n.value = this.nome; n.setAttribute("aria-label", "Seu nome"); n.oninput = () => { this.nome = texto(n.value, 20); this.guardar(); };
            el("h3", "", "A minha sala"); el("p", "nota", "Os amigos vêm para o seu mapa. A sua chave é " + this.chave + "."); const l = el("div", "linha"); bt("Abrir a minha sala", () => this.entrar(this.chave, true), "jogar", l); bt("Trocar a chave", () => { this.chave = novoCodigo(); this.guardar(); this.mostrar(); }, "", l);
            el("h3", "", "Sala de um amigo"); const f = el("form", "linha"), i = el("input", "", "", f); i.type = "text"; i.id = "am-chave"; i.maxLength = 20; i.autocapitalize = "characters"; i.placeholder = "Chave dele"; i.value = dig; i.setAttribute("aria-label", "Chave da sala do amigo"); const b = el("button", "jogar", "Entrar", f); b.type = "submit"; f.onsubmit = e => { e.preventDefault(); const c = limpar(i.value); if (!valido(c)) { this.estado = "A chave tem de 6 a 20 letras e números."; this.erro = true; return this.mostrar(); } if (c === this.chave) { this.estado = "Esta é a sua chave. Para receber amigos, aperte Abrir a minha sala."; this.erro = true; return this.mostrar(); } this.entrar(c, false); };
        }
        if (foco) { const e = cx.querySelector("#" + foco); if (e) e.focus(); }
    }
    async convidar() { const u = this.link(); try { if (navigator.share && !this.jogo.emVR) { await navigator.share({ title: "Kit de Blocos", text: "Venha jogar comigo. Chave: " + this.codigo, url: u }); return; } } catch (e) { if (e.name === "AbortError") return; } try { await navigator.clipboard.writeText(u); this.estado = "Convite copiado. Cole numa mensagem para o amigo."; this.erro = false; } catch (e) { this.estado = "Passe a chave para o amigo: " + this.codigo; } this.mostrar(); }
    /* abriu a página por um convite */
    convite() { const m = /#sala=([A-Za-z0-9]+)/.exec(location.hash), c = m && limpar(m[1]); if (!c || !valido(c)) return; history.replaceState(null, "", location.pathname + location.search); if (c === this.chave) return; this.painel(); const i = this.cx.querySelector("#am-chave"); if (i) i.value = c; this.jogo.aviso("Escreva seu nome e aperte Entrar."); }
}
