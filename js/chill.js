import { chill } from "../data/chillData.js";

const chillDialog = document.querySelector("#chill");

const esc = (value) => String(value ?? "")
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

function section(label, items) {
  return `
    <section class="chill-card">
      <h3>${esc(label)}</h3>
      <ul class="chill-list">
        ${(items || []).map((item) => `
          <li>
            <strong>${esc(item.title)}</strong>
            <span>${esc(item.note)}</span>
          </li>
        `).join("")}
      </ul>
    </section>`;
}

function renderChill() {
  const root = chillDialog?.querySelector("[data-studio-chill]");
  if (!root) return;
  root.innerHTML = `
    <header class="studio-resume-head chill-head">
      <div>
        <h2 id="chill-title">${esc(chill.title)}</h2>
        <p class="studio-resume-headline">${esc(chill.subtitle)}</p>
        <p class="chill-blurb">${esc(chill.blurb)}</p>
      </div>
      <div class="studio-resume-actions">
        <button type="button" class="studio-x" data-close title="Close">×</button>
      </div>
    </header>
    <div class="chill-grid">
      ${section("Reading", chill.reading)}
      ${section("Watching", chill.watching)}
      ${section("Listening", chill.listening)}
      ${section("Hobbies", chill.hobbies)}
    </div>`;
}

export function showChillStudio() {
  renderChill();
  document.body.classList.add("is-chill", "is-studio");
}

export function hideChillChrome() {
  document.body.classList.remove("is-chill");
}
