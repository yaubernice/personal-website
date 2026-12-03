// Parallax for the desk.
// The pointer is eased toward with a first-order lag: each frame closes a
// fixed fraction of the remaining gap. The fraction comes from the frame
// time, so a 30 Hz machine and a 120 Hz machine travel the same path.
// A zoom spring can live beside this later. This one does not overshoot.

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function createCamera({ range = 36, tau = 0.16 } = {}) {
  let targetX = 0;
  let targetY = 0;
  let x = 0;
  let y = 0;
  let enabled = true;

  return {
    isEnabled() {
      return enabled;
    },
    // Turning parallax off snaps home. An ease-out from a stale offset
    // would keep the desk drifting after the visitor asked it to stop.
    setEnabled(on) {
      enabled = on;
      if (!on) {
        targetX = 0;
        targetY = 0;
        x = 0;
        y = 0;
      }
    },
    setPointer(nx, ny) {
      if (!enabled) return;
      targetX = clamp(nx, -1, 1);
      targetY = clamp(ny, -1, 1);
    },
    step(dt) {
      const frame = Math.min(Math.max(dt, 0), 0.05);
      const blend = 1 - Math.exp(-frame / tau);
      x += (targetX - x) * blend;
      y += (targetY - y) * blend;
    },
    // Depth is 0 at the back wall and 1 at the front of the desk.
    // Vertical travel is shorter so the scene does not bob.
    shift(depth) {
      const amount = clamp(depth, 0, 1);
      return {
        x: -x * range * amount,
        y: -y * range * amount * 0.55,
      };
    },
    // The same eased pointer, as a small camera tilt.
    // Positive rotateX brings the bottom of the desk toward the visitor,
    // so a pointer in the lower half of the page looks down onto it.
    // Negative rotateY brings the right side forward.
    look() {
      return {
        rotateX: y * 6,
        rotateY: -x * 8,
      };
    },
  };
}
