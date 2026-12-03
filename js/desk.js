// The desk from the reference photo, built as meshes.
// Y is up. The camera sits in front of the desk (+Z) and a little above it.
// X runs left to right as you look at the desk. The back wall is -Z.

import { palette, mix, darken } from "./colors.js";
import { RoundedBoxGeometry } from "./vendor/addons/geometries/RoundedBoxGeometry.js";
import { mountAssets } from "./assets.js";

const leaf = darken(mix(palette.butter, palette.sage, 0.35), 0.22);
const leafDeep = darken(mix(palette.butter, palette.sage, 0.2), 0.4);
const silver = mix(palette.cream, palette.sage, 0.42);
const ink = darken(palette.clay, 0.72);
const screen = darken(mix(palette.sage, palette.clay, 0.25), 0.78);

export async function createDesk(THREE, renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(palette.cream);

  const wood = paintWood();
  const woodMap = texture(THREE, wood);
  woodMap.wrapS = THREE.RepeatWrapping;
  woodMap.wrapT = THREE.RepeatWrapping;
  woodMap.repeat.set(2, 1);
  // The desk is seen almost edge-on. Anisotropic filtering would smear
  // this mottle into stripes, so the boot leaves this texture alone.
  woodMap.userData.noAniso = true;

  const deskMat = new THREE.MeshStandardMaterial({
    map: woodMap,
    color: palette.cream,
    roughness: 0.92,
    metalness: 0,
  });
  const deskBody = new THREE.Group();
  scene.add(deskBody);
  const top = new THREE.Mesh(box(8.6, 0.08, 4.7), deskMat);
  top.position.set(0, -0.04, -0.05);
  top.receiveShadow = true;
  deskBody.add(top);

  const lip = mesh(THREE, box(8.6, 0.42, 0.1), darken(palette.peach, 0.16), 0.8);
  lip.position.set(0, -0.25, 2.28);
  lip.receiveShadow = true;
  deskBody.add(lip);

  const wall = mesh(THREE, box(10, 5.2, 0.08), palette.cream, 0.95);
  wall.position.set(0.4, 2.2, -2.55);
  wall.receiveShadow = true;
  wall.castShadow = false;
  scene.add(wall);

  const ticks = [];
  const windowFrame = makeWindow(THREE, ticks);
  scene.add(windowFrame);
  scene.add(makeMats(THREE));
  const plant = makePlant(THREE, ticks);
  scene.add(plant);
  const lamp = makeLamp(THREE);
  scene.add(lamp);
  const laptop = makeLaptop(THREE);
  scene.add(laptop);
  const keyboard = makeKeyboard(THREE);
  scene.add(keyboard);
  const cork = makeCorkboard(THREE);
  scene.add(cork);
  const clipboard = makeClipboard(THREE);
  scene.add(clipboard);
  const mug = makeMug(THREE);
  scene.add(mug);
  const sketch = makeSketchbook(THREE);
  scene.add(sketch);
  const pencils = makePencils(THREE);
  scene.add(pencils);
  const paletteTin = makePalette(THREE);
  scene.add(paletteTin);
  scene.add(makeCable(THREE));
  scene.add(makeWallDressing(THREE));

  const holders = {
    desk: deskBody,
    window: windowFrame,
    plant,
    lamp,
    laptop,
    keypad: keyboard,
    cork,
    clipboard,
    mug,
    sketchbook: sketch,
    pencils,
    palette: paletteTin,
  };
  bindSurfaces(THREE, holders);
  await mountAssets(THREE, holders, renderer);

  // Close and low, so the laptop screen is the large face in a 16:9 frame.
  // The old 40° / 9-unit view looked down on the whole desk.
  const tilt = (26 * Math.PI) / 180;
  const distance = 5.7;
  const lookX = 0.05;
  const lookY = 0.62;
  const lookZ = 0.15;
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);

  return {
    scene,
    camera,
    rest: {
      x: lookX,
      y: lookY + Math.sin(tilt) * distance,
      z: lookZ + Math.cos(tilt) * distance,
      lookX,
      lookY,
      lookZ,
    },
    lampLight: lamp.userData.light,
    picks: [
      mark(plant, "[ Potted Plant: Colour Puzzle ]", 0.1, 1.05, 0.18),
      mark(laptop, "[ Laptop: Projects ]", 0.12, 1.02, 0.04),
      mark(cork, "[ Sticky Note: About ]", 0.85, 0.15, 0.12),
      mark(mug, "[ Jar: Tools & Links ]", 0, 0.78, 0),
      mark(clipboard, "[ Paper: Resume ]", 0, 0.1, 0.04),
      mark(sketch, "[ Sketchbook: Doodle Wall ]", 0.16, 0.1, 0.02),
    ],
    update(time, reduce) {
      if (reduce) return;
      for (const tick of ticks) tick(time);
    },
  };
}

function mark(object, text, x, y, z) {
  object.userData.pick = true;
  return { object, text, x, y, z };
}

function makeWindow(THREE, ticks) {
  const g = new THREE.Group();
  g.position.set(-2.7, 1.85, -0.85);
  g.rotation.y = 0.55;
  const frame = palette.cream;
  const parts = [
    [0.08, 1.9, 0.08, -0.72, 0, 0],
    [0.08, 1.9, 0.08, 0.72, 0, 0],
    [1.52, 0.08, 0.08, 0, 0.91, 0],
    [1.52, 0.08, 0.08, 0, -0.91, 0],
  ];
  for (const [w, h, d, x, y, z] of parts) {
    const bar = mesh(THREE, box(w, h, d), frame, 0.85);
    bar.position.set(x, y, z);
    bar.castShadow = false;
    g.add(bar);
  }
  const outside = texture(THREE, paintOutside());
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.36, 1.74),
    new THREE.MeshStandardMaterial({
      map: outside,
      emissive: palette.cream,
      emissiveMap: outside,
      emissiveIntensity: 0.85,
      roughness: 0.9,
      metalness: 0,
    }),
  );
  glass.position.z = -0.02;
  g.add(glass);
  const mullion = mesh(THREE, box(0.04, 1.74, 0.04), frame, 0.85);
  mullion.castShadow = false;
  g.add(mullion);

  const curtain = makeCurtain(THREE);
  curtain.position.set(0.95, -0.02, 0.08);
  g.add(curtain);
  addSill(THREE, g);
  const glow = new THREE.PointLight(palette.cream, 0.35, 6, 2);
  glow.position.set(0, 0.1, 0.5);
  g.add(glow);

  ticks.push((time) => {
    const cloth = g.getObjectByName("Curtain") || curtain;
    cloth.rotation.y = Math.sin(time * 0.35) * 0.04;
  });
  return g;
}

