/* =====================================================================
   abpvr — blocos/cabine/Cabine.js
   A cabine: onde a pessoa arruma o personagem. Fica guardada: só aparece, perto do baú, enquanto a pessoa a usa (Menu > Meu personagem, ou no baú), e some ao sair.
   Celular e PC: a cortina fecha o espelho, o personagem fica de frente e as opções abrem ao lado (painel lateral). Arrastar gira o personagem.
   VR: a cortina abre. O espelho é um vão com outra sala atrás, onde um gêmeo espelhado acompanha a cabeça e as mãos. As opções ficam na tela do VR.
   Quem guarda e veste é o nucleo/Aparencia.js; o que se pode escolher está em nucleo/pessoa/opcoes.js. As barras mudam o corpo enquanto a pessoa arrasta.
   ===================================================================== */
import { Group, Mesh, PlaneGeometry, CylinderGeometry, SphereGeometry, MeshStandardMaterial, Vector3, Quaternion, MathUtils } from "three";
import { Partida } from "abpvr/Partida"; import { Modelo, madeira, metal, pano as tecido, Quadro } from "abpvr/Modelar"; import { Boneco } from "abpvr/Boneco"; import { aoTocar } from "abpvr/Jogo"; import * as O from "abpvr/pessoa/opcoes"; import { miniatura } from "abpvr/pessoa/pacote";
const ZE = -.95, CH = .06, v = new Vector3(), w = new Vector3(), q = new Quaternion(), q2 = new Quaternion(), q3 = new Quaternion(), Y = new Vector3(0, 1, 0), MEIA = new Quaternion().setFromAxisAngle(Y, Math.PI), giro = a => Math.atan2(Math.sin(a), Math.cos(a));
const SUBS = O.GRUPOS;

