/* =====================================================================
   modelagem_3d — AbaIa.js
   A aba IA: Chat, Configurações e Fontes, as mesmas do mod_03 (pasta ia/, só baixada quando a aba abre; se falhar, o resto continua). Serve ao personagem do criador e ao importado: this.fora() diz qual está aberto.
   Aqui fica o que a IA sabe do personagem aberto, o que ela pode fazer nele (roupas/receitas.js no criador, Projeto.js no importado) e os cartões do que ela fez.
   O que ela faz já entra no personagem; "Voltar como estava" desfaz, e o Desfazer do topo também.
   ===================================================================== */
import { CABELOS_NOVOS, BARBAS_NOVAS, MAQUIAGEM, SEM_MAQUIAGEM, PRONTOS } from "modelagem/novo"; import { MOLDES_ROUPA, vestir } from "modelagem/moldes"; import { conferirReceita, guia, lerJson, pessoaDe } from "modelagem/receitas"; import { nomeCor } from "modelagem/cores"; import { alvoDoCorpo, traduzir } from "modelagem/Movimento"; import { aplicar, clipeDe, comum, conferirFora, descreve, ficha, guiaFora, guiaMovimento } from "modelagem/Projeto";
export class AbaIa {
    /* fora() -> o Importado aberto, ou null · abrirBlob(blob, nome) abre um arquivo no lugar dele · arquivo() -> { blob, nome } do personagem aberto */
    constructor(criador, palco, movimento, { fora, abrirBlob, arquivo, aviso }) { Object.assign(this, { criador, palco, movimento, fora, abrirBlob, arquivo, aviso, ia: null, l: new Map(), agora: null, fila: Promise.resolve(), tela: "" }); this.lugar = document.createElement("div"); this.lugar.className = "lugar-ia"; this.lugar.hidden = true; this.painel = document.getElementById("painel"); this.painel.append(this.lugar); document.addEventListener("modelagem:ia-aberta", () => { if (this.espera) { this.espera = false; setTimeout(() => this.salvar(), 300); } }); }
    desenhar() { }
    entrar() { this.liga(true); document.getElementById("ia-ja").setAttribute("aria-pressed", true); this.pronto = this.abrir(); }
    sair() { this.liga(false); this.espera = false; document.getElementById("ia-ja").setAttribute("aria-pressed", false); if (this.ia) this.ia.guardar(); }
    /* celular: com o teclado aberto, a tela encolhe para o que sobrou */
    liga(sim) {
        this.on = sim; document.body.classList.toggle("com-ia", sim); this.lugar.hidden = !sim; const V = window.visualViewport, p = this.painel; if (!V) return;
        if (!this.teclado) this.teclado = () => { const s = this.on && V.scale < 1.05 && innerHeight - V.height > 120; p.style.height = s ? V.height + "px" : ""; p.style.top = s ? V.offsetTop + "px" : ""; p.style.bottom = s ? "auto" : ""; document.body.classList.toggle("teclando", s); };
        for (const e of ["resize", "scroll"]) V[sim ? "addEventListener" : "removeEventListener"](e, this.teclado); this.teclado();
    }
    async carregar() { if (!this.ia) { const m = await import("modelagem/ia/Ia"); this.preparar(m); this.ia = m; } return this.ia; }
    preparar(m) { m.preparar({ contexto: () => this.contexto(), guia: q => this.fora() ? guiaFora(q) : guia() + "\n\n" + guiaMovimento(q) + "\n\nPara tirar uma roupa: {\"fazer\":\"tirar_roupa\",\"lugar\":\"cima\"} (cima, baixo, corpo ou pes).", criou: t => this.criou(t), cartao: (t, e) => this.cartao(t, e), retrato: () => this.retrato(), lerModelo: f => this.lerModelo(f), abrirModelo: (b, n) => this.abrirBlob(b, n) }); }
    async abrir() {
        const l = this.lugar, tela = this.tela; this.tela = ""; if (!this.ia) l.textContent = "Abrindo a IA…"; try { await this.carregar(); if (!this.on) return; if (!l.querySelector("#ia-raiz")) l.textContent = ""; await this.ia.abrir(l, tela); this.cartoes(); if (!this.on) this.ia.guardar(); }
        catch (e) { console.error("IA:", e); this.ia = null; if (this.on) l.textContent = "A IA não abriu: " + (e.message || e) + ". O resto continua funcionando. Confira a internet e recarregue a página."; }
    }
    /* falar com a IA (gesto do microfone) ou, se ele está vivo, com o personagem: aí a conversa não precisa aparecer */
    async falar() { try { const m = await this.carregar(), vivo = this.vida && this.vida.on; if (vivo && !this.on) await m.oculta(); else if (!this.on) { if (!this.fora()) this.antes = this.criador.aba; this.ir(); await this.pronto; } const falta = await m.falar(); if (!falta) return; if (this.vida && this.vida.jogo && this.vida.jogo.on) return this.vida.jogo.semIa(falta); if (!this.on) { if (!this.fora()) this.antes = this.criador.aba; this.ir(falta === "conexao" ? "config" : ""); } this.aviso(falta === "senha" ? "Digite a senha da IA e tente de novo." : "Ligue uma IA em Configurações para conversar.", true); } catch (e) { console.warn("falar:", e); this.aviso("A IA não abriu: " + (e.message || e), true); } }
    /* ---------------- Fontes ---------------- */
    /* guarda o personagem aberto: a ficha e a foto para a IA ler, e o arquivo para abrir de novo */
    async salvar() {
        try { const m = await this.carregar(); if (!m.aberta()) { this.ir(); this.espera = true; this.aviso("Digite a senha da IA. Depois disso eu guardo sozinho."); return false; } this.aviso("Guardando nas Fontes…"); await new Promise(r => setTimeout(r, 60)); const foto = this.retrato(), texto = this.fichaAgora(), { blob, nome } = await this.arquivo(); await m.guardarModelo(nome, "FICHA DO PERSONAGEM 3D " + nome + "\n" + texto, foto, blob); this.aviso("Guardado nas Fontes: " + nome); return true; }
        catch (e) { console.warn("fontes:", e); this.aviso("Não deu para guardar: " + (e.message || e), true); return false; }
    }
    /* frente e costas numa foto só */
    retrato(imp = this.fora()) {
        const p = this.palco; if (p.vr) return ""; const t = imp ? Math.max(.4, imp.t * Math.max(imp.alto, imp.alto * imp.largo) / 1.75) : 1, L = 420, c = document.createElement("canvas"), g = c.getContext("2d"); c.width = L * 2; c.height = L; g.fillStyle = "#2a3038"; g.fillRect(0, 0, L * 2, L); for (const [i, giro] of [[0, -.3], [1, Math.PI - .3]]) { p.foto(false, t, L, giro, q => g.drawImage(q, i * L, 0)); } return c.toDataURL("image/jpeg", .85);
    }
    /* um arquivo 3D posto nas Fontes sem estar aberto: monta num canto só para tirar a ficha e a foto */
    async lerModelo(f) {
        const m = await import("modelagem/Importado"), n = await m.abrirImportado([{ nome: f.name, dados: await f.arrayBuffer() }]), L = this.palco.lugar, vis = L.children.map(o => [o, o.visible]); try { for (const [o] of vis) o.visible = false; L.add(n.raiz); let foto = ""; try { foto = this.retrato(n); } catch (e) { console.warn("foto:", e); } return { nome: f.name, ficha: "FICHA DO PERSONAGEM 3D " + f.name + "\n" + ficha(n), foto }; } finally { for (const [o, v] of vis) o.visible = v; n.soltar(); }
    }
    ir(tela = "") { this.tela = tela; const n = this.fora(); if (n) { n.ir("ia"); n.ctx.redesenhar(); } else this.criador.ir("ia"); }
    /* o botão do topo: abre a IA de qualquer lugar e, de novo, volta para onde estava */
    trocar() { const n = this.fora(); if (!this.on) { if (!n) this.antes = this.criador.aba; return this.ir(); } if (n) { n.ir(n.antesIa || "partes"); n.ctx.redesenhar(); } else this.criador.ir(this.antes && this.antes !== "ia" ? this.antes : "corpo"); }
    /* o que a IA fica sabendo. Nada que identifique a pessoa */
    contexto() { const n = this.fora(), d = this.dupla ? this.dupla.diz + "\n" : ""; return d + (n ? "Está aberto um personagem IMPORTADO (não é o do criador). Esta é a ficha dele agora:\n" + ficha(n) + "\nAbas dele: Partes (esconder e pintar), Modelar (spray, puxar, encher, afinar, mesclar, recortar, agrupar), Tamanho (altura e largura), Girar, Roupas, Esqueleto (criar, ajustar os pontos, ver os ossos), Pose (arrastar o corpo com o dedo e fazer um movimento próprio), Movimento, Arquivo e IA. No topo: Desfazer, Importar, Novo, Exportar (baixa o GLB ou guarda nas Fontes) e IA." : this.fichaAgora()); }
    fichaAgora() {
        const n = this.fora(); if (n) return ficha(n); const o = this.criador.o, nome = (l, k) => l[k] && (Array.isArray(l[k]) ? l[k][0] : l[k]), maq = Object.values(MAQUIAGEM).flatMap(g => Object.entries(g)).filter(([k]) => o.maq[k] !== SEM_MAQUIAGEM[k]).map(([k, [t, op]]) => t + ": " + op[o.maq[k]]), R = Object.values(o.roupas);
        return ["Personagem agora: " + (o.sexo === "h" ? "homem" : "mulher") + ", cabelo " + nome(CABELOS_NOVOS, o.cabelo) + " cor " + nomeCor(o.cor.cabelo) + (o.sexo === "h" ? ", barba: " + nome(BARBAS_NOVAS, o.barba) : "") + ", corpo cor " + nomeCor(o.cor.corpo) + (maq.length ? ", " + maq.join(", ") : "") + ". Veste: " + (R.map(r => MOLDES_ROUPA[r.base][0] + " " + nomeCor(r.cor)).join(", ") || "nada por cima") + ".",
            "Abas: Corpo (medidas e cor), Rosto, Cabelo (corte, comprimento, volume), Maquiagem, Efeitos (prontos: " + Object.values(PRONTOS).map(p => p[0]).join(", ") + "), Roupas (" + Object.values(MOLDES_ROUPA).map(x => x[0]).join(", ") + "), Ferramentas, Pose (arrastar o corpo com o dedo, guardar poses e fazer um movimento próprio), Movimento e IA.",
            "Aba Ferramentas: Spray, Apagar tinta, Puxar, Encher, Afinar, Mesclar, Recortar, Tesoura e Ver cor (toca no personagem e mostra o número da cor). O botão Agrupar tudo faz corpo, cabelo e roupas virarem uma peça só: as ferramentas mexem em tudo junto, e o arquivo sai com uma malha só. Desfazer volta.",
            "Cada cor tem um número de referência; a pessoa pode digitar o número ou o código em qualquer escolha de cor.", "Aba Movimento: toca e traz movimentos do cavaleiro de exemplo ou de outro GLB. Agora tem: " + this.movimento.todos().map(c => traduzir(c.name)).join(", ") + ".", "Exportar salva o GLB nos Downloads. Importar abre um personagem de fora para mudar partes, cores e tamanho."].join("\n");
    }
    /* ---------------- o que ela cria ---------------- */
    de(t) { const n = this.fora(); let c = this.l.get(t); if (!c || !c.feita && c.imp !== n) { c = { t, imp: n, lugar: c && c.lugar }; try { const o = lerJson(t); c.r = n ? conferirFora(o) : this.doCriador(o); } catch (e) { c.erro = e.message; } this.l.set(t, c); } return c; }
    doCriador(o) { if (o && o.fazer === "esqueleto") throw new Error("O personagem do criador já tem esqueleto."); if (o && ["ajustar", "girar"].includes(o.fazer)) throw new Error("Este ajuste é para personagem importado."); return comum(o) || conferirReceita(o); }
    criou(t) { const v = this.l.get(t); if (v && v.imp !== this.fora()) this.l.delete(t); const c = this.de(t); if (c.r) this.faz(c, () => this.usar(c)); }
    faz(c, f) { c.ocupado = true; this.cartoes(); this.fila = this.fila.then(async () => { await new Promise(r => setTimeout(r, 30)); try { await f(); c.erro = ""; } catch (e) { console.warn("criação:", e); c.erro = e.message || "Não deu para montar."; } c.ocupado = false; this.cartoes(); }); return this.fila; }
    async usar(c) {
        const n = this.fora(), r = c.r; if (n !== c.imp) throw new Error("Este pedido era para outro personagem."); c.feita = true; const h = c.hist = n ? n.hist : this.criador.hist; this.agora = null; c.marca = await h.junta(() => n ? aplicar(n, r) : this.noCriador(r)); this.agora = c; if (n && !this.on) n.ctx.redesenhar();
        try { c.foto = n ? this.palco.foto(false, Math.max(.4, n.altura / 1.75)) : this.palco.foto(r.fazer === "personagem"); } catch (e) { console.warn("foto:", e); }
    }
    async noCriador(r) {
        const C = this.criador, M = this.movimento; if (r.fazer === "tirar_roupa") { if (!C.o.roupas[r.lugar]) throw new Error("Não tem roupa nesse lugar."); const R = { ...C.o.roupas }; delete R[r.lugar]; return C.mudar({ roupas: R }, false); }
        if (r.fazer === "movimento") { await C.vestindo; const c = M.base.find(c => c.name === r.qual); if (c) return M.tocar(c); return M.incluir(clipeDe(alvoDoCorpo(M.corpo, M.parado), r)); }
        if (r.fazer === "tirar_movimento") { const c = M.todos().find(c => c.name === r.qual || traduzir(c.name) === r.qual); if (!c || M.base.includes(c)) throw new Error("Este movimento não dá para tirar."); return M.tirar(c); }
        return C.mudar(r.fazer === "roupa" ? { roupas: vestir(C.o.roupas, r) } : (({ ligado, veste, pano, ...v }) => v)(pessoaDe(r, C.o)), false);
    }
    async voltar(c) { this.agora = null; await c.hist.desfazer(); if (c.imp && c.imp === this.fora() && !this.on) c.imp.ctx.redesenhar(); }
    ver(c) { const k = { roupa: "roupas", tirar_roupa: "roupas", movimento: "movimento", tirar_movimento: "movimento", esqueleto: "esqueleto", ajustar: "partes", girar: "girar" }[c.r.fazer]; if (c.imp) { c.imp.ir(k); c.imp.ctx.redesenhar(); } else this.criador.ir(k || "corpo"); }
    cartao(t, lugar) { this.de(t).lugar = lugar; this.desenhaCartao(this.de(t)); }
    cartoes() { for (const t of [...this.l.keys()]) this.desenhaCartao(this.de(t)); }
    desenhaCartao(c) {
        const L = c.lugar; if (!L || !L.isConnected) return; L.textContent = ""; const el = (t, k, x, pai) => { const e = document.createElement(t); if (k) e.className = k; if (x) e.textContent = x; pai.append(e); return e; }, r = c.r; if (!r) { el("p", "ia-c-nota", c.erro, L); return; }
        if (c.foto) { const f = el("img", "", "", L); f.src = c.foto; f.alt = r.nome; } const q = el("div", "ia-c-texto", "", L); if (!c.foto) q.style.gridColumn = "1/-1"; el("b", "", r.nome, q); el("span", "", descreve(r), q);
        if (c.erro) { el("p", "ia-c-nota", c.erro, L); return; } if (c.ocupado) { el("p", "ia-c-nota", "Montando…", L); return; }
        const g = el("div", "ia-c-botoes", "", L), bt = (x, f, k) => { const b = el("button", k || "", x, g); b.type = "button"; b.onclick = f; }; if (c.imp !== this.fora()) { el("p", "ia-c-nota", "Feito em outro personagem.", g); return; } if (this.agora === c) { bt("Ver de perto", () => this.ver(c), "ok"); if (c.marca && c.hist.ultimo === c.marca) bt("Voltar como estava", () => c.hist.ultimo === c.marca ? this.faz(c, () => this.voltar(c)) : (this.aviso("Você já mudou outra coisa. Use o Desfazer do topo."), this.cartoes())); } else if (c.marca && c.hist.l.includes(c.marca)) el("p", "ia-c-nota", "✓ Feito.", g); else bt(r.fazer === "roupa" ? "Vestir" : /^tirar/.test(r.fazer) ? "Tirar" : "Usar", () => this.faz(c, () => this.usar(c)), "ok");
    }
}
