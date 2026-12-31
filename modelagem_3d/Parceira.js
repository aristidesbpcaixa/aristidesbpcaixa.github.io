/* =====================================================================
   modelagem_3d — Parceira.js
   A personagem criada joga COM a pessoa: toma o lugar do computador e dos rivais, faz os gestos, torce e comenta. Fora do jogo ela continua com tudo o que já sabia (Vida.js, Luta.js, Dar.js).
     entra sozinha quando a pessoa começa um jogo sem amigos na sala; com amigos, o lugar é deles e ela assiste
     JEITO[id do jogo] = { entra(b), cada(b, dt), sai(b) }: jogo novo = uma entrada aqui
     Nos jogos de pontos ela conta como mais um amigo, com o nome ELA: por isso o placar e a vez já funcionam sem mudar o jogo (boliche, basquete, ritmo, tiro ao alvo)
     nomes(texto) troca "o computador", "o mago" pelo nome dela em avisos, placares e quadros
   ===================================================================== */
import { Vector3 } from "three"; import { Quadro } from "abpvr/Modelar"; import { NA_SELA } from "abpvr/Boneco"; import { TODOS, sobrou } from "abpvr/boliche/fisica"; import { quadros, quantos } from "abpvr/boliche/regras"; import { arremessoDe, frente, PONTOS, vale } from "abpvr/basquete/fisica"; import { arma, primeira } from "abpvr/armas";
const ELA = "ia", { PI, sin, cos, max, min, random, hypot, atan2, round } = Math, entre = (a, b) => a + random() * (b - a), um = l => l[random() * l.length | 0], v = new Vector3(), w = new Vector3(), BOA = { facil: .35, medio: .6, dificil: .85 };
const DIZ = {
    comeca: { xadrez: "Eu fico com as pretas. Boa sorte!", dama: "As pretas são minhas. Vamos lá!", sinuca: "Bora! Quero ver essa tacada.", duelo: "Prepare a varinha. Não vou pegar leve!", corrida: "Quem chegar por último dá comida aos cavalos!", boliche: "Você começa. Eu vou logo depois!", basquete: "Quem faz mais em um minuto?", ritmo: "Adoro essa! Vou dançar com você.", estande: "Vamos ver quem tem a melhor mira.", batalha: "Eu cubro você!", invasao: "Fica perto de mim. Eu ajudo!", roda: "Que vista linda!", cinema: "Guardei um lugar do seu lado.", cavalo: "Segura firme. Eu vou na garupa!" },
    venci: ["Ganhei! Quer revanche?", "Dessa vez fui eu!", "Uhu! Boa partida."], perdi: ["Você jogou muito bem!", "Parabéns! Essa foi sua.", "Me pegou direitinho."], bom: ["Isso!", "Olha só!", "Essa foi boa!"], ruim: ["Ai, quase!", "Escapou…", "Não foi dessa vez."]
};
export class Parceira {
    constructor(m) {
        this.m = m; this.jogar = m.jogar; this.b = null; this.fala = 0; const A = m.amigos, nome = A.nomeDe.bind(A); A.nomeDe = id => id === ELA ? this.nome : nome(id); const eu = this, esc = Quadro.prototype.escrever; if (!Quadro.prototype.comNome) { Quadro.prototype.comNome = true; Quadro.prototype.escrever = function (l) { return esc.call(this, eu.b ? l.map(x => Array.isArray(x) ? [eu.nomes(x[0]), ...x.slice(1)] : eu.nomes(x)) : l); }; }
    }
    get nome() { return this.jogar.nome === "Personagem" ? "Parceira" : this.jogar.nome; }
    get vida() { return this.jogar.vida; }
    nomes(t) { if (!this.b || typeof t !== "string") return t; const n = this.nome, N = n.toUpperCase(); return t.replace(/\b(d)o computador\b/gi, "de " + n).replace(/\bO computador\b|\bo computador\b/g, n).replace(/\bCOMPUTADOR\b/g, N).replace(/\bComputador\b/g, n).replace(/\bO mago\b|\bMago\b/g, n); }
    diz(k, id) { if (this.fala > 0) return; const t = id ? DIZ[k][id] : um(DIZ[k]); if (!t) return; this.fala = id ? 5 : 7; this.jogar.diz(t); }
    pode(b) { const J = this.jogar; return J.on && !this.m.amigos.lista.length && !this.m.real && J.luta.ele.fora <= 0 && JEITO[b.classe.id]; }

