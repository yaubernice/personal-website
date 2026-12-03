// Doodle wall.
// createFlood, createHistory, and simplifyStroke are the algorithms.
// mountDoodle only connects them to the page.

const TOLERANCE = 48;
const HISTORY_LIMIT = 12;

// Swatches are the sketch hues, darkened so they read on the page.
const SWATCHES = [
  { name: "Ink", hex: "#2c2825" },
  { name: "Clay", hex: "#c86b4a" },
  { name: "Rose", hex: "#b85a74" },
  { name: "Pine", hex: "#3e7d68" },
  { name: "Wood", hex: "#8d5b3c" },
  { name: "Paper", hex: "#fbf8f2" },
];

function hexToRgba(hex) {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255, 255];
}

function sameColour(data, offset, rgba, tolerance) {
  return Math.abs(data[offset] - rgba[0]) <= tolerance
    && Math.abs(data[offset + 1] - rgba[1]) <= tolerance
    && Math.abs(data[offset + 2] - rgba[2]) <= tolerance
    && Math.abs(data[offset + 3] - rgba[3]) <= tolerance;
}

// Iterative flood fill over a bitmap.
// `imageData` is { data, width, height }. data is a Uint8ClampedArray, RGBA.
// The walk is 4-connected breadth-first search. Calling it never recurses:
// the queue is one Int32Array and a read index, so a large fill cannot
// blow the call stack, and shift() never has to slide the whole array.
// A pixel matches when every channel is within `tolerance` of the clicked
// pixel. That is what stops the fill on a soft pencil edge.
export function createFlood(imageData, x, y, fill, tolerance) {
  const { data, width, height } = imageData;
  const px = x | 0;
  const py = y | 0;
  const queue = new Int32Array(width * height);
  const visited = new Uint8Array(width * height);
  // Pixels shown as the moving ring until the next step settles them.
  const frontier = [];
  let head = 0;
  let tail = 0;
  let finished = true;
  let origin = fill;

  if (px >= 0 && py >= 0 && px < width && py < height) {
    const start = py * width + px;
    origin = [
      data[start * 4],
      data[start * 4 + 1],
      data[start * 4 + 2],
      data[start * 4 + 3],
    ];
    // Clicking paint that is already this colour is not an action.
    if (!sameColour(data, start * 4, fill, tolerance)) {
      queue[tail++] = start;
      visited[start] = 1;
      finished = false;
    }
  }

  function write(index, rgba) {
    const offset = index * 4;
    data[offset] = rgba[0];
    data[offset + 1] = rgba[1];
    data[offset + 2] = rgba[2];
    data[offset + 3] = rgba[3];
  }

  function tryEnqueue(index) {
    if (index < 0 || index >= visited.length || visited[index]) return;
    if (!sameColour(data, index * 4, origin, tolerance)) return;
    visited[index] = 1;
    queue[tail++] = index;
  }

  function step(budget, frontierColour) {
    for (let i = 0; i < frontier.length; i++) write(frontier[i], fill);
    frontier.length = 0;

    let count = 0;
    while (head < tail && count < budget) {
      const index = queue[head++];
      write(index, frontierColour);
      frontier.push(index);

      const column = index % width;
      const row = (index / width) | 0;
      if (column > 0) tryEnqueue(index - 1);
      if (column + 1 < width) tryEnqueue(index + 1);
      if (row > 0) tryEnqueue(index - width);
      if (row + 1 < height) tryEnqueue(index + width);
      count++;
    }

    if (head >= tail) {
      for (let i = 0; i < frontier.length; i++) write(frontier[i], fill);
      frontier.length = 0;
      finished = true;
    }
    return count;
  }

  function finish() {
    while (!finished) step(width * height || 1, fill);
  }

  return {
    queueSize() {
      return tail - head;
    },
    done() {
      return finished;
    },
    step,
    finish,
  };
}

