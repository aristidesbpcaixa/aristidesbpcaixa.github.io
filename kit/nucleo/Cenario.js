/* =====================================================================
   kit — nucleo/Cenario.js
   Terreno plano: céu, sol com sombra, grama e árvores ao longe. Tudo feito por código, sem arquivos.
   Trocar o cenário = outra classe com os mesmos nomes: montar(), animar(dt, foco), limite.
   ===================================================================== */
import { Group, Mesh, InstancedMesh, PlaneGeometry, CircleGeometry, CylinderGeometry, BufferGeometry, Float32BufferAttribute, InstancedBufferAttribute, MeshStandardMaterial, MeshLambertMaterial, CanvasTexture, RepeatWrapping, SRGBColorSpace, DirectionalLight, HemisphereLight, Fog, Vector3, Vector4, Matrix4, Quaternion, Color, DoubleSide, PMREMGenerator, Scene, Sky, mergeGeometries, MathUtils } from "three";

const sorte = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function tela(n, f) { const c = document.createElement("canvas"); c.width = c.height = n; f(c.getContext("2d"), n); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8; return t; }
/* chão: milhares de folhinhas pintadas, que emendam nas bordas */
const chao = () => tela(1024, (g, n) => { const r = sorte(7); g.fillStyle = "#4a5a2a"; g.fillRect(0, 0, n, n); g.lineCap = "round"; for (let i = 0; i < 26000; i++) { const x = r() * n, y = r() * n, a = r() * 6.28, l = 5 + r() * 15, k = i / 26000, s = r(); g.strokeStyle = s > .93 ? `hsl(${46 + r() * 10},${30 + r() * 15}%,${32 + r() * 18}%)` : `hsl(${74 + r() * 26},${32 + r() * 18}%,${13 + k * 14 + r() * 12}%)`; g.lineWidth = 1 + r() * 1.7; for (const dx of [0, x < 20 ? n : x > n - 20 ? -n : 0]) for (const dy of [0, y < 20 ? n : y > n - 20 ? -n : 0]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + Math.cos(a) * l * .5 + r() * 3, y + dy + Math.sin(a) * l * .5, x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke(); if (!dx && !dy) continue; } } });
const tufo = () => { const t = tela(256, (g, n) => { const r = sorte(21); g.clearRect(0, 0, n, n); for (let i = 0; i < 46; i++) { const x = n * (.12 + .76 * r()), h = n * (.35 + .6 * r()), q = (r() - .5) * n * .42, w = 5 + r() * 6, k = g.createLinearGradient(0, n, 0, n - h); k.addColorStop(0, `hsl(${76 + r() * 14},34%,17%)`); k.addColorStop(1, `hsl(${62 + r() * 24},${30 + r() * 12}%,${30 + r() * 16}%)`); g.fillStyle = k; g.beginPath(); g.moveTo(x - w / 2, n); g.quadraticCurveTo(x + q * .2 - w * .3, n - h * .6, x + q, n - h); g.quadraticCurveTo(x + q * .3 + w * .4, n - h * .5, x + w / 2, n); g.fill(); } }); t.wrapS = t.wrapT = 1001; return t; };
const folhas = () => { const t = tela(512, (g, n) => { const r = sorte(33); g.clearRect(0, 0, n, n); for (let i = 0; i < 520; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * n * .44, x = n / 2 + Math.cos(a) * d, y = n / 2 + Math.sin(a) * d; g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.fillStyle = `hsl(${78 + r() * 34},${34 + r() * 18}%,${13 + i / 520 * 17 + r() * 8}%)`; g.beginPath(); g.ellipse(0, 0, 14 + r() * 9, 6 + r() * 4, 0, 0, 7); g.fill(); g.restore(); } }); t.wrapS = t.wrapT = 1001; return t; };

