import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

// A live factory hall behind the hero
export function initBackdrop() {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(1600, 716, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdbe8f6);
  scene.fog = new THREE.Fog(0xdbe8f6, 16, 62);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(48, 1920 / 860, 0.1, 100);
  camera.position.set(0, 3.4, 14);
  camera.lookAt(0, 3.2, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6f8bb0, 0.25));
  const sun = new THREE.DirectionalLight(0xffffff, 0.55);
  sun.position.set(8, 18, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -30,
    right: 30,
    top: 30,
    bottom: -30,
    far: 80,
  });
  scene.add(sun);

  const mat = (color, roughness = 0.55, metalness = 0.35) =>
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(color).convertSRGBToLinear(),
      roughness,
      metalness,
      envMapIntensity: 0.7,
    });
  const steel = mat(0x7f9cc0, 0.45, 0.6),
    body = mat(0xc3cfdc, 0.38, 0.45),
    trim = mat(0x1c65ab, 0.35, 0.3),
    dark = mat(0x1d2c40, 0.12, 0.7),
    crate = mat(0x8fb0d6, 0.8, 0);
  const glow = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  const jobs = []; // one function per moving thing, called with time in seconds
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const box = (w, h, d, x, y, z, material) => {
    const m = new THREE.Mesh(unit, material);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    return m;
  };

  box(80, 0.2, 90, 0, -0.1, -20, mat(0x8296b0, 0.25, 0.5));
  for (const x of [-4.6, 4.6]) box(0.16, 0.02, 70, x, 0.01, -18, trim);
  // Back wall and high windows
  box(70, 14, 0.4, 0, 7, -48, body);
  for (let x = -30; x <= 30; x += 4)
    for (const y of [5.5, 8.6]) box(3.2, 2.6, 0.1, x, y, -47.7, glow);

  // Columns, roof trusses and lamps, repeating into the distance
  for (let z = 6; z > -46; z -= 8) {
    for (const x of [-14, 14])
      for (const [w, d, dz] of [
        [0.7, 0.12, 0.3],
        [0.7, 0.12, -0.3],
        [0.14, 0.6, 0],
      ])
        box(w, 11, d, x, 5.5, z + dz, steel);
    for (const y of [9.4, 10.8]) box(28, 0.18, 0.18, 0, y, z, steel);
    for (let x = -13; x <= 13; x += 2)
      box(0.1, 2.05, 0.1, x, 10.1, z, steel).rotation.z =
        (x + 13) % 4 ? 0.75 : -0.75;
    for (const x of [-6, 6]) {
      box(0.04, 1.6, 0.04, x, 8.6, z, dark);
      box(2.2, 0.12, 0.5, x, 7.8, z, glow);
    }
  }
  // Overhead crane
  box(28, 0.55, 0.5, 0, 8.4, -12, trim);
  const hoist = [];
  hoist.push(box(1.4, 0.6, 0.8, -7, 7.9, -12, dark));
  hoist.push(box(0.06, 2.6, 0.06, -7, 6.3, -12, dark));

  hoist.push(box(1.2, 0.9, 0.9, -7, 4.6, -12, crate));
  jobs.push((t) =>
    hoist.forEach((m) => {
      m.position.x = Math.sin(t * 0.25) * 9;
    }),
  );

  // CNC machining centres down both sides, turned toward the aisle
  const paintW = mat(0xe4e6e5, 0.32, 0.25),
    graphite = mat(0x33383e, 0.42, 0.5),
    chrome = mat(0xd5d9dd, 0.18, 1),
    rubber = mat(0x101214, 0.85, 0),
    orange = mat(0xe4701e, 0.34, 0.3);
  const glass = new THREE.MeshStandardMaterial({
    color: 0x0b1620,
    roughness: 0.04,
    metalness: 0.9,
    transparent: true,
    opacity: 0.38,
    envMapIntensity: 1.6,
  });
  const lamp = (color) => new THREE.MeshBasicMaterial({ color });
  const screen = document.createElement("canvas");
  screen.width = 256;
  screen.height = 192;
  const g = screen.getContext("2d");
  g.fillStyle = "#07131f";
  g.fillRect(0, 0, 256, 192);
  g.fillStyle = "#2f8ae0";
  g.fillRect(0, 0, 256, 24);
  g.font = "bold 22px monospace";
  g.fillStyle = "#7dffb0";
  ["X  124.005", "Y  -38.210", "Z   12.750", "S  8000", "F  1200"].forEach(
    (t, i) => g.fillText(t, 16, 58 + i * 30),
  );
  const display = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(screen),
  });
  const put = (parent, geometry, material, x, y, z) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const slab = (parent, w, h, d, x, y, z, material, r = 0.06) =>
    put(
      parent,
      new RoundedBoxGeometry(
        w,
        h,
        d,
        3,
        Math.min(r, w / 2.1, h / 2.1, d / 2.1),
      ),
      material,
      x,
      y,
      z,
    );
  const rod = (parent, r, len, x, y, z, material, axis = "y") => {
    const m = put(
      parent,
      new THREE.CylinderGeometry(r, r, len, 24),
      material,
      x,
      y,
      z,
    );
    if (axis === "x") m.rotation.z = Math.PI / 2;
    if (axis === "z") m.rotation.x = Math.PI / 2;
    return m;
  };
  for (const side of [-1, 1])
    for (const z of [1, -9, -19, -29]) {
      const c = new THREE.Group();
      c.position.set(side * 10.2, 0, z);
      c.rotation.y = -side * 1.0;
      scene.add(c);
      // Plinth, feet and the enclosure built around an open work bay
      slab(c, 5.4, 0.45, 2.8, 0, 0.32, 0, graphite);
      for (const x of [-2.4, 2.4])
        for (const d of [-1.1, 1.1]) rod(c, 0.16, 0.12, x, 0.06, d, rubber);
      slab(c, 5.2, 0.8, 2.6, 0, 0.95, 0, paintW, 0.12);
      slab(c, 5.2, 0.7, 2.6, 0, 3.25, 0, paintW, 0.2);
      slab(c, 0.55, 1.6, 2.6, -2.32, 2.12, 0, paintW, 0.12);
      slab(c, 1.6, 1.6, 2.6, 1.8, 2.12, 0, paintW, 0.12);
      slab(c, 3.1, 1.6, 0.2, -0.53, 2.12, -1.1, graphite);
      slab(c, 5.22, 0.12, 2.62, 0, 2.99, 0, trim, 0.03);
      // Working parts inside the bay
      slab(c, 2.9, 0.18, 1.3, -0.55, 1.45, 0, chrome, 0.03);
      rod(c, 0.55, 0.45, -1.75, 2.1, 0, graphite, "x");
      const chuck = new THREE.Group();
      chuck.position.set(-1.45, 2.1, 0);
      c.add(chuck);
      rod(chuck, 0.46, 0.18, 0, 0, 0, chrome, "x");
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        slab(
          chuck,
          0.16,
          0.26,
          0.16,
          0.14,
          Math.cos(a) * 0.27,
          Math.sin(a) * 0.27,
          graphite,
          0.02,
        ).rotation.x = a;
      }
      rod(chuck, 0.13, 0.9, 0.5, 0, 0, chrome, "x");
      const tool = new THREE.Group();
      tool.position.set(-0.4, 2.55, 0);
      c.add(tool);
      slab(tool, 0.5, 0.45, 0.5, 0, 0.2, 0, graphite);
      rod(tool, 0.07, 0.4, 0, -0.15, 0, chrome);
      const spray = slab(c, 0.4, 0.05, 0.05, -0.62, 2.22, 0.1, glow, 0.02);
      // Sliding door with glass, frame, handle and floor rail
      put(
        c,
        new THREE.PlaneGeometry(2.9, 1.5),
        glass,
        -0.55,
        2.14,
        1.28,
      ).castShadow = false;
      for (const x of [-2.03, -0.55, 0.93])
        slab(c, 0.1, 1.62, 0.1, x, 2.13, 1.32, graphite, 0.03);
      for (const y of [1.38, 2.9])
        slab(c, 3.06, 0.1, 0.1, -0.55, y, 1.32, graphite, 0.03);
      rod(c, 0.045, 0.8, -0.38, 2.1, 1.45, chrome);
      // Operator panel on a swing arm
      slab(c, 0.98, 1.45, 0.24, 1.8, 2.05, 1.4, graphite);
      put(c, new THREE.PlaneGeometry(0.76, 0.56), display, 1.8, 2.4, 1.525);
      for (let row = 0; row < 3; row++)
        for (let col = 0; col < 5; col++)
          slab(
            c,
            0.1,
            0.08,
            0.04,
            1.52 + col * 0.14,
            1.94 - row * 0.13,
            1.53,
            chrome,
            0.01,
          );
      rod(c, 0.085, 0.07, 2.08, 1.48, 1.54, lamp(0xc62a1c), "z");
      // Vents, service seams and chip conveyor
      for (let i = 0; i < 7; i++)
        slab(c, 0.9, 0.035, 0.03, 1.8, 0.7 + i * 0.09, 1.31, rubber, 0.01);
      for (const x of [-1.3, 0.3])
        slab(c, 0.02, 0.66, 0.02, x, 0.95, 1.3, graphite, 0.005);
      slab(c, 1.5, 0.3, 0.8, -3.2, 0.95, 0, graphite).rotation.z = -0.35;
      slab(c, 0.8, 0.6, 0.9, -3.95, 0.35, 0, trim);
      // Stack light
      rod(c, 0.04, 0.4, 2.2, 3.8, 0, chrome);
      const beacons = [0x35d06a, 0xf5b325, 0xe0392b].map((color, i) =>
        rod(c, 0.11, 0.17, 2.2, 4.08 + i * 0.18, 0, lamp(color)),
      );
      jobs.push((t) => {
        const feed = (Math.sin(t * 1.3 + z) + 1) / 2;
        chuck.rotation.x = t * 7;
        tool.position.x = -0.1 - feed * 0.55;
        spray.position.x = tool.position.x - 0.22;
        spray.visible = feed > 0.6 && Math.sin(t * 40) > 0;
        beacons[0].visible = Math.sin(t * 3 + z) > -0.6;
      });
    }
  // Six-axis style robot arms moving parts between stations
  const limb = (parent, length, width) => {
    const joint = new THREE.Group();
    slab(
      joint,
      width,
      length,
      width * 0.85,
      0,
      length / 2,
      0,
      orange,
      width / 2.5,
    );
    rod(joint, width * 0.72, width * 1.35, 0, 0, 0, graphite, "z");
    rod(joint, width * 0.3, width * 1.45, 0, 0, 0, chrome, "z");
    parent.add(joint);
    return joint;
  };
  for (const [side, z] of [
    [-1, -4],
    [1, -4],
    [-1, -14],
    [1, -14],
  ]) {
    rod(scene, 0.75, 0.2, side * 6.8, 0.1, z, graphite);
    rod(scene, 0.55, 0.65, side * 6.8, 0.5, z, orange);
    const base = new THREE.Group();
    base.position.set(side * 6.8, 0.95, z);
    scene.add(base);
    const shoulder = limb(base, 2.2, 0.5),
      elbow = limb(shoulder, 1.8, 0.4),
      wrist = limb(elbow, 0.6, 0.24);
    elbow.position.y = 2.2;
    wrist.position.y = 1.8;
    for (const x of [-0.17, 0.17])
      slab(wrist, 0.08, 0.34, 0.14, x, 0.78, 0, chrome, 0.02);
    const part = rod(wrist, 0.22, 0.4, 0, 0.9, 0, chrome, "z");
    jobs.push((t) => {
      const c = t * 0.9 + side + z;
      base.rotation.y = Math.sin(c * 0.6) * 1.1;
      shoulder.rotation.z = side * (0.45 + Math.sin(c) * 0.3);
      elbow.rotation.z = side * (1.1 + Math.cos(c) * 0.4);
      wrist.rotation.z = side * 0.5;
      part.visible = Math.sin(c * 0.6) > -0.2;
    });
  }
  // Painted safety lines
  for (const x of [-5.6, 5.6])
    box(0.14, 0.02, 70, x, 0.012, -18, mat(0xf0b818, 0.5, 0));

  // Material racks behind the machines
  for (const side of [-1, 1])
    for (let z = 4; z > -40; z -= 3.4) {
      for (const y of [2, 4, 6]) {
        box(1.6, 0.1, 3.3, side * 16.5, y, z, steel);
        box(
          1.3,
          1.1,
          1.3 + (Math.abs(z * y) % 1.3),
          side * 16.5,
          y + 0.62,
          z,
          crate,
        );
      }
      box(0.14, 7, 0.14, side * 15.7, 3.5, z + 1.6, trim);
    }

  const hall = document.createElement("figure"); // not a div, so the hero's button row stays the first div
  hall.id = "hall";
  hall.appendChild(renderer.domElement);
  const hero = document.querySelector("#top");
  hero.prepend(hall);

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let visible = true,
    last = 0;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
  }).observe(hall);
  const draw = (seconds) => {
    jobs.forEach((job) => job(seconds));
    renderer.render(scene, camera);
  };
  draw(1);
  renderer.shadowMap.autoUpdate = false; // moving parts are small, so shadows are baked once
  if (still) return;
  const loop = (now) => {
    requestAnimationFrame(loop);
    if (!visible || now - last < 33) return; // about 30 frames a second
    last = now;
    draw(now / 1000);
  };
  requestAnimationFrame(loop);
}
