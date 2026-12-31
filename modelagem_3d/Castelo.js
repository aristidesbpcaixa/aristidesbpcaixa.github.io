/* =====================================================================
   modelagem_3d — Castelo.js
   O mapa principal: o castelo e a área de fora da Sala de Magia (peças em castelo/, copiadas por ferramentas/trazer_castelo.py). Entra no lugar do campo do abpvr (Cenario.js) com as mesmas portas.
     c.onde = "salao" | "fora": só um dos dois é desenhado de cada vez; quem troca é CasteloBloco.js, pela posição da pessoa · c.dados = mapa.json · c.pronto = as peças já chegaram
   As medidas são as da Sala: metros, meio do castelo no zero. O salão (20 x 22) cabe dentro do castelo de fora (24 x 26).
   Material: um só para tudo. Cada ponto diz a cor, o brilho e qual pintura usa (piso, parede, madeira… contas do VR/mod_03_cena.js). A luz das tochas é medida uma vez numa grade de meio metro (duas imagens 3D), e por isso custa o mesmo com 1 ou 21 luzes.
   Se o mapa não chegar (internet), fica o campo de antes.
   ===================================================================== */
import { BackSide, BufferAttribute, BufferGeometry, Color, Data3DTexture, DataTexture, DoubleSide, Group, HemisphereLight, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, RepeatWrapping, ShaderMaterial, SphereGeometry, TextureLoader, Vector3, Camera, SRGBColorSpace } from "three";
import { Cenario } from "abpvr/Cenario"; import { LEVE, SOMBRA } from "abpvr/Leve";
const { max, min, abs, hypot, sqrt, ceil } = Math, V = new URL(import.meta.url).search, end = n => new URL("castelo/" + n + V, import.meta.url).href, SOL = new Vector3(-.5, .72, .48).normalize(), LUSTRE = new Vector3(.16, 1, .1).normalize(), GR = [40, 16, 44];
export const ondeFica = (x, z) => abs(x) < 10.6 && abs(z) < 11.6 ? "salao" : "fora";

/* o mesmo ruído da Sala: nuvem, areia e veio */
function ruido() {
    const S = 256, d = new Uint8Array(S * S * 4); let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, lat = n => Float32Array.from({ length: n * n }, rnd), oc = [8, 16, 32, 64, 128].map(n => [n, lat(n)]), br = lat(256), preso = x => max(0, min(1, x));
    const smp = (n, g, x, y) => { const fx = x * n, fy = y * n, i = fx | 0, j = fy | 0; let u = fx - i, v = fy - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const G = (a, b) => g[(b % n) * n + a % n]; return (G(i, j) * (1 - u) + G(i + 1, j) * u) * (1 - v) + (G(i, j + 1) * (1 - u) + G(i + 1, j + 1) * u) * v; };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let a = 0, w = .5; for (const [n, g] of oc) { a += smp(n, g, x / S, y / S) * w; w *= .55; } a = preso((a / 1.06 - .5) * 1.7 + .5); let s = 0; for (let k = 0; k < 20; k++) s += br[y * 256 + (x + k & 255)]; s = preso((s / 20 - .5) * 2.6 + .5); d.set([a * 255, rnd() * 255, s * 255, 255], (y * S + x) * 4); }
    const t = new DataTexture(d, S, S); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/* em cada canto da grade: quanta luz chega e de que lado vem a maior parte */
