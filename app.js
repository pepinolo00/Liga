/* ==========================================================================
   PitchSim · app.js (UI Controller · iOS Liquid Glass)
   ========================================================================== */

(function () {
  "use strict";

  const UI = {
    view: "liga", // liga | copa | supercopa | clubs | club-profile | ajustes
    prevView: "liga",
    ligaTab: "jornadas", // jornadas | tabla | historica | palmares
    copaTab: "rondas", // rondas | palmares
    supercopaTab: "final", // final | palmares
    selectedJornada: 0,
    selectedCopaRound: 0,
    selectedClubId: null,
    navOpen: false,
    slideDir: "right",
  };

  let state = null;
  let els = {};

  /* ------------------------------------------------------------------------
     Minimalist SVG Icon Set (Zero Emojis)
     ------------------------------------------------------------------------ */

  const ICONS = {
    liga: `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="12 7.5 16 10.4 14.5 15 9.5 15 8 10.4 12 7.5"/><path d="M12 3v4.5M20.5 9.2L16 10.4M17.4 19.2L14.5 15M6.6 19.2L9.5 15M3.5 9.2L8 10.4"/></svg>`,
    copa: `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4.5a1.5 1.5 0 0 0-1.5 1.5v.5A4 4 0 0 0 7 12"/><path d="M17 6h2.5A1.5 1.5 0 0 1 21 7.5v.5a4 4 0 0 1-4 4"/></svg>`,
    supercopa: `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2.8 14.7 8.4 20.9 9.3 16.4 13.7 17.5 19.8 12 16.9 6.5 19.8 7.6 13.7 3.1 9.3 9.3 8.4 12 2.8"/></svg>`,
    trophy: `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4.5a1.5 1.5 0 0 0-1.5 1.5v.5A4 4 0 0 0 7 12"/><path d="M17 6h2.5A1.5 1.5 0 0 1 21 7.5v.5a4 4 0 0 1-4 4"/></svg>`,
    clubs: `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5.5c0 4.6-3 8.2-7 9.5-4-1.3-7-4.9-7-9.5V6l7-3z"/></svg>`,
    settings: `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 .92-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51.92H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    stadium: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="8" rx="9" ry="3.5"/><path d="M3 8v8c0 1.9 4 3.5 9 3.5s9-1.6 9-3.5V8"/><path d="M7.5 11.2v7.6M16.5 11.2v7.6"/></svg>`,
    pin: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 1 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.2"/></svg>`,
    rivalry: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5c2.2 3 5.5 5.4 5.5 10a5.5 5.5 0 1 1-11 0c0-2.5 1.2-4.6 2.5-6.2.2 1.8 1.3 2.7 2.4 2.7-.2-2.2.1-4.3.6-6.5z"/></svg>`,
    play: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5.2v13.6L18.6 12 7 5.2z"/></svg>`,
    edit: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4L16.5 3.5z"/></svg>`,
    download: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14"/></svg>`,
    upload: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 19h14"/></svg>`,
    trash: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>`,
    plus: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
    close: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
    check: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`,
    chevronLeft: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>`,
    chevronRight: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>`,
    bolt: `<svg class="ui-svg sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 4 14 11.5 14 10.5 22 20 10 12.5 10 13 2"/></svg>`,
  };

  const NAV_ITEMS = [
    { id: "liga", label: "Liga", mediaKey: "ligaLogo", fallbackIcon: ICONS.liga },
    { id: "copa", label: "Copa", mediaKey: "copaLogo", fallbackIcon: ICONS.copa },
    { id: "supercopa", label: "Supercopa", mediaKey: "supercopaLogo", fallbackIcon: ICONS.supercopa },
    { divider: true },
    { id: "clubs", label: "Clubes", mediaKey: null, fallbackIcon: ICONS.clubs },
    { id: "ajustes", label: "Ajustes", mediaKey: null, fallbackIcon: ICONS.settings },
  ];

  const MEDIA_SLOTS = [
    { key: "ligaLogo", title: "Logo Liga", fallback: ICONS.liga },
    { key: "ligaTrophy", title: "Trofeo Liga", fallback: ICONS.trophy },
    { key: "copaLogo", title: "Logo Copa", fallback: ICONS.copa },
    { key: "copaTrophy", title: "Trofeo Copa", fallback: ICONS.trophy },
    { key: "supercopaLogo", title: "Logo Supercopa", fallback: ICONS.supercopa },
    { key: "supercopaTrophy", title: "Trofeo Supercopa", fallback: ICONS.trophy },
  ];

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
    const clean = (hex || "#0a84ff").replace("#", "");
    const full = clean.length === 3
      ? clean.split("").map((c) => c + c).join("")
      : clean.padEnd(6, "0").slice(0, 6);
    const num = parseInt(full, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function formatNumber(n) {
    return Number(n || 0).toLocaleString("es-MX");
  }

  function readImageAsDataURL(file, maxSize) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Formato de imagen inválido."));
        img.onload = () => {
          const limit = maxSize || 384;
          let w = img.width;
          let h = img.height;
          if (w > limit || h > limit) {
            const ratio = Math.min(limit / w, limit / h);
            w = Math.round(w * ratio);
            h = Math.round(h * ratio);
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/png"));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderClubBadge(club, size, extraAttrs, extraClass) {
    const sz = size || "md";
    const cls = extraClass ? ` ${extraClass}` : "";
    if (!club) {
      return `
        <div class="club-badge ${sz}${cls}" style="background:rgba(255,255,255,0.08)">
          <span class="crest-glass-sheen" aria-hidden="true"></span>
          <span class="club-badge-mono">?</span>
        </div>
      `;
    }
    const c1 = club.colorPrimary || "#0a84ff";
    const c2 = club.colorSecondary || "#1c1c24";
    const grad = `linear-gradient(135deg, ${c1}, ${c2})`;
    const attrs = extraAttrs || "";

    if (club.crest) {
      return `
        <div class="club-badge ${sz} has-crest glass-crest${cls}" ${attrs}>
          <span class="crest-tint-layer" style="background:${grad}" aria-hidden="true"></span>
          <span class="crest-glass-sheen" aria-hidden="true"></span>
          <img src="${club.crest}" alt="${esc(club.name)}">
        </div>
      `;
    }

    const fontSize = sz === "xs" ? "9px" : sz === "sm" ? "11px" : sz === "lg" ? "28px" : "14px";
    return `
      <div class="club-badge ${sz} glass-crest${cls}" style="background:${grad}" ${attrs}>
        <span class="crest-glass-sheen" aria-hidden="true"></span>
        <span class="club-badge-mono" style="font-size:${fontSize}">${esc(club.abbr || club.name.slice(0, 3).toUpperCase())}</span>
      </div>
    `;
  }

  function renderMediaBadge(mediaKey, fallbackSvg, size, label) {
    const src = state && state.media ? state.media[mediaKey] : null;
    const sz = size || "md";
    const clickAttrs = `data-lightbox-media="${esc(mediaKey)}" data-lightbox-title="${esc(label || "")}"`;
    if (src) {
      return `
        <div class="club-badge ${sz} has-crest glass-crest tappable" ${clickAttrs}>
          <span class="crest-tint-layer" style="background:linear-gradient(135deg, rgba(10,132,255,0.45), rgba(191,90,242,0.35))" aria-hidden="true"></span>
          <span class="crest-glass-sheen" aria-hidden="true"></span>
          <img src="${src}" alt="${esc(label || "")}">
        </div>
      `;
    }
    return `
      <div class="club-badge ${sz} glass-crest tappable" style="background:linear-gradient(135deg, rgba(255,255,255,0.16), rgba(255,255,255,0.05))" ${clickAttrs}>
        <span class="crest-glass-sheen" aria-hidden="true"></span>
        <span class="badge-svg-wrap">${fallbackSvg}</span>
      </div>
    `;
  }

  function renderTrophyVisual(mediaKey, className) {
    const src = state && state.media ? state.media[mediaKey] : null;
    if (src) {
      return `<img class="${className}" src="${src}" alt="">`;
    }
    return `<span class="${className} trophy-svg-fallback">${ICONS.trophy}</span>`;
  }

  function renderStars(starsVal) {
    const starPath = "M12 2.4l2.92 5.91 6.53.95-4.72 4.6 1.11 6.5L12 17.27l-5.84 3.09 1.11-6.5-4.72-4.6 6.53-.95L12 2.4z";
    let html = `<div class="stars-row">`;
    for (let i = 1; i <= 5; i++) {
      const fill = Math.max(0, Math.min(1, starsVal - (i - 1))) * 100;
      html += `
        <span class="star-slot">
          <svg class="star-bg" viewBox="0 0 24 24" fill="currentColor"><path d="${starPath}"/></svg>
          <span class="star-fill-wrap" style="width:${fill.toFixed(1)}%">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="${starPath}"/></svg>
          </span>
        </span>
      `;
    }
    html += `</div>`;
    return html;
  }

  function renderFormDots(formArr) {
    const list = (formArr || []).slice(-5);
    while (list.length < 5) list.unshift("empty");
    return `<span class="form-dots">${list.map((r) => `<span class="form-dot ${r}"></span>`).join("")}</span>`;
  }

  function getNextUnplayedJornada() {
    const rounds = state.season && state.season.ligaRounds ? state.season.ligaRounds : [];
    for (let i = 0; i < rounds.length; i++) {
      if (rounds[i].some((m) => !m.played)) return i;
    }
    return Math.max(0, rounds.length - 1);
  }

  function getNextUnplayedCopaRound() {
    const rounds = state.season && state.season.copaRounds ? state.season.copaRounds : [];
    for (let i = 0; i < rounds.length; i++) {
      if (rounds[i].matches.some((m) => !m.played)) return i;
    }
    return Math.max(0, rounds.length - 1);
  }

  function getMediaSlotFallback(key) {
    const found = MEDIA_SLOTS.find((s) => s.key === key);
    return found ? found.fallback : ICONS.trophy;
  }

  /* ------------------------------------------------------------------------
     Navigation & Header
     ------------------------------------------------------------------------ */

  function navigateTo(view, opts) {
    const options = opts || {};
    const order = ["liga", "copa", "supercopa", "clubs", "club-profile", "ajustes"];
    const prevIdx = order.indexOf(UI.view);
    const nextIdx = order.indexOf(view);
    UI.slideDir = options.dir || (nextIdx >= prevIdx ? "right" : "left");

    if (view !== "club-profile") {
      UI.prevView = view;
    } else if (UI.view !== "club-profile") {
      UI.prevView = UI.view;
    }

    UI.view = view;
    if (options.clubId) UI.selectedClubId = options.clubId;
    setNavOpen(false);
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function setNavOpen(open) {
    UI.navOpen = !!open;
    if (!els.navBtn || !els.navPopover || !els.navBackdrop) return;
    els.navBtn.setAttribute("aria-expanded", UI.navOpen ? "true" : "false");
    els.navPopover.classList.toggle("hidden", !UI.navOpen);
    els.navBackdrop.classList.toggle("hidden", !UI.navOpen);
    if (UI.navOpen) {
      requestAnimationFrame(updateNavIndicator);
    }
  }

  function updateNavIndicator() {
    if (!els.navList || !els.navIndicator) return;
    const activeEl = els.navList.querySelector(".nav-menu-item.active");
    if (!activeEl) {
      els.navIndicator.style.opacity = "0";
      return;
    }
    els.navIndicator.style.opacity = "1";
    els.navIndicator.style.height = `${activeEl.offsetHeight}px`;
    els.navIndicator.style.transform = `translateY(${activeEl.offsetTop}px)`;
  }

  function renderHeader() {
    const activeNavId = UI.view === "club-profile" ? "clubs" : UI.view;
    const currentNav = NAV_ITEMS.find((n) => n.id === activeNavId) || NAV_ITEMS[0];

    if (UI.view === "club-profile") {
      els.topBarLeft.innerHTML = `
        <button class="glass-pill sm" data-action="go-back">${ICONS.chevronLeft} Volver</button>
      `;
    } else {
      els.topBarLeft.innerHTML = `
        <span class="season-kicker">Temp. ${state.seasonNumber}</span>
      `;
    }

    const pillMedia = currentNav.mediaKey && state.media[currentNav.mediaKey];
    els.navPillIcon.innerHTML = pillMedia
      ? `<img src="${pillMedia}" alt="${esc(currentNav.label)}">`
      : currentNav.fallbackIcon;
    els.navPillLabel.textContent = currentNav.label;

    els.navList.innerHTML = NAV_ITEMS.map((item) => {
      if (item.divider) return `<div class="nav-menu-divider"></div>`;
      const isActive = item.id === activeNavId;
      const mediaSrc = item.mediaKey && state.media[item.mediaKey];
      return `
        <button class="nav-menu-item ${isActive ? "active" : ""}" data-nav="${item.id}">
          <span class="nav-menu-item-left">
            <span class="nav-menu-icon ${mediaSrc ? "has-img" : ""}">
              ${mediaSrc ? `<img src="${mediaSrc}" alt="${esc(item.label)}">` : item.fallbackIcon}
            </span>
            <span class="nav-menu-name">${esc(item.label)}</span>
          </span>
          <span class="nav-menu-check">${ICONS.check}</span>
        </button>
      `;
    }).join("");

    let title = "PitchSim";
    let subtitle = `Temporada ${state.seasonNumber}`;
    let emblemHtml = "";

    if (UI.view === "liga") {
      title = state.meta.ligaName || "Liga Nacional";
      const activeCount = state.clubs.filter((c) => c.inLeague).length;
      subtitle = `Temporada ${state.seasonNumber} · ${activeCount} clubes`;
      emblemHtml = renderMediaBadge("ligaLogo", ICONS.liga, "md", title);
    } else if (UI.view === "copa") {
      title = state.meta.copaName || "Copa Nacional";
      subtitle = `Eliminación directa · Temporada ${state.seasonNumber}`;
      emblemHtml = renderMediaBadge("copaLogo", ICONS.copa, "md", title);
    } else if (UI.view === "supercopa") {
      title = state.meta.supercopaName || "Supercopa";
      subtitle = `Campeón de Liga vs Campeón de Copa`;
      emblemHtml = renderMediaBadge("supercopaLogo", ICONS.supercopa, "md", title);
    } else if (UI.view === "clubs") {
      title = "Clubes";
      const inL = state.clubs.filter((c) => c.inLeague).length;
      const inB = state.clubs.length - inL;
      subtitle = `${inL} en Liga · ${inB} en Banco`;
      emblemHtml = `
        <div class="club-badge md glass-crest" style="background:linear-gradient(135deg,#0a84ff,#5e5ce6)">
          <span class="crest-glass-sheen" aria-hidden="true"></span>
          <span class="badge-svg-wrap">${ICONS.clubs}</span>
        </div>
      `;
    } else if (UI.view === "club-profile") {
      const club = PitchEngine.getClubById(state, UI.selectedClubId);
      title = club ? club.name : "Perfil del Club";
      subtitle = club
        ? `${club.city ? `${club.city} · ` : ""}${club.stadium || "Estadio"}`
        : "";
      emblemHtml = renderClubBadge(club, "md", club ? `data-lightbox-club="${club.id}"` : "", club ? "tappable" : "");
    } else if (UI.view === "ajustes") {
      title = "Ajustes";
      subtitle = "Identidad visual, respaldos y datos";
      emblemHtml = `
        <div class="club-badge md glass-crest" style="background:linear-gradient(135deg,#636366,#2c2c2e)">
          <span class="crest-glass-sheen" aria-hidden="true"></span>
          <span class="badge-svg-wrap">${ICONS.settings}</span>
        </div>
      `;
    }

    els.headerEmblem.innerHTML = emblemHtml;
    els.headerTitle.textContent = title;
    els.headerSubtitle.textContent = subtitle;
  }

  /* ------------------------------------------------------------------------
     Match Card Component
     ------------------------------------------------------------------------ */

  function renderMatchCard(match, competition) {
    const home = PitchEngine.getClubById(state, match.homeId);
    const away = PitchEngine.getClubById(state, match.awayId);
    const rivalry = home && away ? PitchEngine.getRivalry(state, home.id, away.id) : null;
    const h2h = home && away ? PitchEngine.getH2H(state, home.id, away.id) : null;

    const cHome = hexToRgba(home ? home.colorPrimary : "#0a84ff", 0.22);
    const cAway = hexToRgba(away ? away.colorPrimary : "#ff453a", 0.22);
    const bgStyle = `background: linear-gradient(95deg, ${cHome} 0%, rgba(24,24,32,0.78) 50%, ${cAway} 100%)`;

    let statusHtml = "";
    if (match.played) {
      let tag = "Final";
      if (match.penalties) tag = `Pen. ${match.penalties.home}-${match.penalties.away}`;
      else if (match.extraTime) tag = "Prórroga";
      statusHtml = `<span class="match-status">${esc(tag)}</span>`;
    } else if (home && away) {
      statusHtml = `<button class="match-status sim-cta" data-action="sim-match" data-comp="${competition}" data-match-id="${esc(match.id)}">Simular</button>`;
    } else {
      statusHtml = `<span class="match-status">Por definir</span>`;
    }

    const scoreText = match.played
      ? `${match.homeGoals} - ${match.awayGoals}`
      : "vs";

    const homeVenue = home
      ? `${home.stadium || "Estadio Local"}${home.city ? ` · ${home.city}` : ""}`
      : "Estadio Local";
    const stadiumText = match.neutralVenue ? "Estadio Neutral" : homeVenue;

    const h2hSummary = h2h && h2h.total > 0
      ? `H2H: ${home.abbr} ${h2h.winsA} · ${h2h.draws}E · ${h2h.winsB} ${away.abbr}`
      : "Primer enfrentamiento histórico";

    return `
      <div class="match-card ${rivalry ? "rivalry-card" : ""}" style="${bgStyle}" data-action="open-h2h" data-comp="${competition}" data-match-id="${esc(match.id)}">
        ${rivalry ? `<div class="rivalry-banner">${ICONS.rivalry}<span>${esc(rivalry.name)}</span></div>` : ""}
        <div class="match-meta-top">
          <span class="match-stadium-chip">${ICONS.stadium}<span>${esc(stadiumText)}</span></span>
          <span>${esc(match.label || "")}</span>
        </div>
        <div class="match-grid">
          <div class="match-side">
            ${renderClubBadge(home, "md")}
            <div class="match-abbr">${esc(home ? home.abbr : "TBD")}</div>
            <div class="match-name">${esc(home ? home.name : "Por definir")}</div>
          </div>
          <div class="match-center">
            <div class="match-score">${scoreText}</div>
            ${statusHtml}
          </div>
          <div class="match-side">
            ${renderClubBadge(away, "md")}
            <div class="match-abbr">${esc(away ? away.abbr : "TBD")}</div>
            <div class="match-name">${esc(away ? away.name : "Por definir")}</div>
          </div>
        </div>
        ${home && away ? `
          <div class="match-h2h-strip">
            <span>${esc(h2hSummary)}</span>
            <span class="match-h2h-cta">Ver previa ${ICONS.chevronRight}</span>
          </div>
        ` : ""}
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     View: Liga
     ------------------------------------------------------------------------ */

  function renderLigaView() {
    const activeClubs = state.clubs.filter((c) => c.inLeague);
    const minClubs = 4;

    if (activeClubs.length < minClubs) {
      const pct = Math.min(100, Math.round((activeClubs.length / minClubs) * 100));
      return `
        <div class="glass-surface onboarding-card">
          <div class="badge-tag blue">Configuración Inicial</div>
          <div class="onboarding-count">${activeClubs.length} / ${minClubs}</div>
          <p style="margin:0;font-size:13.5px;color:var(--text-soft)">
            Crea al menos ${minClubs} clubes activos en Liga para arrancar la Temporada ${state.seasonNumber}, o carga una liga de prueba lista para jugar.
          </p>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
            <button class="glass-pill primary" data-action="open-club-form">${ICONS.plus} Crear Club</button>
            <button class="glass-pill" data-action="seed-demo">${ICONS.bolt} Cargar Liga Demo (12 clubes)</button>
          </div>
        </div>
      `;
    }

    if (!state.season || !state.season.started) {
      return `
        <div class="glass-surface onboarding-card">
          <div class="badge-tag">Temporada ${state.seasonNumber} Lista</div>
          <div class="onboarding-count">${activeClubs.length} Clubes</div>
          <p style="margin:6px 0 18px;font-size:13.5px;color:var(--text-soft)">
            Se generará el calendario completo de Liga (ida y vuelta), el cuadro de Copa y la Supercopa.
          </p>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
            <button class="glass-pill primary" data-action="start-season">${ICONS.play} Iniciar Temporada ${state.seasonNumber}</button>
            <button class="glass-pill" data-nav="clubs">Gestionar Clubes</button>
          </div>
        </div>
      `;
    }

    const tabs = [
      { id: "jornadas", label: "Jornadas" },
      { id: "tabla", label: "Tabla" },
      { id: "historica", label: "Histórica" },
      { id: "palmares", label: "Palmarés" },
    ];

    let bodyHtml = "";
    if (UI.ligaTab === "jornadas") bodyHtml = renderLigaJornadas();
    else if (UI.ligaTab === "tabla") bodyHtml = renderStandingsTable(PitchEngine.getStandings(state), true);
    else if (UI.ligaTab === "historica") bodyHtml = renderStandingsTable(PitchEngine.getAllTimeStandings(state), false);
    else if (UI.ligaTab === "palmares") bodyHtml = renderPalmaresSection("liga");

    return `
      <div class="segmented-bar">
        ${tabs.map((t) => `<button class="seg-btn ${UI.ligaTab === t.id ? "active" : ""}" data-subtab="liga" data-val="${t.id}">${t.label}</button>`).join("")}
      </div>
      ${bodyHtml}
    `;
  }

  function renderLigaJornadas() {
    const rounds = state.season.ligaRounds || [];
    if (!rounds.length) return `<div class="glass-surface action-bar">Sin jornadas generadas.</div>`;

    if (UI.selectedJornada >= rounds.length) UI.selectedJornada = rounds.length - 1;
    if (UI.selectedJornada < 0) UI.selectedJornada = 0;

    const currentMatches = rounds[UI.selectedJornada] || [];
    const pendingInRound = currentMatches.filter((m) => !m.played).length;
    const seasonComplete = PitchEngine.isSeasonComplete(state);

    let actionBtnHtml = "";
    if (seasonComplete) {
      actionBtnHtml = `<button class="glass-pill primary" data-action="finalize-season">${ICONS.trophy} Cerrar Temporada ${state.seasonNumber}</button>`;
    } else if (pendingInRound > 0) {
      actionBtnHtml = `<button class="glass-pill primary" data-action="sim-jornada" data-round="${UI.selectedJornada}">${ICONS.play} Simular J${UI.selectedJornada + 1}</button>`;
    } else {
      const nextIdx = getNextUnplayedJornada();
      if (rounds[nextIdx] && rounds[nextIdx].some((m) => !m.played)) {
        actionBtnHtml = `<button class="glass-pill" data-action="select-jornada" data-round="${nextIdx}">Ir a J${nextIdx + 1} ${ICONS.chevronRight}</button>`;
      } else {
        actionBtnHtml = `<span class="badge-tag">Liga completada</span>`;
      }
    }

    return `
      <div class="glass-surface action-bar">
        <div class="action-meta">
          <strong>Jornada ${UI.selectedJornada + 1} de ${rounds.length}</strong>
          ${pendingInRound > 0 ? `${pendingInRound} partido(s) por jugar` : "Jornada completada"}
        </div>
        ${actionBtnHtml}
      </div>
      <div class="pill-nav-row">
        ${rounds.map((r, idx) => {
          const done = r.every((m) => m.played);
          return `<button class="pill-nav-btn ${idx === UI.selectedJornada ? "active" : ""} ${done ? "done" : ""}" data-action="select-jornada" data-round="${idx}">J${idx + 1}</button>`;
        }).join("")}
      </div>
      <div class="match-list">
        ${currentMatches.map((m) => renderMatchCard(m, "liga")).join("")}
      </div>
    `;
  }

  function renderStandingsTable(rows, showZones) {
    if (!rows || !rows.length) {
      return `<div class="glass-surface onboarding-card"><p style="margin:0;color:var(--text-dim)">Todavía no hay partidos registrados.</p></div>`;
    }

    const total = rows.length;
    return `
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
              <th>Pts</th>
              ${showZones ? "<th>Forma</th>" : ""}
            </tr>
          </thead>
          <tbody>
            ${rows.map((r, idx) => {
              const club = PitchEngine.getClubById(state, r.clubId);
              let zoneClass = "";
              if (showZones) {
                if (idx === 0) zoneClass = "zone-top";
                else if (total >= 8 && idx >= total - 2) zoneClass = "zone-bottom";
              }
              const dgStr = r.dg > 0 ? `+${r.dg}` : `${r.dg}`;
              return `
                <tr class="${zoneClass}" data-open-club="${r.clubId}">
                  <td>${idx + 1}</td>
                  <td class="col-club">
                    <div class="table-club-cell">
                      ${renderClubBadge(club, "xs")}
                      <span style="font-weight:700">${esc(club ? club.name : "Club")}</span>
                    </div>
                  </td>
                  <td>${r.pj}</td>
                  <td>${r.g}</td>
                  <td>${r.e}</td>
                  <td>${r.p}</td>
                  <td>${dgStr}</td>
                  <td class="pts-cell">${r.pts}</td>
                  ${showZones ? `<td>${renderFormDots(r.form)}</td>` : ""}
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     View: Copa
     ------------------------------------------------------------------------ */

  function renderCopaView() {
    if (!state.season || !state.season.started) {
      return `
        <div class="glass-surface onboarding-card">
          <p style="margin:0 0 14px;color:var(--text-soft)">Inicia la Temporada ${state.seasonNumber} en Liga para generar el cuadro de Copa.</p>
          <button class="glass-pill primary" data-nav="liga">Ir a Liga</button>
        </div>
      `;
    }

    const tabs = [
      { id: "rondas", label: "Eliminatorias" },
      { id: "palmares", label: "Palmarés" },
    ];

    let bodyHtml = "";
    if (UI.copaTab === "rondas") {
      const rounds = state.season.copaRounds || [];
      if (!rounds.length) {
        bodyHtml = `<div class="glass-surface onboarding-card"><p style="margin:0;color:var(--text-dim)">No hay partidos de Copa disponibles esta temporada.</p></div>`;
      } else {
        if (UI.selectedCopaRound >= rounds.length) UI.selectedCopaRound = rounds.length - 1;
        if (UI.selectedCopaRound < 0) UI.selectedCopaRound = 0;

        const round = rounds[UI.selectedCopaRound];
        const pending = round.matches.filter((m) => !m.played && m.homeId && m.awayId).length;
        const seasonComplete = PitchEngine.isSeasonComplete(state);

        let rightCtrl = `<span class="badge-tag gold">Completada</span>`;
        if (seasonComplete) {
          rightCtrl = `<button class="glass-pill primary" data-action="finalize-season">${ICONS.trophy} Cerrar Temporada ${state.seasonNumber}</button>`;
        } else if (pending > 0) {
          rightCtrl = `<button class="glass-pill primary" data-action="sim-copa-round" data-round="${UI.selectedCopaRound}">${ICONS.play} Simular Ronda</button>`;
        }

        bodyHtml = `
          <div class="glass-surface action-bar">
            <div class="action-meta">
              <strong>${esc(round.name)}</strong>
              ${pending > 0 ? `${pending} cruce(s) pendiente(s)` : "Ronda finalizada"}
            </div>
            ${rightCtrl}
          </div>
          <div class="pill-nav-row">
            ${rounds.map((r, idx) => `<button class="pill-nav-btn ${idx === UI.selectedCopaRound ? "active" : ""}" data-action="select-copa-round" data-round="${idx}">${esc(r.name)}</button>`).join("")}
          </div>
          <div class="match-list">
            ${round.matches.map((m) => renderMatchCard(m, "copa")).join("")}
          </div>
        `;
      }
    } else {
      bodyHtml = renderPalmaresSection("copa");
    }

    return `
      <div class="segmented-bar">
        ${tabs.map((t) => `<button class="seg-btn ${UI.copaTab === t.id ? "active" : ""}" data-subtab="copa" data-val="${t.id}">${t.label}</button>`).join("")}
      </div>
      ${bodyHtml}
    `;
  }

  /* ------------------------------------------------------------------------
     View: Supercopa
     ------------------------------------------------------------------------ */

  function renderSupercopaView() {
    const tabs = [
      { id: "final", label: "Final" },
      { id: "palmares", label: "Palmarés" },
    ];

    let bodyHtml = "";
    if (UI.supercopaTab === "final") {
      const match = state.season ? state.season.supercopaMatch : null;
      if (!match) {
        bodyHtml = `
          <div class="glass-surface onboarding-card">
            <div class="badge-tag purple">Supercopa</div>
            <p style="margin:12px 0 0;font-size:13.5px;color:var(--text-soft)">
              La Supercopa se disputa a partir de la Temporada 2 entre el campeón de Liga y el campeón de Copa de la campaña anterior.
            </p>
          </div>
        `;
      } else {
        const seasonComplete = PitchEngine.isSeasonComplete(state);
        let rightCtrl = `<span class="badge-tag gold">Disputada</span>`;
        if (!match.played) {
          rightCtrl = `<button class="glass-pill primary" data-action="sim-match" data-comp="supercopa" data-match-id="${esc(match.id)}">${ICONS.play} Jugar Final</button>`;
        } else if (seasonComplete) {
          rightCtrl = `<button class="glass-pill primary" data-action="finalize-season">${ICONS.trophy} Cerrar Temporada ${state.seasonNumber}</button>`;
        }

        bodyHtml = `
          <div class="glass-surface action-bar">
            <div class="action-meta">
              <strong>Final · Temporada ${state.seasonNumber}</strong>
              Partido único en estadio neutral
            </div>
            ${rightCtrl}
          </div>
          <div class="match-list">
            ${renderMatchCard(match, "supercopa")}
          </div>
        `;
      }
    } else {
      bodyHtml = renderPalmaresSection("supercopa");
    }

    return `
      <div class="segmented-bar">
        ${tabs.map((t) => `<button class="seg-btn ${UI.supercopaTab === t.id ? "active" : ""}" data-subtab="supercopa" data-val="${t.id}">${t.label}</button>`).join("")}
      </div>
      ${bodyHtml}
    `;
  }

  /* ------------------------------------------------------------------------
     Palmarés Shared Section
     ------------------------------------------------------------------------ */

  function renderPalmaresSection(comp) {
    const data = PitchEngine.getPalmares(state, comp);
    const trophyKey = comp === "liga" ? "ligaTrophy" : comp === "copa" ? "copaTrophy" : "supercopaTrophy";

    if (!data.ranking.length) {
      return `
        <div class="glass-surface onboarding-card">
          <p style="margin:0;color:var(--text-dim)">Aún no hay campeones registrados en esta competición.</p>
        </div>
      `;
    }

    return `
      <div class="section-label">Cuadro de Honor</div>
      <div class="glass-surface" style="overflow:hidden;margin-bottom:14px">
        ${data.ranking.map((row, idx) => {
          const club = PitchEngine.getClubById(state, row.clubId);
          const runnerOnly = row.titles === 0;
          return `
            <div class="palmares-row ${runnerOnly ? "runner-only" : ""}" data-open-club="${row.clubId}">
              <div class="palmares-left">
                <div class="palmares-rank">${runnerOnly ? "–" : idx + 1}</div>
                ${renderClubBadge(club, runnerOnly ? "xs" : "sm")}
                <div class="palmares-info">
                  <div class="palmares-club-name">${esc(club ? club.name : "Club")}</div>
                  ${row.titleYears.length ? `<div class="palmares-years">T${row.titleYears.join(", T")}</div>` : ""}
                  ${row.runnerYears.length ? `<div class="palmares-runner-years">Subcampeón: T${row.runnerYears.join(", T")}</div>` : ""}
                </div>
              </div>
              <div class="palmares-counts">
                ${!runnerOnly ? `
                  <div class="palmares-titles-box">
                    ${renderTrophyVisual(trophyKey, "palmares-trophy-mini")}
                    <span class="palmares-titles-num">${row.titles}</span>
                  </div>
                ` : ""}
                <div class="palmares-sub-box">
                  <div class="palmares-sub-num">${row.runnersUp}</div>
                  <div class="palmares-sub-lbl">Sub</div>
                </div>
              </div>
            </div>
          `;
        }).join("")}
      </div>

      <div class="section-label">Ediciones</div>
      <div class="glass-surface" style="overflow:hidden">
        ${data.editions.slice().reverse().map((ed) => {
          const champ = PitchEngine.getClubById(state, ed.championId);
          const runner = PitchEngine.getClubById(state, ed.runnerUpId);
          return `
            <div class="edition-row">
              <span class="badge-tag gold">T${ed.season}</span>
              <div style="flex:1;min-width:0;display:flex;align-items:center;gap:8px">
                ${renderClubBadge(champ, "xs")}
                <strong style="font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(champ ? champ.name : "Campeón")}</strong>
              </div>
              <div style="font-size:11.5px;color:var(--text-dim);text-align:right">
                ${ed.score ? `<div>${esc(ed.score)}</div>` : ""}
                <div>Sub: ${esc(runner ? runner.abbr : "–")}</div>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     View: Clubs List & Club Profile
     ------------------------------------------------------------------------ */

  function renderClubsView() {
    const active = state.clubs.filter((c) => c.inLeague).sort((a, b) => b.rating - a.rating);
    const bank = state.clubs.filter((c) => !c.inLeague).sort((a, b) => b.rating - a.rating);

    const renderList = (list) => list.map((c) => `
      <div class="glass-surface club-row" data-open-club="${c.id}">
        <div class="club-row-left">
          ${renderClubBadge(c, "sm")}
          <div class="club-row-info">
            <strong>
              ${esc(c.name)}
              <span class="badge-tag ${c.inLeague ? "" : "bank"}">${c.inLeague ? "Liga" : "Banco"}</span>
            </strong>
            <span>${esc(c.abbr)}${c.city ? ` · ${esc(c.city)}` : ""} · ${esc(c.stadium || "Sin estadio")} (${formatNumber(c.capacity)})</span>
          </div>
        </div>
        <div class="club-row-right">
          <div class="club-row-rating">${Math.round(c.rating)}</div>
          <div style="font-size:10.5px;color:var(--text-dim)">OVR</div>
        </div>
      </div>
    `).join("");

    return `
      <div class="glass-surface action-bar">
        <div class="action-meta">
          <strong>Directorio de Clubes</strong>
          ${active.length} en Liga · ${bank.length} en Banco
        </div>
        <button class="glass-pill primary" data-action="open-club-form">${ICONS.plus} Nuevo</button>
      </div>

      <div class="section-label">Primera División (${active.length})</div>
      ${active.length ? renderList(active) : `<div class="glass-surface onboarding-card"><p style="margin:0;color:var(--text-dim)">No hay clubes en Liga.</p></div>`}

      ${bank.length ? `<div class="section-label">Banco de Clubes (${bank.length})</div>${renderList(bank)}` : ""}
    `;
  }

  function renderClubProfileView() {
    const stats = PitchEngine.getClubProfileStats(state, UI.selectedClubId);
    if (!stats || !stats.club) {
      return `<div class="glass-surface onboarding-card"><p>Club no encontrado.</p></div>`;
    }

    const c = stats.club;
    const stars = PitchEngine.ratingToStars(c.rating);
    const streak = c.expansionStreak || 0;
    const canSwap = !state.season || !state.season.started;

    const c1 = c.colorPrimary || "#0a84ff";
    const c2 = c.colorSecondary || "#1c1c28";

    return `
      <div class="glass-surface profile-hero" style="background:linear-gradient(160deg, ${hexToRgba(c1, 0.28)} 0%, rgba(18,20,28,0.84) 72%)">
        <div class="profile-crest-stage tappable" data-lightbox-club="${c.id}" style="--club-c1:${c1};--club-c2:${c2}">
          <span class="crest-stage-glow" aria-hidden="true"></span>
          ${renderClubBadge(c, "lg")}
        </div>
        <div class="profile-badge-hint">Toca el escudo para verlo en cristal</div>
        <h2>${esc(c.name)}</h2>
        <div class="profile-meta-pill">
          <span>${esc(c.abbr)}</span>
          ${c.city ? `<span>·</span><span>${esc(c.city)}</span>` : ""}
          <span>·</span>
          <span>${c.inLeague ? "Primera División" : "Banco de Clubes"}</span>
        </div>
        <div class="foundation-line">
          Fundado en ${esc(c.founded || "2027")} · ${esc(c.stadium || "Estadio Municipal")} (${formatNumber(c.capacity)})
        </div>
        <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;justify-content:center">
          <button class="glass-pill sm" data-action="open-club-form" data-club-id="${c.id}">${ICONS.edit} Editar</button>
          <button class="glass-pill sm" data-action="open-rivalry-form" data-club-id="${c.id}">${ICONS.rivalry} Rivalidad</button>
          ${canSwap ? `<button class="glass-pill sm" data-action="toggle-division" data-club-id="${c.id}">${c.inLeague ? "Mover a Banco" : "Subir a Liga"}</button>` : ""}
        </div>
      </div>

      <div class="glass-surface rating-card">
        <div>
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:var(--text-dim)">Valoración Global</div>
          <div><span class="rating-big">${Math.round(c.rating)}</span> <span class="rating-denom">/ 100</span></div>
        </div>
        <div class="rating-stars-col">
          ${renderStars(stars)}
          <span class="rating-stars-text">${stars.toFixed(1)} / 5.0</span>
        </div>
      </div>

      <div class="stats-grid-3">
        <div class="glass-surface stat-card">
          <div class="stat-card-title">${renderTrophyVisual("ligaTrophy", "trophy-icon-sm")} Liga</div>
          <div class="stat-card-value">${stats.titles.liga}</div>
        </div>
        <div class="glass-surface stat-card">
          <div class="stat-card-title">${renderTrophyVisual("copaTrophy", "trophy-icon-sm")} Copa</div>
          <div class="stat-card-value">${stats.titles.copa}</div>
        </div>
        <div class="glass-surface stat-card">
          <div class="stat-card-title">${renderTrophyVisual("supercopaTrophy", "trophy-icon-sm")} Super</div>
          <div class="stat-card-value">${stats.titles.supercopa}</div>
        </div>
      </div>

      <div class="stats-grid">
        <div class="glass-surface stat-card">
          <div class="stat-card-title">Balance Histórico</div>
          <div class="stat-card-value">${stats.totals.g}-${stats.totals.e}-${stats.totals.p}</div>
          <div class="stat-card-sub">${stats.totals.pj} partidos jugados</div>
        </div>
        <div class="glass-surface stat-card">
          <div class="stat-card-title">Goles</div>
          <div class="stat-card-value">${stats.totals.gf} : ${stats.totals.gc}</div>
          <div class="stat-card-sub">Dif. ${stats.totals.gf - stats.totals.gc >= 0 ? "+" : ""}${stats.totals.gf - stats.totals.gc}</div>
        </div>
      </div>

      <div class="glass-surface stat-wide">
        <div>
          <div class="stat-card-title">${ICONS.stadium} ${esc(c.stadium || "Estadio")}</div>
          <div style="font-size:15px;font-weight:800;margin-top:3px">${formatNumber(c.capacity)} espectadores</div>
          <div class="stat-card-sub">
            ${c.city ? `${esc(c.city)} · ` : ""}Racha Top-4 para ampliación (${streak}/5 temp.)
          </div>
        </div>
        <div class="streak-dots">
          ${[0, 1, 2, 3, 4].map((i) => `<span class="streak-dot ${i < streak ? "filled" : ""}"></span>`).join("")}
        </div>
      </div>

      <div class="section-label">Récords del Club</div>
      <div class="glass-surface record-row">
        <div class="record-label">Mayor Victoria</div>
        <div class="record-main">${stats.bestWin ? esc(stats.bestWin.text) : "Sin registros"}</div>
        ${stats.bestWin ? `<div class="record-sub">${esc(stats.bestWin.meta)}</div>` : ""}
      </div>
      <div class="glass-surface record-row">
        <div class="record-label">Peor Derrota</div>
        <div class="record-main">${stats.worstLoss ? esc(stats.worstLoss.text) : "Sin registros"}</div>
        ${stats.worstLoss ? `<div class="record-sub">${esc(stats.worstLoss.meta)}</div>` : ""}
      </div>

      ${stats.rivalries.length ? `
        <div class="section-label">Rivalidades</div>
        ${stats.rivalries.map((rv) => {
          const otherId = rv.clubA === c.id ? rv.clubB : rv.clubA;
          const other = PitchEngine.getClubById(state, otherId);
          return `
            <div class="glass-surface rivalry-item">
              <div class="rivalry-item-left" data-open-club="${otherId}" style="cursor:pointer">
                ${renderClubBadge(other, "xs")}
                <div>
                  <div style="font-size:13.5px;font-weight:750">${esc(rv.name)}</div>
                  <div style="font-size:11.5px;color:var(--text-dim)">vs ${esc(other ? other.name : "Rival")}</div>
                </div>
              </div>
              <button class="glass-pill sm danger" data-action="remove-rivalry" data-rivalry-id="${esc(rv.id)}" aria-label="Eliminar rivalidad">${ICONS.close}</button>
            </div>
          `;
        }).join("")}
      ` : ""}

      ${c.identityHistory && c.identityHistory.length ? `
        <div class="section-label">Historial de Identidad</div>
        ${c.identityHistory.slice().reverse().map((h) => `
          <div class="glass-surface identity-entry">
            <div style="font-size:11px;color:var(--text-dim)">Temporada ${h.season}</div>
            <div class="identity-compare">
              <div class="identity-side">
                ${renderClubBadge(h.before, "xs")}
                <span>${esc(h.before.name)}</span>
              </div>
              <span class="identity-arrow">→</span>
              <div class="identity-side" style="justify-content:flex-end">
                <span>${esc(h.after.name)}</span>
                ${renderClubBadge(h.after, "xs")}
              </div>
            </div>
          </div>
        `).join("")}
      ` : ""}

      ${stats.history.length ? `
        <div class="section-label">Historial por Temporada</div>
        ${stats.history.slice().reverse().map((h) => `
          <div class="glass-surface history-card">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong>Temporada ${h.season}</strong>
              <span class="badge-tag ${h.pos === 1 ? "gold" : "blue"}">#${h.pos} Liga</span>
            </div>
            <div class="history-row">
              <span style="color:var(--text-dim)">${h.pts} pts · ${h.g}G ${h.e}E ${h.p}P</span>
              <span>Copa: ${esc(h.copaStage || "–")}</span>
            </div>
          </div>
        `).join("")}
      ` : ""}
    `;
  }

  /* ------------------------------------------------------------------------
     View: Ajustes (Settings & Media)
     ------------------------------------------------------------------------ */

  function renderAjustesView() {
    return `
      <div class="section-label">Logos y Trofeos Personalizados</div>
      <div class="media-grid">
        ${MEDIA_SLOTS.map((slot) => {
          const src = state.media[slot.key];
          return `
            <div class="glass-surface media-slot-card">
              <div class="media-preview-box glass-crest tappable" data-lightbox-media="${slot.key}" data-lightbox-title="${esc(slot.title)}">
                <span class="crest-glass-sheen" aria-hidden="true"></span>
                ${src ? `<img src="${src}" alt="${esc(slot.title)}">` : `<span class="media-svg-fallback">${slot.fallback}</span>`}
              </div>
              <div class="media-slot-title">${esc(slot.title)}</div>
              <div class="media-slot-actions">
                <label class="glass-pill sm" style="cursor:pointer">
                  Subir
                  <input type="file" accept="image/*" data-media-upload="${slot.key}" style="display:none">
                </label>
                ${src ? `<button class="glass-pill sm danger" data-action="clear-media" data-media-key="${slot.key}" aria-label="Quitar imagen">${ICONS.close}</button>` : ""}
              </div>
            </div>
          `;
        }).join("")}
      </div>

      <div class="section-label">Nombres de Competiciones</div>
      <div class="glass-surface" style="padding:14px;margin-bottom:14px">
        <div class="form-group">
          <label>Nombre de la Liga</label>
          <input class="form-input" id="meta-liga-name" value="${esc(state.meta.ligaName || "Liga Nacional")}">
        </div>
        <div class="form-group">
          <label>Nombre de la Copa</label>
          <input class="form-input" id="meta-copa-name" value="${esc(state.meta.copaName || "Copa Nacional")}">
        </div>
        <div class="form-group">
          <label>Nombre de la Supercopa</label>
          <input class="form-input" id="meta-supercopa-name" value="${esc(state.meta.supercopaName || "Supercopa")}">
        </div>
        <button class="glass-pill primary" data-action="save-meta">Guardar Nombres</button>
      </div>

      <div class="section-label">Respaldo y Reinicio</div>
      <div class="glass-surface" style="padding:14px;display:flex;flex-wrap:wrap;gap:8px">
        <button class="glass-pill" data-action="export-json">${ICONS.download} Exportar JSON</button>
        <label class="glass-pill" style="cursor:pointer">
          ${ICONS.upload} Importar JSON
          <input type="file" accept="application/json" id="import-json-input" style="display:none">
        </label>
        <button class="glass-pill danger" data-action="reset-all">${ICONS.trash} Reiniciar Todo</button>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Modals (H2H, Club Form, Rivalry Form) & Liquid Glass Lightbox
     ------------------------------------------------------------------------ */

  function openModal(html) {
    els.modalSheet.innerHTML = html;
    els.modalOverlay.classList.remove("hidden");
  }

  function closeModal() {
    els.modalOverlay.classList.add("hidden");
    els.modalSheet.innerHTML = "";
  }

  function openH2HModal(comp, matchId) {
    const match = findMatch(comp, matchId);
    if (!match || !match.homeId || !match.awayId) return;

    const home = PitchEngine.getClubById(state, match.homeId);
    const away = PitchEngine.getClubById(state, match.awayId);
    const h2h = PitchEngine.getH2H(state, home.id, away.id);
    const rivalry = PitchEngine.getRivalry(state, home.id, away.id);

    const total = Math.max(1, h2h.total);
    const pA = Math.round((h2h.winsA / total) * 100);
    const pD = Math.round((h2h.draws / total) * 100);
    const pB = Math.max(0, 100 - pA - pD);

    const heroBg = `linear-gradient(100deg, ${hexToRgba(home.colorPrimary, 0.3)} 0%, rgba(20,20,28,0.85) 50%, ${hexToRgba(away.colorPrimary, 0.3)} 100%)`;

    openModal(`
      <div class="modal-header">
        <h3 style="display:flex;align-items:center;gap:7px">
          ${rivalry ? `${ICONS.rivalry}<span>${esc(rivalry.name)}</span>` : "Cara a Cara (H2H)"}
        </h3>
        <button class="glass-pill sm" data-action="close-modal" aria-label="Cerrar">${ICONS.close}</button>
      </div>

      <div class="h2h-hero" style="background:${heroBg}">
        <div class="match-side" data-open-club="${home.id}" style="cursor:pointer">
          ${renderClubBadge(home, "md")}
          <div class="match-abbr">${esc(home.abbr)}</div>
          <div class="match-name">${esc(home.name)}</div>
        </div>
        <div class="h2h-hero-score">
          ${match.played ? `${match.homeGoals} - ${match.awayGoals}` : "vs"}
        </div>
        <div class="match-side" data-open-club="${away.id}" style="cursor:pointer">
          ${renderClubBadge(away, "md")}
          <div class="match-abbr">${esc(away.abbr)}</div>
          <div class="match-name">${esc(away.name)}</div>
        </div>
      </div>

      ${!match.played ? `
        <div style="text-align:center;margin-bottom:14px">
          <button class="glass-pill primary" data-action="sim-match-modal" data-comp="${comp}" data-match-id="${esc(match.id)}">${ICONS.play} Simular Partido Ahora</button>
        </div>
      ` : ""}

      <div class="glass-surface" style="padding:14px;margin-bottom:12px">
        <div style="font-size:12px;color:var(--text-dim);text-align:center">
          ${h2h.total} enfrentamiento(s) oficiales
        </div>
        <div class="h2h-bar-wrap">
          <div class="h2h-seg" style="width:${pA}%;background:${home.colorPrimary || "var(--accent)"}"></div>
          <div class="h2h-seg" style="width:${pD}%;background:var(--gray-draw)"></div>
          <div class="h2h-seg" style="width:${pB}%;background:${away.colorPrimary || "var(--red)"}"></div>
        </div>
        <div class="h2h-tri">
          <div><strong>${h2h.winsA}</strong><span>${esc(home.abbr)}</span></div>
          <div><strong>${h2h.draws}</strong><span>Empates</span></div>
          <div><strong>${h2h.winsB}</strong><span>${esc(away.abbr)}</span></div>
        </div>
        <div class="h2h-goals-grid">
          <div class="glass-surface stat-card" style="text-align:center">
            <div class="stat-card-title" style="justify-content:center">Goles ${esc(home.abbr)}</div>
            <div class="stat-card-value">${h2h.goalsA}</div>
          </div>
          <div class="glass-surface stat-card" style="text-align:center">
            <div class="stat-card-title" style="justify-content:center">Goles ${esc(away.abbr)}</div>
            <div class="stat-card-value">${h2h.goalsB}</div>
          </div>
        </div>
      </div>

      ${h2h.recent.length ? `
        <div class="section-label" style="margin-top:8px">Últimos Partidos</div>
        ${h2h.recent.slice(0, 6).map((m) => {
          const hC = PitchEngine.getClubById(state, m.homeId);
          const aC = PitchEngine.getClubById(state, m.awayId);
          return `
            <div class="h2h-recent-item">
              <span style="color:var(--text-dim)">T${m.season} · ${esc(m.comp.toUpperCase())}</span>
              <strong>${esc(hC ? hC.abbr : "?")} ${m.homeGoals} - ${m.awayGoals} ${esc(aC ? aC.abbr : "?")}</strong>
            </div>
          `;
        }).join("")}
      ` : ""}
    `);
  }

  function openClubFormModal(clubId) {
    const existing = clubId ? PitchEngine.getClubById(state, clubId) : null;
    const isEdit = !!existing;

    openModal(`
      <div class="modal-header">
        <h3>${isEdit ? "Editar Club" : "Crear Nuevo Club"}</h3>
        <button class="glass-pill sm" data-action="close-modal" aria-label="Cerrar">${ICONS.close}</button>
      </div>
      <form id="club-form" data-club-id="${isEdit ? existing.id : ""}">
        <div class="form-row">
          <div class="form-group">
            <label>Nombre del Club</label>
            <input class="form-input" name="name" required maxlength="32" value="${esc(existing ? existing.name : "")}" placeholder="Ej. Atlético Norte">
          </div>
          <div class="form-group">
            <label>Siglas (3-4 letras)</label>
            <input class="form-input" name="abbr" required maxlength="4" value="${esc(existing ? existing.abbr : "")}" placeholder="ATN">
          </div>
        </div>

        <div class="form-group">
          <label>Ciudad</label>
          <input class="form-input" name="city" required maxlength="34" value="${esc(existing ? existing.city || "" : "")}" placeholder="Ej. Monterrey">
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Estadio</label>
            <input class="form-input" name="stadium" maxlength="34" value="${esc(existing ? existing.stadium : "")}" placeholder="Estadio Central">
          </div>
          <div class="form-group">
            <label>Capacidad</label>
            <input class="form-input" type="number" name="capacity" min="3000" max="150000" step="500" value="${existing ? existing.capacity : 25000}">
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Color Primario</label>
            <div class="color-picker-wrap">
              <input type="color" name="colorPrimary" value="${existing ? existing.colorPrimary : "#0a84ff"}">
              <span style="font-size:12px;color:var(--text-dim)">Principal</span>
            </div>
          </div>
          <div class="form-group">
            <label>Color Secundario</label>
            <div class="color-picker-wrap">
              <input type="color" name="colorSecondary" value="${existing ? existing.colorSecondary : "#1c1c28"}">
              <span style="font-size:12px;color:var(--text-dim)">Secundario</span>
            </div>
          </div>
        </div>

        ${!isEdit ? `
          <div class="form-row">
            <div class="form-group">
              <label>Año de Fundación</label>
              <input class="form-input" type="number" name="founded" min="1850" max="2099" value="2027">
            </div>
            <div class="form-group">
              <label>Destino</label>
              <select class="form-input" name="inLeague">
                <option value="true" selected>Primera División</option>
                <option value="false">Banco de Clubes</option>
              </select>
            </div>
          </div>
          <div class="form-hint">Valoración inicial fija: <strong>50 OVR</strong> (evoluciona con los resultados).</div>
        ` : `
          <div class="form-group">
            <label>Año de Fundación</label>
            <input class="form-input" type="number" name="founded" min="1850" max="2099" value="${existing.founded || 2027}">
          </div>
        `}

        <div class="form-group">
          <label>Escudo (PNG transparente recomendado)</label>
          <input class="form-input" type="file" name="crestFile" accept="image/*">
        </div>

        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">
          <button type="button" class="glass-pill" data-action="close-modal">Cancelar</button>
          <button type="submit" class="glass-pill primary">${isEdit ? "Guardar Cambios" : "Crear Club"}</button>
        </div>
      </form>
    `);
  }

  function openRivalryFormModal(clubId) {
    const club = PitchEngine.getClubById(state, clubId);
    if (!club) return;
    const others = state.clubs.filter((c) => c.id !== club.id);
    if (!others.length) return;

    openModal(`
      <div class="modal-header">
        <h3>Nueva Rivalidad</h3>
        <button class="glass-pill sm" data-action="close-modal" aria-label="Cerrar">${ICONS.close}</button>
      </div>
      <form id="rivalry-form" data-club-a="${club.id}">
        <div class="form-group">
          <label>Rival de ${esc(club.name)}</label>
          <select class="form-input" name="clubB" required>
            ${others.map((o) => `<option value="${o.id}">${esc(o.name)} (${esc(o.abbr)})</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>Nombre del Clásico / Derbi</label>
          <input class="form-input" name="name" required maxlength="36" placeholder="Ej. El Clásico del Norte">
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px">
          <button type="button" class="glass-pill" data-action="close-modal">Cancelar</button>
          <button type="submit" class="glass-pill primary">Guardar Rivalidad</button>
        </div>
      </form>
    `);
  }

  function openLightbox({ title, subtitle, imgSrc, fallbackSvg, fallbackText, c1, c2 }) {
    const primary = c1 || "#0a84ff";
    const secondary = c2 || "#1c1c28";

    let innerVisual = "";
    if (imgSrc) {
      innerVisual = `<img src="${imgSrc}" alt="${esc(title)}">`;
    } else if (fallbackSvg) {
      innerVisual = `<span class="lightbox-svg-fallback">${fallbackSvg}</span>`;
    } else {
      innerVisual = `<span class="lightbox-mono-fallback">${esc(fallbackText || "")}</span>`;
    }

    els.lightboxContent.innerHTML = `
      <div class="lightbox-slab-wrap" style="--slab-c1:${primary};--slab-c2:${secondary}">
        <span class="lightbox-ambient-halo" aria-hidden="true"></span>
        <div class="lightbox-glass-slab ${imgSrc ? "has-img" : "no-crest"}">
          <span class="slab-color-refract" aria-hidden="true"></span>
          <span class="slab-frost-layer" aria-hidden="true"></span>
          <span class="slab-glass-sheen" aria-hidden="true"></span>
          <span class="slab-glass-rim" aria-hidden="true"></span>
          ${innerVisual}
        </div>
      </div>
      <h3 class="lightbox-title">${esc(title || "")}</h3>
      <p class="lightbox-sub">${esc(subtitle || "")}</p>
      <button class="glass-pill" data-action="close-lightbox">Cerrar</button>
    `;
    els.lightboxOverlay.classList.remove("hidden");
  }

  function closeLightbox() {
    els.lightboxOverlay.classList.add("hidden");
    els.lightboxContent.innerHTML = "";
  }

  function findMatch(comp, matchId) {
    if (!state.season) return null;
    if (comp === "liga") {
      for (const r of state.season.ligaRounds || []) {
        const m = r.find((x) => x.id === matchId);
        if (m) return m;
      }
    } else if (comp === "copa") {
      for (const r of state.season.copaRounds || []) {
        const m = r.matches.find((x) => x.id === matchId);
        if (m) return m;
      }
    } else if (comp === "supercopa") {
      if (state.season.supercopaMatch && state.season.supercopaMatch.id === matchId) {
        return state.season.supercopaMatch;
      }
    }
    return null;
  }

  /* ------------------------------------------------------------------------
     Main Render
     ------------------------------------------------------------------------ */

  function render() {
    renderHeader();

    let html = "";
    if (UI.view === "liga") html = renderLigaView();
    else if (UI.view === "copa") html = renderCopaView();
    else if (UI.view === "supercopa") html = renderSupercopaView();
    else if (UI.view === "clubs") html = renderClubsView();
    else if (UI.view === "club-profile") html = renderClubProfileView();
    else if (UI.view === "ajustes") html = renderAjustesView();

    const animClass = UI.slideDir === "left" ? "view-slide-left" : "view-slide-right";
    els.mainContent.innerHTML = `<div class="${animClass}">${html}</div>`;
  }

  /* ------------------------------------------------------------------------
     Event Delegation
     ------------------------------------------------------------------------ */

  function bindEvents() {
    els.navBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      setNavOpen(!UI.navOpen);
    });

    els.navBackdrop.addEventListener("click", () => setNavOpen(false));

    els.modalOverlay.addEventListener("click", (e) => {
      if (e.target === els.modalOverlay) closeModal();
    });

    els.lightboxOverlay.addEventListener("click", (e) => {
      if (e.target === els.lightboxOverlay) closeLightbox();
    });

    document.addEventListener("click", (e) => {
      const target = e.target;

      const navEl = target.closest("[data-nav]");
      if (navEl) {
        navigateTo(navEl.dataset.nav);
        return;
      }

      const lbClub = target.closest("[data-lightbox-club]");
      if (lbClub) {
        e.stopPropagation();
        const club = PitchEngine.getClubById(state, lbClub.dataset.lightboxClub);
        if (club) {
          const parts = [club.abbr, club.city, club.stadium || "Estadio"].filter(Boolean);
          openLightbox({
            title: club.name,
            subtitle: parts.join(" · "),
            imgSrc: club.crest,
            fallbackText: club.abbr,
            c1: club.colorPrimary,
            c2: club.colorSecondary,
          });
        }
        return;
      }

      const lbMedia = target.closest("[data-lightbox-media]");
      if (lbMedia) {
        e.stopPropagation();
        const key = lbMedia.dataset.lightboxMedia;
        openLightbox({
          title: lbMedia.dataset.lightboxTitle || "Insignia",
          subtitle: "PitchSim · Liquid Glass",
          imgSrc: state.media[key],
          fallbackSvg: getMediaSlotFallback(key),
          c1: "#0a84ff",
          c2: "#bf5af2",
        });
        return;
      }

      const subtabEl = target.closest("[data-subtab]");
      if (subtabEl) {
        const group = subtabEl.dataset.subtab;
        const val = subtabEl.dataset.val;
        if (group === "liga") UI.ligaTab = val;
        if (group === "copa") UI.copaTab = val;
        if (group === "supercopa") UI.supercopaTab = val;
        render();
        return;
      }

      const actionEl = target.closest("[data-action]");
      if (actionEl) {
        const action = actionEl.dataset.action;

        if (action === "go-back") {
          navigateTo(UI.prevView || "clubs", { dir: "left" });
          return;
        }
        if (action === "close-modal") {
          closeModal();
          return;
        }
        if (action === "close-lightbox") {
          closeLightbox();
          return;
        }
        if (action === "seed-demo") {
          PitchEngine.seedDemoClubs(state);
          PitchEngine.saveState(state);
          render();
          return;
        }
        if (action === "start-season") {
          PitchEngine.startNewSeason(state);
          UI.selectedJornada = 0;
          UI.selectedCopaRound = 0;
          PitchEngine.saveState(state);
          render();
          return;
        }
        if (action === "select-jornada") {
          UI.selectedJornada = parseInt(actionEl.dataset.round, 10) || 0;
          render();
          return;
        }
        if (action === "select-copa-round") {
          UI.selectedCopaRound = parseInt(actionEl.dataset.round, 10) || 0;
          render();
          return;
        }
        if (action === "sim-match") {
          e.stopPropagation();
          PitchEngine.simulateMatch(state, actionEl.dataset.comp, actionEl.dataset.matchId);
          PitchEngine.saveState(state);
          render();
          return;
        }
        if (action === "sim-match-modal") {
          const comp = actionEl.dataset.comp;
          const mid = actionEl.dataset.matchId;
          PitchEngine.simulateMatch(state, comp, mid);
          PitchEngine.saveState(state);
          render();
          openH2HModal(comp, mid);
          return;
        }
        if (action === "sim-jornada") {
          const idx = parseInt(actionEl.dataset.round, 10) || 0;
          PitchEngine.simulateMatchday(state, idx);
          PitchEngine.saveState(state);
          render();
          return;
        }
        if (action === "sim-copa-round") {
          const idx = parseInt(actionEl.dataset.round, 10) || 0;
          PitchEngine.simulateCopaRound(state, idx);
          UI.selectedCopaRound = getNextUnplayedCopaRound();
          PitchEngine.saveState(state);
          render();
          return;
        }
        if (action === "finalize-season") {
          PitchEngine.finalizeSeason(state);
          UI.selectedJornada = 0;
          UI.selectedCopaRound = 0;
          PitchEngine.saveState(state);
          render();
          return;
        }
        if (action === "open-h2h") {
          openH2HModal(actionEl.dataset.comp, actionEl.dataset.matchId);
          return;
        }
        if (action === "open-club-form") {
          openClubFormModal(actionEl.dataset.clubId || null);
          return;
        }
        if (action === "open-rivalry-form") {
          openRivalryFormModal(actionEl.dataset.clubId);
          return;
        }
        if (action === "remove-rivalry") {
          e.stopPropagation();
          PitchEngine.removeRivalry(state, actionEl.dataset.rivalryId);
          PitchEngine.saveState(state);
          render();
          return;
        }
        if (action === "toggle-division") {
          PitchEngine.toggleClubDivision(state, actionEl.dataset.clubId);
          PitchEngine.saveState(state);
          render();
          return;
        }
        if (action === "clear-media") {
          state.media[actionEl.dataset.mediaKey] = null;
          PitchEngine.saveState(state);
          render();
          return;
        }
        if (action === "save-meta") {
          const l = document.getElementById("meta-liga-name");
          const c = document.getElementById("meta-copa-name");
          const s = document.getElementById("meta-supercopa-name");
          if (l && l.value.trim()) state.meta.ligaName = l.value.trim();
          if (c && c.value.trim()) state.meta.copaName = c.value.trim();
          if (s && s.value.trim()) state.meta.supercopaName = s.value.trim();
          PitchEngine.saveState(state);
          render();
          return;
        }
        if (action === "export-json") {
          const json = PitchEngine.exportStateJSON(state);
          const blob = new Blob([json], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `pitchsim-backup-T${state.seasonNumber}.json`;
          a.click();
          URL.revokeObjectURL(url);
          return;
        }
        if (action === "reset-all") {
          if (window.confirm("¿Seguro que quieres borrar toda la liga, clubes e historial?")) {
            state = PitchEngine.resetState();
            UI.selectedJornada = 0;
            UI.selectedCopaRound = 0;
            navigateTo("liga");
          }
          return;
        }
      }

      const openClubEl = target.closest("[data-open-club]");
      if (openClubEl) {
        closeModal();
        navigateTo("club-profile", { clubId: openClubEl.dataset.openClub });
      }
    });

    document.addEventListener("submit", async (e) => {
      if (e.target.id === "club-form") {
        e.preventDefault();
        const form = e.target;
        const fd = new FormData(form);
        const clubId = form.dataset.clubId;
        const fileInput = form.querySelector('input[name="crestFile"]');
        let crestData = undefined;

        if (fileInput && fileInput.files && fileInput.files[0]) {
          try {
            crestData = await readImageAsDataURL(fileInput.files[0], 320);
          } catch (err) {
            alert(err.message);
            return;
          }
        }

        const payload = {
          name: String(fd.get("name") || "").trim(),
          abbr: String(fd.get("abbr") || "").trim().toUpperCase(),
          city: String(fd.get("city") || "").trim(),
          stadium: String(fd.get("stadium") || "").trim() || "Estadio Municipal",
          capacity: Math.max(3000, parseInt(fd.get("capacity"), 10) || 25000),
          colorPrimary: fd.get("colorPrimary") || "#0a84ff",
          colorSecondary: fd.get("colorSecondary") || "#1c1c28",
          founded: parseInt(fd.get("founded"), 10) || 2027,
        };
        if (crestData !== undefined) payload.crest = crestData;

        if (clubId) {
          PitchEngine.updateClub(state, clubId, payload);
        } else {
          payload.inLeague = fd.get("inLeague") !== "false";
          PitchEngine.createClub(state, payload);
        }

        PitchEngine.saveState(state);
        closeModal();
        render();
      } else if (e.target.id === "rivalry-form") {
        e.preventDefault();
        const form = e.target;
        const fd = new FormData(form);
        PitchEngine.addRivalry(state, form.dataset.clubA, fd.get("clubB"), String(fd.get("name") || "").trim());
        PitchEngine.saveState(state);
        closeModal();
        render();
      }
    });

    document.addEventListener("change", async (e) => {
      const mediaKey = e.target.dataset && e.target.dataset.mediaUpload;
      if (mediaKey && e.target.files && e.target.files[0]) {
        try {
          state.media[mediaKey] = await readImageAsDataURL(e.target.files[0], 384);
          PitchEngine.saveState(state);
          render();
        } catch (err) {
          alert(err.message);
        }
        return;
      }

      if (e.target.id === "import-json-input" && e.target.files && e.target.files[0]) {
        const reader = new FileReader();
        reader.onload = () => {
          try {
            state = PitchEngine.importStateJSON(reader.result);
            PitchEngine.saveState(state);
            UI.selectedJornada = getNextUnplayedJornada();
            UI.selectedCopaRound = getNextUnplayedCopaRound();
            navigateTo("liga");
          } catch (err) {
            alert("Archivo JSON inválido: " + err.message);
          }
        };
        reader.readAsText(e.target.files[0]);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Bootstrap & Diagnostic Guard
     ------------------------------------------------------------------------ */

  function showBootError(msg) {
    const target = document.getElementById("main-content") || document.body;
    target.innerHTML = `
      <div class="glass-surface onboarding-card" style="margin:20px 16px;text-align:left">
        <div class="badge-tag" style="background:rgba(255,69,58,0.25);color:#ff453a">Error de carga</div>
        <h3 style="margin:10px 0 6px">Falta sincronizar un archivo</h3>
        <p style="margin:0;font-size:13px;color:var(--text-soft);line-height:1.5">${esc(msg)}</p>
      </div>
    `;
  }

  function init() {
    els = {
      topBarLeft: document.getElementById("top-bar-left"),
      navBtn: document.getElementById("nav-pill-btn"),
      navPillIcon: document.getElementById("nav-pill-icon"),
      navPillLabel: document.getElementById("nav-pill-label"),
      navBackdrop: document.getElementById("nav-backdrop"),
      navPopover: document.getElementById("nav-popover"),
      navIndicator: document.getElementById("nav-glass-indicator"),
      navList: document.getElementById("nav-popover-list"),
      headerEmblem: document.getElementById("header-brand-emblem"),
      headerTitle: document.getElementById("header-title"),
      headerSubtitle: document.getElementById("header-subtitle"),
      mainContent: document.getElementById("main-content"),
      modalOverlay: document.getElementById("modal-overlay"),
      modalSheet: document.getElementById("modal-sheet"),
      lightboxOverlay: document.getElementById("lightbox-overlay"),
      lightboxContent: document.getElementById("lightbox-content"),
    };

    const missingIds = Object.keys(els).filter((k) => !els[k]);
    if (missingIds.length) {
      showBootError(`Tu index.html no coincide con app.js (faltan elementos: ${missingIds.join(", ")}).`);
      return;
    }

    if (!window.PitchEngine || typeof window.PitchEngine.loadState !== "function") {
      showBootError("No se encontró window.PitchEngine. Revisa que engine.js esté actualizado y cargado antes de app.js en index.html.");
      return;
    }

    state = PitchEngine.loadState();
    UI.selectedJornada = getNextUnplayedJornada();
    UI.selectedCopaRound = getNextUnplayedCopaRound();
    bindEvents();
    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();