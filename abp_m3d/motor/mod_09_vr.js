/* =====================================================================
   abp_m3d — motor/mod_09_vr.js
   OS ÓCULOS. O navegador do Meta Quest desenha a cena duas vezes, uma para cada olho.
     Controles: alavanca esquerda anda, direita gira. Gatilho: vai até o lugar mirado no chão.
     Mãos: mirar no chão e juntar polegar e indicador: vai até lá.
   Uso: await ABP.vr.tem()   await ABP.vr.entrar()   ABP.vr.sessao
   ===================================================================== */
ABP.vr = (function () {
    "use strict";

    const GIRO = Math.PI / 6;
    const AZUL = [.29, .75, 1];
    const MAO = [.85, .68, .52];
    const vr = { sessao: null };
    let gl, chao, antes = 0, girou = false;

    vr.tem = async function () {
        try {
            return !!navigator.xr && await navigator.xr.isSessionSupported("immersive-vr");
        } catch (erro) {
            return false;
        }
    };

    vr.entrar = async function () {
        gl = ABP.inicio.gl;
        const sessao = await navigator.xr.requestSession("immersive-vr", { requiredFeatures: ["local-floor"], optionalFeatures: ["hand-tracking"] });
        await gl.makeXRCompatible();
        await sessao.updateRenderState({ baseLayer: new XRWebGLLayer(sessao, gl), depthNear: .05, depthFar: 600 });
        chao = await sessao.requestReferenceSpace("local-floor");
        vr.sessao = sessao;
        antes = 0;
        sessao.addEventListener("select", e => irPara(e));
        sessao.addEventListener("end", () => {
            vr.sessao = null;
            ABP.menu.saiuDoVr();
        });
        sessao.requestAnimationFrame(quadro);
    };

    /* do quarto da pessoa para o castelo: gira e leva para onde o jogador está */
    function quarto() {
        const C = ABP.contas;
        return C.multiplicar(C.posicao(...ABP.jogador.lugar), C.giroY(ABP.jogador.giro));
    }

    /* segue o raio da mão até bater num bloco e devolve o lugar em cima dele, se couber uma pessoa */
    function mira(fonte, foto) {
        const pose = foto.getPose(fonte.targetRaySpace, chao);
        if (!pose) {
            return null;
        }
        const m = ABP.contas.multiplicar(quarto(), pose.transform.matrix);
        const passo = .1;
        for (let longe = .3; longe < 14; longe += passo) {
            const [x, y, z] = ABP.contas.mover(m, [0, 0, -longe]).map(Math.floor);
            if (ABP.mundo.solido(x, y, z)) {
                const lugar = [x + .5, y + 1, z + .5];
                const dentro = Math.max(Math.abs(x), Math.abs(z)) < ABP.mundo.MEIO - 1;
                return dentro && ABP.jogador.cabe(lugar) ? lugar : null;
            }
        }
        return null;
    }

    function irPara(e) {
        const lugar = mira(e.inputSource, e.frame);
        if (!lugar) {
            return;
        }
        /* a pessoa pode não estar no meio do quarto: desconta isso para ela chegar exatamente onde mirou */
        const cabeca = e.frame.getViewerPose(chao);
        const p = cabeca ? cabeca.transform.position : { x: 0, z: 0 };
        const [dx, , dz] = ABP.contas.mover(ABP.contas.giroY(ABP.jogador.giro), [p.x, 0, p.z]);
        ABP.jogador.ir([lugar[0] - dx, lugar[1], lugar[2] - dz]);
    }

    /* gira em volta da cabeça, e não do meio do quarto */
    function girar(angulo, p) {
        const C = ABP.contas;
        const J = ABP.jogador;
        const a = C.mover(C.giroY(J.giro), [p.x, 0, p.z]);
        const b = C.mover(C.giroY(J.giro + angulo), [p.x, 0, p.z]);
        J.ir([J.lugar[0] + a[0] - b[0], J.lugar[1], J.lugar[2] + a[2] - b[2]], J.giro + angulo);
    }

    function alavancas(tempo, cabeca) {
        const t = cabeca.transform;
        const o = t.orientation;
        const rumo = ABP.jogador.giro + Math.atan2(2 * (o.w * o.y + o.x * o.z), 1 - 2 * (o.x * o.x + o.y * o.y));
        let lado = 0;
        let frente = 0;
        for (const fonte of vr.sessao.inputSources) {
            const eixos = fonte.gamepad && !fonte.hand ? fonte.gamepad.axes : [];
            if (eixos.length < 4) {
                continue;
            }
            if (fonte.handedness === "left") {
                lado = Math.abs(eixos[2]) > .15 ? eixos[2] : 0;
                frente = Math.abs(eixos[3]) > .15 ? -eixos[3] : 0;
            } else if (Math.abs(eixos[2]) > .7) {
                if (!girou) {
                    girar(-Math.sign(eixos[2]) * GIRO, t.position);
                }
                girou = true;
            } else if (Math.abs(eixos[2]) < .3) {
                girou = false;
            }
        }
        ABP.jogador.correndo = false;
        ABP.jogador.andar(lado, frente, tempo, rumo);
    }

    /* um bloquinho em cada mão e a marca azul no chão */
    function pecas(foto) {
        const C = ABP.contas;
        const lista = [];
        for (const fonte of vr.sessao.inputSources) {
            const pose = fonte.gripSpace && foto.getPose(fonte.gripSpace, chao);
            if (pose) {
                const m = C.multiplicar(quarto(), pose.transform.matrix);
                lista.push({ onde: C.multiplicar(m, C.posicao(0, 0, 0, .07, .07, .1)), cor: MAO });
            }
            const lugar = mira(fonte, foto);
            if (lugar) {
                lista.push({ onde: C.posicao(lugar[0], lugar[1] + .02, lugar[2], .9, .04, .9), cor: AZUL });
            }
        }
        return lista;
    }

    function quadro(agora, foto) {
        const sessao = foto.session;
        sessao.requestAnimationFrame(quadro);
        const tempo = antes ? Math.min(.05, (agora - antes) / 1000) : 0;
        antes = agora;
        const cabeca = foto.getViewerPose(chao);
        if (!cabeca) {
            return;
        }
        alavancas(tempo, cabeca);
        const C = ABP.contas;
        const J = ABP.jogador;
        const volta = C.multiplicar(C.giroY(-J.giro), C.posicao(-J.lugar[0], -J.lugar[1], -J.lugar[2]));
        const lista = pecas(foto);
        const camada = sessao.renderState.baseLayer;
        gl.bindFramebuffer(gl.FRAMEBUFFER, camada.framebuffer);
        ABP.desenho.limpar();
        for (const olho of cabeca.views) {
            const r = camada.getViewport(olho);
            gl.viewport(r.x, r.y, r.width, r.height);
            const p = olho.transform.position;
            ABP.desenho.cena(olho.projectionMatrix, C.multiplicar(olho.transform.inverse.matrix, volta), C.mover(quarto(), [p.x, p.y, p.z]), lista);
        }
    }

    return vr;
})();
