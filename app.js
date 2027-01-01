(() => {
  let state = null;
  let currentTab = "jornada";
  let prevTabIndex = 0;
  let viewingClubId = null;
  let subTabs = {
    liga: "tabla",
    copa: "llaves",
    supercopa: "partidos"
  };
  let selectedLeagueMatchday = null;
  let selectedCupRound = null;
  let selectedHistDivision = "div1";
  let navOpen = false;
  let lastRenderAnimated = true;

  const TAB_ORDER = ["jornada", "liga", "copa", "supercopa", "clubes", "historial", "ajustes"];

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function hexToRgba(hex, alpha) {
    const clean = (hex || "#333333").replace("#", "");
    const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
    const n = parseInt(full, 16) || 0;
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  }

  async function saveState() {
    if (!state) return;
    await PitchDB.save(state);
  }

  // ---- Physical Glass Block Badge & Fullscreen Glass Slab ----
  function badgeHTML(club, size = "md", extraClass = "", dataAttr = "") {
    const diag = `linear-gradient(135deg, ${club.color1} 0%, ${club.color1} 50%, ${club.color2} 50%, ${club.color2} 100%)`;
    const hasCrest = Boolean(club.crest);
    const cls = `club-badge ${size} ${hasCrest ? "has-crest" : ""} ${extraClass}`.trim();
    if (hasCrest) {
      return `
        <div class="${cls}" ${dataAttr}>
          <span class="crest-tint-layer" style="background:${diag}"></span>
          <img src="${club.crest}" alt="${esc(club.abbr || club.name)}" />
        </div>`;
    }
    return `<div class="${cls}" style="background:${diag}" ${dataAttr}></div>`;
  }

  function openCrestFullscreen(item) {
    const overlay = document.getElementById("lightbox-overlay");
    const diag = `linear-gradient(135deg, ${item.color1 || "#0a84ff"} 0%, ${item.color1 || "#0a84ff"} 50%, ${item.color2 || "#ffffff"} 50%, ${item.color2 || "#ffffff"} 100%)`;
    const hasImg = Boolean(item.crest);

    overlay.innerHTML = `
      <div class="lightbox-glass-slab ${hasImg ? "" : "no-crest"}">
        <div class="slab-color-refract" style="background:${diag}"></div>
        ${hasImg ? `<img src="${item.crest}" alt="${esc(item.name || "")}" />` : ""}
      </div>
      <h2 class="lightbox-title">${esc(item.name || "")}</h2>
      ${item.subtitle ? `<p class="lightbox-sub">${esc(item.subtitle)}</p>` : ""}
      <button type="button" class="glass-pill" id="lightbox-close">Cerrar</button>
    `;
    overlay.classList.remove("hidden");

    overlay.onclick = (e) => {
      if (e.target === overlay || e.target.id === "lightbox-close") {
        overlay.classList.add("hidden");
      }
    };
  }

  function starsHTML(rating) {
    const exactStars = PitchEngine.cleanFloat(rating / 20);
    const starSvg = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.4l2.9 5.88 6.49.94-4.7 4.58 1.11 6.47L12 17.22 6.2 20.27l1.11-6.47-4.7-4.58 6.49-.94L12 2.4z"/></svg>`;
    let html = `<div class="stars-row" aria-label="${exactStars} estrellas">`;
    for (let i = 0; i < 5; i++) {
      const pct = Math.max(0, Math.min(1, exactStars - i)) * 100;
      html += `
        <span class="star-slot">
          <span class="star-bg">${starSvg}</span>
          <span class="star-fill-wrap" style="width:${pct}%">${starSvg}</span>
        </span>`;
    }
    html += `</div>`;
    return html;
  }

  function formCirclesHTML(formArr = []) {
    const padded = [...formArr].slice(-5);
    let html = `<div class="form-dots">`;
    for (let i = 0; i < 5; i++) {
      const code = padded[i];
      if (code === "W" || code === "D" || code === "L") {
        html += `<span class="form-dot ${code}" title="${code === "W" ? "Victoria" : code === "D" ? "Empate" : "Derrota"}"></span>`;
      } else {
        html += `<span class="form-dot empty"></span>`;
      }
    }
    html += `</div>`;
    return html;
  }

  // ---- Top-Right Liquid Glass Floating Menu ----
  function getNavItems() {
    const s = state.settings;
    return [
      { id: "jornada", label: "Jornada", icon: "⚡", img: s.federationLogo },
      { id: "liga", label: s.leagueName, icon: "🏟️", img: s.leagueLogo },
      { id: "copa", label: s.cupName, icon: "🏆", img: s.cupLogo },
      { id: "supercopa", label: s.supercupName, icon: "✨", img: s.supercupLogo },
      { divider: true },
      { id: "clubes", label: "Clubes", icon: "🛡️", img: null },
      { id: "historial", label: "Historial", icon: "📜", img: null },
      { id: "ajustes", label: "Ajustes", icon: "⚙️", img: null }
    ];
  }

  function updateNavPillAndMenu() {
    const items = getNavItems();
    const active = items.find((x) => x.id === currentTab) || items[0];
    const pillIcon = document.getElementById("nav-pill-icon");
    const pillLabel = document.getElementById("nav-pill-label");
    pillLabel.textContent = active.label;
    pillIcon.innerHTML = active.img
      ? `<img src="${active.img}" alt="" />`
      : `<span>${active.icon}</span>`;

    const list = document.getElementById("nav-popover-list");
    list.innerHTML = items.map((item) => {
      if (item.divider) return `<div class="nav-menu-divider"></div>`;
      const isAct = item.id === currentTab;
      return `
        <button type="button" class="nav-menu-item ${isAct ? "active" : ""}" data-nav-target="${item.id}" role="menuitem">
          <span class="nav-menu-item-left">
            <span class="nav-menu-icon">${item.img ? `<img src="${item.img}" alt="" />` : item.icon}</span>
            <span class="nav-menu-name">${esc(item.label)}</span>
          </span>
          <span class="nav-menu-check">●</span>
        </button>`;
    }).join("");

    list.querySelectorAll("[data-nav-target]").forEach((btn) => {
      btn.onclick = () => {
        const target = btn.dataset.navTarget;
        positionNavIndicator(btn);
        if (target === currentTab && !viewingClubId) {
          setTimeout(() => closeNavMenu(), 140);
          return;
        }
        const newIdx = TAB_ORDER.indexOf(target);
        prevTabIndex = TAB_ORDER.indexOf(currentTab);
        const dir = newIdx >= prevTabIndex ? "right" : "left";

        list.querySelectorAll(".nav-menu-item").forEach((el) => el.classList.remove("active"));
        btn.classList.add("active");

        setTimeout(() => {
          closeNavMenu();
          currentTab = target;
          viewingClubId = null;
          selectedLeagueMatchday = null;
          render(dir);
        }, 160);
      };
    });

    requestAnimationFrame(() => {
      const actEl = list.querySelector(".nav-menu-item.active");
      if (actEl) positionNavIndicator(actEl, true);
    });
  }

  function positionNavIndicator(targetBtn, instant = false) {
    const ind = document.getElementById("nav-glass-indicator");
    if (!ind || !targetBtn) return;
    if (instant) ind.style.transition = "none";
    ind.style.height = `${targetBtn.offsetHeight}px`;
    ind.style.transform = `translateY(${targetBtn.offsetTop}px)`;
    if (instant) {
      ind.offsetHeight; // force reflow
      ind.style.transition = "";
    }
  }

  function openNavMenu() {
    navOpen = true;
    updateNavPillAndMenu();
    document.getElementById("nav-popover").classList.remove("hidden");
    document.getElementById("nav-backdrop").classList.remove("hidden");
    document.getElementById("nav-pill-btn").setAttribute("aria-expanded", "true");
  }

  function closeNavMenu() {
    navOpen = false;
    document.getElementById("nav-popover").classList.add("hidden");
    document.getElementById("nav-backdrop").classList.add("hidden");
    document.getElementById("nav-pill-btn").setAttribute("aria-expanded", "false");
  }

  // ---- Match Finder & Card Renderer ----
  function findMatchById(competition, matchId) {
    if (!state.season) return null;
    if (competition === "supercup" && state.season.supercup) {
      const m = state.season.supercup.matches.find((x) => x.id === matchId);
      if (m) {
        const lbl = m.replayNumber > 0
          ? `${state.settings.supercupName} · Replay ${m.replayNumber}`
          : state.settings.supercupName;
        return { match: m, extraLabel: lbl };
      }
    } else if (competition === "league") {
      if (state.season.titlePlayoff && state.season.titlePlayoff.id === matchId) {
        return { match: state.season.titlePlayoff, extraLabel: `${state.settings.leagueName} · Desempate Título` };
      }
      for (const md of state.season.leagueFixtures) {
        const m = md.matches.find((x) => x.id === matchId);
        if (m) return { match: m, extraLabel: `${state.settings.leagueName} · Jornada ${md.matchday}` };
      }
    } else if (competition === "cup") {
      const rNames = { prelim: "Preliminar", r16: "Octavos", qf: "Cuartos", sf: "Semifinales", final: "Gran Final" };
      const rounds = state.season.cup.rounds;
      for (const rk of Object.keys(rounds)) {
        for (const tie of rounds[rk]) {
          const m = tie.matches.find((x) => x.id === matchId);
          if (m) {
            const lbl = m.replayNumber > 0
              ? `${state.settings.cupName} · ${rNames[rk]} · Replay ${m.replayNumber}`
              : `${state.settings.cupName} · ${rNames[rk]}`;
            return { match: m, extraLabel: lbl };
          }
        }
      }
    }
    return null;
  }

  function matchCardHTML(match, competition, extraLabel = "") {
    const clubs = PitchEngine.getClubsMap(state);
    const home = clubs[match.homeId];
    const away = clubs[match.awayId];
    if (!home || !away) return "";

    const rivalry = PitchEngine.getRivalry(state, match.homeId, match.awayId);
    const h2h = PitchEngine.getH2H(state, match.homeId, match.awayId);

    const bgStyle = `background: linear-gradient(90deg, ${hexToRgba(home.color1, 0.28)} 0%, rgba(22,22,28,0.88) 38%, rgba(22,22,28,0.88) 62%, ${hexToRgba(away.color1, 0.28)} 100%);`;
    const score = match.played ? `${match.homeGoals} - ${match.awayGoals}` : "vs";

    let statusBadge = `<button type="button" class="match-status sim-cta" data-quick-sim="1" data-sim-comp="${competition}" data-sim-id="${match.id}">Simular</button>`;
    if (match.played) {
      statusBadge = `<span class="match-status">${esc(extraLabel || "Final")}</span>`;
    } else if (extraLabel) {
      statusBadge = `<button type="button" class="match-status replay-tag" data-quick-sim="1" data-sim-comp="${competition}" data-sim-id="${match.id}">${esc(extraLabel)} · Simular</button>`;
    }

    const attInfo = match.played && match.attendance != null
      ? `👥 ${PitchEngine.formatNumber(match.attendance)} (${Math.round(match.attendancePct)}%)`
      : (h2h.played > 0 ? `H2H: ${h2h.played} PJ · ${esc(home.abbr)} ${h2h.aWins}-${h2h.draws}E-${h2h.bWins} ${esc(away.abbr)}` : "Primer choque oficial");

    return `
      <article class="match-card ${match.played ? "played" : ""} ${rivalry ? "rivalry-card" : ""}" style="${bgStyle}"
        data-preview-comp="${competition}" data-preview-id="${match.id}">
        ${rivalry ? `<div class="rivalry-banner">★ ${esc(rivalry.name)}${rivalry.organic ? " · Clásico Orgánico" : ""}</div>` : ""}
        <div class="match-meta-top">
          <span>📅 ${esc(PitchEngine.formatDateES(match.dateISO))}</span>
          <span class="match-stadium-chip">🏟️ ${esc(match.stadiumName)}</span>
        </div>
        <div class="match-grid">
          <div class="match-side">
            ${badgeHTML(home, "md")}
            <span class="match-abbr">${esc(home.abbr)}</span>
            <span class="match-name">${esc(home.name)}</span>
          </div>
          <div class="match-center">
            <div class="match-score">${score}</div>
            ${statusBadge}
          </div>
          <div class="match-side">
            ${badgeHTML(away, "md")}
            <span class="match-abbr">${esc(away.abbr)}</span>
            <span class="match-name">${esc(away.name)}</span>
          </div>
        </div>
        <div class="match-h2h-strip">
          <span>${attInfo}</span>
          <span class="match-h2h-cta">Previa ›</span>
        </div>
      </article>`;
  }

  function bindMatchCardClicks(container) {
    container.querySelectorAll("[data-quick-sim]").forEach((btn) => {
      btn.onclick = async (e) => {
        e.stopPropagation();
        PitchEngine.simulateSingleMatch(state, btn.dataset.simComp, btn.dataset.simId);
        await saveState();
        render(null);
      };
    });
    container.querySelectorAll("[data-preview-id]").forEach((card) => {
      card.onclick = () => openMatchPreviewModal(card.dataset.previewComp, card.dataset.previewId);
    });
  }

  // ---- Match Preview / H2H Modal ----
  function openMatchPreviewModal(competition, matchId) {
    const found = findMatchById(competition, matchId);
    if (!found) return;
    const { match, extraLabel } = found;
    const clubs = PitchEngine.getClubsMap(state);
    const home = clubs[match.homeId];
    const away = clubs[match.awayId];
    const rivalry = PitchEngine.getRivalry(state, home.id, away.id);
    const h2h = PitchEngine.getH2H(state, home.id, away.id);

    const overlay = document.getElementById("modal-overlay");
    const sheet = document.getElementById("modal-sheet");
    overlay.classList.remove("hidden");

    const heroBg = `background: linear-gradient(90deg, ${hexToRgba(home.color1, 0.34)} 0%, rgba(22,22,28,0.92) 42%, rgba(22,22,28,0.92) 58%, ${hexToRgba(away.color1, 0.34)} 100%);`;
    const total = h2h.played || 1;
    const pHome = h2h.played ? (h2h.aWins / total) * 100 : 33.3;
    const pDraw = h2h.played ? (h2h.draws / total) * 100 : 33.4;
    const pAway = h2h.played ? (h2h.bWins / total) * 100 : 33.3;

    let recentHTML = "";
    if (!h2h.recent.length) {
      recentHTML = `<div style="font-size:12px;color:var(--text-dim);text-align:center;padding:8px 0;">Aún no han disputado partidos oficiales entre sí.</div>`;
    } else {
      h2h.recent.slice(0, 6).forEach((rec) => {
        const rh = clubs[rec.homeId] || { abbr: "???" };
        const ra = clubs[rec.awayId] || { abbr: "???" };
        recentHTML += `
          <div class="h2h-recent-item">
            <span style="color:var(--text-dim);">${esc(rec.season)} · ${esc(rec.label)}</span>
            <strong>${esc(rh.abbr)} ${rec.homeGoals} - ${rec.awayGoals} ${esc(ra.abbr)}</strong>
          </div>`;
      });
    }

    sheet.innerHTML = `
      <div class="modal-header">
        <div>
          <h3>${rivalry ? `★ ${esc(rivalry.name)}` : "Vista Previa · Cara a Cara"}</h3>
          <div style="font-size:12px;color:var(--text-dim);margin-top:2px;">${esc(extraLabel)}</div>
        </div>
        <button type="button" class="glass-pill sm" id="modal-close">Cerrar</button>
      </div>

      <div class="glass-surface stat-card" style="margin-bottom:10px;font-size:12px;display:flex;flex-direction:column;gap:4px;">
        <div>📅 <strong>${esc(PitchEngine.formatDateES(match.dateISO))}</strong></div>
        <div>🏟️ ${esc(match.stadiumName)} · Capacidad ${PitchEngine.formatNumber(match.stadiumCapacity)}</div>
        ${match.played && match.attendance != null
          ? `<div>👥 Asistencia: <strong>${PitchEngine.formatNumber(match.attendance)}</strong> (${match.attendancePct}%)</div>`
          : ""}
      </div>

      <div class="h2h-hero" style="${heroBg}">
        <div class="match-side">
          ${badgeHTML(home, "md", "tappable", `data-zoom-club="${home.id}"`)}
          <span class="match-abbr">${esc(home.abbr)}</span>
          <span class="match-name">${esc(home.name)}</span>
        </div>
        <div class="h2h-hero-score">${match.played ? `${match.homeGoals} - ${match.awayGoals}` : "vs"}</div>
        <div class="match-side">
          ${badgeHTML(away, "md", "tappable", `data-zoom-club="${away.id}"`)}
          <span class="match-abbr">${esc(away.abbr)}</span>
          <span class="match-name">${esc(away.name)}</span>
        </div>
      </div>

      <div class="glass-surface stat-card" style="margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="stat-card-title">Historial Directo</span>
          <strong style="font-size:13px;">${h2h.played} partido(s)</strong>
        </div>
        <div class="h2h-bar-wrap">
          <div class="h2h-seg" style="width:${pHome}%;background:${home.color1};"></div>
          <div class="h2h-seg" style="width:${pDraw}%;background:rgba(255,255,255,0.28);"></div>
          <div class="h2h-seg" style="width:${pAway}%;background:${away.color1};"></div>
        </div>
        <div class="h2h-tri">
          <div><strong>${h2h.aWins}</strong><span>Victorias ${esc(home.abbr)}</span></div>
          <div><strong>${h2h.draws}</strong><span>Empates</span></div>
          <div><strong>${h2h.bWins}</strong><span>Victorias ${esc(away.abbr)}</span></div>
        </div>
        <div class="h2h-goals-grid">
          <div class="glass-surface" style="padding:9px;border-radius:12px;text-align:center;">
            <div style="font-size:11px;color:var(--text-dim);">${esc(home.abbr)}</div>
            <div style="font-size:13.5px;font-weight:700;margin-top:2px;">${h2h.aGoalsFor} GF · ${h2h.aGoalsAgainst} GC</div>
          </div>
          <div class="glass-surface" style="padding:9px;border-radius:12px;text-align:center;">
            <div style="font-size:11px;color:var(--text-dim);">${esc(away.abbr)}</div>
            <div style="font-size:13.5px;font-weight:700;margin-top:2px;">${h2h.bGoalsFor} GF · ${h2h.bGoalsAgainst} GC</div>
          </div>
        </div>
      </div>

      <div class="section-label">Últimos encuentros</div>
      <div style="margin-bottom:14px;">${recentHTML}</div>

      ${!match.played ? `
        <button type="button" class="glass-pill primary" id="btn-sim-from-preview" style="width:100%;justify-content:center;padding:12px;">
          Simular partido ahora
        </button>` : ""}
    `;

    document.getElementById("modal-close").onclick = () => overlay.classList.add("hidden");
    sheet.querySelectorAll("[data-zoom-club]").forEach((el) => {
      el.onclick = () => {
        const c = clubs[el.dataset.zoomClub];
        if (c) openCrestFullscreen({ ...c, subtitle: `${c.abbr} · ${c.city} · Fundado ${c.founded}` });
      };
    });

    const simBtn = document.getElementById("btn-sim-from-preview");
    if (simBtn) {
      simBtn.onclick = async () => {
        PitchEngine.simulateSingleMatch(state, competition, matchId);
        await saveState();
        render(null);
        openMatchPreviewModal(competition, matchId);
      };
    }
  }

  // ---- Shared Palmarés Section (Champions Prominent with Years + Muted Runners-Up) ----
  function renderPalmaresHTML(compKey, trophyImg) {
    const { ranking, editions } = PitchEngine.getTournamentPalmares(state, compKey);
    const clubs = PitchEngine.getClubsMap(state);

    if (!ranking.length) {
      return `
        <div class="glass-surface history-card" style="text-align:center;color:var(--text-dim);">
          Todavía no se ha coronado ningún campeón en este torneo.
        </div>`;
    }

    let rankRows = "";
    let champIdx = 0;
    ranking.forEach((entry) => {
      const club = clubs[entry.clubId] || {
        id: entry.clubId,
        name: entry.fallbackName,
        abbr: "CLB",
        color1: "#555",
        color2: "#333",
        crest: null
      };
      const isChamp = entry.titles > 0;
      if (isChamp) champIdx++;

      rankRows += `
        <div class="palmares-row ${isChamp ? "" : "runner-only"}" data-open-club="${club.id}">
          <div class="palmares-left">
            <span class="palmares-rank">${isChamp ? champIdx : "—"}</span>
            ${badgeHTML(club, isChamp ? "sm" : "xs")}
            <div class="palmares-info">
              <div class="palmares-club-name">${esc(club.name)}</div>
              ${isChamp
                ? `<div class="palmares-years">${esc(entry.titleYears.join(", "))}</div>`
                : `<div class="palmares-runner-years">Subc.: ${esc(entry.runnerYears.join(", "))}</div>`}
            </div>
          </div>
          <div class="palmares-counts">
            ${isChamp ? `
              <div class="palmares-titles-box">
                ${trophyImg ? `<img class="palmares-trophy-mini" src="${trophyImg}" alt="" />` : `<span style="font-size:16px;">🏆</span>`}
                <span class="palmares-titles-num">${entry.titles}</span>
              </div>` : ""}
            <div class="palmares-sub-box">
              <div class="palmares-sub-num">${entry.runnersUp}</div>
              <div class="palmares-sub-lbl">Subc.</div>
            </div>
          </div>
        </div>`;
    });

    let edRows = "";
    editions.forEach((ed) => {
      const cClub = clubs[ed.championId];
      const rClub = clubs[ed.runnerUpId];
      edRows += `
        <div class="edition-row">
          <span style="font-size:12px;color:var(--text-dim);font-variant-numeric:tabular-nums;">${esc(ed.season)}</span>
          <div style="text-align:right;">
            <div style="font-size:13.5px;font-weight:750;">${esc(cClub ? cClub.name : ed.championName)}</div>
            <div style="font-size:11px;color:var(--text-dim);">Subc.: ${esc(rClub ? rClub.name : ed.runnerUpName)}</div>
          </div>
        </div>`;
    });

    return `
      <div class="section-label">Tabla de Campeones</div>
      <div class="glass-surface" style="overflow:hidden;margin-bottom:14px;">${rankRows}</div>
      <div class="section-label">Edición por Edición</div>
      <div class="glass-surface" style="overflow:hidden;">${edRows}</div>
    `;
  }

  function setHeaderEmblem(imgSrc) {
    const el = document.getElementById("header-brand-emblem");
    if (imgSrc) {
      el.classList.remove("hidden");
      el.innerHTML = `<div class="club-badge sm has-crest" style="width:44px;height:44px;border-radius:13px;"><img src="${imgSrc}" alt="" /></div>`;
    } else {
      el.classList.add("hidden");
      el.innerHTML = "";
    }
  }

  // ---- Main Render Dispatcher ----
  function render(slideDir = null) {
    const left = document.getElementById("top-bar-left");
    const title = document.getElementById("header-title");
    const subtitle = document.getElementById("header-subtitle");
    const main = document.getElementById("main-content");

    left.innerHTML = "";
    updateNavPillAndMenu();

    if (slideDir) {
      main.classList.remove("view-slide-right", "view-slide-left");
      main.offsetHeight;
      main.classList.add(slideDir === "left" ? "view-slide-left" : "view-slide-right");
    }

    if (viewingClubId) {
      setHeaderEmblem(null);
      renderClubProfile(title, subtitle, left, main);
      return;
    }

    if (currentTab === "jornada") renderJornada(title, subtitle, left, main);
    else if (currentTab === "liga") renderLiga(title, subtitle, left, main);
    else if (currentTab === "copa") renderCopa(title, subtitle, left, main);
    else if (currentTab === "supercopa") renderSupercopa(title, subtitle, left, main);
    else if (currentTab === "clubes") renderClubes(title, subtitle, left, main);
    else if (currentTab === "historial") renderHistorial(title, subtitle, left, main);
    else if (currentTab === "ajustes") renderAjustes(title, subtitle, left, main);
  }

  // ---- 1. JORNADA (Active Hub + Empty Onboarding) ----
  function renderJornada(title, subtitle, left, main) {
    setHeaderEmblem(state.settings.federationLogo);
    const seasonLbl = state.season ? state.season.label : PitchEngine.formatSeason(state.startYear);

    if (!state.leagueStarted) {
      title.textContent = state.settings.federationName;
      subtitle.textContent = `Inauguración · Temporada ${seasonLbl}`;
      const count = state.clubs.length;
      const pct = Math.min(100, (count / 20) * 100);

      main.innerHTML = `
        <div class="glass-surface onboarding-card">
          <span class="badge-tag blue">Temporada Inaugural ${esc(seasonLbl)}</span>
          <div class="onboarding-count">${count} / 20</div>
          <div style="font-size:13.5px;color:var(--text-soft);line-height:1.45;">
            Tu federación empieza totalmente desde cero. Crea al menos <strong>20 clubes</strong> (todos nacen con media fija de <strong>50.00</strong>) para inaugurar ${esc(state.settings.leagueName)} y ${esc(state.settings.cupName)}.
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <button type="button" class="glass-pill primary" id="btn-onboard-create" style="width:100%;justify-content:center;padding:12px;">
              + Crear nuevo club
            </button>
            ${count >= 20 ? `
              <button type="button" class="glass-pill" id="btn-onboard-start" style="width:100%;justify-content:center;padding:12px;border-color:rgba(48,209,88,0.55);color:var(--green);">
                Elegir 20 clubes e inaugurar ${esc(seasonLbl)}
              </button>` : ""}
          </div>
        </div>

        <div class="glass-surface history-card" style="font-size:12.5px;color:var(--text-dim);line-height:1.5;">
          <strong style="color:var(--text);display:block;margin-bottom:4px;">Tip rápido</strong>
          Puedes entrar a <strong>Ajustes</strong> desde el menú superior derecho para personalizar el nombre, logo y trofeo de tu Federación, Liga, Copa y Supercopa antes o después de empezar.
        </div>`;

      document.getElementById("btn-onboard-create").onclick = () => openClubModal(null);
      const startBtn = document.getElementById("btn-onboard-start");
      if (startBtn) startBtn.onclick = () => openLeagueSelectorModal(true);
      return;
    }

    if (state.awaitingNextSeason) {
      const sum = state.lastSeasonSummary || state.history[0];
      title.textContent = `Fin ${sum.season}`;
      subtitle.textContent = `${state.settings.federationName} · Ciclo ${state.cycleYear}/5`;

      let extrasHTML = "";
      if (sum.expansions && sum.expansions.length) {
        extrasHTML += `<div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.1);font-size:12px;color:var(--green);">`;
        sum.expansions.forEach((ex) => {
          extrasHTML += `<div>🏗️ <strong>${esc(ex.clubName)}</strong> amplió ${esc(ex.stadiumName)} (${PitchEngine.formatNumber(ex.oldCap)} → ${PitchEngine.formatNumber(ex.newCap)})</div>`;
        });
        extrasHTML += `</div>`;
      }
      if (sum.newOrganicRivalries && sum.newOrganicRivalries.length) {
        extrasHTML += `<div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.1);font-size:12px;color:var(--gold);">`;
        sum.newOrganicRivalries.forEach((rv) => {
          extrasHTML += `<div>★ Nuevo Clásico Orgánico: <strong>${esc(rv.name)}</strong> (${esc(rv.clubA)} vs ${esc(rv.clubB)})</div>`;
        });
        extrasHTML += `</div>`;
      }

      const nextLbl = PitchEngine.formatSeason(state.startYear + 1);
      main.innerHTML = `
        <div class="glass-surface action-bar" style="flex-direction:column;align-items:stretch;gap:12px;">
          <div class="action-meta">
            <strong>Temporada ${esc(sum.season)} completada ${sum.isDouble ? "· ¡DOBLETE!" : ""}</strong>
            <div>${esc(state.settings.leagueName)}: <strong>${esc(sum.leagueChamp)}</strong></div>
            <div>${esc(state.settings.cupName)}: <strong>${esc(sum.cupChamp)}</strong></div>
            ${sum.supercupChamp ? `<div>${esc(state.settings.supercupName)}: <strong>${esc(sum.supercupChamp)}</strong></div>` : ""}
            ${sum.calibrated ? `<div style="color:var(--purple);margin-top:4px;">✦ Calibración oculta de 5 años aplicada</div>` : ""}
            ${extrasHTML}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="glass-pill" id="btn-choose-next-league">Elegir 20 clubes</button>
            <button type="button" class="glass-pill primary" id="btn-start-next-season" style="flex:1;justify-content:center;">
              Iniciar ${esc(nextLbl)}
            </button>
          </div>
        </div>`;

      document.getElementById("btn-choose-next-league").onclick = () => openLeagueSelectorModal(false);
      document.getElementById("btn-start-next-season").onclick = async () => {
        PitchEngine.startNextSeason(state);
        selectedLeagueMatchday = null;
        selectedCupRound = null;
        await saveState();
        render("right");
      };
      return;
    }

    const stage = PitchEngine.getCurrentStage(state);
    title.textContent = stage ? stage.label : state.settings.federationName;
    subtitle.textContent = `${seasonLbl} · ${stage ? PitchEngine.formatDateES(stage.dateISO) : ""}`;

    let pendingCount = 0;
    let totalCount = 0;
    let matchesHTML = "";

    if (stage.type === "supercup") {
      const sc = state.season.supercup;
      const latest = sc.matches[sc.matches.length - 1];
      totalCount = 1;
      pendingCount = latest.played ? 0 : 1;
      const tag = latest.replayNumber > 0 ? `Replay ${latest.replayNumber} · Neutral` : "Sede Neutral";
      matchesHTML = `<div class="match-list">${matchCardHTML(latest, "supercup", tag)}</div>`;
    } else if (stage.type === "league") {
      const md = state.season.leagueFixtures[stage.matchday - 1];
      totalCount = md.matches.length;
      pendingCount = md.matches.filter((m) => !m.played).length;
      matchesHTML = `<div class="match-list">`;
      if (stage.matchday === 38 && state.season.titlePlayoff) {
        totalCount++;
        if (!state.season.titlePlayoff.played) pendingCount++;
        matchesHTML += matchCardHTML(state.season.titlePlayoff, "league", "Desempate Título · Neutral");
      }
      md.matches.forEach((m) => { matchesHTML += matchCardHTML(m, "league"); });
      matchesHTML += `</div>`;
    } else if (stage.type === "cup") {
      const ties = state.season.cup.rounds[stage.roundKey] || [];
      totalCount = ties.length;
      pendingCount = ties.filter((t) => !t.winnerId).length;
      matchesHTML = `<div class="match-list">`;
      ties.forEach((tie) => {
        const latest = tie.matches[tie.matches.length - 1];
        const tag = latest.replayNumber > 0 ? `Replay ${latest.replayNumber}` : (latest.neutral ? "Final · Neutral" : "");
        matchesHTML += matchCardHTML(latest, "cup", tag);
      });
      matchesHTML += `</div>`;
    }

    main.innerHTML = `
      <div class="glass-surface action-bar">
        <div class="action-meta">
          <strong>${esc(stage.label)}</strong>
          ${pendingCount} pendiente(s) · Toca tarjeta para previa H2H
        </div>
        <button type="button" class="glass-pill primary" id="btn-sim-stage">
          ${pendingCount === totalCount ? "Simular todo" : "Simular restantes"}
        </button>
      </div>
      ${matchesHTML}
    `;

    document.getElementById("btn-sim-stage").onclick = async () => {
      PitchEngine.simulateCurrentStageRemaining(state);
      await saveState();
      render(null);
    };
    bindMatchCardClicks(main);
  }

  // ---- 2. LIGA (Tabla con últimos 5 · Jornadas · Histórica · Palmarés) ----
  function renderLiga(title, subtitle, left, main) {
    setHeaderEmblem(state.settings.leagueLogo);
    const seasonLbl = state.season ? state.season.label : PitchEngine.formatSeason(state.startYear);
    title.textContent = state.settings.leagueName;
    subtitle.textContent = `Temporada ${seasonLbl} · 20 clubes`;

    const tab = subTabs.liga;
    let bodyHTML = `
      <div class="segmented-bar">
        <button type="button" class="seg-btn ${tab === "tabla" ? "active" : ""}" data-liga-sub="tabla">Tabla</button>
        <button type="button" class="seg-btn ${tab === "jornadas" ? "active" : ""}" data-liga-sub="jornadas">Jornadas</button>
        <button type="button" class="seg-btn ${tab === "historica" ? "active" : ""}" data-liga-sub="historica">Histórica</button>
        <button type="button" class="seg-btn ${tab === "palmares" ? "active" : ""}" data-liga-sub="palmares">Palmarés</button>
      </div>`;

    if (tab === "tabla") {
      if (!state.season) {
        bodyHTML += `<div class="glass-surface history-card" style="text-align:center;color:var(--text-dim);">Inaugura la temporada desde Jornada para ver la tabla.</div>`;
      } else {
        const table = PitchEngine.computeStandings(state);
        const clubs = PitchEngine.getClubsMap(state);
        let rows = "";
        table.forEach((row, idx) => {
          const pos = idx + 1;
          const c = clubs[row.clubId];
          rows += `
            <tr class="${pos <= 10 ? "zone-top" : "zone-bottom"}" data-open-club="${c.id}">
              <td>${pos}</td>
              <td class="col-club">
                <div class="table-club-cell">
                  ${badgeHTML(c, "xs")}
                  <strong>${esc(c.abbr)}</strong>
                </div>
              </td>
              <td>${row.played}</td>
              <td>${row.won}</td>
              <td>${row.drawn}</td>
              <td>${row.lost}</td>
              <td>${row.gd > 0 ? `+${row.gd}` : row.gd}</td>
              <td>${formCirclesHTML(row.form)}</td>
              <td class="pts-cell">${row.pts}</td>
            </tr>`;
        });
        bodyHTML += `
          <div class="glass-surface table-card">
            <table class="standings-table">
              <thead>
                <tr>
                  <th>#</th><th class="col-club">Club</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>DG</th><th>Últ. 5</th><th>PTS</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
          <div style="margin-top:10px;font-size:11.5px;color:var(--text-dim);padding:0 6px;">
            Verde (1.º–10.º): sube media (+5 a +1) · Rojo (11.º–20.º): baja media (−1 a −5).
          </div>`;
      }
    } else if (tab === "jornadas") {
      if (!state.season) {
        bodyHTML += `<div class="glass-surface history-card" style="text-align:center;color:var(--text-dim);">Inaugura la temporada para explorar las 38 jornadas.</div>`;
      } else {
        const stage = PitchEngine.getCurrentStage(state);
        const curMd = selectedLeagueMatchday || (stage && stage.type === "league" ? stage.matchday : 1);
        bodyHTML += `<div class="pill-nav-row">`;
        for (let i = 1; i <= 38; i++) {
          bodyHTML += `<button type="button" class="pill-nav-btn ${i === curMd ? "active" : ""}" data-browse-md="${i}">J${i}</button>`;
        }
        bodyHTML += `</div>`;
        const mdObj = state.season.leagueFixtures[curMd - 1];
        bodyHTML += `<div class="section-label">Jornada ${curMd} · ${esc(PitchEngine.formatDateES(mdObj.dateISO))}</div>`;
        bodyHTML += `<div class="match-list">`;
        mdObj.matches.forEach((m) => { bodyHTML += matchCardHTML(m, "league"); });
        bodyHTML += `</div>`;
      }
    } else if (tab === "historica") {
      const divs = state.divisions || [{ id: "div1", name: state.settings.leagueName }];
      if (divs.length > 1) {
        bodyHTML += `<div class="pill-nav-row">`;
        divs.forEach((d) => {
          bodyHTML += `<button type="button" class="pill-nav-btn ${selectedHistDivision === d.id ? "active" : ""}" data-hist-div="${d.id}">${esc(d.name)}</button>`;
        });
        bodyHTML += `</div>`;
      }
      const divTable = Object.values((state.allTimeTables && state.allTimeTables[selectedHistDivision]) || {});
      const clubs = PitchEngine.getClubsMap(state);
      divTable.sort((a, b) => (b.pts - a.pts) || (b.gd - a.gd) || (b.gf - a.gf));

      if (!divTable.length) {
        bodyHTML += `<div class="glass-surface history-card" style="text-align:center;color:var(--text-dim);">Completa tu primera temporada para generar la tabla histórica de ${esc(state.settings.leagueName)}.</div>`;
      } else {
        let rows = "";
        divTable.forEach((r, idx) => {
          const c = clubs[r.clubId];
          if (!c) return;
          rows += `
            <tr data-open-club="${c.id}">
              <td>${idx + 1}</td>
              <td class="col-club"><div class="table-club-cell">${badgeHTML(c, "xs")}<strong>${esc(c.abbr)}</strong></div></td>
              <td>${r.seasons}</td>
              <td>${r.played}</td>
              <td>${r.won}</td>
              <td>${r.drawn}</td>
              <td>${r.lost}</td>
              <td>${r.gd > 0 ? `+${r.gd}` : r.gd}</td>
              <td class="pts-cell">${r.pts}</td>
            </tr>`;
        });
        bodyHTML += `
          <div class="glass-surface table-card">
            <table class="standings-table">
              <thead>
                <tr><th>#</th><th class="col-club">Club</th><th>T</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>DG</th><th>PTS</th></tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>`;
      }
    } else if (tab === "palmares") {
      bodyHTML += renderPalmaresHTML("league", state.settings.leagueTrophy);
    }

    main.innerHTML = bodyHTML;
    main.querySelectorAll("[data-liga-sub]").forEach((btn) => {
      btn.onclick = () => { subTabs.liga = btn.dataset.ligaSub; render(null); };
    });
    main.querySelectorAll("[data-browse-md]").forEach((btn) => {
      btn.onclick = () => { selectedLeagueMatchday = Number(btn.dataset.browseMd); render(null); };
    });
    main.querySelectorAll("[data-hist-div]").forEach((btn) => {
      btn.onclick = () => { selectedHistDivision = btn.dataset.histDiv; render(null); };
    });
    main.querySelectorAll("[data-open-club]").forEach((el) => {
      el.onclick = () => { viewingClubId = el.dataset.openClub; render("right"); };
    });
    bindMatchCardClicks(main);
  }

  // ---- 3. COPA (Llaves · Palmarés) ----
  function renderCopa(title, subtitle, left, main) {
    setHeaderEmblem(state.settings.cupLogo);
    const seasonLbl = state.season ? state.season.label : PitchEngine.formatSeason(state.startYear);
    title.textContent = state.settings.cupName;
    subtitle.textContent = `Temporada ${seasonLbl} · Replays infinitos`;

    const tab = subTabs.copa;
    let html = `
      <div class="segmented-bar">
        <button type="button" class="seg-btn ${tab === "llaves" ? "active" : ""}" data-copa-sub="llaves">Llaves</button>
        <button type="button" class="seg-btn ${tab === "palmares" ? "active" : ""}" data-copa-sub="palmares">Palmarés</button>
      </div>`;

    if (tab === "llaves") {
      if (!state.season) {
        html += `<div class="glass-surface history-card" style="text-align:center;color:var(--text-dim);">Inaugura la temporada para sortear la primera ronda de ${esc(state.settings.cupName)}.</div>`;
      } else {
        const roundLabels = [
          { key: "prelim", name: "Preliminar" },
          { key: "r16", name: "Octavos" },
          { key: "qf", name: "Cuartos" },
          { key: "sf", name: "Semifinales" },
          { key: "final", name: "Final" }
        ];
        const cup = state.season.cup;
        if (!selectedCupRound) {
          const avail = roundLabels.filter((r) => cup.rounds[r.key].length > 0);
          selectedCupRound = avail.length ? avail[avail.length - 1].key : "prelim";
        }

        html += `<div class="pill-nav-row">`;
        roundLabels.forEach((r) => {
          const hasData = cup.rounds[r.key].length > 0;
          html += `<button type="button" class="pill-nav-btn ${selectedCupRound === r.key ? "active" : ""}" data-cup-round="${r.key}" ${hasData ? "" : 'style="opacity:0.4"'}>${r.name}</button>`;
        });
        html += `</div>`;

        const ties = cup.rounds[selectedCupRound] || [];
        if (!ties.length) {
          html += `<div class="glass-surface history-card" style="text-align:center;color:var(--text-dim);">Esta fase se sorteará al azar al completarse la ronda anterior.</div>`;
        } else {
          html += `<div class="match-list">`;
          ties.forEach((tie) => {
            tie.matches.forEach((m) => {
              const tag = m.replayNumber > 0 ? `Replay ${m.replayNumber}` : (m.neutral ? "Final · Neutral" : "");
              html += matchCardHTML(m, "cup", tag);
            });
          });
          html += `</div>`;
        }
      }
    } else {
      html += renderPalmaresHTML("cup", state.settings.cupTrophy);
    }

    main.innerHTML = html;
    main.querySelectorAll("[data-copa-sub]").forEach((btn) => {
      btn.onclick = () => { subTabs.copa = btn.dataset.copaSub; render(null); };
    });
    main.querySelectorAll("[data-cup-round]").forEach((btn) => {
      btn.onclick = () => { selectedCupRound = btn.dataset.cupRound; render(null); };
    });
    main.querySelectorAll("[data-open-club]").forEach((el) => {
      el.onclick = () => { viewingClubId = el.dataset.openClub; render("right"); };
    });
    bindMatchCardClicks(main);
  }

  // ---- 4. SUPERCOPA (Partidos · Palmarés) ----
  function renderSupercopa(title, subtitle, left, main) {
    setHeaderEmblem(state.settings.supercupLogo);
    const seasonLbl = state.season ? state.season.label : PitchEngine.formatSeason(state.startYear);
    title.textContent = state.settings.supercupName;
    subtitle.textContent = `Sede Neutral · Replays infinitos · ${seasonLbl}`;

    const tab = subTabs.supercopa;
    let html = `
      <div class="segmented-bar">
        <button type="button" class="seg-btn ${tab === "partidos" ? "active" : ""}" data-sc-sub="partidos">Edición Actual</button>
        <button type="button" class="seg-btn ${tab === "palmares" ? "active" : ""}" data-sc-sub="palmares">Palmarés</button>
      </div>`;

    if (tab === "partidos") {
      if (!state.season || !state.season.supercup) {
        html += `
          <div class="glass-surface history-card" style="text-align:center;color:var(--text-dim);line-height:1.5;">
            <strong style="color:var(--text);display:block;margin-bottom:4px;">Inauguración en ${PitchEngine.formatSeason(PitchEngine.START_YEAR + 1)}</strong>
            ${esc(state.settings.supercupName)} enfrenta al Campeón de ${esc(state.settings.leagueName)} contra el Campeón de ${esc(state.settings.cupName)} (o el subcampeón de Liga si hubo doblete) a finales de julio, con replays infinitos en sede neutral.
          </div>`;
      } else {
        const sc = state.season.supercup;
        html += `<div class="match-list">`;
        sc.matches.forEach((m) => {
          const tag = m.replayNumber > 0 ? `Replay ${m.replayNumber} · Neutral` : "Sede Neutral";
          html += matchCardHTML(m, "supercup", tag);
        });
        html += `</div>`;
      }
    } else {
      html += renderPalmaresHTML("supercup", state.settings.supercupTrophy);
    }

    main.innerHTML = html;
    main.querySelectorAll("[data-sc-sub]").forEach((btn) => {
      btn.onclick = () => { subTabs.supercopa = btn.dataset.scSub; render(null); };
    });
    main.querySelectorAll("[data-open-club]").forEach((el) => {
      el.onclick = () => { viewingClubId = el.dataset.openClub; render("right"); };
    });
    bindMatchCardClicks(main);
  }

  // ---- 5. CLUBES & PERFIL DE CLUB ----
  function renderClubes(title, subtitle, left, main) {
    setHeaderEmblem(null);
    title.textContent = "Banco de Clubes";
    subtitle.textContent = `${state.clubs.length} registrados · ${(state.rivalries || []).length} clásico(s)`;
    left.innerHTML = `
      <button type="button" class="glass-pill sm" id="btn-manage-rivalries">★ Clásicos</button>
      <button type="button" class="glass-pill primary sm" id="btn-new-club">+ Crear</button>
    `;

    if (!state.clubs.length) {
      main.innerHTML = `
        <div class="glass-surface onboarding-card">
          <div style="font-size:15px;font-weight:750;margin-bottom:6px;">Banco de clubes vacío</div>
          <div style="font-size:13px;color:var(--text-dim);margin-bottom:14px;">
            Crea tus primeros 20 clubes desde cero. Todos inician con valoración bloqueada en <strong>50.00</strong>.
          </div>
          <button type="button" class="glass-pill primary" id="btn-empty-create" style="width:100%;justify-content:center;padding:11px;">
            + Fundar primer club
          </button>
        </div>`;
      document.getElementById("btn-new-club").onclick = () => openClubModal(null);
      document.getElementById("btn-empty-create").onclick = () => openClubModal(null);
      document.getElementById("btn-manage-rivalries").onclick = () => openRivalriesModal(null);
      return;
    }

    const activeSet = new Set(state.activeLeagueIds);
    const sorted = [...state.clubs].sort((a, b) => (b.rating - a.rating) || a.name.localeCompare(b.name));

    let html = "";
    sorted.forEach((club) => {
      const inLeague = activeSet.has(club.id);
      const exactStars = PitchEngine.formatExact(club.rating / 20);
      html += `
        <div class="glass-surface club-row" data-open-club="${club.id}">
          <div class="club-row-left">
            ${badgeHTML(club, "md")}
            <div class="club-row-info">
              <strong>${esc(club.name)} <span class="badge-tag ${inLeague ? "" : "bank"}">${inLeague ? "Liga" : "Banco"}</span></strong>
              <span>${esc(club.abbr)} · ${esc(club.city)} · ${esc(club.stadiumName)}</span>
            </div>
          </div>
          <div class="club-row-right">
            <div class="club-row-rating">${PitchEngine.formatExact(club.rating)}</div>
            <div style="font-size:11px;color:var(--gold);">${exactStars} ★</div>
          </div>
        </div>`;
    });

    main.innerHTML = html;
    document.getElementById("btn-new-club").onclick = () => openClubModal(null);
    document.getElementById("btn-manage-rivalries").onclick = () => openRivalriesModal(null);
    main.querySelectorAll("[data-open-club]").forEach((el) => {
      el.onclick = () => { viewingClubId = el.dataset.openClub; render("right"); };
    });
  }

  function renderClubProfile(title, subtitle, left, main) {
    const clubs = PitchEngine.getClubsMap(state);
    const club = clubs[viewingClubId];
    if (!club) { viewingClubId = null; render("left"); return; }

    title.textContent = club.name;
    subtitle.textContent = `${club.abbr} · ${club.city}`;
    left.innerHTML = `
      <button type="button" class="glass-pill sm" id="btn-back-clubs">‹ Volver</button>
      <button type="button" class="glass-pill sm" id="btn-edit-club">Editar</button>
    `;

    const heroBg = `background: radial-gradient(circle at 25% 10%, ${hexToRgba(club.color1, 0.48)}, transparent 58%), radial-gradient(circle at 80% 25%, ${hexToRgba(club.color2, 0.32)}, transparent 62%), rgba(20,20,26,0.82);`;
    const exactRating = PitchEngine.formatExact(club.rating);
    const exactStars = PitchEngine.formatExact(club.rating / 20);
    const loyalty = PitchEngine.getLoyaltyLabel(club);

    // Current Season Attendance
    let curAttText = "Sin partidos en casa aún";
    if (state.season && state.season.seasonAttendance && state.season.seasonAttendance[club.id]) {
      const sa = state.season.seasonAttendance[club.id];
      if (sa.homeMatches > 0) {
        const avg = Math.round(sa.totalAtt / sa.homeMatches);
        const pct = PitchEngine.cleanFloat((sa.totalAtt / sa.totalCap) * 100);
        curAttText = `${PitchEngine.formatNumber(avg)} prom. · ${pct}% (${sa.homeMatches} PJ)`;
      }
    }

    // 5-Season Expansion Streak Dots
    const streak = club.streak95 || 0;
    let dotsHTML = `<div class="streak-dots">`;
    for (let i = 0; i < 5; i++) {
      dotsHTML += `<span class="streak-dot ${i < streak ? "filled" : ""}"></span>`;
    }
    dotsHTML += `<span style="font-size:11px;color:var(--text-dim);margin-left:4px;">${streak}/5 temp. con +95%</span></div>`;

    // Club Records
    const rec = club.records || {};
    const formatRec = (r) => {
      if (!r) return `<div class="record-sub">Sin registro todavía.</div>`;
      const vs = r.isHome ? `${esc(club.abbr)} ${r.gf} - ${r.ga} ${esc(r.rivalAbbr)}` : `${esc(r.rivalAbbr)} ${r.ga} - ${r.gf} ${esc(club.abbr)}`;
      return `
        <div class="record-main">${vs} <span style="font-size:12px;color:var(--text-dim);font-weight:600;">(vs ${esc(r.rivalName)})</span></div>
        <div class="record-sub">${esc(PitchEngine.formatDateES(r.dateISO))} · ${esc(r.competition)} · ${esc(r.stadium)}</div>`;
    };

    // Rivalries
    const clubRivs = PitchEngine.getClubRivalries(state, club.id);
    let rivHTML = "";
    if (!clubRivs.length) {
      rivHTML = `<div class="glass-surface history-card" style="font-size:12px;color:var(--text-dim);text-align:center;">Sin clásicos registrados todavía.</div>`;
    } else {
      clubRivs.forEach((riv) => {
        const rivalId = riv.clubAId === club.id ? riv.clubBId : riv.clubAId;
        const rival = clubs[rivalId];
        if (!rival) return;
        const h2h = PitchEngine.getH2H(state, club.id, rival.id);
        rivHTML += `
          <div class="glass-surface rivalry-item">
            <div class="rivalry-item-left" style="cursor:pointer;" data-open-rival="${rival.id}">
              ${badgeHTML(rival, "sm")}
              <div>
                <div style="font-size:13px;font-weight:700;">${esc(rival.name)}</div>
                <div style="font-size:11px;color:var(--gold);">★ ${esc(riv.name)} ${riv.organic ? `<span class="badge-tag purple">Orgánico</span>` : ""}</div>
              </div>
            </div>
            <div style="text-align:right;font-size:11px;font-variant-numeric:tabular-nums;">
              <strong>${h2h.aWins}G - ${h2h.draws}E - ${h2h.bWins}P</strong>
              <div style="color:var(--text-dim);">${h2h.aGoalsFor} GF · ${h2h.aGoalsAgainst} GC</div>
            </div>
          </div>`;
      });
    }

    // Identity History
    const idHist = club.identityHistory || [];
    let idHistHTML = "";
    if (!idHist.length) {
      idHistHTML = `<div class="glass-surface history-card" style="font-size:12px;color:var(--text-dim);text-align:center;">Sin cambios de nombre o escudo registrados.</div>`;
    } else {
      idHist.forEach((entry, idx) => {
        const prevSnap = { name: entry.prevName, abbr: entry.prevAbbr, color1: entry.prevColor1, color2: entry.prevColor2, crest: entry.prevCrest };
        const nextSnap = { name: entry.newName, abbr: entry.newAbbr, color1: entry.newColor1, color2: entry.newColor2, crest: entry.newCrest };
        idHistHTML += `
          <div class="glass-surface identity-entry">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:12px;">${esc(entry.season)}</strong>
              <span class="badge-tag bank">${esc(entry.changes.join(" · "))}</span>
            </div>
            <div class="identity-compare">
              <div class="identity-side">
                ${badgeHTML(prevSnap, "sm", "tappable", `data-hist-idx="${idx}" data-hist-side="prev"`)}
                <div><div style="font-weight:650;">${esc(entry.prevName)}</div><div style="font-size:10px;color:var(--text-dim);">${esc(entry.prevAbbr)}</div></div>
              </div>
              <span class="identity-arrow">→</span>
              <div class="identity-side">
                ${badgeHTML(nextSnap, "sm", "tappable", `data-hist-idx="${idx}" data-hist-side="next"`)}
                <div><div style="font-weight:650;">${esc(entry.newName)}</div><div style="font-size:10px;color:var(--text-dim);">${esc(entry.newAbbr)}</div></div>
              </div>
            </div>
          </div>`;
      });
    }

    // Stadium History
    const stHist = club.stadiumHistory || [];
    let stHistHTML = "";
    if (stHist.length) {
      stHistHTML += `<div class="section-label">Historial de Estadio</div>`;
      stHist.forEach((st) => {
        stHistHTML += `
          <div class="glass-surface history-card" style="padding:11px 14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:12.5px;">${esc(st.season)} · ${esc(st.stadiumName)}</strong>
              <span class="badge-tag ${st.type === "auto" ? "" : "blue"}">${st.type === "auto" ? "Ampliación Auto" : "Obra Manual"}</span>
            </div>
            <div style="font-size:12px;color:var(--text-dim);margin-top:4px;">
              ${PitchEngine.formatNumber(st.prevCapacity)} → <strong style="color:var(--text);">${PitchEngine.formatNumber(st.newCapacity)}</strong> · ${esc(st.note)}
            </div>
          </div>`;
      });
    }

    const s = state.settings;
    const trophyTag = (img) => img ? `<img class="trophy-icon-sm" src="${img}" alt="" />` : "🏆";

    main.innerHTML = `
      <section class="glass-surface profile-hero" style="${heroBg}">
        ${badgeHTML(club, "lg", "tappable", `id="profile-main-badge"`)}
        <div class="profile-badge-hint">Toca el escudo para verlo en bloque de vidrio</div>
        <h2>${esc(club.name)}</h2>
        <div class="profile-meta-pill">${esc(club.abbr)} · ${esc(club.city)}</div>
        <div class="foundation-line">Club fundado en ${club.founded} como ${esc(club.originalName || club.name)}</div>
      </section>

      <section class="glass-surface rating-card">
        <div>
          <span class="rating-big">${exactRating}</span>
          <span class="rating-denom"> / 100</span>
          <div style="font-size:12px;color:var(--text-dim);margin-top:3px;">Valoración Media</div>
        </div>
        <div class="rating-stars-col">
          ${starsHTML(club.rating)}
          <span class="rating-stars-text">${exactStars} ★</span>
        </div>
      </section>

      <div class="section-label">Palmarés</div>
      <div class="stats-grid-3">
        <div class="glass-surface stat-card">
          <div class="stat-card-title">${trophyTag(s.leagueTrophy)} Liga</div>
          <div class="stat-card-value">${club.leagueTitles}</div>
          <div class="stat-card-sub">Subc.: ${club.leagueRunnersUp}</div>
        </div>
        <div class="glass-surface stat-card">
          <div class="stat-card-title">${trophyTag(s.cupTrophy)} Copa</div>
          <div class="stat-card-value">${club.cupTitles}</div>
          <div class="stat-card-sub">Subc.: ${club.cupRunnersUp}</div>
        </div>
        <div class="glass-surface stat-card">
          <div class="stat-card-title">${trophyTag(s.supercupTrophy)} Supercopa</div>
          <div class="stat-card-value">${club.supercupTitles || 0}</div>
          <div class="stat-card-sub">Subc.: ${club.supercupRunnersUp || 0}</div>
        </div>
      </div>

      <div class="glass-surface stat-wide">
        <div>
          <div class="stat-card-title">Dobletes Históricos (Liga + Copa)</div>
          <div class="stat-card-value">${club.doubles}</div>
        </div>
        <div style="font-size:26px;">👑</div>
      </div>

      <div class="section-label">Estadio y Afición</div>
      <div class="glass-surface history-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
          <div>
            <div style="font-size:15px;font-weight:800;">🏟️ ${esc(club.stadiumName)}</div>
            <div style="font-size:12px;color:var(--text-dim);margin-top:2px;">
              Capacidad: <strong style="color:var(--text);">${PitchEngine.formatNumber(club.stadiumCapacity)}</strong> ${club.stadiumCapacity >= PitchEngine.MAX_STADIUM_CAPACITY ? "(Tope máximo)" : ""}
            </div>
          </div>
          <span class="badge-tag ${loyalty.cls}">Afición ${loyalty.text}</span>
        </div>
        <div style="margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.08);font-size:12.5px;">
          <div><strong>Temporada actual:</strong> ${curAttText}</div>
          <div style="margin-top:6px;">
            <span style="font-size:11px;color:var(--text-dim);">Progreso para ampliación automática (+20%):</span>
            ${dotsHTML}
          </div>
        </div>
        ${club.bestAttendanceSeason ? `
          <div style="margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.08);font-size:12px;color:var(--text-soft);">
            <div>📈 <strong>Mejor temporada en asistencia:</strong> ${esc(club.bestAttendanceSeason.season)} · ${PitchEngine.formatNumber(club.bestAttendanceSeason.avgAtt)} prom. (${club.bestAttendanceSeason.pct}%)</div>
          </div>` : ""}
        ${club.bestAttendanceMatch ? `
          <div style="margin-top:6px;font-size:12px;color:var(--text-dim);">
            🎟️ <strong>Récord en un partido:</strong> ${PitchEngine.formatNumber(club.bestAttendanceMatch.attendance)} (${club.bestAttendanceMatch.pct}%) vs ${esc(club.bestAttendanceMatch.rivalAbbr)} · ${esc(PitchEngine.formatDateES(club.bestAttendanceMatch.dateISO))}
          </div>` : ""}
      </div>

      <div class="section-label">Récords del Club</div>
      <div class="glass-surface record-row"><div class="record-label">Primer Partido Oficial</div>${formatRec(rec.firstMatch)}</div>
      <div class="glass-surface record-row"><div class="record-label">Mayor Goleada a Favor</div>${formatRec(rec.biggestWin)}</div>
      <div class="glass-surface record-row"><div class="record-label">Mayor Goleada en Contra</div>${formatRec(rec.heaviestDefeat)}</div>

      <div class="section-header-row">
        <span class="section-label">Clásicos y Rivalidades</span>
        <button type="button" class="glass-pill sm" id="btn-add-club-rivalry">+ Clásico</button>
      </div>
      ${rivHTML}

      <div class="section-label">Historial de Escudo y Nombre</div>
      ${idHistHTML}
      ${stHistHTML}
    `;

    document.getElementById("btn-back-clubs").onclick = () => { viewingClubId = null; render("left"); };
    document.getElementById("btn-edit-club").onclick = () => openClubModal(club);
    document.getElementById("btn-add-club-rivalry").onclick = () => openRivalriesModal(club.id);
    document.getElementById("profile-main-badge").onclick = () => {
      openCrestFullscreen({ ...club, subtitle: `${club.abbr} · ${club.city} · Fundado ${club.founded}` });
    };
    main.querySelectorAll("[data-open-rival]").forEach((el) => {
      el.onclick = () => { viewingClubId = el.dataset.openRival; render("right"); };
    });
    main.querySelectorAll("[data-hist-idx]").forEach((el) => {
      el.onclick = () => {
        const entry = idHist[Number(el.dataset.histIdx)];
        const isPrev = el.dataset.histSide === "prev";
        openCrestFullscreen({
          name: isPrev ? entry.prevName : entry.newName,
          abbr: isPrev ? entry.prevAbbr : entry.newAbbr,
          color1: isPrev ? entry.prevColor1 : entry.newColor1,
          color2: isPrev ? entry.prevColor2 : entry.newColor2,
          crest: isPrev ? entry.prevCrest : entry.newCrest,
          subtitle: isPrev ? `Escudo anterior · Antes de ${entry.season}` : `Escudo actualizado · ${entry.season}`
        });
      };
    });
  }

  // ---- 6. HISTORIAL GENERAL & RÉCORDS DE FEDERACIÓN ----
  function renderHistorial(title, subtitle, left, main) {
    setHeaderEmblem(state.settings.federationLogo);
    title.textContent = "Historial";
    subtitle.textContent = `${state.history.length} temporada(s) completadas`;

    const recReplay = state.longestReplayRecord;
    const bestAtt = PitchEngine.getBestLeagueAttendanceSeason(state);

    let html = `
      <div class="stats-grid">
        <div class="glass-surface stat-card">
          <div class="stat-card-title">Récord de Replays</div>
          ${recReplay
            ? `<div style="margin-top:6px;font-weight:800;font-size:17px;">${recReplay.replays} replay(s)</div>
               <div class="stat-card-sub">${esc(recReplay.season)} · ${esc(recReplay.clubA)} vs ${esc(recReplay.clubB)}</div>`
            : `<div class="stat-card-sub" style="margin-top:6px;">Sin replays aún.</div>`}
        </div>
        <div class="glass-surface stat-card">
          <div class="stat-card-title">Mejor Temp. Asistencia</div>
          ${bestAtt
            ? `<div style="margin-top:6px;font-weight:800;font-size:17px;">${bestAtt.pct}%</div>
               <div class="stat-card-sub">${esc(bestAtt.season)} · ${PitchEngine.formatNumber(bestAtt.avgAtt)} prom.</div>`
            : `<div class="stat-card-sub" style="margin-top:6px;">Sin registro aún.</div>`}
        </div>
      </div>

      <div class="section-label">Temporadas Completadas</div>`;

    if (!state.history.length) {
      html += `<div class="glass-surface history-card" style="color:var(--text-dim);text-align:center;">Completa tu primera temporada para construir los archivos históricos de ${esc(state.settings.federationName)}.</div>`;
    } else {
      state.history.forEach((h) => {
        const attSeason = (state.leagueAttendanceHistory || []).find((a) => a.season === h.season);
        html += `
          <div class="glass-surface history-card">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong>Temporada ${esc(h.season)}</strong>
              ${h.isDouble ? `<span class="badge-tag gold">Doblete</span>` : ""}
            </div>
            <div class="history-row"><span>${esc(state.settings.leagueName)}</span><strong>${esc(h.leagueChamp)}</strong></div>
            <div class="history-row"><span style="color:var(--text-dim);">Subcampeón</span><span>${esc(h.leagueRunner)}</span></div>
            <div class="history-row"><span>${esc(state.settings.cupName)}</span><strong>${esc(h.cupChamp)}</strong></div>
            ${h.supercupChamp ? `<div class="history-row"><span>${esc(state.settings.supercupName)}</span><strong>${esc(h.supercupChamp)}</strong></div>` : ""}
            ${attSeason ? `<div class="history-row" style="color:var(--text-dim);font-size:11.5px;margin-top:8px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.07);"><span>Asistencia media de Liga</span><span>${PitchEngine.formatNumber(attSeason.avgAtt)} (${attSeason.pct}%)</span></div>` : ""}
          </div>`;
      });
    }

    main.innerHTML = html;
  }

  // ---- 7. AJUSTES (Identidad Institucional, Logos, Trofeos y Respaldo) ----
  function renderAjustes(title, subtitle, left, main) {
    setHeaderEmblem(state.settings.federationLogo);
    title.textContent = "Ajustes";
    subtitle.textContent = "Identidad, logos, trofeos y respaldo";

    const s = state.settings;
    const mediaSlots = [
      { key: "federationLogo", title: "Logo Federación", icon: "🏛️" },
      { key: "leagueLogo", title: "Logo Liga", icon: "🏟️" },
      { key: "leagueTrophy", title: "Trofeo Liga", icon: "🏆" },
      { key: "cupLogo", title: "Logo Copa", icon: "🛡️" },
      { key: "cupTrophy", title: "Trofeo Copa", icon: "🏆" },
      { key: "supercupLogo", title: "Logo Supercopa", icon: "✨" },
      { key: "supercupTrophy", title