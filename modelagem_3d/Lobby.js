/* =====================================================================
   modelagem_3d — Lobby.js
   A tela de entrada do ABP MODELAGEM 3D, igual à imagem que o dono mandou (31/12/2026). O fundo é uma pintura (lobby/fundo.webp, feita por ferramentas/fundo_lobby.py); os botões pintados nela ganham por cima um botão invisível, e os textos que mudam são de verdade.
     const l = new Lobby({ aviso, jogar, criador, gestos, medir }); l.mostrar() · l.esconder() · l.on
     jogar = Jogar.js · criador() = abrir o criador · gestos = TelaGestos.js
   Celular só deitado: deitar() põe em tela cheia e trava a tela deitada; onde o navegador não deixa (iPhone), #vire pede para virar o aparelho.
   O que está na imagem e ainda não existe fica à vista e, ao tocar, diz isso (AINDA). Ficou pronto: tire de AINDA e ligue em abrir().
   ===================================================================== */
import { aoTocar } from "modelagem/Opcoes"; import { pagina } from "modelagem/Ajustes"; import { trazerDoAbpvr } from "modelagem/Guardado"; import { calado, calar } from "modelagem/Calar";
const gid = i => document.getElementById(i), QUEST = /OculusBrowser|Quest|Pico|VR Safari/i.test(navigator.userAgent), toque = () => matchMedia("(pointer:coarse)").matches && !QUEST, AMIGOS = "modelagem_jogo_amigos";
const AINDA = { moedas: "As moedas ainda não existem. Está na lista do que falta.", cristais: "Os cristais ainda não existem. Está na lista do que falta.", apoiador: "Falta o link de apoio. Está na lista do que falta." };
export async function deitar() {
    if (!toque()) return true; const d = document, r = d.documentElement; try { if (!d.fullscreenElement) await r.requestFullscreen({ navigationUI: "hide" }); await screen.orientation.lock("landscape"); return true; } catch (e) { return false; }
}
export class Lobby {
    constructor(o) {
        Object.assign(this, o); this.on = true; const B = { jogar: () => this.entrar(), personagem: () => this.entrar("editar"), companheiro: () => { this.esconder(); this.criador(); }, duo: () => this.entrar("amigos"), amigos: () => this.entrar("amigos"), config: () => this.config(), perfil: () => this.perfil(), som: () => { calar(!calado()); this.marca(); this.aviso(calado() ? "Sons do jogo desligados." : "Sons do jogo ligados."); } };
        for (const k in AINDA) B[k] = () => this.aviso(AINDA[k]); for (const k in B) aoTocar(gid("lobby-" + k), () => { deitar(); B[k](); });
        aoTocar(gid("vire-ja"), async () => { if (!await deitar()) { gid("vire-ja").hidden = true; gid("vire-texto").textContent = "Este navegador não deita a tela sozinho. Destrave o giro da tela e vire o celular."; } });
        aoTocar(gid("inicio"), () => this.mostrar()); aoTocar(gid("lobby-config-fechar"), () => { gid("lobby-config-painel").hidden = true; }); aoTocar(gid("perfil-nao"), () => { gid("perfil-painel").hidden = true; }); aoTocar(gid("perfil-sim"), () => { this.porNome(gid("perfil-nome").value); const V = this.jogar.vida, c = V.cfg(); c.nome = gid("perfil-dele").value.trim().slice(0, 40); V.guardar(c); gid("perfil-painel").hidden = true; this.marca(); this.aviso("Guardado."); });
        for (const [b, f] of [["lobby-gestos", () => this.gestos.abrir()], ["lobby-cheia", () => gid("cheia").click()], ["lobby-vr", () => gid("vr").click()]]) aoTocar(gid(b), () => { gid("lobby-config-painel").hidden = true; f(); }); if (QUEST) document.documentElement.classList.add("oculos"); this.marca();
    }
    async mostrar() {
        const P = this.jogar.palco; if (this.jogar.on || P.ra) return this.aviso("Primeiro toque em Sair, na barra da câmera."); /* de dentro dos óculos: a entrada é na página, então sai do VR antes */ if (P.vr) { const s = P.r.xr.getSession(); if (s) await s.end().catch(() => { }); await new Promise(ok => setTimeout(ok, 200)); }
        this.on = true; document.body.classList.add("no-lobby"); this.marca();
    }
    esconder() { this.on = false; document.body.classList.remove("no-lobby"); this.medir(); }
    /* que = "editar" (o corpo da pessoa) ou "amigos": abre o mundo já nessa tela */
    async entrar(que) { if (this.jogar.on || this.jogar.indo) return; this.jogar.doLobby = true; await this.jogar.comecar(que); if (this.jogar.on) this.esconder(); else this.jogar.doLobby = false; }

    /* ---------------- quem é a dupla ---------------- */
    nome() { try { return (JSON.parse(localStorage.getItem(AMIGOS)) || {}).nome || ""; } catch (e) { return ""; } }
    porNome(t) { t = t.trim().slice(0, 20); const M = this.jogar.mundo; if (M) { M.amigos.nome = t; return M.amigos.guardar(); } trazerDoAbpvr(); try { localStorage.setItem(AMIGOS, JSON.stringify({ ...JSON.parse(localStorage.getItem(AMIGOS)), nome: t })); } catch (e) { /* sem guardar */ } }
    marca() { gid("lobby-nomes").textContent = "[" + (this.nome() || "Você") + "] & [" + (this.jogar.vida.cfg().nome || "IA") + "]"; const s = gid("lobby-som"); s.setAttribute("aria-pressed", !calado()); s.setAttribute("aria-label", calado() ? "Ligar os sons do jogo" : "Desligar os sons do jogo"); }
    perfil() { gid("perfil-nome").value = this.nome(); gid("perfil-dele").value = this.jogar.vida.cfg().nome; gid("perfil-painel").hidden = false; }
    config() { pagina(gid("lobby-ajustes"), QUEST); gid("lobby-config-painel").hidden = false; }
}
