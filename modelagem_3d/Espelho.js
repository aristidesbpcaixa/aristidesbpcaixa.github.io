/* =====================================================================
   modelagem_3d — Espelho.js
   O espelho do salão. Reflete de verdade as paredes e as pessoas quando se chega perto, e abre o editor de NPC: o ateliê do jogo, mas o que se faz ali nunca muda o personagem da pessoa (só se ela pedir "Usar em mim").
   A moldura é do castelo (Castelo.js); aqui ficam o vidro e os botões. Nos óculos o vidro só mostra o nome: seriam mais duas imagens por quadro.
   ===================================================================== */
import { HalfFloatType, Matrix4, Mesh, PerspectiveCamera, Plane, PlaneGeometry, ShaderMaterial, Vector3, Vector4, WebGLRenderTarget } from "three"; import { Bloco } from "abpvr/Bloco"; import { LEVE } from "abpvr/Leve"; import { Quadro } from "abpvr/Modelar";
const { hypot, abs, PI } = Math, W = 1.5, H = 2.2, MEIO = 1.22, v = new Vector3(), w = new Vector3(), n = new Vector3();
export class Espelho extends Bloco {
    static id = "espelho"; static nome = "Espelho"; static fixo = true; static semPlaca = true; static limite = 1; static descricao = "Editor de NPC"; static area = { x0: -.95, x1: .95, z0: -.1, z1: .25 };
    async montar() {
        const k = LEVE ? 256 : 640; this.rt = new WebGLRenderTarget(k, Math.round(k * H / W), { type: HalfFloatType, samples: LEVE ? 0 : 4 }); this.cam = new PerspectiveCamera(); this.M = new Matrix4(); this.uni = { t: { value: this.rt.texture }, M: { value: this.M }, liga: { value: 0 } };
        this.vidro = new Mesh(new PlaneGeometry(W, H), new ShaderMaterial({ uniforms: this.uni, vertexShader: "uniform mat4 M;varying vec4 q;varying vec2 u;void main(){u=uv;q=M*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform sampler2D t;uniform float liga;varying vec4 q;varying vec2 u;void main(){vec3 a=mix(vec3(.035,.045,.06),vec3(.12,.15,.19),smoothstep(.2,.9,u.y*.7+u.x*.3));if(liga>0.)a=mix(a,texture2DProj(t,q).rgb*vec3(.93,.98,1.),liga);gl_FragColor=vec4(a,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" })); this.vidro.position.set(0, MEIO, .02); this.raiz.add(this.vidro);
        this.placa = new Quadro(1.3, .2, { px: 720, fundo: "#2a170c", tinta: "#f0cf94", brilho: .35 }); this.placa.escrever(["EDITOR DE NPC"]); this.placa.position.set(0, .3, .05); this.raiz.add(this.placa); this.t = 0; this.jogo.cenario.vindo.then(() => { this.raiz.updateMatrixWorld(true); });
    }
    acoes(p) { return !this.jogo.real && hypot(p.x, p.z) < 3.2 ? [{ texto: "Editar NPCs", faz: () => this.abrir() }] : []; }
    abrir() {
        const J = this.jogo, A = J.blocos.find(b => b.classe.id === "atelie"); if (!A) return J.aviso("O editor está em conserto."); if (J.partida) return; if (!A.doEspelho) { /* só uma vez: o ateliê aprende a trabalhar para o espelho */ A.doEspelho = true; const sai = A.aoSair, vira = A.virar, som = A.salvarNpc;
            A.aoSair = function () { if (this.espelho && !this.editando) { this.mexido = false; this.virou = true; } const a = J.aviso, foi = this.espelho && !this.salvou; if (foi) J.aviso = () => { }; try { sai.call(this); } finally { if (foi) delete J.aviso; } this.espelho = false; }; A.virar = function (x, editar) { if (!editar) this.espelho = false; return vira.call(this, x, editar); }; A.salvarNpc = async function (...a) { this.salvou = true; return som.apply(this, a); }; }
        J.largar(); if (!A.jogar()) return; A.espelho = true; A.salvou = false; A.npc = null; A.aba = "npc"; A.perto = false; A.desenhar(); J.aviso("Aqui você cria e edita NPCs. O seu personagem não muda.");
    }
    mira(o, d) { this.paraMundo(v.set(0, MEIO, .02), v); n.set(0, 0, 1).applyQuaternion(this.raiz.quaternion); const a = d.dot(n); if (a > -.02) return null; const t = w.copy(v).sub(o).dot(n) / a; if (t < 0 || t > 6) return null; const p = this.paraLocal(w.copy(o).addScaledVector(d, t), w); return abs(p.x) < W / 2 && abs(p.y - MEIO) < H / 2 ? t : null; }
    tocado(r) { if (this.jogo.partida || this.mira(r.ray.origin, r.ray.direction) === null || !this.acoes(this.paraLocal(this.jogo.jogador.pos, v)).length) return false; this.abrir(); return true; }
    apontado(h) { return this.jogo.partida || this.jogo.real ? null : this.mira(h.origem, h.aponta); }
    pegar(h) { if (this.apontado(h) === null || !this.acoes(this.paraLocal(this.jogo.jogador.pos, v)).length) return null; this.abrir(); const x = () => { }; return { mexer: x, soltar: x, perdeu: x }; }
    animar(dt) {
        const J = this.jogo, p = this.paraLocal(J.jogador.pos, v), d = hypot(p.x, p.z), perto = !J.emVR && !J.real && this.raiz.visible && d < (LEVE ? 4 : 7) && p.z > 0; this.uni.liga.value += ((perto ? 1 : 0) - this.uni.liga.value) * Math.min(1, dt * 5); if (!perto) return; this.t++; if (LEVE && this.t % 2) return; this.refletir();
    }
    /* a mesma conta do Reflector do three.js: uma câmera do outro lado do vidro */
    refletir() {
        const J = this.jogo, r = J.renderizador, c = J.camera, V = this.vidro, u = this.cam, onde = new Vector3().setFromMatrixPosition(V.matrixWorld), olho = new Vector3().setFromMatrixPosition(c.matrixWorld), G = new Matrix4().extractRotation(V.matrixWorld), N = new Vector3(0, 0, 1).applyMatrix4(G), a = onde.clone().sub(olho); if (a.dot(N) > 0) return; a.reflect(N).negate().add(onde); G.extractRotation(c.matrixWorld); const alvo = new Vector3(0, 0, -1).applyMatrix4(G).add(olho), b = onde.clone().sub(alvo).reflect(N).negate().add(onde);
        u.position.copy(a); u.up.set(0, 1, 0).applyMatrix4(G).reflect(N); u.lookAt(b); u.near = c.near; u.far = 40; u.updateMatrixWorld(); u.projectionMatrix.copy(c.projectionMatrix); this.M.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(u.projectionMatrix).multiply(u.matrixWorldInverse).multiply(V.matrixWorld);
        const pl = new Plane().setFromNormalAndCoplanarPoint(N, onde).applyMatrix4(u.matrixWorldInverse), k = new Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = u.projectionMatrix.elements, q = new Vector4((Math.sign(k.x) + P[8]) / P[0], (Math.sign(k.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); k.multiplyScalar(2 / k.dot(q)); P[2] = k.x; P[6] = k.y; P[10] = k.z + 1 - .003; P[14] = k.w; u.projectionMatrixInverse.copy(u.projectionMatrix).invert();
        /* no modo leve, só paredes e pessoas */ const volta = []; if (LEVE) for (const x of J.blocos) if (x.raiz.visible && x.classe.id !== "atelie" && !x.classe.npc) { x.raiz.visible = false; volta.push(x.raiz); } V.visible = false; const t = r.getRenderTarget(), s = r.shadowMap.autoUpdate, tom = r.toneMapping; r.shadowMap.autoUpdate = false; r.toneMapping = 0; r.setRenderTarget(this.rt); r.render(J.cena, u); r.setRenderTarget(t); r.toneMapping = tom; r.shadowMap.autoUpdate = s; V.visible = true; for (const o of volta) o.visible = true;
    }
}
