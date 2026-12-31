/* =====================================================================
   modelagem_3d — Vida.js
   O personagem ganha vida (quem liga é o botão JOGAR, Jogar.js): respira, olha para a pessoa, escuta, pensa, fala com voz e gestos, e nos óculos anda pelo espaço. Vale para o do criador e para o importado com esqueleto.
     const v = new Vida({ palco, modelo, mixer, movimento, criador, fora, ia, aviso }); v.vr = Vr; v.comecar() · v.pedir() abre a janela do nome e do jeito · v.parar() · v.falar() = a pessoa quer falar com ele
     no laço: v.antes() antes dos movimentos, v.depois(dt) depois
   Quem conversa é a IA da aba IA (mesma conexão, mesma senha): enquanto ele vive, IA.vida diz quem ela é (papel) e recebe a resposta (resposta), que pode trazer <gesto>acenar</gesto>. Gestos: Jeitos.js e movimentos/base.js.
   Usa o mesmo mixer dos movimentos. Se outra tela tocar um movimento por cima, ele para de viver sozinho.
   vr = a casa onde ele está: Vr.js nos óculos, Cel.js no celular. travado = desmaiado (Luta.js), não obedece.
   Andar = vr.onde(): o personagem fica no zero da cena, o resto é que muda.
   ===================================================================== */
