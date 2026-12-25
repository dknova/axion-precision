// Explodes the assembly with scroll. On large screens the hero stays pinned meanwhile.
export function initScrollExplode(viewer) {
  const hero = document.querySelector("#top"),
    view = document.querySelector("#viewer");
  const stage = document.createElement("div");
  stage.id = "stage";
  hero.replaceWith(stage);
  stage.append(hero);
  const pinned = matchMedia("(min-width: 901px) and (min-height: 650px)");
  let last = 0;
  const update = () => {
    const header = document.querySelector("header").offsetHeight;
    stage.style.setProperty("--header", header + "px");
    const travel = stage.offsetHeight - hero.offsetHeight;
    const raw =
      pinned.matches && travel > 0
        ? (header - stage.getBoundingClientRect().top) / travel
        : (innerHeight * 0.6 - view.getBoundingClientRect().top) /
          (view.offsetHeight * 0.6);
    // Fully exploded a little before the hero is released
    const progress = Math.max(0, Math.min(1, raw * 1.4));
    if (progress === last) return;
    last = progress;
    viewer.explode(progress);
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  // Hold the pinned hero until the parts have finished moving apart
  addEventListener(
    "wheel",
    (e) => {
      if (
        !pinned.matches ||
        e.ctrlKey ||
        e.deltaY <= 0 ||
        viewer.getShown() > 0.97
      )
        return;
      const header = document.querySelector("header").offsetHeight;
      const end =
        stage.getBoundingClientRect().top +
        scrollY +
        stage.offsetHeight -
        hero.offsetHeight -
        header;
      const step = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      if (scrollY > end + 2 || scrollY + step < end) return;
      e.preventDefault();
      scrollTo({ top: end, behavior: "instant" });
      update();
    },
    { passive: false },
  );
  update();
}