// Ramer–Douglas–Peucker, with an explicit stack of spans instead of recursion.
// A point stays only when its distance to the line through the span's ends
// is greater than epsilon. Distance is to that infinite line, which is the
// original definition: clamping to the segment would keep bends it drops.
export function simplifyStroke(points, epsilon) {
  const count = points.length;
  if (count < 3) return points.slice();

  const keep = new Uint8Array(count);
  keep[0] = 1;
  keep[count - 1] = 1;
  const spans = [[0, count - 1]];
  const limit = epsilon * epsilon;

  while (spans.length) {
    const [start, end] = spans.pop();
    let farthest = -1;
    let maxDistance = limit;
    const from = points[start];
    const to = points[end];
    for (let i = start + 1; i < end; i++) {
      const distance = distanceToLineSquared(points[i], from, to);
      if (distance > maxDistance) {
        maxDistance = distance;
        farthest = i;
      }
    }
    if (farthest !== -1) {
      keep[farthest] = 1;
      spans.push([start, farthest], [farthest, end]);
    }
  }

  const simplified = [];
  for (let i = 0; i < count; i++) {
    if (keep[i]) simplified.push(points[i]);
  }
  return simplified;
}

function distanceToLineSquared(point, from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) {
    const ox = point.x - from.x;
    const oy = point.y - from.y;
    return ox * ox + oy * oy;
  }
  const t = ((point.x - from.x) * dx + (point.y - from.y) * dy) / lengthSquared;
  const nearestX = from.x + t * dx;
  const nearestY = from.y + t * dy;
  const ox = point.x - nearestX;
  const oy = point.y - nearestY;
  return ox * ox + oy * oy;
}

// Two stacks of bitmaps. `commit` is a finished action: it keeps the bitmap
// from before that action and drops the redo future. undo/redo only move
// the current bitmap from one stack to the other.
export function createHistory(limit) {
  const undoStack = [];
  const redoStack = [];

  return {
    undoDepth() {
      return undoStack.length;
    },
    redoDepth() {
      return redoStack.length;
    },
    clear() {
      undoStack.length = 0;
      redoStack.length = 0;
    },
    commit(before) {
      undoStack.push(before);
      if (undoStack.length > limit) undoStack.shift();
      redoStack.length = 0;
    },
    undo(current) {
      if (undoStack.length === 0) return null;
      redoStack.push(current);
      return undoStack.pop();
    },
    redo(current) {
      if (redoStack.length === 0) return null;
      undoStack.push(current);
      return redoStack.pop();
    },
  };
}

