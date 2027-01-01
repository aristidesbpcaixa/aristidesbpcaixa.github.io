/* =====================================================================
   abp_m3d — motor/mod_05_desenho.js
   O PINTOR. Fala com a placa de vídeo do aparelho (WebGL2, que já vem no navegador: nada é baixado de fora).
   Três desenhos: o céu, o mundo de blocos e peças simples de uma cor só (mãos do VR e marca no chão).
   Uso: ABP.desenho.preparar(tela)   .mandarMundo()   .limpar()   .cena(projecao, vista, olho, pecas)
   ===================================================================== */
ABP.desenho = (function () {
    "use strict";

    const PONTOS = 16;
    const CEU = [.62, .74, .84];
    let gl = null;
    let mundo, ceu, simples;
    let quantos = 0;

    /* ---------------- os programas da placa de vídeo ----------------
       Cada um tem duas partes: a primeira põe o canto no lugar da tela; a segunda escolhe a cor de cada ponto. */
    const MUNDO_LUGAR = `#version 300 es
        in vec3 lugar;
        in vec2 pintura;
        in float qual;
        in float luz;
        uniform mat4 projecao, vista;
        out vec3 vPintura, vLugar;
        out float vLuz;
        void main() {
            gl_Position = projecao * vista * vec4(lugar, 1.0);
            vPintura = vec3(pintura, qual);
            vLuz = luz;
            vLugar = lugar;
        }`;
    const MUNDO_COR = `#version 300 es
        precision mediump float;
        precision mediump sampler2DArray;
        in highp vec3 vPintura, vLugar;
        in float vLuz;
        uniform highp vec3 olho;
        uniform sampler2DArray pinturas;
        uniform vec3 ceu;
        out vec4 cor;
        void main() {
            vec3 tinta = texture(pinturas, vPintura).rgb;
            /* no escuro a luz é de tocha, amarelada; no claro é de sol */
            vec3 tom = mix(vec3(1.12, .96, .78), vec3(1.0), smoothstep(.25, .8, vLuz));
            vec3 pronta = tinta * tom * vLuz;
            float longe = distance(vLugar, olho);
            /* neblina: o que está longe vai sumindo na cor do céu */
            cor = vec4(mix(pronta, ceu, smoothstep(50.0, 210.0, longe)), 1.0);
        }`;
    const CEU_LUGAR = `#version 300 es
        in vec3 lugar;
        uniform mat4 projecao, vista;
        out vec3 rumo;
        void main() {
            rumo = lugar;
            vec4 p = projecao * vec4(mat3(vista) * lugar, 1.0);
            gl_Position = p.xyww;
        }`;
    const CEU_COR = `#version 300 es
        precision mediump float;
        in vec3 rumo;
        uniform vec3 ceu;
        out vec4 cor;
        void main() {
            float alto = clamp(normalize(rumo).y * 1.7, 0.0, 1.0);
            cor = vec4(mix(ceu, vec3(.25, .47, .74), alto), 1.0);
        }`;
    const SIMPLES_LUGAR = `#version 300 es
        in vec3 lugar;
        uniform mat4 projecao, vista, peca;
        out float alto;
        void main() {
            alto = lugar.y;
            gl_Position = projecao * vista * peca * vec4(lugar, 1.0);
        }`;
    const SIMPLES_COR = `#version 300 es
        precision mediump float;
        in float alto;
        uniform vec3 tinta;
        out vec4 cor;
        void main() {
            cor = vec4(tinta * (.8 + .2 * alto), 1.0);
        }`;

    function programa(lugar, cor) {
        const p = gl.createProgram();
        for (const [tipo, texto] of [[gl.VERTEX_SHADER, lugar], [gl.FRAGMENT_SHADER, cor]]) {
            const parte = gl.createShader(tipo);
            gl.shaderSource(parte, texto);
            gl.compileShader(parte);
            if (!gl.getShaderParameter(parte, gl.COMPILE_STATUS)) {
                throw new Error(gl.getShaderInfoLog(parte));
            }
            gl.attachShader(p, parte);
        }
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
            throw new Error(gl.getProgramInfoLog(p));
        }
        const caixa = { p, u: {}, objeto: gl.createVertexArray(), cantos: gl.createBuffer(), ordem: gl.createBuffer() };
        const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
        for (let i = 0; i < n; i++) {
            const nome = gl.getActiveUniform(p, i).name;
            caixa.u[nome] = gl.getUniformLocation(p, nome);
        }
        return caixa;
    }

    /* conta para a placa em que ordem vêm os números de cada canto */
    function mandar(caixa, cantos, ordem, partes) {
        gl.bindVertexArray(caixa.objeto);
        gl.bindBuffer(gl.ARRAY_BUFFER, caixa.cantos);
        gl.bufferData(gl.ARRAY_BUFFER, cantos, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, caixa.ordem);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ordem, gl.STATIC_DRAW);
        const total = partes.reduce((soma, [, n]) => soma + n, 0) * 4;
        let antes = 0;
        for (const [nome, n] of partes) {
            const onde = gl.getAttribLocation(caixa.p, nome);
            gl.enableVertexAttribArray(onde);
            gl.vertexAttribPointer(onde, n, gl.FLOAT, false, total, antes * 4);
            antes += n;
        }
        gl.bindVertexArray(null);
    }

    /* a pintura de um bloco: 16 x 16 pontinhos, feitos pela função pinta da ficha */
    function pintura(n) {
        const ficha = ABP.cadastro.ficha(n);
        const pontos = new Uint8Array(PONTOS * PONTOS * 4);
        for (let y = 0; y < PONTOS; y++) {
            for (let x = 0; x < PONTOS; x++) {
                const cor = ficha.pinta(x, y, ABP.contas.sorteio(x, y, n));
                const i = (y * PONTOS + x) * 4;
                for (let c = 0; c < 3; c++) {
                    pontos[i + c] = ABP.contas.limitar(Math.round(cor[c]), 0, 255);
                }
                pontos[i + 3] = 255;
            }
        }
        return pontos;
    }

    function pinturas() {
        const total = ABP.cadastro.lista.length;
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture());
        gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 5, gl.RGBA8, PONTOS, PONTOS, total);
        for (let n = 1; n < total; n++) {
            gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, n, PONTOS, PONTOS, 1, gl.RGBA, gl.UNSIGNED_BYTE, pintura(n));
        }
        gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
        gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_LINEAR);
        const extra = gl.getExtension("EXT_texture_filter_anisotropic");
        if (extra) {
            gl.texParameterf(gl.TEXTURE_2D_ARRAY, extra.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        }
    }

    function preparar(tela) {
        gl = tela.getContext("webgl2", { antialias: true, xrCompatible: true, powerPreference: "high-performance" });
        if (!gl) {
            throw new Error("Este navegador não tem WebGL2.");
        }
        mundo = programa(MUNDO_LUGAR, MUNDO_COR);
        ceu = programa(CEU_LUGAR, CEU_COR);
        simples = programa(SIMPLES_LUGAR, SIMPLES_COR);
        /* um cubo de 1 metro serve para o céu e para as peças simples */
        const cubo = new Float32Array([-1, -1, -1, 1, -1, -1, 1, 1, -1, -1, 1, -1, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1].map(v => v / 2));
        const faces = new Uint16Array([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 6, 2, 3, 7, 6, 1, 2, 6, 1, 6, 5, 0, 4, 7, 0, 7, 3]);
        mandar(ceu, cubo, faces, [["lugar", 3]]);
        mandar(simples, cubo, faces, [["lugar", 3]]);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        pinturas();
        return gl;
    }

    function mandarMundo() {
        const { cantos, ordem } = ABP.malha.montar();
        quantos = ordem.length;
        mandar(mundo, cantos, ordem, [["lugar", 3], ["pintura", 2], ["qual", 1], ["luz", 1]]);
    }

    function limpar() {
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    }

    /* pecas = [{ onde: matriz, cor: [r, g, b] }] */
    function cena(projecao, vista, olho, pecas = []) {
        gl.enable(gl.CULL_FACE);
        gl.useProgram(mundo.p);
        gl.uniformMatrix4fv(mundo.u.projecao, false, projecao);
        gl.uniformMatrix4fv(mundo.u.vista, false, vista);
        gl.uniform3fv(mundo.u.olho, olho);
        gl.uniform3fv(mundo.u.ceu, CEU);
        gl.bindVertexArray(mundo.objeto);
        gl.drawElements(gl.TRIANGLES, quantos, gl.UNSIGNED_INT, 0);

        gl.disable(gl.CULL_FACE);
        gl.useProgram(simples.p);
        gl.uniformMatrix4fv(simples.u.projecao, false, projecao);
        gl.uniformMatrix4fv(simples.u.vista, false, vista);
        gl.bindVertexArray(simples.objeto);
        for (const peca of pecas) {
            gl.uniformMatrix4fv(simples.u.peca, false, peca.onde);
            gl.uniform3fv(simples.u.tinta, peca.cor);
            gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0);
        }

        /* o céu por último: só pinta onde não sobrou nada na frente */
        gl.useProgram(ceu.p);
        gl.uniformMatrix4fv(ceu.u.projecao, false, projecao);
        gl.uniformMatrix4fv(ceu.u.vista, false, vista);
        gl.uniform3fv(ceu.u.ceu, CEU);
        gl.bindVertexArray(ceu.objeto);
        gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0);
        gl.bindVertexArray(null);
    }

    return { preparar, mandarMundo, limpar, cena, pintura, PONTOS, triangulos: () => quantos / 3 };
})();
