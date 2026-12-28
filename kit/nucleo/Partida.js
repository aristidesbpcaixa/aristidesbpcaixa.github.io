/* =====================================================================
   kit — nucleo/Partida.js
   Classe mãe dos blocos que são jogos: começar, sair, botões presos num poste, nível, câmera e toque na mesa. Serve para qualquer jogo.
   Quem herda define: montar(), aoComecar(), aoSair() e, se quiser, dono (dedo e teclado), acoesPartida(), olhar(dt).
   ===================================================================== */
import { Vector3, Vector2, Raycaster, MathUtils } from "three";
import { Bloco } from "kit/Bloco"; import { Modelo, madeira, metal } from "kit/Modelar";
const v = new Vector3(), w = new Vector3(), rc = new Raycaster();
export const NIVEIS = ["facil", "medio", "dificil"], NOMES = { facil: "FÁCIL", medio: "MÉDIO", dificil: "DIFÍCIL" };

export class Partida extends Bloco {
    static lugar = [0, 1];       /* onde a pessoa fica ao jogar: [x, z], olhando para -z */
    static lugarVR = null;       /* o mesmo no VR, se for outro */
    static mostraCorpo = false;  /* o personagem aparece durante a partida (fora do VR)? */
    constructor(jogo) { super(jogo); this.dentro = false; this.nivel = "facil"; this.olha = { p: new Vector3(), alvo: new Vector3(), k: 5 }; }
    get ocupado() { return this.dentro; }
    get chao() { return 0; }
    /* poste de madeira com os botões vermelhos, de cima para baixo */
    poste(x, z, botoes, giro = 0) {
        const m = new Modelo(), mad = madeira("#4a2c18", "#1c0d06", { s: 23 }), fer = metal(0x8c9096, .35), alt = .42 + botoes.length * .24; m.caixa(mad, 0, .03, 0, .4, .06, .34, .02).caixa(mad, 0, alt / 2, 0, .32, alt, .12, .015).caixa(fer, 0, alt + .008, 0, .34, .016, .14, .005).caixa(fer, 0, .068, 0, .34, .014, .14, .004);
        const g = m.pronto(); g.position.set(x, 0, z); g.rotation.y = giro; this.raiz.add(g); const c = Math.cos(giro), s = Math.sin(giro); this.obstaculos.push([x - .2, x + .2, z - .17, z + .17]);
        return botoes.map(([t, f], i) => this.botao(t, x + s * .078, alt - .16 - i * .24, z + c * .078, f, giro));
    }
    /* os três botões de sempre. extra = botões do jogo, no meio */
    posteJogo(x, z, extra = [], giro = 0) { const l = this.poste(x, z, [["JOGAR", () => this.dentro ? this.sair() : this.jogar()], ...extra, ["GUARDAR", () => { if (this.dentro) this.jogo.aviso("Saia do jogo antes de guardar."); else this.jogo.recolher(this); }]], giro); this.bJogar = l[0]; return l.slice(1, -1); }
    textoNivel() { return "NÍVEL: " + NOMES[this.nivel]; }
    trocarNivel() { this.nivel = NIVEIS[(NIVEIS.indexOf(this.nivel) + 1) % 3]; if (this.bNivel) this.bNivel.mudar(this.textoNivel()); this.jogo.salvar(); this.jogo.aviso("Nível " + NOMES[this.nivel].toLowerCase() + "."); }
    lerNivel(d) { if (NIVEIS.includes(d && d.nivel)) this.nivel = d.nivel; if (this.bNivel) this.bNivel.mudar(this.textoNivel()); }

    acoes(p) { const a = this.classe.area; return p.x > a.x0 - .9 && p.x < a.x1 + .9 && p.z > a.z0 - .5 && p.z < a.z1 + .9 ? [{ texto: this.convite(), faz: () => this.jogar() }] : []; }
    convite() { return "Jogar " + this.classe.nome.toLowerCase(); }
    jogar() {
        const J = this.jogo; if (J.partida || J.mao || this.dentro) return false; J.partida = this; this.dentro = true; if (this.bJogar) this.bJogar.mudar("SAIR"); const l = J.emVR && this.classe.lugarVR || this.classe.lugar; J.jogador.preso = !J.emVR; J.jogador.ir(this.paraMundo(v.set(l[0], this.chao, l[1])), this.rumo);
        if (!J.emVR) { J.controles.dono = this.dono(); J.jogador.olha = this.olha; J.jogador.pose = this.pose ? dt => this.pose(dt) : null; J.jogador.corpo.visible = this.classe.mostraCorpo; this.olhar(0); J.jogador.vista.copy(this.olha.alvo); } this.aoComecar(); return true;
    }
    sair() { if (!this.dentro) return; const J = this.jogo; this.dentro = false; J.partida = null; J.jogador.preso = false; J.jogador.olha = J.jogador.pose = null; J.jogador.corpo.visible = !J.emVR; J.controles.dono = null; J.placar(null); if (this.bJogar) this.bJogar.mudar("JOGAR"); this.aoSair(); J.salvar(); }
    dono() { return { baixo() { }, move() { }, cima() { }, tecla: () => false }; }
    aoComecar() { } aoSair() { } olhar() { }
    /* chamar no começo de animar(): câmera, e sair sozinho se a pessoa foi embora no VR */
    vigiar(dt) { if (!this.dentro) return; const J = this.jogo; if (!J.emVR) return this.olhar(dt); this.paraLocal(J.jogador.pos, v); const a = this.classe.area; if (v.x < a.x0 - 1.6 || v.x > a.x1 + 1.6 || v.z < a.z0 - 1.6 || v.z > a.z1 + 1.6) this.sair(); }
    /* câmera nas medidas do bloco */
    camera(p, alvo, k = 5) { this.paraMundo(this.olha.p.set(...p), this.olha.p); this.paraMundo(this.olha.alvo.set(...alvo), this.olha.alvo); this.olha.k = k; }
    /* distância para caber uma largura (e uma altura) na tela */
    distancia(larg, alt = 0) { const c = this.jogo.camera, t = Math.tan(MathUtils.degToRad(c.fov) / 2); return Math.max(larg / 2 / (t * c.aspect), alt / 2 / t); }
    /* ponto do bloco, na altura y, embaixo do dedo ou do raio da mão */
    noPlano(e, y) { rc.setFromCamera(new Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), this.jogo.camera); return this.raioNoPlano(rc.ray.origin, rc.ray.direction, y); }
    raioNoPlano(o, d, y) { const a = this.paraLocal(o, new Vector3()), b = this.direcaoLocal(d, w); if (b.y > -.02) return null; const t = (y - a.y) / b.y; return t > 0 ? { x: a.x + b.x * t, z: a.z + b.z * t, d: t } : null; }
}
