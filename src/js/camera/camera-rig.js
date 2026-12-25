import * as THREE from "three";
const path = new THREE.CatmullRomCurve3(
  [
    [-10, 5, 8],
    [-6, 1, 4],
    [0, 2.5, 7],
    [7, 1, 4],
    [4.8, 2.4, 7],
  ].map((p) => new THREE.Vector3(...p)),
);
export const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
export function createRig(camera) {
  const s = { az: 0.6, el: 0.3, dist: 7.5, targetX: 0, spin: false, fly: null };
  const v = new THREE.Vector3();
  // What the camera shows now; it eases toward the state above
  const c = { az: s.az, el: s.el, dist: s.dist, fit: 0, last: 0 };
  return {
    state: s,
    orbit(dx, dy) {
      s.az -= dx * 0.008;
      s.el = Math.max(-1.3, Math.min(1.3, s.el + dy * 0.006));
    },
    dolly(k) {
      s.fly = null;
      s.dist = Math.min(18, Math.max(5, s.dist * k));
    },
    fly(ms, onProgress) {
      if (still) onProgress?.(1);
      else s.fly = { start: performance.now(), ms, onProgress };
    },
    update(now, box, focus) {
      const dt = c.last ? Math.min(0.05, (now - c.last) / 1000) : 1 / 60;
      c.last = now;
      const ease = (rate) => (still ? 1 : 1 - Math.exp(-rate * dt));
      if (s.fly) {
        const t = Math.min(1, (now - s.fly.start) / s.fly.ms);
        v.copy(path.getPoint(t * t * (3 - 2 * t)));
        s.dist = v.length() * 0.85;
        s.az = Math.atan2(v.x, v.z);
        s.el = Math.asin(v.y / v.length());
        s.fly.onProgress?.(t);
        if (t === 1) s.fly = null;
      } else if (s.spin && !still) s.az += 0.12 * dt;
      const centre = focus
        ? focus.object.position.x
        : (box.min.x + box.max.x) / 2;
      s.targetX += (centre - s.targetX) * ease(4);
      const turn = s.az - c.az;
      c.az += Math.atan2(Math.sin(turn), Math.cos(turn)) * ease(9);
      c.el += (s.el - c.el) * ease(9);
      c.dist += (s.dist - c.dist) * ease(5);
      const dir = new THREE.Vector3(
        Math.sin(c.az) * Math.cos(c.el),
        Math.sin(c.el),
        Math.cos(c.az) * Math.cos(c.el),
      );
      const right = new THREE.Vector3(dir.z, 0, -dir.x).normalize(),
        up = new THREE.Vector3().crossVectors(dir, right);
      const tan = Math.tan((camera.fov * Math.PI) / 360);
      // Far enough back that every corner of the assembly is in frame at this angle
      let fit = 0;
      for (const x of [box.min.x, box.max.x])
        for (const y of [box.min.y, box.max.y])
          for (const z of [box.min.z, box.max.z]) {
            v.set(x - centre, y, z);
            fit = Math.max(
              fit,
              v.dot(dir) +
                Math.max(
                  Math.abs(v.dot(right)) / (tan * camera.aspect),
                  Math.abs(v.dot(up)) / tan,
                ),
            );
          }
      c.fit = c.fit ? c.fit + (fit - c.fit) * ease(5) : fit;
      camera.position.copy(dir).multiplyScalar(c.fit * 1.04 * (c.dist / 7.5));
      camera.position.x += s.targetX;
      camera.lookAt(s.targetX, 0, 0);
    },
  };
}