function grade(luzes) {
    const [nx, ny, nz] = GR, n = nx * ny * nz, A = new Uint8Array(n * 4), B = new Uint8Array(n * 4); let i = 0; for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, i += 4) { const p = [(x + .5) * .5 - 10, (y + .5) * .5, (z + .5) * .5 - 11], s = [0, 0, 0], d = [0, 0, 0]; let t = 0; for (const { p: q, c } of luzes) { const a = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], D = a[0] ** 2 + a[1] ** 2 + a[2] ** 2, k = 1 / (D * .38 + .45), l = (c[0] + c[1] + c[2]) * k, h = l / (sqrt(D) + .15); for (let j = 0; j < 3; j++) { s[j] += c[j] * k; d[j] += a[j] * h; } t += l; } const m = hypot(...d) || 1; for (let j = 0; j < 3; j++) { A[i + j] = min(255, sqrt(s[j] / 16) * 255); B[i + j] = d[j] / m * 127 + 128; } B[i + 3] = min(255, m / t * 255); A[i + 3] = 255; }
    return [A, B].map(d => { const t = new Data3DTexture(d, nx, ny, nz); t.magFilter = t.minFilter = LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; });
}
const PINTA = `
{ vec4 n1=texture2D(ruidoC,qC*.45),n2=texture2D(ruidoC,qC*2.3+.37); vec3 C=diffuseColor.rgb; int t=int(vMt.z*255.+.5); vec3 k=abs(vNo);
 if(t==1){ vec2 g=vPo.xz/vec2(1.1,.85);float r=floor(g.y);g.x+=mod(r,2.)*.5+hsC(vec2(r,3.))*.3;vec2 f=fract(g);float e=min(min(f.x,1.-f.x)*1.1,min(f.y,1.-f.y)*.85);float j=smoothstep(.006,.03,e);float h=hsC(floor(g)+r);C*=(.5+.8*h)*(.6+.7*n1.r)*(.8+.4*n2.r);C=mix(C*.22,C,j);C=mix(C,C*vec3(.55,.8,.5),smoothstep(.55,.85,n1.b)*.35);brC=.35*h*j; }
 else if(t==2){ float rh=.36;float r=floor(qC.y/rh);float bw=.78;float u=(qC.x+mod(r,2.)*bw*.5+hsC(vec2(r,7.))*.6)/bw;vec2 f=vec2(fract(u)*bw,mod(qC.y,rh));float e=min(min(f.x,bw-f.x),min(f.y,rh-f.y));float j=smoothstep(.004,.03,e);float h=hsC(vec2(floor(u),r));C*=(.5+.8*h)*(.55+.7*n1.r)*(.8+.4*n2.r);C=mix(C*.18,C,j);C*=.82+.18*smoothstep(0.,.07,e);C=mix(C,C*vec3(.55,.8,.5),smoothstep(.7,0.,vPo.y)*n1.g*.8); }
 else if(t==3){ float gr=texture2D(ruidoC,vec2(vPo.x*.35+vPo.z*.2,vPo.y*7.+vPo.z*5.)).b;C*=(.5+.7*gr)*(.72+.5*n2.r);brC=.25; }
 else if(t==4){ C*=(.7+.3*sin(vPo.z*34.+vPo.x*5.+sin(vPo.y*2.)*2.))*(.8+.4*n2.r); }
 else if(t==5){ C*=.7+.5*n2.r;brC=.8; }
 else if(t==6){ C*=.82+.3*n1.r;C=mix(C,C*vec3(.75,.62,.45),smoothstep(.55,.8,n1.g)*.5); }
 else if(t==8){ C*=(.62+.6*n1.r)*(.8+.4*n2.r); }
 else if(t==13){ C*=(.4+1.*n2.r)*(.55+.8*n1.r);C=mix(C,C*vec3(1.35,1.15,.6),smoothstep(.6,.9,n1.b)*.5); }
 else if(t==15){ float b=floor(vUm.x/.043),a=floor(vPo.y*2.7),h=hsC(vec2(b,a)),h2=hsC(vec2(a,b+9.)),f=fract(vUm.x/.043);vec3 K=h<.22?vec3(.3,.03,.04):h<.42?vec3(.04,.16,.08):h<.6?vec3(.05,.09,.24):h<.78?vec3(.24,.13,.05):h<.9?vec3(.3,.2,.06):vec3(.16,.05,.18);float g=step(abs(vUm.y-.16),.014)+step(abs(vUm.y-.58*(.68+.3*h2)),.012);C=mix(K,vec3(.62,.42,.12),min(g,1.)*.8)*(.7+.5*n2.r)*(.35+.65*sin(f*3.14));C*=1.-.94*smoothstep(-.005,.005,vUm.y-(.68+.3*h2)); }
 else if(t==16){ float w=texture2D(ruidoC,vPo.xz*.8+tC*.03).r*texture2D(ruidoC,vPo.zx*1.1-tC*.024).r;C*=.5+2.2*w;emC*=.4+2.4*w;brC=1.; }
 else if(t==10) brC=1.;
#ifdef IMAGEM
 if(t==7){ C=texture2D(imagemC,vUm).rgb; }
#endif
#ifdef TERRENO
 C=texture2D(imagemC,vUm).rgb;C*=C;C*=(.62+.5*n1.r)*(.72+.56*n2.r)*1.25;
#endif
#ifdef SOMBRA_G
 if(vNo.y>.7&&vPo.y<.3){vec2 uS=vPo.xz/112.+.5;if(max(abs(uS.x-.5),abs(uS.y-.5))<.5)C*=mix(.42,1.,texture2D(somG,uS).r);}
#endif
 diffuseColor.rgb=C; }`;