function addSill(THREE, g) {
  const sill = mesh(THREE, box(1.15, 0.05, 0.22), palette.cream, 0.88);
  sill.position.set(0, -1.0, 0.16);
  sill.castShadow = true;
  sill.userData.keep = true;
  g.add(sill);
  const jars = [
    [palette.blush, -0.32, 0.14],
    [palette.sage, -0.08, 0.2],
    [palette.butter, 0.16, 0.15],
    [mix(palette.peach, palette.blush, 0.4), 0.38, 0.12],
  ];
  for (const [color, x, h] of jars) {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, h, 12), mat(THREE, color, 0.8));
    jar.position.set(x, -1.0 + h * 0.5, 0.16);
    jar.castShadow = true;
    jar.userData.keep = true;
    g.add(jar);
  }
}

function makeCurtain(THREE) {
  const geo = new THREE.PlaneGeometry(0.5, 1.72, 10, 16);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, Math.sin(x * 18) * 0.025 + Math.cos(y * 3) * 0.015);
  }
  geo.computeVertexNormals();
  const cloth = new THREE.Mesh(geo, mat(THREE, mix(palette.blush, palette.cream, 0.55), 0.95));
  cloth.material.side = THREE.DoubleSide;
  cloth.castShadow = false;
  return cloth;
}

function makeMats(THREE) {
  const g = new THREE.Group();
  const blobs = [
    [palette.blush, -1.85, 0.7, 1.45, 1.0, 0.006],
    [palette.sage, 2.2, 0.05, 1.55, 1.15, 0.01],
    [mix(palette.peach, palette.blush, 0.35), 0.35, 1.4, 1.45, 0.8, 0.016],
    [mix(palette.butter, palette.cream, 0.25), 1.35, 0.85, 0.85, 0.65, 0.012],
  ];
  for (const [color, x, z, sx, sy, y] of blobs) {
    const blob = new THREE.Mesh(
      new THREE.CircleGeometry(1, 48),
      new THREE.MeshStandardMaterial({
        map: texture(THREE, paintBlob(color)),
        color: 0xffffff,
        roughness: 0.96,
        metalness: 0,
      }),
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.set(x, y, z);
    blob.scale.set(sx, sy, 1);
    blob.receiveShadow = true;
    g.add(blob);
  }
  return g;
}

function makePlant(THREE, ticks) {
  const g = new THREE.Group();
  g.position.set(-2.08, 0, 0.28);
  g.scale.setScalar(1.15);
  const clay = palette.clay;
  const profile = [
    [0.02, 0.02],
    [0.26, 0.05],
    [0.3, 0.16],
    [0.36, 0.36],
    [0.33, 0.48],
    [0.4, 0.53],
    [0.42, 0.56],
  ];
  const pot = new THREE.Mesh(
    new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 28),
    mat(THREE, clay, 0.85),
  );
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 24), mat(THREE, clay, 0.85));
  saucer.position.y = 0.025;
  saucer.receiveShadow = true;
  g.add(saucer);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 16), mat(THREE, darken(palette.clay, 0.45), 1));
  soil.position.y = 0.54;
  g.add(soil);

  const frondGeo = new THREE.SphereGeometry(0.18, 10, 8);
  const fronds = [
    [leaf, 0.3, 0.84, 0.04, 0.6, 0.3, 0.2, 1.2, 0.22, 0.62],
    [leafDeep, -0.28, 0.8, 0.08, -0.4, -0.6, 0.4, 0.62, 0.18, 1.25],
    [leaf, 0.04, 1.08, -0.14, 0.9, 0.2, -0.3, 0.5, 0.16, 1.05],
    [leafDeep, -0.06, 0.9, 0.24, -0.7, 0.5, 0.6, 1.15, 0.2, 0.48],
    [leaf, 0.2, 0.7, 0.16, 0.3, 1.0, 0.9, 0.95, 0.16, 0.7],
    [leafDeep, -0.16, 0.66, -0.1, 0.5, -1.1, -0.4, 0.55, 0.14, 1.05],
    [mix(leaf, palette.butter, 0.25), 0.08, 0.78, -0.02, 0.2, 0.7, 1.1, 0.8, 0.14, 0.8],
  ];
  const swaying = [];
  for (const [color, x, y, z, rx, ry, rz, sx, sy, sz] of fronds) {
    const frond = new THREE.Mesh(frondGeo, mat(THREE, color, 0.85));
    frond.position.set(x, y, z);
    frond.rotation.set(rx, ry, rz);
    frond.scale.set(sx, sy, sz);
    frond.castShadow = true;
    g.add(frond);
    swaying.push({ mesh: frond, x: rx, z: rz, phase: swaying.length * 0.8 });
  }
  ticks.push((time) => {
    const leaves = [];
    g.traverse((obj) => {
      if (obj.name.startsWith("Leaf")) leaves.push(obj);
    });
    if (leaves.length) {
      for (const frond of leaves) {
        if (frond.userData.baseX === undefined) {
          frond.userData.baseX = frond.rotation.x;
          frond.userData.baseZ = frond.rotation.z;
        }
        const wave = Math.sin(time * 0.9 + (frond.userData.phase || 0));
        frond.rotation.x = frond.userData.baseX + wave * 0.05;
        frond.rotation.z = frond.userData.baseZ + wave * 0.08;
      }
      return;
    }
    for (const frond of swaying) {
      const wave = Math.sin(time * 0.9 + frond.phase);
      frond.mesh.rotation.x = frond.x + wave * 0.05;
      frond.mesh.rotation.z = frond.z + wave * 0.08;
    }
  });
  g.add(blossom(THREE, palette.blush, 0.22, 0.88, 0.16));
  g.add(blossom(THREE, palette.cream, -0.24, 0.84, 0.12));
  g.add(blossom(THREE, mix(palette.blush, palette.clay, 0.25), 0.04, 1.02, -0.08));
  g.add(blossom(THREE, mix(palette.blush, palette.cream, 0.35), -0.06, 0.78, 0.22));

  const tag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.12, 0.08),
    new THREE.MeshStandardMaterial({ color: palette.cream, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
  );
  tag.position.set(0.18, 0.62, 0.22);
  tag.rotation.y = -0.4;
  tag.userData.keep = true;
  g.add(tag);
  return g;
}

