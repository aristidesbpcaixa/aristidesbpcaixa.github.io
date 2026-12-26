/* =====================================================================
   salamagia — sw.js (Service Worker da Sala de Magia, só da pasta /VR/)
   Guarda os arquivos do jogo para ele abrir instalado e sem internet. A cada versão nova: trocar VERSAO (o mesmo número da página).
   - Página do jogo: primeiro a internet; sem ela, a guardada. Assim a versão nova sempre chega.
   - Arquivos com ?v= : a cópia guardada, porque o endereço muda quando o arquivo muda.
   - Não guarda: Arsenal, conversas, vídeos nem nada de outro endereço. Só apaga caches que começam com "salamagia-".
   ===================================================================== */
const VERSAO = "2612261251", CACHE = "salamagia-" + VERSAO, PAGINA = "sala_de_magia_v" + VERSAO + ".html";
/* os arquivos do jogo são lidos da própria página, para não haver duas listas */
async function arquivos(html) { return [...html.matchAll(/(?:src|href)="((?:mod_|tela\.css|menu\.css|icones\/|manifest)[^"]*)"/g)].map(m => m[1]); }
self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const c = await caches.open(CACHE), r = await fetch(PAGINA, { cache: "reload" }); if (!r.ok) throw new Error("página " + r.status);
    const html = await r.clone().text(); await c.put(PAGINA, r); await c.add(new Request("sala_de_magia.html", { cache: "reload" }));
    await c.addAll([...new Set([...(await arquivos(html)), "mods_sandbox.html"])]);
    /* a voz é grande (1,4 MB): se não der agora, vem quando for usada */
    for (const v of ["voz/trabalhador.js", "voz/espeak-ng.js", "voz/espeak-ng.data"]) c.add(v).catch(() => {});
  })());
});
self.addEventListener("activate", e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith("salamagia-") && k !== CACHE) await caches.delete(k); await self.clients.claim(); })()));
const DO_JOGO = /^\/VR\/(sala_de_magia[^/]*\.html|mod_[^/]*\.js|tela\.css|menu\.css|manifest\.webmanifest|mods_sandbox\.html|sandbox_ia\.html|icones\/[^/]+|voz\/[^/]+)$/;
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url); if (r.method !== "GET" || u.origin !== location.origin || !DO_JOGO.test(u.pathname)) return;
  const daVersao = u.searchParams.has("v");
  e.respondWith((async () => {
    if (daVersao) { const g = await caches.match(r); if (g) return g; }
    try { const n = await fetch(r); if (n.ok && n.status === 200) { const c = n.clone(); caches.open(CACHE).then(k => k.put(r.mode === "navigate" ? u.pathname : r, c)).catch(() => {}); } return n; }
    catch (x) { const g = await caches.match(r, { ignoreSearch: !daVersao }); if (g) return g; throw x; }
  })());
});
