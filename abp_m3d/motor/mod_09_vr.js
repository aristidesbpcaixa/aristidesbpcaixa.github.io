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
    /* onde a cabeça está no quarto de verdade e para onde ela olha */
    let cabeca = null;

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
        cabeca = null;
        sessao.addEventListener("select", e => irPara(e));
        sessao.addEventListener("end", () => {
            ABP.jogador.giro += vr.rumo();
            vr.sessao = null;
            cabeca = null;
            ABP.menu.saiuDoVr();
        });
        sessao.requestAnimationFrame(quadro);
    };

    /* para onde a cabeça está virada dentro do quarto. Fora do VR é sempre 0 */
    vr.rumo = () => cabeca ? cabeca.rumo : 0;

    function lerCabeca(pose) {
        const { position: p, orientation: o } = pose.transform;
        const rumo = Math.atan2(2 * (o.w * o.y + o.x * o.z), 1 - 2 * (o.x * o.x + o.y * o.y));
        if (cabeca) {
            const giro = ABP.contas.giroY(ABP.jogador.giro);
            const [dx, , dz] = ABP.contas.mover(giro, [p.x - cabeca.x, 0, p.z - cabeca.z]);
            ABP.jogador.empurrar(dx, dz);
        }
        cabeca = { x: p.x, z: p.z, rumo };
    }

    /* do quarto de verdade para o jogo: a cabeça fica sempre em cima dos pés do jogador */
    function quarto() {
        const C = ABP.contas;
        const J = ABP.jogador;
        return C.multiplicar(C.posicao(...J.lugar), C.multiplicar(C.giroY(J.giro), C.posicao(-cabeca.x, 0, -cabeca.z)));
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
                /* mirou no portal: o lugar é dentro dele */
                const noPortal = !ABP.mundo.barra(x, y, z);
                const lugar = [x + .5, noPortal ? 0 : y + 1, z + .5];
                const dentro = Math.max(Math.abs(x), Math.abs(z)) < ABP.mundo.MEIO - 1;
                return dentro && ABP.jogador.cabe(lugar) ? lugar : null;
            }
        }
        return null;
    }

    function irPara(e) {
        const lugar = cabeca && !ABP.cenarios.trocando() && mira(e.inputSource, e.frame);
        if (lugar) {
            ABP.jogador.ir(lugar);
        }
    }

    function alavancas(tempo) {
        const rumo = ABP.jogador.giro + cabeca.rumo;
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
                    ABP.jogador.giro -= Math.sign(eixos[2]) * GIRO;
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
        const pose = foto.getViewerPose(chao);
        if (!pose) {
            return;
        }
        lerCabeca(pose);
        if (!ABP.cenarios.trocando()) {
            alavancas(tempo);
        }
        ABP.cenarios.quadro(tempo);
        const C = ABP.contas;
        const J = ABP.jogador;
        /* o caminho contrário do quarto(): do jogo para o quarto de verdade */
        const volta = C.multiplicar(C.posicao(cabeca.x, 0, cabeca.z), C.multiplicar(C.giroY(-J.giro), C.posicao(-J.lugar[0], -J.lugar[1], -J.lugar[2])));
        const lista = pecas(foto);
        const camada = sessao.renderState.baseLayer;
        gl.bindFramebuffer(gl.FRAMEBUFFER, camada.framebuffer);
        ABP.desenho.limpar();
        for (const olho of pose.views) {
            const r = camada.getViewport(olho);
            gl.viewport(r.x, r.y, r.width, r.height);
            const p = olho.transform.position;
            ABP.desenho.cena(olho.projectionMatrix, C.multiplicar(olho.transform.inverse.matrix, volta), C.mover(quarto(), [p.x, p.y, p.z]), lista);
        }
    }

    return vr;
})();
