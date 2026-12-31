/* =====================================================================
   modelagem_3d — Dupla.js
   A tela principal: dois personagens lado a lado, o da pessoa ("eu", à esquerda) e o NPC escolhido ("ia", à direita; a lista deles é do Npcs.js), com um botão de editar do lado de cada um (pedido do dono, 31/12/2026, 11:05). Aqui os menus e a barra do topo ficam recolhidos.
   Tocou num botão: ele vem para a frente, o outro sai, e as ferramentas de sempre voltam, valendo só para ele. "Voltar", na barra do topo, traz os dois de novo.
     const d = new Dupla({...}); await d.abrir() · d.mostrar() · d.editar("eu" | "ia") · await d.trocar(quem) = só troca quem está nas ferramentas · d.quem
     d.vestirEu(mundo) / d.lerEu(mundo): o personagem da pessoa entra no jogo, e o que ela mudou nele lá dentro volta para cá
   Só existe um conjunto de ferramentas (criador, edicao, histórico). Trocar de personagem troca o que está dentro delas; o outro fica num segundo Corpo, só para aparecer.
   Cada um guarda o seu: o da IA nos lugares de antes ("modelagem_3d"), o da pessoa em "modelagem_3d_eu".
   ===================================================================== */
import { AnimationMixer } from "three"; import { Corpo } from "modelagem/Corpo"; import { conferir } from "modelagem/Criador"; import { Edicao, edicao } from "modelagem/Edicao"; import { CORTE, MOLDES_ROUPA, conferirRoupa, conferirRoupas } from "modelagem/moldes"; import { padraoNovo } from "modelagem/novo"; import { aoTocar } from "modelagem/Opcoes"; import { trazerDoAbpvr } from "modelagem/Guardado"; import { Musica } from "modelagem/Musica"; import { Npcs } from "modelagem/Npcs"; import { Vr } from "modelagem/Vr";
const gid = i => document.getElementById(i), AMIGOS = "modelagem_jogo_amigos", LADO = { eu: -1, ia: 1 }, GUARDA = { eu: "modelagem_3d_eu", ia: "modelagem_3d" }, DE_FORA = { eu: "seu personagem", ia: "NPC escolhido" }, ler = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
export class Dupla {
    /* molde, parado = os do esqueleto; de() = o importado aberto; mostra(n) = abre um importado, ou null para o do criador; fecha() = fecha as janelas */
    constructor(o) {
        Object.assign(this, o); this.quem = "ia"; this.on = false; this.indo = null; const m = this.molde.clone(true); this.corpo2 = new Corpo(m, this.molde, this.parado.tracks, this.ed2 = new Edicao(false, GUARDA.eu)); this.palco.par.g.add(m); this.mixer = new AnimationMixer(m); this.fora = { hist: [], volta: [], antes: null, qual: null, tipo: null, de: null, o: null };
        this.npcs = new Npcs({ ...o, dupla: this }); aoTocar(gid("editar-eu"), () => this.editar("eu")); aoTocar(gid("editar-ia"), () => this.npcs.painel().catch(e => console.error("npcs:", e))); aoTocar(gid("npcs-fechar"), () => this.npcs.fechar()); aoTocar(gid("voltar"), () => this.mostrar()); aoTocar(gid("salvar"), () => this.salvar()); /* o topo do lobby. O que tem data-falta ainda é só para ver */ this.musica = new Musica(gid("topo-som")); const n = gid("meu-nome"); n.oninput = () => this.porNome(n.value); n.onkeydown = e => { if (e.key === "Enter") n.blur(); }; aoTocar(gid("topo-amigos"), () => this.amigos()); aoTocar(gid("topo-tela"), () => gid("cheia").click()); aoTocar(gid("topo-vr"), () => this.oculos()); for (const b of document.querySelectorAll("[data-falta]")) aoTocar(b, () => this.aviso(b.dataset.falta + ": em breve."));
    }
    async abrir() { trazerDoAbpvr(); this.npcs.abrir(); this.vida.npcs = this.npcs; this.lerNome(); let o = conferir(ler(GUARDA.eu) || {}); if (!ler(GUARDA.eu) || !o) { const e = ler("modelagem_jogo_eu"); o = e && e.novo && e.novo.ligado && conferir(e.novo) || conferir(padraoNovo("h")); try { localStorage.setItem(GUARDA.eu, JSON.stringify(o)); } catch (e) { /* vale até fechar */ } } this.fora.o = o; await this.ed2.abrir(); await this.outro(); }
    async outro() { await this.corpo2.por(this.fora.o); this.corpo2.levantar(); this.mixer.stopAllAction(); const a = this.mixer.clipAction(this.parado); a.reset().play(); a.time = 1.1; }
    animar(dt) { this.musica.quer(!this.jogo().on && !this.palco.vr && !this.palco.ra); if (this.palco.par.g.visible) this.mixer.update(dt); }