function blossom(THREE, color, x, y, z) {
  const f = new THREE.Group();
  const petal = mat(THREE, color, 0.85);
  const geo = new THREE.SphereGeometry(0.055, 7, 5);
  for (let i = 0; i < 5; i++) {
    const p = new THREE.Mesh(geo, petal);
    const a = (i / 5) * Math.PI * 2;
    p.position.set(Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05);
    f.add(p);
  }
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.028, 7, 5), mat(THREE, palette.butter, 0.85));
  f.add(center);
  f.position.set(x, y, z);
  return f;
}

function makeLamp(THREE) {
  const g = new THREE.Group();
  g.position.set(-1.58, 0, -0.92);
  g.scale.setScalar(1);
  const wood = mat(THREE, palette.peach, 0.85);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.06, 24), wood);
  base.position.y = 0.03;
  base.castShadow = true;
  g.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.62, 10), wood);
  pole.position.set(0.02, 0.36, 0);
  pole.castShadow = true;
  g.add(pole);
  const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), wood);
  knuckle.position.set(0.02, 0.68, 0);
  g.add(knuckle);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.55, 10), wood);
  arm.position.set(0.2, 0.9, 0.04);
  arm.rotation.z = -0.7;
  arm.castShadow = true;
  g.add(arm);
  const shadeMat = new THREE.MeshStandardMaterial({
    color: palette.cream,
    emissive: palette.butter,
    emissiveIntensity: 0.55,
    roughness: 0.9,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.38, 0.32, 28, 1, true), shadeMat);
  shade.position.set(0.36, 1.05, 0.08);
  g.add(shade);
  const bulb = new THREE.PointLight(palette.butter, 1.3, 2.8, 2);
  bulb.position.set(0.56, 0.98, 0.1);
  g.add(bulb);
  g.userData.light = bulb;
  return g;
}

function makeLaptop(THREE) {
  const g = new THREE.Group();
  g.position.set(0.06, 0, 0.1);
  g.rotation.y = -0.04;
  g.scale.setScalar(1.16);

  const body = new THREE.Mesh(
    box(1.78, 0.055, 1.18),
    mat(THREE, silver, 0.8),
  );
  body.position.y = 0.03;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const deck = new THREE.Mesh(
    new THREE.PlaneGeometry(1.66, 1.05),
    new THREE.MeshStandardMaterial({ map: texture(THREE, paintDeck()), roughness: 0.85, metalness: 0 }),
  );
  deck.rotation.x = -Math.PI / 2;
  deck.position.y = 0.064;
  deck.receiveShadow = true;
  g.add(deck);

  const lid = new THREE.Group();
  lid.position.set(0, 0.05, -0.56);
  lid.rotation.x = 0.62;
  g.add(lid);

  const bezel = new THREE.Mesh(
    box(1.78, 1.12, 0.05),
    mat(THREE, darken(silver, 0.08), 0.8),
  );
  bezel.position.y = 0.56;
  bezel.castShadow = true;
  lid.add(bezel);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), mat(THREE, ink, 0.85));
  dot.position.set(0, 1.04, 0.028);
  lid.add(dot);

  const screenTex = texture(THREE, paintScreen());
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.58, 0.96),
    new THREE.MeshStandardMaterial({
      map: screenTex,
      emissive: palette.cream,
      emissiveMap: screenTex,
      emissiveIntensity: 0.75,
      roughness: 0.8,
      metalness: 0,
    }),
  );
  screen.position.set(0, 0.56, 0.04);
  lid.add(screen);

  sticker(THREE, g, paintHeart(), 0.16, 0.16, -0.42, 0.072, 0.38);
  sticker(THREE, g, paintCode(), 0.28, 0.16, -0.12, 0.073, 0.4);
  sticker(THREE, g, paintFlower(), 0.16, 0.16, 0.42, 0.072, 0.28);
  sticker(THREE, g, paintDiy(), 0.22, 0.14, 0.62, 0.073, 0.42);
  return g;
}

function sticker(THREE, parent, canvas, w, h, x, y, z) {
  const tex = texture(THREE, canvas);
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({
      map: tex,
      alphaTest: 0.4,
      roughness: 0.85,
      metalness: 0,
    }),
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(x, y, z);
  plane.userData.keep = true;
  parent.add(plane);
}

function makeKeyboard(THREE) {
  const g = new THREE.Group();
  g.position.set(-2.05, 0, 1.28);
  g.rotation.y = 0.2;
  g.scale.setScalar(0.95);
  const base = new THREE.Mesh(
    box(0.9, 0.05, 0.6),
    mat(THREE, palette.cream, 0.85),
  );
  base.position.y = 0.028;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);
  const colors = [palette.cream, palette.blush, palette.butter, palette.sage, mix(palette.butter, palette.cream, 0.4), palette.blush];
  // One geometry, one draw. Each key keeps its own pastel in the instance colour.
  const keys = new THREE.InstancedMesh(box(0.1, 0.04, 0.09), mat(THREE, palette.cream, 0.85), 22);
  keys.material.color.setRGB(1, 1, 1);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  let n = 0;
  const place = (x, z, hex, scaleX) => {
    dummy.position.set(x, 0.068, z);
    dummy.scale.set(scaleX, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    keys.setMatrixAt(n, dummy.matrix);
    keys.setColorAt(n, tint.set(hex));
    n += 1;
  };
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 6; col++) {
      place(-0.31 + col * 0.124, -0.18 + row * 0.12, colors[(row * 2 + col) % colors.length], 1);
    }
  }
  for (let col = 0; col < 4; col++) {
    const wide = col === 3;
    place(-0.31 + col * 0.124 + (wide ? 0.06 : 0), 0.18, colors[(col + 2) % colors.length], wide ? 2.2 : 1);
  }
  keys.instanceMatrix.needsUpdate = true;
  keys.instanceColor.needsUpdate = true;
  keys.castShadow = true;
  keys.receiveShadow = true;
  g.add(keys);
  return g;
}

