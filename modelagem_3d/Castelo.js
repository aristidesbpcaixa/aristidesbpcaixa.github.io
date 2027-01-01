/* =====================================================================
   modelagem_3d — Castelo.js
   Leva o personagem para o castelo do Bloco Aberto (pasta abp_m3d), sem baixar e instalar na mão.
   As duas páginas são do mesmo endereço, então enxergam o mesmo banco do navegador: aqui se grava, lá se lê.
   A ficha tem de ter os mesmos campos de abp_m3d/jogo/mod_50_modelos.js.
     await levar(blob, nome, regras)     regras = o texto de Programa.js, quando é um NPC pré-programado
   ===================================================================== */
const BANCO = "blocoaberto_modelos";

function abrir() {
    return new Promise((ok, erro) => {
        const r = indexedDB.open(BANCO, 1);
        r.onupgradeneeded = () => r.result.createObjectStore("modelos", { keyPath: "id" });
        r.onsuccess = () => ok(r.result);
        r.onerror = () => erro(r.error);
    });
}

export async function levar(blob, nome, regras = "") {
    const ficha = {
        id: "m" + Date.now().toString(36) + Math.floor(Math.random() * 1e4),
        nome: nome.replace(/\.glb$/, "").replace(/_+/g, " ").slice(0, 60),
        dados: await blob.arrayBuffer(),
        tipo: "personagem",
        regras: String(regras || ""),
        voz: "normal",
        eu: false,
        postos: [],
        quando: Date.now()
    };
    const banco = await abrir();
    try {
        await new Promise((ok, erro) => {
            const t = banco.transaction("modelos", "readwrite");
            t.objectStore("modelos").put(ficha);
            t.oncomplete = ok;
            t.onerror = t.onabort = () => erro(t.error || new Error("sem espaço no aparelho"));
        });
    } finally {
        banco.close();
    }
}
