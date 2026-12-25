import * as THREE from "three";
// Placeholder geometry, used until GLB files are supplied

// Fine lathe marks, shared as a roughness map
const marks = document.createElement("canvas");
marks.width = marks.height = 256;
const ctx = marks.getContext("2d");
for (let y = 0; y < 256; y++) {
  const g = 190 + Math.random() * 65;
  ctx.fillStyle = `rgb(${g},${g},${g})`;
  ctx.fillRect(0, y, 256, 1);
}
const finish = new THREE.CanvasTexture(marks);
finish.wrapS = finish.wrapT = THREE.RepeatWrapping;

const mat = (color, roughness, metalness = 1) =>
  new THREE.MeshStandardMaterial({
    color: new THREE.Color(color).convertSRGBToLinear(),
    roughness,
    metalness,
    roughnessMap: finish,
    side: THREE.DoubleSide,
  });
const add = (group, mesh, x = 0, y = 0, z = 0) => {
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
};

// Turned profile of [radius, x] points. Repeating each point keeps edges crisp.
function turned(points, material) {
  const profile = [...points, points[0]].flatMap(([r, x]) => [
    new THREE.Vector2(r, x),
    new THREE.Vector2(r, x),
  ]);
  const geometry = new THREE.LatheGeometry(profile, 96);
  geometry.rotateZ(-Math.PI / 2);
  return new THREE.Mesh(geometry, material);
}
// Ring with chamfered edges
const ring = (ri, ro, len, material, c = 0.025) => {
  const h = len / 2;
  return turned(
    [
      [ri, -h + c],
      [ri + c, -h],
      [ro - c, -h],
      [ro, -h + c],
      [ro, h - c],
      [ro - c, h],
      [ri + c, h],
      [ri, h - c],
    ],
    material,
  );
};
// Flat plate facing along x, with round holes [y, z, radius]
function flat(shape, depth, holes, material) {
  for (const [y, z, r] of holes) {
    const hole = new THREE.Path();
    hole.absarc(-z, y, r, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    bevelSegments: 2,
    curveSegments: 32,
  });
  geometry.translate(0, 0, -depth / 2);
  geometry.rotateY(Math.PI / 2);
  return new THREE.Mesh(geometry, material);
}
const around = (n, r, fn) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    fn(Math.cos(a) * r, Math.sin(a) * r);
  }
};
function screw(group, x, y, z) {
  add(group, ring(0.04, 0.085, 0.09, mat(0x3a3d42, 0.45), 0.015), x, y, z);
}

export const builders = {
  housing() {
    const g = new THREE.Group(),
      alu = mat(0xc4c8cc, 0.55);
    add(g, ring(0.98, 1.08, 1.3, alu));
    for (const x of [-0.6, 0.6]) add(g, ring(1.0, 1.2, 0.12, alu), x);
    for (const x of [-0.3, -0.1, 0.1, 0.3])
      add(g, ring(1.05, 1.13, 0.06, alu, 0.012), x);
    around(8, 1.14, (y, z) => screw(g, -0.69, y, z));
    return g;
  },
  shaft() {
    const g = new THREE.Group(),
      steel = mat(0xd9dde1, 0.22);
    add(
      g,
      turned(
        [
          [0, -1.65],
          [0.2, -1.65],
          [0.24, -1.6],
          [0.24, -1.3],
          [0.5, -1.3],
          [0.5, -1.05],
          [0.36, -1.05],
          [0.36, 0.7],
          [0.3, 0.75],
          [0.3, 1.55],
          [0.26, 1.6],
          [0, 1.6],
        ],
        steel,
      ),
    );
    add(
      g,
      new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.06, 0.12),
        mat(0x55595e, 0.5),
      ),
      1.15,
      0.3,
    );
    return g;
  },
  gear() {
    const g = new THREE.Group(),
      steel = mat(0xd9a54c, 0.3),
      shape = new THREE.Shape(),
      teeth = 28;
    const tooth = [
      [0, 0.84],
      [0.16, 0.84],
      [0.34, 0.95],
      [0.6, 0.95],
      [0.78, 0.84],
    ];
    for (let i = 0; i < teeth; i++)
      tooth.forEach(([f, r], j) => {
        const a = ((i + f) / teeth) * Math.PI * 2;
        shape[i || j ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
      });
    const holes = [[0, 0, 0.36]];
    around(6, 0.6, (y, z) => holes.push([y, z, 0.12]));
    add(g, flat(shape, 0.36, holes, steel));
    add(g, ring(0.36, 0.46, 0.52, steel));
    return g;
  },
  bearing() {
    const g = new THREE.Group(),
      race = mat(0xb9bec4, 0.2),
      ball = mat(0xeef0f2, 0.08);
    add(g, ring(0.36, 0.5, 0.36, race));
    add(g, ring(0.7, 0.85, 0.36, race));
    around(11, 0.6, (y, z) =>
      add(
        g,
        new THREE.Mesh(new THREE.SphereGeometry(0.11, 32, 24), ball),
        0,
        y,
        z,
      ),
    );
    add(
      g,
      new THREE.Mesh(
        new THREE.TorusGeometry(0.6, 0.025, 12, 80).rotateY(Math.PI / 2),
        mat(0xb08d45, 0.4),
      ),
      0.1,
    );
    return g;
  },
  ring() {
    const g = new THREE.Group();
    add(g, ring(0.4, 0.62, 0.09, mat(0x2f8ae0, 0.25)));
    return g;
  },
  plate() {
    const g = new THREE.Group(),
      s = 1.25,
      c = 0.25,
      shape = new THREE.Shape();
    shape.moveTo(-s + c, -s);
    shape.lineTo(s - c, -s);
    shape.quadraticCurveTo(s, -s, s, -s + c);
    shape.lineTo(s, s - c);
    shape.quadraticCurveTo(s, s, s - c, s);
    shape.lineTo(-s + c, s);
    shape.quadraticCurveTo(-s, s, -s, s - c);
    shape.lineTo(-s, -s + c);
    shape.quadraticCurveTo(-s, -s, -s + c, -s);
    const corners = [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ];
    add(
      g,
      flat(
        shape,
        0.18,
        [[0, 0, 0.34], ...corners.map(([y, z]) => [y, z, 0.11])],
        mat(0x56616f, 0.35),
      ),
    );
    for (const [y, z] of corners) screw(g, 0.13, y, z);
    add(g, ring(0.34, 0.55, 0.12, mat(0x8a9097, 0.3)), 0.14);
    return g;
  },
};
