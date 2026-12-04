import { Application } from "https://unpkg.com/@splinetool/runtime@1.9.96/build/runtime.js";
import * as THREE from "three";
import {
  showProjectsStudio,
  showResumeStudio,
  hideStudioChrome,
  setProjectOpener,
} from "./portfolio.js";
import { showChillStudio, hideChillChrome } from "./chill.js";
import { showMusicStudio, hideMusicChrome } from "./music.js";
import { mountGuestbook } from "./guestbook.js";

const canvas = document.querySelector("#scene");
const loader = document.querySelector("[data-loader]");
const projects = document.querySelector("#projects");
const resume = document.querySelector("#resume");
const chill = document.querySelector("#chill");
const music = document.querySelector("#music");
const tools = document.querySelector("#tools");
const toolsOpen = () => !!tools.open;
const musicOpen = () => !!music?.open;
const code = document.querySelector("[data-code]");
const screenHot = document.querySelector("[data-screen-hot]");
const itemGlow = document.querySelector("[data-item-glow]");
const neonArcs = document.querySelector("[data-neon-arcs]");
const screenEdge = document.querySelector("[data-screen-edge]");
const screenBloom = document.querySelector("[data-screen-bloom]");
const baseEdge = document.querySelector("[data-base-edge]");
const baseBloom = document.querySelector("[data-base-bloom]");
const welcome = document.querySelector("[data-welcome]");
const skip = document.querySelector("[data-skip]");
const veil = document.querySelector("[data-veil]");

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const soft = (t) => ({ t, k: "load-soft" });
const accent = (t) => ({ t, k: "load-accent" });
const quiet = (t) => ({ t, k: "load-quiet" });
const plain = (t) => ({ t, k: "" });

const snippets = [
  [
    [quiet("warming the laptop…")],
    [plain("laying out "), accent("projects"), plain(" on the desk")],
    [soft("Portfolytix"), quiet(" · holdings & returns")],
    [soft("Sinovation"), quiet(" · the tenant bot")],
    [soft("HK Surge"), quiet(" · district windows")],
    [soft("Similarity Search"), quiet(" · image twins")],
    [accent("ready"), plain(" — open a folder")],
  ],
  [
    [quiet("dusting off the folders…")],
    [plain("gathering "), accent("little builds")],
    [soft("Python"), plain(" · "), soft("FastAPI"), plain(" · "), soft("Spark")],
    [soft("React"), plain(" · "), soft("Next.js"), plain(" · "), soft("Streamlit")],
    [quiet("stacking notes beside the screen")],
    [accent("here they are")],
  ],
  [
    [quiet("booting a soft start…")],
    [plain("checking the "), accent("workbench")],
    [soft("analytics"), quiet(" · time-weighted paths")],
    [soft("chatbots"), quiet(" · intent & replies")],
    [soft("maps"), quiet(" · shortest roads")],
    [plain("almost "), accent("there")],
  ],
];

let timers = [];
let lastSnippet = -1;
let zoomGen = 0;

function later(fn, ms) {
  const id = setTimeout(fn, ms);
  timers.push(id);
  return id;
}

function clearTimers() {
  timers.forEach(clearTimeout);
  timers = [];
}

function isLaptop(name) {
  return name === "Laptop" || name.startsWith("Laptop ") || name.startsWith("LTX ");
}

function isPaper(name) {
  return name === "Clipboard" || name.startsWith("Clipboard ") || name.startsWith("Resume ");
}

function isTools(name) {
  if (!name) return false;
  return name === "Corkboard"
    || name === "Corkboard Notes and Photos"
    || name === "Cork Panel"
    || name.startsWith("Corkboard")
    || name.startsWith("Cork Frame")
    || name.startsWith("Cork Lip")
    || name.startsWith("Cork Fine")
    || name.startsWith("Cork ")
    || name.startsWith("Board Item")
    || name.startsWith("Board Pin")
    || name.startsWith("Board Tape")
    || /^Board \d/.test(name);
}

function isSofa(name) {
  if (!name) return false;
  const lower = name.toLowerCase();
  if (lower.includes("sofa night") || lower.includes("glow") || lower.includes("light")) return false;
  // Keep this strict so chair cushions / piano stool don't steal the chill callout.
  return lower.includes("sofa")
    || lower.includes("couch")
    || lower.includes("loveseat");
}

function isPiano(name) {
  if (!name) return false;
  return name === "Upright Piano"
    || name === "Piano"
    || name.startsWith("Pn Key")
    || name.startsWith("Pn ")
    || /^Piano\b/i.test(name)
    || /upright piano/i.test(name);
}

let pendingProjectId = "";
let drawerPanApplied = false;

function panRoomForDrawer() {
  if (drawerPanApplied) return;
  const orbit = orbitControls();
  if (!orbit?.object || !orbit.target) return;
  // Bias the view left so the wide right drawer keeps the room visible.
  orbit.target.x -= 18;
  orbit.object.position.x -= 42;
  orbit.update?.();
  drawerPanApplied = true;
  drawScene();
}

function showShapes(projectId = pendingProjectId) {
  hideFeature();
  if (!projects.open) {
    try { projects.showModal(); }
    catch (error) { projects.setAttribute("open", ""); }
  }
  document.body.classList.add("is-projects");
  showProjectsStudio(projectId || undefined);
  pendingProjectId = "";
  panRoomForDrawer();
}

function clearNotes() {}

function showDetail(name) {
  showShapes(name);
}

function showFeature(kind) {
  feature.dataset.kind = kind;
  feature.classList.toggle("is-linked", false);
  if (kind === "projects") {
    document.body.append(feature);
    featureLabel.textContent = "Projects Selected";
    feature.hidden = false;
    drawScreen();
    return;
  }
  document.body.append(feature);
  featureLabel.textContent = "Resume Selected";
  feature.style.setProperty("--fx", "63%");
  feature.style.setProperty("--fy", "62%");
  feature.hidden = false;
}

function hideFeature() {
  feature.hidden = true;
  feature.classList.remove("is-pop");
}

function resetCodeRun() {}

function resetLaptop() {
  if (life.zooming && !life.zoomFrom) return;
  clearTimers();
  projects.classList.remove("is-ready");
  projects.classList.remove("is-detail");
  document.body.classList.remove("is-projects");
  hideStudioChrome();
  drawerPanApplied = false;
  canvas.classList.remove("is-zoom");
  screenHot.classList.remove("is-chosen");
  life.pop = 0;
  restoreZoom();
  projects.style.left = "";
  projects.style.top = "";
  projects.style.right = "";
  projects.classList.remove("is-dragging");
  feature.classList.remove("is-linked");
  hideFeature();
  if (!hovering) stopTracking();
  else drawScreen();
}

function pickSnippet() {
  let index = Math.floor(Math.random() * snippets.length);
  if (snippets.length > 1 && index === lastSnippet) index = (index + 1) % snippets.length;
  lastSnippet = index;
  return snippets[index];
}

function revealOverlay() {
  hideFeature();
  if (!projects.open) {
    try { projects.showModal(); }
    catch (error) { projects.setAttribute("open", ""); }
  }
  document.body.classList.add("is-projects");
  projects.classList.add("is-ready");
}

function playCode() {
  revealOverlay();
  showShapes(pendingProjectId);
}

function zoomToPoint(point, eye, then, ms = 980) {
  const orbit = orbitControls();
  if (!orbit?.object || !point) {
    life.zooming = false;
    then?.();
    return;
  }
  clearFocusPull();
  const gen = ++zoomGen;
  life.zooming = true;
  orbit.enabled = false;
  const from = {
    position: pointOf(orbit.object.position),
    target: pointOf(orbit.target),
  };
  if (!life.zoomFrom) life.zoomFrom = from;
  const stop = glimpse(point, eye);
  const started = performance.now();
  const frame = () => {
    if (gen !== zoomGen) {
      // A newer zoom cancelled this one — don't leave zooming stuck.
      return;
    }
    const t = Math.min(1, (performance.now() - started) / ms);
    place(
      mixPoint(from.position, stop.position, smooth(t)),
      mixPoint(from.target, stop.target, smooth(t))
    );
    if (t < 1) later(frame, 32);
    else {
      orbit.enabled = true;
      life.zooming = false;
      then?.();
    }
  };
  later(frame, 32);
}

function zoomToLaptop(then) {
  const point = worldPoint(laptopScreen()) || findWorld(["Laptop", "Laptop Details"]);
  zoomToPoint(point, [40, 8, 168], then);
}

function zoomToPaper(then) {
  const point = worldPoint(paperMesh())
    || findWorld(["Clipboard", "Resume Paper", "Clipboard Paper", "Resume"]);
  // High eye offset so we settle into a top-down look at the writing board.
  zoomToPoint(point, [12, 250, 28], then);
}

function zoomToCorkboard(then) {
  const point = worldPoint(toolsMesh())
    || findWorld([
      "Corkboard Notes and Photos",
      "Corkboard",
      "Cork Panel",
      "Board Item 0",
    ]);
  // Face the wall board from a little back so the cork stays readable.
  zoomToPoint(point, [22, 36, 198], then, 1080);
}

function zoomToPiano(then) {
  const point = worldPoint(sceneNode("Upright Piano"))
    || findWorld(["Upright Piano", "Piano"]);
  // Same sit-near-piano framing used in the intro beat.
  zoomToPoint(point, [280, 46, 170], then, 1080);
}

function zoomToPose(stop, then, ms = 1040) {
  const orbit = orbitControls();
  if (!orbit?.object || !stop?.position || !stop?.target) {
    life.zooming = false;
    then?.();
    return;
  }
  clearFocusPull();
  const gen = ++zoomGen;
  life.zooming = true;
  orbit.enabled = false;
  const from = {
    position: pointOf(orbit.object.position),
    target: pointOf(orbit.target),
  };
  if (!life.zoomFrom) life.zoomFrom = from;
  const started = performance.now();
  const frame = () => {
    if (gen !== zoomGen) return;
    const t = Math.min(1, (performance.now() - started) / ms);
    place(
      mixPoint(from.position, stop.position, smooth(t)),
      mixPoint(from.target, stop.target, smooth(t))
    );
    if (t < 1) later(frame, 32);
    else {
      orbit.enabled = true;
      life.zooming = false;
      then?.();
    }
  };
  later(frame, 32);
}

function clearOpeningFlags() {
  // If a zoom never reached begin*, these flags would block forever.
  if (tools && !toolsOpen()) {
    delete tools.dataset.opening;
    delete tools.dataset.guard;
  }
  if (chill && !chill.open) {
    delete chill.dataset.opening;
    delete chill.dataset.guard;
  }
  if (music && !musicOpen()) {
    delete music.dataset.opening;
    delete music.dataset.guard;
  }
}

function clearZoomLock() {
  // If a prior zoom was cancelled mid-flight, don't block the next open.
  if (!life.zooming) {
    clearOpeningFlags();
    return;
  }
  zoomGen += 1;
  life.zooming = false;
  const orbit = orbitControls();
  if (orbit) orbit.enabled = true;
  clearOpeningFlags();
}

function clearFocusPull() {
  // Drop hover-focus so releaseFocus won't yank the camera back to home mid-zoom.
  life.focus = 0;
  life.focusBase = null;
}

function sofaBox() {
  const mesh = sofaMesh()
    || sceneNode("Sofa Seat Cushion Mid")
    || sceneNode("Sofa Seat Cushion Puff")
    || sceneNode("Sofa Base")
    || sceneNode("Sofa");
  if (!mesh) return null;
  mesh.updateWorldMatrix?.(true, true);
  try {
    const box = new THREE.Box3().setFromObject(mesh);
    if (box.isEmpty()) return null;
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    return { box, center, size, mesh };
  } catch (error) {
    return null;
  }
}

function zoomToSofa(then) {
  // Sit on the sofa looking into the room — piano / lamp / desk ahead.
  const info = sofaBox();
  const glow = worldPoint(sceneObjects().find((obj) => obj.name === "Sofa Night Glow"));
  const seat = info
    ? { x: info.center.x, y: info.box.min.y + info.size.y * 0.42, z: info.center.z }
    : glow
      ? { x: glow.x, y: glow.y - 100, z: glow.z }
      : findWorld(["Sofa Seat Cushion Mid", "Sofa Base", "Sofa"]);
  const orbit = orbitControls();
  if (!seat) {
    then?.();
    return;
  }
  if (!homeView && orbit?.object?.position?.clone && orbit.target?.clone) {
    homeView = {
      position: orbit.object.position.clone(),
      target: orbit.target.clone(),
    };
  }
  if (!homeView) {
    then?.();
    return;
  }

  const homePos = pointOf(homeView.position);
  const homeTarget = pointOf(homeView.target);
  const desk = findWorld(["Laptop Details", "Laptop"]) || { x: 50, y: 200, z: -180 };
  // Strong pull toward the sofa — the sit framing with piano / lamp / desk ahead.
  const pose = {
    position: {
      x: homePos.x + (seat.x - homePos.x) * 0.8,
      y: homePos.y + (300 - homePos.y) * 0.84,
      z: homePos.z + (seat.z - homePos.z) * 0.74,
    },
    target: {
      x: desk.x * 0.75 + homeTarget.x * 0.25,
      y: 220,
      z: desk.z * 0.6 + homeTarget.z * 0.4,
    },
  };
  window.__sofaPose = { seat, pose, size: info?.size || null, home: { position: homePos, target: homeTarget } };
  zoomToPose(pose, () => {
    const live = orbitControls();
    window.__sofaPose = {
      ...window.__sofaPose,
      actual: live?.object ? {
        position: pointOf(live.object.position),
        target: pointOf(live.target),
        radius: live.spherical?.radius ?? null,
      } : null,
    };
    then?.();
  }, 1100);
}

