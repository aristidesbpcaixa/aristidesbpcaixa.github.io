/* =====================================================================
   abpvr — nucleo/Tela.js
   A tela do jogo no VR: a mesma do celular (placar, avisos, botões, listas), desenhada num quadro 3D. Não há botões soltos no cenário.
   Ela usa o HTML de verdade: ao entrar no VR, #placar, #aviso, #lado e #painel vão para dentro de #tela-vr; ao sair, voltam. O que um bloco põe
   na tela do celular aparece aqui sozinho. 1 pixel do HTML = 1 milímetro.
   Lugar: durante um jogo, fica ao lado, no ponto Classe.telaVR = [x, y, z] (medidas do bloco), sempre de frente para a pessoa; fora de jogo, aparece quando
   há algo para fazer perto. Botão B ou Y, ou a pinça com a palma esquerda para o rosto, chama o menu: ele abre a 1 metro (LONGE), na frente da pessoa, e fica PARADO ali.
   É presa ao CENÁRIO: se a pessoa anda, salta ou gira, a tela fica onde estava (presaAqui). O gesto com ela perto e à vista fecha; longe ou às costas, traz de volta para a frente.
   Mover: pinça na alça dourada, na moldura ou na barra de cima, de perto ou com o raio; esticar ou recolher o braço afasta ou aproxima. O botão − encolhe.
   Apontar e apertar (pinça ou gatilho), ou tocar com o dedo.
   ===================================================================== */
import { Group, Mesh, PlaneGeometry, BoxGeometry, CylinderGeometry, MeshBasicMaterial, MeshStandardMaterial, CanvasTexture, SRGBColorSpace, Vector3, Quaternion, LinearFilter } from "three";
const gid = i => document.getElementById("j-" + i), LONGE = 1, ALCA = .12, L = 560, AMAX = 840, E = 2, v = new Vector3(), w = new Vector3(), q = new Quaternion(), GUARDA = "modelagem_jogo_tela", PARTES = ["placar", "aviso", "painel", "lado"], LETRAS = [["1234567890", "qwertyuiop", "asdfghjkl", "zxcvbnm,.?"], ["1234567890", "@#$%&*()+=", "-_/\\:;\"'!~", "{}[]<>|,.?"], ["1234567890", "áàâãéêíóôõ", "úüçñº", "zxcvbnm,.?"]];

