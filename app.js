(() => {
  const STORAGE_KEY = "pitchsim_state_v1";

  let state = loadState();
  let currentTab = "jornada";
  let viewingClubId = null;
  let selectedLeagueMatchday = null;
  let selectedCupRound = null;

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = PitchEngine.ensureStateUpgraded(JSON.parse(raw));
        saveState(parsed);
        return parsed;
      }
    } catch (e) {
      console.warn("No se pudo leer el estado guardado:", e);
    }
    const fresh = PitchEngine.createInitialState();
    saveState(fresh);
    return fresh;
  }

  function saveState(s = state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    } catch (e) {
      alert("Espacio local lleno. Reduce el tamaño de los escudos o exporta un respaldo JSON.");
    }
  }

  function badgeHTML(club, size = "md", extraClass = "", dataAttr = "") {
    const bg = `linear-gradient(135deg, ${club.color1} 0%, ${club.color1} 50%, ${club.color2} 50%, ${club.color2} 100%)`;
    const cls = `club-badge ${size} ${extraClass}`.trim();
    if (club.crest) {
      return `<div class="${cls}" style="background:${bg}" ${dataAttr}><img src="${club.crest}" alt="${esc(club.abbr)}" /></div>`;
    }
    return `<div class="${cls}" style="background:${bg}" ${dataAttr}></div>`;
  }

  // Lightbox pantalla completa para escudos y banderas
  function openCrestFullscreen(item) {
    let overlay = document.getElementById("lightbox-overlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "lightbox-overlay";
      overlay.className = "lightbox-overlay hidden";
      document.body.appendChild(overlay);
    }

    overlay.innerHTML = `
      ${badgeHTML(item, "xl")}
      <h2 class="lightbox-title">${esc(item.name || "")}</h2>
      ${item.subtitle ? `<p class="lightbox-sub">${esc(item.subtitle)}</p>` : ""}
      <button class="glass-pill" id="lightbox-close">Cerrar</button>
    `;
    overlay.classList.remove("hidden");

    const close = () => overlay.classList.add("hidden");
    overlay.onclick = (e) => {
      if (e.target === overlay || e.target.id === "lightbox-close") close();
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

  function hexToRgba(hex, alpha) {
    const clean = (hex || "#333333").replace("#", "");
    const n = parseInt(clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  }

  function findMatchById(competition, matchId) {
    if (competition === "league") {
      if (state.season.titlePlayoff && state.season.titlePlayoff.id === matchId) {
        return { match: state.season.titlePlayoff, extraLabel: "Desempate Título · Neutral" };
      }
      for (const md of state.season.leagueFixtures) {
        const m = md.matches.find((x) => x.id === matchId);
        if (m) return { match: m, extraLabel: `Liga · Jornada ${md.matchday}` };
      }
    } else {
      const roundNames = { prelim: "Preliminar", r16: "Octavos", qf: "Cuartos", sf: "Semifinales", final: "Final" };
      const rounds = state.season.cup.rounds;
      for (const rk of Object.keys(rounds)) {
        for (const tie of rounds[rk]) {
          const m = tie.matches.find((x) => x.id === matchId);
          if (m) {
            const lbl = m.replayNumber > 0
              ? `Copa · ${roundNames[rk]} · Replay ${m.replayNumber}`
              : `Copa · ${roundNames[rk]}`;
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
    const rivalry = PitchEngine.getRivalry(state, match.homeId, match.awayId);
    const h2h = PitchEngine.getH2H(state, match.homeId, match.awayId);

    const bgStyle = `background: linear-gradient(90deg, ${hexToRgba(home.color1, 0.28)} 0%, rgba(26,26,30,0.88) 38%, rgba(26,26,30,0.88) 62%, ${hexToRgba(away.color1, 0.28)} 100%);`;
    const score = match.played ? `${match.homeGoals} - ${match.awayGoals}` : "vs";

    let statusBadge = `<button type="button" class="match-status sim-cta" data-quick-sim="1" data-sim-comp="${competition}" data-sim-id="${match.id}">Simular</button>`;
    if (match.played) {
      statusBadge = `<span class="match-status">${esc(extraLabel || "Final")}</span>`;
    } else if (extraLabel) {
      statusBadge = `<button type="button" class="match-status replay-tag" data-quick-sim="1" data-sim-comp="${competition}" data-sim-id="${match.id}">${esc(extraLabel)} · Simular</button>`;
    }

    const h2hSummary = h2h.played > 0
      ? `H2H: ${h2h.played} PJ · ${esc(home.abbr)} ${h2h.aWins}-${h2h.draws}E-${h2h.bWins} ${esc(away.abbr)}`
      : `Primer enfrentamiento oficial`;

    return `
      <article class="match-card ${match.played ? "played" : ""} ${rivalry ? "rivalry-card" : ""}" style="${bgStyle}"
        data-preview-comp="${competition}" data-preview-id="${match.id}">
        ${rivalry ? `<div class="rivalry-banner">★ ${esc(rivalry.name)}</div>` : ""}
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
          <span>${h2hSummary}</span>
          <span class="match-h2h-cta">Previa ›</span>
        </div>
      </article>`;
  }

  // Vista Previa con Cara a Cara (H2H) completo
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

    const heroBg = `background: linear-gradient(90deg, ${hexToRgba(home.color1, 0.34)} 0%, rgba(24,24,28,0.9) 42%, rgba(24,24,28,0.9) 58%, ${hexToRgba(away.color1, 0.34)} 100%);`;
    const total = h2h.played || 1;
    const pHome = h2h.played ? (h2h.aWins / total) * 100 : 33.3;
    const pDraw = h2h.played ? (h2h.draws / total) * 100 : 33.4;
    const pAway = h2h.played ? (h2h.bWins / total) * 100 : 33.3;

    let recentHTML = "";
    if (!h2h.recent.length) {
      recentHTML = `<div style="font-size:12px;color:var(--text-dim);text-align:center;padding:8px 0;">Aún no han disputado partidos entre sí.</div>`;
    } else {
      h2h.recent.slice(0, 6).forEach((rec) => {
        const rh = clubs[rec.homeId] || { abbr: "???" };
        const ra = clubs[rec.awayId] || { abbr: "???" };
        recentHTML += `
          <div class="h2h-recent-item">
            <span style="color:var(--text-dim);">T${rec.season} · ${esc(rec.label)}</span>
            <strong>${esc(rh.abbr)} ${rec.homeGoals} - ${rec.awayGoals} ${esc(ra.abbr)}</strong>
          </div>`;
      });
    }

    sheet.innerHTML = `
      <div class="modal-header">
        <div>
          <h3>${rivalry ? `★ ${esc(rivalry.name)}` : "Vista Previa · Cara a Cara"}</h3>
          <div style="font-size:12px;color:var(--text-dim);margin-top:2px;">${esc(extraLabel)}${match.neutral ? " · Sede Neutral" : ""}</div>
        </div>
        <button class="glass-pill" id="modal-close">Cerrar</button>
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
          <div>
            <strong>${h2h.aWins}</strong>
            <span>Victorias ${esc(home.abbr)}</span>
          </div>
          <div>
            <strong>${h2h.draws}</strong>
            <span>Empates</span>
          </div>
          <div>
            <strong>${h2h.bWins}</strong>
            <span>Victorias ${esc(away.abbr)}</span>
          </div>
        </div>

        <div class="h2h-goals-grid">
          <div class="glass-surface" style="padding:10px;border-radius:12px;text-align:center;">
            <div style="font-size:11px;color:var(--text-dim);">${esc(home.abbr)}</div>
            <div style="font-size:14px;font-weight:700;margin-top:3px;">${h2h.aGoalsFor} GF · ${h2h.aGoalsAgainst} GC</div>
          </div>
          <div class="glass-surface" style="padding:10px;border-radius:12px;text-align:center;">
            <div style="font-size:11px;color:var(--text-dim);">${esc(away.abbr)}</div>
            <div style="font-size:14px;font-weight:700;margin-top:3px;">${h2h.bGoalsFor} GF · ${h2h.bGoalsAgainst} GC</div>
          </div>
        </div>
      </div>

      <div class="section-label">Últimos encuentros</div>
      <div style="margin-bottom:14px;">${recentHTML}</div>

      ${!match.played ? `
        <button class="glass-pill primary" id="btn-sim-from-preview" style="width:100%;justify-content:center;padding:12px;">
          Simular partido ahora
        </button>` : ""}
    `;

    document.getElementById("modal-close").onclick = () => overlay.classList.add("hidden");
    sheet.querySelectorAll("[data-zoom-club]").forEach((el) => {
      el.onclick = () => {
        const c = clubs[el.dataset.zoomClub];
        if (c) openCrestFullscreen({ ...c, subtitle: `${c.abbr} · Fundado ${c.founded}` });
      };
    });

    const simBtn = document.getElementById("btn-sim-from-preview");
    if (simBtn) {
      simBtn.onclick = () => {
        PitchEngine.simulateSingleMatch(state, competition, matchId);
        saveState();
        render();
        openMatchPreviewModal(competition, matchId);
      };
    }
  }

  function render() {
    const left = document.getElementById("top-bar-left");
    const right = document.getElementById("top-bar-right");
    const title = document.getElementById("header-title");
    const subtitle = document.getElementById("header-subtitle");
    const main = document.getElementById("main-content");

    left.innerHTML = "";
    right.innerHTML = "";

    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === currentTab);
    });

    if (viewingClubId) {
      renderClubProfile(title, subtitle, left, right, main);
      return;
    }

    if (currentTab === "jornada") renderJornada(title, subtitle, left, right, main);
    else if (currentTab === "copa") renderCopa(title, subtitle, left, right, main);
    else if (currentTab === "tabla") renderTabla(title, subtitle, left, right, main);
    else if (currentTab === "clubes") renderClubes(title, subtitle, left, right, main);
    else if (currentTab === "historial") renderHistorial(title, subtitle, left, right, main);
  }

  function renderJornada(title, subtitle, left, right, main) {
    const stage = PitchEngine.getCurrentStage(state);
    title.textContent = state.awaitingNextSeason ? "Temporada Finalizada" : stage.label;
    subtitle.textContent = `Temporada ${state.seasonNumber} · Año ${state.cycleYear}/5`;

    let html = "";

    if (state.awaitingNextSeason) {
      const last = state.history[0];
      html += `
        <div class="glass-surface action-bar" style="flex-direction:column;align-items:stretch;gap:12px;">
          <div class="action-meta">
            <strong>Temporada ${last.season} completada</strong>
            Liga: ${esc(last.leagueChamp)} · Copa: ${esc(last.cupChamp)}
            ${last.isDouble ? " · ¡DOBLETE!" : ""}
            ${last.calibrated ? " · Calibración de 5 años aplicada" : ""}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="glass-pill" id="btn-choose-league">Elegir 20 clubes</button>
            <button class="glass-pill primary" id="btn-next-season" style="flex:1;justify-content:center;">Iniciar Temporada ${state.seasonNumber + 1}</button>
          </div>
        </div>`;
    } else {
      const isLeague = stage.type === "league";
      let pendingCount = 0;
      if (isLeague) {
        const md = state.season.leagueFixtures[stage.matchday - 1];
        pendingCount = md.matches.filter((m) => !m.played).length;
        if (stage.matchday === 38 && state.season.titlePlayoff && !state.season.titlePlayoff.played) pendingCount++;
      } else {
        const ties = state.season.cup.rounds[stage.roundKey];
        pendingCount = ties.filter((t) => !t.winnerId).length;
      }

      html += `
        <div class="glass-surface action-bar">
          <div class="action-meta">
            <strong>${esc(stage.label)}</strong>
            ${pendingCount} pendiente(s) · Toca tarjeta para previa H2H
          </div>
          <button class="glass-pill primary" id="btn-sim-stage">
            ${pendingCount === (isLeague ? 10 : state.season.cup.rounds[stage.roundKey].length) ? "Simular todo" : "Simular restantes"}
          </button>
        </div>`;

      if (isLeague) {
        const md = state.season.leagueFixtures[stage.matchday - 1];
        html += `<div class="match-list">`;
        if (stage.matchday === 38 && state.season.titlePlayoff) {
          html += matchCardHTML(state.season.titlePlayoff, "league", "Desempate Título · Neutral");
        }
        md.matches.forEach((m) => { html += matchCardHTML(m, "league"); });
        html += `</div>`;
      } else {
        const ties = state.season.cup.rounds[stage.roundKey];
        html += `<div class="match-list">`;
        ties.forEach((tie) => {
          const latest = tie.matches[tie.matches.length - 1];
          const tag = latest.replayNumber > 0 ? `Replay ${latest.replayNumber}` : (latest.neutral ? "Sede Neutral" : "");
          html += matchCardHTML(latest, "cup", tag);
        });
        html += `</div>`;
      }
    }

    const activeMd = selectedLeagueMatchday || (stage && stage.type === "league" ? stage.matchday : 38);
    html += `<div class="section-label">Explorar Jornadas de Liga</div>`;
    html += `<div class="pill-nav-row">`;
    for (let i = 1; i <= 38; i++) {
      html += `<button class="pill-nav-btn ${i === activeMd ? "active" : ""}" data-browse-md="${i}">J${i}</button>`;
    }
    html += `</div>`;

    if (selectedLeagueMatchday) {
      const mdObj = state.season.leagueFixtures[selectedLeagueMatchday - 1];
      html += `<div class="match-list">`;
      mdObj.matches.forEach((m) => { html += matchCardHTML(m, "league"); });
      html += `</div>`;
    }

    main.innerHTML = html;

    const simBtn = document.getElementById("btn-sim-stage");
    if (simBtn) simBtn.onclick = () => {
      PitchEngine.simulateCurrentStageRemaining(state);
      selectedLeagueMatchday = null;
      saveState();
      render();
    };

    const nextBtn = document.getElementById("btn-next-season");
    if (nextBtn) nextBtn.onclick = () => {
      PitchEngine.startNextSeason(state);
      selectedLeagueMatchday = null;
      saveState();
      render();
    };

    const chooseBtn = document.getElementById("btn-choose-league");
    if (chooseBtn) chooseBtn.onclick = () => openLeagueSelectorModal();

    bindMatchCardClicks(main);
    main.querySelectorAll("[data-browse-md]").forEach((btn) => {
      btn.onclick = () => {
        selectedLeagueMatchday = Number(btn.dataset.browseMd);
        render();
      };
    });
  }

  function renderCopa(title, subtitle, left, right, main) {
    title.textContent = "Copa Clásica";
    subtitle.textContent = `Temporada ${state.seasonNumber} · Replays infinitos`;

    const roundLabels = [
      { key: "prelim", name: "Preliminar" },
      { key: "r16", name: "Octavos" },
      { key: "qf", name: "Cuartos" },
      { key: "sf", name: "Semifinales" },
      { key: "final", name: "Final" }
    ];

    const cup = state.season.cup;
    if (!selectedCupRound) {
      const available = roundLabels.filter((r) => cup.rounds[r.key].length > 0);
      selectedCupRound = available.length ? available[available.length - 1].key : "prelim";
    }

    let html = `<div class="pill-nav-row">`;
    roundLabels.forEach((r) => {
      const hasData = cup.rounds[r.key].length > 0;
      html += `<button class="pill-nav-btn ${selectedCupRound === r.key ? "active" : ""}" data-cup-round="${r.key}" ${hasData ? "" : 'style="opacity:0.4"'}>${r.name}</button>`;
    });
    html += `</div>`;

    const ties = cup.rounds[selectedCupRound] || [];
    if (!ties.length) {
      html += `<div class="glass-surface history-card" style="text-align:center;color:var(--text-dim);">Esta ronda se sorteará al azar al completarse la fase anterior.</div>`;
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

    main.innerHTML = html;
    bindMatchCardClicks(main);
    main.querySelectorAll("[data-cup-round]").forEach((btn) => {
      btn.onclick = () => {
        selectedCupRound = btn.dataset.cupRound;
        render();
      };
    });
  }

  function renderTabla(title, subtitle, left, right, main) {
    title.textContent = "Tabla de Liga";
    subtitle.textContent = `Temporada ${state.seasonNumber} · 20 clubes`;

    const table = PitchEngine.computeStandings(state);
    const clubs = PitchEngine.getClubsMap(state);

    let rows = "";
    table.forEach((row, idx) => {
      const pos = idx + 1;
      const club = clubs[row.clubId];
      const zoneClass = pos <= 10 ? "zone-top" : "zone-bottom";
      rows += `
        <tr class="${zoneClass}" data-open-club="${club.id}">
          <td>${pos}</td>
          <td class="col-club">
            <div class="table-club-cell">
              ${badgeHTML(club, "sm")}
              <strong>${esc(club.abbr)}</strong>
            </div>
          </td>
          <td>${row.played}</td>
          <td>${row.won}</td>
          <td>${row.drawn}</td>
          <td>${row.lost}</td>
          <td>${row.gd > 0 ? `+${row.gd}` : row.gd}</td>
          <td class="pts-cell">${row.pts}</td>
        </tr>`;
    });

    main.innerHTML = `
      <div class="glass-surface table-card">
        <table class="standings-table">
          <thead>
            <tr>
              <th>#</th>
              <th class="col-club">Club</th>
              <th>PJ</th><th>G</th><th>E</th><th>P</th><th>DG</th><th>PTS</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div style="margin-top:10px;font-size:12px;color:var(--text-dim);padding:0 6px;">
        Verde (1.º–10.º): aumento de media (+5 a +1). Rojo (11.º–20.º): baja de media (−1 a −5).
      </div>`;

    main.querySelectorAll("[data-open-club]").forEach((tr) => {
      tr.onclick = () => { viewingClubId = tr.dataset.openClub; render(); };
    });
  }

  function renderClubes(title, subtitle, left, right, main) {
    title.textContent = "Banco de Clubes";
    subtitle.textContent = `${state.clubs.length} registrados · ${(state.rivalries || []).length} clásico(s)`;
    left.innerHTML = `<button class="glass-pill sm" id="btn-manage-rivalries">★ Clásicos</button>`;
    right.innerHTML = `<button class="glass-pill primary sm" id="btn-new-club">+ Crear</button>`;

    const activeSet = new Set(state.activeLeagueIds);
    const sorted = [...state.clubs].sort((a, b) => b.rating - a.rating);

    let html = "";
    sorted.forEach((club) => {
      const inLeague = activeSet.has(club.id);
      const exactStars = PitchEngine.formatExact(club.rating / 20);
      html += `
        <div class="glass-surface club-row" data-open-club="${club.id}">
          <div class="club-row-left">
            ${badgeHTML(club, "md")}
            <div class="club-row-info">
              <strong>${esc(club.name)}<span class="badge-tag ${inLeague ? "" : "bank"}">${inLeague ? "Liga" : "Banco"}</span></strong>
              <span>${esc(club.abbr)} · Fundado ${club.founded}</span>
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
      el.onclick = () => { viewingClubId = el.dataset.openClub; render(); };
    });
  }

  function renderClubProfile(title, subtitle, left, right, main) {
    const clubs = PitchEngine.getClubsMap(state);
    const club = clubs[viewingClubId];
    if (!club) { viewingClubId = null; render(); return; }

    title.textContent = "Perfil de Club";
    subtitle.textContent = club.abbr;
    left.innerHTML = `<button class="glass-pill sm" id="btn-back-clubs">‹ Volver</button>`;
    right.innerHTML = `<button class="glass-pill sm" id="btn-edit-club">Editar</button>`;

    const heroBg = `background: radial-gradient(circle at 30% 10%, ${hexToRgba(club.color1, 0.45)}, transparent 60%), radial-gradient(circle at 80% 30%, ${hexToRgba(club.color2, 0.32)}, transparent 65%), rgba(20,20,24,0.8);`;
    const exactRating = PitchEngine.formatExact(club.rating);
    const exactStars = PitchEngine.formatExact(club.rating / 20);

    // Clásicos de este club
    const clubRivalries = PitchEngine.getClubRivalries(state, club.id);
    let rivalriesHTML = "";
    if (!clubRivalries.length) {
      rivalriesHTML = `<div class="glass-surface history-card" style="font-size:12px;color:var(--text-dim);text-align:center;">Sin clásicos registrados todavía.</div>`;
    } else {
      clubRivalries.forEach((riv) => {
        const rivalId = riv.clubAId === club.id ? riv.clubBId : riv.clubAId;
        const rival = clubs[rivalId];
        if (!rival) return;
        const h2h = PitchEngine.getH2H(state, club.id, rival.id);
        rivalriesHTML += `
          <div class="glass-surface rivalry-item">
            <div class="rivalry-item-left" style="cursor:pointer;" data-open-rival="${rival.id}">
              ${badgeHTML(rival, "sm")}
              <div>
                <div style="font-size:13px;font-weight:700;">${esc(rival.name)}</div>
                <div style="font-size:11px;color:var(--gold);">★ ${esc(riv.name)}</div>
              </div>
            </div>
            <div style="text-align:right;font-size:11px;font-variant-numeric:tabular-nums;">
              <strong>${h2h.aWins}G - ${h2h.draws}E - ${h2h.bWins}P</strong>
              <div style="color:var(--text-dim);">${h2h.aGoalsFor} GF · ${h2h.aGoalsAgainst} GC</div>
            </div>
          </div>`;
      });
    }

    // Registro histórico de cambios de escudo y nombre
    const idHistory = club.identityHistory || [];
    let identityHTML = "";
    if (!idHistory.length) {
      identityHTML = `<div class="glass-surface history-card" style="font-size:12px;color:var(--text-dim);text-align:center;">Sin cambios de nombre o escudo registrados.</div>`;
    } else {
      idHistory.forEach((entry, idx) => {
        const prevSnap = { name: entry.prevName, abbr: entry.prevAbbr, color1: entry.prevColor1, color2: entry.prevColor2, crest: entry.prevCrest };
        const nextSnap = { name: entry.newName, abbr: entry.newAbbr, color1: entry.newColor1, color2: entry.newColor2, crest: entry.newCrest };
        identityHTML += `
          <div class="glass-surface identity-entry">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:12px;">Temporada ${entry.season}</strong>
              <span class="badge-tag bank">${esc(entry.changes.join(" · "))}</span>
            </div>
            <div class="identity-compare">
              <div class="identity-side">
                ${badgeHTML(prevSnap, "sm", "tappable", `data-hist-idx="${idx}" data-hist-side="prev"`)}
                <div>
                  <div style="font-weight:600;">${esc(entry.prevName)}</div>
                  <div style="font-size:10px;color:var(--text-dim);">${esc(entry.prevAbbr)}</div>
                </div>
              </div>
              <span class="identity-arrow">→</span>
              <div class="identity-side">
                ${badgeHTML(nextSnap, "sm", "tappable", `data-hist-idx="${idx}" data-hist-side="next"`)}
                <div>
                  <div style="font-weight:600;">${esc(entry.newName)}</div>
                  <div style="font-size:10px;color:var(--text-dim);">${esc(entry.newAbbr)}</div>
                </div>
              </div>
            </div>
          </div>`;
      });
    }

    main.innerHTML = `
      <section class="glass-surface profile-hero" style="${heroBg}">
        ${badgeHTML(club, "lg", "tappable", `id="profile-main-badge"`)}
        <div class="profile-badge-hint">Toca el escudo para verlo en pantalla completa</div>
        <h2>${esc(club.name)}</h2>
        <div class="profile-meta-pill">${esc(club.abbr)} · Fundado ${club.founded}</div>
      </section>

      <section class="glass-surface rating-card">
        <div>
          <span class="rating-big">${exactRating}</span>
          <span class="rating-denom"> / 100</span>
          <div style="font-size:12px;color:var(--text-dim);margin-top:4px;">Valoración Media</div>
        </div>
        <div class="rating-stars-col">
          ${starsHTML(club.rating)}
          <span class="rating-stars-text">${exactStars} ★</span>
        </div>
      </section>

      <div class="section-label">Palmarés</div>
      <div class="stats-grid">
        <div class="glass-surface stat-card">
          <div class="stat-card-title">Títulos de Liga</div>
          <div class="stat-card-value">${club.leagueTitles}</div>
        </div>
        <div class="glass-surface stat-card">
          <div class="stat-card-title">Subcampeonatos Liga</div>
          <div class="stat-card-value">${club.leagueRunnersUp}</div>
        </div>
        <div class="glass-surface stat-card">
          <div class="stat-card-title">Títulos de Copa</div>
          <div class="stat-card-value">${club.cupTitles}</div>
        </div>
        <div class="glass-surface stat-card">
          <div class="stat-card-title">Subcampeonatos Copa</div>
          <div class="stat-card-value">${club.cupRunnersUp}</div>
        </div>
      </div>

      <div class="glass-surface stat-wide">
        <div>
          <div class="stat-card-title">Dobletes Históricos (Liga + Copa)</div>
          <div class="stat-card-value">${club.doubles}</div>
        </div>
        <div style="font-size:28px;">🏆</div>
      </div>

      <div class="section-header-row">
        <span class="section-label">Clásicos y Rivalidades</span>
        <button class="glass-pill sm" id="btn-add-club-rivalry">+ Clásico</button>
      </div>
      ${rivalriesHTML}

      <div class="section-label">Historial de Escudo y Nombre</div>
      ${identityHTML}
    `;

    document.getElementById("btn-back-clubs").onclick = () => { viewingClubId = null; render(); };
    document.getElementById("btn-edit-club").onclick = () => openClubModal(club);
    document.getElementById("btn-add-club-rivalry").onclick = () => openRivalriesModal(club.id);

    document.getElementById("profile-main-badge").onclick = () => {
      openCrestFullscreen({ ...club, subtitle: `${club.abbr} · Fundado ${club.founded}` });
    };

    main.querySelectorAll("[data-open-rival]").forEach((el) => {
      el.onclick = () => { viewingClubId = el.dataset.openRival; render(); };
    });

    main.querySelectorAll("[data-hist-idx]").forEach((el) => {
      el.onclick = () => {
        const entry = idHistory[Number(el.dataset.histIdx)];
        const isPrev = el.dataset.histSide === "prev";
        openCrestFullscreen({
          name: isPrev ? entry.prevName : entry.newName,
          abbr: isPrev ? entry.prevAbbr : entry.newAbbr,
          color1: isPrev ? entry.prevColor1 : entry.newColor1,
          color2: isPrev ? entry.prevColor2 : entry.newColor2,
          crest: isPrev ? entry.prevCrest : entry.newCrest,
          subtitle: isPrev ? `Escudo anterior · Antes de Temp. ${entry.season}` : `Escudo actualizado · Temp. ${entry.season}`
        });
      };
    });
  }

  function renderHistorial(title, subtitle, left, right, main) {
    title.textContent = "Historial";
    subtitle.textContent = `${state.history.length} temporada(s) completadas`;

    const rec = state.longestReplayRecord;
    let html = `
      <div class="glass-surface history-card">
        <div class="stat-card-title">Récord de Replays en Copa</div>
        ${rec
          ? `<div style="margin-top:6px;font-weight:700;font-size:15px;">${rec.replays} replay(s) · Temp. ${rec.season}</div>
             <div style="font-size:12px;color:var(--text-dim);margin-top:2px;">${esc(rec.clubA)} vs ${esc(rec.clubB)} (${esc(rec.roundKey.toUpperCase())})</div>`
          : `<div style="margin-top:6px;font-size:13px;color:var(--text-dim);">Aún no ha habido replays en Copa.</div>`}
      </div>

      <div style="display:flex;gap:8px;margin-bottom:14px;">
        <button class="glass-pill" id="btn-export-json" style="flex:1;justify-content:center;">Exportar respaldo</button>
        <button class="glass-pill" id="btn-import-json" style="flex:1;justify-content:center;">Importar respaldo</button>
        <input type="file" id="import-file" accept=".json" style="display:none" />
      </div>
      <div class="section-label">Campeones por Temporada</div>`;

    if (!state.history.length) {
      html += `<div class="glass-surface history-card" style="color:var(--text-dim);text-align:center;">Completa tu primera temporada para registrar campeones y dobletes.</div>`;
    } else {
      state.history.forEach((h) => {
        html += `
          <div class="glass-surface history-card">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong>Temporada ${h.season}</strong>
              ${h.isDouble ? `<span class="badge-tag">Doblete</span>` : ""}
            </div>
            <div class="history-row"><span>Liga</span><strong>${esc(h.leagueChamp)}</strong></div>
            <div class="history-row"><span style="color:var(--text-dim);">Subcampeón Liga</span><span>${esc(h.leagueRunner)}</span></div>
            <div class="history-row"><span>Copa</span><strong>${esc(h.cupChamp)}</strong></div>
            <div class="history-row"><span style="color:var(--text-dim);">Subcampeón Copa</span><span>${esc(h.cupRunner)}</span></div>
          </div>`;
      });
    }

    main.innerHTML = html;

    document.getElementById("btn-export-json").onclick = () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pitchsim-temp-${state.seasonNumber}.json`;
      a.click();
      URL.revokeObjectURL(url);
    };

    const fileInput = document.getElementById("import-file");
    document.getElementById("btn-import-json").onclick = () => fileInput.click();
    fileInput.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (parsed && parsed.clubs && parsed.season) {
            state = PitchEngine.ensureStateUpgraded(parsed);
            saveState();
            render();
          }
        } catch {
          alert("Archivo de respaldo no válido.");
        }
      };
      reader.readAsText(file);
    };
  }

  function bindMatchCardClicks(container) {
    // Botón rápido "Simular" dentro de la tarjeta
    container.querySelectorAll("[data-quick-sim]").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        PitchEngine.simulateSingleMatch(state, btn.dataset.simComp, btn.dataset.simId);
        saveState();
        render();
      };
    });

    // Tocar la tarjeta abre la Vista Previa Cara a Cara (H2H)
    container.querySelectorAll("[data-preview-id]").forEach((card) => {
      card.onclick = () => {
        openMatchPreviewModal(card.dataset.previewComp, card.dataset.previewId);
      };
    });
  }

  // Modal de gestión de Clásicos
  function openRivalriesModal(preselectClubId = null) {
    const overlay = document.getElementById("modal-overlay");
    const sheet = document.getElementById("modal-sheet");
    overlay.classList.remove("hidden");

    const clubs = PitchEngine.getClubsMap(state);
    const sortedClubs = [...state.clubs].sort((a, b) => a.name.localeCompare(b.name));

    const optionsHTML = (selectedId) =>
      sortedClubs.map((c) => `<option value="${c.id}" ${c.id === selectedId ? "selected" : ""}>${esc(c.name)} (${esc(c.abbr)})</option>`).join("");

    const defaultA = preselectClubId || (sortedClubs[0] && sortedClubs[0].id);
    const defaultB = (sortedClubs.find((c) => c.id !== defaultA) || sortedClubs[0]).id;

    let listHTML = "";
    if (!(state.rivalries || []).length) {
      listHTML = `<div style="font-size:12px;color:var(--text-dim);text-align:center;padding:10px 0;">Aún no has creado ningún clásico.</div>`;
    } else {
      state.rivalries.forEach((riv) => {
        const a = clubs[riv.clubAId];
        const b = clubs[riv.clubBId];
        if (!a || !b) return;
        listHTML += `
          <div class="glass-surface rivalry-item">
            <div class="rivalry-item-left">
              ${badgeHTML(a, "xs")}
              ${badgeHTML(b, "xs")}
              <div>
                <div style="font-size:13px;font-weight:700;">${esc(a.abbr)} vs ${esc(b.abbr)}</div>
                <div style="font-size:11px;color:var(--gold);">★ ${esc(riv.name)}</div>
              </div>
            </div>
            <button class="glass-pill danger sm" data-del-riv="${riv.id}">Quitar</button>
          </div>`;
      });
    }

    sheet.innerHTML = `
      <div class="modal-header">
        <h3>★ Clásicos y Rivalidades</h3>
        <button class="glass-pill" id="modal-close">Cerrar</button>
      </div>
      <form id="rivalry-form" style="margin-bottom:16px;">
        <div class="form-group">
          <label>Nombre del Clásico</label>
          <input class="form-input" id="r-name" placeholder="Ej. Clásico de Agapito" value="" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Club A</label>
            <select class="form-input" id="r-club-a">${optionsHTML(defaultA)}</select>
          </div>
          <div class="form-group">
            <label>Club B</label>
            <select class="form-input" id="r-club-b">${optionsHTML(defaultB)}</select>
          </div>
        </div>
        <button type="submit" class="glass-pill primary" style="width:100%;justify-content:center;padding:11px;">
          Guardar Clásico
        </button>
      </form>
      <div class="section-label">Clásicos activos</div>
      <div>${listHTML}</div>
    `;

    document.getElementById("modal-close").onclick = () => overlay.classList.add("hidden");

    document.getElementById("rivalry-form").onsubmit = (e) => {
      e.preventDefault();
      const aId = document.getElementById("r-club-a").value;
      const bId = document.getElementById("r-club-b").value;
      const name = document.getElementById("r-name").value.trim();
      if (aId === bId) {
        alert("Elige dos clubes distintos para crear un clásico.");
        return;
      }
      PitchEngine.addRivalry(state, aId, bId, name);
      saveState();
      render();
      openRivalriesModal(preselectClubId);
    };

    sheet.querySelectorAll("[data-del-riv]").forEach((btn) => {
      btn.onclick = () => {
        PitchEngine.removeRivalry(state, btn.dataset.delRiv);
        saveState();
        render();
        openRivalriesModal(preselectClubId);
      };
    });
  }

  // Modal de Crear / Editar Club (registra cambios de nombre y escudo)
  function openClubModal(club) {
    const isEdit = Boolean(club);
    let crestDataUrl = club ? club.crest : null;

    const overlay = document.getElementById("modal-overlay");
    const sheet = document.getElementById("modal-sheet");
    overlay.classList.remove("hidden");

    sheet.innerHTML = `
      <div class="modal-header">
        <h3>${isEdit ? "Editar Club" : "Nuevo Club"}</h3>
        <button class="glass-pill" id="modal-close">Cerrar</button>
      </div>
      <form id="club-form">
        <div class="form-group">
          <label>Nombre completo</label>
          <input class="form-input" id="f-name" required value="${club ? esc(club.name) : ""}" placeholder="Ej. Agapito's Force" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Abreviación (3 a 4 letras)</label>
            <input class="form-input" id="f-abbr" required minlength="3" maxlength="4" style="text-transform:uppercase" value="${club ? esc(club.abbr) : ""}" placeholder="AGP" />
          </div>
          <div class="form-group">
            <label>Año de fundación</label>
            <input class="form-input" id="f-founded" type="number" min="1850" max="2030" required value="${club ? club.founded : 2000}" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Color 1 (Diagonal)</label>
            <div class="color-picker-wrap">
              <input type="color" id="f-c1" value="${club ? club.color1 : "#0B8A4A"}" />
              <span style="font-size:12px;color:var(--text-dim);">Principal</span>
            </div>
          </div>
          <div class="form-group">
            <label>Color 2 (Diagonal)</label>
            <div class="color-picker-wrap">
              <input type="color" id="f-c2" value="${club ? club.color2 : "#F7D117"}" />
              <span style="font-size:12px;color:var(--text-dim);">Secundario</span>
            </div>
          </div>
        </div>
        ${!isEdit ? `
        <div class="form-group">
          <label>Valoración inicial (1 a 95)</label>
          <input class="form-input" id="f-rating" type="number" step="any" min="1" max="95" required value="72" />
        </div>` : ""}
        <div class="form-group">
          <label>Escudo (opcional, puedes cargarlo cuando quieras)</label>
          <input class="form-input" id="f-crest" type="file" accept="image/*" />
          ${crestDataUrl ? `<button type="button" class="glass-pill" id="btn-remove-crest" style="margin-top:8px;">Quitar escudo y usar bandera diagonal</button>` : ""}
        </div>
        <button type="submit" class="glass-pill primary" style="width:100%;justify-content:center;padding:12px;margin-top:8px;">
          ${isEdit ? "Guardar cambios" : "Crear en Banco de Clubes"}
        </button>
      </form>`;

    document.getElementById("modal-close").onclick = () => overlay.classList.add("hidden");
    const rmBtn = document.getElementById("btn-remove-crest");
    if (rmBtn) rmBtn.onclick = () => { crestDataUrl = null; rmBtn.remove(); };

    document.getElementById("f-crest").onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      compressCrestImage(file, (dataUrl) => { crestDataUrl = dataUrl; });
    };

    document.getElementById("club-form").onsubmit = (e) => {
      e.preventDefault();
      const name = document.getElementById("f-name").value.trim();
      const abbr = document.getElementById("f-abbr").value.trim().toUpperCase();
      const founded = Number(document.getElementById("f-founded").value);
      const color1 = document.getElementById("f-c1").value;
      const color2 = document.getElementById("f-c2").value;

      if (isEdit) {
        const changes = [];
        if (name !== club.name || abbr !== club.abbr) changes.push("Nombre");
        if (crestDataUrl !== club.crest) changes.push("Escudo");

        if (changes.length > 0) {
          if (!Array.isArray(club.identityHistory)) club.identityHistory = [];
          club.identityHistory.unshift({
            season: state.seasonNumber,
            changes,
            prevName: club.name,
            newName: name,
            prevAbbr: club.abbr,
            newAbbr: abbr,
            prevCrest: club.crest,
            newCrest: crestDataUrl,
            prevColor1: club.color1,
            prevColor2: club.color2,
            newColor1: color1,
            newColor2: color2
          });
        }

        club.name = name;
        club.abbr = abbr;
        club.founded = founded;
        club.color1 = color1;
        club.color2 = color2;
        club.crest = crestDataUrl;
      } else {
        const rating = Number(document.getElementById("f-rating").value);
        const created = PitchEngine.createClub({ name, abbr, founded, color1, color2, rating, crest: crestDataUrl });
        state.clubs.push(created);
      }

      saveState();
      overlay.classList.add("hidden");
      render();
    };
  }

  function openLeagueSelectorModal() {
    const overlay = document.getElementById("modal-overlay");
    const sheet = document.getElementById("modal-sheet");
    overlay.classList.remove("hidden");

    const selected = new Set(state.activeLeagueIds);

    function drawList() {
      let rows = "";
      state.clubs.forEach((c) => {
        const checked = selected.has(c.id);
        rows += `
          <label class="club-row glass-surface" style="margin-bottom:6px;">
            <div class="club-row-left">
              ${badgeHTML(c, "sm")}
              <span><strong>${esc(c.name)}</strong> (${esc(c.abbr)})</span>
            </div>
            <input type="checkbox" data-pick-club="${c.id}" ${checked ? "checked" : ""} />
          </label>`;
      });

      sheet.innerHTML = `
        <div class="modal-header">
          <h3>Elegir 20 clubes (${selected.size}/20)</h3>
          <button class="glass-pill" id="modal-close">Cerrar</button>
        </div>
        <div>${rows}</div>
        <button class="glass-pill primary" id="btn-save-picks" style="width:100%;justify-content:center;padding:12px;margin-top:10px;" ${selected.size !== 20 ? "disabled" : ""}>
          Confirmar 20 clubes
        </button>`;

      document.getElementById("modal-close").onclick = () => overlay.classList.add("hidden");
      sheet.querySelectorAll("[data-pick-club]").forEach((cb) => {
        cb.onchange = () => {
          if (cb.checked) selected.add(cb.dataset.pickClub);
          else selected.delete(cb.dataset.pickClub);
          drawList();
        };
      });
      document.getElementById("btn-save-picks").onclick = () => {
        if (selected.size !== 20) return;
        state.activeLeagueIds = [...selected];
        saveState();
        overlay.classList.add("hidden");
        render();
      };
    }

    drawList();
  }

  // Comprime escudos a 384x384 para mantener nitidez en pantalla completa sin saturar localStorage
  function compressCrestImage(file, cb) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const size = 384;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const ratio = Math.min(size / img.width, size / img.height);
        const w = img.width * ratio;
        const h = img.height * ratio;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        cb(canvas.toDataURL("image/png"));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  // Cerrar modal tocando el fondo borroso
  document.getElementById("modal-overlay").onclick = (e) => {
    if (e.target.id === "modal-overlay") e.target.classList.add("hidden");
  };

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.onclick = () => {
      currentTab = btn.dataset.tab;
      viewingClubId = null;
      selectedLeagueMatchday = null;
      render();
    };
  });

  render();
})();