// Live effects pinned to the working point of each capability photo.
// size: photo pixels, pos: CSS background position, at: working point (0-1)
const cards = [
  { size: [800, 800], pos: [0.5, 0.5], at: [0.463, 0.48], type: "mill" },
  { size: [800, 800], pos: [0.5, 0.5], at: [0.566, 0.542], type: "turn" },
  { size: [980, 551], pos: [0.36, 0.5], at: [0.386, 0.68], type: "cut" },
  { size: [1000, 336], pos: [0.66, 0.5], at: [0.49, 0.3], type: "light" },
  { size: [800, 800], pos: [0.5, 0.35], at: [0.29, 0.67], type: "light" },
  { size: [1024, 580], pos: [0.5, 0.5], at: [0.495, 0.66], type: "print" },
];

export function initCardMotion() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll("#capabilities article").forEach((card, i) => {
    const spec = cards[i];
    if (!spec) return;
    const canvas = document.createElement("canvas"),
      g = canvas.getContext("2d"),
      bits = [];
    canvas.className = "fx";
    canvas.setAttribute("aria-hidden", "true");
    card.appendChild(canvas);
    let visible = false;
    const frame = (now) => {
      if (!visible) return;
      requestAnimationFrame(frame);
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      // Same maths as background-size: cover, so effects stay on the tool
      const k = Math.max(w / spec.size[0], h / spec.size[1]),
        iw = spec.size[0] * k,
        ih = spec.size[1] * k;
      const ox = (w - iw) * spec.pos[0],
        oy = (h - ih) * spec.pos[1];
      const x = ox + iw * spec.at[0],
        y = oy + ih * spec.at[1],
        t = now / 1000;
      g.clearRect(0, 0, w, h);
      const unit = w / 700; // effects scale with the card
      const rand = (lo, hi) => lo + Math.random() * (hi - lo);
      const glow = (gx, gy, r, color, a) => {
        const f = g.createRadialGradient(gx, gy, 0, gx, gy, r);
        f.addColorStop(0, `rgba(${color},${a})`);
        f.addColorStop(1, `rgba(${color},0)`);
        g.fillStyle = f;
        g.fillRect(gx - r, gy - r, r * 2, r * 2);
      };
      // angle in radians: 0 is right, negative is up
      const emit = (kind, count, from, to, lo, hi) => {
        for (let n = 0; n < count; n++) {
          const a = rand(from, to),
            v = rand(lo, hi) * unit;
          bits.push({
            kind,
            x,
            y,
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v,
            life: 1,
            age: rand(0.012, 0.035),
            turn: rand(0, 6),
            size: rand(1.5, 4.5) * unit,
            floor: y + rand(4, 60) * unit,
          });
        }
      };
      if (spec.type === "mill") {
        if (Math.random() < 0.5) emit("chip", 1, -3, -0.1, 1.5, 5);
        emit("drop", 3, -2.9, -0.2, 1, 4);
      } else if (spec.type === "turn") {
        emit("chip", 2, -0.2, 1.9, 1, 5);
        if (Math.random() < 0.4) emit("spark", 1, -0.5, 1.2, 4, 9);
      } else if (spec.type === "cut") {
        emit("spark", 7, -3.14, 0.1, 3, 13);
        if (Math.random() < 0.12) emit("smoke", 1, -1.9, -1.2, 0.4, 0.9);
        glow(x, y, rand(34, 52) * unit, "255,150,50", rand(0.35, 0.6));
        glow(x, y, rand(8, 14) * unit, "255,250,235", 0.95);
      } else if (spec.type === "light") {
        // Soft workshop light drifting across the metal
        glow(
          (((t * 0.09) % 1.6) - 0.3) * w,
          h * 0.35,
          w * 0.32,
          "255,248,235",
          0.09,
        );
      } else {
        const px = x + Math.sin(t * 1.7) * iw * 0.035;
        glow(px, y, 9 * unit, "255,170,90", 0.7);
        if (Math.random() < 0.04) emit("smoke", 1, -1.7, -1.4, 0.2, 0.4);
      }
      for (let n = bits.length - 1; n >= 0; n--) {
        const p = bits[n],
          px = p.x,
          py = p.y;
        p.life -= p.kind === "smoke" ? 0.008 : p.age;
        if (p.life <= 0) {
          bits.splice(n, 1);
          continue;
        }
        p.x += p.vx;
        p.y += p.vy;
        p.turn += 0.3;
        if (p.kind === "smoke") {
          g.globalCompositeOperation = "source-over";
          glow(
            p.x,
            p.y,
            (14 + (1 - p.life) * 50) * unit,
            "190,195,200",
            0.12 * p.life,
          );
          continue;
        }
        p.vy += 0.28 * unit;
        if (p.kind === "spark") {
          if (p.y > p.floor && p.vy > 0) {
            p.vy *= -0.4;
            p.vx *= 0.7;
          } // bounce off the plate
          // Hot metal cools from white through orange to red
          const colour =
            p.life > 0.75
              ? "255,245,215"
              : p.life > 0.4
                ? "255,165,50"
                : "210,70,20";
          g.globalCompositeOperation = "lighter";
          g.strokeStyle = `rgba(${colour},${Math.min(1, p.life * 1.6)})`;
          g.lineWidth = p.size * 0.4;
          g.beginPath();
          g.moveTo(px - p.vx, py - p.vy);
          g.lineTo(p.x, p.y);
          g.stroke();
        } else if (p.kind === "chip") {
          g.globalCompositeOperation = "source-over";
          const shine = 150 + Math.abs(Math.sin(p.turn)) * 105;
          g.strokeStyle = `rgba(${shine},${shine},${shine + 8},${p.life})`;
          g.lineWidth = p.size * 0.5;
          g.beginPath();
          g.arc(p.x, p.y, p.size, p.turn, p.turn + 2.2);
          g.stroke();
        } else {
          g.globalCompositeOperation = "source-over";
          g.fillStyle = `rgba(225,240,250,${p.life * 0.55})`;
          g.beginPath();
          g.arc(p.x, p.y, p.size * 0.35, 0, 7);
          g.fill();
        }
      }
      g.globalCompositeOperation = "source-over";
    };
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting === visible) return;
      visible = e.isIntersecting;
      if (visible) requestAnimationFrame(frame);
    }).observe(card);
  });
}
