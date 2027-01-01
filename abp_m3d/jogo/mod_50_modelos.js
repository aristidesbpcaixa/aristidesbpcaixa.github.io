/* =====================================================================
   abp_m3d — jogo/mod_50_modelos.js
   MEUS MODELOS: instala arquivos .glb neste aparelho e põe no castelo ou no campo.
     objeto       fica parado onde a pessoa colocou (toca o próprio movimento, se tiver)
     personagem   vira para quem chega perto e fala pelas regras (mod_49_regras.js)
     eu           aparece no lugar do jogador: no espelho e na vista de fora
   Os arquivos ficam só neste aparelho (banco "blocoaberto_modelos"). O modelagem_3d grava no mesmo banco pelo botão
   "Levar para o castelo" (modelagem_3d/Castelo.js): a ficha de lá e a daqui têm de ter os mesmos campos.
   Uso: JM.modelos.listar(elemento)   .instalar(nome, dados, tipo)   .perto(p)   .eu
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl || !JM.glb) {
        return;
    }
    const { trs, qAxis, Y } = JM.M;

    const BANCO = "blocoaberto_modelos";
    const TIPOS = { objeto: "Objeto", personagem: "Personagem", eu: "Eu" };
    const VOZES = { grave: .6, normal: 1, aguda: 1.5 };
    const TRI_DEMAIS = 60000;
    const MB_DEMAIS = 60;
    const PERTO = 1.9;
    const CHEGOU = 3.4;
    /* a 30 vezes por segundo o movimento já parece liso, e custa metade */
    const PASSO = 1 / 30;

    /* fichas = o que está guardado; vivos = o que está na cena */
    let fichas = [];
    let vivos = [];
    let eu = null;
    let mexendo = null;
    let pai = null;
    let sobra = 0;

    /* ---------------- o banco ---------------- */
    let ligacao = null;
    function banco() {
        ligacao = ligacao || new Promise((ok, erro) => {
            const r = indexedDB.open(BANCO, 1);
            r.onupgradeneeded = () => r.result.createObjectStore("modelos", { keyPath: "id" });
            r.onsuccess = () => {
                r.result.onversionchange = () => {
                    r.result.close();
                    ligacao = null;
                };
                ok(r.result);
            };
            r.onerror = () => {
                ligacao = null;
                erro(r.error);
            };
        });
        return ligacao;
    }

    async function noBanco(modo, faz) {
        const b = await banco();
        return new Promise((ok, erro) => {
            const t = b.transaction("modelos", modo);
            const r = faz(t.objectStore("modelos"));
            t.oncomplete = () => ok(r.result);
            t.onerror = t.onabort = () => erro(t.error || new Error("O aparelho não deixou guardar."));
        });
    }

    const guardar = ficha => noBanco("readwrite", s => s.put(ficha)).catch(e => avisar("Não consegui guardar: " + e.message, true));

    function avisar(texto, erro) {
        if (window.mostrarAlerta) {
            window.mostrarAlerta(texto, erro ? "erro" : undefined);
        } else {
            JM.aviso(texto);
        }
    }

    /* ---------------- ler e medir ---------------- */
    const lidos = new Map();
    async function modeloDe(ficha) {
        if (!lidos.has(ficha.id)) {
            lidos.set(ficha.id, JM.glb.ler(ficha.dados));
        }
        try {
            return await lidos.get(ficha.id);
        } catch (e) {
            lidos.delete(ficha.id);
            throw e;
        }
    }

    const alturaDe = m => Math.max(.001, m.caixa.maior[1] - m.caixa.menor[1]);

    /* quem vem em centímetros ou gigante ganha um tamanho razoável; quem já está em metros fica como está */
    function escalaBoa(modelo, tipo) {
        const maior = Math.max(...[0, 1, 2].map(k => modelo.caixa.maior[k] - modelo.caixa.menor[k]), .001);
        if (tipo === "objeto") {
            return maior >= .08 && maior <= 6 ? 1 : 1 / maior;
        }
        const alto = alturaDe(modelo);
        return alto >= .5 && alto <= 2.6 ? 1 : 1.7 / alto;
    }

    /* põe os pés no chão e o meio do modelo no lugar pedido. O modelo olha para +z */
    function matriz(modelo, lugar, giro, escala) {
        const { menor, maior } = modelo.caixa;
        const meio = [-(menor[0] + maior[0]) / 2, -menor[1], -(menor[2] + maior[2]) / 2];
        return JM.M.mm(trs(lugar, qAxis(Y, giro), [escala, escala, escala]), trs(meio));
    }

    const casas = n => Math.round(n * 1000) / 1000;

    /* ---------------- pôr e tirar da cena ---------------- */
    async function erguer(ficha, posto) {
        const modelo = await modeloDe(ficha);
        if (!ficha.postos.includes(posto)) {
            return null;
        }
        const boneco = new JM.glb.Boneco(modelo);
        if (ficha.tipo === "objeto" && !boneco.clipe && modelo.clipes.length) {
            boneco.tocar(modelo.clipes[0].nome);
        }
        const v = { ficha, posto, modelo, boneco, giro: posto.giro, chegou: false, espera: 8, regras: JM.regras.ler(ficha.regras), caixa: [0, 0, 0, 0] };
        v.itens = boneco.pecas.map(p => JM.adicionar(p.mesh, null, { nome: "modelo", cen: posto.cen, tex: p.tex }));
        arrumar(v);
        vivos.push(v);
        return v;
    }

    function arrumar(v) {
        const { posto: p, modelo } = v;
        const m = matriz(modelo, [p.x, p.y, p.z], v.giro, p.escala);
        for (const it of v.itens) {
            it.M = m;
        }
        /* o espaço que ocupa no chão. O que é muito grande ou está no alto não barra a passagem */
        const meio = k => (modelo.caixa.maior[k] - modelo.caixa.menor[k]) * p.escala / 2;
        const raio = v.ficha.tipo === "objeto" ? Math.max(meio(0), meio(2)) : .3;
        v.barra = raio < 2 && p.y < 1;
        v.caixa.splice(0, 4, p.x - raio - .2, p.z - raio - .2, p.x + raio + .2, p.z + raio + .2);
    }

    function derrubar(v) {
        for (const it of v.itens) {
            const i = JM.cena.indexOf(it);
            if (i >= 0) {
                JM.cena.splice(i, 1);
            }
        }
        const i = JM.obstaculos.indexOf(v.caixa);
        if (i >= 0) {
            JM.obstaculos.splice(i, 1);
        }
        v.boneco.soltar();
        vivos = vivos.filter(x => x !== v);
    }

    async function serEu(ficha) {
        if (eu) {
            eu.itens.forEach(it => JM.cena.splice(JM.cena.indexOf(it), 1));
            eu.boneco.soltar();
            eu = null;
        }
        if (!ficha) {
            return;
        }
        const modelo = await modeloDe(ficha);
        const boneco = new JM.glb.Boneco(modelo);
        eu = { ficha, modelo, boneco, antes: null, ritmo: 0 };
        eu.itens = boneco.pecas.map(p => JM.adicionar(p.mesh, null, { nome: "jogador", oculto: true, tex: p.tex }));
    }

    /* ---------------- instalar ---------------- */
    async function instalar(nome, dados, tipo) {
        const modelo = await JM.glb.ler(dados);
        const mb = dados.byteLength / 1048576;
        if (modelo.tri > TRI_DEMAIS || mb > MB_DEMAIS) {
            const vai = await JM.tela.perguntar({ texto: `Este modelo é pesado: ${Math.round(modelo.tri / 1000)} mil triângulos e ${mb.toFixed(1)} MB. O celular pode travar. Instalar assim mesmo?`, ok: "Instalar" });
            if (!vai) {
                return null;
            }
        }
        const ficha = { id: "m" + Date.now().toString(36) + Math.floor(Math.random() * 1e4), nome: nome.slice(0, 60), dados, tipo, regras: "", voz: "normal", eu: false, postos: [], quando: Date.now() };
        await noBanco("readwrite", s => s.put(ficha));
        lidos.set(ficha.id, Promise.resolve(modelo));
        fichas.push(ficha);
        return ficha;
    }

    async function escolherArquivo(e) {
        const arquivos = [...e.target.files];
        e.target.value = "";
        for (const a of arquivos) {
            try {
                const nome = a.name.replace(/\.[^.]+$/, "").replace(/[_]+/g, " ");
                const dados = await a.arrayBuffer();
                /* confere antes de perguntar: se o arquivo não serve, a pessoa já fica sabendo */
                const modelo = await JM.glb.ler(dados);
                const i = await JM.tela.perguntar({ tipo: "lista", texto: `O que é "${nome}"?`, itens: ["Objeto: fica parado", "Personagem: fala e olha para mim", "Eu: aparece no meu lugar"], valor: modelo.clipes.length ? 1 : 0 });
                if (i === null) {
                    continue;
                }
                const tipo = Object.keys(TIPOS)[i];
                const ficha = await instalar(nome, dados, tipo);
                if (ficha) {
                    avisar("Instalado: " + nome);
                    if (tipo === "eu") {
                        await vestir(ficha);
                    }
                }
            } catch (erro) {
                console.warn("modelo:", erro);
                avisar(a.name + ": " + erro.message, true);
            }
        }
        desenhar();
    }

    async function vestir(ficha) {
        const liga = !ficha.eu;
        for (const f of fichas) {
            if (f.eu !== (f === ficha && liga)) {
                f.eu = f === ficha && liga;
                await guardar(f);
            }
        }
        await serEu(liga ? ficha : null);
        avisar(liga ? "Pronto. Veja no espelho do salão." : "Você voltou para a aparência do jogo.");
        desenhar();
    }

    /* vai em frente, passinho por passinho, e para antes da parede ou de um móvel */
    function atePoder(p, yaw, longe) {
        const passo = .1;
        let x = p[0];
        let z = p[2];
        for (let d = 0; d < longe; d += passo) {
            const [dx, dz] = JM.castelo.andar([x, p[1], z], -Math.sin(yaw) * passo, -Math.cos(yaw) * passo);
            /* menos de um metro ficaria colado no rosto: até ali vai mesmo com algo na frente */
            if (d < .9) {
                x -= Math.sin(yaw) * passo;
                z -= Math.cos(yaw) * passo;
                continue;
            }
            if (Math.hypot(dx, dz) < passo * .9) {
                break;
            }
            x += dx;
            z += dz;
        }
        return [x, z];
    }

    async function colocar(ficha) {
        const modelo = await modeloDe(ficha);
        const escala = escalaBoa(modelo, ficha.tipo);
        const fundo = (modelo.caixa.maior[2] - modelo.caixa.menor[2]) * escala / 2;
        const longe = Math.min(4, 1.7 + fundo);
        const c = JM.emVR && JM.cabeca ? { p: JM.cabeca.p, yaw: Math.atan2(-JM.cabeca.fh[0], -JM.cabeca.fh[2]) } : JM.cam;
        const [x, z] = atePoder(c.p, c.yaw, longe);
        const posto = { cen: JM.cenario, x: casas(x), y: 0, z: casas(z), giro: c.yaw, escala };
        ficha.postos.push(posto);
        await guardar(ficha);
        mexendo = await erguer(ficha, posto);
        desenhar();
    }

    async function tirar(v) {
        v.ficha.postos = v.ficha.postos.filter(p => p !== v.posto);
        derrubar(v);
        if (mexendo === v) {
            mexendo = null;
        }
        await guardar(v.ficha);
        desenhar();
    }

    async function excluir(ficha) {
        if (!await JM.tela.perguntar({ texto: `Apagar "${ficha.nome}" deste aparelho? Não dá para desfazer.`, ok: "Apagar" })) {
            return;
        }
        vivos.filter(v => v.ficha === ficha).forEach(derrubar);
        if (ficha.eu) {
            await serEu(null);
        }
        if (mexendo && mexendo.ficha === ficha) {
            mexendo = null;
        }
        if (lidos.has(ficha.id)) {
            JM.glb.soltarModelo(await lidos.get(ficha.id));
            lidos.delete(ficha.id);
        }
        fichas = fichas.filter(f => f !== ficha);
        await noBanco("readwrite", s => s.delete(ficha.id));
        desenhar();
    }

    /* ---------------- o personagem ---------------- */
    function dizer(v, f) {
        if (!f) {
            return;
        }
        v.ultima = f;
        if (f.gesto) {
            v.boneco.tocar(f.gesto, false);
        }
        if (!f.dito) {
            return;
        }
        JM.aviso(v.ficha.nome + ": " + f.dito);
        clearTimeout(dizer.relogio);
        dizer.relogio = setTimeout(() => JM.aviso(""), 2500 + f.dito.length * 60);
        /* quem está falando não é interrompido */
        if (!speechSynthesis.speaking) {
            const u = new SpeechSynthesisUtterance(f.dito);
            u.lang = "pt-BR";
            u.pitch = VOZES[v.ficha.voz] || 1;
            speechSynthesis.speak(u);
        }
    }

    async function conversar(v) {
        const { tocar, perguntas } = v.regras;
        if (!perguntas.length) {
            dizer(v, JM.regras.sortear(tocar, v.ultima));
            return;
        }
        const itens = perguntas.map(p => p.pergunta);
        if (tocar.length) {
            itens.push("Só conversar");
        }
        const i = await JM.tela.perguntar({ tipo: "lista", texto: v.ficha.nome, itens });
        if (i !== null) {
            dizer(v, perguntas[i] || JM.regras.sortear(tocar, v.ultima));
        }
    }

    /* o que o botão azul da tela mostra quando a pessoa está do lado de um personagem */
    function perto(p) {
        let achado = null;
        let menor = PERTO;
        for (const v of vivos) {
            const d = Math.hypot(p[0] - v.posto.x, p[2] - v.posto.z);
            if (v.ficha.tipo === "personagem" && v.posto.cen === JM.cenario && v.regras.total && d < menor) {
                menor = d;
                achado = v;
            }
        }
        return achado ? { id: "modelo", t: "Falar com " + achado.ficha.nome.slice(0, 22), faz: () => conversar(achado) } : null;
    }

    function viver(v, p, dt, podeFalar) {
        const dx = p[0] - v.posto.x;
        const dz = p[2] - v.posto.z;
        const longe = Math.hypot(dx, dz);
        if (v === mexendo) {
            return;
        }
        /* vira o corpo devagar para quem está perto; longe, volta para onde olhava */
        const alvo = longe < CHEGOU ? Math.atan2(dx, dz) : v.posto.giro;
        let falta = alvo - v.giro;
        falta -= 2 * Math.PI * Math.round(falta / (2 * Math.PI));
        if (Math.abs(falta) > .01) {
            v.giro += falta * (1 - Math.exp(-dt * 4));
            arrumar(v);
        }
        if (!podeFalar) {
            return;
        }
        if (longe < CHEGOU && !v.chegou) {
            v.chegou = true;
            dizer(v, JM.regras.sortear(v.regras.chegar));
        } else if (longe > CHEGOU * 2) {
            v.chegou = false;
        }
        v.espera -= dt;
        if (v.espera < 0) {
            v.espera = 18 + Math.random() * 20;
            if (longe < CHEGOU * 1.6) {
                dizer(v, JM.regras.sortear(v.regras.vezes, v.ultima));
            }
        }
    }

    /* ---------------- a cada quadro ---------------- */
    function meuCorpo(dt) {
        const emVR = JM.emVR && JM.cabeca;
        const p = emVR ? JM.cabeca.p : JM.cam.p;
        const giro = emVR ? Math.atan2(-JM.cabeca.fh[0], -JM.cabeca.fh[2]) : JM.cam.yaw;
        const andou = eu.antes ? Math.hypot(p[0] - eu.antes[0], p[2] - eu.antes[2]) / Math.max(dt, .001) : 0;
        eu.antes = [p[0], 0, p[2]];
        eu.ritmo += ((andou > 12 ? 0 : andou) - eu.ritmo) * Math.min(1, dt * 10);
        const noAr = !emVR && JM.cam.y > .02;
        const quer = noAr ? "pular" : eu.ritmo > 3.2 ? "correr" : eu.ritmo > .25 ? "andar" : "parado";
        if (!eu.boneco.tocar(quer) && quer === "correr") {
            eu.boneco.tocar("andar");
        }
        eu.boneco.avancar(dt);
        const escala = JM.opcoes.altura / 100 / alturaDe(eu.modelo);
        eu.M = matriz(eu.modelo, [p[0], emVR ? 0 : JM.cam.y, p[2]], giro + Math.PI, escala);
        const fora = !JM.emVR && JM.vista && JM.vista.fora && !JM.sela;
        for (const it of eu.itens) {
            it.M = eu.M;
            it.oculto = !fora;
        }
    }

    function animar(dt) {
        sobra += dt;
        const p = JM.emVR && JM.cabeca ? JM.cabeca.p : JM.cam.p;
        const passo = sobra >= PASSO ? sobra : 0;
        if (passo) {
            sobra = 0;
        }
        if (eu) {
            meuCorpo(dt);
        }
        const podeFalar = !(JM.menu && JM.menu.aberto) && !(JM.batalha && JM.batalha.lutando) && !document.hidden;
        for (const v of vivos) {
            const aqui = v.posto.cen === JM.cenario;
            const jaBarra = JM.obstaculos.includes(v.caixa);
            /* trocar de cenário esvazia a lista de obstáculos: aqui o modelo volta para ela */
            if (aqui && v.barra && v !== mexendo && !jaBarra) {
                JM.obstaculos.push(v.caixa);
            } else if (jaBarra && (!aqui || !v.barra || v === mexendo)) {
                JM.obstaculos.splice(JM.obstaculos.indexOf(v.caixa), 1);
            }
            if (!aqui || !passo) {
                continue;
            }
            if (Math.hypot(p[0] - v.posto.x, p[2] - v.posto.z) < 25) {
                v.boneco.avancar(passo);
            }
            if (v.ficha.tipo === "personagem") {
                viver(v, p, passo, podeFalar);
            }
        }
    }

    /* ---------------- a página da telinha ---------------- */
    function criar(tipo, texto, onde, classe) {
        const e = document.createElement(tipo);
        if (texto) {
            e.textContent = texto;
        }
        if (classe) {
            e.className = classe;
        }
        if (tipo === "button") {
            e.type = "button";
        }
        onde.append(e);
        return e;
    }

    function botao(texto, onde, faz, classe) {
        const b = criar("button", texto, onde, classe);
        b.onclick = async () => {
            b.disabled = true;
            try {
                await faz();
            } catch (e) {
                console.warn("modelos:", e);
                avisar(e.message, true);
            }
            b.disabled = false;
        };
        return b;
    }

    function paginaMexer() {
        const v = mexendo;
        const mudar = faz => () => {
            faz(v.posto);
            v.posto.x = casas(v.posto.x);
            v.posto.z = casas(v.posto.z);
            v.giro = v.posto.giro;
            arrumar(v);
            return guardar(v.ficha);
        };
        /* os lados são os de quem está olhando */
        const anda = (lado, frente) => mudar(p => {
            const g = JM.emVR && JM.cabeca ? Math.atan2(-JM.cabeca.fh[0], -JM.cabeca.fh[2]) : JM.cam.yaw;
            p.x += (lado * Math.cos(g) - frente * Math.sin(g)) * .25;
            p.z += (-lado * Math.sin(g) - frente * Math.cos(g)) * .25;
        });
        criar("h2", "Arrumar: " + v.ficha.nome, pai);
        const grade = criar("div", "", pai, "mod-grade");
        botao("⬅️ Esquerda", grade, anda(-1, 0));
        botao("➡️ Direita", grade, anda(1, 0));
        botao("⬆️ Longe", grade, anda(0, 1));
        botao("⬇️ Perto", grade, anda(0, -1));
        botao("↩️ Girar", grade, mudar(p => {
            p.giro += Math.PI / 12;
        }));
        botao("↪️ Girar", grade, mudar(p => {
            p.giro -= Math.PI / 12;
        }));
        botao("➕ Maior", grade, mudar(p => {
            p.escala = Math.min(1000, p.escala * 1.1);
        }));
        botao("➖ Menor", grade, mudar(p => {
            p.escala = Math.max(.0001, p.escala / 1.1);
        }));
        botao("🔼 Subir", grade, mudar(p => {
            p.y = Math.min(8, casas(p.y + .1));
        }));
        botao("🔽 Descer", grade, mudar(p => {
            p.y = Math.max(0, casas(p.y - .1));
        }));
        const fim = criar("div", "", pai, "fila");
        botao("✅ Pronto", fim, () => {
            mexendo = null;
            desenhar();
        }, "ok");
        botao("Tirar daqui", fim, () => tirar(v));
    }

    function campoRegras(ficha, carta) {
        const d = criar("details", "", carta);
        criar("summary", "📜 O que ele fala", d);
        criar("p", "Uma regra por linha. Exemplo: \"Ao chegar: Olá!\". Entre colchetes, um movimento do modelo.", d, "aj");
        const t = criar("textarea", "", d, "campo");
        t.rows = 6;
        t.value = ficha.regras || "";
        t.placeholder = JM.regras.EXEMPLO;
        t.setAttribute("aria-label", "Regras de " + ficha.nome);
        modeloDe(ficha).then(m => {
            if (m.clipes.length) {
                criar("p", "Movimentos dele: " + m.clipes.map(c => c.nome).join(", "), d, "aj");
            }
        }, () => { /* o erro já aparece ao colocar */ });
        const fila = criar("div", "", d, "fila");
        botao("💾 Guardar", fila, async () => {
            ficha.regras = t.value;
            const lidas = JM.regras.ler(t.value);
            vivos.filter(v => v.ficha === ficha).forEach(v => {
                v.regras = lidas;
                v.chegou = false;
            });
            await guardar(ficha);
            avisar(lidas.total + (lidas.total === 1 ? " regra guardada." : " regras guardadas."));
        }, "ok");
        botao("Pôr o exemplo", fila, () => {
            t.value = JM.regras.EXEMPLO;
        });
        const voz = botao("🔊 Voz: " + ficha.voz, fila, async () => {
            const nomes = Object.keys(VOZES);
            ficha.voz = nomes[(nomes.indexOf(ficha.voz) + 1) % nomes.length];
            voz.textContent = "🔊 Voz: " + ficha.voz;
            await guardar(ficha);
        });
    }

    function cartao(ficha) {
        const carta = criar("article", "", pai, "mod-carta");
        criar("h3", ficha.nome, carta);
        criar("p", TIPOS[ficha.tipo] + " · " + (ficha.dados.byteLength / 1048576).toFixed(1) + " MB" + (ficha.eu ? " · em uso" : ""), carta, "aj");
        const fila = criar("div", "", carta, "fila");
        if (ficha.tipo === "eu") {
            botao(ficha.eu ? "Parar de usar" : "🧍 Usar como eu", fila, () => vestir(ficha), "ok");
        } else {
            botao("📍 Colocar aqui", fila, () => colocar(ficha), "ok");
        }
        botao("Tipo", fila, async () => {
            const nomes = Object.keys(TIPOS);
            const i = await JM.tela.perguntar({ tipo: "lista", texto: "O que ele é?", itens: nomes.map(n => TIPOS[n]), valor: nomes.indexOf(ficha.tipo) });
            if (i === null || nomes[i] === ficha.tipo) {
                return;
            }
            if (ficha.eu) {
                await vestir(ficha);
            }
            ficha.tipo = nomes[i];
            if (ficha.tipo === "eu") {
                vivos.filter(v => v.ficha === ficha).forEach(derrubar);
                ficha.postos = [];
            }
            await guardar(ficha);
            desenhar();
        });
        botao("🗑️ Apagar", fila, () => excluir(ficha));
        vivos.filter(v => v.ficha === ficha).forEach((v, i) => {
            const l = criar("div", "", carta, "fila");
            criar("span", (i + 1) + "º " + (v.posto.cen === "fora" ? "no campo" : "no salão"), l);
            botao("✋ Arrumar", l, () => {
                mexendo = v;
                desenhar();
            });
            botao("Tirar", l, () => tirar(v));
        });
        if (ficha.tipo === "personagem") {
            campoRegras(ficha, carta);
        }
    }

    function desenhar() {
        if (!pai) {
            return;
        }
        pai.textContent = "";
        if (mexendo) {
            paginaMexer();
            return;
        }
        criar("p", "Arquivos .glb, guardados só neste aparelho. Seus amigos ainda não veem os seus modelos.", pai, "aj");
        const fila = criar("div", "", pai, "fila");
        const rotulo = criar("label", "📂 Instalar .glb", fila, "bt-arq");
        const arquivo = criar("input", "", rotulo);
        arquivo.type = "file";
        arquivo.multiple = true;
        arquivo.accept = ".glb,.vrm,model/gltf-binary,application/octet-stream";
        arquivo.onchange = escolherArquivo;
        if (!fichas.length) {
            criar("p", "Nenhum modelo ainda.", pai, "rot");
        }
        [...fichas].sort((a, b) => b.quando - a.quando).forEach(cartao);
        criar("p", "Personagem seu: no Modelagem 3D, toque em Exportar e em Levar para o castelo. No VR, escolha o arquivo antes de entrar.", pai, "aj");
    }

    /* relê o banco: um personagem pode ter chegado do modelagem_3d com o jogo aberto */
    async function reler() {
        const novas = (await noBanco("readonly", s => s.getAll())).filter(f => !fichas.some(x => x.id === f.id));
        fichas.push(...novas);
        return novas.length;
    }

    function listar(elemento) {
        pai = elemento;
        desenhar();
        reler().then(n => n && desenhar(), e => console.warn("modelos:", e));
    }

    JM.modelos = {
        listar,
        instalar,
        colocar,
        perto,
        /* no espelho, o corpo de quem joga */
        get eu() {
            return eu && !JM.sela ? eu.boneco.pecas.map(p => [p.mesh, eu.M, p.tex]).filter(([, m]) => m) : null;
        },
        /* para os testes */
        get fichas() {
            return fichas;
        },
        get vivos() {
            return vivos;
        },
        vestir
    };

    JM.registrar("modelos", 96, async () => {
        JM.ganchos.push(animar);
        /* não segura a abertura do jogo: os modelos chegam quando estiverem prontos */
        reler().then(async () => {
            for (const f of fichas) {
                try {
                    for (const posto of f.postos) {
                        await erguer(f, posto);
                    }
                    if (f.eu) {
                        await serEu(f);
                    }
                } catch (e) {
                    console.warn("modelo " + f.nome + ":", e);
                }
            }
        }).catch(e => console.warn("modelos:", e));
    });
})();