    /* ---------------- lugar dela ---------------- */
    /* x, z e giro nas medidas do bloco; y = altura */
    em(b, x, z, giro, y = 0) { const p = b.paraMundo(v.set(x, 0, z), v); this.lugar(p.x, p.z, b.rumo + giro, y); }
    lugar(x, z, giro, y = 0) { const C = this.m.casa, P = this.m.palco, g = giro - P.giro; C.grupo.position.x = x; C.grupo.position.z = z; C.altura = y ? max(.001, y - this.m.piso(C.grupo.position)) : 0; P.giroQuer = P.giro + atan2(sin(g), cos(g)); if (this.novo) { P.giro = P.giroQuer; this.novo = false; } C.atualiza(); }
    pose(k) { const V = this.vida; V.fim1(); if (V.base !== k) { V.base = k; V.posar(); } }
    gesto(k) { const V = this.vida, b = V.base; V.gesto(k); V.base = b; }
    osso(n) { const V = this.vida; return V.n ? (V.alvo.N.get(n) || {}).o : V.modelo.getObjectByName(n); }
    mao(s = new Vector3()) { const o = this.osso("Bip01_R_Hand"); return o ? o.getWorldPosition(s) : s.copy(this.m.casa.grupo.position).setY(1.1); }
    olharPara(x, z) { const g = this.m.casa.grupo.position; return atan2(x - g.x, z - g.z); }
    /* algo na mão dela, apontado para onde ela olha */
    segura(o) { if (this.coisa === o) return; if (this.coisa) this.coisa.removeFromParent(); this.coisa = o; if (o) this.m.cena.add(o); }

    /* ---------------- a cada quadro ---------------- */
    animar(dt) {
        this.fala -= dt; const p = this.m.partida; if (p !== this.p) { if (this.b) this.sair(); this.p = p; if (p && this.pode(p)) this.entrar(p); } const b = this.b; if (!b) return; if (this.m.amigos.lista.length || !this.jogar.on) return this.sair();
        try { JEITO[b.classe.id].cada(b, dt, this); } catch (e) { console.error("parceira:", e); this.sair(); return; } if (this.coisa) { const P = this.m.palco; this.mao(this.coisa.position); this.coisa.rotation.set(0, P.giro + PI, 0); }
    }
    entrar(b) { const C = this.m.casa, V = this.vida; this.b = b; this.novo = true; this.t = 0; V.lugar("fica"); V.fim1(); C.fixado = C.naMesa = true; const J = JEITO[b.classe.id]; if (J.entra) J.entra(b, this); /* o que já estava escrito com o nome antigo */ for (const k of ["kP", "marca"]) if (typeof b[k] === "string") b[k] = ""; for (const f of ["escrever", "pintar"]) if (typeof b[f] === "function") { b[f](); break; } this.fala = 0; clearTimeout(this.tf); this.tf = setTimeout(() => { if (this.b === b) this.diz("comeca", b.classe.id); }, 700); }
    sair() { const b = this.b, C = this.m.casa, V = this.vida, J = JEITO[b.classe.id]; this.b = null; this.segura(null); try { if (J.sai) J.sai(b, this); if (b.outros && b.outros.has && b.outros.has(ELA)) b.amigoSaiu({ id: ELA }); if (b.juntos && b.juntos.has(ELA)) b.amigoSaiu({ id: ELA }); } catch (e) { console.error("parceira:", e); } C.fixado = C.naMesa = false; C.altura = 0; V.base = "parado"; V.fim1(); V.posar(); C.chamar(1.5); }
    /* fim de partida: ela comemora ou dá os parabéns, uma vez */
    acabou(k, venceu) { if (this.fim === k) return; this.fim = k; if (k === null) return; this.fala = 0; if (venceu === undefined) return; this.gesto(venceu ? "comemorar" : "acenar"); this.diz(venceu ? "venci" : "perdi"); }
    placarDela(b, t) { b.receber({ k: "pts", t: String(t) }, ELA); }

    /* a pessoa pediu por voz: leva até o jogo e começa */
    convida(k) { const J = this.m, b = J.blocos.find(b => !b.classe.fixo && b.jogar && (b.classe.id === k || b.classe.nome.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "") === k)); if (!b || J.partida || J.painelAberto && J.painel(null)) return false; J.irPara(b); J.conferirLado(); setTimeout(() => { if (!J.partida) b.jogar(); }, 350); return true; }
}

