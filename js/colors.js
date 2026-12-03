// Six pastels sampled from the reference photo. The scene takes every
// colour from here, including the darker notes, which are these same
// colours pushed toward black.

export const palette = {
  cream: "#f6f1e8",
  blush: "#f0c8c4",
  butter: "#f0d56e",
  sage: "#c5d8d6",
  peach: "#e8c49a",
  clay: "#c45c38",
};

export function mix(a, b, t) {
  const from = rgb(a);
  const to = rgb(b);
  return hex(from.map((channel, i) => from[i] + (to[i] - channel) * t));
}

export function darken(color, t) {
  return hex(rgb(color).map((channel) => channel * (1 - t)));
}

function rgb(color) {
  const value = parseInt(color.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function hex(channels) {
  return "#" + channels.map((channel) => {
    const byte = Math.max(0, Math.min(255, Math.round(channel)));
    return byte.toString(16).padStart(2, "0");
  }).join("");
}