/* a luz do salão entra por cima da luz do jogo */
const LUZ = `
#ifdef DENTRO
{ vec3 g=(vPo+vec3(10.,0.,11.))/vec3(20.,8.,22.);vec4 a=texture(luzA,g),b=texture(luzB,g);vec3 I=a.rgb*a.rgb*16.,D=normalize(b.rgb*2.-1.+1e-4),N=normalize(vNo);float nl=dot(N,D),L=.25*(1.-b.a)+b.a*max(nl,0.);
 vec3 ed=min(vec3(vPo.x+10.,10.-vPo.x,vPo.z+11.),vec3(1.));float ao=(.62+.38*smoothstep(0.,.5,min(ed.x,ed.y)))*(.62+.38*smoothstep(0.,.5,min(ed.z,min(11.-vPo.z,1.))))*(.6+.4*smoothstep(0.,.5,vPo.y));
 vec3 up=mix(vec3(.5,.46,.5),vec3(1.05),N.y*.5+.5);reflectedLight.indirectDiffuse+=diffuseColor.rgb*(I*L*forcaC+vec3(.05,.052,.07)*ao*up);
 vec3 E=normalize(cameraPosition-vPo),H=normalize(D+E);reflectedLight.indirectSpecular+=I*b.a*brC*pow(max(dot(N,H),0.),24.)*.16*mix(vec3(.6),diffuseColor.rgb*2.,vMt.y); }
#endif
`;
const CEU = { v: "varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", f: `varying vec3 vD;uniform sampler2D ruidoC;uniform float tC;uniform vec3 solC;
void main(){vec3 d=normalize(vD);float h=clamp(d.y,0.,1.);vec3 a=mix(vec3(.93,.79,.6),vec3(.36,.56,.78),smoothstep(0.,.55,h));float s=max(dot(d,solC),0.);a+=vec3(.5,.36,.16)*pow(s,14.)+vec3(.5,.45,.3)*smoothstep(.9985,.9992,s);vec2 q=d.xz/(h+.22);float n=texture2D(ruidoC,q*.09+tC*.0006).r*.65+texture2D(ruidoC,q*.23-tC*.0004).r*.35;a=mix(a,vec3(1.,.95,.87),smoothstep(.5,.78,n)*smoothstep(.03,.25,h)*.75);gl_FragColor=vec4(min(a,1.),1.);}` };

