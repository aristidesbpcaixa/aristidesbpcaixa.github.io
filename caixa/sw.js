/* Service Worker aristidesbp_caixa — só guarda arquivos do próprio app (mesma origem). Nunca toca em APIs/Supabase/IA e nunca guarda dados do usuário (ficam no IndexedDB cifrado). */
const VERSAO = "aristidesbp-caixa-v2312262312"; /* mude a cada publicação */
const PRO = "aristidesbp-pro"; /* guarda o mod_03 que o cliente instalou; nunca é apagado nas atualizações */
const ARQUIVOS = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-512-maskable.png", "./logo.png",
  "./nucleo.js", "./sandbox_ia.html", "./mod_01_avisos.js", "./mod_02_configs.js", "./mod_04_pro.js", "./mod_05_loja.js", "./mod_06_produtos.js",
  "./mod_07_pdv.js", "./mod_08_entregas.js", "./mod_09_financeiro.js", "./mod_10_clientes.js", "./mod_11_gerador.js",
  "./mod_12_controlecaixa.js", "./mod_13_dashboard.js"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSAO).then(function (c) {
    return Promise.all(ARQUIVOS.map(function (u) { return c.add(u).catch(function () {}); })); /* arquivo ausente não impede a instalação */
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSAO && k !== PRO; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== self.location.origin) return; /* APIs externas passam direto */
  /* Módulo Pro: se o site não tem o arquivo (404) ou não há internet, usa o que foi instalado neste aparelho */
  if (/\/mod_03_agente\.js$/.test(u.pathname)) {
    e.respondWith(fetch(r).catch(function () { return null; }).then(function (res) {
      if (res && res.ok) { const cp = res.clone(); caches.open(PRO).then(function (c) { c.put("./mod_03_agente.js", cp); }); return res; }
      return caches.open(PRO).then(function (c) { return c.match("./mod_03_agente.js"); }).then(function (m) { return m || res || Response.error(); });
    }));
    return;
  }
  /* Rede primeiro (pega atualização); sem internet usa o cache */
  e.respondWith(fetch(r).then(function (res) {
    if (res && res.ok) { const cp = res.clone(); caches.open(VERSAO).then(function (c) { c.put(r, cp); }); }
    return res;
  }).catch(function () {
    return caches.match(r, { ignoreSearch: true }).then(function (m) { return m || (r.mode === "navigate" ? caches.match("./index.html") : Response.error()); });
  }));
});
