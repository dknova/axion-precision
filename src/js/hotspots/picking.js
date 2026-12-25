import * as THREE from "three";
export function createPicker(canvas, camera, root) {
  const ray = new THREE.Raycaster(),
    mouse = new THREE.Vector2();
  return (event) => {
    const r = canvas.getBoundingClientRect();
    mouse.set(
      ((event.clientX - r.left) / r.width) * 2 - 1,
      1 - ((event.clientY - r.top) / r.height) * 2,
    );
    ray.setFromCamera(mouse, camera);
    let o = ray.intersectObjects(root.children, true)[0]?.object;
    while (o && !o.userData.part) o = o.parent;
    return o?.userData.part ?? null;
  };
}
