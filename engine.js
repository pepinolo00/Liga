/* ==========================================================================
   PitchSim Engine v2 · IndexedDB + 1867 Calendar + Full Federation Logic
   ========================================================================== */

const PitchDB = (() => {
  const DB_NAME = "PitchSimDB_v2";
  const STORE_NAME = "state";
  const RECORD_KEY = "federation_main";
  const FALLBACK_KEY = "pitchsim_fallback_v2";

  function openDB() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") {
        reject(new Error("IndexedDB no disponible"));
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function load() {
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(RECORD_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch (err) {
      console.warn("IndexedDB load fallback:", err);
      try {
        const raw = localStorage.getItem(FALLBACK_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    }
  }

  async function save(data) {
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        const req = store.put(data, RECORD_KEY);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    } catch (err) {
      console.warn("IndexedDB save fallback:", err);
      try {
        localStorage.setItem(FALLBACK_KEY, JSON.stringify(data));
      } catch (e2) {
        console.error("Storage full:", e2);
      }
    }
  }

  async function clear() {
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        const req = store.delete(RECORD_KEY);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    } catch {
      // ignore
    }
    try {
      localStorage.removeItem(FALLBACK_KEY);
    } catch {
      // ignore
    }
  }

  return { load, save, clear };
})();

const PitchEngine = (() => {
  const INITIAL_RATING = 50;
  const MAX_STADIUM_CAPACITY = 95000;
  const MIN_STADIUM_CAPACITY = 500;
  const START_YEAR = 1867;
  const ZERO_SUM_DELTAS = [5, 4, 4, 3, 3, 2, 2, 1, 1, 1, -1, -1, -1, -2, -2, -3, -3, -4, -4, -5];

  const DAYS_ES = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  const MONTHS_ES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

  function uid(prefix = "id") {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function cleanFloat(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function formatExact(n) {
    return cleanFloat(n).toFixed(2);
  }

  function formatNumber(n) {
    return Math.round(Number(n) || 0).toLocaleString("es-MX");
  }

  function formatSeason(startYear) {
    return `${startYear}–${startYear + 1}`;
  }

  function formatSeasonShort(startYear) {
    const nextTwo = String(startYear + 1).slice(-2);
    return `${startYear}–${nextTwo}`;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function pairKey(aId, bId) {
    return aId < bId ? `${aId}__${bId}` : `${bId}__${aId}`;
  }

  // ---- UTC-safe Historical Calendar Helpers (1867 onward) ----
  function makeUTCDate(y, mZeroBased, d) {
    const dt = new Date(Date.UTC(2000, mZeroBased, d));
    dt.setUTCFullYear(y);
    return dt;
  }

  function dateToISO(dt) {
    const y = String(dt.getUTCFullYear()).padStart(4, "0");
    const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const d = String(dt.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function isoToDate(iso) {
    const [y, m, d] = String(iso).split("-").map(Number);
    return makeUTCDate(y, m - 1, d);
  }

  function addDaysISO(iso, days) {
    const dt = isoToDate(iso);
    dt.setUTCDate(dt.getUTCDate() + days);
    return dateToISO(dt);
  }

  function getFirstSaturdayOfAugust(year) {
    const dt = makeUTCDate(year, 7, 1); // Aug 1
    const diff = (6 - dt.getUTCDay() + 7) % 7;
    dt.setUTCDate(1 + diff);
    return dateToISO(dt);
  }

  function getLastSaturdayOfJuly(year) {
    const dt = makeUTCDate(year, 6, 31); // Jul 31
    const diff = (dt.getUTCDay() - 6 + 7) % 7;
    dt.setUTCDate(31 - diff);
    return dateToISO(dt);
  }

  function formatDateES(iso) {
    if (!iso) return "";
    const dt = isoToDate(iso);
    const dayName = DAYS_ES[dt.getUTCDay()];
    const dayNum = dt.getUTCDate();
    const monthName = MONTHS_ES[dt.getUTCMonth()];
    const year = dt.getUTCFullYear();
    return `${dayName} ${dayNum} ${monthName} ${year}`;
  }

  function buildSeasonCalendar(startYear) {
    const augSat = getFirstSaturdayOfAugust(startYear);
    // 42 Saturdays from first Saturday of August (~May end)
    // Reserve 5 Saturdays for Cup rounds:
    // week 10 (mid Oct) -> prelim
    // week 17 (early Dec) -> r16
    // week 26 (early Feb) -> qf
    // week 33 (late Mar) -> sf
    // week 40 (mid May) -> final
    const cupWeekMap = {
      10: "prelim",
      17: "r16",
      26: "qf",
      33: "sf",
      40: "final"
    };

    // Add 3 midweek Wednesdays for league so all 38 matchdays finish before Cup Final
    const midweekAfterWeeks = new Set([6, 20, 30]);
    const leagueDates = [];
    const cupDates = {};

    for (let w = 0; w <= 41; w++) {
      const satISO = addDaysISO(augSat, w * 7);
      if (cupWeekMap[w]) {
        cupDates[cupWeekMap[w]] = satISO;
      } else if (leagueDates.length < 38) {
        leagueDates.push(satISO);
      }
      if (midweekAfterWeeks.has(w) && leagueDates.length < 38) {
        leagueDates.push(addDaysISO(satISO, 4)); // Wednesday
      }
    }

    // Safety fill if needed
    while (leagueDates.length < 38) {
      leagueDates.push(addDaysISO(leagueDates[leagueDates.length - 1], 7));
    }

    const supercupDate = getLastSaturdayOfJuly(startYear);
    return { supercupDate, leagueDates, cupDates };
  }

  // ---- Initial State (Completely Empty — 0 Preloaded Clubs) ----
  function createInitialState() {
    return {
      version: 2,
      seasonNumber: 1,
      startYear: START_YEAR,
      cycleYear: 1,
      leagueStarted: false,
      awaitingNextSeason: false,
      settings: {
        federationName: "Federación de Fútbol",
        leagueName: "Primera División",
        cupName: "Copa Clásica",
        supercupName: "Supercopa Nacional",
        federationLogo: null,
        leagueLogo: null,
        leagueTrophy: null,
        cupLogo: null,
        cupTrophy: null,
        supercupLogo: null,
        supercupTrophy: null
      },
      divisions: [
        { id: "div1", name: "Primera División", tier: 1 }
      ],
      clubs: [],
      activeLeagueIds: [],
      season: null,
      lastChampions: null, // { leagueChampId, leagueRunnerId, cupChampId, cupRunnerId }
      lastLeagueOrder: [], // clubIds ordered 1..20 from last completed league
      lastSeasonSummary: null,
      allTimeTables: {
        div1: {}
      },
      palmares: {
        league: [],
        cup: [],
        supercup: []
      },
      rivalries: [],
      pairStats: {},
      matchLog: [],
      history: [],
      leagueAttendanceHistory: [],
      longestReplayRecord: null
    };
  }

  function ensureStateUpgraded(s) {
    const base = createInitialState();
    const merged = { ...base, ...s };
    merged.settings = { ...base.settings, ...(s.settings || {}) };
    merged.divisions = Array.isArray(s.divisions) && s.divisions.length ? s.divisions : base.divisions;
    merged.divisions[0].name = merged.settings.leagueName;
    merged.allTimeTables = s.allTimeTables || { div1: {} };
    if (!merged.allTimeTables.div1) merged.allTimeTables.div1 = {};
    merged.palmares = {
      league: (s.palmares && s.palmares.league) || [],
      cup: (s.palmares && s.palmares.cup) || [],
      supercup: (s.palmares && s.palmares.supercup) || []
    };
    merged.rivalries = Array.isArray(s.rivalries) ? s.rivalries : [];
    merged.pairStats = s.pairStats || {};
    merged.matchLog = Array.isArray(s.matchLog) ? s.matchLog : [];
    merged.history = Array.isArray(s.history) ? s.history : [];
    merged.leagueAttendanceHistory = Array.isArray(s.leagueAttendanceHistory) ? s.leagueAttendanceHistory : [];
    return merged;
  }

  // ---- Club Creation (Rating STRICTLY LOCKED at 50.00) ----
  function rollFanLoyaltyProfile() {
    const r = Math.random();
    // Independent of club strength: real chance of unconditional fans even on bad teams
    if (r < 0.18) {
      return { profile: "incondicional", score: Math.round(84 + Math.random() * 12) };
    }
    if (r < 0.50) {
      return { profile: "fiel", score: Math.round(66 + Math.random() * 16) };
    }
    if (r < 0.80) {
      return { profile: "exigente", score: Math.round(46 + Math.random() * 18) };
    }
    return { profile: "fria", score: Math.round(28 + Math.random() * 17) };
  }

  function createClub({
    name,
    abbr,
    founded,
    city,
    stadiumName,
    stadiumCapacity,
    color1,
    color2,
    crest = null
  }) {
    const cleanName = String(name || "").trim();
    const cleanAbbr = String(abbr || "").trim().toUpperCase().slice(0, 4);
    const cleanCap = clamp(Math.round(Number(stadiumCapacity) || 3000), MIN_STADIUM_CAPACITY, MAX_STADIUM_CAPACITY);
    const fan = rollFanLoyaltyProfile();

    return {
      id: uid("club"),
      name: cleanName,
      originalName: cleanName, // Immutable founding name
      abbr: cleanAbbr,
      founded: Number(founded) || START_YEAR,
      city: String(city || "").trim() || "Sin ciudad",
      stadiumName: String(stadiumName || "").trim() || `Campo de ${cleanName}`,
      stadiumCapacity: cleanCap,
      color1: color1 || "#0a84ff",
      color2: color2 || "#ffffff",
      crest: crest || null,
      rating: INITIAL_RATING, // ALWAYS 50.00 — never editable
      leagueTitles: 0,
      leagueRunnersUp: 0,
      cupTitles: 0,
      cupRunnersUp: 0,
      supercupTitles: 0,
      supercupRunnersUp: 0,
      doubles: 0,
      loyaltyProfile: fan.profile,
      loyaltyScore: fan.score,
      streak95: 0,
      attendanceHistory: [],
      bestAttendanceMatch: null,
      bestAttendanceSeason: null,
      records: {
        firstMatch: null,
        biggestWin: null,
        heaviestDefeat: null
      },
      identityHistory: [],
      stadiumHistory: [],
      // Hidden simulation state
      seasonEvent: 0,
      cupBonusNext: 0,
      cupBonusActive: 0,
      fiveYearPts: 0
    };
  }

  function getClubsMap(state) {
    const map = {};
    for (const c of state.clubs) map[c.id] = c;
    return map;
  }

  function getLoyaltyLabel(club) {
    const map = {
      incondicional: { text: "Incondicional", cls: "gold" },
      fiel: { text: "Fiel", cls: "" },
      exigente: { text: "Exigente", cls: "blue" },
      fria: { text: "Fría", cls: "bank" }
    };
    return map[club.loyaltyProfile] || { text: "Fiel", cls: "" };
  }

  // ---- Round-Robin League Fixture Generator (Circle Method, 38 Matchdays) ----
  function generateRoundRobin(clubIds, leagueDates, clubsMap) {
    const teams = shuffle(clubIds);
    const n = teams.length; // 20
    const half = n / 2;
    const firstHalf = [];
    const arr = [...teams];

    for (let round = 0; round < n - 1; round++) {
      const matches = [];
      for (let i = 0; i < half; i++) {
        const t1 = arr[i];
        const t2 = arr[n - 1 - i];
        const swap = (round % 2 === 1 && i === 0) || (i > 0 && (round + i) % 2 === 1);
        const homeId = swap ? t2 : t1;
        const awayId = swap ? t1 : t2;
        const homeClub = clubsMap[homeId];
        matches.push({
          id: uid("lm"),
          homeId,
          awayId,
          dateISO: leagueDates[round],
          stadiumName: homeClub.stadiumName,
          stadiumCapacity: homeClub.stadiumCapacity,
          neutral: false,
          played: false,
          homeGoals: null,
          awayGoals: null,
          attendance: null,
          attendancePct: null
        });
      }
      firstHalf.push({ matchday: round + 1, dateISO: leagueDates[round], matches });

      // Rotate all except index 0
      const last = arr.pop();
      arr.splice(1, 0, last);
    }

    const secondHalf = firstHalf.map((md, idx) => {
      const mdNum = idx + 20;
      const dISO = leagueDates[mdNum - 1];
      return {
        matchday: mdNum,
        dateISO: dISO,
        matches: md.matches.map((m) => {
          const homeClub = clubsMap[m.awayId];
          return {
            id: uid("lm"),
            homeId: m.awayId,
            awayId: m.homeId,
            dateISO: dISO,
            stadiumName: homeClub.stadiumName,
            stadiumCapacity: homeClub.stadiumCapacity,
            neutral: false,
            played: false,
            homeGoals: null,
            awayGoals: null,
            attendance: null,
            attendancePct: null
          };
        })
      };
    });

    return [...firstHalf, ...secondHalf];
  }

  function getNeutralCapacity(state) {
    const clubsMap = getClubsMap(state);
    const active = state.activeLeagueIds.map((id) => clubsMap[id]).filter(Boolean);
    if (!active.length) return 20000;
    const maxCap = Math.max(...active.map((c) => c.stadiumCapacity));
    const avgCap = active.reduce((s, c) => s + c.stadiumCapacity, 0) / active.length;
    const raw = Math.max(maxCap * 1.15, avgCap * 1.5, 12000);
    return clamp(Math.round(raw / 500) * 500, 12000, MAX_STADIUM_CAPACITY);
  }

  function createCupTie(roundKey, clubAId, clubBId, dateISO, neutral, state) {
    const clubsMap = getClubsMap(state);
    const homeClub = clubsMap[clubAId];
    return {
      id: uid("tie"),
      roundKey,
      winnerId: null,
      matches: [
        {
          id: uid("cm"),
          tieId: null,
          roundKey,
          replayNumber: 0,
          homeId: clubAId,
          awayId: clubBId,
          dateISO,
          stadiumName: neutral ? "Sede Neutral de la Federación" : homeClub.stadiumName,
          stadiumCapacity: neutral ? getNeutralCapacity(state) : homeClub.stadiumCapacity,
          neutral,
          played: false,
          homeGoals: null,
          awayGoals: null,
          attendance: null,
          attendancePct: null
        }
      ]
    };
  }

  function startSeason(state, selectedIds = null) {
    if (selectedIds) {
      if (selectedIds.length !== 20) throw new Error("Se requieren exactamente 20 clubes.");
      state.activeLeagueIds = [...selectedIds];
    }
    if (state.activeLeagueIds.length !== 20) {
      throw new Error("Debes seleccionar 20 clubes para iniciar la temporada.");
    }

    const clubsMap = getClubsMap(state);
    const startYear = state.startYear;
    const cal = buildSeasonCalendar(startYear);

    // Roll hidden 50% season event (±3) and activate Cup bonus
    for (const id of state.activeLeagueIds) {
      const c = clubsMap[id];
      if (!c) continue;
      if (Math.random() < 0.5) {
        const mag = [1, 1.5, 2, 2.5, 3][Math.floor(Math.random() * 5)];
        c.seasonEvent = Math.random() < 0.5 ? mag : -mag;
      } else {
        c.seasonEvent = 0;
      }
      c.cupBonusActive = c.cupBonusNext || 0;
      c.cupBonusNext = 0;
    }

    // Supercopa (from Season 2 onward, when previous champions exist)
    let supercup = null;
    if (state.lastChampions && state.lastChampions.leagueChampId && state.lastChampions.cupChampId) {
      const champL = state.lastChampions.leagueChampId;
      let rivalS = state.lastChampions.cupChampId;
      if (rivalS === champL) {
        rivalS = state.lastChampions.leagueRunnerId;
      }
      if (clubsMap[champL] && clubsMap[rivalS] && champL !== rivalS) {
        const neutralCap = getNeutralCapacity(state);
        supercup = {
          id: uid("sc"),
          winnerId: null,
          matches: [
            {
              id: uid("scm"),
              replayNumber: 0,
              homeId: champL,
              awayId: rivalS,
              dateISO: cal.supercupDate,
              stadiumName: "Sede Neutral de la Federación",
              stadiumCapacity: neutralCap,
              neutral: true,
              played: false,
              homeGoals: null,
              awayGoals: null,
              attendance: null,
              attendancePct: null
            }
          ]
        };
      }
    }

    // League fixtures
    const leagueFixtures = generateRoundRobin(state.activeLeagueIds, cal.leagueDates, clubsMap);

    // Cup Prelims (Top 12 of previous league get byes; Season 1 random)
    let byes = [];
    let prelimPool = [];
    const activeSet = new Set(state.activeLeagueIds);
    const prevValid = (state.lastLeagueOrder || []).filter((id) => activeSet.has(id));
    if (prevValid.length >= 12) {
      byes = prevValid.slice(0, 12);
      const byeSet = new Set(byes);
      prelimPool = shuffle(state.activeLeagueIds.filter((id) => !byeSet.has(id)));
    } else {
      const mixed = shuffle(state.activeLeagueIds);
      byes = mixed.slice(0, 12);
      prelimPool = mixed.slice(12);
    }

    const prelimTies = [];
    for (let i = 0; i < prelimPool.length; i += 2) {
      const tie = createCupTie("prelim", prelimPool[i], prelimPool[i + 1], cal.cupDates.prelim, false, state);
      tie.matches[0].tieId = tie.id;
      prelimTies.push(tie);
    }

    // Build chronological unified stage list
    const stages = [];
    if (supercup) {
      stages.push({
        type: "supercup",
        dateISO: cal.supercupDate,
        label: state.settings.supercupName
      });
    }
    for (const md of leagueFixtures) {
      stages.push({
        type: "league",
        matchday: md.matchday,
        dateISO: md.dateISO,
        label: `Jornada ${md.matchday}`
      });
    }
    const cupStageLabels = {
      prelim: `${state.settings.cupName} · Preliminar`,
      r16: `${state.settings.cupName} · Octavos`,
      qf: `${state.settings.cupName} · Cuartos`,
      sf: `${state.settings.cupName} · Semifinales`,
      final: `${state.settings.cupName} · Gran Final`
    };
    for (const rk of ["prelim", "r16", "qf", "sf", "final"]) {
      stages.push({
        type: "cup",
        roundKey: rk,
        dateISO: cal.cupDates[rk],
        label: cupStageLabels[rk]
      });
    }
    stages.sort((a, b) => a.dateISO.localeCompare(b.dateISO));

    const seasonAttendance = {};
    for (const id of state.activeLeagueIds) {
      seasonAttendance[id] = { homeMatches: 0, totalAtt: 0, totalCap: 0 };
    }

    state.season = {
      seasonNumber: state.seasonNumber,
      startYear,
      label: formatSeason(startYear),
      shortLabel: formatSeasonShort(startYear),
      divisionId: "div1",
      activeIds: [...state.activeLeagueIds],
      supercup,
      leagueFixtures,
      titlePlayoff: null,
      cup: {
        dates: cal.cupDates,
        byes,
        rounds: {
          prelim: prelimTies,
          r16: [],
          qf: [],
          sf: [],
          final: []
        }
      },
      stages,
      seasonAttendance,
      leagueTotalAtt: 0,
      leagueTotalCap: 0,
      leagueMatchesPlayed: 0
    };

    state.leagueStarted = true;
    state.awaitingNextSeason = false;
    return state.season;
  }

  function startNextSeason(state, selectedIds = null) {
    state.seasonNumber += 1;
    state.startYear += 1;
    state.cycleYear = state.cycleYear >= 5 ? 1 : state.cycleYear + 1;
    return startSeason(state, selectedIds);
  }

  // ---- Standings with Premier League Tiebreakers + Last 5 Form ----
  function computeStandings(state) {
    if (!state.season) return [];
    const tableMap = {};
    for (const id of state.season.activeIds) {
      tableMap[id] = {
        clubId: id,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        gf: 0,
        ga: 0,
        gd: 0,
        pts: 0,
        form: []
      };
    }

    const playedMatches = [];
    for (const md of state.season.leagueFixtures) {
      for (const m of md.matches) {
        if (!m.played) continue;
        playedMatches.push(m);
        const h = tableMap[m.homeId];
        const a = tableMap[m.awayId];
        if (!h || !a) continue;

        h.played++;
        a.played++;
        h.gf += m.homeGoals;
        h.ga += m.awayGoals;
        a.gf += m.awayGoals;
        a.ga += m.homeGoals;

        if (m.homeGoals > m.awayGoals) {
          h.won++; h.pts += 3; h.form.push("W");
          a.lost++; a.form.push("L");
        } else if (m.homeGoals < m.awayGoals) {
          a.won++; a.pts += 3; a.form.push("W");
          h.lost++; h.form.push("L");
        } else {
          h.drawn++; h.pts += 1; h.form.push("D");
          a.drawn++; a.pts += 1; a.form.push("D");
        }
      }
    }

    const rows = Object.values(tableMap).map((r) => {
      r.gd = r.gf - r.ga;
      r.form = r.form.slice(-5);
      return r;
    });

    function h2hCompare(clubAId, clubBId) {
      let ptsA = 0, ptsB = 0, gfA = 0, gfB = 0, awayA = 0, awayB = 0;
      for (const m of playedMatches) {
        if (m.homeId === clubAId && m.awayId === clubBId) {
          gfA += m.homeGoals; gfB += m.awayGoals; awayB += m.awayGoals;
          if (m.homeGoals > m.awayGoals) ptsA += 3;
          else if (m.homeGoals < m.awayGoals) ptsB += 3;
          else { ptsA++; ptsB++; }
        } else if (m.homeId === clubBId && m.awayId === clubAId) {
          gfB += m.homeGoals; gfA += m.awayGoals; awayA += m.awayGoals;
          if (m.homeGoals > m.awayGoals) ptsB += 3;
          else if (m.homeGoals < m.awayGoals) ptsA += 3;
          else { ptsA++; ptsB++; }
        }
      }
      if (ptsB !== ptsA) return ptsB - ptsA;
      if ((gfB - gfA) !== 0) return (gfB - gfA);
      if (awayB !== awayA) return awayB - awayA;
      return 0;
    }

    const clubsMap = getClubsMap(state);

    rows.sort((a, b) => {
      if (b.pts !== a.pts) return b.pts - a.pts;
      if (b.gd !== a.gd) return b.gd - a.gd;
      if (b.gf !== a.gf) return b.gf - a.gf;
      const h2h = h2hCompare(a.clubId, b.clubId);
      if (h2h !== 0) return h2h;
      const na = clubsMap[a.clubId]?.name || "";
      const nb = clubsMap[b.clubId]?.name || "";
      return na.localeCompare(nb);
    });

    // If Title Playoff was played, winner is strictly 1st
    if (state.season.titlePlayoff && state.season.titlePlayoff.played) {
      const po = state.season.titlePlayoff;
      const winnerId = po.homeGoals > po.awayGoals ? po.homeId : po.awayId;
      const idx = rows.findIndex((r) => r.clubId === winnerId);
      if (idx > 0) {
        const [winRow] = rows.splice(idx, 1);
        rows.unshift(winRow);
      }
    }

    return rows;
  }

  function isTopTwoDeadlocked(state, table) {
    if (table.length < 2) return false;
    const a = table[0];
    const b = table[1];
    if (a.pts !== b.pts || a.gd !== b.gd || a.gf !== b.gf) return false;
    // Check H2H
    let ptsA = 0, ptsB = 0, gfA = 0, gfB = 0, awayA = 0, awayB = 0;
    for (const md of state.season.leagueFixtures) {
      for (const m of md.matches) {
        if (!m.played) continue;
        if (m.homeId === a.clubId && m.awayId === b.clubId) {
          gfA += m.homeGoals; gfB += m.awayGoals; awayB += m.awayGoals;
          if (m.homeGoals > m.awayGoals) ptsA += 3;
          else if (m.homeGoals < m.awayGoals) ptsB += 3;
          else { ptsA++; ptsB++; }
        } else if (m.homeId === b.clubId && m.awayId === a.clubId) {
          gfB += m.homeGoals; gfA += m.awayGoals; awayA += m.awayGoals;
          if (m.homeGoals > m.awayGoals) ptsB += 3;
          else if (m.homeGoals < m.awayGoals) ptsA += 3;
          else { ptsA++; ptsB++; }
        }
      }
    }
    return ptsA === ptsB && gfA === gfB && awayA === awayB;
  }

  // ---- Stage Finder ----
  function getCurrentStage(state) {
    if (!state.season || state.awaitingNextSeason) return null;

    for (const st of state.season.stages) {
      if (st.type === "supercup") {
        if (state.season.supercup && !state.season.supercup.winnerId) {
          return { ...st, label: state.settings.supercupName };
        }
      } else if (st.type === "league") {
        const md = state.season.leagueFixtures[st.matchday - 1];
        const hasPending = md.matches.some((m) => !m.played);
        if (hasPending) {
          return { ...st, label: `${state.settings.leagueName} · Jornada ${st.matchday}` };
        }
        if (st.matchday === 38 && state.season.titlePlayoff && !state.season.titlePlayoff.played) {
          return { ...st, label: `${state.settings.leagueName} · Desempate Título` };
        }
      } else if (st.type === "cup") {
        const ties = state.season.cup.rounds[st.roundKey] || [];
        if (ties.length > 0 && ties.some((t) => !t.winnerId)) {
          const rNames = {
            prelim: "Preliminar",
            r16: "Octavos",
            qf: "Cuartos",
            sf: "Semifinales",
            final: "Gran Final"
          };
          return { ...st, label: `${state.settings.cupName} · ${rNames[st.roundKey]}` };
        }
      }
    }

    // Fallback check for titlePlayoff if created after Cup final
    if (state.season.titlePlayoff && !state.season.titlePlayoff.played) {
      return {
        type: "league",
        matchday: 38,
        dateISO: state.season.titlePlayoff.dateISO,
        label: `${state.settings.leagueName} · Desempate Título`
      };
    }

    return null;
  }

  // ---- Rivalries & H2H ----
  function getRivalry(state, clubAId, clubBId) {
    const k = pairKey(clubAId, clubBId);
    return (state.rivalries || []).find((r) => pairKey(r.clubAId, r.clubBId) === k) || null;
  }

  function getClubRivalries(state, clubId) {
    return (state.rivalries || []).filter((r) => r.clubAId === clubId || r.clubBId === clubId);
  }

  function addRivalry(state, clubAId, clubBId, name, organic = false, reason = "") {
    const k = pairKey(clubAId, clubBId);
    const existing = state.rivalries.find((r) => pairKey(r.clubAId, r.clubBId) === k);
    const cleanName = String(name || "").trim() || "Clásico";
    if (existing) {
      existing.name = cleanName;
      return existing;
    }
    const riv = {
      id: uid("riv"),
      clubAId,
      clubBId,
      name: cleanName,
      organic,
      reason,
      createdSeason: state.season ? state.season.label : formatSeason(state.startYear)
    };
    state.rivalries.push(riv);
    return riv;
  }

  function removeRivalry(state, rivId) {
    state.rivalries = (state.rivalries || []).filter((r) => r.id !== rivId);
  }

  function getH2H(state, clubAId, clubBId) {
    const k = pairKey(clubAId, clubBId);
    let played = 0, aWins = 0, bWins = 0, draws = 0;
    let aGoalsFor = 0, aGoalsAgainst = 0;
    const recent = [];

    for (let i = state.matchLog.length - 1; i >= 0; i--) {
      const rec = state.matchLog[i];
      if (rec.pair !== k) continue;
      played++;
      const aIsHome = rec.homeId === clubAId;
      const gA = aIsHome ? rec.homeGoals : rec.awayGoals;
      const gB = aIsHome ? rec.awayGoals : rec.homeGoals;
      aGoalsFor += gA;
      aGoalsAgainst += gB;
      if (gA > gB) aWins++;
      else if (gB > gA) bWins++;
      else draws++;
      if (recent.length < 10) recent.push(rec);
    }

    return {
      played,
      aWins,
      bWins,
      draws,
      aGoalsFor,
      aGoalsAgainst,
      bGoalsFor: aGoalsAgainst,
      bGoalsAgainst: aGoalsFor,
      recent
    };
  }

  // ---- Attendance & Crowd Engine ----
  function computeMatchAttendance(state, match, competition, homeClub, awayClub) {
    const cap = match.stadiumCapacity || homeClub.stadiumCapacity || 3000;

    // Neutral venue matches (Supercopa, Cup Final, Title Playoff) pack heavily
    if (match.neutral) {
      let pct = 0.86 + Math.random() * 0.14;
      if (competition === "supercup") pct = 0.78 + Math.random() * 0.20;
      if (getRivalry(state, homeClub.id, awayClub.id)) pct = Math.min(1.0, pct + 0.08);
      pct = clamp(pct, 0.55, 1.0);
      return {
        attendance: Math.min(cap, Math.round(cap * pct)),
        attendancePct: cleanFloat(pct * 100)
      };
    }

    // Current league standing position of home & away
    const standings = computeStandings(state);
    const homePos = Math.max(1, standings.findIndex((r) => r.clubId === homeClub.id) + 1);
    const awayPos = Math.max(1, standings.findIndex((r) => r.clubId === awayClub.id) + 1);

    // Base attendance strictly from loyalty score (independent of team quality!)
    let basePct = (homeClub.loyaltyScore || 65) / 100;

    // Sensitivity to league position depends on fan profile
    let posEffect = 0;
    if (homeClub.loyaltyProfile === "incondicional") {
      // Unconditional fans pack the stadium even at 20th place
      posEffect = ((10 - homePos) / 10) * 0.04 + 0.08;
    } else if (homeClub.loyaltyProfile === "fiel") {
      posEffect = ((10 - homePos) / 10) * 0.11 + 0.03;
    } else if (homeClub.loyaltyProfile === "exigente") {
      posEffect = ((10 - homePos) / 10) * 0.22;
    } else {
      // fria
      posEffect = ((10 - homePos) / 10) * 0.26 - 0.04;
    }

    // Opponent draw (top teams & trophy giants attract visitors)
    let oppBoost = 0;
    if (awayPos <= 4) oppBoost += 0.07;
    if ((awayClub.leagueTitles || 0) >= 3) oppBoost += 0.04;

    // Same-city derby & Official/Organic Clásico
    const sameCity = homeClub.city && awayClub.city &&
      homeClub.city.toLowerCase() === awayClub.city.toLowerCase() &&
      homeClub.city.toLowerCase() !== "sin ciudad";
    const rivalry = getRivalry(state, homeClub.id, awayClub.id);

    let eventBoost = 0;
    if (sameCity) eventBoost += 0.10;
    if (rivalry) eventBoost += 0.18;
    if (competition === "cup") {
      if (match.roundKey === "sf") eventBoost += 0.16;
      else if (match.roundKey === "qf") eventBoost += 0.10;
      else if (match.roundKey === "r16") eventBoost += 0.05;
      if ((match.replayNumber || 0) > 0) eventBoost += 0.09;
    }

    // Weather / matchday variance ±6%
    const variance = (Math.random() * 0.12) - 0.06;
    const finalPct = clamp(basePct + posEffect + oppBoost + eventBoost + variance, 0.14, 1.0);
    const attendance = Math.min(cap, Math.round(cap * finalPct));
    const attendancePct = cleanFloat((attendance / cap) * 100);
    return { attendance, attendancePct };
  }

  // ---- Poisson Goal Sampler ----
  function samplePoisson(lambda) {
    const L = Math.exp(-clamp(lambda, 0.12, 5.5));
    let k = 0;
    let p = 1;
    do {
      k++;
      p *= Math.random();
    } while (p > L && k < 12);
    return k - 1;
  }

  function recordMatchForClub(club, rival, match, isHome, compLabel, seasonLabel) {
    const gf = isHome ? match.homeGoals : match.awayGoals;
    const ga = isHome ? match.awayGoals : match.homeGoals;
    const diff = gf - ga;

    const snapshot = {
      dateISO: match.dateISO,
      season: seasonLabel,
      competition: compLabel,
      stadium: match.stadiumName,
      rivalId: rival.id,
      rivalName: rival.name,
      rivalAbbr: rival.abbr,
      isHome,
      gf,
      ga,
      scoreText: isHome ? `${gf} - ${ga}` : `${gf} - ${ga}`
    };

    if (!club.records) club.records = { firstMatch: null, biggestWin: null, heaviestDefeat: null };

    if (!club.records.firstMatch) {
      club.records.firstMatch = snapshot;
    }

    if (diff > 0) {
      const cur = club.records.biggestWin;
      if (!cur || diff > (cur.gf - cur.ga) || (diff === (cur.gf - cur.ga) && gf > cur.gf)) {
        club.records.biggestWin = snapshot;
      }
    } else if (diff < 0) {
      const cur = club.records.heaviestDefeat;
      const lossMag = ga - gf;
      const curMag = cur ? (cur.ga - cur.gf) : -1;
      if (!cur || lossMag > curMag || (lossMag === curMag && ga > cur.ga)) {
        club.records.heaviestDefeat = snapshot;
      }
    }
  }

  function simulateMatchCore(state, match, competition, labelForLog) {
    if (match.played) return match;
    const clubsMap = getClubsMap(state);
    const home = clubsMap[match.homeId];
    const away = clubsMap[match.awayId];

    // 1. Attendance
    const att = computeMatchAttendance(state, match, competition, home, away);
    match.attendance = att.attendance;
    match.attendancePct = att.attendancePct;

    // 2. Effective Strength (Rating + Hidden Season Event + Cup Bonus + Tournament Prestige + Crowd Home Adv)
    const homePrestige = competition === "cup"
      ? Math.min(5, Math.floor((home.cupTitles || 0) / 5))
      : Math.min(5, Math.floor((home.leagueTitles || 0) / 5));
    const awayPrestige = competition === "cup"
      ? Math.min(5, Math.floor((away.cupTitles || 0) / 5))
      : Math.min(5, Math.floor((away.leagueTitles || 0) / 5));

    let homeAdv = 0;
    if (!match.neutral) {
      if (att.attendancePct >= 90) homeAdv = 3.0;
      else if (att.attendancePct < 45) homeAdv = 1.5;
      else homeAdv = 2.5;
    }

    const strH = home.rating + (home.seasonEvent || 0) + (home.cupBonusActive || 0) + homePrestige + homeAdv;
    const strA = away.rating + (away.seasonEvent || 0) + (away.cupBonusActive || 0) + awayPrestige;
    const diff = strH - strA;

    const baseGoals = 1.28;
    const lambdaH = clamp(baseGoals * Math.exp(diff * 0.028), 0.25, 4.2);
    const lambdaA = clamp(baseGoals * Math.exp(-diff * 0.028), 0.25, 4.2);

    match.homeGoals = samplePoisson(lambdaH);
    match.awayGoals = samplePoisson(lambdaA);
    match.played = true;

    // 3. Log H2H
    state.matchLog.push({
      pair: pairKey(home.id, away.id),
      season: state.season.shortLabel,
      dateISO: match.dateISO,
      label: labelForLog,
      competition,
      homeId: home.id,
      awayId: away.id,
      homeGoals: match.homeGoals,
      awayGoals: match.awayGoals,
      stadium: match.stadiumName,
      attendance: match.attendance,
      attendancePct: match.attendancePct
    });

    // 4. Club Records
    recordMatchForClub(home, away, match, true, labelForLog, state.season.label);
    recordMatchForClub(away, home, match, false, labelForLog, state.season.label);

    // 5. Attendance stats (Home matches + League aggregate)
    if (!match.neutral) {
      if (!state.season.seasonAttendance[home.id]) {
        state.season.seasonAttendance[home.id] = { homeMatches: 0, totalAtt: 0, totalCap: 0 };
      }
      const sa = state.season.seasonAttendance[home.id];
      sa.homeMatches += 1;
      sa.totalAtt += match.attendance;
      sa.totalCap += match.stadiumCapacity;

      if (
        !home.bestAttendanceMatch ||
        match.attendance > home.bestAttendanceMatch.attendance
      ) {
        home.bestAttendanceMatch = {
          attendance: match.attendance,
          capacity: match.stadiumCapacity,
          pct: match.attendancePct,
          dateISO: match.dateISO,
          season: state.season.label,
          rivalName: away.name,
          rivalAbbr: away.abbr,
          stadium: match.stadiumName
        };
      }
    }

    if (competition === "league") {
      state.season.leagueTotalAtt += match.attendance;
      state.season.leagueTotalCap += match.stadiumCapacity;
      state.season.leagueMatchesPlayed += 1;
    }

    return match;
  }

  function updateReplayRecord(state, replays, clubA, clubB, compLabel) {
    if (replays <= 0) return;
    if (!state.longestReplayRecord || replays > state.longestReplayRecord.replays) {
      state.longestReplayRecord = {
        replays,
        season: state.season.label,
        clubA: clubA.name,
        clubB: clubB.name,
        label: compLabel
      };
    }
  }

  // ---- Advance Cup Rounds ----
  function checkAndAdvanceCup(state) {
    const cup = state.season.cup;
    const order = ["prelim", "r16", "qf", "sf", "final"];

    for (let i = 0; i < order.length - 1; i++) {
      const curKey = order[i];
      const nextKey = order[i + 1];
      const curTies = cup.rounds[curKey];
      const nextTies = cup.rounds[nextKey];

      if (curTies.length > 0 && nextTies.length === 0 && curTies.every((t) => Boolean(t.winnerId))) {
        let pool = curTies.map((t) => t.winnerId);
        if (curKey === "prelim") {
          pool = [...pool, ...cup.byes];
        }
        pool = shuffle(pool);
        const isFinal = nextKey === "final";
        const newTies = [];
        for (let j = 0; j < pool.length; j += 2) {
          const tie = createCupTie(nextKey, pool[j], pool[j + 1], cup.dates[nextKey], isFinal, state);
          tie.matches[0].tieId = tie.id;
          newTies.push(tie);
        }
        cup.rounds[nextKey] = newTies;
      }
    }
  }

  function findAndSimulateMatch(state, competition, matchId) {
    const clubsMap = getClubsMap(state);

    if (competition === "supercup" && state.season.supercup) {
      const sc = state.season.supercup;
      const m = sc.matches.find((x) => x.id === matchId);
      if (!m || m.played) return;
      const lbl = m.replayNumber > 0
        ? `${state.settings.supercupName} · Replay ${m.replayNumber}`
        : state.settings.supercupName;
      simulateMatchCore(state, m, "supercup", lbl);

      if (m.homeGoals === m.awayGoals) {
        const nextReplay = m.replayNumber + 1;
        sc.matches.push({
          id: uid("scm"),
          replayNumber: nextReplay,
          homeId: m.homeId,
          awayId: m.awayId,
          dateISO: addDaysISO(m.dateISO, 3),
          stadiumName: m.stadiumName,
          stadiumCapacity: m.stadiumCapacity,
          neutral: true,
          played: false,
          homeGoals: null,
          awayGoals: null,
          attendance: null,
          attendancePct: null
        });
        updateReplayRecord(state, nextReplay, clubsMap[m.homeId], clubsMap[m.awayId], state.settings.supercupName);
      } else {
        sc.winnerId = m.homeGoals > m.awayGoals ? m.homeId : m.awayId;
        if (m.replayNumber >= 4) {
          markEpicReplayPair(state, m.homeId, m.awayId);
        }
      }
    } else if (competition === "league") {
      if (state.season.titlePlayoff && state.season.titlePlayoff.id === matchId) {
        const po = state.season.titlePlayoff;
        if (!po.played) {
          simulateMatchCore(state, po, "league", `${state.settings.leagueName} · Desempate`);
          if (po.homeGoals === po.awayGoals) {
            // Replay neutral playoff if drawn
            state.season.titlePlayoff = {
              ...po,
              id: uid("po"),
              dateISO: addDaysISO(po.dateISO, 3),
              played: false,
              homeGoals: null,
              awayGoals: null,
              attendance: null,
              attendancePct: null
            };
          }
        }
      } else {
        for (const md of state.season.leagueFixtures) {
          const m = md.matches.find((x) => x.id === matchId);
          if (m && !m.played) {
            simulateMatchCore(state, m, "league", `Liga J${md.matchday}`);
            break;
          }
        }
        // Check if J38 finished and top 2 are deadlocked
        const allLeagueDone = state.season.leagueFixtures.every((md) => md.matches.every((m) => m.played));
        if (allLeagueDone && !state.season.titlePlayoff) {
          const table = computeStandings(state);
          if (isTopTwoDeadlocked(state, table)) {
            const lastDate = state.season.leagueFixtures[37].dateISO;
            state.season.titlePlayoff = {
              id: uid("po"),
              homeId: table[0].clubId,
              awayId: table[1].clubId,
              dateISO: addDaysISO(lastDate, 4),
              stadiumName: "Sede Neutral de la Federación",
              stadiumCapacity: getNeutralCapacity(state),
              neutral: true,
              played: false,
              homeGoals: null,
              awayGoals: null,
              attendance: null,
              attendancePct: null
            };
          }
        }
      }
    } else if (competition === "cup") {
      const rNames = {
        prelim: "Preliminar",
        r16: "Octavos",
        qf: "Cuartos",
        sf: "Semifinales",
        final: "Final"
      };
      const rounds = state.season.cup.rounds;
      for (const rk of Object.keys(rounds)) {
        for (const tie of rounds[rk]) {
          const m = tie.matches.find((x) => x.id === matchId);
          if (!m || m.played) continue;

          const lbl = m.replayNumber > 0
            ? `Copa · ${rNames[rk]} · R${m.replayNumber}`
            : `Copa · ${rNames[rk]}`;
          simulateMatchCore(state, m, "cup", lbl);

          if (m.homeGoals === m.awayGoals) {
            const nextReplay = m.replayNumber + 1;
            const isNeutral = rk === "final";
            const nextHomeId = isNeutral ? m.homeId : m.awayId;
            const nextAwayId = isNeutral ? m.awayId : m.homeId;
            const nextHomeClub = clubsMap[nextHomeId];
            tie.matches.push({
              id: uid("cm"),
              tieId: tie.id,
              roundKey: rk,
              replayNumber: nextReplay,
              homeId: nextHomeId,
              awayId: nextAwayId,
              dateISO: addDaysISO(m.dateISO, nextReplay % 2 === 1 ? 4 : 3),
              stadiumName: isNeutral ? "Sede Neutral de la Federación" : nextHomeClub.stadiumName,
              stadiumCapacity: isNeutral ? m.stadiumCapacity : nextHomeClub.stadiumCapacity,
              neutral: isNeutral,
              played: false,
              homeGoals: null,
              awayGoals: null,
              attendance: null,
              attendancePct: null
            });
            updateReplayRecord(state, nextReplay, clubsMap[m.homeId], clubsMap[m.awayId], `${state.settings.cupName} (${rNames[rk]})`);
          } else {
            tie.winnerId = m.homeGoals > m.awayGoals ? m.homeId : m.awayId;
            if (m.replayNumber >= 4) {
              markEpicReplayPair(state, m.homeId, m.awayId);
            }
          }
          checkAndAdvanceCup(state);
          break;
        }
      }
    }

    checkSeasonCompletion(state);
  }

  function markEpicReplayPair(state, aId, bId) {
    const k = pairKey(aId, bId);
    if (!state.pairStats[k]) {
      state.pairStats[k] = { clubAId: aId, clubBId: bId, cupFinals: 0, leagueTitleRaces: 0, supercupFinals: 0, epicReplays: 0 };
    }
    state.pairStats[k].epicReplays += 1;
  }

  function simulateSingleMatch(state, competition, matchId) {
    if (!state.season || state.awaitingNextSeason) return;
    findAndSimulateMatch(state, competition, matchId);
  }

  function simulateCurrentStageRemaining(state) {
    const stage = getCurrentStage(state);
    if (!stage) return;

    if (stage.type === "supercup") {
      const sc = state.season.supercup;
      if (sc && !sc.winnerId) {
        const latest = sc.matches[sc.matches.length - 1];
        if (!latest.played) findAndSimulateMatch(state, "supercup", latest.id);
      }
    } else if (stage.type === "league") {
      const md = state.season.leagueFixtures[stage.matchday - 1];
      for (const m of md.matches) {
        if (!m.played) findAndSimulateMatch(state, "league", m.id);
      }
      if (stage.matchday === 38 && state.season.titlePlayoff && !state.season.titlePlayoff.played) {
        findAndSimulateMatch(state, "league", state.season.titlePlayoff.id);
      }
    } else if (stage.type === "cup") {
      const ties = state.season.cup.rounds[stage.roundKey] || [];
      for (const tie of ties) {
        if (!tie.winnerId) {
          const latest = tie.matches[tie.matches.length - 1];
          if (!latest.played) findAndSimulateMatch(state, "cup", latest.id);
        }
      }
    }
  }

  // ---- Season Finalization ----
  function checkSeasonCompletion(state) {
    if (!state.season || state.awaitingNextSeason) return;
    const scDone = !state.season.supercup || Boolean(state.season.supercup.winnerId);
    const leagueDone = state.season.leagueFixtures.every((md) => md.matches.every((m) => m.played)) &&
      (!state.season.titlePlayoff || state.season.titlePlayoff.played);
    const finalTies = state.season.cup.rounds.final || [];
    const cupDone = finalTies.length === 1 && Boolean(finalTies[0].winnerId);

    if (scDone && leagueDone && cupDone) {
      finalizeSeason(state);
    }
  }

  function applyRatingDelta(club, delta) {
    let next = club.rating;
    if (delta > 0) {
      if (next >= 90) {
        next += delta * 0.5;
      } else if (next + delta > 90) {
        const below = 90 - next;
        const above = delta - below;
        next = 90 + above * 0.5;
      } else {
        next += delta;
      }
    } else {
      next += delta;
    }
    club.rating = cleanFloat(clamp(next, 15, 95));
  }

  function finalizeSeason(state) {
    const clubsMap = getClubsMap(state);
    const table = computeStandings(state);
    const seasonLabel = state.season.label;
    const seasonShort = state.season.shortLabel;

    const leagueChamp = clubsMap[table[0].clubId];
    const leagueRunner = clubsMap[table[1].clubId];
    leagueChamp.leagueTitles += 1;
    leagueRunner.leagueRunnersUp += 1;

    // Cup Champion & Runner-up
    const finalTie = state.season.cup.rounds.final[0];
    const finalMatch = finalTie.matches[finalTie.matches.length - 1];
    const cupChampId = finalTie.winnerId;
    const cupRunnerId = finalMatch.homeId === cupChampId ? finalMatch.awayId : finalMatch.homeId;
    const cupChamp = clubsMap[cupChampId];
    const cupRunner = clubsMap[cupRunnerId];
    cupChamp.cupTitles += 1;
    cupRunner.cupRunnersUp += 1;

    const isDouble = leagueChamp.id === cupChamp.id;
    if (isDouble) leagueChamp.doubles += 1;

    // Supercopa Champion & Runner-up
    let scChamp = null;
    let scRunner = null;
    if (state.season.supercup && state.season.supercup.winnerId) {
      const scm = state.season.supercup.matches[state.season.supercup.matches.length - 1];
      scChamp = clubsMap[state.season.supercup.winnerId];
      scRunner = clubsMap[scm.homeId === scChamp.id ? scm.awayId : scm.homeId];
      scChamp.supercupTitles += 1;
      scRunner.supercupRunnersUp += 1;

      state.palmares.supercup.unshift({
        season: seasonLabel,
        seasonShort,
        championId: scChamp.id,
        championName: scChamp.name,
        runnerUpId: scRunner.id,
        runnerUpName: scRunner.name
      });
    }

    // Record League & Cup Palmarés
    state.palmares.league.unshift({
      season: seasonLabel,
      seasonShort,
      championId: leagueChamp.id,
      championName: leagueChamp.name,
      runnerUpId: leagueRunner.id,
      runnerUpName: leagueRunner.name
    });

    state.palmares.cup.unshift({
      season: seasonLabel,
      seasonShort,
      championId: cupChamp.id,
      championName: cupChamp.name,
      runnerUpId: cupRunner.id,
      runnerUpName: cupRunner.name
    });

    // Update All-Time Historical Table for Division 1
    const divId = state.season.divisionId || "div1";
    if (!state.allTimeTables[divId]) state.allTimeTables[divId] = {};
    const allTime = state.allTimeTables[divId];
    for (const row of table) {
      if (!allTime[row.clubId]) {
        allTime[row.clubId] = {
          clubId: row.clubId,
          seasons: 0,
          played: 0,
          won: 0,
          drawn: 0,
          lost: 0,
          gf: 0,
          ga: 0,
          gd: 0,
          pts: 0
        };
      }
      const at = allTime[row.clubId];
      at.seasons += 1;
      at.played += row.played;
      at.won += row.won;
      at.drawn += row.drawn;
      at.lost += row.lost;
      at.gf += row.gf;
      at.ga += row.ga;
      at.gd = at.gf - at.ga;
      at.pts += row.pts;
    }

    // ---- Evaluate Organic Clásicos ----
    function bumpPair(aId, bId, field) {
      const k = pairKey(aId, bId);
      if (!state.pairStats[k]) {
        state.pairStats[k] = { clubAId: aId, clubBId: bId, cupFinals: 0, leagueTitleRaces: 0, supercupFinals: 0, epicReplays: 0 };
      }
      state.pairStats[k][field] += 1;
    }

    bumpPair(leagueChamp.id, leagueRunner.id, "leagueTitleRaces");
    bumpPair(cupChamp.id, cupRunner.id, "cupFinals");
    if (scChamp && scRunner) bumpPair(scChamp.id, scRunner.id, "supercupFinals");

    const newOrganicRivalries = [];
    for (const k of Object.keys(state.pairStats)) {
      const ps = state.pairStats[k];
      if (getRivalry(state, ps.clubAId, ps.clubBId)) continue;
      const weight = ps.cupFinals * 1.5 + ps.leagueTitleRaces * 1.0 + ps.supercupFinals * 0.75 + ps.epicReplays * 1.5;
      if (ps.cupFinals >= 2 || ps.leagueTitleRaces >= 3 || weight >= 3.0) {
        const ca = clubsMap[ps.clubAId];
        const cb = clubsMap[ps.clubBId];
        if (!ca || !cb) continue;
        const sameCity = ca.city && cb.city && ca.city.toLowerCase() === cb.city.toLowerCase() && ca.city.toLowerCase() !== "sin ciudad";
        const autoName = sameCity
          ? `Derbi de ${ca.city}`
          : (ps.cupFinals >= 2 ? "Clásico de Finales" : "Clásico Histórico");
        const reasons = [];
        if (ps.cupFinals > 0) reasons.push(`${ps.cupFinals} final(es) de Copa`);
        if (ps.leagueTitleRaces > 0) reasons.push(`${ps.leagueTitleRaces} pugna(s) 1.º–2.º de Liga`);
        if (ps.epicReplays > 0) reasons.push(`${ps.epicReplays} serie(s) épica(s) de replays`);
        const reasonStr = reasons.join(" · ");
        const created = addRivalry(state, ca.id, cb.id, autoName, true, reasonStr);
        newOrganicRivalries.push({ name: created.name, clubA: ca.name, clubB: cb.name, reason: reasonStr });
      }
    }

    // ---- Attendance Summary & Automatic 5-Season >=95% Stadium Expansion ----
    const expansions = [];
    for (const id of state.season.activeIds) {
      const club = clubsMap[id];
      const sa = state.season.seasonAttendance[id];
      if (!club || !sa || sa.homeMatches === 0) continue;

      const avgAtt = Math.round(sa.totalAtt / sa.homeMatches);
      const pct = cleanFloat((sa.totalAtt / sa.totalCap) * 100);
      const rec = {
        season: seasonLabel,
        seasonShort,
        homeMatches: sa.homeMatches,
        totalAtt: sa.totalAtt,
        totalCap: sa.totalCap,
        avgAtt,
        pct
      };
      club.attendanceHistory.unshift(rec);

      if (
        !club.bestAttendanceSeason ||
        rec.totalAtt > club.bestAttendanceSeason.totalAtt ||
        (rec.totalAtt === club.bestAttendanceSeason.totalAtt && rec.pct > club.bestAttendanceSeason.pct)
      ) {
        club.bestAttendanceSeason = rec;
      }

      if (pct >= 95) {
        club.streak95 = (club.streak95 || 0) + 1;
      } else {
        club.streak95 = 0;
      }

      if (club.streak95 >= 5 && club.stadiumCapacity < MAX_STADIUM_CAPACITY) {
        const oldCap = club.stadiumCapacity;
        const increase = Math.max(500, Math.round((oldCap * 0.20) / 100) * 100);
        const newCap = Math.min(MAX_STADIUM_CAPACITY, oldCap + increase);
        club.stadiumCapacity = newCap;
        club.streak95 = 0;
        club.stadiumHistory.unshift({
          season: seasonLabel,
          type: "auto",
          stadiumName: club.stadiumName,
          prevCapacity: oldCap,
          newCapacity: newCap,
          note: "Ampliación automática (5 temporadas seguidas con +95%)"
        });
        expansions.push({
          clubName: club.name,
          stadiumName: club.stadiumName,
          oldCap,
          newCap
        });
      }

      // Subtle organic loyalty evolution over decades (does not destroy unconditional fans)
      const rank = table.findIndex((r) => r.clubId === id) + 1;
      if (club.id === leagueChamp.id || club.id === cupChamp.id) {
        club.loyaltyScore = clamp((club.loyaltyScore || 60) + 2, 22, 98);
      } else if (rank >= 18 && club.loyaltyProfile !== "incondicional") {
        club.loyaltyScore = clamp((club.loyaltyScore || 60) - 1, 22, 98);
      }
    }

    // Overall League Attendance Record
    if (state.season.leagueTotalCap > 0) {
      const lPct = cleanFloat((state.season.leagueTotalAtt / state.season.leagueTotalCap) * 100);
      state.leagueAttendanceHistory.unshift({
        season: seasonLabel,
        seasonShort,
        totalAtt: state.season.leagueTotalAtt,
        totalCap: state.season.leagueTotalCap,
        avgAtt: Math.round(state.season.leagueTotalAtt / Math.max(1, state.season.leagueMatchesPlayed)),
        pct: lPct
      });
    }

    // ---- Annual Zero-Sum League Autoregulation (+5 to -5) ----
    const top10Set = new Set(table.slice(0, 10).map((r) => r.clubId));
    table.forEach((row, idx) => {
      const c = clubsMap[row.clubId];
      const delta = ZERO_SUM_DELTAS[idx] || 0;
      applyRatingDelta(c, delta);
      c.fiveYearPts = (c.fiveYearPts || 0) + row.pts;
    });

    // ---- Cup Bonuses for NEXT Season (Differentiated Top 10 vs Bottom 10) ----
    const sfTies = state.season.cup.rounds.sf || [];
    const sfLosers = sfTies.map((t) => {
      const m = t.matches[t.matches.length - 1];
      return m.homeId === t.winnerId ? m.awayId : m.homeId;
    });

    cupChamp.cupBonusNext = top10Set.has(cupChamp.id) ? 1.5 : 2.5;
    cupRunner.cupBonusNext = top10Set.has(cupRunner.id) ? 0.75 : 1.5;
    for (const sfId of sfLosers) {
      const c = clubsMap[sfId];
      if (c && !top10Set.has(sfId)) c.cupBonusNext = 0.75;
    }

    // ---- 5-Year Hidden Calibration (4 Blocks of 5 Clubs) ----
    let calibrated = false;
    if (state.cycleYear === 5) {
      calibrated = true;
      const ordered5 = [...state.season.activeIds]
        .map((id) => clubsMap[id])
        .sort((a, b) => (b.fiveYearPts || 0) - (a.fiveYearPts || 0));

      const blockDeltas = [1.5, 0.5, -0.5, -1.5];
      ordered5.forEach((c, idx) => {
        const blockIdx = Math.min(3, Math.floor(idx / 5));
        applyRatingDelta(c, blockDeltas[blockIdx]);
        c.fiveYearPts = 0;
      });
    }

    state.lastChampions = {
      leagueChampId: leagueChamp.id,
      leagueRunnerId: leagueRunner.id,
      cupChampId: cupChamp.id,
      cupRunnerId: cupRunner.id
    };
    state.lastLeagueOrder = table.map((r) => r.clubId);

    const summary = {
      seasonNumber: state.seasonNumber,
      season: seasonLabel,
      seasonShort,
      leagueChamp: leagueChamp.name,
      leagueRunner: leagueRunner.name,
      cupChamp: cupChamp.name,
      cupRunner: cupRunner.name,
      supercupChamp: scChamp ? scChamp.name : null,
      supercupRunner: scRunner ? scRunner.name : null,
      isDouble,
      calibrated,
      expansions,
      newOrganicRivalries
    };

    state.history.unshift(summary);
    state.lastSeasonSummary = summary;
    state.awaitingNextSeason = true;
  }

  // ---- Palmarés Aggregator (Champions Prominent with Exact Years + Muted Runners-Up) ----
  function getTournamentPalmares(state, compKey) {
    const editions = (state.palmares && state.palmares[compKey]) || [];
    const map = {};

    // Iterate oldest to newest so years read chronologically (1867–68, 1870–71...)
    for (let i = editions.length - 1; i >= 0; i--) {
      const ed = editions[i];
      if (!map[ed.championId]) {
        map[ed.championId] = {
          clubId: ed.championId,
          fallbackName: ed.championName,
          titles: 0,
          titleYears: [],
          runnersUp: 0,
          runnerYears: []
        };
      }
      map[ed.championId].titles += 1;
      map[ed.championId].titleYears.push(ed.seasonShort || ed.season);

      if (ed.runnerUpId) {
        if (!map[ed.runnerUpId]) {
          map[ed.runnerUpId] = {
            clubId: ed.runnerUpId,
            fallbackName: ed.runnerUpName,
            titles: 0,
            titleYears: [],
            runnersUp: 0,
            runnerYears: []
          };
        }
        map[ed.runnerUpId].runnersUp += 1;
        map[ed.runnerUpId].runnerYears.push(ed.seasonShort || ed.season);
      }
    }

    const clubsMap = getClubsMap(state);
    const ranking = Object.values(map).sort((a, b) => {
      if (b.titles !== a.titles) return b.titles - a.titles;
      if (b.runnersUp !== a.runnersUp) return b.runnersUp - a.runnersUp;
      const na = clubsMap[a.clubId]?.name || a.fallbackName;
      const nb = clubsMap[b.clubId]?.name || b.fallbackName;
      return na.localeCompare(nb);
    });

    return { ranking, editions };
  }

  function getBestLeagueAttendanceSeason(state) {
    const list = state.leagueAttendanceHistory || [];
    if (!list.length) return null;
    return list.reduce((best, cur) => {
      if (!best || cur.totalAtt > best.totalAtt) return cur;
      return best;
    }, null);
  }

  return {
    INITIAL_RATING,
    MAX_STADIUM_CAPACITY,
    START_YEAR,
    cleanFloat,
    formatExact,
    formatNumber,
    formatSeason,
    formatSeasonShort,
    formatDateES,
    createInitialState,
    ensureStateUpgraded,
    createClub,
    getClubsMap,
    getLoyaltyLabel,
    startSeason,
    startNextSeason,
    computeStandings,
    getCurrentStage,
    getRivalry,
    getClubRivalries,
    addRivalry,
    removeRivalry,
    getH2H,
    simulateSingleMatch,
    simulateCurrentStageRemaining,
    getTournamentPalmares,
    getBestLeagueAttendanceSeason
  };
})();