let skipZoomRestore = false;

function restoreZoom() {
  if (skipZoomRestore) {
    life.zoomFrom = null;
    life.zooming = false;
    return;
  }
  const saved = life.zoomFrom;
  life.zoomFrom = null;
  const orbit = orbitControls();
  if (!saved || !orbit?.object) {
    life.zooming = false;
    if (orbit) orbit.enabled = true;
    return;
  }
  if (reduce) {
    life.zooming = false;
    orbit.enabled = true;
    place(saved.position, saved.target);
    return;
  }
  const gen = ++zoomGen;
  const start = {
    position: pointOf(orbit.object.position),
    target: pointOf(orbit.target),
  };
  life.zooming = true;
  orbit.enabled = false;
  const started = performance.now();
  const moveMs = 980;
  const frame = () => {
    if (gen !== zoomGen) return;
    const t = Math.min(1, (performance.now() - started) / moveMs);
    place(
      mixPoint(start.position, saved.position, smooth(t)),
      mixPoint(start.target, saved.target, smooth(t))
    );
    if (t < 1) later(frame, 32);
    else {
      orbit.enabled = true;
      life.zooming = false;
    }
  };
  later(frame, 32);
}

function openLaptop(projectId = "") {
  if (projects.open || screenHot.classList.contains("is-chosen")) {
    if (projectId) showShapes(projectId);
    return;
  }
  clearZoomLock();
  pendingProjectId = projectId || "";
  resetLaptop();
  screenHot.classList.add("is-chosen");
  life.pop = 1;
  startTracking();
  if (reduce) {
    showShapes(pendingProjectId);
    return;
  }
  zoomToLaptop(playCode);
}

function resetResumeRun() {}

function showResumeSheet() {
  showResumeStudio();
  panRoomForDrawer();
}

function playResume() {
  showResumeSheet();
}

function resetResume() {
  document.body.classList.remove("is-resume");
  hideStudioChrome();
  drawerPanApplied = false;
  resume.style.left = "";
  resume.style.top = "";
  resume.classList.remove("is-dragging");
  hideFeature();
  restoreZoom();
}

function beginResume() {
  document.body.classList.add("is-resume");
  if (!resume.open) {
    try { resume.showModal(); }
    catch (error) { resume.setAttribute("open", ""); }
  }
  showResumeSheet();
}

function openResume() {
  if (resume.open) return;
  clearZoomLock();
  hideFeature();
  if (reduce) {
    beginResume();
    return;
  }
  zoomToPaper(beginResume);
}

function closeLaptop() {
  if (projects.open) projects.close();
  resetLaptop();
}

function closeResume() {
  if (resume.open) resume.close();
  else resetResume();
}

projects.addEventListener("close", () => {
  if (!projects.open) resetLaptop();
});

projects.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeLaptop();
});

resume.addEventListener("close", resetResume);
resume.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeResume();
});

document.addEventListener("click", (event) => {
  const close = event.target.closest("[data-close]");
  if (!close) return;
  const dialog = close.closest("dialog");
  if (!dialog) return;
  event.preventDefault();
  if (dialog === projects) closeLaptop();
  else if (dialog === resume) closeResume();
  else if (dialog === chill) closeChill();
  else if (dialog === music) closeMusic();
  else dialog.close();
});

setProjectOpener((projectId) => {
  closeResume();
  window.setTimeout(() => openLaptop(projectId), 40);
});

function beginTools() {
  tools.dataset.guard = "1";
  document.body.classList.add("is-tools");
  tools.classList.remove("is-spread");
  try {
    if (!toolsOpen()) tools.showModal();
  } catch (error) {
    tools.setAttribute("open", "");
  }
  mountGuestbook();
  // Double-rAF after showModal so notes paint clustered first, then fan out.
  requestAnimationFrame(() => {
    void tools.offsetWidth;
    requestAnimationFrame(() => {
      tools.classList.add("is-spread");
      delete tools.dataset.opening;
    });
  });
  window.setTimeout(() => {
    tools.classList.add("is-spread");
    delete tools.dataset.opening;
    delete tools.dataset.guard;
  }, 120);
}

function showChillSheet() {
  showChillStudio();
  // Sitting view already faces the room — skip the right-drawer pan.
}

function beginChill() {
  // Ignore the opening click so the dialog isn't immediately light-dismissed.
  if (chill) chill.dataset.guard = "1";
  document.body.classList.add("is-chill");
  if (!chill.open) {
    try { chill.showModal(); }
    catch (error) { chill.setAttribute("open", ""); }
  }
  showChillSheet();
  window.setTimeout(() => {
    if (chill) {
      delete chill.dataset.guard;
      delete chill.dataset.opening;
    }
  }, 180);
}

function openChill() {
  if (chill?.open) return;
  // Recover from a cancelled zoom that left opening=1 with no camera move in flight.
  if (!life.zooming) clearOpeningFlags();
  if (chill?.dataset?.opening === "1") return;
  clearZoomLock();
  if (chill) chill.dataset.opening = "1";
  hideFeature();
  if (reduce) {
    beginChill();
    return;
  }
  zoomToSofa(beginChill);
}

function resetChill() {
  if (chill) {
    delete chill.dataset.opening;
    delete chill.dataset.guard;
  }
  document.body.classList.remove("is-chill");
  hideChillChrome();
  hideStudioChrome();
  drawerPanApplied = false;
  hideFeature();
  restoreZoom();
}

function closeChill() {
  if (chill.open) chill.close();
  else resetChill();
}

function beginMusic() {
  if (music) music.dataset.guard = "1";
  document.body.classList.add("is-music");
  music?.classList.remove("is-spread");
  try {
    if (!musicOpen()) music.showModal();
  } catch (error) {
    music?.setAttribute("open", "");
  }
  showMusicStudio();
  requestAnimationFrame(() => {
    void music?.offsetWidth;
    requestAnimationFrame(() => {
      music?.classList.add("is-spread");
      if (music) delete music.dataset.opening;
    });
  });
  window.setTimeout(() => {
    music?.classList.add("is-spread");
    if (music) {
      delete music.dataset.opening;
      delete music.dataset.guard;
    }
  }, 140);
}

function openMusic() {
  if (musicOpen()) return;
  if (!life.zooming) clearOpeningFlags();
  if (music?.dataset?.opening === "1") return;
  clearZoomLock();
  hideFeature();
  if (music) music.dataset.opening = "1";
  if (reduce) {
    beginMusic();
    return;
  }
  zoomToPiano(beginMusic);
}

function resetMusic() {
  if (music) {
    delete music.dataset.opening;
    delete music.dataset.guard;
  }
  document.body.classList.remove("is-music");
  music?.classList.remove("is-spread");
  hideMusicChrome();
  hideFeature();
  restoreZoom();
}

function closeMusic() {
  if (musicOpen()) music.close();
  else resetMusic();
}

function openTools() {
  if (toolsOpen()) return;
  // Recover from a cancelled zoom that left opening=1 with no camera move in flight.
  if (!life.zooming) clearOpeningFlags();
  if (tools.dataset.opening === "1") return;
  clearZoomLock();
  hideFeature();
  tools.dataset.opening = "1";
  if (reduce) {
    beginTools();
    return;
  }
  const point = worldPoint(toolsMesh())
    || findWorld([
      "Corkboard Notes and Photos",
      "Corkboard",
      "Cork Panel",
      "Board Item 0",
    ]);
  if (!point) {
    beginTools();
    return;
  }
  zoomToCorkboard(beginTools);
}

function resetTools() {
  delete tools.dataset.opening;
  delete tools.dataset.guard;
  document.body.classList.remove("is-tools");
  tools.classList.remove("is-spread");
  hideFeature();
  restoreZoom();
}

function closeTools() {
  if (toolsOpen()) tools.close();
  else resetTools();
}

tools.addEventListener("close", resetTools);
tools.addEventListener("cancel", (event) => {
  // Ignore the first cancel wave from the opening click.
  if (tools.dataset.guard === "1") {
    event.preventDefault();
  }
});

document.querySelectorAll("[data-close-about]").forEach((button) => {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    closeTools();
  });
});

document.querySelectorAll("[data-close-music]").forEach((button) => {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    closeMusic();
  });
});

document.querySelectorAll("[data-open]").forEach((button) => {
  button.addEventListener("click", () => {
    if (telling) return;
    if (button.dataset.open === "projects") openLaptop();
    else if (button.dataset.open === "resume") openResume();
    else if (button.dataset.open === "tools") openTools();
    else if (button.dataset.open === "chill") openChill();
    else if (button.dataset.open === "music") openMusic();
  });
});

chill?.addEventListener("close", resetChill);
chill?.addEventListener("cancel", (event) => {
  // Same guard pattern as About me — opening click must not dismiss chill.
  if (chill.dataset.guard === "1") {
    event.preventDefault();
    return;
  }
  event.preventDefault();
  closeChill();
});

music?.addEventListener("close", resetMusic);
music?.addEventListener("cancel", (event) => {
  if (music.dataset.guard === "1") {
    event.preventDefault();
    return;
  }
  event.preventDefault();
  closeMusic();
});


const themeButton = document.querySelector("[data-theme]");
const wipe = document.querySelector("[data-wipe]");
const wipeShot = document.querySelector("[data-wipe-shot]");
const feature = document.querySelector("[data-feature]");
const featureLabel = document.querySelector("[data-feature-label]");

function openFeatureKind(kind) {
  if (!kind || telling) return;
  if (kind === "tools") openTools();
  else if (kind === "resume") openResume();
  else if (kind === "projects") openLaptop();
  else if (kind === "chill") openChill();
  else if (kind === "music") openMusic();
}

feature.addEventListener("click", (event) => {
  event.preventDefault();
  event.stopPropagation();
  if (telling || feature.hidden) return;
  openFeatureKind(feature.dataset.kind);
});

featureLabel?.addEventListener("click", (event) => {
  event.preventDefault();
  event.stopPropagation();
  if (telling || feature.hidden) return;
  openFeatureKind(feature.dataset.kind);
});
const variableNames = ["dark", "Dark", "darkMode", "Dark Mode", "isDark"];
const nightBackground = "#10171a";
const sunsetBackground = "#cc9468";
const themeModes = ["light", "sunset", "dark"];
let dayBackground = "#d9d0c1";
let themeMode = "light";
let homeView = null;
let turned = false;
let telling = false;
let introTimer = 0;

let sceneReady = false;

function sceneObjects() {
  if (!sceneReady || typeof app.getAllObjects !== "function") return [];
  return app.getAllObjects();
}

function isSunLight(name) {
  return name === "Directional Light"
    || name === "Window Sun"
    || name === "Window Glow"
    || name === "Window Sunlight"
    || name.startsWith("SUN ")
    || name.startsWith("Window Sun");
}

function rememberDayLights() {
  try {
    const style = app._scene?.activePage?.bgColor?.getStyle?.();
    const ink = style?.toLowerCase?.() || "";
    if (ink && ink !== "rgb(16, 23, 26)" && ink !== nightBackground && ink !== "rgb(204, 148, 104)" && ink !== sunsetBackground) {
      dayBackground = style;
    }
  } catch (error) { /* keep the daylight colour */ }
}

function drawScene() {
  app._skipRender = false;
  app._renderRequested = true;
  try { app.render(performance.now()); } catch (error) { /* the scene loop draws the next frame */ }
}