/* mesas: ela do outro lado, estica a mão a cada jogada dela */
const mesa = (x, z, gesto) => ({
    entra(b, P) { P.n = b.hist ? b.hist.length : 0; P.fim = null; P.pose("parado"); },
    cada(b, dt, P) { P.em(b, x, z * (b.s || 1), b.s < 0 ? PI : 0); const n = b.hist.length; if (n !== P.n) { if (n > P.n && b.e.v === b.cor && !b.acabou) P.gesto(gesto); P.n = n; } P.acabou(b.acabou ? b.acabou.t : null, b.acabou ? b.acabou.venceu ? false : /venceu/.test(b.acabou.t) ? true : undefined : undefined); }
});
/* na sela: o quadril fica sempre na mesma altura, seja ela alta ou baixa */
function montada(P, x, z, a, sobe = 0) { P.pose("cavalgar"); P.lugar(x, z, a, P.sela || NA_SELA.y); const o = P.osso("Bip01"); if (o) { o.getWorldPosition(w); P.sela = max(.1, min(1.6, (P.sela || NA_SELA.y) + (1.56 + sobe - w.y) * .25)); } }
const JEITO = {
    xadrez: mesa(0, -.8, "mover_peca"), dama: mesa(0, -.8, "mover_peca"),
    sinuca: {
        entra(b, P) { P.fim = null; P.dela = false; },
        cada(b, dt, P) { /* na vez dela, atrás da bola branca; na da pessoa, olhando do canto */ const J = b.J, t = b.dela && b.dela.t; if (t && !P.dela) { P.dela = true; P.gesto("tacada"); const c = J.b[0], d = t.d; P.onde = null; if (c && d) { /* sai da mesa para trás, até a beirada */ let k = .5, x, z; do { k += .1; x = d[0] * k - c[0]; z = d[1] * k - c[1]; } while (k < 4 && Math.abs(x) < .98 && Math.abs(z) < 1.55); P.onde = [x, z, atan2(-d[0], -d[1])]; } } if (!b.dela && !b.sim) P.dela = false; const o = P.dela && P.onde || [-1.25, -1.7, .75]; P.em(b, ...o); P.acabou(J.fim === null ? null : "f" + J.n, J.fim === null ? undefined : J.fim !== b.lado); }
    },
    duelo: {
        /* ela no lugar do mago: a conta da luta é a mesma, o corpo é o dela */
        entra(b, P) { P.fim = null; b.mg.modelo.visible = false; if (b.mg.mancha) b.mg.mancha.visible = false; b.mg.mao = (l, s = new Vector3()) => P.mao(s); P.pose("duelar"); },
        cada(b, dt, P) { P.em(b, b.mx, -2.7 * b.s, b.s > 0 ? 0 : PI, .035); const q = b.mente; P.pose(b.fase === "duelo" && q && q.p ? "duelar" : "parado"); P.acabou(b.fase === "fim" ? "f" + b.vit + "," + b.der : null, b.fase === "fim" ? b.ele.vida > 0 : undefined); },
        sai(b) { b.mg.modelo.visible = true; if (b.mg.mancha) b.mg.mancha.visible = true; delete b.mg.mao; }
    },
    corrida: {
        entra(b, P) { P.fim = null; },
        cada(b, dt, P) { const r = b.rivais[0]; if (!r) return P.lugar(30.6, -4.4, PI / 2); r.nome = P.nome; r.b.modelo.visible = false; if (r.b.mancha) r.b.mancha.visible = false; const m = r.m; montada(P, m.x + sin(m.a) * NA_SELA.z, m.z + cos(m.a) * NA_SELA.z, m.a); const l = b.fase === "fim" ? b.ordem() : null; P.acabou(l ? "f" + b.meuFim : null, l ? l[0].eu ? false : l[0].nome === P.nome ? true : undefined : undefined); }
    },
    cavalo: { cada(b, dt, P) { const m = b.m; montada(P, m.x - sin(m.a) * .52, m.z - cos(m.a) * .52, m.a, .03); } },
    boliche: {
        entra(b, P) { P.fim = null; P.est = "espera"; P.t = 0; P.meus = []; b.receber({ k: "entra", b: [] }, ELA); },
        /* ela lança pela mesma física; o jogo mostra e ela só conta os pinos */
        cada(b, dt, P) {
            const J = P.m, bom = BOA[b.nivel] ?? .55; if (b.fim && quadros(P.meus).atual === 10 && !b.sim) { const a = quadros(b.bolas).total, e = quadros(P.meus).total; P.acabou("f" + a + "," + e, a === e ? undefined : e > a); P.em(b, -1.15, 2.55, PI); return; } if (!b.bolas.length && P.meus.length > 2 && !b.fim) { P.meus = []; P.fim = null; b.receber({ k: "entra", b: [] }, ELA); } const vez = b.vezDe() === ELA && b.espera <= 0 && b.desce >= 1;
            if (P.est === "espera") { P.em(b, -1.15, 2.55, PI); if (vez && !b.sim) { if ((P.t += dt) > .9) { P.est = "lanca"; P.t = 0; P.gesto("lancar_bola"); } } else P.t = 0; }
            else if (P.est === "lanca") { P.t += dt; P.em(b, .42, 1.6 - min(1, P.t / .7) * .8, PI); if (P.t > .8) { const e = b.empe, spare = e !== TODOS, alvo = spare ? b.pinos.filter((p, i) => e >> i & 1).reduce((s, p, i, l) => s + p.position.x / l.length, 0) : um([-.05, .05]); b.receber({ k: "lanca", p: e, l: { x: max(-.4, min(.4, alvo + entre(-1, 1) * (1 - bom) * .3)), g: entre(-1, 1) * (1 - bom) * .03, v: entre(6, 8.2), e: 0 } }, ELA); P.est = "rola"; P.S = b.sim; P.de = e; } }
            else { P.em(b, .42, .8, PI); const S = P.S; if (!S || S.acabou || !b.sim) { const m = S ? sobrou(S) : P.de, n = quantos(P.de & ~m), a = quadros(P.meus).atual; P.meus.push(n); const f = quadros(P.meus).q[a].m.slice(-1)[0], bom = f === "X" || f === "/"; const t = f === "X" ? "strike!" : f === "/" ? "spare!" : n + (n === 1 ? " pino." : " pinos."); b.receber({ k: "fez", b: P.meus.slice(), p: quadros(P.meus).cheio || quadros(P.meus).atual !== a ? TODOS : m, t }, ELA); P.gesto(bom ? "comemorar" : n < 3 ? "nao" : "sim"); if (bom) J.som.festa(); P.diz(bom ? "bom" : "ruim"); P.est = "espera"; P.t = -.8; } }
        }
    },
    basquete: {
        entra(b, P) { P.fim = null; P.pts = 0; P.t = 1; P.voa = null; P.placarDela(b, 0); },
        cada(b, dt, P) {
            const livres = PONTOS.map((s, i) => i).filter(i => i !== b.lugar); if (P.de === undefined || P.de === b.lugar && !P.vai) P.de = um(livres); const s = PONTOS[P.de], f = frente(s); P.em(b, s[0], s[1], atan2(f[0], f[2]), .04); if (b.fase === "espera" && P.pts) { P.pts = 0; P.fim = null; P.placarDela(b, 0); }
            if (P.voa) { const x = P.voa.b; if (x.fez && !P.voa.foi) { P.voa.foi = true; P.pts += vale(s) + (x.tocou ? 0 : 1); P.placarDela(b, P.pts); P.gesto("comemorar"); P.diz("bom"); } if (x.t > 2.2 || x.fez && x.t > 1.6) { if (!P.voa.foi) P.diz("ruim"); P.voa = null; P.de = um(livres); } } else if (b.fase === "vale" && !P.vai && (P.t -= dt) <= 0) { P.vai = .5; P.gesto("arremessar"); }
            if (P.vai && (P.vai -= dt) <= 0) { P.vai = 0; P.t = entre(1, 2); const erro = random() < BOA[b.nivel] ? .012 : .09, p = [s[0] + f[0] * .2, 2.05, s[1] + f[2] * .2], l = arremessoDe(p, f, 1 + entre(-erro, erro), entre(-erro, erro)); b.receber({ k: "bola", p: l.p, v: l.v }, ELA); const o = b.bolas.find(o => o.b && o.b.t === 0 && o.feito); if (o) P.voa = { b: o.b }; }
            P.acabou(b.fase === "fim" ? "f" + b.pontos : null, b.fase === "fim" && P.pts !== b.pontos ? P.pts > b.pontos : undefined);
        }
    },
    ritmo: {
        entra(b, P) { P.fim = null; P.acerto = 0; P.te = 0; P.placarDela(b, 0); },
        cada(b, dt, P) {
            P.em(b, -1.45, 1.35, PI * .8); const toca = b.fase === "toca"; if (toca && P.vida.agora !== "dancar" && !P.vida.estado) P.gesto("dancar"); if (!toca) { if (b.fase !== "fim") P.acerto = 0; } else if ((P.te += dt) > .5) { P.te = 0; const t = (performance.now() - b.t0) / 1000, n = b.notas.filter(x => x.t < t).length; if (!P.acerto) P.acerto = min(.98, .42 + BOA[b.nivel] * .5 + entre(-.08, .1)); P.pts = round(n / max(1, b.notas.length) * P.acerto * 10000); P.placarDela(b, String(P.pts).replace(/\B(?=(\d{3})+$)/g, ".")); }
            P.acabou(b.fase === "fim" ? "f" + b.total : null, b.fase === "fim" ? P.pts > b.total : undefined);
        }
    },
    estande: {
        entra(b, P) { P.fim = null; P.pts = 0; P.t = 1.5; P.placarDela(b, 0); P.segura(arma(primeira())); P.pose("mirar"); },
        cada(b, dt, P) {
            P.em(b, 1.9, .7, PI); if (b.t > 45 && P.pts) { P.pts = 0; P.fim = null; P.placarDela(b, 0); } if (!b.fim && b.t <= 45 && (P.t -= dt) <= 0) { P.t = entre(1.3, 2.3); const l = b.alvos.filter(a => a.k > .7 && !a.caiu && a.quer), J = P.m; J.som.nota(180, 60, .12, "square", .07); J.som.sopro(1800, .1, .16); if (l.length > 1 && random() < BOA[b.nivel ?? "medio"] + .1) { const a = um(l); a.caiu = true; a.quer = 0; a.tomba = .5; b.paraMundo(w.set(a.x, a.g.position.y, a.z), w); J.arsenal.fx.rastro(P.mao(v), w); P.pts += um([5, 7, 9, 10]); P.placarDela(b, P.pts); } }
            P.acabou(b.fim ? "f" + b.pts : null, b.fim && P.pts !== b.pts ? P.pts > b.pts : undefined);
        }
    },
    batalha: { entra(b, P) { luta(P); }, cada(b, dt, P) { P.acabou(b.fase === "ganhou" || b.fase === "perdeu" ? b.fase : null, b.fase === "ganhou" ? true : undefined); lutar(b, dt, P, b.gs.filter(g => g.vivo && g.est !== "cai" && g.est !== "chega").map(g => ({ p: b.paraMundo(new Vector3(g.x, 1.2, g.z)), bate: d => b.acertar(g, d) })), 16); } },
    invasao: { entra(b, P) { luta(P); }, cada(b, dt, P) { P.acabou(b.fase === "ganhou" || b.fase === "perdeu" ? b.fase : null, b.fase === "ganhou" ? true : undefined); lutar(b, dt, P, b.h ? b.zs.filter(z => z.clip !== "cai" && !(z.clip === "nasce" && z.q < .6)).map(z => ({ p: b.h.cabeca(z), bate: d => { if (b.comanda) b.apanha(z, d, false, null); } })) : [], 45); } },
    roda: { cada(b, dt, P) { if (b.cab === undefined) return; const [x, y] = b.lugarDe(b.cab); P.em(b, x + .42, -.32, atan2(sin(b.yaw || 0), cos(b.yaw || 0)) * .3, y - 1.95); } },
    cinema: { entra(b, P) { P.pose("sentar_cadeira"); }, cada(b, dt, P) { P.em(b, -.33, -.42, PI, .02); } }
};
/* lado a lado com a pessoa, atirando no mais perto */
function luta(P) { P.fim = null; P.t = 1.5; P.m.casa.fixado = P.m.casa.naMesa = false; P.segura(arma(primeira())); P.pose("mirar"); const j = P.m.jogador; P.lugar(...vaga(j), j.rumo + PI); }
/* o lugar dela: um passo à direita da pessoa, fora da mira */ const vaga = j => [j.pos.x + cos(j.rumo) * 1.7 - sin(j.rumo) * .2, j.pos.z - sin(j.rumo) * 1.7 - cos(j.rumo) * .2];
function lutar(b, dt, P, l, dano) {
    const J = P.m, g = J.casa.grupo.position, j = J.jogador, V = P.vida; let m = null, D = 15; for (const x of l) { const d = hypot(x.p.x - g.x, x.p.z - g.z); if (d < D) { D = d; m = x; } } const [vx, vz] = vaga(j), longe = hypot(vx - g.x, vz - g.z);
    if (longe > 10) { P.novo = true; P.lugar(vx, vz, j.rumo + PI); } else if (longe > 2.4 && !V.alvoAnda) { const F = J.casa.fixo.position; V.ir(vx - g.x - F.x, vz - g.z - F.z, 2.8); }
    if (P.coisa) P.coisa.visible = !V.alvoAnda; if (V.alvoAnda) return; P.pose("mirar"); if (!m) return; const P3 = J.palco, a = P.olharPara(m.p.x, m.p.z) - P3.giro; P3.giroQuer = P3.giro + atan2(sin(a), cos(a)); if ((P.t -= dt) > 0) return; P.t = entre(1, 1.7); J.som.nota(180, 60, .12, "square", .05); J.som.sopro(1800, .1, .12); J.arsenal.fx.rastro(P.mao(v), m.p); if (random() < .75) m.bate(dano);
}
