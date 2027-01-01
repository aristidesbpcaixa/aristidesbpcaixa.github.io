/* =====================================================================
   salamagia — mod_03_cena.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Cena: shader gótico (velas, pedra, veludo, madeira), câmera de prévia na tela,
   laço de desenho e sessão de VR (Meta Quest). As mãos e a locomoção ficam no mod_08_maos.js.
   Ganchos: JM.ganchos.push(function(dt, t){...}) roda a cada quadro (animações dos outros módulos).
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, gl, cv } = JM;
    const { sin, cos, PI, min, max, abs, hypot, add, sub, mul, norm, clamp, qAxis, qMul, qRot, qInv, mm, trs, viewOf, persp } = M;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: SHADERS                               */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const VS = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in vec4 m;layout(location=4)in vec2 u;layout(location=5)in vec4 j;layout(location=6)in vec4 w;
uniform mat4 uM,uVP;uniform highp sampler2D uOs;uniform float uTo; /* ossos dos modelos .glb (mod_48): uTo = 1 quando a malha tem */
mat4 osso(float i){int y=int(i+.5);return mat4(texelFetch(uOs,ivec2(0,y),0),texelFetch(uOs,ivec2(1,y),0),texelFetch(uOs,ivec2(2,y),0),texelFetch(uOs,ivec2(3,y),0));}
out vec3 vW,vN,vL,vC,vK;out vec2 vU;flat out vec4 vM;
void main(){mat4 m4=uM;if(uTo>.5)m4=uM*(osso(j.x)*w.x+osso(j.y)*w.y+osso(j.z)*w.z+osso(j.w)*w.w);vec4 g=m4*vec4(p,1.);vW=g.xyz;vN=mat3(m4)*n;vL=p;vK=n;vC=c;vM=m;vU=u;gl_Position=uVP*g;}`;
    const FS = `#version 300 es