const wallLeft = [0.27450980392156865, 0.33725490196078434, 0.34901960784313724];
const wallBack = [0.30196078431372547, 0.37254901960784315, 0.38823529411764707];
const windowWood = [0.6235294117647059, 0.4666666666666667, 0.3607843137254902];
const windowGlass = [0.1411764705882353, 0.25882352941176473, 0.30980392156862746];
const darkColours = {
  "Room Left Wall": wallLeft,
  "Room Back Wall": wallBack,
  "Room Wall Filler 0": wallBack,
  "Room Wall Filler 1": wallBack,
  "Room Wall Filler 2": wallBack,
  "Room Wall Filler 3": wallBack,
  "Room Wall Filler 4": wallBack,
  "Room Wall Filler 5": wallBack,
  "Room Plinth": [0.2901960784313726, 0.2627450980392157, 0.2196078431372549],
  "Window Sill": [0.5098039215686274, 0.4588235294117647, 0.42745098039215684],
  "Desk Top": [0.3137254901960784, 0.25098039215686274, 0.20784313725490197],
  "Wood Floor": [0.3686274509803922, 0.2901960784313726, 0.20392156862745098],
};
const sunsetWall = [0.9019607843137255, 0.7372549019607844, 0.5803921568627451];
const sunsetColours = {
  "Room Left Wall": [0.8588235294117647, 0.6823529411764706, 0.5254901960784314],
  "Room Back Wall": sunsetWall,
  "Room Wall Filler 0": sunsetWall,
  "Room Wall Filler 1": sunsetWall,
  "Room Wall Filler 2": sunsetWall,
  "Room Wall Filler 3": sunsetWall,
  "Room Wall Filler 4": sunsetWall,
  "Room Wall Filler 5": sunsetWall,
  "Room Plinth": [0.803921568627451, 0.6823529411764706, 0.5098039215686274],
  "Window Sill": [0.9098039215686274, 0.8980392156862745, 0.8901960784313725],
  "Desk Top": [0.7529411764705882, 0.5490196078431373, 0.34509803921568627],
  "Wood Floor": [0.6470588235294118, 0.4627450980392157, 0.2980392156862745],
};
const sunsetGlass = [1, 0.7686274509803922, 0.5411764705882353];
const colourMemory = new Map();

function packColour(r, g, b) {
  return (Math.round(r * 255) << 16) + (Math.round(g * 255) << 8) + Math.round(b * 255);
}

function sceneNode(name) {
  return app._scene?.getObjectByName?.(name) || app._scene?.activePage?.getObjectByName?.(name) || null;
}

function paintNode(node, rgb, remember) {
  const layers = node?.material?.layers;
  if (!layers) return;
  const packed = packColour(rgb[0], rgb[1], rgb[2]);
  for (const layer of layers) {
    if (layer.data?.type !== "color" || !layer.data.color) continue;
    if (remember && !colourMemory.has(node.uuid)) {
      colourMemory.set(node.uuid, {
        node,
        r: layer.data.color.r,
        g: layer.data.color.g,
        b: layer.data.color.b,
      });
    }
    layer.data.color.r = rgb[0];
    layer.data.color.g = rgb[1];
    layer.data.color.b = rgb[2];
    const swatch = { r: rgb[0], g: rgb[1], b: rgb[2], a: layer.data.color.a ?? 1 };
    if (typeof layer.color?.setRGBA === "function") layer.color.setRGBA(swatch);
    else if (layer.color?.value?.setHex) layer.color.value.setHex(packed);
    for (const [key, uniform] of Object.entries(layer.uniforms || {})) {
      if (!key.endsWith("_color") || !uniform?.value) continue;
      if (typeof uniform.value.setHex === "function") uniform.value.setHex(packed);
      else if (typeof uniform.setRGBA === "function") uniform.setRGBA(swatch);
    }
  }
}

function restoreColours() {
  for (const saved of colourMemory.values()) {
    if (saved?.node) paintNode(saved.node, [saved.r, saved.g, saved.b], false);
  }
}

function staysLit(name) {
  return name.includes("Shade")
    || name.includes("Bulb")
    || name.includes("Screen");
}

function nightTint(saved) {
  const luma = saved.r * 0.3 + saved.g * 0.59 + saved.b * 0.11;
  const keep = luma > 0.75 ? 0.84 : luma > 0.5 ? 0.9 : 0.95;
  return [saved.r * keep, saved.g * keep, saved.b * keep * 0.98];
}

function sunsetWarm(saved) {
  const peach = [0.86, 0.58, 0.38];
  const pull = 0.34;
  return [
    saved.r * (1 - pull) + peach[0] * pull,
    saved.g * (1 - pull) + peach[1] * pull,
    saved.b * (1 - pull) + peach[2] * pull,
  ];
}

function rememberDayColours() {
  app._scene?.traverse?.((node) => {
    if (!node.material?.layers || colourMemory.has(node.uuid)) return;
    const layer = [...node.material.layers].find((item) => item.data?.type === "color" && item.data.color);
    if (!layer) return;
    colourMemory.set(node.uuid, {
      node,
      r: layer.data.color.r,
      g: layer.data.color.g,
      b: layer.data.color.b,
    });
  });
}

function paintRoom(colours, glass, tint) {
  rememberDayColours();
  app._scene?.traverse?.((node) => {
    const name = node.name || "";
    if (!node.material?.layers || name.includes("Material") || staysLit(name)) return;
    if (colours[name]) {
      paintNode(node, colours[name], true);
      return;
    }
    if (name.startsWith("WNX Sky")) return;
    if (name.startsWith("WNX ")) {
      paintNode(node, name === "WNX Glass" ? glass : windowWood, true);
      return;
    }
    const layer = [...node.material.layers].find((item) => item.data?.type === "color" && item.data.color);
    if (!layer) return;
    const saved = colourMemory.get(node.uuid) || layer.data.color;
    paintNode(node, tint(saved), true);
  });
}

const lightMemory = new Map();
let dayExposure = null;

function rememberLight(light) {
  if (lightMemory.has(light.uuid)) return;
  lightMemory.set(light.uuid, {
    intensity: light.intensity,
    color: light.color?.getHex?.() ?? null,
    ground: light.groundColor?.getHex?.() ?? null,
    visible: light.visible,
    distance: light.distance,
  });
}

function dimLights() {
  app._scene?.traverse?.((node) => {
    if (!node.isLight) return;
    rememberLight(node);
    const name = node.name || "";
    const saved = lightMemory.get(node.uuid);
    if (name.includes("Night Glow")) return;
    if (isSunLight(name) || node.isDirectionalLight) {
      node.visible = false;
      return;
    }
    if (node.isAmbientLight || node.isHemisphereLight) {
      node.color?.set?.("#121a20");
      node.groundColor?.set?.("#0c1012");
      node.intensity = 0.12;
      return;
    }
    if (name === "Floor Lamp Glow" || name === "Lamp Glow") {
      node.visible = true;
      node.intensity = Math.max(saved.intensity ?? 1, 3.4);
      node.color?.set?.("#ffc896");
      if (node.distance > 0) node.distance = Math.max(node.distance, 720);
      return;
    }
    if (name.includes("Glow") || name.includes("Lamp")) {
      node.visible = true;
      node.intensity = Math.max(saved.intensity ?? 1, 2.2);
      node.color?.set?.("#ffc896");
      if (node.distance > 0) node.distance = Math.max(node.distance, 560);
      return;
    }
    node.intensity = (saved.intensity ?? 1) * 0.15;
    node.color?.set?.("#8ea0ae");
  });
  const renderer = app._renderer;
  if (renderer && dayExposure == null) dayExposure = renderer.toneMappingExposure ?? 1;
  if (renderer && dayExposure != null) renderer.toneMappingExposure = dayExposure * 0.72;
}

function warmSunsetLights() {
  app._scene?.traverse?.((node) => {
    if (!node.isLight) return;
    rememberLight(node);
    const name = node.name || "";
    const saved = lightMemory.get(node.uuid);
    if (name.includes("Night Glow")) {
      node.visible = false;
      return;
    }
    if (isSunLight(name) || node.isDirectionalLight) {
      node.visible = true;
      node.intensity = Math.max((saved.intensity ?? 1) * 0.62, 0.8);
      node.color?.set?.("#ffb15a");
      return;
    }
    if (node.isAmbientLight || node.isHemisphereLight) {
      node.color?.set?.("#f0c08a");
      node.groundColor?.set?.("#c48a58");
      node.intensity = 0.34;
      return;
    }
    if (name === "Floor Lamp Glow" || name === "Lamp Glow") {
      node.visible = true;
      node.intensity = Math.max((saved.intensity ?? 1) * 0.7, 1.6);
      node.color?.set?.("#ffd2a4");
      if (saved.distance != null) node.distance = saved.distance;
      return;
    }
    node.visible = saved.visible;
    node.intensity = (saved.intensity ?? 1) * 0.72;
    node.color?.set?.("#ffd7b0");
  });
  const renderer = app._renderer;
  if (renderer && dayExposure == null) dayExposure = renderer.toneMappingExposure ?? 1;
  if (renderer && dayExposure != null) renderer.toneMappingExposure = dayExposure * 0.9;
}

function restoreLights() {
  app._scene?.traverse?.((node) => {
    if (!node.isLight) return;
    const saved = lightMemory.get(node.uuid);
    if (!saved) return;
    node.intensity = saved.intensity;
    if (saved.color != null) node.color?.setHex?.(saved.color);
    if (saved.ground != null) node.groundColor?.setHex?.(saved.ground);
    if (saved.distance != null) node.distance = saved.distance;
    node.visible = saved.visible;
  });
  if (app._renderer && dayExposure != null) app._renderer.toneMappingExposure = dayExposure;
}

function ensureNightLights() {
  const specs = [
    { name: "Sofa Night Glow", x: -300, y: 230, z: 250, color: "#ffd0a4", intensity: 2.2, distance: 560 },
    { name: "Laptop Night Glow", x: 50, y: 340, z: -120, color: "#ffc48a", intensity: 1.6, distance: 420 },
  ];
  const sample = sceneObjects().find((obj) => obj.isPointLight);
  if (!sample) return;
  const lights = [];
  for (const spec of specs) {
    let light = sceneObjects().find((obj) => obj.name === spec.name);
    if (!light) {
      light = sample.clone();
      light.name = spec.name;
      light.position.set(spec.x, spec.y, spec.z);
      light.castShadow = false;
      sample.parent?.add(light);
    }
    light.color?.set?.(spec.color);
    light.intensity = spec.intensity;
    light.distance = spec.distance;
    light.decay = 2;
    lights.push(light);
  }
  return lights;
}

function nextTheme(mode) {
  const index = themeModes.indexOf(mode);
  return themeModes[(index + 1) % themeModes.length];
}

const windowSkies = {
  light: ["#8eafd4", "#c5d8ec", "#f3e4c6", "#f6c99a"],
  sunset: ["#ffe6b0", "#ffbe78", "#f08a4a", "#c45448"],
  dark: ["#101c2c", "#1a3a4c", "#243f38", "#4a3428"],
};
let skyMesh = null;
let skyCanvas = null;
let skyTexture = null;

function paintWindow(mode) {
  const glass = sceneNode("WNX Glass");
  const root = app._scene;
  if (!glass || !root) return;
  glass.updateWorldMatrix?.(true, false);
  const box = new THREE.Box3().setFromObject(glass);
  if (box.isEmpty()) return;
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const axes = [
    { axis: "x", value: size.x },
    { axis: "y", value: size.y },
    { axis: "z", value: size.z },
  ].sort((a, b) => a.value - b.value);
  const thin = axes[0];
  const width = thin.axis === "x" ? size.z : thin.axis === "z" ? size.x : Math.max(size.x, size.z);
  const height = thin.axis === "y" ? Math.min(size.x, size.z) : size.y;
  if (Math.max(width, height) > 2500 || Math.max(width, height) < 2) return;
  if (!skyMesh) {
    skyCanvas = document.createElement("canvas");
    skyCanvas.width = 8;
    skyCanvas.height = 256;
    skyTexture = new THREE.CanvasTexture(skyCanvas);
    skyTexture.colorSpace = THREE.SRGBColorSpace;
    skyTexture.magFilter = THREE.LinearFilter;
    skyMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: skyTexture,
        toneMapped: true,
        depthWrite: true,
        side: THREE.DoubleSide,
      })
    );
    skyMesh.name = "WNX Sky Gradient";
    skyMesh.renderOrder = 2;
    root.add(skyMesh);
  }
  skyMesh.geometry.dispose();
  skyMesh.geometry = new THREE.PlaneGeometry(width * 0.9, height * 0.92);
  skyMesh.rotation.set(0, 0, 0);
  if (thin.axis === "x") skyMesh.rotation.y = Math.PI / 2;
  else if (thin.axis === "y") skyMesh.rotation.x = -Math.PI / 2;
  skyMesh.position.copy(center);
  skyMesh.position[thin.axis] += Math.max(thin.value, 1);
  const stops = windowSkies[mode] || windowSkies.light;
  const ctx = skyCanvas.getContext("2d");
  const fade = ctx.createLinearGradient(0, 0, 0, skyCanvas.height);
  stops.forEach((color, index) => fade.addColorStop(index / (stops.length - 1), color));
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, skyCanvas.width, skyCanvas.height);
  skyTexture.needsUpdate = true;
  skyMesh.visible = true;
}

