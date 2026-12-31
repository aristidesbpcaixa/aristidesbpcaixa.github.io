/* =====================================================================
   modelagem_3d — Caixa.js
   Os jogos que saíram do baú (Bau.js) e estão no espaço da pessoa, no modo JOGAR: no celular, no VR ou na sala de verdade. Os jogos são os blocos do abpvr, copiados sem mudar nada para jogos/ (ferramentas/trazer_jogos.py).
     const c = new Caixa(casa, aviso, faixa); c.abrir() mostra a lista · c.animar(dt) a cada quadro · c.aperta(h) = a mão apertou: devolve o que ficou na mão, true (o jogo usou o toque) ou null
   Um bloco só conversa com o jogo por poucas portas (jogos/nucleo/Bloco.js): J, aqui, é o "jogo" de mentira que responde a elas. Jogo novo = uma linha em ITENS (Bau.js) e em trazer_jogos.py.
   Tudo mora em vr.fixo, com o chão de verdade em y = 0. Jogo com defeito sai sozinho e o resto continua. Lugares e partidas ficam guardados neste aparelho.
   ===================================================================== */
import { Object3D, Quaternion, Vector3 } from "three"; import { aoTocar } from "modelagem/Opcoes"; import { coisa, ehArma, ITENS } from "modelagem/Bau";
const gid = i => document.getElementById(i), CHAVE = "modelagem_3d_caixa", v = new Vector3(), w = new Vector3(), q = new Quaternion();
export class Caixa {
    constructor(vr, aviso, faixa = "tv-jogo") {
        this.vr = vr; this.faixa = faixa; const oc = vr.oculos !== false; this.aviso = aviso; this.l = []; this.maos = []; this.marca = ""; const eu = this, P = vr.palco, nada = () => { };
        this.J = { emVR: oc, t: 0, mao: null, partida: null, camera: P.camera, renderizador: P.r, get cena() { return vr.fixo; }, aviso: t => this.aviso(t), placar: o => { this.pl = o; this.marca = ""; }, forca: o => { if (vr.forca) vr.forca(o); }, painel: nada, veu: nada, gatilhos: nada, painelAberto: false, som: null, salvar: () => { this.suja = 1; }, piso: () => 0, controles: { toque: !oc, dono: null }, maos: { get lista() { return eu.maos; } }, amigos: { lista: [], pessoas: [], eu: "eu", nomeDe: () => "", doBloco: nada, cabeca: () => null },
            jogador: { pos: new Vector3(), vista: new Vector3(), rumo: 0, preso: false, corpo: new Object3D(), olha: null, pose: null, primeira: true, passo: 0, braco: null, apontar: nada, frente: (x, y, z, s = new Vector3()) => { const r = vr.andar.P.rumo; return s.set(x * Math.cos(r) - z * Math.sin(r), y, -x * Math.sin(r) - z * Math.cos(r)).normalize(); }, maoDireita: (s = new Vector3()) => { const j = this.J.jogador, r = j.rumo; return s.copy(j.pos).add(w.set(-Math.sin(r) * .3, 1, -Math.cos(r) * .3)); }, ir: (p, rumo) => this.levarPessoa(p, rumo) } };
    }
    /* lugar guardado: { l: [{ id, x, z, g }], d: { id: dados } } */
    get guardado() { try { return { l: [], d: {}, ...JSON.parse(localStorage.getItem(CHAVE)) }; } catch (e) { return { l: [], d: {} }; } }
    salvar() { this.suja = 0; const g = this.guardado; g.l = this.l.map(b => ({ id: b.classe.id, x: +b.raiz.position.x.toFixed(3), z: +b.raiz.position.z.toFixed(3), g: +b.raiz.rotation.y.toFixed(3) })); for (const b of this.l) try { g.d[b.classe.id] = b.guardar(); } catch (e) { console.warn("guardar:", e); } try { localStorage.setItem(CHAVE, JSON.stringify(g)); } catch (e) { /* sem guardar */ } }
    /* o som só acorda num toque */
    async somPronto() { if (!this.J.som) { const { Som } = await import("abpvr/Som"); this.J.som = new Som(); } this.J.som.acordar(); }
    /* começou a jogar: põe de volta o que estava no espaço. Celular e óculos guardam no mesmo lugar */
    async entrar() { for (const o of this.guardado.l) if (ITENS[o.id] && !ehArma(o.id) && this.vr.jogo.on) await this.por(o.id, o); }
    sair() { if (this.J.partida) this.pararJogo(); if (this.l.length) this.salvar(); for (const h of this.maos) h.leva = null; for (const b of this.l) try { b.desmontar(); } catch (e) { b.raiz.removeFromParent(); } this.l = []; this.barra(); }
    async por(id, lugar, novo) {
        if (this.l.some(b => b.classe.id === id) || this.vindo === id) return; const V = this.vr; this.vindo = id; if (!lugar || novo) this.aviso("Abrindo " + ITENS[id][0].toLowerCase() + "…"); try {
            await this.somPronto(); const C = await coisa(id), b = new C(this.J), g = this.guardado.d[id]; await b.montar(); if (g) try { b.ler(g); } catch (e) { console.warn("ler:", e); }
            if (lugar) { b.raiz.position.set(lugar.x, 0, lugar.z); b.raiz.rotation.y = lugar.g; } else this.naFrente(b); if (!V.jogo.on) { b.desmontar(); this.vindo = null; return; } V.fixo.add(b.raiz); this.l.push(b); if (novo) this.abreCaminho(b); if (!lugar || novo) { this.aviso(ITENS[id][0] + " no lugar. " + (this.J.emVR ? "Aponte e aperte" : "Toque nele") + " para jogar."); this.salvar(); }
        } catch (e) { console.warn("caixa " + id + ":", e); this.aviso("Não deu para abrir " + ITENS[id][0].toLowerCase() + ": " + (e.message || e), true); } this.vindo = null; this.desenhar();
    }
    /* a frente do jogo fica virada para a pessoa, logo ali */
    naFrente(b) { const V = this.vr, A = V.andar.P, c = V.vista(), a = b.classe.area, d = Math.min(a.z1 + .15, 3), F = V.fixo.position, p = { x: c.x - Math.sin(A.rumo) * d, z: c.z - Math.cos(A.rumo) * d }; V.espaco.dentro(p, .5); b.raiz.position.set(p.x - F.x, 0, p.z - F.z); b.raiz.rotation.y = A.rumo; this.abreCaminho(b); }
    /* o personagem no meio do jogo vai para o outro lado da mesa, de frente para a pessoa; em jogo grande, fica ao lado */
    abreCaminho(b) { const V = this.vr, a = b.classe.area; b.raiz.position.y = 0; b.raiz.parent || V.fixo.add(b.raiz); b.raiz.updateWorldMatrix(true, false); b.paraLocal(v.set(0, V.fixo.position.y, 0), v); if (V.fixado || v.x < a.x0 - .3 || v.x > a.x1 + .3 || v.z < a.z0 - .3 || v.z > a.z1 + .3) return; if (V.vida && V.vida.on) V.vida.lugar("fica"); const p = b.paraMundo(a.z0 > -1.5 ? w.set(0, 0, a.z0 - .1) : w.set(a.x1 + .5, 0, Math.min(.5, a.z1)), new Vector3()); V.espaco.dentro(p); const A = V.apoio.position; V.onde(p.x - A.x, p.z - A.z); V.palco.giroQuer = b.raiz.rotation.y; }
    tirar(b, defeito) { const J = this.J; if (J.partida === b) this.pararJogo(); if (!defeito) this.salvar(); this.l = this.l.filter(x => x !== b); try { b.desmontar(); } catch (e) { b.raiz.removeFromParent(); } this.salvar(); this.desenhar(); }
    quebrou(b, e) { console.error(b.classe.id + ":", e); this.tirar(b, true); this.aviso(b.classe.nome + " deu defeito e foi guardado. O resto continua.", true); }
    jogar(b) {
        const J = this.J; if (J.partida === b) return; if (J.partida) this.pararJogo(); const a = b.classe.area; b.paraLocal(this.vr.vista(), v); if (this.vr.real && (v.x < a.x0 - 1.2 || v.x > a.x1 + 1.2 || v.z < a.z0 - 1.2 || v.z > a.z1 + 1.2)) return this.aviso("Chegue mais perto, ou mude o jogo de lugar."); this.pessoa(); try { b.jogar(); } catch (e) { return this.quebrou(b, e); } this.fechar(); this.marca = ""; this.abreCaminho(b); if (!this.vr.real) this.vr.trazer(-.95);
    }
    pararJogo() { const J = this.J, b = J.partida; if (b) try { b.sair(); } catch (e) { console.warn("sair:", e); } J.partida = null; J.jogador.preso = false; this.pl = null; this.marca = ""; this.suja = 1; }
    levarPessoa(p, rumo) { const V = this.vr; if (V.real) return; const c = V.vista(); V.leva(p.x - c.x, p.z - c.z); V.virar(Math.atan2(Math.sin(rumo - V.andar.P.rumo), Math.cos(rumo - V.andar.P.rumo))); this.pessoa(); }
    pessoa() { const j = this.J.jogador, V = this.vr, c = V.vista(); j.vista.copy(c); j.rumo = V.andar.P.rumo; j.pos.set(c.x, V.fixo.position.y, c.z); }

