/* ==========================================================================
   PitchSim · app.js
   UI Controller · Temporadas desde 1867-68 · Descarga de gráficos PNG
   ========================================================================== */

(() => {
  'use strict';

  const Engine = window.PitchEngine;

  // --------------------------------------------------------------------------
  // Minimalist SVG Icon Library (Zero Emojis)
  // --------------------------------------------------------------------------

  const ICONS = {
    chevronDown: '<path d="M6 9l6 6 6-6"/>',
    chevronRight: '<path d="M9 6l6 6-6 6"/>',
    arrowLeft: '<path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    cup: '<path d="M8 21h8"/><path d="M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4v1a3 3 0 0 0 3 3"/><path d="M17 6h3v1a3 3 0 0 1-3 3"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
    stadium: '<path d="M2 10c0-3 4.5-5 10-5s10 2 10 5v6c0 3-4.5 5-10 5S2 19 2 16v-6Z"/><path d="M2 10c0 3 4.5 5 10 5s10-2 10-5"/><path d="M9 15v5.5"/><path d="M15 15v5.5"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="3" ry="3"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    swords: '<polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" y1="19" x2="19" y2="13"/><line x1="16" y1="16" x2="20" y2="20"/><line x1="19" y1="21" x2="21" y2="19"/><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"/><line x1="5" y1="14" x2="9" y2="18"/><line x1="7" y1="17" x2="4" y2="20"/><line x1="3" y1="19" x2="5" y2="21"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>'
  };

  function svg(name, sizeClass = '') {
    const body = ICONS[name] || ICONS.shield;
    return `<svg class="ui-svg ${sizeClass}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  // --------------------------------------------------------------------------
  // Season Year Formatting (Temporada 1 = 1867-68)
  // --------------------------------------------------------------------------

  function getSeasonYear(seasonNum) {
    if (Engine && typeof Engine.getSeasonYear === 'function') {
      return Engine.getSeasonYear(seasonNum);
    }
    const n = Math.max(1, parseInt(seasonNum, 10) || 1);
    const startYear = 1866 + n;
    const endShort = String((startYear + 1) % 100).padStart(2, '0');
    return `${startYear}-${endShort}`;
  }

  function formatSeasonFull(seasonNum) {
    return `Temporada ${seasonNum} · ${getSeasonYear(seasonNum)}`;
  }

  function formatSeasonShort(seasonNum) {
    return `T${seasonNum} (${getSeasonYear(seasonNum)})`;
  }

  function formatYearList(seasonNumbers) {
    if (!seasonNumbers || !seasonNumbers.length) return '';
    return seasonNumbers.map(n => getSeasonYear(n)).join(', ');
  }

  // --------------------------------------------------------------------------
  // Helpers & Safe HTML Escaping
  // --------------------------------------------------------------------------

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function hexToRgba(hex, alpha) {
    const clean = (hex || '#0a84ff').replace('#', '');
    const full = clean.length === 3
      ? clean.split('').map(c => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
    const r = parseInt(full.slice(0, 2), 16) || 10;
    const g = parseInt(full.slice(2, 4), 16) || 132;
    const b = parseInt(full.slice(4, 6), 16) || 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function readImageAsDataUrl(file, maxDim = 512) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => resolve(reader.result);
        img.onload = () => {
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/png'));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // --------------------------------------------------------------------------
  // App State & UI Navigation State
  // --------------------------------------------------------------------------

  let state = Engine.loadState();

  const ui = {
    view: 'league',          // 'league' | 'cup' | 'supercup' | 'clubs' | 'settings' | 'club-profile'
    prevView: 'league',
    leagueTab: 'fixtures',   // 'fixtures' | 'standings' | 'palmares'
    cupTab: 'bracket',       // 'bracket' | 'palmares'
    supercupTab: 'match',    // 'match' | 'palmares'
    selectedMatchday: 1,
    selectedStandingsDay: null, // null = latest played matchday
    selectedCupRound: 0,
    profileClubId: null,
    navOpen: false,
    slideDir: 'right'
  };

  const VIEW_ORDER = ['league', 'cup', 'supercup', 'clubs', 'settings'];

  function save() {
    Engine.saveState(state);
  }

  function getClub(id) {
    return state.clubs.find(c => c.id === id) || null;
  }

  function getActiveClubs() {
    return state.clubs.filter(c => c.active !== false);
  }

  function getBankClubs() {
    return state.clubs.filter(c => c.active === false);
  }

  function getRequiredLeagueSize() {
    if (typeof Engine.getLeagueSize === 'function') return Engine.getLeagueSize(state);
    return (state.settings && state.settings.leagueSize) || 8;
  }

  function getMedia(key) {
    return (state.settings && state.settings.media && state.settings.media[key]) || '';
  }

  function getCompName(comp) {
    const s = state.settings || {};
    if (comp === 'league') return s.leagueName || 'Primera División';
    if (comp === 'cup') return s.cupName || 'Copa Nacional';
    if (comp === 'supercup') return s.supercupName || 'Supercopa';
    return 'Competición';
  }

  function getLatestPlayedMatchday() {
    const fixtures = (state.league && state.league.fixtures) || [];
    if (!fixtures.length) return 1;
    let latest = 1;
    for (let i = 0; i < fixtures.length; i++) {
      if (fixtures[i].some(m => m.played)) {
        latest = i + 1;
      }
    }
    return latest;
  }

  function getFirstPendingMatchday() {
    const fixtures = (state.league && state.league.fixtures) || [];
    if (!fixtures.length) return 1;
    for (let i = 0; i < fixtures.length; i++) {
      if (fixtures[i].some(m => !m.played)) return i + 1;
    }
    return fixtures.length;
  }

  function computeStandingsForMatchday(maxMatchday) {
    if (typeof Engine.computeStandingsUpTo === 'function') {
      return Engine.computeStandingsUpTo(state, maxMatchday);
    }
    // Fallback local computation if engine.js is an older version
    const fixtures = (state.league && state.league.fixtures) || [];
    const clubIds = (state.league && state.league.clubIds && state.league.clubIds.length)
      ? state.league.clubIds
      : getActiveClubs().map(c => c.id);
    const map = {};
    clubIds.forEach(id => {
      map[id] = { clubId: id, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, dg: 0, pts: 0, form: [] };
    });
    const limit = Math.min(maxMatchday || fixtures.length, fixtures.length);
    for (let r = 0; r < limit; r++) {
      (fixtures[r] || []).forEach(m => {
        if (!m.played) return;
        const h = map[m.homeId];
        const a = map[m.awayId];
        if (!h || !a) return;
        h.pj++; a.pj++;
        h.gf += m.homeGoals; h.gc += m.awayGoals;
        a.gf += m.awayGoals; a.gc += m.homeGoals;
        if (m.homeGoals > m.awayGoals) {
          h.g++; h.pts += 3; h.form.push('W');
          a.p++; a.form.push('L');
        } else if (m.homeGoals < m.awayGoals) {
          a.g++; a.pts += 3; a.form.push('W');
          h.p++; h.form.push('L');
        } else {
          h.e++; h.pts += 1; h.form.push('D');
          a.e++; a.pts += 1; a.form.push('D');
        }
      });
    }
    const rows = Object.values(map);
    rows.forEach(r => {
      r.dg = r.gf - r.gc;
      r.form = r.form.slice(-5);
    });
    rows.sort((x, y) => {
      if (y.pts !== x.pts) return y.pts - x.pts;
      if (y.dg !== x.dg) return y.dg - x.dg;
      if (y.gf !== x.gf) return y.gf - x.gf;
      const cx = getClub(x.clubId);
      const cy = getClub(y.clubId);
      return (cx ? cx.name : '').localeCompare(cy ? cy.name : '');
    });
    return rows;
  }

  // --------------------------------------------------------------------------
  // Reusable UI Builders
  // --------------------------------------------------------------------------

  function renderClubBadge(club, size = 'md', opts = {}) {
    if (!club) {
      return `<div class="club-badge ${size}"><span class="badge-svg-wrap">${svg('shield')}</span></div>`;
    }
    const c1 = club.colorPrimary || '#0a84ff';
    const c2 = club.colorSecondary || '#1c1c28';
    const tappable = opts.lightbox ? 'tappable' : '';
    const dataAttr = opts.lightbox ? `data-lightbox-club="${esc(club.id)}"` : '';
    const hasCrest = Boolean(club.crest);
    const tintBg = `background: linear-gradient(135deg, ${esc(c1)} 0%, ${esc(c2)} 100%);`;
    const fontSize = size === 'xs' ? '9px' : size === 'sm' ? '11px' : size === 'lg' ? '28px' : '14px';

    return `
      <div class="club-badge ${size} ${hasCrest ? 'has-crest' : ''} ${tappable}" ${dataAttr}>
        <div class="crest-tint-layer" style="${tintBg}"></div>
        ${hasCrest
          ? `<img src="${esc(club.crest)}" alt="${esc(club.name)}" />`
          : `<span class="club-badge-mono" style="font-size:${fontSize}">${esc(club.abbr || club.name.slice(0, 3).toUpperCase())}</span>`}
      </div>
    `;
  }

  function renderCompBadge(comp, size = 'md') {
    const logo = getMedia(`${comp}Logo`);
    const fallbackIcon = comp === 'cup' ? 'cup' : comp === 'supercup' ? 'star' : 'trophy';
    const c1 = comp === 'cup' ? '#bf5af2' : comp === 'supercup' ? '#ffd60a' : '#0a84ff';
    const c2 = '#14141c';
    return `
      <div class="club-badge ${size} ${logo ? 'has-crest' : ''} tappable" data-lightbox-comp="${esc(comp)}">
        <div class="crest-tint-layer" style="background: linear-gradient(135deg, ${c1} 0%, ${c2} 100%);"></div>
        ${logo
          ? `<img src="${esc(logo)}" alt="${esc(getCompName(comp))}" />`
          : `<span class="badge-svg-wrap">${svg(fallbackIcon)}</span>`}
      </div>
    `;
  }

  function renderTrophyThumb(comp, cls = 'palmares-trophy-mini') {
    const src = getMedia(`${comp}Trophy`);
    const fallbackIcon = comp === 'cup' ? 'cup' : comp === 'supercup' ? 'star' : 'trophy';
    if (src) {
      return `<img class="${cls}" src="${esc(src)}" alt="Trofeo" />`;
    }
    return `<span class="${cls} trophy-svg-fallback">${svg(fallbackIcon, 'sm')}</span>`;
  }

  function renderStars(rating) {
    const exact = Math.max(0.5, Math.min(5, (rating / 100) * 5));
    let html = '<div class="stars-row">';
    for (let i = 1; i <= 5; i++) {
      const fill = Math.max(0, Math.min(1, exact - (i - 1)));
      const pct = Math.round(fill * 100);
      html += `
        <span class="star-slot">
          <svg class="star-bg" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
          <span class="star-fill-wrap" style="width:${pct}%">
            <svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
          </span>
        </span>
      `;
    }
    html += '</div>';
    return { html, text: `${exact.toFixed(1)} / 5.0` };
  }

  function findRivalry(idA, idB) {
    if (!state.rivalries) return null;
    return state.rivalries.find(r =>
      (r.clubA === idA && r.clubB === idB) || (r.clubA === idB && r.clubB === idA)
    ) || null;
  }

  function getMatchVenueText(match, homeClub) {
    const stadium = match.stadium || (homeClub && homeClub.stadium) || 'Estadio Municipal';
    const city = match.city || (homeClub && homeClub.city) || '';
    return city ? `${stadium} · ${city}` : stadium;
  }

  function renderMatchCard(match, comp, extraMeta = '') {
    const home = getClub(match.homeId);
    const away = getClub(match.awayId);
    if (!home || !away) return '';

    const rivalry = findRivalry(home.id, away.id);
    const c1 = hexToRgba(home.colorPrimary || '#0a84ff', 0.16);
    const c2 = hexToRgba(away.colorPrimary || '#30d158', 0.16);
    const bgStyle = `background: linear-gradient(105deg, ${c1} 0%, rgba(22,22,27,0.88) 46%, rgba(22,22,27,0.88) 54%, ${c2} 100%);`;
    const venue = getMatchVenueText(match, home);
    const h2h = Engine.getHeadToHead(state, home.id, away.id);

    let scoreHtml = '<div class="match-score" style="color:var(--text-dim);font-size:16px">VS</div>';
    let statusHtml = `<button class="match-status sim-cta" data-sim-match="${esc(match.id)}" data-sim-comp="${esc(comp)}">Simular</button>`;

    if (match.played) {
      scoreHtml = `<div class="match-score">${match.homeGoals} - ${match.awayGoals}</div>`;
      if (match.penalties) {
        statusHtml = `<span class="match-status">Pen. ${match.penalties.home}-${match.penalties.away}</span>`;
      } else {
        statusHtml = '<span class="match-status">Final</span>';
      }
    }

    return `
      <div class="match-card ${rivalry ? 'rivalry-card' : ''}" style="${bgStyle}" data-open-match="${esc(match.id)}" data-match-comp="${esc(comp)}">
        ${rivalry ? `<div class="rivalry-banner">${svg('flame', 'sm')}<span>${esc(rivalry.name || 'Clásico')}</span></div>` : ''}
        <div class="match-meta-top">
          <div class="match-stadium-chip">${svg('stadium', 'sm')}<span>${esc(venue)}</span></div>
          <span>${esc(extraMeta || formatSeasonShort(state.season))}</span>
        </div>
        <div class="match-grid">
          <div class="match-side">
            ${renderClubBadge(home, 'md')}
            <div class="match-abbr">${esc(home.abbr || home.name.slice(0, 3).toUpperCase())}</div>
            <div class="match-name">${esc(home.name)}</div>
          </div>
          <div class="match-center">
            ${scoreHtml}
            ${statusHtml}
          </div>
          <div class="match-side">
            ${renderClubBadge(away, 'md')}
            <div class="match-abbr">${esc(away.abbr || away.name.slice(0, 3).toUpperCase())}</div>
            <div class="match-name">${esc(away.name)}</div>
          </div>
        </div>
        <div class="match-h2h-strip">
          <span>Historial: ${h2h.winsA}-${h2h.draws}-${h2h.winsB} (${h2h.total} PJ)</span>
          <div style="display:flex;align-items:center;gap:10px">
            ${match.played ? `
              <button class="glass-pill sm" data-dl-match="${esc(match.id)}" data-dl-comp="${esc(comp)}" title="Descargar imagen del partido" style="padding:3px 9px;font-size:11px">
                ${svg('download', 'sm')}
                <span>Imagen</span>
              </button>
            ` : ''}
            <span class="match-h2h-cta">Cara a cara ${svg('chevronRight', 'sm')}</span>
          </div>
        </div>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // Top Bar, Floating Navigation & Header
  // --------------------------------------------------------------------------

  function getNavItems() {
    return [
      { id: 'league', label: getCompName('league'), img: getMedia('leagueLogo'), icon: 'trophy' },
      { id: 'cup', label: getCompName('cup'), img: getMedia('cupLogo'), icon: 'cup' },
      { id: 'supercup', label: getCompName('supercup'), img: getMedia('supercupLogo'), icon: 'star' },
      { divider: true },
      { id: 'clubs', label: 'Clubes', img: '', icon: 'users' },
      { id: 'settings', label: 'Ajustes', img: '', icon: 'sliders' }
    ];
  }

  function renderTopBar() {
    const leftEl = document.getElementById('topBarLeft');
    const pillIconEl = document.getElementById('navPillIcon');
    const pillLabelEl = document.getElementById('navPillLabel');
    const pillBtn = document.getElementById('navPillBtn');
    const listEl = document.getElementById('navPopoverList');

    if (ui.view === 'club-profile') {
      leftEl.innerHTML = `
        <button class="glass-pill sm" id="btnBackFromProfile">
          ${svg('arrowLeft', 'sm')}
          <span>Volver</span>
        </button>
      `;
    } else {
      leftEl.innerHTML = `<span class="season-kicker">${esc(formatSeasonFull(state.season))}</span>`;
    }

    const activeNavId = ui.view === 'club-profile' ? 'clubs' : ui.view;
    const items = getNavItems();
    const current = items.find(i => i.id === activeNavId) || items[0];

    pillIconEl.innerHTML = current.img
      ? `<img src="${esc(current.img)}" alt="" />`
      : svg(current.icon, 'sm');
    pillLabelEl.textContent = current.label;
    pillBtn.setAttribute('aria-expanded', ui.navOpen ? 'true' : 'false');

    listEl.innerHTML = items.map(item => {
      if (item.divider) return '<div class="nav-menu-divider"></div>';
      const isActive = item.id === activeNavId;
      return `
        <button class="nav-menu-item ${isActive ? 'active' : ''}" data-nav="${item.id}">
          <span class="nav-menu-item-left">
            <span class="nav-menu-icon ${item.img ? 'has-img' : ''}">
              ${item.img ? `<img src="${esc(item.img)}" alt="" />` : svg(item.icon, 'sm')}
            </span>
            <span>${esc(item.label)}</span>
          </span>
          <span class="nav-menu-check">${svg('check', 'sm')}</span>
        </button>
      `;
    }).join('');

    updateNavIndicator();
  }

  function updateNavIndicator() {
    const popover = document.getElementById('navPopover');
    const indicator = document.getElementById('navGlassIndicator');
    const activeBtn = document.querySelector('#navPopoverList .nav-menu-item.active');
    if (!popover || !indicator || !activeBtn || popover.classList.contains('hidden')) return;
    indicator.style.transform = `translateY(${activeBtn.offsetTop}px)`;
    indicator.style.height = `${activeBtn.offsetHeight}px`;
    indicator.style.opacity = '1';
  }

  function setNavOpen(open) {
    ui.navOpen = open;
    const popover = document.getElementById('navPopover');
    const backdrop = document.getElementById('navBackdrop');
    const pillBtn = document.getElementById('navPillBtn');
    popover.classList.toggle('hidden', !open);
    backdrop.classList.toggle('hidden', !open);
    pillBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) requestAnimationFrame(updateNavIndicator);
  }

  function renderHeader() {
    const headerEl = document.getElementById('appHeader');
    if (ui.view === 'club-profile') {
      headerEl.classList.add('hidden');
      return;
    }
    headerEl.classList.remove('hidden');

    const badgeEl = document.getElementById('headerBadge');
    const titleEl = document.getElementById('headerTitle');
    const subEl = document.getElementById('headerSubtitle');

    if (ui.view === 'league') {
      badgeEl.innerHTML = renderCompBadge('league', 'md');
      titleEl.textContent = getCompName('league');
      const totalDays = (state.league && state.league.fixtures) ? state.league.fixtures.length : 0;
      subEl.textContent = totalDays
        ? `${formatSeasonFull(state.season)} · ${totalDays} jornadas`
        : `${formatSeasonFull(state.season)} · Preparación`;
    } else if (ui.view === 'cup') {
      badgeEl.innerHTML = renderCompBadge('cup', 'md');
      titleEl.textContent = getCompName('cup');
      subEl.textContent = `${formatSeasonFull(state.season)} · Eliminación directa`;
    } else if (ui.view === 'supercup') {
      badgeEl.innerHTML = renderCompBadge('supercup', 'md');
      titleEl.textContent = getCompName('supercup');
      subEl.textContent = `${formatSeasonFull(state.season)} · Final a partido único`;
    } else if (ui.view === 'clubs') {
      badgeEl.innerHTML = `<div class="club-badge md"><div class="crest-tint-layer" style="background:linear-gradient(135deg,#0a84ff,#1c1c28)"></div><span class="badge-svg-wrap">${svg('users')}</span></div>`;
      titleEl.textContent = 'Clubes';
      subEl.textContent = `${getActiveClubs().length} en liga · ${getBankClubs().length} en el banco`;
    } else if (ui.view === 'settings') {
      badgeEl.innerHTML = `<div class="club-badge md"><div class="crest-tint-layer" style="background:linear-gradient(135deg,#5e5ce6,#1c1c28)"></div><span class="badge-svg-wrap">${svg('sliders')}</span></div>`;
      titleEl.textContent = 'Ajustes';
      subEl.textContent = 'Identidad visual, competiciones y respaldo';
    }
  }

  // --------------------------------------------------------------------------
  // View: League
  // --------------------------------------------------------------------------

  function renderLeagueView() {
    const activeClubs = getActiveClubs();
    const required = getRequiredLeagueSize();
    const hasFixtures = state.league && state.league.fixtures && state.league.fixtures.length > 0;

    if (!hasFixtures) {
      const pct = Math.min(100, Math.round((activeClubs.length / required) * 100));
      const ready = activeClubs.length >= required && activeClubs.length % 2 === 0;
      return `
        <div class="onboarding-card glass-surface">
          <div class="badge-tag blue">${esc(formatSeasonFull(state.season))}</div>
          <div class="onboarding-count">${activeClubs.length} / ${required}</div>
          <p style="margin:0;color:var(--text-soft);font-size:13.5px">
            ${ready
              ? 'Ya tienes los clubes listos para sortear el calendario oficial.'
              : `Registra o activa al menos ${required} clubes (número par) para arrancar la temporada.`}
          </p>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
            ${ready
              ? `<button class="glass-pill primary" id="btnStartSeason">${svg('play', 'sm')}<span>Iniciar ${esc(formatSeasonFull(state.season))}</span></button>`
              : `<button class="glass-pill primary" data-open-club-form="new">${svg('plus', 'sm')}<span>Crear club</span></button>
                 <button class="glass-pill" data-nav="clubs">${svg('users', 'sm')}<span>Ir a Clubes</span></button>`}
          </div>
        </div>
      `;
    }

    const tabs = `
      <div class="segmented-bar">
        <button class="seg-btn ${ui.leagueTab === 'fixtures' ? 'active' : ''}" data-league-tab="fixtures">Jornadas</button>
        <button class="seg-btn ${ui.leagueTab === 'standings' ? 'active' : ''}" data-league-tab="standings">Tabla</button>
        <button class="seg-btn ${ui.leagueTab === 'palmares' ? 'active' : ''}" data-league-tab="palmares">Palmarés</button>
      </div>
    `;

    if (ui.leagueTab === 'fixtures') return tabs + renderLeagueFixtures();
    if (ui.leagueTab === 'standings') return tabs + renderLeagueStandings();
    return tabs + renderPalmares('league');
  }

  function renderLeagueFixtures() {
    const fixtures = state.league.fixtures || [];
    const totalDays = fixtures.length;
    if (ui.selectedMatchday < 1 || ui.selectedMatchday > totalDays) {
      ui.selectedMatchday = getFirstPendingMatchday();
    }

    const currentMatches = fixtures[ui.selectedMatchday - 1] || [];
    const pendingInDay = currentMatches.filter(m => !m.played).length;
    const allPlayedInSeason = fixtures.every(day => day.every(m => m.played));
    const hasPlayedInDay = currentMatches.some(m => m.played);

    const pills = fixtures.map((day, idx) => {
      const num = idx + 1;
      const done = day.every(m => m.played);
      const active = num === ui.selectedMatchday;
      return `<button class="pill-nav-btn ${done ? 'done' : ''} ${active ? 'active' : ''}" data-matchday="${num}">J${num}</button>`;
    }).join('');

    let primaryAction = '';
    if (pendingInDay > 0) {
      primaryAction = `<button class="glass-pill primary sm" id="btnSimMatchday">${svg('play', 'sm')}<span>Simular J${ui.selectedMatchday}</span></button>`;
    } else if (allPlayedInSeason) {
      primaryAction = `<button class="glass-pill primary sm" id="btnFinishSeason">${svg('refresh', 'sm')}<span>Nueva temporada</span></button>`;
    } else {
      primaryAction = `<span class="badge-tag">Completada</span>`;
    }

    return `
      <div class="pill-nav-row">${pills}</div>
      <div class="action-bar glass-surface">
        <div class="action-meta">
          <strong>Jornada ${ui.selectedMatchday} de ${totalDays}</strong>
          <span>${esc(formatSeasonFull(state.season))}</span>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end">
          ${hasPlayedInDay ? `
            <button class="glass-pill sm" id="btnDownloadMatchdayImg" title="Descargar resultados de la jornada">
              ${svg('image', 'sm')}
              <span>Imagen</span>
            </button>
          ` : ''}
          ${primaryAction}
        </div>
      </div>
      <div class="match-list">
        ${currentMatches.map(m => renderMatchCard(m, 'league', `J${ui.selectedMatchday} · ${getSeasonYear(state.season)}`)).join('')}
      </div>
    `;
  }

  function renderLeagueStandings() {
    const fixtures = state.league.fixtures || [];
    const totalDays = fixtures.length;
    const latestPlayed = getLatestPlayedMatchday();

    if (!ui.selectedStandingsDay || ui.selectedStandingsDay < 1 || ui.selectedStandingsDay > totalDays) {
      ui.selectedStandingsDay = latestPlayed;
    }

    const pills = fixtures.map((day, idx) => {
      const num = idx + 1;
      const done = day.every(m => m.played);
      const active = num === ui.selectedStandingsDay;
      return `<button class="pill-nav-btn ${done ? 'done' : ''} ${active ? 'active' : ''}" data-standings-day="${num}">J${num}</button>`;
    }).join('');

    const rows = computeStandingsForMatchday(ui.selectedStandingsDay);
    const totalClubs = rows.length;
    const relegationCount = totalClubs >= 8 ? 2 : totalClubs >= 4 ? 1 : 0;

    const bodyRows = rows.map((r, i) => {
      const club = getClub(r.clubId);
      if (!club) return '';
      const pos = i + 1;
      const zone = pos === 1 ? 'zone-top' : (pos > totalClubs - relegationCount ? 'zone-bottom' : '');
      const dgStr = r.dg > 0 ? `+${r.dg}` : `${r.dg}`;
      const formDots = [];
      for (let f = 0; f < 5; f++) {
        const res = r.form[f];
        formDots.push(`<span class="form-dot ${res || 'empty'}"></span>`);
      }

      return `
        <tr class="${zone}" data-open-club="${esc(club.id)}">
          <td>${pos}</td>
          <td class="col-club">
            <div class="table-club-cell">
              ${renderClubBadge(club, 'xs')}
              <span>${esc(club.name)}</span>
            </div>
          </td>
          <td>${r.pj}</td>
          <td>${r.g}</td>
          <td>${r.e}</td>
          <td>${r.p}</td>
          <td>${dgStr}</td>
          <td class="pts-cell">${r.pts}</td>
          <td><div class="form-dots">${formDots.join('')}</div></td>
        </tr>
      `;
    }).join('');

    return `
      <div class="pill-nav-row">${pills}</div>
      <div class="action-bar glass-surface">
        <div class="action-meta">
          <strong>Tabla · Hasta Jornada ${ui.selectedStandingsDay}</strong>
          <span>${esc(formatSeasonFull(state.season))}</span>
        </div>
        <button class="glass-pill sm" id="btnDownloadStandingsImg" title="Descargar imagen de la tabla">
          ${svg('image', 'sm')}
          <span>Descargar tabla</span>
        </button>
      </div>
      <div class="table-card glass-surface">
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
              <th>Forma</th>
            </tr>
          </thead>
          <tbody>${bodyRows}</tbody>
        </table>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // View: Cup
  // --------------------------------------------------------------------------

  function renderCupView() {
    const tabs = `
      <div class="segmented-bar">
        <button class="seg-btn ${ui.cupTab === 'bracket' ? 'active' : ''}" data-cup-tab="bracket">Eliminatorias</button>
        <button class="seg-btn ${ui.cupTab === 'palmares' ? 'active' : ''}" data-cup-tab="palmares">Palmarés</button>
      </div>
    `;

    if (ui.cupTab === 'palmares') return tabs + renderPalmares('cup');

    const cup = state.cup;
    if (!cup || !cup.rounds || !cup.rounds.length) {
      return tabs + `
        <div class="onboarding-card glass-surface">
          <div class="badge-tag purple">${esc(formatSeasonFull(state.season))}</div>
          <p style="margin:12px 0 0;color:var(--text-soft);font-size:13.5px">
            La ${esc(getCompName('cup'))} se sortea automáticamente al iniciar la temporada de liga.
          </p>
        </div>
      `;
    }

    if (ui.selectedCupRound >= cup.rounds.length) ui.selectedCupRound = cup.rounds.length - 1;
    const round = cup.rounds[ui.selectedCupRound];
    const pending = round.matches.filter(m => !m.played).length;

    const pills = cup.rounds.map((r, idx) => {
      const done = r.matches.every(m => m.played);
      const active = idx === ui.selectedCupRound;
      return `<button class="pill-nav-btn ${done ? 'done' : ''} ${active ? 'active' : ''}" data-cup-round="${idx}">${esc(r.name)}</button>`;
    }).join('');

    return tabs + `
      <div class="pill-nav-row">${pills}</div>
      <div class="action-bar glass-surface">
        <div class="action-meta">
          <strong>${esc(round.name)}</strong>
          <span>${esc(formatSeasonFull(state.season))}</span>
        </div>
        ${pending > 0
          ? `<button class="glass-pill primary sm" id="btnSimCupRound">${svg('play', 'sm')}<span>Simular ronda</span></button>`
          : `<span class="badge-tag">Completada</span>`}
      </div>
      <div class="match-list">
        ${round.matches.map(m => renderMatchCard(m, 'cup', `${round.name} · ${getSeasonYear(state.season)}`)).join('')}
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // View: Supercup
  // --------------------------------------------------------------------------

  function renderSupercupView() {
    const tabs = `
      <div class="segmented-bar">
        <button class="seg-btn ${ui.supercupTab === 'match' ? 'active' : ''}" data-supercup-tab="match">Final</button>
        <button class="seg-btn ${ui.supercupTab === 'palmares' ? 'active' : ''}" data-supercup-tab="palmares">Palmarés</button>
      </div>
    `;

    if (ui.supercupTab === 'palmares') return tabs + renderPalmares('supercup');

    const sc = state.supercup;
    if (!sc || !sc.match) {
      return tabs + `
        <div class="onboarding-card glass-surface">
          <div class="badge-tag gold">${esc(formatSeasonFull(state.season))}</div>
          <p style="margin:12px 0 0;color:var(--text-soft);font-size:13.5px">
            La ${esc(getCompName('supercup'))} enfrenta al campeón de Liga contra el campeón de Copa a partir de la Temporada 2 (${esc(getSeasonYear(2))}).
          </p>
        </div>
      `;
    }

    return tabs + `
      <div class="action-bar glass-surface">
        <div class="action-meta">
          <strong>Final · ${esc(getCompName('supercup'))}</strong>
          <span>${esc(formatSeasonFull(state.season))}</span>
        </div>
        ${sc.match.played
          ? `<button class="glass-pill sm" data-dl-match="${esc(sc.match.id)}" data-dl-comp="supercup">${svg('image', 'sm')}<span>Imagen</span></button>`
          : `<span class="badge-tag gold">Por disputar</span>`}
      </div>
      <div class="match-list">
        ${renderMatchCard(sc.match, 'supercup', `Final · ${getSeasonYear(state.season)}`)}
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // Shared Palmarés & Historical Editions
  // --------------------------------------------------------------------------

  function renderPalmares(comp) {
    const editions = ((state.history && state.history[comp]) || []).slice();
    if (!editions.length) {
      return `
        <div class="onboarding-card glass-surface">
          <p style="margin:0;color:var(--text-dim);font-size:13.5px">
            Aún no hay campeones registrados en ${esc(getCompName(comp))}.
          </p>
        </div>
      `;
    }

    const tally = {};
    editions.forEach(ed => {
      if (ed.championId) {
        if (!tally[ed.championId]) tally[ed.championId] = { clubId: ed.championId, titles: [], runners: [] };
        tally[ed.championId].titles.push(ed.season);
      }
      if (ed.runnerUpId) {
        if (!tally[ed.runnerUpId]) tally[ed.runnerUpId] = { clubId: ed.runnerUpId, titles: [], runners: [] };
        tally[ed.runnerUpId].runners.push(ed.season);
      }
    });

    const ranked = Object.values(tally).sort((a, b) => {
      if (b.titles.length !== a.titles.length) return b.titles.length - a.titles.length;
      if (b.runners.length !== a.runners.length) return b.runners.length - a.runners.length;
      return (a.titles[0] || 9999) - (b.titles[0] || 9999);
    });

    const rowsHtml = ranked.map((entry, idx) => {
      const club = getClub(entry.clubId);
      if (!club) return '';
      const runnerOnly = entry.titles.length === 0;
      return `
        <div class="palmares-row ${runnerOnly ? 'runner-only' : ''}" data-open-club="${esc(club.id)}">
          <div class="palmares-left">
            <span class="palmares-rank">${runnerOnly ? '-' : idx + 1}</span>
            ${renderClubBadge(club, 'sm')}
            <div class="palmares-info">
              <div class="palmares-club-name">${esc(club.name)}</div>
              ${entry.titles.length ? `<div class="palmares-years">${esc(formatYearList(entry.titles))}</div>` : ''}
              ${entry.runners.length ? `<div class="palmares-runner-years">Subcampeón: ${esc(formatYearList(entry.runners))}</div>` : ''}
            </div>
          </div>
          <div class="palmares-counts">
            ${entry.titles.length ? `
              <div class="palmares-titles-box">
                ${renderTrophyThumb(comp, 'palmares-trophy-mini')}
                <span class="palmares-titles-num">${entry.titles.length}</span>
              </div>
            ` : ''}
            <div class="palmares-sub-box">
              <div class="palmares-sub-num">${entry.runners.length}</div>
              <div class="palmares-sub-lbl">Sub</div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    const editionsHtml = editions.slice().reverse().map(ed => {
      const champ = getClub(ed.championId);
      const runner = getClub(ed.runnerUpId);
      return `
        <div class="edition-row">
          <div style="min-width:96px">
            <div style="font-size:12.5px;font-weight:800;color:var(--gold)">${esc(getSeasonYear(ed.season))}</div>
            <div style="font-size:10.5px;color:var(--text-dim)">Temporada ${ed.season}</div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex:1;min-width:0;cursor:pointer" ${champ ? `data-open-club="${esc(champ.id)}"` : ''}>
            ${renderClubBadge(champ, 'xs')}
            <div style="min-width:0">
              <div style="font-size:13px;font-weight:750;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(champ ? champ.name : 'Desconocido')}</div>
              <div style="font-size:11px;color:var(--text-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                Subcampeón: ${esc(runner ? runner.name : '—')}${ed.score ? ` (${esc(ed.score)})` : ''}
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="section-label">Cuadro de honor</div>
      <div class="glass-surface">${rowsHtml}</div>
      <div class="section-label">Ediciones disputadas</div>
      <div class="glass-surface">${editionsHtml}</div>
    `;
  }

  // --------------------------------------------------------------------------
  // View: Clubs Directory & Club Profile
  // --------------------------------------------------------------------------

  function renderClubsView() {
    const active = getActiveClubs().sort((a, b) => b.rating - a.rating);
    const bank = getBankClubs().sort((a, b) => b.rating - a.rating);

    const renderList = (list, isBank) => list.map(c => `
      <div class="club-row glass-surface" data-open-club="${esc(c.id)}">
        <div class="club-row-left">
          ${renderClubBadge(c, 'sm')}
          <div class="club-row-info">
            <strong>
              <span>${esc(c.name)}</span>
              ${isBank ? '<span class="badge-tag bank">Banco</span>' : ''}
            </strong>
            <span>${esc([c.city, c.stadium].filter(Boolean).join(' · ') || 'Sin sede registrada')}</span>
          </div>
        </div>
        <div class="club-row-right">
          <div class="club-row-rating">${Math.round(c.rating)}</div>
          <div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;font-weight:700">OVR</div>
        </div>
      </div>
    `).join('');

    return `
      <div class="action-bar glass-surface">
        <div class="action-meta">
          <strong>${state.clubs.length} clubes registrados</strong>
          <span>${active.length} activos · ${bank.length} en el banco</span>
        </div>
        <div style="display:flex;gap:6px">
          <button class="glass-pill sm" id="btnOpenRivalries">${svg('swords', 'sm')}<span>Clásicos</span></button>
          <button class="glass-pill primary sm" data-open-club-form="new">${svg('plus', 'sm')}<span>Nuevo</span></button>
        </div>
      </div>

      <div class="section-label">Clubes en la liga (${active.length})</div>
      ${active.length ? renderList(active, false) : '<div class="onboarding-card glass-surface"><p style="margin:0;color:var(--text-dim);font-size:13px">Aún no hay clubes activos.</p></div>'}

      ${bank.length ? `<div class="section-label">Banco de clubes (${bank.length})</div>${renderList(bank, true)}` : ''}
    `;
  }

  function renderClubProfileView() {
    const club = getClub(ui.profileClubId);
    if (!club) {
      ui.view = 'clubs';
      return renderClubsView();
    }

    const stats = Engine.getClubCareerStats(state, club.id);
    const stars = renderStars(club.rating);
    const heroC1 = hexToRgba(club.colorPrimary || '#0a84ff', 0.28);
    const heroC2 = hexToRgba(club.colorSecondary || '#1c1c28', 0.14);
    const leagueInProgress = Boolean(state.league && state.league.fixtures && state.league.fixtures.length && !state.league.fixtures.every(d => d.every(m => m.played)));

    const rivalries = (state.rivalries || []).filter(r => r.clubA === club.id || r.clubB === club.id);
    const identities = (club.identityHistory || []).slice().reverse();
    const seasons = (stats.seasons || []).slice().reverse();

    const streakCount = Math.min(5, stats.currentWinStreak || 0);
    const streakDots = Array.from({ length: 5 }, (_, i) => `<span class="streak-dot ${i < streakCount ? 'filled' : ''}"></span>`).join('');

    const formatRecordSub = (rec) => {
      if (!rec) return 'Sin partidos registrados';
      const opp = getClub(rec.opponentId);
      const compLabel = rec.comp === 'cup' ? getCompName('cup') : rec.comp === 'supercup' ? getCompName('supercup') : getCompName('league');
      return `vs ${opp ? opp.name : 'Rival'} · ${compLabel} · ${formatSeasonShort(rec.season)}`;
    };

    return `
      <div class="profile-hero" style="--hero-c1:${heroC1};--hero-c2:${heroC2}">
        ${renderClubBadge(club, 'lg', { lightbox: true })}
        <h2>${esc(club.name)}</h2>
        <div class="profile-meta-pill">
          <span>${esc(club.abbr || club.name.slice(0, 3).toUpperCase())}</span>
          ${club.city ? `<span>·</span><span>${esc(club.city)}</span>` : ''}
          <span>·</span>
          <span>${club.active === false ? 'En el banco' : 'Activo en liga'}</span>
        </div>
        <div class="foundation-line">Fundado en ${esc(club.founded || 1867)} · ${esc(club.stadium || 'Sin estadio')}</div>
        <div class="profile-actions">
          <button class="glass-pill sm" data-open-club-form="${esc(club.id)}">${svg('edit', 'sm')}<span>Editar</span></button>
          ${!leagueInProgress ? `
            <button class="glass-pill sm" id="btnToggleClubActive">
              <span>${club.active === false ? 'Activar en liga' : 'Enviar al banco'}</span>
            </button>
          ` : ''}
        </div>
      </div>

      <div class="rating-card glass-surface">
        <div>
          <div style="font-size:10.5px;font-weight:750;text-transform:uppercase;letter-spacing:0.05em;color:var(--text-dim)">Valoración actual</div>
          <div><span class="rating-big">${Math.round(club.rating)}</span> <span class="rating-denom">/ 100</span></div>
        </div>
        <div class="rating-stars-col">
          ${stars.html}
          <span class="rating-stars-text">${stars.text}</span>
        </div>
      </div>

      <div class="section-label">Vitrina de trofeos</div>
      <div class="stats-grid-3">
        <div class="stat-card glass-surface">
          <div class="stat-card-title">${renderTrophyThumb('league', 'trophy-icon-sm')}<span>Liga</span></div>
          <div class="stat-card-value" style="color:var(--gold)">${stats.titles.league}</div>
          <div class="stat-card-sub">${stats.runnersUp.league} sub.</div>
        </div>
        <div class="stat-card glass-surface">
          <div class="stat-card-title">${renderTrophyThumb('cup', 'trophy-icon-sm')}<span>Copa</span></div>
          <div class="stat-card-value" style="color:var(--purple)">${stats.titles.cup}</div>
          <div class="stat-card-sub">${stats.runnersUp.cup} sub.</div>
        </div>
        <div class="stat-card glass-surface">
          <div class="stat-card-title">${renderTrophyThumb('supercup', 'trophy-icon-sm')}<span>Super.</span></div>
          <div class="stat-card-value" style="color:#64b5ff">${stats.titles.supercup}</div>
          <div class="stat-card-sub">${stats.runnersUp.supercup} sub.</div>
        </div>
      </div>

      <div class="section-label">Balance histórico</div>
      <div class="stats-grid">
        <div class="stat-card glass-surface">
          <div class="stat-card-title">Partidos jugados</div>
          <div class="stat-card-value">${stats.pj}</div>
          <div class="stat-card-sub">${stats.g}G · ${stats.e}E · ${stats.p}P</div>
        </div>
        <div class="stat-card glass-surface">
          <div class="stat-card-title">Goles</div>
          <div class="stat-card-value">${stats.gf} : ${stats.gc}</div>
          <div class="stat-card-sub">DG ${stats.gf - stats.gc >= 0 ? '+' : ''}${stats.gf - stats.gc} · ${stats.winPct}% vic.</div>
        </div>
      </div>

      <div class="stat-wide glass-surface">
        <div>
          <div class="stat-card-title">Racha de victorias</div>
          <div style="font-size:16px;font-weight:800;margin-top:4px">${stats.currentWinStreak || 0} seguidas</div>
          <div class="stat-card-sub">Mejor racha histórica: ${stats.bestWinStreak || 0}</div>
        </div>
        <div class="streak-dots">${streakDots}</div>
      </div>

      <div class="section-label">Récords</div>
      <div class="record-row glass-surface">
        <div class="record-label">Mayor victoria</div>
        <div class="record-main" style="color:var(--green)">${stats.biggestWin ? `${stats.biggestWin.gf} - ${stats.biggestWin.gc}` : '—'}</div>
        <div class="record-sub">${esc(formatRecordSub(stats.biggestWin))}</div>
      </div>
      <div class="record-row glass-surface">
        <div class="record-label">Peor derrota</div>
        <div class="record-main" style="color:#ff6961">${stats.worstLoss ? `${stats.worstLoss.gf} - ${stats.worstLoss.gc}` : '—'}</div>
        <div class="record-sub">${esc(formatRecordSub(stats.worstLoss))}</div>
      </div>

      ${rivalries.length ? `
        <div class="section-label">Rivalidades</div>
        ${rivalries.map(r => {
          const oppId = r.clubA === club.id ? r.clubB : r.clubA;
          const opp = getClub(oppId);
          if (!opp) return '';
          const h2h = Engine.getHeadToHead(state, club.id, opp.id);
          return `
            <div class="rivalry-item glass-surface" style="cursor:pointer" data-open-club="${esc(opp.id)}">
              <div class="rivalry-item-left">
                ${renderClubBadge(opp, 'sm')}
                <div>
                  <div style="font-size:13.5px;font-weight:750">${esc(r.name || 'Clásico')}</div>
                  <div style="font-size:11.5px;color:var(--text-dim)">vs ${esc(opp.name)}</div>
                </div>
              </div>
              <span class="badge-tag gold">${h2h.winsA}-${h2h.draws}-${h2h.winsB}</span>
            </div>
          `;
        }).join('')}
      ` : ''}

      ${identities.length ? `
        <div class="section-label">Cambios de identidad</div>
        ${identities.map(id => `
          <div class="identity-entry glass-surface">
            <div style="font-size:11px;color:var(--text-dim);font-weight:700">${esc(formatSeasonFull(id.season || state.season))}</div>
            <div class="identity-compare">
              <div class="identity-side">
                ${id.oldCrest ? `<img src="${esc(id.oldCrest)}" style="width:24px;height:24px;object-fit:contain" />` : ''}
                <span>${esc(id.oldName)}</span>
              </div>
              <span class="identity-arrow">→</span>
              <div class="identity-side" style="justify-content:flex-end">
                <span>${esc(id.newName)}</span>
                ${id.newCrest ? `<img src="${esc(id.newCrest)}" style="width:24px;height:24px;object-fit:contain" />` : ''}
              </div>
            </div>
          </div>
        `).join('')}
      ` : ''}

      ${seasons.length ? `
        <div class="section-label">Historial por temporada</div>
        ${seasons.map(s => `
          <div class="history-card glass-surface">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="font-size:13.5px">${esc(formatSeasonFull(s.season))}</strong>
              <span class="badge-tag ${s.pos === 1 ? 'gold' : 'blue'}">#${s.pos}</span>
            </div>
            <div class="history-row">
              <span>${s.pts} pts (${s.g}G · ${s.e}E · ${s.p}P)</span>
              <span>DG ${s.dg >= 0 ? '+' : ''}${s.dg}</span>
            </div>
          </div>
        `).join('')}
      ` : ''}
    `;
  }

  // --------------------------------------------------------------------------
  // View: Settings
  // --------------------------------------------------------------------------

  function renderSettingsView() {
    const slots = [
      { key: 'leagueLogo', label: 'Logo Liga', icon: 'trophy' },
      { key: 'leagueTrophy', label: 'Trofeo Liga', icon: 'trophy' },
      { key: 'cupLogo', label: 'Logo Copa', icon: 'cup' },
      { key: 'cupTrophy', label: 'Trofeo Copa', icon: 'cup' },
      { key: 'supercupLogo', label: 'Logo Supercopa', icon: 'star' },
      { key: 'supercupTrophy', label: 'Trofeo Supercopa', icon: 'star' }
    ];

    const mediaCards = slots.map(sl => {
      const val = getMedia(sl.key);
      return `
        <div class="media-slot-card glass-surface">
          <div class="media-preview-box">
            ${val
              ? `<img src="${esc(val)}" alt="${esc(sl.label)}" />`
              : `<span class="media-svg-fallback">${svg(sl.icon)}</span>`}
          </div>
          <div class="media-slot-title">${esc(sl.label)}</div>
          <div class="media-slot-actions">
            <label class="glass-pill sm" style="cursor:pointer">
              ${svg('upload', 'sm')}
              <span>Subir</span>
              <input type="file" accept="image/*" class="hidden" data-upload-media="${sl.key}" />
            </label>
            ${val ? `<button class="glass-pill sm danger" data-clear-media="${sl.key}" title="Quitar">${svg('trash', 'sm')}</button>` : ''}
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="section-label">Identidad de competiciones</div>
      <div class="media-grid">${mediaCards}</div>

      <div class="section-label">Nombres y formato</div>
      <div class="glass-surface" style="padding:16px;margin-bottom:14px">
        <div class="form-group">
          <label>Nombre de la Liga</label>
          <input class="form-input" id="setLeagueName" value="${esc(getCompName('league'))}" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Nombre de la Copa</label>
            <input class="form-input" id="setCupName" value="${esc(getCompName('cup'))}" />
          </div>
          <div class="form-group">
            <label>Nombre de la Supercopa</label>
            <input class="form-input" id="setSupercupName" value="${esc(getCompName('supercup'))}" />
          </div>
        </div>
        <div class="form-group">
          <label>Número mínimo de clubes para arrancar liga (par)</label>
          <input class="form-input" type="number" min="4" max="24" step="2" id="setLeagueSize" value="${getRequiredLeagueSize()}" />
        </div>
        <button class="glass-pill primary" id="btnSaveSettings">${svg('check', 'sm')}<span>Guardar cambios</span></button>
      </div>

      <div class="section-label">Respaldo y datos</div>
      <div class="glass-surface" style="padding:16px;display:flex;flex-wrap:wrap;gap:8px">
        <button class="glass-pill sm" id="btnExportJson">${svg('download', 'sm')}<span>Exportar respaldo</span></button>
        <label class="glass-pill sm" style="cursor:pointer">
          ${svg('upload', 'sm')}
          <span>Importar respaldo</span>
          <input type="file" accept="application/json" class="hidden" id="inputImportJson" />
        </label>
        <button class="glass-pill sm danger" id="btnResetAll">${svg('trash', 'sm')}<span>Reiniciar todo</span></button>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // Modals: H2H Match Detail, Club Form, Rivalries, Lightbox
  // --------------------------------------------------------------------------

  function findMatchById(matchId, comp) {
    if (comp === 'league' && state.league && state.league.fixtures) {
      for (let d = 0; d < state.league.fixtures.length; d++) {
        const found = state.league.fixtures[d].find(m => m.id === matchId);
        if (found) return { match: found, label: `Jornada ${d + 1}` };
      }
    }
    if (comp === 'cup' && state.cup && state.cup.rounds) {
      for (const r of state.cup.rounds) {
        const found = r.matches.find(m => m.id === matchId);
        if (found) return { match: found, label: r.name };
      }
    }
    if (comp === 'supercup' && state.supercup && state.supercup.match && state.supercup.match.id === matchId) {
      return { match: state.supercup.match, label: 'Final' };
    }
    return null;
  }

  function openMatchModal(matchId, comp) {
    const info = findMatchById(matchId, comp);
    if (!info) return;
    const { match, label } = info;
    const home = getClub(match.homeId);
    const away = getClub(match.awayId);
    if (!home || !away) return;

    const h2h = Engine.getHeadToHead(state, home.id, away.id);
    const total = Math.max(1, h2h.total);
    const pA = Math.round((h2h.winsA / total) * 100);
    const pD = Math.round((h2h.draws / total) * 100);
    const pB = Math.max(0, 100 - pA - pD);
    const venue = getMatchVenueText(match, home);
    const rivalry = findRivalry(home.id, away.id);

    const recentHtml = (h2h.matches || []).slice(-6).reverse().map(rm => {
      const rh = getClub(rm.homeId);
      const ra = getClub(rm.awayId);
      const tag = rm.comp === 'cup' ? 'Copa' : rm.comp === 'supercup' ? 'Super.' : 'Liga';
      return `
        <div class="h2h-recent-item">
          <span style="color:var(--text-dim);font-size:11px">${esc(formatSeasonShort(rm.season))} · ${tag}</span>
          <strong>${esc(rh ? rh.abbr : 'LOC')} ${rm.homeGoals} - ${rm.awayGoals} ${esc(ra ? ra.abbr : 'VIS')}</strong>
        </div>
      `;
    }).join('');

    const c1 = hexToRgba(home.colorPrimary || '#0a84ff', 0.22);
    const c2 = hexToRgba(away.colorPrimary || '#30d158', 0.22);

    const root = document.getElementById('modalRoot');
    root.innerHTML = `
      <div class="modal-overlay" data-close-modal="true">
        <div class="modal-sheet">
          <div class="modal-header">
            <h3>${esc(rivalry ? rivalry.name : `${getCompName(comp)} · ${label}`)}</h3>
            <button class="glass-pill sm" data-close-modal="true">${svg('close', 'sm')}</button>
          </div>

          <div class="h2h-hero" style="background:linear-gradient(105deg, ${c1} 0%, rgba(18,18,22,0.92) 50%, ${c2} 100%)">
            <div class="match-side">
              ${renderClubBadge(home, 'md', { lightbox: true })}
              <div class="match-abbr">${esc(home.abbr)}</div>
              <div class="match-name">${esc(home.name)}</div>
            </div>
            <div>
              <div class="h2h-hero-score">${match.played ? `${match.homeGoals} - ${match.awayGoals}` : 'VS'}</div>
              <div style="font-size:11px;color:var(--text-dim);text-align:center;margin-top:4px">${esc(formatSeasonShort(state.season))}</div>
              ${match.penalties ? `<div style="font-size:11px;color:var(--gold);text-align:center;margin-top:2px">Pen. ${match.penalties.home}-${match.penalties.away}</div>` : ''}
            </div>
            <div class="match-side">
              ${renderClubBadge(away, 'md', { lightbox: true })}
              <div class="match-abbr">${esc(away.abbr)}</div>
              <div class="match-name">${esc(away.name)}</div>
            </div>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:14px;flex-wrap:wrap">
            <span style="display:inline-flex;align-items:center;gap:5px;font-size:12px;color:var(--text-dim)">
              ${svg('stadium', 'sm')} ${esc(venue)}
            </span>
            ${match.played
              ? `<button class="glass-pill primary sm" data-dl-match="${esc(match.id)}" data-dl-comp="${esc(comp)}">${svg('image', 'sm')}<span>Descargar imagen</span></button>`
              : `<button class="glass-pill primary sm" data-sim-match="${esc(match.id)}" data-sim-comp="${esc(comp)}" data-reopen-modal="true">${svg('play', 'sm')}<span>Simular partido</span></button>`}
          </div>

          <div class="section-label" style="margin-top:4px">Historial cara a cara (${h2h.total} PJ)</div>
          <div class="h2h-bar-wrap">
            <div class="h2h-seg" style="width:${h2h.total ? pA : 33}%;background:${esc(home.colorPrimary || '#0a84ff')}"></div>
            <div class="h2h-seg" style="width:${h2h.total ? pD : 34}%;background:var(--gray-draw)"></div>
            <div class="h2h-seg" style="width:${h2h.total ? pB : 33}%;background:${esc(away.colorPrimary || '#30d158')}"></div>
          </div>
          <div class="h2h-tri">
            <div><strong>${h2h.winsA}</strong><span>${esc(home.abbr)}</span></div>
            <div><strong>${h2h.draws}</strong><span>Empates</span></div>
            <div><strong>${h2h.winsB}</strong><span>${esc(away.abbr)}</span></div>
          </div>
          <div class="h2h-goals-grid">
            <div class="stat-card glass-surface">
              <div class="stat-card-title">Goles ${esc(home.abbr)}</div>
              <div class="stat-card-value">${h2h.goalsA}</div>
            </div>
            <div class="stat-card glass-surface">
              <div class="stat-card-title">Goles ${esc(away.abbr)}</div>
              <div class="stat-card-value">${h2h.goalsB}</div>
            </div>
          </div>

          ${recentHtml ? `<div class="section-label">Últimos enfrentamientos</div>${recentHtml}` : ''}
        </div>
      </div>
    `;
  }

  function openClubFormModal(clubId) {
    const isNew = clubId === 'new';
    const club = isNew ? {
      name: '',
      abbr: '',
      city: '',
      stadium: '',
      founded: 1867,
      rating: 50,
      colorPrimary: '#0a84ff',
      colorSecondary: '#1c1c28',
      crest: '',
      active: true
    } : getClub(clubId);
    if (!club) return;

    let pendingCrest = club.crest || '';

    const root = document.getElementById('modalRoot');
    root.innerHTML = `
      <div class="modal-overlay" data-close-modal="true">
        <div class="modal-sheet">
          <div class="modal-header">
            <h3>${isNew ? 'Nuevo club' : 'Editar club'}</h3>
            <button class="glass-pill sm" data-close-modal="true">${svg('close', 'sm')}</button>
          </div>
          <form id="clubForm">
            <div style="display:flex;align-items:center;gap:14px;margin-bottom:14px">
              <div id="formCrestPreview">${renderClubBadge(club, 'md')}</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <label class="glass-pill sm" style="cursor:pointer">
                  ${svg('upload', 'sm')}
                  <span>Subir escudo</span>
                  <input type="file" accept="image/*" class="hidden" id="clubCrestInput" />
                </label>
                ${pendingCrest ? `<button type="button" class="glass-pill sm danger" id="btnClearCrest">${svg('trash', 'sm')}</button>` : ''}
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Nombre del club</label>
                <input class="form-input" name="name" required value="${esc(club.name)}" placeholder="Ej. Atlético Norte" />
              </div>
              <div class="form-group">
                <label>Siglas (3 letras)</label>
                <input class="form-input" name="abbr" maxlength="4" required value="${esc(club.abbr)}" placeholder="Ej. ATN" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Ciudad</label>
                <input class="form-input" name="city" value="${esc(club.city || '')}" placeholder="Ej. Monterrey" />
              </div>
              <div class="form-group">
                <label>Estadio</label>
                <input class="form-input" name="stadium" value="${esc(club.stadium || '')}" placeholder="Ej. Estadio del Sol" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Año de fundación</label>
                <input class="form-input" type="number" name="founded" min="1800" max="2100" value="${esc(club.founded || 1867)}" />
              </div>
              <div class="form-group">
                <label>Valoración inicial (1-99)</label>
                <input class="form-input" type="number" name="rating" min="1" max="99" value="${Math.round(club.rating || 50)}" />
              </div>
            </div>

            ${!isNew ? `<div class="form-hint">Si cambias el nombre o el escudo, el cambio se guardará en el historial de identidad del club (${esc(formatSeasonFull(state.season))}).</div>` : ''}

            <div class="form-row">
              <div class="form-group">
                <label>Color principal</label>
                <div class="color-picker-wrap">
                  <input type="color" name="colorPrimary" value="${esc(club.colorPrimary || '#0a84ff')}" />
                  <span style="font-size:12px;color:var(--text-soft)">Primario</span>
                </div>
              </div>
              <div class="form-group">
                <label>Color secundario</label>
                <div class="color-picker-wrap">
                  <input type="color" name="colorSecondary" value="${esc(club.colorSecondary || '#1c1c28')}" />
                  <span style="font-size:12px;color:var(--text-soft)">Secundario</span>
                </div>
              </div>
            </div>

            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px">
              <button type="button" class="glass-pill sm" data-close-modal="true">Cancelar</button>
              <button type="submit" class="glass-pill primary sm">${svg('check', 'sm')}<span>${isNew ? 'Crear club' : 'Guardar'}</span></button>
            </div>
          </form>
        </div>
      </div>
    `;

    const fileInput = document.getElementById('clubCrestInput');
    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      pendingCrest = await readImageAsDataUrl(file, 512);
      const preview = document.getElementById('formCrestPreview');
      if (preview) {
        preview.innerHTML = renderClubBadge({ ...club, crest: pendingCrest }, 'md');
      }
    });

    const clearBtn = document.getElementById('btnClearCrest');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        pendingCrest = '';
        const preview = document.getElementById('formCrestPreview');
        if (preview) preview.innerHTML = renderClubBadge({ ...club, crest: '' }, 'md');
      });
    }

    document.getElementById('clubForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = {
        name: String(fd.get('name') || '').trim(),
        abbr: String(fd.get('abbr') || '').trim().toUpperCase(),
        city: String(fd.get('city') || '').trim(),
        stadium: String(fd.get('stadium') || '').trim(),
        founded: parseInt(fd.get('founded'), 10) || 1867,
        rating: Math.max(1, Math.min(99, parseInt(fd.get('rating'), 10) || 50)),
        colorPrimary: String(fd.get('colorPrimary') || '#0a84ff'),
        colorSecondary: String(fd.get('colorSecondary') || '#1c1c28'),
        crest: pendingCrest
      };

      if (!payload.name) return;
      if (isNew) {
        Engine.createClub(state, payload);
      } else {
        Engine.updateClub(state, club.id, payload);
      }
      save();
      closeModal();
      render();
    });
  }

  function openRivalriesModal() {
    const clubs = state.clubs.slice().sort((a, b) => a.name.localeCompare(b.name));
    const list = state.rivalries || [];

    const root = document.getElementById('modalRoot');
    root.innerHTML = `
      <div class="modal-overlay" data-close-modal="true">
        <div class="modal-sheet">
          <div class="modal-header">
            <h3>Clásicos y rivalidades</h3>
            <button class="glass-pill sm" data-close-modal="true">${svg('close', 'sm')}</button>
          </div>
          <form id="rivalryForm" style="margin-bottom:14px">
            <div class="form-group">
              <label>Nombre del clásico</label>
              <input class="form-input" name="name" required placeholder="Ej. Clásico del Norte" />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Club A</label>
                <select class="form-input" name="clubA" required>
                  ${clubs.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label>Club B</label>
                <select class="form-input" name="clubB" required>
                  ${clubs.map((c, idx) => `<option value="${esc(c.id)}" ${idx === 1 ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
                </select>
              </div>
            </div>
            <button type="submit" class="glass-pill primary sm">${svg('plus', 'sm')}<span>Agregar clásico</span></button>
          </form>

          <div class="section-label">Rivalidades registradas (${list.length})</div>
          ${list.length ? list.map(r => {
            const a = getClub(r.clubA);
            const b = getClub(r.clubB);
            return `
              <div class="rivalry-item glass-surface">
                <div>
                  <div style="font-size:13.5px;font-weight:750">${esc(r.name)}</div>
                  <div style="font-size:11.5px;color:var(--text-dim)">${esc(a ? a.name : '?')} vs ${esc(b ? b.name : '?')}</div>
                </div>
                <button class="glass-pill sm danger" data-del-rivalry="${esc(r.id)}">${svg('trash', 'sm')}</button>
              </div>
            `;
          }).join('') : '<p style="font-size:12.5px;color:var(--text-dim);margin:0">Aún no has creado rivalidades.</p>'}
        </div>
      </div>
    `;

    document.getElementById('rivalryForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const name = String(fd.get('name') || '').trim();
      const clubA = String(fd.get('clubA') || '');
      const clubB = String(fd.get('clubB') || '');
      if (!name || !clubA || !clubB || clubA === clubB) return;
      Engine.addRivalry(state, clubA, clubB, name);
      save();
      openRivalriesModal();
    });
  }

  function closeModal() {
    document.getElementById('modalRoot').innerHTML = '';
  }

  function openLightbox({ title, sub, img, mono, iconName, c1, c2 }) {
    const root = document.getElementById('lightboxRoot');
    root.innerHTML = `
      <div class="lightbox-overlay" id="lightboxOverlay">
        <div class="lightbox-content">
          <div class="lightbox-slab-wrap" style="--slab-c1:${esc(c1 || '#0a84ff')};--slab-c2:${esc(c2 || '#1c1c28')}">
            <div class="lightbox-glass-slab">
              <div class="slab-color-refract"></div>
              ${img
                ? `<img src="${esc(img)}" alt="${esc(title)}" />`
                : mono
                  ? `<span class="lightbox-mono-fallback">${esc(mono)}</span>`
                  : `<span class="lightbox-svg-fallback">${svg(iconName || 'trophy')}</span>`}
            </div>
          </div>
          <div class="lightbox-title">${esc(title)}</div>
          <div class="lightbox-sub">${esc(sub || '')}</div>
          <button class="glass-pill sm" id="btnCloseLightbox">${svg('close', 'sm')}<span>Cerrar</span></button>
        </div>
      </div>
    `;
  }

  function closeLightbox() {
    document.getElementById('lightboxRoot').innerHTML = '';
  }

  // --------------------------------------------------------------------------
  // PNG Graphics Download Triggers (Connected to graphics.js)
  // --------------------------------------------------------------------------

  async function triggerMatchDownload(matchId, comp) {
    if (!window.PitchGraphics || typeof window.PitchGraphics.downloadMatchImage !== 'function') {
      alert('Falta cargar graphics.js para descargar imágenes.');
      return;
    }
    const info = findMatchById(matchId, comp);
    if (!info) return;
    await window.PitchGraphics.downloadMatchImage(state, info.match, comp, info.label);
  }

  async function triggerMatchdayDownload() {
    if (!window.PitchGraphics || typeof window.PitchGraphics.downloadMatchdayImage !== 'function') {
      alert('Falta cargar graphics.js para descargar imágenes.');
      return;
    }
    await window.PitchGraphics.downloadMatchdayImage(state, ui.selectedMatchday);
  }

  async function triggerStandingsDownload() {
    if (!window.PitchGraphics || typeof window.PitchGraphics.downloadStandingsImage !== 'function') {
      alert('Falta cargar graphics.js para descargar imágenes.');
      return;
    }
    const day = ui.selectedStandingsDay || getLatestPlayedMatchday();
    const rows = computeStandingsForMatchday(day);
    await window.PitchGraphics.downloadStandingsImage(state, day, rows);
  }

  // --------------------------------------------------------------------------
  // Navigation & Main Render Loop
  // --------------------------------------------------------------------------

  function navigateTo(nextView, clubId = null) {
    const oldIdx = VIEW_ORDER.indexOf(ui.view === 'club-profile' ? 'clubs' : ui.view);
    const newIdx = VIEW_ORDER.indexOf(nextView === 'club-profile' ? 'clubs' : nextView);
    ui.slideDir = newIdx >= oldIdx ? 'right' : 'left';

    if (nextView === 'club-profile') {
      if (ui.view !== 'club-profile') ui.prevView = ui.view;
      ui.profileClubId = clubId;
    }
    ui.view = nextView;
    setNavOpen(false);
    render(true);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function render(animate = false) {
    renderTopBar();
    renderHeader();

    const main = document.getElementById('appMain');
    let html = '';
    if (ui.view === 'league') html = renderLeagueView();
    else if (ui.view === 'cup') html = renderCupView();
    else if (ui.view === 'supercup') html = renderSupercupView();
    else if (ui.view === 'clubs') html = renderClubsView();
    else if (ui.view === 'club-profile') html = renderClubProfileView();
    else if (ui.view === 'settings') html = renderSettingsView();

    main.innerHTML = html;
    if (animate) {
      main.classList.remove('view-slide-left', 'view-slide-right');
      void main.offsetWidth;
      main.classList.add(ui.slideDir === 'right' ? 'view-slide-right' : 'view-slide-left');
    }
  }

  // --------------------------------------------------------------------------
  // Event Delegation
  // --------------------------------------------------------------------------

  function bindGlobalEvents() {
    const navBtn = document.getElementById('navPillBtn');
    const navBackdrop = document.getElementById('navBackdrop');

    navBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setNavOpen(!ui.navOpen);
    });

    navBackdrop.addEventListener('click', () => setNavOpen(false));

    document.addEventListener('click', async (e) => {
      const target = e.target;

      // Lightbox close
      if (target.closest('#btnCloseLightbox') || target.id === 'lightboxOverlay') {
        closeLightbox();
        return;
      }

      // Modal close
      if (target.dataset && target.dataset.closeModal === 'true' || target.closest('[data-close-modal="true"]')) {
        if (target.classList.contains('modal-overlay') || target.closest('button[data-close-modal="true"]')) {
          closeModal();
          return;
        }
      }

      // Back from club profile
      if (target.closest('#btnBackFromProfile')) {
        navigateTo(ui.prevView || 'clubs');
        return;
      }

      // Navigation menu
      const navItem = target.closest('[data-nav]');
      if (navItem) {
        navigateTo(navItem.dataset.nav);
        return;
      }

      // Lightbox on club crest
      const lbClub = target.closest('[data-lightbox-club]');
      if (lbClub) {
        e.stopPropagation();
        const c = getClub(lbClub.dataset.lightboxClub);
        if (c) {
          openLightbox({
            title: c.name,
            sub: [c.city, `Fundado en ${c.founded || 1867}`].filter(Boolean).join(' · '),
            img: c.crest,
            mono: c.abbr || c.name.slice(0, 3).toUpperCase(),
            c1: c.colorPrimary,
            c2: c.colorSecondary
          });
        }
        return;
      }

      // Lightbox on competition logo
      const lbComp = target.closest('[data-lightbox-comp]');
      if (lbComp) {
        e.stopPropagation();
        const comp = lbComp.dataset.lightboxComp;
        const c1 = comp === 'cup' ? '#bf5af2' : comp === 'supercup' ? '#ffd60a' : '#0a84ff';
        const iconName = comp === 'cup' ? 'cup' : comp === 'supercup' ? 'star' : 'trophy';
        openLightbox({
          title: getCompName(comp),
          sub: formatSeasonFull(state.season),
          img: getMedia(`${comp}Logo`),
          iconName,
          c1,
          c2: '#14141c'
        });
        return;
      }

      // Download single match image
      const dlMatchBtn = target.closest('[data-dl-match]');
      if (dlMatchBtn) {
        e.stopPropagation();
        await triggerMatchDownload(dlMatchBtn.dataset.dlMatch, dlMatchBtn.dataset.dlComp);
        return;
      }

      // Download matchday image
      if (target.closest('#btnDownloadMatchdayImg')) {
        await triggerMatchdayDownload();
        return;
      }

      // Download standings image
      if (target.closest('#btnDownloadStandingsImg')) {
        await triggerStandingsDownload();
        return;
      }

      // Simulate single match
      const simBtn = target.closest('[data-sim-match]');
      if (simBtn) {
        e.stopPropagation();
        const matchId = simBtn.dataset.simMatch;
        const comp = simBtn.dataset.simComp;
        const reopen = simBtn.dataset.reopenModal === 'true';
        Engine.simulateMatch(state, comp, matchId);
        if (comp === 'league') {
          ui.selectedStandingsDay = getLatestPlayedMatchday();
        }
        save();
        render();
        if (reopen) openMatchModal(matchId, comp);
        return;
      }

      // Open match H2H modal
      const matchCard = target.closest('[data-open-match]');
      if (matchCard) {
        openMatchModal(matchCard.dataset.openMatch, matchCard.dataset.matchComp);
        return;
      }

      // Open club profile
      const clubLink = target.closest('[data-open-club]');
      if (clubLink) {
        navigateTo('club-profile', clubLink.dataset.openClub);
        return;
      }

      // Open club create/edit form
      const formBtn = target.closest('[data-open-club-form]');
      if (formBtn) {
        openClubFormModal(formBtn.dataset.openClubForm);
        return;
      }

      // League tabs
      const leagueTab = target.closest('[data-league-tab]');
      if (leagueTab) {
        ui.leagueTab = leagueTab.dataset.leagueTab;
        if (ui.leagueTab === 'standings') {
          ui.selectedStandingsDay = getLatestPlayedMatchday();
        }
        render();
        return;
      }

      // Matchday selector
      const mdBtn = target.closest('[data-matchday]');
      if (mdBtn) {
        ui.selectedMatchday = parseInt(mdBtn.dataset.matchday, 10);
        render();
        return;
      }

      // Standings matchday selector
      const stDayBtn = target.closest('[data-standings-day]');
      if (stDayBtn) {
        ui.selectedStandingsDay = parseInt(stDayBtn.dataset.standingsDay, 10);
        render();
        return;
      }

      // Cup tabs & round selector
      const cupTab = target.closest('[data-cup-tab]');
      if (cupTab) {
        ui.cupTab = cupTab.dataset.cupTab;
        render();
        return;
      }

      const cupRoundBtn = target.closest('[data-cup-round]');
      if (cupRoundBtn) {
        ui.selectedCupRound = parseInt(cupRoundBtn.dataset.cupRound, 10);
        render();
        return;
      }

      // Supercup tabs
      const scTab = target.closest('[data-supercup-tab]');
      if (scTab) {
        ui.supercupTab = scTab.dataset.supercupTab;
        render();
        return;
      }

      // Start season
      if (target.closest('#btnStartSeason')) {
        Engine.startSeason(state);
        ui.selectedMatchday = 1;
        ui.selectedStandingsDay = 1;
        ui.selectedCupRound = 0;
        save();
        render();
        return;
      }

      // Simulate entire matchday
      if (target.closest('#btnSimMatchday')) {
        Engine.simulateMatchday(state, ui.selectedMatchday - 1);
        ui.selectedStandingsDay = getLatestPlayedMatchday();
        save();
        render();
        return;
      }

      // Simulate cup round
      if (target.closest('#btnSimCupRound')) {
        Engine.simulateCupRound(state, ui.selectedCupRound);
        save();
        render();
        return;
      }

      // Advance to next season
      if (target.closest('#btnFinishSeason')) {
        const nextSeason = state.season + 1;
        if (!confirm(`¿Finalizar ${formatSeasonFull(state.season)} e iniciar ${formatSeasonFull(nextSeason)}?`)) return;
        Engine.advanceSeason(state);
        ui.selectedMatchday = 1;
        ui.selectedStandingsDay = 1;
        ui.selectedCupRound = 0;
        save();
        render();
        return;
      }

      // Toggle club active/bank
      if (target.closest('#btnToggleClubActive')) {
        const club = getClub(ui.profileClubId);
        if (club) {
          club.active = club.active === false;
          save();
          render();
        }
        return;
      }

      // Rivalries modal & delete rivalry
      if (target.closest('#btnOpenRivalries')) {
        openRivalriesModal();
        return;
      }

      const delRiv = target.closest('[data-del-rivalry]');
      if (delRiv) {
        Engine.removeRivalry(state, delRiv.dataset.delRivalry);
        save();
        openRivalriesModal();
        return;
      }

      // Settings: clear media
      const clearMedia = target.closest('[data-clear-media]');
      if (clearMedia) {
        const key = clearMedia.dataset.clearMedia;
        if (state.settings && state.settings.media) {
          state.settings.media[key] = '';
          save();
          render();
        }
        return;
      }

      // Settings: save names & size
      if (target.closest('#btnSaveSettings')) {
        state.settings = state.settings || { media: {} };
        state.settings.leagueName = document.getElementById('setLeagueName').value.trim() || 'Primera División';
        state.settings.cupName = document.getElementById('setCupName').value.trim() || 'Copa Nacional';
        state.settings.supercupName = document.getElementById('setSupercupName').value.trim() || 'Supercopa';
        let sz = parseInt(document.getElementById('setLeagueSize').value, 10) || 8;
        if (sz % 2 !== 0) sz += 1;
        state.settings.leagueSize = Math.max(4, Math.min(24, sz));
        save();
        render();
        return;
      }

      // Settings: export JSON
      if (target.closest('#btnExportJson')) {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `pitchsim-T${state.season}-${getSeasonYear(state.season)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        return;
      }

      // Settings: reset all
      if (target.closest('#btnResetAll')) {
        if (!confirm('¿Seguro que deseas borrar todos los clubes, temporadas y estadísticas?')) return;
        state = Engine.resetState();
        ui.view = 'league';
        ui.selectedMatchday = 1;
        ui.selectedStandingsDay = 1;
        render();
        return;
      }
    });

    // File uploads (Settings media + JSON import)
    document.addEventListener('change', async (e) => {
      const target = e.target;

      if (target.dataset && target.dataset.uploadMedia) {
        const file = target.files && target.files[0];
        if (!file) return;
        const dataUrl = await readImageAsDataUrl(file, 512);
        state.settings = state.settings || {};
        state.settings.media = state.settings.media || {};
        state.settings.media[target.dataset.uploadMedia] = dataUrl;
        save();
        render();
        return;
      }

      if (target.id === 'inputImportJson') {
        const file = target.files && target.files[0];
        if (!file) return;
        try {
          const text = await file.text();
          const parsed = JSON.parse(text);
          if (!parsed || !Array.isArray(parsed.clubs)) throw new Error('Formato inválido');
          state = Engine.normalizeState ? Engine.normalizeState(parsed) : parsed;
          save();
          ui.selectedMatchday = getFirstPendingMatchday();
          ui.selectedStandingsDay = getLatestPlayedMatchday();
          render();
        } catch (err) {
          alert('No se pudo importar el archivo JSON.');
        }
      }
    });
  }

  // --------------------------------------------------------------------------
  // Boot
  // --------------------------------------------------------------------------

  document.addEventListener('DOMContentLoaded', () => {
    ui.selectedMatchday = getFirstPendingMatchday();
    ui.selectedStandingsDay = getLatestPlayedMatchday();
    bindGlobalEvents();
    render();
  });
})();