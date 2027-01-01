/* ==========================================================================
   PitchSim · engine.js (Core Simulation, Calendars, Ratings & Persistence)
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "pitchsim_state_v2";

  function uid(prefix) {
    return `${prefix || "id"}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function createDefaultState() {
    return {
      version: 2,
      seasonNumber: 1,
      meta: {
        ligaName: "Liga Nacional",
        copaName: "Copa Nacional",
        supercopaName: "Supercopa",
      },
      media: {
        ligaLogo: null,
        ligaTrophy: null,
        copaLogo: null,
        copaTrophy: null,
        supercopaLogo: null,
        supercopaTrophy: null,
      },
      clubs: [],
      rivalries: [],
      season: {
        started: false,
        ligaRounds: [],
        copaRounds: [],
        supercopaMatch: null,
      },
      allMatches: [],
      history: {
        liga: [],
        copa: [],
        supercopa: [],
        clubSeasons: [],
      },
      lastSeasonWinners: null,
    };
  }

  function normalizeState(raw) {
    const base = createDefaultState();
    if (!raw || typeof raw !== "object") return base;

    const merged = Object.assign({}, base, raw);
    merged.meta = Object.assign({}, base.meta, raw.meta || {});
    merged.media = Object.assign({}, base.media, raw.media || {});
    merged.season = Object.assign({}, base.season, raw.season || {});
    merged.history = Object.assign({}, base.history, raw.history || {});

    if (!Array.isArray(merged.clubs)) merged.clubs = [];
    if (!Array.isArray(merged.rivalries)) merged.rivalries = [];
    if (!Array.isArray(merged.allMatches)) merged.allMatches = [];
    if (!Array.isArray(merged.season.ligaRounds)) merged.season.ligaRounds = [];
    if (!Array.isArray(merged.season.copaRounds)) merged.season.copaRounds = [];
    if (!Array.isArray(merged.history.liga)) merged.history.liga = [];
    if (!Array.isArray(merged.history.copa)) merged.history.copa = [];
    if (!Array.isArray(merged.history.supercopa)) merged.history.supercopa = [];
    if (!Array.isArray(merged.history.clubSeasons)) merged.history.clubSeasons = [];

    merged.clubs.forEach((c) => {
      if (!Array.isArray(c.identityHistory)) c.identityHistory = [];
      if (typeof c.expansionStreak !== "number") c.expansionStreak = 0;
      if (typeof c.rating !== "number") c.rating = 72;
      if (typeof c.capacity !== "number") c.capacity = 25000;
      if (typeof c.inLeague !== "boolean") c.inLeague = true;
    });

    return merged;
  }

  /* ------------------------------------------------------------------------
     Persistence
     ------------------------------------------------------------------------ */

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return createDefaultState();
      return normalizeState(JSON.parse(saved));
    } catch (err) {
      console.warn("PitchEngine: no se pudo leer localStorage, usando estado nuevo.", err);
      return createDefaultState();
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      console.error("PitchEngine: error al guardar estado (posible límite de almacenamiento).", err);
      return false;
    }
  }

  function resetState() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      // ignorar
    }
    const fresh = createDefaultState();
    saveState(fresh);
    return fresh;
  }

  function exportStateJSON(state) {
    return JSON.stringify(state, null, 2);
  }

  function importStateJSON(jsonStr) {
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.clubs)) {
      throw new Error("Estructura de respaldo no válida.");
    }
    return normalizeState(parsed);
  }

  /* ------------------------------------------------------------------------
     Clubs & Rivalries
     ------------------------------------------------------------------------ */

  function getClubById(state, id) {
    if (!id || !state || !Array.isArray(state.clubs)) return null;
    return state.clubs.find((c) => c.id === id) || null;
  }

  function createClub(state, data) {
    const name = String(data.name || "Nuevo Club").trim();
    const abbr = String(data.abbr || name.slice(0, 3)).trim().toUpperCase().slice(0, 4);
    const club = {
      id: uid("club"),
      name,
      abbr,
      stadium: String(data.stadium || "Estadio Municipal").trim(),
      capacity: clamp(parseInt(data.capacity, 10) || 25000, 3000, 150000),
      colorPrimary: data.colorPrimary || "#0a84ff",
      colorSecondary: data.colorSecondary || "#1c1c28",
      founded: parseInt(data.founded, 10) || 2027,
      rating: clamp(Number(data.rating) || 72, 40, 95),
      inLeague: data.inLeague !== false,
      crest: data.crest || null,
      expansionStreak: 0,
      identityHistory: [],
    };
    state.clubs.push(club);
    return club;
  }

  function updateClub(state, clubId, patch) {
    const club = getClubById(state, clubId);
    if (!club) return null;

    const identityChanged =
      (patch.name && patch.name !== club.name) ||
      (patch.abbr && patch.abbr !== club.abbr) ||
      (patch.colorPrimary && patch.colorPrimary !== club.colorPrimary) ||
      (patch.colorSecondary && patch.colorSecondary !== club.colorSecondary) ||
      (patch.crest !== undefined && patch.crest !== club.crest);

    if (identityChanged) {
      const before = {
        name: club.name,
        abbr: club.abbr,
        colorPrimary: club.colorPrimary,
        colorSecondary: club.colorSecondary,
        crest: club.crest,
      };
      const after = {
        name: patch.name !== undefined ? patch.name : club.name,
        abbr: patch.abbr !== undefined ? patch.abbr : club.abbr,
        colorPrimary: patch.colorPrimary !== undefined ? patch.colorPrimary : club.colorPrimary,
        colorSecondary: patch.colorSecondary !== undefined ? patch.colorSecondary : club.colorSecondary,
        crest: patch.crest !== undefined ? patch.crest : club.crest,
      };
      club.identityHistory.push({
        season: state.seasonNumber,
        before,
        after,
      });
    }

    if (patch.name !== undefined) club.name = patch.name;
    if (patch.abbr !== undefined) club.abbr = patch.abbr.toUpperCase().slice(0, 4);
    if (patch.stadium !== undefined) club.stadium = patch.stadium;
    if (patch.capacity !== undefined) club.capacity = clamp(parseInt(patch.capacity, 10) || club.capacity, 3000, 150000);
    if (patch.colorPrimary !== undefined) club.colorPrimary = patch.colorPrimary;
    if (patch.colorSecondary !== undefined) club.colorSecondary = patch.colorSecondary;
    if (patch.founded !== undefined) club.founded = parseInt(patch.founded, 10) || club.founded;
    if (patch.crest !== undefined) club.crest = patch.crest;

    return club;
  }

  function toggleClubDivision(state, clubId) {
    if (state.season && state.season.started) return false;
    const club = getClubById(state, clubId);
    if (!club) return false;
    club.inLeague = !club.inLeague;
    return true;
  }

  function getRivalry(state, idA, idB) {
    if (!idA || !idB || !state.rivalries) return null;
    return (
      state.rivalries.find(
        (r) =>
          (r.clubA === idA && r.clubB === idB) ||
          (r.clubA === idB && r.clubB === idA)
      ) || null
    );
  }

  function addRivalry(state, clubA, clubB, name) {
    if (!clubA || !clubB || clubA === clubB) return null;
    const cleanName = String(name || "Clásico").trim();
    const existing = getRivalry(state, clubA, clubB);
    if (existing) {
      existing.name = cleanName;
      return existing;
    }
    const rv = {
      id: uid("riv"),
      clubA,
      clubB,
      name: cleanName,
    };
    state.rivalries.push(rv);
    return rv;
  }

  function removeRivalry(state, rivalryId) {
    state.rivalries = (state.rivalries || []).filter((r) => r.id !== rivalryId);
  }

  function seedDemoClubs(state) {
    const presets = [
      { name: "Atlético Norte", abbr: "ATN", stadium: "Arena del Norte", capacity: 52000, colorPrimary: "#0a84ff", colorSecondary: "#09254d", founded: 1945, rating: 83, inLeague: true },
      { name: "Real Metropolitano", abbr: "RMT", stadium: "Estadio Real", capacity: 61000, colorPrimary: "#e5e5ea", colorSecondary: "#1c2a48", founded: 1928, rating: 85, inLeague: true },
      { name: "Deportivo Sierra", abbr: "DSI", stadium: "Volcán de la Sierra", capacity: 44000, colorPrimary: "#ff9f0a", colorSecondary: "#1d2654", founded: 1960, rating: 81, inLeague: true },
      { name: "Club Aurora", abbr: "AUR", stadium: "Estadio del Sol", capacity: 38000, colorPrimary: "#ff453a", colorSecondary: "#4d0b08", founded: 1952, rating: 78, inLeague: true },
      { name: "Unión Pacífico", abbr: "UPA", stadium: "Puerto Arena", capacity: 34000, colorPrimary: "#30d158", colorSecondary: "#0c3b1e", founded: 1971, rating: 76, inLeague: true },
      { name: "Sporting Valle", abbr: "SPV", stadium: "Parque del Valle", capacity: 31000, colorPrimary: "#bf5af2", colorSecondary: "#2c1142", founded: 1966, rating: 75, inLeague: true },
      { name: "Ferroviarios FC", abbr: "FER", stadium: "La Estación", capacity: 28000, colorPrimary: "#5e5ce6", colorSecondary: "#181847", founded: 1934, rating: 74, inLeague: true },
      { name: "Titanes del Sur", abbr: "TSU", stadium: "Coloso del Sur", capacity: 41000, colorPrimary: "#ff375f", colorSecondary: "#2a0c18", founded: 1982, rating: 77, inLeague: true },
      { name: "Juventud Costa", abbr: "JCO", stadium: "Brisa Marina", capacity: 24000, colorPrimary: "#64d2ff", colorSecondary: "#0e3b52", founded: 1991, rating: 71, inLeague: true },
      { name: "Halcones Unidos", abbr: "HAL", stadium: "Nido Olímpico", capacity: 26500, colorPrimary: "#ffd60a", colorSecondary: "#292304", founded: 1978, rating: 72, inLeague: true },
      { name: "Mineros CF", abbr: "MIN", stadium: "Estadio de Plata", capacity: 22000, colorPrimary: "#ac8e68", colorSecondary: "#292218", founded: 1958, rating: 69, inLeague: true },
      { name: "Estrella Roja", abbr: "ERO", stadium: "Campo Central", capacity: 29000, colorPrimary: "#d70015", colorSecondary: "#1c1c1e", founded: 1949, rating: 73, inLeague: true },
      { name: "Bravos del Este", abbr: "BRA", stadium: "Estadio del Este", capacity: 19000, colorPrimary: "#32ade6", colorSecondary: "#122b3d", founded: 2004, rating: 68, inLeague: false },
      { name: "Lagos SC", abbr: "LAG", stadium: "Ribera Arena", capacity: 18500, colorPrimary: "#30b0c7", colorSecondary: "#0e3038", founded: 2011, rating: 67, inLeague: false },
    ];

    const created = presets.map((p) => createClub(state, p));
    if (created.length >= 4) {
      addRivalry(state, created[0].id, created[2].id, "Clásico de la Montaña");
      addRivalry(state, created[1].id, created[3].id, "Derbi de la Capital");
      addRivalry(state, created[4].id, created[8].id, "Clásico del Pacífico");
    }
  }

  /* ------------------------------------------------------------------------
     Schedule Generation (Liga, Copa & Supercopa)
     ------------------------------------------------------------------------ */

  function generateLigaRounds(clubIds, seasonNumber) {
    const ids = shuffle(clubIds);
    if (ids.length % 2 !== 0) ids.push(null); // Descanso (bye)

    const n = ids.length;
    const half = n / 2;
    const firstLeg = [];
    const rot = ids.slice(1);
    const fixed = ids[0];

    for (let r = 0; r < n - 1; r++) {
      const roundMatches = [];
      const line = [fixed].concat(rot);

      for (let i = 0; i < half; i++) {
        let homeId = line[i];
        let awayId = line[n - 1 - i];
        if (!homeId || !awayId) continue;

        if (i === 0 && r % 2 === 1) {
          const tmp = homeId;
          homeId = awayId;
          awayId = tmp;
        } else if (i > 0 && (r + i) % 2 === 1) {
          const tmp = homeId;
          homeId = awayId;
          awayId = tmp;
        }

        roundMatches.push({
          id: uid(`l${seasonNumber}_j${r + 1}`),
          comp: "liga",
          season: seasonNumber,
          label: `Jornada ${r + 1}`,
          homeId,
          awayId,
          homeGoals: null,
          awayGoals: null,
          played: false,
          extraTime: false,
          penalties: null,
          neutralVenue: false,
          winnerId: null,
        });
      }

      firstLeg.push(roundMatches);
      rot.unshift(rot.pop());
    }

    // Vuelta (localía invertida)
    const secondLeg = firstLeg.map((round, idx) => {
      const jNum = firstLeg.length + idx + 1;
      return round.map((m) => ({
        id: uid(`l${seasonNumber}_j${jNum}`),
        comp: "liga",
        season: seasonNumber,
        label: `Jornada ${jNum}`,
        homeId: m.awayId,
        awayId: m.homeId,
        homeGoals: null,
        awayGoals: null,
        played: false,
        extraTime: false,
        penalties: null,
        neutralVenue: false,
        winnerId: null,
      }));
    });

    return firstLeg.concat(secondLeg);
  }

  function copaRoundName(matchCount) {
    if (matchCount === 1) return "Final";
    if (matchCount === 2) return "Semifinales";
    if (matchCount === 4) return "Cuartos de Final";
    if (matchCount === 8) return "Octavos de Final";
    if (matchCount === 16) return "Dieciseisavos";
    return `Ronda (${matchCount * 2})`;
  }

  function generateCopaRounds(clubIds, seasonNumber) {
    const participants = shuffle(clubIds);
    const n = participants.length;
    if (n < 2) return [];

    // Mayor potencia de 2 <= n
    let p = 1;
    while (p * 2 <= n) p *= 2;
    const prelimCount = n - p;

    // Construir árbol principal desde p equipos hasta la Final
    const mainRounds = [];
    let matchCount = p / 2;
    while (matchCount >= 1) {
      const rName = copaRoundName(matchCount);
      const isFinal = matchCount === 1;
      const matches = [];
      for (let i = 0; i < matchCount; i++) {
        matches.push({
          id: uid(`c${seasonNumber}_${matchCount}`),
          comp: "copa",
          season: seasonNumber,
          label: rName,
          homeId: null,
          awayId: null,
          homeGoals: null,
          awayGoals: null,
          played: false,
          extraTime: false,
          penalties: null,
          neutralVenue: isFinal,
          winnerId: null,
          nextMatchId: null,
          nextSlot: null,
        });
      }
      mainRounds.push({ name: rName, matches });
      matchCount = matchCount / 2;
    }

    // Enlazar cada ronda principal con la siguiente
    for (let r = 0; r < mainRounds.length - 1; r++) {
      const curr = mainRounds[r].matches;
      const next = mainRounds[r + 1].matches;
      for (let i = 0; i < curr.length; i++) {
        curr[i].nextMatchId = next[Math.floor(i / 2)].id;
        curr[i].nextSlot = i % 2 === 0 ? "homeId" : "awayId";
      }
    }

    // Recolectar los p huecos de la primera ronda principal (primero locales, luego visitantes)
    const firstMain = mainRounds[0].matches;
    const slots = [];
    for (let i = 0; i < firstMain.length; i++) {
      slots.push({ match: firstMain[i], slot: "homeId" });
    }
    for (let i = 0; i < firstMain.length; i++) {
      slots.push({ match: firstMain[i], slot: "awayId" });
    }

    // Equipos con pase directo (byes)
    const byeCount = p - prelimCount;
    let cursor = 0;
    for (let i = 0; i < byeCount; i++) {
      slots[i].match[slots[i].slot] = participants[cursor++];
    }

    // Ronda preliminar si n no es potencia de 2
    if (prelimCount > 0) {
      const prelimMatches = [];
      for (let i = 0; i < prelimCount; i++) {
        const target = slots[byeCount + i];
        prelimMatches.push({
          id: uid(`c${seasonNumber}_pre`),
          comp: "copa",
          season: seasonNumber,
          label: "Ronda Preliminar",
          homeId: participants[cursor++],
          awayId: participants[cursor++],
          homeGoals: null,
          awayGoals: null,
          played: false,
          extraTime: false,
          penalties: null,
          neutralVenue: false,
          winnerId: null,
          nextMatchId: target.match.id,
          nextSlot: target.slot,
        });
      }
      mainRounds.unshift({ name: "Ronda Preliminar", matches: prelimMatches });
    }

    return mainRounds;
  }

  function startNewSeason(state) {
    const active = state.clubs.filter((c) => c.inLeague);
    if (active.length < 4) return false;

    const activeIds = active.map((c) => c.id);
    const ligaRounds = generateLigaRounds(activeIds, state.seasonNumber);

    // En Copa participan todos los clubes registrados (Liga + Banco) para darle más vida
    const copaPool = state.clubs.map((c) => c.id);
    const copaRounds = generateCopaRounds(copaPool, state.seasonNumber);

    let supercopaMatch = null;
    if (state.seasonNumber >= 2 && state.lastSeasonWinners) {
      const { ligaChampId, ligaRunnerUpId, copaChampId } = state.lastSeasonWinners;
      const homeId = getClubById(state, ligaChampId) ? ligaChampId : null;
      let awayId = getClubById(state, copaChampId) ? copaChampId : null;
      if (homeId && awayId && homeId === awayId) {
        awayId = getClubById(state, ligaRunnerUpId) ? ligaRunnerUpId : null;
      }
      if (homeId && awayId && homeId !== awayId) {
        supercopaMatch = {
          id: uid(`sc${state.seasonNumber}`),
          comp: "supercopa",
          season: state.seasonNumber,
          label: "Final Supercopa",
          homeId,
          awayId,
          homeGoals: null,
          awayGoals: null,
          played: false,
          extraTime: false,
          penalties: null,
          neutralVenue: true,
          winnerId: null,
        };
      }
    }

    state.season = {
      started: true,
      ligaRounds,
      copaRounds,
      supercopaMatch,
    };
    return true;
  }

  /* ------------------------------------------------------------------------
     Match Simulation Engine (Poisson + Dynamic Ratings + Penalties)
     ------------------------------------------------------------------------ */

  function samplePoisson(lambda) {
    const L = Math.exp(-lambda);
    let k = 0;
    let p = 1;
    do {
      k++;
      p *= Math.random();
    } while (p > L && k < 12);
    return k - 1;
  }

  function simulatePenalties(ratingA, ratingB) {
    let a = 0;
    let b = 0;
    const pA = clamp(0.74 + (ratingA - ratingB) * 0.002, 0.65, 0.85);
    const pB = clamp(0.74 + (ratingB - ratingA) * 0.002, 0.65, 0.85);

    for (let i = 0; i < 5; i++) {
      if (Math.random() < pA) a++;
      const remB = 5 - i;
      if (a > b + remB || b > a + (4 - i)) return { home: a, away: b };

      if (Math.random() < pB) b++;
      const remA = 4 - i;
      const remB2 = 4 - i;
      if (a > b + remB2 || b > a + remA) return { home: a, away: b };
    }

    // Muerte súbita
    let safety = 0;
    while (a === b && safety < 25) {
      safety++;
      if (Math.random() < pA) a++;
      if (Math.random() < pB) b++;
    }
    if (a === b) a++;
    return { home: a, away: b };
  }

  function findMatchObject(state, comp, matchId) {
    if (!state.season) return null;
    if (comp === "liga") {
      for (const r of state.season.ligaRounds) {
        const m = r.find((x) => x.id === matchId);
        if (m) return m;
      }
    } else if (comp === "copa") {
      for (const r of state.season.copaRounds) {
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

  function advanceCopaWinner(state, match) {
    if (!match.nextMatchId || !match.nextSlot || !match.winnerId) return;
    for (const r of state.season.copaRounds) {
      const target = r.matches.find((m) => m.id === match.nextMatchId);
      if (target) {
        target[match.nextSlot] = match.winnerId;
        return;
      }
    }
  }

  function updateDynamicRatings(home, away, homeGoals, awayGoals, neutralVenue) {
    const homeAdv = neutralVenue ? 0 : 2.5;
    const expectedHome = 1 / (1 + Math.pow(10, (away.rating - (home.rating + homeAdv)) / 18));
    let actualHome = 0.5;
    if (homeGoals > awayGoals) actualHome = 1;
    else if (homeGoals < awayGoals) actualHome = 0;

    const marginMult = 1 + Math.min(3, Math.abs(homeGoals - awayGoals)) * 0.12;
    const k = 1.15 * marginMult;
    const delta = k * (actualHome - expectedHome);

    home.rating = clamp(Number((home.rating + delta).toFixed(2)), 40, 99);
    away.rating = clamp(Number((away.rating - delta).toFixed(2)), 40, 99);
  }

  function simulateMatch(state, comp, matchId) {
    const match = findMatchObject(state, comp, matchId);
    if (!match || match.played || !match.homeId || !match.awayId) return null;

    const home = getClubById(state, match.homeId);
    const away = getClubById(state, match.awayId);
    if (!home || !away) return null;

    const rivalry = getRivalry(state, home.id, away.id);
    const isKnockout = comp === "copa" || comp === "supercopa";

    // Ventaja local ajustada por aforo
    const capBoost = match.neutralVenue ? 0 : clamp((home.capacity - 20000) / 140000, -0.05, 0.28);
    const homeBoost = match.neutralVenue ? 0 : 0.26 + capBoost;
    const diff = (home.rating - away.rating) / 14;
    const rivalryBoost = rivalry ? 0.12 : 0;

    const lambdaHome = clamp(1.28 + homeBoost + diff * 0.42 + rivalryBoost, 0.35, 3.6);
    const lambdaAway = clamp(1.12 - diff * 0.38 + rivalryBoost, 0.3, 3.3);

    let hg = samplePoisson(lambdaHome);
    let ag = samplePoisson(lambdaAway);
    let extraTime = false;
    let penalties = null;

    if (isKnockout && hg === ag) {
      extraTime = true;
      hg += samplePoisson(lambdaHome * 0.28);
      ag += samplePoisson(lambdaAway * 0.28);
      if (hg === ag) {
        penalties = simulatePenalties(home.rating, away.rating);
      }
    }

    match.homeGoals = hg;
    match.awayGoals = ag;
    match.extraTime = extraTime;
    match.penalties = penalties;
    match.played = true;

    if (hg > ag) match.winnerId = home.id;
    else if (ag > hg) match.winnerId = away.id;
    else if (penalties) match.winnerId = penalties.home > penalties.away ? home.id : away.id;
    else match.winnerId = null;

    updateDynamicRatings(home, away, hg, ag, match.neutralVenue);

    // Guardar en archivo histórico global
    state.allMatches.push({
      id: match.id,
      season: state.seasonNumber,
      comp: match.comp,
      label: match.label,
      homeId: match.homeId,
      awayId: match.awayId,
      homeGoals: hg,
      awayGoals: ag,
      extraTime,
      penalties,
      winnerId: match.winnerId,
    });

    if (comp === "copa") {
      advanceCopaWinner(state, match);
    }

    if (comp === "supercopa") {
      const already = state.history.supercopa.some((e) => e.season === state.seasonNumber);
      if (!already && match.winnerId) {
        const runnerUpId = match.winnerId === home.id ? away.id : home.id;
        let scoreStr = `${hg} - ${ag}`;
        if (penalties) scoreStr += ` (${penalties.home}-${penalties.away} p.)`;
        else if (extraTime) scoreStr += " (pr.)";
        state.history.supercopa.push({
          season: state.seasonNumber,
          championId: match.winnerId,
          runnerUpId,
          score: scoreStr,
        });
      }
    }

    return match;
  }

  function simulateMatchday(state, roundIdx) {
    const round = state.season && state.season.ligaRounds ? state.season.ligaRounds[roundIdx] : null;
    if (!round) return;
    round.forEach((m) => {
      if (!m.played) simulateMatch(state, "liga", m.id);
    });
  }

  function simulateCopaRound(state, roundIdx) {
    const round = state.season && state.season.copaRounds ? state.season.copaRounds[roundIdx] : null;
    if (!round) return;
    round.matches.forEach((m) => {
      if (!m.played && m.homeId && m.awayId) simulateMatch(state, "copa", m.id);
    });
  }

  function isSeasonComplete(state) {
    if (!state.season || !state.season.started) return false;
    const ligaDone = (state.season.ligaRounds || []).every((r) => r.every((m) => m.played));
    const copaDone = (state.season.copaRounds || []).every((r) => r.matches.every((m) => m.played));
    const scDone = !state.season.supercopaMatch || state.season.supercopaMatch.played;
    return ligaDone && copaDone && scDone;
  }

  /* ------------------------------------------------------------------------
     Standings, Palmarés, H2H & Club Stats
     ------------------------------------------------------------------------ */

  function getStandings(state) {
    const active = state.clubs.filter((c) => c.inLeague);
    const map = {};
    active.forEach((c) => {
      map[c.id] = {
        clubId: c.id,
        pj: 0,
        g: 0,
        e: 0,
        p: 0,
        gf: 0,
        gc: 0,
        dg: 0,
        pts: 0,
        form: [],
      };
    });

    const rounds = state.season && state.season.ligaRounds ? state.season.ligaRounds : [];
    rounds.forEach((r) => {
      r.forEach((m) => {
        if (!m.played) return;
        const h = map[m.homeId];
        const a = map[m.awayId];
        if (!h || !a) return;

        h.pj++;
        a.pj++;
        h.gf += m.homeGoals;
        h.gc += m.awayGoals;
        a.gf += m.awayGoals;
        a.gc += m.homeGoals;

        if (m.homeGoals > m.awayGoals) {
          h.g++;
          h.pts += 3;
          h.form.push("W");
          a.p++;
          a.form.push("L");
        } else if (m.awayGoals > m.homeGoals) {
          a.g++;
          a.pts += 3;
          a.form.push("W");
          h.p++;
          h.form.push("L");
        } else {
          h.e++;
          h.pts += 1;
          h.form.push("D");
          a.e++;
          a.pts += 1;
          a.form.push("D");
        }
      });
    });

    const rows = Object.values(map);
    rows.forEach((r) => {
      r.dg = r.gf - r.gc;
    });

    rows.sort((a, b) => {
      if (b.pts !== a.pts) return b.pts - a.pts;
      if (b.dg !== a.dg) return b.dg - a.dg;
      if (b.gf !== a.gf) return b.gf - a.gf;
      const cA = getClubById(state, a.clubId);
      const cB = getClubById(state, b.clubId);
      return (cA ? cA.name : "").localeCompare(cB ? cB.name : "");
    });

    return rows;
  }

  function getAllTimeStandings(state) {
    const map = {};
    const ensure = (id) => {
      if (!map[id]) {
        map[id] = { clubId: id, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, dg: 0, pts: 0 };
      }
      return map[id];
    };

    (state.allMatches || []).forEach((m) => {
      if (m.comp !== "liga") return;
      const h = ensure(m.homeId);
      const a = ensure(m.awayId);
      h.pj++;
      a.pj++;
      h.gf += m.homeGoals;
      h.gc += m.awayGoals;
      a.gf += m.awayGoals;
      a.gc += m.homeGoals;

      if (m.homeGoals > m.awayGoals) {
        h.g++;
        h.pts += 3;
        a.p++;
      } else if (m.awayGoals > m.homeGoals) {
        a.g++;
        a.pts += 3;
        h.p++;
      } else {
        h.e++;
        h.pts += 1;
        a.e++;
        a.pts += 1;
      }
    });

    const rows = Object.values(map);
    rows.forEach((r) => {
      r.dg = r.gf - r.gc;
    });
    rows.sort((a, b) => b.pts - a.pts || b.dg - a.dg || b.gf - a.gf);
    return rows;
  }

  function getPalmares(state, comp) {
    const editions = (state.history && state.history[comp]) || [];
    const map = {};

    const ensure = (id) => {
      if (!id) return null;
      if (!map[id]) {
        map[id] = { clubId: id, titles: 0, runnersUp: 0, titleYears: [], runnerYears: [] };
      }
      return map[id];
    };

    editions.forEach((ed) => {
      const champ = ensure(ed.championId);
      if (champ) {
        champ.titles++;
        champ.titleYears.push(ed.season);
      }
      const runner = ensure(ed.runnerUpId);
      if (runner) {
        runner.runnersUp++;
        runner.runnerYears.push(ed.season);
      }
    });

    const ranking = Object.values(map).sort(
      (a, b) => b.titles - a.titles || b.runnersUp - a.runnersUp
    );

    return { ranking, editions };
  }

  function getH2H(state, idA, idB) {
    const matches = (state.allMatches || []).filter(
      (m) =>
        (m.homeId === idA && m.awayId === idB) ||
        (m.homeId === idB && m.awayId === idA)
    );

    let winsA = 0;
    let winsB = 0;
    let draws = 0;
    let goalsA = 0;
    let goalsB = 0;

    matches.forEach((m) => {
      const gA = m.homeId === idA ? m.homeGoals : m.awayGoals;
      const gB = m.homeId === idA ? m.awayGoals : m.homeGoals;
      goalsA += gA;
      goalsB += gB;
      if (gA > gB) winsA++;
      else if (gB > gA) winsB++;
      else draws++;
    });

    return {
      total: matches.length,
      winsA,
      draws,
      winsB,
      goalsA,
      goalsB,
      recent: matches.slice().reverse(),
    };
  }

  function ratingToStars(rating) {
    const raw = ((clamp(rating || 70, 40, 95) - 40) / 55) * 4.5 + 0.5;
    return Math.round(raw * 10) / 10;
  }

  function getClubCopaStage(state, clubId) {
    const rounds = (state.season && state.season.copaRounds) || [];
    let stage = "–";
    for (let i = 0; i < rounds.length; i++) {
      const r = rounds[i];
      const m = r.matches.find((x) => x.homeId === clubId || x.awayId === clubId);
      if (m) {
        if (i === rounds.length - 1 && m.played) {
          stage = m.winnerId === clubId ? "Campeón 🏆" : "Subcampeón";
        } else {
          stage = r.name;
        }
      }
    }
    return stage;
  }

  function finalizeSeason(state) {
    if (!isSeasonComplete(state)) return false;

    const standings = getStandings(state);
    const ligaChampId = standings[0] ? standings[0].clubId : null;
    const ligaRunnerUpId = standings[1] ? standings[1].clubId : null;

    if (ligaChampId) {
      state.history.liga.push({
        season: state.seasonNumber,
        championId: ligaChampId,
        runnerUpId: ligaRunnerUpId,
        score: `${standings[0].pts} pts`,
      });
    }

    // Copa
    let copaChampId = null;
    const copaRounds = state.season.copaRounds || [];
    const copaFinal = copaRounds.length ? copaRounds[copaRounds.length - 1].matches[0] : null;
    if (copaFinal && copaFinal.played && copaFinal.winnerId) {
      copaChampId = copaFinal.winnerId;
      const runnerUpId = copaChampId === copaFinal.homeId ? copaFinal.awayId : copaFinal.homeId;
      let scoreStr = `${copaFinal.homeGoals} - ${copaFinal.awayGoals}`;
      if (copaFinal.penalties) {
        scoreStr += ` (${copaFinal.penalties.home}-${copaFinal.penalties.away} p.)`;
      } else if (copaFinal.extraTime) {
        scoreStr += " (pr.)";
      }
      state.history.copa.push({
        season: state.seasonNumber,
        championId: copaChampId,
        runnerUpId,
        score: scoreStr,
      });
    }

    // Historial por club, racha de ampliación de estadio y evolución de valoración
    standings.forEach((row, idx) => {
      const pos = idx + 1;
      const club = getClubById(state, row.clubId);
      if (!club) return;

      state.history.clubSeasons.push({
        season: state.seasonNumber,
        clubId: club.id,
        pos,
        pts: row.pts,
        g: row.g,
        e: row.e,
        p: row.p,
        gf: row.gf,
        gc: row.gc,
        copaStage: getClubCopaStage(state, club.id),
      });

      // Racha Top-4 para ampliación de estadio (5 temporadas seguidas)
      if (pos <= 4) {
        club.expansionStreak = (club.expansionStreak || 0) + 1;
        if (club.expansionStreak >= 5) {
          club.capacity = clamp(Math.round(club.capacity * 1.15 / 500) * 500 + 2500, 3000, 150000);
          club.expansionStreak = 0;
        }
      } else {
        club.expansionStreak = 0;
      }

      // Evolución ligera entre temporadas
      const randomShift = (Math.random() - 0.48) * 2.4;
      const posBonus = pos === 1 ? 0.9 : pos <= 4 ? 0.4 : pos >= standings.length - 1 ? -0.7 : 0;
      club.rating = clamp(Number((club.rating + posBonus + randomShift).toFixed(2)), 42, 97);
    });

    // Ascensos / Descensos automáticos si hay clubes en el Banco y >= 8 clubes en Liga
    const bankClubs = state.clubs.filter((c) => !c.inLeague).sort((a, b) => b.rating - a.rating);
    if (standings.length >= 8 && bankClubs.length > 0) {
      const swapCount = Math.min(2, bankClubs.length);
      for (let i = 0; i < swapCount; i++) {
        const relegated = getClubById(state, standings[standings.length - 1 - i].clubId);
        const promoted = bankClubs[i];
        if (relegated && promoted) {
          relegated.inLeague = false;
          relegated.expansionStreak = 0;
          promoted.inLeague = true;
        }
      }
    }

    state.lastSeasonWinners = {
      ligaChampId,
      ligaRunnerUpId,
      copaChampId,
    };

    state.seasonNumber += 1;
    state.season = {
      started: false,
      ligaRounds: [],
      copaRounds: [],
      supercopaMatch: null,
    };

    return true;
  }

  function getClubProfileStats(state, clubId) {
    const club = getClubById(state, clubId);
    if (!club) return null;

    const titles = {
      liga: (state.history.liga || []).filter((e) => e.championId === clubId).length,
      copa: (state.history.copa || []).filter((e) => e.championId === clubId).length,
      supercopa: (state.history.supercopa || []).filter((e) => e.championId === clubId).length,
    };

    const totals = { pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0 };
    let bestWin = null;
    let bestDiff = 0;
    let worstLoss = null;
    let worstDiff = 0;

    (state.allMatches || []).forEach((m) => {
      if (m.homeId !== clubId && m.awayId !== clubId) return;
      const isHome = m.homeId === clubId;
      const gf = isHome ? m.homeGoals : m.awayGoals;
      const gc = isHome ? m.awayGoals : m.homeGoals;
      const oppId = isHome ? m.awayId : m.homeId;
      const opp = getClubById(state, oppId);
      const diff = gf - gc;

      totals.pj++;
      totals.gf += gf;
      totals.gc += gc;
      if (diff > 0) totals.g++;
      else if (diff < 0) totals.p++;
      else totals.e++;

      if (diff > 0 && (!bestWin || diff > bestDiff || (diff === bestDiff && gf > bestWin.gf))) {
        bestDiff = diff;
        bestWin = {
          gf,
          text: `${club.abbr} ${gf} - ${gc} ${opp ? opp.abbr : "Rival"}`,
          meta: `Temp. ${m.season} · ${m.comp.toUpperCase()} (${m.label || ""})`,
        };
      }

      if (diff < 0 && (!worstLoss || diff < worstDiff || (diff === worstDiff && gc > worstLoss.gc))) {
        worstDiff = diff;
        worstLoss = {
          gc,
          text: `${club.abbr} ${gf} - ${gc} ${opp ? opp.abbr : "Rival"}`,
          meta: `Temp. ${m.season} · ${m.comp.toUpperCase()} (${m.label || ""})`,
        };
      }
    });

    const rivalries = (state.rivalries || []).filter(
      (r) => r.clubA === clubId || r.clubB === clubId
    );

    const history = (state.history.clubSeasons || []).filter((h) => h.clubId === clubId);

    return {
      club,
      titles,
      totals,
      bestWin,
      worstLoss,
      rivalries,
      history,
    };
  }

  /* ------------------------------------------------------------------------
     Public API
     ------------------------------------------------------------------------ */

  window.PitchEngine = {
    loadState,
    saveState,
    resetState,
    exportStateJSON,
    importStateJSON,
    getClubById,
    createClub,
    updateClub,
    toggleClubDivision,
    seedDemoClubs,
    getRivalry,
    addRivalry,
    removeRivalry,
    getH2H,
    startNewSeason,
    simulateMatch,
    simulateMatchday,
    simulateCopaRound,
    isSeasonComplete,
    finalizeSeason,
    getStandings,
    getAllTimeStandings,
    getPalmares,
    ratingToStars,
    getClubProfileStats,
  };
})();