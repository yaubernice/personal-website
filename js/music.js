import { music } from "../data/musicData.js";

const musicDialog = document.querySelector("#music");
let previewAudio = null;
let activeTrack = "";

const esc = (value) => String(value ?? "")
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

function barsMarkup() {
  return Array.from({ length: 16 }, (_, index) => (
    `<i class="vinyl-bar" style="--i:${index}"></i>`
  )).join("");
}

function diskCard(track, index) {
  return `
    <button
      type="button"
      class="vinyl-disk"
      style="--tilt:${esc(track.tilt)}deg; --sx:${esc(track.sx)}; --sy:${esc(track.sy)}; --delay:${40 + index * 90}ms"
      data-track="${esc(track.id)}"
      aria-label="${esc(track.title)} by ${esc(track.artist)}"
    >
      <span class="vinyl-plate">
        <span class="vinyl-halo" aria-hidden="true"></span>
        <span class="vinyl-bars" aria-hidden="true">${barsMarkup()}</span>
        <img class="vinyl-face" src="${esc(track.cover)}" alt="" draggable="false" />
      </span>
      <span class="vinyl-meta">
        <strong>${esc(track.title)}</strong>
        <em>${esc(track.artist)}</em>
      </span>
    </button>`;
}

function stopPreview() {
  if (!previewAudio) return;
  previewAudio.pause();
  previewAudio.removeAttribute("src");
  previewAudio.load();
  previewAudio = null;
  activeTrack = "";
  musicDialog?.querySelectorAll(".vinyl-disk.is-playing").forEach((node) => {
    node.classList.remove("is-playing");
  });
}

function playPreview(track, button) {
  if (!track?.preview) return;
  if (activeTrack === track.id && previewAudio && !previewAudio.paused) {
    stopPreview();
    return;
  }
  stopPreview();
  previewAudio = new Audio(track.preview);
  previewAudio.preload = "auto";
  activeTrack = track.id;
  button?.classList.add("is-playing");
  previewAudio.addEventListener("ended", () => {
    button?.classList.remove("is-playing");
    activeTrack = "";
    previewAudio = null;
  }, { once: true });
  previewAudio.play().catch(() => {
    button?.classList.remove("is-playing");
    activeTrack = "";
    previewAudio = null;
  });
}

function bindDisks() {
  const root = musicDialog?.querySelector("[data-music-scatter]");
  if (!root || root.dataset.bound === "1") return;
  root.dataset.bound = "1";
  root.addEventListener("click", (event) => {
    const button = event.target.closest(".vinyl-disk");
    if (!button) return;
    event.preventDefault();
    const track = (music.tracks || []).find((item) => item.id === button.dataset.track);
    if (!track) return;
    playPreview(track, button);
  });
}

function renderMusic() {
  const root = musicDialog?.querySelector("[data-music-scatter]");
  if (!root) return;
  root.innerHTML = (music.tracks || []).map(diskCard).join("");
  bindDisks();
}

export function showMusicStudio() {
  renderMusic();
  document.body.classList.add("is-music");
}

export function hideMusicChrome() {
  stopPreview();
  document.body.classList.remove("is-music");
}
