// Process: a scroll-driven WebGL walk-through of making one gear (three.js).
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const STEPS = [
  [
    "Requirement analysis",
    "We start from your drawing and agree what the part has to do.",
    [
      "Read the drawing and overall dimensions",
      "Fix the datum and centre lines",
      "Mark the critical tolerances",
      "Confirm material and quantity",
    ],
  ],
  [
    "Design and engineering",
    "The drawing becomes a 3D model that can be checked and programmed.",
    [
      "Build the CAD outline",
      "Extrude the solid model",
      "Run the manufacturability (DFM) check",
      "Plan tools and toolpaths",
    ],
  ],
  [
    "Material selection",
    "The metal is chosen for load, wear and machinability.",
    [
      "Compare aluminium, brass and steel",
      "Select alloy steel for this gear",
      "Move the bar to the saw",
      "Cut the blank to length",
    ],
  ],
  [
    "Precision manufacturing",
    "The blank is machined one operation at a time.",
    [
      "Turn and face the blank",
      "Drill and finish the bore",
      "Drill the six lightening holes",
      "Cut the 24 teeth, one gap at a time",
    ],
  ],
  [
    "Inspection and validation",
    "A measuring probe checks the part against the drawing.",
    [
      "Probe the bore diameter",
      "Probe the tooth tips",
      "Check face flatness",
      "Record the results",
    ],
  ],
  [
    "Delivery and support",
    "The part is protected, packed and sent to you.",
    [
      "Apply rust protection",
      "Seat the gear in a lined crate",
      "Close and label the crate",
      "Dispatch, with ongoing support",
    ],
  ],
];
const N = 24,
  TAU = Math.PI * 2;
const clamp = (v) => Math.max(0, Math.min(1, v));
const span = (k, a, b) => {
  const v = clamp((k - a) / (b - a));
  return v * v * (3 - 2 * v);
};

// Gear outline with the first `cut` gaps machined; the rest is still full blank
function gear(cut, bore = true, holes = true, radius = 1.5) {
  const shape = new THREE.Shape();
  for (let i = 0; i < N * 12; i++) {
    const tooth = Math.floor(i / 12),
      f = (i % 12) / 12,
      a = (i / (N * 12)) * TAU + Math.PI / 2;
    const r =
      tooth < cut
        ? 1.27 + 0.23 * clamp(Math.min(f - 0.08, 0.72 - f) / 0.17)
        : radius;
    shape[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  const hole = (x, y, r) => {
    const p = new THREE.Path();
    p.absarc(x, y, r, 0, TAU, true);
    shape.holes.push(p);
  };
  if (bore) hole(0, 0, 0.36);
  if (holes)
    for (let i = 0; i < 6; i++)
      hole(
        Math.cos((i * TAU) / 6) * 0.82,
        Math.sin((i * TAU) / 6) * 0.82,
        0.14,
      );
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.46,
    curveSegments: 32,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 2,
  }).translate(0, 0, -0.23);
}

function canvasTexture(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 8;
  return [c.getContext("2d"), t];
}

function drawing(g, texture, k) {
  g.fillStyle = "#f4f1e8";
  g.fillRect(0, 0, 1024, 768);
  g.strokeStyle = g.fillStyle = "#17365c";
  g.lineWidth = 3;
  g.font = "26px monospace";
  g.strokeRect(24, 24, 976, 720);
  const circle = (x, y, r, part = 1) => {
    g.beginPath();
    g.arc(x, y, r, 0, TAU * part);
    g.stroke();
  };
  const line = (...p) => {
    g.beginPath();
    g.moveTo(p[0], p[1]);
    g.lineTo(p[2], p[3]);
    g.stroke();
  };
  const a = span(k, 0, 0.25);
  circle(360, 370, 240, a);
  circle(360, 370, 58, a);
  for (let i = 0; i < 6; i++)
    circle(
      360 + Math.cos((i * TAU) / 6) * 132,
      370 + Math.sin((i * TAU) / 6) * 132,
      23,
      a,
    );
  g.strokeRect(750, 130, 76 * a, 480);
  if (k > 0.25) {
    g.setLineDash([22, 8, 5, 8]);
    line(80, 370, 640, 370);
    line(360, 90, 360, 650);
    line(720, 370, 860, 370);
    g.setLineDash([]);
    g.fillText("A", 376, 112);
  }
  if (k > 0.5) {
    g.strokeStyle = g.fillStyle = "#b3261e";
    line(120, 672, 600, 672);
    line(120, 370, 120, 690);
    line(600, 370, 600, 690);
    g.fillText("Ø150.00 ±0.05", 270, 662);
    g.fillText("BORE Ø36.00 +0.005", 470, 170);
    g.fillText("23.00", 750, 110);
  }
  if (k > 0.75) {
    g.fillStyle = "#17365c";
    [
      "SPUR GEAR · 24 TEETH",
      "MATERIAL: ALLOY STEEL",
      "QTY: AS ORDERED",
    ].forEach((s, i) => g.fillText(s, 630, 658 + i * 32));
  }
  texture.needsUpdate = true;
}

