/* =====================================================================
   kit — blocos/cabine/Cabine.js
   A cabine: onde a pessoa arruma o personagem. Bloco fixo, perto do baú; se um jogo ocupar o lugar dela, ela muda de lugar (Jogo.arrumarFixos).
   Celular e PC: a cortina fecha o espelho, o personagem fica de frente e as opções abrem ao lado (painel lateral). Arrastar gira o personagem.
   VR: a cortina abre. O espelho é um vão com outra sala atrás, onde um gêmeo espelhado acompanha a cabeça e as mãos. As opções ficam na tela do VR.
   Quem guarda e veste é o nucleo/Aparencia.js; a foto é o foto.js.
   ===================================================================== */
import { Group, Mesh, PlaneGeometry, CylinderGeometry, SphereGeometry, MeshStandardMaterial, Vector3, Quaternion, MathUtils } from "three";
import { Partida } from "kit/Partida"; import { Modelo, madeira, metal, pano as tecido, Quadro } from "kit/Modelar"; import { Boneco } from "kit/Boneco"; import { aoTocar } from "kit/Jogo"; import { conferir, PELES, OLHOS, CABELOS, ROUPAS, TONS } from "kit/Aparencia"; import { ESTILOS, OCULOS } from "kit/rosto/cabelo"; import { BARBAS } from "kit/rosto/montar"; import { pedirFoto } from "kit/cabine/foto";
const ZE = -.95, CH = .06, v = new Vector3(), w = new Vector3(), q = new Quaternion(), q2 = new Quaternion(), q3 = new Quaternion(), Y = new Vector3(0, 1, 0), MEIA = new Quaternion().setFromAxisAngle(Y, Math.PI), giro = a => Math.atan2(Math.sin(a), Math.cos(a)), css = c => "rgb(" + c.join(",") + ")", igual = (a, b) => String(a) === String(b);
const NOMES = { pele: "Pele", olhos: "Olhos", corCabelo: "Cor", bone: "Boné", jaqueta: "Jaqueta", camiseta: "Camiseta", calca: "Calça", tenis: "Tênis" };

