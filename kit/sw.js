/* kit — sw.js: guarda os arquivos do jogo no aparelho. Só é ligado no aplicativo da loja (nucleo/Loja.js).
   Arquivo com "?v=" nunca muda: vale o guardado. Página .html: tenta a internet primeiro; sem internet, vale a guardada. Versão nova apaga a velha. */
const NOME = "kit-app-";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
    const u = new URL(e.request.url), v = u.searchParams.get("v"); if (e.request.method !== "GET" || u.origin !== location.origin || !u.pathname.startsWith(new URL(".", location).pathname) || e.request.headers.has("range")) return;
    if (/^\d{10}$/.test(v || "")) e.respondWith((async () => { const c = await caches.open(NOME + v), g = await c.match(e.request.url); if (g) return g; const r = await fetch(e.request); if (r.status === 200) e.waitUntil(c.put(e.request.url, r.clone()).then(() => limpar(v)).catch(() => { })); return r; })());
    else if (e.request.mode === "navigate" && u.pathname.endsWith("/app.html")) e.respondWith((async () => { const c = await caches.open(NOME + "pagina"), k = u.origin + u.pathname; try { const r = await fetch(e.request, { cache: "no-cache" }); if (r.status === 200) e.waitUntil(c.put(k, r.clone())); return r; } catch (er) { return await c.match(k) || new Response("Sem internet. Ligue o Wi-Fi e abra de novo.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }); } })());
});
let limpo = "";
async function limpar(v) { if (limpo === v) return; limpo = v; for (const n of await caches.keys()) if (n.startsWith(NOME) && n !== NOME + v && n !== NOME + "pagina") await caches.delete(n); }
