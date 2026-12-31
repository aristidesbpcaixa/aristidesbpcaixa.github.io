/* =====================================================================
   modelagem_3d — MundoCasa.js
   Como o personagem vive dentro do mundo dos jogos (Mundo.js). Duas peças:
     Casa        as mesmas portas de Cel.js e Vr.js, para Vida.js, Luta.js e Jogar.js: aqui elas falam com o motor do jogo. As contas deles são feitas com o personagem no zero; grupo é o lugar dele no mundo
     Anfitriao   o bloco dele: não se pega nem se guarda; dá os botões de quem chega perto, leva tiro e barra a passagem
   ===================================================================== */
import { Group, Vector3 } from "three"; import { Bloco } from "abpvr/Bloco"; import { ajustes } from "modelagem/Ajustes";
const v = new Vector3(), OLHOS = 1.6, { sin, cos, min, max, hypot, atan2 } = Math;
export class Casa {
    constructor(m) {
        this.m = m; this.mundo = true; this.grupo = new Group(); this.fixo = { position: new Vector3() }; this.apoio = { position: new Vector3() }; this.andar = { P: { rumo: 0, vista: new Vector3() } }; this.altura = 0; this.fixado = this.naMesa = false; this.espaco = { raio: 50, dentro: p => p };
        this.maos = m.maos.lista.map(h => ({ h, get on() { return m.emVR && h.ativa; }, get lado() { return h.lado; }, get usa() { return h.leva; }, get mexe() { return !!(h.ativa && h.fonte && h.fonte.hand); }, o: h.mira, j: n => { const o = h.junta.joints && h.junta.joints[n]; return o && o.visible !== false ? { p: v.setFromMatrixPosition(o.matrixWorld).clone().sub(this.grupo.position) } : null; } }));
        this.caixa = { J: { som: m.som, get partida() { return m.partida; } }, get l() { return m.blocos.filter(b => !b.classe.fixo); } };
    }
    get oculos() { return this.m.emVR; } get real() { return this.m.real; } get ativa() { return this.m.ativo; } get cena() { return this.grupo; }
    vista() { const A = this.andar.P, J = this.m.jogador; if (this.m.emVR) this.m.camera.getWorldPosition(A.vista); else A.vista.copy(J.pos).setY(J.pos.y + OLHOS); A.rumo = J.rumo; return A.vista.sub(this.grupo.position); }
    /* onde a pessoa está e onde é o meio do mapa, contados dele */
    atualiza() { const g = this.grupo.position, p = this.m.jogador.pos; g.y = this.m.piso(g) + this.altura; this.grupo.updateMatrixWorld(true); this.fixo.position.set(-g.x, -this.altura, -g.z); this.apoio.position.set(p.x - g.x, -this.altura, p.z - g.z); }
    meu() { const a = this.apoio.position; return [-a.x, -a.z]; }
    onde(x, z) { const p = this.m.jogador.pos, g = this.grupo.position; g.x = p.x + x; g.z = p.z + z; if (!this.altura && !this.jogar.naMao) { const e = this.m.anfitriao, o = e.obstaculos; e.obstaculos = []; this.m.barrar(g, .25); e.obstaculos = o; } this.atualiza(); }
    levantar(a) { this.altura = a < .02 ? 0 : min(2.6, a); this.atualiza(); }
    chamar(d) { const r = this.m.jogador.rumo; this.altura = 0; this.onde(-sin(r) * d, -cos(r) * d); this.encara(); }
    encara() { const P = this.m.palco, a = this.apoio.position, g = atan2(a.x, a.z) - P.giroQuer; P.giroQuer += atan2(sin(g), cos(g)); }
    agora(w) { return { o: w.h.origem.clone().sub(this.grupo.position), d: w.h.aponta.clone() }; }
    ponta(w) { return w.h.pinca.clone().sub(this.grupo.position); }
    vibra(w, k = .5) { if (!ajustes.vibrar) return; if (w && w.h) return w.h.vibrar(k, 40); if (navigator.vibrate) try { navigator.vibrate(30); } catch (e) { /* sem vibrar */ } }
    preso() { return false; } trazer() { } marca() { } arruma() { }
}

