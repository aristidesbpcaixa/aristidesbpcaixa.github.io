/* abpvr — construcoes/lampiao.js: lampião; acende à noite (a luz é do parque). Lista: [x, z]. */
export default ({ m, ferro, luz, obs }, l) => {
    for (const [x, z] of l) { m.torno(ferro, [[.17, 0], [.17, .05], [.12, .1], [.1, .42], [.06, .5], [.045, .56], [.036, 2.7], [.06, 2.74], [.06, 2.8], [.1, 2.86], [.02, 2.88]], x, 0, z, 14).torno(luz, [[.0, 2.87], [.11, 2.9], [.15, 3.06], [.13, 3.2], [0, 3.24]], x, 0, z, 16).torno(ferro, [[.17, 3.2], [.15, 3.25], [.05, 3.36], [.02, 3.46], [0, 3.47]], x, 0, z, 14); obs(x, z, .12); }
};
