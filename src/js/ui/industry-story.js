// Industries: the heading shows first, then scrolling brings up each photo in full
// and shrinks it back into its place in the honeycomb.
const ORDER = [1, 0, 3, 4, 5, 2]; // automotive, aerospace, heavy, medical, energy, automation
const LEAD = 0.4,
  STEP = 1.6,
  HOLD = 0.6; // scroll distances, in screen heights
// Text shown over each full photo, in the same order as the cards in index.html
const DETAILS = [
  [
    "Precision parts for flight, where every gram and every micron counts. We machine lightweight, high-strength components with controlled tolerances and careful inspection.",
    ["Structural brackets", "Engine-area housings", "Machined fittings"],
  ],
  [
    "Components that keep vehicles moving, built to repeat accurately from the first part to the last. From drivetrain to engine, we support prototypes and production batches.",
    ["Transmission shafts", "Gears and hubs", "Engine mounts"],
  ],
  [
    "Parts that keep automated lines accurate and running. We make custom mechanisms and replacement components that fit first time and stand up to continuous cycles.",
    ["Robot end-effectors", "Actuator parts", "Fixtures and guides"],
  ],
  [
    "Robust structural and mechanical components for demanding site conditions. Built for high loads, long service life and straightforward maintenance.",
    ["Large flanges", "Support frames", "Heavy-duty couplings"],
  ],
  [
    "Clean, finely finished components for equipment that has to perform reliably. Careful machining and inspection support consistent fit and smooth surfaces.",
    ["Instrument housings", "Positioning parts", "Stainless fittings"],
  ],
  [
    "Durable components for generation and distribution equipment, made to handle pressure, heat and long operating hours.",
    ["Turbine parts", "Valve bodies", "Pump shafts"],
  ],
];
// Panel colours [top, bottom, accent], same order as DETAILS
const COLOURS = [
  ["#1b5296", "#0a2344", "#8fcaff"], // aerospace: blue
  ["#0f6663", "#062b2c", "#6fe3cf"], // automotive: teal
  ["#4b2f8f", "#1d1140", "#c4a9ff"], // automation: violet
  ["#8a4a12", "#361b05", "#ffc170"], // heavy engineering: amber
  ["#8c2845", "#360c1a", "#ff9db4"], // medical: crimson
  ["#2b6b37", "#0c2b14", "#98e69c"], // energy: green
];
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => v * v * v * (v * (v * 6 - 15) + 10); // gentle start and stop
const GLIDE = 180; // milliseconds: higher is softer, lower follows the scroll more closely
const mix = (a, b, k) => a + (b - a) * k;

