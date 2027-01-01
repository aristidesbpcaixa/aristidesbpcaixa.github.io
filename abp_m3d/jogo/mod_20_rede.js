/* =====================================================================
   salamagia — mod_20_rede.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Ligação entre aparelhos. Não depende do jogo: só leva mensagens e voz (o jogo fica no mod_21_amigos.js).
   1. PONTO DE ENCONTRO: o Realtime do Supabase, num canal com o código da sala. Só quem sabe o código acha o canal. Por ali passam o
      apelido e os dados para um aparelho achar o outro. Nada é gravado em banco; o projeto não tem tabelas.
   2. LIGAÇÃO DIRETA (WebRTC), de cada um com cada um: voz, posição e jogadas. Não passa pelo Supabase.
   3. FILME: cada ligação já nasce com três trilhas: voz, imagem do cinema e som do cinema. As duas do cinema ficam vazias até r.cine(stream);
      quem recebe acha as duas em p.filme (MediaStream).
   A chave da sala tem de 6 a 20 letras e números. Pode ser sorteada ou escolhida pelo dono.
   A chave abaixo é a "publishable", feita para ficar à vista no navegador. NUNCA pôr aqui a chave secreta (service_role).
   Uso: const r = SalaRede.abrir({ codigo, dono, nome, info(), aoEstado(t, erro), aoOla(info), aoEntrar(p), aoSair(p), aoMsg(p, obj), aoDado(p, buf), aoVoz(p, stream), aoFilme(p) })
        r.enviar(obj, id?)   r.rapido(buf)   r.mic(stream|null)   r.cine(stream|null, altura)   r.expulsar(id)   r.sair()   r.pares (Map id -> { id, nome, dono, ligado })
   ===================================================================== */