function makeCorkboard(THREE) {
  const g = new THREE.Group();
  g.position.set(1.2, 0.9, -2.42);
  g.scale.setScalar(1.15);
  const frame = mesh(THREE, box(2.55, 1.85, 0.06), mix(palette.peach, palette.clay, 0.35), 0.9);
  frame.castShadow = true;
  g.add(frame);
  const cork = new THREE.Mesh(
    new THREE.PlaneGeometry(2.32, 1.62),
    new THREE.MeshStandardMaterial({ map: texture(THREE, paintCork()), roughness: 0.95, metalness: 0 }),
  );
  cork.position.z = 0.032;
  g.add(cork);

  note(THREE, g, paintBlank(palette.butter), 0.42, 0.48, -0.72, 0.48, -0.06);
  note(THREE, g, paintPolaroid(), 0.38, 0.46, -0.22, 0.52, 0.04);
  note(THREE, g, paintWaves(), 0.4, 0.36, -0.62, 0.02, 0.05);
  note(THREE, g, paintSwatch(mix(palette.sage, palette.cream, 0.35)), 0.28, 0.32, -0.12, -0.02, -0.04);
  note(THREE, g, paintSwatch(mix(palette.butter, palette.cream, 0.4)), 0.28, 0.32, 0.2, -0.08, 0.05);
  note(THREE, g, paintHi(), 0.46, 0.42, 0.72, 0.42, 0.08);
  note(THREE, g, paintBlank(palette.blush), 0.32, 0.32, 1.0, 0.48, -0.12);
  note(THREE, g, paintSwatch(palette.blush), 0.26, 0.26, 0.46, -0.5, 0.08);
  note(THREE, g, paintSwatch(mix(palette.sage, palette.butter, 0.45)), 0.26, 0.3, -0.95, -0.42, -0.1);
  return g;
}

function note(THREE, parent, canvas, w, h, x, y, rot) {
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: texture(THREE, canvas), roughness: 0.9, metalness: 0 }),
  );
  plane.position.set(x, y, 0.05);
  plane.rotation.z = rot;
  plane.userData.keep = true;
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), mat(THREE, palette.clay, 0.85));
  pin.position.set(x, y + h * 0.38, 0.07);
  pin.userData.keep = true;
  parent.add(plane, pin);
}

function makeClipboard(THREE) {
  const g = new THREE.Group();
  g.position.set(1.58, 0, 0.02);
  g.rotation.y = -0.12;
  g.scale.setScalar(1);
  const board = mesh(THREE, box(0.78, 0.04, 1.02), palette.peach, 0.85);
  board.position.y = 0.02;
  g.add(board);
  const paper = new THREE.Mesh(
    new THREE.PlaneGeometry(0.66, 0.82),
    new THREE.MeshStandardMaterial({ map: texture(THREE, paintResume()), roughness: 0.9, metalness: 0 }),
  );
  paper.rotation.x = -Math.PI / 2;
  paper.position.set(0, 0.046, 0.04);
  g.add(paper);
  const clip = mesh(THREE, box(0.28, 0.04, 0.1), silver, 0.8);
  clip.position.set(0, 0.05, -0.44);
  g.add(clip);
  return g;
}

function makeMug(THREE) {
  const g = new THREE.Group();
  g.position.set(2.08, 0, -0.12);
  g.rotation.y = 0.65;
  g.scale.setScalar(0.95);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.15, 0.32, 24), mat(THREE, palette.cream, 0.85));
  cup.position.y = 0.18;
  cup.castShadow = true;
  g.add(cup);
  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.08, 0.018, 8, 16, Math.PI),
    mat(THREE, palette.cream, 0.85),
  );
  handle.position.set(0.16, 0.18, 0);
  handle.rotation.y = Math.PI / 2;
  handle.rotation.z = Math.PI;
  g.add(handle);
  const sticks = [
    [leaf, -0.05, 0.12],
    [palette.clay, 0.04, 0.02],
    [ink, 0.0, -0.06],
    [palette.peach, 0.07, 0.08],
  ];
  for (const [color, x, z] of sticks) {
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.5, 6), mat(THREE, mix(palette.peach, palette.cream, 0.35), 0.85));
    stick.position.set(x, 0.46, z);
    stick.rotation.z = x * 1.4;
    stick.castShadow = true;
    stick.userData.keep = false;
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.01, 0.12, 6), mat(THREE, color, 0.85));
    tip.position.set(x, 0.7, z);
    tip.rotation.z = x * 1.4;
    tip.userData.keep = false;
    g.add(stick, tip);
  }
  const ruler = mesh(THREE, box(0.06, 0.04, 0.72), palette.cream, 0.85);
  ruler.position.set(-0.32, 0.02, -0.05);
  ruler.rotation.y = 0.12;
  ruler.userData.keep = false;
  g.add(ruler);
  return g;
}

function makeSketchbook(THREE) {
  const g = new THREE.Group();
  g.position.set(0.28, 0, 1.68);
  g.rotation.y = 0;
  g.scale.setScalar(1.1);
  const cover = mesh(THREE, box(1.55, 0.035, 1.02), mix(palette.blush, palette.clay, 0.15), 0.75);
  cover.position.y = 0.02;
  g.add(cover);
  const left = page(THREE, paintLeftPage(), -0.36);
  const right = page(THREE, paintRightPage(), 0.36);
  g.add(left, right);
  const spine = mesh(THREE, box(0.04, 0.04, 0.9), palette.cream, 0.85);
  spine.position.y = 0.06;
  g.add(spine);

  const pencil = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.55, 8), mat(THREE, mix(palette.butter, palette.clay, 0.4), 0.85));
  pencil.rotation.z = Math.PI / 2;
  pencil.rotation.y = 0.55;
  pencil.position.set(0.28, 0.06, 0.05);
  pencil.castShadow = true;
  g.add(pencil);
  return g;
}

function page(THREE, canvas, x) {
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 0.9),
    new THREE.MeshStandardMaterial({ map: texture(THREE, canvas), roughness: 0.92, metalness: 0 }),
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(x, 0.08, 0);
  plane.receiveShadow = true;
  return plane;
}

