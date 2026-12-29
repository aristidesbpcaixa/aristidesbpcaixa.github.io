/* =====================================================================
   kit — nucleo/Caixa.js
   A caixa invocada (pedido do dono, 29/12/2026): cai fechada e desligada, bate no chão, abre, e o painel se expande para os dois lados até virar uma parede.
   Do lado da pessoa fica o menu (no VR, a Tela vem para cá; no celular e no PC, o botão "Abrir o menu"). Do outro, metal: barra pessoas, monstros e tiros.
   Não é arremessada nem serve de arma. ESPERA segundos entre uma invocação e outra. Mesmos números no Quest, no celular e no PC.
     Quest: palma esquerda para o rosto e pinça, ou botão B / Y · celular: botão da caixa · PC: tecla B.   Perto = recolhe; longe ou às costas = invoca de novo.
   Caixa = o objeto (uma por pessoa, a dos amigos também). Caixas = quem invoca, recolhe, conta a espera e conversa com os amigos.
   Recado aos amigos: { t: "caixa", l: [x, y, z, giro, folhas à esquerda, folhas à direita, 1 = caindo] } ou { t: "caixa" } = recolheu.
   ===================================================================== */
import { Group, Mesh, PlaneGeometry, MeshBasicMaterial, MeshStandardMaterial, CylinderGeometry, Vector3, Quaternion, Euler, MathUtils } from "three";
import { Bloco } from "kit/Bloco"; import { Modelo, Quadro, metal, liso } from "kit/Modelar"; import { icone } from "kit/icones";
export const ESPERA = 3, ALTURA = 1.2;
const BASE = .31, FOLHA = .36, CAI = 2.3, ABRE = .7, FECHA = .35, FRENTE = 1.2, PERTO = 2.5, v = new Vector3(), w = new Vector3(), q = new Quaternion(), { clamp, smoothstep } = MathUtils;
let mats = null; const M = () => mats || (mats = { aco: new MeshStandardMaterial({ color: 0x4a5057, metalness: .75, roughness: .5 }), escuro: new MeshStandardMaterial({ color: 0x24282d, metalness: .6, roughness: .6 }), claro: metal(0x9aa0a6, .35), faixa: liso(0xc9962e, .55) });