(function () {
    "use strict";
    const URL_WS = "wss://ungbosqmxycchpcehpbo.supabase.co/realtime/v1/websocket", CHAVE = "sb_publishable_y4umwuILDR-I0KwyL2VKGw_JNjRotJH", MAX = 4;
    const ICE = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }];
    /* sem I, L, O, 0 e 1, que se confundem: 31 letras, 6 casas = quase 900 milhões de códigos */
    const LETRAS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", sorte = n => { const r = []; while (r.length < n) for (const x of crypto.getRandomValues(new Uint8Array(n * 2))) if (x < 248 && r.length < n) r.push(LETRAS[x % 31]); return r.join(""); };
    const limpar = t => String(t || "").normalize("NFD").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20), valido = c => /^[A-Z0-9]{6,20}$/.test(c),
        /* chave que qualquer um adivinha: tudo igual, ou letras e números em sequência */
        facil = c => /^(.)\1+$/.test(c) || ["01234567890123456789", "98765432109876543210", "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "QWERTYUIOP"].some(s => s.includes(c)) || /^(SENHA|CHAVE|TESTE)\d{0,3}$/.test(c), texto = (t, n) => String(t == null ? "" : t).replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, n);

    function abrir(o) {
        const eu = sorte(12), topico = "realtime:bloco-" + o.codigo, pares = new Map(), barrados = new Set(); let ws = null, fim = false, ref = 0, entrei = false, dentro = !!o.dono, bate = 0, tenta = 0, chama = 0, faixa = null, espera = 0, fImg = null, fSom = null, altura = 720, aberta = 0;
        const estado = (t, erro) => { if (!fim) o.aoEstado(t, !!erro); }, cru = (evento, dados, top) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ topic: top || topico, event: evento, payload: dados, ref: String(++ref), join_ref: top ? null : "1" })); };
        const canal = m => { if (entrei) cru("broadcast", { type: "broadcast", event: "s", payload: Object.assign({ de: eu }, m) }); };
        const oi = () => canal({ t: "oi", nome: o.nome, dono: !!o.dono }), cheia = () => pares.size >= MAX - 1;

        /* ---- ponto de encontro ---- */
        function conectar() {
            if (fim) return; estado(dentro ? "" : "Procurando a sala…"); let s; try { s = ws = new WebSocket(URL_WS + "?apikey=" + CHAVE + "&vsn=1.0.0"); } catch (e) { return caiu(); }
            s.onopen = () => { ref = 0; cru("phx_join", { config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, private: false } }); clearInterval(bate); bate = setInterval(() => cru("heartbeat", {}, "phoenix"), 20000); };
            s.onmessage = e => {
                let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.topic !== topico) return;
                if (m.event === "phx_reply" && !entrei) { if (m.payload && m.payload.status === "ok") { entrei = true; tenta = 0; aberta = aberta || performance.now(); estado(o.dono ? "Sala aberta. Seus amigos já podem entrar com a sua chave." : "Procurando a sala…"); oi(); if (!o.dono && !dentro) chamar(); } else { estado("O ponto de encontro recusou a ligação.", true); s.close(); } }
                else if (m.event === "phx_error" || m.event === "phx_close") s.close(); else if (m.event === "broadcast" && m.payload && m.payload.event === "s") ouvir(m.payload.payload || {});
            };
            s.onclose = () => { if (ws === s) caiu(); }; s.onerror = () => { };
        }
        function caiu() { entrei = false; ws = null; clearInterval(bate); if (fim) return; tenta++; if (tenta > 2 && !pares.size) estado("Sem ligação com o ponto de encontro. Confira a internet. Tentando de novo…", true); setTimeout(conectar, Math.min(15000, 800 * 2 ** tenta)); }
        /* visitante: repete o "oi" até o dono responder */
        function chamar() { clearInterval(chama); let n = 0; chama = setInterval(() => { if (dentro || fim) return clearInterval(chama); oi(); if (++n === 5) estado("A sala com essa chave não está aberta agora. Fique aqui: você entra assim que o dono abrir.", true); }, 2000); }
        function ouvir(m) {
            const id = String(m.de || ""); if (!/^[A-Z2-9]{12}$/.test(id) || id === eu || m.para && m.para !== eu || barrados.has(id)) return;
            if (m.t === "oi" && m.dono && o.dono) return canal({ t: "ocupada", para: id });   /* duas salas com a mesma chave: fica a que abriu primeiro */
            if (m.t === "oi" && m.dono && [...pares.values()].some(p => p.dono && p.id !== id)) return;   /* visitante só atende o próprio dono */
            if (m.t === "ocupada") { if (o.dono && performance.now() - aberta < 10000) { estado("Já existe uma sala aberta com essa chave. Se for a sua em outro aparelho, feche lá primeiro. Se não for, troque a chave.", true); acabou(); } return; }
            if (m.t === "oi" || m.t === "ola") {
                if (m.t === "oi") { if (!pares.has(id) && cheia()) { if (o.dono) canal({ t: "cheia", para: id }); return; } if (!dentro) return; canal({ t: "ola", para: id, nome: o.nome, dono: !!o.dono, info: o.info ? o.info() : null }); }
                else { if (m.dono && !dentro) { dentro = true; clearInterval(chama); estado("Achei a sala. Ligando…"); if (o.aoOla) o.aoOla(m.info || {}); setTimeout(oi, 50); } if (!dentro) return; }   /* achou o dono: chama também os outros */
                const p = pares.get(id); if (p && (p.ligado && p.pc.connectionState === "connected" || performance.now() - p.desde < 12000)) return; if (p) tirar(p, true); if (!cheia()) novoPar(id, m, eu > id);
            } else if (m.t === "sinal") { const p = pares.get(id); if (p) sinal(p, m).catch(e => console.warn("sinal:", e)); }
            else if (m.t === "cheia") { estado("A sala está cheia (" + MAX + " pessoas).", true); acabou(); } else if (m.t === "fora" && !o.dono) { estado("Você saiu da sala a pedido do dono.", true); acabou(); } else if (m.t === "tchau") { const p = pares.get(id); if (p) tirar(p); }
        }

        /* ---- ligação direta ---- */
        function novoPar(id, m, ofereco) {
            const pc = new RTCPeerConnection({ iceServers: ICE }), p = { id, nome: texto(m.nome, 20) || "Amigo", dono: !!m.dono, ligado: false, desde: performance.now(), pc, fila: [], cand: [], lote: 0 }; pares.set(id, p);
            p.certo = pc.createDataChannel("certo", { negotiated: true, id: 0 }); p.veloz = pc.createDataChannel("veloz", { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 }); p.veloz.binaryType = "arraybuffer";
            p.certo.onopen = () => { p.ligado = true; for (const x of pares.values()) ajustar(x); clearTimeout(p.prazo); estado(""); o.aoEntrar(p); }; p.certo.onclose = () => tirar(p);
            p.certo.onmessage = e => { if (typeof e.data !== "string" || e.data.length > 20000) return; let x; try { x = JSON.parse(e.data); } catch (y) { return; } if (x && typeof x === "object" && p.ligado) { if (x.t === "tchau") return tirar(p); if (x.t === "fora") { if (p.dono && !o.dono) { estado("Você saiu da sala a pedido do dono.", true); acabou(); } return; } o.aoMsg(p, x); } }; p.veloz.onmessage = e => { if (p.ligado && e.data instanceof ArrayBuffer && e.data.byteLength < 4000) o.aoDado(p, e.data); };
            pc.onicecandidate = e => { if (!e.candidate) return; p.lote = p.lote || setTimeout(() => { p.lote = 0; canal({ t: "sinal", para: id, ice: p.cand.splice(0) }); }, 200); p.cand.push(e.candidate.toJSON()); };
            pc.ontrack = e => { if (pc.getTransceivers().indexOf(e.transceiver) < 1) return o.aoVoz(p, new MediaStream([e.track])); p.filme = p.filme || new MediaStream(); p.filme.addTrack(e.track); if (o.aoFilme) o.aoFilme(p); };
            pc.onconnectionstatechange = () => { const s = pc.connectionState; if (s === "failed") perdeu(p); clearTimeout(p.queda); if (s === "disconnected") p.queda = setTimeout(() => perdeu(p), 8000); };
            p.prazo = setTimeout(() => { if (!p.ligado) perdeu(p); }, 20000);
            if (ofereco) { for (const k of ["audio", "video", "audio"]) pc.addTransceiver(k, { direction: "sendrecv" }); trilhas(p).catch(e => console.warn(e)); pc.createOffer().then(d => pc.setLocalDescription(d)).then(() => canal({ t: "sinal", para: id, sdp: { type: pc.localDescription.type, sdp: estereo(pc.localDescription.sdp) } })).catch(e => console.warn("oferta:", e)); }
        }
        /* voz, imagem e som do cinema, nesta ordem; vale para quem já está e para quem chegar depois */
        async function trilhas(p) { const [a, b, c] = p.pc.getTransceivers().map(t => t.sender); p.voz = a; p.img = b; p.som = c; if (faixa) await a.replaceTrack(faixa); await filmar(p); }
        async function filmar(p) { if (!p.img || !p.som) return; await p.img.replaceTrack(fImg); await p.som.replaceTrack(fSom); await ajustar(p); }
        /* quanto mais gente, menos cada um recebe, para a internet de quem passa o filme aguentar */
        async function ajustar(p) {
            if (!fImg) return; const por = async (s, m) => { const q = s.getParameters(); if (!q.encodings || !q.encodings.length) return; Object.assign(q.encodings[0], m); await s.setParameters(q); };
            try { await por(p.img, { maxBitrate: [2500000, 1500000, 1000000][Math.min(2, Math.max(0, pares.size - 1))], maxFramerate: 30, scaleResolutionDownBy: Math.max(1, altura / 720) }); if (fSom) await por(p.som, { maxBitrate: 128000 }); } catch (e) { console.warn("filme:", e.message); }
        }
        /* o som do cinema (terceira trilha) vai em estéreo */
        const estereo = t => t.split(/(?=^m=)/m).map((s, i) => i === 3 ? s.replace(/useinbandfec=1/g, "useinbandfec=1;stereo=1;sprop-stereo=1;maxaveragebitrate=128000") : s).join("");
        async function sinal(p, m) {
            const pc = p.pc; if (m.sdp && (m.sdp.type === "offer" || m.sdp.type === "answer")) {
                if (m.sdp.type === "offer" ? pc.signalingState !== "stable" : pc.signalingState !== "have-local-offer") return; await pc.setRemoteDescription(m.sdp); p.pronto = true;
                if (m.sdp.type === "offer") { for (const tr of pc.getTransceivers()) tr.direction = "sendrecv"; await trilhas(p); await pc.setLocalDescription(await pc.createAnswer()); canal({ t: "sinal", para: p.id, sdp: { type: pc.localDescription.type, sdp: estereo(pc.localDescription.sdp) } }); }
                for (const c of p.fila.splice(0)) await pc.addIceCandidate(c).catch(() => { });
            }
            if (Array.isArray(m.ice)) for (const c of m.ice.slice(0, 40)) if (p.pronto) await pc.addIceCandidate(c).catch(() => { }); else p.fila.push(c);
        }
        /* caiu sem despedida: tenta de novo algumas vezes */
        function perdeu(p) { const tinha = p.ligado; tirar(p, true); if (fim) return; espera++; if (espera > 3) { estado("As redes não deixaram os aparelhos se ligarem direto. Tentem os dois no Wi-Fi, ou outra rede.", true); return; } estado(tinha ? "A ligação com " + p.nome + " caiu. Tentando de novo…" : "Ainda ligando com " + p.nome + "…"); setTimeout(oi, 500 + Math.random() * 1500); }
        function tirar(p, calado) { if (pares.get(p.id) !== p) return; pares.delete(p.id); clearTimeout(p.prazo); clearTimeout(p.queda); clearTimeout(p.lote); const l = p.ligado; p.ligado = false; try { p.pc.close(); } catch (e) { } if (l) o.aoSair(p); if (!calado && !o.dono && p.dono && !fim) { estado("O dono fechou a sala.", true); acabou(); } }
        const enviar = (x, id) => { const t = JSON.stringify(x); for (const p of pares.values()) if (p.ligado && (!id || p.id === id) && p.certo.readyState === "open") try { p.certo.send(t); } catch (e) { console.warn(e); } };
        function acabou() { if (fim) return; for (const p of [...pares.values()]) { try { if (p.ligado) p.certo.send('{"t":"tchau"}'); } catch (e) { } } canal({ t: "tchau" }); fim = true; clearInterval(chama); clearInterval(bate); removeEventListener("pagehide", acabou); const s = ws; ws = null; const l = [...pares.values()]; setTimeout(() => { if (s) s.close(); for (const p of l) try { p.pc.close(); } catch (e) { } }, 300); for (const p of l) { pares.delete(p.id); clearTimeout(p.prazo); clearTimeout(p.queda); if (p.ligado) { p.ligado = false; o.aoSair(p); } } if (o.aoFim) o.aoFim(); }
        addEventListener("pagehide", acabou); conectar();
        return {
            eu, pares, enviar, sair: acabou, get fim() { return fim; },
            rapido(b) { for (const p of pares.values()) if (p.ligado && p.veloz.readyState === "open" && p.veloz.bufferedAmount < 20000) try { p.veloz.send(b); } catch (e) { } },
            mic(s) { faixa = s ? s.getAudioTracks()[0] || null : null; for (const p of pares.values()) if (p.voz) p.voz.replaceTrack(faixa).catch(e => console.warn(e)); },
            cine(s, alt) { fImg = s ? s.getVideoTracks()[0] || null : null; fSom = s ? s.getAudioTracks()[0] || null : null; altura = alt || 720; for (const p of pares.values()) filmar(p).catch(e => console.warn("filme:", e)); },
            expulsar(id) { if (!o.dono) return; barrados.add(id); canal({ t: "fora", para: id }); const p = pares.get(id); if (!p) return; enviar({ t: "fora" }, id); setTimeout(() => tirar(p), 400); }
        };
    }
    window.SalaRede = { abrir, novoCodigo: () => sorte(6), limpar, valido, facil, texto, MAX };
})();
