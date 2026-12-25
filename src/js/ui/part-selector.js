// Precision components: one large part at a time, stepped by scroll or thumbnails
export function initPartSelector() {
  const section = document.querySelector("#components");
  const grid = section?.querySelector(".grid");
  if (!grid || matchMedia("(prefers-reduced-motion: reduce)").matches) return; // plain list stays
  const items = [...grid.querySelectorAll("article")];
  const pin = document.createElement("div");
  pin.className = "pin";
  pin.append(...section.children);
  const strip = document.createElement("nav");
  strip.className = "strip";
  strip.setAttribute("aria-label", "Choose a component");
  pin.append(strip);
  section.append(pin);
  section.classList.add("scrolly");
  section.style.setProperty("--parts", items.length);

  const measure = () => ({
    top: parseFloat(getComputedStyle(pin).top) || 0,
    range: section.offsetHeight - pin.offsetHeight,
  });
  const buttons = items.map((item, i) => {
    const b = document.createElement("button"),
      img = item.querySelector("img").cloneNode();
    img.alt = "";
    b.type = "button";
    b.append(img, item.querySelector("h3").textContent);
    b.addEventListener("click", () => {
      const { top, range } = measure();
      scrollTo({
        top:
          section.getBoundingClientRect().top +
          scrollY -
          top +
          (range * (i + 0.5)) / items.length,
        behavior: "instant",
      });
      show(i);
    });
    strip.append(b);
    return b;
  });
  let current = -1;
  const show = (i) => {
    if (i === current) return;
    current = i;
    items.forEach((a, n) => a.classList.toggle("on", n === i));
    buttons.forEach((b, n) => b.setAttribute("aria-current", n === i));
    grid.dispatchEvent(new CustomEvent("part:show", { detail: i }));
  };
  const update = () => {
    const { top, range } = measure();
    const done =
      (top - section.getBoundingClientRect().top) / Math.max(1, range);
    show(
      Math.max(0, Math.min(items.length - 1, Math.floor(done * items.length))),
    );
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
}
