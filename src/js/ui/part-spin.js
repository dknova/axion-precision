// Slowly turns the selected precision component in place
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const ALL = [
  "housing",
  "input-shaft",
  "gear-assembly",
  "mounting-plate",
  "bearing",
  "retaining-ring",
];

function hole(shape, x, y, r) {
  const p = new THREE.Path();
  p.absarc(x, y, r, 0, Math.PI * 2, true);
  shape.holes.push(p);
}
const extrude = (s, depth) =>
  new THREE.Mesh(
    new THREE.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelSize: 0.04,
      bevelThickness: 0.04,
      bevelSegments: 3,
      curveSegments: 64,
    }),
  );

function flange() {
  const g = new THREE.Group(),
    a = new THREE.Shape(),
    h = new THREE.Shape();
  a.absarc(0, 0, 2, 0, Math.PI * 2);
  hole(a, 0, 0, 0.75);
  for (let i = 0; i < 6; i++)
    hole(
      a,
      1.55 * Math.cos((i * Math.PI) / 3),
      1.55 * Math.sin((i * Math.PI) / 3),
      0.2,
    );
  h.absarc(0, 0, 1.1, 0, Math.PI * 2);
  hole(h, 0, 0, 0.75);
  const neck = extrude(h, 0.6);
  neck.position.z = 0.4;
  g.add(extrude(a, 0.4), neck);
  return g;
}

function bracket() {
  const s = new THREE.Shape();
  s.moveTo(-1.6, 0);
  s.lineTo(1.6, 0);
  s.lineTo(1.6, 2.2);
  s.lineTo(-1.6, 2.2);
  hole(s, -1, 1.4, 0.25);
  hole(s, 1, 1.4, 0.25);
  const g = new THREE.Group(),
    back = extrude(s, 0.3),
    base = extrude(s, 0.3),
    t = new THREE.Shape();
  base.rotation.x = Math.PI / 2;
  base.position.y = 0.3;
  t.moveTo(0, 0);
  t.lineTo(1.5, 0);
  t.lineTo(0, 1.5);
  const rib = extrude(t, 0.3);
  rib.rotation.y = -Math.PI / 2;
  rib.position.set(0.15, 0.28, 0.28);
  g.add(back, base, rib);
  return g;
}

function studio(renderer) {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x050607);
  [
    [0, 9, 2, 10, 6, 4],
    [-9, 1, 3, 2.5, 16, 3.5],
    [9, 3, 1, 1.5, 16, 5],
    [-3, 0, 9, 1.2, 14, 2],
    [5, -1, 8, 3, 10, 0.7],
    [3, 5, 8, 14, 1, 3],
    [0, -9, 0, 18, 18, 0.35],
    [0, 2, -10, 16, 3, 1.5],
  ].forEach(([x, y, z, w, h, i]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        toneMapped: false,
        color: new THREE.Color(i, i, i),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    env.add(m);
  });
  return new THREE.PMREMGenerator(renderer).fromScene(env, 0.03).texture;
}

export function initPartSpin() {
  const items = [...document.querySelectorAll("#components article")];
  if (!items.length || matchMedia("(prefers-reduced-motion: reduce)").matches)
    return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return;
  } // pictures stay
  renderer.setPixelRatio(Math.min(devicePixelRatio * 2, 3));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.34;
  const canvas = renderer.domElement;
  canvas.style.cssText = "display:block;width:100%;height:100%";
  canvas.setAttribute("aria-hidden", "true");

  const envMap = studio(renderer),
    scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(24, 1, 0.01, 1000);
  const light = new THREE.DirectionalLight(0xffffff, 0.25);
  light.position.set(4, 6, 5);
  scene.add(light);
  const loader = new GLTFLoader();
  const load = (n) =>
    new Promise((ok, fail) =>
      loader.load(
        window.PART_MODELS?.[n] || `./models/${n}.glb`,
        (g) => ok(g.scene),
        undefined,
        fail,
      ),
    );
  const sources = [
    ["housing"],
    ["input-shaft"],
    ["gear-assembly"],
    flange,
    bracket,
    ALL,
  ];
  const colours = [0x6e6e6c, 0x6e6e6c, 0x5c5852, 0x6e6e6c, 0x7c7e80, 0x6e6e6c];
  const cache = [];

  async function build(i) {
    const model = new THREE.Group(),
      src = sources[i];
    if (typeof src === "function") model.add(src());
    else for (const n of src) model.add((await load(n)).clone());
    const material = new THREE.MeshStandardMaterial({
      color: colours[i],
      metalness: 1,
      roughness: i === 4 ? 0.3 : 0.18,
      envMap,
    });
    model.traverse((m) => {
      if (m.isMesh) m.material = material;
    });
    const box = new THREE.Box3().setFromObject(model);
    model.position.sub(box.getCenter(new THREE.Vector3()));
    const pivot = new THREE.Group();
    pivot.add(model);
    pivot.userData.radius = box.getSize(new THREE.Vector3()).length() / 2;
    return pivot;
  }

  let current,
    index = -1,
    visible = false,
    last = 0,
    frame = 0;
  async function select(i) {
    index = i;
    // Put the still pictures back; only the zoomed card spins
    canvas.remove();
    items.forEach((a) => {
      a.querySelector("img").style.display = "";
    });
    if (i < 0) return;
    cache[i] = cache[i] || build(i);
    let pivot;
    try {
      pivot = await cache[i];
    } catch {
      cache[i] = null;
      canvas.remove();
      items[i].querySelector("img").style.display = "";
      return;
    }
    if (index !== i) return;
    if (current) scene.remove(current);
    current = pivot;
    pivot.rotation.y = 0.6;
    scene.add(pivot);
    const art = items[i].querySelector(".part-art");
    art.querySelector("img").style.display = "none";
    art.appendChild(canvas);
  }

  function tick(now) {
    frame = visible ? requestAnimationFrame(tick) : 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!current || !w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    current.rotation.y += dt * 0.35; // one turn in about 18 seconds
    // Distance from the bounding sphere, so no part is clipped at any angle
    const half = Math.tan((12 * Math.PI) / 180) * Math.min(1, camera.aspect);
    const d = (current.userData.radius / Math.sin(Math.atan(half))) * 0.95;
    camera.position.set(0, d * 0.38, d * 0.92);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }

  new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      if (!visible) return;
      const on = items.findIndex((a) => a.classList.contains("on"));
      if (on >= 0 && on !== index) select(on);
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    },
    { rootMargin: "200px" },
  ).observe(document.querySelector("#components"));

  document
    .querySelector("#components .grid")
    .addEventListener("part:show", (e) => {
      select(e.detail);
    });
}