export class Cabine extends Partida {
    static id = "cabine"; static nome = "Cabine"; static icone = "🪞"; static descricao = "Arrume o seu personagem."; static cor = 0x5a3320; static fixo = true; static veste = true; static limite = 1; static area = { x0: -1.25, x1: 1.25, z0: -2.95, z1: 1 };
    static lugar = [0, -.1, Math.PI]; static lugarVR = [0, .2, 0]; static mostraCorpo = true; static telaVR = [-.78, 1.25, -.42];
    static lugares = [[-3.6, -3.2, .5], [3.8, -3.2, .2], ...[5.5, 7.5, 10, 13, 17, 22, 28, 34].flatMap(r => Array.from({ length: 14 }, (_, i) => { const a = Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 7; return [Math.sin(a) * r, Math.cos(a) * r, .5]; }))];
    get chao() { return CH; }
    convite() { return "Arrumar o personagem"; }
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
        const placa = new Quadro(1.1, .15, { fundo: "#2a170c", tinta: "#f0cf94", brilho: .25 }); placa.escrever(["CABINE"]); placa.position.set(0, CH + H + .16, .622); this.raiz.add(placa); const vidro = new Mesh(new PlaneGeometry(1.04, y1 - y0), new MeshStandardMaterial({ color: 0xb8ccd6, roughness: .04, metalness: 0, transparent: true, opacity: .07, depthWrite: false })); vidro.position.set(0, (y0 + y1) / 2, ZE + .01); this.raiz.add(vidro);
        this.E = new Group(); this.E.matrixAutoUpdate = false; this.raiz.add(this.E); this.pisos = [[-1.25, 1.25, ZE, 1, CH]]; this.obstaculos = [[-1.25, -1.13, ZE, .63], [1.13, 1.25, ZE, .63], [-1.25, 1.25, -2.95, ZE + .1]]; this.muros = [[-1.25, -1.13, ZE, .6, 2.4], [1.13, 1.25, ZE, .6, 2.4], [-1.25, 1.25, -2.95, ZE, 2.4]]; this.aba = "rosto"; this.vira = 0; this.vista = [1.68, .36];
    }

    /* ---------------- entrar e sair ---------------- */
    aoComecar() { this.vira = this.viraQuer = 0; this.jogo.aparencia.ligar().catch(() => { }); this.jogo.jogador.aoVestir = () => { if (this.gemeo) this.fazerGemeo(); }; if (this.jogo.emVR) { this.fazerGemeo(); this.jogo.aviso("Olhe no espelho. As opções estão na tela ao lado."); } this.abrir(); }
    aoSair() { const J = this.jogo; if (this.foto) this.foto.cancelar(); J.camera.clearViewOffset(); J.jogador.aoVestir = null; /* volta para a frente da cabine, senão a câmera fica dentro da parede */ if (!J.emVR) J.jogador.ir(this.paraMundo(v.set(0, 0, 1.7), new Vector3()), this.rumo); this.tirarGemeo(); if (J.painelAberto) J.painel(null); if (J.aparencia.mexeu) { J.aparencia.mexeu = false; J.amigos.mandarEu(); } }
    dono() { let x = null; return { baixo: e => { x = e.clientX; }, move: e => { if (x === null) return; this.viraQuer += (e.clientX - x) * .011; x = e.clientX; }, cima: () => { x = null; }, tecla: () => false }; }
    /* a câmera enquadra a cabeça, ou o corpo todo na aba da roupa, na parte da tela que o painel deixa livre */
    olhar(dt) {
        const [y, alt] = this.vista, W = innerWidth, A = innerHeight; if (!dt || (this.tR = (this.tR || 0) - dt) < 0) { this.tR = .3; const s = document.querySelector("#painel section"), r = this.jogo.painelAberto && s && s.getBoundingClientRect(); this.livre = !r ? [W, A] : r.top > A * .25 ? [W, r.top] : [Math.max(W * .3, r.left), A]; }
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
        const e = MathUtils.clamp((cab.y - CH) / 1.66, .8, 1.16); b.scale.setScalar(e); b.position.set(cab.x - Math.sin(b.rotation.y) * .1, CH, cab.z - Math.cos(b.rotation.y) * .1); b.animar(dt, J.jogador.velVR || 0); for (const h of J.maos.lista) if (h.ativa) b.alcancar(h.lado === "left" ? "e" : "d", h.pinca);
        /* cabeça: a mesma direção dos óculos, metade no pescoço */
        b.getWorldQuaternion(q2).invert(); J.camera.getWorldQuaternion(q).multiply(MEIA).multiply(q2); for (const [n, k] of [["Bip01_Neck", .5], ["Bip01_Head", 1]]) { const o = b.osso(n); if (!o) continue; if (k < 1) q3.identity().slerp(q, k); else { q3.identity().slerp(q, .5).invert().premultiply(q); } o.getWorldQuaternion(q2).premultiply(q3); o.parent.getWorldQuaternion(q3).invert(); o.quaternion.copy(q2.premultiply(q3)); o.updateMatrixWorld(true); }
        E.matrix.makeScale(1, 1, -1).setPosition(0, 0, 2 * ZE); E.updateMatrixWorld(true);
    }

    /* ---------------- opções ---------------- */
    abrir() { if (!this.dentro) return; this.jogo.painel({ nome: "Meu personagem", lateral: true, fechar: () => { if (this.dentro && !this.foto) this.sair(); }, faz: c => { const a = document.createElement("div"); a.className = "abas"; this.abas = a; this.cx = document.createElement("div"); c.append(a, this.cx); this.desenhar(); } }); }
    async mudar(m) { const A = this.jogo.aparencia; const p = A.mudar(m); this.desenhar(); try { await p; } catch (e) { console.warn(e); this.jogo.aviso("Não deu para mudar o personagem."); } }
    desenhar() {
        const J = this.jogo, A = J.aparencia, e = A.eu || A.base(), cx = this.cx, foco = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.f : null; if (!cx || !cx.isConnected) return; cx.textContent = this.abas.textContent = ""; this.vista = this.aba === "roupa" ? [.92, 2.02] : [1.68, .4];
        const el = (t, c, x, pai = cx) => { const o = document.createElement(t); if (c) o.className = c; if (x) o.textContent = x; pai.append(o); return o; }, bt = (x, f, c, pai, on) => { const b = el("button", c, x, pai); b.type = "button"; b.dataset.f = this.aba + pai.dataset.n + x; if (on !== undefined) b.setAttribute("aria-pressed", !!on); aoTocar(b, f); return b; }, grupo = (t, c) => { el("h3", "", t); const d = el("div", c); d.dataset.n = t; return d; };
        const cores = (k, l, nada) => { const d = grupo(NOMES[k], "amostras"); if (nada) bt(nada, () => this.mudar({ [k]: null }), "ficha", d, !e[k]); l.forEach((c, i) => { const b = bt("", () => this.mudar({ [k]: c }), "amostra", d, igual(e[k], c)); b.style.backgroundColor = css(c); b.setAttribute("aria-label", NOMES[k] + ", cor " + (i + 1)); b.dataset.f = k + i; }); }, fichas = (k, t, o) => { const d = grupo(t, "amostras"); for (const [n, x] of o) bt(x, () => this.mudar({ [k]: n }), "ficha", d, e[k] === n); };
        this.abas.dataset.n = "abas"; for (const [n, t] of [["rosto", "Rosto"], ["cabelo", "Cabelo"], ["roupa", "Roupa"], ["foto", "Minha foto"]]) bt(t, () => { this.aba = n; this.desenhar(); const s = document.querySelector("#painel section"); if (s) s.scrollTop = 0; }, "", this.abas, this.aba === n);
        if (this.aba === "rosto") { cores("pele", PELES); cores("olhos", OLHOS); fichas("barba", "Barba", Object.entries(BARBAS)); fichas("oculos", "Óculos", Object.entries(OCULOS)); }
        else if (this.aba === "cabelo") { fichas("cabelo", "Penteado", Object.entries(ESTILOS).map(([k, x]) => [k, x.nome])); cores("corCabelo", CABELOS); fichas("grisalho", "Grisalho", TONS.map((x, i) => [x, ["Nada", "Pouco", "Metade", "Quase todo"][i]])); cores("bone", ROUPAS, "Sem boné"); }
        else if (this.aba === "roupa") for (const k of ["jaqueta", "camiseta", "calca", "tenis"]) cores(k, ROUPAS, "Original"); else this.abaFoto(e, el, bt, grupo);
        if (this.aba !== "foto") { const d = el("div", "linha pe"); d.dataset.n = "pe"; bt("Sortear", () => { const p = A.sortear(); this.desenhar(); p.catch(x => console.warn(x)); }, "", d); if (A.eu) bt("Voltar ao original", () => { if (A.eu.rosto && !this.certeza) { this.certeza = true; J.aviso("Isso apaga o rosto da foto. Aperte de novo para confirmar."); setTimeout(() => { this.certeza = false; }, 4000); return; } this.certeza = false; this.mudar(null); }, "", d); }
        if (foco) { const b = [...document.querySelectorAll("#painel [data-f]")].find(b => b.dataset.f === foco); if (b) b.focus({ preventScroll: true }); }
    }
    abaFoto(e, el, bt, grupo) {
        const J = this.jogo, A = J.aparencia, Am = J.amigos, l = grupo("Seu rosto no personagem", "linha"); if (J.emVR) el("p", "nota", "No VR não dá para escolher foto. Faça no celular ou no PC, entre na mesma sala que os óculos e aperte Mandar."); else { bt(e.rosto ? "Fazer com outra foto" : "Fazer com uma foto", () => this.fazerFoto(), "jogar", l); el("p", "nota", "Uma foto de frente, com luz clara e sem óculos. A de lado melhora o perfil. As fotos não saem deste aparelho."); }
        if (e.rosto) { const d = grupo("Amigos na sala veem este rosto?", "linha"); bt("Sim", () => this.mudar({ mostrar: true }), "", d, e.mostrar); bt("Não", () => this.mudar({ mostrar: false }), "", d, !e.mostrar); const t = el("div", "linha"); t.dataset.n = "tira"; bt("Tirar o rosto da foto", () => this.mudar({ rosto: null }), "", t); }
        const d = grupo("Usar em outro aparelho", "linha"); if (Am.lista.length && A.eu) for (const p of Am.lista) bt("Mandar para " + p.nome, () => { Am.mandarEu(p.id, true); J.aviso("Mandado. Agora aceite em " + p.nome + "."); }, "", d); else el("p", "nota", "Entre na mesma sala com os dois aparelhos (Amigos) e volte aqui para mandar.", d);
        if (!J.emVR) { const f = grupo("Guardar em arquivo", "linha"); if (A.eu) bt("Guardar", () => this.baixar(), "", f); const i = el("input"); i.type = "file"; i.accept = ".json,application/json"; i.hidden = true; i.onchange = async () => { const a = i.files[0]; if (!a) return; let o = null; try { o = a.size < 1e6 && conferir(JSON.parse(await a.text())); } catch (x) { } if (!o) return J.aviso("Este arquivo não é de um personagem."); await this.mudar(o); J.aviso("Personagem aberto."); }; bt("Abrir", () => i.click(), "", f); }
    }
    baixar() { const d = new Date(), n = x => String(x).padStart(2, "0"), a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(this.jogo.aparencia.eu)], { type: "application/json" })); a.download = "personagem_v" + n(d.getDate()) + n(d.getMonth() + 1) + n(d.getFullYear() % 100) + n(d.getHours()) + n(d.getMinutes()) + ".json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
    async fazerFoto() { if (this.foto) return; const f = this.foto = pedirFoto(this.jogo); this.jogo.parado = true; let r = null; try { r = await f.fim; } catch (e) { console.warn(e); this.jogo.aviso("Não deu para fazer o rosto com esta foto."); } this.foto = null; this.jogo.parado = false; if (!r || !this.dentro) return; this.vira = this.viraQuer = 0; await this.mudar(r); this.jogo.aviso("Pronto. Ajuste o cabelo na aba Cabelo."); }
}