    /* ---------------- mãos ---------------- */
    mao(h) {
        let m = h.M; if (!m) { m = h.M = { ponta: new Vector3(), pinca: new Vector3(), origem: new Vector3(), aponta: new Vector3(), eixo: new Vector3(), cabo: new Vector3(), lamina: new Vector3(0, 1, 0), vel: new Vector3(), hist: [], leva: null, vibrar: f => this.vr.vibra(h, f) }; this.maos.push(m); }
        const r = this.vr.agora(h), a = h.mexe && h.j("index-finger-tip"), b = h.mexe && h.j("thumb-tip"); m.lado = h.lado; m.ativa = h.on; m.fonte = h.fonte; m.loc = h.loc; m.semRaio = h.semRaio; m.segura = !!h.usa; m.aperto = h.usa ? 0 : 1; m.origem.copy(r.o); m.aponta.copy(r.d); m.eixo.copy(r.d); if (a && b) { m.ponta.copy(a.p); m.pinca.copy(a.p).lerp(b.p, .5); } else { m.pinca.copy(r.o).addScaledVector(r.d, .04); m.ponta.copy(m.pinca); } m.cabo.copy(m.pinca);
        /* a velocidade conta só o movimento da mão, não o andar */ const A = this.vr.apoio.position; m.hist.push([this.J.t, m.pinca.x - A.x, m.pinca.y - A.y, m.pinca.z - A.z]); while (m.hist.length > 2 && this.J.t - m.hist[0][0] > .09) m.hist.shift(); const x = m.hist[0], z = m.hist[m.hist.length - 1]; if (z[0] > x[0]) m.vel.set(z[1] - x[1], z[2] - x[2], z[3] - x[3]).divideScalar(z[0] - x[0]); return m;
    }
    /* o jogo que o laser toca, e a que distância */
    apontado(h) {
        const { o, d } = h.raio ? h.r : this.vr.agora(h); let r = null, t = 7; for (const b of this.l) { b.paraLocal(o, v); b.direcaoLocal(d, w); for (const [x0, x1, z0, z1] of b.obstaculos.length ? b.obstaculos : [[b.classe.area.x0, b.classe.area.x1, b.classe.area.z0, b.classe.area.z1]]) { let a = 0, c = 7; for (const [p, e, m, n] of [[v.x, w.x, x0, x1], [v.y, w.y, 0, 1.1], [v.z, w.z, z0, z1]]) { if (Math.abs(e) < 1e-6) { if (p < m || p > n) c = -1; continue; } const i = (m - p) / e, f = (n - p) / e; a = Math.max(a, Math.min(i, f)); c = Math.min(c, Math.max(i, f)); } if (a <= c && a < t) { t = a; r = b; } } } return r && { b: r, t };
    }
    aperta(h) {
        const J = this.J, b = J.partida; if (!this.l.length) return null; const m = this.mao(h), a = this.apontado(h); if (b) { let g = null; try { g = b.pegar(m); } catch (e) { this.quebrou(b, e); return true; } if (g) { m.leva = g; let ant = J.t; return { mexer: () => { try { g.mexer(m, Math.max(.001, J.t - ant)); } catch (e) { this.quebrou(b, e); h.usa = {}; } ant = J.t; }, soltar: () => { m.leva = null; try { g.soltar(m); } catch (e) { this.quebrou(b, e); } }, perdeu: () => { m.leva = null; if (g.perdeu) g.perdeu(m); } }; } const n = b.classe.area; b.paraLocal(m.pinca, v); if (a && a.b === b || v.x > n.x0 && v.x < n.x1 && v.z > n.z0 && v.z < n.z1) return true; }
        if (a) { this.jogar(a.b); return true; } return null;
    }
    /* muda o jogo de lugar, arrastando pelo chão */
    levar(h, b) { const V = this.vr, F = () => V.fixo.position, chao = () => { const { o, d } = V.agora(h), t = Math.min(8, (o.y - F().y) / Math.max(.1, -d.y)); return [o.x + d.x * t - F().x, o.z + d.z * t - F().z]; }, a = chao(), x = b.raiz.position.x, z = b.raiz.position.z; return { vira: g => { b.raiz.rotation.y -= g; }, mexer: () => { const c = chao(), p = V.espaco.dentro({ x: x + c[0] - a[0] + F().x, z: z + c[1] - a[1] + F().z }, .5); b.raiz.position.x = p.x - F().x; b.raiz.position.z = p.z - F().z; }, soltar: () => this.salvar() }; }

