import { GLTFLoader } from "./vendor/addons/loaders/GLTFLoader.js";
import { KTX2Loader } from "./vendor/addons/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "./vendor/addons/libs/meshopt_decoder.module.js";

// Real CC0 models (tevy.dev) for the pieces a thumbnail search could
// actually match. The rest stay the models already built for this desk.
const FILES = [
  ["desk", "assets/models/desk.glb", {}],
  ["window", "assets/models/window.glb", {}],
  ["plant", "assets/models/plant.glb", {}],
  ["lamp", "assets/models/lamp.glb", {}],
  ["laptop", "assets/library/laptop.glb", { width: 1.62 }],
  ["keypad", "assets/models/keypad.glb", {}],
  ["cork", "assets/models/cork.glb", {}],
  ["clipboard", "assets/models/clipboard.glb", {}],
  ["mug", "assets/models/mug.glb", {}],
  ["sketchbook", "assets/models/sketchbook.glb", {}],
  ["pencils", "assets/models/pencils.glb", {}],
  ["palette", "assets/models/palette.glb", {}],
];

const OPEN = new Set(["Glass", "Curtain", "Screen", "LeftPage", "RightPage", "Paper", "Cork", "Pans"]);

// Loads each GLB into the group that already owns that object's place,
// label, and hover. The stand-in meshes go away only after a file loads,
// so a missing model leaves the procedural version in the scene.
function findNamed(root, name) {
  return root.getObjectByName(name) || root.getObjectByName(name.toLowerCase());
}

// The downloaded files are in metres and face their own direction.
// Scale and turn each one so it occupies the footprint the group already has.
function place(THREE, root, { yaw = 0, width, height }) {
  root.rotation.y = yaw;
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const span = width ? size.x : size.y;
  const target = width || height;
  if (span > 0) root.scale.setScalar(target / span);
  root.updateMatrixWorld(true);
  const fitted = new THREE.Box3().setFromObject(root);
  const center = fitted.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.z -= center.z;
  root.position.y -= fitted.min.y;
}

export async function mountAssets(THREE, holders, renderer) {
  const loader = new GLTFLoader();
  const ktx2 = new KTX2Loader();
  ktx2.setTranscoderPath("./js/vendor/addons/libs/basis/");
  if (renderer) ktx2.detectSupport(renderer);
  loader.setKTX2Loader(ktx2);
  loader.setMeshoptDecoder(MeshoptDecoder);
  await Promise.all(FILES.map(async ([key, file, fit]) => {
    const group = holders[key];
    try {
      const gltf = await loader.loadAsync(file);
      const root = gltf.scene;
      if (fit.width || fit.height) place(THREE, root, fit);
      const cable = findNamed(root, "cable");
      if (cable) cable.visible = false;
      root.traverse((obj) => {
        if (!obj.isMesh) return;
        const quiet = obj.name === "Curtain" || obj.name === "Glass" || obj.name === "Screen" || obj.name === "screen";
        if (key === "window" && obj.name === "Curtain") obj.visible = false;
        obj.castShadow = !quiet;
        obj.receiveShadow = true;
        const list = [].concat(obj.material || []);
        const open = OPEN.has(obj.name) || obj.name.startsWith("Leaf") || obj.name.startsWith("Petal") || obj.name === "Shade" || obj.name.startsWith("leaves");
        for (const material of list) {
          if (open) material.side = THREE.DoubleSide;
          if (obj.name === "DeskTop" && material.map) material.map.userData.noAniso = true;
        }
      });
      if (group.userData.finish) group.userData.finish(root);
      const drop = [];
      group.traverse((obj) => {
        if (obj.isMesh && !obj.userData.keep) drop.push(obj);
      });
      for (const obj of drop) obj.removeFromParent();
      group.add(root);
      let bulb = findNamed(root, "Bulb");
      if (!bulb) {
        root.traverse((obj) => {
          if (!obj.isMesh) return;
          const mats = [].concat(obj.material || []);
          const glowing = mats.some((m) => {
            const named = (m.name || "").toLowerCase().includes("light");
            const bright = m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > 1;
            return named || bright;
          });
          if (glowing) bulb = obj;
        });
      }
      if (bulb && group.userData.light) {
        group.updateWorldMatrix(true, true);
        const pos = new THREE.Box3().setFromObject(bulb).getCenter(new THREE.Vector3());
        group.worldToLocal(pos);
        group.userData.light.position.copy(pos);
      }
    } catch (err) {
      console.error(file, err);
    }
  }));

}
