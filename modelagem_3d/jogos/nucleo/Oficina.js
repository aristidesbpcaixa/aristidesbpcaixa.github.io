/* =====================================================================
   abpvr — nucleo/Oficina.js
   As armas e roupas que a pessoa criou com a IA. Cada uma nasce de uma receita conferida (pecas/receitas.js), entra na mesma prateleira das outras (ARMAS, ROUPAS) e vira um bloco do baú, sem ninguém saber a diferença.
     preparar() · somar(receita) -> { id, r } · usar(id) · apagar(id) · achar(receita) · previa(receita) -> foto · painel()
     contar(ids, pessoa) e receber(o)   para os amigos: antes do visual, da arma ou do bloco vai a receita do que foi criado; o que chega é conferido de novo e vale só enquanto a página está aberta
   Guardado em localStorage.abpvr_criacoes: [{ id, r }]. Receita com defeito fica de fora, e o jogo segue.
   ===================================================================== */
import { Scene, PerspectiveCamera, DirectionalLight, HemisphereLight, Color } from "three"; import { ARMAS } from "abpvr/armas"; import { ROUPAS, malhaDe } from "abpvr/roupas"; import { blocoDeArma } from "abpvr/BlocoArma"; import { blocoDeRoupa } from "abpvr/BlocoRoupa"; import { ler } from "abpvr/pessoa/malha"; import { conferirReceita } from "abpvr/receitas"; import { fazerArma } from "abpvr/fazerArma"; import { cortarMolde, pintarTecido } from "abpvr/tecido"; import { aoTocar, cubinho } from "abpvr/Jogo"; import { revelar } from "abpvr/Elenco";
const GUARDA = "modelagem_jogo_criacoes", ID = /^c_[a-z0-9]{6}$/, MAX = 24, novoId = () => "c_" + (Math.random().toString(36).slice(2) + "000000").slice(0, 6);
const MOLDES = { camiseta: ["cima", ["cima"]], calca: ["baixo", ["baixo"]], short: ["baixo", ["baixo"]], vestido: ["corpo", ["cima"]], tenis: ["pes", ["pes"]], saia: ["baixo", [], "vestido"], blusa: ["cima", ["cima"], ""], legging: ["baixo", ["baixo"], ""], maio: ["corpo", ["cima", "baixo"], ""], biquini_cima: ["cima", ["cima"], ""], biquini_baixo: ["baixo", ["baixo"], ""] };   /* [lugar, o que cobre, de que roupa pronta sai; "" = do próprio corpo] */
/* no baú e na foto, peça de mulher aparece no molde de mulher */
const DELA = ["saia", "vestido", "maio", "biquini_cima"], vitrine = r => DELA.includes(r.base) || r.base === "biquini_baixo" && !/sunga/i.test(r.nome) ? "m" : "h";