export class Tela {
    constructor(jogo) { this.jogo = jogo; this.sujo = true; this.t = 0; this.chamada = false; this.dono = null; this.dedo = new Map(); this.presaAqui = false; try { this.lugares = JSON.parse(localStorage.getItem(GUARDA)) || {}; } catch (e) { this.lugares = {}; } }
    montar() {
        const c = this.c = document.createElement("canvas"); c.width = L * E; c.height = AMAX * E; this.g = c.getContext("2d"); const t = this.tx = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.generateMipmaps = false; t.minFilter = LinearFilter; t.anisotropy = 4;
        const r = this.raiz = new Group(), fer = new MeshStandardMaterial({ color: 0x23282e, metalness: .85, roughness: .38 }); this.folha = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); this.folha.position.z = .009; this.moldura = new Mesh(new BoxGeometry(1, 1, .014), fer); this.haste = new Mesh(new CylinderGeometry(.011, .011, 1, 14), fer); this.pe = new Mesh(new CylinderGeometry(.13, .15, .018, 32), fer); for (const m of [this.moldura, this.haste, this.pe]) { m.castShadow = true; m.receiveShadow = true; } this.alca = new Mesh(new CylinderGeometry(.0085, .0085, ALCA * 2, 16).rotateZ(Math.PI / 2), new MeshBasicMaterial({ color: 0xc9962e, toneMapped: false })); r.add(this.folha, this.moldura, this.alca); r.visible = this.haste.visible = this.pe.visible = false; this.jogo.cena.add(r, this.haste, this.pe);
        const el = this.el = gid("tela-vr"); this.corpo = gid("tv-corpo"); this.casas = PARTES.map(i => { const e = gid(i); return { e, pai: e.parentNode, antes: e.nextSibling }; });
        new MutationObserver(() => { this.sujo = true; }).observe(el, { subtree: true, childList: true, attributes: true, characterData: true }); el.addEventListener("input", () => { this.sujo = true; });
        const cl = (i, f) => { gid(i).onclick = f; }; cl("tv-menu", () => this.jogo.painelAberto ? this.jogo.painel(null) : this.jogo.menu()); cl("tv-sair", () => this.jogo.voltar()); cl("tv-encolher", () => { el.classList.toggle("mini"); });
        this.teclado = gid("tv-teclado"); this.pagina = 0; this.maiusc = false; this.lista = document.createElement("div"); this.lista.id = "j-tv-lista"; this.lista.className = "por-cima"; this.lista.hidden = true; el.append(this.lista);
    }
    /* o teclado: letras, sinais ou acentos; ABC = maiúsculas (a chave de IA e a senha precisam) */
    teclas() {
        const te = this.teclado, linha = () => { const d = document.createElement("div"); te.append(d); return d; }, G = x => this.maiusc ? x.toUpperCase() : x; te.textContent = ""; for (const l of LETRAS[this.pagina]) { const d = linha(); for (const x of l) this.tecla(d, G(x), () => this.digitar(G(x))); }
        const d = linha(), i = this.escreve; this.tecla(d, this.maiusc ? "abc" : "ABC", () => { this.maiusc = !this.maiusc; this.teclas(); }); this.tecla(d, ["@#1", "áé", "abc"][this.pagina], () => { this.pagina = (this.pagina + 1) % 3; this.teclas(); }); this.tecla(d, "Espaço", () => this.digitar(" ")); this.tecla(d, "⌫", () => this.digitar(null)); this.tecla(d, "Colar", async () => { try { const t = await navigator.clipboard.readText(); if (this.escreve === i) this.digitar(i.tagName === "TEXTAREA" ? t : t.trim()); } catch (e) { this.jogo.aviso("O navegador não deixou colar aqui dentro. Saia do VR e cole na página."); } });
        this.tecla(d, "Pronto", () => { const f = i && i.form, n = f && [...f.elements].find(e => /^(text|password|email|search)$/.test(e.type) && !e.value && e.getClientRects().length); if (n) return this.teclar(n); this.teclar(null); if (f) f.requestSubmit(); });
    }
    tecla(pai, t, f) { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.onclick = f; pai.append(b); }
    teclar(i) { if (this.escreve) this.escreve.classList.remove("escreve"); this.escreve = i; if (i) { i.classList.add("escreve"); this.pagina = 0; this.maiusc = false; this.teclas(); setTimeout(() => { if (this.escreve === i) i.scrollIntoView({ block: "center" }); }, 0); } this.teclado.hidden = !i; this.el.classList.toggle("escrevendo", !!i); }
    /* lista de escolha (<select>), por cima da tela */
    escolha(s) { const l = this.lista, fim = () => { l.hidden = true; l.textContent = ""; }; l.textContent = ""; [...s.options].forEach((o, i) => { this.tecla(l, o.textContent, () => { fim(); if (s.selectedIndex === i) return; s.selectedIndex = i; for (const n of ["input", "change"]) s.dispatchEvent(new Event(n, { bubbles: true })); }); l.lastChild.setAttribute("aria-pressed", i === s.selectedIndex); }); this.tecla(l, "Cancelar", fim); l.hidden = false; l.scrollTop = 0; }
    digitar(x) { const i = this.escreve; if (!i || !i.isConnected) return this.teclar(null); i.value = x === null ? i.value.slice(0, -1) : (i.value + x).slice(0, i.maxLength > 0 ? i.maxLength : 20000); i.dispatchEvent(new Event("input", { bubbles: true })); }
    /* entrou ou saiu do VR */
    ligar(sim) { if (sim) for (const c of this.casas) this.corpo.append(c.e); else { for (const c of this.casas.slice().reverse()) c.pai.insertBefore(c.e, c.antes && c.antes.parentNode === c.pai ? c.antes : null); this.teclar(null); this.lista.hidden = true; } this.el.hidden = !sim; this.chamada = false; this.dono = null; this.presaAqui = false; this.el.classList.remove("mini"); if (!sim) this.raiz.visible = this.haste.visible = this.pe.visible = false; this.sujo = true; }
    get visivel() { return this.raiz.visible; }
    /* perto (até 2,5 m) e na frente da pessoa? */
    aVista() { const c = this.jogo.camera; c.getWorldPosition(v); w.copy(this.raiz.position).sub(v); if (w.length() > 2.5) return false; const r = this.jogo.jogador.rumo; return -w.x * Math.sin(r) - w.z * Math.cos(r) > 0; }
    alternar() { if (this.visivel && (this.chamada || this.jogo.painelAberto) && this.aVista()) { this.chamada = false; this.jogo.painel(null); } else { this.chamada = true; this.dono = null; this.el.classList.remove("mini"); this.jogo.menu(); } this.jogo.som.clique(); }

    /* ---------------- lugar ---------------- */
    encarar() { this.jogo.camera.getWorldPosition(v); this.raiz.lookAt(v); }
    /* na frente da pessoa, um pouco para a esquerda e abaixo dos olhos */
    porPerto(d = LONGE, lado = .5) { this.presaAqui = false; const J = this.jogo; J.camera.getWorldPosition(v); const r = J.jogador.rumo + lado; this.raiz.position.set(v.x - Math.sin(r) * d, Math.max(.85, v.y - .32), v.z - Math.cos(r) * d); this.encarar(); this.foi = J.jogador.pos.clone(); }
    /* chamada pela pessoa: a 1 metro, bem na frente, e parada */
    naFrente() { const J = this.jogo; J.camera.getWorldPosition(v); const r = J.jogador.rumo; this.raiz.position.set(v.x - Math.sin(r) * LONGE, Math.max(.8, v.y - .15), v.z - Math.cos(r) * LONGE); this.encarar(); this.prender(); }
    prender() { this.presaAqui = true; }
    noJogo(b) { this.presaAqui = false; const C = b.classe, l = C.lugarVR || C.lugar || [0, 0], g = this.lugares[C.id], p = Array.isArray(g) && g.length === 3 && g.every(Number.isFinite) ? g : b.telaVR || C.telaVR || [l[0] - .74, 1.2 + (b.chao || 0), l[1] - .72]; const o = this.oposto(b); b.paraMundo(this.raiz.position.set(p[0] * o, p[1], p[2] * o), this.raiz.position); this.encarar(); }
    /* quem se senta do outro lado da mesa vê a tela no mesmo lugar, só que espelhado */
    oposto(b) { return b.assento && Math.abs(b.assento()[2] || 0) > 2 ? -1 : 1; }
    animar(dt) {
        const J = this.jogo; if (!J.emVR) return; const P = J.partida, dono = this.chamada ? "chamada" : (P && !P.classe.semTela ? P : null) || (J.painelAberto ? "painel" : (P ? J.agora.n > 0 : J.agora.length) ? J.agora.de || "perto" : null); this.t += dt;
        if (dono !== this.dono && !this.arrasta) { const antes = this.dono; this.dono = dono; if (P && dono === P) { this.noJogo(P); this.espera = .25; } else if (dono === "chamada") this.naFrente(); else if (dono && !(antes && dono === "painel")) this.porPerto(); this.sujo = true; }
        /* logo depois de entrar no jogo a pessoa é levada para o lugar dela: vira a tela de novo para ela */
        if (this.espera > 0 && (this.espera -= dt) <= 0 && P) this.encarar(); if (this.chamada && !J.painelAberto) { this.chamada = false; }
        if (dono && dono !== P && !this.presaAqui && !this.arrasta && this.foi && J.jogador.pos.distanceTo(this.foi) > 1.5) this.porPerto();
        const segue = dono && dono === P && P.telaAgora ? P.telaAgora(this.raiz.position) : null; this.presa = !!segue; this.raiz.scale.setScalar(segue || 1); if (segue) this.encarar(); this.alca.visible = !segue; this.alca.position.y = this.alcaY; this.alca.material.color.setHex(this.arrasta || J.maos.lista.some(h => h.alca) ? 0xffdf8a : 0xc9962e);
        const vis = !!dono; this.raiz.visible = vis; this.haste.visible = this.pe.visible = vis && !segue && !this.presaAqui && this.raiz.position.y > .4; if (!vis) return; const tit = gid("tv-titulo"), nome = P ? P.classe.nome : "Menu do jogo"; if (tit.textContent !== nome) tit.textContent = nome; gid("tv-sair").hidden = !P && !J.mao; if (this.escreve && !this.escreve.isConnected) this.teclar(null);
        const vivo = document.querySelector("#j-tela-vr input[type=range]"); if (vivo && this.t > .5) this.sujo = true; if (this.sujo && this.t > .09) { this.sujo = false; this.t = 0; this.pintar(); }
        const p = this.raiz.position, chao = J.piso(p), h = p.y - this.alt / 2000 - chao; if (h > .05 && !segue && !this.presaAqui) { this.haste.position.set(p.x, chao + h / 2, p.z); this.haste.scale.y = h; this.pe.position.set(p.x, chao + .009, p.z); } else this.haste.visible = this.pe.visible = false;
    }

    /* ---------------- desenhar o HTML ---------------- */
    pintar() {
        const g = this.g, R = this.el.getBoundingClientRect(), A = Math.min(AMAX, Math.ceil(R.height)); this.ox = R.left; this.oy = R.top; g.setTransform(E, 0, 0, E, 0, 0); g.clearRect(0, 0, L, AMAX); g.save(); this.no(this.el); g.restore(); this.tx.needsUpdate = true;
        if (A !== this.alt) { this.alt = A; this.tx.repeat.set(1, A / AMAX); this.tx.offset.set(0, 1 - A / AMAX); this.folha.scale.set(L / 1000, A / 1000, 1); this.moldura.scale.set(L / 1000 + .012, A / 1000 + .012, 1); }
    }
    no(e) {
        const s = getComputedStyle(e); if (s.display === "none" || s.visibility === "hidden") return; const r = e.getBoundingClientRect(); if (!r.width && !r.height) return; const g = this.g, x = r.left - this.ox, y = r.top - this.oy, a = +s.opacity; if (a < .02 || y > AMAX || y + r.height < 0 && s.overflowY !== "visible") return; g.save(); g.globalAlpha *= a;
        const raio = Math.min(parseFloat(s.borderTopLeftRadius) * (s.borderTopLeftRadius.endsWith("%") ? r.width / 100 : 1) || 0, r.width / 2, r.height / 2), forma = m => { g.beginPath(); g.roundRect(x + m, y + m, Math.max(0, r.width - m * 2), Math.max(0, r.height - m * 2), Math.max(0, raio - m)); };
        if (s.backgroundColor !== "rgba(0, 0, 0, 0)") { g.fillStyle = s.backgroundColor; forma(0); g.fill(); } if (e === this.sobre) { g.fillStyle = "#ffffff26"; forma(0); g.fill(); } const b = parseFloat(s.borderTopWidth); if (b > 0 && s.borderTopStyle !== "none") { g.strokeStyle = s.borderTopColor; g.lineWidth = b; forma(b / 2); g.stroke(); } if (e.classList.contains("escreve")) { g.strokeStyle = "#f0bc5a"; g.lineWidth = 3; forma(2); g.stroke(); }
        if (e.tagName === "IMG") { if (e.complete && e.naturalWidth) { forma(0); g.clip(); g.drawImage(e, x, y, r.width, r.height); } }
        else if (e.tagName === "svg") { /* ícone de traço, 24 x 24 */ g.translate(x, y); g.scale(r.width / 24, r.height / 24); g.strokeStyle = s.color; g.lineWidth = 2; g.lineCap = g.lineJoin = "round"; for (const p of e.querySelectorAll("path")) g.stroke(new Path2D(p.getAttribute("d"))); }
        else if (e.tagName === "CANVAS") g.drawImage(e, x, y, r.width, r.height);
        else if (e.tagName === "INPUT") { if (e.type === "range") { const k = (e.value - e.min) / (e.max - e.min || 1), m = y + r.height / 2; g.fillStyle = "#ffffff40"; g.beginPath(); g.roundRect(x, m - 4, r.width, 8, 4); g.fill(); g.fillStyle = "#f0bc5a"; g.beginPath(); g.roundRect(x, m - 4, r.width * k, 8, 4); g.fill(); g.beginPath(); g.arc(x + 10 + (r.width - 20) * k, m, 11, 0, 7); g.fill(); } else if (e.type === "checkbox") { g.fillStyle = e.checked ? "#1d4ed8" : "#fff"; g.strokeStyle = "#6b7280"; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x, y, r.width, r.height, 3); g.fill(); g.stroke(); if (e.checked) { g.strokeStyle = "#fff"; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x + r.width * .2, y + r.height * .5); g.lineTo(x + r.width * .42, y + r.height * .74); g.lineTo(x + r.width * .8, y + r.height * .26); g.stroke(); } } else if (e.type !== "file") { g.beginPath(); g.rect(x, y, r.width, r.height); g.clip(); g.font = s.font; g.textBaseline = "middle"; g.fillStyle = s.color; if (!e.value) g.globalAlpha *= .6; const t = !e.value ? e.placeholder : e.type === "password" ? "•".repeat(e.value.length) : e.value, sobra = r.width - 20 - g.measureText(t).width; g.fillText(t, x + (e.value && sobra < 0 ? sobra + 8 : 12), y + r.height / 2); } }
        else if (e.tagName === "SELECT") { g.font = s.font; g.textBaseline = "middle"; g.fillStyle = s.color; g.beginPath(); g.rect(x, y, r.width, r.height); g.clip(); const o = e.selectedOptions[0]; g.fillText(o ? o.textContent : "", x + 8, y + r.height / 2, r.width - 32); g.fillText("▾", x + r.width - 20, y + r.height / 2); }
        else if (e.tagName === "TEXTAREA") this.texto(e, s, x, y, r);
        else { if (/auto|scroll|hidden/.test(s.overflowY)) { g.beginPath(); g.rect(x, y, r.width, r.height); g.clip(); } for (const f of e.childNodes) if (f.nodeType === 1) this.no(f); else if (f.nodeType === 3 && f.data.trim()) this.letras(f, s); if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(s.overflowY)) { const h = r.height * e.clientHeight / e.scrollHeight; g.fillStyle = "#ffffff66"; g.beginPath(); g.roundRect(x + r.width - 7, y + r.height * e.scrollTop / e.scrollHeight, 5, h, 3); g.fill(); } }
        g.restore();
    }
    /* campo de várias linhas: quebra aqui mesmo; mostra o fim, que é onde se escreve */
    texto(e, s, x, y, r) {
        const g = this.g, L1 = parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.4, px = parseFloat(s.paddingLeft) + 2, W = r.width - px * 2, l = []; g.font = s.font; g.textBaseline = "middle"; g.fillStyle = s.color; if (!e.value) g.globalAlpha *= .65; const cabem = Math.max(1, Math.floor((r.height - 6) / L1)), t = e.value || e.placeholder;
        for (const par of t.slice(-6000).split("\n")) { let a = ""; for (const p of par.split(/(?<=\s)/)) { if (a && g.measureText(a + p).width > W) { l.push(a); a = p; } else a += p; while (g.measureText(a).width > W && a.length > 1) { let n = a.length - 1; while (n > 1 && g.measureText(a.slice(0, n)).width > W) n--; l.push(a.slice(0, n)); a = a.slice(n); } } l.push(a); }
        g.beginPath(); g.rect(x, y, r.width, r.height); g.clip(); const v = e === this.escreve ? l.slice(-cabem) : l.slice(0, cabem), y0 = cabem === 1 ? y + r.height / 2 : y + 5 + L1 / 2; v.forEach((a, i) => g.fillText(a, x + px, y0 + i * L1));
    }
    /* cada palavra no lugar em que o navegador a pôs */
    letras(n, s) { const g = this.g, o = document.createRange(), re = /\S+/g; g.font = s.font; g.fillStyle = s.color; g.textBaseline = "middle"; g.textAlign = "left"; let m; while ((m = re.exec(n.data))) { o.setStart(n, m.index); o.setEnd(n, m.index + m[0].length); const r = o.getBoundingClientRect(); if (r.width) g.fillText(s.textTransform === "uppercase" ? m[0].toUpperCase() : m[0], r.left - this.ox, r.top - this.oy + r.height / 2 + 1, r.width + 2); } }

    /* ---------------- apontar, apertar, rolar e arrastar ---------------- */
    ponto(p) { return { x: p.x * 1000 + L / 2, y: this.alt / 2 - p.y * 1000 }; }
    get alcaY() { return -(this.alt || 0) / 2000 - .038; }
    /* o ponto (medidas da tela) está na alça ou na moldura? f = folga */
    pega(x, y, f) { const X = L / 2000, A = this.alt / 2000; return Math.abs(x) < ALCA + f && Math.abs(y - this.alcaY) < .018 + f || Math.abs(x) < X + .03 + f && Math.abs(y) < A + .03 + f && (Math.abs(x) > X || Math.abs(y) > A); }
    /* os dedos estão na alça ou na moldura, quase fechando a pinça */
    maoNaAlca(h) { if (!this.visivel || !this.alt || this.presa || this.arrasta || !(h.fonte && h.fonte.hand) || h.aperto > .6) return false; const o = this.raiz.worldToLocal(v.copy(h.pinca)); if (Math.abs(o.z) > .06 || !this.pega(o.x, o.y, .015)) return false; h.alca = "mao"; return true; }
    raio(h) { if (!this.visivel || !this.alt) return null; const o = this.raiz.worldToLocal(v.copy(h.origem)), d = w.copy(h.aponta).applyQuaternion(q.copy(this.raiz.quaternion).invert()); if (d.z > -.04 || o.z < .02) return null; const t = -o.z / d.z, p = this.ponto({ x: o.x + d.x * t, y: o.y + d.y * t }); if (t > 6) return null; if (!this.presa && !this.arrasta && this.pega(o.x + d.x * t, o.y + d.y * t, .008)) { h.alca = "raio"; return h.dRaio = t * this.raiz.scale.x; } if (p.x < 0 || p.x > L || p.y < 0 || p.y > this.alt) return null; h.telaP = p; this.passar(p); return h.dRaio = t * this.raiz.scale.x; }
    /* o dedo atravessou o vidro? */
    tocar(h) { if (!this.visivel || !this.alt) return; const o = this.raiz.worldToLocal(v.copy(h.ponta)), p = this.ponto(o), dentro = p.x > 0 && p.x < L && p.y > 0 && p.y < this.alt && o.z > -.07 && o.z < .1, antes = this.dedo.get(h); if (!dentro) { this.dedo.delete(h); return; } h.pertoTela = true; this.passar(p); if (antes > .012 && o.z <= .012) { h.vibrar(.5, 30); this.clicar(this.em(p)); } this.dedo.set(h, o.z); }
    em(p) {
        const X = p.x + this.ox, Y = p.y + this.oy, dentro = e => { const r = e.getBoundingClientRect(); return X >= r.left && X <= r.right && Y >= r.top && Y <= r.bottom; }, vivo = e => e.getClientRects().length && dentro(e); let raiz = this.el, a = null; for (const e of raiz.querySelectorAll(".por-cima")) if (vivo(e)) raiz = e;
        /* aparece mesmo, ou está escondido pela rolagem da caixa em que mora? */
        const cortado = e => { for (let c = e.parentElement; c && c !== this.el; c = c.parentElement) if (!dentro(c) && getComputedStyle(c).overflowY !== "visible") return true; return false; };
        for (const e of [raiz, ...raiz.querySelectorAll("button,input,textarea,select,label,a,summary,#j-tv-topo")]) if ((e !== raiz) && vivo(e) && !cortado(e)) a = e; return a;
    }
    passar(p) { const e = this.em(p), s = e && e.id !== "j-tv-topo" ? e : null; this.passou = this.jogo.t; if (s !== this.sobre) { this.sobre = s; this.sujo = true; } }
    clicar(e, p) { if (!e || e.disabled) return; this.jogo.som.clique(); if (e.tagName === "SELECT") return this.escolha(e); if (e.tagName === "TEXTAREA" || e.tagName === "INPUT" && !/^(range|checkbox)$/.test(e.type)) { if (e.type === "file" || e.readOnly) return; return this.teclar(e); } if (e.tagName === "A" || e.tagName === "LABEL" && e.querySelector("input[type=file]")) return this.jogo.aviso("Isto abre fora do jogo: saia do VR para usar."); if (e.type !== "range" && e.id !== "j-tv-topo") e.click(); }
    /* a caixa com rolagem mais de cima naquele ponto */
    rolavel(p) { const X = p.x + this.ox, Y = p.y + this.oy; let a = null; for (const e of this.el.querySelectorAll("*")) { if (e.scrollHeight < e.clientHeight + 5 || !e.clientHeight || e.tagName === "TEXTAREA") continue; const r = e.getBoundingClientRect(); if (X < r.left || X > r.right || Y < r.top || Y > r.bottom || !/auto|scroll/.test(getComputedStyle(e).overflowY)) continue; a = e; } return a; }
    /* leva a tela com a mão */
    levar(h) {
        const mao = h.alca === "mao", olho = () => this.jogo.camera.getWorldPosition(w), t0 = mao ? 0 : h.dRaio, r0 = Math.max(.12, h.origem.distanceTo(olho())), dq = this.raiz.position.clone().sub(mao ? h.pinca : v.copy(h.origem).addScaledVector(h.aponta, t0)); this.arrasta = true; h.vibrar(.4, 25);
        return { mexer: () => { const P = this.raiz.position, c = olho(); if (mao) P.copy(h.pinca).add(dq); else { const k = Math.max(.4, Math.min(2.2, h.origem.distanceTo(c) / r0)); P.copy(h.origem).addScaledVector(h.aponta, Math.max(.2, Math.min(4, t0 * k * k))).add(dq); } const l = P.distanceTo(c); if (l < .35) P.sub(c).multiplyScalar(.35 / Math.max(l, .01)).add(c); P.y = Math.max(.5, Math.min(2.8, P.y)); this.encarar(); }, soltar: () => this.guardarLugar(), perdeu: () => this.guardarLugar() };
    }
    pegar(h) {
        if (h.alca) return this.levar(h); const p0 = { ...h.telaP }, e = this.em(p0), rola = this.rolavel(p0); h.vibrar(.4, 25);
        if (e && e.id === "j-tv-topo" && !this.presa) return this.levar(h);
        const range = e && e.type === "range", por = p => { const r = e.getBoundingClientRect(), k = Math.max(0, Math.min(1, (p.x + this.ox - r.left - 10) / (r.width - 20))); e.value = +e.min + k * (e.max - e.min); e.dispatchEvent(new Event("input", { bubbles: true })); this.sujo = true; }; if (range) por(p0); let y = p0.y, rolou = false;
        return { mexer: () => { if (this.raio(h) === null) return; const p = h.telaP; if (range) return por(p); if (rola && !rolou && Math.abs(p.y - p0.y) > 16) rolou = true; if (rolou && rola) { rola.scrollTop += y - p.y; this.sujo = true; } y = p.y; }, soltar: () => { if (!range && !rolou) this.clicar(e); }, perdeu() { } };
    }
    guardarLugar() { this.arrasta = false; this.foi = this.jogo.jogador.pos.clone(); const P = this.jogo.partida; if (!P || this.dono !== P) return this.prender(); this.lugares[P.classe.id] = P.paraLocal(this.raiz.position, v).multiply(w.set(this.oposto(P), 1, this.oposto(P))).toArray().map(x => +x.toFixed(3)); try { localStorage.setItem(GUARDA, JSON.stringify(this.lugares)); } catch (e) { } }
    fimDoQuadro() { if (this.sobre && this.passou !== this.jogo.t) { this.sobre = null; this.sujo = true; } }
}
