/* =====================================================================
   modelagem_3d — Cerebro.js
   A janela "Nome e cérebro" de um NPC: com inteligência artificial (conversa livre, seguindo o prompt) ou pré-programado (falas prontas, Programa.js). O prompt e as falas podem vir das Fontes da IA e voltar para lá.
     const c = new Cerebro({ npcs, vida, ia, aviso }); c.abrir(id)
   Trazer das Fontes copia o texto para o NPC: depois disso ele não precisa da senha para funcionar pré-programado.
   ===================================================================== */
import { aoTocar } from "modelagem/Opcoes"; import { EXEMPLO, PEDIDO, programa } from "modelagem/Programa"; import { JEITOS } from "modelagem/Jeitos";
const gid = i => document.getElementById(i), LIMITE = 4000;
export class Cerebro {
    constructor(o) {
        Object.assign(this, o); this.id = null; const t = (i, f) => aoTocar(gid(i), f); t("cer-nao", () => this.fechar()); t("cer-sim", () => this.guardar()); t("cer-ia", () => this.modo(true)); t("cer-pre", () => this.modo(false)); t("cer-exemplo", () => { const e = gid("cer-falas"); if (e.value.trim()) return this.diz("Apague as falas de agora para ver o exemplo."); e.value = EXEMPLO; this.conta(); });
        t("cer-traz-prompt", () => this.fontes("cer-prompt")); t("cer-traz-falas", () => this.fontes("cer-falas")); t("cer-leva-prompt", () => this.levar("cer-prompt", "Prompt")); t("cer-leva-falas", () => this.levar("cer-falas", "Falas")); t("cer-monta", () => this.montar()); gid("cer-falas").addEventListener("input", () => this.conta());
        document.addEventListener("modelagem:ia-aberta", () => { const f = this.espera; this.espera = null; if (f) setTimeout(f, 350); });
    }
    abrir(id, rascunho = null) {
        const n = this.npcs.de(id); if (!n) return; this.id = id; const c = this.vida.todos()[id] || {}, r = rascunho || { nome: n.nome, prompt: c.jeito || "", falas: n.prog || "", ia: !!n.ia }; gid("cer-nome").value = r.nome; gid("cer-prompt").value = r.prompt; gid("cer-falas").value = r.falas; gid("cer-lista").hidden = true; this.diz(""); this.modo(r.ia); this.conta(); gid("cerebro").hidden = false;
    }
    fechar() { gid("cerebro").hidden = true; this.id = null; }
    agora() { return { nome: gid("cer-nome").value, prompt: gid("cer-prompt").value, falas: gid("cer-falas").value, ia: this.ligada }; }
    modo(ia) { this.ligada = ia; gid("cer-ia").setAttribute("aria-pressed", ia); gid("cer-pre").setAttribute("aria-pressed", !ia); gid("cer-programa").hidden = ia; gid("cer-dica").textContent = ia ? "Conversa por voz sobre qualquer assunto, do jeito que o prompt mandar. Precisa da senha da IA e de internet." : "Fala só o que estiver nas falas prontas. Funciona sem IA e sem internet."; gid("cer-lista").hidden = true; }
    diz(t) { gid("cer-aviso").textContent = t; }
    conta() { const p = programa(gid("cer-falas").value); gid("cer-conta").textContent = p.total ? p.total + (p.total === 1 ? " fala" : " falas") + (p.perguntas.length ? ", " + p.perguntas.length + (p.perguntas.length === 1 ? " pergunta" : " perguntas") + " para a pessoa escolher" : "") + "." : "Nenhuma fala ainda. Sem falas, ele usa umas frases simples."; }
    async guardar() { const a = this.agora(), id = this.id; if (!a.nome.trim()) return this.diz("Dê um nome para ele."); const N = this.npcs; this.vida.porCfg(id, { nome: a.nome.trim().slice(0, 20), jeito: a.prompt.trim().slice(0, LIMITE) }); N.porCerebro(id, a.ia, a.falas.trim().slice(0, LIMITE)); await N.renomear(id, a.nome); this.fechar(); if (!gid("npcs-painel").hidden) N.desenhar(); this.aviso(a.nome.trim() + " foi guardado."); }

