/* =====================================================================
   TEJAS G — OBSIDIAN ATELIER & LIQUID-GLASS 3D PORTFOLIO ENGINE
   Smooth RAF-Interpolated 3D Art Gallery Slider + Glass Spotlight
   + Full Daily Log / Certificate / Project Studio
   ===================================================================== */
(function () {
  "use strict";

  const DRAFT_KEY = "tejas_portfolio_draft_v1";
  const TOKEN_KEY = "tejas_portfolio_gh_token_v1";
  const LIKES_KEY = "tejas_portfolio_likes_v1";

  let baseData = null;
  let data = null;
  let heroPaused = false;
  let activeProjectFilter = "All";
  let activeLogFilter = "All";
  let activeYearFilter = "All";
  let indexQuery = "";
  let labCtrl = null;
  let activePipelineIdx = 0;
  let activeStageId = "ingest";
  let tourTimer = null;

  // 3D Curved Gallery Slider State (smooth spring interpolation)
  let sliderTarget = 0;
  let sliderPos = 0;
  let sliderCards = [];
  let sliderRafStarted = false;
  let likedIds = new Set();

  try {
    const rawLikes = JSON.parse(localStorage.getItem(LIKES_KEY) || "[]");
    if (Array.isArray(rawLikes)) likedIds = new Set(rawLikes);
  } catch (_) {}

  // Ambient glow colors curated per project vibe (luxury museum tones)
  const EXHIBIT_GLOWS = {
    "sound-intelligence": "radial-gradient(ellipse 55% 50% at 50% 50%, rgba(110, 175, 235, 0.24), rgba(214, 178, 116, 0.12) 48%, transparent 74%)",
    "simpy-netsim-3d": "radial-gradient(ellipse 55% 50% at 50% 50%, rgba(110, 231, 183, 0.20), rgba(214, 178, 116, 0.12) 48%, transparent 74%)",
    "resume-ai": "radial-gradient(ellipse 55% 50% at 50% 50%, rgba(182, 172, 245, 0.22), rgba(214, 178, 116, 0.10) 48%, transparent 74%)",
    "predictive-maintenance": "radial-gradient(ellipse 55% 50% at 50% 50%, rgba(235, 194, 120, 0.26), rgba(148, 120, 82, 0.12) 48%, transparent 74%)",
    "scapy-3d-lab": "radial-gradient(ellipse 55% 50% at 50% 50%, rgba(125, 200, 235, 0.22), rgba(214, 178, 116, 0.10) 48%, transparent 74%)",
    "universe-3d-explainer": "radial-gradient(ellipse 55% 50% at 50% 50%, rgba(244, 212, 152, 0.25), rgba(120, 130, 215, 0.14) 48%, transparent 74%)",
    "ml-projects": "radial-gradient(ellipse 55% 50% at 50% 50%, rgba(168, 199, 250, 0.20), rgba(214, 178, 116, 0.12) 48%, transparent 74%)",
    "ai-resume-screener": "radial-gradient(ellipse 55% 50% at 50% 50%, rgba(224, 182, 138, 0.24), rgba(157, 122, 71, 0.12) 48%, transparent 74%)",
  };

  const esc = (str) =>
    String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const safeUrl = (url) => {
    if (!url) return "";
    const s = String(url).trim();
    return /^(https?:|mailto:|assets\/|\.\/)/i.test(s) ? s : "";
  };

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => { el.hidden = true; }, 2900);
  }

  function formatDate(iso) {
    if (!iso) return "";
    const d = new Date(iso + "T00:00:00");
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  function todayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function hasDraft() { return Boolean(localStorage.getItem(DRAFT_KEY)); }

  function saveDraft(updated) {
    updated.meta = updated.meta || {};
    updated.meta.lastUpdated = todayISO();
    localStorage.setItem(DRAFT_KEY, JSON.stringify(updated));
    data = updated;
    updateDraftBanner();
    renderAll();
  }

  function updateDraftBanner() {
    const banner = document.getElementById("draft-banner");
    if (banner) banner.hidden = !hasDraft();
  }

  /* ---------------- RENDER: PROFILE ---------------- */
  function renderProfile() {
    const p = data.profile;
    document.getElementById("brand-name").textContent = p.name;
    document.getElementById("brand-tagline").textContent = "ai & ml atelier.";
    document.getElementById("hero-status").textContent = p.status;
    document.getElementById("hero-note").textContent = "AI & ML student atelier · 2026";
    document.getElementById("hero-subtitle").textContent = p.subtitle;
    document.getElementById("hero-github-link").href = safeUrl(p.github);

    document.getElementById("about-motto").textContent = `"${p.motto}"`;
    document.getElementById("about-bio").textContent = p.bio;

    document.getElementById("about-principles").innerHTML = p.principles
      .map(
        (pr) => `
        <div class="principle-card glass-panel">
          <span class="principle-num">${esc(pr.num)}</span>
          <h4>${esc(pr.title)}</h4>
          <p>${esc(pr.text)}</p>
        </div>`
      )
      .join("");

    document.getElementById("about-skills").innerHTML = p.skills
      .map(
        (g) => `
        <div class="skill-group">
          <span class="skill-group-lbl">${esc(g.group)}</span>
          <div class="skill-chips">
            ${g.items.map((item) => `<span class="skill-chip">${esc(item)}</span>`).join("")}
          </div>
        </div>`
      )
      .join("");

    const emailEl = document.getElementById("footer-email");
    emailEl.textContent = p.email;
    emailEl.href = `mailto:${p.email}`;
    document.getElementById("footer-avatar").src = safeUrl(p.avatar);
    document.getElementById("footer-year").textContent = new Date().getFullYear();

    document.getElementById("footer-socials").innerHTML = [
      { label: "GitHub ↗", url: p.github },
      { label: "LinkedIn ↗", url: p.linkedin },
      { label: "Instagram ↗", url: p.instagram },
    ]
      .filter((s) => safeUrl(s.url))
      .map(
        (s) => `<a class="social-pill" href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a>`
      )
      .join("");

    document.getElementById("stat-projects").textContent = data.projects.length;
    document.getElementById("stat-logs").textContent = data.dailyLogs.length;
    document.getElementById("stat-certs").textContent = data.certificates.length;
  }

  /* ---------------- 3D CURVED GLASS GALLERY SLIDER ---------------- */
  function modWrap(offset, total) {
    let d = offset % total;
    if (d > total / 2) d -= total;
    if (d < -total / 2) d += total;
    return d;
  }

  function activeIndex() {
    const total = data.projects.length;
    return ((Math.round(sliderTarget) % total) + total) % total;
  }

  function updateDock() {
    const total = data.projects.length;
    if (!total) return;
    const idx = activeIndex();
    const proj = data.projects[idx];
    document.getElementById("dock-index").textContent = `${String(idx + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
    document.getElementById("dock-title").textContent = proj.title;

    const liked = likedIds.has(proj.id);
    const heartBtn = document.getElementById("btn-slide-like");
    const heartIcon = document.getElementById("dock-heart-icon");
    heartBtn.classList.toggle("is-liked", liked);
    heartIcon.textContent = liked ? "♥" : "♡";

    document.querySelectorAll("#gallery-dots .g-dot").forEach((dot, i) => {
      dot.classList.toggle("is-active", i === idx);
    });

    const glow = document.getElementById("gallery-ambient-glow");
    if (glow) {
      glow.style.background =
        EXHIBIT_GLOWS[proj.id] ||
        "radial-gradient(ellipse 52% 48% at 50% 52%, rgba(214, 178, 116, 0.22), transparent 72%)";
    }
  }

  function stepSlide(delta) {
    sliderTarget += delta;
    updateDock();
  }

  function goToSlide(targetIdx) {
    const total = data.projects.length;
    const current = activeIndex();
    const diff = modWrap(targetIdx - current, total);
    sliderTarget += diff;
    updateDock();
  }

  function startSliderLoop() {
    if (sliderRafStarted) return;
    sliderRafStarted = true;

    function tick() {
      const total = sliderCards.length;
      if (total > 0) {
        sliderPos += (sliderTarget - sliderPos) * 0.085;
        if (Math.abs(sliderTarget - sliderPos) < 0.0005) sliderPos = sliderTarget;

        const isMobile = window.innerWidth < 760;
        const spreadX = isMobile ? 215 : 292;
        const activeIdx = activeIndex();

        sliderCards.forEach((card, i) => {
          const offset = modWrap(i - sliderPos, total);
          const absO = Math.abs(offset);

          const tx = offset * spreadX * (1 - Math.min(absO, 3) * 0.05);
          const tz = 90 - Math.min(absO, 3) * 145;
          const ry = Math.max(-44, Math.min(44, -offset * 24));
          const ty = -24 + Math.min(absO, 3) * 12;
          const sc = Math.max(0.66, 1.02 - absO * 0.14);
          const op = absO > 2.65 ? 0 : Math.max(0, 1 - absO * 0.27);
          const blur = absO < 0.4 ? 0 : Math.min(3.5, (absO - 0.35) * 1.15);

          card.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, ${tz.toFixed(2)}px) rotateY(${ry.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
          card.style.opacity = op.toFixed(3);
          card.style.zIndex = String(Math.round(50 - absO * 10));
          card.style.filter = `blur(${blur.toFixed(2)}px) brightness(${(1 - Math.min(absO, 3) * 0.14).toFixed(2)})`;
          card.style.pointerEvents = absO > 2.3 ? "none" : "auto";
          card.classList.toggle("is-active", i === activeIdx);
        });
      }
      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  function renderSlider() {
    const track = document.getElementById("slider-track-3d");
    const dots = document.getElementById("gallery-dots");
    if (!track || !dots) return;

    track.innerHTML = data.projects
      .map((proj, idx) => {
        const primaryMetric = (proj.metrics && proj.metrics[0])
          ? `${proj.metrics[0].value} · ${proj.metrics[0].label}`
          : proj.category;
        return `
        <article class="exhibit-card" data-slide-idx="${idx}" aria-label="${esc(proj.title)}">
          <div class="exhibit-img-wrap">
            <img src="${esc(safeUrl(proj.cover) || "assets/projects/cover-ml.jpg")}" alt="${esc(proj.title)}" loading="eager" draggable="false" />
            <div class="exhibit-img-fade"></div>
            <span class="exhibit-badge">EXHIBIT ${String(idx + 1).padStart(2, "0")} · ${esc(proj.status)}</span>
          </div>
          <div class="exhibit-content">
            <span class="exhibit-kicker">${esc(proj.eyebrow || proj.category)}</span>
            <h3 class="exhibit-title">${esc(proj.title)}</h3>
            <p class="exhibit-desc">${esc(proj.shortDesc)}</p>
            <div class="exhibit-foot">
              <span class="exhibit-metric">${esc(primaryMetric)}</span>
              <button type="button" class="exhibit-cta" data-open-project="${esc(proj.id)}">View Exhibit</button>
            </div>
          </div>
        </article>`;
      })
      .join("");

    sliderCards = Array.from(track.querySelectorAll(".exhibit-card"));

    sliderCards.forEach((card, idx) => {
      card.addEventListener("click", (e) => {
        if (e.target.closest("[data-open-project]")) return;
        if (idx === activeIndex()) {
          openProjectModal(data.projects[idx].id);
        } else {
          goToSlide(idx);
        }
      });
    });

    dots.innerHTML = data.projects
      .map((_, i) => `<button type="button" class="g-dot${i === activeIndex() ? " is-active" : ""}" data-dot-idx="${i}" aria-label="Go to exhibit ${i + 1}"></button>`)
      .join("");

    dots.querySelectorAll(".g-dot").forEach((dot) => {
      dot.addEventListener("click", () => goToSlide(Number(dot.dataset.dotIdx)));
    });

    updateDock();
    startSliderLoop();
  }

  function setupSliderGestures() {
    const stage = document.getElementById("gallery-stage-3d");
    if (!stage) return;
    let dragging = false;
    let startX = 0;
    let startTarget = 0;
    let moved = false;

    stage.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      dragging = true;
      moved = false;
      startX = e.clientX;
      startTarget = sliderTarget;
      stage.classList.add("is-dragging");
    });

    window.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) moved = true;
      sliderTarget = startTarget - dx / 260;
      updateDock();
    });

    window.addEventListener("pointerup", () => {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove("is-dragging");
      if (moved) {
        sliderTarget = Math.round(sliderTarget);
        updateDock();
      }
    });

    stage.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); stepSlide(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); stepSlide(-1); }
    });
  }

  /* ---------------- RENDER: GRID VIEW & INDEX ---------------- */
  function renderProjects() {
    renderSlider();

    const pool =
      activeProjectFilter === "All"
        ? data.projects
        : data.projects.filter((p) => p.category === activeProjectFilter);

    const moreWrap = document.getElementById("more-projects");
    moreWrap.innerHTML = pool
      .map((proj) => {
        const repoLink = safeUrl(proj.repoUrl)
          ? `<a href="${esc(safeUrl(proj.repoUrl))}" target="_blank" rel="noopener noreferrer" class="text-action">GitHub ↗</a>`
          : `<span class="mono-micro">${esc(proj.period || proj.date)}</span>`;

        return `
        <article class="bento-card glass-panel reveal">
          <div class="bento-cover" data-open-project="${esc(proj.id)}" role="button" tabindex="0">
            <img src="${esc(safeUrl(proj.cover) || "assets/projects/cover-ml.jpg")}" alt="${esc(proj.title)}" loading="lazy" />
            <span class="bento-status-tag">${esc(proj.status)}</span>
          </div>
          <div class="bento-body">
            <span class="bento-eyebrow">${esc(proj.eyebrow || proj.category)}</span>
            <h4>${esc(proj.title)}</h4>
            <p>${esc(proj.shortDesc)}</p>
            <div class="tag-row">
              ${(proj.stack || []).slice(0, 4).map((t) => `<span class="tech-tag">${esc(t)}</span>`).join("")}
            </div>
            <div class="bento-foot">
              <button type="button" class="text-action" data-open-project="${esc(proj.id)}">View case study →</button>
              ${repoLink}
            </div>
          </div>
        </article>`;
      })
      .join("");

    renderProjectIndex();
    observeReveals();
    attachGlassSpotlights();
  }

  function renderProjectIndex() {
    const q = indexQuery.trim().toLowerCase();
    const list = data.projects.filter((p) => {
      if (!q) return true;
      return `${p.title} ${p.category} ${p.shortDesc} ${(p.stack || []).join(" ")}`.toLowerCase().includes(q);
    });

    const wrap = document.getElementById("index-list");
    if (!list.length) {
      wrap.innerHTML = `<p style="padding:24px;color:var(--taupe);">No projects match "<strong>${esc(indexQuery)}</strong>".</p>`;
      return;
    }

    wrap.innerHTML = list
      .map(
        (p) => `
        <div class="index-row" data-open-project="${esc(p.id)}" role="button" tabindex="0">
          <div class="index-name">
            <strong>${esc(p.title)}</strong>
            <span>${esc((p.stack || []).slice(0, 4).join(" · "))}</span>
          </div>
          <span class="index-cat">${esc(p.category)}</span>
          <span class="index-date">${esc(p.status)}</span>
          <button type="button" class="index-btn" data-open-project="${esc(p.id)}">Details</button>
        </div>`
      )
      .join("");
  }

  /* ---------------- RENDER: CASE STUDY MODAL ---------------- */
  function openProjectModal(projectId) {
    const proj = data.projects.find((p) => p.id === projectId);
    if (!proj) return;

    document.getElementById("modal-project-eyebrow").textContent = `${proj.category} · ${proj.status} · ${proj.period || proj.date}`;
    document.getElementById("modal-project-title").textContent = proj.title;

    const metricsHtml = (proj.metrics || []).length
      ? `<div class="cs-metrics">${proj.metrics
          .map((m) => `<div class="cs-metric"><strong>${esc(m.value)}</strong><span>${esc(m.label)}</span></div>`)
          .join("")}</div>`
      : "";

    const linksHtml = [
      safeUrl(proj.liveUrl) ? `<a class="btn-glass btn-glass-gold btn-sm" href="${esc(safeUrl(proj.liveUrl))}" target="_blank" rel="noopener noreferrer">Open Live Demo ↗</a>` : "",
      safeUrl(proj.repoUrl) ? `<a class="btn-glass btn-glass-clear btn-sm" href="${esc(safeUrl(proj.repoUrl))}" target="_blank" rel="noopener noreferrer">View Source on GitHub ↗</a>` : "",
    ]
      .filter(Boolean)
      .join("");

    const flowHtml = (proj.flow || []).length
      ? `<div class="cs-block"><h4>System Flow</h4><div class="cs-flow">${proj.flow
          .map((step, idx) => `${idx > 0 ? '<span class="cs-flow-arrow">→</span>' : ""}<span class="cs-flow-step">${esc(step)}</span>`)
          .join("")}</div></div>`
      : "";

    const decisionsHtml = (proj.decisions || []).length
      ? `<div class="cs-block"><h4>Engineering Decisions</h4><ul>${proj.decisions.map((d) => `<li>${esc(d)}</li>`).join("")}</ul></div>`
      : "";

    const galleryHtml = (proj.gallery || []).length
      ? `<div class="cs-block"><h4>Evidence &amp; Figures</h4><div class="cs-gallery">${proj.gallery
          .map((g) => `<figure><img src="${esc(safeUrl(g.src))}" alt="${esc(g.caption)}" loading="lazy"/><figcaption>${esc(g.caption)}</figcaption></figure>`)
          .join("")}</div></div>`
      : "";

    document.getElementById("modal-project-body").innerHTML = `
      <img src="${esc(safeUrl(proj.cover) || "assets/projects/cover-ml.jpg")}" alt="${esc(proj.title)}" class="cs-hero-img" />
      ${linksHtml ? `<div style="display:flex;gap:10px;flex-wrap:wrap;">${linksHtml}</div>` : ""}
      ${metricsHtml}
      <div class="cs-block"><h4>Overview</h4><p>${esc(proj.shortDesc)}</p></div>
      ${proj.problem ? `<div class="cs-block"><h4>Problem</h4><p>${esc(proj.problem)}</p></div>` : ""}
      ${flowHtml}
      ${decisionsHtml}
      ${galleryHtml}
      ${proj.validation ? `<div class="cs-block"><h4>Validation &amp; Results</h4><p>${esc(proj.validation)}</p></div>` : ""}
      ${proj.limitations ? `<div class="cs-block"><h4>Scope &amp; Limitations</h4><p>${esc(proj.limitations)}</p></div>` : ""}
      <div class="cs-block"><h4>Tech Stack</h4><div class="tag-row">${(proj.stack || [])
        .map((s) => `<span class="tech-tag">${esc(s)}</span>`)
        .join("")}</div></div>
    `;

    openModal("project-modal");
    history.replaceState(null, "", `#project-${proj.id}`);
  }

  /* ---------------- RENDER: 3D ML LAB ---------------- */
  function renderLab() {
    const pipelines = data.labPipelines || [];
    if (!pipelines.length) return;

    document.getElementById("lab-tabs").innerHTML = pipelines
      .map(
        (p, idx) =>
          `<button type="button" class="lab-tab${idx === activePipelineIdx ? " is-active" : ""}" data-lab-idx="${idx}">${esc(p.num)} · ${esc(p.shortLabel)}</button>`
      )
      .join("");

    const active = pipelines[activePipelineIdx];
    document.getElementById("lab-model-badge").textContent = `${active.num} / ${active.shortLabel}`;
    document.getElementById("lab-title").textContent = active.title;
    document.getElementById("lab-subtitle").textContent = active.subtitle;

    document.getElementById("lab-stages").innerHTML = active.stages
      .map(
        (st) =>
          `<button type="button" class="stage-btn${st.id === activeStageId ? " is-active" : ""}" data-stage="${esc(st.id)}"><span>${esc(st.label)}</span><span>→</span></button>`
      )
      .join("");

    const stObj = active.stages.find((s) => s.id === activeStageId) || active.stages[0];
    document.getElementById("inspector-copy").textContent = stObj.summary;

    document.getElementById("lab-layer-legend").innerHTML = active.layers
      .map((l) => `<span class="legend-chip"><i style="background:${esc(l.color)}"></i>${esc(l.name)}</span>`)
      .join("");

    if (!labCtrl && window.createLabObservatory) {
      labCtrl = window.createLabObservatory(document.getElementById("lab-canvas"), {
        onOrbit(deg) {
          const el = document.getElementById("lab-orbit-readout");
          if (el) el.textContent = `ORBIT ${deg}°`;
        },
      });
    }
    if (labCtrl) {
      labCtrl.setPipeline(active);
      labCtrl.setStage(activeStageId);
    }
  }

  /* ---------------- RENDER: DAILY JOURNAL & HEATMAP ---------------- */
  function renderDaily() {
    const counts = {};
    const bump = (iso) => { if (iso) counts[iso] = (counts[iso] || 0) + 1; };
    data.dailyLogs.forEach((l) => bump(l.date));
    data.certificates.forEach((c) => bump(c.date));
    data.projects.forEach((p) => bump(p.date));

    document.getElementById("streak-projects").textContent = data.projects.length;
    document.getElementById("streak-entries").textContent = data.dailyLogs.length;
    document.getElementById("streak-certs").textContent = data.certificates.length;
    document.getElementById("streak-days").textContent = Object.keys(counts).length;

    const grid = document.getElementById("heatmap-grid");
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const cells = [];
    for (let i = 111; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const c = counts[iso] || 0;
      const lvl = c === 0 ? 0 : c === 1 ? 1 : c === 2 ? 2 : 3;
      cells.push(`<span class="hm-cell hm-${lvl}" title="${esc(iso)}: ${c} update${c === 1 ? "" : "s"}"></span>`);
    }
    grid.innerHTML = cells.join("");

    const sorted = [...data.dailyLogs].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    const filtered = activeLogFilter === "All" ? sorted : sorted.filter((l) => l.type === activeLogFilter);

    const typeClass = (t) => {
      if (t === "Certificate") return "type-certificate";
      if (t === "Learning") return "type-learning";
      if (t === "Experiment") return "type-experiment";
      if (t === "Reading") return "type-reading";
      return "type-project";
    };

    const feed = document.getElementById("daily-feed");
    if (!filtered.length) {
      feed.innerHTML = `<div class="log-card glass-panel" style="grid-column:1/-1;"><h4>No "${esc(activeLogFilter)}" entries yet.</h4><p>Click <strong>+ Log today's entry</strong> above to add one live.</p></div>`;
      return;
    }

    feed.innerHTML = filtered
      .map(
        (item) => `
        <article class="log-card glass-panel reveal">
          <div class="log-top">
            <span class="log-date">${esc(formatDate(item.date))}</span>
            <span class="log-type ${typeClass(item.type)}">${esc(item.type)}</span>
          </div>
          <h4>${esc(item.title)}</h4>
          <p>${esc(item.summary)}</p>
          <div class="log-foot">
            <div class="tag-row">
              ${(item.tags || []).slice(0, 3).map((t) => `<span class="tech-tag">${esc(t)}</span>`).join("")}
            </div>
            ${
              safeUrl(item.link)
                ? `<a class="text-action" href="${esc(safeUrl(item.link))}" target="_blank" rel="noopener noreferrer">Proof ↗</a>`
                : ""
            }
          </div>
        </article>`
      )
      .join("");
    observeReveals();
    attachGlassSpotlights();
  }

  /* ---------------- RENDER: JOURNEY & CERTIFICATES ---------------- */
  function renderJourney() {
    const filtered = activeYearFilter === "All" ? data.journey : data.journey.filter((j) => String(j.year) === activeYearFilter);
    document.getElementById("journal-year-display").textContent = activeYearFilter === "All" ? "2026." : `${activeYearFilter}.`;

    document.getElementById("journey-timeline").innerHTML = filtered
      .map(
        (item) => `
        <article class="timeline-item glass-panel reveal">
          <div class="tl-top">
            <span class="tl-date">${esc(item.date)}</span>
            <span class="tl-badge">${esc(item.badge)}</span>
          </div>
          <h4>${esc(item.title)}</h4>
          <p>${esc(item.summary)}</p>
          ${item.projectId ? `<button type="button" class="tl-link" data-open-project="${esc(item.projectId)}">View exhibition →</button>` : ""}
        </article>`
      )
      .join("");
    observeReveals();
    attachGlassSpotlights();
  }

  function renderCerts() {
    const certs = [...(data.certificates || [])].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    document.getElementById("cert-count-big").textContent = String(certs.length).padStart(2, "0");

    const grid = document.getElementById("certs-grid");
    if (!certs.length) {
      grid.innerHTML = `
        <div class="cert-empty glass-panel">
          <div>
            <h4>Your certificate gallery is ready.</h4>
            <p>Add real verified certificates as you earn them—Coursera, NPTEL, Kaggle, Google Cloud, hackathons, or VTU workshops. Each entry appears here with a framed glass lightbox and updates your activity heatmap automatically.</p>
          </div>
          <button type="button" class="btn-glass btn-glass-gold" id="btn-empty-add-cert">+ Add first certificate</button>
        </div>`;
      document.getElementById("btn-empty-add-cert")?.addEventListener("click", () => openStudio("cert"));
      return;
    }

    grid.innerHTML = certs
      .map(
        (c, i) => `
        <article class="cert-card glass-panel" data-open-cert="${i}" role="button" tabindex="0">
          ${safeUrl(c.image) ? `<div class="cert-card-thumb"><img src="${esc(safeUrl(c.image))}" alt="${esc(c.title)}" loading="lazy"/></div>` : ""}
          <span class="cert-issuer">${esc(c.issuer)} · ${esc(c.category || "Certified")}</span>
          <h4>${esc(c.title)}</h4>
          <span class="mono-micro">${esc(formatDate(c.date))}${c.credentialId ? ` · ID ${esc(c.credentialId)}` : ""}</span>
          <span class="text-action" style="margin-top:6px;">Inspect credential +</span>
        </article>`
      )
      .join("");

    grid.querySelectorAll("[data-open-cert]").forEach((card) => {
      card.addEventListener("click", () => {
        const c = certs[Number(card.dataset.openCert)];
        if (!c) return;
        document.getElementById("modal-cert-meta").textContent = `${c.issuer} · ${formatDate(c.date)}`;
        document.getElementById("modal-cert-title").textContent = c.title;
        document.getElementById("modal-cert-body").innerHTML = `
          ${safeUrl(c.image) ? `<img src="${esc(safeUrl(c.image))}" alt="${esc(c.title)}" class="cs-hero-img" />` : ""}
          ${c.credentialId ? `<div class="cs-block"><h4>Credential ID</h4><p><code>${esc(c.credentialId)}</code></p></div>` : ""}
          ${c.notes ? `<div class="cs-block"><h4>Notes</h4><p>${esc(c.notes)}</p></div>` : ""}
          ${safeUrl(c.verifyUrl) ? `<div><a class="btn-glass btn-glass-gold btn-sm" href="${esc(safeUrl(c.verifyUrl))}" target="_blank" rel="noopener noreferrer">Verify Credential ↗</a></div>` : ""}
        `;
        openModal("cert-modal");
      });
    });
    attachGlassSpotlights();
  }

  function renderAll() {
    renderProfile();
    renderProjects();
    renderLab();
    renderDaily();
    renderJourney();
    renderCerts();
    updateNavGlider();
  }

  /* ---------------- GLASS SPOTLIGHT TRACKING ---------------- */
  function attachGlassSpotlights() {
    document.querySelectorAll(".glass-panel:not([data-spot-wired])").forEach((panel) => {
      panel.setAttribute("data-spot-wired", "1");
      panel.addEventListener("pointermove", (e) => {
        const rect = panel.getBoundingClientRect();
        panel.style.setProperty("--mx", `${((e.clientX - rect.left) / Math.max(1, rect.width)) * 100}%`);
        panel.style.setProperty("--my", `${((e.clientY - rect.top) / Math.max(1, rect.height)) * 100}%`);
      }, { passive: true });
    });
  }

  /* ---------------- ANIMATED MODALS ---------------- */
  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.hidden = false;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => {
      requestAnimationFrame(() => el.classList.add("is-open"));
    });
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el || el.hidden) return;
    el.classList.remove("is-open");
    setTimeout(() => {
      el.hidden = true;
      if (!document.querySelector(".modal-backdrop:not([hidden])")) {
        document.body.style.overflow = "";
      }
    }, 360);
    if (id === "project-modal" && location.hash.startsWith("#project-")) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  }

  function openStudio(tabName = "log") {
    document.querySelectorAll(".studio-tab").forEach((t) => t.classList.toggle("is-active", t.dataset.studioTab === tabName));
    const tabMap = { log: "form-studio-log", cert: "form-studio-cert", project: "form-studio-project", publish: "studio-publish" };
    document.querySelectorAll(".studio-form").forEach((f) => f.classList.toggle("is-active", f.id === tabMap[tabName]));
    document.querySelectorAll("#studio-modal input[type='date']").forEach((inp) => { if (!inp.value) inp.value = todayISO(); });
    openModal("studio-modal");
  }

  /* ---------------- NAV GLIDER & SCROLL SPY ---------------- */
  function updateNavGlider() {
    const nav = document.getElementById("pill-nav");
    const glider = document.getElementById("nav-glider");
    const active = nav?.querySelector(".nav-link.is-active");
    if (!nav || !glider || !active) return;
    const navRect = nav.getBoundingClientRect();
    const actRect = active.getBoundingClientRect();
    glider.style.width = `${actRect.width}px`;
    glider.style.transform = `translateX(${actRect.left - navRect.left - 6}px)`;
  }

  function setupScrollSpy() {
    const sectionIds = ["top", "work", "lab", "daily", "certs", "about"];
    const links = document.querySelectorAll(".nav-link");
    const progress = document.getElementById("scroll-progress");
    const header = document.getElementById("site-header");

    function onScroll() {
      const y = window.scrollY;
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (progress) progress.style.width = `${Math.min(100, (y / docH) * 100)}%`;
      if (header) header.classList.toggle("is-scrolled", y > 24);

      let current = "top";
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 200) current = id;
      }
      links.forEach((l) => l.classList.toggle("is-active", l.dataset.section === current));
      updateNavGlider();
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", updateNavGlider);
    onScroll();
  }

  /* ---------------- REVEAL OBSERVER (no stuck hidden cards) ---------------- */
  let revealObs = null;
  function revealScrolledPast() {
    const vh = window.innerHeight || 900;
    document.querySelectorAll(".reveal:not(.is-visible)").forEach((el) => {
      if (el.getBoundingClientRect().top < vh + 220) {
        el.classList.add("is-visible");
        revealObs?.unobserve(el);
      }
    });
  }
  function observeReveals() {
    if (!revealObs) {
      revealObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add("is-visible");
              revealObs.unobserve(e.target);
            }
          });
        },
        { threshold: 0, rootMargin: "180px 0px 180px 0px" }
      );
      window.addEventListener("scroll", revealScrolledPast, { passive: true });
    }
    document.querySelectorAll(".reveal:not(.is-visible)").forEach((el) => revealObs.observe(el));
    revealScrolledPast();
  }

  /* ---------------- TENSOR AUTOMATON ---------------- */
  function setupTensor() {
    const wrap = document.getElementById("tensor-wrap");
    const eyes = document.getElementById("tensor-eyes");
    const bubble = document.getElementById("tensor-bubble");
    const quotes = [
      "Loss ↓ 0.014 — refined.",
      "Welcome to the AI Atelier ✦",
      "Explore the 3D Gallery below.",
      "Epoch +1 complete.",
      "Always leak-free splits.",
      "Log a certificate in Paper Trail.",
    ];
    let qi = 0;

    window.addEventListener("pointermove", (e) => {
      if (!eyes || heroPaused) return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width === 0) return;
      const dx = Math.max(-5, Math.min(5, (e.clientX - (rect.left + rect.width / 2)) / 50));
      const dy = Math.max(-4, Math.min(4, (e.clientY - (rect.top + rect.height / 2)) / 50));
      eyes.setAttribute("transform", `translate(${dx.toFixed(1)}, ${dy.toFixed(1)})`);
    }, { passive: true });

    const poke = () => {
      wrap.classList.add("is-poked");
      bubble.textContent = quotes[qi % quotes.length];
      qi++;
      setTimeout(() => wrap.classList.remove("is-poked"), 360);
    };
    wrap.addEventListener("click", poke);
    wrap.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); poke(); } });
  }

  /* ---------------- GITHUB PUBLISH ---------------- */
  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  async function publishToGitHub() {
    const status = document.getElementById("pub-status");
    const repo = document.getElementById("pub-repo").value.trim();
    const branch = document.getElementById("pub-branch").value.trim() || "main";
    const token = document.getElementById("pub-token").value.trim();
    const remember = document.getElementById("pub-remember").checked;
    const message = document.getElementById("pub-msg").value.trim() || "Update daily portfolio log";
    const path = (data.meta && data.meta.dataPath) || "data/portfolio.json";

    if (!token) { status.textContent = "Please paste a GitHub Fine-Grained Personal Access Token first."; return; }
    if (!/^[^/\s]+\/[^/\s]+$/.test(repo)) { status.textContent = "Repository must be in the format owner/repo."; return; }

    if (remember) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);

    status.textContent = "Fetching current SHA from GitHub...";
    try {
      const apiUrl = `https://api.github.com/repos/${repo}/contents/${path}?ref=${encodeURIComponent(branch)}`;
      const headers = { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" };
      const getRes = await fetch(apiUrl, { headers });
      let sha;
      if (getRes.ok) sha = (await getRes.json()).sha;
      else if (getRes.status !== 404) throw new Error((await getRes.json().catch(() => ({}))).message || `GitHub GET failed (${getRes.status})`);

      status.textContent = "Committing updated data/portfolio.json...";
      const content = JSON.stringify(data, null, 2) + "\n";
      const putRes = await fetch(`https://api.github.com/repos/${repo}/contents/${path}`, {
        method: "PUT",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ message, content: utf8ToBase64(content), branch, ...(sha ? { sha } : {}) }),
      });
      if (!putRes.ok) throw new Error((await putRes.json().catch(() => ({}))).message || `GitHub PUT failed (${putRes.status})`);

      localStorage.removeItem(DRAFT_KEY);
      baseData = JSON.parse(content);
      updateDraftBanner();
      status.textContent = "Published! Both Vercel & GitHub Pages will refresh in ~30–60 seconds.";
      showToast("Published live to GitHub ✦");
    } catch (err) {
      status.textContent = `Error: ${err.message}`;
    }
  }

  /* ---------------- EVENT WIRING ---------------- */
  function bindEvents() {
    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-open-project]");
      if (trigger) { openProjectModal(trigger.dataset.openProject); return; }
      const closeBtn = e.target.closest("[data-close-modal]");
      if (closeBtn) { closeModal(closeBtn.dataset.closeModal); return; }
      if (e.target.classList.contains("modal-backdrop")) closeModal(e.target.id);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-backdrop:not([hidden])").forEach((m) => closeModal(m.id));
      }
    });

    // Hero mode switcher
    document.querySelectorAll(".mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.mode;
        document.querySelectorAll(".mode-btn").forEach((b) => {
          b.classList.toggle("is-active", b === btn);
          b.setAttribute("aria-selected", String(b === btn));
        });
        document.getElementById("stage-core").classList.toggle("is-active", mode === "core");
        document.getElementById("stage-tensor").classList.toggle("is-active", mode === "tensor");
      });
    });

    document.getElementById("btn-hero-pause").addEventListener("click", () => {
      heroPaused = !heroPaused;
      document.body.classList.toggle("is-paused", heroPaused);
      document.getElementById("pause-icon").textContent = heroPaused ? "▶" : "❚❚";
    });

    // 3D Gallery Slider Controls
    document.getElementById("btn-slide-prev").addEventListener("click", () => stepSlide(-1));
    document.getElementById("btn-slide-next").addEventListener("click", () => stepSlide(1));
    document.getElementById("btn-slide-like").addEventListener("click", () => {
      const proj = data.projects[activeIndex()];
      if (!proj) return;
      if (likedIds.has(proj.id)) {
        likedIds.delete(proj.id);
        showToast(`Removed bookmark: ${proj.title}`);
      } else {
        likedIds.add(proj.id);
        showToast(`Bookmarked ${proj.title} ✦`);
      }
      localStorage.setItem(LIKES_KEY, JSON.stringify([...likedIds]));
      updateDock();
    });

    // View mode toggle: 3D Slider <-> Grid Gallery
    document.querySelectorAll(".view-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const view = btn.dataset.view;
        document.querySelectorAll(".view-btn").forEach((b) => {
          b.classList.toggle("is-active", b === btn);
          b.setAttribute("aria-selected", String(b === btn));
        });
        document.getElementById("slider-view").hidden = view !== "slider";
        document.getElementById("grid-view").hidden = view !== "grid";
        if (view === "grid") observeReveals();
      });
    });

    // Project filters
    document.getElementById("project-filters").addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-pill");
      if (!btn) return;
      activeProjectFilter = btn.dataset.filter;
      document.querySelectorAll("#project-filters .filter-pill").forEach((b) => b.classList.toggle("is-active", b === btn));
      renderProjects();
    });

    document.getElementById("index-search").addEventListener("input", (e) => {
      indexQuery = e.target.value;
      renderProjectIndex();
    });

    document.getElementById("daily-filters").addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-pill");
      if (!btn) return;
      activeLogFilter = btn.dataset.logFilter;
      document.querySelectorAll("#daily-filters .filter-pill").forEach((b) => b.classList.toggle("is-active", b === btn));
      renderDaily();
    });

    document.getElementById("journey-years").addEventListener("click", (e) => {
      const btn = e.target.closest(".year-pill");
      if (!btn) return;
      activeYearFilter = btn.dataset.year;
      document.querySelectorAll("#journey-years .year-pill").forEach((b) => b.classList.toggle("is-active", b === btn));
      renderJourney();
    });

    // Lab interactions
    document.getElementById("lab-tabs").addEventListener("click", (e) => {
      const tab = e.target.closest(".lab-tab");
      if (!tab) return;
      activePipelineIdx = Number(tab.dataset.labIdx);
      activeStageId = "ingest";
      stopTour();
      renderLab();
    });

    document.getElementById("lab-stages").addEventListener("click", (e) => {
      const st = e.target.closest(".stage-btn");
      if (!st) return;
      activeStageId = st.dataset.stage;
      stopTour();
      renderLab();
    });

    document.getElementById("btn-lab-explode").addEventListener("click", (e) => {
      e.currentTarget.classList.toggle("is-on");
      labCtrl?.setExploded(e.currentTarget.classList.contains("is-on"));
    });

    document.getElementById("btn-lab-flow").addEventListener("click", (e) => {
      e.currentTarget.classList.toggle("is-on");
      labCtrl?.setDataFlow(e.currentTarget.classList.contains("is-on"));
    });

    document.getElementById("btn-lab-reset").addEventListener("click", () => {
      labCtrl?.reset();
      document.getElementById("lab-zoom").value = 100;
      document.getElementById("lab-zoom-val").textContent = "100%";
      document.getElementById("btn-lab-explode").classList.add("is-on");
    });

    document.getElementById("lab-zoom").addEventListener("input", (e) => {
      const v = Number(e.target.value);
      document.getElementById("lab-zoom-val").textContent = `${v}%`;
      labCtrl?.setZoom(v / 100);
    });

    function stopTour() {
      if (tourTimer) {
        clearInterval(tourTimer);
        tourTimer = null;
        document.getElementById("tour-btn-label").textContent = "Run guided tour";
      }
    }

    document.getElementById("btn-lab-tour").addEventListener("click", () => {
      if (tourTimer) { stopTour(); return; }
      const stages = ["ingest", "reason", "verify"];
      let idx = 0;
      activeStageId = stages[0];
      renderLab();
      document.getElementById("tour-btn-label").textContent = "Stop tour";
      tourTimer = setInterval(() => {
        idx = (idx + 1) % stages.length;
        activeStageId = stages[idx];
        renderLab();
      }, 2800);
    });

    document.getElementById("btn-copy-email").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(data.profile.email); showToast(`Copied ${data.profile.email}`); }
      catch { showToast(data.profile.email); }
    });

    document.getElementById("btn-qr-flat").addEventListener("click", (e) => {
      const cube = document.getElementById("qr-cube");
      cube.classList.toggle("is-flat");
      e.currentTarget.textContent = cube.classList.contains("is-flat") ? "Tilt 3D" : "Scan flat";
    });

    ["btn-open-studio-header", "btn-open-studio-daily", "btn-open-studio-footer"].forEach((id) => {
      document.getElementById(id)?.addEventListener("click", () => openStudio("log"));
    });
    document.getElementById("btn-add-cert")?.addEventListener("click", () => openStudio("cert"));
    document.getElementById("btn-draft-publish")?.addEventListener("click", () => openStudio("publish"));
    document.getElementById("btn-draft-discard")?.addEventListener("click", () => {
      localStorage.removeItem(DRAFT_KEY);
      data = JSON.parse(JSON.stringify(baseData));
      updateDraftBanner();
      renderAll();
      showToast("Reverted to published data/portfolio.json");
    });

    document.querySelectorAll(".studio-tab").forEach((tab) => {
      tab.addEventListener("click", () => openStudio(tab.dataset.studioTab));
    });

    // Studio Forms
    document.getElementById("form-studio-log").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const next = JSON.parse(JSON.stringify(data));
      next.dailyLogs.unshift({
        id: `log-${Date.now()}`,
        date: String(fd.get("date") || todayISO()),
        type: String(fd.get("type") || "Learning"),
        title: String(fd.get("title") || "").trim(),
        summary: String(fd.get("summary") || "").trim(),
        tags: String(fd.get("tags") || "").split(",").map((t) => t.trim()).filter(Boolean),
        link: String(fd.get("link") || "").trim(),
      });
      saveDraft(next);
      e.currentTarget.reset();
      showToast("Journal entry added to preview!");
      openStudio("publish");
    });

    document.getElementById("form-studio-cert").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const next = JSON.parse(JSON.stringify(data));
      const title = String(fd.get("title") || "").trim();
      const issuer = String(fd.get("issuer") || "").trim();
      const date = String(fd.get("date") || todayISO());
      const verifyUrl = String(fd.get("verifyUrl") || "").trim();
      next.certificates.unshift({
        id: `cert-${Date.now()}`, title, issuer, date,
        category: String(fd.get("category") || "AI & ML").trim(),
        credentialId: String(fd.get("credentialId") || "").trim(),
        verifyUrl, image: String(fd.get("image") || "").trim(),
        notes: String(fd.get("notes") || "").trim(),
      });
      if (fd.get("alsoLog")) {
        next.dailyLogs.unshift({
          id: `log-cert-${Date.now()}`, date, type: "Certificate",
          title: `Earned certificate: ${title}`,
          summary: `Completed and logged verified credential from ${issuer}.`,
          tags: [String(fd.get("category") || "Certified").trim()], link: verifyUrl,
        });
      }
      saveDraft(next);
      e.currentTarget.reset();
      showToast("Certificate added to Paper Trail preview!");
      openStudio("publish");
    });

    document.getElementById("form-studio-project").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const next = JSON.parse(JSON.stringify(data));
      const title = String(fd.get("title") || "").trim();
      const date = String(fd.get("date") || todayISO());
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || `proj-${Date.now()}`;
      const repoUrl = String(fd.get("repoUrl") || "").trim();
      next.projects.push({
        id: slug, index: String(next.projects.length + 1).padStart(2, "0"),
        featured: false, accent: "sky",
        category: String(fd.get("category") || "AI & ML"),
        eyebrow: `${String(fd.get("category") || "AI & ML").toUpperCase()} · NEW EXHIBIT`,
        title, shortDesc: String(fd.get("shortDesc") || "").trim(),
        date, period: date.slice(0, 7),
        status: String(fd.get("status") || "In Development").trim(),
        cover: String(fd.get("cover") || "").trim() || "assets/projects/cover-ml.jpg",
        gallery: [], repoUrl, liveUrl: String(fd.get("liveUrl") || "").trim(),
        stack: String(fd.get("stack") || "").split(",").map((t) => t.trim()).filter(Boolean),
        metrics: [], problem: "", decisions: [], flow: [], validation: "", limitations: "",
      });
      if (fd.get("alsoLog")) {
        next.dailyLogs.unshift({
          id: `log-proj-${Date.now()}`, date, type: "Project Update",
          title: `Added project: ${title}`,
          summary: String(fd.get("shortDesc") || "").trim(),
          tags: String(fd.get("stack") || "").split(",").map((t) => t.trim()).filter(Boolean).slice(0, 3),
          link: repoUrl,
        });
      }
      saveDraft(next);
      e.currentTarget.reset();
      showToast("Exhibit added to 3D Gallery preview!");
      openStudio("publish");
    });

    document.getElementById("btn-download-json").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(data, null, 2) + "\n"], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "portfolio.json"; a.click();
      URL.revokeObjectURL(url);
      showToast("Downloaded portfolio.json");
    });

    document.getElementById("btn-copy-json").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(JSON.stringify(data, null, 2) + "\n"); showToast("Copied full portfolio.json"); }
      catch { showToast("Copy blocked — use Download portfolio.json"); }
    });

    document.getElementById("btn-publish-github").addEventListener("click", publishToGitHub);
    document.getElementById("btn-reset-draft").addEventListener("click", () => {
      localStorage.removeItem(DRAFT_KEY);
      data = JSON.parse(JSON.stringify(baseData));
      updateDraftBanner();
      renderAll();
      document.getElementById("pub-status").textContent = "Local draft cleared.";
    });

    const savedTok = localStorage.getItem(TOKEN_KEY);
    if (savedTok) {
      document.getElementById("pub-token").value = savedTok;
      document.getElementById("pub-remember").checked = true;
    }
  }

  /* ---------------- BOOT ---------------- */
  async function init() {
    try {
      const res = await fetch("data/portfolio.json", { cache: "no-store" });
      baseData = await res.json();
    } catch (err) {
      console.error("Failed to load data/portfolio.json:", err);
      showToast("Run via a local server or GitHub Pages to load portfolio.json.");
      return;
    }

    const draftRaw = localStorage.getItem(DRAFT_KEY);
    if (draftRaw) {
      try { data = JSON.parse(draftRaw); }
      catch { data = JSON.parse(JSON.stringify(baseData)); }
    } else {
      data = JSON.parse(JSON.stringify(baseData));
    }

    updateDraftBanner();
    renderAll();
    bindEvents();
    setupSliderGestures();
    setupScrollSpy();
    setupTensor();

    if (window.initAmbientAtmosphere) {
      window.initAmbientAtmosphere(document.getElementById("ambient-canvas"), () => heroPaused);
    }
    if (window.initHeroSynapse) {
      window.initHeroSynapse(document.getElementById("hero-synapse-canvas"), () => heroPaused);
    }

    if (location.hash.startsWith("#project-")) {
      openProjectModal(location.hash.replace("#project-", ""));
    }
  }

  init();
})();