import { programa, sorteia } from "modelagem/Programa"; import { Quaternion, Vector3 } from "three"; import { JEITOS } from "modelagem/Jeitos"; import { MOVIMENTOS } from "modelagem/movimentos"; import { conferirGesto, fazerGesto, umaVez } from "modelagem/Gestos"; import { traduzir } from "modelagem/Movimento"; import { aoTocar } from "modelagem/Opcoes";
const gid = i => document.getElementById(i), CHAVE = "modelagem_3d_vida", Y = new Vector3(0, 1, 0), v = new Vector3(), w = new Vector3(), q = new Quaternion(), p = new Quaternion(), D = new Quaternion(), volta = a => Math.atan2(Math.sin(a), Math.cos(a)), limpa = t => String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
/* NPC pré-programado que ainda não tem falas */ const FALAS = programa("Estou com você!\nVamos jogar alguma coisa?\nPode contar comigo.\nEscolha um jogo no baú.\nEu topo qualquer jogo.").tocar;
const JOGO = { lutar: "começar uma luta com a pessoa", paz: "parar de lutar", abrir_bau: "abrir o baú de jogos" };
const LUGAR = { vem: "vir até a pessoa", anda: "passear um pouco", segue: "acompanhar a pessoa", fica: "parar de acompanhar" };
export class Vida {
    constructor(o) {
        Object.assign(this, o); this.on = false; this.estado = ""; this.vr = null; document.addEventListener("modelagem:mic", e => { this.mudou(e.detail === "ouvindo" ? "ouvindo" : e.detail === "escrevendo" ? "pensando" : this.estado === "ouvindo" ? "" : this.estado); }); document.addEventListener("modelagem:pensa", e => this.mudou(e.detail ? "pensando" : this.estado === "pensando" ? "" : this.estado)); document.addEventListener("modelagem:fala", e => { clearTimeout(this.cala); if (e.detail) this.mudou("falando"); else this.cala = setTimeout(() => { if (this.estado === "falando") this.mudou(""); }, 350); });
        aoTocar(gid("vida-nao"), () => { gid("vida-painel").hidden = true; }); aoTocar(gid("vida-sim"), () => { const id = this.pede && this.pede !== this.chave ? this.pede : null, c = id ? { ...this.todos()[id] } : this.cfg(); c.nome = gid("vida-nome").value.trim().slice(0, 40); c.jeito = gid("vida-jeito").value.trim().slice(0, 4000); if (id) this.porCfg(id, c); else this.guardar(c); if (this.npcs && (id || !this.fora())) this.npcs.renomear(id || this.chave, c.nome); gid("vida-painel").hidden = true; this.aviso(c.nome ? "Prazer, " + c.nome + "!" : "Guardado."); if (this.jogo) this.jogo.mudou(); });
    }
    /* nome e jeito, guardados por personagem */
    get chave() { const n = this.fora(); return n ? n.titulo : this.npcs ? this.npcs.d.atual : "*"; }
    todos() { try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) { return {}; } }
    porCfg(id, c) { try { localStorage.setItem(CHAVE, JSON.stringify({ ...this.todos(), [id]: c })); } catch (e) { /* sem guardar */ } }
    /* NPC sem inteligência artificial (Npcs.js) usa falas prontas. O importado conversa */
    get comIa() { const n = this.npcs && !this.fora() && this.npcs.agora; return !n || n.ia; }
    cfg() { try { return { nome: "", jeito: "", ...(JSON.parse(localStorage.getItem(CHAVE)) || {})[this.chave] }; } catch (e) { return { nome: "", jeito: "" }; } }
    guardar(c) { try { const t = JSON.parse(localStorage.getItem(CHAVE)) || {}; t[this.chave] = c; localStorage.setItem(CHAVE, JSON.stringify(t)); } catch (e) { /* sem guardar */ } this.eu = c; }
    /* id = de outro NPC da lista, sem trocar o escolhido */
    pedir(id = null, nome = "") { this.pede = id; const c = id ? { nome, jeito: "", ...this.todos()[id] } : this.cfg(); if (!c.nome && !this.fora() && this.npcs && this.npcs.agora) c.nome = this.npcs.agora.nome; gid("vida-nome").value = c.nome; gid("vida-jeito").value = c.jeito; gid("vida-painel").hidden = false; }
    /* true = ganhou vida */
    async comecar(jogo) {
        if (this.on) return true; try {
            const n = this.n = this.fora(); if (n) { n.parar(); const m = n.modelavel(); if (!m.temEsqueleto) { n.voltarATocar(); this.aviso("Este personagem não tem esqueleto. Crie um na aba Esqueleto e tente de novo.", true); return false; } n.parar(); this.alvo = m.alvo; this.mx = n.mixer; } else { await this.criador.vestindo; if (["pose", "movimento"].includes(this.criador.aba)) this.criador.ir("corpo"); this.movimento.parar(); this.alvo = this.movimento.alvo(); this.mx = this.mixer; }
            const O = k => n ? (this.alvo.N.get(k) || {}).o : this.modelo.getObjectByName(k); this.ossos = [["Bip01_Neck", .35], ["Bip01_Head", .65]].map(([k, f]) => ({ o: O(k), f, q: new Quaternion() })).filter(x => x.o); if (this.ossos.length === 1) this.ossos[0].f = 1; this.clips = new Map(); this.eu = this.cfg(); if (!this.eu.nome && !n && this.npcs && this.npcs.agora) this.eu.nome = this.npcs.agora.nome; Object.assign(this, { on: true, estado: "", t: 0, base: "parado", acao: null, um: null, yaw: 0, pit: 0, vira: 0, alvoAnda: null, segue: false, travado: false, espera: 9, fila: [], posto: false }); this.toca("parado"); this.marca(); if (this.comIa) this.ia.carregar().then(m => { if (this.on) m.vida(this.papel()); }).catch(e => console.warn("ia:", e)); if (jogo) return true; this.gesto("acenar"); this.aviso((this.eu.nome || "O personagem") + " ganhou vida. " + (this.palco.vr ? "Aponte para ele e aperte para falar." : "Toque nele para falar.")); return true;
        } catch (e) { console.warn("vida:", e); this.parar(); this.aviso("Não deu para dar vida: " + (e.message || e), true); return false; }
    }
    parar(quieto) { if (!this.on) return; this.antes(); this.on = false; this.estado = ""; if (this.ia.ia) this.ia.ia.vida(null); this.mx.stopAllAction(); for (const c of this.clips.values()) this.mx.uncacheClip(c); this.clips.clear(); if (!quieto) { if (this.n) { this.n.acao = null; this.n.voltarATocar(); } else this.movimento.tocar(); } this.marca(); }
    marca() { const b = gid("vida"), t = gid("tv-vida"); for (const x of [b, t]) if (x) { x.setAttribute("aria-pressed", this.on); (x.querySelector("b") || x).textContent = this.on ? "PARAR" : "JOGAR"; } }
    mudou(e) { if (!this.on || e === this.estado) return; this.estado = e; /* falando, o gesto que já começou vai até o fim */ if (e && e !== "falando") this.fim1(); this.posar(); }

    /* ---------------- movimentos ---------------- */
    clip(k) { if (!this.clips.has(k)) { const g = JEITOS[k] || MOVIMENTOS[k], d = !g && this.donos().find(c => limpa(c.name) === k || limpa(traduzir(c.name)) === k); if (!g && !d) return null; this.clips.set(k, d ? Object.assign(d.clone(), { userData: d.userData }) : fazerGesto(this.alvo, "vida_" + k, conferirGesto(g))); } return this.clips.get(k); }
    donos() { return this.n ? this.n.clips : this.movimento.todos(); }
    toca(k) { const c = this.clip(k); if (!c || this.agora === k && this.acao && this.acao.isScheduled()) return; const a = umaVez(this.mx.clipAction(c)); a.reset().setEffectiveWeight(1).fadeIn(this.acao ? .3 : 0).play(); if (this.acao && this.acao !== a) this.acao.fadeOut(.3); this.acao = a; this.agora = k; }
    /* a pose de agora: andando, escutando, pensando, falando ou parado */
    posar() { if (this.um) return; const k = this.alvoAnda ? "andar" : this.base !== "parado" ? this.base : { ouvindo: "escutar", pensando: "pensar", falando: "falar" }[this.estado] || "parado"; this.toca(k); }
    gesto(nome) {
        if (this.travado) return false; const k = limpa(nome), L = { ...LUGAR }, J = this.jogo && this.jogo.on && this.jogo; if (J && k === "lutar") { J.luta.lutar(true); return true; } if (J && k === "paz") { if (J.luta.lutando) J.luta.lutar(false); return true; } if (J && k === "abrirbau") { J.abrirBau(); this.gesto("apresentar"); return true; } if (k in L) return this.lugar(k); const j = Object.keys(JEITOS).find(x => x === k || limpa(JEITOS[x].nome) === k), m = Object.keys(MOVIMENTOS).find(x => limpa(x) === k || limpa(MOVIMENTOS[x].nome) === k), chave = j || m || k, c = this.clip(chave); if (!c) return false; if (chave === "parado") { this.base = "parado"; this.fim1(); this.posar(); return true; } if (chave === "andar" && this.podeAndar) return this.lugar("anda");
        this.base = "parado"; if (c.userData && c.userData.fica) { this.base = chave; this.um = null; this.posar(); return true; } this.toca(chave); this.um = { t: c.duration * (JEITOS[chave] ? JEITOS[chave].vezes || 1 : c.duration < 1.5 ? 3 : 1) }; return true;
    }
    fim1() { this.um = null; }

    /* ---------------- andar (só nos óculos) ---------------- */
    get podeAndar() { return !!this.vr && this.vr.ativa && !this.travado && !this.vr.fixado && !this.vr.altura; }
    lugar(k) {
        if (k === "fica") { this.segue = false; this.alvoAnda = null; this.posar(); return true; } if (!this.podeAndar) return false; this.base = "parado"; this.fim1(); if (k === "segue") this.segue = true; const V = this.vr, F = V.fixo.position, c = V.vista(), ux = c.x - F.x, uz = c.z - F.z; if (k === "anda") { const a = Math.random() * 6.3, d = Math.min(V.espaco.raio - .6, 1.2 + Math.random() * 1.4), x = -F.x + Math.sin(a) * d, z = -F.z + Math.cos(a) * d; this.ir(x, z); return true; }
        const l = Math.hypot(c.x, c.z) || 1; this.ir(ux - c.x / l * 1.25, uz - c.z / l * 1.25); return true;
    }
    /* x, z contados do meio do espaço */
    ir(x, z, vel = .95) { const r = this.vr.espaco.raio - .4, d = Math.hypot(x, z); if (d > r) { x *= r / d; z *= r / d; } this.alvoAnda = { x, z, t: 0, vel }; this.posar(); }
    passo(dt) {
        const A = this.alvoAnda, V = this.vr; if (!A) return; if (!this.podeAndar) { this.alvoAnda = null; return this.posar(); } const F = V.fixo.position, dx = A.x + F.x, dz = A.z + F.z, d = Math.hypot(dx, dz), e = this.palco.lugar.scale.x; A.t += dt; if (d < .06 || A.t > 14) { this.alvoAnda = null; return this.posar(); } const r = Math.atan2(dx, dz), g = volta(r - this.palco.giro); this.palco.giroQuer = this.palco.giro + g; const k = Math.min(d, dt * A.vel * e * Math.max(0, Math.cos(g))), [x, z] = V.meu(); V.onde(x + dx / d * k, z + dz / d * k);
    }

    /* ---------------- cada quadro ---------------- */
    antes() { if (this.posto) for (const x of this.ossos) x.o.quaternion.copy(x.q); this.posto = false; }
    depois(dt) {
        if (this.acao && !this.acao.isScheduled()) { this.parar(true); return; } if (this.n !== this.fora()) return this.parar(true); this.t += dt; if (this.um && (this.um.t -= dt) <= 0) { this.fim1(); this.posar(); } this.passo(dt); if (!this.comIa && this.jogo && this.jogo.on && !this.jogo.roteiro.length && !this.jogo.emPartida && !this.estado && this.prog.vezes.length && (this.tv = (this.tv ?? 25) - dt) < 0) { this.tv = 25 + Math.random() * 30; this.solta(this.prog.vezes); } if (!this.estado && !this.um && !this.alvoAnda && this.base === "parado" && (this.espera -= dt) < 0) { this.espera = 10 + Math.random() * 14; this.gesto("olhar"); }
        const P = this.palco, cab = this.ossos[this.ossos.length - 1]; if (!cab) return; P.lugar.updateWorldMatrix(true, false); cab.o.getWorldPosition(v); P.camera.getWorldPosition(w); const longe = Math.hypot(w.x - v.x, w.z - v.z); if (this.segue && !this.alvoAnda && longe > 2.1) this.lugar("segue"); w.sub(v); const h = Math.hypot(w.x, w.z), g = volta(Math.atan2(w.x, w.z) - P.lugar.rotation.y), deitado = /deitar|desmaiar|vomitar/.test(this.base), olha = !deitado && !this.alvoAnda && Math.abs(g) < 2.1 && this.agora !== "olhar"; const Yq = olha ? Math.max(-1.05, Math.min(1.05, g)) : 0, Pq = olha ? Math.max(-.45, Math.min(.45, Math.atan2(w.y, h))) : 0, s = 1 - Math.exp(-dt * 5);
        this.yaw += (Yq - this.yaw) * s; this.pit += (Pq - this.pit) * s; /* nos óculos, o corpo vira junto quando a pessoa dá a volta */ if (this.vr.ativa && !this.travado && !this.alvoAnda && !deitado && !this.vr.fixado && Math.abs(g) > .85) { if ((this.vira += dt) > .5) { P.giroQuer = P.giro + g; this.vira = 0; } } else this.vira = 0;
        const a = P.lugar.rotation.y, fala = this.estado === "falando" ? Math.sin(this.t * 9) * .018 + Math.sin(this.t * 5.3) * .02 : 0; for (const x of this.ossos) { x.q.copy(x.o.quaternion); D.setFromAxisAngle(Y, this.yaw * x.f).multiply(q.setFromAxisAngle(w.set(Math.cos(a), 0, -Math.sin(a)), -(this.pit + fala) * x.f)); x.o.parent.updateWorldMatrix(true, false); x.o.parent.getWorldQuaternion(p); x.o.quaternion.premultiply(D.multiply(p).premultiply(p.clone().invert())); } this.posto = true;
    }

    /* ---------------- conversar ---------------- */
    falar() {
        if (this.comIa) return this.ia.falar(); const p = this.prog, J = this.jogo, M = J && J.on && J.casa.mundo ? J.mundo : null; if (!M || !p.perguntas.length || M.partida) return this.solta(p.tocar.length ? p.tocar : FALAS);
        /* no jogo, a pessoa escolhe o que perguntar */ M.painel({ nome: J.nome, faz: c => { const bt = (t, f) => { const b = document.createElement("button"); b.type = "button"; b.className = "opcao"; b.textContent = t; aoTocar(b, () => { M.painel(null); this.solta(f); }); c.append(b); }; for (const q of p.perguntas) bt(q.q, [q]); bt("Só conversar", p.tocar.length ? p.tocar : FALAS); } });
    }
    /* as falas do NPC pré-programado (Programa.js) */
    get prog() { const n = this.npcs && this.npcs.agora, t = n && n.prog || ""; if (this.pt !== t) { this.pt = t; this.pg = programa(t); } return this.pg; }
    solta(l) { const f = this.disse = sorteia(l, this.disse); if (!f) return false; if (f.g) this.gesto(f.g); if (f.t) { if (this.jogo && this.jogo.on) this.jogo.diz(f.t); else this.aviso(f.t); } return true; }

    /* o que a IA fica sabendo e o que volta dela. homem = voz de homem */
    papel() {
        const eu = this; return {
            get homem() { return !eu.n && eu.criador.o.sexo === "h"; },
            papel(pergunta) { const dar = eu.jogo && eu.jogo.on && eu.jogo.casa.mundo ? eu.jogo.mundo.dar : null, c = eu.eu, n = eu.n, dono = eu.donos().map(x => traduzir(x.name)).filter(x => !/parado/i.test(x)).slice(0, 30), g = [...Object.keys(JEITOS).filter(k => !JEITOS[k].so), ...Object.keys(MOVIMENTOS)]; return "Você É este personagem 3D, que ganhou vida" + (eu.palco.vr ? eu.vr.real ? " na sala de verdade da pessoa, que vê você pelos óculos" : " num espaço virtual, e a pessoa está nele com você, de óculos" : "; a pessoa vê você na tela") + "." + (eu.jogo && eu.jogo.on ? eu.jogo.resumo() : "") + (c.nome ? " Seu nome é " + c.nome + "." : " Você ainda não tem nome; se perguntarem, peça para a pessoa escolher um.") + (eu.jogo && eu.jogo.dupla && eu.jogo.dupla.nome ? " O nome da pessoa é " + eu.jogo.dupla.nome + "." : "") + (c.jeito ? " Seu jeito: " + c.jeito : " Você é simpático, curioso e brincalhão.") + "\nSua aparência:\n" + (n ? "personagem importado chamado " + n.titulo : eu.ia.fichaAgora().split("\n")[0]) + "\nFale sempre como o personagem, em primeira pessoa. Sua resposta vai ser FALADA em voz alta: uma a três frases curtas, sem listas, sem emojis e sem código" + (dar ? " (o bloco de criação vai no fim e não é falado)" : "") + ", a não ser que peçam uma história." + "\nSe combinar com o que você diz, ou se pedirem, faça um gesto: escreva no começo <gesto>nome</gesto>, só um. Gestos que existem: " + [...g, ...eu.jogo && eu.jogo.on ? Object.keys(JOGO).map(k => k + " (" + JOGO[k] + ")") : [], ...eu.podeAndar ? Object.keys(LUGAR).map(k => k + " (" + LUGAR[k] + ")") : [], ...dono].join(", ") + ". Não invente outros nomes." + (dar ? "\n\n" + dar.guia(pergunta) : " Pedido para mudar roupa, corpo ou cor não é com você agora: diga para tocar em Parar de jogar e pedir à IA."); },
            resposta(t) { const l = []; if (eu.on && eu.jogo && eu.jogo.on && eu.jogo.casa.mundo) t = eu.jogo.mundo.dar.receber(t); t = t.replace(/<gesto>\s*([^<]{1,60}?)\s*<\/gesto>/gi, (_, g) => { l.push(g); return ""; }).replace(/<\/?gesto>/gi, "").trim(); if (eu.on && l.length) eu.gesto(l[0]); if (eu.jogo && eu.jogo.on) eu.jogo.legenda(t); return t || "Pronto."; }
        };
    }
}
