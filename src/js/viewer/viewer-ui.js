const hint =
  "Scroll to take it apart. Drag to rotate. Click a part to zoom in. Double-click to reset.";
export function bindViewerUI(viewer) {
  const info = document.querySelector("#info");
  viewer.on("select", (p) => {
    info.textContent = p ? `${p.name}: ${p.spec}` : hint;
  });
  document.querySelectorAll("[data-part]").forEach(
    (b) =>
      (b.onclick = () => {
        viewer.explode(1);
        viewer.choose(viewer.parts.find((p) => p.id === b.dataset.part));
        document.querySelector("#viewer").scrollIntoView({ block: "center" });
      }),
  );
}
