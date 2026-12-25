export function initNavigation() {
  const menu = document.querySelector("#menu"),
    nav = document.querySelector("nav");
  menu.onclick = () =>
    menu.setAttribute("aria-expanded", nav.classList.toggle("open"));
  nav.querySelectorAll("a").forEach(
    (a) =>
      (a.onclick = () => {
        nav.classList.remove("open");
        menu.setAttribute("aria-expanded", false);
      }),
  );
  // Highlight the link for the section on screen
  const links = [...nav.querySelectorAll("a:not(.cta)")];
  const update = () => {
    document.querySelector("header").classList.toggle("solid", scrollY > 20);
    document
      .querySelector("header")
      .style.setProperty(
        "--p",
        scrollY /
          Math.max(1, document.documentElement.scrollHeight - innerHeight),
      );
    let current = links[0],
      best = -Infinity;
    for (const a of links) {
      const top = document.querySelector(a.hash)?.getBoundingClientRect().top;
      if (top <= 140 && top > best) {
        best = top;
        current = a;
      }
    }
    links.forEach((a) =>
      a === current
        ? a.setAttribute("aria-current", "true")
        : a.removeAttribute("aria-current"),
    );
  };
  addEventListener("scroll", update, { passive: true });
  update();
}