function themeLabel(mode) {
  if (mode === "sunset") return "Sunset";
  if (mode === "dark") return "Dark";
  return "Light";
}

function applySceneTheme() {
  if (!sceneReady) return;
  const dark = themeMode === "dark";
  for (const name of variableNames) {
    try { app.setVariable(name, dark); } catch (error) { /* no such variable */ }
  }
  const background = dark ? nightBackground : themeMode === "sunset" ? sunsetBackground : dayBackground;
  try { app.setBackgroundColor(background); } catch (error) { /* colour unchanged */ }
  ensureNightLights();
  if (dark) {
    paintRoom(darkColours, windowGlass, nightTint);
    dimLights();
  } else if (themeMode === "sunset") {
    paintRoom(sunsetColours, sunsetGlass, sunsetWarm);
    warmSunsetLights();
  } else {
    restoreColours();
    restoreLights();
  }
  for (const obj of sceneObjects()) {
    const name = obj.name || "";
    if (name.includes("Night Glow")) obj.visible = dark;
    else if (isSunLight(name) || name.includes("Floor Pane") || name.startsWith("Frame Sun")) obj.visible = !dark;
  }
  paintWindow(themeMode);
  captureGlowRest();
  drawScene();
}

function setTheme(mode) {
  themeMode = themeModes.includes(mode) ? mode : "light";
  document.body.classList.toggle("is-dark", themeMode === "dark");
  document.body.classList.toggle("is-sunset", themeMode === "sunset");
  const upcoming = nextTheme(themeMode);
  themeButton.textContent = themeLabel(upcoming);
  themeButton.setAttribute("aria-pressed", String(themeMode !== "light"));
  themeButton.setAttribute("aria-label", `Switch to ${themeLabel(upcoming).toLowerCase()} mode`);
  try { localStorage.setItem("workbench-theme", themeMode); } catch (error) { /* private mode */ }
  applySceneTheme();
}

function frameShot() {
  drawScene();
  try {
    const url = canvas.toDataURL("image/jpeg", 0.72);
    if (url && url.length > 4000) return url;
  } catch (error) { /* the buffer was already cleared */ }
  return "";
}

let wipeTimer = 0;
let wipeRun = 0;

function finishWipe(run) {
  if (run !== wipeRun) return;
  wipe.hidden = true;
  wipe.style.setProperty("--r", "0px");
  wipeShot.removeAttribute("src");
}

function playWipe(mode) {
  if (reduce || !sceneReady) {
    setTheme(mode);
    return;
  }
  window.clearTimeout(wipeTimer);
  const run = ++wipeRun;
  const shot = frameShot();
  const bounds = canvas.getBoundingClientRect();
  const x = bounds.left + bounds.width * 0.56;
  const y = bounds.top + bounds.height * 0.56;
  const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) + 64;
  setTheme(mode);
  wipe.style.setProperty("--x", `${x}px`);
  wipe.style.setProperty("--y", `${y}px`);
  wipe.style.setProperty("--r", "0px");
  wipeShot.hidden = !shot;
  if (shot) wipeShot.src = shot;
  wipe.hidden = false;
  const frames = 34;
  let frame = 0;
  const step = () => {
    if (run !== wipeRun) return;
    frame += 1;
    const t = Math.min(1, frame / frames);
    const grown = t * t * (3 - 2 * t);
    wipe.style.setProperty("--r", `${reach * grown}px`);
    wipeTimer = window.setTimeout(t < 1 ? step : () => finishWipe(run), t < 1 ? 32 : 80);
  };
  wipeTimer = window.setTimeout(step, 32);
}

themeButton.addEventListener("click", () => playWipe(nextTheme(themeMode)));

function orbitControls() {
  return app.controls?.orbitControls || null;
}

