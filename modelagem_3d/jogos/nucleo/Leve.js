/* =====================================================================
   abpvr — nucleo/Leve.js
   O modo leve, para celular simples (referência do dono: Moto G54). LEVE = true ou false, decidido uma vez, ao abrir a página:
   celular começa leve; PC e óculos, bonito. A pessoa troca no Menu (guarda em localStorage.abpvr_graficos) e ?graficos=leve ou ?graficos=bonito vale para testar.
   No leve: chão, céu e mata pintados (Cenario.js), sombra do parque gravada uma vez só no chão (Cenario.assar), pessoas com uma mancha embaixo (mancha),
   peças sem canto arredondado (Modelar.js), materiais simples (aliviarMateriais), 60 quadros por segundo e nitidez que baixa sozinha se travar (Jogo.js).
   ===================================================================== */
import { MeshLambertMaterial, Mesh, PlaneGeometry, MeshBasicMaterial, CanvasTexture } from "three-base";
const GUARDA = "modelagem_jogo_graficos"; let escolha = new URLSearchParams(location.search).get("graficos"); if (!escolha) try { escolha = localStorage.getItem(GUARDA); } catch (e) { }
export const LEVE = escolha === "leve" || escolha !== "bonito" && matchMedia("(pointer:coarse)").matches && !/OculusBrowser|Quest/i.test(navigator.userAgent);
export function trocarGraficos() { try { localStorage.setItem(GUARDA, LEVE ? "bonito" : "leve"); } catch (e) { } const u = new URL(location.href); u.searchParams.delete("graficos"); location.replace(u); }

/* sombra gravada: a mesma imagem para o chão e para os pisos baixos dos brinquedos */
export const SOMBRA = { imagem: { value: null }, lado: 112 };
const feitos = new WeakMap(), DELA = ["map", "emissiveMap", "alphaMap", "opacity", "transparent", "emissiveIntensity", "visible", "depthWrite", "depthTest", "side", "alphaTest", "blending", "polygonOffset", "polygonOffsetFactor", "polygonOffsetUnits", "vertexColors", "toneMapped", "fog", "version"];
function recebe(s) {
    s.uniforms.somG = SOMBRA.imagem; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSm;").replace("#include <project_vertex>", "#include <project_vertex>\n{vec4 w=vec4(transformed,1.);vec3 n=objectNormal;\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;n=mat3(instanceMatrix)*n;\n#endif\nw=modelMatrix*w;n=normalize(mat3(modelMatrix)*n);vSm=vec3(w.xz/112.+.5,step(.7,n.y)*step(w.y,.3));}");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vSm;uniform sampler2D somG;").replace("#include <color_fragment>", "#include <color_fragment>\nif(vSm.z>.99)diffuseColor.rgb*=mix(.42,1.,texture2D(somG,vSm.xy).r);");
}
/* troca o material caro por um simples que obedece ao original: quem guardou o antigo e muda cor, brilho ou transparência continua mandando */
function simples(o) {
    if (!o.isMeshStandardMaterial || Object.hasOwn(o, "onBeforeCompile")) return o; let n = feitos.get(o); if (n) return n; if (o.transmission > 0) { o.transparent = true; o.opacity = Math.min(o.opacity, .35); }
    n = new MeshLambertMaterial(); n.name = o.name; n.color = o.color; n.emissive = o.emissive; n.userData = o.userData; for (const k of DELA) Object.defineProperty(n, k, { get: () => o[k], set: x => { o[k] = x; }, enumerable: true, configurable: true });
    n.onBeforeCompile = recebe; n.customProgramCacheKey = () => "abpvr-leve"; feitos.set(o, n); feitos.set(n, n); return n;
}
export function aliviarMateriais(raiz) { if (!LEVE) return; raiz.traverse(m => { if (!m.isMesh || !m.material) return; m.material = Array.isArray(m.material) ? m.material.map(simples) : simples(m.material); }); }

let borrao = null;
/* mancha escura embaixo de quem se mexe */
export function mancha(larg = .95, fundo = larg) {
    if (!borrao) { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), k = g.createRadialGradient(32, 32, 2, 32, 32, 31); k.addColorStop(0, "rgba(0,0,0,.62)"); k.addColorStop(.5, "rgba(0,0,0,.36)"); k.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = k; g.fillRect(0, 0, 64, 64); borrao = new CanvasTexture(c); }
    const m = new Mesh(new PlaneGeometry(larg, fundo).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: borrao, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 })); m.position.y = .03; m.userData.mancha = true; m.renderOrder = 1; return m;
}
