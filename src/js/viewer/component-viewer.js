import * as THREE from "three";
import data from "../config/component-data.js";
import { createCore } from "../core/renderer.js";
import { createRig, still } from "../camera/camera-rig.js";
import { createPicker } from "../hotspots/picking.js";
import { createLabel, placeLabel } from "../hotspots/labels.js";
import { loadPart } from "./component-loader.js";

export function createViewer(host) {
  const core = createCore(host),
    rig = createRig(core.camera),
    canvas = core.renderer.domElement;
  const pickAt = createPicker(canvas, core.camera, core.root),
    bus = new EventTarget();
  let selected = null,
    hovered = null,
    focus = null,
    technical = false,
    explode = 0,
    goal = 0;
  const emit = (type, p) =>
    bus.dispatchEvent(
      new CustomEvent(type, {
        detail: p && { id: p.id, name: p.name, spec: p.spec },
      }),
    );
  const parts = data.map((d, i) => {
    const p = { ...d, object: loadPart(d), height: i % 2 ? -1.45 : 1.55 };
    p.object.userData.part = p;
    core.root.add(p.object);
    p.label = createLabel(host, p.name, () => choose(p));
    return p;
  });
  function paint() {
    for (const p of parts) {
      p.object.traverse((o) =>
        o.material?.emissive?.setHex(
          p === selected ? 0x6a4300 : p === hovered ? 0x2a2a2a : 0,
        ),
      );
      p.label.setAttribute("aria-pressed", p === selected);
    }
  }
  // Selecting a part also moves the camera in on it
  function choose(p) {
    focus = p;
    rig.state.spin = false;
    rig.state.fly = null;
    rig.state.dist = p ? 5 : 7.5;
    select(p);
  }
  function select(p) {
    selected = p;
    paint();
    emit("select", p);
  }

  let down = null,
    moved = 0;
  canvas.onpointerdown = (e) => {
    down = [e.clientX, e.clientY];
    moved = 0;
    rig.state.spin = false;
    rig.state.fly = null;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (down) {
      const dx = e.clientX - down[0],
        dy = e.clientY - down[1];
      moved += Math.abs(dx) + Math.abs(dy);
      rig.orbit(dx, dy);
      down = [e.clientX, e.clientY];
    } else {
      const p = pickAt(e);
      if (p !== hovered) {
        hovered = p;
        canvas.style.cursor = p ? "pointer" : "grab";
        paint();
        emit("hover", p);
      }
    }
  };
  canvas.onpointerup = (e) => {
    if (moved < 6) choose(pickAt(e));
    down = null;
  };
  canvas.ondblclick = () => {
    Object.assign(rig.state, { az: 0.6, el: 0.3, spin: false });
    choose(null);
  };
  canvas.onpointercancel = () => {
    down = null;
  };
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey) {
        e.preventDefault();
        rig.dolly(1 + e.deltaY * 0.01);
      }
    },
    { passive: false },
  );

  const box = new THREE.Box3(),
    corner = new THREE.Vector3();
  let then = 0;
  core.start((now) => {
    const step = then ? Math.min(0.05, (now - then) / 1000) : 1 / 60;
    then = now;
    explode += (goal - explode) * (still ? 1 : 1 - Math.exp(-5 * step));
    box.makeEmpty();
    for (const p of parts) {
      const x = (p.object.position.x = p.x + p.dx * explode),
        half = p.id === "shaft" ? 1.65 : 0.6;
      box.expandByPoint(corner.set(x - half, -1.25, -1.25));
      box.expandByPoint(corner.set(x + half, 1.25, 1.25));
    }
    // Leave room for the labels once they show
    if (explode > 0.6) {
      box.min.y = -1.65;
      box.max.y = 1.75;
    }
    rig.update(now, box, focus);
    for (const p of parts) {
      p.label.hidden = !(technical || explode > 0.6 || p === selected);
      placeLabel(
        p.label,
        p.object.position.x,
        p.height,
        core.camera,
        core.size,
      );
    }
  });

  return {
    parts,
    select,
    choose,
    on: (type, fn) => bus.addEventListener(type, (e) => fn(e.detail)),
    explode: (n) => {
      rig.state.fly = null;
      goal = n;
    },
    getExplode: () => goal,
    getShown: () => explode,
    dolly: rig.dolly,
    tour: () =>
      rig.fly(8000, (t) => {
        goal = t > 0.45 ? 1 : 0;
      }),
    mode(name) {
      Object.assign(rig.state, { fly: null, spin: false });
      technical = name === "technical";
      goal = name === "exploded" || technical ? 1 : 0;
      focus = name === "detail" ? selected || parts[2] : null;
      rig.state.dist = focus ? 5 : 7.5;
      if (focus) select(focus);
    },
    reset() {
      Object.assign(rig.state, {
        az: 0.6,
        el: 0.3,
        dist: 7.5,
        spin: false,
        fly: null,
      });
      goal = 0;
      technical = false;
      focus = null;
      select(null);
    },
    dispose() {
      core.dispose();
      parts.forEach((p) => p.label.remove());
    },
  };
}