    /* ---------------- Fontes ---------------- */
    /* devolve a IA com a senha posta. Sem senha, abre a tela dela e, depois de entrar, volta para cá com o que já estava escrito */
    async comSenha(depois) {
        const m = await this.ia.carregar(); await m.oculta(); if (m.aberta()) return m; const id = this.id, r = this.agora(); this.fechar(); this.npcs.fechar(); await this.npcs.escolher(id); await this.npcs.dupla.editar("ia"); this.ia.ir(); this.aviso("Digite a senha da IA. Depois eu volto para o cérebro do NPC."); this.espera = () => { if (this.ia.on) this.ia.trocar(); this.npcs.dupla.mostrar(); this.abrir(id, r); setTimeout(depois, 50); }; return null;
    }
    async faz(b, f) { if (this.ocupado) return; this.ocupado = true; b = gid(b); b.disabled = true; try { await f(); } catch (e) { console.warn("cérebro:", e); this.diz("Não deu: " + (e.message || e)); } b.disabled = false; this.ocupado = false; }
    fontes(campo) {
        const b = campo === "cer-prompt" ? "cer-traz-prompt" : "cer-traz-falas"; return this.faz(b, async () => {
            this.diz("Abrindo as Fontes…"); const m = await this.comSenha(() => this.fontes(campo)); if (!m) return; const l = (await m.textos()).slice(0, 60), cx = gid("cer-lista"); cx.textContent = ""; this.diz(l.length ? "" : "Não há textos nas Fontes. Crie um na aba IA, em Fontes, ou escreva aqui."); if (!l.length) { cx.hidden = true; return; } const h = document.createElement("b"); h.textContent = "Qual texto usar?"; cx.append(h);
            for (const f of l) { const b = document.createElement("button"), s = document.createElement("small"); b.type = "button"; b.textContent = f.titulo; s.textContent = f.conteudo.replace(/\s+/g, " ").slice(0, 70); b.append(s); aoTocar(b, () => { gid(campo).value = f.conteudo.slice(0, LIMITE); cx.hidden = true; this.conta(); this.diz("Texto de " + f.titulo + " trazido" + (f.conteudo.length > LIMITE ? " (só o começo: ele passa de " + LIMITE + " letras)." : ".")); }); cx.append(b); }
            gid(campo).after(cx); cx.hidden = false; cx.scrollIntoView({ block: "nearest" });
        });
    }
    levar(campo, tipo) { return this.faz(campo === "cer-prompt" ? "cer-leva-prompt" : "cer-leva-falas", async () => { const t = gid(campo).value.trim(), nome = gid("cer-nome").value.trim() || "NPC"; if (!t) return this.diz("Não há nada escrito para guardar."); const m = await this.comSenha(() => this.levar(campo, tipo)); if (!m) return; const f = await m.guardarTexto(tipo + " " + nome, t); this.diz("Guardado nas Fontes: " + f); }); }
    /* a IA lê o prompt uma vez e escreve as falas; depois o NPC não precisa mais dela */
    montar() {
        return this.faz("cer-monta", async () => {
            const t = gid("cer-prompt").value.trim(); if (!t) return this.diz("Escreva o prompt primeiro: quem ele é e como fala."); const m = await this.comSenha(() => this.montar()); if (!m) return; const id = this.id; this.diz("A IA está escrevendo as falas…"); const nome = gid("cer-nome").value.trim(), r = await m.umaPergunta(PEDIDO(Object.keys(JEITOS).filter(k => !JEITOS[k].so).slice(0, 24)), "Nome do personagem: " + (nome || "sem nome") + "\nPrompt:\n" + t); if (this.id !== id) return; const falas = r.replace(/<\/?resposta>/g, "").replace(/```\w*/g, "").trim().slice(0, LIMITE), p = programa(falas); if (p.total < 2) throw new Error("a IA não devolveu falas. Tente de novo.");
            gid("cer-falas").value = falas; this.conta(); this.diz("Pronto. Leia, mude o que quiser e toque em Guardar.");
        });
    }
}
