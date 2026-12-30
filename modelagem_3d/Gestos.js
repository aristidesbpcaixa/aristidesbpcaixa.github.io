/* =====================================================================
   modelagem_3d — Gestos.js
   Faz um movimento a partir de poses em graus (é assim que a IA cria um movimento). Vale para qualquer alvo de Movimento.js: o nosso personagem ou um importado com esqueleto.
     conferirGesto(o) -> { segundos, poses } já conferido, ou Error · fazerGesto(alvo, nome, gesto) -> AnimationClip
   A pose parte sempre da pessoa em pé, de frente, braços caídos. O pé mais baixo encosta no chão sozinho (agachar é só dobrar os joelhos).
   ===================================================================== */
import { Euler, Quaternion, Vector3 } from "three"; import { clipe } from "modelagem/Movimento";
const FPS = 24, R = Math.PI / 180;
/* parte: { ângulo: [mínimo, máximo] } */
const BRACO = { frente: [-60, 180], lado: [0, 180], torcer: [-90, 120], cotovelo: [0, 150] }, PERNA = { frente: [-60, 120], lado: [-15, 80], joelho: [0, 150] };
export const PARTES = { corpo: { frente: [-40, 90], lado: [-45, 45], giro: [-360, 360] }, tronco: { frente: [-30, 80], lado: [-40, 40], giro: [-60, 60] }, cabeca: { frente: [-45, 45], lado: [-40, 40], giro: [-80, 80] }, braco_e: BRACO, braco_d: BRACO, perna_e: PERNA, perna_d: PERNA };
export function conferirGesto(o) {
    const n = (v, a, b, p) => { v = parseFloat(v); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : p; }; if (!o || !Array.isArray(o.poses) || !o.poses.length) throw new Error("O movimento veio sem poses.");
    const segundos = n(o.segundos, .3, 12, 2), poses = o.poses.slice(0, 24).filter(p => p && typeof p === "object").map((p, i, l) => { const r = { em: n(p.em, 0, segundos, l.length > 1 ? segundos * i / (l.length - 1) : 0), pulo: n(p.pulo, 0, 1.5, 0) }; for (const k in PARTES) { r[k] = {}; for (const a in PARTES[k]) r[k][a] = n(p[k] && p[k][a], ...PARTES[k][a], 0); } return r; }).sort((a, b) => a.em - b.em); if (!poses.length) throw new Error("O movimento veio sem poses.");
    /* começa e termina igual: assim ele repete sem tranco */ if (poses[0].em > 0) poses.unshift({ ...poses[poses.length - 1], em: 0 }); if (poses[poses.length - 1].em < segundos) poses.push({ ...poses[0], em: segundos }); return { segundos, poses };
}
const gira = (x, y, z) => new Quaternion().setFromEuler(new Euler(x * R, y * R, z * R, "YXZ")), X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), eixo = (v, g) => new Quaternion().setFromAxisAngle(v, g * R), BAIXO = new Vector3(0, -1, 0);
export function fazerGesto(alvo, nome, { segundos, poses }) {
    const { N, ordem, t: G } = alvo, n = Math.max(2, Math.round(segundos * FPS) + 1), T = new Float32Array(n), pos = new Float32Array(n * 3), Q = new Map(), ant = new Map(), tem = k => N.has(k), dir = (a, b) => tem(b) ? N.get(b).p.clone().sub(N.get(a).p).normalize() : null;
    /* braços e pernas da pose de descanso levados para retos, para baixo */ const reto = {}; for (const l of ["L", "R"]) for (const [a, b] of [["UpperArm", "Forearm"], ["Forearm", "Hand"], ["Thigh", "Calf"], ["Calf", "Foot"]]) { const k = "Bip01_" + l + "_" + a, d = dir(k, "Bip01_" + l + "_" + b); reto[k] = d ? new Quaternion().setFromUnitVectors(d, BAIXO) : reto["Bip01_" + l + "_UpperArm"] || new Quaternion(); }
    const APOIO = [["Foot", null], ["Toe0", null], ["Calf", .06], ["Hand", .03]].flatMap(([k, g]) => ["L", "R"].map(l => ["Bip01_" + l + "_" + k, g])).filter(([k]) => tem(k)); APOIO.push(["Bip01", .13]);
    for (let f = 0; f < n; f++) {
        const s = T[f] = f / (n - 1) * segundos; let i = poses.findIndex(p => p.em >= s - 1e-6); if (i < 0) i = poses.length - 1; const b = poses[i], a = poses[Math.max(0, i - 1)], d = b.em - a.em, x = d > 0 ? (s - a.em) / d : 1, k = x * x * (3 - 2 * x), v = (p, g) => a[p][g] + (b[p][g] - a[p][g]) * k;
        /* giro de cada parte em relação à pessoa em pé, no mundo */
        const D = new Map(), W = new Map(), corpo = gira(v("corpo", "frente"), v("corpo", "giro"), -v("corpo", "lado")), meia = gira(v("tronco", "frente") / 2, v("tronco", "giro") / 2, -v("tronco", "lado") / 2), peito = corpo.clone().multiply(meia).multiply(meia), cabeca = peito.clone().multiply(gira(v("cabeca", "frente"), v("cabeca", "giro"), -v("cabeca", "lado")));
        D.set("Bip01", corpo); D.set("Bip01_Spine", corpo.clone().multiply(meia)); D.set("Bip01_Spine2", peito); D.set("Bip01_Neck", peito.clone().slerp(cabeca, .4)); D.set("Bip01_Head", cabeca);
        for (const [l, p, lado] of [["L", "_e", 1], ["R", "_d", -1]]) {
            const B = "Bip01_" + l + "_", br = "braco" + p, pe = "perna" + p, ab = v(br, "lado"), ombro = peito.clone().multiply(eixo(X, -v(br, "frente"))).multiply(eixo(Z, lado * Math.max(6, ab))).multiply(eixo(Y, lado * v(br, "torcer"))), cot = ombro.clone().multiply(eixo(X, -Math.max(6, v(br, "cotovelo"))));
            /* braço acima da cabeça leva a clavícula junto */ D.set(B + "Clavicle", peito.clone().multiply(eixo(Z, lado * Math.max(0, ab - 90) * .25))); D.set(B + "UpperArm", ombro.clone().multiply(reto[B + "UpperArm"])); D.set(B + "Forearm", cot.clone().multiply(reto[B + "Forearm"])); D.set(B + "Hand", D.get(B + "Forearm"));
            const coxa = corpo.clone().multiply(eixo(X, -v(pe, "frente"))).multiply(eixo(Z, lado * v(pe, "lado"))), perna = coxa.clone().multiply(eixo(X, v(pe, "joelho"))); D.set(B + "Thigh", coxa.clone().multiply(reto[B + "Thigh"])); D.set(B + "Calf", perna.clone().multiply(reto[B + "Calf"])); D.set(B + "Foot", corpo.clone().slerp(perna, .55)); D.set(B + "Toe0", D.get(B + "Foot"));
        }
        for (const c of ordem) { const x = N.get(c), pai = x.pai && W.get(x.pai), q = D.has(c) ? D.get(c).clone().multiply(x.q) : pai.q.clone().multiply(x.lq), p = pai ? x.lp.clone().applyQuaternion(pai.q).add(pai.p) : x.p.clone(); W.set(c, { p, q }); if (!D.has(c)) continue; const loc = (pai ? pai.q : alvo.giro).clone().invert().multiply(q), u = ant.get(c); if (u && u.dot(loc) < 0) loc.set(-loc.x, -loc.y, -loc.z, -loc.w); ant.set(c, loc); if (!Q.has(c)) Q.set(c, new Float32Array(n * 4)); loc.toArray(Q.get(c), f * 4); }
        const sobe = Math.min(...APOIO.map(([c, g]) => W.get(c).p.y - (g === null ? N.get(c).p.y : g * G))), h = W.get("Bip01").p; alvo.solta(new Vector3(h.x, h.y - sobe + (a.pulo + (b.pulo - a.pulo) * k) * G, h.z), pos, f * 3);
    }
    return clipe(alvo, nome, segundos, T, pos, Q);
}
