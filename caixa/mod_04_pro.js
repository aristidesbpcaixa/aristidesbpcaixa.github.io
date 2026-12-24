/* =====================================================================
   aristidesbp_caixa — mod_04_pro.js
   Módulo: Versão Pro. Mostra o que o mod_03 (agente de IA e Supabase) faz
   e instala, neste aparelho, o arquivo que o cliente recebeu ao comprar.
   Com o mod_03 presente, este módulo só mostra "Pro ativa" em Configurações.
   ===================================================================== */
(function () {
    "use strict";

    const CACHE_PRO = "aristidesbp-pro"; /* o mesmo nome está no sw.js */

    /* 🔒 Só instala arquivo reconhecido: código de fora teria acesso a todos os dados da loja.
       A cada versão nova do mod_03, acrescente aqui o SHA-256 dela (e mantenha os anteriores). */
    const ACEITOS = [
        "5a912b3133fb6694e3ba795571a70e16d7d99358a7165b7c2177ab9607376ba4"
    ];

    const ativo = function () { return typeof window.agenteIr === "function"; };

    async function sha256(bytes) {
        return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
    }

    async function instalar(file) {
        if (!("serviceWorker" in navigator) || !window.caches) throw new Error("Este navegador não permite instalar o Pro. Use o Chrome, o Edge ou o Safari, fora da janela anônima.");
        const reg = await navigator.serviceWorker.getRegistration();
        if (!reg || !reg.active) throw new Error("O sistema ainda está se preparando. Recarregue a página e tente de novo.");
        const bytes = await file.arrayBuffer();
        if (ACEITOS.indexOf(await sha256(bytes)) === -1) throw new Error("Este arquivo não é o módulo Pro original (ou é de outra versão). Peça o arquivo certo ao suporte.");
        const cache = await caches.open(CACHE_PRO);
        await cache.put("./mod_03_agente.js", new Response(bytes, { headers: { "Content-Type": "text/javascript; charset=utf-8" } }));
        mostrarAlerta("Versão Pro instalada! Entre com a sua senha para começar.", "sucesso");
        setTimeout(function () { location.reload(); }, 1500);
    }

    function ligarInstalacao(root) {
        const inp = root.querySelector("[data-pro-arquivo]");
        inp.onchange = async function () {
            const f = inp.files && inp.files[0];
            inp.value = "";
            if (!f) return;
            try { await instalar(f); } catch (e) { console.error(e); mostrarAlerta(e.message, "erro"); }
        };
    }

    function botaoInstalar(rotulo) {
        return '<label class="block text-center bg-adminDark text-white font-bold rounded px-4 py-3 text-sm cursor-pointer">' + rotulo + '<input type="file" data-pro-arquivo class="hidden"></label>';
    }

    /* Cartão dentro de Configurações */
    window.proCartao = function (root) {
        if (!root) return;
        root.innerHTML = '<div class="bg-white rounded shadow p-4 border-l-4 border-blue-600">' +
            (ativo()
                ? '<h3 class="font-bold text-gray-800 mb-2">Versão Pro ativa</h3><p class="text-sm text-gray-600 mb-3">Recebeu um arquivo mais novo do módulo Pro? Instale por cima: seus dados e conexões continuam.</p>' + botaoInstalar("📥 Atualizar módulo Pro")
                : '<h3 class="font-bold text-gray-800 mb-2">☁️ Backup na nuvem e agente de IA <b class="selo-pro">PRO</b></h3><p class="text-sm text-gray-600 mb-3">Guarde uma cópia criptografada fora do aparelho e tenha um ajudante de IA que conhece a sua loja.</p>' +
                    '<button type="button" data-aba="agente" class="w-full text-white font-bold rounded px-4 py-3 text-sm" style="background:#2563eb">Conhecer a versão Pro</button>') +
            '</div>';
        if (ativo()) ligarInstalacao(root);
    };

    if (ativo()) return; /* o mod_03 carregou: a tela do agente é a dele */

    const RECURSOS = [
        ["💬", "Chat com o agente de IA", "Pergunte sobre produtos, estoque e vencimentos da sua loja."],
        ["🧾", "Leitura de boletos", "Mande a foto ou o PDF: ele prepara a conta e você só confirma."],
        ["🎤", "Voz, fotos e arquivos", "Fale com o agente e ouça as respostas."],
        ["📚", "Fontes", "Ensine as regras do seu negócio para ele responder do seu jeito."],
        ["🤖", "Atendente no catálogo", "Responde seus clientes e monta o pedido para o WhatsApp."],
        ["☁️", "Backup na nuvem", "Cópia criptografada fora do aparelho, para o caso de perda ou troca."]
    ];

    window.ERP_MODULOS.agente = {
        desenhar: function (root) {
            root.innerHTML =
                '<div class="bg-white rounded-lg shadow p-6 mb-4 text-center border-l-4 border-blue-600">' +
                    '<div style="font-size:40px;line-height:1">🔒</div>' +
                    '<h2 class="text-2xl font-extrabold text-gray-800 mt-2">Disponível só na versão <b class="selo-pro">PRO</b></h2>' +
                    '<p class="text-sm text-gray-600 mt-2">O resto do sistema é seu e continua funcionando sem limite. O Pro acrescenta inteligência artificial e nuvem.</p>' +
                '</div>' +
                '<div class="space-y-3 mb-4">' + RECURSOS.map(function (r) {
                    return '<div class="bg-white rounded shadow p-4 flex items-start gap-3"><span class="text-2xl leading-none">' + r[0] + '</span><div><b class="text-sm text-gray-800">' + r[1] + '</b><p class="text-xs text-gray-600">' + r[2] + '</p></div></div>';
                }).join("") + '</div>' +
                '<p class="text-xs text-gray-500 mb-4">Para usar a IA e a nuvem é preciso ter conta nos serviços escolhidos (por exemplo, Gemini e Supabase), que podem ter custo próprio.</p>' +
                '<a href="https://wa.me/' + WHATS_PRO + '?text=' + encodeURIComponent("Olá! Uso o aristidesbp caixa e quero a versão Pro.") + '" target="_blank" rel="noopener noreferrer" class="block text-center bg-green-600 text-white font-bold rounded px-4 py-3 mb-3">📱 Quero a versão Pro</a>' +
                botaoInstalar("🔑 Já comprei: instalar o arquivo") +
                '<p class="text-xs text-gray-500 mt-2 text-center">Escolha o arquivo que você recebeu. Seus dados continuam os mesmos.</p>';
            ligarInstalacao(root);
        }
    };
})();
