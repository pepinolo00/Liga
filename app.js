/* ==========================================================================
   PitchSim · app.js (UI, Navigation, Modals, Seasons 1867-68 & PNG Exports)
   ========================================================================== */

(() => {
  "use strict";

  let state = PitchSim.loadState();

  const ui = {
    view: "league", // 'league' | 'cup' | 'supercup' | 'clubs' | 'settings'
    subTab: {
      league: "matches", // 'matches' | 'table' | 'palmares'
      cup: "bracket",    // 'bracket' | 'palmares'
      supercup: "final", // 'final' | 'palmares'
    },
    selectedRound: 1,
    selectedTableRound: null, // null = última jornada jugada
    selectedClubId: null,
    navOpen: false,
    lastNavDir: "right",
  };

  /* ------------------------------------------------------------------------
     Minimalist SVG Icon Set (Zero Emojis)
     ------------------------------------------------------------------------ */

  const ICONS = {
    shield: `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    trophy: `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2z"/></svg>`,
    star: `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    starFill: `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    users: `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    settings: `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    chevronDown: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`,
    chevronLeft: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`,
    chevronRight: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`,
    check: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    plus: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    edit: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
    trash: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`,
    flame: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`,
    stadium: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="7" rx="9" ry="4"/><path d="M3 7v10c0 2.21 4.03 4 9 4s9-1.79 9-4V7"/><path d="M3 12c0 2.21 4.03 4 9 4s9-1.79 9-4"/></svg>`,
    download: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    upload: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
    image: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
    play: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>`,
    x: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    swords: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" y1="19" x2="19" y2="13"/><line x1="16" y1="16" x2="20" y2="20"/><line x1="19" y1="21" x2="21" y2="19"/><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"/><line x1="5" y1="14" x2="9" y2="18"/><line x1="7" y1="17" x2="4" y2="20"/><line x1="3" y1="19" x2="5" y2="21"/></svg>`,
    refresh: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`,
  };

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function hexToRgba(hex, alpha) {
    const clean = (hex || "#0a84ff").replace("#", "").trim();
    const full = clean.length === 3
      ? clean.split("").map((c) => c + c).join("")
      : clean.padEnd(6, "0").slice(0, 6);
    const r = parseInt(full.slice(0, 2), 16) || 10;
    const g = parseInt(full.slice(2, 4), 16) || 132;
    const b = parseInt(full.slice(4, 6), 16) || 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function compressImageFile(file, maxSize = 360) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
      reader.onload = (e) => {
        const img = new Image();
        img.onerror = () => reject(new Error("Formato de imagen inválido."));
        img.onload = () => {
          const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/png"));
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function getCompName(compType) {
    if (compType === "cup") return state.settings.cupName;
    if (compType === "supercup") return state.settings.supercupName;
    return state.settings.leagueName;
  }

  function getCompLogo(compType) {
    if (compType === "cup") return state.media.cupLogo;
    if (compType === "supercup") return state.media.supercupLogo;
    return state.media.leagueLogo;
  }

  function getCompTrophy(compType) {
    if (compType === "cup") return state.media.cupTrophy;
    if (compType === "supercup") return state.media.supercupTrophy;
    return state.media.leagueTrophy;
  }

  function getCompFallbackIcon(compType) {
    if (compType === "cup") return ICONS.trophy;
    if (compType === "supercup") return ICONS.star;
    return ICONS.shield;
  }

  function renderClubBadge(club, size = "md", opts = {}) {
    if (!club) {
      return `<div class="club-badge ${size}"><span class="club-badge-mono">?</span></div>`;
    }
    const c1 = club.color1 || "#0a84ff";
    const c2 = club.color2 || "#1c1c28";
    const bgStyle = `background: linear-gradient(135deg, ${esc(c1)} 0%, ${esc(c2)} 100%);`;
    const tappable = opts.lightbox ? ` tappable" data-lightbox-club="${esc(club.id)}` : "";
    const hasCrest = Boolean(club.crest);
    const monoSize = size === "xs" ? "9px" : size === "sm" ? "11px" : size === "lg" ? "28px" : "14px";

    return `
      <div class="club-badge ${size}${hasCrest ? " has-crest" : ""}${tappable}">
        <div class="crest-tint-layer" style="${bgStyle}"></div>
        ${
          hasCrest
            ? `<img src="${club.crest}" alt="${esc(club.name)}" />`
            : `<span class="club-badge-mono" style="font-size:${monoSize}">${esc((club.abbr || club.name.slice(0, 3)).toUpperCase())}</span>`
        }
      </div>
    `;
  }

  function renderCompBadge(compType, size = "md", tappable = true) {
    const logo = getCompLogo(compType);
    const c1 = compType === "cup" ? "#bf5af2" : compType === "supercup" ? "#ffd60a" : "#0a84ff";
    const c2 = "#151822";
    const bgStyle = `background: linear-gradient(135deg, ${c1} 0%, ${c2} 100%);`;
    const tapAttr = tappable ? ` data-lightbox-comp="${compType}"` : "";
    return `
      <div class="club-badge ${size}${logo ? " has-crest" : ""}${tappable ? " tappable" : ""}"${tapAttr}>
        <div class="crest-tint-layer" style="${bgStyle}"></div>
        ${
          logo
            ? `<img src="${logo}" alt="${esc(getCompName(compType))}" />`
            : `<span class="badge-svg-wrap">${getCompFallbackIcon(compType)}</span>`
        }
      </div>
    `;
  }

  function renderTrophyIcon(compType, cls = "trophy-icon-sm") {
    const img = getCompTrophy(compType);
    if (img) {
      return `<img class="${cls}" src="${img}" alt="Trofeo" />`;
    }
    return `<span class="${cls} trophy-svg-fallback">${ICONS.trophy}</span>`;
  }

  function renderStars(rating) {
    const info = PitchSim.getRatingStars(rating);
    let html = `<div class="stars-row">`;
    for (let i = 1; i <= 5; i++) {
      const fill = Math.max(0, Math.min(1, info.stars - (i - 1))) * 100;
      html += `
        <span class="star-slot">
          <span class="star-bg">${ICONS.starFill}</span>
          <span class="star-fill-wrap" style="width:${fill.toFixed(0)}%">${ICONS.starFill}</span>
        </span>
      `;
    }
    html += `</div><span class="rating-stars-text">${info.label}</span>`;
    return html;
  }

  function syncRoundDefaults() {
    const total = PitchSim.getTotalLeagueRounds(state);
    if (total === 0) {
      ui.selectedRound = 1;
      ui.selectedTableRound = null;
      return;
    }
    if (ui.selectedRound < 1 || ui.selectedRound > total) {
      ui.selectedRound = PitchSim.getCurrentLeagueRound(state);
    }
    const maxPlayed = PitchSim.getMaxPlayedLeagueRound(state);
    if (ui.selectedTableRound === null || ui.selectedTableRound > total) {
      ui.selectedTableRound = maxPlayed > 0 ? maxPlayed : 1;
    }
  }

  /* ------------------------------------------------------------------------
     Top Bar, Liquid Navigation Popover & Header
     ------------------------------------------------------------------------ */

  const NAV_ITEMS = [
    { id: "league", label: () => state.settings.leagueName, logoKey: "leagueLogo", icon: ICONS.shield },
    { id: "cup", label: () => state.settings.cupName, logoKey: "cupLogo", icon: ICONS.trophy },
    { id: "supercup", label: () => state.settings.supercupName, logoKey: "supercupLogo", icon: ICONS.star },
    { divider: true },
    { id: "clubs", label: () => "Clubes", logoKey: null, icon: ICONS.users },
    { id: "settings", label: () => "Ajustes", logoKey: null, icon: ICONS.settings },
  ];

  function renderTopBar() {
    const leftEl = document.getElementById("topBarLeft");
    const pillBtn = document.getElementById("navPillBtn");
    const listEl = document.getElementById("navPopoverList");

    if (ui.selectedClubId) {
      leftEl.innerHTML = `
        <button class="glass-pill sm" type="button" id="backFromProfileBtn">
          ${ICONS.chevronLeft}
          <span>Volver</span>
        </button>
      `;
    } else {
      leftEl.innerHTML = `<span class="season-kicker">${esc(PitchSim.formatSeasonLabel(state.season))}</span>`;
    }

    const activeNav = NAV_ITEMS.find((n) => n.id === ui.view) || NAV_ITEMS[0];
    const activeLogo = activeNav.logoKey ? state.media[activeNav.logoKey] : "";
    const iconHtml = activeLogo
      ? `<img src="${activeLogo}" alt="" />`
      : activeNav.icon;

    pillBtn.setAttribute("aria-expanded", String(ui.navOpen));
    pillBtn.innerHTML = `
      <span class="nav-pill-icon">${iconHtml}</span>
      <span>${esc(activeNav.label())}</span>
      <span class="nav-pill-chevron">${ICONS.chevronDown}</span>
    `;

    listEl.innerHTML = NAV_ITEMS.map((item) => {
      if (item.divider) return `<div class="nav-menu-divider"></div>`;
      const isAct = item.id === ui.view && !ui.selectedClubId;
      const logo = item.logoKey ? state.media[item.logoKey] : "";
      return `
        <button class="nav-menu-item${isAct ? " active" : ""}" type="button" data-nav-view="${item.id}">
          <span class="nav-menu-item-left">
            <span class="nav-menu-icon${logo ? " has-img" : ""}">
              ${logo ? `<img src="${logo}" alt="" />` : item.icon}
            </span>
            <span>${esc(item.label())}</span>
          </span>
          <span class="nav-menu-check">${ICONS.check}</span>
        </button>
      `;
    }).join("");

    positionNavIndicator();
  }

  function positionNavIndicator() {
    const indicator = document.getElementById("navGlassIndicator");
    const activeBtn = document.querySelector("#navPopoverList .nav-menu-item.active");
    if (!indicator) return;
    if (!activeBtn) {
      indicator.style.opacity = "0";
      return;
    }
    indicator.style.opacity = "1";
    indicator.style.height = `${activeBtn.offsetHeight}px`;
    indicator.style.transform = `translateY(${activeBtn.offsetTop}px)`;
  }

  function toggleNav(force) {
    ui.navOpen = typeof force === "boolean" ? force : !ui.navOpen;
    document.getElementById("navPopover").classList.toggle("hidden", !ui.navOpen);
    document.getElementById("navBackdrop").classList.toggle("hidden", !ui.navOpen);
    document.getElementById("navPillBtn").setAttribute("aria-expanded", String(ui.navOpen));
    if (ui.navOpen) requestAnimationFrame(positionNavIndicator);
  }

  function renderAppHeader() {
    const header = document.getElementById("appHeader");
    if (ui.selectedClubId) {
      header.classList.add("hidden");
      return;
    }
    header.classList.remove("hidden");

    const seasonText = PitchSim.formatSeasonLabel(state.season);
    const activeCount = PitchSim.getActiveClubs(state).length;
    let badgeHtml = "";
    let title = "";
    let subtitle = "";

    if (ui.view === "league") {
      badgeHtml = renderCompBadge("league", "md", true);
      title = state.settings.leagueName;
      subtitle = `${seasonText} · ${activeCount} clubes activos`;
    } else if (ui.view === "cup") {
      badgeHtml = renderCompBadge("cup", "md", true);
      title = state.settings.cupName;
      subtitle = `${seasonText} · Eliminación directa`;
    } else if (ui.view === "supercup") {
      badgeHtml = renderCompBadge("supercup", "md", true);
      title = state.settings.supercupName;
      subtitle = `${seasonText} · Campeón de Liga vs Campeón de Copa`;
    } else if (ui.view === "clubs") {
      badgeHtml = `
        <div class="club-badge md">
          <div class="crest-tint-layer" style="background: linear-gradient(135deg, #30d158, #142018);"></div>
          <span class="badge-svg-wrap">${ICONS.users}</span>
        </div>
      `;
      title = "Clubes";
      subtitle = `${activeCount} en liga · ${PitchSim.getBankClubs(state).length} en banco`;
    } else {
      badgeHtml = `
        <div class="club-badge md">
          <div class="crest-tint-layer" style="background: linear-gradient(135deg, #5e5ce6, #181826);"></div>
          <span class="badge-svg-wrap">${ICONS.settings}</span>
        </div>
      `;
      title = "Ajustes";
      subtitle = `Identidad visual, competiciones y respaldo`;
    }

    header.innerHTML = `
      ${badgeHtml}
      <div class="header-titles">
        <h1>${esc(title)}</h1>
        <p>${esc(subtitle)}</p>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Shared Match Card Renderer (League, Cup & Supercup)
     ------------------------------------------------------------------------ */

  function renderMatchCard(match, compType, opts = {}) {
    const home = PitchSim.getClub(state, match.homeId);
    const away = PitchSim.getClub(state, match.awayId);
    if (!home || !away) return "";

    const rivalry = PitchSim.getRivalry(state, home.id, away.id);
    const h2h = PitchSim.computeH2H(state, home.id, away.id);

    const cardBg = `background: linear-gradient(110deg, ${hexToRgba(home.color1, 0.22)} 0%, rgba(20, 20, 25, 0.9) 42%, rgba(20, 20, 25, 0.9) 58%, ${hexToRgba(away.color1, 0.22)} 100%);`;
    const stadiumText = opts.neutralVenue
      ? "Sede Neutral"
      : `${home.stadium || "Estadio Municipal"}${home.city ? ` · ${home.city}` : ""}`;

    const roundLabel = opts.roundLabel || (compType === "league" ? `Jornada ${match.round}` : match.roundName || getCompName(compType));

    let scoreText = "vs";
    let statusHtml = `<button class="match-status sim-cta" type="button" data-sim-match="${esc(match.id)}" data-sim-comp="${compType}">${ICONS.play} Simular</button>`;

    if (match.played) {
      scoreText = `${match.homeGoals} - ${match.awayGoals}`;
      const penNote =
        match.penHome != null && match.penAway != null
          ? `Pen. ${match.penHome}-${match.penAway}`
          : "Final";
      statusHtml = `<span class="match-status">${penNote}</span>`;
    }

    const h2hSummary =
      h2h.total > 0
        ? `H2H: ${home.abbr} ${h2h.winsA} · ${h2h.draws}E · ${away.abbr} ${h2h.winsB}`
        : "Primer enfrentamiento histórico";

    return `
      <article class="match-card${rivalry ? " rivalry-card" : ""}" style="${cardBg}" data-open-h2h="${esc(match.id)}" data-h2h-comp="${compType}">
        ${
          rivalry
            ? `<div class="rivalry-banner">${ICONS.flame}<span>${esc(rivalry.name || "Clásico")}</span></div>`
            : ""
        }
        <div class="match-meta-top">
          <span class="match-stadium-chip">${ICONS.stadium}<span>${esc(stadiumText)}</span></span>
          <span>${esc(roundLabel)}</span>
        </div>

        <div class="match-grid">
          <div class="match-side">
            ${renderClubBadge(home, "md", { lightbox: true })}
            <div class="match-abbr">${esc(home.abbr)}</div>
            <div class="match-name">${esc(home.name)}</div>
          </div>

          <div class="match-center">
            <div class="match-score">${scoreText}</div>
            ${statusHtml}
          </div>

          <div class="match-side">
            ${renderClubBadge(away, "md", { lightbox: true })}
            <div class="match-abbr">${esc(away.abbr)}</div>
            <div class="match-name">${esc(away.name)}</div>
          </div>
        </div>

        <div class="match-h2h-strip">
          <span>${esc(h2hSummary)}</span>
          <div style="display:flex;align-items:center;gap:10px;">
            ${
              match.played
                ? `<button class="glass-pill sm" type="button" data-dl-match="${esc(match.id)}" data-dl-comp="${compType}" title="Descargar imagen 1080×1080">${ICONS.download}<span>PNG</span></button>`
                : ""
            }
            <span class="match-h2h-cta"><span>H2H</span>${ICONS.chevronRight}</span>
          </div>
        </div>
      </article>
    `;
  }

  /* ------------------------------------------------------------------------
     View: Liga (Jornadas, Tabla por Jornada, Palmarés)
     ------------------------------------------------------------------------ */

  function renderLeagueView() {
    const tab = ui.subTab.league;
    const segHtml = `
      <div class="segmented-bar">
        <button class="seg-btn${tab === "matches" ? " active" : ""}" type="button" data-subtab="league:matches">Jornadas</button>
        <button class="seg-btn${tab === "table" ? " active" : ""}" type="button" data-subtab="league:table">Tabla</button>
        <button class="seg-btn${tab === "palmares" ? " active" : ""}" type="button" data-subtab="league:palmares">Palmarés</button>
      </div>
    `;

    if (tab === "palmares") {
      return segHtml + renderPalmaresSection("league");
    }

    if (!state.seasonStarted) {
      return segHtml + renderPreSeasonCard();
    }

    if (tab === "table") {
      return segHtml + renderLeagueTableTab();
    }

    return segHtml + renderLeagueMatchesTab();
  }

  function renderPreSeasonCard() {
    const check = PitchSim.canStartSeason(state);
    const pct = Math.min(100, Math.round((check.count / check.minRequired) * 100));
    const seasonLabel = PitchSim.formatSeasonLabel(state.season);

    if (!check.ok) {
      return `
        <div class="glass-surface onboarding-card">
          <span class="badge-tag blue">${esc(seasonLabel)}</span>
          <div class="onboarding-count">${check.count} / ${check.minRequired}</div>
          <p style="margin:0;font-size:13.5px;color:var(--text-soft);">
            Crea al menos ${check.minRequired} clubes activos para generar el calendario de ${esc(state.settings.leagueName)} y ${esc(state.settings.cupName)}.
          </p>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
            <button class="glass-pill primary" type="button" data-open-club-modal="new">${ICONS.plus}<span>Crear Club</span></button>
            <button class="glass-pill" type="button" data-nav-view="clubs"><span>Ver Clubes</span></button>
          </div>
        </div>
      `;
    }

    return `
      <div class="glass-surface onboarding-card">
        <span class="badge-tag">${esc(seasonLabel)}</span>
        <div class="onboarding-count">${check.count} Clubes Listos</div>
        <p style="margin:0 0 18px;font-size:13.5px;color:var(--text-soft);">
          Puedes ajustar clubes, mover equipos al banco o editar rivalidades antes de iniciar la temporada.
        </p>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
          <button class="glass-pill primary" type="button" id="startSeasonBtn">
            ${ICONS.play}
            <span>Iniciar ${esc(PitchSim.formatSeasonShort(state.season))}</span>
          </button>
          <button class="glass-pill" type="button" data-nav-view="clubs"><span>Gestionar Clubes</span></button>
        </div>
      </div>
    `;
  }

  function renderLeagueMatchesTab() {
    syncRoundDefaults();
    const totalRounds = PitchSim.getTotalLeagueRounds(state);
    const roundMatches = state.leagueMatches.filter((m) => m.round === ui.selectedRound);
    const playedCount = roundMatches.filter((m) => m.played).length;
    const allPlayedInRound = roundMatches.length > 0 && playedCount === roundMatches.length;
    const seasonDone = PitchSim.isSeasonComplete(state);

    let pillsHtml = `<div class="pill-nav-row">`;
    for (let r = 1; r <= totalRounds; r++) {
      const rms = state.leagueMatches.filter((m) => m.round === r);
      const isDone = rms.length > 0 && rms.every((m) => m.played);
      const isAct = r === ui.selectedRound;
      pillsHtml += `<button class="pill-nav-btn${isDone ? " done" : ""}${isAct ? " active" : ""}" type="button" data-select-round="${r}">J${r}</button>`;
    }
    pillsHtml += `</div>`;

    let primaryActionHtml = "";
    if (seasonDone) {
      primaryActionHtml = `
        <button class="glass-pill sm primary" type="button" id="finishSeasonBtn">
          ${ICONS.trophy}
          <span>Cerrar ${esc(PitchSim.formatSeasonShort(state.season))}</span>
        </button>
      `;
    } else if (!allPlayedInRound) {
      primaryActionHtml = `
        <button class="glass-pill sm primary" type="button" data-sim-round="${ui.selectedRound}">
          ${ICONS.play}
          <span>Simular J${ui.selectedRound}</span>
        </button>
      `;
    } else if (ui.selectedRound < totalRounds) {
      primaryActionHtml = `
        <button class="glass-pill sm" type="button" data-select-round="${ui.selectedRound + 1}">
          <span>Siguiente J${ui.selectedRound + 1}</span>
          ${ICONS.chevronRight}
        </button>
      `;
    }

    const actionBar = `
      <div class="glass-surface action-bar">
        <div class="action-meta">
          <strong>Jornada ${ui.selectedRound} de ${totalRounds}</strong>
          <span>${esc(PitchSim.formatSeasonLabel(state.season))} · ${playedCount}/${roundMatches.length} jugados</span>
        </div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end;">
          <button class="glass-pill sm" type="button" data-dl-matchday="${ui.selectedRound}" title="Descargar todos los partidos de la Jornada ${ui.selectedRound}">
            ${ICONS.download}
            <span>Jornada</span>
          </button>
          ${primaryActionHtml}
        </div>
      </div>
    `;

    const cardsHtml = `
      <div class="match-list">
        ${roundMatches.map((m) => renderMatchCard(m, "league")).join("")}
      </div>
    `;

    return actionBar + pillsHtml + cardsHtml;
  }

  function renderLeagueTableTab() {
    syncRoundDefaults();
    const totalRounds = PitchSim.getTotalLeagueRounds(state);
    const maxPlayed = PitchSim.getMaxPlayedLeagueRound(state);
    const selectedR = ui.selectedTableRound || (maxPlayed > 0 ? maxPlayed : 1);

    const rows = PitchSim.computeStandings(state, selectedR);
    const relegCount = Math.max(0, Math.min(Number(state.settings.promotionRelegation) || 0, Math.floor(rows.length / 2)));

    let roundPills = `<div class="pill-nav-row">`;
    for (let r = 1; r <= totalRounds; r++) {
      const rms = state.leagueMatches.filter((m) => m.round === r);
      const isDone = rms.length > 0 && rms.every((m) => m.played);
      const isAct = r === selectedR;
      roundPills += `<button class="pill-nav-btn${isDone ? " done" : ""}${isAct ? " active" : ""}" type="button" data-select-table-round="${r}">J${r}</button>`;
    }
    roundPills += `</div>`;

    const actionBar = `
      <div class="glass-surface action-bar">
        <div class="action-meta">
          <strong>Tabla · Hasta Jornada ${selectedR}</strong>
          <span>${esc(PitchSim.formatSeasonLabel(state.season))}</span>
        </div>
        <button class="glass-pill sm primary" type="button" data-dl-table="${selectedR}">
          ${ICONS.download}
          <span>Descargar Tabla</span>
        </button>
      </div>
    `;

    const tbody = rows
      .map((row, idx) => {
        const pos = idx + 1;
        const zoneCls =
          pos === 1
            ? "zone-top"
            : relegCount > 0 && pos > rows.length - relegCount
              ? "zone-bottom"
              : "";
        const gdStr = row.gd > 0 ? `+${row.gd}` : String(row.gd);
        const form = row.form.slice(-5);
        const dots = [];
        for (let i = 0; i < 5; i++) {
          const val = form[i];
          dots.push(`<span class="form-dot ${val || "empty"}"></span>`);
        }

        return `
          <tr class="${zoneCls}" data-open-club="${esc(row.club.id)}">
            <td>${pos}</td>
            <td class="col-club">
              <div class="table-club-cell">
                ${renderClubBadge(row.club, "xs")}
                <span>${esc(row.club.name)}</span>
              </div>
            </td>
            <td>${row.played}</td>
            <td>${row.w}</td>
            <td>${row.d}</td>
            <td>${row.l}</td>
            <td>${gdStr}</td>
            <td class="pts-cell">${row.pts}</td>
            <td><div class="form-dots">${dots.join("")}</div></td>
          </tr>
        `;
      })
      .join("");

    return `
      ${actionBar}
      ${roundPills}
      <div class="glass-surface table-card">
        <table class="standings-table">
          <thead>
            <tr>
              <th>#</th>
              <th class="col-club">Club</th>
              <th>PJ</th>
              <th>G</th>
              <th>E</th>
              <th>P</th>
              <th>DG</th>
              <th>PTS</th>
              <th>Forma</th>
            </tr>
          </thead>
          <tbody>${tbody}</tbody>
        </table>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     View: Copa
     ------------------------------------------------------------------------ */

  function renderCupView() {
    const tab = ui.subTab.cup;
    const segHtml = `
      <div class="segmented-bar">
        <button class="seg-btn${tab === "bracket" ? " active" : ""}" type="button" data-subtab="cup:bracket">Eliminatorias</button>
        <button class="seg-btn${tab === "palmares" ? " active" : ""}" type="button" data-subtab="cup:palmares">Palmarés</button>
      </div>
    `;

    if (tab === "palmares") {
      return segHtml + renderPalmaresSection("cup");
    }

    if (!state.seasonStarted || !state.cup || !state.cup.active || state.cup.rounds.length === 0) {
      return (
        segHtml +
        `
        <div class="glass-surface onboarding-card">
          <span class="badge-tag purple">${esc(PitchSim.formatSeasonLabel(state.season))}</span>
          <p style="margin:14px 0 0;font-size:13.5px;color:var(--text-soft);">
            Inicia la temporada en la pestaña de Liga para sortear los cruces de ${esc(state.settings.cupName)}.
          </p>
        </div>
      `
      );
    }

    const rounds = state.cup.rounds;
    const currentIdx = rounds.findIndex((r) => r.matches.some((m) => !m.played));
    const champ = state.cup.championId ? PitchSim.getClub(state, state.cup.championId) : null;
    const seasonDone = PitchSim.isSeasonComplete(state);

    let actionRight = "";
    if (seasonDone) {
      actionRight = `<button class="glass-pill sm primary" type="button" id="finishSeasonBtn">${ICONS.trophy}<span>Cerrar ${esc(PitchSim.formatSeasonShort(state.season))}</span></button>`;
    } else if (currentIdx !== -1) {
      actionRight = `<button class="glass-pill sm primary" type="button" data-sim-cup-round="${currentIdx}">${ICONS.play}<span>Simular ${esc(rounds[currentIdx].name)}</span></button>`;
    }

    const topCard = `
      <div class="glass-surface action-bar">
        <div class="action-meta">
          <strong>${champ ? `Campeón: ${esc(champ.name)}` : esc(rounds[currentIdx === -1 ? rounds.length - 1 : currentIdx].name)}</strong>
          <span>${esc(PitchSim.formatSeasonLabel(state.season))}</span>
        </div>
        ${actionRight}
      </div>
    `;

    const roundsHtml = rounds
      .slice()
      .reverse()
      .map((round) => {
        const isFinal = round.name === "Final";
        return `
          <div class="section-label">${esc(round.name)}</div>
          <div class="match-list">
            ${round.matches
              .map((m) => renderMatchCard(m, "cup", { neutralVenue: isFinal, roundLabel: round.name }))
              .join("")}
          </div>
        `;
      })
      .join("");

    return segHtml + topCard + roundsHtml;
  }

  /* ------------------------------------------------------------------------
     View: Supercopa
     ------------------------------------------------------------------------ */

  function renderSupercupView() {
    const tab = ui.subTab.supercup;
    const segHtml = `
      <div class="segmented-bar">
        <button class="seg-btn${tab === "final" ? " active" : ""}" type="button" data-subtab="supercup:final">Final</button>
        <button class="seg-btn${tab === "palmares" ? " active" : ""}" type="button" data-subtab="supercup:palmares">Palmarés</button>
      </div>
    `;

    if (tab === "palmares") {
      return segHtml + renderPalmaresSection("supercup");
    }

    if (!state.supercup || !state.supercup.active || !state.supercup.match) {
      const nextSeason = state.season === 1 ? PitchSim.formatSeasonLabel(2) : PitchSim.formatSeasonLabel(state.season);
      return (
        segHtml +
        `
        <div class="glass-surface onboarding-card">
          <span class="badge-tag gold">${esc(PitchSim.formatSeasonLabel(state.season))}</span>
          <p style="margin:14px 0 0;font-size:13.5px;color:var(--text-soft);">
            ${
              state.season === 1
                ? `La primera edición de ${esc(state.settings.supercupName)} se disputará al comenzar la ${esc(nextSeason)} entre los campeones de Liga y Copa de ${esc(PitchSim.formatSeasonYear(1))}.`
                : `Inicia la temporada para disputar la final de ${esc(state.settings.supercupName)}.`
            }
          </p>
        </div>
      `
      );
    }

    const match = state.supercup.match;
    const champ = state.supercup.championId ? PitchSim.getClub(state, state.supercup.championId) : null;
    const seasonDone = PitchSim.isSeasonComplete(state);

    let actionRight = "";
    if (!match.played) {
      actionRight = `<button class="glass-pill sm primary" type="button" data-sim-match="${esc(match.id)}" data-sim-comp="supercup">${ICONS.play}<span>Simular Final</span></button>`;
    } else if (seasonDone) {
      actionRight = `<button class="glass-pill sm primary" type="button" id="finishSeasonBtn">${ICONS.trophy}<span>Cerrar ${esc(PitchSim.formatSeasonShort(state.season))}</span></button>`;
    }

    const actionBar = `
      <div class="glass-surface action-bar">
        <div class="action-meta">
          <strong>${champ ? `Campeón: ${esc(champ.name)}` : `Final · ${esc(state.settings.supercupName)}`}</strong>
          <span>${esc(PitchSim.formatSeasonLabel(state.season))}</span>
        </div>
        ${actionRight}
      </div>
    `;

    return (
      segHtml +
      actionBar +
      `<div class="match-list">${renderMatchCard(match, "supercup", { neutralVenue: true, roundLabel: "Final · Partido Único" })}</div>`
    );
  }

  /* ------------------------------------------------------------------------
     Shared Palmarés & Editions Renderer
     ------------------------------------------------------------------------ */

  function renderPalmaresSection(compType) {
    const ranking = PitchSim.computePalmares(state, compType);
    const editions = (state.editions[compType] || []).slice().reverse();

    if (ranking.length === 0 && editions.length === 0) {
      return `
        <div class="glass-surface onboarding-card">
          <p style="margin:0;font-size:13.5px;color:var(--text-dim);">
            Aún no hay campeones registrados en ${esc(getCompName(compType))}.
          </p>
        </div>
      `;
    }

    const rankHtml = ranking
      .map((entry, idx) => {
        const club = entry.club;
        const winYears = entry.titleSeasons.map((s) => PitchSim.formatSeasonYear(s)).join(", ");
        const subYears = entry.runnerUpSeasons.map((s) => PitchSim.formatSeasonYear(s)).join(", ");
        return `
          <div class="palmares-row${entry.titles === 0 ? " runner-only" : ""}" data-open-club="${esc(club.id)}">
            <div class="palmares-left">
              <div class="palmares-rank">${entry.titles > 0 ? idx + 1 : "–"}</div>
              ${renderClubBadge(club, "sm")}
              <div class="palmares-info">
                <div class="palmares-club-name">${esc(club.name)}</div>
                ${winYears ? `<div class="palmares-years">${esc(winYears)}</div>` : ""}
                ${subYears ? `<div class="palmares-runner-years">Sub: ${esc(subYears)}</div>` : ""}
              </div>
            </div>
            <div class="palmares-counts">
              <div class="palmares-titles-box">
                ${renderTrophyIcon(compType, "palmares-trophy-mini")}
                <span class="palmares-titles-num">${entry.titles}</span>
              </div>
              <div class="palmares-sub-box">
                <div class="palmares-sub-num">${entry.runnersUp}</div>
                <div class="palmares-sub-lbl">Sub</div>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    const editionsHtml = editions
      .map((ed) => {
        const champ = PitchSim.getClub(state, ed.championId);
        const runner = PitchSim.getClub(state, ed.runnerUpId);
        const meta = ed.scoreText ? ed.scoreText : ed.championPts != null ? `${ed.championPts} pts` : "";
        return `
          <div class="edition-row">
            <span class="badge-tag gold">${esc(PitchSim.formatSeasonShort(ed.season))}</span>
            ${renderClubBadge(champ, "xs")}
            <div style="flex:1;min-width:0;">
              <div style="font-size:13.5px;font-weight:750;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(champ ? champ.name : "—")}</div>
              <div style="font-size:11.5px;color:var(--text-dim);">Subcampeón: ${esc(runner ? runner.name : "—")}</div>
            </div>
            ${meta ? `<span style="font-size:12px;font-weight:700;color:var(--text-soft);">${esc(meta)}</span>` : ""}
          </div>
        `;
      })
      .join("");

    return `
      <div class="section-label">Títulos por Club</div>
      <div class="glass-surface" style="overflow:hidden;">${rankHtml}</div>
      ${
        editions.length > 0
          ? `<div class="section-label">Historial de Ediciones</div><div class="glass-surface" style="overflow:hidden;">${editionsHtml}</div>`
          : ""
      }
    `;
  }

  /* ------------------------------------------------------------------------
     View: Clubs Directory & Club Profile
     ------------------------------------------------------------------------ */

  function renderClubsView() {
    if (ui.selectedClubId) {
      return renderClubProfile(ui.selectedClubId);
    }

    const active = PitchSim.getActiveClubs(state).sort((a, b) => b.rating - a.rating);
    const bank = PitchSim.getBankClubs(state).sort((a, b) => b.rating - a.rating);

    const actionBar = `
      <div class="glass-surface action-bar">
        <div class="action-meta">
          <strong>${state.clubs.length} Clubes Registrados</strong>
          <span>${active.length} activos · ${bank.length} en banco</span>
        </div>
        <button class="glass-pill sm primary" type="button" data-open-club-modal="new">
          ${ICONS.plus}
          <span>Nuevo Club</span>
        </button>
      </div>
    `;

    const renderList = (list, isBank) =>
      list
        .map((c) => {
          const totalTitles = (c.titles.league || 0) + (c.titles.cup || 0) + (c.titles.supercup || 0);
          return `
            <div class="glass-surface club-row" data-open-club="${esc(c.id)}">
              <div class="club-row-left">
                ${renderClubBadge(c, "sm")}
                <div class="club-row-info">
                  <strong>
                    <span>${esc(c.name)}</span>
                    ${isBank ? `<span class="badge-tag bank">Banco</span>` : ""}
                  </strong>
                  <span>${esc(c.abbr)} · ${esc(c.city || "Sin ciudad")} · ${esc(c.stadium || "Estadio")}</span>
                </div>
              </div>
              <div class="club-row-right">
                <div class="club-row-rating">${c.rating}</div>
                <div style="font-size:11px;color:var(--text-dim);margin-top:2px;">${totalTitles > 0 ? `${totalTitles} tít.` : `Est. ${c.founded || 1867}`}</div>
              </div>
            </div>
          `;
        })
        .join("");

    if (state.clubs.length === 0) {
      return (
        actionBar +
        `
        <div class="glass-surface onboarding-card">
          <p style="margin:0 0 16px;font-size:13.5px;color:var(--text-soft);">
            Aún no hay clubes creados. Agrega tus primeros equipos con su ciudad, estadio, escudo y colores.
          </p>
          <button class="glass-pill primary" type="button" data-open-club-modal="new">
            ${ICONS.plus}
            <span>Crear Primer Club</span>
          </button>
        </div>
      `
      );
    }

    return `
      ${actionBar}
      ${active.length > 0 ? `<div class="section-label">En Liga Activa (${active.length})</div>${renderList(active, false)}` : ""}
      ${bank.length > 0 ? `<div class="section-label">Banco de Clubes (${bank.length})</div>${renderList(bank, true)}` : ""}
    `;
  }

  function renderClubProfile(clubId) {
    const club = PitchSim.getClub(state, clubId);
    if (!club) {
      ui.selectedClubId = null;
      return renderClubsView();
    }

    const stats = PitchSim.getClubAllTimeStats(state, club.id);
    const rivalries = PitchSim.getClubRivalries(state, club.id);
    const canToggleBank = !state.seasonStarted;
    const streakCount = Math.max(0, Math.min(5, club.streak || 0));

    let streakDots = "";
    for (let i = 0; i < 5; i++) {
      streakDots += `<span class="streak-dot${i < streakCount ? " filled" : ""}"></span>`;
    }

    const heroStyle = `--hero-c1:${hexToRgba(club.color1, 0.34)};--hero-c2:${hexToRgba(club.color2, 0.22)};`;

    const rivalriesHtml =
      rivalries.length > 0
        ? rivalries
            .map((rv) => {
              const oppId = rv.clubA === club.id ? rv.clubB : rv.clubA;
              const opp = PitchSim.getClub(state, oppId);
              if (!opp) return "";
              const h2h = PitchSim.computeH2H(state, club.id, opp.id);
              return `
                <div class="glass-surface rivalry-item">
                  <div class="rivalry-item-left" style="cursor:pointer;" data-open-club="${esc(opp.id)}">
                    ${renderClubBadge(opp, "sm")}
                    <div>
                      <div style="font-size:13.5px;font-weight:750;">${esc(rv.name || "Clásico")}</div>
                      <div style="font-size:11.5px;color:var(--text-dim);">vs ${esc(opp.name)} · H2H ${h2h.winsA}-${h2h.draws}-${h2h.winsB}</div>
                    </div>
                  </div>
                  <button class="glass-pill sm danger" type="button" data-del-rivalry="${esc(rv.id)}" title="Quitar rivalidad">${ICONS.trash}</button>
                </div>
              `;
            })
            .join("")
        : `<div class="glass-surface record-row"><div class="record-sub" style="margin:0;">Sin rivalidades configuradas.</div></div>`;

    const identityHtml =
      club.identityHistory && club.identityHistory.length > 0
        ? club.identityHistory
            .slice()
            .reverse()
            .map((entry) => {
              const oldClub = {
                name: entry.oldName,
                abbr: entry.oldAbbr,
                color1: entry.oldColor1,
                color2: entry.oldColor2,
                crest: entry.oldCrest,
              };
              const newClub = {
                name: entry.newName,
                abbr: entry.newAbbr,
                color1: entry.newColor1,
                color2: entry.newColor2,
                crest: entry.newCrest,
              };
              return `
                <div class="glass-surface identity-entry">
                  <div class="record-label">${esc(PitchSim.formatSeasonLabel(entry.season || state.season))}</div>
                  <div class="identity-compare">
                    <div class="identity-side">
                      ${renderClubBadge(oldClub, "xs")}
                      <span>${esc(entry.oldName)}</span>
                    </div>
                    <div class="identity-arrow">→</div>
                    <div class="identity-side">
                      ${renderClubBadge(newClub, "xs")}
                      <span>${esc(entry.newName)}</span>
                    </div>
                  </div>
                </div>
              `;
            })
            .join("")
        : "";

    const historyHtml =
      club.seasonHistory && club.seasonHistory.length > 0
        ? club.seasonHistory
            .slice()
            .reverse()
            .map(
              (sh) => `
              <div class="glass-surface history-card">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong style="font-size:13.5px;">${esc(PitchSim.formatSeasonLabel(sh.season))}</strong>
                  <span class="badge-tag${sh.pos === 1 ? " gold" : " blue"}">#${sh.pos} · ${sh.pts} pts</span>
                </div>
                <div class="history-row">
                  <span>PJ ${sh.played} (${sh.w}G-${sh.d}E-${sh.l}P) · GF ${sh.gf} / GC ${sh.ga}</span>
                  <span>Val: ${sh.endRating}</span>
                </div>
                ${sh.cupRound ? `<div class="history-row"><span>${esc(state.settings.cupName)}: ${esc(sh.cupRound)}</span></div>` : ""}
              </div>
            `
            )
            .join("")
        : `<div class="glass-surface record-row"><div class="record-sub" style="margin:0;">Aún no ha completado temporadas.</div></div>`;

    return `
      <section class="profile-hero" style="${heroStyle}">
        ${renderClubBadge(club, "lg", { lightbox: true })}
        <h2>${esc(club.name)}</h2>
        <div class="profile-meta-pill">
          <span>${esc(club.abbr)}</span>
          <span>·</span>
          <span>${esc(club.city || "Ciudad sin definir")}</span>
          <span>·</span>
          <span>${club.active ? "Liga Activa" : "Banco de Clubes"}</span>
        </div>
        <div class="foundation-line">Fundado en ${esc(club.founded || 1867)} · ${esc(club.stadium || "Estadio Municipal")}</div>
        <div class="profile-actions">
          <button class="glass-pill sm" type="button" data-open-club-modal="${esc(club.id)}">${ICONS.edit}<span>Editar</span></button>
          <button class="glass-pill sm" type="button" data-open-rivalry-modal="${esc(club.id)}">${ICONS.swords}<span>Rivalidad</span></button>
          ${
            canToggleBank
              ? `<button class="glass-pill sm" type="button" data-toggle-bank="${esc(club.id)}"><span>${club.active ? "Enviar al Banco" : "Activar en Liga"}</span></button>`
              : ""
          }
          ${
            canToggleBank
              ? `<button class="glass-pill sm danger" type="button" data-delete-club="${esc(club.id)}">${ICONS.trash}</button>`
              : ""
          }
        </div>
      </section>

      <div class="glass-surface rating-card">
        <div>
          <div class="record-label">Valoración Actual</div>
          <div style="margin-top:3px;">
            <span class="rating-big">${club.rating}</span>
            <span class="rating-denom">/ 100</span>
          </div>
        </div>
        <div class="rating-stars-col">${renderStars(club.rating)}</div>
      </div>

      <div class="stats-grid-3">
        <div class="glass-surface stat-card">
          <div class="stat-card-title">${renderTrophyIcon("league")}<span>Liga</span></div>
          <div class="stat-card-value">${club.titles.league || 0}</div>
          <div class="stat-card-sub">Sub: ${club.runnersUp.league || 0}</div>
        </div>
        <div class="glass-surface stat-card">
          <div class="stat-card-title">${renderTrophyIcon("cup")}<span>Copa</span></div>
          <div class="stat-card-value">${club.titles.cup || 0}</div>
          <div class="stat-card-sub">Sub: ${club.runnersUp.cup || 0}</div>
        </div>
        <div class="glass-surface stat-card">
          <div class="stat-card-title">${renderTrophyIcon("supercup")}<span>Supercopa</span></div>
          <div class="stat-card-value">${club.titles.supercup || 0}</div>
          <div class="stat-card-sub">Sub: ${club.runnersUp.supercup || 0}</div>
        </div>
      </div>

      <div class="stats-grid">
        <div class="glass-surface stat-card">
          <div class="stat-card-title"><span>Balance Histórico</span></div>
          <div class="stat-card-value">${stats.w}-${stats.d}-${stats.l}</div>
          <div class="stat-card-sub">${stats.played} PJ · ${stats.winRate}% vic.</div>
        </div>
        <div class="glass-surface stat-card">
          <div class="stat-card-title"><span>Goles Totales</span></div>
          <div class="stat-card-value">${stats.gf}:${stats.ga}</div>
          <div class="stat-card-sub">Dif: ${stats.gd >= 0 ? `+${stats.gd}` : stats.gd}</div>
        </div>
      </div>

      <div class="glass-surface stat-wide">
        <div>
          <div class="record-label">Racha de Victorias</div>
          <div class="record-main">${club.streak || 0} seguidas</div>
          <div class="record-sub">Invicto actual: ${club.unbeatenStreak || 0} partidos</div>
        </div>
        <div class="streak-dots">${streakDots}</div>
      </div>

      <div class="section-label">Récords del Club</div>
      <div class="glass-surface record-row">
        <div class="record-label">Mayor Victoria</div>
        ${
          club.bestWin
            ? `<div class="record-main">${esc(club.bestWin.score)} vs ${esc(club.bestWin.opponentName)}</div>
               <div class="record-sub">${esc(getCompName(club.bestWin.comp))} · ${esc(PitchSim.formatSeasonShort(club.bestWin.season))}</div>`
            : `<div class="record-sub">Aún sin victorias registradas.</div>`
        }
      </div>
      <div class="glass-surface record-row">
        <div class="record-label">Peor Derrota</div>
        ${
          club.worstLoss
            ? `<div class="record-main">${esc(club.worstLoss.score)} vs ${esc(club.worstLoss.opponentName)}</div>
               <div class="record-sub">${esc(getCompName(club.worstLoss.comp))} · ${esc(PitchSim.formatSeasonShort(club.worstLoss.season))}</div>`
            : `<div class="record-sub">Aún sin derrotas registradas.</div>`
        }
      </div>

      <div class="section-label">Rivalidades</div>
      ${rivalriesHtml}

      ${
        identityHtml
          ? `<div class="section-label">Evolución de Identidad</div>${identityHtml}`
          : ""
      }

      <div class="section-label">Historial por Temporada</div>
      ${historyHtml}
    `;
  }

  /* ------------------------------------------------------------------------
     View: Settings (Competition Names, Media/Trophies, Backup)
     ------------------------------------------------------------------------ */

  const MEDIA_SLOTS = [
    { key: "leagueLogo", title: "Logo de Liga", fallback: ICONS.shield },
    { key: "leagueTrophy", title: "Trofeo de Liga", fallback: ICONS.trophy },
    { key: "cupLogo", title: "Logo de Copa", fallback: ICONS.trophy },
    { key: "cupTrophy", title: "Trofeo de Copa", fallback: ICONS.trophy },
    { key: "supercupLogo", title: "Logo Supercopa", fallback: ICONS.star },
    { key: "supercupTrophy", title: "Trofeo Supercopa", fallback: ICONS.trophy },
  ];

  function renderSettingsView() {
    const mediaHtml = MEDIA_SLOTS.map((slot) => {
      const src = state.media[slot.key];
      return `
        <div class="glass-surface media-slot-card">
          <div class="media-preview-box">
            ${src ? `<img src="${src}" alt="${esc(slot.title)}" />` : `<span class="media-svg-fallback">${slot.fallback}</span>`}
          </div>
          <div class="media-slot-title">${esc(slot.title)}</div>
          <div class="media-slot-actions">
            <label class="glass-pill sm" style="cursor:pointer;">
              ${ICONS.image}
              <span>${src ? "Cambiar" : "Subir"}</span>
              <input type="file" accept="image/*" class="hidden" data-media-upload="${slot.key}" />
            </label>
            ${src ? `<button class="glass-pill sm danger" type="button" data-media-clear="${slot.key}" title="Quitar">${ICONS.x}</button>` : ""}
          </div>
        </div>
      `;
    }).join("");

    return `
      <div class="section-label">Competiciones</div>
      <form class="glass-surface" style="padding:16px;" id="settingsForm">
        <div class="form-group">
          <label>Nombre de la Liga</label>
          <input class="form-input" type="text" name="leagueName" value="${esc(state.settings.leagueName)}" required />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Nombre de la Copa</label>
            <input class="form-input" type="text" name="cupName" value="${esc(state.settings.cupName)}" required />
          </div>
          <div class="form-group">
            <label>Nombre de la Supercopa</label>
            <input class="form-input" type="text" name="supercupName" value="${esc(state.settings.supercupName)}" required />
          </div>
        </div>
        <div class="form-group">
          <label>Equipos marcados en zona roja (descenso en tabla)</label>
          <input class="form-input" type="number" min="0" max="6" name="promotionRelegation" value="${esc(state.settings.promotionRelegation)}" />
        </div>
        <button class="glass-pill primary" type="submit">Guardar Configuración</button>
      </form>

      <div class="section-label">Logos y Trofeos Personalizados</div>
      <div class="media-grid">${mediaHtml}</div>

      <div class="section-label">Respaldo y Datos</div>
      <div class="glass-surface" style="padding:16px;display:flex;flex-wrap:wrap;gap:8px;">
        <button class="glass-pill sm" type="button" id="exportDataBtn">${ICONS.download}<span>Exportar JSON</span></button>
        <label class="glass-pill sm" style="cursor:pointer;">
          ${ICONS.upload}
          <span>Importar JSON</span>
          <input type="file" accept="application/json" class="hidden" id="importDataInput" />
        </label>
        <button class="glass-pill sm danger" type="button" id="resetDataBtn">${ICONS.trash}<span>Reiniciar Todo</span></button>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Modals: Create/Edit Club, H2H, Rivalry, Lightbox
     ------------------------------------------------------------------------ */

  function openClubModal(clubId = null) {
    const club = clubId ? PitchSim.getClub(state, clubId) : null;
    const isEdit = Boolean(club);
    let tempCrest = isEdit ? club.crest || "" : "";

    const modalRoot = document.getElementById("modalRoot");
    modalRoot.innerHTML = `
      <div class="modal-overlay" data-close-modal="true">
        <div class="modal-sheet">
          <div class="modal-header">
            <h3>${isEdit ? "Editar Club" : "Nuevo Club"}</h3>
            <button class="glass-pill sm" type="button" data-close-modal="true">${ICONS.x}</button>
          </div>
          <form id="clubForm" data-edit-id="${isEdit ? esc(club.id) : ""}">
            <div style="display:flex;align-items:center;gap:14px;margin-bottom:14px;">
              <div id="clubCrestPreviewWrap">
                ${renderClubBadge(
                  {
                    name: isEdit ? club.name : "CLB",
                    abbr: isEdit ? club.abbr : "CLB",
                    color1: isEdit ? club.color1 : "#0a84ff",
                    color2: isEdit ? club.color2 : "#1c1c28",
                    crest: tempCrest,
                  },
                  "md"
                )}
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <label class="glass-pill sm" style="cursor:pointer;">
                  ${ICONS.image}
                  <span>${tempCrest ? "Cambiar Escudo" : "Subir Escudo"}</span>
                  <input type="file" accept="image/*" class="hidden" id="clubCrestInput" />
                </label>
                ${tempCrest ? `<button class="glass-pill sm danger" type="button" id="clearClubCrestBtn">Quitar</button>` : ""}
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Nombre del Club</label>
                <input class="form-input" type="text" name="name" required value="${esc(isEdit ? club.name : "")}" placeholder="Ej. Real Norte FC" />
              </div>
              <div class="form-group">
                <label>Abreviatura (3 letras)</label>
                <input class="form-input" type="text" name="abbr" maxlength="4" required value="${esc(isEdit ? club.abbr : "")}" placeholder="RNF" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Ciudad</label>
                <input class="form-input" type="text" name="city" value="${esc(isEdit ? club.city : "")}" placeholder="Ej. Monterrey" />
              </div>
              <div class="form-group">
                <label>Estadio</label>
                <input class="form-input" type="text" name="stadium" value="${esc(isEdit ? club.stadium : "")}" placeholder="Ej. Estadio Central" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Año de Fundación</label>
                <input class="form-input" type="number" name="founded" min="1800" max="2100" value="${esc(isEdit ? club.founded || 1867 : 1867)}" />
              </div>
              <div class="form-group">
                <label>Valoración (1-99)</label>
                <input class="form-input" type="number" name="rating" min="1" max="99" value="${esc(isEdit ? club.rating : 50)}" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Color Principal</label>
                <div class="color-picker-wrap">
                  <input type="color" name="color1" value="${esc(isEdit ? club.color1 : "#0a84ff")}" />
                  <span style="font-size:12px;color:var(--text-soft);">Primario</span>
                </div>
              </div>
              <div class="form-group">
                <label>Color Secundario</label>
                <div class="color-picker-wrap">
                  <input type="color" name="color2" value="${esc(isEdit ? club.color2 : "#1c1c28")}" />
                  <span style="font-size:12px;color:var(--text-soft);">Secundario</span>
                </div>
              </div>
            </div>

            ${
              isEdit
                ? `<div class="form-hint">Los cambios de nombre, escudo o colores se guardarán en la evolución de identidad (${esc(PitchSim.formatSeasonShort(state.season))}).</div>`
                : `<div class="form-hint">Todos los clubes nuevos comienzan con valoración base 50 (ajustable arriba si lo deseas).</div>`
            }

            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px;">
              <button class="glass-pill" type="button" data-close-modal="true">Cancelar</button>
              <button class="glass-pill primary" type="submit">${isEdit ? "Guardar Cambios" : "Crear Club"}</button>
            </div>
          </form>
        </div>
      </div>
    `;

    const form = document.getElementById("clubForm");
    const crestInput = document.getElementById("clubCrestInput");
    const clearBtn = document.getElementById("clearClubCrestBtn");

    const updatePreview = () => {
      const fd = new FormData(form);
      document.getElementById("clubCrestPreviewWrap").innerHTML = renderClubBadge(
        {
          name: fd.get("name") || "CLB",
          abbr: fd.get("abbr") || "CLB",
          color1: fd.get("color1") || "#0a84ff",
          color2: fd.get("color2") || "#1c1c28",
          crest: tempCrest,
        },
        "md"
      );
    };

    form.addEventListener("input", updatePreview);

    if (crestInput) {
      crestInput.addEventListener("change", async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
          tempCrest = await compressImageFile(file, 360);
          updatePreview();
        } catch (err) {
          alert(err.message);
        }
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        tempCrest = "";
        updatePreview();
        clearBtn.remove();
      });
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const payload = {
        name: String(fd.get("name") || "").trim(),
        abbr: String(fd.get("abbr") || "").trim().toUpperCase(),
        city: String(fd.get("city") || "").trim(),
        stadium: String(fd.get("stadium") || "").trim(),
        founded: parseInt(fd.get("founded"), 10) || 1867,
        rating: Math.max(1, Math.min(99, parseInt(fd.get("rating"), 10) || 50)),
        color1: String(fd.get("color1") || "#0a84ff"),
        color2: String(fd.get("color2") || "#1c1c28"),
        crest: tempCrest,
      };
      if (!payload.name) return;
      if (!payload.abbr) payload.abbr = payload.name.slice(0, 3).toUpperCase();

      if (isEdit) {
        PitchSim.updateClub(state, club.id, payload);
      } else {
        PitchSim.createClub(state, payload);
      }
      PitchSim.saveState(state);
      closeModal();
      render();
    });
  }

  function openH2HModal(matchId, compType) {
    const match = findMatch(matchId, compType);
    if (!match) return;
    const home = PitchSim.getClub(state, match.homeId);
    const away = PitchSim.getClub(state, match.awayId);
    if (!home || !away) return;

    const h2h = PitchSim.computeH2H(state, home.id, away.id);
    const rivalry = PitchSim.getRivalry(state, home.id, away.id);

    const pA = h2h.total > 0 ? (h2h.winsA / h2h.total) * 100 : 33.3;
    const pD = h2h.total > 0 ? (h2h.draws / h2h.total) * 100 : 33.4;
    const pB = h2h.total > 0 ? (h2h.winsB / h2h.total) * 100 : 33.3;

    const heroBg = `background: linear-gradient(120deg, ${hexToRgba(home.color1, 0.28)}, rgba(20,20,26,0.92) 50%, ${hexToRgba(away.color1, 0.28)});`;
    const scoreLine = match.played ? `${match.homeGoals} - ${match.awayGoals}` : "vs";
    const penLine =
      match.played && match.penHome != null
        ? `<div style="font-size:11.5px;color:var(--gold);margin-top:4px;">Penales ${match.penHome} - ${match.penAway}</div>`
        : "";

    const recentHtml =
      h2h.recent.length > 0
        ? h2h.recent
            .map((rm) => {
              const rH = PitchSim.getClub(state, rm.homeId);
              const rA = PitchSim.getClub(state, rm.awayId);
              return `
                <div class="h2h-recent-item">
                  <span style="color:var(--text-dim);font-size:11px;">${esc(PitchSim.formatSeasonShort(rm.season))} · ${esc(getCompName(rm.comp))}</span>
                  <strong>${esc(rH ? rH.abbr : "?")} ${rm.homeGoals} - ${rm.awayGoals} ${esc(rA ? rA.abbr : "?")}</strong>
                </div>
              `;
            })
            .join("")
        : `<div class="h2h-recent-item"><span style="color:var(--text-dim);">Aún no existen partidos previos entre ambos clubes.</span></div>`;

    document.getElementById("modalRoot").innerHTML = `
      <div class="modal-overlay" data-close-modal="true">
        <div class="modal-sheet">
          <div class="modal-header">
            <h3>${rivalry ? esc(rivalry.name) : "Cara a Cara (H2H)"}</h3>
            <button class="glass-pill sm" type="button" data-close-modal="true">${ICONS.x}</button>
          </div>

          <div class="h2h-hero" style="${heroBg}">
            <div class="match-side">
              ${renderClubBadge(home, "md", { lightbox: true })}
              <div class="match-abbr">${esc(home.abbr)}</div>
              <div class="match-name">${esc(home.name)}</div>
            </div>
            <div class="h2h-hero-score">
              <div>${scoreLine}</div>
              ${penLine}
              <div style="font-size:11px;color:var(--text-dim);font-weight:600;margin-top:4px;">${esc(PitchSim.formatSeasonShort(match.season || state.season))}</div>
            </div>
            <div class="match-side">
              ${renderClubBadge(away, "md", { lightbox: true })}
              <div class="match-abbr">${esc(away.abbr)}</div>
              <div class="match-name">${esc(away.name)}</div>
            </div>
          </div>

          <div style="display:flex;gap:8px;justify-content:center;margin-bottom:14px;flex-wrap:wrap;">
            ${
              !match.played
                ? `<button class="glass-pill primary" type="button" data-sim-match-modal="${esc(match.id)}" data-sim-comp="${compType}">${ICONS.play}<span>Simular Partido</span></button>`
                : `<button class="glass-pill primary" type="button" data-dl-match="${esc(match.id)}" data-dl-comp="${compType}">${ICONS.download}<span>Descargar Imagen (1080×1080)</span></button>`
            }
          </div>

          <div class="h2h-bar-wrap">
            <div class="h2h-seg" style="width:${pA}%;background:${esc(home.color1)};"></div>
            <div class="h2h-seg" style="width:${pD}%;background:var(--gray-draw);"></div>
            <div class="h2h-seg" style="width:${pB}%;background:${esc(away.color1)};"></div>
          </div>

          <div class="h2h-tri">
            <div><strong>${h2h.winsA}</strong><span>${esc(home.abbr)}</span></div>
            <div><strong>${h2h.draws}</strong><span>Empates</span></div>
            <div><strong>${h2h.winsB}</strong><span>${esc(away.abbr)}</span></div>
          </div>

          <div class="h2h-goals-grid">
            <div class="glass-surface stat-card" style="text-align:center;">
              <div class="record-label">Goles ${esc(home.abbr)}</div>
              <div class="stat-card-value">${h2h.goalsA}</div>
            </div>
            <div class="glass-surface stat-card" style="text-align:center;">
              <div class="record-label">Goles ${esc(away.abbr)}</div>
              <div class="stat-card-value">${h2h.goalsB}</div>
            </div>
          </div>

          <div class="section-label">Últimos Enfrentamientos</div>
          ${recentHtml}
        </div>
      </div>
    `;
  }

  function openRivalryModal(clubId) {
    const club = PitchSim.getClub(state, clubId);
    if (!club) return;
    const others = state.clubs.filter((c) => c.id !== club.id && !PitchSim.getRivalry(state, club.id, c.id));

    document.getElementById("modalRoot").innerHTML = `
      <div class="modal-overlay" data-close-modal="true">
        <div class="modal-sheet">
          <div class="modal-header">
            <h3>Nueva Rivalidad</h3>
            <button class="glass-pill sm" type="button" data-close-modal="true">${ICONS.x}</button>
          </div>
          ${
            others.length === 0
              ? `<p style="font-size:13.5px;color:var(--text-dim);">No hay otros clubes disponibles para crear una rivalidad.</p>`
              : `
                <form id="rivalryForm">
                  <div class="form-group">
                    <label>Club Rival de ${esc(club.name)}</label>
                    <select class="form-input" name="rivalId" required>
                      ${others.map((o) => `<option value="${esc(o.id)}">${esc(o.name)} (${esc(o.city || o.abbr)})</option>`).join("")}
                    </select>
                  </div>
                  <div class="form-group">
                    <label>Nombre del Clásico / Derbi</label>
                    <input class="form-input" type="text" name="name" required placeholder="Ej. Clásico del Norte" />
                  </div>
                  <div style="display:flex;justify-content:flex-end;gap:8px;">
                    <button class="glass-pill" type="button" data-close-modal="true">Cancelar</button>
                    <button class="glass-pill primary" type="submit">Guardar Rivalidad</button>
                  </div>
                </form>
              `
          }
        </div>
      </div>
    `;

    const form = document.getElementById("rivalryForm");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        PitchSim.addRivalry(state, club.id, fd.get("rivalId"), String(fd.get("name") || "").trim());
        PitchSim.saveState(state);
        closeModal();
        render();
      });
    }
  }

  function openLightbox({ title, subtitle, imgSrc, mono, svgIcon, color1, color2 }) {
    const c1 = color1 || "#0a84ff";
    const c2 = color2 || "#1c1c28";
    const contentHtml = imgSrc
      ? `<img src="${imgSrc}" alt="${esc(title)}" />`
      : svgIcon
        ? `<span class="lightbox-svg-fallback">${svgIcon}</span>`
        : `<span class="lightbox-mono-fallback">${esc(mono || "?")}</span>`;

    document.getElementById("lightboxRoot").innerHTML = `
      <div class="lightbox-overlay" data-close-lightbox="true">
        <div class="lightbox-content">
          <div class="lightbox-slab-wrap" style="--slab-c1:${esc(c1)};--slab-c2:${esc(c2)};">
            <div class="lightbox-glass-slab">
              <div class="slab-color-refract"></div>
              ${contentHtml}
            </div>
          </div>
          <div class="lightbox-title">${esc(title)}</div>
          ${subtitle ? `<div class="lightbox-sub">${esc(subtitle)}</div>` : ""}
          <button class="glass-pill sm" type="button" data-close-lightbox="true">Cerrar</button>
        </div>
      </div>
    `;
  }

  function closeModal() {
    document.getElementById("modalRoot").innerHTML = "";
  }

  function closeLightbox() {
    document.getElementById("lightboxRoot").innerHTML = "";
  }

  function findMatch(matchId, compType) {
    if (compType === "league") {
      return state.leagueMatches.find((m) => m.id === matchId) || null;
    }
    if (compType === "cup" && state.cup && state.cup.rounds) {
      for (const r of state.cup.rounds) {
        const found = r.matches.find((m) => m.id === matchId);
        if (found) return found;
      }
      return null;
    }
    if (compType === "supercup" && state.supercup && state.supercup.match) {
      return state.supercup.match.id === matchId ? state.supercup.match : null;
    }
    return null;
  }

  /* ------------------------------------------------------------------------
     PNG Download Triggers (Calls PitchGraphics in graphics.js)
     ------------------------------------------------------------------------ */

  async function runDownload(btn, task) {
    if (!window.PitchGraphics) {
      alert("Falta cargar el archivo graphics.js.");
      return;
    }
    const prevHtml = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<span>Generando...</span>`;
    try {
      await task();
    } catch (err) {
      console.error(err);
      alert("No se pudo generar la imagen.");
    } finally {
      btn.disabled = false;
      btn.innerHTML = prevHtml;
    }
  }

  /* ------------------------------------------------------------------------
     Main Render Pipeline
     ------------------------------------------------------------------------ */

  function render(animate = false) {
    syncRoundDefaults();
    renderTopBar();
    renderAppHeader();

    const root = document.getElementById("viewRoot");
    let html = "";

    if (ui.selectedClubId) {
      html = renderClubProfile(ui.selectedClubId);
    } else if (ui.view === "league") {
      html = renderLeagueView();
    } else if (ui.view === "cup") {
      html = renderCupView();
    } else if (ui.view === "supercup") {
      html = renderSupercupView();
    } else if (ui.view === "clubs") {
      html = renderClubsView();
    } else if (ui.view === "settings") {
      html = renderSettingsView();
    }

    root.classList.remove("view-slide-right", "view-slide-left");
    root.innerHTML = html;
    if (animate) {
      void root.offsetWidth;
      root.classList.add(ui.lastNavDir === "left" ? "view-slide-left" : "view-slide-right");
    }

    bindDynamicListeners();
  }

  function bindDynamicListeners() {
    const settingsForm = document.getElementById("settingsForm");
    if (settingsForm) {
      settingsForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(settingsForm);
        state.settings.leagueName = String(fd.get("leagueName") || "Primera División").trim();
        state.settings.cupName = String(fd.get("cupName") || "Copa Nacional").trim();
        state.settings.supercupName = String(fd.get("supercupName") || "Supercopa").trim();
        state.settings.promotionRelegation = Math.max(0, Math.min(6, parseInt(fd.get("promotionRelegation"), 10) || 0));
        PitchSim.saveState(state);
        render();
      });
    }

    document.querySelectorAll("[data-media-upload]").forEach((input) => {
      input.addEventListener("change", async (e) => {
        const key = input.dataset.mediaUpload;
        const file = e.target.files[0];
        if (!file) return;
        try {
          state.media[key] = await compressImageFile(file, 400);
          PitchSim.saveState(state);
          render();
        } catch (err) {
          alert(err.message);
        }
      });
    });

    const importInput = document.getElementById("importDataInput");
    if (importInput) {
      importInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          try {
            state = PitchSim.importJSON(ev.target.result);
            ui.selectedClubId = null;
            ui.selectedTableRound = null;
            render(true);
          } catch (err) {
            alert("Archivo JSON inválido.");
          }
        };
        reader.readAsText(file);
      });
    }
  }

  /* ------------------------------------------------------------------------
     Global Event Delegation
     ------------------------------------------------------------------------ */

  document.addEventListener("click", (e) => {
    const t = e.target;

    // Close Lightbox
    if (t.closest("[data-close-lightbox]")) {
      if (t.dataset.closeLightbox === "true" || t.closest("button[data-close-lightbox]")) {
        closeLightbox();
        return;
      }
    }

    // Close Modal (overlay click or close button)
    if (t.dataset.closeModal === "true" || t.closest("button[data-close-modal]")) {
      closeModal();
      return;
    }

    // Nav Pill toggle
    if (t.closest("#navPillBtn")) {
      toggleNav();
      return;
    }
    if (t.id === "navBackdrop") {
      toggleNav(false);
      return;
    }

    // Back from club profile
    if (t.closest("#backFromProfileBtn")) {
      ui.selectedClubId = null;
      ui.lastNavDir = "left";
      render(true);
      return;
    }

    // Nav menu switch
    const navBtn = t.closest("[data-nav-view]");
    if (navBtn) {
      ui.view = navBtn.dataset.navView;
      ui.selectedClubId = null;
      ui.lastNavDir = "right";
      toggleNav(false);
      render(true);
      return;
    }

    // Sub-tabs
    const subBtn = t.closest("[data-subtab]");
    if (subBtn) {
      const [section, tab] = subBtn