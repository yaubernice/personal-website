// Boots the Three.js desk. A narrow window, or a machine with no WebGL,
// gets the flat CSS desk instead. That module is not imported here unless
// the 3D path fails, so the two loops never run together.

import { palette } from "./colors.js";

const canvas = document.querySelector("#gl");
const viewport = document.querySelector(".viewport");
const loader = document.querySelector("[data-loader]");
const narrow = window.matchMedia("(max-width: 760px)");

if (narrow.matches) {
  useFlatDesk();
} else {
  start().catch((err) => {
    console.error(err);
    useFlatDesk();
  });
}

async function start() {
  let renderer;
  const THREE = await import("three");
  const { createDesk } = await import("./desk.js");
  const { createLights } = await import("./lights.js");
  const { createPost } = await import("./post.js");
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  } catch (err) {
    useFlatDesk();
    return;
  }
  if (!renderer.getContext()) {
    useFlatDesk();
    return;
  }

  canvas.hidden = false;
  viewport.remove();

  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(ratio);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;

  const desk = await createDesk(THREE, renderer);
  createLights(THREE, desk.scene);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  desk.scene.traverse((obj) => {
    const list = obj.material ? [].concat(obj.material) : [];
    for (const material of list) {
      if (material.map && !material.map.userData.noAniso) material.map.anisotropy = maxAniso;
      if (material.emissiveMap) material.emissiveMap.anisotropy = maxAniso;
    }
  });

  const post = createPost(renderer, desk.scene, desk.camera, window.innerWidth, window.innerHeight);
  post.composer.setPixelRatio(ratio);

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const match = new URLSearchParams(location.search).has("match");
  const plate = document.querySelector(".reference");
  if (match && plate) plate.hidden = false;
  const aim = { x: 0, y: 0 };
  const eased = { x: 0, y: 0 };
  window.addEventListener("pointermove", (event) => {
    if (reduce || match || event.pointerType !== "mouse") return;
    aim.x = (event.clientX / window.innerWidth) * 2 - 1;
    aim.y = (event.clientY / window.innerHeight) * 2 - 1;
  });

  const { CSS2DRenderer, CSS2DObject } = await import("./vendor/addons/renderers/CSS2DRenderer.js");
  const labels = new CSS2DRenderer();
  labels.setSize(window.innerWidth, window.innerHeight);
  labels.domElement.style.position = "fixed";
  labels.domElement.style.inset = "0";
  labels.domElement.style.zIndex = "3";
  labels.domElement.style.pointerEvents = "none";
  document.body.append(labels.domElement);

  const dotGeo = new THREE.SphereGeometry(0.028, 10, 8);
  const dotMat = new THREE.MeshStandardMaterial({ color: palette.clay, roughness: 0.85, metalness: 0 });
  const picks = desk.picks.map((pick) => {
    const dot = new THREE.Mesh(dotGeo, dotMat);
    dot.position.set(pick.x, pick.y, pick.z);
    dot.castShadow = false;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "label";
    button.textContent = pick.text;
    const tag = new CSS2DObject(button);
    tag.position.set(pick.x, pick.y, pick.z);
    pick.object.add(dot, tag);
    return { object: pick.object, button, base: pick.object.position.y, y: pick.object.position.y, v: 0 };
  });

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hovered = null;
  window.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, desk.camera);
    const hit = raycaster.intersectObjects(picks.map((pick) => pick.object), true)[0];
    hovered = hit ? ownerOf(hit.object) : null;
    showLabels();
  });

  function ownerOf(object) {
    let node = object;
    while (node) {
      if (node.userData && node.userData.pick) return node;
      node = node.parent;
    }
    return null;
  }

  function showLabels() {
    const focused = document.activeElement;
    for (const pick of picks) {
      pick.button.classList.toggle("is-on", pick.object === hovered || pick.button === focused);
    }
  }
  document.addEventListener("focusin", showLabels);
  document.addEventListener("focusout", () => setTimeout(showLabels, 0));

  let last = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    requestAnimationFrame(frame);
    if (document.querySelector("[data-overlay]:not([hidden])")) return;
    const blend = 1 - Math.exp(-dt / 0.18);
    eased.x += (aim.x - eased.x) * blend;
    eased.y += (aim.y - eased.y) * blend;
    desk.camera.position.set(
      desk.rest.x + eased.x * 0.32,
      desk.rest.y - eased.y * 0.16,
      desk.rest.z,
    );
    desk.camera.lookAt(desk.rest.lookX, desk.rest.lookY, desk.rest.lookZ);
    desk.update((now / 1000), reduce);
    lift(dt);
    post.composer.render();
    labels.render(desk.scene, desk.camera);
  }

  // Spring: acceleration toward the resting height, then damping, so a hover settles with a little overshoot.
  function lift(dt) {
    const focused = document.activeElement;
    for (const pick of picks) {
      const hot = pick.object === hovered || pick.button === focused;
      const target = pick.base + (hot ? 0.07 : 0);
      if (reduce) {
        pick.y = target;
        pick.v = 0;
      } else {
        pick.v += (target - pick.y) * 170 * dt;
        pick.v *= Math.exp(-14 * dt);
        pick.y += pick.v * dt;
      }
      pick.object.position.y = pick.y;
    }
  }

  window.addEventListener("resize", () => {
    const next = Math.min(window.devicePixelRatio || 1, 2);
    desk.camera.aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    desk.camera.updateProjectionMatrix();
    renderer.setPixelRatio(next);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    post.composer.setPixelRatio(next);
    post.composer.setSize(window.innerWidth, window.innerHeight);
    labels.setSize(window.innerWidth, window.innerHeight);
  });

  desk.camera.aspect = window.innerWidth / Math.max(window.innerHeight, 1);
  desk.camera.updateProjectionMatrix();
  loader.remove();
  frame(performance.now());
}

function useFlatDesk() {
  canvas.remove();
  viewport.hidden = false;
  import("./scene.js");
}
