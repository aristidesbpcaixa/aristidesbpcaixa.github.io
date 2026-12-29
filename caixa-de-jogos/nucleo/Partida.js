/* =====================================================================
   caixa de jogos — nucleo/Partida.js
   Classe mãe dos blocos que são jogos: começar, sair, nível, câmera e toque na mesa. Serve para qualquer jogo.
   Quem herda define: montar(), aoComecar(), aoSair() e, se quiser, dono (dedo e teclado), acoesPartida(), olhar(dt).
   ===================================================================== */
import { Vector3, Vector2, Raycaster, MathUtils } from "three";
import { Bloco } from "cj/Bloco";
const v = new Vector3(), w = new Vector3(), rc = new Raycaster();
export const NIVEIS = ["facil", "medio", "dificil"], NOMES = { facil: "fácil", medio: "médio", dificil: "difícil" };

export class Partida extends Bloco {
    static lugar = [0, 1];       /* onde a pessoa fica ao jogar: [x, z], olhando para -z */
    static lugarVR = null;       /* o mesmo no VR, se for outro */
    static mostraCorpo = false;  /* o personagem aparece durante a partida (fora do VR)? */
    static livre = false;        /* a pessoa anda durante a partida (batalha)? A câmera e os controles continuam os de sempre */
    static armado = false;       /* a arma do estande continua na mão neste jogo? this.semTiro = true segura os tiros */
    static mira = false;         /* mostra o pontinho da mira no meio da tela? */
    constructor(jogo) { super(jogo); this.dentro = false; this.nivel = "facil"; this.olha = { p: new Vector3(), alvo: new Vector3(), k: 5 }; this.juntos = new Map(); }
    get ocupado() { return this.dentro; }
    get chao() { return 0; }
    textoNivel() { return "Nível: " + NOMES[this.nivel]; }
    trocarNivel() { this.nivel = NIVEIS[(NIVEIS.indexOf(this.nivel) + 1) % 3]; this.jogo.salvar(); this.jogo.aviso(this.textoNivel() + "."); }
    lerNivel(d) { if (NIVEIS.includes(d && d.nivel)) this.nivel = d.nivel; }

    acoes(p) { const a = this.classe.area; return p.x > a.x0 - .9 && p.x < a.x1 + .9 && p.z > a.z0 - .5 && p.z < a.z1 + .9 ? [{ texto: this.convite(), faz: () => this.jogar() }] : []; }
    convite() { return "Jogar " + this.classe.nome.toLowerCase(); }
    /* onde a pessoa fica: [x, z, giro] */
    assento() { return this.jogo.emVR && this.classe.lugarVR || this.classe.lugar; }
    jogar() {
        const J = this.jogo; if (J.partida || this.dentro) return false; J.partida = this; this.dentro = true; const l = this.assento(); J.jogador.preso = !J.emVR && !this.classe.livre; J.jogador.ir(this.paraMundo(v.set(l[0], this.chao, l[1])), this.rumo + (l[2] || 0));
        if (!J.emVR && !this.classe.livre) { J.controles.dono = this.dono(); J.jogador.olha = this.olha; J.jogador.pose = this.pose ? dt => this.pose(dt) : null; J.jogador.corpo.visible = this.classe.mostraCorpo; this.olhar(0); J.jogador.vista.copy(this.olha.alvo); } this.aoComecar(); return true;
    }
    sair() { if (!this.dentro) return; const J = this.jogo; this.dentro = false; J.partida = null; J.jogador.preso = false; J.jogador.olha = J.jogador.pose = null; J.jogador.corpo.visible = !J.emVR; J.controles.dono = null; J.placar(null); this.aoSair(); if (J.painelAberto) J.painel(null); this.contar(null); J.salvar(); }
    /* jogos em que cada um faz os seus pontos: contar(texto) mostra os meus aos amigos; os deles ficam em juntos (id -> texto) e em celasAmigos() */
    contar(t) { if (t === this.contado) return; this.contado = t; this.mandar({ k: "pts", t }); }
    celasAmigos() { return [...this.juntos].map(([id, t]) => ({ m: this.jogo.amigos.nomeDe(id), t })); }
    amigoEntrou(p) { if (this.contado) this.mandar({ k: "pts", t: this.contado }, p.id); }
    amigoSaiu(p) { if (this.juntos.delete(p.id)) this.mudouPontos(); }
    receber(m, de) { if (m.k === "pts") { if (typeof m.t === "string") this.juntos.set(de, m.t.slice(0, 24)); else this.juntos.delete(de); this.mudouPontos(); } }
    mudouPontos() { }
    dono() { return { baixo() { }, move() { }, cima() { }, tecla: () => false }; }
    aoComecar() { } aoSair() { } olhar() { }
    /* chamar no começo de animar(): câmera, e sair sozinho se a pessoa foi embora no VR */
    vigiar(dt) { if (!this.dentro) return; const J = this.jogo; if (!J.emVR && !this.classe.livre) return this.olhar(dt); this.paraLocal(J.jogador.pos, v); const a = this.classe.area; if (v.x < a.x0 - 1.6 || v.x > a.x1 + 1.6 || v.z < a.z0 - 1.6 || v.z > a.z1 + 1.6) this.sair(); }
    /* câmera nas medidas do bloco */
    camera(p, alvo, k = 5) { this.paraMundo(this.olha.p.set(...p), this.olha.p); this.paraMundo(this.olha.alvo.set(...alvo), this.olha.alvo); this.olha.k = k; }
    /* distância para caber uma largura (e uma altura) na tela */
    distancia(larg, alt = 0) { const c = this.jogo.camera, t = Math.tan(MathUtils.degToRad(c.fov) / 2); return Math.max(larg / 2 / (t * c.aspect), alt / 2 / t); }
    /* ponto do bloco, na altura y, embaixo do dedo ou do raio da mão */
    noPlano(e, y) { rc.setFromCamera(new Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), this.jogo.camera); return this.raioNoPlano(rc.ray.origin, rc.ray.direction, y); }
    raioNoPlano(o, d, y) { const a = this.paraLocal(o, new Vector3()), b = this.direcaoLocal(d, w); if (b.y > -.02) return null; const t = (y - a.y) / b.y; return t > 0 ? { x: a.x + b.x * t, z: a.z + b.z * t, d: t } : null; }
}
