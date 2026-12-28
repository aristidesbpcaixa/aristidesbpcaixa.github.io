/* =====================================================================
   kit — nucleo/Loja.js
   O jogo instalado pela Meta Horizon Store. O aplicativo abre "app.html" (endereço fixo) e deve ir direto para o VR, sem página antes.
   A loja considera o toque no ícone como permissão para abrir o VR; por isso o pedido é feito logo no começo, antes de carregar. Enquanto carrega, a pessoa vê o nome do jogo e uma barra, dentro do VR.
   No navegador comum (site) nada disto liga: "getDigitalGoodsService" só existe no aplicativo instalado.
   Também guarda os arquivos no aparelho (sw.js), para abrir mais rápido e sem internet.
   ===================================================================== */
import { Scene, PerspectiveCamera, Mesh, PlaneGeometry, MeshBasicMaterial, CanvasTexture, Color, SRGBColorSpace } from "three";
export const NA_LOJA = /\/app\.html$/.test(location.pathname) && "getDigitalGoodsService" in window && !!navigator.xr;

export class Loja {
    constructor() {
        if (!NA_LOJA) return; document.body.classList.add("loja"); this.k = 0;
        this.pedido = navigator.xr.isSessionSupported("immersive-vr").then(s => s ? navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor", "hand-tracking", "layers"] }) : null).catch(e => { console.warn("VR", e); return null; });
        if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(e => console.warn("sw", e));
    }
    /* chamado a cada passo do carregamento; no primeiro o desenhista (renderer) já existe e recebe o VR */
    andou(k, jogo) {
        if (!NA_LOJA) return; this.k = k; if (this.cena || !jogo.renderizador) return; const r = jogo.renderizador, c = this.cena = new Scene(), cam = new PerspectiveCamera(60, 1, .05, 20); c.background = new Color(0x12161b);
        const cv = document.createElement("canvas"), x = cv.getContext("2d"); cv.width = 1024; cv.height = 256; x.textAlign = "center"; x.fillStyle = "#f4f1ea"; x.font = "700 104px system-ui,sans-serif"; x.fillText("Kit de Blocos", 512, 120); x.fillStyle = "#c9c4b8"; x.font = "500 46px system-ui,sans-serif"; x.fillText("Montando o parque…", 512, 206); const tx = new CanvasTexture(cv); tx.colorSpace = SRGBColorSpace;
        const pl = (w, h, m, y, z) => { const o = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ toneMapped: false, ...m })); o.position.set(0, y, z); c.add(o); return o; }; pl(1.6, .4, { map: tx, transparent: true }, 1.6, -2.2); pl(1.2, .035, { color: 0x39424d }, 1.32, -2.2); const b = pl(1.2, .035, { color: 0xf0bc5a }, 1.32, -2.195);
        this.limpar = () => { c.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); tx.dispose(); this.limpar = () => { }; };
        this.pedido.then(async s => { if (!s) return; try { if (!jogo.pronto) r.setAnimationLoop(() => { if (!r.xr.isPresenting) return; b.scale.x = Math.max(.02, this.k); b.position.x = -.6 * (1 - b.scale.x); r.render(c, cam); }); await r.xr.setSession(s); } catch (e) { console.warn("VR", e); } });
    }
    acabou() { if (this.limpar) this.limpar(); }
}
