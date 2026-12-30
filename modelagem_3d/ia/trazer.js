/* modelagem_3d — ia/trazer.js: copia para cá a IA que a pessoa já configurou no abpvr, neste mesmo aparelho. Só lê os bancos de lá; as chaves vêm cifradas como estão e continuam valendo com a mesma senha.
     await temLa() -> true se há uma IA com senha no abpvr · await trazer() */
const PARES = [["abpvr_ia_chat", "modelagem_ia_chat"], ["abpvr_ia", "modelagem_ia"]], LOCAIS = ["_opcoes", "_voz"];
const espera = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
/* abre sem criar: banco que não existe devolve null */
const abrir = nome => new Promise(ok => { const r = indexedDB.open(nome); let nada = false; r.onupgradeneeded = () => { nada = true; r.transaction.abort(); }; r.onsuccess = () => nada ? (r.result.close(), ok(null)) : ok(r.result); r.onerror = () => ok(null); r.onblocked = () => ok(null); });
export async function temLa() { const b = await abrir("abpvr_ia"); if (!b) return false; try { return b.objectStoreNames.contains("Registros") && !!await espera(b.transaction("Registros").objectStore("Registros").get(4)); } finally { b.close(); } }
export async function trazer() {
    for (const [de, para] of PARES) {
        const a = await abrir(de); if (!a) continue; const lojas = [...a.objectStoreNames]; if (!lojas.length) { a.close(); continue; }
        const t = a.transaction(lojas), forma = {}, tudo = {}; await Promise.all(lojas.map(async n => { const s = t.objectStore(n); forma[n] = { o: { keyPath: s.keyPath, autoIncrement: s.autoIncrement }, i: [...s.indexNames].map(k => { const x = s.index(k); return [k, x.keyPath, { unique: x.unique, multiEntry: x.multiEntry }]; }) }; const [v, k] = await Promise.all([espera(s.getAll()), espera(s.getAllKeys())]); tudo[n] = v.map((x, i) => [x, k[i]]); })); const versao = a.version; a.close();
        const b = await new Promise((ok, no) => { const r = indexedDB.open(para, versao); r.onupgradeneeded = () => { for (const n of lojas) if (!r.result.objectStoreNames.contains(n)) { const s = r.result.createObjectStore(n, forma[n].o); for (const [k, c, x] of forma[n].i) s.createIndex(k, c, x); } }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error("feche as outras abas da Modelagem 3D e tente de novo")); });
        try { await new Promise((ok, no) => { const x = b.transaction(lojas, "readwrite"); x.oncomplete = ok; x.onerror = x.onabort = () => no(x.error); for (const n of lojas) { const s = x.objectStore(n); for (const [v, k] of tudo[n]) s.keyPath === null ? s.put(v, k) : s.put(v); } }); } finally { b.close(); }
    }
    for (const k of LOCAIS) try { const v = localStorage.getItem("abpvr_ia" + k); if (v && !localStorage.getItem("modelagem_ia" + k)) localStorage.setItem("modelagem_ia" + k, v); } catch (e) { }
}