function nudge(yaw, pitch) {
  if (telling) return;
  life.orbiting = true;
  window.setTimeout(() => {
    life.orbiting = false;
    if (lastPointer.on) applyDeskHover(lastPointer.x, lastPointer.y);
  }, 180);
  if (!projects.open && !screenHot.classList.contains("is-chosen") && !hovering && !paperHovering) hideFeature();
  life.focusBase = null;
  const orbit = orbitControls();
  if (!orbit?.spherical) return;
  orbit.sphericalDelta.set(0, 0, 0);
  orbit.update();
  const nextPhi = orbit.spherical.phi - pitch;
  const clamped = Math.min(1.5, Math.max(0.45, nextPhi));
  orbit.rotateLeft(yaw);
  orbit.rotateUp(orbit.spherical.phi - clamped);
  orbit.update();
  orbit.sphericalDelta.set(0, 0, 0);
  turned = true;
  canvas.style.transformOrigin = "50% 48%";
  app.requestRender?.();
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

function pointOf(vector) {
  return { x: vector.x, y: vector.y, z: vector.z };
}

function mixPoint(a, b, t) {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
}

function place(position, target) {
  const orbit = orbitControls();
  if (!orbit) return;
  orbit.sphericalDelta.set(0, 0, 0);
  if (orbit.panOffset?.set) orbit.panOffset.set(0, 0, 0);
  orbit.target.set(target.x, target.y, target.z);
  orbit.object.position.set(position.x, position.y, position.z);
  orbit.update();
  orbit.sphericalDelta.set(0, 0, 0);
  drawScene();
}

function worldPoint(obj) {
  if (!obj?.getWorldPosition || !obj.position?.clone) return null;
  obj.updateWorldMatrix?.(true, false);
  const point = obj.position.clone();
  obj.getWorldPosition(point);
  if (!Number.isFinite(point.x)) return null;
  return { x: point.x, y: point.y, z: point.z };
}

function findWorld(names) {
  const roots = [app._scene, app._scene?.activePage].filter(Boolean);
  for (const name of names) {
    const candidates = [];
    try {
      const found = app.findObjectByName?.(name);
      if (found) candidates.push(found);
    } catch (error) { /* try the scene graph next */ }
    for (const root of roots) {
      const found = root.getObjectByName?.(name);
      if (found) candidates.push(found);
    }
    for (const obj of candidates) {
      const point = worldPoint(obj);
      if (point) return point;
    }
  }
  return null;
}

function glimpse(point, eye) {
  return {
    position: {
      x: point.x + eye[0],
      y: point.y + eye[1],
      z: point.z + eye[2],
    },
    target: { x: point.x, y: point.y, z: point.z },
    hold: 560,
  };
}

function releaseIntro() {
  telling = false;
  skip.hidden = true;
  welcome.classList.remove("is-on", "is-typing", "is-magic");
  veil.classList.remove("is-on");
  welcome.setAttribute("aria-hidden", "true");
  const textNode = welcome?.querySelector("[data-welcome-text]");
  const caret = welcome?.querySelector("[data-welcome-caret]");
  if (textNode) textNode.textContent = "";
  if (caret) caret.hidden = false;
  const orbit = orbitControls();
  if (orbit) orbit.enabled = true;
  document.body.classList.remove("is-intro");
}

function finishIntro() {
  if (!telling) return;
  window.clearTimeout(introTimer);
  telling = false;
  resetView();
  releaseIntro();
}

function seedWelcomeSparks() {
  const root = welcome?.querySelector("[data-welcome-sparks]");
  if (!root || root.childElementCount) return;
  const spots = [
    [28, 38], [72, 34], [48, 28], [36, 58], [64, 56],
    [22, 48], [78, 46], [42, 42], [58, 40], [50, 62],
    [18, 36], [82, 38], [33, 30], [67, 64],
  ];
  root.innerHTML = spots.map(([x, y], index) => {
    const dx = ((index % 5) - 2) * 10;
    const dy = -18 - (index % 4) * 8;
    const size = 0.18 + (index % 3) * 0.08;
    const dur = 1.8 + (index % 4) * 0.35;
    return `<i class="welcome-spark" style="--sx:${x}%; --sy:${y}%; --dx:${dx}px; --dy:${dy}px; --size:${size}rem; --dur:${dur}s; --delay:${index * 110}ms"></i>`;
  }).join("");
}

function showWelcome(then) {
  const textNode = welcome?.querySelector("[data-welcome-text]");
  const caret = welcome?.querySelector("[data-welcome-caret]");
  const phrase = "welcome ★";
  seedWelcomeSparks();
  if (textNode) textNode.textContent = "";
  welcome.classList.remove("is-typing", "is-magic");
  welcome.classList.add("is-on");
  veil.classList.add("is-on");
  welcome.setAttribute("aria-hidden", "false");

  const dismiss = () => {
    if (!telling) return;
    welcome.classList.remove("is-typing", "is-magic");
    welcome.classList.remove("is-on");
    veil.classList.remove("is-on");
    introTimer = window.setTimeout(() => {
      if (telling) then();
    }, reduce ? 0 : 900);
  };

  if (reduce || !textNode) {
    if (textNode) {
      textNode.innerHTML = 'welcome <span class="welcome-star">★</span>';
    }
    welcome.classList.add("is-magic");
    introTimer = window.setTimeout(dismiss, 1600);
    return;
  }

  welcome.classList.add("is-typing");
  let index = 0;
  const typeNext = () => {
    if (!telling) return;
    if (index >= phrase.length) {
      welcome.classList.remove("is-typing");
      welcome.classList.add("is-magic");
      if (caret) caret.hidden = true;
      introTimer = window.setTimeout(dismiss, 1700);
      return;
    }
    const ch = phrase[index];
    index += 1;
    if (ch === "★") {
      textNode.insertAdjacentHTML("beforeend", '<span class="welcome-star">★</span>');
    } else {
      textNode.textContent += ch;
    }
    const pause = ch === " " ? 160 : ch === "★" ? 220 : 78 + (index % 3) * 18;
    introTimer = window.setTimeout(typeNext, pause);
  };
  introTimer = window.setTimeout(typeNext, 280);
}

function playIntro(saved) {
  const orbit = orbitControls();
  if (orbit) orbit.enabled = false;
  const home = {
    position: pointOf(saved.position),
    target: pointOf(saved.target),
    hold: 280,
  };
  const stops = [home];
  const visits = [
    { names: ["Upright Piano", "Piano"], eye: [280, 46, 170] },
    { names: ["Bookshelf", "Wall Shelf"], eye: [230, 86, 130] },
    { names: ["Laptop", "Laptop Details"], eye: [55, 36, 230] },
    { names: ["Palette Details", "Wooden Palette"], eye: [-80, 140, 160] },
  ];
  for (const visit of visits) {
    const point = findWorld(visit.names);
    if (point) stops.push(glimpse(point, visit.eye));
  }
  stops.push({ position: home.position, target: home.target, hold: 0 });
  if (reduce || stops.length < 3) {
    showWelcome(releaseIntro);
    return;
  }
  let index = 0;
  let from = stops[0];
  let started = performance.now();
  const moveMs = 1280;
  const frame = (now) => {
    try {
      if (!telling) return;
      const stop = stops[index + 1];
      if (!stop) {
        showWelcome(releaseIntro);
        return;
      }
      const elapsed = now - started;
      if (elapsed < moveMs) {
        const t = smooth(elapsed / moveMs);
        place(mixPoint(from.position, stop.position, t), mixPoint(from.target, stop.target, t));
        window.clearTimeout(introTimer);
        introTimer = window.setTimeout(() => frame(performance.now()), 32);
        return;
      }
      place(stop.position, stop.target);
      index += 1;
      from = stop;
      window.clearTimeout(introTimer);
      introTimer = window.setTimeout(() => {
        started = performance.now();
        frame(performance.now());
      }, stop.hold);
    } catch (error) {
      console.error(error);
      finishIntro();
    }
  };
  introTimer = window.setTimeout(() => frame(performance.now()), 32);
}

function beginIntro() {
  const orbit = orbitControls();
  if (!orbit?.object?.position?.clone || !orbit.target?.clone) {
    releaseIntro();
    return;
  }
  homeView = {
    position: orbit.object.position.clone(),
    target: orbit.target.clone(),
  };
  playIntro(homeView);
}

function resetView() {
  const orbit = orbitControls();
  // Capture a home pose if intro never finished saving one.
  if (!homeView && orbit?.object?.position?.clone && orbit.target?.clone) {
    homeView = {
      position: orbit.object.position.clone(),
      target: orbit.target.clone(),
    };
  }
  if (!orbit || !homeView) return;

  // Cancel zooms, skip restore animations, close every feature, then snap home.
  zoomGen += 1;
  skipZoomRestore = true;
  life.zooming = false;
  life.zoomFrom = null;
  life.focusBase = null;
  clearOpeningFlags();
  drawerPanApplied = false;
  orbit.enabled = true;

  if (projects?.open || screenHot.classList.contains("is-chosen")) closeLaptop();
  if (resume?.open) closeResume();
  if (chill?.open) closeChill();
  if (musicOpen()) closeMusic();
  if (toolsOpen()) closeTools();
  hideFeature();
  stopTracking();

  place(pointOf(homeView.position), pointOf(homeView.target));
  turned = false;
  canvas.style.transformOrigin = "";
  canvas.classList.remove("is-zoom");
  skipZoomRestore = false;
  app.requestRender?.();
  drawScene?.();
}

document.querySelectorAll("[data-turn]").forEach((button) => {
  button.addEventListener("click", () => {
    const turn = button.dataset.turn;
    if (turn === "left") nudge(0.42, 0);
    else if (turn === "right") nudge(-0.42, 0);
    else if (turn === "up") nudge(0, 0.28);
    else if (turn === "down") nudge(0, -0.28);
    else resetView();
  });
});

document.querySelector("[data-reset-view]")?.addEventListener("click", (event) => {
  event.preventDefault();
  if (telling) return;
  resetView();
});

document.querySelector("[data-skip]").addEventListener("click", () => finishIntro());

document.addEventListener("keydown", (event) => {
  if (telling && (event.key === "Escape" || event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    finishIntro();
    return;
  }
  if (event.key === "Escape" && (projects.open || screenHot.classList.contains("is-chosen"))) {
    event.preventDefault();
    closeLaptop();
    return;
  }
  if (event.key === "Escape" && toolsOpen()) {
    event.preventDefault();
    closeTools();
    return;
  }
  if (event.key === "Escape" && chill?.open) {
    event.preventDefault();
    closeChill();
    return;
  }
  if (event.key === "Escape" && musicOpen()) {
    event.preventDefault();
    closeMusic();
    return;
  }
  if (event.key === "Escape" && resume.open) {
    event.preventDefault();
    closeResume();
    return;
  }
  if (telling || projects.open || resume.open || chill?.open || musicOpen() || toolsOpen()) return;
  if (event.key === "ArrowLeft") { event.preventDefault(); nudge(0.42, 0); }
  else if (event.key === "ArrowRight") { event.preventDefault(); nudge(-0.42, 0); }
  else if (event.key === "ArrowUp") { event.preventDefault(); nudge(0, 0.28); }
  else if (event.key === "ArrowDown") { event.preventDefault(); nudge(0, -0.28); }
});

const readContext = canvas.getContext.bind(canvas);
canvas.getContext = (kind, attributes) => {
  if (String(kind).includes("webgl")) {
    attributes = { ...attributes, preserveDrawingBuffer: true };
  }
  return readContext(kind, attributes);
};
const app = new Application(canvas);
app.addEventListener("mouseDown", (event) => {
  if (telling) {
    finishIntro();
    return;
  }
  const name = hitKindName(event.target) || event.target?.name || "";
  // Same as laptop / resume: click the mesh to open (corkboard → about, sofa → chill).
  if (isLaptop(name)) openLaptop();
  else if (isPaper(name)) openResume();
  else if (isTools(name)) openTools();
  else if (isSofa(name)) openChill();
  else if (isPiano(name)) openMusic();
  else if ((event.target?.name || "").startsWith("Pn Key")) pressPiano(event.target);
  else if (lastPointer.on) {
    // Fallback when Spline names don't match — use screen bounds.
    const hover = readDeskHover(lastPointer.x, lastPointer.y);
    if (hover.overLaptop) openLaptop();
    else if (hover.overPaper) openResume();
    else if (hover.overTools) openTools();
    else if (hover.overSofa) openChill();
    else if (hover.overPiano) openMusic();
  }
});

// Handy for debugging / verifying About me opens.
window.openAboutMe = openTools;
window.openMusicILike = openMusic;

let hovering = false;
let paperHovering = false;
let toolsHovering = false;
let sofaHovering = false;
let pianoHovering = false;
let tracking = false;
let trackKind = "";
let trackTimer = 0;
const screenPoint = new THREE.Vector3();

function laptopScreen() {
  return sceneNode("LTX Screen Glare") || sceneNode("Laptop Screen Panel");
}

const faceWorld = new THREE.Vector3();
const faceCam = new THREE.Vector3();
const hitBox = new THREE.Box3();
const hitSize = new THREE.Vector3();
const hitCenter = new THREE.Vector3();
const cornerScratch = [
  new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(),
  new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(),
];

function projectCorner(world, rect, camera) {
  // Camera looks down -Z, so anything with cam.z >= 0 is behind the lens.
  faceCam.copy(world).applyMatrix4(camera.matrixWorldInverse);
  if (faceCam.z >= 0) return null;
  screenPoint.copy(world).project(camera);
  if (!Number.isFinite(screenPoint.x) || !Number.isFinite(screenPoint.y)) return null;
  return {
    x: (screenPoint.x * 0.5 + 0.5) * rect.width + rect.left,
    y: (-screenPoint.y * 0.5 + 0.5) * rect.height + rect.top,
  };
}

function pushProjected(raw, x, y, z, rect, camera) {
  const spot = projectCorner(hitCenter.set(x, y, z), rect, camera);
  if (spot) raw.push({ x: spot.x, y: spot.y });
}

function boundsFromBox(box, pad) {
  const camera = orbitControls()?.object;
  if (!camera || !box || box.isEmpty()) return null;
  camera.updateMatrixWorld?.(true);
  box.getCenter(hitCenter);
  box.getSize(hitSize);
  const rect = canvas.getBoundingClientRect();
  const { min, max } = box;
  const mx = (min.x + max.x) * 0.5;
  const my = (min.y + max.y) * 0.5;
  const mz = (min.z + max.z) * 0.5;
  const samples = [
    [min.x, min.y, min.z], [min.x, min.y, max.z], [min.x, max.y, min.z], [min.x, max.y, max.z],
    [max.x, min.y, min.z], [max.x, min.y, max.z], [max.x, max.y, min.z], [max.x, max.y, max.z],
    [mx, my, mz],
    [mx, my, min.z], [mx, my, max.z],
    [mx, min.y, mz], [mx, max.y, mz],
    [min.x, my, mz], [max.x, my, mz],
  ];
  const raw = [];
  for (const [x, y, z] of samples) pushProjected(raw, x, y, z, rect, camera);
  if (!raw.length) return null;
  const xs = raw.map((spot) => spot.x);
  const ys = raw.map((spot) => spot.y);
  const room = pad ?? 48;
  const minSpan = 110;
  let left = Math.min(...xs) - room;
  let right = Math.max(...xs) + room;
  let top = Math.min(...ys) - room;
  let bottom = Math.max(...ys) + room;
  const cx = (left + right) / 2;
  const cy = (top + bottom) / 2;
  if (right - left < minSpan) {
    left = cx - minSpan / 2;
    right = cx + minSpan / 2;
  }
  if (bottom - top < minSpan) {
    top = cy - minSpan / 2;
    bottom = cy + minSpan / 2;
  }
  return {
    left,
    right,
    top,
    bottom,
    cx,
    cy,
    area: (right - left) * (bottom - top),
    points: [
      { x: left, y: top },
      { x: right, y: top },
      { x: right, y: bottom },
      { x: left, y: bottom },
    ],
  };
}

function objectScreenBounds(node, pad) {
  if (!node) return null;
  node.updateWorldMatrix?.(true, true);
  hitBox.setFromObject(node);
  return boundsFromBox(hitBox, pad);
}

function unionScreenBounds(nodes, pad) {
  const camera = orbitControls()?.object;
  if (!camera) return null;
  const live = nodes.filter(Boolean);
  if (!live.length) return null;
  const merged = new THREE.Box3();
  let any = false;
  for (const node of live) {
    node.updateWorldMatrix?.(true, true);
    hitBox.setFromObject(node);
    if (hitBox.isEmpty()) continue;
    if (!any) {
      merged.copy(hitBox);
      any = true;
    } else merged.union(hitBox);
  }
  if (!any) return null;
  return boundsFromBox(merged, pad);
}

function laptopRoot() {
  return sceneNode("Laptop Details") || sceneNode("Laptop") || laptopScreen();
}

function paperMesh() {
  return sceneNode("Clipboard")
    || sceneNode("Resume Paper")
    || sceneNode("Clipboard Paper")
    || sceneNode("Resume");
}

function toolsMesh() {
  return sceneNode("Corkboard Notes and Photos")
    || sceneNode("Corkboard")
    || sceneNode("Cork Panel")
    || sceneNode("Board Item 0");
}

function sofaMesh() {
  return sceneNode("Sofa")
    || sceneNode("Sofa Seat Cushion Mid")
    || sceneNode("Sofa Seat Cushion Puff")
    || sceneNode("Sofa Base")
    || findNamedSofa();
}

function pianoMesh() {
  return sceneNode("Upright Piano")
    || sceneNode("Piano")
    || namedNodes((name) => isPiano(name) && !/^Pn Key/i.test(name))[0]
    || null;
}

function sofaNodes() {
  // Include the parent plus seat parts so raycasts / bounds stay reliable.
  const roots = [
    sceneNode("Sofa"),
    sceneNode("Sofa Seat Cushion Mid"),
    sceneNode("Sofa Seat Cushion Puff"),
    sceneNode("Sofa Seat Front Roll"),
    sceneNode("Sofa Back Cushion Puff"),
    sceneNode("Sofa Arm"),
    sceneNode("Sofa Base"),
  ].filter(Boolean);
  if (roots.length) return [...new Set(roots)];
  const found = namedNodes((name) => isSofa(name) && !/material|glow|light/i.test(name));
  if (found.length <= 1) return found;
  return found.sort((a, b) => sofaNodeArea(b) - sofaNodeArea(a)).slice(0, 8);
}

function sofaNodeArea(node) {
  try {
    node.updateWorldMatrix?.(true, true);
    const size = new THREE.Vector3();
    new THREE.Box3().setFromObject(node).getSize(size);
    return size.x * size.z;
  } catch (error) {
    return 0;
  }
}

function findNamedSofa() {
  return sofaNodes()[0] || null;
}

function toolsNodes() {
  const roots = [
    sceneNode("Corkboard Notes and Photos"),
    sceneNode("Corkboard"),
    sceneNode("Cork Panel"),
    sceneNode("Cork Frame Top"),
    sceneNode("Cork Frame Bottom"),
    sceneNode("Cork Frame Left"),
    sceneNode("Cork Frame Right"),
  ].filter(Boolean);
  if (roots.length) return roots;
  return [
    sceneNode("Board Item 0"),
    sceneNode("Board Item 3"),
    sceneNode("Board Item 6"),
  ].filter(Boolean);
}

function hoverPad(active, fat = 0) {
  return (active ? 96 : 72) + fat;
}

function screenBounds() {
  const pad = hoverPad(hovering);
  return unionScreenBounds([
    laptopScreen(),
    laptopRoot(),
    sceneNode("Laptop"),
    sceneNode("Laptop Base"),
    sceneNode("Laptop Deck"),
    sceneNode("Laptop Details"),
  ], pad) || objectScreenBounds(laptopRoot(), pad);
}

function paperBounds() {
  const pad = hoverPad(paperHovering);
  return unionScreenBounds([
    sceneNode("Clipboard"),
    sceneNode("Resume Paper"),
    sceneNode("Clipboard Paper"),
    sceneNode("Resume"),
  ], pad) || objectScreenBounds(paperMesh(), pad);
}

function toolsBounds() {
  // Slightly fatter pad so corkboard clicks register even near the sticky edges.
  const pad = hoverPad(toolsHovering, 28);
  return unionScreenBounds(toolsNodes(), pad)
    || objectScreenBounds(toolsMesh(), pad);
}

function sofaBounds() {
  // Full sofa for hit-testing; callout placement uses the seat mesh separately.
  const pad = sofaHovering ? 40 : 28;
  return unionScreenBounds(sofaNodes(), pad)
    || objectScreenBounds(sofaMesh(), pad);
}

function sofaCalloutBounds() {
  // Seat cushion keeps the label on the sofa mass (back cushions project up onto the piano wall).
  const seat = sceneNode("Sofa Seat Cushion Mid")
    || sceneNode("Sofa Seat Cushion Puff")
    || sceneNode("Sofa Seat Front Roll");
  return (seat ? objectScreenBounds(seat, 8) : null) || sofaBounds();
}

function pianoBounds() {
  const pad = pianoHovering ? 36 : 24;
  return objectScreenBounds(pianoMesh(), pad);
}

function hitKindName(node) {
  let current = node;
  while (current) {
    const name = current.name || "";
    if (isLaptop(name)) return name;
    if (isPaper(name)) return name;
    if (isTools(name)) return name;
    if (isSofa(name)) return name;
    if (isPiano(name)) return name;
    current = current.parent;
  }
  return node?.name || "";
}

function screenPoints() {
  return screenBounds()?.points || null;
}

function paperPoints() {
  return paperBounds()?.points || null;
}

function facePoints(node, grow) {
  const bounds = objectScreenBounds(node, 0);
  if (!bounds) return null;
  if (!grow || grow === 1) return bounds.points;
  const cx = bounds.cx;
  const cy = bounds.cy;
  return bounds.points.map((spot) => ({
    x: cx + (spot.x - cx) * grow,
    y: cy + (spot.y - cy) * grow,
  }));
}

function pointInBounds(bounds, x, y) {
  if (!bounds) return false;
  return x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
}

function projectWorld(vector) {
  const camera = orbitControls()?.object;
  if (!camera) return null;
  screenPoint.copy(vector);
  screenPoint.project(camera);
  if (screenPoint.z < -1 || screenPoint.z > 1) return null;
  const rect = canvas.getBoundingClientRect();
  return {
    x: (screenPoint.x * 0.5 + 0.5) * rect.width + rect.left,
    y: (-screenPoint.y * 0.5 + 0.5) * rect.height + rect.top,
  };
}

function placeGlow() {
  const show = hovering && !life.dragging && !life.orbiting && !telling;
  if (!show) {
    itemGlow.hidden = true;
    return;
  }
  const screenSpots = facePoints(laptopScreen(), 1);
  if (!screenSpots) {
    itemGlow.hidden = true;
    return;
  }
  const anchor = {
    x: screenSpots.reduce((sum, spot) => sum + spot.x, 0) / screenSpots.length,
    y: screenSpots.reduce((sum, spot) => sum + spot.y, 0) / screenSpots.length,
  };
  const baseSpots = (facePoints(sceneNode("Laptop Base") || sceneNode("Laptop Deck"), 1) || [])
    .filter((spot) => Math.hypot(spot.x - anchor.x, spot.y - anchor.y) < 180);
  const spots = screenSpots.concat(baseSpots);
  const xs = spots.map((spot) => spot.x);
  const ys = spots.map((spot) => spot.y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const width = Math.max(...xs) - left;
  const height = Math.max(...ys) - top;
  const padX = Math.max(28, width * 0.62);
  const padY = Math.max(28, height * 0.72);
  itemGlow.hidden = false;
  itemGlow.style.left = `${left - padX}px`;
  itemGlow.style.top = `${top - padY}px`;
  itemGlow.style.width = `${width + padX * 2}px`;
  itemGlow.style.height = `${height + padY * 2}px`;
}

function paintOutline(edge, bloom, points) {
  const value = points ? points.map((spot) => `${spot.x},${spot.y}`).join(" ") : "";
  edge?.setAttribute("points", value);
  bloom?.setAttribute("points", value);
}

function placeCode(points) {
  const xs = points.map((spot) => spot.x);
  const ys = points.map((spot) => spot.y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const width = Math.max(...xs) - left;
  const height = Math.max(...ys) - top;
  const insetX = width * 0.08;
  const insetY = height * 0.1;
  if (!code) return;
  code.style.left = `${left + insetX}px`;
  code.style.top = `${top + insetY}px`;
  code.style.width = `${Math.max(36, width - insetX * 2)}px`;
  code.style.height = `${Math.max(24, height - insetY * 2)}px`;
  code.style.fontSize = `${Math.max(9, Math.min(13, height * 0.16))}px`;
}

function placeCallout(points) {
  const xs = points.map((spot) => spot.x);
  const ys = points.map((spot) => spot.y);
  const centerX = (Math.min(...xs) + Math.max(...xs)) / 2;
  let centerY = (Math.min(...ys) + Math.max(...ys)) / 2;
  // Nudge up onto the seat/pillows, but stay clear of bottom chrome.
  if (feature.dataset.kind === "chill") {
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);
    centerY = top + (bottom - top) * 0.2 - 8;
    centerY = Math.max(centerY, top + 12);
    centerY = Math.min(centerY, window.innerHeight - 160);
  }
  feature.style.setProperty("--fx", `${centerX}px`);
  feature.style.setProperty("--fy", `${centerY}px`);
  feature.classList.remove("is-linked");
}

function drawTracked() {
  if (trackKind === "resume") {
    const bounds = paperBounds();
    if (!bounds) return null;
    if (!feature.hidden && feature.dataset.kind === "resume") placeCallout(bounds.points);
    return bounds.points;
  }
  if (trackKind === "tools") {
    const bounds = toolsBounds();
    if (!bounds) return null;
    if (!feature.hidden && feature.dataset.kind === "tools") placeCallout(bounds.points);
    return bounds.points;
  }
  if (trackKind === "chill") {
    const bounds = sofaBounds();
    if (!bounds) return null;
    if (!feature.hidden && feature.dataset.kind === "chill") {
      const callout = sofaCalloutBounds();
      placeCallout(callout?.points || bounds.points);
    }
    return bounds.points;
  }
  if (trackKind === "music") {
    const bounds = pianoBounds();
    if (!bounds) return null;
    if (!feature.hidden && feature.dataset.kind === "music") placeCallout(bounds.points);
    return bounds.points;
  }
  const bounds = screenBounds();
  if (!bounds) return null;
  if (!feature.hidden && feature.dataset.kind === "projects") placeCallout(bounds.points);
  return bounds.points;
}

function drawScreen() {
  return drawTracked();
}

function followScreen() {
  if (!tracking) return;
  drawTracked();
  trackTimer = window.setTimeout(followScreen, 32);
}

function startTracking(kind) {
  trackKind = kind || trackKind || "projects";
  if (tracking) {
    drawTracked();
    return;
  }
  tracking = true;
  followScreen();
}

function stopTracking() {
  tracking = false;
  trackKind = "";
  window.clearTimeout(trackTimer);
  screenHot.hidden = true;
}

function nearScreen(x, y) {
  return pointInBounds(screenBounds(), x, y);
}

function nearPaper(x, y) {
  return pointInBounds(paperBounds(), x, y);
}

let stickyTarget = { kind: "", until: 0 };

function deskTargetAt(clientX, clientY) {
  const candidates = [
    { kind: "projects", bounds: screenBounds() },
    { kind: "resume", bounds: paperBounds() },
    { kind: "tools", bounds: toolsBounds() },
    { kind: "chill", bounds: sofaBounds() },
    { kind: "music", bounds: pianoBounds() },
  ].filter((item) => pointInBounds(item.bounds, clientX, clientY));
  if (!candidates.length) {
    if (stickyTarget.kind && performance.now() < stickyTarget.until) return stickyTarget.kind;
    stickyTarget = { kind: "", until: 0 };
    return "";
  }
  candidates.sort((a, b) => {
    const da = Math.hypot(clientX - a.bounds.cx, clientY - a.bounds.cy);
    const db = Math.hypot(clientX - b.bounds.cx, clientY - b.bounds.cy);
    if (Math.abs(da - db) > 18) return da - db;
    return (a.bounds.area || 0) - (b.bounds.area || 0);
  });
  stickyTarget = { kind: candidates[0].kind, until: performance.now() + 260 };
  return candidates[0].kind;
}

function showHoverFeature(kind, label) {
  const fresh = feature.hidden || feature.dataset.kind !== kind;
  feature.dataset.kind = kind;
  document.body.append(feature);
  if (featureLabel.textContent !== label) featureLabel.textContent = label;
  feature.hidden = false;
  if (!fresh) return;
  feature.classList.remove("is-pop");
  void feature.offsetWidth;
  feature.classList.add("is-pop");
}

function anyOverlayOpen() {
  return projects.open || resume.open || chill?.open || musicOpen() || toolsOpen() || screenHot.classList.contains("is-chosen");
}

function hintProjects(over) {
  if (telling || anyOverlayOpen()) return;
  if (!over || pointerDown?.dragged) {
    if (feature.dataset.kind === "projects") hideFeature();
    return;
  }
  showHoverFeature("projects", "Projects Selected");
  startTracking("projects");
}

function hintResume(over) {
  if (telling || anyOverlayOpen()) return;
  if (!over || pointerDown?.dragged) {
    if (feature.dataset.kind === "resume") hideFeature();
    return;
  }
  showHoverFeature("resume", "Resume Selected");
  startTracking("resume");
}

function hintTools(over) {
  if (telling || anyOverlayOpen()) return;
  if (!over || pointerDown?.dragged) {
    if (feature.dataset.kind === "tools") hideFeature();
    return;
  }
  showHoverFeature("tools", "About me");
  startTracking("tools");
}

function hintChill(over) {
  if (telling || anyOverlayOpen()) return;
  if (!over || pointerDown?.dragged) {
    if (feature.dataset.kind === "chill") hideFeature();
    return;
  }
  showHoverFeature("chill", "Chill corner");
  startTracking("chill");
}

function hintMusic(over) {
  if (telling || anyOverlayOpen()) return;
  if (!over || pointerDown?.dragged) {
    if (feature.dataset.kind === "music") hideFeature();
    return;
  }
  showHoverFeature("music", "Music I like");
  startTracking("music");
}

function clearOtherHovers(keep) {
  if (keep !== "laptop" && hovering) {
    hovering = false;
    canvas.classList.remove("is-laptop");
    hintProjects(false);
  }
  if (keep !== "paper" && paperHovering) {
    paperHovering = false;
    canvas.classList.remove("is-paper");
    hintResume(false);
  }
  if (keep !== "tools" && toolsHovering) {
    toolsHovering = false;
    canvas.classList.remove("is-tools");
    hintTools(false);
  }
  if (keep !== "sofa" && sofaHovering) {
    sofaHovering = false;
    canvas.classList.remove("is-sofa");
    hintChill(false);
  }
  if (keep !== "piano" && pianoHovering) {
    pianoHovering = false;
    canvas.classList.remove("is-piano");
    hintMusic(false);
  }
}

function noteLaptopHover(over) {
  if (over) {
    if (hovering && feature.dataset.kind === "projects" && !feature.hidden) {
      startTracking("projects");
      return;
    }
    clearOtherHovers("laptop");
    hovering = true;
    canvas.classList.add("is-laptop");
    hintProjects(true);
    return;
  }
  if (!hovering) return;
  hovering = false;
  canvas.classList.remove("is-laptop");
  hintProjects(false);
  if (!screenHot.classList.contains("is-chosen") && !paperHovering && !toolsHovering && !sofaHovering && !pianoHovering) stopTracking();
}

function notePaperHover(over) {
  if (over) {
    if (paperHovering && feature.dataset.kind === "resume" && !feature.hidden) {
      startTracking("resume");
      return;
    }
    clearOtherHovers("paper");
    paperHovering = true;
    canvas.classList.add("is-paper");
    hintResume(true);
    return;
  }
  if (!paperHovering) return;
  paperHovering = false;
  canvas.classList.remove("is-paper");
  hintResume(false);
  if (!screenHot.classList.contains("is-chosen") && !hovering && !toolsHovering && !sofaHovering && !pianoHovering) stopTracking();
}

function noteToolsHover(over) {
  if (over) {
    if (toolsHovering && feature.dataset.kind === "tools" && !feature.hidden) {
      startTracking("tools");
      return;
    }
    clearOtherHovers("tools");
    toolsHovering = true;
    canvas.classList.add("is-tools");
    hintTools(true);
    return;
  }
  if (!toolsHovering) return;
  toolsHovering = false;
  canvas.classList.remove("is-tools");
  hintTools(false);
  if (!screenHot.classList.contains("is-chosen") && !hovering && !paperHovering && !sofaHovering && !pianoHovering) stopTracking();
}

function noteSofaHover(over) {
  if (over) {
    if (sofaHovering && feature.dataset.kind === "chill" && !feature.hidden) {
      startTracking("chill");
      return;
    }
    clearOtherHovers("sofa");
    sofaHovering = true;
    canvas.classList.add("is-sofa");
    hintChill(true);
    startTracking("chill");
    return;
  }
  if (!sofaHovering) return;
  sofaHovering = false;
  canvas.classList.remove("is-sofa");
  hintChill(false);
  if (!screenHot.classList.contains("is-chosen") && !hovering && !paperHovering && !toolsHovering && !pianoHovering) stopTracking();
}

function notePianoHover(over) {
  if (over) {
    if (pianoHovering && feature.dataset.kind === "music" && !feature.hidden) {
      startTracking("music");
      return;
    }
    clearOtherHovers("piano");
    pianoHovering = true;
    canvas.classList.add("is-piano");
    hintMusic(true);
    startTracking("music");
    return;
  }
  if (!pianoHovering) return;
  pianoHovering = false;
  canvas.classList.remove("is-piano");
  hintMusic(false);
  if (!screenHot.classList.contains("is-chosen") && !hovering && !paperHovering && !toolsHovering && !sofaHovering) stopTracking();
}

function openPickSides(roots) {
  for (const root of roots) {
    root.traverse?.((node) => {
      const material = node.material;
      if (!material) return;
      const layers = Array.isArray(material) ? material : [material];
      for (const layer of layers) layer.side = THREE.DoubleSide;
    });
  }
}

const hoverRay = new THREE.Raycaster();
let pickSidesReady = false;
let pointerDown = null;
let armedDesk = "";
let lastPointer = { x: 0, y: 0, on: false };

function readDeskHover(clientX, clientY) {
  const camera = orbitControls()?.object;
  const roots = lifeRoots();
  if (!camera) {
    return {
      overLaptop: false,
      overPaper: false,
      overTools: false,
      overSofa: false,
      overPiano: false,
      name: "",
      hit: null,
    };
  }
  camera.updateMatrixWorld?.(true);
  if (roots.length && !pickSidesReady) {
    openPickSides(roots);
    pickSidesReady = true;
  }
  const rect = canvas.getBoundingClientRect();
  let hit = null;
  let name = "";
  if (roots.length) {
    hoverRay.setFromCamera({
      x: ((clientX - rect.left) / rect.width) * 2 - 1,
      y: -((clientY - rect.top) / rect.height) * 2 + 1,
    }, camera);
    const hits = hoverRay.intersectObjects(roots, true);
    for (const candidate of hits) {
      const kindName = hitKindName(candidate.object);
      if (isLaptop(kindName) || isPaper(kindName) || isTools(kindName) || isSofa(kindName) || isPiano(kindName)) {
        hit = candidate;
        name = kindName;
        break;
      }
    }
    if (!hit && hits[0]) {
      hit = hits[0];
      name = hitKindName(hit.object);
    }
  }
  // Prefer a direct mesh hit when the pointer is clearly on an object,
  // then fall back to padded screen bounds (with sticky grace).
  let target = "";
  if (isLaptop(name)) target = "projects";
  else if (isPaper(name)) target = "resume";
  else if (isTools(name)) target = "tools";
  else if (isSofa(name)) target = "chill";
  else if (isPiano(name)) target = "music";
  if (!target) target = deskTargetAt(clientX, clientY);
  else stickyTarget = { kind: target, until: performance.now() + 260 };
  const overLaptop = target === "projects";
  const overPaper = target === "resume";
  const overTools = target === "tools";
  const overSofa = target === "chill";
  const overPiano = target === "music";
  return { overLaptop, overPaper, overTools, overSofa, overPiano, name, hit };
}

function applyDeskHover(clientX, clientY) {
  const { overLaptop, overPaper, overTools, overSofa, overPiano, name, hit } = readDeskHover(clientX, clientY);
  noteLaptopHover(overLaptop);
  notePaperHover(overPaper);
  noteToolsHover(overTools);
  noteSofaHover(overSofa);
  notePianoHover(overPiano);
  const focusName = overLaptop
    ? (name || "Laptop")
    : overPaper
      ? (name || "Clipboard")
      : overTools
        ? (name || "Corkboard")
        : overSofa
          ? (name || "Sofa")
          : overPiano
            ? (name || "Upright Piano")
            : "";
  const focusNode = hit?.object
    || (overTools ? toolsMesh()
      : overPaper ? paperMesh()
        : overLaptop ? laptopRoot()
          : overSofa ? sofaMesh()
            : overPiano ? pianoMesh()
              : null);
  noteLifeHover(focusName, focusName ? focusNode : null);
  return { overLaptop, overPaper, overTools, overSofa, overPiano, name };
}

canvas.addEventListener("pointermove", (event) => {
  life.orbiting = false;
  lastPointer = { x: event.clientX, y: event.clientY, on: true };
  if (pointerDown) {
    const moved = Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y);
    if (moved > 6) {
      pointerDown.dragged = true;
      life.dragging = true;
    }
  }
  if (telling || !sceneReady) return;
  // Keep Selected alive while orbiting; only suppress the label during an active drag gesture.
  if (pointerDown?.dragged) {
    if (!projects.open && !screenHot.classList.contains("is-chosen")) hideFeature();
    return;
  }
  applyDeskHover(event.clientX, event.clientY);
});

canvas.addEventListener("pointerleave", () => {
  lastPointer.on = false;
  stickyTarget = { kind: "", until: 0 };
  noteLaptopHover(false);
  notePaperHover(false);
  noteToolsHover(false);
  noteSofaHover(false);
  notePianoHover(false);
  noteLifeHover("", null);
});
canvas.addEventListener("pointerdown", (event) => {
  releaseFocus();
  pointerDown = { x: event.clientX, y: event.clientY, dragged: false };
  life.dragging = false;
  lastPointer = { x: event.clientX, y: event.clientY, on: true };
  if (telling || !sceneReady) {
    armedDesk = "";
    return;
  }
  // Prefer the live hit under the cursor — a stale callout pill used to steal clicks.
  const hover = applyDeskHover(event.clientX, event.clientY);
  armedDesk = hover.overTools
    ? "tools"
    : hover.overPaper
      ? "resume"
      : hover.overLaptop
        ? "projects"
        : hover.overSofa
          ? "chill"
          : hover.overPiano
            ? "music"
            : (!feature.hidden && feature.dataset.kind) || "";
  // Open on press (Spline often misses sofa mesh events; corkboard/laptop use mouseDown).
  if (armedDesk === "chill") openChill();
  else if (armedDesk === "tools") openTools();
  else if (armedDesk === "projects") openLaptop();
  else if (armedDesk === "resume") openResume();
  else if (armedDesk === "music") openMusic();
});
window.addEventListener("pointerup", (event) => {
  const travel = pointerDown
    ? Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y)
    : 999;
  const tap = pointerDown && !pointerDown.dragged && travel <= 14;
  const softTap = pointerDown && travel <= 28 && !!armedDesk;
  const at = pointerDown;
  const target = armedDesk;
  pointerDown = null;
  armedDesk = "";
  life.dragging = false;
  life.orbiting = false;
  if (telling || !sceneReady) return;
  // Re-entry guards no-op if pointerdown already opened the feature.
  if ((tap || softTap) && at) {
    const hover = readDeskHover(at.x, at.y);
    const kind = target
      || (hover.overTools
        ? "tools"
        : hover.overPaper
          ? "resume"
          : hover.overLaptop
            ? "projects"
            : hover.overSofa
              ? "chill"
              : hover.overPiano
                ? "music"
                : "");
    if (kind === "projects") openLaptop();
    else if (kind === "resume") openResume();
    else if (kind === "tools") openTools();
    else if (kind === "chill") openChill();
    else if (kind === "music") openMusic();
    else if ((hover.name || "").startsWith("Pn Key")) {
      const hit = hover.hit || hoverRay.intersectObjects(lifeRoots(), true)[0];
      if (hit?.object) pressPiano(hit.object);
    }
  }
  lastPointer = { x: event.clientX, y: event.clientY, on: true };
  applyDeskHover(event.clientX, event.clientY);
});

const life = {
  puffs: [],
  motes: [],
  pools: [],
  arcs: [],
  halos: [],
  lifts: [],
  pins: [],
  glints: [],
  pop: 0,
  orbiting: false,
  zooming: false,
  zoomFrom: null,
  pressed: [],
  pendulums: [],
  hoverName: "",
  focus: 0,
  focusBase: null,
  focusAim: new THREE.Vector3(),
  dragging: false,
  rim: null,
};
const glowRest = new Map();
const lifePoint = new THREE.Vector3();
const lifeSize = new THREE.Vector3();

function captureGlowRest() {
  glowRest.clear();
  app._scene?.traverse?.((node) => {
    if (!node.isLight) return;
    if (node.name === "Floor Lamp Glow" || node.name === "Lamp Glow") {
      glowRest.set(node.uuid, { node, intensity: node.intensity });
    }
  });
}

function lifeRoots() {
  const roots = [
    ...sofaNodes(),
    sceneNode("Laptop"),
    sceneNode("Laptop Details"),
    sceneNode("Sketchbook Details"),
    sceneNode("Clipboard"),
    sceneNode("Corkboard Notes and Photos"),
    sceneNode("Corkboard"),
    sceneNode("Cork Panel"),
    sceneNode("Upright Piano"),
  ].filter(Boolean);
  // Deduplicate in case sofaNodes overlaps named roots.
  return [...new Set(roots)];
}

function noteLifeHover(name, node) {
  const lift = isLaptop(name) || name.startsWith("Sketch") || isPaper(name) || isTools(name);
  life.hoverName = lift ? name : "";
  canvas.classList.toggle("is-piano", isPiano(name) || name.startsWith("Pn Key"));
  if (lift && node) node.getWorldPosition(life.focusAim);
}

function namedNodes(test) {
  const found = [];
  app._scene?.traverse?.((node) => {
    if (node !== app._scene && test(node.name || "")) found.push(node);
  });
  return found;
}

const swingAxis = new THREE.Vector3();
const swingSpin = new THREE.Quaternion();

function bindPendulum(nodes, pivot, axis, speed, amp) {
  if (!pivot || !nodes.length) return;
  pivot.updateWorldMatrix?.(true, true);
  const origin = new THREE.Vector3();
  pivot.getWorldPosition(origin);
  const parts = [];
  for (const node of nodes) {
    if (!node?.parent || node === pivot) continue;
    node.updateWorldMatrix?.(true, false);
    const offset = new THREE.Vector3();
    node.getWorldPosition(offset).sub(origin);
    if (offset.length() > 420 || offset.length() < 0.5) continue;
    parts.push({
      node,
      offset,
      restQuat: node.quaternion.clone(),
    });
  }
  if (parts.length < 2) return;
  life.pendulums.push({ origin, parts, axis, speed, amp });
}

function rememberLift(node, kind) {
  if (!node) return;
  const box = new THREE.Box3().setFromObject(node);
  box.getSize(lifeSize);
  life.lifts.push({
    node,
    kind,
    rest: node.position.y,
    rise: kind === "laptop" ? Math.min(220, Math.max(140, lifeSize.y * 0.45)) : Math.min(8, Math.max(2.5, lifeSize.y * 0.03)),
    mix: 0,
  });
}

function softTexture() {
  const board = document.createElement("canvas");
  board.width = 64;
  board.height = 64;
  const ink = board.getContext("2d");
  const wash = ink.createRadialGradient(32, 32, 2, 32, 32, 30);
  wash.addColorStop(0, "rgba(255, 246, 232, 0.95)");
  wash.addColorStop(1, "rgba(255, 246, 232, 0)");
  ink.fillStyle = wash;
  ink.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(board);
  if (THREE.SRGBColorSpace) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function puffMaterial(tint) {
  return new THREE.MeshBasicMaterial({
    map: softTexture(),
    color: tint,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    side: THREE.DoubleSide,
    toneMapped: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.2,
  });
}

function faceCamera(mesh) {
  const camera = orbitControls()?.object;
  if (camera) mesh.quaternion.copy(camera.quaternion);
}

function haloTexture() {
  const board = document.createElement("canvas");
  board.width = 128;
  board.height = 128;
  const ink = board.getContext("2d");
  const wash = ink.createRadialGradient(64, 64, 8, 64, 64, 64);
  wash.addColorStop(0, "rgba(255, 210, 120, 0)");
  wash.addColorStop(0.34, "rgba(255, 186, 70, 0)");
  wash.addColorStop(0.58, "rgba(255, 168, 48, 0.35)");
  wash.addColorStop(0.74, "rgba(255, 214, 120, 0.95)");
  wash.addColorStop(0.88, "rgba(255, 140, 40, 0.28)");
  wash.addColorStop(1, "rgba(255, 120, 20, 0)");
  ink.fillStyle = wash;
  ink.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(board);
  if (THREE.SRGBColorSpace) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const haloSpot = new THREE.Vector3();

function addHalo(mesh) {
  if (!mesh) return;
  mesh.updateWorldMatrix?.(true, true);
  const box = new THREE.Box3().setFromObject(mesh);
  if (box.isEmpty()) return;
  box.getSize(lifeSize);
  const dims = [lifeSize.x, lifeSize.y, lifeSize.z].sort((a, b) => b - a);
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(dims[0] * 2.15, Math.max(dims[1], dims[0] * 0.7) * 1.85),
    new THREE.MeshBasicMaterial({
      map: haloTexture(),
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: THREE.DoubleSide,
      toneMapped: false,
      blending: THREE.AdditiveBlending,
      opacity: 0,
    })
  );
  halo.userData.host = mesh;
  halo.userData.push = Math.max(dims[2] * 0.6, 36);
  halo.renderOrder = 4;
  halo.raycast = () => {};
  halo.frustumCulled = false;
  halo.layers.enableAll();
  (app._scene.activePage || app._scene).add(halo);
  life.halos.push(halo);
}

function placeHalo(halo) {
  const camera = orbitControls()?.object;
  const host = halo.userData.host;
  if (!camera || !host) return;
  host.getWorldPosition(halo.position);
  haloSpot.copy(halo.position).sub(camera.position);
  const dist = haloSpot.length() || 1;
  halo.position.addScaledVector(haloSpot, halo.userData.push / dist);
  halo.quaternion.copy(camera.quaternion);
}

function makeWisp(width, height, tint) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), puffMaterial(tint));
  mesh.raycast = () => {};
  mesh.renderOrder = 8;
  mesh.frustumCulled = false;
  return mesh;
}

