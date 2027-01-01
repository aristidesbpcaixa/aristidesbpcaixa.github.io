/* =====================================================================
   salamagia — mod_01_nucleo.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Núcleo: matemática 3D, construtor de geometria, contexto WebGL2 e registro de módulos.
   Padrão: Plug & Play (IIFE) + Zero Trust. Os outros módulos só usam window.JM.
   Registro: JM.registrar(nome, ordem, funcao) — o mod_09_inicio.js roda todos em ordem.
   ===================================================================== */
(function () {
    "use strict";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: MATEMÁTICA (vetores, quaternions, matrizes) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const { sin, cos, PI, hypot, min, max, abs, sqrt } = Math;
    const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
        mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
        cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
        len = a => hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1)), mix3 = (a, b, t) => add(a, mul(sub(b, a), t)),
        clamp = (x, a, b) => max(a, min(b, x));
    const qAxis = (ax, t) => { const s = sin(t / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, cos(t / 2)]; },
        qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
        qNorm = q => { const l = hypot(...q); return q.map(x => x / l); }, qInv = q => [-q[0], -q[1], -q[2], q[3]],
        qRot = (q, v) => { const u = [q[0], q[1], q[2]], t = mul(cross(u, v), 2); return add(add(v, mul(t, q[3])), cross(u, t)); },
        qLerp = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1; return qNorm(a.map((x, i) => x + (b[i] * s - x) * t)); },
        qFromTo = (a, b) => { const d = dot(a, b); if (d < -.9999) return qAxis(abs(a[0]) < .9 ? norm(cross(a, [1, 0, 0])) : [0, 0, 1], PI); const c = cross(a, b); return qNorm([...c, 1 + d]); };
    const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], Q0 = [0, 0, 0, 1];
    const trs = (p, q = Q0, s = [1, 1, 1]) => { const a = mul(qRot(q, X), s[0]), b = mul(qRot(q, Y), s[1]), c = mul(qRot(q, Z), s[2]); return new Float32Array([...a, 0, ...b, 0, ...c, 0, ...p, 1]); },
        mm = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
        mp = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]],
        md = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]],
        viewOf = (p, q) => { const i = qInv(q); return trs(qRot(i, mul(p, -1)), i); },
        persp = (f, a, n, r) => { const t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]); };
    const lin = h => [16, 8, 0].map(s => Math.pow((h >> s & 255) / 255, 2.2));
    const M = { sin, cos, PI, hypot, min, max, abs, sqrt, add, sub, mul, dot, cross, len, norm, mix3, clamp, qAxis, qMul, qNorm, qInv, qRot, qLerp, qFromTo, X, Y, Z, Q0, trs, mm, mp, md, viewOf, persp, lin };

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: TEXTURAS DO SHADER E CONSTRUTOR DE GEOMETRIA */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* Índice do material usado no shader (4º número de mat()): */
    const T = { liso: 0, piso: 1, parede: 2, madeira: 3, veludo: 4, ferro: 5, papel: 6, quadro: 7, pedra: 8, chama: 9, vidro: 10, cinema: 11, xadrez: 12, grama: 13, tabua: 14, livros: 15, agua: 16, estrelas: 18, placa: 19, painel: 20, liga: 21, dados: 22, espelho: 23, terreno: 24, ceu: 25, blocos: 26, modelo: 27 };

    class B {
        constructor() { this.v = []; this.i = []; this.n = 0; this.M = trs([0, 0, 0]); this.c = [1, 1, 1]; this.m = [.5, 0, 0, 0]; }
        mat(hex, rough = .5, metal = 0, tex = 0, em = 0) { this.c = lin(hex); this.m = [rough, metal, tex, em]; return this; }
        at(p, q, f) { const o = this.M; this.M = mm(o, trs(p, q)); f(this); this.M = o; return this; }
        vx(p, n, u = 0, w = 0) { this.v.push(...mp(this.M, p), ...norm(md(this.M, n)), ...this.c, ...this.m, u, w); return this.n++; }
        tri(a, b, c) { this.i.push(a, b, c); }
        poly(ps, n, uv) {
            const c = cross(sub(ps[1], ps[0]), sub(ps[2], ps[0]));
            if (dot(c, n) < 0) { ps = [...ps].reverse(); uv = uv && [...uv].reverse(); }
            const k = ps.map((p, i) => this.vx(p, n, uv ? uv[i][0] : 0, uv ? uv[i][1] : 0));
            for (let i = 2; i < k.length; i++) this.tri(k[0], k[i - 1], k[i]); return this;
        }
        box(x, y, z, w, h, d, b = .004) {
            const H = [w / 2, h / 2, d / 2]; b = min(b, ...H.map(q => q * .9)); const C = [x, y, z], S = [-1, 1];
            const P = (s, full) => C.map((c, a) => c + s[a] * (H[a] - (a === full ? 0 : b)));
            for (let a = 0; a < 3; a++) for (const s of S) {
                const u = (a + 1) % 3, w2 = (a + 2) % 3, n = [0, 0, 0]; n[a] = s;
                this.poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const q = [0, 0, 0]; q[a] = s; q[u] = i; q[w2] = j; return P(q, a); }), n);
                for (const t of S) { const n2 = [0, 0, 0]; n2[a] = s; n2[u] = t; this.poly([[-1, a], [1, a], [1, u], [-1, u]].map(([j, f]) => { const q = [0, 0, 0]; q[a] = s; q[u] = t; q[w2] = j; return P(q, f); }), norm(n2)); }
            }
            for (const i of S) for (const j of S) for (const k of S) this.poly([0, 1, 2].map(f => P([i, j, k], f)), norm([i, j, k]));
            return this;
        }
        cyl(a, b, r0, r1 = r0, sg = 20, caps = 3) {
            const d = sub(b, a), L = len(d), w = norm(d), u = norm(cross(w, abs(w[1]) < .9 ? Y : X)), v = cross(w, u), sl = (r0 - r1) / L, R = [[], []], e = [[], []];
            for (let i = 0; i <= sg; i++) {
                const t = i / sg * 2 * PI, o = add(mul(u, cos(t)), mul(v, sin(t))), n = norm(add(o, mul(w, sl)));
                e[0].push(add(a, mul(o, r0))); e[1].push(add(b, mul(o, r1))); R[0].push(this.vx(e[0][i], n)); R[1].push(this.vx(e[1][i], n));
            }
            for (let i = 0; i < sg; i++) { this.tri(R[0][i], R[0][i + 1], R[1][i + 1]); this.tri(R[0][i], R[1][i + 1], R[1][i]); }
            if (caps & 1 && r0 > 1e-4) this.poly(e[0].slice(1), mul(w, -1)); if (caps & 2 && r1 > 1e-4) this.poly(e[1].slice(1), w);
            return this;
        }
        lathe(a, dir, pr, sg = 20) { for (let i = 1; i < pr.length; i++) this.cyl(add(a, mul(dir, pr[i - 1][0])), add(a, mul(dir, pr[i][0])), pr[i - 1][1], pr[i][1], sg, (i === 1 ? 1 : 0) | (i === pr.length - 1 ? 2 : 0)); return this; }
        tube(ps, r, sg = 10) {
            const rr = i => Array.isArray(r) ? r[i] : r; let u = null, pv = null;
            const Rg = ps.map((p, i) => {
                const d = norm(sub(ps[min(i + 1, ps.length - 1)], ps[max(i - 1, 0)]));
                u = u ? norm(sub(u, mul(d, dot(u, d)))) : norm(cross(d, abs(d[1]) < .9 ? Y : X)); const v = cross(d, u), k = [], e = [];
                for (let j = 0; j <= sg; j++) { const t = j / sg * 2 * PI, o = add(mul(u, cos(t)), mul(v, sin(t))); e.push(add(p, mul(o, rr(i)))); k.push(this.vx(e[j], o)); }
                if (pv) for (let j = 0; j < sg; j++) { this.tri(pv[j], pv[j + 1], k[j + 1]); this.tri(pv[j], k[j + 1], k[j]); } pv = k; return [e, d];
            });
            this.poly(Rg[0][0].slice(1), mul(Rg[0][1], -1)); const l = Rg[Rg.length - 1]; this.poly(l[0].slice(1), l[1]);
            return this;
        }
        ring(c, ri, ro, t, sg = 24) {
            for (let i = 0; i < sg; i++) {
                const a = i / sg * 2 * PI, b = (i + 1) / sg * 2 * PI, p = (r, g, z) => [c[0] + r * cos(g), c[1] + r * sin(g), c[2] + z], h = t / 2, m = (a + b) / 2, o = [cos(m), sin(m), 0];
                this.poly([p(ro, a, h), p(ro, b, h), p(ro, b, -h), p(ro, a, -h)], o); this.poly([p(ri, a, h), p(ri, b, h), p(ri, b, -h), p(ri, a, -h)], mul(o, -1));
                for (const s of [1, -1]) this.poly([p(ri, a, h * s), p(ro, a, h * s), p(ro, b, h * s), p(ri, b, h * s)], [0, 0, s]);
            }
            return this;
        }
        /* extrusão de polígono simples no plano XY (espessura t, centrada em z) */
        ext(pts, t, z = 0) {
            let A = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A < 0) pts = [...pts].reverse(); const h = t / 2;
            pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; this.poly([[...p, z + h], [...q, z + h], [...q, z - h], [...p, z - h]], norm([q[1] - p[1], p[0] - q[0], 0])); });
            const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), I = pts.map((_, i) => i); let g = 0;
            while (I.length > 2 && g++ < 900) for (let k = 0; k < I.length; k++) {
                const a = I[(k + I.length - 1) % I.length], b = I[k], c = I[(k + 1) % I.length], [p, q, r] = [pts[a], pts[b], pts[c]];
                if (cr(p, q, r) <= 1e-12) { if (abs(cr(p, q, r)) <= 1e-12) { I.splice(k, 1); break; } continue; }
                if (I.some(j => j !== a && j !== b && j !== c && cr(p, q, pts[j]) >= 0 && cr(q, r, pts[j]) >= 0 && cr(r, p, pts[j]) >= 0)) continue;
                for (const s of [1, -1]) this.poly([p, q, r].map(o => [...o, z + h * s]), [0, 0, s]); I.splice(k, 1); break;
            }
            return this;
        }
        ball(c, r, sg = 12) {
            for (let i = 0; i < sg / 2; i++) {
                const f = k => [cos(k / (sg / 2) * PI), sin(k / (sg / 2) * PI)], [y0, r0] = f(i), [y1, r1] = f(i + 1); let p = null;
                for (let j = 0; j <= sg; j++) { const t = j / sg * 2 * PI, a = [cos(t) * r0, y0, sin(t) * r0], b = [cos(t) * r1, y1, sin(t) * r1], k = [this.vx(add(c, mul(a, r)), a), this.vx(add(c, mul(b, r)), b)]; if (p) { this.tri(p[0], k[0], k[1]); this.tri(p[0], k[1], p[1]); } p = k; }
            }
            return this;
        }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: REGISTRO DE MÓDULOS E CONTEXTO WEBGL2 */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const JM = window.JM = { versao: "1", M, B, T, ganchos: [], cena: [], luzes: [], modulos: [], gl: null, cv: null };
    const msg = () => document.getElementById("msg");
    JM.aviso = t => { const el = msg(); if (el) el.textContent = t; };
    JM.erro = t => { console.error(t); JM.aviso("⚠️ " + t); };
    /* Abertura: a página só aparece quando tudo estiver pronto. A barra anda com o que já terminou de verdade:
       arquivos que chegaram (até 40%), módulos montados (até 95%) e o primeiro desenho da sala. */
    const cg = document.getElementById("carrega"), respiro = () => new Promise(ok => { requestAnimationFrame(() => setTimeout(ok, 0)); setTimeout(ok, 80); });
    let falhou = false;
    JM.carga = {
        andar(k) { if (!cg) return; document.getElementById("carrega-b").style.transform = "scaleX(" + min(1, k) + ")"; cg.querySelector(".trilho").setAttribute("aria-valuenow", Math.round(k * 100)); },
        falha(t) { falhou = true; if (!cg) return; cg.classList.add("falhou"); document.getElementById("carrega-t").textContent = t; },
        async fim() { if (falhou) return; JM.carga.andar(1); await respiro(); document.body.classList.remove("carregando"); if (cg) { cg.classList.add("fim"); setTimeout(() => cg.remove(), 500); } }
    };
    addEventListener("error", e => { const a = e.target; if (a && a.tagName === "SCRIPT" && document.body.classList.contains("carregando")) JM.carga.falha("Não consegui carregar uma parte do jogo (" + a.src.split("/").pop().split("?")[0] + "). Confira a internet e recarregue."); }, true);
    JM.registrar = (nome, ordem, fn) => { JM.modulos.push({ nome, ordem, fn }); JM.carga.andar(.4 * (1 - .85 ** JM.modulos.length)); };
    JM.iniciar = async () => {
        JM.modulos.sort((a, b) => a.ordem - b.ordem);
        let n = 0; for (const m of JM.modulos) { JM.carga.andar(.4 + .55 * n++ / JM.modulos.length); await respiro(); try { await m.fn(JM); } catch (e) { JM.erro("módulo " + m.nome + ": " + (e && e.message)); } }
        JM.carga.andar(.95); await respiro(); try { JM.desenharAgora(); } catch (e) { console.error(e); }   /* o primeiro desenho é o mais demorado: fica escondido pela abertura */
        await JM.carga.fim();
    };

    /* Cria o contexto WebGL2 (necessário para o shader e para o modo VR) */
    JM.cv = document.getElementById("c");
    JM.gl = JM.cv.getContext("webgl2", { antialias: true, xrCompatible: true, alpha: false, powerPreference: "high-performance" });
    if (!JM.gl) { JM.carga.falha("Este navegador não oferece WebGL 2. Abra no navegador do Quest ou em um Chrome atualizado."); return; }
    const gl = JM.gl;

    /* O navegador pode tirar a placa de vídeo da página (falta de memória, óculos em repouso). Tudo o que foi desenhado se perde:
       avisa, sai do VR e recarrega. Se acontecer duas vezes em um minuto, não insiste sozinho: deixa o botão. */
    const queda = document.getElementById("queda"), QK = "blocoaberto_queda", mostrarQueda = (t, bt) => { if (!queda) return; queda.hidden = false; document.getElementById("queda-texto").textContent = t; document.getElementById("queda-bt").textContent = bt; };
    let antes = 0; try { antes = +sessionStorage.getItem(QK) || 0; } catch (e) { }
    if (queda) document.getElementById("queda-bt").addEventListener("click", () => { if (JM.semVideo) location.reload(); else queda.hidden = true; });
    if (antes && Date.now() - antes < 20000) { mostrarQueda("A imagem do jogo parou e a página foi recarregada. Digite a senha para continuar: a conversa e a partida de xadrez estão guardadas.", "Entendi"); }
    JM.cv.addEventListener("webglcontextlost", e => {
        e.preventDefault(); if (JM.semVideo) return; JM.semVideo = true; const insiste = Date.now() - antes < 60000; try { sessionStorage.setItem(QK, Date.now()); } catch (x) { }
        if (JM.sessao) { try { Promise.resolve(JM.sessao.end()).catch(() => { }); } catch (x) { } }
        mostrarQueda(insiste ? "A imagem do jogo parou de novo. Feche outras abas do navegador e toque em Recarregar." : "A imagem do jogo parou. Recarregando…", "Recarregar");
        if (!insiste) { const ir = () => location.reload(); JM.cv.addEventListener("webglcontextrestored", () => setTimeout(ir, 600)); setTimeout(ir, 4000); }
    });

    /* Transforma uma construção de geometria em buffers na GPU. f recebe um B. */
    JM.mesh = f => {
        const b = new B(); f(b);
        const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
        const bv = gl.createBuffer(), bi = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bv); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(b.v), gl.STATIC_DRAW);
        let o = 0; [3, 3, 3, 4, 2].forEach((s, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 60, o); o += s * 4; });
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(b.i), gl.STATIC_DRAW);
        gl.bindVertexArray(null);
        return { vao, n: b.i.length, bufs: [bv, bi] };
    };
    /* devolve a memória de uma malha que não vai mais ser usada (mods criam e apagam objetos o tempo todo) */
    JM.soltarMalha = m => { gl.deleteVertexArray(m.vao); for (const b of m.bufs || []) gl.deleteBuffer(b); };
    /* Põe uma malha na cena. M = matriz do objeto (padrão: parada na origem). */
    JM.adicionar = (mesh, Mx, extra) => { const it = Object.assign({ mesh, M: Mx || trs([0, 0, 0]), hi: 0 }, extra || {}); JM.cena.push(it); return it; };
})();
