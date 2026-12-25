// Entrance animations, one style per kind of content. Each element plays once.
// Uses the Web Animations API, so nothing stays hidden if this script fails.
const rise = [{ translate: "0 36px" }, { translate: "0 0" }];
const left = [{ translate: "-32px 0" }, { translate: "0 0" }];
const right = [{ translate: "32px 0" }, { translate: "0 0" }];
const zoom = [{ scale: ".9" }, { scale: "1" }];
const drop = [{ translate: "0 -18px" }, { translate: "0 0" }];

// [selector, movement]
const groups = [
  ["#top h1, #top > p, #specs li, #top .bar > *", rise],
  ["#about h2, #about .story > *", left],
  ["#about .grid article", zoom],
  ["#capabilities h2", rise],
  ["#capabilities article > *", rise],
  ["#components h2, #components .grid article", rise],
  ["#industries h2", drop],
  ["#industries .grid > *", zoom],
  ["#process .proc-head, #process .proc-rail > *", drop],
  ["#quality h2, #quality h2 + p, .qa-row > *", rise],
  [".qa-flow li", left],
  ["#infrastructure h2, .floor li", left],
  [".floor canvas", zoom],
  ["#contact .c-side", left],
  ["#contact form > *", right],
  [".f-cols > *, .f-legal", rise],
];

export function initSectionMotion() {
  if (
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !("IntersectionObserver" in window)
  )
    return;
  const plans = new Map();
  const observer = new IntersectionObserver(
    (entries) => {
      entries
        .filter((e) => e.isIntersecting)
        .forEach(({ target }, i) => {
          const timing = {
            duration: 700,
            delay: Math.min(i, 6) * 90,
            easing: "cubic-bezier(.2,.7,.2,1)",
            fill: "backwards",
          };
          // "add" keeps any position the element already has from its own styles
          target.animate(plans.get(target), { ...timing, composite: "add" });
          target.animate([{ opacity: 0, offset: 0 }], timing);
          observer.unobserve(target);
        });
    },
    { threshold: 0.08 },
  );
  groups.forEach(([selector, frames]) =>
    document.querySelectorAll(selector).forEach((el) => {
      plans.set(el, frames);
      observer.observe(el);
    }),
  );
}