function steamFrom(node, count, tint) {
  if (!node) return;
  node.updateWorldMatrix?.(true, true);
  const box = new THREE.Box3().setFromObject(node);
  if (box.isEmpty()) return;
  box.getCenter(lifePoint);
  box.getSize(lifeSize);
  const top = lifePoint.clone();
  top.y = box.max.y + lifeSize.y * 0.08;
  for (let index = 0; index < count; index += 1) {
    const scale = Math.max(lifeSize.x * 2.4, 72);
    const sprite = makeWisp(scale, scale * 1.7, tint);
    app._scene.add(sprite);
    life.puffs.push({
      sprite,
      top,
      phase: index / count,
      curl: index * 1.7,
      height: Math.max(lifeSize.y * 4.2, 150),
      spread: Math.max(lifeSize.x * 1.4, 28),
    });
  }
}

function motesNear(node, count) {
  if (!node) return;
  node.updateWorldMatrix?.(true, true);
  const box = new THREE.Box3().setFromObject(node);
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  if (box.isEmpty()) {
    node.getWorldPosition(center);
    size.set(36, 48, 36);
  } else {
    box.getCenter(center);
    box.getSize(size);
  }
  for (let index = 0; index < count; index += 1) {
    const scale = Math.max(size.x * 0.12, 18);
    const tones = [0x7ec8ff, 0xf0a0d4, 0xffc56a, 0xfff1c4];
    const sprite = makeWisp(scale, scale, tones[index % tones.length]);
    app._scene.add(sprite);
    life.motes.push({
      sprite,
      center,
      size,
      phase: index * 1.3,
      speed: 0.35 + (index % 4) * 0.12,
    });
  }
}

