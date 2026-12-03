// Edit mode turns clicks into polygon points in scene space.
// Hit testing those polygons is a later step. This file only records them.

const SVG_NS = "http://www.w3.org/2000/svg";

// The stage is scaled and panned, so client pixels are not scene pixels.
// getBoundingClientRect is the stage after that transform, and the scene
// is a straight map across that box because we never rotate it.
export function clientToScene(clientX, clientY, rect, width, height) {
  const x = rect.width ? ((clientX - rect.left) / rect.width) * width : 0;
  const y = rect.height ? ((clientY - rect.top) / rect.height) * height : 0;
  return {
    x: Math.round(x * 10) / 10,
    y: Math.round(y * 10) / 10,
  };
}

function svgEl(name, attrs) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  return node;
}

export function createEditor(panel, svg, hotspots) {
  const objects = hotspots.map((hotspot) => ({
    id: hotspot.id,
    label: hotspot.label,
    layer: hotspot.layer,
    section: hotspot.section,
    polygon: (hotspot.polygon || []).map((point) => ({ x: point.x, y: point.y })),
  }));
  let activeId = objects[0] ? objects[0].id : null;

  const select = panel.querySelector("[data-edit-object]");
  const output = panel.querySelector("[data-edit-json]");
  const count = panel.querySelector("[data-edit-count]");

  for (const object of objects) {
    const option = document.createElement("option");
    option.value = object.id;
    option.textContent = object.label;
    select.append(option);
  }

  select.addEventListener("change", () => {
    activeId = select.value;
    refresh();
  });
  panel.querySelector("[data-edit-undo]").addEventListener("click", () => undoPoint());
  panel.querySelector("[data-edit-copy]").addEventListener("click", () => copyJson());

  refresh();

  function active() {
    return objects.find((object) => object.id === activeId) || null;
  }

  function addPoint(point) {
    const object = active();
    if (!object) return;
    object.polygon.push(point);
    refresh();
  }

  function undoPoint() {
    const object = active();
    if (!object || object.polygon.length === 0) return;
    object.polygon.pop();
    refresh();
  }

  function jsonText() {
    return JSON.stringify(objects, null, 2);
  }

  function copyJson() {
    const text = jsonText();
    output.value = text;
    output.focus();
    output.select();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
  }

  function draw(points) {
    svg.replaceChildren();
    if (points.length === 0) return;
    svg.append(svgEl("polyline", {
      points: points.map((point) => `${point.x},${point.y}`).join(" "),
    }));
    if (points.length > 2) {
      const first = points[0];
      const last = points[points.length - 1];
      svg.append(svgEl("line", {
        x1: last.x,
        y1: last.y,
        x2: first.x,
        y2: first.y,
      }));
    }
    for (const point of points) {
      svg.append(svgEl("circle", { cx: point.x, cy: point.y, r: 7 }));
    }
  }

  function refresh() {
    const object = active();
    const points = object ? object.polygon : [];
    count.textContent = object ? `${points.length} points` : "";
    output.value = jsonText();
    draw(points);
  }

  return { addPoint, undoPoint };
}
