// The desk. One animation frame moves every layer.
// Depths live in data/hotspots.json. Placeholder shapes live in index.html
// until a transparent WebP replaces each layer.

import { createCamera } from "./camera.js";
import { clientToScene, createEditor } from "./hotspots.js";

const SCENE_W = 1920;
const SCENE_H = 1080;

const viewport = document.querySelector(".viewport");
const rig = document.querySelector("[data-rig]");
const stage = document.querySelector(".stage");
const loader = document.querySelector("[data-loader]");
const layers = [...stage.querySelectorAll(".layer")];

const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const editing = new URLSearchParams(window.location.search).has("edit");

const camera = createCamera({ range: 36, tau: 0.16 });
let depthOf = new Map();
let scale = 1;
let panX = 0;
let last = 0;
let drag = null;

function portrait() {
  return window.innerWidth < 820 && window.innerHeight > window.innerWidth;
}

function parallaxAllowed() {
  return finePointer.matches && !reduceMotion.matches && !editing;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function layout() {
  const contain = Math.min(window.innerWidth / SCENE_W, window.innerHeight / SCENE_H);
  const cover = Math.max(window.innerWidth / SCENE_W, window.innerHeight / SCENE_H);
  scale = portrait() ? cover : contain;
  placeStage();
}

function placeStage() {
  const scaledW = SCENE_W * scale;
  const scaledH = SCENE_H * scale;
  const overflow = Math.max(0, scaledW - window.innerWidth);
  panX = clamp(panX, -overflow / 2, overflow / 2);
  const x = (window.innerWidth - scaledW) / 2 + panX;
  const y = (window.innerHeight - scaledH) / 2;
  stage.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
}

function applyLayers() {
  // The rig is the camera. Layers sit at different Z, so a tilt
  // moves the sketchbook more than the wall. The desk plane is Z 0.
  const tilt = camera.look();
  rig.style.transform = `rotateX(${tilt.rotateX.toFixed(2)}deg) rotateY(${tilt.rotateY.toFixed(2)}deg)`;
  for (const layer of layers) {
    const depth = depthOf.get(layer.dataset.layer) ?? 0;
    const shift = camera.shift(depth);
    const z = (depth - 0.46) * 120;
    layer.style.transform = `translate3d(${shift.x.toFixed(2)}px, ${shift.y.toFixed(2)}px, ${z.toFixed(1)}px)`;
  }
}

function tick(now) {
  const dt = last ? (now - last) / 1000 : 0;
  last = now;
  const allow = parallaxAllowed();
  if (allow !== camera.isEnabled()) camera.setEnabled(allow);
  camera.step(dt);
  applyLayers();
  requestAnimationFrame(tick);
}

window.addEventListener("pointermove", (event) => {
  if (!parallaxAllowed() || event.pointerType !== "mouse") return;
  camera.setPointer(
    (event.clientX / window.innerWidth) * 2 - 1,
    (event.clientY / window.innerHeight) * 2 - 1,
  );
});

document.documentElement.addEventListener("pointerleave", () => {
  camera.setPointer(0, 0);
});

viewport.addEventListener("pointerdown", (event) => {
  if (editing || event.button !== 0) return;
  if (SCENE_W * scale <= window.innerWidth + 1) return;
  drag = { id: event.pointerId, x: event.clientX, pan: panX };
  viewport.setPointerCapture(event.pointerId);
});

viewport.addEventListener("pointermove", (event) => {
  if (!drag || event.pointerId !== drag.id) return;
  panX = drag.pan + (event.clientX - drag.x);
  placeStage();
});

function endDrag(event) {
  if (drag && event.pointerId === drag.id) drag = null;
}

viewport.addEventListener("pointerup", endDrag);
viewport.addEventListener("pointercancel", endDrag);
window.addEventListener("resize", layout);

const response = await fetch("data/hotspots.json");
if (!response.ok) {
  loader.textContent = "Could not load the desk data. Open this page from a local server.";
} else {
  const data = await response.json();
  depthOf = new Map(data.layers.map((layer) => [layer.id, layer.depth]));
  if (editing) mountEditor(data);
  layout();
  loader.remove();
  requestAnimationFrame(tick);
}

function mountEditor(data) {
  document.body.classList.add("editing");
  const panel = document.querySelector("[data-edit]");
  panel.hidden = false;
  const editor = createEditor(panel, document.querySelector("[data-draw]"), data.hotspots);

  stage.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    const point = clientToScene(
      event.clientX,
      event.clientY,
      stage.getBoundingClientRect(),
      SCENE_W,
      SCENE_H,
    );
    editor.addPoint(point);
  });

  window.addEventListener("keydown", (event) => {
    const tag = event.target.tagName;
    if (event.key === "Backspace" && tag !== "TEXTAREA" && tag !== "INPUT") {
      event.preventDefault();
      editor.undoPoint();
    }
  });

  const trace = document.querySelector("[data-trace]");
  panel.querySelector("[data-trace-toggle]").addEventListener("change", (event) => {
    if (event.target.checked && !trace.getAttribute("src")) {
      trace.src = "assets/reference.jpg";
    }
    trace.hidden = !event.target.checked;
  });
}
