/* abpvr — nucleo/tres.js: o three.js que o jogo usa. No modo leve, as formas redondas nascem com metade das faces e as caixas sem canto arredondado; no bonito é o three.js de sempre.
   Forma nova que pese: acrescentar aqui. LADOS(n) só mexe no que tem mais de 10 lados. */
import * as T from "three-base";
import { LEVE } from "abpvr/Leve";
export * from "three-base";
const lados = (n, min = 8) => !LEVE || n <= 10 ? n : Math.max(min, Math.round(n * .5));
export class SphereGeometry extends T.SphereGeometry { constructor(r, w = 32, h = 16, ...a) { super(r, lados(w), lados(h, 6), ...a); } }
export class CylinderGeometry extends T.CylinderGeometry { constructor(a, b, h, n = 32, ...r) { super(a, b, h, lados(n), ...r); } }
export class ConeGeometry extends T.ConeGeometry { constructor(r, h, n = 32, ...a) { super(r, h, lados(n), ...a); } }
export class TorusGeometry extends T.TorusGeometry { constructor(r, t, n = 12, m = 48, ...a) { super(r, t, LEVE ? Math.min(n, 5) : n, lados(m, 12), ...a); } }
export class LatheGeometry extends T.LatheGeometry { constructor(p, n = 12, ...a) { super(p, lados(n), ...a); } }
export class CircleGeometry extends T.CircleGeometry { constructor(r, n = 32, ...a) { super(r, lados(n, 14), ...a); } }
export class RoundedBoxGeometry extends T.RoundedBoxGeometry { constructor(w, h, d, s = 2, r = .1) { super(w, h, d, LEVE ? 0 : s, LEVE ? 0 : r); if (!LEVE) return; const n = new T.BoxGeometry(w, h, d).toNonIndexed(); this.index = null; this.attributes = n.attributes; } }
