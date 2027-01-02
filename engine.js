/* ==========================================================================
   PitchSim · engine.js
   Core Simulation Engine · Temporadas desde 1867-68 · Tabla por Jornada
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'pitchsim_state_v1';
  const BASE_YEAR = 1867; // Temporada 1 = 1867-68

  // --------------------------------------------------------------------------
  // Utilities
  // --------------------------------------------------------------------------

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function getSeasonYear(seasonNum) {
    const n = Math.max(1, parseInt(seasonNum, 10) || 1);
    const startYear = BASE_YEAR + (n - 1);
    const endShort = String((startYear + 1) % 100).padStart(2, '0');
    return `${startYear}-${endShort}`;
  }

  function getLeagueSize(state) {
    const raw = parseInt(state && state.settings && state.settings.leagueSize, 10) || 8;
    const even = raw % 2 === 0 ? raw : raw + 1;
    return clamp(even, 4, 24);
  }

  // --------------------------------------------------------------------------
  // Default State & Persistence (with automatic legacy key migration)
  // --------------------------------------------------------------------------

  function createEmptyState() {
    return {
      season: 1,
      settings: {
        leagueName: 'Primera División',
        cupName: 'Copa Nacional',
        supercupName: 'Supercopa',
        leagueSize: 8,
        media: {
          leagueLogo: '',
          leagueTrophy: '',
          cupLogo: '',
          cupTrophy: '',
          supercupLogo: '',
          supercupTrophy: ''
        }
      },
      clubs: [],
      rivalries: [],
      league: {
        clubIds: [],
        fixtures: []
      },
      cup: {
        rounds: [],
        pendingByes: []
      },
      supercup: {
        match: null
      },
      history: {
        league: [],
        cup: [],
        supercup: [],
        seasonTables: []
      },
      matchLog: []
    };
  }

  function normalizeState(raw) {
    const base = createEmptyState();
    if (!raw || typeof raw !== 'object') return base;

    const st = {
      ...base,
      ...raw,
      season: Math.max(1, parseInt(raw.season, 10) || 1),
      settings: {
        ...base.settings,
        ...(raw.settings || {}),
        media: {
          ...base.settings.media,
          ...((raw.settings && raw.settings.media) || {})
        }
      },
      clubs: Array.isArray(raw.clubs) ? raw.clubs.map(c => ({
        id: c.id || uid('club'),
        name: String(c.name || 'Club Sin Nombre'),
        abbr: String(c.abbr || (c.name || 'CLB').slice(0, 3)).toUpperCase(),
        city: String(c.city || ''),
        stadium: String(c.stadium || ''),
        founded: parseInt(c.founded, 10) || BASE_YEAR,
        rating: clamp(Number.isFinite(Number(c.rating)) ? Number(c.rating) : 50, 1, 99),
        colorPrimary: c.colorPrimary || '#0a84ff',
        colorSecondary: c.colorSecondary || '#1c1c28',
        crest: c.crest || '',
        active: c.active !== false,
        identityHistory: Array.isArray(c.identityHistory) ? c.identityHistory : []
      })) : [],
      rivalries: Array.isArray(raw.rivalries) ? raw.rivalries : [],
      league: {
        clubIds: (raw.league && Array.isArray(raw.league.clubIds)) ? raw.league.clubIds : [],
        fixtures: (raw.league && Array.isArray(raw.league.fixtures)) ? raw.league.fixtures : []
      },
      cup: {
        rounds: (raw.cup && Array.isArray(raw.cup.rounds)) ? raw.cup.rounds : [],
        pendingByes: (raw.cup && Array.isArray(raw.cup.pendingByes)) ? raw.cup.pendingByes : []
      },
      supercup: {
        match: (raw.supercup && raw.supercup.match) ? raw.supercup.match : null
      },
      history: {
        league: (raw.history && Array.isArray(raw.history.league)) ? raw.history.league : [],
        cup: (raw.history && Array.isArray(raw.history.cup)) ? raw.history.cup : [],
        supercup: (raw.history && Array.isArray(raw.history.supercup)) ? raw.history.supercup : [],
        seasonTables: (raw.history && Array.isArray(raw.history.seasonTables)) ? raw.history.seasonTables : []
      },
      matchLog: Array.isArray(raw.matchLog) ? raw.matchLog : []
    };

    return st;
  }

  function loadState() {
    try {
      let raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        // Check for any previous PitchSim key to preserve existing clubs/history
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.toLowerCase().includes('pitchsim')) {
            const candidate = localStorage.getItem(k);
            try {
              const parsed = JSON.parse(candidate);
              if (parsed && Array.isArray(parsed.clubs)) {
                raw = candidate;
                break;
              }
            } catch (_) {
              // ignore non-JSON entries
            }
          }
        }
      }
      if (!raw) return createEmptyState();
      return normalizeState(JSON.parse(raw));
    } catch (_) {
      return createEmptyState();
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('PitchSim: No se pudo guardar en localStorage (espacio insuficiente).', err);
    }
  }

  function resetState() {
    const fresh = createEmptyState();
    saveState(fresh);
    return fresh;
  }

  // --------------------------------------------------------------------------
  // Club & Rivalry Management
  // --------------------------------------------------------------------------

  function getClub(state, id) {
    return (state.clubs || []).find(c => c.id === id) || null;
  }

  function createClub(state, payload) {
    const name = String(payload.name || 'Nuevo Club').trim();
    const club = {
      id: uid('club'),
      name,
      abbr: String(payload.abbr || name.slice(0, 3)).trim().toUpperCase().slice(0, 4),
      city: String(payload.city || '').trim(),
      stadium: String(payload.stadium || '').trim(),
      founded: parseInt(payload.founded, 10) || BASE_YEAR,
      rating: clamp(Number.isFinite(Number(payload.rating)) ? Number(payload.rating) : 50, 1, 99),
      colorPrimary: payload.colorPrimary || '#0a84ff',
      colorSecondary: payload.colorSecondary || '#1c1c28',
      crest: payload.crest || '',
      active: payload.active !== false,
      identityHistory: []
    };
    state.clubs.push(club);
    return club;
  }

  function updateClub(state, clubId, payload) {
    const club = getClub(state, clubId);
    if (!club) return null;

    const nextName = String(payload.name || club.name).trim();
    const nextCrest = payload.crest !== undefined ? payload.crest : club.crest;

    if (nextName !== club.name || nextCrest !== club.crest) {
      club.identityHistory = club.identityHistory || [];
      club.identityHistory.push({
        season: state.season,
        oldName: club.name,
        newName: nextName,
        oldCrest: club.crest,
        newCrest: nextCrest
      });
    }

    club.name = nextName;
    if (payload.abbr) club.abbr = String(payload.abbr).trim().toUpperCase().slice(0, 4);
    if (payload.city !== undefined) club.city = String(payload.city).trim();
    if (payload.stadium !== undefined) club.stadium = String(payload.stadium).trim();
    if (payload.founded !== undefined) club.founded = parseInt(payload.founded, 10) || BASE_YEAR;
    if (payload.rating !== undefined) club.rating = clamp(Number(payload.rating) || 50, 1, 99);
    if (payload.colorPrimary) club.colorPrimary = payload.colorPrimary;
    if (payload.colorSecondary) club.colorSecondary = payload.colorSecondary;
    club.crest = nextCrest;

    return club;
  }

  function findRivalry(state, clubA, clubB) {
    return (state.rivalries || []).find(r =>
      (r.clubA === clubA && r.clubB === clubB) || (r.clubA === clubB && r.clubB === clubA)
    ) || null;
  }

  function addRivalry(state, clubA, clubB, name) {
    if (!clubA || !clubB || clubA === clubB) return null;
    state.rivalries = state.rivalries || [];
    const existing = findRivalry(state, clubA, clubB);
    if (existing) {
      existing.name = String(name || existing.name).trim();
      return existing;
    }
    const riv = {
      id: uid('riv'),
      clubA,
      clubB,
      name: String(name || 'Clásico').trim()
    };
    state.rivalries.push(riv);
    return riv;
  }

  function removeRivalry(state, rivalryId) {
    state.rivalries = (state.rivalries || []).filter(r => r.id !== rivalryId);
  }

  // --------------------------------------------------------------------------
  // Fixture Generators (League Double Round-Robin, Knockout Cup, Supercup)
  // --------------------------------------------------------------------------

  function makeMatch(state, homeId, awayId, neutralVenue = false) {
    const home = getClub(state, homeId);
    return {
      id: uid('m'),
      homeId,
      awayId,
      played: false,
      homeGoals: null,
      awayGoals: null,
      penalties: null,
      stadium: neutralVenue ? 'Estadio Nacional' : ((home && home.stadium) || 'Estadio Municipal'),
      city: neutralVenue ? '' : ((home && home.city) || '')
    };
  }

  function generateLeagueFixtures(state, clubIds) {
    const teams = shuffle(clubIds);
    if (teams.length < 2 || teams.length % 2 !== 0) return [];

    const n = teams.length;
    const half = n / 2;
    const firstLeg = [];
    const rot = teams.slice();

    for (let round = 0; round < n - 1; round++) {
      const dayMatches = [];
      for (let i = 0; i < half; i++) {
        let homeId = rot[i];
        let awayId = rot[n - 1 - i];
        // Alternate home/away for fairness
        if ((round + i) % 2 === 1) {
          [homeId, awayId] = [awayId, homeId];
        }
        dayMatches.push(makeMatch(state, homeId, awayId, false));
      }
      firstLeg.push(dayMatches);

      // Rotate all except index 0
      const last = rot.pop();
      rot.splice(1, 0, last);
    }

    const secondLeg = firstLeg.map(day =>
      day.map(m => makeMatch(state, m.awayId, m.homeId, false))
    );

    return firstLeg.concat(secondLeg);
  }

  function getCupRoundName(totalTeamsInRound) {
    if (totalTeamsInRound <= 2) return 'Final';
    if (totalTeamsInRound <= 4) return 'Semifinales';
    if (totalTeamsInRound <= 8) return 'Cuartos de Final';
    if (totalTeamsInRound <= 16) return 'Octavos de Final';
    return 'Dieciseisavos';
  }

  function generateCupBracket(state, clubIds) {
    const n = clubIds.length;
    if (n < 2) return { rounds: [], pendingByes: [] };

    // Highest power of 2 <= n
    let p = 1;
    while (p * 2 <= n) p *= 2;

    if (n === p) {
      // Exact power of 2: direct knockout round
      const shuffled = shuffle(clubIds);
      const matches = [];
      for (let i = 0; i < shuffled.length; i += 2) {
        matches.push(makeMatch(state, shuffled[i], shuffled[i + 1], n === 2));
      }
      return {
        rounds: [{ name: getCupRoundName(n), matches }],
        pendingByes: []
      };
    }

    // Preliminary round for (n - p) matches; top-rated clubs earn byes
    const sortedByRating = clubIds
      .slice()
      .sort((a, b) => {
        const ca = getClub(state, a);
        const cb = getClub(state, b);
        return ((cb && cb.rating) || 50) - ((ca && ca.rating) || 50);
      });

    const byeCount = 2 * p - n;
    const byes = sortedByRating.slice(0, byeCount);
    const prelimTeams = shuffle(sortedByRating.slice(byeCount));
    const prelimMatches = [];

    for (let i = 0; i < prelimTeams.length; i += 2) {
      prelimMatches.push(makeMatch(state, prelimTeams[i], prelimTeams[i + 1], false));
    }

    return {
      rounds: [{ name: 'Ronda Preliminar', matches: prelimMatches }],
      pendingByes: byes
    };
  }

  function setupSupercupForCurrentSeason(state) {
    if (state.season < 2) {
      state.supercup = { match: null };
      return;
    }

    const prevSeason = state.season - 1;
    const prevLeague = (state.history.league || []).find(e => e.season === prevSeason);
    const prevCup = (state.history.cup || []).find(e => e.season === prevSeason);

    if (!prevLeague || !prevLeague.championId) {
      state.supercup = { match: null };
      return;
    }

    const teamA = prevLeague.championId;
    let teamB = prevCup && prevCup.championId ? prevCup.championId : prevLeague.runnerUpId;

    // If same club won League & Cup double, face League runner-up (or Cup runner-up)
    if (!teamB || teamB === teamA) {
      teamB = prevLeague.runnerUpId && prevLeague.runnerUpId !== teamA
        ? prevLeague.runnerUpId
        : (prevCup && prevCup.runnerUpId !== teamA ? prevCup.runnerUpId : null);
    }

    if (!teamA || !teamB || teamA === teamB) {
      state.supercup = { match: null };
      return;
    }

    state.supercup = {
      match: makeMatch(state, teamA, teamB, true)
    };
  }

  function startSeason(state) {
    const activeIds = (state.clubs || []).filter(c => c.active !== false).map(c => c.id);
    if (activeIds.length < 4 || activeIds.length % 2 !== 0) return false;

    state.league = {
      clubIds: activeIds,
      fixtures: generateLeagueFixtures(state, activeIds)
    };

    state.cup = generateCupBracket(state, activeIds);

    if (!state.supercup || !state.supercup.match) {
      setupSupercupForCurrentSeason(state);
    }

    return true;
  }

  // --------------------------------------------------------------------------
  // Match Simulation Engine (Poisson Goals + Penalties + Elo Rating Evolution)
  // --------------------------------------------------------------------------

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

  function simulatePenalties() {
    let h = 0;
    let a = 0;
    for (let kick = 0; kick < 5; kick++) {
      if (Math.random() < 0.76) h++;
      const remA = 5 - kick;
      const remH = 4 - kick;
      if (h > a + remA || a > h + remH) break;
      if (Math.random() < 0.76) a++;
      const remAAfter = 4 - kick;
      if (h > a + remAAfter || a > h + remH) break;
    }
    let safety = 0;
    while (h === a && safety < 20) {
      safety++;
      const scoredH = Math.random() < 0.74;
      const scoredA = Math.random() < 0.74;
      if (scoredH) h++;
      if (scoredA) a++;
    }
    if (h === a) h++;
    return { home: h, away: a };
  }

  function updateRatingsAfterMatch(home, away, homeGoals, awayGoals, comp) {
    const rH = Number(home.rating) || 50;
    const rA = Number(away.rating) || 50;
    const expectedH = 1 / (1 + Math.pow(10, (rA - rH) / 28));

    let actualH = 0.5;
    if (homeGoals > awayGoals) actualH = 1;
    else if (homeGoals < awayGoals) actualH = 0;

    const goalDiff = Math.abs(homeGoals - awayGoals);
    const marginMult = goalDiff >= 3 ? 1.35 : goalDiff === 2 ? 1.15 : 1;
    const k = comp === 'supercup' ? 2.6 : comp === 'cup' ? 2.2 : 1.8;

    const delta = k * marginMult * (actualH - expectedH);
    home.rating = clamp(Math.round((rH + delta) * 10) / 10, 20, 99);
    away.rating = clamp(Math.round((rA - delta) * 10) / 10, 20, 99);
  }

  function getMatchWinnerId(match) {
    if (!match || !match.played) return null;
    if (match.homeGoals > match.awayGoals) return match.homeId;
    if (match.awayGoals > match.homeGoals) return match.awayId;
    if (match.penalties) {
      return match.penalties.home > match.penalties.away ? match.homeId : match.awayId;
    }
    return null;
  }

  function getMatchLoserId(match) {
    const w = getMatchWinnerId(match);
    if (!w) return null;
    return w === match.homeId ? match.awayId : match.homeId;
  }

  function recordLeagueFinishIfComplete(state) {
    const fixtures = (state.league && state.league.fixtures) || [];
    if (!fixtures.length) return;
    const allPlayed = fixtures.every(day => day.every(m => m.played));
    if (!allPlayed) return;

    const standings = computeStandingsUpTo(state, fixtures.length);
    if (!standings.length) return;

    const champ = standings[0];
    const runner = standings[1] || null;

    state.history.league = state.history.league || [];
    if (!state.history.league.some(e => e.season === state.season)) {
      state.history.league.push({
        season: state.season,
        championId: champ.clubId,
        runnerUpId: runner ? runner.clubId : null,
        score: `${champ.pts} pts`
      });
    }

    state.history.seasonTables = state.history.seasonTables || [];
    if (!state.history.seasonTables.some(e => e.season === state.season)) {
      state.history.seasonTables.push({
        season: state.season,
        table: standings.map((r, idx) => ({
          clubId: r.clubId,
          pos: idx + 1,
          pj: r.pj,
          g: r.g,
          e: r.e,
          p: r.p,
          gf: r.gf,
          gc: r.gc,
          dg: r.dg,
          pts: r.pts
        }))
      });
    }
  }

  function advanceCupIfRoundComplete(state) {
    if (!state.cup || !state.cup.rounds || !state.cup.rounds.length) return;
    const lastRound = state.cup.rounds[state.cup.rounds.length - 1];
    if (!lastRound.matches.every(m => m.played)) return;

    const winners = lastRound.matches.map(m => getMatchWinnerId(m)).filter(Boolean);
    const byes = Array.isArray(state.cup.pendingByes) ? state.cup.pendingByes : [];

    // Final completed
    if (winners.length === 1 && byes.length === 0) {
      const finalMatch = lastRound.matches[0];
      const championId = getMatchWinnerId(finalMatch);
      const runnerUpId = getMatchLoserId(finalMatch);
      const score = finalMatch.penalties
        ? `${finalMatch.homeGoals}-${finalMatch.awayGoals} (${finalMatch.penalties.home}-${finalMatch.penalties.away} p.)`
        : `${finalMatch.homeGoals}-${finalMatch.awayGoals}`;

      state.history.cup = state.history.cup || [];
      if (!state.history.cup.some(e => e.season === state.season)) {
        state.history.cup.push({
          season: state.season,
          championId,
          runnerUpId,
          score
        });
      }
      return;
    }

    // Build next knockout round
    const nextPool = shuffle(winners.concat(byes));
    state.cup.pendingByes = [];

    if (nextPool.length < 2) return;

    const isFinal = nextPool.length === 2;
    const nextMatches = [];
    for (let i = 0; i + 1 < nextPool.length; i += 2) {
      nextMatches.push(makeMatch(state, nextPool[i], nextPool[i + 1], isFinal));
    }

    state.cup.rounds.push({
      name: getCupRoundName(nextPool.length),
      matches: nextMatches
    });
  }

  function recordSupercupFinish(state, match) {
    if (!match || !match.played) return;
    const championId = getMatchWinnerId(match);
    const runnerUpId = getMatchLoserId(match);
    const score = match.penalties
      ? `${match.homeGoals}-${match.awayGoals} (${match.penalties.home}-${match.penalties.away} p.)`
      : `${match.homeGoals}-${match.awayGoals}`;

    state.history.supercup = state.history.supercup || [];
    if (!state.history.supercup.some(e => e.season === state.season)) {
      state.history.supercup.push({
        season: state.season,
        championId,
        runnerUpId,
        score
      });
    }
  }

  function resolveMatch(state, comp, match) {
    if (!match || match.played) return match;

    const home = getClub(state, match.homeId);
    const away = getClub(state, match.awayId);
    if (!home || !away) return match;

    const isNeutral = comp === 'supercup' || (comp === 'cup' && match.stadium === 'Estadio Nacional');
    const isRivalry = Boolean(findRivalry(state, home.id, away.id));

    const homeAdv = isNeutral ? 0 : 3.2;
    const diff = ((Number(home.rating) || 50) + homeAdv) - (Number(away.rating) || 50);
    // Clásicos compress rating gap slightly for extra tension
    const effectiveDiff = isRivalry ? diff * 0.72 : diff;

    let lambdaH = clamp(1.32 + effectiveDiff * 0.028 + (Math.random() - 0.5) * 0.25, 0.35, 3.6);
    let lambdaA = clamp(1.12 - effectiveDiff * 0.026 + (Math.random() - 0.5) * 0.25, 0.3, 3.4);

    if (isRivalry) {
      lambdaH += 0.1;
      lambdaA += 0.1;
    }

    match.homeGoals = samplePoisson(lambdaH);
    match.awayGoals = samplePoisson(lambdaA);
    match.played = true;

    if ((comp === 'cup' || comp === 'supercup') && match.homeGoals === match.awayGoals) {
      match.penalties = simulatePenalties();
    } else {
      match.penalties = null;
    }

    updateRatingsAfterMatch(home, away, match.homeGoals, match.awayGoals, comp);

    state.matchLog = state.matchLog || [];
    state.matchLog.push({
      id: match.id,
      season: state.season,
      comp,
      homeId: match.homeId,
      awayId: match.awayId,
      homeGoals: match.homeGoals,
      awayGoals: match.awayGoals,
      penalties: match.penalties,
      stadium: match.stadium || home.stadium || '',
      city: match.city || home.city || ''
    });

    if (comp === 'league') {
      recordLeagueFinishIfComplete(state);
    } else if (comp === 'cup') {
      advanceCupIfRoundComplete(state);
    } else if (comp === 'supercup') {
      recordSupercupFinish(state, match);
    }

    return match;
  }

  function simulateMatch(state, comp, matchId) {
    if (comp === 'league' && state.league && state.league.fixtures) {
      for (const day of state.league.fixtures) {
        const m = day.find(item => item.id === matchId);
        if (m) return resolveMatch(state, 'league', m);
      }
    } else if (comp === 'cup' && state.cup && state.cup.rounds) {
      for (const r of state.cup.rounds) {
        const m = r.matches.find(item => item.id === matchId);
        if (m) return resolveMatch(state, 'cup', m);
      }
    } else if (comp === 'supercup' && state.supercup && state.supercup.match && state.supercup.match.id === matchId) {
      return resolveMatch(state, 'supercup', state.supercup.match);
    }
    return null;
  }

  function simulateMatchday(state, dayIndex) {
    const fixtures = (state.league && state.league.fixtures) || [];
    const day = fixtures[dayIndex];
    if (!day) return;
    day.forEach(m => {
      if (!m.played) resolveMatch(state, 'league', m);
    });
  }

  function simulateCupRound(state, roundIndex) {
    if (!state.cup || !state.cup.rounds || !state.cup.rounds[roundIndex]) return;
    const round = state.cup.rounds[roundIndex];
    round.matches.forEach(m => {
      if (!m.played) resolveMatch(state, 'cup', m);
    });
  }

  function advanceSeason(state) {
    // Ensure current league table & champion are archived
    recordLeagueFinishIfComplete(state);

    // Auto-complete any unplayed cup rounds or supercup before advancing if desired?
    // Keep unfinished trophies unrecorded, cleanly move to next season's preparation screen
    state.season = (parseInt(state.season, 10) || 1) + 1;
    state.league = { clubIds: [], fixtures: [] };
    state.cup = { rounds: [], pendingByes: [] };
    setupSupercupForCurrentSeason(state);
  }

  // --------------------------------------------------------------------------
  // Standings (Full or Up To Specific Matchday)
  // --------------------------------------------------------------------------

  function computeStandingsUpTo(state, maxMatchday) {
    const fixtures = (state.league && state.league.fixtures) || [];
    const clubIds = (state.league && state.league.clubIds && state.league.clubIds.length)
      ? state.league.clubIds
      : (state.clubs || []).filter(c => c.active !== false).map(c => c.id);

    const map = {};
    clubIds.forEach(id => {
      map[id] = {
        clubId: id,
        pj: 0,
        g: 0,
        e: 0,
        p: 0,
        gf: 0,
        gc: 0,
        dg: 0,
        pts: 0,
        form: []
      };
    });

    const limit = maxMatchday ? Math.min(maxMatchday, fixtures.length) : fixtures.length;

    for (let r = 0; r < limit; r++) {
      const day = fixtures[r] || [];
      day.forEach(m => {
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
          h.form.push('W');
          a.p++;
          a.form.push('L');
        } else if (m.homeGoals < m.awayGoals) {
          a.g++;
          a.pts += 3;
          a.form.push('W');
          h.p++;
          h.form.push('L');
        } else {
          h.e++;
          h.pts += 1;
          h.form.push('D');
          a.e++;
          a.pts += 1;
          a.form.push('D');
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
      const cx = getClub(state, x.clubId);
      const cy = getClub(state, y.clubId);
      return (cx ? cx.name : '').localeCompare(cy ? cy.name : '');
    });

    return rows;
  }

  // --------------------------------------------------------------------------
  // Head-to-Head & Club Career Analytics
  // --------------------------------------------------------------------------

  function getHeadToHead(state, clubAId, clubBId) {
    const log = state.matchLog || [];
    const matches = log.filter(m =>
      (m.homeId === clubAId && m.awayId === clubBId) ||
      (m.homeId === clubBId && m.awayId === clubAId)
    );

    let winsA = 0;
    let draws = 0;
    let winsB = 0;
    let goalsA = 0;
    let goalsB = 0;

    matches.forEach(m => {
      const aIsHome = m.homeId === clubAId;
      const gA = aIsHome ? m.homeGoals : m.awayGoals;
      const gB = aIsHome ? m.awayGoals : m.homeGoals;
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
      matches
    };
  }

  function getClubCareerStats(state, clubId) {
    const log = (state.matchLog || []).filter(m => m.homeId === clubId || m.awayId === clubId);

    let pj = 0;
    let g = 0;
    let e = 0;
    let p = 0;
    let gf = 0;
    let gc = 0;
    let currentWinStreak = 0;
    let bestWinStreak = 0;
    let biggestWin = null;
    let worstLoss = null;

    log.forEach(m => {
      const isHome = m.homeId === clubId;
      const myG = isHome ? m.homeGoals : m.awayGoals;
      const oppG = isHome ? m.awayGoals : m.homeGoals;
      const oppId = isHome ? m.awayId : m.homeId;
      const diff = myG - oppG;

      pj++;
      gf += myG;
      gc += oppG;

      if (diff > 0) {
        g++;
        currentWinStreak++;
        if (currentWinStreak > bestWinStreak) bestWinStreak = currentWinStreak;
        if (
          !biggestWin ||
          diff > (biggestWin.gf - biggestWin.gc) ||
          (diff === (biggestWin.gf - biggestWin.gc) && myG > biggestWin.gf)
        ) {
          biggestWin = { gf: myG, gc: oppG, opponentId: oppId, comp: m.comp, season: m.season };
        }
      } else if (diff < 0) {
        p++;
        currentWinStreak = 0;
        const lossMargin = oppG - myG;
        if (
          !worstLoss ||
          lossMargin > (worstLoss.gc - worstLoss.gf) ||
          (lossMargin === (worstLoss.gc - worstLoss.gf) && oppG > worstLoss.gc)
        ) {
          worstLoss = { gf: myG, gc: oppG, opponentId: oppId, comp: m.comp, season: m.season };
        }
      } else {
        e++;
        currentWinStreak = 0;
      }
    });

    const countHonors = (comp, field) =>
      ((state.history && state.history[comp]) || []).filter(ed => ed[field] === clubId).length;

    const seasons = ((state.history && state.history.seasonTables) || [])
      .map(st => {
        const row = (st.table || []).find(r => r.clubId === clubId);
        if (!row) return null;
        return {
          season: st.season,
          pos: row.pos,
          pts: row.pts,
          g: row.g,
          e: row.e,
          p: row.p,
          dg: row.dg
        };
      })
      .filter(Boolean);

    return {
      pj,
      g,
      e,
      p,
      gf,
      gc,
      winPct: pj ? Math.round((g / pj) * 100) : 0,
      currentWinStreak,
      bestWinStreak,
      biggestWin,
      worstLoss,
      titles: {
        league: countHonors('league', 'championId'),
        cup: countHonors('cup', 'championId'),
        supercup: countHonors('supercup', 'championId')
      },
      runnersUp: {
        league: countHonors('league', 'runnerUpId'),
        cup: countHonors('cup', 'runnerUpId'),
        supercup: countHonors('supercup', 'runnerUpId')
      },
      seasons
    };
  }

  // --------------------------------------------------------------------------
  // Public API
  // --------------------------------------------------------------------------

  window.PitchEngine = {
    getSeasonYear,
    getLeagueSize,
    loadState,
    saveState,
    resetState,
    normalizeState,
    createClub,
    updateClub,
    addRivalry,
    removeRivalry,
    startSeason,
    simulateMatch,
    simulateMatchday,
    simulateCupRound,
    advanceSeason,
    computeStandingsUpTo,
    getHeadToHead,
    getClubCareerStats
  };
})();