    /* ---------------- cada quadro ---------------- */
    animar(dt) {
        const J = this.J; if (!this.l.length) return; J.t += dt; this.pessoa(); for (const h of this.vr.maos) if (h.on) { const m = this.mao(h); if (!h.usa && !h.semRaio) { let d = null; for (const b of this.l) if (b.apontado) { const k = b.apontado(m); if (k) d = k; } if (d === null) { const a = this.apontado(h); d = a && a.t; } if (d !== null) h.alcance = d; } }
        for (const b of [...this.l]) try { b.animar(dt, J.t); } catch (e) { this.quebrou(b, e); } if (this.suja && (this.suja += dt) > 2) this.salvar(); if ((this.rel = (this.rel || 0) + dt) > .3) { this.rel = 0; this.barra(); }
    }
    /* a faixa do jogo na telinha: placar e botões da partida */
    acoes(b) { try { return [...b.acoesPartida ? b.acoesPartida() : [], ...b.opcoes()]; } catch (e) { return []; } }
    barra() {
        const b = this.J.partida, l = b ? this.acoes(b) : [], p = b && this.pl, k = b ? b.classe.id + l.map(a => a.texto) + (p ? p.titulo + p.celas.map(c => c.m + c.t + c.agora) : "") : "-"; if (k === this.marca) return; this.marca = k; const T = gid(this.faixa); T.hidden = !b; T.textContent = ""; if (!b) return; const el = (t, x, pai = T) => { const e = document.createElement(t); e.textContent = x; pai.append(e); return e; }; el("b", p ? p.titulo : b.classe.nome); if (p && p.celas.length && p.celas.length < 4) el("p", p.celas.map(c => c.m + ": " + (c.t ?? "—")).join("  ·  ")); const g = el("div", ""); g.className = "grade"; for (const a of l) { const c = el("button", a.texto, g); c.type = "button"; aoTocar(c, () => { try { a.faz(); } catch (e) { this.quebrou(b, e); } this.marca = ""; }); } const s = el("button", "Sair do jogo", g); s.type = "button"; aoTocar(s, () => this.pararJogo());
    }
    abrir() { gid("caixa-painel").hidden = false; this.desenhar(); }
    fechar() { gid("caixa-painel").hidden = true; }
    desenhar() {
        const cx = gid("caixa-lista"); cx.textContent = ""; const J = this.vr.jogo; for (const id in ITENS) { const [nome, icone] = ITENS[id], arma = ehArma(id), b = this.l.find(x => x.classe.id === id), d = document.createElement("div"); d.className = "item"; const t = document.createElement("b"); t.textContent = icone + "  " + nome; const g = document.createElement("div"); g.className = "grade"; d.append(t, g); cx.append(d); const bt = (x, f, forte) => { const e = document.createElement("button"); e.type = "button"; e.textContent = x; if (forte) e.className = "forte"; aoTocar(e, f); g.append(e); };
            if (arma) { const na = J.arma.A && J.arma.A.id === id; bt(na ? "Guardar" : "Pegar", () => { if (na) { J.arma.guardar(); this.desenhar(); } else J.pegar(id); }, !na); } else if (!b) bt(this.vindo === id ? "Abrindo…" : "Pegar", () => J.pegar(id), true); else { bt(this.J.partida === b ? "Sair do jogo" : "Jogar", () => { if (this.J.partida === b) this.pararJogo(); else this.jogar(b); this.desenhar(); }, true); bt("Mudar lugar", () => J.pegar(id)); bt("Virar", () => { b.raiz.rotation.y += Math.PI / 4; this.salvar(); }); bt("Guardar", () => this.tirar(b)); } }
    }
    ligar() { aoTocar(gid("caixa-fechar"), () => this.fechar()); }
}