/* folha vista por trás recebe a mesma luz da frente (senão fica preta) */
const semVerso = s => { s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;"); };
export class Cenario {
    constructor(jogo) { this.jogo = jogo; this.raiz = new Group(); this.limite = 42; this.vazios = Array.from({ length: 16 }, () => new Vector4(0, 0, 0, 0)); this.giros = Array.from({ length: 16 }, () => new Vector4(1, 0, 0, 0)); }
    montar() {
        const { cena, renderizador } = this.jogo, sol = new Vector3().setFromSphericalCoords(1, MathUtils.degToRad(52), MathUtils.degToRad(38)); this.sol = sol;
        /* céu: também vira o reflexo de tudo que brilha */
        const ceu = new Sky(); ceu.scale.setScalar(900); const u = ceu.material.uniforms; u.rayleigh.value = 1.1; u.mieCoefficient.value = .006; u.mieDirectionalG.value = .8; u.sunPosition.value.copy(sol); if (u.showSunDisc) u.showSunDisc.value = 0;
        const s2 = new Scene(); s2.add(ceu); const chaoR = new Mesh(new CircleGeometry(400, 24).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: 0x3c4a24, emissive: 0x2a3418 })); chaoR.position.y = -2; s2.add(chaoR); const pm = new PMREMGenerator(renderizador); cena.environment = pm.fromScene(s2, .03, .1, 1000).texture; cena.environmentIntensity = .55; pm.dispose(); cena.add(ceu); this.ceu = ceu;
        cena.fog = new Fog(0xa9bcc6, 70, 420); cena.add(new HemisphereLight(0xcfe2f2, 0x55602f, .7));
        const luz = new DirectionalLight(0xfff0d8, 3.1); luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048); Object.assign(luz.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 }); luz.shadow.bias = -.0004; luz.shadow.normalBias = .03; cena.add(luz, luz.target); this.luz = luz;
        /* chão, com manchas grandes para não parecer repetido */
        const t = chao(); t.repeat.set(150, 150); const m = new MeshStandardMaterial({ map: t, roughness: 1, envMapIntensity: .3 });
        m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vCh;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvCh=position.xz;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vCh;float hC(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float nC(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hC(i),hC(i+vec2(1,0)),f.x),mix(hC(i+vec2(0,1)),hC(i+vec2(1,1)),f.x),f.y);}").replace("#include <map_fragment>", "#include <map_fragment>\nfloat mC=nC(vCh*.09)*.6+nC(vCh*.31)*.4;diffuseColor.rgb*=mix(vec3(.78,.86,.7),vec3(1.28,1.18,.95),mC);"); };
        const g = new PlaneGeometry(600, 600).rotateX(-Math.PI / 2), ch = new Mesh(g, m); ch.receiveShadow = true; this.chao = ch; this.raiz.add(ch); this.grama(); this.arvores(); cena.add(this.raiz);
    }
    /* tufos de grama em volta da pessoa: são sempre os mesmos, que dão a volta quando ela anda. Não nascem dentro dos blocos (vazios) */
    grama() {
        const n = 7500, R = 15, r = sorte(5), q = new PlaneGeometry(.46, .2); q.translate(0, .092, 0); const g = mergeGeometries([q, q.clone().rotateY(Math.PI / 3), q.clone().rotateY(-Math.PI / 3)]), no = g.attributes.normal; for (let i = 0; i < no.count; i++) no.setXYZ(i, 0, 1, 0);
        const lug = new Float32Array(n * 4); for (let i = 0; i < n; i++) lug.set([r() * 2 * R, r() * 2 * R, r() * 6.28, .55 + r() * .75], i * 4); g.setAttribute("lug", new InstancedBufferAttribute(lug, 4)); this.uG = { foco: { value: new Vector3() }, tG: { value: 0 }, vaz: { value: this.vazios }, gir: { value: this.giros } };
        const m = new MeshLambertMaterial({ map: tufo(), alphaTest: .42, side: DoubleSide }); m.onBeforeCompile = s => { semVerso(s); Object.assign(s.uniforms, this.uG); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 lug;uniform vec3 foco;uniform float tG;uniform vec4 vaz[16];uniform vec4 gir[16];").replace("#include <begin_vertex>", `
            vec2 pG=mod(lug.xy-foco.xz+${R}.,${2 * R}.)-${R}.+foco.xz;float eG=lug.w*smoothstep(${R}.,${R * .7},distance(pG,foco.xz));
            for(int i=0;i<16;i++){vec2 dG=pG-gir[i].zw;vec2 lG=vec2(dG.x*gir[i].x-dG.y*gir[i].y,dG.x*gir[i].y+dG.y*gir[i].x);if(lG.x>vaz[i].x&&lG.x<vaz[i].y&&lG.y>vaz[i].z&&lG.y<vaz[i].w)eG=0.;}
            float cG=cos(lug.z),sG=sin(lug.z);vec3 transformed=vec3(position.x*cG+position.z*sG,position.y,-position.x*sG+position.z*cG)*eG;transformed.x+=sin(tG*1.4+pG.x*.7+pG.y*.4)*.035*position.y*4.*eG;transformed.xz+=pG;`); };
        this.tufos = new InstancedMesh(g, m, n); const I = new Matrix4(); for (let i = 0; i < n; i++) this.tufos.setMatrixAt(i, I); this.tufos.frustumCulled = false; this.tufos.receiveShadow = true; this.raiz.add(this.tufos);
    }
    arvores() {
        const r = sorte(91), tex = folhas(), mf = new MeshLambertMaterial({ map: tex, alphaTest: .5, side: DoubleSide }), mt = new MeshStandardMaterial({ color: 0x4a3a2a, roughness: 1 }); mf.onBeforeCompile = semVerso;
        for (let k = 0; k < 2; k++) {
            const tr = [new CylinderGeometry(.13, .3, 4, 8).translate(0, 2, 0)], fl = [], no = new Vector3(); for (let i = 0; i < 5; i++) { const a = i * 1.26 + k; tr.push(new CylinderGeometry(.03, .1, 2.6, 5).translate(0, 1.3, 0).rotateZ(.75).rotateY(a).translate(0, 2.6 + i * .28, 0)); }
            for (let i = 0; i < 95; i++) { const a = r() * 6.28, h = r(), R = (k ? 1.9 : 2.5) * Math.sin(Math.PI * (.14 + .8 * h)) * (.62 + .38 * r()), q = new PlaneGeometry(1.75, 1.75).rotateX((r() - .5) * 2.2).rotateY(r() * 6.28).translate(Math.cos(a) * R, 2.9 + h * (k ? 5.4 : 4), Math.sin(a) * R), p = q.attributes.position, n = q.attributes.normal; for (let j = 0; j < 4; j++) { no.set(p.getX(j), (p.getY(j) - 4.6) * .8, p.getZ(j)).normalize(); n.setXYZ(j, no.x, no.y, no.z); } fl.push(q); }
            const N = 48, T = new InstancedMesh(mergeGeometries(tr.map(g => g.toNonIndexed())), mt, N), F = new InstancedMesh(mergeGeometries(fl), mf, N), M = new Matrix4(), Q = new Quaternion(), c = new Color();
            for (let i = 0; i < N; i++) { const a = (i + r() * .8) / N * 6.28 + k * .07, d = 50 + r() * r() * 60, e = .85 + r() * .75; M.compose(new Vector3(Math.cos(a) * d, 0, Math.sin(a) * d), Q.setFromAxisAngle(new Vector3(0, 1, 0), r() * 6.28), new Vector3(e, e * (.9 + r() * .3), e)); T.setMatrixAt(i, M); F.setMatrixAt(i, M); F.setColorAt(i, c.setHSL(.22 + r() * .06, .25, .62 + r() * .3)); } this.raiz.add(T, F);
        }
    }
    /* onde a grama não nasce: a área de cada bloco */
    marcar(blocos) { for (let i = 0; i < 16; i++) { const b = blocos[i]; if (!b) { this.vazios[i].set(0, 0, 0, 0); continue; } const a = b.classe.area, g = b.raiz.rotation.y; this.vazios[i].set(a.x0 - .1, a.x1 + .1, a.z0 - .1, a.z1 + .1); this.giros[i].set(Math.cos(g), Math.sin(g), b.raiz.position.x, b.raiz.position.z); } }
    /* no VR desenha menos: são duas imagens por quadro */
    leve(sim) { this.tufos.count = sim ? 2600 : 7500; const n = sim ? 1024 : 2048; if (this.luz.shadow.mapSize.x !== n) { this.luz.shadow.mapSize.set(n, n); if (this.luz.shadow.map) { this.luz.shadow.map.dispose(); this.luz.shadow.map = null; } } }
    animar(dt, t, foco) { this.uG.tG.value = t; this.uG.foco.value.copy(foco); const p = this.luz.target.position; p.set(Math.round(foco.x * 4) / 4, 0, Math.round(foco.z * 4) / 4); this.luz.position.copy(p).addScaledVector(this.sol, 30); }
}