export function mountDoodle(root) {
  const canvas = root.querySelector("canvas");
  const status = root.querySelector("[data-status]");
  const live = root.querySelector("[data-live]");
  const how = root.querySelector("[data-how]");
  const howToggle = root.querySelector("[data-how-toggle]");
  const smoothToggle = root.querySelector("[data-smooth]");
  const undoButton = root.querySelector('[data-action="undo"]');
  const redoButton = root.querySelector('[data-action="redo"]');
  const clearButton = root.querySelector('[data-action="clear"]');
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  const history = createHistory(HISTORY_LIMIT);
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  let selectedHex = SWATCHES[0].hex;
  let selectedRgba = hexToRgba(selectedHex);
  let drawing = false;
  let strokePoints = [];
  let strokeBefore = null;
  let strokeHex = selectedHex;
  let fillRun = null;
  let fillBefore = null;
  let fillFrame = 0;
  let fillToken = 0;
  let fillExpanded = 0;
  let sized = false;

  buildSwatches();
  setTool("pencil");
  fitCanvas();
  updateStatus(0);

  new ResizeObserver(() => fitCanvas()).observe(canvas);

  for (const button of root.querySelectorAll("[data-tool]")) {
    button.addEventListener("click", () => setTool(button.dataset.tool));
  }
  undoButton.addEventListener("click", onUndo);
  redoButton.addEventListener("click", onRedo);
  clearButton.addEventListener("click", onClear);
  howToggle.addEventListener("change", () => {
    const open = howToggle.checked;
    how.hidden = !open;
    howToggle.setAttribute("aria-expanded", open ? "true" : "false");
  });

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  canvas.addEventListener("lostpointercapture", onPointerUp);

  window.addEventListener("keydown", (event) => {
    if (!(event.metaKey || event.ctrlKey)) return;
    const key = event.key.toLowerCase();
    if (key === "z" && event.shiftKey) {
      event.preventDefault();
      onRedo();
    } else if (key === "z") {
      event.preventDefault();
      onUndo();
    } else if (key === "y") {
      event.preventDefault();
      onRedo();
    }
  });

  function buildSwatches() {
    const group = root.querySelector("[data-swatches]");
    for (const paint of SWATCHES) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "swatch";
      button.dataset.paint = paint.hex;
      button.setAttribute("aria-label", paint.name);
      button.setAttribute("aria-pressed", paint.hex === selectedHex ? "true" : "false");
      button.style.backgroundColor = paint.hex;
      button.addEventListener("click", () => selectPaint(paint.hex));
      group.appendChild(button);
    }
  }

  function selectPaint(hex) {
    selectedHex = hex;
    selectedRgba = hexToRgba(hex);
    for (const button of root.querySelectorAll("[data-paint]")) {
      button.setAttribute("aria-pressed", button.dataset.paint === hex ? "true" : "false");
    }
  }

  function setTool(next) {
    root.dataset.tool = next;
    for (const button of root.querySelectorAll("[data-tool]")) {
      button.setAttribute("aria-pressed", button.dataset.tool === next ? "true" : "false");
    }
  }

  function fitCanvas() {
    // One backing store for the visit. Snapshots are raw pixels, so a later
    // resize cannot rebuild them. CSS scales the same bitmap instead.
    if (sized) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = Math.round(rect.width * dpr);
    let height = Math.round(rect.height * dpr);
    const longest = Math.max(width, height);
    if (longest > 1280) {
      const scale = 1280 / longest;
      width = Math.max(1, Math.round(width * scale));
      height = Math.max(1, Math.round(height * scale));
    }

    canvas.width = width;
    canvas.height = height;
    paintPaper();
    sized = true;
    updateStatus(0);
  }

  function paintPaper() {
    ctx.fillStyle = "#fbf8f2";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function takeSnapshot() {
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return {
      width: image.width,
      height: image.height,
      data: new Uint8ClampedArray(image.data),
    };
  }

  function restore(snapshot) {
    if (!snapshot || snapshot.width !== canvas.width || snapshot.height !== canvas.height) {
      return false;
    }
    const image = ctx.createImageData(snapshot.width, snapshot.height);
    image.data.set(snapshot.data);
    ctx.putImageData(image, 0, 0);
    return true;
  }

  function locate(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    return {
      x: Math.min(canvas.width - 1, Math.max(0, x)),
      y: Math.min(canvas.height - 1, Math.max(0, y)),
    };
  }

  function lineWidth() {
    const rect = canvas.getBoundingClientRect();
    const scale = rect.width ? canvas.width / rect.width : 1;
    return 3.2 * scale;
  }

  function strokePolyline(points, hex) {
    if (points.length === 0) return;
    ctx.fillStyle = hex;
    ctx.strokeStyle = hex;
    ctx.lineWidth = lineWidth();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (points.length === 1) {
      ctx.beginPath();
      ctx.arc(points[0].x, points[0].y, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();
  }

  function onPointerDown(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    if (root.dataset.tool === "bucket") {
      const point = locate(event);
      fillAt(Math.floor(point.x), Math.floor(point.y));
      return;
    }
    startStroke(event);
  }

  function onPointerMove(event) {
    if (!drawing) return;
    // A move with no coalesced samples still has a position. Some browsers
    // hand back an empty list for those, and the stroke would stop at the dot.
    const coalesced = event.getCoalescedEvents ? event.getCoalescedEvents() : [];
    const samples = coalesced.length ? coalesced : [event];
    for (const sample of samples) extendStroke(locate(sample));
  }

  function onPointerUp() {
    if (!drawing) return;
    endStroke();
  }

  function startStroke(event) {
    cancelFill();
    drawing = true;
    strokeBefore = takeSnapshot();
    strokeHex = selectedHex;
    strokePoints = [locate(event)];
    strokePolyline(strokePoints, strokeHex);
    updateStatus(0);
  }

  function extendStroke(point) {
    const last = strokePoints[strokePoints.length - 1];
    if (Math.abs(last.x - point.x) < 0.2 && Math.abs(last.y - point.y) < 0.2) return;
    strokePoints.push(point);
    strokePolyline([last, point], strokeHex);
  }

  function endStroke() {
    if (!drawing) return;
    drawing = false;
    if (smoothToggle.checked && strokePoints.length > 2) {
      const rect = canvas.getBoundingClientRect();
      const scale = rect.width ? canvas.width / rect.width : 1;
      restore(strokeBefore);
      strokePolyline(simplifyStroke(strokePoints, 1.75 * scale), strokeHex);
    }
    history.commit(strokeBefore);
    strokeBefore = null;
    strokePoints = [];
    updateStatus(0);
  }

  function cancelStroke() {
    if (!drawing) return;
    drawing = false;
    restore(strokeBefore);
    strokeBefore = null;
    strokePoints = [];
  }

  function explainFill() {
    return howToggle.checked && !motionQuery.matches;
  }

  // The first part of a fill stays slow enough to watch. Once the wave is
  // obvious, larger bites keep a whole page from taking a minute.
  function frameBudget(expanded) {
    if (expanded < 4000) return 70;
    if (expanded < 20000) return 700;
    return 4000;
  }

  function markerFor(hex) {
    const contrast = hex.toLowerCase() === SWATCHES[0].hex ? SWATCHES[1].hex : SWATCHES[0].hex;
    return hexToRgba(contrast);
  }

  function fillAt(x, y) {
    cancelStroke();
    cancelFill();

    const before = takeSnapshot();
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const run = createFlood(image, x, y, selectedRgba, TOLERANCE);
    if (run.done()) return;

    if (!explainFill()) {
      run.finish();
      ctx.putImageData(image, 0, 0);
      history.commit(before);
      updateStatus(0);
      announce("Filled");
      return;
    }

    const token = ++fillToken;
    const marker = markerFor(selectedHex);
    fillRun = run;
    fillBefore = before;
    fillExpanded = 0;
    updateStatus(run.queueSize());

    const tick = () => {
      if (token !== fillToken) return;
      fillExpanded += run.step(frameBudget(fillExpanded), marker);
      ctx.putImageData(image, 0, 0);
      if (!run.done()) {
        updateStatus(run.queueSize());
        fillFrame = requestAnimationFrame(tick);
        return;
      }
      fillRun = null;
      fillBefore = null;
      history.commit(before);
      updateStatus(0);
      announce("Filled");
    };
    fillFrame = requestAnimationFrame(tick);
  }

  function cancelFill() {
    fillToken++;
    if (fillFrame) cancelAnimationFrame(fillFrame);
    fillFrame = 0;
    if (fillBefore) restore(fillBefore);
    fillBefore = null;
    fillRun = null;
  }

  function onUndo() {
    if (drawing) {
      cancelStroke();
      updateStatus(0);
      return;
    }
    if (fillRun) {
      cancelFill();
      updateStatus(0);
      announce("Undid the fill");
      return;
    }
    const previous = history.undo(takeSnapshot());
    if (!previous) return;
    restore(previous);
    updateStatus(0);
    announce("Undid");
  }

  function onRedo() {
    if (drawing || fillRun) return;
    const next = history.redo(takeSnapshot());
    if (!next) return;
    restore(next);
    updateStatus(0);
    announce("Redid");
  }

  function onClear() {
    // A stroke in progress is kept, then wiped, so undo brings it back.
    // A fill still walking is thrown away; clear only blanks the settled page.
    if (drawing) endStroke();
    cancelFill();
    const before = takeSnapshot();
    paintPaper();
    history.commit(before);
    updateStatus(0);
    announce("Cleared");
  }

  function updateStatus(queue) {
    status.textContent = `Queue: ${queue} · Undo stack: ${history.undoDepth()} · Redo stack: ${history.redoDepth()}`;
    undoButton.disabled = !(drawing || fillRun || history.undoDepth() > 0);
    redoButton.disabled = drawing || !!fillRun || history.redoDepth() === 0;
  }

  function announce(text) {
    live.textContent = "";
    live.textContent = text;
  }
}

if (typeof document !== "undefined") {
  const root = document.querySelector("[data-doodle]");
  if (root) mountDoodle(root);
}
