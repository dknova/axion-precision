import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
const box = document.querySelector(".floor");
if (box)
  try {
    const section = box.closest("section"),
      pin = box.closest(".infra");
    const items = [...box.querySelectorAll("li")],
      svg = box.querySelector("svg");
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.85;
    const el = renderer.domElement;
    el.className = "floor-gl";
    el.setAttribute("aria-hidden", "true");
    svg.replaceWith(el);
    section.classList.add("pinned");
    const scene = new THREE.Scene();
    renderer.setClearColor(0x000000, 0);
    scene.fog = new THREE.Fog(0xe8f1fb, 34, 70);
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(
      new RoomEnvironment(),
      0.04,
    ).texture;
    const cam = new THREE.PerspectiveCamera(32, 16 / 10, 0.1, 80);
    scene.add(new THREE.HemisphereLight(0xe8f0ff, 0x14181d, 0.22));
    const sun = new THREE.DirectionalLight(0xfff1e0, 1.1);
    sun.position.set(6, 12, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.radius = 4;
    const fill = new THREE.DirectionalLight(0xbfd6ff, 0.45);
    fill.position.set(-9, 6, 3);
    scene.add(fill);
    Object.assign(sun.shadow.camera, {
      left: -10,
      right: 10,
      top: 10,
      bottom: -10,
    });
    scene.add(sun);
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g2 = c.getContext("2d");
    g2.fillStyle = "#8b8e90";
    g2.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) {
      g2.fillStyle = `rgba(${i % 2 ? "255,255,255" : "0,0,0"},${Math.random() * 0.08})`;
      g2.fillRect(
        Math.random() * 512,
        Math.random() * 512,
        1 + Math.random() * 3,
        1 + Math.random() * 3,
      );
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 3);
    tex.encoding = THREE.sRGBEncoding;
    const mat = (color, metalness = 0.1, roughness = 0.6, extra) => {
      const m = new THREE.MeshStandardMaterial({
        color,
        metalness,
        roughness,
        envMapIntensity: 0.35,
        ...extra,
      });
      m.color.convertSRGBToLinear();
      m.emissive.convertSRGBToLinear();
      return m;
    };
    const surface = (base, draw) => {
      const k = document.createElement("canvas");
      k.width = k.height = 256;
      const g = k.getContext("2d");
      g.fillStyle = base;
      g.fillRect(0, 0, 256, 256);
      draw(g);
      const t = new THREE.CanvasTexture(k);
      t.encoding = THREE.sRGBEncoding;
      t.anisotropy = 8;
      return t;
    };
    const speckle = (g, n, a) => {
      for (let i = 0; i < n; i++) {
        g.fillStyle = `rgba(${i % 2 ? "255,255,255" : "0,0,0"},${Math.random() * a})`;
        g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
      }
    };
    const grain = surface("#a97f52", (g) => {
      for (let i = 0; i < 90; i++) {
        g.fillStyle = `rgba(70,40,15,${Math.random() * 0.25})`;
        g.fillRect(0, Math.random() * 256, 256, 1 + Math.random() * 2);
      }
    });
    const carton = surface("#b08a5e", (g) => {
      speckle(g, 3000, 0.12);
      g.fillStyle = "rgba(225,200,150,.8)";
      g.fillRect(108, 0, 40, 256);
      g.fillStyle = "#eee9dd";
      g.fillRect(24, 160, 66, 46);
      g.fillStyle = "#222";
      for (let x = 30; x < 84; x += 5) g.fillRect(x, 168, 2 + (x % 3), 24);
    });
    const stone = surface("#3a3e43", (g) => speckle(g, 5000, 0.22));
    const paint = mat(0xd5d9de, 0.45, 0.28, { envMapIntensity: 0.7 }),
      charcoal = mat(0x23272d, 0.4, 0.5),
      steel = mat(0xc9ced4, 1, 0.22, { envMapIntensity: 1 }),
      blue = mat(0x1668b3, 0.3, 0.35),
      orange = mat(0xe0701c, 0.3, 0.45),
      granite = mat(0xffffff, 0.15, 0.18, { map: stone }),
      wood = mat(0xffffff, 0, 0.6, { map: grain }),
      card = mat(0xffffff, 0, 0.85, { map: carton }),
      yellow = mat(0xf2b81c, 0, 0.6);
    const glass = mat(0x9cc8e8, 0.6, 0.03, {
        transparent: true,
        opacity: 0.22,
        envMapIntensity: 1.4,
      }),
      screen = mat(0x0d2238, 0, 0.2, {
        emissive: 0x2a8fd8,
        emissiveIntensity: 0.8,
      }),
      green = mat(0x39d98a, 0, 0.4, { emissive: 0x1fae66 });
    const add = (p, geo, m, x, y, z) => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(x, y, z);
      o.castShadow = m !== glass;
      o.receiveShadow = true;
      p.add(o);
      return o;
    };
    const cube = (p, m, w, h, d, x, y, z) =>
      add(
        p,
        Math.min(w, h, d) > 0.045
          ? new RoundedBoxGeometry(
              w,
              h,
              d,
              2,
              Math.min(0.03, Math.min(w, h, d) / 4),
            )
          : new THREE.BoxGeometry(w, h, d),
        m,
        x,
        y + h / 2,
        z,
      );
    const cyl = (p, m, r, h, x, y, z) =>
      add(p, new THREE.CylinderGeometry(r, r, h, 32), m, x, y + h / 2, z);
    cube(
      scene,
      mat(0x8a9099, 0.15, 0.42, { map: tex }),
      13.6,
      0.2,
      9.6,
      0,
      -0.22,
      0,
    );
    cube(scene, mat(0x4a525c), 13.6, 1.6, 0.15, 0, 0, -4.8);
    cube(scene, mat(0x404751), 0.15, 1.6, 9.6, -6.8, 0, 0);
    const moving = [];
    const centres = [
      [-3.2, -2.3],
      [3.2, -2.3],
      [-3.2, 2.3],
      [3.2, 2.3],
    ];
    const [mc, eng, lab, sto] = centres.map(([x, z]) => {
      [-2, 2].forEach((d) =>
        cube(scene, yellow, 5.8, 0.012, 0.07, x, -0.02, z + d),
      );
      [-2.9, 2.9].forEach((d) =>
        cube(scene, yellow, 0.07, 0.012, 4, x + d, -0.02, z),
      );
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.visible = false;
      scene.add(g);
      return g;
    });
    [-1.35, 1.35].forEach((x, i) => {
      cube(mc, charcoal, 2.3, 0.2, 1.7, x, 0, -0.2);
      cube(mc, paint, 2.3, 0.55, 1.6, x, 0.2, -0.25);
      cube(mc, paint, 2.3, 1, 0.7, x, 0.75, -0.7);
      cube(mc, paint, 0.25, 1, 0.9, x - 1.02, 0.75, 0.1);
      cube(mc, paint, 0.55, 1, 0.9, x + 0.87, 0.75, 0.1);
      cube(mc, blue, 2.34, 0.22, 1.64, x, 1.75, -0.25);
      cube(mc, glass, 1.5, 0.95, 0.04, x - 0.15, 0.77, 0.54);
      cube(mc, steel, 0.05, 0.7, 0.06, x + 0.45, 0.9, 0.59);
      cube(mc, charcoal, 0.42, 0.7, 0.08, x + 0.87, 0.85, 0.58);
      cube(mc, screen, 0.34, 0.25, 0.02, x + 0.87, 1.22, 0.63);
      cyl(mc, steel, 0.04, 0.25, x + 0.9, 1.97, -0.7);
      cyl(mc, green, 0.07, 0.15, x + 0.9, 2.22, -0.7);
      cube(mc, charcoal, 1.5, 0.95, 0.05, x - 0.15, 0.77, -0.33);
      [0.74, 1.69].forEach((y) =>
        cube(mc, charcoal, 1.62, 0.08, 0.1, x - 0.15, y, 0.55),
      );
      [-0.94, -0.16, 0.64].forEach((d) =>
        cube(mc, charcoal, 0.07, 0.98, 0.1, x + d, 0.75, 0.56),
      );
      for (let n = 0; n < 6; n++)
        cube(mc, charcoal, 0.55, 0.022, 0.02, x - 0.55, 0.32 + n * 0.06, 0.56);
      for (let r = 0; r < 3; r++)
        for (let k = 0; k < 4; k++)
          cube(
            mc,
            steel,
            0.045,
            0.045,
            0.025,
            x + 0.76 + k * 0.072,
            0.9 + r * 0.075,
            0.62,
          );
      const stop = cyl(
        mc,
        mat(0xd42a1e, 0.1, 0.35),
        0.05,
        0.05,
        x + 0.99,
        1.12,
        0.63,
      );
      stop.rotation.x = Math.PI / 2;
      cube(mc, yellow, 0.2, 0.13, 0.012, x + 0.3, 0.42, 0.56);
      cube(mc, charcoal, 0.55, 0.34, 0.55, x + 0.72, 0.02, 0.72);
      cube(mc, steel, 0.45, 0.03, 0.45, x + 0.72, 0.36, 0.72);
      for (let n = 0; n < 3; n++) {
        const jaw = cube(mc, charcoal, 0.08, 0.07, 0.07, x - 0.54, 0.0, 0.05);
        jaw.position.set(
          x - 0.54,
          0.85 + 0.25 + Math.cos(n * 2.09) * 0.15,
          0.05 + Math.sin(n * 2.09) * 0.15,
        );
      }
      const chuck = cyl(mc, steel, 0.25, 0.28, x - 0.7, 0.85, 0.05);
      chuck.rotation.z = Math.PI / 2;
      const bar = cyl(mc, steel, 0.09, 0.7, x - 0.25, 0.95, 0.05);
      bar.rotation.z = Math.PI / 2;
      const tool = new THREE.Group();
      mc.add(tool);
      cube(tool, charcoal, 0.25, 0.35, 0.25, 0, 1.3, 0.05);
      cyl(tool, orange, 0.035, 0.2, 0, 1.12, 0.05);
      moving.push((t) => {
        chuck.rotation.x = bar.rotation.x = t * 9;
        tool.position.x = x - 0.15 + Math.sin(t * 1.5 + i * 2) * 0.3;
      });
    });
    [-1.4, 1.4].forEach((x) => {
      cube(eng, wood, 2.2, 0.09, 1, x, 0.78, -1);
      [-1, 1].forEach((s) =>
        [-0.4, 0.4].forEach((z) =>
          cube(eng, charcoal, 0.07, 0.78, 0.07, x + s, 0, -1 + z),
        ),
      );
      cube(eng, charcoal, 0.2, 0.03, 0.2, x, 0.87, -1.2);
      cube(eng, charcoal, 0.05, 0.25, 0.05, x, 0.9, -1.2);
      cube(eng, charcoal, 0.9, 0.55, 0.05, x, 1.1, -1.2);
      cube(eng, screen, 0.82, 0.47, 0.01, x, 1.14, -1.17);
      cube(eng, charcoal, 0.6, 0.03, 0.22, x, 0.87, -0.75);
      cube(eng, blue, 0.55, 0.1, 0.55, x, 0.5, -0.1);
      cube(eng, blue, 0.55, 0.6, 0.08, x, 0.6, 0.2);
      cyl(eng, steel, 0.05, 0.5, x, 0, -0.1);
      cyl(eng, charcoal, 0.3, 0.05, x, 0, -0.1);
    });
    cube(eng, charcoal, 1.4, 0.7, 1.1, 0, 0, 1);
    cube(eng, steel, 1.1, 0.05, 0.9, 0, 0.7, 1);
    [-0.6, 0.6].forEach((x) =>
      [0.55, 1.45].forEach((z) =>
        cube(eng, charcoal, 0.07, 1, 0.07, x, 0.7, z),
      ),
    );
    cube(eng, charcoal, 1.27, 0.08, 0.97, 0, 1.7, 1);
    cube(eng, steel, 1.2, 0.05, 0.05, 0, 1.4, 1);
    cube(eng, orange, 0.3, 0.22, 0.3, 0, 0.75, 1);
    const head = cube(eng, blue, 0.22, 0.25, 0.2, 0, 1.25, 1);
    moving.push((t) => {
      head.position.x = Math.sin(t * 2.4) * 0.35;
    });
    [-0.75, 0.75].forEach((x) =>
      [-0.6, 0.6].forEach((z) =>
        cube(lab, charcoal, 0.2, 0.55, 0.2, x - 0.8, 0, z),
      ),
    );
    cube(lab, granite, 2.2, 0.3, 1.8, -0.8, 0.55, 0);
    cyl(lab, steel, 0.38, 0.22, -0.8, 0.85, 0);
    cyl(lab, steel, 0.16, 0.2, -0.8, 1.07, 0);
    const bridge = new THREE.Group();
    lab.add(bridge);
    [-0.98, 0.98].forEach((z) =>
      cube(bridge, paint, 0.22, 1.15, 0.14, -0.8, 0.85, z),
    );
    cube(bridge, paint, 0.28, 0.25, 2.2, -0.8, 2, 0);
    cube(bridge, blue, 0.34, 0.5, 0.34, -0.8, 1.85, 0);
    cyl(bridge, steel, 0.025, 0.5, -0.8, 1.38, 0);
    add(bridge, new THREE.SphereGeometry(0.06, 16, 16), orange, -0.8, 1.36, 0);
    moving.push((t) => {
      bridge.position.x = Math.sin(t * 0.8) * 0.6;
    });
    cube(lab, paint, 1.2, 0.75, 2.4, 1.8, 0, 0);
    cube(lab, charcoal, 1.26, 0.06, 2.46, 1.8, 0.75, 0);
    cube(lab, charcoal, 0.08, 0.55, 0.8, 1.9, 0.95, -0.5);
    cube(lab, screen, 0.01, 0.47, 0.72, 1.85, 0.99, -0.5);
    cyl(lab, steel, 0.22, 0.3, 1.7, 0.81, 0.6);
    [-0.95, 0.85].forEach((z) => {
      [-2.4, -0.8, 0.8, 2.4].forEach((x) =>
        [-0.33, 0.33].forEach((d) =>
          cube(sto, blue, 0.09, 2.1, 0.09, x, 0, z + d),
        ),
      );
      [0.12, 0.85, 1.6].forEach((y, row) => {
        [-0.33, 0.33].forEach((d) =>
          cube(sto, orange, 4.9, 0.1, 0.06, 0, y, z + d),
        );
        [-1.6, 0, 1.6].forEach((x, k) => {
          cube(sto, wood, 1.3, 0.07, 0.7, x, y + 0.1, z);
          if ((row + k) % 3 === 0)
            for (let n = 0; n < 4; n++) {
              const b = cyl(
                sto,
                steel,
                0.08,
                1.2,
                x,
                y + 0.17,
                z - 0.24 + n * 0.16,
              );
              b.rotation.z = Math.PI / 2;
              b.position.y = y + 0.25;
            }
          else
            [-0.3, 0.32].forEach((d, n) =>
              cube(
                sto,
                card,
                0.55,
                0.4 + ((k + n) % 2) * 0.12,
                0.55,
                x + d,
                y + 0.17,
                z,
              ),
            );
        });
      });
    });
    for (let n = 0; n < 7; n++)
      [-0.98, 0.98].forEach((z) =>
        cube(lab, charcoal, 0.09, 0.035, 0.2, -1.66 + n * 0.29, 0.85, z * 1.02),
      );
    [-1.4, 1.4].forEach((x) => {
      cube(eng, charcoal, 0.09, 0.035, 0.13, x + 0.45, 0.87, -0.72);
      cyl(eng, paint, 0.06, 0.13, x - 0.7, 0.87, -0.85);
      cube(eng, paint, 0.32, 0.008, 0.42, x + 0.72, 0.87, -1);
    });
    [-0.95, 0.85].forEach((z) =>
      [-2.4, -0.8, 0.8, 2.4].forEach((x) => {
        cube(sto, charcoal, 0.17, 0.03, 0.8, x, 0, z);
        [0.45, 1.2].forEach((y, n) => {
          const brace = cube(sto, blue, 0.035, 0.9, 0.035, x, y - 0.2, z);
          brace.rotation.x = n ? -0.68 : 0.68;
        });
      }),
    );
    const zones = [mc, eng, lab, sto],
      clamp = (v) => Math.min(1, Math.max(0, v));
    const progress = () =>
      clamp(
        (parseFloat(getComputedStyle(pin).top) -
          section.getBoundingClientRect().top) /
          (section.offsetHeight - pin.offsetHeight),
      );
    items.forEach((li, i) =>
      li.addEventListener("click", () => {
        scrollBy({
          top:
            ((i + 0.6) / 4.6 - progress()) *
            (section.offsetHeight - pin.offsetHeight),
          behavior: "smooth",
        });
      }),
    );
    let seen = false,
      p = 0,
      dist = 1;
    new ResizeObserver(() => {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      cam.aspect = w / h;
      dist = Math.max(1, 1.6 / cam.aspect);
      cam.updateProjectionMatrix();
    }).observe(el);
    new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
    }).observe(el);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const look = new THREE.Vector3(),
      goal = new THREE.Vector3(),
      from = new THREE.Vector3(8, 11, 15);
    cam.position.copy(from);
    renderer.setAnimationLoop((ms) => {
      if (!seen) return;
      if (!still) moving.forEach((f) => f(ms / 1000));
      p += (progress() - p) * (still ? 1 : 0.1);
      const s = p * 4.6,
        all = s > 4,
        cur = Math.min(3, Math.floor(s));
      zones.forEach((z, i) => {
        const a = clamp((s - i - 0.05) / 0.45),
          e = 1 - Math.pow(1 - a, 3);
        z.visible = a > 0;
        z.position.y = (1 - e) * 2.2;
        z.scale.setScalar(0.6 + 0.4 * e);
        items[i].classList.toggle("on", !all && i === cur);
        items[i].classList.toggle("wait", s < i);
      });
      const [x, z] = all ? [0, 0] : centres[cur],
        near = (all ? 1.25 : 0.72) * dist;
      look.lerp(goal.set(x, 0.4, z), 0.06);
      cam.position.lerp(
        goal.set(x + from.x * near, from.y * near, z + from.z * near),
        0.06,
      );
      cam.lookAt(look);
      renderer.render(scene, cam);
    });
  } catch (e) {
    console.warn("3D floor unavailable, showing the flat plan", e);
  }