function makePencils(THREE) {
  const g = new THREE.Group();
  const specs = [
    [mix(palette.sage, palette.cream, 0.2), -0.55, 1.05, 0.5],
    [palette.butter, -0.15, 1.12, 0.35],
    [palette.clay, 0.15, 1.0, 0.7],
  ];
  for (const [color, x, z, rot] of specs) {
    const pencil = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.62, 8), mat(THREE, color, 0.85));
    pencil.rotation.z = Math.PI / 2;
    pencil.rotation.y = rot;
    pencil.position.set(x, 0.02, z);
    pencil.castShadow = true;
    g.add(pencil);
  }
  const eraser = mesh(THREE, box(0.1, 0.04, 0.05), palette.blush, 0.8);
  eraser.position.set(1.95, 0.03, 1.15);
  g.add(eraser);
  const keyA = mesh(THREE, box(0.07, 0.04, 0.07), palette.blush, 0.85);
  keyA.position.set(1.16, 0.03, 0.58);
  keyA.userData.keep = true;
  const keyB = mesh(THREE, box(0.07, 0.04, 0.07), palette.sage, 0.85);
  keyB.position.set(1.3, 0.03, 0.46);
  keyB.userData.keep = true;
  g.add(keyA, keyB);
  return g;
}

function makePalette(THREE) {
  const g = new THREE.Group();
  g.position.set(1.62, 0, 1.48);
  g.rotation.y = -0.15;
  g.scale.setScalar(1);
  const tin = mesh(THREE, box(0.62, 0.05, 0.42), silver, 0.85);
  tin.position.y = 0.03;
  g.add(tin);
  const pans = new THREE.Mesh(
    new THREE.PlaneGeometry(0.54, 0.34),
    new THREE.MeshStandardMaterial({ map: texture(THREE, paintPans()), roughness: 0.85, metalness: 0 }),
  );
  pans.rotation.x = -Math.PI / 2;
  pans.position.y = 0.057;
  g.add(pans);
  const matCorner = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.7),
    new THREE.MeshStandardMaterial({ map: texture(THREE, paintGrid()), roughness: 0.9, metalness: 0 }),
  );
  matCorner.rotation.x = -Math.PI / 2;
  matCorner.position.set(0.95, 0.008, 0.28);
  matCorner.userData.keep = true;
  g.add(matCorner);
  return g;
}

function makeCable(THREE) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.72, 0.03, 0.22),
    new THREE.Vector3(-1.15, 0.02, 0.48),
    new THREE.Vector3(-1.65, 0.02, 0.28),
  ]);
  const g = new THREE.Group();
  const cable = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 24, 0.014, 8, false),
    mat(THREE, palette.cream, 0.85),
  );
  cable.castShadow = true;
  const plug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.07, 10),
    mat(THREE, silver, 0.8),
  );
  plug.rotation.z = Math.PI / 2;
  plug.position.set(-0.74, 0.045, 0.2);
  plug.castShadow = true;
  g.add(cable, plug);
  return g;
}

function makeWallDressing(THREE) {
  const g = new THREE.Group();
  const frame = mesh(THREE, box(0.52, 0.66, 0.04), palette.cream, 0.88);
  frame.position.set(-0.72, 1.82, -2.46);
  frame.castShadow = true;
  g.add(frame);
  const print = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 0.54),
    new THREE.MeshStandardMaterial({ map: texture(THREE, paintPrint()), roughness: 0.9, metalness: 0 }),
  );
  print.position.set(-0.72, 1.82, -2.43);
  g.add(print);

  const colors = [palette.blush, palette.butter, palette.sage, mix(palette.peach, palette.blush, 0.4), palette.cream];
  for (let i = 0; i < 5; i++) {
    const flag = diamondMesh(THREE, 0.12, 0.16, colors[i]);
    flag.position.set(-2.05 + i * 0.26, 2.12, -2.46);
    g.add(flag);
    const string = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, 0.16, 6),
      mat(THREE, palette.clay, 0.9),
    );
    string.position.set(-2.05 + i * 0.26, 2.24, -2.46);
    g.add(string);
  }

  const slips = [palette.butter, palette.blush, palette.sage];
  for (let i = 0; i < slips.length; i++) {
    const slip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.2, 0.16),
      new THREE.MeshStandardMaterial({ map: texture(THREE, paintBlank(slips[i])), roughness: 0.92, metalness: 0 }),
    );
    slip.rotation.x = -Math.PI / 2;
    slip.rotation.z = -0.12 + i * 0.08;
    slip.position.set(1.22, 0.018 + i * 0.004, 0.95);
    slip.receiveShadow = true;
    g.add(slip);
  }
  return g;
}

function diamondMesh(THREE, w, h, color) {
  const shape = new THREE.Shape();
  shape.moveTo(0, h / 2);
  shape.lineTo(w / 2, 0);
  shape.lineTo(0, -h / 2);
  shape.lineTo(-w / 2, 0);
  shape.closePath();
  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
  );
  return mesh;
}