export function initProcess3D() {
  const section = document.querySelector("#process");
  if (!section) return;
  const $ = (s) => section.querySelector(s);
  const rail = [...section.querySelectorAll(".proc-rail button")];
  const canvas = $("canvas"),
    note = $(".proc-note"),
    list = $(".proc-ops");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const header = () => document.querySelector("header").offsetHeight + 8;
  let target = 0,
    shown = 0,
    shownStep = -1,
    frame = 0,
    render = null;

  rail.forEach((b, i) =>
    b.addEventListener("click", () => {
      const top = section.getBoundingClientRect().top + scrollY - header();
      scrollTo({
        top:
          top +
          ((i + 0.85) / 6.3) * (section.offsetHeight - innerHeight + header()),
        behavior: still.matches ? "auto" : "smooth",
      });
    }),
  );

  function text(step, k) {
    if (step !== shownStep) {
      shownStep = step;
      const [title, about, ops] = STEPS[step];
      $(".proc-detail h3").textContent = `${step + 1}. ${title}`;
      $(".proc-detail p").textContent = about;
      list.replaceChildren(
        ...ops.map((o) =>
          Object.assign(document.createElement("li"), { textContent: o }),
        ),
      );
      rail.forEach((b, i) =>
        b.setAttribute("aria-current", i === step ? "step" : "false"),
      );
    }
    const op = Math.min(3, Math.floor(k * 4));
    [...list.children].forEach(
      (li, i) =>
        (li.className = i < op || k >= 0.999 ? "done" : i === op ? "on" : ""),
    );
    note.textContent = STEPS[step][2][op];
  }

  function read() {
    section.style.setProperty("--top", `${header()}px`);
    const box = section.getBoundingClientRect(),
      room = box.height - innerHeight + header();
    target = clamp((header() - box.top) / room) * 6.3; // the extra 0.3 holds the finished crate
    const step = Math.min(5, Math.floor(target)),
      k = clamp(target - step);
    text(step, k);
    $(".proc-bar").style.scale = `${Math.min(1, target / 6)} 1`;
    if (!frame && render && box.bottom > 0 && box.top < innerHeight)
      frame = requestAnimationFrame(render);
  }
  addEventListener("scroll", read, { passive: true });
  addEventListener("resize", read);
  read();

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
  } catch (error) {
    canvas.hidden = true;
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMappingExposure = 0.7;
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(
    new RoomEnvironment(),
    0.04,
  ).texture;
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-3, 6, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
  scene.add(sun);

  const mat = (color, metalness = 1, roughness = 0.35) =>
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(color).convertSRGBToLinear(),
      metalness,
      roughness,
    });
  const add = (geometry, material, parent = scene) => {
    const m = new THREE.Mesh(geometry, material);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const cyl = (r, l, material, parent, seg = 48) =>
    add(new THREE.CylinderGeometry(r, r, l, seg), material, parent);

  // Concentric tool marks give the steel a turned finish
  const [marks, finish] = canvasTexture(512, 512);
  finish.encoding = THREE.LinearEncoding;
  marks.fillStyle = "#999";
  marks.fillRect(0, 0, 512, 512);
  for (let r = 3; r < 360; r += 3) {
    marks.strokeStyle = `hsl(0 0% ${45 + ((r * 37) % 40)}%)`;
    marks.beginPath();
    marks.arc(256, 256, r, 0, TAU);
    marks.stroke();
  }
  finish.repeat.set(1 / 3.2, 1 / 3.2);
  finish.offset.set(0.5, 0.5);
  const steel = mat(0x9aa3ae, 1, 0.55);
  steel.envMapIntensity = 0.7;
  steel.roughnessMap = finish;

  const bed = add(new THREE.BoxGeometry(9, 0.25, 4), mat(0x2b333d, 0.8, 0.55));
  bed.position.y = -1.95;
  for (let z = -1.4; z <= 1.4; z += 0.7)
    add(
      new THREE.BoxGeometry(9, 0.04, 0.12),
      mat(0x11161d, 0.6, 0.7),
    ).position.set(0, -1.81, z);

  const [ink, paper] = canvasTexture(1024, 768);
  const sheet = add(
    new THREE.PlaneGeometry(4.4, 3.3),
    new THREE.MeshBasicMaterial({ map: paper, toneMapped: false }),
  );

  const cache = new Map();
  const shape = (...args) => {
    const key = args.join();
    if (!cache.has(key)) cache.set(key, gear(...args));
    return cache.get(key);
  };
  const part = add(shape(N), steel);
  const wire = new THREE.LineSegments(
    new THREE.EdgesGeometry(shape(N), 25),
    new THREE.LineBasicMaterial({ color: 0x7cc4ff }),
  );
  scene.add(wire);
  const rings = new THREE.Group();
  scene.add(rings);
  for (let i = 0; i < 7; i++) {
    const a = (i * TAU) / 6,
      m = add(
        new THREE.TorusGeometry(i < 6 ? 0.18 : 0.42, 0.015, 8, 48),
        new THREE.MeshBasicMaterial({ color: 0x98e69c }),
        rings,
      );
    if (i < 6) m.position.set(Math.cos(a) * 0.82, Math.sin(a) * 0.82, 0.28);
    else m.position.z = 0.28;
  }

  const bars = [0xd9dde2, 0xc9a45a, 0x8a929b].map((c) => {
    const b = cyl(0.55, 2.6, mat(c, 1, 0.4));
    b.rotation.z = Math.PI / 2;
    return b;
  });
  const stock = cyl(1.55, 2.4, mat(0x7d848d, 1, 0.55));
  stock.rotation.z = Math.PI / 2;
  const blade = new THREE.Group();
  scene.add(blade);
  cyl(1.2, 0.05, mat(0xd5dae0), blade).rotation.z = Math.PI / 2;
  for (let i = 0; i < 36; i++) {
    const a = (i * TAU) / 36,
      t = add(new THREE.ConeGeometry(0.07, 0.16, 4), mat(0xd5dae0), blade);
    t.position.set(0, Math.cos(a) * 1.25, Math.sin(a) * 1.25);
    t.rotation.x = a;
  }

  const carbide = mat(0xd9a520, 1, 0.3),
    body = mat(0x39414b, 0.9, 0.4);
  const lathe = new THREE.Group();
  scene.add(lathe);
  add(new THREE.BoxGeometry(0.22, 1.1, 0.22), body, lathe).position.y = 0.6;
  add(new THREE.OctahedronGeometry(0.14), carbide, lathe);
  const drill = new THREE.Group();
  scene.add(drill);
  const bit = cyl(1, 1.3, mat(0xaeb6bf), drill, 6);
  bit.rotation.x = Math.PI / 2;
  const chuck = cyl(0.3, 0.5, body, drill);
  chuck.rotation.x = Math.PI / 2;
  chuck.position.z = 0.9;
  const mill = new THREE.Group();
  scene.add(mill);
  const disc = cyl(0.42, 0.09, carbide, mill, 24);
  disc.rotation.z = Math.PI / 2;
  cyl(0.09, 1.4, body, mill).rotation.z = Math.PI / 2;

  const probe = new THREE.Group();
  scene.add(probe);
  add(new THREE.SphereGeometry(0.07, 24, 16), mat(0xd1123f, 0.3, 0.15), probe);
  cyl(0.025, 0.9, mat(0xdde2e8), probe).position.y = 0.5;
  add(new THREE.BoxGeometry(0.34, 0.7, 0.34), body, probe).position.y = 1.3;

  const wood = mat(0xb98a55, 0, 0.8),
    foam = mat(0x1c2430, 0, 1);
  const crate = new THREE.Group();
  scene.add(crate);
  const slab = (w, h, d, x, y, z, m = wood) => {
    const s = add(new THREE.BoxGeometry(w, h, d), m, crate);
    s.position.set(x, y, z);
    return s;
  };
  slab(3.7, 0.15, 3.7, 0, -1.72, 0);
  slab(3.4, 0.2, 3.4, 0, -1.55, 0, foam);
  for (const s of [-1.8, 1.8]) {
    slab(3.7, 0.75, 0.12, 0, -1.35, s);
    slab(0.12, 0.75, 3.7, s, -1.35, 0);
  }
  const lid = slab(3.75, 0.14, 3.75, 0, 2.6, 0);
  const [tag, tagTexture] = canvasTexture(512, 256);
  tag.fillStyle = "#fff";
  tag.fillRect(0, 0, 512, 256);
  tag.fillStyle = "#111";
  tag.font = "bold 44px sans-serif";
  tag.fillText("AXION PRECISION", 40, 80);
  tag.font = "32px monospace";
  tag.fillText("SPUR GEAR · 24T", 40, 140);
  tag.fillText("HANDLE WITH CARE", 40, 195);
  const label = add(
    new THREE.PlaneGeometry(1.5, 0.75),
    new THREE.MeshStandardMaterial({ map: tagTexture }),
    lid,
  );
  label.rotation.x = -Math.PI / 2;
  label.position.y = 0.08;

  const chipData = new Float32Array(270);
  const chips = new THREE.Points(
    new THREE.BufferGeometry().setAttribute(
      "position",
      new THREE.BufferAttribute(chipData, 3),
    ),
    new THREE.PointsMaterial({ color: 0xffb347, size: 0.05 }),
  );
  scene.add(chips);
  const spray = (x, y, z, t) => {
    chips.visible = true;
    for (let i = 0; i < 90; i++) {
      const l = (t * 9 + i * 0.137) % 1,
        a = i * 2.4;
      chipData.set(
        [
          x + Math.cos(a) * l * 0.9,
          y + Math.sin(a) * l * 0.5 - l * l * 1.4,
          z + l * (i % 5) * 0.15,
        ],
        i * 3,
      );
    }
    chips.geometry.attributes.position.needsUpdate = true;
  };

  const view = new THREE.Vector3(),
    eye = new THREE.Vector3(),
    look = new THREE.Vector3();
  render = () => {
    frame = 0;
    shown = still.matches ? target : shown + (target - shown) * 0.14;
    if (Math.abs(target - shown) < 0.001) shown = target;
    const step = Math.min(5, Math.floor(shown)),
      k = clamp(shown - step),
      op = Math.min(3, Math.floor(k * 4)),
      f = clamp(k * 4 - op);
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (
      canvas.width !== Math.floor(w * renderer.getPixelRatio()) ||
      canvas.height !== Math.floor(h * renderer.getPixelRatio())
    )
      renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    [
      sheet,
      part,
      wire,
      rings,
      stock,
      blade,
      lathe,
      drill,
      mill,
      probe,
      crate,
      chips,
      ...bars,
    ].forEach((o) => (o.visible = false));
    bed.visible = step > 1;
    part.position.set(0, 0, 0);
    part.rotation.set(0, 0, 0);
    part.scale.setScalar(1);
    eye.set(0, 0.7, 7.6);
    look.set(0, -0.1, 0);

    if (step === 0) {
      sheet.visible = true;
      drawing(ink, paper, k);
      eye.set(0, 0, 6.6);
      look.set(0, 0, 0);
    } else if (step === 1) {
      eye.set(3.2 * span(k, 0.1, 0.4), 1.2 * span(k, 0.1, 0.4), 7);
      wire.visible = op < 2 || op === 3;
      wire.geometry.setDrawRange(
        0,
        op
          ? Infinity
          : Math.floor((wire.geometry.attributes.position.count * f) / 2) * 2,
      );
      part.visible = op > 0;
      part.scale.z = op === 1 ? Math.max(0.02, f) : 1;
      rings.visible = op === 2;
      rings.children.forEach((r, i) => (r.visible = i < f * 8));
      if (op === 3) {
        part.visible = false;
        drill.visible = true;
        const a = f * TAU;
        drill.position.set(Math.cos(a) * 0.82, Math.sin(a) * 0.82, 0.95);
        bit.scale.set(0.07, 1, 0.07);
      }
    } else if (step === 2) {
      eye.set(2.4, 1.6, 7.6);
      if (op < 2) {
        bars.forEach((b, i) => {
          b.visible = i === 2 || op === 0 || f < 0.98;
          b.position.set(
            op && i < 2 ? -6 * span(f, 0, 1) : 0,
            -1.25,
            (i - 1) * 1.3 * (i === 2 && op ? 1 - f : 1),
          );
        });
        if (op === 0) bars.forEach((b, i) => (b.visible = f > i * 0.25));
      } else {
        stock.visible = true;
        stock.position.set(
          op === 2 ? -0.9 - 4 * (1 - f) : -0.9 - 1.6 * span(f, 0.75, 1),
          -0.25,
          0,
        );
        blade.visible = true;
        blade.position.set(0.33, op === 2 ? 3 : 3 - 3.1 * span(f, 0, 0.75), 0);
        blade.rotation.x = shown * 60;
        if (op === 3) {
          part.visible = true;
          part.geometry = shape(0, false, false, 1.55);
          part.rotation.y = Math.PI / 2;
          part.position.set(0.62, -0.25 - 0.0 * f, 0);
          if (f < 0.75) spray(0.33, 1.1 - 2 * f, 1.1, shown);
        }
      }
    } else if (step === 3) {
      eye.set(1.9, 1.7, 6.8);
      part.visible = true;
      if (op === 0) {
        const r = 1.6 - 0.1 * span(f, 0, 0.5);
        part.geometry = shape(0, false, false, 1.5);
        part.scale.set(r / 1.5, r / 1.5, 1);
        part.rotation.z = shown * 90;
        lathe.visible = true;
        const y = f < 0.5 ? r + 0.08 : 1.58 - 1.5 * span(f, 0.5, 1);
        lathe.position.set(0, y, f < 0.5 ? 0.35 - f * 1.2 : 0.3);
        spray(0, y, 0.32, shown);
      } else if (op < 3) {
        const holes = op === 1 ? 0 : Math.min(6, Math.floor(f * 6.999)),
          a = (Math.floor(f * 6) * TAU) / 6,
          peck = op === 1 ? f : (f * 6) % 1;
        part.geometry = shape(0, op === 2 || f > 0.7, holes === 6);
        const x = op === 2 ? Math.cos(a) * 0.82 : 0,
          y = op === 2 ? Math.sin(a) * 0.82 : 0;
        drill.visible = true;
        drill.position.set(
          x,
          y,
          1.75 - Math.sin(Math.min(peck, 0.999) * Math.PI) * 0.95,
        );
        drill.rotation.z = shown * 120;
        bit.scale.set(op === 1 ? 0.34 : 0.13, 1, op === 1 ? 0.34 : 0.13);
        if (op === 2)
          for (let i = 0; i < holes && holes < 6; i++) {
            const r = rings.children[i];
            rings.visible = r.visible = true;
            rings.children[6].visible = false;
          }
        if (peck > 0.2 && peck < 0.8) spray(x, y, 0.3, shown);
      } else {
        const cut = Math.min(N, Math.floor(f * 1.12 * N));
        part.geometry = shape(cut);
        part.rotation.z = (-Math.min(cut, N - 1) * TAU) / N - 0.2;
        if (cut < N) {
          mill.visible = true;
          const z = Math.sin(((f * 1.12 * N) % 1) * Math.PI);
          mill.position.set(
            0,
            1.84 - 0.2 * z,
            0.45 - 0.9 * ((f * 1.12 * N) % 1),
          );
          disc.rotation.x = shown * 150;
          spray(0, 1.45, 0.25, shown);
        }
      }
    } else if (step === 4) {
      part.visible = true;
      part.geometry = shape(N);
      eye.set(1.6, 1.3, 6.8);
      probe.visible = op < 3;
      const tap = Math.abs(Math.sin(f * Math.PI * 3)),
        a = (Math.floor(f * 3) * TAU) / 3 + 0.5;
      if (op === 0)
        probe.position.set(
          Math.cos(a) * 0.27 * tap,
          Math.sin(a) * 0.27 * tap,
          0.3,
        );
      if (op === 1) probe.position.set(0, 1.58 + 0.45 * (1 - tap), 0);
      if (op === 2)
        probe.position.set(-0.9 + 1.8 * f, 0.5, 0.3 + 0.3 * (1 - tap));
      if (op === 3) {
        part.rotation.y = f * TAU;
        rings.visible = true;
        rings.children.forEach((r, i) => (r.visible = i < f * 9));
        rings.rotation.y = part.rotation.y;
      }
    } else {
      part.visible = crate.visible = true;
      part.geometry = shape(N);
      eye.set(3.6, 4.2, 8);
      look.set(0, -0.7, 0);
      const down = span(k, 0.25, 0.5);
      part.rotation.set((-Math.PI / 2) * down, op === 0 ? f * TAU : 0, 0);
      part.position.y = 0.3 * (1 - down) - 1.21 * down;
      lid.position.y = 2.8 - 3.7 * span(k, 0.5, 0.72);
      lid.visible = op >= 2;
      crate.position.x = 9 * span(k, 0.82, 1) ** 2;
      part.position.x = crate.position.x;
    }
    if (step !== 4) rings.rotation.y = 0;
    camera.position.copy(
      view.lengthSq()
        ? view.lerp(eye, still.matches ? 1 : 0.12)
        : view.copy(eye),
    );
    camera.position.z += Math.max(0, 1.1 - camera.aspect) * 7;
    camera.lookAt(look);
    renderer.render(scene, camera);
    if (shown !== target || view.distanceTo(eye) > 0.01)
      frame = requestAnimationFrame(render);
  };
  // Wait for the next frame: reacting inside the observer can resize the canvas again and raise a loop error
  let resizing = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(resizing);
    resizing = requestAnimationFrame(read);
  }).observe(canvas);
  read();
}