export class Cabine extends Partida {
    static id = "cabine"; static nome = "Cabine"; static icone = "🪞"; static descricao = "Monte a sua pessoa: homem ou mulher, idade, corpo, rosto, cabelo e roupa."; static cor = 0x5a3320; static fixo = true; static veste = true; static soEmUso = true; static limite = 1; static area = { x0: -1.25, x1: 1.25, z0: -2.95, z1: 1 };
    static lugar = [0, -.1, Math.PI]; static lugarVR = [0, .2, 0]; static mostraCorpo = true; static telaVR = [-.78, 1.25, -.42];
    static lugares = [[-3.6, -3.2, .5], [3.8, -3.2, .2], ...[5.5, 7.5, 10, 13, 17, 22, 28, 34].flatMap(r => Array.from({ length: 14 }, (_, i) => { const a = Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 7; return [Math.sin(a) * r, Math.cos(a) * r, .5]; }))];
    get chao() { return CH; }
    convite() { return "Montar o personagem"; }
    acoes(p) { return this.raiz.visible ? super.acoes(p) : []; }
    async montar() {
        const m = new Modelo(), mad = madeira("#5a3320", "#1e0e06", { claro: "#a06a3c", s: 21 }), esc = madeira("#2e1a10", "#120804", { claro: "#5a3a22", s: 5 }), lat = metal(0xb08a48, .34), pano = tecido(0x1d3a34), tap = tecido(0x4a1a1a), H = 2.36;
        m.caixa(mad, 0, CH / 2, -.97, 2.5, CH, 3.94, .01); m.peca(tap, new CylinderGeometry(.72, .72, .014, 48), 0, CH + .006, .05);
        /* paredes da frente em tábuas, e a sala de trás do espelho */
        for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) m.caixa(mad, s * 1.19, CH + H / 2 - .02, ZE + .13 + i * .245, .04, H - .04, .24, .006); m.caixa(esc, s * 1.19, CH + H / 2, .58, .09, H + .1, .09); m.caixa(esc, s * 1.19, CH + H / 2, ZE, .1, H + .1, .1); m.caixa(esc, s * 1.19, CH + H, -.19, .1, .08, 1.6); m.caixa(mad, s * 1.19, CH + H / 2, -1.92, .05, H, 1.88); for (let i = 0; i < 2; i++) m.caixa(mad, s * (.67 + i * .32), CH + H / 2, ZE, .32, H, .05, .006); }
        m.caixa(mad, 0, CH + H / 2, -2.87, 2.4, H, .05); m.caixa(mad, 0, CH + H - .13, ZE, 1.04, .26, .05); m.caixa(mad, 0, CH + .06, ZE, 1.04, .12, .05); m.caixa(esc, 0, CH + H + .16, .58, 2.6, .2, .08); m.caixa(esc, 0, CH + H, ZE, 2.4, .08, .1);
        /* moldura, varão e lâmpadas de luz calma */
        const y0 = CH + .12, y1 = CH + H - .26, luz = new MeshStandardMaterial({ color: 0xffe9c4, emissive: 0xffc98a, emissiveIntensity: .75, roughness: .4 }); for (const s of [-1, 1]) { m.caixa(lat, s * .54, (y0 + y1) / 2, ZE + .035, .05, y1 - y0 + .1, .04, .012); for (let i = 0; i < 5; i++) { const y = .75 + i * .32; m.peca(lat, new CylinderGeometry(.024, .03, .03, 16).rotateX(Math.PI / 2), s * .7, y, ZE + .04); m.peca(luz, new SphereGeometry(.034, 16, 12), s * .7, y, ZE + .078); } } for (const y of [y0 - .025, y1 + .025]) m.caixa(lat, 0, y, ZE + .035, 1.13, .05, .04, .012);
        m.peca(lat, new CylinderGeometry(.014, .014, 2.24, 14).rotateZ(Math.PI / 2), 0, CH + H - .1, ZE + .16); m.pronto(this.raiz);
        /* cortina com pregas; a de trás é o que o espelho mostra atrás da pessoa */
        const prega = (L, A) => { const g = new PlaneGeometry(L, A, 160, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) / A + .5; p.setZ(i, (Math.sin(x * 34) + .35 * Math.sin(x * 71 + 1)) * (.028 + .02 * (1 - y))); } g.computeVertexNormals(); return g; }, cort = (L, A) => { const o = new Mesh(prega(L, A), pano); pano.side = 2; o.castShadow = o.receiveShadow = true; return o; };
        this.cortina = new Group(); const c = cort(2.2, H - .16); c.position.x = 1.1; this.cortina.add(c); this.cortina.position.set(-1.1, CH + (H - .16) / 2 + .03, ZE + .16); const f = cort(2.3, H - .1); f.position.set(0, CH + H / 2, -2.78); this.raiz.add(this.cortina, f); this.k = 0;
        const placa = new Quadro(1.1, .15, { fundo: "#2a170c", tinta: "#f0cf94", brilho: .25 }); placa.escrever(["MONTE O PERSONAGEM"]); placa.position.set(0, CH + H + .16, .622); this.raiz.add(placa); const vidro = new Mesh(new PlaneGeometry(1.04, y1 - y0), new MeshStandardMaterial({ color: 0xb8ccd6, roughness: .04, metalness: 0, transparent: true, opacity: .07, depthWrite: false })); vidro.position.set(0, (y0 + y1) / 2, ZE + .01); this.raiz.add(vidro);
        this.E = new Group(); this.E.matrixAutoUpdate = false; this.raiz.add(this.E); this.pisos = [[-1.25, 1.25, ZE, 1, CH]]; this.obstaculos = [[-1.25, -1.13, ZE, .63], [1.13, 1.25, ZE, .63], [-1.25, 1.25, -2.95, ZE + .1]]; this.muros = [[-1.25, -1.13, ZE, .6, 2.4], [1.13, 1.25, ZE, .6, 2.4], [-1.25, 1.25, -2.95, ZE, 2.4]]; this.aba = "pessoa"; this.sub = "cabeca"; this.vira = 0; this.vista = [.92, 2.02];
    }

    /* ---------------- entrar e sair ---------------- */
    /* aparece no primeiro lugar livre. Sem lugar, avisa */
    aparecer() { const J = this.jogo, todos = J.blocos; J.blocos = todos.filter(b => b !== this); const l = Cabine.lugares.find(q => J.cabe(Cabine, ...q)); J.blocos = todos; if (!l) return false; this.raiz.position.set(l[0], 0, l[1]); this.raiz.rotation.y = l[2]; this.raiz.visible = true; this.raiz.updateMatrixWorld(true); J.cenario.marcar(J.blocos); return true; }
    sumir() { this.raiz.visible = false; this.raiz.position.set(0, -50, 900); this.raiz.updateMatrixWorld(true); this.jogo.cenario.marcar(this.jogo.blocos); }
    jogar() { if (this.dentro || this.jogo.partida) return false; if (!this.aparecer()) { this.jogo.aviso("Não há lugar livre perto do baú. Guarde um jogo e tente de novo."); return false; } const r = super.jogar(); if (!this.dentro && !(r && r.then)) this.sumir(); return r; }
    aoComecar() { /* aqui se mexe no personagem antigo: sai do novo, que fica guardado */ const nv = this.jogo.aparencia.eu.novo; if (nv && nv.ligado) this.jogo.aparencia.mudar({ novo: { ...nv, ligado: false } }).catch(e => this.erro(e)); this.vira = this.viraQuer = 0; this.jogo.jogador.aoVestir = () => { this.enquadrar(); if (this.gemeo) this.fazerGemeo(); }; if (this.jogo.emVR) { this.fazerGemeo(); this.jogo.aviso("Olhe no espelho. As opções estão na tela ao lado."); } this.abrir(); }
    aoSair() { const J = this.jogo; J.camera.clearViewOffset(); J.jogador.aoVestir = null; /* volta para a frente da cabine, senão a câmera fica dentro da parede */ if (!J.emVR) J.jogador.ir(this.paraMundo(v.set(0, 0, 1.7), new Vector3()), this.rumo); this.tirarGemeo(); if (J.painelAberto) J.painel(null); if (J.aparencia.mexeu) { J.aparencia.mexeu = false; J.amigos.mandarEu(); } this.sumir(); }
    dono() { let x = null; return { baixo: e => { x = e.clientX; }, move: e => { if (x === null) return; this.viraQuer += (e.clientX - x) * .011; x = e.clientX; }, cima: () => { x = null; }, tecla: () => false }; }
    /* a câmera enquadra a cabeça, ou o corpo todo na aba da roupa, na parte da tela que o painel deixa livre */
    olhar(dt) {
        const [y, alt] = this.vista, W = innerWidth, A = innerHeight; if (!dt || (this.tR = (this.tR || 0) - dt) < 0) { this.tR = .3; const s = document.querySelector("#j-painel section"), r = this.jogo.painelAberto && s && s.getBoundingClientRect(); this.livre = !r ? [W, A] : r.top > A * .25 ? [W, r.top] : [Math.max(W * .3, r.left), A]; }
        const [lw, la] = this.livre, d = Math.max(this.distancia(alt * .92, 0) * W / lw, this.distancia(0, alt) * A / la) + .12, c = this.jogo.camera; this.vy = MathUtils.lerp(this.vy || y, y, dt ? 1 - Math.exp(-dt * 6) : 1); c.setViewOffset(W, A, (W - lw) / 2, (A - la) / 2, W, A); this.camera([0, y + CH + .04, -.1 + d], [0, y + CH, -.1], 6);
    }
    animar(dt) {
        const J = this.jogo, abre = this.dentro && J.emVR; this.k += ((abre ? 1 : 0) - this.k) * (1 - Math.exp(-dt * 3)); this.cortina.scale.set(1 - this.k * .8, 1, 1 + this.k * .8); if (!this.dentro) return; this.vigiar(dt); if (!this.dentro) return;
        if (!J.emVR) { this.vira += (this.viraQuer - this.vira) * (1 - Math.exp(-dt * 10)); J.jogador.corpo.rotation.y = this.rumo + this.vira; } else if (this.gemeo) this.espelhar(dt);
    }

    /* ---------------- espelho do VR ---------------- */
    tirarGemeo() { const b = this.gemeo; if (!b) return; b.desmontar(); b.modelo.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); this.gemeo = null; }
    fazerGemeo() { const r = this.gemeo ? this.gemeo.rotation.y : null; this.tirarGemeo(); const b = this.gemeo = new Boneco(this.jogo, { igual: true }); b.rotation.y = r === null ? Math.PI : r; this.E.add(b); }
    /* o gêmeo faz a pose no lugar da pessoa e só no fim é levado, virado ao contrário, para trás do espelho */
    espelhar(dt) {
        const J = this.jogo, b = this.gemeo, E = this.E; E.matrix.identity(); E.updateWorldMatrix(true, false); const cab = this.paraLocal(J.camera.getWorldPosition(v), new Vector3()); this.raiz.getWorldQuaternion(q2).invert(); q.copy(J.camera.getWorldQuaternion(q)).premultiply(q2); w.set(0, 0, -1).applyQuaternion(q); const alvo = Math.abs(w.y) > .92 ? b.rotation.y : Math.atan2(w.x, w.z), g = giro(alvo - b.rotation.y); b.rotation.y += g * (1 - Math.exp(-dt * (Math.abs(g) > .7 ? 7 : 2)));
        const e = MathUtils.clamp((cab.y - CH) / ((J.jogador.modelo.userData.olhos || 1.62) + .02), .7, 1.4); b.scale.setScalar(e); b.position.set(cab.x - Math.sin(b.rotation.y) * .1, CH, cab.z - Math.cos(b.rotation.y) * .1); b.animar(dt, J.jogador.velVR || 0); for (const h of J.maos.lista) if (h.ativa) b.alcancar(h.lado === "left" ? "e" : "d", h.pinca);
        /* cabeça: a mesma direção dos óculos, metade no pescoço */
        b.getWorldQuaternion(q2).invert(); J.camera.getWorldQuaternion(q).multiply(MEIA).multiply(q2); for (const [n, k] of [["Bip01_Neck", .5], ["Bip01_Head", 1]]) { const o = b.osso(n); if (!o) continue; if (k < 1) q3.identity().slerp(q, k); else { q3.identity().slerp(q, .5).invert().premultiply(q); } o.getWorldQuaternion(q2).premultiply(q3); o.parent.getWorldQuaternion(q3).invert(); o.quaternion.copy(q2.premultiply(q3)); o.updateMatrixWorld(true); }
        E.matrix.makeScale(1, 1, -1).setPosition(0, 0, 2 * ZE); E.updateMatrixWorld(true);
    }

    /* ---------------- opções ---------------- */
    abrir() { if (!this.dentro) return; this.jogo.painel({ nome: "Personagem", lateral: true, fechar: () => { if (this.dentro) this.sair(); }, faz: c => { const a = document.createElement("div"); a.className = "abas"; this.abas = a; this.cx = document.createElement("div"); c.append(a, this.cx); this.desenhar(); } }); }
    /* de perto nas abas do rosto, de corpo inteiro nas outras, na altura de cada pessoa */
    enquadrar() { const h = this.jogo.jogador.modelo.userData.olhos || 1.62; this.vista = this.aba === "rosto" || this.aba === "cabelo" ? [h, .4] : [h * .55, h * 1.22]; }
    erro(e) { console.warn(e); this.jogo.aviso("Não deu para mudar. Confira a internet."); }
    async mudar(m) { const p = this.jogo.aparencia.mudar(m); this.desenhar(); try { await p; } catch (e) { this.erro(e); } }
    /* arrastando a barra: uma conta de cada vez, sempre com o último valor */
    async arrastar(m) { this.quer = { ...this.quer, ...m }; if (this.indo) return; this.indo = true; try { while (this.quer) { const q = this.quer; this.quer = null; await this.jogo.aparencia.mudar(q); await new Promise(r => setTimeout(r, 0)); } } catch (e) { this.erro(e); } this.indo = false; }
    desenhar() {
        const J = this.jogo, A = J.aparencia, e = A.eu, cx = this.cx, foco = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.f : null; if (!cx || !cx.isConnected) return; const rolo = document.querySelector("#j-painel section"), onde = rolo ? rolo.scrollTop : 0; cx.textContent = this.abas.textContent = ""; this.enquadrar();
        const el = (t, c, x, pai = cx) => { const o = document.createElement(t); if (c) o.className = c; if (x) o.textContent = x; pai.append(o); return o; }, bt = (x, f, c, pai, on) => { const b = el("button", c, x, pai); b.type = "button"; b.dataset.f = this.aba + pai.dataset.n + x; if (on !== undefined) b.setAttribute("aria-pressed", !!on); aoTocar(b, f); return b; }, grupo = (t, c = "amostras") => { if (t) el("h3", "", t); const d = el("div", c); d.dataset.n = t; return d; };
        const fichas = (k, t, o) => { const d = grupo(t); for (const [n, x] of o) bt(x, () => this.mudar({ [k]: n }), "ficha", d, e[k] === n); }, cor = (d, k, i, c, v, nome) => { const b = bt("", () => this.mudar({ [k]: v }), "amostra", d, e[k] === v); b.style.backgroundColor = c; b.setAttribute("aria-label", nome); b.dataset.f = k + i; };
        const cores = (k, t, l) => { const d = grupo(t); l.forEach((c, i) => cor(d, k, i, c, c, t + ", cor " + (i + 1))); }, fotos = (k, t, l, tipo, nada) => { const d = grupo(t, "fotos"); if (nada) bt(nada, () => this.mudar({ [k]: null }), "foto", d, !e[k]); for (const [n, x] of l) { const b = bt("", () => this.mudar({ [k]: n }), "foto", d, e[k] === n), i = el("img", "", "", b); i.alt = x; i.src = miniatura(tipo + n); i.onload = () => { if (J.tela) J.tela.sujo = true; }; b.dataset.f = k + n; b.title = x; } };
        const barra = (nome, a, z, v, muda) => { const d = el("div", "barra"), l = el("label", "", nome, d), n = el("b", "", "", d), r = document.createElement("input"), poe = x => { x = Math.max(a, Math.min(z, x)); r.value = x; n.textContent = a < 0 && x > 0 ? "+" + x : x; return x; }; d.dataset.n = nome; const m = bt("−", () => muda(poe(+r.value - (z > 20 ? 2 : 1))), "", d); Object.assign(r, { type: "range", min: a, max: z, step: 1 }); r.setAttribute("aria-label", nome); l.append(n); r.dataset.f = "b" + nome; r.addEventListener("input", () => muda(poe(+r.value))); d.append(r); const p = bt("+", () => muda(poe(+r.value + (z > 20 ? 2 : 1))), "", d); m.setAttribute("aria-label", nome + ": menos"); p.setAttribute("aria-label", nome + ": mais"); poe(v); };
        const medidas = g => { for (const [k, m] of Object.entries(O.MEDIDAS)) if (m.grupo === g) barra(m.nome, m.menos.length ? -10 : 0, 10, e.det[k] || 0, v => { const det = { ...(this.quer && this.quer.det || A.eu.det), [k]: v }; this.arrastar({ det }); }); }, lista = o => Object.entries(o).filter(x => O.serve(x[1], e.sexo)).map(([k, x]) => [k, x[0]]);
        this.abas.dataset.n = "abas"; for (const [n, t] of [["pessoa", "Pessoa"], ["rosto", "Rosto"], ["cabelo", "Cabelo"], ["roupa", "Roupa"]]) bt(t, () => { this.aba = n; this.desenhar(); const s = document.querySelector("#j-painel section"); if (s) s.scrollTop = 0; }, "", this.abas, this.aba === n);
        const sorteio = () => { const p = A.sortear(this.aba === "pessoa" ? undefined : e.sexo); this.desenhar(); p.catch(x => this.erro(x)); };
        if (this.aba === "pessoa") {
            const d = grupo("", "linha"); bt("Homem", () => this.mudar({ sexo: "h" }), "", d, e.sexo === "h"); bt("Mulher", () => this.mudar({ sexo: "m" }), "", d, e.sexo === "m"); const s = grupo("", "linha"); s.dataset.n = "sorte"; bt("Pessoa aleatória", sorteio, "jogar", s);
            const c = grupo("Pele"); Object.values(O.TONS).forEach((x, i) => cor(c, "tom", i, x[1], "t" + (i + 1), "Pele, tom " + (i + 1))); fichas("tracos", "Traços", Object.entries(O.TRACOS).map(([k, x]) => [k, x[0]])); el("h3", "", "Corpo"); for (const [k, [n, a, z]] of Object.entries(O.GERAIS)) barra(n, a, z, e[k], v => this.arrastar({ [k]: v })); medidas("corpo");
        }
        else if (this.aba === "rosto") {
            const d = grupo("Olhos"); d.dataset.n = "corOlhos"; Object.entries(O.OLHOS).forEach(([k, n]) => { const b = bt("", () => this.mudar({ olhos: k }), "amostra olho", d, e.olhos === k), i = el("img", "", "", b); i.alt = n; i.src = miniatura("eyes-" + k); i.onload = () => { if (J.tela) J.tela.sujo = true; }; b.dataset.f = "o" + k; }); fichas("oculos", "Óculos", Object.entries(O.OCULOS));
            const s = grupo("Formato"); for (const [k, n] of Object.entries(SUBS)) bt(n, () => { this.sub = k; this.desenhar(); }, "ficha", s, this.sub === k); medidas(this.sub);
        } else if (this.aba === "cabelo") { fotos("cabelo", "Penteado", lista(O.CABELOS), "hair-", "Careca"); cores("corCabelo", "Cor", O.CORES_CABELO); if (e.sexo === "h") fichas("barba", "Barba", Object.entries(O.BARBAS)); fotos("sobr", "Sobrancelha", O.SOBRANCELHAS.map((k, i) => [k, "Sobrancelha " + (i + 1)]), "eyebrows-"); }
        else { fotos("roupa", "Roupa", lista(O.ROUPAS), "clothes-"); if (O.pintavel(e)) cores("corRoupa", "Cor do tecido", O.CORES_ROUPA); fotos("sapato", "Sapato", Object.entries(O.SAPATOS), "clothes-"); fotos("chapeu", "Na cabeça", lista(O.CHAPEUS), "clothes-", "Nada"); }
        const d = grupo("", "linha pe"); d.dataset.n = "pe"; if (this.aba !== "pessoa") bt("Sortear", sorteio, "", d); if (this.aba === "rosto") bt("Zerar o formato", () => this.mudar({ det: Object.fromEntries(Object.entries(e.det).filter(([k]) => O.MEDIDAS[k].grupo === "corpo")) }), "", d); bt("Pronto", () => document.getElementById("j-painel-fechar").click(), "jogar", d); this.focar(foco, rolo, onde);
    }
    focar(foco, rolo, onde) { /* a lista fica onde estava */ if (rolo) rolo.scrollTop = onde; if (!foco) return; const b = [...document.querySelectorAll("#j-painel [data-f]")].find(b => b.dataset.f === foco); if (b) b.focus({ preventScroll: true }); }
}