function lampPool(node) {
  if (!node) return;
  node.updateWorldMatrix?.(true, true);
  const box = new THREE.Box3().setFromObject(node);
  if (box.isEmpty()) return;
  box.getCenter(lifePoint);
  box.getSize(lifeSize);
  const radius = Math.max(lifeSize.x, lifeSize.z) * 0.42;
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(Math.min(radius, 90), 28),
    new THREE.MeshBasicMaterial({
      color: 0xffc56a,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
      blending: THREE.AdditiveBlending,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(lifePoint.x, box.min.y + 1.2, lifePoint.z);
  mesh.raycast = () => {};
  mesh.renderOrder = 1;
  app._scene.add(mesh);
  life.pools.push(mesh);
}

function pressPiano(node) {
  if (!node?.rotation || reduce) return;
  if (node.userData.keyRestX == null) node.userData.keyRestX = node.rotation.x;
  node.userData.keyUntil = performance.now() + 180;
  if (!life.pressed.includes(node)) life.pressed.push(node);
  if (life.arcs.length > 12) return;
  node.updateWorldMatrix?.(true, true);
  const box = new THREE.Box3().setFromObject(node);
  box.getCenter(lifePoint);
  box.getSize(lifeSize);
  const span = Math.max(lifeSize.x, lifeSize.z, 6);
  const rise = Math.max(lifeSize.y * 8, span * 4.2, 34);
  const tones = [0x7ec8ff, 0xf0a0d4, 0xffc56a];
  for (let index = 0; index < 3; index += 1) {
    const lean = (index - 1) * span * 1.6;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(lifePoint.x, box.max.y + 1, lifePoint.z),
      new THREE.Vector3(lifePoint.x + lean * 0.45, box.max.y + rise * 0.55, lifePoint.z + span),
      new THREE.Vector3(lifePoint.x + lean, box.max.y + rise, lifePoint.z + span * 0.3)
    );
    const radius = Math.max(span * 0.16, 1.6);
    const meshes = [radius * 3.4, radius * 0.7].map((thickness, layer) => {
      const mesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 14, thickness, 6, false),
        new THREE.MeshBasicMaterial({
          color: tones[index],
          transparent: true,
          opacity: layer === 0 ? 0.28 : 0.85,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          toneMapped: false,
        })
      );
      mesh.userData.peak = layer === 0 ? 0.28 : 0.85;
      mesh.raycast = () => {};
      mesh.renderOrder = 5;
      app._scene.add(mesh);
      return mesh;
    });
    life.arcs.push({ meshes, born: performance.now(), span: 1100 + index * 160 });
    life.glints.push({
      a: curve.v0.clone(),
      b: curve.v1.clone(),
      c: curve.v2.clone(),
      born: performance.now(),
      span: 1100 + index * 160,
      color: ["#7ec8ff", "#f0a0d4", "#ffc56a"][index],
    });
  }
}