/* receita -> o mesmo objeto de armas/<id>.js ou roupas/<id>.js */
function criar(id, r) {
    if (r.fazer === "arma") { const m = ARMAS[r.tipo] || Object.values(ARMAS).find(a => !a.receita); if (!m) throw new Error("Falta a arma que serve de molde."); return fazerArma(id, r, m); }
    const [lugar, cobre, de = r.base] = MOLDES[r.base]; let tex = null, peito = 0; return { id, nome: r.nome, lugar, cobre, cor: "#ffffff", receita: r, vitrine: vitrine(r), ...r.base === "tenis" ? { sola: .0135 } : {}, mapa: () => tex || (tex = pintarTecido(r, peito || .35)), async malha(sexo) { const [M, C] = await Promise.all([de ? ler("roupas/" + de + "_" + sexo) : null, ler("estatua/corpo_" + sexo)]), s = cortarMolde(M && Object.values(M.malhas)[0], C, r); if (!peito) peito = s.peito; return s; } };
}
export class Oficina {
    constructor(jogo) { this.jogo = jogo; this.lista = []; this.vindas = new Map(); this.ja = new Map(); let l = []; try { l = JSON.parse(localStorage.getItem(GUARDA)); } catch (e) { } for (const o of Array.isArray(l) ? l.slice(0, MAX) : []) try { if (ID.test(o.id) && !this.de(o.id)) this.entra(o.id, conferirReceita(o.r)); } catch (e) { console.warn("criação:", e); } }
    /* roupa precisa da malha pronta antes de o baú abrir. Sem internet ela fica de fora só desta vez */
    async preparar() { for (const o of this.lista.slice()) if (o.r.fazer === "roupa") try { await malhaDe(o.id, vitrine(o.r)); } catch (e) { console.error("roupa criada " + o.r.nome + ":", e); this.sai(o.id); this.fora.push(o); } }
    fora = [];
    de(id) { return this.lista.find(o => o.id === id); }
    achar(r) { const k = JSON.stringify(r); return this.lista.find(o => JSON.stringify(o.r) === k); }
    guardar() { if (this.jogo.teste) return; try { localStorage.setItem(GUARDA, JSON.stringify([...this.lista, ...this.fora])); } catch (e) { this.jogo.aviso("Sem espaço no aparelho: esta criação vale só até fechar a página."); } }
    bloco(id, r) { const arma = r.fazer === "arma", B = arma ? blocoDeArma(ARMAS[id]) : blocoDeRoupa(ROUPAS[id]); return class extends B { static criado = id; static descricao = (arma ? "Arma" : "Roupa") + " que você criou com a IA. Ponha onde quiser; quem passar pode " + (arma ? "pegar." : "vestir."); }; }
    entra(id, r) { (r.fazer === "arma" ? ARMAS : ROUPAS)[id] = criar(id, r); const o = { id, r }; this.lista.push(o); this.jogo.catalogo.push(this.bloco(id, r)); return o; }
    sai(id) { this.lista = this.lista.filter(o => o.id !== id); delete ARMAS[id]; delete ROUPAS[id]; const c = this.jogo.catalogo, i = c.findIndex(C => C.criado === id); if (i >= 0) c.splice(i, 1); }
    /* mesmo nome e tipo = versão nova da mesma coisa: a velha dá lugar */
    async somar(r) {
        const J = this.jogo, velha = this.lista.find(o => o.r.fazer === r.fazer && o.r.nome.toLowerCase() === r.nome.toLowerCase()); if (!velha && this.lista.length >= MAX) { J.aviso("Já há " + MAX + " criações. Apague uma em Menu, Minhas criações."); return null; } const id = novoId();
        /* testa antes de trocar: uma receita ruim não apaga a que funciona */
        if (r.fazer === "roupa") { ROUPAS[id] = criar(id, r); try { await malhaDe(id, vitrine(r)); } catch (e) { delete ROUPAS[id]; throw e; } } else criar(id, r).montar();
        const usava = velha && (J.arsenal.tem.includes(velha.id) || J.vestiario.usa(velha.id)); if (velha) await this.apagar(velha.id, true); const o = this.entra(id, r); this.guardar(); if (J.bau) J.bau.encher(); if (usava) await this.usar(id); return o;
    }
    async usar(id) { const J = this.jogo, o = this.de(id); if (!o) return false; if (o.r.fazer === "arma") { J.arsenal.pegar(id); return true; } return J.vestiario.vestir(id); }
    async apagar(id, calado) {
        const J = this.jogo, o = this.de(id); if (!o) return; const C = J.catalogo.find(c => c.criado === id); for (const b of J.blocos.filter(b => b.classe === C)) { J.amigos.tirou(b); J.recolher(b, true); } if (o.r.fazer === "arma") J.arsenal.esquecer(id); else { if (J.vestiario.usa(id)) await J.vestiario.tirar(id); for (const c of J.vestiario.chao.filter(c => c.id === id)) J.vestiario.sumir(c); }
        if (C) delete J.guardados[C.id]; this.sai(id); this.guardar(); J.salvar(); if (!calado && J.bau) J.bau.encher();
    }
    /* foto antes de guardar */
    async previa(r) {
        const J = this.jogo, id = novoId(), L = r.fazer === "arma" ? ARMAS : ROUPAS; L[id] = criar(id, r); try { if (r.fazer === "roupa") await malhaDe(id, vitrine(r)); const pano = r.fazer === "roupa", m = cubinho(this.bloco(id, r)), s = new Scene(), c = new PerspectiveCamera(30, 1, .01, 5), l = new DirectionalLight(0xfff0d8, pano ? 1.3 : 2.6); s.background = new Color(0x39434f); s.environment = J.cena.environment; s.environmentIntensity = pano ? .45 : .7; l.position.set(.5, 1, .8); s.add(m, l, new HemisphereLight(0xffffff, 0x60584a, pano ? .75 : 1.3)); m.rotation.y = r.fazer === "arma" ? -.25 : 0; c.position.set(0, .06, r.fazer === "arma" ? .51 : .56); c.lookAt(0, 0, 0); return revelar(J.renderizador, s, c, 256); } finally { delete L[id]; }
    }