precision highp float;
in vec3 vW,vN,vL,vC,vK;in vec2 vU;flat in vec4 vM;out vec4 o;
uniform vec3 uE,uLP[22],uAmb;uniform vec4 uLC[22];uniform int uNL;uniform float uT,uBr,uFa;uniform vec3 uHi;uniform vec2 uBox;uniform vec3 uSd,uSc;uniform vec4 uNe;uniform sampler2D uN,uX;uniform vec4 uVp;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
 if(vM.z>22.5&&vM.z<23.5){vec3 a=texture(uX,(gl_FragCoord.xy-uVp.xy)/uVp.zw).rgb;o=vec4(a*vec3(.93,.98,1.),1.);return;} /* espelho: a imagem refletida, no mesmo ponto da tela */
 if(vM.z>10.5&&vM.z<11.5){o=vec4(texture(uX,vU).rgb*uFa,1.);return;} /* tela de cinema: a imagem como ela é, sem luz da sala */
 if(vM.z>24.5&&vM.z<25.5){ /* céu do fim da tarde */
  vec3 d=normalize(vL);float h=clamp(d.y,0.,1.);vec3 a=mix(vec3(.93,.79,.6),vec3(.36,.56,.78),smoothstep(0.,.55,h));float s=max(dot(d,uSd),0.);a+=vec3(.5,.36,.16)*pow(s,14.)+vec3(.5,.45,.3)*smoothstep(.9985,.9992,s);
  vec2 q=d.xz/(h+.22);float n=texture(uN,q*.09+uT*.0006).r*.65+texture(uN,q*.23-uT*.0004).r*.35;a=mix(a,vec3(1.,.95,.87),smoothstep(.5,.78,n)*smoothstep(.03,.25,h)*.75);o=vec4(min(a,1.)*uFa,1.);return;}
 vec3 N=normalize(vN),V=normalize(uE-vW),C=vC,k=abs(vK);float R=vM.x,Me=vM.y,E=vM.w;int t=int(vM.z+.5);
 vec2 q=k.y>.6?vL.xz:(k.x>.6?vL.zy:vL.xy);
 vec4 n1=texture(uN,q*.45),n2=texture(uN,q*2.3+.37);
 if(t==1){ /* piso de lajes */
  vec2 g=vL.xz/vec2(1.1,.85);float r=floor(g.y);g.x+=mod(r,2.)*.5+hs(vec2(r,3.))*.3;vec2 f=fract(g);
  float e=min(min(f.x,1.-f.x)*1.1,min(f.y,1.-f.y)*.85);float j=smoothstep(.006,.03,e);float h=hs(floor(g)+r);
  C*=(.5+.8*h)*(.6+.7*n1.r)*(.8+.4*n2.r);C=mix(C*.22,C,j);R=mix(.92,.5,n1.g*h);
  C=mix(C,C*vec3(.55,.8,.5),smoothstep(.55,.85,n1.b)*.35);
 }else if(t==2){ /* parede de blocos */
  float rh=.36;float r=floor(q.y/rh);float bw=.78;float u=(q.x+mod(r,2.)*bw*.5+hs(vec2(r,7.))*.6)/bw;float bi=floor(u);
  vec2 f=vec2(fract(u)*bw,mod(q.y,rh));float e=min(min(f.x,bw-f.x),min(f.y,rh-f.y));float j=smoothstep(.004,.03,e);float h=hs(vec2(bi,r));
  C*=(.5+.8*h)*(.55+.7*n1.r)*(.8+.4*n2.r);C=mix(C*.18,C,j);C*=.82+.18*smoothstep(0.,.07,e);R=.92;
  C=mix(C,C*vec3(.55,.8,.5),smoothstep(.7,0.,vL.y)*n1.g*.8);
 }else if(t==3){ /* madeira */
  float gr=texture(uN,vec2(vL.x*.35+vL.z*.2,vL.y*7.+vL.z*5.)).b,g3=texture(uN,vec2(vL.x*.9+vL.z*.4,vL.y*16.+vL.z*9.)).r;
  C*=(.5+.7*gr)*(.72+.5*g3);R=.55+.25*(1.-gr);
 }else if(t==4){ /* veludo */
  float f=.7+.3*sin(vL.z*34.+vL.x*5.+sin(vL.y*2.)*2.);C*=f*(.8+.4*n2.r);R=1.;
 }else if(t==5){ C*=.7+.5*n2.r;R=.45+.3*n1.r;
 }else if(t==6){ C*=.82+.3*n1.r;C=mix(C,C*vec3(.75,.62,.45),smoothstep(.55,.8,n1.g)*.5);R=.9;
 }else if(t==8){ C*=(.62+.6*n1.r)*(.8+.4*n2.r);R=.88;
 }else if(t==12){ /* piso xadrez */
  vec2 g=vL.xz/.8;float c=mod(floor(g.x)+floor(g.y),2.);vec2 f=fract(g);float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*.8;
  C*=mix(.07,.62,c)*(.6+.6*n1.r)*(.85+.3*n2.r);C=mix(C*.35,C,smoothstep(.004,.014,e));R=.42+.25*n1.g;
 }else if(t==13){ C*=(.4+1.*n2.r)*(.55+.8*n1.r);C=mix(C,C*vec3(1.35,1.15,.6),smoothstep(.6,.9,n1.b)*.5);R=1.;
 }else if(t==14){ /* tábuas */
  float r=floor(vL.x/.16);float g=vL.z/1.9+hs(vec2(r,5.));float h=hs(vec2(r,floor(g)));float e=min(min(fract(vL.x/.16),1.-fract(vL.x/.16))*.16,min(fract(g),1.-fract(g))*1.9);
  float gr=texture(uN,vec2(vL.x*5.,vL.z*.4+h)).b;C*=(.55+.5*h)*(.6+.6*gr);C=mix(C*.3,C,smoothstep(.001,.006,e));R=.38+.3*gr;
 }else if(t==15){ /* livros: vU.x em metros, vU.y de 0 a 1 na prateleira */
  float b=floor(vU.x/.043),a=floor(vL.y*2.7),h=hs(vec2(b,a)),h2=hs(vec2(a,b+9.)),f=fract(vU.x/.043);
  vec3 K=h<.22?vec3(.3,.03,.04):h<.42?vec3(.04,.16,.08):h<.6?vec3(.05,.09,.24):h<.78?vec3(.24,.13,.05):h<.9?vec3(.3,.2,.06):vec3(.16,.05,.18);
  float g=step(abs(vU.y-.16),.014)+step(abs(vU.y-.58*(.68+.3*h2)),.012);C=mix(K,vec3(.62,.42,.12),min(g,1.)*.8)*(.7+.5*n2.r)*(.35+.65*sin(f*3.14));
  C*=1.-.94*smoothstep(-.005,.005,vU.y-(.68+.3*h2));R=.65;
 }else if(t==24){vec3 a=texture(uX,vU).rgb;C=a*a*(.62+.5*n1.r)*(.72+.56*n2.r);R=1.;
 }else if(t==26){vec3 a=texture(uX,vU).rgb;C*=a*a;R=.92; /* blocos do Bloco Aberto: a pintura vem do mod_47_blocos.js */
 }else if(t==27){vec4 a=texture(uX,vU);if(a.a<.5)discard;C*=a.rgb*a.rgb;if(!gl_FrontFacing)N=-N; /* modelos .glb */
 }else if(t==16){ float w=texture(uN,vL.xz*.8+uT*.03).r*texture(uN,vL.zx*1.1-uT*.024).r;C*=.5+2.2*w;R=.12;E*=.4+2.4*w;
 }else if(t==18){ /* cúpula de estrelas: pintura mágica no teto */
  vec2 s=vec2(atan(vL.x,vL.y-1.5)*7.,vL.z*1.15);vec2 g=floor(s*3.);float h=hs(g);vec2 f=fract(s*3.)-.5-(vec2(hs(g+3.),hs(g+7.))-.5)*.6;
  float st=smoothstep(.13*h,0.,length(f))*step(.8,h)*(.55+.45*sin(uT*(1.+3.*hs(g+1.))+h*40.));float nb=texture(uN,s*.035).r*texture(uN,s*.09+.3).r;
  o=vec4((mix(vec3(.012,.018,.05),vec3(.1,.09,.24),nb*1.6)+st*vec3(.95,.9,.75))*uFa,1.);return;}
 vec3 F0=mix(vec3(.04),C,Me),D=C*(1.-Me),L=vec3(0.);float nv=max(dot(N,V),.03);
 for(int i=0;i<uNL;i++){
  vec3 l=uLP[i]-vW;float d2=dot(l,l);vec3 ln=l*inversesqrt(d2);float nl=dot(N,ln);if(nl<=0.)continue;vec3 I=uLC[i].rgb*(nl/(d2*.38+.45));
  L+=D*I;if(uLC[i].w<=0.)continue; /* as luzes longe do jogador clareiam, mas não dão brilho: custa menos */
  vec3 H=normalize(ln+V);float nh=max(dot(N,H),0.);L+=F0*I*uLC[i].w*pow(nh,max(2./(R*R+.02)-1.,1.))*(1.-R*.6)*.7;
 }
 if(uSc.r>0.)L+=D*uSc*max(dot(N,uSd),0.);
 /* oclusão aproximada da sala: cantos e junto ao chão ficam mais escuros */
 vec3 ed=min(vec3(vW.x+uBox.x,uBox.x-vW.x,vW.z+uBox.y),vec3(1.));float ed2=min(uBox.y-vW.z,1.);
 float ao=(.62+.38*smoothstep(0.,.5,min(ed.x,ed.y)))*(.62+.38*smoothstep(0.,.5,min(ed.z,ed2)))*(.6+.4*smoothstep(0.,.5,vW.y));
 vec3 up=mix(vec3(.5,.46,.5),vec3(1.05),N.y*.5+.5);
 L+=uAmb*ao*D*up;
 if(t==4)L+=C*pow(1.-nv,3.)*(uLC[0].rgb*.12+uAmb*2.);
 if(t==10){L=L*.3+C*E*(.7+.3*sin(uT*2.+vL.y*9.))+C*pow(1.-nv,2.)*1.1;E=0.;}
 L+=C*E*3.;L+=uHi*(.2+pow(1.-nv,2.)*1.1);
 if(t==7){vec4 a=texture(uX,vU);float lum=dot(L,vec3(.33));L=a.rgb*a.rgb*(.34+lum*.8+uBr);}
 float dist=length(uE-vW);L=mix(L,uNe.rgb,1.-exp(-dist*uNe.a));
 L*=uFa; /* escurece no teleporte */
 L=(L*(2.51*L+.03))/(L*(2.43*L+.59)+.14);
 o=vec4(pow(clamp(L,0.,1.),vec3(1./2.2))+(n2.g-.5)/200.,1.);}`;

    const prog = (v, f) => {
        const P = gl.createProgram();
        for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(P, h); }
        gl.linkProgram(P);
        const u = {}; for (let i = 0, n = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(P, i).name; u[a.replace("[0]", "")] = gl.getUniformLocation(P, a); }
        return { P, u };
    };
    const main = prog(VS, FS);

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: TEXTURAS (ruído procedural e quadro)  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const aniso = () => { const e = gl.getExtension("EXT_texture_filter_anisotropic"); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); };
    const noiseTex = () => {
        const S = 256, d = new Uint8Array(S * S * 4); let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        const lat = n => Float32Array.from({ length: n * n }, rnd), oc = [8, 16, 32, 64, 128].map(n => [n, lat(n)]), br = lat(256);
        const smp = (n, g, x, y) => { const fx = x * n, fy = y * n, i = fx | 0, j = fy | 0; let u = fx - i, v = fy - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const G = (a, b) => g[(b % n) * n + a % n]; return (G(i, j) * (1 - u) + G(i + 1, j) * u) * (1 - v) + (G(i, j + 1) * (1 - u) + G(i + 1, j + 1) * u) * v; };
        for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
            let a = 0, w = .5; for (const [n, g] of oc) { a += smp(n, g, x / S, y / S) * w; w *= .55; } a = clamp((a / 1.06 - .5) * 1.7 + .5, 0, 1);
            let s = 0; for (let k = 0; k < 20; k++) s += br[y * 256 + (x + k & 255)]; s = clamp((s / 20 - .5) * 2.6 + .5, 0, 1);
            const i = (y * S + x) * 4; d[i] = a * 255; d[i + 1] = rnd() * 255; d[i + 2] = s * 255; d[i + 3] = 255;
        }
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
        gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); aniso(); return t;
    };
    const tN = noiseTex();

    /* Textura de um canvas 2D (o quadro-negro usa isto). Chame .atualizar() depois de desenhar nele. */
    JM.canvasTex = function (cnv) {
        const t = gl.createTexture();
        const sobe = () => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cnv); gl.generateMipmap(gl.TEXTURE_2D); };
        sobe(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); aniso();
        /* sobe só uma faixa horizontal (o quadro escreve linha a linha sem travar a imagem) */
        const faixa = (y, h) => { y = max(0, y | 0); h = min(cnv.height - y, Math.ceil(h)); if (h < 1) return; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, cnv.width, h, gl.RGBA, gl.UNSIGNED_BYTE, cnv.getContext("2d").getImageData(0, y, cnv.width, h)); gl.generateMipmap(gl.TEXTURE_2D); };
        return { tex: t, atualizar: sobe, faixa };
    };
    JM.quadroTex = null;   /* preenchido pelo mod_02 (ou mod_05_quadro) */

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: LUZES (velas) E DESENHO               */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* luzes de cada sala: até 22 de { p:[x,y,z], c:[r,g,b], fl:velocidade do tremular }, no mod_18 e no mod_23. JM.luzes = as da sala atual. */
    const amb = [.035, .04, .06];
    let tempo = 0, brilhoQuadro = 0;
    JM.ajustes = { brilhoQuadro: 0, penumbra: 0 };

    /* todas as luzes da sala clareiam (até 22). Só as BRILHAM mais perto do jogador dão reflexo, que é a parte cara; a que está para sair da lista já chega sem reflexo, então nada pisca. */
    const BRILHAM = 4;
    /* luz geral, sol e névoa da sala: dia = { sol, cor, amb, nevoa } em JM.salas (mod_41); sem dia, a penumbra do castelo */
    function usarDia(id) { const d = JM.salas[id].dia, u = main.u, k = JM.opcoes.brilho / 100; gl.uniform3fv(u.uAmb, (d ? d.amb : amb).map(v => v * k)); gl.uniform3fv(u.uSd, d ? d.sol : [0, 1, 0]); gl.uniform3fv(u.uSc, d ? d.cor.map(v => v * k) : [0, 0, 0]); gl.uniform4fv(u.uNe, d ? d.nevoa : [.012, .01, .016, .05]); }
    function usarLuzes(t, id) {
        const P = [], C = [], filme = 1 - .85 * (JM.ajustes.penumbra || 0);   /* durante o filme baixam as luzes perto do telão (cine) */
        let l = (id === JM.cenario ? JM.luzes : JM.cenarios.luzes(id)).slice(0, 22), fora = 1e9; const e = JM.emVR && JM.cabeca ? JM.cabeca.p : JM.cam.p, longe = x => hypot(x.p[0] - e[0], x.p[2] - e[2]) - (x.r || 0);
        if (l.length > 8) { const d = l.map(longe).sort((a, b) => a - b); fora = d[BRILHAM]; }
        for (const x of l) { const k = .72 * JM.opcoes.brilho / 100 * (x.cine ? filme : 1) * (x.fl ? 1 + .035 * sin(t * x.fl * 1.3 + x.p[0] * 2.3) + .02 * sin(t * x.fl * 2.9 + x.p[2] * 5.1) : 1); P.push(...x.p); C.push(x.c[0] * k, x.c[1] * k, x.c[2] * k, min(1, max(0, (fora - longe(x)) / 1.5))); }
        if (!l.length) { P.push(0, -50, 0); C.push(0, 0, 0, 0); } gl.uniform3fv(main.u.uLP, P); gl.uniform4fv(main.u.uLC, C); gl.uniform1i(main.u.uNL, P.length / 3);
    }
    /* textura usada pelo material T.quadro: a do quadro-negro ou a do próprio objeto (it.tex) */
    function usarTex(x, brilho) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, x ? x.tex : tN); gl.activeTexture(gl.TEXTURE0); gl.uniform1f(main.u.uBr, brilho); }
    /* V = [x, y, largura, altura] da imagem. Desenha a sala atual e as que aparecem pelas portas (mod_22), cada uma recortada na abertura e com as próprias luzes.
       Objeto sem  cen  (professora, telinha, mãos) está nas medidas da sala atual; com cen, nas da sala dele. */
    /* desenha uma malha. As dos modelos .glb podem ter ossos e ser vistas dos dois lados */
    function malha(m) {
        if (m.dupla) gl.disable(gl.CULL_FACE);
        if (m.ossos) { gl.uniform1f(main.u.uTo, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, m.ossos); gl.activeTexture(gl.TEXTURE0); }
        gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0);
        if (m.ossos) gl.uniform1f(main.u.uTo, 0);
        if (m.dupla) gl.enable(gl.CULL_FACE);
    }
    function desenhaCena(VP, eye, V) {
        const u = main.u, vis = JM.castelo.visiveis(VP, eye); JM.desenhadas = vis.length; gl.enable(gl.SCISSOR_TEST);
        for (const s of vis) {
            const aqui = !s.rel, S = JM.castelo.SALAS[s.id], x0 = Math.floor(V[0] + (s.r[0] + 1) / 2 * V[2]), y0 = Math.floor(V[1] + (s.r[1] + 1) / 2 * V[3]);
            gl.scissor(x0, y0, max(1, Math.ceil((s.r[2] - s.r[0]) / 2 * V[2]) + 1), max(1, Math.ceil((s.r[3] - s.r[1]) / 2 * V[3]) + 1));
            gl.uniformMatrix4fv(u.uVP, false, aqui ? VP : mm(VP, s.rel)); gl.uniform3fv(u.uE, s.olho); gl.uniform2f(u.uBox, S.W, S.D); usarDia(s.id); usarLuzes(tempo, s.id);
            for (const it of JM.cena) {
                if (it.oculto || (it.cen ? !it.cen.includes(s.id) : !aqui)) continue;
                gl.uniformMatrix4fv(u.uM, false, it.M); gl.uniform3fv(u.uHi, it.hi ? [.9 * it.hi, .55 * it.hi, .04 * it.hi] : [0, 0, 0]);
                if (it.tex) usarTex(it.tex, it.brilho || 0);
                malha(it.mesh);
                if (it.tex) usarTex(JM.quadroTex, JM.ajustes.brilhoQuadro);
            }
            /* mãos, mira e arco (mod_08): [malha, matriz, brilho]; visitas: mãos dos amigos (mod_21), com a sala no fim */
            for (const l of [aqui ? JM.extras : null, JM.visitas]) for (const [m, Mx, hi, cen] of l || []) {
                if (cen && cen !== s.id) continue;
                gl.uniformMatrix4fv(u.uM, false, Mx); gl.uniform3fv(u.uHi, hi ? [.9 * hi, .55 * hi, .04 * hi] : [0, 0, 0]);
                gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0);
            }
        }
        gl.disable(gl.SCISSOR_TEST);
    }
    /* reflexo do espelho (JM.espelho, mod_40), numa imagem à parte e antes da cena: a mesma vista, com o mundo virado no plano do vidro.
       V = tamanho da imagem principal; k = 0 ou 1 (olho). O corte no plano do vidro fica na própria matriz, para a parede atrás dele não tapar. */
    const refl = [], feito = [false, false];
    function refletir(VP, eye, V, k) {
        feito[k] = false; const E = JM.espelho; if (!E || !E.item || !E.ve(eye)) return; const c = E.cantos.map(p => [0, 1, 3].map(i => VP[i] * p[0] + VP[4 + i] * p[1] + VP[8 + i] * p[2] + VP[12 + i])); if ([[0, 1], [0, -1], [1, 1], [1, -1]].some(([i, s]) => c.every(p => p[i] * s > p[2]))) return;
        const w = max(16, Math.round(V[0] * E.escala())), h = max(16, Math.round(V[1] * E.escala())); let R = refl[k]; if (!R) { R = refl[k] = { t: gl.createTexture(), f: gl.createFramebuffer(), d: gl.createRenderbuffer(), w: 0, h: 0 }; }
        gl.bindFramebuffer(gl.FRAMEBUFFER, R.f); if (R.w !== w || R.h !== h) { R.w = w; R.h = h; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, R.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, R.t, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, R.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, R.d); }
        usarTex(JM.quadroTex, JM.ajustes.brilhoQuadro); const z = E.z, Q = mm(VP, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 2 * z, 1]), pl = [0, 0, -.2, .2 * z]; for (let j = 0; j < 4; j++) Q[4 * j + 2] = pl[j] - Q[4 * j + 3];
        const u = main.u, S = JM.castelo.SALAS.salao; gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.frontFace(gl.CW); gl.uniformMatrix4fv(u.uVP, false, Q); gl.uniform3fv(u.uE, [eye[0], eye[1], 2 * z - eye[2]]); gl.uniform2f(u.uBox, S.W, S.D); usarDia("salao"); usarLuzes(tempo, "salao");
        for (const [m, Mx, tex] of E.lista()) { gl.uniformMatrix4fv(u.uM, false, Mx); gl.uniform3fv(u.uHi, [0, 0, 0]); if (tex) usarTex(tex, 0); malha(m); if (tex) usarTex(JM.quadroTex, JM.ajustes.brilhoQuadro); }
        gl.frontFace(gl.CCW); feito[k] = true;
    }
    /* antes de desenhar a vista k: a imagem dela vai para o vidro */
    function vidro(k, V) { gl.uniform4f(main.u.uVp, V[0], V[1], V[2], V[3]); const E = JM.espelho; if (E && E.item) E.item.tex = feito[k] ? { tex: refl[k].t } : E.apagado; }
    function preparaQuadro(dt, t) {
        tempo = t;
        /* um gancho com erro descansa um pouco (cada vez mais, até 5 s) e volta: um tropeço não pode desligar a telinha até recarregar */
        const ja = performance.now();
        for (const g of JM.ganchos) { if (g.volta > ja) continue; try { g(dt, t); g.falhas = 0; } catch (e) { g.falhas = (g.falhas || 0) + 1; g.volta = ja + min(5000, 100 * 2 ** g.falhas); if (g.falhas < 4) console.error(e); } }
        gl.useProgram(main.P);
        const luz = JM.opcoes.brilho / 100; gl.uniform3fv(main.u.uAmb, amb.map(v => v * luz)); gl.uniform1f(main.u.uT, t); gl.uniform1f(main.u.uBr, JM.ajustes.brilhoQuadro); gl.uniform1f(main.u.uFa, JM.fade == null ? 1 : JM.fade);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tN); gl.uniform1i(main.u.uN, 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, JM.quadroTex ? JM.quadroTex.tex : tN); gl.uniform1i(main.u.uX, 1); gl.uniform1i(main.u.uOs, 2);
        gl.activeTexture(gl.TEXTURE0);
        gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.clearColor(.01, .008, .012, 1);
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: PRÉVIA NA TELA (arrastar para olhar, WASD/toque para andar) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* p = os olhos do jogador; h = altura deles sem o pulo; y = altura do pulo; fixa = altura presa (sentado à mesa de xadrez), até a pessoa andar */
    const cam = JM.cam = { p: [0, 1.62, 3.9], yaw: 0, pit: -.06, h: JM.opcoes.altura / 100 - .12, y: 0, vy: 0, fixa: null, agachado: false, correndo: false, pular: false };
    const camQ = () => qMul(qAxis(M.Y, cam.yaw), qAxis(M.X, cam.pit));
    JM.direcional = { x: 0, y: 0 };   /* alavanca na tela do celular (mod_24): x = lado, y = frente, de -1 a 1 */
    const tec = {}; let dn = null, pausa = false, ant = 0, ses = null, ref = null;
    JM.pausar = v => { pausa = v; };
    cv.addEventListener("pointerdown", e => { if (dn) return; dn = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (x) { } });
    cv.addEventListener("pointermove", e => { if (dn && dn.id === e.pointerId) { const dx = e.clientX - dn.x, dy = e.clientY - dn.y; dn.m += abs(dx) + abs(dy); dn.x = e.clientX; dn.y = e.clientY; const s = .005 * JM.opcoes.sens / 100; cam.yaw -= dx * s; cam.pit = clamp(cam.pit - dy * s * (JM.opcoes.inverter ? -1 : 1), -1.35, 1.35); } });
    for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, e => { if (dn && dn.id === e.pointerId) dn = null; });
    addEventListener("keydown", e => { if (!e.target.closest || !e.target.closest("#tela,#menu")) tec[e.code] = 1; }); addEventListener("keyup", e => { tec[e.code] = 0; }); addEventListener("blur", () => { for (const k in tec) tec[k] = 0; });
    const abertura = () => min(1.85, JM.opcoes.fov * PI / 180 * (cv.clientWidth / cv.clientHeight < .8 ? 1.28 : 1));   /* em pé a tela é estreita: abre mais */
    /* raio que sai da câmera e passa pelo ponto tocado na tela (px) */
    JM.raioTela = (x, y) => { const r = cv.getBoundingClientRect(), t = Math.tan(abertura() / 2); const v = JM.vista || { p: cam.p, q: camQ() }; return { rp: v.p, rd: norm(qRot(v.q, [(2 * (x - r.left) / r.width - 1) * t * r.width / r.height, (1 - 2 * (y - r.top) / r.height) * t, -1])) }; };
    /* altura dos olhos, agachar, pular e o balanço do passo */
    let passo = 0;
    function corpo(dt, andou) {
        const O = JM.opcoes, chao = cam.y <= 0; if (andou) cam.fixa = null; const alvo = cam.fixa || (O.altura / 100 - .12) * (cam.agachado ? .6 : 1) + (JM.sela || 0); cam.h += (alvo - cam.h) * (1 - Math.exp(-dt * 12));
        if (cam.pular && chao && !cam.fixa) { cam.vy = 3.3; cam.y = .001; } cam.pular = false; if (cam.y > 0) { cam.vy -= 9.8 * dt; cam.y = max(0, cam.y + cam.vy * dt); }
        passo += andou * 5.2; cam.p[1] = cam.h + cam.y + (O.balanco && chao && andou ? sin(passo) * .022 : 0);
    }
    /* de onde se vê: pelos olhos, de costas ou de frente (a câmera para na parede). O menu (mod_27) pode pedir outra vista. */
    function olhar(t) {
        const jogo = JM.camera && !(JM.menu && JM.menu.aberto) && JM.camera(t); if (jogo) return jogo;   /* um jogo do salão (mod_29) escolhe a vista */
        const m = JM.menu && JM.menu.vista(t); if (m && m.p) return m; const n = m && m.visao || (cam.fixa || JM.batalha && JM.batalha.lutando || JM.arena && JM.arena.lutando || JM.campo && JM.campo.lutando || JM.armas && JM.armas.mirando ? 1 : JM.opcoes.visao), q = camQ(), desvio = m && m.desvio; if (n === 1) return { p: cam.p, q, desvio };
        const g = n === 3 ? qMul(qAxis(M.Y, cam.yaw + PI), qAxis(M.X, -cam.pit)) : q, tras = qRot(g, [0, 0, 1]), S = JM.castelo.SALAS[JM.cenario], ini = add(cam.p, [0, n === 3 ? 0 : .15, 0]); let d = 0; const ate = JM.sela ? 4 : 2.3; for (; d < ate; d += .1) { const x = add(ini, mul(tras, d + .1)); if (abs(x[0]) > S.W - .3 || abs(x[2]) > S.D - .3 || x[1] < .2 || x[1] > S.H1 || S.cheio && S.cheio(x[0], x[2])) break; } return { p: add(ini, mul(tras, d)), q: g, fora: d > .5, desvio };
    }
    /* NITIDEZ: veio do modelagem_3d. Se o aparelho não dá conta (menos de 30 quadros por segundo), a imagem baixa um degrau; com folga, tenta voltar.
       Na qualidade "alta" não mexe: foi escolha da pessoa. */
    const nit = { k: 1, t: 0, n: 0, lentos: 0, bons: 0, voltou: false };
    function ajustarNitidez(dt) {
        if (JM.opcoes.qualidade === "alta") { nit.k = 1; return; } if (document.hidden) return;
        nit.t += dt; nit.n++; if (dt > .034) nit.lentos++; if (nit.t < 2 || nit.n < 12) return;
        const ruim = nit.lentos > nit.n * .55, bom = nit.lentos < nit.n * .07; nit.t = nit.n = nit.lentos = 0;
        if (ruim && nit.k > .55) { if (nit.subiu) nit.voltou = true; nit.k = max(.5, nit.k * .85); nit.bons = 0; }
        else if (bom && nit.k < 1 && !nit.voltou && ++nit.bons > 5) { nit.bons = 0; nit.subiu = true; nit.k = min(1, nit.k / .85); }
    }
    Object.defineProperty(JM, "nitidez", { get: () => nit.k });
    function telaQuadro(dt, t) {
        ajustarNitidez(dt);
        JM.castelo.cruzar(cam.p); const pausa = JM.menu && JM.menu.aberto, f = qRot(qAxis(M.Y, cam.yaw), [0, 0, -1]), r = [-f[2], 0, f[0]], J = JM.direcional, a = (tec.KeyW || tec.ArrowUp ? 1 : 0) - (tec.KeyS || tec.ArrowDown ? 1 : 0) + J.y, b = (tec.KeyD || tec.ArrowRight ? 1 : 0) - (tec.KeyA || tec.ArrowLeft ? 1 : 0) + J.x, l = hypot(a, b); let andou = 0;
        if (JM.cavalos && JM.cavalos.montado) JM.cavalos.naTela(dt, pausa ? 0 : a, pausa ? 0 : b);
        else if (l > .05 && !pausa && !JM.preso) { const d = mul(add(mul(f, a), mul(r, b)), dt * 2.4 * (JM.cenario === "fora" ? 1.5 : 1) * (JM.ritmo || 1) * (cam.agachado ? .5 : cam.correndo ? 1.9 : 1) / max(1, l)), [x, z] = JM.castelo.andar(cam.p, d[0], d[2]); cam.p = [cam.p[0] + x, cam.p[1], cam.p[2] + z]; andou = hypot(d[0], d[2]); }
        corpo(dt, andou); const v = JM.vista = olhar(t);
        preparaQuadro(dt, t);
        const inteira = min(devicePixelRatio || 1, { baixa: 1, media: 1.75, alta: 3 }[JM.opcoes.qualidade]), dpr = max(min(inteira, .75), inteira * nit.k), w = cv.clientWidth * dpr | 0, h = cv.clientHeight * dpr | 0; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        const fov = abertura();
        const P = persp(fov, w / h, .03, 220); if (v.desvio) { P[8] = -v.desvio[0]; P[9] = -v.desvio[1]; } const VP = mm(P, viewOf(v.p, v.q)); refletir(VP, v.p, [w, h], 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); vidro(0, [0, 0, w, h]); desenhaCena(VP, v.p, [0, 0, w, h]);
    }
    let laco = 0; const pedirTela = () => { cancelAnimationFrame(laco); laco = requestAnimationFrame(tela); };   /* sempre um laço só */
    function tela(t) { if (ses) return; pedirTela(); if (pausa || JM.semVideo) return; const dt = ant ? min(.05, (t - ant) / 1000) : .016; ant = t; telaQuadro(dt, t / 1000); }
    JM.desenharAgora = (dt) => telaQuadro(dt || .016, performance.now() / 1000);   /* usado nos testes */

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: VR (Meta Quest): sessão e desenho (mãos e locomoção: mod_08) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const rig = JM.rig = { p: [0, 0, 3.9], yaw: 0 };
    let abrindo = false, avisouMao = 0;
    async function entrarVR() {
        if (abrindo || ses) return; abrindo = true; let s = null;
        try {
            if (JM.loco) JM.loco.audio();
            s = await navigator.xr.requestSession("immersive-vr", { requiredFeatures: ["local-floor"], optionalFeatures: ["hand-tracking", "bounded-floor"] }); ses = JM.sessao = s;
            const bt = document.getElementById("vr");
            s.addEventListener("end", () => { if (ses !== s) return; ses = JM.sessao = null; JM.emVR = false; if (JM.loco) JM.loco.fim(); if (bt) bt.textContent = "Entrar em VR"; ant = 0; pedirTela(); });
            try { await gl.makeXRCompatible(); } catch (e) { }
            const ly = new XRWebGLLayer(s, gl, { antialias: true, framebufferScaleFactor: 1.0 }); try { ly.fixedFoveation = .5; } catch (e) { }
            await s.updateRenderState({ baseLayer: ly, depthNear: .03, depthFar: 220 }); ref = await s.requestReferenceSpace("local-floor");
            rig.p = [cam.p[0], 0, cam.p[2]]; rig.yaw = cam.yaw; ant = 0; JM.emVR = true; JM.fundura = 5; media = .012; calma = 0;
            if (JM.loco) JM.loco.iniciar(s, ref);
            if (bt) bt.textContent = "Sair do VR";
            s.requestAnimationFrame(quadroVR);
        } catch (e) {   /* falhou no meio: encerra a sessão que ficou aberta, para o óculos não ficar preso numa tela vazia */
            if (s) { try { Promise.resolve(s.end()).catch(() => { }); } catch (x) { } }
            if (JM.emVR && JM.loco) { try { JM.loco.fim(); } catch (x) { } }
            ses = JM.sessao = null; JM.emVR = false; ant = 0; const bt = document.getElementById("vr"); if (bt) bt.textContent = "Entrar em VR"; pedirTela();
            JM.erro("O VR não abriu (" + (e.name || "erro") + "). " + (e.name === "NotAllowedError" ? "Toque em Entrar em VR de novo e aceite o pedido do navegador." : "Toque em Entrar em VR de novo. Se continuar, feche e abra o navegador do Quest."));
        }
        abrindo = false;
    }
    /* se os quadros atrasam, a vista passa a atravessar menos portas e as bordas da imagem ficam mais simples, até o fim desta entrada no VR */
    let media = .012, calma = 0;
    function aliviar(dt, ly) { media += (dt - media) * .03; calma += dt; if (calma < 4 || media < .0175 || JM.fundura < 2) return; JM.fundura--; calma = 0; try { ly.fixedFoveation = 1; } catch (e) { } }
    function quadroVR(t, fr) {
        if (!ses) return; ses.requestAnimationFrame(quadroVR); rig.p[1] = JM.opcoes.alturaVR / 100 + (JM.sela || 0);
        const dt = ant ? min(.05, (t - ant) / 1000) : .011; ant = t; const po = fr.getViewerPose(ref); if (!po) return;
        const hp = po.transform.position, ho = po.transform.orientation;
        const olhar = () => { const q = qAxis(M.Y, rig.yaw), f = qRot(qMul(q, [ho.x, ho.y, ho.z, ho.w]), [0, 0, -1]), fh = norm([f[0], 0, f[2]]); return JM.cabeca = { p: add(rig.p, qRot(q, [hp.x, hp.y, hp.z])), olhar: f, f: fh, fh, q: qMul(q, [ho.x, ho.y, ho.z, ho.w]) }; };
        aliviar(dt, ses.renderState.baseLayer); try { if (JM.loco) { JM.castelo.cruzar(olhar().p); JM.loco.mover(dt, olhar()); JM.loco.ler(fr, dt, olhar()); } else olhar(); } catch (e) { if (avisouMao++ < 3) console.error(e); olhar(); }   /* erro nas mãos não pode apagar a imagem */
        const RQ = qAxis(M.Y, rig.yaw);
        preparaQuadro(dt, t / 1000);
        const ly = ses.renderState.baseLayer, vistas = po.views.map(v => { const vp = ly.getViewport(v), a = v.transform.position, b = v.transform.orientation, p = add(rig.p, qRot(RQ, [a.x, a.y, a.z])), q = qMul(RQ, [b.x, b.y, b.z, b.w]); return { vp, p, VP: mm(v.projectionMatrix, viewOf(p, q)) }; });
        vistas.forEach((v, k) => refletir(v.VP, v.p, [v.vp.width, v.vp.height], k));   /* os reflexos primeiro: trocar de imagem no meio da cena é caro no Quest */
        gl.bindFramebuffer(gl.FRAMEBUFFER, ly.framebuffer); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        vistas.forEach(({ vp, p, VP }, k) => { gl.viewport(vp.x, vp.y, vp.width, vp.height); const V = [vp.x, vp.y, vp.width, vp.height]; vidro(k, V); desenhaCena(VP, p, V); });
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: REGISTRO NO NÚCLEO E BOTÕES            */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    JM.registrar("cena", 90, async function () {
        const bVR = document.getElementById("vr"), lib = document.getElementById("liberar"), cxMic = document.getElementById("lib-mic"), avMic = document.getElementById("lib-aviso"), semMic = document.getElementById("lib-sem");
        /* O botão do VR só liga depois de marcar a caixa do microfone: dentro do VR o navegador não mostra o pedido de permissão. */
        let oculos = false, liberado = !lib, pedindo = false;
        const botaoVR = () => { if (bVR) { bVR.disabled = !ses && !(oculos && liberado); bVR.hidden = !ses && !oculos; } if (lib) lib.hidden = !oculos || liberado; };   /* sem óculos não há botão; com o microfone já liberado, a pergunta some */
        const micro = ok => { cxMic.checked = ok; cxMic.disabled = false; liberado = ok; if (ok) { avMic.textContent = "Microfone liberado."; semMic.hidden = true; } botaoVR(); };
        async function liberarMicrofone() {
            if (!cxMic.checked) { avMic.textContent = "Marque para ativar o botão do VR."; return micro(false); }
            if (pedindo) return; pedindo = true; cxMic.checked = false; cxMic.disabled = true; avMic.textContent = "Toque em Permitir na janela do navegador…";
            try { await JM.ia.liberarMic(); micro(true); }
            catch (e) { micro(false); semMic.hidden = false; avMic.textContent = e.name === "NotAllowedError" || e.name === "SecurityError" ? "O navegador bloqueou o microfone. Toque no ícone ao lado do endereço da página, permita o microfone e marque de novo." : "Não consegui ligar o microfone (" + (e.name || "erro") + "). Tente marcar de novo."; }
            pedindo = false;
        }
        if (lib) {
            cxMic.addEventListener("change", liberarMicrofone); semMic.addEventListener("click", () => { liberado = true; semMic.hidden = true; avMic.textContent = "Você vai entrar sem falar com a professora por voz."; botaoVR(); if (!ses) entrarVR(); });
            /* já permitido antes: a caixa vem marcada */
            try { const p = await navigator.permissions.query({ name: "microphone" }); if (p.state === "granted") micro(true); p.addEventListener("change", () => { if (!pedindo && !ses) micro(p.state === "granted"); }); } catch (e) { }
        }
        const checar = async () => {
                        if (!navigator.xr) return;
            let ok = false; try { ok = await navigator.xr.isSessionSupported("immersive-vr"); } catch (e) { }
            oculos = JM.oculos = ok; botaoVR();
        };
        if (bVR) bVR.addEventListener("click", () => ses ? ses.end() : entrarVR());
        checar(); if (navigator.xr && navigator.xr.addEventListener) navigator.xr.addEventListener("devicechange", checar);
        pedirTela();
    });
})();
