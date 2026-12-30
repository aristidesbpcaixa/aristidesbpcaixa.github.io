/* modelagem_3d — corpo/tinta.js: a folha de tinta por cima do material, sem mexer na estampa. A malha precisa do atributo "tinta" (plano.js, comPlano).
     cobrir(material, folha)     folha = CanvasTexture transparente (Edicao.js, folha) */
export function cobrir(m, folha) {
    m.userData.tinta = folha; m.customProgramCacheKey = () => "com-tinta"; m.onBeforeCompile = s => { s.uniforms.folhaTinta = { value: folha }; s.vertexShader = "attribute vec2 tinta;varying vec2 vFolha;\n" + s.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\nvFolha=tinta;"); s.fragmentShader = "uniform sampler2D folhaTinta;varying vec2 vFolha;\n" + s.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n{vec4 tq=texture2D(folhaTinta,vFolha);if(tq.a>.002){vec3 cq=pow(max(diffuseColor.rgb,vec3(0.)),vec3(.4545))*(1.-tq.a)+tq.rgb;diffuseColor.rgb=pow(cq,vec3(2.2));}}"); }; m.needsUpdate = true; return m;
}