    /* ---------------- amigos ---------------- */
    /* manda as receitas que aquela pessoa (ou todas) ainda não tem, cada uma num recado: um mapa cheio não caberia num só */
    contar(ids, para) { const A = this.jogo.amigos; if (!A || !A.rede) return; for (const p of para ? [para] : A.pessoas.keys()) { if (!this.ja.has(p)) this.ja.set(p, new Set()); const j = this.ja.get(p); for (const id of ids) { const x = id && (Object.hasOwn(ARMAS, id) && ARMAS[id] || Object.hasOwn(ROUPAS, id) && ROUPAS[id]); if (!x || !x.receita || j.has(id)) continue; j.add(id); A.enviar({ t: "receita", o: { id, r: x.receita } }, p); } } }
    receber(o) { try { if (!o || !ID.test(o.id) || Object.hasOwn(ARMAS, o.id) || Object.hasOwn(ROUPAS, o.id) || this.vindas.size > 80) return; const r = conferirReceita(o.r); if (r.fazer === "personagem") return; (r.fazer === "arma" ? ARMAS : ROUPAS)[o.id] = criar(o.id, r); this.vindas.set((r.fazer === "arma" ? "arma_" : "roupa_") + o.id, null); } catch (e) { console.warn("criação do amigo:", e); } }
    deFora(classe) { if (!this.vindas.has(classe)) return null; let C = this.vindas.get(classe); if (!C) { const roupa = classe.startsWith("roupa_"), id = classe.slice(roupa ? 6 : 5), B = this.bloco(id, (roupa ? ROUPAS : ARMAS)[id].receita); C = roupa ? class extends B { async montar() { await malhaDe(id, ROUPAS[id].vitrine); return super.montar(); } } : B; this.vindas.set(classe, C); } return C; }

    /* ---------------- lista, no Menu ---------------- */
    painel() {
        const J = this.jogo; let apaga = null; J.painel({ nome: "Minhas criações", faz: c => { const cx = document.createElement("div"); c.append(cx); const faz = () => { cx.textContent = ""; if (!this.lista.length) { const p = document.createElement("p"); p.className = "nota"; p.textContent = "Nada ainda. Abra a IA e peça, por exemplo: cria uma espingarda dourada, ou uma camisa listrada."; cx.append(p); }
            for (const o of this.lista.slice().reverse()) { const C = J.catalogo.find(x => x.criado === o.id), d = document.createElement("div"), f = document.createElement("img"), q = document.createElement("div"), b = document.createElement("b"), g = document.createElement("div"); d.className = "npc-item"; f.alt = ""; f.src = J.retrato(C); b.textContent = o.r.nome; g.className = "amostras"; q.append(b, g); d.append(f, q); cx.append(d); const bt = (t, fn, k = "") => { const e = document.createElement("button"); e.type = "button"; e.className = "ficha " + k; e.textContent = t; aoTocar(e, fn); g.append(e); }; bt(o.r.fazer === "arma" ? "Pegar" : "Vestir", async () => { J.painel(null); if (await this.usar(o.id)) J.aviso(o.r.nome + " com você."); }); bt("Pôr no mapa", () => { J.painel(null); J.levar(C); }); bt(apaga === o.id ? "Apagar mesmo?" : "Apagar", async () => { if (apaga !== o.id) { apaga = o.id; return faz(); } apaga = null; await this.apagar(o.id); faz(); }, "perigo"); } }; faz(); } });
    }
}
