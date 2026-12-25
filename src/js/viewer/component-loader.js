import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { builders } from "./geometry.js";
export function loadPart(data) {
  const object = new THREE.Group();
  const placeholder = builders[data.id]();
  object.add(placeholder);
  if (data.url)
    new GLTFLoader().load(data.url, (gltf) => {
      object.remove(placeholder);
      gltf.scene.traverse((o) => {
        o.castShadow = o.receiveShadow = o.isMesh;
      });
      object.add(gltf.scene);
    });
  return object;
}
