/* =====================================================================
   aristidesbp_caixa — mod_pdv.js
   Módulo: PDV de Balcão, Validador de Pedidos (WhatsApp), Peso e Sangria
   Registro no roteador: window.ERP_MODULOS.pdv
   Padrão: Plug & Play (IIFE) + Zero Trust
   ===================================================================== */
(function () {
    "use strict";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: ESTADO INTERNO E CHECKSUM LOCAL     */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let pdv = { itens: [], campos: {} }; /* campos: o que foi digitado, para não perder ao trocar de aba */
    let pdvOcupado = false;
    let pedidoValido = null;

    /* Checksum cyrb53 local (garante funcionamento mesmo sem mod_produtos.js) */
    function brNum(x) {
        return parseFloat(String(x || "0").replace(/\./g, "").replace(",", ".")) || 0;
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: CLIENTES (INTEGRAÇÃO SEGURA)        */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    async function clienteDoPedido(x, telCampo) {
        const dig = String(x.tel || telCampo || "").replace(/\D/g, "");
        const nm = function (v) { return String(v || "").trim().toLowerCase(); };
        let c = (dig.length >= 10 && catalogoAtual.clientes.find(function (k) { return k.telefone && k.telefone.slice(-10) === dig.slice(-10); })) ||
            catalogoAtual.clientes.find(function (k) { return nm(k.nome) === nm(x.cliente) && k.cep && k.cep === x.cep; });
        if (!c) {
            c = { id: novoId(), nome: (x.cliente || "Cliente").slice(0, 80), telefone: dig.length >= 10 ? dig : "", endereco: x.endereco || "", cep: x.cep || "", email: "", obs: "", criadoEm: new Date().toISOString(), atualizadoEm: Date.now() };
            catalogoAtual.clientes.push(c);
        } else {
            if (dig.length >= 10 && !c.telefone) c.telefone = dig;
            if (x.endereco) c.endereco = x.endereco;
            if (x.cep) c.cep = x.cep;
            c.atualizadoEm = Date.now();
        }
        await salvarNoIndexedDB(catalogoAtual);
        return c.id;
    }

    function acharCliente(v) {
        const dig = v.replace(/\D/g, ""), nome = v.split(" • ")[0].trim().toLowerCase(), L = catalogoAtual.clientes || [];
        return (dig.length >= 10 && L.find(function (k) { return k.telefone && k.telefone.slice(-10) === dig.slice(-10); })) ||
            L.find(function (k) { return k.nome.toLowerCase() === nome; });
    }

    async function clientePdv() {
        const el = gid("pdv-cli");
        if (!el) return null;
        const v = el.value.trim();
        if (!v) return null;
        const dig = v.replace(/\D/g, ""), nome = v.split(" • ")[0].trim();
        let c = acharCliente(v);
        if (!c) {
            c = { id: novoId(), nome: (/[a-zA-ZÀ-ú]/.test(nome) ? nome : "Cliente " + fmtTel(dig)).slice(0, 80), telefone: dig.length >= 10 ? dig : "", endereco: "", cep: "", email: "", obs: "", criadoEm: new Date().toISOString(), atualizadoEm: Date.now() };
            catalogoAtual.clientes.push(c);
            await salvarNoIndexedDB(catalogoAtual);
        }
        return c.id;
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: VALIDADOR DE PEDIDOS (ZERO TRUST)   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function resolverItem(spec) {
        const f = String(spec).split("_");
        const A = catalogoAtual.produtos.find(function (x) { return String(x.id) === f[0]; });
        if (!A) return { erro: "produto desconhecido (" + f[0] + ")" };
        const ops = A.opcoes || [], sel = {};
        for (let k = 1; k < f.length; k++) {
            const a = f[k].split("-"), g = parseInt(a[0], 10), i = parseInt(a[1], 10);
            if (!ops[g] || !ops[g].itens[i]) return { erro: "opção inválida (" + spec + ")" };
            (sel[g] = sel[g] || []).push(i);
        }
        let cent = Math.round(A.preco * 100);
        const partes = [];
        for (let g = 0; g < ops.length; g++) {
            const o = ops[g], s = sel[g] || [];
            if (o.obrig && !s.length) return { erro: "opção obrigatória ausente: " + o.nome };
            if (s.length > (o.multi ? o.max : 1) || new Set(s).size !== s.length) return { erro: "escolhas demais em " + o.nome };
            s.forEach(function (i) { cent += Math.round(o.itens[i].preco * 100); });
            if (s.length) partes.push(o.nome + ": " + s.map(function (i) { return o.itens[i].nome; }).join(", "));
        }
        return { id: A.id, p: A, preco: cent / 100, nome: A.nome + (A.tamanho ? " (" + A.tamanho + ")" : "") + (partes.length ? " [" + partes.join("; ") + "]" : "") };
    }

    function validarPedido() {
        /* Entrada NÃO confiável: limita tamanho e remove caracteres de controle */
        const txt = gid("val-texto").value.slice(0, 20000).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
        const out = gid("val-resultado");
        const semObs = txt.replace(/^\s*📝.*$/gm, ""); /* o que o cliente escreveu na observação não pode ser lido como dado do pedido */
        let m = semObs.match(/PED:\*?\s*([A-Za-z0-9]+)\|([A-Za-z0-9]+)\|([0-9x;_-]+)\|([A-Za-z0-9]+)/);
        const g = function (re) { return (semObs.match(re) || [])[1] || ""; };
        pedidoValido = null;
        let ia = false;
        if (!m) {
            const mi = semObs.match(/PED-IA:\*?\s*([A-Za-z0-9]+)\|([0-9x;_-]+)\|([A-Za-z0-9]+)/);
            if (mi) { ia = true; m = [mi[0], "", mi[1], mi[2], mi[3]]; }
        }
        if (!m) {
            out.className = "mt-2 text-sm font-bold text-red-600";
            out.textContent = "❌ Linha PED não encontrada (mensagem antiga, incompleta ou apagada).";
            return;
        }
        const ver = m[1], cod = m[2], itensTxt = m[3], erros = [], avisos = [], itens = [];
        let cent = 0;
        if (hashPedido(ia ? cod + "|" + itensTxt : ver + "|" + cod + "|" + itensTxt, "") !== m[4]) {
            erros.push("checksum não confere (texto alterado ou copiado errado)");
        }
        if (!ia && ver !== catalogoAtual.config.versaoCatalogo) {
            avisos.push("catálogo desatualizado: o cliente viu uma versão anterior");
        }
        if (fin.pedidos.some(function (x) { return x.id === cod; })) {
            erros.push("pedido " + cod + " já foi registrado");
        }
        itensTxt.split(";").forEach(function (par) {
            const a = par.split("x"), q = parseInt(a[1], 10), r = resolverItem(a[0]);
            if (r.erro) return erros.push(r.erro);
            if (!(q >= 1 && q <= 99)) return erros.push("quantidade inválida (" + q + ")");
            itens.push({ id: r.id, nome: r.nome, preco: r.preco, qtd: q });
            cent += Math.round(r.preco * 100) * q;
            if (r.p.controla && q > estoqueDe(r.p.id)) avisos.push("estoque insuficiente: " + r.p.nome);
        });
        const msgTotal = brNum(g(/TOTAL:\s*R\$\s*([\d.,]+)/) || g(/\*Total:\s*R\$\s*([\d.,]+)/));
        if (Math.round(msgTotal * 100) !== cent) {
            erros.push("total da mensagem (" + moeda(msgTotal) + ") diferente do seu banco (" + moeda(cent / 100) + ")");
        }
        if (erros.length) {
            out.className = "mt-2 text-sm font-bold text-red-600";
            out.innerHTML = "❌ " + erros.map(esc).join("<br>❌ ");
            return;
        }
        pedidoValido = {
            id: cod, hash: m[4], total: cent / 100, data: new Date().toISOString(), dev: DEV_ID,
            cliente: g(/Cliente:\*?\s*(.+)/).slice(0, 120),
            endereco: g(/(?:Entrega|Local do serviço):\*?\s*(.+)/).slice(0, 200),
            cep: g(/CEP:\*?\s*([\d-]+)/).slice(0, 9),
            itens: itens,
            tel: g(/WhatsApp:\*?\s*([\d+()\s-]+)/).replace(/\D/g, "").slice(0, 15),
            agenda: g(/Agendamento:\*?\s*(.+)/).slice(0, 60),
            trocoPara: brNum(g(/Troco para:\*?\s*R\$\s*([\d.,]+)/)),
            obs: (txt.match(/^\s*📝\s*.+$/gm) || []).map(function (l) { return l.replace(/^\s*📝\s*/, "").slice(0, 200); }).join(" | ")
        };
        out.className = "mt-2 text-sm font-bold text-green-700";
        out.innerHTML = "✅ Íntegro • total pelo seu banco: " + moeda(cent / 100) +
            '<br><span class="font-normal text-gray-700 text-xs">' + itens.map(function (i) { return i.qtd + "x " + esc(i.nome); }).join("<br>") +
            (pedidoValido.obs ? "<br>📝 " + esc(pedidoValido.obs) : "") +
            (pedidoValido.trocoPara ? "<br>💵 Troco para " + moeda(pedidoValido.trocoPara) : "") + "</span>" +
            (avisos.length ? '<br><span class="text-amber-600">⚠️ ' + avisos.map(esc).join("<br>⚠️ ") + "</span>" : "") +
            '<br><button id="btn-val-reg" type="button" class="bg-green-600 text-white px-3 py-1 rounded mt-2">Registrar em Entregas</button>';
        gid("btn-val-reg").onclick = registrarPedido;
    }

    async function registrarPedido() {
        if (!pedidoValido) return;
        pedidoValido.status = "pendente";
        pedidoValido.clienteId = await clienteDoPedido(pedidoValido, gid("val-tel").value);
        fin.pedidos.push(pedidoValido);
        await salvarFin();
        pedidoValido = null;
        gid("val-texto").value = "";
        gid("val-tel").value = "";
        gid("val-resultado").textContent = "✅ Registrado em Entregas (aguardando confirmação).";
        mostrarAlerta("Pedido registrado em Entregas!", "sucesso");
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: PDV DE BALCÃO, PESO E SANGRIA       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function pdvTotal() {
        return (pdv.itens.reduce(function (a, i) { return a + Math.round(i.preco * 100) * i.qtd; }, 0) + Math.round(pdvTaxa() * 100)) / 100;
    }

    const val = function (id) { const e = gid(id); return e ? e.value.trim() : ""; };
    function ehEntrega() { return val("pdv-modo") === "entrega"; }
    function pagaNaEntrega() { return ehEntrega() && val("pdv-pgto") === "entrega"; }
    function pdvTaxa() { return ehEntrega() ? Math.max(0, Math.round((parseFloat(val("pdv-taxa")) || 0) * 100) / 100) : 0; }

    /* Cliente já cadastrado: completa telefone e endereço que ainda estão vazios */
    function pdvPreencherCliente() {
        const v = val("pdv-cli"), c = v && acharCliente(v);
        if (!c || !ehEntrega()) return;
        [["pdv-tel", fmtTel(c.telefone || "")], ["pdv-end", c.endereco], ["pdv-cep", c.cep]].forEach(function (p) {
            if (p[1] && !val(p[0])) { gid(p[0]).value = p[1]; pdv.campos[p[0]] = p[1]; }
        });
    }

    function pdvLimparCampos() {
        pdv.campos = {};
        document.querySelectorAll("#pdv-venda input, #pdv-venda select").forEach(function (e) { if (e.tagName === "SELECT") e.selectedIndex = 0; else e.value = ""; });
    }

    function pdvAchar(q) {
        q = q.trim().toLowerCase();
        if (!q) return [];
        return catalogoAtual.produtos.filter(function (p) {
            return (p.codigo && p.codigo.toLowerCase() === q) || p.nome.toLowerCase().indexOf(q) !== -1;
        }).slice(0, 8);
    }

    function pdvBuscar() {
        const box = gid("pdv-resultados");
        if (!box) return;
        box.innerHTML = pdvAchar(gid("pdv-busca").value).map(function (p) {
            return '<button type="button" data-pdv-add="' + Number(p.id) + '" class="w-full text-left p-3 flex justify-between hover:bg-gray-50"><span>' + esc(p.nome) + (p.tamanho ? ' (' + esc(p.tamanho) + ')' : '') + '</span><b>' + (p.orcamento ? "a combinar" : moeda(p.preco)) + '</b></button>';
        }).join("");
    }

    /* Quantidade do produto já na venda, somando todas as variações dele */
    function pdvQtdDe(id) {
        return pdv.itens.reduce(function (a, i) { return a + (Number(i.id) === Number(id) ? i.qtd : 0); }, 0);
    }

    function pdvTemEstoque(p) {
        if (!p || !p.controla || pdvQtdDe(p.id) + 1 <= estoqueDe(p.id)) return true;
        mostrarAlerta("Estoque insuficiente: " + p.nome, "erro");
        return false;
    }

    function pdvAdd(id) {
        const p = catalogoAtual.produtos.find(function (x) { return Number(x.id) === Number(id); });
        if (!p || !pdvTemEstoque(p)) return;
        if ((p.opcoes || []).length || p.orcamento) return pdvEscolher(p);
        pdvIncluir(String(p.id), { id: p.id, nome: p.nome + (p.tamanho ? " (" + p.tamanho + ")" : ""), preco: p.preco });
    }

    /* 'k' identifica a linha da venda: o mesmo produto com opções diferentes fica em linhas separadas */
    function pdvIncluir(k, item) {
        const it = pdv.itens.find(function (x) { return x.k === k; });
        if (it) it.qtd++;
        else pdv.itens.push({ k: k, id: item.id, nome: item.nome, preco: item.preco, qtd: 1 });
        gid("pdv-busca").value = "";
        pdvBuscar();
        pdvRender();
    }

    /* Janela de opções/adicionais e do preço combinado (item "sob orçamento") */
    function pdvEscolher(p) {
        const velho = gid("pdv-opc");
        if (velho) velho.remove();
        const m = document.createElement("div");
        m.id = "pdv-opc";
        m.style.cssText = "position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px";
        m.innerHTML = '<div class="bg-white rounded shadow p-4 w-full" style="max-width:420px;max-height:90vh;overflow:auto">' +
            '<h3 class="font-bold mb-2">' + esc(p.nome) + '</h3>' +
            (p.opcoes || []).map(function (o, g) {
                return '<div class="mb-3"><b class="text-sm">' + esc(o.nome) + (o.obrig ? " *" : "") + (o.multi ? ' <span class="text-xs text-gray-500">(até ' + Number(o.max) + ')</span>' : "") + '</b>' +
                    o.itens.map(function (it, i) {
                        return '<label class="flex items-center gap-2 py-1 text-sm"><input type="' + (o.multi ? "checkbox" : "radio") + '" name="pdvg' + g + '" data-g="' + g + '" data-i="' + i + '" class="h-5 w-5">' +
                            '<span class="flex-1">' + esc(it.nome) + '</span><span>' + (it.preco ? "+ " + moeda(it.preco) : "") + '</span></label>';
                    }).join("") + '</div>';
            }).join("") +
            (p.orcamento ? '<label class="text-sm font-bold">Preço combinado (R$)<input id="pdv-opc-preco" type="number" min="0.01" step="0.01" class="w-full border rounded p-2 mt-1 text-sm"></label>' : "") +
            '<p id="pdv-opc-erro" class="text-sm text-red-600 font-bold mt-2"></p>' +
            '<div class="flex gap-2 mt-2"><button type="button" id="pdv-opc-nao" class="flex-1 bg-gray-300 text-gray-800 font-bold py-2 rounded text-sm">Voltar</button>' +
            '<button type="button" id="pdv-opc-ok" class="flex-1 bg-green-600 text-white font-bold py-2 rounded text-sm">Adicionar</button></div></div>';
        gid("aba-atual").appendChild(m);
        gid("pdv-opc-nao").onclick = function () { m.remove(); };
        gid("pdv-opc-ok").onclick = function () {
            const spec = String(p.id) + Array.from(m.querySelectorAll("input[data-g]:checked")).map(function (x) { return "_" + x.getAttribute("data-g") + "-" + x.getAttribute("data-i"); }).join("");
            const r = resolverItem(spec);
            let k = spec;
            if (!r.erro && p.orcamento) {
                const v = Math.round((parseFloat(gid("pdv-opc-preco").value) || 0) * 100) / 100;
                if (!(v > 0)) r.erro = "informe o preço combinado";
                r.preco = v; k += "@" + v;
            }
            if (r.erro) { gid("pdv-opc-erro").textContent = "⚠️ " + r.erro; return; }
            if (!pdvTemEstoque(p)) return;
            m.remove();
            pdvIncluir(k, r);
        };
    }

    function pdvQtd(k, d) {
        const it = pdv.itens.find(function (x) { return x.k === k; });
        if (!it) return;
        if (d > 0 && !pdvTemEstoque(catalogoAtual.produtos.find(function (x) { return x.id === it.id; }))) return;
        it.qtd += d;
        if (it.qtd <= 0) pdv.itens = pdv.itens.filter(function (x) { return x !== it; });
        pdvRender();
    }

    function pdvPeso() {
        let esp = 0, sem = 0;
        pdv.itens.forEach(function (i) {
            const p = catalogoAtual.produtos.find(function (x) { return x.id === i.id; });
            if (p && p.peso > 0) esp += p.peso * i.qtd; else sem++;
        });
        const r = parseFloat(gid("pdv-pesoreal").value);
        return { esperado: Math.round(esp * 1000) / 1000, semPeso: sem, tol: Math.max(0.02, esp * 0.03), real: isNaN(r) ? null : r };
    }

    function pdvPesoUI() {
        const w = pdvPeso(), res = gid("pdv-pesores");
        gid("pdv-pesoesp").textContent = w.esperado.toFixed(3).replace(".", ",") + " kg (±" + Math.round(w.tol * 1000) + " g)";
        gid("pdv-pesoaviso").textContent = w.semPeso ? "⚠️ " + w.semPeso + " item(ns) sem peso cadastrado" : "";
        if (w.real === null || !pdv.itens.length) { res.textContent = ""; return; }
        const d = Math.round((w.real - w.esperado) * 1000);
        if (Math.abs(d) <= w.tol * 1000) {
            res.className = "text-sm font-bold mt-1 text-green-700";
            res.textContent = "✅ Peso confere (diferença " + d + " g)";
        } else {
            res.className = "text-sm font-bold mt-1 text-red-600";
            res.textContent = d < 0 ? "⚠️ Faltam " + (-d) + " g" : "⚠️ Sobram " + d + " g";
        }
    }

    function pdvRender() {
        const t = turnoAberto();
        gid("pdv-turno").innerHTML = t ? '<span class="text-green-700 font-bold">🟢 Turno aberto</span>' : '<span class="text-red-600 font-bold">🔴 Sem turno aberto — toque na aba Controle de caixa para abrir.</span>';
        gid("pdv-itens").innerHTML = pdv.itens.map(function (i) {
            return '<div class="flex justify-between items-center py-1 border-b"><span class="text-sm">' + esc(i.nome) + '</span><span><button type="button" data-pdv-q="-1" data-k="' + esc(i.k) + '" class="px-2 font-bold">−</button>' + i.qtd + '<button type="button" data-pdv-q="1" data-k="' + esc(i.k) + '" class="px-2 font-bold">+</button> ' + moeda(i.preco * i.qtd) + '</span></div>';
        }).join("") || '<p class="text-gray-500 text-sm">Sem itens.</p>';

        const total = pdvTotal(), depois = pagaNaEntrega(), din = !depois && gid("pdv-forma").value === "Dinheiro", taxa = pdvTaxa();
        gid("pdv-entrega").classList.toggle("hidden", !ehEntrega());
        gid("pdv-trocopara").classList.toggle("hidden", !depois);
        gid("pdv-forma").classList.toggle("hidden", depois);
        gid("pdv-taxa-linha").textContent = taxa ? "Inclui taxa de entrega: " + moeda(taxa) : "";
        gid("btn-pdv-fin").textContent = ehEntrega() ? "🛵 Registrar entrega" : "✅ Finalizar venda";
        gid("pdv-total").textContent = moeda(total);
        pdvPesoUI();
        gid("pdv-din").classList.toggle("hidden", !din);
        const rec = parseFloat(gid("pdv-recebido").value) || 0;
        gid("pdv-troco").textContent = rec >= total && total > 0 ? "Troco: " + moeda(rec - total) : (rec ? "Faltam " + moeda(total - rec) : "");

        const dl = gid("dl-clientes");
        if (dl) {
            dl.innerHTML = (catalogoAtual.clientes || []).map(function (c) {
                return '<option value="' + esc(c.nome + (c.telefone ? " • " + fmtTel(c.telefone) : "")) + '">';
            }).join("");
        }
    }

    async function pdvFinalizar() {
        if (pdvOcupado) return;
        if (ehEntrega()) return pdvFinalizarEntrega();
        const t = turnoAberto(), total = pdvTotal(), forma = gid("pdv-forma").value;
        const rec = forma === "Dinheiro" ? (parseFloat(gid("pdv-recebido").value) || 0) : total;
        if (!t) return mostrarAlerta("Abra um turno na aba Controle de caixa primeiro.", "erro");
        if (!pdv.itens.length) return mostrarAlerta("Adicione itens à venda.", "erro");
        if (rec < total) return mostrarAlerta("Valor recebido menor que o total.", "erro");

        pdvOcupado = true;
        try {
            const cliId = await clientePdv();
            const w = pdvPeso();
            fin.vendas.push({
                id: novoId(), dev: DEV_ID, turno: t.id, clienteId: cliId, data: new Date().toISOString(),
                itens: pdv.itens.map(function (i) { return { id: i.id, nome: i.nome, preco: i.preco, qtd: i.qtd }; }), total: total, forma: forma, recebido: rec,
                troco: Math.round((rec - total) * 100) / 100,
                peso: w.real === null ? null : { esperado: w.esperado, real: w.real, ok: Math.abs(w.real - w.esperado) <= w.tol }
            });
            baixarEstoque(pdv.itens, -1, "Venda PDV");
            await salvarFin();
            pdv.itens = [];
            pdvLimparCampos();
            pdvRender();
            mostrarAlerta("Venda registrada com sucesso!", "sucesso");
        } catch (err) {
            console.error(err);
            mostrarAlerta("Erro ao registrar venda: " + err.message, "erro");
        } finally {
            pdvOcupado = false;
        }
    }

    /* Entrega feita no balcão ou por telefone: vira um pedido em Entregas. O estoque baixa ao confirmar a entrega, como nos pedidos do WhatsApp */
    async function pdvFinalizarEntrega() {
        const t = turnoAberto(), total = pdvTotal(), taxa = pdvTaxa(), depois = pagaNaEntrega(), forma = val("pdv-forma");
        const cli = val("pdv-cli"), nome = cli.split(" • ")[0].trim(), endereco = val("pdv-end").slice(0, 200), cep = val("pdv-cep").slice(0, 9);
        const tel = (val("pdv-tel") || cli.split(" • ")[1] || "").replace(/\D/g, "").slice(0, 15), trocoPara = depois ? parseFloat(val("pdv-trocopara")) || 0 : 0;
        if (!pdv.itens.length) return mostrarAlerta("Adicione itens à venda.", "erro");
        if (!nome) return mostrarAlerta("Informe o nome do cliente para a entrega.", "erro");
        if (!endereco) return mostrarAlerta("Informe o endereço da entrega.", "erro");
        if (trocoPara && trocoPara < total) return mostrarAlerta("O troco deve ser para um valor maior que o total.", "erro");
        if (!depois && !t) return mostrarAlerta("Abra um turno na aba Controle de caixa para receber agora.", "erro");
        if (!depois && forma === "Dinheiro" && (parseFloat(val("pdv-recebido")) || 0) < total) return mostrarAlerta("Valor recebido menor que o total.", "erro");

        pdvOcupado = true;
        try {
            const c = acharCliente(cli);
            let cliId;
            if (c && !(tel.length >= 10 && c.telefone && c.telefone.slice(-10) !== tel.slice(-10))) {
                if (tel.length >= 10) c.telefone = tel;
                c.endereco = endereco;
                if (cep) c.cep = cep;
                c.atualizadoEm = Date.now();
                await salvarNoIndexedDB(catalogoAtual);
                cliId = c.id;
            } else cliId = await clienteDoPedido({ cliente: nome, tel: tel, endereco: endereco, cep: cep }, "");
            const agora = new Date().toISOString(), itens = pdv.itens.map(function (i) { return { id: i.id, nome: i.nome, preco: i.preco, qtd: i.qtd }; });
            if (taxa) itens.push({ id: 0, nome: "Taxa de entrega", preco: taxa, qtd: 1 });
            const x = { id: "B" + Number(novoId()).toString(36).toUpperCase(), hash: "", total: total, data: agora, dev: DEV_ID, cliente: nome.slice(0, 120), endereco: endereco, cep: cep,
                itens: itens, tel: tel, agenda: "", trocoPara: trocoPara, obs: val("pdv-obs").slice(0, 500), clienteId: cliId, status: "pendente" };
            if (!depois) { x.pago = true; x.forma = forma; x.pagoEm = agora; x.turno = t.id; }
            fin.pedidos.push(x);
            await salvarFin();
            pdv.itens = [];
            pdvLimparCampos();
            pdvRender();
            mostrarAlerta("Entrega registrada! Acompanhe em Entregas.", "sucesso");
        } catch (err) {
            console.error(err);
            mostrarAlerta("Erro ao registrar entrega: " + err.message, "erro");
        } finally {
            pdvOcupado = false;
        }
    }

    async function registrarSangria() {
        const t = turnoAberto(), v = parseFloat(gid("sang-valor").value);
        if (!t) return mostrarAlerta("Abra um turno na aba Controle de caixa.", "erro");
        if (!(v > 0)) return mostrarAlerta("Informe o valor da sangria.", "erro");
        fin.saidas.push({
            id: novoId(), dev: DEV_ID, turno: t.id, data: new Date().toISOString(),
            valor: v, motivo: gid("sang-motivo").value.trim() || "Sangria"
        });
        await salvarFin();
        gid("sang-valor").value = "";
        gid("sang-motivo").value = "";
        mostrarAlerta("Sangria registrada.", "sucesso");
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: RENDERIZAÇÃO DA TELA (ERP_MODULOS)  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    window.ERP_MODULOS.pdv = {
        desenhar: function (root) {
            root.innerHTML =
                '<div class="bg-white rounded shadow p-4 mb-4">' +
                    '<h3 class="font-bold mb-2">🔐 Validar pedido do WhatsApp</h3>' +
                    '<textarea id="val-texto" rows="4" placeholder="Cole aqui a mensagem do cliente" class="w-full border rounded p-2 text-sm"></textarea>' +
                    '<input id="val-tel" inputmode="tel" placeholder="WhatsApp do cliente (opcional)" class="w-full border rounded p-2 text-sm mt-2">' +
                    '<button id="btn-val-ok" type="button" class="bg-adminDark text-white px-4 py-2 rounded text-sm font-bold mt-2">Validar</button>' +
                    '<div id="val-resultado" class="mt-2 text-sm font-bold"></div>' +
                '</div>' +

                '<div id="pdv-turno" class="text-sm mb-3"></div>' +

                '<div class="flex gap-2 mb-2">' +
                    '<input id="pdv-busca" placeholder="Código ou nome (Enter adiciona)" class="flex-1 border rounded p-3 bg-white text-sm">' +
                    '<button id="btn-pdv-scan" type="button" class="bg-adminDark text-white px-4 rounded text-xl" title="Ler código de barras">📷</button>' +
                '</div>' +
                '<div id="pdv-resultados" class="bg-white rounded shadow divide-y mb-4"></div>' +

                '<div id="pdv-venda" class="bg-white rounded shadow p-4">' +
                    '<div id="pdv-itens"></div>' +
                    '<div class="flex justify-between font-bold text-lg border-t pt-2 mt-2"><span>Total</span><span id="pdv-total">R$ 0,00</span></div>' +
                    '<p id="pdv-taxa-linha" class="text-xs text-gray-500"></p>' +
                    '<label class="block text-sm font-bold mt-3">Como o cliente recebe?' +
                        '<select id="pdv-modo" class="w-full border rounded p-2 mt-1 bg-white text-sm"><option value="balcao">🏪 Leva agora (balcão)</option><option value="entrega">🛵 Entrega no endereço</option></select></label>' +
                    '<div class="mt-3 border rounded p-3 bg-gray-50"><b class="text-sm">⚖️ Conferência de peso</b>' +
                        '<p class="text-xs text-gray-600">Esperado: <b id="pdv-pesoesp">0,000 kg</b> <span id="pdv-pesoaviso" class="text-amber-600"></span></p>' +
                        '<input id="pdv-pesoreal" type="number" step="0.001" placeholder="Peso na balança (kg)" class="w-full border rounded p-2 text-sm mt-1">' +
                        '<p id="pdv-pesores" class="text-sm font-bold mt-1"></p>' +
                    '</div>' +
                    '<input id="pdv-cli" list="dl-clientes" placeholder="Cliente: nome ou telefone (opcional no balcão)" class="w-full border rounded p-2 mt-3 text-sm"><datalist id="dl-clientes"></datalist>' +
                    '<div id="pdv-entrega" class="hidden border rounded p-3 bg-gray-50 mt-3"><b class="text-sm">🛵 Dados da entrega</b>' +
                        '<input id="pdv-tel" inputmode="tel" placeholder="WhatsApp do cliente" class="w-full border rounded p-2 text-sm mt-2">' +
                        '<input id="pdv-end" maxlength="200" placeholder="Endereço: rua, número, bairro, referência" class="w-full border rounded p-2 text-sm mt-2">' +
                        '<input id="pdv-cep" inputmode="numeric" maxlength="9" placeholder="CEP (opcional)" class="w-full border rounded p-2 text-sm mt-2">' +
                        '<input id="pdv-taxa" type="number" min="0" step="0.01" placeholder="Taxa de entrega (R$)" class="w-full border rounded p-2 text-sm mt-2">' +
                        '<input id="pdv-obs" maxlength="500" placeholder="Observação (opcional)" class="w-full border rounded p-2 text-sm mt-2">' +
                        '<select id="pdv-pgto" class="w-full border rounded p-2 mt-2 bg-white text-sm"><option value="entrega">Receber na entrega</option><option value="agora">Já vai pagar agora</option></select>' +
                        '<input id="pdv-trocopara" type="number" min="0" step="0.01" placeholder="Troco para quanto? (opcional)" class="w-full border rounded p-2 text-sm mt-2">' +
                    '</div>' +
                    '<select id="pdv-forma" class="w-full border rounded p-2 mt-3 bg-white text-sm"><option>Dinheiro</option><option>Pix</option><option>Cartão</option></select>' +
                    '<div id="pdv-din" class="mt-2"><input id="pdv-recebido" type="number" step="0.01" placeholder="Valor recebido" class="w-full border rounded p-2 text-sm"><p id="pdv-troco" class="font-bold mt-1 text-sm"></p></div>' +
                    '<button id="btn-pdv-fin" type="button" class="w-full bg-green-600 text-white font-bold py-3 rounded mt-3">✅ Finalizar venda</button>' +
                '</div>' +

                '<div class="bg-white rounded shadow p-4 mt-4">' +
                    '<h3 class="font-bold mb-2">💸 Sangria / saída de caixa</h3>' +
                    '<input id="sang-valor" type="number" step="0.01" placeholder="Valor (R$)" class="w-full border rounded p-2 mb-2 text-sm">' +
                    '<input id="sang-motivo" type="text" placeholder="Motivo (ex.: pagamento do motoboy)" class="w-full border rounded p-2 mb-2 text-sm">' +
                    '<button id="btn-sang-ok" type="button" class="w-full bg-adminRed text-white font-bold py-2 rounded text-sm">Registrar sangria</button>' +
                '</div>';

            /* Eventos */
            gid("btn-val-ok").onclick = validarPedido;
            gid("pdv-busca").oninput = pdvBuscar;
            gid("pdv-busca").onkeydown = function (ev) { if (ev.key === "Enter") { const r = pdvAchar(this.value); if (r.length) pdvAdd(r[0].id); } };
            gid("btn-pdv-scan").onclick = function () {
                if (typeof window.abrirScanner !== "function") return mostrarAlerta("Módulo de Scanner (mod_produtos.js) não carregado.", "erro");
                window.abrirScanner(function (cod) {
                    const p = catalogoAtual.produtos.find(function (x) { return x.codigo && x.codigo.toLowerCase() === cod.toLowerCase(); });
                    if (p) { pdvAdd(p.id); mostrarAlerta("Adicionado: " + p.nome, "sucesso"); }
                    else { gid("pdv-busca").value = cod; pdvBuscar(); mostrarAlerta("Código " + cod + " não cadastrado.", "erro"); }
                });
            };
            gid("pdv-resultados").onclick = function (ev) {
                const b = ev.target.closest("[data-pdv-add]");
                if (b) pdvAdd(b.getAttribute("data-pdv-add"));
            };
            gid("pdv-itens").onclick = function (ev) {
                const b = ev.target.closest("[data-pdv-q]");
                if (b) pdvQtd(b.getAttribute("data-k"), parseInt(b.getAttribute("data-pdv-q"), 10));
            };
            document.querySelectorAll("#pdv-venda input, #pdv-venda select").forEach(function (e) {
                if (pdv.campos[e.id] != null) e.value = pdv.campos[e.id];
                e.oninput = function () { pdv.campos[e.id] = e.value; pdvRender(); };
            });
            gid("pdv-cli").onchange = pdvPreencherCliente;
            gid("pdv-modo").onchange = function () { pdvPreencherCliente(); pdvRender(); };
            gid("btn-pdv-fin").onclick = pdvFinalizar;
            gid("btn-sang-ok").onclick = registrarSangria;

            pdvRender();
        }
    };
})();
