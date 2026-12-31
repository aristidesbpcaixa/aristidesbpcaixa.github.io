/* abpvr — construcoes/bandeirinhas.js: varal de bandeirinhas entre dois pontos. Lista: [x0, z0, x1, z1]. */
import { InstancedMesh, CylinderGeometry, BufferGeometry, Float32BufferAttribute, MeshStandardMaterial, Matrix4, Quaternion, Vector3, Color, DoubleSide } from "three"; 
const { PI, sin, hypot } = Math, CORES = [0xb8402e, 0xd9a13a, 0x2f7a6a, 0x34588a, 0xd8cfb8], POR = 9;
export default ({ m, ferro, raiz }, l) => {
    const tri = new BufferGeometry(); tri.setAttribute("position", new Float32BufferAttribute([-.12, 0, 0, .12, 0, 0, 0, -.27, 0], 3)); tri.setAttribute("normal", new Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    const F = new InstancedMesh(tri, new MeshStandardMaterial({ roughness: .85, side: DoubleSide }), l.length * POR), M = new Matrix4(), Q = new Quaternion(), P = new Vector3(), U = new Vector3(1, 1, 1), Y = new Vector3(0, 1, 0), C = new Color(); let k = 0;
    for (const [x0, z0, x1, z1] of l) {
        const g = Math.atan2(x1 - x0, z1 - z0) + PI / 2, n = hypot(x1 - x0, z1 - z0), em = t => [x0 + (x1 - x0) * t, 2.72 - sin(t * PI) * n * .06, z0 + (z1 - z0) * t]; let a = em(0);
        for (let i = 1; i <= POR; i++) { const p = em(i / POR), d = hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]); m.peca(ferro, new CylinderGeometry(.006, .006, d, 5).rotateZ(PI / 2).rotateZ(Math.asin((a[1] - p[1]) / d)).rotateY(g), (p[0] + a[0]) / 2, (p[1] + a[1]) / 2, (p[2] + a[2]) / 2); F.setMatrixAt(k, M.compose(P.set(...em((i - .5) / POR)), Q.setFromAxisAngle(Y, g), U)); F.setColorAt(k++, C.set(CORES[i % 5])); a = p; }
    }
    raiz.add(F);
};