export class Caixa extends Bloco {
    static id = "caixa"; static nome = "Caixa"; static icone = "📦"; static descricao = "O seu menu, que também protege."; static cor = 0x4a5057; static fixo = true; static movel = true; static area = { x0: -1.03, x1: 1.03, z0: -.25, z1: .25 };
    /* dona = true: a caixa desta pessoa */
    constructor(jogo, dona) { super(jogo); this.dona = dona; this.fase = "fora"; this.k = 0; this.nE = this.nD = 2; this.fazer(); }
    get aberta() { return this.fase === "aberta"; }
    get noChao() { return this.fase === "abre" || this.fase === "aberta" || this.fase === "fecha"; }
    fazer() {
        const m = M(), base = new Modelo(), F = .46; base.caixa(m.aco, 0, .3, 0, BASE * 2, .56, F, .02).caixa(m.escuro, 0, .02, 0, BASE * 2 - .06, .04, F - .06, .006);
        for (const x of [-1, 1]) for (const z of [-1, 1]) base.caixa(m.claro, x * (BASE - .035), .3, z * (F / 2 - .035), .085, .6, .085, .012); base.caixa(m.faixa, 0, .47, F / 2 + .001, .44, .035, .006, .002).caixa(m.faixa, 0, .13, F / 2 + .001, .44, .035, .006, .002).caixa(m.faixa, 0, .3, -F / 2 - .001, .44, .05, .006, .002);
        for (const x of [-1, 1]) base.peca(m.claro, new CylinderGeometry(.022, .022, .012, 18).rotateX(Math.PI / 2), x * .18, .3, F / 2 + .004); this.raiz.add(base.pronto());
        /* a lâmina do meio sobe de dentro da caixa */
        const meio = new Modelo().caixa(m.aco, 0, .3, 0, BASE * 2 - .08, .6, .1, .012).caixa(m.escuro, 0, .3, .052, BASE * 2 - .18, .48, .006, .004).caixa(m.claro, 0, .59, 0, BASE * 2 - .06, .03, .12, .006); this.meio = meio.pronto(); this.raiz.add(this.meio);
        /* folhas que correm para os lados: duas de cada lado, uma por dentro da outra */
        this.folhas = []; for (const s of [-1, 1]) for (const n of [1, 2]) { const f = new Modelo(), e = .062 - n * .012; f.caixa(m.aco, 0, .58, 0, FOLHA + .02, 1.16, e, .01).caixa(m.escuro, 0, .58, e / 2, FOLHA - .07, 1.02, .006, .003).caixa(m.escuro, 0, .58, -e / 2, FOLHA - .07, 1.02, .006, .003).caixa(m.claro, s * (FOLHA / 2), .58, 0, .024, 1.18, e + .02, .006).caixa(m.faixa, 0, 1.1, e / 2 + .002, FOLHA - .07, .03, .006, .002).caixa(m.faixa, 0, 1.1, -e / 2 - .002, FOLHA - .07, .03, .006, .002); const g = f.pronto(); g.userData = { s, n }; this.folhas.push(g); this.raiz.add(g); }
        /* luzes e letreiro: apagados enquanto ela está fechada */
        this.luz = new MeshStandardMaterial({ color: 0x2a2418, emissive: 0xf0bc5a, emissiveIntensity: 0, roughness: .4 }); for (const x of [-1, 1]) { const o = new Mesh(new PlaneGeometry(.02, .34), this.luz); o.position.set(x * .235, .3, F / 2 + .002); this.raiz.add(o); } this.letra = new Quadro(.38, .16, { px: 640, brilho: .7 }); this.letra.escrever([[this.dona ? "MENU E BAÚ" : "CAIXA", "#f0bc5a"]]); this.letra.position.set(0, .42, .058); this.meio.add(this.letra);
        /* sombra redonda no chão enquanto cai: mostra onde ela vai bater */
        this.alvo = new Mesh(new PlaneGeometry(.8, .7).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: 0, transparent: true, opacity: .3, depthWrite: false })); this.jogo.cena.add(this.alvo); this.alvo.visible = false;
    }
    /* p = lugar no chão; giro = rumo da pessoa que invocou: a frente (+z) fica virada para ela */
    cair(p, giro, nE, nD, caindo = true) { const J = this.jogo; this.nE = nE; this.nD = nD; this.chao = p.y; this.raiz.position.set(p.x, p.y + (caindo ? CAI : 0), p.z); this.raiz.rotation.set(0, giro, 0); this.raiz.scale.setScalar(1); this.vy = -1; this.bateu = 0; this.k = caindo ? 0 : 1; this.fase = caindo ? "cai" : "aberta"; this.obstaculos = []; if (!J.blocos.includes(this)) { J.blocos.push(this); J.cena.add(this.raiz); } this.alvo.position.set(p.x, p.y + .02, p.z); this.alvo.rotation.y = giro; this.alvo.visible = caindo; if (!caindo) this.parede(); this.por(); }
    /* sumir = na hora; sem isso, ela se fecha primeiro */
    fechar(sumir) { if (this.fase === "fora") return; this.obstaculos = []; this.jogo.paredes++; if (sumir || this.fase === "cai") { this.fase = "fora"; this.alvo.visible = false; this.raiz.removeFromParent(); this.jogo.blocos = this.jogo.blocos.filter(b => b !== this); } else if (this.fase !== "fecha") { this.fase = "fecha"; this.som(900, 260); } }
    som(a, b) { const s = this.jogo.som, d = this.raiz.position.distanceTo(this.jogo.jogador.pos), k = 1 / (1 + d / 5); s.nota(a, b, .28, "sawtooth", .022 * k); s.sopro(1600, .3, .05 * k); }
    get largura() { return [BASE + FOLHA * this.nE, BASE + FOLHA * this.nD]; }
    parede() { const [e, d] = this.largura; this.obstaculos = [[-BASE, BASE, -.23, .23, ALTURA], [-e, d, -.08, .08, ALTURA]]; this.jogo.paredes++; }
    por() { const k = this.k, sobe = smoothstep(k, 0, .5), corre = smoothstep(k, .4, 1); this.meio.position.y = .02 + sobe * .58; this.meio.visible = k > .001; for (const f of this.folhas) { const { s, n } = f.userData, max = s < 0 ? this.nE : this.nD; f.visible = k > .02 && n <= max; f.position.x = s * corre * (BASE - FOLHA / 2 + FOLHA * n); f.position.z = -.02; f.scale.y = .49 + .51 * sobe; } this.luz.emissiveIntensity = 1.5 * sobe; this.letra.material.emissiveIntensity = .7 * corre; this.letra.visible = !(this.jogo.emVR && this.dona); this.raiz.updateMatrixWorld(true); }
    animar(dt) {
        const J = this.jogo, r = this.raiz; if (this.fase === "cai") {
            this.vy -= 15 * dt; r.position.y += this.vy * dt; const alto = r.position.y - this.chao; this.alvo.material.opacity = .15 + .3 * clamp(1 - alto / CAI, 0, 1); if (alto <= 0) { r.position.y = this.chao; const d = r.position.distanceTo(J.jogador.pos), f = 1 / (1 + d / 5); if (!this.bateu) { this.bateu = 1; J.som.nota(95, 38, .3, "sine", .4 * f); J.som.ferro(900, .09 * f); if (J.arsenal.fx) J.arsenal.fx.poeira(v.copy(r.position), 0x8a7a60, 12, 1, 1.6); if (this.dona) for (const h of J.maos.lista) if (h.ativa) h.vibrar(.6, 60); this.vy = 1.1; } else { this.fase = "abre"; this.alvo.visible = false; this.k = 0; this.obstaculos = [[-BASE, BASE, -.23, .23, .6]]; this.som(260, 900); } } r.updateMatrixWorld(true); return;
        }
        if (this.fase === "abre") { this.k = Math.min(1, this.k + dt / ABRE); this.por(); if (this.k >= 1) { this.fase = "aberta"; this.parede(); J.som.ferro(1500, .06); J.marca = ""; if (this.dona) J.caixas.abriu(); } }
        else if (this.fase === "fecha") { this.k = Math.max(0, this.k - dt / FECHA); this.por(); if (!this.k) { r.scale.multiplyScalar(Math.exp(-dt * 16)); if (r.scale.x < .08) this.fechar(true); } }
    }
    acoes(p) { if (!this.dona || !this.aberta || p.z < 0 || p.z > 1.9 || Math.abs(p.x) > 1.3) return []; const l = [{ texto: "Abrir o menu", faz: () => this.jogo.caixas.menu() }]; /* no celular, recolher é o botão da caixa */ if (this.jogo.emVR || !this.jogo.controles.toque) l.push({ texto: "Recolher a caixa", faz: () => this.jogo.caixas.recolher() }); return l; }
    /* onde a Tela do VR fica: presa na frente da caixa, inclinada para o rosto */
    lugarTela(p, g) { this.raiz.localToWorld(p.set(0, 1.05, .22)); g.copy(this.raiz.quaternion).multiply(q.setFromEuler(new Euler(-.5, 0, 0))); }
    /* a linha de A até B (mundo) atravessa a parede? */
    tapa(ax, az, bx, bz) { if (!this.aberta) return false; const a = this.paraLocal(v.set(ax, 0, az), v), b = this.paraLocal(w.set(bx, 0, bz), w); if (a.z > 0 === b.z > 0) return false; const x = a.x + (b.x - a.x) * (a.z / (a.z - b.z)), [e, d] = this.largura; return x > -e && x < d; }
    desmontar() { this.fechar(true); this.alvo.removeFromParent(); this.raiz.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
}

