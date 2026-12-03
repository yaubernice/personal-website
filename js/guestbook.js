const API = "/api/guestbook";
const LOCAL_KEY = "workbench-guestbook-local";

const esc = (value) => String(value ?? "")
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

const tilts = [-7, 5, -3, 6, -5, 4, -6, 3];
const tones = ["butter", "pale", "mist", "butter", "pale"];

function localNotes() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
  } catch (error) {
    return [];
  }
}

function saveLocal(notes) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(notes.slice(0, 40)));
  } catch (error) {
    /* private mode */
  }
}

async function fetchNotes() {
  try {
    const response = await fetch(API, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error("guestbook unavailable");
    const data = await response.json();
    return { notes: Array.isArray(data.notes) ? data.notes : [], source: "api" };
  } catch (error) {
    return { notes: localNotes(), source: "local" };
  }
}

async function postNote({ name, message }) {
  const payload = {
    name: String(name || "visitor").trim().slice(0, 40) || "visitor",
    message: String(message || "").trim().slice(0, 220),
  };
  if (payload.message.length < 2) throw new Error("Write a little note first.");

  try {
    const response = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || "Could not pin the note.");
    }
    const data = await response.json();
    return { note: data.note, source: "api" };
  } catch (error) {
    // Validation / API business errors should surface; network misses fall back locally.
    if (error instanceof TypeError || /Failed to fetch|NetworkError|guestbook unavailable/i.test(error.message || "")) {
      const note = {
        id: `local-${Date.now()}`,
        name: payload.name,
        message: payload.message,
        createdAt: new Date().toISOString(),
        local: true,
      };
      saveLocal([note, ...localNotes()]);
      return { note, source: "local" };
    }
    throw error;
  }
}

function noteCard(note, index) {
  const tone = tones[index % tones.length];
  const tilt = tilts[index % tilts.length];
  const when = note.createdAt
    ? new Date(note.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })
    : "";
  return `
    <article class="sticky guestbook-sticky ${tone}" style="--tilt:${tilt}deg">
      <span class="sticky-pin" aria-hidden="true"></span>
      <span class="sticky-label">${esc(note.name || "visitor")}${when ? ` · ${esc(when)}` : ""}</span>
      <p>${esc(note.message)}</p>
    </article>`;
}

function composeCard() {
  return `
    <form class="guestbook-compose sticky pale" data-guestbook-form style="--tilt:2deg">
      <span class="sticky-pin" aria-hidden="true"></span>
      <span class="sticky-label">leave a sticky</span>
      <label class="guestbook-field">
        <span class="visually-hidden">Name</span>
        <input name="name" maxlength="40" placeholder="your name (optional)" autocomplete="nickname">
      </label>
      <label class="guestbook-field">
        <span class="visually-hidden">Note</span>
        <textarea name="message" maxlength="220" rows="3" placeholder="say hi · leave a soft note" required></textarea>
      </label>
      <div class="guestbook-actions">
        <button type="submit" class="studio-btn studio-btn-primary">Pin it</button>
        <p class="guestbook-status" data-guestbook-status hidden></p>
      </div>
    </form>`;
}

function ensureMount() {
  const tools = document.querySelector("#tools");
  if (!tools) return null;
  let mount = tools.querySelector("[data-guestbook]");
  if (!mount) {
    mount = document.createElement("div");
    mount.className = "guestbook-wall";
    mount.dataset.guestbook = "1";
    mount.setAttribute("aria-label", "Guestbook stickies");
    tools.append(mount);
  }
  return mount;
}

function bindForm(mount, onRefresh) {
  const form = mount.querySelector("[data-guestbook-form]");
  if (!form || form.dataset.bound === "1") return;
  form.dataset.bound = "1";
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const status = form.querySelector("[data-guestbook-status]");
    const button = form.querySelector("button[type='submit']");
    const data = new FormData(form);
    button.disabled = true;
    if (status) {
      status.hidden = false;
      status.textContent = "Pinning…";
    }
    try {
      const result = await postNote({
        name: data.get("name"),
        message: data.get("message"),
      });
      form.reset();
      if (status) {
        status.textContent = result.source === "api"
          ? "Pinned to the corkboard."
          : "Saved on this device (start server.py for shared notes).";
      }
      await onRefresh();
    } catch (error) {
      if (status) status.textContent = error.message || "Could not pin the note.";
    } finally {
      button.disabled = false;
    }
  });
}

export async function mountGuestbook() {
  const mount = ensureMount();
  if (!mount) return;
  const { notes, source } = await fetchNotes();
  const shown = notes.slice(0, 12);
  mount.innerHTML = `
    <div class="guestbook-head">
      <p class="guestbook-kicker">Guestbook</p>
      <p class="guestbook-hint">${source === "api"
        ? "Leave a sticky for the next visitor."
        : "Leave a sticky — run <code>python3 server.py</code> to share notes across visitors."}</p>
    </div>
    <div class="guestbook-notes">
      ${composeCard()}
      ${shown.map(noteCard).join("")}
    </div>`;
  bindForm(mount, mountGuestbook);
}
