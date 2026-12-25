import * as THREE from "three";
const v = new THREE.Vector3();
export function createLabel(host, text, onClick) {
  const el = document.createElement("button");
  el.className = "tag";
  el.textContent = text;
  el.onclick = onClick;
  host.appendChild(el);
  return el;
}
export function placeLabel(el, x, y, camera, size) {
  v.set(x, y, 0).project(camera);
  el.style.left = ((v.x + 1) / 2) * size.w + "px";
  el.style.top = ((1 - v.y) / 2) * size.h + "px";
}
