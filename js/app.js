/* =====================================================================
   TEJAS G — LIVING AI & ML PORTFOLIO ENGINE
   Single source of truth: data/portfolio.json + optional local draft
   ===================================================================== */
(function () {
  "use strict";

  const DRAFT_KEY = "tejas_portfolio_draft_v1";
  const TOKEN_KEY = "tejas_portfolio_gh_token_v1";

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
    if (/^(https?:|mailto:|assets\/|\.\/)/i.test(s)) return s;
    return "";
  };

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      el.hidden = true;
    }, 2800);
  }

  function formatDate(iso) {
    if (!iso) return "";
    const d = new Date(iso + "T00:00:00");
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function hasDraft() {
    return Boolean(localStorage.getItem(DRAFT_KEY));
  }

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

  /* ---------------- RENDER: PROFILE & HERO ---------------- */
  function renderProfile() {
    const p = data.profile;
    document.getElementById("brand-name").textContent = p.name;
    document.getElementById("brand-tagline").textContent = p.tagline;
    document.getElementById("hero-status").textContent = p.status;
    document.getElementById("hero-note").textContent = p.heroNote;
    document.getElementById("hero-subtitle").textContent = p.subtitle;
    document.getElementById("hero-github-link").href = safeUrl(p.github);

    document.getElementById("about-motto").textContent = `"${p.motto}"`;
    document.getElementById("about-bio").textContent = p.bio;

    document.getElementById("about-principles").innerHTML = p.principles
      .map(
        (pr) => `
        <div class="principle-card">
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

    // Hero mini stats
    document.getElementById("stat-projects").textContent = data.projects.length;
    document.getElementById("stat-logs").textContent = data.dailyLogs.length;
    document.getElementById("stat-certs").textContent = data.certificates.length;
  }

  /* ---------------- RENDER: PROJECTS ---------------- */
  function renderProjects() {
    const featured = data.projects.filter((p) => p.featured);
    const featuredWrap = document.getElementById("featured-projects");

    featuredWrap.innerHTML = featured
      .map((proj, i) => {
        const rev = i % 2 === 1 ? " is-reverse" : "";
        const metricsHtml = (proj.metrics || [])
          .slice(0, 4)
          .map(
            (m) => `
            <div class="metric-chip">
              <strong>${esc(m.value)}</strong>
              <span>${esc(m.label)}</span>
            </div>`
          )
          .join("");

        const liveBtn = safeUrl(proj.liveUrl)
          ? `<a class="btn-pill btn-outline" href="${esc(safeUrl(proj.liveUrl))}" target="_blank" rel="noopener noreferrer">Live demo ↗</a>`
          : "";
        const repoBtn = safeUrl(proj.repoUrl)
          ? `<a class="btn-pill btn-outline" href="${esc(safeUrl(proj.repoUrl))}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>`
          : "";

        return `
        <article class="feature-card accent-${esc(proj.accent || "sky")}${rev} reveal">
          <span class="feature-watermark" aria-hidden="true">${esc(proj.index || String(i + 1).padStart(2, "0"))}</span>
          <div class="feature-copy">
            <span class="feature-eyebrow">${esc(proj.eyebrow || proj.category)}</span>
            <h3 class="feature-title">${esc(proj.title)}</h3>
            <p class="feature-desc">${esc(proj.shortDesc)}</p>
            <div class="feature-metrics">${metricsHtml}</div>
            <div class="feature-actions">
              <button type="button" class="btn-pill btn-dark" data-open-project="${esc(proj.id)}">Case study →</button>
              ${liveBtn}
              ${repoBtn}
            </div>
          </div>
          <div class="feature-media" data-open-project="${esc(proj.id)}" role="button" tabindex="0" aria-label="Open ${esc(proj.title)} case study">
            <div class="browser-frame">
              <div class="browser-dots">
                <i></i><i></i><i></i>
                <span>${esc(proj.period || proj.date)} · ${esc(proj.status)}</span>
              </div>
              <img src="${esc(safeUrl(proj.cover) || "assets/projects/cover-ml.jpg")}" alt="${esc(proj.title)} preview" loading="lazy" />
            </div>
          </div>
        </article>`;
      })
      .join("");

    // Secondary bento grid (filtered)
    const pool =
      activeProjectFilter === "All"
        ? data.projects.filter((p) => !p.featured)
        : data.projects.filter((p) => p.category === activeProjectFilter);

    const moreWrap = document.getElementById("more-projects");
    moreWrap.innerHTML = pool
      .map((proj) => {
        const repoLink = safeUrl(proj.repoUrl)
          ? `<a href="${esc(safeUrl(proj.repoUrl))}" target="_blank" rel="noopener noreferrer" class="text-action">GitHub ↗</a>`
          : `<span class="mono-micro">${esc(proj.period || proj.date)}</span>`;

        return `
        <article class="bento-card reveal">
          <div class="bento-cover" data-open-project="${esc(proj.id)}" role="button" tabindex="0" aria-label="Inspect ${esc(proj.title)}">
            <img src="${esc(safeUrl(proj.cover) || "assets/projects/cover-ml.jpg")}" alt="${esc(proj.title)} visual" loading="lazy" />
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
              <button type="button" class="text-action" data-open-project="${esc(proj.id)}">Read case study →</button>
              ${repoLink}
            </div>
          </div>
        </article>`;
      })
      .join("");

    renderProjectIndex();
    observeReveals();
  }

  function renderProjectIndex() {
    const q = indexQuery.trim().toLowerCase();
    const list = data.projects.filter((p) => {
      if (!q) return true;
      const hay = `${p.title} ${p.category} ${p.shortDesc} ${(p.stack || []).join(" ")}`.toLowerCase();
      return hay.includes(q);
    });

    const wrap = document.getElementById("index-list");
    if (!list.length) {
      wrap.innerHTML = `<p style="padding:24px 0;color:var(--muted);">No projects match "<strong>${esc(indexQuery)}</strong>".</p>`;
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
      safeUrl(proj.liveUrl) ? `<a class="btn-pill btn-dark" href="${esc(safeUrl(proj.liveUrl))}" target="_blank" rel="noopener noreferrer">Open Live Demo ↗</a>` : "",
      safeUrl(proj.repoUrl) ? `<a class="btn-pill btn-outline" href="${esc(safeUrl(proj.repoUrl))}" target="_blank" rel="noopener noreferrer">View Source on GitHub ↗</a>` : "",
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
          .map(
            (g) => `<figure><img src="${esc(safeUrl(g.src))}" alt="${esc(g.caption)}" loading="lazy"/><figcaption>${esc(g.caption)}</figcaption></figure>`
          )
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

    const tabsEl = document.getElementById("lab-tabs");
    tabsEl.innerHTML = pipelines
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

  /* ---------------- RENDER: DAILY LOG & HEATMAP ---------------- */
  function renderDaily() {
    const counts = {};
    const bump = (iso) => {
      if (!iso) return;
      counts[iso] = (counts[iso] || 0) + 1;
    };
    data.dailyLogs.forEach((l) => bump(l.date));
    data.certificates.forEach((c) => bump(c.date));
    data.projects.forEach((p) => bump(p.date));

    document.getElementById("streak-projects").textContent = data.projects.length;
    document.getElementById("streak-entries").textContent = data.dailyLogs.length;
    document.getElementById("streak-certs").textContent = data.certificates.length;
    document.getElementById("streak-days").textContent = Object.keys(counts).length;

    // 16 weeks x 7 days ending today (112 cells)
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

    // Filtered daily feed sorted newest first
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
      feed.innerHTML = `<div class="log-card" style="grid-column:1/-1;"><h4>No "${esc(activeLogFilter)}" entries yet.</h4><p>Click <strong>+ Log today's update</strong> above to record one and watch it appear live here.</p></div>`;
      return;
    }

    feed.innerHTML = filtered
      .map(
        (item) => `
        <article class="log-card reveal">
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
  }

  /* ---------------- RENDER: JOURNEY & CERTIFICATES ---------------- */
  function renderJourney() {
    const filtered =
      activeYearFilter === "All"
        ? data.journey
        : data.journey.filter((j) => String(j.year) === activeYearFilter);

    document.getElementById("journal-year-display").textContent =
      activeYearFilter === "All" ? "2026." : `${activeYearFilter}.`;

    document.getElementById("journey-timeline").innerHTML = filtered
      .map(
        (item) => `
        <article class="timeline-item reveal">
          <div class="tl-top">
            <span class="tl-date">${esc(item.date)}</span>
            <span class="tl-badge">${esc(item.badge)}</span>
          </div>
          <h4>${esc(item.title)}</h4>
          <p>${esc(item.summary)}</p>
          ${
            item.projectId
              ? `<button type="button" class="tl-link" data-open-project="${esc(item.projectId)}">Inspect project →</button>`
              : ""
          }
        </article>`
      )
      .join("");
    observeReveals();
  }

  function renderCerts() {
    const certs = [...(data.certificates || [])].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    document.getElementById("cert-count-big").textContent = String(certs.length).padStart(2, "0");

    const grid = document.getElementById("certs-grid");
    if (!certs.length) {
      grid.innerHTML = `
        <div class="cert-empty">
          <div>
            <h4>Your certificate wall is ready.</h4>
            <p>Add real verified certificates as you earn them—Coursera, NPTEL, Kaggle, Google Cloud, hackathons, or VTU workshops. Each entry appears here with an interactive lightbox preview and updates your activity heatmap automatically.</p>
          </div>
          <button type="button" class="btn-pill btn-light" id="btn-empty-add-cert">+ Add first certificate</button>
        </div>`;
      const btn = document.getElementById("btn-empty-add-cert");
      if (btn) btn.addEventListener("click", () => openStudio("cert"));
      return;
    }

    grid.innerHTML = certs
      .map(
        (c, i) => `
        <article class="cert-card" data-open-cert="${i}" role="button" tabindex="0">
          ${safeUrl(c.image) ? `<div class="cert-card-thumb"><img src="${esc(safeUrl(c.image))}" alt="${esc(c.title)}" loading="lazy"/></div>` : ""}
          <span class="cert-issuer">${esc(c.issuer)} · ${esc(c.category || "Certified")}</span>
          <h4>${esc(c.title)}</h4>
          <span class="mono-micro" style="color:var(--muted);">${esc(formatDate(c.date))}${c.credentialId ? ` · ID ${esc(c.credentialId)}` : ""}</span>
          <span class="text-action" style="margin-top:6px;">View certificate +</span>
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
          ${
            safeUrl(c.verifyUrl)
              ? `<div><a class="btn-pill btn-dark" href="${esc(safeUrl(c.verifyUrl))}" target="_blank" rel="noopener noreferrer">Verify Credential ↗</a></div>`
              : ""
          }
        `;
        openModal("cert-modal");
      });
    });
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

  /* ---------------- MODALS ---------------- */
  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.hidden = true;
    if (!document.querySelector(".modal-backdrop:not([hidden])")) {
      document.body.style.overflow = "";
    }
    if (id === "project-modal" && location.hash.startsWith("#project-")) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  }

  function openStudio(tabName = "log") {
    document.querySelectorAll(".studio-tab").forEach((t) => t.classList.toggle("is-active", t.dataset.studioTab === tabName));
    const tabMap = {
      log: "form-studio-log",
      cert: "form-studio-cert",
      project: "form-studio-project",
      publish: "studio-publish",
    };
    document.querySelectorAll(".studio-form").forEach((f) => f.classList.toggle("is-active", f.id === tabMap[tabName]));
    document.querySelectorAll("#studio-modal input[type='date']").forEach((inp) => {
      if (!inp.value) inp.value = todayISO();
    });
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

    function onScroll() {
      const y = window.scrollY;
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (progress) progress.style.width = `${Math.min(100, (y / docH) * 100)}%`;

      let current = "top";
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= 190) current = id;
      }
      links.forEach((l) => l.classList.toggle("is-active", l.dataset.section === current));
      updateNavGlider();
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", updateNavGlider);
    onScroll();
  }

  /* ---------------- REVEAL OBSERVER ---------------- */
  let revealObs = null;
  function revealScrolledPast() {
    const vh = window.innerHeight || 900;
    document.querySelectorAll(".reveal:not(.is-visible)").forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh + 180) {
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
        { threshold: 0, rootMargin: "160px 0px 160px 0px" }
      );
      window.addEventListener("scroll", revealScrolledPast, { passive: true });
    }
    document.querySelectorAll(".reveal:not(.is-visible)").forEach((el) => revealObs.observe(el));
    revealScrolledPast();
  }

  /* ---------------- TENSOR MASCOT ---------------- */
  function setupTensor() {
    const wrap = document.getElementById("tensor-wrap");
    const eyes = document.getElementById("tensor-eyes");
    const bubble = document.getElementById("tensor-bubble");
    const quotes = [
      "Loss ↓ 0.014 — nice!",
      "Ready for today's commit ✦",
      "Check the 3D AI Lab below!",
      "Epoch +1 complete!",
      "Remember: leak-free splits!",
      "Drop a new cert in Paper Trail!",
    ];
    let qi = 0;

    window.addEventListener("pointermove", (e) => {
      if (!eyes || heroPaused) return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width === 0) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = Math.max(-6, Math.min(6, (e.clientX - cx) / 48));
      const dy = Math.max(-5, Math.min(5, (e.clientY - cy) / 48));
      eyes.setAttribute("transform", `translate(${dx.toFixed(1)}, ${dy.toFixed(1)})`);
    });

    function poke() {
      wrap.classList.add("is-poked");
      bubble.textContent = quotes[qi % quotes.length];
      qi++;
      setTimeout(() => wrap.classList.remove("is-poked"), 280);
    }

    wrap.addEventListener("click", poke);
    wrap.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        poke();
      }
    });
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

    if (!token) {
      status.textContent = "Please paste a GitHub Fine-Grained Personal Access Token first.";
      return;
    }
    if (!/^[^/\s]+\/[^/\s]+$/.test(repo)) {
      status.textContent = "Repository must be in the format owner/repo.";
      return;
    }

    if (remember) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);

    status.textContent = "Fetching current SHA from GitHub...";
    try {
      const apiUrl = `https://api.github.com/repos/${repo}/contents/${path}?ref=${encodeURIComponent(branch)}`;
      const headers = {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      };
      const getRes = await fetch(apiUrl, { headers });
      let sha;
      if (getRes.ok) {
        const meta = await getRes.json();
        sha = meta.sha;
      } else if (getRes.status !== 404) {
        const err = await getRes.json().catch(() => ({}));
        throw new Error(err.message || `GitHub GET failed (${getRes.status})`);
      }

      status.textContent = "Committing updated data/portfolio.json...";
      const content = JSON.stringify(data, null, 2) + "\n";
      const putRes = await fetch(`https://api.github.com/repos/${repo}/contents/${path}`, {
        method: "PUT",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          content: utf8ToBase64(content),
          branch,
          ...(sha ? { sha } : {}),
        }),
      });
      if (!putRes.ok) {
        const err = await putRes.json().catch(() => ({}));
        throw new Error(err.message || `GitHub PUT failed (${putRes.status})`);
      }

      localStorage.removeItem(DRAFT_KEY);
      baseData = JSON.parse(content);
      updateDraftBanner();
      status.textContent = "Published! GitHub Pages will refresh your live site in ~30–60 seconds.";
      showToast("Committed live to GitHub ✦");
    } catch (err) {
      status.textContent = `Error: ${err.message}`;
    }
  }

  /* ---------------- EVENT WIRING ---------------- */
  function bindEvents() {
    // Delegate project modal opens
    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-open-project]");
      if (trigger) {
        openProjectModal(trigger.dataset.openProject);
        return;
      }
      const closeBtn = e.target.closest("[data-close-modal]");
      if (closeBtn) {
        closeModal(closeBtn.dataset.closeModal);
        return;
      }
      if (e.target.classList.contains("modal-backdrop")) {
        closeModal(e.target.id);
      }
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

    // Pause motion
    document.getElementById("btn-hero-pause").addEventListener("click", () => {
      heroPaused = !heroPaused;
      document.body.classList.toggle("is-paused", heroPaused);
      document.getElementById("pause-icon").textContent = heroPaused ? "▶" : "❚❚";
    });

    // Project filters
    document.getElementById("project-filters").addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-pill");
      if (!btn) return;
      activeProjectFilter = btn.dataset.filter;
      document.querySelectorAll("#project-filters .filter-pill").forEach((b) => b.classList.toggle("is-active", b === btn));
      renderProjects();
    });

    // Index search
    document.getElementById("index-search").addEventListener("input", (e) => {
      indexQuery = e.target.value;
      renderProjectIndex();
    });

    // Daily log filters
    document.getElementById("daily-filters").addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-pill");
      if (!btn) return;
      activeLogFilter = btn.dataset.logFilter;
      document.querySelectorAll("#daily-filters .filter-pill").forEach((b) => b.classList.toggle("is-active", b === btn));
      renderDaily();
    });

    // Journey year filter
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
      if (tourTimer) {
        stopTour();
        return;
      }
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

    // Copy email
    document.getElementById("btn-copy-email").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(data.profile.email);
        showToast(`Copied ${data.profile.email}`);
      } catch {
        showToast(data.profile.email);
      }
    });

    // QR flat toggle
    document.getElementById("btn-qr-flat").addEventListener("click", (e) => {
      const cube = document.getElementById("qr-cube");
      cube.classList.toggle("is-flat");
      e.currentTarget.textContent = cube.classList.contains("is-flat") ? "Tilt 3D" : "Scan flat";
    });

    // Studio triggers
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

    // Form: Daily Log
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
        tags: String(fd.get("tags") || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        link: String(fd.get("link") || "").trim(),
      });
      saveDraft(next);
      e.currentTarget.reset();
      showToast("Daily log added to live preview! Open Publish Live to commit.");
      openStudio("publish");
    });

    // Form: Certificate
    document.getElementById("form-studio-cert").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const next = JSON.parse(JSON.stringify(data));
      const title = String(fd.get("title") || "").trim();
      const issuer = String(fd.get("issuer") || "").trim();
      const date = String(fd.get("date") || todayISO());
      const verifyUrl = String(fd.get("verifyUrl") || "").trim();

      next.certificates.unshift({
        id: `cert-${Date.now()}`,
        title,
        issuer,
        date,
        category: String(fd.get("category") || "AI & ML").trim(),
        credentialId: String(fd.get("credentialId") || "").trim(),
        verifyUrl,
        image: String(fd.get("image") || "").trim(),
        notes: String(fd.get("notes") || "").trim(),
      });

      if (fd.get("alsoLog")) {
        next.dailyLogs.unshift({
          id: `log-cert-${Date.now()}`,
          date,
          type: "Certificate",
          title: `Earned certificate: ${title}`,
          summary: `Completed and logged verified credential from ${issuer}.`,
          tags: [String(fd.get("category") || "Certified").trim()],
          link: verifyUrl,
        });
      }

      saveDraft(next);
      e.currentTarget.reset();
      showToast("Certificate added to Paper Trail preview!");
      openStudio("publish");
    });

    // Form: Project
    document.getElementById("form-studio-project").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const next = JSON.parse(JSON.stringify(data));
      const title = String(fd.get("title") || "").trim();
      const date = String(fd.get("date") || todayISO());
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || `proj-${Date.now()}`;
      const repoUrl = String(fd.get("repoUrl") || "").trim();

      next.projects.push({
        id: slug,
        index: String(next.projects.length + 1).padStart(2, "0"),
        featured: false,
        accent: "sky",
        category: String(fd.get("category") || "AI & ML"),
        eyebrow: `${String(fd.get("category") || "AI & ML").toUpperCase()} · NEW BUILD`,
        title,
        shortDesc: String(fd.get("shortDesc") || "").trim(),
        date,
        period: date.slice(0, 7),
        status: String(fd.get("status") || "In Development").trim(),
        cover: String(fd.get("cover") || "").trim() || "assets/projects/cover-ml.jpg",
        gallery: [],
        repoUrl,
        liveUrl: String(fd.get("liveUrl") || "").trim(),
        stack: String(fd.get("stack") || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        metrics: [],
        problem: "",
        decisions: [],
        flow: [],
        validation: "",
        limitations: "",
      });

      if (fd.get("alsoLog")) {
        next.dailyLogs.unshift({
          id: `log-proj-${Date.now()}`,
          date,
          type: "Project Update",
          title: `Added project: ${title}`,
          summary: String(fd.get("shortDesc") || "").trim(),
          tags: String(fd.get("stack") || "")
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean)
            .slice(0, 3),
          link: repoUrl,
        });
      }

      saveDraft(next);
      e.currentTarget.reset();
      showToast("Project added to portfolio preview!");
      openStudio("publish");
    });

    // Download & Copy JSON
    document.getElementById("btn-download-json").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(data, null, 2) + "\n"], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "portfolio.json";
      a.click();
      URL.revokeObjectURL(url);
      showToast("Downloaded portfolio.json");
    });

    document.getElementById("btn-copy-json").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(JSON.stringify(data, null, 2) + "\n");
        showToast("Copied full portfolio.json to clipboard");
      } catch {
        showToast("Copy blocked — use Download portfolio.json");
      }
    });

    document.getElementById("btn-publish-github").addEventListener("click", publishToGitHub);
    document.getElementById("btn-reset-draft").addEventListener("click", () => {
      localStorage.removeItem(DRAFT_KEY);
      data = JSON.parse(JSON.stringify(baseData));
      updateDraftBanner();
      renderAll();
      document.getElementById("pub-status").textContent = "Local draft cleared.";
    });

    // Pre-fill saved browser-only token if user opted in previously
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
      try {
        data = JSON.parse(draftRaw);
      } catch {
        data = JSON.parse(JSON.stringify(baseData));
      }
    } else {
      data = JSON.parse(JSON.stringify(baseData));
    }

    updateDraftBanner();
    renderAll();
    bindEvents();
    setupScrollSpy();
    setupTensor();

    if (window.initHeroSynapse) {
      window.initHeroSynapse(document.getElementById("hero-synapse-canvas"), () => heroPaused);
    }

    // Open project modal if URL already contains #project-<id>
    if (location.hash.startsWith("#project-")) {
      const id = location.hash.replace("#project-", "");
      openProjectModal(id);
    }
  }

  init();
})();
