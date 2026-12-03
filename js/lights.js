import { palette } from "./colors.js";

// One soft fill from the room, and one warm sun from the window side.
// r187 removed PCFSoftShadowMap, so the softness is VSM: radius is the
// blur of the shadow, in texels.
export function createLights(THREE, scene) {
  const hemi = new THREE.HemisphereLight(palette.cream, palette.peach, 0.95);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(palette.butter, 2.05);
  sun.position.set(-5.4, 6.4, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -6;
  sun.shadow.camera.right = 6;
  sun.shadow.camera.top = 6;
  sun.shadow.camera.bottom = -4;
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 18;
  sun.shadow.bias = -0.00015;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 6;
  sun.shadow.blurSamples = 8;
  scene.add(sun);
  scene.add(sun.target);
  sun.target.position.set(0, 0.3, 0);

  return { hemi, sun };
}