export function initIndustryStory() {
  const section = document.querySelector("#industries");
  if (!section || matchMedia("(prefers-reduced-motion: reduce)").matches)
    return;
  const large = matchMedia("(min-width: 861px) and (min-height: 560px)");
  const pin = document.createElement("div"),
    veil = document.createElement("div"),
    flyer = document.createElement("div");
  pin.className = "pin";
  veil.className = "veil";
  flyer.className = "flyer";
  veil.setAttribute("aria-hidden", "true");
  flyer.setAttribute("aria-hidden", "true");
  const caption = document.createElement("div");
  caption.className = "caption";
  pin.append(...section.childNodes, veil, flyer, caption);
  section.append(pin);

  const title = pin.querySelector("h2");
  const articles = [...pin.querySelectorAll("article")];
  const cards = ORDER.map((i) => {
    const el = articles[i],
      style = getComputedStyle(el);
    const image = style.backgroundImage.match(/url\("?(.*?)"?\)/)[1];
    const name = el.querySelector("h3").textContent,
      [text, parts] = DETAILS[i];
    const card = {
      el,
      colours: COLOURS[i],
      name,
      text,
      parts,
      image,
      position: style.backgroundPosition.split(",").pop().trim(),
      ratio: 16 / 9,
    };
    const probe = new Image();
    probe.onload = () => {
      card.ratio = probe.width / probe.height;
      request();
    };
    probe.src = image;
    return card;
  });

  let queued = false,
    shownAt = null,
    last = 0;
  const request = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(update);
    }
  };

  function update(now = performance.now()) {
    queued = false;
    const on = large.matches;
    section.classList.toggle("story", on);
    const header = document.querySelector("header").offsetHeight + 8;
    section.style.setProperty("--nav", header + "px");
    section.style.height = on
      ? `${(LEAD + STEP * cards.length + HOLD) * innerHeight + pin.offsetHeight}px`
      : "";
    let active = -1,
      t = 0;
    const target =
      (header - section.getBoundingClientRect().top) / innerHeight - LEAD;
    // The animation glides after the scroll, so wheel steps do not show as jumps
    const dt = Math.min(64, Math.max(0, now - last));
    last = now;
    const near =
      section.getBoundingClientRect().top < innerHeight &&
      section.getBoundingClientRect().bottom > 0;
    if (shownAt === null || !near || !on) shownAt = target;
    else shownAt += (target - shownAt) * (1 - Math.exp(-dt / GLIDE));
    if (Math.abs(target - shownAt) < 0.001) shownAt = target;
    else request();
    const scrolled = shownAt;
    cards.forEach((card, i) => {
      const local = scrolled / STEP - i;
      if (local > 0 && local < 1) {
        active = i;
        t = local;
      }
      // A card stays hidden until its photo lands on it
      card.el.style.opacity = on ? clamp((local - 0.88) / 0.12) : "";
      card.el.style.zIndex = local > 0 && local < 1 ? 4 : "";
    });
    if (!on || active < 0) {
      veil.style.opacity = 0;
      title.style.opacity = "";
      flyer.style.display = caption.style.display = "none";
      return;
    }

    const card = cards[active];
    const zoomIn = ease(clamp(t / 0.25)),
      zoomOut = ease(clamp((t - 0.68) / 0.24));
    veil.style.opacity = zoomIn * (1 - zoomOut);
    title.style.opacity = 1 - veil.style.opacity; // the heading steps back with the background

    const stage = pin.getBoundingClientRect(),
      slot = card.el.getBoundingClientRect();
    const total = Math.min(stage.width * 0.92, 1280),
      side = Math.max(300, total * 0.33);
    let width = total - side,
      height = width / card.ratio;
    if (height > stage.height * 0.86) {
      height = stage.height * 0.86;
      width = height * card.ratio;
    }
    const left = (stage.width - width - side) / 2; // the pair is centred together
    const tall = Math.min(stage.height * 0.92, Math.max(height, 400));
    if (caption.dataset.name !== card.name) {
      caption.dataset.name = card.name;
      ["--top", "--bottom", "--accent"].forEach((key, n) =>
        caption.style.setProperty(key, card.colours[n]),
      );
      caption.innerHTML = `<span>${String(active + 1).padStart(2, "0")} / ${String(cards.length).padStart(2, "0")}</span><h3>${card.name}</h3><p>${card.text}</p><ul>${card.parts.map((p) => `<li>${p}</li>`).join("")}</ul>`;
    }
    // The panel slides out from the photo and leaves before the photo shrinks
    const enter = ease(clamp((t - 0.16) / 0.16));
    Object.assign(caption.style, {
      display: "flex",
      opacity: enter * (1 - clamp((t - 0.63) / 0.06)),
      transform: `translateX(${(enter - 1) * 40}px)`,
      width: side + "px",
      height: tall + "px",
      left: left + width + "px",
      top: (stage.height - tall) / 2 + "px",
    });
    const scale = mix(0.35, 1, zoomIn);
    const w = mix(width * scale, slot.width, zoomOut),
      h = mix(height * scale, slot.height, zoomOut);
    const x = mix(
      left + width / 2,
      slot.left - stage.left + slot.width / 2,
      zoomOut,
    );
    const y = mix(
      stage.height / 2,
      slot.top - stage.top + slot.height / 2,
      zoomOut,
    );
    const cut = 25 * zoomOut; // corners fold in to make the hexagon
    Object.assign(flyer.style, {
      display: "block",
      opacity: clamp(t / 0.12),
      width: w + "px",
      height: h + "px",
      left: x - w / 2 + "px",
      top: y - h / 2 + "px",
      backgroundImage: `url("${card.image}")`,
      backgroundPosition: card.position,
      clipPath: `polygon(${cut}% 0,${100 - cut}% 0,100% 50%,${100 - cut}% 100%,${cut}% 100%,0 50%)`,
    });
  }

  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", request);
  update();
}
