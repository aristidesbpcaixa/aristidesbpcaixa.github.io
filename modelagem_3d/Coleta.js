/* =====================================================================
   modelagem_3d — Coleta.js
   Colher e pescar na área de fora, como na Sala de Magia: minério na mina, cogumelos no bosque, ervas no jardim, plantas e peixes no lago.
   Minério pede três golpes. O que foi colhido volta em 90 segundos. Tudo fica na mochila (guardada com os jogos). Cada pessoa colhe o seu.
   Os desenhos são peças do castelo (Castelo.js: coleta); aqui só somem e voltam.
   ===================================================================== */
import { CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, Vector3 } from "three"; import { Bloco } from "abpvr/Bloco";
const { hypot, random, max, sin } = Math, VOLTA = 90, MIN = ["ferro", "prata", "ouro", "safira", "ametista"], NOME = { ferro: "ferro", prata: "prata", ouro: "ouro", safira: "safira", ametista: "ametista", cogumelo: "cogumelo vermelho", azulado: "cogumelo azul", dourado: "cogumelo dourado", roxo: "cogumelo roxo", erva: "erva do jardim", ninfeia: "planta de água", peixe: "peixe" }, PIER = [0, 49.2], BOIA = [.4, 52.2], v = new Vector3();
export class Coleta extends Bloco {
    static id = "coleta"; static nome = "Colher e pescar"; static fixo = true; static semPlaca = true; static limite = 1; static descricao = "Mina, bosque, jardim e lago"; static area = { x0: -.01, x1: .01, z0: 490, z1: 490.02 };
    constructor(jogo) { super(jogo); this.moc = {}; this.pesca = null; try { const m = JSON.parse(localStorage.getItem("modelagem_jogo_mochila")); for (const k in NOME) if (m && m[k] > 0) this.moc[k] = Math.min(999, m[k] | 0); } catch (e) { } }
    async montar() {
        this.l = this.jogo.cenario.coleta.map(({ m, d: [t, x, z] }) => { m.matrixAutoUpdate = true; return { t, x, z, m, falta: 0, golpes: 0, bate: 0, r: t === "ninfeia" ? 3.3 : 2.1 }; }); const g = this.boia = new Group(), a = new Mesh(new SphereGeometry(.09, 12, 10), new MeshStandardMaterial({ color: 0xc83a30, roughness: .5 })), b = new Mesh(new CylinderGeometry(.012, .018, .2, 6), new MeshStandardMaterial({ color: 0xf0ece0 })); b.position.y = .14; g.add(a, b); g.position.set(BOIA[0], .06, BOIA[1]); g.visible = false; this.fio = new Mesh(new CylinderGeometry(.003, .003, 1, 4).rotateX(Math.PI / 2).translate(0, 0, .5), new MeshBasicMaterial({ color: 0xe8e4d8 })); this.fio.visible = false; this.raiz.add(g, this.fio);
    }
    soma(t) { this.moc[t] = Math.min(999, (this.moc[t] || 0) + 1); try { localStorage.setItem("modelagem_jogo_mochila", JSON.stringify(this.moc)); } catch (e) { } this.jogo.aviso("Na mochila: " + NOME[t] + " (" + this.moc[t] + ")."); }
    noPier(p) { return hypot(p.x - PIER[0], p.z - PIER[1]) < 1.9; }
    acoes(p) {
        if (this.jogo.real || !this.l) return []; if (this.noPier(p)) return [{ texto: !this.pesca ? "Pescar" : this.pesca.puxa ? "Puxe!" : "Recolher a linha", faz: () => this.pescar() }]; let m = null, D = 0; for (const o of this.l) { if (o.falta > 0) continue; const d = hypot(p.x - o.x, p.z - o.z) - o.r; if (d < D) { D = d; m = o; } } return m ? [{ texto: (MIN.includes(m.t) ? "Minerar " : m.t === "erva" ? "Colher " : "Pegar ") + NOME[m.t], faz: () => this.colher(m) }] : [];
    }
    opcoes() { return [{ texto: "Mochila", faz: () => this.mochila() }]; }
    mochila() { this.jogo.painel({ nome: "Mochila", faz: c => { const l = Object.keys(NOME).filter(k => this.moc[k]); for (const t of l.length ? l.map(k => NOME[k][0].toUpperCase() + NOME[k].slice(1) + ": " + this.moc[k]) : ["Vazia. Procure cogumelos no bosque, minério na mina, ervas no jardim e peixes no lago."]) { const p = document.createElement("p"); p.textContent = t; c.append(p); } } }); }
    colher(o) { if (o.falta > 0) return; const S = this.jogo.som; o.bate = .25; if (MIN.includes(o.t) && ++o.golpes < 3) { S.ferro(2200 + o.golpes * 300, .08); return this.jogo.aviso(o.golpes === 1 ? "Mais 2 golpes." : "Mais 1 golpe."); } o.golpes = 0; o.falta = VOLTA; S.nota(520, 1040, .22, "triangle", .1); this.soma(o.t); }
    pescar() { const J = this.jogo, S = J.som, P = this.pesca; if (!P) { this.pesca = { t: 2.5 + random() * 4 }; S.nota(300, 140, .3, "sine", .1); return J.aviso("Espere a boia afundar…"); } this.pesca = null; if (!P.puxa) return J.aviso("Cedo demais. Lance de novo."); S.nota(400, 900, .3, "triangle", .12); this.soma("peixe"); }
    alvo(h) { if (this.jogo.partida || this.jogo.real || !this.l) return null; let m = null; for (const o of this.l) { if (o.falta > 0) continue; v.set(o.x, .3, o.z); if (h.pinca.distanceTo(v) < .5) return { o, d: .01 }; v.sub(h.origem); const d = v.dot(h.aponta); if (d > 0 && d < 3.4 && v.lengthSq() - d * d < .12 && (!m || d < m.d)) m = { o, d }; } return m; }
    apontado(h) { const a = this.alvo(h); return a ? a.d : null; }
    pegar(h) { const a = this.alvo(h); if (a) this.colher(a.o); else if (!this.jogo.partida && !this.jogo.real && this.noPier(this.jogo.jogador.pos)) this.pescar(); else return null; h.vibrar(.6, 40); const n = () => { }; return { mexer: n, soltar: n, perdeu: n }; }
    animar(dt, t) {
        if (!this.l) return; for (const o of this.l) { if (o.falta > 0) o.falta -= dt; o.bate = max(0, o.bate - dt); const k = o.falta > 0 ? max(0, 1 - o.falta) : 1; o.m.visible = k > 0; if (!k || k === 1 && !o.bate && o.ok) continue; const s = k * (1 + .5 * sin(o.bate * 40) * o.bate); o.m.scale.setScalar(s); o.m.position.set(o.x * (1 - s), 0, o.z * (1 - s)); o.ok = k === 1 && !o.bate; }
        const P = this.pesca; this.boia.visible = this.fio.visible = !!P; if (!P) return; if (!this.noPier(this.jogo.jogador.pos) || this.jogo.partida) { this.pesca = null; return; } if ((P.t -= dt) <= 0) { if (!P.puxa) { P.puxa = true; P.t = 1.8; this.jogo.som.nota(220, 110, .2, "sine", .16); this.jogo.aviso("Puxe!"); for (const h of this.jogo.maos.lista) if (h.ativa) h.vibrar(.8, 160); } else { this.pesca = null; return this.jogo.aviso("O peixe escapou. Lance de novo."); } } this.boia.position.y = P.puxa ? -.08 : .06 + .02 * sin(t * 2.4); const f = this.fio; f.position.set(.5, 1.5, 49.9); f.lookAt(this.boia.position); f.scale.z = f.position.distanceTo(this.boia.position);
    }
}