export const anfitriao = jogar => class Anfitriao extends Bloco {
    static id = "anfitriao"; static fixo = true; static semPlaca = true; static limite = 1; static area = { x0: -.4, x1: .4, z0: -.4, z1: .4 }; static descricao = "O personagem que você criou"; static get nome() { return jogar.nome; }
    get casa() { return this.jogo.casa; }
    animar() { const g = this.casa.grupo.position, r = this.raiz; r.position.set(g.x, 0, g.z); r.updateMatrixWorld(true); const solto = jogar.naMao || this.casa.altura > 0; if (solto !== this.solto || !this.obstaculos.length !== solto) { this.solto = solto; this.obstaculos = solto ? [] : [[-.1, .1, -.1, .1, 1.7]] /* menor que o alvo do tiro, para não ficar na frente dele */; } }
    longe() { const a = this.casa.apoio.position; return hypot(a.x, a.z); }
    acoes() {
        const L = jogar.luta, n = jogar.nome; if (L.apagado || this.longe() > 2.3) return []; if (jogar.naMao) return [{ texto: "Soltar " + n, faz: () => jogar.segurar() }]; if (L.ele.fora > 0) return [];
        const fala = { texto: "Falar com " + n, faz: () => jogar.falar() }; /* com a arma na mão os botões dela ocupam o canto */ if (this.jogo.arsenal.naMao) return [fala]; return [fala, { texto: "Dar um tapa", faz: () => jogar.tapa() }, { texto: L.duelo ? "Fazer as pazes" : "Lutar", faz: () => L.lutar(!L.duelo) }, { texto: "Segurar " + n, faz: () => jogar.segurar() }];
    }
    /* o raio nas medidas dele */
    raio(o, d) { return jogar.nele(v.copy(o).sub(this.casa.grupo.position).clone(), d); }
    tiro(o, d, max) { const r = this.raio(o, d); return !r || r.d > max ? null : { d: r.d, cor: 0xe8dccb, pegou: dano => jogar.luta.bater(dano * (r.cabeca ? 1.5 : 1), "tiro", r.cabeca) }; }
    miras() { return jogar.luta.ele.fora > 0 ? [] : [{ p: this.casa.grupo.position.clone().setY(this.casa.grupo.position.y + 1.25), r: .2 }]; }
    tocado(r) { const t = this.raio(r.ray.origin, r.ray.direction); if (!t || this.longe() > 5) return false; jogar.falar(); return true; }
    apontado(h) { if (this.armada(h)) return null; const r = this.raio(h.origem, h.aponta); return r && r.d < 4 ? r.d : null; }
    armada(h) { return this.jogo.arsenal.naMao && h.lado === "right"; }
    noCorpo(h) { const p = v.copy(h.pinca).sub(this.casa.grupo.position); return hypot(p.x, p.z) < .3 && p.y > .05 && p.y < jogar.alto + .1; }
    /* nos óculos: toque curto fala; segurar ou puxar leva */
    pegar(h) {
        if (jogar.luta.apagado || this.jogo.mao) return null; const perto = this.noCorpo(h), r = this.armada(h) ? null : this.raio(h.origem, h.aponta); if (!perto && !(r && r.d < 4)) return null; if (jogar.luta.ele.fora > 0) return { mexer() { }, soltar() { } };
        const C = this.casa, t0 = this.jogo.t, d0 = h.aponta.clone(), p0 = h.pinca.clone(), g0 = C.grupo.position.clone(), u = { mexer: () => { if (!u.ela) { if (this.jogo.t - t0 < .4 && h.aponta.distanceTo(d0) < .14 && h.pinca.distanceTo(p0) < .08) return; u.ela = true; u.d = perto ? 0 : r.d; u.de = perto ? p0.clone() : h.origem.clone().addScaledVector(d0, r.d); jogar.vida.lugar("fica"); } const p = perto ? h.pinca : v.copy(h.origem).addScaledVector(h.aponta, u.d), q = this.jogo.jogador.pos, x = g0.x + p.x - u.de.x, z = g0.z + p.z - u.de.z; C.altura = max(0, min(2.6, p.y - u.de.y)); if (C.altura < .05) C.altura = 0; C.onde(x - q.x, z - q.z); }, soltar: () => { if (!u.ela) jogar.falar(); }, perdeu() { } }; return u;
    }
};
