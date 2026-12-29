/* caixa de jogos — ambientes/cinema/guardados.js: vídeos, músicas e imagens que a pessoa guardou no jogo, para escolher dentro do VR. Ficam só neste aparelho (IndexedDB "caixadejogos_cinema"), sem senha. */
let banco = null;
const abrir = () => banco || (banco = new Promise((ok, no) => { const r = indexedDB.open("caixadejogos_cinema", 1); r.onupgradeneeded = () => { r.result.createObjectStore("itens", { keyPath: "id" }); r.result.createObjectStore("arquivos"); }; r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); banco = null; }; ok(r.result); }; r.onerror = () => { banco = null; no(r.error); }; }));
async function usar(modo, f) { const d = await abrir(); return new Promise((ok, no) => { const t = d.transaction(["itens", "arquivos"], modo), r = f(t.objectStore("itens"), t.objectStore("arquivos")); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error || new Error("Falha ao gravar.")); }); }
export const listar = async () => ((await usar("readonly", i => i.getAll())) || []).sort((a, b) => b.em - a.em).map(o => ({ nome: o.nome, tipo: o.tipo, guardado: o.id, de: "Guardado, " + Math.max(.1, o.tam / 1048576).toFixed(1).replace(".", ",") + " MB" }));
export async function guardar(f) {
    const a = f.arquivo, id = "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); let e = {}; try { e = await navigator.storage.estimate(); if (navigator.storage.persist) navigator.storage.persist().catch(() => { }); } catch (x) { } if (e.quota && e.quota - e.usage < a.size * 1.1) throw new Error("Não há espaço livre para " + Math.ceil(a.size / 1048576) + " MB.");
    try { await usar("readwrite", (i, q) => { q.put(a, id); return i.put({ id, nome: f.nome, tipo: f.tipo, tam: a.size, em: Date.now() }); }); } catch (x) { throw new Error(x && x.name === "QuotaExceededError" ? "Não há espaço livre no aparelho." : "Não deu para guardar."); } return id;
}
export async function ler(id) { const a = await usar("readonly", (i, q) => q.get(id)); if (!a) throw new Error("Este arquivo não está mais guardado."); return a; }
export const apagar = id => usar("readwrite", (i, q) => { q.delete(id); return i.delete(id); });
