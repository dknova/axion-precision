// Words brighten one by one as their paragraph scrolls up the screen
export function initTextReveal() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const blocks = [...document.querySelectorAll("[data-reveal]")].map((el) => {
    const words = el.textContent
      .trim()
      .split(/\s+/)
      .map((text) => {
        const span = document.createElement("span");
        span.textContent = text;
        span.style.cssText = "opacity:.45;transition:opacity .25s";
        return span;
      });
    el.replaceChildren(...words.flatMap((span) => [span, " "]));
    return { el, words };
  });
  const update = () =>
    blocks.forEach(({ el, words }) => {
      const { top, height } = el.getBoundingClientRect();
      const progress = (innerHeight * 0.9 - top) / (height + innerHeight * 0.3);
      words.forEach(
        (word, i) =>
          (word.style.opacity = i < progress * words.length ? 1 : 0.45),
      );
    });
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
}