function paintPrint() {
  const c = canvas(160, 220);
  const g = c.getContext("2d");
  g.fillStyle = palette.cream;
  g.fillRect(0, 0, 160, 220);
  const squares = [palette.blush, palette.butter, palette.sage, mix(palette.peach, palette.clay, 0.25)];
  squares.forEach((color, i) => {
    g.fillStyle = color;
    g.fillRect(18 + (i % 2) * 66, 18 + Math.floor(i / 2) * 66, 56, 56);
  });
  g.strokeStyle = ink;
  g.lineWidth = 3;
  g.beginPath();
  g.arc(80, 176, 16, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = palette.butter;
  g.beginPath();
  g.arc(80, 176, 6, 0, Math.PI * 2);
  g.fill();
  return c;
}

function bindSurfaces(THREE, holders) {
  const paint = (root, name, canvas, roughness, glow) => {
    const surface = root.getObjectByName(name) || root.getObjectByName(name.toLowerCase());
    if (!surface) return;
    const map = texture(THREE, canvas);
    const params = {
      map,
      roughness,
      metalness: 0,
      side: THREE.DoubleSide,
    };
    if (glow) {
      params.emissive = palette.cream;
      params.emissiveMap = map;
      params.emissiveIntensity = glow;
    }
    surface.material = new THREE.MeshStandardMaterial(params);
  };
  holders.window.userData.finish = (root) => paint(root, "Glass", paintOutside(), 0.9, 0.85);
  holders.desk.userData.finish = (root) => {
    const top = root.getObjectByName("DeskTop");
    if (!top) return;
    const map = new THREE.TextureLoader().load("assets/library/wood-pale.jpg");
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(3, 1.6);
    map.userData.noAniso = true;
    top.material.map = map;
    top.material.color.set(0xffffff);
    top.material.roughness = 0.78;
  };
  holders.laptop.userData.finish = (root) => {
    const screen = root.getObjectByName("screen") || root.getObjectByName("Screen");
    // The downloaded display has no UVs, so a canvas map would sample one pixel.
    if (screen && screen.geometry) screenUV(THREE, screen.geometry);
    paint(root, "Screen", paintScreen(), 0.35, 1.5);
    root.traverse((obj) => {
      if (!obj.isMesh || obj === screen) return;
      for (const material of [].concat(obj.material || [])) {
        material.roughness = Math.max(material.roughness || 0, 0.55);
        material.metalness = Math.min(material.metalness || 0, 0.2);
      }
    });
  };
  holders.cork.userData.finish = (root) => paint(root, "Cork", paintCork(), 0.95, 0);
  holders.clipboard.userData.finish = (root) => paint(root, "Paper", paintResume(), 0.9, 0);
  holders.sketchbook.userData.finish = (root) => {
    const named = root.getObjectByName("LeftPage");
    if (named) {
      paint(root, "LeftPage", paintLeftPage(), 0.92, 0);
      paint(root, "RightPage", paintRightPage(), 0.92, 0);
      return;
    }
    root.updateMatrixWorld(true);
    const top = new THREE.Box3().setFromObject(root).max.y;
    holders.sketchbook.traverse((obj) => {
      if (obj.isMesh && obj.userData.keep && obj.geometry && obj.geometry.type === "PlaneGeometry") {
        obj.position.y = top + 0.006;
        obj.renderOrder = 2;
      }
    });
  };
  holders.palette.userData.finish = (root) => paint(root, "Pans", paintPans(), 0.85, 0);
}

// One corner radius for every box. It has to be under half the thinnest
// side, which is why the ruler, the spine, and the clipboard are a little
// thicker than a sheet of paper.
const BEVEL = 0.015;

function box(w, h, d) {
  return new RoundedBoxGeometry(w, h, d, 3, BEVEL);
}

function mesh(THREE, geometry, color, roughness = 0.85) {
  const object = new THREE.Mesh(geometry, mat(THREE, color, roughness));
  object.castShadow = true;
  object.receiveShadow = true;
  return object;
}

function mat(THREE, color, roughness = 0.85) {
  const soft = Math.min(1, Math.max(0.7, roughness));
  return new THREE.MeshStandardMaterial({ color, roughness: soft, metalness: 0 });
}

// Projects the two widest axes of a mesh onto 0..1. Used for the laptop
// display, whose geometry shipped without texture coordinates.
function screenUV(THREE, geometry) {
  const pos = geometry.attributes.position;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.count; i++) {
    min[0] = Math.min(min[0], pos.getX(i));
    min[1] = Math.min(min[1], pos.getY(i));
    min[2] = Math.min(min[2], pos.getZ(i));
    max[0] = Math.max(max[0], pos.getX(i));
    max[1] = Math.max(max[1], pos.getY(i));
    max[2] = Math.max(max[2], pos.getZ(i));
  }
  const size = min.map((v, k) => max[k] - v);
  const axes = [0, 1, 2].sort((a, b) => size[b] - size[a]);
  const u = axes[0];
  const v = axes[1];
  const uv = new Float32Array(pos.count * 2);
  const get = [pos.getX.bind(pos), pos.getY.bind(pos), pos.getZ.bind(pos)];
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (get[u](i) - min[u]) / (size[u] || 1);
    uv[i * 2 + 1] = (get[v](i) - min[v]) / (size[v] || 1);
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

function texture(THREE, canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  // Canvas pixels are already sRGB. Tagging the texture lets the renderer
  // convert them to linear light before the tone mapper.
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function paintOutside() {
  const c = canvas(256, 320);
  const g = c.getContext("2d");
  const sky = g.createLinearGradient(0, 0, 0, 320);
  sky.addColorStop(0, "#fffaf2");
  sky.addColorStop(0.42, "#f3e2c4");
  sky.addColorStop(0.72, palette.sage);
  sky.addColorStop(1, mix(palette.sage, palette.butter, 0.35));
  g.fillStyle = sky;
  g.fillRect(0, 0, 256, 320);
  g.fillStyle = mix(palette.butter, palette.cream, 0.25);
  g.beginPath();
  g.arc(188, 78, 28, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = mix(palette.blush, palette.sage, 0.35);
  g.beginPath();
  g.moveTo(0, 230);
  g.lineTo(30, 180);
  g.lineTo(80, 230);
  g.lineTo(130, 165);
  g.lineTo(190, 235);
  g.lineTo(256, 175);
  g.lineTo(256, 320);
  g.lineTo(0, 320);
  g.fill();
  g.fillStyle = leaf;
  g.beginPath();
  g.moveTo(0, 250);
  g.lineTo(50, 200);
  g.lineTo(110, 255);
  g.lineTo(170, 190);
  g.lineTo(230, 250);
  g.lineTo(256, 210);
  g.lineTo(256, 320);
  g.lineTo(0, 320);
  g.fill();
  return c;
}

function paintWood() {
  const size = 128;
  const c = canvas(size, size);
  const g = c.getContext("2d");
  g.fillStyle = palette.peach;
  g.fillRect(0, 0, size, size);
  const pixels = g.getImageData(0, 0, size, size);
  const data = pixels.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      // Big soft blocks, so the grain stays a mottle instead of turning into lines.
      const n = (hash(x >> 3, y >> 3) - 0.5) * 10;
      data[i] += n;
      data[i + 1] += n;
      data[i + 2] += n;
    }
  }
  g.putImageData(pixels, 0, 0);
  return c;
}

function hash(x, y) {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function paintBlob(color) {
  const c = canvas(256, 256);
  const g = c.getContext("2d");
  const soft = g.createRadialGradient(110, 100, 16, 128, 128, 140);
  soft.addColorStop(0, color);
  soft.addColorStop(0.62, mix(color, palette.cream, 0.2));
  soft.addColorStop(1, mix(color, palette.cream, 0.45));
  g.fillStyle = soft;
  g.fillRect(0, 0, 256, 256);
  return c;
}

function paintScreen() {
  const c = canvas(1280, 800);
  const g = c.getContext("2d");
  const inkSoft = "#c9d4d6";
  g.fillStyle = "#1c2330";
  g.fillRect(0, 0, 1280, 800);
  g.fillStyle = "#2a3344";
  g.fillRect(0, 0, 1280, 46);
  ["#c45c38", "#f0d56e", "#8fb3a8"].forEach((color, i) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(26 + i * 22, 23, 7, 0, Math.PI * 2);
    g.fill();
  });
  g.fillStyle = inkSoft;
  g.font = "20px Georgia";
  g.fillText("projects.js  —  the workbench", 110, 30);
  g.fillStyle = "#151b26";
  g.fillRect(0, 46, 250, 754);
  g.font = "18px Georgia";
  ["projects.js", "desk.js", "studio.js", "doodle.js", "colors.js"].forEach((name, i) => {
    g.fillStyle = i === 0 ? "#f6f1e8" : "#8aa0a8";
    g.fillText(name, 28, 96 + i * 36);
  });
  const lines = [
    [["const", "#c5d8d6"], [" projects ", inkSoft], ["=", "#f0d56e"], [" [", inkSoft]],
    [["  { ", inkSoft], ["name", "#f0c8c4"], [": ", inkSoft], ['"Roostoo"', "#f0d56e"], [" },", inkSoft]],
    [["  { ", inkSoft], ["name", "#f0c8c4"], [": ", inkSoft], ['"Portfolytix"', "#f0d56e"], [" },", inkSoft]],
    [["  { ", inkSoft], ["name", "#f0c8c4"], [": ", inkSoft], ['"Sinovation"', "#f0d56e"], [" },", inkSoft]],
    [["]", inkSoft]],
    [[""]],
    [["function ", "#c5d8d6"], ["open", "#f0c8c4"], ["(desk) {", inkSoft]],
    [["  return ", "#c5d8d6"], ["desk", "#f0d56e"], [".projects", inkSoft]],
    [["}", inkSoft]],
  ];
  g.font = "22px Georgia";
  lines.forEach((line, row) => {
    let x = 290;
    const y = 110 + row * 42;
    g.fillStyle = "#667684";
    g.fillText(String(row + 1), 262, y);
    for (const [text, color] of line) {
      g.fillStyle = color;
      g.fillText(text, x, y);
      x += g.measureText(text).width;
    }
  });
  g.fillStyle = "#121820";
  g.fillRect(0, 760, 1280, 40);
  g.fillStyle = "#8aa0a8";
  g.font = "16px Georgia";
  g.fillText("main    utf-8    JavaScript", 24, 786);
  return c;
}

function paintDeck() {
  const c = canvas(640, 420);
  const g = c.getContext("2d");
  g.fillStyle = silver;
  g.fillRect(0, 0, 640, 420);
  g.fillStyle = darken(screen, 0.05);
  roundRect(g, 36, 22, 568, 230, 10);
  g.fill();
  g.fillStyle = mix(screen, palette.sage, 0.45);
  const rows = [14, 14, 13, 12, 10];
  rows.forEach((count, row) => {
    const keyW = row === 4 ? 36 : 32;
    const gap = 6;
    const span = count * keyW + (count - 1) * gap;
    const x0 = (640 - span) / 2;
    for (let col = 0; col < count; col++) {
      const wide = row === 4 && (col === 0 || col === count - 1);
      const w = wide ? keyW + 10 : keyW;
      roundRect(g, x0 + col * (keyW + gap), 36 + row * 42, w, 28, 4);
      g.fill();
    }
  });
  g.fillStyle = mix(silver, palette.cream, 0.25);
  roundRect(g, 230, 292, 180, 100, 14);
  g.fill();
  return c;
}

function paintCork() {
  const c = canvas(512, 360);
  const g = c.getContext("2d");
  g.fillStyle = mix(palette.peach, palette.clay, 0.28);
  g.fillRect(0, 0, 512, 360);
  for (let i = 0; i < 700; i++) {
    g.globalAlpha = 0.22;
    g.fillStyle = i % 2 ? darken(palette.clay, 0.2) : palette.peach;
    g.fillRect((i * 47) % 512, (i * 29) % 360, 3, 2);
  }
  g.globalAlpha = 1;
  return c;
}

function paintBlank(color) {
  const c = canvas(256, 256);
  const g = c.getContext("2d");
  g.fillStyle = color;
  g.fillRect(0, 0, 256, 256);
  return c;
}

function paintWaves() {
  const c = canvas(256, 220);
  const g = c.getContext("2d");
  g.fillStyle = palette.sage;
  g.fillRect(0, 0, 256, 220);
  g.strokeStyle = ink;
  g.lineWidth = 4;
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.moveTo(30, 50 + i * 40);
    g.bezierCurveTo(80, 30 + i * 40, 140, 70 + i * 40, 220, 46 + i * 40);
    g.stroke();
  }
  return c;
}

