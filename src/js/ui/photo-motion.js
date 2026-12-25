// Moving conveyor (card 04) and live caliper readout (card 05)
export function initPhotoMotion() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cards = document.querySelectorAll("#capabilities article");
  const run = (card, pos, draw) => {
    if (!card) return;
    const url = getComputedStyle(card, "::after").backgroundImage.slice(5, -2);
    const img = new Image(),
      c = document.createElement("canvas"),
      g = c.getContext("2d");
    c.className = "fx";
    c.setAttribute("aria-hidden", "true");
    card.appendChild(c);
    let on = false;
    const frame = (now) => {
      if (!on) return;
      requestAnimationFrame(frame);
      if (!img.naturalWidth) return;
      const w = c.clientWidth,
        h = c.clientHeight;
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
      const k = Math.max(w / img.width, h / img.height);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, w, h);
      g.setTransform(
        k,
        0,
        0,
        k,
        (w - img.width * k) * pos[0],
        (h - img.height * k) * pos[1],
      );
      draw(g, img, now / 1000);
    };
    img.src = url;
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting === on) return;
      on = e.isIntersecting;
      if (on) requestAnimationFrame(frame);
    }).observe(card);
  };

  // Belt is redrawn row by row in perspective, so far parts move slower than near ones
  run(cards[3], [0.66, 0.5], (g, img, t) => {
    const vx = 488,
      vy = 22,
      top = 158,
      bottom = img.height;
    const period = 0.00042,
      shift = (t * 0.0005) % period;
    const edge = (y) => [vx - 0.47 * (y - vy), vx + 0.51 * (y - vy)];
    for (let y = top; y < bottom; y++) {
      const z = 1 / (y - vy);
      // Two copies half a period apart are cross-faded so the loop has no jump
      const mix = shift / period;
      [
        [shift, 1],
        [shift - period, mix],
      ].forEach(([d, alpha]) => {
        const sy = Math.max(top, Math.min(bottom - 1, vy + 1 / (z + d)));
        const [a, b] = edge(y),
          [sa, sb] = edge(sy);
        g.globalAlpha = alpha;
        g.drawImage(img, sa, sy, sb - sa, 1, a, y, b - a, 1.6);
      });
    }
    g.globalAlpha = 1;
  });

  // The reading climbs as the jaws close, holds, then repeats
  run(cards[4], [0.5, 0.35], (g, img, t) => {
    const p = Math.min(1, (t % 6) / 2.2),
      value = 25.4 * (1 - Math.pow(1 - p, 3));
    g.fillStyle = "#b4c0bc";
    g.fillRect(432, 281, 115, 47);
    g.fillStyle = "#141a18";
    g.textAlign = "right";
    g.textBaseline = "middle";
    g.font = '600 36px "IBM Plex Mono", monospace';
    g.fillText(value.toFixed(2), 530, 306, 95);
    g.font = "600 10px sans-serif";
    g.fillText("mm", 545, 318);
  });
}
