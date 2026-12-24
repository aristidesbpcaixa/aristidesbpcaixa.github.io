/* NÃO APAGUE. Aposentadoria do Service Worker antigo: o caixa ficava na raiz e agora fica em /caixa/ (que tem o próprio sw.js).
   Nos aparelhos que já usavam o caixa, este arquivo leva o módulo Pro instalado para o endereço novo e se desliga.
   Não apaga dados da loja (eles ficam no IndexedDB, que não muda). */
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) {
  e.waitUntil((async function () {
    try {
      const c = await caches.open("aristidesbp-pro"), antigo = await c.match("./mod_03_agente.js");
      if (antigo && !(await c.match("./caixa/mod_03_agente.js"))) await c.put("./caixa/mod_03_agente.js", antigo);
    } catch (err) {}
    await self.registration.unregister();
  })());
});