function paintSwatch(color) {
  const c = canvas(200, 240);
  const g = c.getContext("2d");
  g.fillStyle = palette.cream;
  g.fillRect(0, 0, 200, 240);
  g.fillStyle = color;
  g.fillRect(24, 24, 152, 150);
  return c;
}

function paintHi() {
  const c = canvas(280, 240);
  const g = c.getContext("2d");
  g.fillStyle = palette.butter;
  g.fillRect(0, 0, 280, 240);
  g.fillStyle = ink;
  g.font = "600 54px Georgia";
  g.fillText("hi!", 36, 90);
  g.font = "28px Georgia";
  g.fillText("CS & Finance", 36, 150);
  return c;
}

function paintPolaroid() {
  const c = canvas(240, 280);
  const g = c.getContext("2d");
  g.fillStyle = palette.cream;
  g.fillRect(0, 0, 240, 280);
  const grd = g.createLinearGradient(0, 0, 200, 200);
  grd.addColorStop(0, palette.blush);
  grd.addColorStop(0.5, mix(palette.butter, palette.cream, 0.5));
  grd.addColorStop(1, palette.sage);
  g.fillStyle = grd;
  g.fillRect(18, 18, 204, 180);
  return c;
}

function paintResume() {
  const c = canvas(400, 520);
  const g = c.getContext("2d");
  g.fillStyle = palette.cream;
  g.fillRect(0, 0, 400, 520);
  g.fillStyle = mix(palette.peach, palette.cream, 0.45);
  for (let i = 0; i < 12; i++) g.fillRect(36, 70 + i * 34, 328, 2);
  g.fillStyle = ink;
  g.fillRect(36, 40, 180, 10);
  g.fillRect(36, 150, 250, 8);
  g.fillRect(36, 286, 210, 8);
  return c;
}