export class Castelo extends Cenario {
    constructor(jogo) { super(jogo); this.onde = "fora"; this.pronto = false; this.dentro = new Group(); this.fora = new Group(); this.uni = { ruidoC: { value: null }, tC: { value: 0 }, forcaC: { value: 1 }, luzA: { value: null }, luzB: { value: null }, somG: SOMBRA.imagem }; }
    montar() {
        super.montar(); const C = this.jogo.cena; this.hemi = C.children.find(o => o.isHemisphereLight); this.antes = { sol: this.sol, luz: 3.1, env: C.environmentIntensity, hemi: this.hemi.intensity, cor: this.hemi.color.clone(), chao: this.hemi.groundColor.clone() }; this.vindo = this.trazer().catch(e => { console.error("castelo:", e); this.jogo.emObras("O castelo"); });
    }
    material(peca, imagem) {
        const m = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }), D = m.defines = {}; if (peca.onde === "salao") D.DENTRO = 1; if (imagem) D[peca.nome === "terreno" ? "TERRENO" : "IMAGEM"] = 1; if (LEVE) D.SOMBRA_G = 1; const chave = "castelo" + Object.keys(D).join();
        m.onBeforeCompile = s => {
            Object.assign(s.uniforms, this.uni, imagem ? { imagemC: { value: imagem } } : {}); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 mt;attribute vec2 um;varying vec3 vPo,vNo;varying vec2 vUm;flat varying vec4 vMt;").replace("#include <color_vertex>", "vColor=vec4(pow(color.rgb,vec3(2.2)),1.);vMt=mt;vUm=um*4.;vNo=normal;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPo=(modelMatrix*vec4(transformed,1.)).xyz;");
            s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vPo,vNo;varying vec2 vUm;flat varying vec4 vMt;uniform sampler2D ruidoC,somG,imagemC;uniform float tC,forcaC;\n#ifdef DENTRO\nuniform highp sampler3D luzA,luzB;\n#endif\nfloat hsC(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}").replace("#include <color_fragment>", "diffuseColor.rgb*=vColor.rgb;float brC=0.,emC=vMt.w*2.;vec3 kC=abs(vNo);vec2 qC=kC.y>.6?vPo.xz:(kC.x>.6?vPo.zy:vPo.xy);" + PINTA).replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=diffuseColor.rgb*emC*3.;").replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + LUZ).replace("vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;", "vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular + totalEmissiveRadiance;");
        }; m.customProgramCacheKey = () => chave; return m;
    }
    async trazer() {
        const L = new TextureLoader(), img = async (n, srgb) => { const t = await L.loadAsync(end(n)); if (srgb) t.colorSpace = SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t; }, [d, bin, terreno, quadro, letras] = await Promise.all([fetch(end("mapa.json")).then(r => r.json()), fetch(end("mapa.bin")).then(async r => { if (!r.ok) throw new Error("mapa.bin " + r.status); return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); }), img("terreno.webp"), img("quadro.webp", true), img("letreiros.webp", true)]);
        this.dados = d; this.uni.ruidoC.value = ruido(); [this.uni.luzA.value, this.uni.luzB.value] = grade(d.luzes); const mats = {}, mat = (p, i, k) => mats[p.onde + (k || "")] || (mats[p.onde + (k || "")] = this.material(p, i)); this.coleta = []; let nc = 0;
        for (const p of d.pecas) {
            const g = new BufferGeometry(), n = p.n; let o = p.em; const at = (T, q, k, norm, nome) => { const a = new T(bin, o, n * q); o += n * q * a.BYTES_PER_ELEMENT; g.setAttribute(nome, new BufferAttribute(k === q ? a : a, q, norm)); };
            /* a posição vem em números inteiros: vira metros aqui, para as contas de luz e de esconder o que está fora da vista saírem certas */ const P = new Int16Array(bin, o, n * 4), F = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) F[i * 3 + k] = P[i * 4 + k] / p.un; o += n * 8; g.setAttribute("position", new BufferAttribute(F, 3));
            at(Int8Array, 4, 4, true, "normal"); at(Uint8Array, 4, 4, true, "color"); at(Uint8Array, 4, 4, true, "mt"); at(Int16Array, 2, 2, true, "um"); g.setIndex(new BufferAttribute(new Uint32Array(bin, o, p.t), 1)); g.computeBoundingSphere();
            const im = p.nome === "letreiros" ? letras : p.nome === "moveis salao" ? quadro : null, m = new Mesh(g, mat(p, im, im ? p.nome : "")); m.name = p.nome; m.receiveShadow = true; m.matrixAutoUpdate = false; if (p.nome === "coleta") { this.coleta.push({ m, d: d.coleta[nc++] }); } (p.onde === "salao" ? this.dentro : this.fora).add(m);
        }
        const T = new PlaneGeometry(120, 120, LEVE ? 1 : 8, LEVE ? 1 : 8).rotateX(-Math.PI / 2), nT = T.attributes.position.count, um = new Float32Array(nT * 2); for (let i = 0; i < nT; i++) { um[i * 2] = (T.attributes.position.getX(i) / 120 + .5) / 4; um[i * 2 + 1] = (T.attributes.position.getZ(i) / 120 + .5) / 4; } T.setAttribute("um", new BufferAttribute(um, 2)); T.setAttribute("color", new BufferAttribute(new Uint8Array(nT * 4).fill(255), 4, true)); T.setAttribute("mt", new BufferAttribute(new Uint8Array(nT * 4), 4, true)); const ch = new Mesh(T, this.material({ onde: "fora", nome: "terreno" }, terreno)); ch.receiveShadow = true; this.fora.add(ch);
        /* a mata não acaba na beirada: chão de grama até sumir na névoa */ const longe = new Mesh(new PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: 0x3c5228 })); longe.position.y = -.12; this.fora.add(longe);
        const ceu = new Mesh(new SphereGeometry(500, 32, 16), new ShaderMaterial({ vertexShader: CEU.v, fragmentShader: CEU.f, uniforms: { ...this.uni, solC: { value: SOL } }, side: BackSide, depthWrite: false, fog: false })); ceu.renderOrder = -2; ceu.frustumCulled = false; this.jogo.cena.remove(this.ceu); this.ceu = ceu; this.jogo.cena.add(ceu);
        this.chao.visible = false; this.raiz.add(this.dentro, this.fora); this.limite = 86; /* a grama de perto (gráficos bonitos) não nasce na pista, nos caminhos nem na água */ this.caminhos = [{ pts: d.pista, larg: 7 }, { pts: [[-19, -13], [-13.5, -19], [13.5, -19], [19, -13], [19, 13], [13.5, 19], [-13.5, 19], [-19, 13], [-19, -13]], larg: 4 }, { c: [0, 0], r: 15 }, { c: [0, -24.5], r: 5 }, { c: [0, 25.7], r: 5 }, { c: [-43, -44], r: 5 }, { c: [44, 44], r: 11 }, { c: [48.5, 7], r: 12 }, { c: [1, -55], r: 13 }, { c: [-6, 51.5], r: 8 }, { c: [6, 51.5], r: 8 }, ...[[[12, -1.3], [32, .4]], [[36, 3], [46, .6]], [[1, -36], [1, -48]], [[0, 36], [0, 45]], [[-35, -.5], [-47, 2]], [[-28, -25], [-38, -38]], [[28, -24], [38, -38]], [[-29, 26], [-38, 37]], [[28, 26], [38, 38]]].map(pts => ({ pts, larg: 3.4 }))];
        this.pronto = true; this.trocar(this.onde);
    }
    /* mostra o salão ou a área de fora, com a luz de cada um */
    trocar(onde) {
        this.onde = onde; if (!this.pronto) return; const s = onde === "salao", C = this.jogo.cena, h = this.hemi, k = this.k; this.dentro.visible = s; this.fora.visible = !s; this.ceu.visible = !s && !this.jogo.real; if (this.tufos) this.tufos.visible = !s; this.sol = s ? LUSTRE : SOL;
        C.environmentIntensity = s ? .3 : this.antes.env; h.intensity = s ? LEVE ? 1.5 : .75 : this.antes.hemi; h.color.set(s ? 0xffe2b8 : this.antes.cor); h.groundColor.set(s ? 0x5a4636 : this.antes.chao); this.luz.intensity = s ? 1.25 : this.antes.luz + (1.15 - this.antes.luz) * k; this.luz.color.set(s ? 0xffdca8 : 0xfff0d8);
    }
    /* a sombra gravada (gráficos leves): fora, do lado do sol; no salão, quase embaixo de cada coisa. O salão fica no meio da mesma imagem */
    assar() {
        const J = this.jogo, r = J.renderizador, C = J.cena, volta = [], poe = (o, v) => { if (o.visible !== v) { volta.push([o, o.visible]); o.visible = v; } }, raizes = new Map(J.blocos.map(b => [b.raiz, b])); for (const o of C.children) if (!raizes.has(o) && !o.isLight) poe(o, false); for (const o of raizes.keys()) o.traverse(m => { if (m.isMesh && ([].concat(m.material)[0].transparent || m.isSkinnedMesh)) poe(m, false); });
        const env = C.environment, fog = C.fog, cc = r.getClearColor(new Color()), ca = r.getClearAlpha(), auto = r.autoClear; C.environment = C.fog = null; C.overrideMaterial = this.preto = this.preto || new MeshBasicMaterial({ color: 0, side: DoubleSide }); r.setClearColor(0xffffff, 1); r.setRenderTarget(this.assado); r.clear(); r.autoClear = false;
        for (const s of [false, true]) { for (const [o, b] of raizes) poe(o, this.ladoDe(b) === (s ? "salao" : "fora")); const v = s ? LUSTRE : SOL, a = v.x / v.y, b = v.z / v.y, cam = new Camera(); cam.projectionMatrix.set(1 / 56, -a / 56, 0, 0, 0, -b / 56, 1 / 56, 0, 0, -1 / 30, 0, 1.01, 0, 0, 0, 1); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.layers.enableAll(); r.render(C, cam); }
        r.autoClear = auto; r.setRenderTarget(null); r.setClearColor(cc, ca); C.overrideMaterial = null; C.environment = env; C.fog = fog; for (const [o, v] of volta.reverse()) o.visible = v;
    }
    ladoDe(b) { const p = b.raiz.position; return ondeFica(p.x, p.z); }
    animar(dt, t, foco) {
        this.uni.tC.value = t; const s = this.pronto && this.onde === "salao", n = this.noite; if (s) this.noite = this.k; super.animar(dt, t, foco); this.noite = n; const f = this.jogo.cena.fog; if (f && s) { f.near = 200; f.far = 900; } else if (f && this.k < .01) { f.near = 45; f.far = 330; f.color.set(0xc2b79e); }
        if (this.ceu.isMesh) this.ceu.position.set(foco.x, 0, foco.z);
    }
}