export class Caixas {
    constructor(jogo) { this.jogo = jogo; this.eu = null; this.falta = 0; this.amigos = new Map(); }
    get fora() { return !this.eu || this.eu.fase === "fora" || this.eu.fase === "fecha"; }
    /* nos jogos de mesa, a cavalo e na entrada não há lugar para ela: vale o menu comum */
    get pode() { const J = this.jogo, P = J.partida; return !J.naEntrada && !J.mao && !J.jogador.monta && !(P && !P.classe.caixa) && !J.jogador.preso; }
    get aoLado() { const c = this.eu, J = this.jogo; if (this.fora) return false; w.copy(c.raiz.position).sub(J.jogador.pos).setY(0); if (w.length() > PERTO) return false; return !J.emVR || -w.x * Math.sin(J.jogador.rumo) - w.z * Math.cos(J.jogador.rumo) > 0; }
    /* o gesto, o botão ou a tecla */
    usar() { const J = this.jogo; if (!this.pode) { if (J.emVR) J.tela.alternarSolta(); else if (!J.naEntrada) J.aviso(J.mao ? "Solte o jogo que está na mão primeiro." : "Aqui não dá para invocar a caixa."); return; } if (this.aoLado) { if (this.eu.fase === "aberta") this.recolher(); return; } this.invocar(); }
    livre(x, z, r = .1) { const p = v.set(x, 0, z); this.jogo.barrar(p, r); return Math.hypot(p.x - x, p.z - z) < .01; }
    lugar() {
        const J = this.jogo, j = J.jogador, gente = J.amigos.lista.map(p => J.amigos.cabeca(p.id)).filter(Boolean); for (const d of [FRENTE, 1.5, 1.85]) for (const a of [0, .3, -.3, .6, -.6]) {
            const g = j.rumo + a, x = j.pos.x - Math.sin(g) * d, z = j.pos.z - Math.cos(g) * d, lx = Math.cos(g), lz = -Math.sin(g); if (!this.livre(x, z, .36) || gente.some(c => Math.hypot(c.x - x, c.z - z) < .8)) continue; const y = J.piso(w.set(x, 0, z)); if (Math.abs(y - j.pos.y) > .5) continue;
            const cabe = s => { let n = 0; for (; n < 2; n++) { const e = BASE + FOLHA * (n + 1); let ok = true; for (const o of [e - FOLHA / 2, e]) { const X = x + lx * s * o, Z = z + lz * s * o; if (!this.livre(X, Z) || Math.abs(J.piso(w.set(X, 0, Z)) - y) > .06 || gente.some(c => Math.hypot(c.x - X, c.z - Z) < .4)) ok = false; } if (!ok) break; } return n; }; return { p: new Vector3(x, y, z), g, nE: cabe(-1), nD: cabe(1) };
        } return null;
    }
    invocar() {
        const J = this.jogo; if (this.falta > 0) { J.aviso("A caixa volta em " + Math.ceil(this.falta) + " s."); J.som.nota(200, 160, .1, "sine", .05); return; } if (this.eu) this.eu.fechar(true); if (J.painelAberto) J.painel(null); const l = this.lugar(); if (!l) { J.aviso("A caixa não cabe aqui. Procure um lugar livre."); if (J.emVR) J.tela.alternarSolta(); return; }
        if (!this.eu) this.eu = new Caixa(J, true); this.falta = ESPERA; this.eu.cair(l.p, l.g, l.nE, l.nD); J.som.nota(700, 220, .45, "sine", .05); this.contar(true);
    }
    abriu() { if (this.jogo.emVR) this.menu(); }
    menu() { const J = this.jogo; if (J.emVR) J.tela.chamar(); else J.menu(); }
    recolher() { const J = this.jogo; if (this.fora) return; if (J.emVR && J.painelAberto) J.painel(null); this.eu.fechar(); this.falta = ESPERA; J.amigos.enviar({ t: "caixa" }); J.marca = ""; }
    /* troca de mapa, de aparelho ou entrada: some sem mostrar nada */
    sumir() { if (this.eu && this.eu.fase !== "fora") { this.eu.fechar(true); this.jogo.amigos.enviar({ t: "caixa" }); } this.falta = 0; }
    animar(dt) { this.falta = Math.max(0, this.falta - dt); const b = this.bt || (this.bt = document.getElementById("bt-caixa")), t = this.falta > 0 && this.fora ? String(Math.ceil(this.falta)) : "", k = t + (this.fora ? "" : "+"); if (k === this.txt || !b) return; this.txt = k; b.textContent = t; if (!t) b.append(icone("caixa")); b.setAttribute("aria-pressed", !this.fora); }
    /* ---------------- paredes de todos ---------------- */
    get todas() { return [this.eu, ...this.amigos.values()].filter(c => c && c.aberta); }
    tapa(ax, az, bx, bz) { return this.todas.some(c => c.tapa(ax, az, bx, bz)); }
    /* quem está colado na parede conta como estando um passo atrás dela, do mesmo lado */
    afastar(x, z) { for (const c of this.todas) { const p = c.paraLocal(v.set(x, 0, z), v), [e, d] = c.largura; if (Math.abs(p.z) < 1 && p.x > -e - .3 && p.x < d + .3) { p.z = p.z < 0 ? -1 : 1; c.paraMundo(p.setY(0), p); return [p.x, p.z]; } } return [x, z]; }
    /* ---------------- amigos ---------------- */
    contar(nova, id) { const c = this.eu; if (!c || c.fase === "fora" || c.fase === "fecha") return; const p = c.raiz.position; this.jogo.amigos.enviar({ t: "caixa", l: [p.x, c.chao, p.z, c.raiz.rotation.y, c.nE, c.nD, nova ? 1 : 0].map(n => +n.toFixed(3)) }, id); }
    ouvir(id, m) { let c = this.amigos.get(id); if (!m.l) { if (c) c.fechar(); return; } const l = m.l; if (!Array.isArray(l) || l.length !== 7 || !l.every(n => Number.isFinite(n) && Math.abs(n) < 500) || Math.abs(l[1]) > 5) return; if (!c) this.amigos.set(id, c = new Caixa(this.jogo, false)); c.cair(v.set(l[0], l[1], l[2]).clone(), l[3], clamp(l[4] | 0, 0, 2), clamp(l[5] | 0, 0, 2), l[6] === 1); }
    largou(id) { const c = this.amigos.get(id); if (c) { c.desmontar(); this.amigos.delete(id); } }
}
