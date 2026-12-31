/* =====================================================================
   abpvr — nucleo/Elenco.js
   Os NPCs que a pessoa criou no criador de personagem. Cada um vira um bloco do baú (BlocoNpc.js), como as armas e as roupas.
     somar(nome, novo) -> npc ou null (cheio) · mudar(id, { nome, novo }) · apagar(id) · classe(id) · de(id)
     deFora(id, dados)   a classe de um NPC que veio do mapa de um amigo e não está na lista desta pessoa
   Guardado em localStorage.abpvr_npcs: [{ id, nome, novo, foto }]. novo = o mesmo de aparencia.eu.novo, conferido em novo.js. Não conhece o criador nem o baú: chama jogo.bau.encher() quando a lista muda.
   ===================================================================== */
import { Scene, PerspectiveCamera, DirectionalLight, HemisphereLight, WebGLRenderTarget, Color } from "three"; import { conferirNovo } from "abpvr/pessoa/novo"; import { Boneco } from "abpvr/Boneco"; import { blocoDeNpc } from "abpvr/BlocoNpc";
const GUARDA = "modelagem_jogo_npcs"; export const MAX_NPCS = 20; const ID = /^npc_[a-z0-9]{6}$/;
export const nomeLimpo = t => typeof t === "string" ? t.replace(/[<>\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().slice(0, 20) : "";
export const visual = n => { const o = conferirNovo(n); return o && { ...o, ligado: true, veste: {}, pano: {} }; };

/* desenha uma cena à parte e devolve a foto (data:). Vale também dentro do VR */
export function revelar(r, s, c, N, tipo = "image/png") {
    const alvo = new WebGLRenderTarget(N, N, { samples: 4 }), xr = r.xr.enabled; try {
        r.xr.enabled = false; r.setRenderTarget(alvo); r.clear(); r.render(s, c);
        const p = new Uint8Array(N * N * 4), t = document.createElement("canvas"); t.width = t.height = N; r.readRenderTargetPixels(alvo, 0, 0, N, N, p); const g = t.getContext("2d"), im = g.createImageData(N, N), claro = Uint8Array.from({ length: 256 }, (_, i) => { const x = i / 255; return Math.round(255 * (x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055)); }); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = ((N - 1 - y) * N + x) * 4, d = (y * N + x) * 4; for (let k = 0; k < 3; k++) im.data[d + k] = claro[p[a + k]]; im.data[d + 3] = 255; } g.putImageData(im, 0, 0); return t.toDataURL(tipo, .8);
    } finally { r.setRenderTarget(null); r.xr.enabled = xr; alvo.dispose(); }
}

export class Elenco {
    constructor(jogo) { this.jogo = jogo; this.lista = []; this.fora = new Map(); let l = []; try { l = JSON.parse(localStorage.getItem(GUARDA)); } catch (e) { } for (const o of Array.isArray(l) ? l.slice(0, MAX_NPCS) : []) { const novo = o && visual(o.novo); if (novo && ID.test(o.id) && !this.de(o.id)) this.entra({ id: o.id, nome: nomeLimpo(o.nome) || "NPC", novo, foto: typeof o.foto === "string" && o.foto.startsWith("data:image/") ? o.foto : "" }); } }
    entra(n) { this.lista.push(n); this.jogo.catalogo.push(blocoDeNpc(n, this.jogo)); return n; }
    de(id) { return this.lista.find(n => n.id === id); }
    classe(id) { return this.jogo.catalogo.find(c => c.id === id); }
    guardar() { if (this.jogo.teste) return true; try { localStorage.setItem(GUARDA, JSON.stringify(this.lista)); return true; } catch (e) { this.jogo.aviso("Sem espaço no aparelho: este NPC vale só até fechar a página."); return false; } }
    /* "Zumbi", "Zumbi 2", "Zumbi 3"… */
    nomeLivre(base) { base = nomeLimpo(base).slice(0, 16) || "NPC"; let n = base, i = 2; while (this.lista.some(x => x.nome === n)) n = base + " " + i++; return n; }
    somar(nome, novo) { if (this.lista.length >= MAX_NPCS) { this.jogo.aviso("Já há " + MAX_NPCS + " NPCs guardados. Apague um para salvar outro."); return null; } const n = this.entra({ id: "npc_" + (Math.random().toString(36).slice(2) + "000000").slice(0, 6), nome: this.nomeLivre(nome), novo: visual(novo), foto: this.foto() }); this.guardar(); this.avisarBau(); return n; }
    mudar(id, m) { const n = this.de(id); if (!n) return null; if (m.nome !== undefined) n.nome = nomeLimpo(m.nome) || n.nome; if (m.novo) { n.novo = visual(m.novo); n.foto = this.foto(); for (const b of this.jogo.blocos) if (b.classe.id === id) b.trajar().catch(e => console.warn("npc:", e)); } this.guardar(); this.avisarBau(id); return n; }
    apagar(id) { const J = this.jogo, C = this.classe(id); if (!C) return; for (const b of J.blocos.filter(b => b.classe === C)) { J.amigos.tirou(b); J.recolher(b, true); } this.lista = this.lista.filter(n => n.id !== id); J.catalogo.splice(J.catalogo.indexOf(C), 1); delete J.guardados[id]; this.guardar(); J.salvar(); this.avisarBau(); }
    avisarBau(id) { const b = this.jogo.bau; if (b) b.encher(id); }
    deFora(id, d) { if (!ID.test(id)) return null; if (this.fora.has(id)) return this.fora.get(id); const novo = d && visual(d.novo); if (!novo) return null; const C = blocoDeNpc({ id, nome: nomeLimpo(d.nome) || "NPC", novo, foto: "" }, this.jogo); this.fora.set(id, C); return C; }

    /* retrato de como o jogador está agora (o criador está aberto), para o cartão do baú. Numa imagem à parte: vale também dentro do VR */
    foto(N = 160) {
        const J = this.jogo, s = new Scene(), b = new Boneco(J, { igual: true }); let u = "";
        try { const h = J.jogador.modelo.userData.olhos || 1.55, c = new PerspectiveCamera(30, 1, .05, 5), L = new DirectionalLight(0xfff0d8, 2.4); L.position.set(.5, 1, 1); s.background = new Color(0x39434f); s.environment = J.cena.environment; s.environmentIntensity = .5; s.add(b, L, new HemisphereLight(0xffffff, 0x60584a, 1.1)); if (b.mancha) b.mancha.visible = false; b.rotation.y = -.35; b.animar(.01, 0); c.position.set(0, h, .95); c.lookAt(0, h - .035, 0); u = revelar(J.renderizador, s, c, N, "image/jpeg"); } catch (e) { console.warn("foto do NPC:", e); }
        b.desmontar(); b.modelo.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); return u;
    }
}
