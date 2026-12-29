/* =====================================================================
   caixa de jogos — nucleo/Bloco.js
   A classe mãe de todos os blocos. Um bloco é um objeto completo: tem a própria aparência, regras, botões e memória.
   Bloco novo: class MeuBloco extends Bloco { … } numa pasta em blocos/, e uma linha em blocos/catalogo.js. Nada mais precisa mudar.

   O bloco só conversa com o jogo por estas portas:
     static id, nome, icone, descricao, cor      como ele aparece no baú
     static area = { x0, x1, z0, z1 }            quanto chão ocupa, em metros. A frente (por onde a pessoa chega) é o lado +z
     static limite                                quantos podem existir ao mesmo tempo
     async montar()                               cria as malhas dentro de this.raiz
     animar(dt, t)                                a cada quadro
     acoes(p)                                     botões para quem está em p (lugar da pessoa nas medidas do bloco): [{ texto, faz }]
     muros                                        [x0, x1, z0, z1, altura] o que tampa a câmera (ela chega mais perto)
     obstaculos, pisos                            [x0, x1, z0, z1] onde não se anda · [x0, x1, z0, z1, altura] onde se sobe
     pegar(mao)                                   no VR: devolve { mexer(mao, dt), soltar(mao) } se a mão pegou algo, senão null
     opcoes()                                     mais botões, menos usados (nível, partida nova): no VR aparecem na tela do jogo; no celular e no PC, atrás de "Opções"
     static telaVR = [x, y, z]                    onde a tela do jogo fica no VR durante a partida (sem isso, à esquerda da pessoa)
     mandar(m, para) · receber(m, de)             recados entre este bloco e o mesmo bloco no aparelho dos amigos. amigoEntrou(p), amigoSaiu(p), amigos
     ocupado                                      true durante uma partida: não dá para guardar
     acoesPartida()                               botões da tela durante a partida : [{ texto, faz }]. Os dois primeiros ficam à mostra
     static mini()                                miniatura para o baú (um Object3D de qualquer tamanho)
     guardar() / ler(d)                           memória do bloco (JSON), salva neste aparelho
     tiro(o, d, max) · miras()                    levar tiros da arma que a pessoa carrega (nucleo/Arsenal.js)
     sair()                                       a pessoa saiu da partida
   E usa do jogo: jogo.aviso(t), jogo.placar(…), jogo.forca(…), jogo.painel(…), jogo.som, jogo.jogador, jogo.camera, jogo.emVR
   ===================================================================== */
import { Group, Vector3, Quaternion } from "three";

export class Bloco {
    static id = "bloco"; static nome = "Bloco"; static icone = "📦"; static descricao = ""; static cor = 0x8a5a30;
    static area = { x0: -1, x1: 1, z0: -1, z1: 1 }; static limite = 3;

    constructor(jogo) { this.jogo = jogo; this.raiz = new Group(); this.obstaculos = []; this.pisos = []; this.uid = Math.random().toString(36).slice(2, 9); }
    get classe() { return this.constructor; }
    async montar() { }
    animar() { }
    acoes() { return []; }
    opcoes() { return []; }
    pegar() { return null; }
    get ocupado() { return false; }
    guardar() { return {}; }
    ler() { }
    sair() { }
    receber() { }
    amigoEntrou() { }
    amigoSaiu() { }
    /* pessoas na sala agora: [{ id, nome, dono }] */
    get amigos() { return this.jogo.amigos.lista; }
    mandar(m, para) { this.jogo.amigos.doBloco(this, m, para); }

    /* lugar do mundo <-> medidas do bloco */
    paraLocal(v, saida = new Vector3()) { return this.raiz.worldToLocal(saida.copy(v)); }
    paraMundo(v, saida = new Vector3()) { return this.raiz.localToWorld(saida.copy(v)); }
    direcaoLocal(v, saida = new Vector3()) { return saida.copy(v).applyQuaternion(this.raiz.getWorldQuaternion(new Quaternion()).invert()); }
    get rumo() { return this.raiz.rotation.y; }

    /* tira da cena e libera a memória do aparelho */
    desmontar() { this.raiz.removeFromParent(); this.raiz.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose(); } }); }
}
