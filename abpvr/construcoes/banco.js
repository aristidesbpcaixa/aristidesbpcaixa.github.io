/* abpvr — construcoes/banco.js: banco de madeira e ferro. Lista: [x, z, giro]. */
const { sin, cos } = Math;
export default ({ m, mad, ferro, bate }, l) => {
    for (const [x, z, g] of l) { const c = cos(g), s = sin(g), em = (mat, a, y, b, l, h, p, rx = 0) => { m.caixa(mat, x + a * c + b * s, y, z - a * s + b * c, l, h, p, .012, 0, g, 0); }; for (let i = 0; i < 4; i++) em(mad, 0, .45, -.18 + i * .12, 1.5, .035, .1); for (let i = 0; i < 3; i++) em(mad, 0, .6 + i * .13, -.27 - i * .02, 1.5, .1, .03); for (const e of [-1, 1]) { em(ferro, e * .62, .22, 0, .05, .44, .44); em(ferro, e * .62, .66, -.29, .05, .5, .04); em(ferro, e * .72, .62, -.02, .05, .04, .46); } const r = Math.abs(s) > .8 ? [.35, .8] : Math.abs(s) < .5 ? [.8, .35] : [.65, .65]; bate(...[x - r[0], x + r[0], z - r[1], z + r[1]]); }
};
