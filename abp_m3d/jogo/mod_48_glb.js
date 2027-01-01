/* =====================================================================
   abp_m3d — jogo/mod_48_glb.js
   LÊ ARQUIVOS .GLB, sem biblioteca. Um .glb é uma caixa com duas partes:
     1. um texto (JSON) que diz o que existe: peças, cores, ossos e movimentos;
     2. um monte de números (BIN): os pontos, os triângulos e as pinturas.
   Aqui o texto é lido, os números são separados e tudo vira o formato que o jogo desenha.
   O CORPO COM ESQUELETO: cada ponto da pele segue até 4 ossos. Move-se o osso, e a placa de vídeo leva a pele junto.
   Uso: const modelo = await JM.glb.ler(dados)          dados = ArrayBuffer do arquivo
        const b = new JM.glb.Boneco(modelo)             um boneco na cena, com a própria pose
        b.tocar("Andar")   b.avancar(segundos)   b.pecas = [{ mesh, tex }] prontas para JM.adicionar
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) {
        return;
    }
    const { mm, trs, qLerp, qNorm, mix3, cross, sub, add, norm } = JM.M;
    const gl = JM.gl;

    /* quantos números guarda cada ponto: lugar 3, direção 3, cor 3, material 4, pintura 2, ossos 4, pesos 4 */
    const PARTES = [3, 3, 3, 4, 2, 4, 4];
    const POR_PONTO = PARTES.reduce((soma, n) => soma + n, 0);
    const PINTURA_MAX = 1024;

    /* ---------------- 1. abrir a caixa ---------------- */
    function abrirCaixa(dados) {
        const v = new DataView(dados);
        if (dados.byteLength < 20 || v.getUint32(0, true) !== 0x46546C67) {
            throw new Error("Este arquivo não é um .glb.");
        }
        if (v.getUint32(4, true) !== 2) {
            throw new Error("Este .glb é de uma versão antiga. Exporte de novo como glTF 2.0.");
        }
        let json = null;
        let bin = null;
        for (let i = 12; i + 8 <= dados.byteLength;) {
            const tamanho = v.getUint32(i, true);
            const tipo = v.getUint32(i + 4, true);
            if (tipo === 0x4E4F534A) {
                json = JSON.parse(new TextDecoder().decode(new Uint8Array(dados, i + 8, tamanho)));
            } else if (tipo === 0x004E4942) {
                bin = { inicio: i + 8, tamanho };
            }
            i += 8 + tamanho;
        }
        if (!json) {
            throw new Error("O arquivo está incompleto.");
        }
        const pede = json.extensionsRequired || [];
        if (pede.some(e => /draco|meshopt|basisu/i.test(e))) {
            throw new Error("Este .glb está compactado. Abra no Modelagem 3D e exporte de novo.");
        }
        return { json, bin, dados };
    }

    /* ---------------- 2. separar os números ---------------- */
    const TIPOS = {
        5120: { classe: Int8Array, maior: 127 },
        5121: { classe: Uint8Array, maior: 255 },
        5122: { classe: Int16Array, maior: 32767 },
        5123: { classe: Uint16Array, maior: 65535 },
        5125: { classe: Uint32Array, maior: 1 },
        5126: { classe: Float32Array, maior: 1 }
    };
    const CASAS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
    const LEITOR = { 5120: "getInt8", 5121: "getUint8", 5122: "getInt16", 5123: "getUint16", 5125: "getUint32", 5126: "getFloat32" };

    function numeros(caixa, indice) {
        const a = caixa.json.accessors[indice];
        const { classe, maior } = TIPOS[a.componentType];
        const casas = CASAS[a.type];
        const saida = new Float32Array(a.count * casas);
        const largo = classe.BYTES_PER_ELEMENT;
        const v = new DataView(caixa.dados);
        const le = LEITOR[a.componentType];
        const valor = onde => {
            const n = v[le](onde, true);
            return a.normalized ? Math.max(-1, n / maior) : n;
        };
        const inicioDe = vista => {
            const b = caixa.json.bufferViews[vista];
            if ((b.buffer || 0) !== 0 || !caixa.bin) {
                throw new Error("Este .glb guarda partes em outro arquivo. Exporte tudo junto.");
            }
            return caixa.bin.inicio + (b.byteOffset || 0);
        };
        if (a.bufferView !== undefined) {
            const inicio = inicioDe(a.bufferView) + (a.byteOffset || 0);
            const passo = caixa.json.bufferViews[a.bufferView].byteStride || casas * largo;
            for (let i = 0; i < a.count; i++) {
                for (let k = 0; k < casas; k++) {
                    saida[i * casas + k] = valor(inicio + i * passo + k * largo);
                }
            }
        }
        /* "esparso": só alguns números vêm escritos por cima dos outros */
        if (a.sparse) {
            const { indices, values, count } = a.sparse;
            const ondeI = inicioDe(indices.bufferView) + (indices.byteOffset || 0);
            const ondeV = inicioDe(values.bufferView) + (values.byteOffset || 0);
            const largoI = TIPOS[indices.componentType].classe.BYTES_PER_ELEMENT;
            for (let i = 0; i < count; i++) {
                const alvo = v[LEITOR[indices.componentType]](ondeI + i * largoI, true);
                for (let k = 0; k < casas; k++) {
                    saida[alvo * casas + k] = valor(ondeV + (i * casas + k) * largo);
                }
            }
        }
        return saida;
    }

    /* a pintura vira um canvas; as grandes demais são diminuídas para não pesar */
    async function pintura(caixa, indice) {
        const t = caixa.json.textures[indice];
        const ext = t.extensions && t.extensions.EXT_texture_webp;
        const im = caixa.json.images[ext ? ext.source : t.source];
        if (!im || im.bufferView === undefined) {
            return null;
        }
        const b = caixa.json.bufferViews[im.bufferView];
        const bytes = new Uint8Array(caixa.dados, caixa.bin.inicio + (b.byteOffset || 0), b.byteLength);
        const foto = await createImageBitmap(new Blob([bytes], { type: im.mimeType }));
        const k = Math.min(1, PINTURA_MAX / Math.max(foto.width, foto.height));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(foto.width * k));
        c.height = Math.max(1, Math.round(foto.height * k));
        c.getContext("2d").drawImage(foto, 0, 0, c.width, c.height);
        foto.close();
        return c;
    }

    /* ---------------- 3. montar o modelo ---------------- */
    function nos(json) {
        const lista = (json.nodes || []).map(n => {
            const no = { nome: n.name || "", pai: -1, t: n.translation || [0, 0, 0], r: n.rotation || [0, 0, 0, 1], s: n.scale || [1, 1, 1] };
            if (n.matrix) {
                no.fixa = new Float32Array(n.matrix);
            }
            return no;
        });
        (json.nodes || []).forEach((n, i) => (n.children || []).forEach(f => {
            lista[f].pai = i;
        }));
        /* pais sempre antes dos filhos */
        const ordem = [];
        const feito = new Set();
        const poe = i => {
            if (feito.has(i)) {
                return;
            }
            if (lista[i].pai >= 0) {
                poe(lista[i].pai);
            }
            feito.add(i);
            ordem.push(i);
        };
        lista.forEach((_, i) => poe(i));
        return { lista, ordem };
    }

    function movimentos(caixa) {
        return (caixa.json.animations || []).map((a, i) => {
            let dura = 0;
            const trilhas = [];
            for (const c of a.channels) {
                const campo = { translation: "t", rotation: "r", scale: "s" }[c.target.path];
                if (!campo || c.target.node === undefined) {
                    continue;
                }
                const s = a.samplers[c.sampler];
                const tempos = numeros(caixa, s.input);
                dura = Math.max(dura, tempos[tempos.length - 1]);
                trilhas.push({ no: c.target.node, campo, tempos, valores: numeros(caixa, s.output), modo: s.interpolation || "LINEAR" });
            }
            return { nome: a.name || "Movimento " + (i + 1), dura: dura || .01, trilhas };
        });
    }

    async function materiais(caixa) {
        const pinturas = new Map();
        const lista = [];
        for (const m of [...(caixa.json.materials || []), {}]) {
            const p = m.pbrMetallicRoughness || {};
            const velho = m.extensions && m.extensions.KHR_materials_pbrSpecularGlossiness || {};
            const tex = p.baseColorTexture || velho.diffuseTexture;
            let imagem = null;
            if (tex) {
                if (!pinturas.has(tex.index)) {
                    pinturas.set(tex.index, await pintura(caixa, tex.index));
                }
                imagem = pinturas.get(tex.index);
            }
            const brilho = m.emissiveTexture ? 0 : Math.max(0, ...(m.emissiveFactor || [0]));
            lista.push({
                cor: p.baseColorFactor || velho.diffuseFactor || [1, 1, 1, 1],
                metal: tex ? 0 : Math.min(.6, p.metallicFactor === undefined ? 0 : p.metallicFactor),
                aspero: Math.max(.35, p.roughnessFactor === undefined ? .9 : p.roughnessFactor),
                brilho: Math.min(1, brilho) * .4,
                imagem,
                dupla: !!m.doubleSided || m.alphaMode === "MASK" || m.alphaMode === "BLEND",
                mover: tex && tex.extensions && tex.extensions.KHR_texture_transform || null,
                uv: tex && tex.texCoord || 0,
                some: m.alphaMode === "BLEND" && (p.baseColorFactor || [1, 1, 1, 1])[3] < .05
            });
        }
        return lista;
    }

    /* quem não traz a direção da superfície: calcula pelos triângulos */
    function direcoes(lugar, indices) {
        const n = new Float32Array(lugar.length);
        const ponto = i => [lugar[i * 3], lugar[i * 3 + 1], lugar[i * 3 + 2]];
        for (let i = 0; i + 2 < indices.length; i += 3) {
            const tres = [indices[i], indices[i + 1], indices[i + 2]];
            const [a, b, c] = tres.map(ponto);
            const d = cross(sub(b, a), sub(c, a));
            for (const k of tres) {
                for (let j = 0; j < 3; j++) {
                    n[k * 3 + j] += d[j];
                }
            }
        }
        return n;
    }

    async function ler(dados) {
        const caixa = abrirCaixa(dados);
        const { json } = caixa;
        const esqueleto = nos(json);
        const mats = await materiais(caixa);
        /* "ossos" junta os ossos de verdade e os nós das peças soltas: assim um caminho só serve para tudo */
        const ossos = [];
        const jaTem = new Map();
        const osso = (no, inversa, chave) => {
            if (!jaTem.has(chave)) {
                jaTem.set(chave, ossos.length);
                ossos.push({ no, inversa });
            }
            return jaTem.get(chave);
        };
        const grupos = new Map();
        const naCena = new Set();
        const entra = i => {
            naCena.add(i);
            (json.nodes[i].children || []).forEach(entra);
        };
        ((json.scenes || [])[json.scene || 0] || { nodes: json.nodes.map((_, i) => i).filter(i => esqueleto.lista[i].pai < 0) }).nodes.forEach(entra);

        json.nodes.forEach((n, i) => {
            if (n.mesh === undefined || !naCena.has(i)) {
                return;
            }
            const pele = n.skin === undefined ? null : json.skins[n.skin];
            const inversas = pele && pele.inverseBindMatrices !== undefined ? numeros(caixa, pele.inverseBindMatrices) : null;
            const troca = pele ? pele.joints.map((no, k) => osso(no, inversas ? inversas.slice(k * 16, k * 16 + 16) : null, "pele" + n.skin + "-" + k)) : [osso(i, null, "no" + i)];
            for (const p of json.meshes[n.mesh].primitives) {
                if (p.mode !== undefined && p.mode !== 4) {
                    continue;
                }
                const m = mats[p.material === undefined ? mats.length - 1 : p.material];
                if (!m.some) {
                    juntar(caixa, grupos, p, m, pele, troca);
                }
            }
        });
        if (!grupos.size) {
            throw new Error("Não achei nenhuma peça para desenhar neste arquivo.");
        }
        if (ossos.length > 1000) {
            throw new Error("Este modelo tem peças soltas demais (" + ossos.length + ").");
        }
        const pecas = [...grupos.values()].map(g => ({ dados: new Float32Array(g.dados), indices: new Uint32Array(g.indices), imagem: g.m.imagem, dupla: g.m.dupla }));
        const modelo = { pecas, nos: esqueleto.lista, ordem: esqueleto.ordem, ossos, clipes: movimentos(caixa), tri: pecas.reduce((s, p) => s + p.indices.length / 3, 0) };
        modelo.caixa = medir(modelo);
        return modelo;
    }

    /* peças com o mesmo material viram uma malha só: menos pedidos à placa de vídeo */
    function juntar(caixa, grupos, p, m, pele, troca) {
        const a = p.attributes;
        const lugar = numeros(caixa, a.POSITION);
        const total = lugar.length / 3;
        const indices = p.indices === undefined ? Array.from({ length: total }, (_, i) => i) : numeros(caixa, p.indices);
        const dir = a.NORMAL === undefined ? direcoes(lugar, indices) : numeros(caixa, a.NORMAL);
        const nomeUv = "TEXCOORD_" + m.uv;
        const uv = a[nomeUv] === undefined ? null : numeros(caixa, a[nomeUv]);
        const tinta = a.COLOR_0 === undefined ? null : numeros(caixa, a.COLOR_0);
        const casas = tinta ? tinta.length / total : 0;
        const junta = pele && a.JOINTS_0 !== undefined ? numeros(caixa, a.JOINTS_0) : null;
        const peso = junta ? numeros(caixa, a.WEIGHTS_0) : null;
        if (!grupos.has(m)) {
            grupos.set(m, { m, dados: [], indices: [] });
        }
        const g = grupos.get(m);
        const antes = g.dados.length / POR_PONTO;
        const { offset = [0, 0], scale = [1, 1] } = m.mover || {};
        for (let i = 0; i < total; i++) {
            const n = norm([dir[i * 3], dir[i * 3 + 1], dir[i * 3 + 2]]);
            const c = [0, 1, 2].map(k => m.cor[k] * (tinta ? tinta[i * casas + k] : 1));
            const u = uv ? uv[i * 2] * scale[0] + offset[0] : 0;
            const v = uv ? uv[i * 2 + 1] * scale[1] + offset[1] : 0;
            const j = junta ? [0, 1, 2, 3].map(k => troca[junta[i * 4 + k]] || 0) : [troca[0], 0, 0, 0];
            let w = peso ? [0, 1, 2, 3].map(k => peso[i * 4 + k]) : [1, 0, 0, 0];
            const soma = w[0] + w[1] + w[2] + w[3];
            w = soma > 0 ? w.map(x => x / soma) : [1, 0, 0, 0];
            g.dados.push(lugar[i * 3], lugar[i * 3 + 1], lugar[i * 3 + 2], ...n, ...c, m.aspero, m.metal, JM.T.modelo, m.brilho, u, v, ...j, ...w);
        }
        for (const i of indices) {
            g.indices.push(antes + i);
        }
    }

    /* ---------------- 4. a pose ---------------- */
    function valorEm(trilha, tempo) {
        const { tempos, valores, modo, campo } = trilha;
        const casas = campo === "r" ? 4 : 3;
        const cubica = modo === "CUBICSPLINE";
        const pega = i => {
            const onde = (cubica ? i * 3 + 1 : i) * casas;
            return Array.from(valores.subarray(onde, onde + casas));
        };
        const ultimo = tempos.length - 1;
        if (tempo <= tempos[0]) {
            return pega(0);
        }
        if (tempo >= tempos[ultimo]) {
            return pega(ultimo);
        }
        /* procura pelo meio: muito mais rápido do que olhar um por um */
        let a = 0;
        let b = ultimo;
        while (b - a > 1) {
            const meio = (a + b) >> 1;
            if (tempos[meio] <= tempo) {
                a = meio;
            } else {
                b = meio;
            }
        }
        if (modo === "STEP") {
            return pega(a);
        }
        const k = (tempo - tempos[a]) / (tempos[b] - tempos[a]);
        return campo === "r" ? qLerp(pega(a), pega(b), k) : mix3(pega(a), pega(b), k);
    }

    /* a matriz de cada osso: a dele, dentro da do pai, dentro da do avô… */
    function matrizes(modelo, pose) {
        const mundo = [];
        for (const i of modelo.ordem) {
            const n = modelo.nos[i];
            const p = pose[i];
            const local = p ? trs(p.t, p.r, p.s) : n.fixa || trs(n.t, qNorm(n.r), n.s);
            mundo[i] = n.pai >= 0 ? mm(mundo[n.pai], local) : local;
        }
        return modelo.ossos.map(o => o.inversa ? mm(mundo[o.no], o.inversa) : mundo[o.no]);
    }

    function poseEm(modelo, clipe, tempo) {
        const pose = [];
        for (const t of clipe ? clipe.trilhas : []) {
            const n = modelo.nos[t.no];
            pose[t.no] = pose[t.no] || { t: n.t, r: qNorm(n.r), s: n.s };
            pose[t.no][t.campo] = valorEm(t, tempo);
        }
        return pose;
    }

    /* o tamanho do modelo em pé, para pôr os pés no chão e acertar a altura */
    function medir(modelo) {
        const calmo = acharClipe(modelo, "parado");
        const m = matrizes(modelo, poseEm(modelo, calmo, 0));
        const menor = [Infinity, Infinity, Infinity];
        const maior = [-Infinity, -Infinity, -Infinity];
        for (const { dados } of modelo.pecas) {
            for (let i = 0; i < dados.length; i += POR_PONTO) {
                let p = [0, 0, 0];
                for (let k = 0; k < 4; k++) {
                    const w = dados[i + 19 + k];
                    if (w) {
                        const r = JM.M.mp(m[dados[i + 15 + k]], [dados[i], dados[i + 1], dados[i + 2]]);
                        p = add(p, [r[0] * w, r[1] * w, r[2] * w]);
                    }
                }
                for (let k = 0; k < 3; k++) {
                    menor[k] = Math.min(menor[k], p[k]);
                    maior[k] = Math.max(maior[k], p[k]);
                }
            }
        }
        return { menor, maior };
    }

    /* ---------------- 5. os movimentos pelo nome ---------------- */
    const NOMES = {
        parado: /(^|[|_ ])(parado|idle|descanso|stand)/i,
        andar: /(^|[|_ ])(andar|walk|walking)/i,
        correr: /(^|[|_ ])(correr|run|running)/i,
        pular: /(^|[|_ ])(pular|jump)/i
    };

    function acharClipe(modelo, nome) {
        const limpo = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
        const jeito = NOMES[nome];
        if (jeito) {
            return modelo.clipes.find(c => jeito.test(c.nome)) || null;
        }
        const n = limpo(nome);
        return modelo.clipes.find(c => limpo(c.nome) === n) || modelo.clipes.find(c => limpo(c.nome).includes(n)) || null;
    }

    /* ---------------- 6. o boneco na cena ---------------- */
    const branco = () => {
        if (!branco.tex) {
            const c = document.createElement("canvas");
            c.width = c.height = 1;
            const g = c.getContext("2d");
            g.fillStyle = "#fff";
            g.fillRect(0, 0, 1, 1);
            branco.tex = JM.canvasTex(c);
        }
        return branco.tex;
    };

    /* os números das peças vão uma vez só para a placa de vídeo, mesmo com vários bonecos do mesmo modelo */
    function carregar(modelo) {
        if (modelo.prontas) {
            return modelo.prontas;
        }
        const telas = new Map();
        modelo.prontas = modelo.pecas.map(p => {
            const vao = gl.createVertexArray();
            const pontos = gl.createBuffer();
            const ordem = gl.createBuffer();
            gl.bindVertexArray(vao);
            gl.bindBuffer(gl.ARRAY_BUFFER, pontos);
            gl.bufferData(gl.ARRAY_BUFFER, p.dados, gl.STATIC_DRAW);
            let antes = 0;
            PARTES.forEach((casas, i) => {
                gl.enableVertexAttribArray(i);
                gl.vertexAttribPointer(i, casas, gl.FLOAT, false, POR_PONTO * 4, antes * 4);
                antes += casas;
            });
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ordem);
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, p.indices, gl.STATIC_DRAW);
            gl.bindVertexArray(null);
            if (p.imagem && !telas.has(p.imagem)) {
                telas.set(p.imagem, JM.canvasTex(p.imagem));
            }
            return { vao, n: p.indices.length, bufs: [pontos, ordem], dupla: p.dupla, tex: p.imagem ? telas.get(p.imagem) : branco() };
        });
        return modelo.prontas;
    }

    function soltarModelo(modelo) {
        const telas = new Set();
        for (const p of modelo.prontas || []) {
            JM.soltarMalha(p);
            if (p.tex !== branco.tex) {
                telas.add(p.tex.tex);
            }
        }
        telas.forEach(t => gl.deleteTexture(t));
        modelo.prontas = null;
    }

    class Boneco {
        constructor(modelo) {
            this.modelo = modelo;
            this.numeros = new Float32Array(modelo.ossos.length * 16);
            /* as matrizes dos ossos vão numa imagem: 4 pontos de largura, uma linha por osso */
            this.ossos = gl.createTexture();
            gl.activeTexture(gl.TEXTURE2);
            gl.bindTexture(gl.TEXTURE_2D, this.ossos);
            for (const filtro of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) {
                gl.texParameteri(gl.TEXTURE_2D, filtro, gl.NEAREST);
            }
            gl.activeTexture(gl.TEXTURE0);
            this.pecas = carregar(modelo).map(p => ({ mesh: { vao: p.vao, n: p.n, dupla: p.dupla, ossos: this.ossos }, tex: p.tex }));
            this.clipe = null;
            this.tempo = 0;
            this.mistura = 1;
            this.pose = [];
            this.tocar("parado");
            this.mandar();
        }

        /* repete = falso: toca uma vez e volta para o "parado" */
        tocar(nome, repete = true) {
            const c = acharClipe(this.modelo, nome);
            if (!c || c === this.clipe && repete) {
                return !!c;
            }
            this.antes = this.pose;
            this.mistura = this.clipe ? 0 : 1;
            this.clipe = c;
            this.tempo = 0;
            this.repete = repete;
            return true;
        }

        get ocupado() {
            return !!this.clipe && !this.repete;
        }

        avancar(dt) {
            if (!this.clipe) {
                return;
            }
            this.tempo += dt;
            if (this.repete) {
                this.tempo %= this.clipe.dura;
            } else if (this.tempo >= this.clipe.dura) {
                this.clipe = null;
                if (!this.tocar("parado")) {
                    return;
                }
                this.mistura = 0;
            }
            this.mistura = Math.min(1, this.mistura + dt / .22);
            this.mandar();
        }

        mandar() {
            const pose = poseEm(this.modelo, this.clipe, this.tempo);
            /* de um movimento para o outro, vai aos poucos */
            if (this.mistura < 1 && this.antes) {
                pose.forEach((p, i) => {
                    const a = this.antes[i];
                    if (a) {
                        p.t = mix3(a.t, p.t, this.mistura);
                        p.r = qLerp(a.r, p.r, this.mistura);
                        p.s = mix3(a.s, p.s, this.mistura);
                    }
                });
            }
            this.pose = pose;
            matrizes(this.modelo, pose).forEach((m, i) => this.numeros.set(m, i * 16));
            gl.activeTexture(gl.TEXTURE2);
            gl.bindTexture(gl.TEXTURE_2D, this.ossos);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 4, this.modelo.ossos.length, 0, gl.RGBA, gl.FLOAT, this.numeros);
            gl.activeTexture(gl.TEXTURE0);
        }

        soltar() {
            gl.deleteTexture(this.ossos);
        }
    }

    JM.glb = { ler, Boneco, soltarModelo };
})();
