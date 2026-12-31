/* =====================================================================
   modelagem_3d — Npcs.js
   O lado direito da tela principal: criação de NPCs em geral (pedido do dono, 31/12/2026, 16:18). A pessoa faz quantos quiser (até 20). O que está escolhido aparece no lobby e vai com ela para o jogo; os outros ficam no baú.
   Cada NPC tem um cérebro (Cerebro.js): inteligência artificial, que conversa livre, ou pré-programado, com falas prontas (Programa.js).
     n.abrir() lê a lista · n.painel() a janela · await n.escolher(id) · await n.novo(sexo) · await n.guardar() o que está nas ferramentas · n.agora = o escolhido · n.lerDoJogo(M)
   Onde fica: a lista (nome, visual, foto) é a mesma do jogo, "modelagem_jogo_npcs" (jogos/nucleo/Elenco.js). O que só existe aqui (roupas, IA, onde está a pintura) fica em "modelagem_3d_npcs" { atual, x: { id: { ia, prog, o, banco } } }. O visual do escolhido continua em "modelagem_3d".
   ===================================================================== */
import { conferir } from "modelagem/Criador"; import { edicao } from "modelagem/Edicao"; import { padraoNovo } from "modelagem/novo"; import { Cerebro } from "modelagem/Cerebro"; import { aoTocar } from "modelagem/Opcoes";
const LISTA = "modelagem_jogo_npcs", MAIS = "modelagem_3d_npcs", OLHA = "modelagem_3d", MAXIMO = 20, ID = /^npc_[a-z0-9]{6}$/, gid = i => document.getElementById(i), ler = (k, p) => { try { return JSON.parse(localStorage.getItem(k)) ?? p; } catch (e) { return p; } }, por = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }, limpo = t => String(t || "").replace(/[<>\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().slice(0, 20), sorteio = () => "npc_" + (Math.random().toString(36).slice(2) + "000000").slice(0, 6), igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const visual = o => { const { roupas, fios, grupo, ...v } = o; return { ...v, ligado: true, veste: {}, pano: {} }; };
export class Npcs {
    constructor({ ia, jogo, vida, palco, criador, ferramentas, movimento, aviso, dupla }) { Object.assign(this, { jogo, vida, palco, criador, ferramentas, movimento, aviso, dupla }); this.apagando = null; this.d = { atual: "", x: {} }; this.cerebro = new Cerebro({ npcs: this, vida, ia, aviso }); }
    get M() { return this.jogo().mundo; }
    get lista() { const l = this.M ? this.M.elenco.lista : ler(LISTA, []); return Array.isArray(l) ? l.filter(n => n && ID.test(n.id)) : []; }
    get agora() { return this.de(this.d.atual); }
    de(id) { const n = this.lista.find(n => n.id === id); return n ? { ...n, ...this.mais(id) } : null; }
    mais(id) { return this.d.x[id] || { ia: false, o: null, banco: OLHA + "_" + id }; }
    /* o NPC com as roupas e tudo o que só existe aqui */
    inteiro(id) { const n = this.lista.find(n => n.id === id), x = this.mais(id); return n && conferir({ ...padraoNovo("h"), ...x.o, ...n.novo, roupas: x.o ? x.o.roupas : {}, fios: x.o ? x.o.fios : null, grupo: !!(x.o && x.o.grupo) }); }

    /* ---------------- abrir ---------------- */
    abrir() {
        const d = ler(MAIS, null); if (d && d.x && typeof d.x === "object") this.d = { atual: d.atual, x: d.x }; if (!this.agora) { /* o companheiro de antes vira o primeiro NPC, com nome, jeito e IA */ const l = this.lista, id = sorteio(), v = this.vida.todos(), nome = limpo(v["*"] && v["*"].nome) || "Parceiro"; if (v["*"]) this.vida.porCfg(id, v["*"]); this.d.atual = id; this.d.x[id] = { ia: true, o: this.criador.o, banco: OLHA }; l.unshift({ id, nome, novo: visual(this.criador.o), foto: "" }); por(LISTA, l.slice(0, MAXIMO)); this.anota(); } this.rotulo();
    }
    anota() { return por(MAIS, this.d); }
    rotulo() { const n = this.agora, e = gid("npc-nome"); if (e) e.textContent = n ? n.nome : ""; }
    /* escreve um NPC na lista do jogo, com o mundo aberto ou não */
    async escreve(id, m) {
        const M = this.M; if (!M) { const l = this.lista, i = l.findIndex(n => n.id === id); if (i < 0) l.push({ id, nome: "NPC", novo: {}, foto: "", ...m }); else l[i] = { ...l[i], ...m }; if (!por(LISTA, l)) this.aviso("Sem espaço no aparelho para guardar mais.", true); return; }
        const E = M.elenco, { visual: confere } = await import("abpvr/Elenco"), novo = m.novo && confere(m.novo), n = E.de(id); if (!n) E.entra({ id, nome: "NPC", foto: "", ...m, novo }); else { Object.assign(n, m, novo ? { novo } : {}); if (novo) for (const b of M.blocos) if (b.classe.id === id) b.trajar().catch(e => console.warn("npc:", e)); } E.guardar(); E.avisarBau(id);
    }
    /* o que está nas ferramentas vai para a lista, com foto nova */
    async guardar(foto = true) {
        const id = this.d.atual, o = this.criador.o; if (this.dupla.quem !== "ia" || !id) return; this.d.x[id] = { ...this.mais(id), o }; this.anota(); const n = this.lista.find(n => n.id === id), m = { novo: visual(o) }; if (foto && !this.dupla.de()) try { const f = this.palco.foto(true, 1, 160); if (f) m.foto = f; } catch (e) { console.warn("foto:", e); } if (!n || !igual(n.novo, m.novo) || m.foto) await this.escreve(id, m); this.rotulo();
    }
    /* o ateliê do jogo mexe na mesma lista: o que mudou lá vale aqui */
    async lerDoJogo() { const id = this.d.atual, n = this.lista.find(n => n.id === id); if (!n) { await this.guardar(false); return; } this.rotulo(); if (this.dupla.quem !== "ia") return; const o = this.inteiro(id); if (igual(visual(o), visual(conferir(this.criador.o)))) return; this.criador.o = o; this.criador.salvar(); this.d.x[id] = { ...this.mais(id), o }; this.anota(); await this.criador.refazer(); }

    async vestir(M, b) { const x = this.d.x[b.classe.id]; if (!x || !x.o || !Object.keys(x.o.roupas || {}).length || Object.keys(b.veste || {}).length) return; b.porRoupa({ veste: await this.dupla.roupasNoJogo(M, x.o), pano: {} }); }

    /* ---------------- trocar, criar, apagar ---------------- */
    async escolher(id, o = null) {
        if (id === this.d.atual && !o) return this.dupla.trocar("ia"); const D = this.dupla, C = this.criador, P = this.palco; await D.trocar("ia"); if (D.de()) D.mostra(null); C.ir("corpo"); while (C.indo) await new Promise(r => setTimeout(r, 30)); await C.vestindo; clearTimeout(edicao.tempo); await edicao.gravar(); await this.guardar(); const v = o || this.inteiro(id); if (!v) throw new Error("este NPC não está mais na lista.");
        this.d.x[id] = { ...this.mais(id), o: v }; this.d.atual = id; this.anota(); this.movimento.tocar(); D.ia.agora = null; P.parado = true;
        try { const b = edicao.db; edicao.db = null; if (b) b.then(b => b.close()).catch(() => { }); edicao.esvaziar(); edicao.clips = []; edicao.nome = this.mais(id).banco; await edicao.abrir(); Object.assign(C, { o: v, antes: null, qual: null, tipo: null, quer: null }); C.hist.limpar(); this.ferramentas.volta = []; this.movimento.fonte = null; C.salvar(); await C.refazer(); this.movimento.tocar(); } finally { P.parado = false; } C.hist.mudou(); this.rotulo();
    }
    async novo(sexo, ia) { if (this.lista.length >= MAXIMO) return this.aviso("Já há " + MAXIMO + " NPCs. Apague um para criar outro.", true); const id = sorteio(), o = conferir(padraoNovo(sexo)); let nome = "NPC", i = 2; while (this.lista.some(n => n.nome === nome)) nome = "NPC " + i++; this.d.x[id] = { ia, o, banco: OLHA + "_" + id }; await this.escreve(id, { nome, novo: visual(o), foto: "" }); await this.escolher(id, o); return id; }
    async apagar(id) {
        if (this.lista.length < 2) return this.aviso("Este é o único NPC. Crie outro antes de apagar.", true); const banco = this.mais(id).banco; if (id === this.d.atual) await this.escolher(this.lista.find(n => n.id !== id).id); if (this.M) this.M.elenco.apagar(id); else por(LISTA, this.lista.filter(n => n.id !== id)); delete this.d.x[id]; this.anota(); setTimeout(() => { try { indexedDB.deleteDatabase(banco); } catch (e) { /* fica sobrando, sem mal */ } }, 800);
    }
    renomear(id, nome) { nome = limpo(nome); if (nome) return this.escreve(id, { nome }).then(() => this.rotulo()); }
    porCerebro(id, ia, prog) { this.d.x[id] = { ...this.mais(id), o: this.mais(id).o || this.inteiro(id), ia, prog }; this.anota(); if (this.jogo().on) this.jogo().mudou(); }

    /* ---------------- a janela ---------------- */
    async painel() { await this.dupla.indo; await this.guardar(); this.apagando = null; this.desenhar(); gid("npcs-painel").hidden = false; }
    fechar() { gid("npcs-painel").hidden = true; }
    async faz(f, fecha = true) { if (this.ocupado) return; this.ocupado = true; const s = gid("npcs-painel").firstElementChild; s.inert = true; s.classList.add("espera"); try { await f(); /* na tela principal quem aparece é o personagem da pessoa */ if (this.dupla.on) await this.dupla.trocar("eu"); if (fecha) this.fechar(); else this.desenhar(); } catch (e) { console.error("npcs:", e); this.aviso("Não deu: " + (e.message || e), true); this.desenhar(); } s.inert = false; s.classList.remove("espera"); this.ocupado = false; }
    desenhar() {
        const cx = gid("npcs-lista"), el = (t, c, x, pai = cx) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; pai.append(e); return e; }, bt = (x, f, pai, c = "", on) => { const b = el("button", c, x, pai); b.type = "button"; if (on !== undefined) b.setAttribute("aria-pressed", on); aoTocar(b, f); return b; }; cx.textContent = "";
        const g = el("div", "npc-novos"); bt("Novo homem", () => this.faz(() => this.novo("h", false).then(id => id && this.dupla.editar("ia"))), g, "forte"); bt("Nova mulher", () => this.faz(() => this.novo("m", false).then(id => id && this.dupla.editar("ia"))), g, "forte");
        const l = this.lista, a = this.d.atual; for (const n of [...l.filter(n => n.id === a), ...l.filter(n => n.id !== a).reverse()]) {
            const x = this.mais(n.id), eu = n.id === a, c = el("div", "npc-carta" + (eu ? " eu" : "")), f = el("span", "npc-foto", "", c); if (n.foto) { const i = el("img", "", "", f); i.src = n.foto; i.alt = ""; } const t = el("div", "npc-texto", "", c); el("b", "", n.nome, t); el("small", "", (eu ? "Vai com você no jogo" : "Fica no baú do jogo") + " · " + (x.ia ? "Inteligência artificial" : "Pré-programado"), t); const h = el("div", "npc-botoes", "", c);
            bt("Editar", () => this.faz(async () => { await this.escolher(n.id); await this.dupla.editar("ia"); }), h); if (!eu) bt("Levar comigo", () => this.faz(async () => { await this.escolher(n.id); this.aviso(n.nome + " vai com você no jogo."); }), h); bt("Nome e cérebro", () => this.cerebro.abrir(n.id), h);
            const q = bt(this.apagando === n.id ? "Apagar mesmo?" : "Apagar", () => { if (this.apagando !== n.id) { this.apagando = n.id; return this.desenhar(); } this.apagando = null; this.faz(() => this.apagar(n.id), false); }, h); if (this.apagando === n.id) q.classList.add("perigo");
        }
    }
}
