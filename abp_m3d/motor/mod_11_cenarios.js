/* =====================================================================
   abp_m3d — motor/mod_11_cenarios.js
   OS LUGARES DO JOGO E OS PORTAIS. Só um cenário existe de cada vez: ao passar pelo portal, o jogo escurece,
   apaga o mapa, constrói o outro e clareia. Por isso um cenário novo não deixa os outros mais pesados.
   Tudo acontece na mesma página: no VR, trocar de página tiraria a pessoa dos óculos.
   Um cenário é uma ficha:
     id, nome     "castelo", "Castelo"
     aberto       true = tem céu e campo em volta · false = sala fechada, iluminada só por lâmpadas
     construir()  põe os blocos no mapa vazio
     chegadas     onde a pessoa aparece: { inicio: { lugar, giro }, outro: { lugar, giro } }, conforme de onde ela veio
   Uso: ABP.cenarios.registrar(ficha)   .ir("castelo")   .portal(…)   .quadro(tempo)   .agora   .claro
   ===================================================================== */
ABP.cenarios = (function () {
    "use strict";

    const APAGA = .22;
    const ACENDE = .4;
    const lista = {};
    /* claro: 1 = imagem normal, 0 = tudo preto */
    const cenarios = { agora: null, claro: 1, placas: [] };
    let portais = [];
    let destino = null;

    cenarios.registrar = function (ficha) {
        if (lista[ficha.id]) {
            throw new Error("Já existe um cenário chamado " + ficha.id);
        }
        lista[ficha.id] = ficha;
    };

    /* apaga um mapa e constrói o outro */
    cenarios.abrir = function (id) {
        const antes = cenarios.agora;
        const novo = lista[id];
        if (!novo) {
            throw new Error("O cenário " + id + " não foi cadastrado.");
        }
        cenarios.agora = novo;
        portais = [];
        cenarios.placas = [];
        ABP.mundo.limpar();
        novo.construir();
        ABP.mundo.iluminar(novo.aberto);
        ABP.desenho.mandarMundo(novo.aberto);
        ABP.desenho.mandarPlacas(cenarios.placas);
        const { lugar, giro } = antes && novo.chegadas[antes.id] || novo.chegadas.inicio;
        ABP.jogador.ir(lugar, giro - ABP.vr.rumo());
        ABP.jogador.inclina = 0;
        ABP.menu.lugar(novo.nome);
    };

    /* o mesmo, escurecendo antes e clareando depois */
    cenarios.ir = function (id) {
        if (!destino) {
            destino = id;
        }
    };

    cenarios.trocando = () => destino !== null;

    /* Um portal: duas colunas e uma viga de pedra, com a passagem mágica no meio (2 de largura, 3 de altura).
         lugar  [x, z] do primeiro bloco da passagem; o outro fica ao lado
         lado   para onde ele olha: "sul" (parede do norte) ou "leste" (parede do oeste)
         para   id do cenário de destino · texto  o que está escrito na placa */
    cenarios.portal = function ({ lugar: [x, z], lado, para, texto }) {
        const deitado = lado === "sul";
        for (let i = -1; i <= 2; i++) {
            for (let y = 0; y <= 3; y++) {
                const passagem = (i === 0 || i === 1) && y < 3;
                const a = deitado ? x + i : x;
                const b = deitado ? z : z + i;
                ABP.mundo.por(a, y, b, passagem ? "abp:portal" : "abp:pedra");
            }
        }
        /* a placa fica colada na viga, 2 cm para fora */
        const centro = deitado ? [x + 1, 3.5, z + 1.02] : [x + 1.02, 3.5, z + 1];
        cenarios.placas.push({ texto, lugar: centro, giro: deitado ? 0 : Math.PI / 2 });
        portais.push({ x, z, deitado, para });
    };

    /* a pessoa está dentro de algum portal? */
    function pisado() {
        const [x, y, z] = ABP.jogador.lugar.map(Math.floor);
        return portais.find(p => {
            const aoLado = p.deitado ? x - p.x : z - p.z;
            const naLinha = p.deitado ? z === p.z : x === p.x;
            return naLinha && y < 3 && (aoLado === 0 || aoLado === 1);
        });
    }

    cenarios.quadro = function (tempo) {
        if (destino) {
            cenarios.claro = Math.max(0, cenarios.claro - tempo / APAGA);
            if (cenarios.claro === 0) {
                const id = destino;
                destino = null;
                cenarios.abrir(id);
            }
            return;
        }
        /* caiu para fora do mapa: volta para o começo do cenário */
        if (ABP.jogador.lugar[1] < -4) {
            const { lugar, giro } = cenarios.agora.chegadas.inicio;
            ABP.jogador.ir(lugar, giro - ABP.vr.rumo());
        }
        cenarios.claro = Math.min(1, cenarios.claro + tempo / ACENDE);
        const portal = pisado();
        if (portal) {
            cenarios.ir(portal.para);
        }
    };

    return cenarios;
})();
