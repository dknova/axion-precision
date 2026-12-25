const qa = document.querySelector(".qa");
if (qa && "IntersectionObserver" in window) {
  const svgs = qa.querySelectorAll("figure svg");
  svgs.forEach((s) =>
    s
      .querySelectorAll("path:not(.c):not(.k), circle:not(.o), rect")
      .forEach((e) => e.setAttribute("pathLength", "1")),
  );
  if (svgs[1])
    svgs[1].insertAdjacentHTML(
      "beforeend",
      '<line class="scan" x1="60" y1="50" x2="60" y2="104"/>',
    );
  qa.classList.add("anim");
  new IntersectionObserver(
    ([e], o) => {
      if (e.isIntersecting) {
        qa.classList.add("go");
        o.disconnect();
      }
    },
    { threshold: 0.2 },
  ).observe(qa);
}