    /* ---------------- o topo ---------------- */
    /* o nome da pessoa é um só: o que os amigos veem e o que a IA chama */
    get nome() { const M = this.jogo().mundo; return (M ? M.amigos.nome : (ler(AMIGOS) || {}).nome) || ""; }
    lerNome() { const n = gid("meu-nome"); if (document.activeElement !== n) n.value = this.nome; }
    porNome(t) { t = t.replace(/[<>\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().slice(0, 20); const M = this.jogo().mundo; if (M) { M.amigos.nome = t; return M.amigos.guardar(); } try { localStorage.setItem(AMIGOS, JSON.stringify({ ...ler(AMIGOS), nome: t })); } catch (e) { /* vale até fechar */ } }
    /* o mesmo que o botão Amigos de dentro do jogo: a sala fica no mundo, então entra nele com a tela aberta */
    async amigos() { const J = this.jogo(); if (J.on || J.indo) return; await J.comecar(); if (!J.on) return; const M = J.mundo; J.roteiro = []; gid("j-fala").hidden = true; if (M.naEntrada && !gid("j-entrada").hidden || !M.controles.toque) { M.naEntrada = false; gid("j-entrada").hidden = true; gid("mundo").classList.remove("entrada"); if (!M.controles.toque) M.controles.usar("pc"); M.tam(); } M.amigos.painel(); }
    /* os óculos têm de ser pedidos no toque; o mundo abre depois, já dentro deles */
    async oculos() { const J = this.jogo(); if (J.on || J.indo || this.entrando) return; this.entrando = true; try { if (!await Vr.tem()) return this.aviso("Aqui não tem VR. Abra esta página no navegador do Meta Quest.", true); await this.vr.entrar(); this.doVr = true; await J.comecar(); } catch (e) { console.warn("vr:", e); this.aviso("Não deu para entrar no VR: " + (e.message || e), true); } finally { this.entrando = false; } }

    /* ---------------- as duas telas ---------------- */
    mostrar() {
        const P = this.palco; if (P.vr || P.ra) return this.aviso(P.vr ? "Saia dos óculos para ver os dois juntos." : "Toque em Sair, na barra da câmera, para ver os dois juntos."); this.fecha(); this.criador.ir("corpo"); const de = this.de(); if (de) de.ir("partes"); P.ferramenta = null; this.on = true; this.lerNome(); document.body.classList.add("dupla"); document.body.classList.remove("recolhido"); P.enquadrar("corpo"); P.zoomQuer = 1; P.sobeQuer = .04; P.giroQuer = Math.round(P.giroQuer / (Math.PI * 2)) * Math.PI * 2; P.juntar(true); P.medir();
    }
    async editar(k) {
        if (this.ocupado) return; this.ocupado = true; const b = gid("editar-" + k); b.classList.add("abrindo"); try { await this.trocar(k); this.sozinho(); this.aviso(k === "eu" ? "Editando o seu personagem." : "Editando " + this.npcs.agora.nome + "."); } catch (e) { console.error("dupla:", e); this.aviso("Não deu para abrir: " + (e.message || e), true); } b.classList.remove("abrindo"); this.ocupado = false;
    }
    /* o botão SALVAR: grava já (as mudanças também se guardam sozinhas) e volta para o lobby. Importado não cabe no aparelho sozinho: quem guarda é o Exportar */
    async salvar() { const C = this.criador, de = this.de(); while (C.indo) await new Promise(r => setTimeout(r, 30)); await C.vestindo; C.salvar(); clearTimeout(edicao.tempo); await edicao.gravar(); await this.npcs.guardar(); this.mostrar(); if (!this.on) return; this.aviso(de ? de.titulo + " fica aqui só com a página aberta. Para guardar de vez, use Editar e Exportar." : this.quem === "eu" ? "Seu personagem foi salvo." : this.npcs.agora.nome + " foi salvo."); }
    /* só o que está nas ferramentas, no meio. ja = sem o passeio (antes de jogar, foto) */
    sozinho(ja) { const P = this.palco; if (this.on) P.giroQuer -= .3; this.on = false; document.body.classList.remove("dupla"); document.body.dataset.quem = this.quem; P.juntar(false, ja); this.recolhe(false); this.redesenhar(); P.medir(); }

    /* ---------------- trocar quem está nas ferramentas ---------------- */
    trocar(k) { return this.indo = Promise.resolve(this.indo).catch(() => { }).then(() => this.troca(k)); }
    async troca(k) {
        if (k === this.quem) return; const C = this.criador, F = this.ferramentas, P = this.palco, X = this.fora, de = this.de(); if (de) this.mostra(null); C.ir("corpo"); while (C.indo) await new Promise(r => setTimeout(r, 30)); await C.vestindo; clearTimeout(edicao.tempo); await edicao.gravar(); await this.ed2.gravar(); await this.npcs.guardar(false); this.movimento.tocar(); this.ia.agora = null;
        const velho = { o: C.o, hist: C.hist.l, volta: F.volta, antes: C.antes, qual: C.qual, tipo: C.tipo, de }; Object.assign(C, { o: X.o, antes: X.antes, qual: X.qual, tipo: X.tipo, quer: null, guarda: GUARDA[k] }); C.hist.l = X.hist; F.volta = X.volta; const abre = X.de; this.fora = velho; edicao.trocarCom(this.ed2); this.quem = k; this.movimento.fonte = null;
        /* os dois se refazem juntos; até lá fica na tela o último quadro */
        P.parado = true; try { await Promise.all([C.refazer(), this.outro()]); this.movimento.tocar(); P.par.lado = LADO[k]; } finally { P.parado = false; } C.hist.mudou(); if (abre && this.aberto(abre)) this.mostra(abre);
    }
    /* antes de jogar: nas ferramentas tem de estar o NPC, que é quem ganha vida */
    async paraJogar() { this.volta = this.on; await this.trocar("ia"); await this.npcs.guardar(); this.on = false; document.body.classList.remove("dupla"); this.palco.juntar(false, true); }
    /* a IA precisa saber de quem está falando */
    get diz() { return "O personagem aberto agora é o " + DE_FORA[this.quem] + (this.quem === "eu" ? " (o que representa a pessoa no jogo)." : " (" + this.npcs.agora.nome + ", que acompanha a pessoa no jogo)."); }

    /* ---------------- o personagem da pessoa dentro do jogo ---------------- */
    async vestirEu(M) {
        const { visual } = await import("abpvr/Elenco"), o = this.meu, veste = await this.roupasNoJogo(M, o);
        const novo = { ...visual(o), veste }, A = M.aparencia, igual = (a, b) => JSON.stringify(a) === JSON.stringify(b), tem = A.eu.novo; if (A.eu.sexo !== o.sexo || !tem || !tem.ligado || !igual({ ...tem, pano: {} }, { ...novo, pano: {} })) await A.mudar({ sexo: o.sexo, novo }); this.dentro = JSON.stringify(A.eu.novo);
    }
    /* as roupas daqui viram roupas do jogo: { lugar: id } */
    async roupasNoJogo(M, o) {
        const { conferirReceita } = await import("abpvr/receitas"), veste = {}; for (const [l, r] of Object.entries(o.roupas)) try { const q = conferirReceita({ ...r, fazer: "roupa", nome: "Meu: " + MOLDES_ROUPA[r.base][0] }), x = M.oficina.achar(q) || await M.oficina.somar(q); if (x) veste[l] = x.id; } catch (e) { console.warn("roupa no jogo:", e); }
        return veste;
    }
    get meu() { return this.quem === "eu" ? this.criador.o : this.fora.o; }
    async lerEu(M) {
        await this.npcs.lerDoJogo();
        const n = M.aparencia.eu.novo; if (!n || !n.ligado || !this.dentro || JSON.stringify(n) === this.dentro) return; const { ROUPAS } = await import("abpvr/roupas"), roupas = {}; for (const [l, id] of Object.entries(n.veste)) { const R = ROUPAS[id]; if (!R) continue; const x = conferirRoupa(R.receita || { base: id, cor: n.pano[id] || R.cor }); if (x && CORTE[x.base][0] === l) roupas[l] = x; }
        const o = conferir({ ...this.meu, ...n, roupas: conferirRoupas(roupas) }); if (!o) return; if (this.quem === "eu") return; this.fora.o = o; this.fora.hist = []; try { localStorage.setItem(GUARDA.eu, JSON.stringify(o)); } catch (e) { /* vale até fechar */ } await this.outro();
    }
}