function paintLeftPage() {
  const c = canvas(400, 520);
  const g = c.getContext("2d");
  g.fillStyle = palette.cream;
  g.fillRect(0, 0, 400, 520);
  const colors = [palette.butter, palette.blush, palette.sage, palette.blush, mix(palette.sage, palette.cream, 0.4), palette.butter, palette.sage, mix(palette.butter, palette.cream, 0.5), palette.blush];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      g.fillStyle = colors[row * 3 + col];
      g.fillRect(50 + col * 110, 70 + row * 120, 80, 80);
    }
  }
  return c;
}

function paintRightPage() {
  const c = canvas(400, 520);
  const g = c.getContext("2d");
  g.fillStyle = palette.cream;
  g.fillRect(0, 0, 400, 520);
  g.globalAlpha = 0.45;
  g.fillStyle = palette.butter;
  g.beginPath();
  g.ellipse(110, 120, 70, 36, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = palette.sage;
  g.beginPath();
  g.ellipse(280, 360, 80, 40, 0.2, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = palette.blush;
  g.beginPath();
  g.ellipse(300, 140, 50, 28, 0, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 1;

  g.strokeStyle = ink;
  g.lineWidth = 4;
  g.strokeRect(168, 150, 90, 70);
  g.beginPath();
  g.moveTo(213, 150);
  g.lineTo(213, 122);
  g.stroke();
  g.beginPath();
  g.arc(213, 116, 8, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = mix(palette.sage, palette.cream, 0.15);
  g.fillRect(176, 158, 74, 54);
  g.fillStyle = ink;
  g.fillRect(194, 174, 12, 12);
  g.fillRect(222, 174, 12, 12);
  g.fillRect(188, 230, 22, 36);
  g.fillRect(216, 230, 22, 36);
  g.fillStyle = palette.blush;
  g.fillRect(176, 228, 74, 40);

  g.fillStyle = mix(palette.butter, palette.clay, 0.45);
  g.beginPath();
  g.moveTo(70, 340);
  g.lineTo(86, 310);
  g.lineTo(102, 340);
  g.fill();
  g.beginPath();
  g.moveTo(108, 340);
  g.lineTo(124, 310);
  g.lineTo(140, 340);
  g.fill();
  g.beginPath();
  g.arc(104, 360, 28, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(104, 410, 36, 24, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = ink;
  g.beginPath();
  g.arc(94, 356, 4, 0, Math.PI * 2);
  g.arc(116, 356, 4, 0, Math.PI * 2);
  g.fill();

  g.fillStyle = palette.butter;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.beginPath();
    g.arc(310 + Math.cos(a) * 22, 200 + Math.sin(a) * 22, 16, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = palette.blush;
  g.beginPath();
  g.arc(310, 200, 12, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = leaf;
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(310, 220);
  g.lineTo(300, 300);
  g.stroke();
  return c;
}

function paintHeart() {
  const c = canvas(128, 128);
  const g = c.getContext("2d");
  g.fillStyle = palette.clay;
  g.beginPath();
  g.moveTo(64, 108);
  g.bezierCurveTo(64, 108, 12, 72, 12, 40);
  g.bezierCurveTo(12, 16, 36, 12, 64, 36);
  g.bezierCurveTo(92, 12, 116, 16, 116, 40);
  g.bezierCurveTo(116, 72, 64, 108, 64, 108);
  g.fill();
  return c;
}

function paintCode() {
  const c = canvas(220, 120);
  const g = c.getContext("2d");
  g.fillStyle = palette.cream;
  roundRect(g, 4, 4, 212, 112, 16);
  g.fill();
  g.fillStyle = ink;
  g.font = "600 48px Georgia";
  g.fillText("code", 36, 76);
  return c;
}

function paintDiy() {
  const c = canvas(180, 100);
  const g = c.getContext("2d");
  g.fillStyle = ink;
  g.font = "700 54px Georgia";
  g.fillText("DIY", 16, 68);
  return c;
}

function paintFlower() {
  const c = canvas(128, 128);
  const g = c.getContext("2d");
  g.fillStyle = palette.blush;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    g.beginPath();
    g.arc(64 + Math.cos(a) * 28, 64 + Math.sin(a) * 28, 22, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = palette.butter;
  g.beginPath();
  g.arc(64, 64, 16, 0, Math.PI * 2);
  g.fill();
  return c;
}

function paintPans() {
  const c = canvas(320, 200);
  const g = c.getContext("2d");
  g.fillStyle = mix(palette.cream, palette.peach, 0.25);
  g.fillRect(0, 0, 320, 200);
  const colors = [palette.butter, palette.blush, palette.sage, leaf, mix(palette.sage, palette.cream, 0.15), palette.clay, ink, mix(palette.butter, palette.cream, 0.5)];
  colors.forEach((color, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    g.fillStyle = color;
    roundRect(g, 16 + col * 76, 18 + row * 88, 60, 70, 6);
    g.fill();
  });
  return c;
}

function paintGrid() {
  const c = canvas(256, 256);
  const g = c.getContext("2d");
  g.fillStyle = leafDeep;
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = palette.cream;
  g.globalAlpha = 0.35;
  g.lineWidth = 1;
  for (let i = 0; i <= 8; i++) {
    g.beginPath();
    g.moveTo(i * 32, 0);
    g.lineTo(i * 32, 256);
    g.stroke();
    g.beginPath();
    g.moveTo(0, i * 32);
    g.lineTo(256, i * 32);
    g.stroke();
  }
  return c;
}

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