function pinNeon(sprite, kind) {
  const dot = document.createElement("i");
  dot.className = kind;
  dot.style.color = `#${sprite.material.color.getHexString()}`;
  document.querySelector("[data-neon]").append(dot);
  life.pins.push({ sprite, dot });
}

function stepLife(now, dt) {
  const t = now / 1000;
  for (const puff of life.puffs) {
    puff.phase = (puff.phase + dt * 0.28) % 1;
    const curl = Math.sin(puff.phase * 3.1 + puff.curl);
    puff.sprite.position.set(
      puff.top.x + curl * puff.spread * puff.phase,
      puff.top.y + puff.phase * puff.height,
      puff.top.z + Math.cos(t * 0.8 + puff.curl) * puff.spread * 0.35
    );
    puff.sprite.material.opacity = Math.sin(puff.phase * Math.PI) * 0.4;
    faceCamera(puff.sprite);
  }
  for (const mote of life.motes) {
    const angle = t * mote.speed + mote.phase;
    mote.sprite.position.set(
      mote.center.x + Math.sin(angle) * mote.size.x * 0.55,
      mote.center.y + Math.sin(angle * 0.7) * mote.size.y * 0.28,
      mote.center.z + Math.cos(angle * 0.8) * Math.max(mote.size.z, 12) * 0.35
    );
    mote.sprite.material.opacity = 0.45 + Math.sin(angle * 1.4) * 0.28;
    faceCamera(mote.sprite);
  }
  life.pools.forEach((pool, index) => {
    pool.material.opacity = 0.18 + Math.sin(t * 0.9 + index) * 0.08;
  });
  let glowIndex = 0;
  for (const item of glowRest.values()) {
    item.node.intensity = item.intensity * (1 + Math.sin(t * 1.05 + glowIndex) * 0.2);
    glowIndex += 1;
  }
  const sunMote = sceneNode("SUN Mote");
  if (sunMote?.userData?.restY != null) {
    sunMote.position.y = sunMote.userData.restY + Math.sin(t * 0.8) * 14;
  }
  for (const pendulum of life.pendulums) {
    const angle = Math.sin(t * pendulum.speed) * pendulum.amp;
    swingSpin.setFromAxisAngle(pendulum.axis, angle);
    for (const part of pendulum.parts) {
      lifePoint.copy(part.offset).applyQuaternion(swingSpin).add(pendulum.origin);
      part.node.parent.updateWorldMatrix?.(true, false);
      part.node.parent.worldToLocal(lifePoint);
      part.node.position.copy(lifePoint);
      part.node.quaternion.copy(part.restQuat);
      part.node.rotateOnAxis(pendulum.axis, angle);
    }
  }
  for (const item of life.lifts) {
    const on = item.kind === "laptop"
      ? life.pop
      : (item.kind === "sketch" && life.hoverName.startsWith("Sketch"))
        || (item.kind === "paper" && isPaper(life.hoverName));
    item.mix += ((on ? 1 : 0) - item.mix) * Math.min(1, dt * (item.kind === "laptop" ? 3.4 : 4));
    const overshoot = item.kind === "laptop" ? Math.sin(Math.min(1, item.mix) * Math.PI) * item.rise * 0.16 : 0;
    item.node.position.y = item.rest + item.mix * item.rise + overshoot;
  }
  for (let index = life.pressed.length - 1; index >= 0; index -= 1) {
    const key = life.pressed[index];
    if (now < key.userData.keyUntil) key.rotation.x = key.userData.keyRestX + 0.08;
    else {
      key.rotation.x = key.userData.keyRestX;
      life.pressed.splice(index, 1);
    }
  }
  for (let index = life.arcs.length - 1; index >= 0; index -= 1) {
    const arc = life.arcs[index];
    const age = (now - arc.born) / arc.span;
    if (age >= 1) {
      for (const mesh of arc.meshes) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      life.arcs.splice(index, 1);
      continue;
    }
    const wave = Math.sin(age * Math.PI);
    for (const mesh of arc.meshes) {
      mesh.position.y = wave * 10;
      mesh.material.opacity = wave * mesh.userData.peak;
    }
  }
  stepFocus(dt);
  // Re-test Selected every frame so orbiting under a still cursor still works.
  if (lastPointer.on && !telling && !pointerDown?.dragged && !projects.open && !resume.open && !chill?.open && !musicOpen() && !toolsOpen()) {
    applyDeskHover(lastPointer.x, lastPointer.y);
  } else if (tracking && !feature.hidden) {
    drawTracked();
  }
}

function releaseFocus() {
  // Only restore the pre-hover framing when we're idle — never while zooming
  // into a feature, or the sit / corkboard move gets yanked back home.
  const orbit = orbitControls();
  if (life.focusBase && orbit?.spherical && !life.zooming && !life.zoomFrom
    && !projects?.open && !resume?.open && !chill?.open && !musicOpen() && !toolsOpen()) {
    orbit.spherical.radius = life.focusBase.radius;
    orbit.target.copy(life.focusBase.target);
    orbit.update?.();
    orbit.sphericalDelta?.set?.(0, 0, 0);
  }
  life.focus = 0;
  life.focusBase = null;
}

function stepFocus(dt) {
  if (life.zooming) return;
  const orbit = orbitControls();
  if (!orbit?.spherical || telling || life.dragging || projects.open || resume.open || chill?.open || musicOpen() || toolsOpen()) {
    releaseFocus();
    return;
  }
  const want = life.hoverName ? 1 : 0;
  life.focus += (want - life.focus) * Math.min(1, dt * 2.4);
  if (life.focus < 0.004) {
    releaseFocus();
    return;
  }
  if (!life.focusBase) {
    life.focusBase = {
      radius: orbit.spherical.radius,
      target: orbit.target.clone(),
    };
  }
  const close = 1 - life.focus * 0.03;
  orbit.spherical.radius = life.focusBase.radius * close;
  orbit.target.lerpVectors(life.focusBase.target, life.focusAim, life.focus * 0.03);
  orbit.update?.();
  orbit.sphericalDelta?.set?.(0, 0, 0);
}

function beginLife() {
  if (reduce || life.started) return;
  life.started = true;
  lampPool(sceneNode("Floor Lamp"));
  lampPool(sceneNode("Desk Lamp"));
  const sunMote = sceneNode("SUN Mote");
  if (sunMote) sunMote.userData.restY = sunMote.position.y;
  swingAxis.set(0, 0, 1);
  bindPendulum(namedNodes((name) => name.startsWith("Mac ")), sceneNode("Mac Hook"), swingAxis.clone(), 0.7, 0.22);
  swingAxis.set(0.15, 0, 1).normalize();
  bindPendulum(
    namedNodes((name) => name.startsWith("SFP ") || name === "bloom"),
    sceneNode("SFP Pot Body"),
    swingAxis.clone(),
    0.45,
    0.18
  );
  const screen = laptopScreen();
  const laptop = sceneNode("Laptop");
  const liftNode = laptop && screen && laptop.getObjectByProperty("uuid", screen.uuid)
    ? laptop
    : sceneNode("Laptop Details") || laptop || screen;
  rememberLift(liftNode, "laptop");
  rememberLift(sceneNode("Sketchbook Details"), "sketch");
  rememberLift(sceneNode("Clipboard"), "paper");
  captureGlowRest();
  let last = performance.now();
  const frame = () => {
    life.timer = window.setTimeout(frame, 32);
    if (!sceneReady) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    stepLife(now, dt);
    app.requestRender?.();
  };
  life.timer = window.setTimeout(frame, 32);
}

try {
  await app.load("./assets/workbench.splinecode?v=clicks");
  sceneReady = true;
  rememberDayLights();
  let saved = null;
  try { saved = localStorage.getItem("workbench-theme"); } catch (error) { /* private mode */ }
  if (saved === "dark" || saved === "sunset") setTheme(saved);
  else paintWindow("light");
  beginLife();
  telling = true;
  skip.hidden = false;
  document.body.classList.add("is-intro");
  loader.hidden = true;
  introTimer = window.setTimeout(() => {
    try {
      beginIntro();
    } catch (error) {
      console.error(error);
      releaseIntro();
    }
  }, 2200);
} catch (error) {
  loader.textContent = "The desk did not load.";
  releaseIntro();
  console.error(error);
}
