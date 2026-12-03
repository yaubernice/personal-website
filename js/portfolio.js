import { filters, projects, resume } from "../data/portfolioData.js";

const projectsDialog = document.querySelector("#projects");
const resumeDialog = document.querySelector("#resume");

let activeFilter = "all";
let activeProjectId = projects[0]?.id || "";
let activeShot = 0;
let mediaMode = "shots";
let onOpenProject = null;
let lightboxEl = null;

const esc = (value) => String(value ?? "")
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

function iconSvg(kind) {
  const icons = {
    chart: '<path d="M4 16l4-4 3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 19h16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
    bars: '<path d="M5 17V10M10 17V7M15 17v-5M20 17V5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
    chat: '<path d="M5 6.5h14v8H9l-4 3v-3H5z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',
    nodes: '<circle cx="7" cy="8" r="2" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="17" cy="7" r="2" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="16" r="2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M9 9l2.2 5M15 9l-2.2 5M9 8h6" fill="none" stroke="currentColor" stroke-width="1.3"/>',
    image: '<rect x="4.5" y="5.5" width="15" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="9" cy="10" r="1.3" fill="currentColor"/><path d="M5.5 16l4-3.5 3 2.5 3.5-4 2.5 5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>',
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[kind] || icons.bars}</svg>`;
}

function filteredProjects() {
  if (activeFilter === "all") return projects;
  return projects.filter((item) => item.categories.includes(activeFilter));
}

function projectById(id) {
  return projects.find((item) => item.id === id) || filteredProjects()[0] || projects[0];
}

function ensureLightbox() {
  if (lightboxEl) return lightboxEl;
  lightboxEl = document.createElement("div");
  lightboxEl.className = "studio-lightbox";
  lightboxEl.hidden = true;
  lightboxEl.innerHTML = `
    <figure class="studio-lightbox-frame">
      <button type="button" class="studio-lightbox-close" data-lightbox-close aria-label="Close">×</button>
      <img alt="">
    </figure>
  `;
  lightboxEl.addEventListener("click", (event) => {
    if (event.target.closest("[data-lightbox-close]") || event.target === lightboxEl) {
      closeLightbox();
    }
  });
  // Keep lightbox inside the projects dialog so it sits in the modal top-layer
  // (body-mounted overlays render behind <dialog showModal()> and look blurry).
  (projectsDialog || document.body).append(lightboxEl);
  projectsDialog?.addEventListener("cancel", (event) => {
    if (!lightboxEl || lightboxEl.hidden) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    closeLightbox();
  }, true);
  return lightboxEl;
}

function openLightbox(src, alt) {
  const box = ensureLightbox();
  if (projectsDialog && box.parentElement !== projectsDialog) {
    projectsDialog.append(box);
  }
  const img = box.querySelector("img");
  img.src = src;
  img.alt = alt || "";
  box.hidden = false;
}

function closeLightbox() {
  if (!lightboxEl) return;
  lightboxEl.hidden = true;
  const img = lightboxEl.querySelector("img");
  if (img) img.removeAttribute("src");
}

function equityChart(chart) {
  if (!chart) return "";
  if (chart.kind === "allocation" && chart.slices?.length) {
    const colors = ["#c9896b", "#7eb8a8", "#9aa7b5", "#d4b483", "#e8a85a"];
    const rows = chart.slices.map((slice, index) => `
      <div class="studio-alloc-row">
        <span class="studio-alloc-swatch" style="--swatch:${colors[index % colors.length]}"></span>
        <span class="studio-alloc-name">${esc(slice.label)}</span>
        <span class="studio-alloc-bar"><i style="width:${Number(slice.pct) || 0}%; background:${colors[index % colors.length]}"></i></span>
        <span class="studio-alloc-pct">${esc(slice.pct)}%</span>
      </div>`).join("");
    return `
      <div class="studio-chart" role="img" aria-label="${esc(chart.title)}">
        <p class="studio-chart-title">${esc(chart.title)}</p>
        <div class="studio-alloc">${rows}</div>
        <p class="studio-chart-caption">${esc(chart.caption)}</p>
        <p class="studio-chart-stats">${esc(chart.stats)}</p>
      </div>`;
  }
  return `
    <div class="studio-chart" role="img" aria-label="${esc(chart.title)}">
      <p class="studio-chart-title">${esc(chart.title)}</p>
      <svg class="studio-equity" viewBox="0 0 640 220" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="eqFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="rgba(154,106,58,0.35)"/>
            <stop offset="100%" stop-color="rgba(154,106,58,0)"/>
          </linearGradient>
        </defs>
        <path d="M20 170 C80 165, 110 150, 150 145 S230 150, 270 120 S350 70, 400 85 S480 130, 520 95 S600 40, 620 35 L620 200 L20 200 Z" fill="url(#eqFill)"/>
        <path d="M20 170 C80 165, 110 150, 150 145 S230 150, 270 120 S350 70, 400 85 S480 130, 520 95 S600 40, 620 35" fill="none" stroke="#9a6a3a" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M20 175 C120 172, 220 168, 320 160 S500 150, 620 145" fill="none" stroke="rgba(60,48,36,0.2)" stroke-width="1.5" stroke-dasharray="4 5"/>
      </svg>
      <p class="studio-chart-caption">${esc(chart.caption)}</p>
      <p class="studio-chart-stats">${esc(chart.stats)}</p>
    </div>`;
}

function shotGallery(project) {
  const shots = project.media?.shots || [];
  if (!shots.length) {
    if (project.media?.chart) return equityChart(project.media.chart);
    return `<div class="studio-empty">Screenshots coming soon.</div>`;
  }
  const index = Math.min(Math.max(activeShot, 0), shots.length - 1);
  const shot = shots[index];
  return `
    <div class="studio-gallery">
      <button type="button" class="studio-hero-shot" data-lightbox-src="${esc(shot.src)}" data-lightbox-alt="${esc(shot.alt)}" title="Click to zoom">
        <img src="${esc(shot.src)}" alt="${esc(shot.alt)}">
      </button>
      ${shots.length > 1 ? `
        <div class="studio-thumbs" role="tablist" aria-label="Screenshots">
          ${shots.map((item, i) => `
            <button type="button" class="studio-thumb${i === index ? " is-on" : ""}" data-shot="${i}" role="tab" aria-selected="${i === index}">
              <img src="${esc(item.src)}" alt="">
            </button>
          `).join("")}
        </div>` : ""}
    </div>`;
}

function mediaBlock(project) {
  const media = project.media || {};
  const hasShots = !!media.shots?.length;
  const hasChart = !!media.chart;
  const mode = mediaMode === "chart" && hasChart
    ? "chart"
    : mediaMode === "video" && media.video
      ? "video"
      : "shots";

  const tabs = [
    hasShots || !hasChart ? ["shots", "Screenshots"] : null,
    hasChart ? ["chart", "Mini demo"] : null,
    media.video ? ["video", "Demo"] : null,
  ].filter(Boolean);

  let body = "";
  if (mode === "chart") body = equityChart(media.chart);
  else if (mode === "video") {
    body = `<div class="studio-video"><a href="${esc(media.video)}" target="_blank" rel="noopener noreferrer">Open demo</a></div>`;
  } else {
    body = shotGallery(project);
  }

  return `
    <div class="studio-media">
      ${tabs.length > 1 ? `
        <div class="studio-media-tabs" role="tablist">
          ${tabs.map(([id, label]) => `
            <button type="button" class="studio-media-tab${mode === id ? " is-on" : ""}" data-media-tab="${id}" role="tab" aria-selected="${mode === id}">${label}</button>
          `).join("")}
        </div>` : ""}
      ${body}
    </div>`;
}

function stackMatrix(stack) {
  return Object.entries(stack || {}).map(([group, items]) => `
    <div class="studio-stack-group">
      <p class="studio-stack-label">${esc(group)}</p>
      <ul class="studio-pills">${items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
    </div>
  `).join("");
}

function metricsRow(project) {
  const metrics = project.metrics || [];
  if (!metrics.length) return "";
  return `
    <section class="studio-metrics" aria-label="Key metrics">
      ${metrics.map((item) => `
        <article class="studio-metric">
          <p class="studio-metric-value">${esc(item.value)}</p>
          <p class="studio-metric-label">${esc(item.label)}</p>
        </article>
      `).join("")}
    </section>`;
}

function pipelineRow(project) {
  const steps = project.pipeline || [];
  if (!steps.length) return "";
  return `
    <section class="studio-block">
      <h4>System architecture / data flow</h4>
      <ol class="studio-pipeline">
        ${steps.map((step, index) => `
          <li class="studio-pipe">
            <span class="studio-pipe-step">${index + 1}</span>
            <span class="studio-pipe-copy">
              <strong>${esc(step.title)}</strong>
              <span>${esc(step.detail)}</span>
            </span>
          </li>
        `).join("")}
      </ol>
    </section>`;
}

function caseHeader(project) {
  const actions = [];
  if (project.demo) {
    actions.push(`<a class="studio-btn studio-btn-primary" href="${esc(project.demo)}" target="_blank" rel="noopener noreferrer">Live Demo</a>`);
  }
  if (project.github) {
    actions.push(`<a class="studio-btn" href="${esc(project.github)}" target="_blank" rel="noopener noreferrer">GitHub Repo</a>`);
  }
  const kpis = (project.metrics || []).slice(0, 3).map((item) => `
    <span class="studio-kpi">${esc(item.label)} <strong>${esc(item.value)}</strong></span>
  `).join("");

  return `
    <header class="studio-case-head">
      <div class="studio-case-copy">
        <div class="studio-case-top">
          <h3>${esc(project.title)}</h3>
          <button type="button" class="studio-x" data-close title="Close">×</button>
        </div>
        <p class="studio-case-sub">${esc(project.subtitle)}</p>
        <div class="studio-case-meta">
          ${kpis}
          ${project.badge ? `<span class="studio-award">${esc(project.badge)}</span>` : ""}
        </div>
        ${actions.length ? `<div class="studio-actions">${actions.join("")}</div>` : ""}
      </div>
    </header>`;
}

function renderProjectStage(project) {
  if (!project) return `<p class="studio-empty">No projects in this filter.</p>`;
  return `
    ${caseHeader(project)}
    ${mediaBlock(project)}
    ${metricsRow(project)}
    <section class="studio-block">
      <h4>Tech stack</h4>
      <div class="studio-stack-matrix">${stackMatrix(project.stack)}</div>
    </section>
    <section class="studio-block">
      <h4>What I built</h4>
      <ul class="studio-bullets">${(project.built || []).map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
    </section>
    ${pipelineRow(project)}
    <section class="studio-block">
      <h4>Engineering trade-offs & challenges</h4>
      <ul class="studio-bullets">${(project.tradeoffs || project.architectureNotes || []).map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
    </section>
    <section class="studio-block">
      <h4>Measured impact</h4>
      <ul class="studio-bullets">${(project.impact || []).map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
    </section>`;
}

function renderProjectsDrawer() {
  const list = filteredProjects();
  if (!list.some((item) => item.id === activeProjectId)) {
    activeProjectId = list[0]?.id || "";
  }
  const project = projectById(activeProjectId);
  const root = projectsDialog.querySelector("[data-studio-projects]");
  if (!root) return;

  root.innerHTML = `
    <aside class="studio-rail">
      <header class="studio-rail-head">
        <div class="studio-rail-title">
          <svg class="studio-folder" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 6.5h6l1.6 2H20.5v9.5h-17V6.5z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>
          <h2 id="projects-title">Projects <span>(${projects.length})</span></h2>
        </div>
        <div class="studio-filters" role="tablist" aria-label="Project filters">
          ${filters.map((item) => `
            <button type="button" class="studio-filter${activeFilter === item.id ? " is-on" : ""}" data-filter="${item.id}">${esc(item.label)}</button>
          `).join("")}
        </div>
      </header>
      <div class="studio-tabs" role="list">
        ${list.map((item) => `
          <button type="button" class="studio-tab${item.id === activeProjectId ? " is-on" : ""}" data-project="${item.id}" role="listitem">
            <span class="studio-tab-badge tone-${esc(item.badgeTone)}">${esc(item.badge)}</span>
            <span class="studio-tab-name">${esc(item.title)}</span>
            <span class="studio-tab-sub">${esc(item.subtitle)}</span>
          </button>
        `).join("") || `<p class="studio-empty">Nothing in this filter.</p>`}
      </div>
      <a class="studio-github-link" href="https://github.com/yaubernice" target="_blank" rel="noopener noreferrer">View all on GitHub →</a>
    </aside>
    <div class="studio-stage" data-studio-stage>
      ${renderProjectStage(project)}
    </div>`;
}

function renderResumeDrawer() {
  const root = resumeDialog.querySelector("[data-studio-resume]");
  if (!root) return;
  const r = resume;
  root.innerHTML = `
    <header class="studio-resume-head">
      <div>
        <h2 id="resume-title">${esc(r.name)}</h2>
        <p class="studio-resume-headline">${esc(r.headline)}</p>
        <div class="studio-contact">
          <a href="mailto:${esc(r.email)}">Email</a>
          ${r.phone ? `<a href="tel:${esc(r.phone)}">Phone</a>` : ""}
          <span>${esc(r.location)}</span>
          <a href="${esc(r.linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a href="${esc(r.github)}" target="_blank" rel="noopener noreferrer">GitHub</a>
        </div>
      </div>
      <div class="studio-resume-actions">
        <a class="studio-btn studio-btn-primary" href="${esc(r.pdf)}" download>Download PDF</a>
        <button type="button" class="studio-btn" data-copy-email>Copy email</button>
        <button type="button" class="studio-x" data-close title="Close">×</button>
      </div>
    </header>
    <div class="studio-resume-grid">
      <div class="studio-resume-left">
        <section class="studio-card">
          <h3>Education</h3>
          <p class="studio-role"><strong>${esc(r.education.school)}</strong> · ${esc(r.education.program)}</p>
          <p class="studio-meta">${esc(r.education.detail)} · ${esc(r.education.dates)}</p>
          <ul class="studio-bullets">${r.education.notes.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
        </section>
        <section class="studio-card">
          <h3>Technical stack</h3>
          <div class="studio-stack-matrix">${stackMatrix(r.stack)}</div>
        </section>
        <section class="studio-card">
          <h3>Achievements</h3>
          <ul class="studio-pills studio-pills-wrap">${r.achievements.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
        </section>
        <section class="studio-card">
          <h3>Languages</h3>
          <ul class="studio-pills">${r.languages.map((item) => `<li>${esc(item.name)} · ${esc(item.level)}</li>`).join("")}</ul>
        </section>
      </div>
      <div class="studio-resume-right">
        <section class="studio-card">
          <h3>Experience</h3>
          ${r.experience.map((job) => `
            <article class="studio-job">
              <header>
                <p class="studio-role"><strong>${esc(job.role)}</strong> · ${esc(job.org)}</p>
                <p class="studio-meta">${esc(job.dates)}</p>
              </header>
              <ul class="studio-bullets">${job.bullets.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
            </article>
          `).join("")}
        </section>
        <section class="studio-card">
          <h3>Featured projects</h3>
          ${r.featured.map((item) => `
            <article class="studio-featured">
              <p class="studio-role"><strong>${esc(item.title)}</strong></p>
              <p class="studio-meta">${esc(item.blurb)}</p>
              <button type="button" class="studio-jump" data-jump-project="${esc(item.id)}">View architecture &amp; demo →</button>
            </article>
          `).join("")}
        </section>
      </div>
    </div>`;
}

function bindProjectsEvents() {
  const root = projectsDialog.querySelector("[data-studio-projects]");
  if (!root || root.dataset.bound === "1") return;
  root.dataset.bound = "1";
  root.addEventListener("click", (event) => {
    const filter = event.target.closest("[data-filter]");
    if (filter) {
      activeFilter = filter.dataset.filter;
      activeShot = 0;
      renderProjectsDrawer();
      return;
    }
    const tab = event.target.closest("[data-project]");
    if (tab) {
      activeProjectId = tab.dataset.project;
      activeShot = 0;
      const project = projectById(activeProjectId);
      mediaMode = project?.media?.shots?.length
        ? "shots"
        : project?.media?.default || "shots";
      renderProjectsDrawer();
      return;
    }
    const media = event.target.closest("[data-media-tab]");
    if (media) {
      mediaMode = media.dataset.mediaTab;
      renderProjectsDrawer();
      return;
    }
    const shot = event.target.closest("[data-shot]");
    if (shot) {
      activeShot = Number(shot.dataset.shot) || 0;
      renderProjectsDrawer();
      return;
    }
    const zoom = event.target.closest("[data-lightbox-src]");
    if (zoom) {
      openLightbox(zoom.dataset.lightboxSrc, zoom.dataset.lightboxAlt);
    }
  });
}

function bindResumeEvents() {
  const root = resumeDialog.querySelector("[data-studio-resume]");
  if (!root || root.dataset.bound === "1") return;
  root.dataset.bound = "1";
  root.addEventListener("click", async (event) => {
    const copy = event.target.closest("[data-copy-email]");
    if (copy) {
      try {
        await navigator.clipboard.writeText(resume.email);
        copy.textContent = "Copied!";
        window.setTimeout(() => {
          copy.textContent = "Copy email";
        }, 1400);
      } catch (error) {
        copy.textContent = resume.email;
      }
      return;
    }
    const jump = event.target.closest("[data-jump-project]");
    if (jump && typeof onOpenProject === "function") {
      onOpenProject(jump.dataset.jumpProject);
    }
  });
}

export function showProjectsStudio(projectId) {
  if (projectId) activeProjectId = projectId;
  const project = projectById(activeProjectId);
  activeShot = 0;
  mediaMode = project?.media?.shots?.length
    ? "shots"
    : project?.media?.default || "shots";
  renderProjectsDrawer();
  bindProjectsEvents();
  projectsDialog.classList.add("is-ready");
  document.body.classList.add("is-projects", "is-studio");
}

export function showResumeStudio() {
  renderResumeDrawer();
  bindResumeEvents();
  document.body.classList.add("is-resume", "is-studio");
}

export function hideStudioChrome() {
  document.body.classList.remove("is-studio");
  closeLightbox();
}

export function setProjectOpener(fn) {
  onOpenProject = fn;
}

export function getProjectIds() {
  return projects.map((item) => item.id);
}
