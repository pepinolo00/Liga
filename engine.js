const PitchEngine = (() => {
  const LEAGUE_ADJUSTMENTS = [5, 5, 4, 4, 3, 3, 2, 2, 1, 1, -1, -1, -2, -2, -3, -3, -4, -4, -5, -5];

  const DEFAULT_CLUBS = [
    { name: "Agapito's Force", abbr: "AGP", color1: "#0B8A4A", color2: "#F7D117", founded: 1998, rating: 78 },
    { name: "Atlético Norte", abbr: "ATN", color1: "#D91E2A", color2: "#FFFFFF", founded: 1921, rating: 81 },
    { name: "Real Bahía", abbr: "RBA", color1: "#1B4DFF", color2: "#F5C518", founded: 1909, rating: 83 },
    { name: "Deportivo Sierra", abbr: "DSI", color1: "#111111", color2: "#E63946", founded: 1945, rating: 76 },
    { name: "Unión Metropolitana", abbr: "UMT", color1: "#6A0DAD", color2: "#F4F4F6", founded: 1932, rating: 79 },
    { name: "Club Aurora", abbr: "AUR", color1: "#00B4D8", color2: "#03045E", founded: 1954, rating: 75 },
    { name: "Ferroviarios FC", abbr: "FER", color1: "#B5171E", color2: "#1D1D1F", founded: 1912, rating: 80 },
    { name: "Estrella Dorada", abbr: "EST", color1: "#F4A261", color2: "#264653", founded: 1967, rating: 74 },
    { name: "Sporting Puerto", abbr: "SPP", color1: "#2A9D8F", color2: "#FFFFFF", founded: 1928, rating: 77 },
    { name: "Racing Valle", abbr: "RVA", color1: "#3A86FF", color2: "#FFFFFF", founded: 1939, rating: 76 },
    { name: "Olímpico Sur", abbr: "OLS", color1: "#FF006E", color2: "#141414", founded: 1973, rating: 72 },
    { name: "Independiente Sol", abbr: "ISO", color1: "#FB8500", color2: "#023047", founded: 1950, rating: 73 },
    { name: "Juvenil Central", abbr: "JUVC", color1: "#FFFFFF", color2: "#1C1C1E", founded: 1918, rating: 82 },
    { name: "Defensores del Este", abbr: "DFE", color1: "#38B000", color2: "#004B23", founded: 1961, rating: 71 },
    { name: "Titanes FC", abbr: "TIT", color1: "#7209B7", color2: "#4CC9F0", founded: 1984, rating: 74 },
    { name: "San Lorenzo Viejo", abbr: "SLV", color1: "#9B2226", color2: "#005F73", founded: 1925, rating: 75 },
    { name: "Vanguardia Club", abbr: "VAN", color1: "#E9C46A", color2: "#1B263B", founded: 1979, rating: 70 },
    { name: "Halcones Unidos", abbr: "HAL", color1: "#588157", color2: "#DAD7CD", founded: 1990, rating: 69 },
    { name: "Bravos de la Costa", abbr: "BRC", color1: "#E76F51", color2: "#2B2D42", founded: 1988, rating: 68 },
    { name: "Academia Real", abbr: "ACR", color1: "#4361EE", color2: "#F72585", founded: 1964, rating: 72 }
  ];

  // Limpia ruido binario IEEE-754 SIN redondear valores reales
  function cleanFloat(n) {
    return Number(Number(n).toFixed(8));
  }

  function formatExact(n) {
    return String(cleanFloat(n));
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function uid(prefix = "id") {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Factor suerte con campana suave en [-maxAbs, +maxAbs]
  function bellRandom(maxAbs = 6) {
    const u = ((Math.random() * 2 - 1) + (Math.random() * 2 - 1) + (Math.random() * 2 - 1)) / 3;
    return u * maxAbs;
  }

  function poisson(lambda) {
    const L = Math.exp(-lambda);
    let k = 0;
    let p = 1;
    do {
      k++;
      p *= Math.random();
    } while (p > L);
    return k - 1;
  }

  // Techo suave en 90, límite duro en 95 y piso en 1
  function applyRatingDelta(currentRating, delta) {
    const base = currentRating > 90 ? 90 : currentRating;
    return cleanFloat(clamp(base + delta, 1, 95));
  }

  function createClub(data) {
    return {
      id: data.id || uid("club"),
      name: data.name.trim(),
      abbr: data.abbr.trim().toUpperCase().slice(0, 4),
      color1: data.color1 || "#0A84FF",
      color2: data.color2 || "#FFFFFF",
      crest: data.crest || null,
      founded: Number(data.founded) || 2000,
      rating: cleanFloat(clamp(Number(data.rating) || 70, 1, 95)),
      leagueTitles: data.leagueTitles || 0,
      leagueRunnersUp: data.leagueRunnersUp || 0,
      cupTitles: data.cupTitles || 0,
      cupRunnersUp: data.cupRunnersUp || 0,
      doubles: data.doubles || 0
    };
  }

  // Algoritmo de Berger para 20 equipos (38 jornadas exactas, ida y vuelta)
  function generateLeagueFixtures(clubIds) {
    const teams = shuffle(clubIds);
    const n = teams.length; // 20
    const fixed = teams[n - 1];
    const rotating = teams.slice(0, n - 1);
    const firstHalf = [];

    for (let round = 0; round < n - 1; round++) {
      const matches = [];
      const firstPair = round % 2 === 0 ? [rotating[0], fixed] : [fixed, rotating[0]];
      matches.push({
        id: uid("m"),
        homeId: firstPair[0],
        awayId: firstPair[1],
        homeGoals: null,
        awayGoals: null,
        played: false,
        neutral: false
      });

      for (let i = 1; i < n / 2; i++) {
        const a = rotating[i];
        const b = rotating[n - 1 - i];
        const pair = (round + i) % 2 === 0 ? [a, b] : [b, a];
        matches.push({
          id: uid("m"),
          homeId: pair[0],
          awayId: pair[1],
          homeGoals: null,
          awayGoals: null,
          played: false,
          neutral: false
        });
      }

      firstHalf.push({ matchday: round + 1, matches });
      rotating.unshift(rotating.pop());
    }

    const secondHalf = firstHalf.map((r, idx) => ({
      matchday: idx + n,
      matches: r.matches.map((m) => ({
        id: uid("m"),
        homeId: m.awayId,
        awayId: m.homeId,
        homeGoals: null,
        awayGoals: null,
        played: false,
        neutral: false
      }))
    }));

    return [...firstHalf, ...secondHalf];
  }

  // Genera la línea de tiempo intercalada (Liga + Copa)
  function buildStageTimeline() {
    const timeline = [];
    for (let md = 1; md <= 38; md++) {
      timeline.push({ type: "league", matchday: md, label: `Jornada ${md}` });
      if (md === 10) timeline.push({ type: "cup", roundKey: "prelim", label: "Copa · Ronda Preliminar" });
      if (md === 18) timeline.push({ type: "cup", roundKey: "r16", label: "Copa · Octavos de Final" });
      if (md === 26) timeline.push({ type: "cup", roundKey: "qf", label: "Copa · Cuartos de Final" });
      if (md === 32) timeline.push({ type: "cup", roundKey: "sf", label: "Copa · Semifinales" });
      if (md === 38) timeline.push({ type: "cup", roundKey: "final", label: "Copa · Gran Final" });
    }
    return timeline;
  }

  function createCupRound(roundKey, clubIds, isNeutral = false) {
    const shuffled = shuffle(clubIds);
    const ties = [];
    for (let i = 0; i < shuffled.length; i += 2) {
      ties.push({
        id: uid("tie"),
        roundKey,
        winnerId: null,
        loserId: null,
        matches: [
          {
            id: uid("cm"),
            homeId: shuffled[i],
            awayId: shuffled[i + 1],
            homeGoals: null,
            awayGoals: null,
            played: false,
            neutral: isNeutral,
            replayNumber: 0
          }
        ]
      });
    }
    return ties;
  }

  function rollSeasonEvent(activeLeagueIds, previousTableOrder, clubsById) {
    const mods = {};
    activeLeagueIds.forEach((id) => { mods[id] = 0; });

    // 50% de probabilidad de que ocurra el evento esta temporada
    if (Math.random() >= 0.5) return { triggered: false, mods };

    const ranking = previousTableOrder && previousTableOrder.length === 20
      ? previousTableOrder
      : [...activeLeagueIds].sort((a, b) => clubsById[b].rating - clubsById[a].rating);

    ranking.forEach((id, idx) => {
      if (idx < 10) {
        if (Math.random() < 0.10) mods[id] = -3;
      } else {
        if (Math.random() < 0.10) mods[id] = 3;
      }
    });

    return { triggered: true, mods };
  }

  function createInitialState() {
    const clubs = DEFAULT_CLUBS.map((c) => createClub(c));
    const activeLeagueIds = clubs.slice(0, 20).map((c) => c.id);
    const state = {
      clubs,
      activeLeagueIds,
      seasonNumber: 1,
      hiddenTable: {}, // Acumulado de los últimos 5 años (invisible)
      cycleYear: 1,    // 1..5
      previousTableOrder: null,
      pendingCupBonuses: {}, // { clubId: +0.5 | +1 | +2 }
      history: [],
      longestReplayRecord: null,
      season: null,
      awaitingNextSeason: false
    };
    activeLeagueIds.forEach((id) => { state.hiddenTable[id] = 0; });
    state.season = startSeasonObject(state);
    return state;
  }

  function getClubsMap(state) {
    const map = {};
    state.clubs.forEach((c) => { map[c.id] = c; });
    return map;
  }

  function startSeasonObject(state) {
    const clubsById = getClubsMap(state);
    const activeIds = [...state.activeLeagueIds];

    // Asegura entrada en tabla oculta
    activeIds.forEach((id) => {
      if (typeof state.hiddenTable[id] !== "number") state.hiddenTable[id] = 0;
    });

    const eventRoll = rollSeasonEvent(activeIds, state.previousTableOrder, clubsById);

    // Byes de Copa: Temporada 1 al azar; Temporada 2+ últimos 8 de la liga previa
    let prelimClubs, byeClubs;
    if (state.seasonNumber === 1 || !state.previousTableOrder) {
      const mixed = shuffle(activeIds);
      prelimClubs = mixed.slice(0, 8);
      byeClubs = mixed.slice(8);
    } else {
      const prevSet = new Set(state.previousTableOrder);
      const ordered = state.previousTableOrder.filter((id) => activeIds.includes(id));
      activeIds.forEach((id) => { if (!prevSet.has(id)) ordered.push(id); });
      byeClubs = ordered.slice(0, 12);
      prelimClubs = ordered.slice(12, 20);
    }

    return {
      number: state.seasonNumber,
      leagueFixtures: generateLeagueFixtures(activeIds),
      titlePlayoff: null, // Desempate neutral si empatan en todo por el 1.º
      timeline: buildStageTimeline(),
      currentStageIdx: 0,
      seasonEventMods: eventRoll.mods,
      cupBonuses: { ...state.pendingCupBonuses },
      cup: {
        byeClubs,
        rounds: {
          prelim: createCupRound("prelim", prelimClubs, false),
          r16: [],
          qf: [],
          sf: [],
          final: []
        },
        championId: null,
        runnerUpId: null
      },
      leagueChampionId: null,
      leagueRunnerUpId: null,
      completed: false
    };
  }

  function getPrestigeBonus(club, competition) {
    const titles = competition === "league" ? club.leagueTitles : club.cupTitles;
    return Math.min(5, Math.floor(titles / 5));
  }

  function getEffectiveRating(state, clubId, competition, isHome, isNeutral) {
    const club = getClubsMap(state)[clubId];
    const prestige = getPrestigeBonus(club, competition);
    const eventMod = state.season.seasonEventMods[clubId] || 0;
    const cupBonus = state.season.cupBonuses[clubId] || 0;
    const homeAdv = isNeutral ? 0 : (isHome ? 2.5 : 0);
    return club.rating + prestige + eventMod + cupBonus + homeAdv;
  }

  function simulateMatchCore(state, match, competition) {
    if (match.played) return match;
    const effHome = getEffectiveRating(state, match.homeId, competition, true, match.neutral) + bellRandom(6);
    const effAway = getEffectiveRating(state, match.awayId, competition, false, match.neutral) + bellRandom(6);
    const diff = effHome - effAway;

    const lambdaHome = clamp(1.32 * Math.exp(diff * 0.022), 0.25, 4.3);
    const lambdaAway = clamp(1.32 * Math.exp(-diff * 0.022), 0.25, 4.3);

    match.homeGoals = poisson(lambdaHome);
    match.awayGoals = poisson(lambdaAway);
    match.played = true;
    return match;
  }

  // Calcula tabla de posiciones con criterios Premier League
  function computeStandings(state) {
    const stats = {};
    state.activeLeagueIds.forEach((id) => {
      stats[id] = { clubId: id, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, pts: 0 };
    });

    const playedMatches = [];
    state.season.leagueFixtures.forEach((md) => {
      md.matches.forEach((m) => {
        if (!m.played) return;
        playedMatches.push(m);
        const h = stats[m.homeId];
        const a = stats[m.awayId];
        h.played++; a.played++;
        h.gf += m.homeGoals; h.ga += m.awayGoals;
        a.gf += m.awayGoals; a.ga += m.homeGoals;
        if (m.homeGoals > m.awayGoals) { h.won++; h.pts += 3; a.lost++; }
        else if (m.homeGoals < m.awayGoals) { a.won++; a.pts += 3; h.lost++; }
        else { h.drawn++; a.drawn++; h.pts += 1; a.pts += 1; }
      });
    });

    Object.values(stats).forEach((s) => { s.gd = s.gf - s.ga; });

    function headToHead(idA, idB) {
      let ptsA = 0, ptsB = 0, awayA = 0, awayB = 0;
      playedMatches.forEach((m) => {
        if (m.homeId === idA && m.awayId === idB) {
          awayB += m.awayGoals;
          if (m.homeGoals > m.awayGoals) ptsA += 3;
          else if (m.homeGoals < m.awayGoals) ptsB += 3;
          else { ptsA++; ptsB++; }
        } else if (m.homeId === idB && m.awayId === idA) {
          awayA += m.awayGoals;
          if (m.homeGoals > m.awayGoals) ptsB += 3;
          else if (m.homeGoals < m.awayGoals) ptsA += 3;
          else { ptsA++; ptsB++; }
        }
      });
      if (ptsA !== ptsB) return ptsB - ptsA;
      if (awayA !== awayB) return awayB - awayA;
      return 0;
    }

    const clubsById = getClubsMap(state);
    const list = Object.values(stats).sort((a, b) => {
      if (b.pts !== a.pts) return b.pts - a.pts;
      if (b.gd !== a.gd) return b.gd - a.gd;
      if (b.gf !== a.gf) return b.gf - a.gf;
      const h2h = headToHead(a.clubId, b.clubId);
      if (h2h !== 0) return h2h;
      return clubsById[a.clubId].name.localeCompare(clubsById[b.clubId].name);
    });

    // Si hubo desempate por el título, asegura al ganador en 1.º
    const po = state.season.titlePlayoff;
    if (po && po.played) {
      const winnerId = po.homeGoals > po.awayGoals ? po.homeId : po.awayId;
      const idx = list.findIndex((r) => r.clubId === winnerId);
      if (idx > 0) {
        const [winnerRow] = list.splice(idx, 1);
        list.unshift(winnerRow);
      }
    }

    return list;
  }

  function getCurrentStage(state) {
    return state.season.timeline[state.season.currentStageIdx] || null;
  }

  function isStageComplete(state) {
    const stage = getCurrentStage(state);
    if (!stage) return true;
    if (stage.type === "league") {
      const mdObj = state.season.leagueFixtures[stage.matchday - 1];
      const allPlayed = mdObj.matches.every((m) => m.played);
      if (!allPlayed) return false;
      if (stage.matchday === 38 && state.season.titlePlayoff && !state.season.titlePlayoff.played) {
        return false;
      }
      return true;
    } else {
      const ties = state.season.cup.rounds[stage.roundKey];
      return ties.length > 0 && ties.every((t) => t.winnerId !== null);
    }
  }

  // Simula un partido específico (Liga o Copa)
  function simulateSingleMatch(state, competition, matchId) {
    if (state.awaitingNextSeason) return;

    if (competition === "league") {
      if (state.season.titlePlayoff && state.season.titlePlayoff.id === matchId) {
        const po = state.season.titlePlayoff;
        simulateMatchCore(state, po, "league");
        // Si empata el desempate neutral, se repite automáticamente hasta ganador
        while (po.homeGoals === po.awayGoals) {
          po.played = false;
          simulateMatchCore(state, po, "league");
        }
        checkStageProgression(state);
        return;
      }

      for (const md of state.season.leagueFixtures) {
        const m = md.matches.find((x) => x.id === matchId);
        if (m && !m.played) {
          simulateMatchCore(state, m, "league");
          checkStageProgression(state);
          return;
        }
      }
    } else {
      const rounds = state.season.cup.rounds;
      for (const roundKey of Object.keys(rounds)) {
        for (const tie of rounds[roundKey]) {
          const m = tie.matches.find((x) => x.id === matchId);
          if (m && !m.played) {
            simulateMatchCore(state, m, "cup");
            resolveCupMatchOutcome(state, tie, m);
            checkStageProgression(state);
            return;
          }
        }
      }
    }
  }

  function resolveCupMatchOutcome(state, tie, match) {
    if (match.homeGoals > match.awayGoals) {
      tie.winnerId = match.homeId;
      tie.loserId = match.awayId;
    } else if (match.awayGoals > match.homeGoals) {
      tie.winnerId = match.awayId;
      tie.loserId = match.homeId;
    } else {
      // Empate en Copa: REPLAY INFINITO invirtiendo localía (excepto Final neutral)
      const nextReplayNum = match.replayNumber + 1;
      const isFinal = tie.roundKey === "final";
      tie.matches.push({
        id: uid("cm"),
        homeId: isFinal ? match.homeId : match.awayId,
        awayId: isFinal ? match.awayId : match.homeId,
        homeGoals: null,
        awayGoals: null,
        played: false,
        neutral: isFinal,
        replayNumber: nextReplayNum
      });

      // Actualiza récord histórico de replays
      if (!state.longestReplayRecord || nextReplayNum > state.longestReplayRecord.replays) {
        const clubsById = getClubsMap(state);
        state.longestReplayRecord = {
          replays: nextReplayNum,
          season: state.seasonNumber,
          roundKey: tie.roundKey,
          clubA: clubsById[match.homeId].name,
          clubB: clubsById[match.awayId].name
        };
      }
    }
  }

  // Simula todos los partidos pendientes de la etapa actual (o los replays activos)
  function simulateCurrentStageRemaining(state) {
    if (state.awaitingNextSeason) return;
    const stage = getCurrentStage(state);
    if (!stage) return;

    if (stage.type === "league") {
      const mdObj = state.season.leagueFixtures[stage.matchday - 1];
      mdObj.matches.forEach((m) => {
        if (!m.played) simulateMatchCore(state, m, "league");
      });
      if (stage.matchday === 38 && state.season.titlePlayoff && !state.season.titlePlayoff.played) {
        simulateSingleMatch(state, "league", state.season.titlePlayoff.id);
      }
    } else {
      const ties = state.season.cup.rounds[stage.roundKey];
      ties.forEach((tie) => {
        if (tie.winnerId) return;
        const pending = tie.matches[tie.matches.length - 1];
        if (pending && !pending.played) {
          simulateMatchCore(state, pending, "cup");
          resolveCupMatchOutcome(state, tie, pending);
        }
      });
    }

    checkStageProgression(state);
  }

  function checkStageProgression(state) {
    const stage = getCurrentStage(state);
    if (!stage) return;

    // Verifica empate total en 1.º puesto al terminar J38
    if (stage.type === "league" && stage.matchday === 38 && !state.season.titlePlayoff) {
      const md38 = state.season.leagueFixtures[37];
      if (md38.matches.every((m) => m.played)) {
        const table = computeStandings(state);
        const a = table[0], b = table[1];
        if (a.pts === b.pts && a.gd === b.gd && a.gf === b.gf) {
          // Comprueba duelos directos exactos
          let ptsA = 0, ptsB = 0, awayA = 0, awayB = 0;
          state.season.leagueFixtures.forEach((r) => r.matches.forEach((m) => {
            if (m.homeId === a.clubId && m.awayId === b.clubId) {
              awayB += m.awayGoals;
              if (m.homeGoals > m.awayGoals) ptsA += 3;
              else if (m.homeGoals < m.awayGoals) ptsB += 3;
              else { ptsA++; ptsB++; }
            } else if (m.homeId === b.clubId && m.awayId === a.clubId) {
              awayA += m.awayGoals;
              if (m.homeGoals > m.awayGoals) ptsB += 3;
              else if (m.homeGoals < m.awayGoals) ptsA += 3;
              else { ptsA++; ptsB++; }
            }
          }));
          if (ptsA === ptsB && awayA === awayB) {
            state.season.titlePlayoff = {
              id: uid("po"),
              homeId: a.clubId,
              awayId: b.clubId,
              homeGoals: null,
              awayGoals: null,
              played: false,
              neutral: true
            };
            return;
          }
        }
      }
    }

    if (!isStageComplete(state)) return;

    // Si terminó una ronda de Copa, sortea la siguiente ronda abierta
    if (stage.type === "cup") {
      const cup = state.season.cup;
      const winners = cup.rounds[stage.roundKey].map((t) => t.winnerId);
      if (stage.roundKey === "prelim") {
        cup.rounds.r16 = createCupRound("r16", [...winners, ...cup.byeClubs], false);
      } else if (stage.roundKey === "r16") {
        cup.rounds.qf = createCupRound("qf", winners, false);
      } else if (stage.roundKey === "qf") {
        cup.rounds.sf = createCupRound("sf", winners, false);
      } else if (stage.roundKey === "sf") {
        cup.rounds.final = createCupRound("final", winners, true);
      } else if (stage.roundKey === "final") {
        cup.championId = cup.rounds.final[0].winnerId;
        cup.runnerUpId = cup.rounds.final[0].loserId;
        finalizeSeason(state);
        return;
      }
    }

    if (state.season.currentStageIdx < state.season.timeline.length - 1) {
      state.season.currentStageIdx++;
    }
  }

  function finalizeSeason(state) {
    if (state.season.completed) return;
    const clubsById = getClubsMap(state);
    const table = computeStandings(state);
    const leagueChampId = table[0].clubId;
    const leagueRunnerId = table[1].clubId;
    const cupChampId = state.season.cup.championId;
    const cupRunnerId = state.season.cup.runnerUpId;

    state.season.leagueChampionId = leagueChampId;
    state.season.leagueRunnerUpId = leagueRunnerId;
    state.season.completed = true;

    // Palmarés y dobletes
    clubsById[leagueChampId].leagueTitles++;
    clubsById[leagueRunnerId].leagueRunnersUp++;
    clubsById[cupChampId].cupTitles++;
    clubsById[cupRunnerId].cupRunnersUp++;

    const isDouble = leagueChampId === cupChampId;
    if (isDouble) clubsById[leagueChampId].doubles++;

    // Posiciones para bono invisible de Copa del año siguiente
    const posMap = {};
    table.forEach((row, idx) => { posMap[row.clubId] = idx + 1; });

    const nextBonuses = {};
    nextBonuses[cupChampId] = (posMap[cupChampId] <= 10) ? 1.0 : 2.0;
    nextBonuses[cupRunnerId] = (posMap[cupRunnerId] <= 10) ? 0.5 : 1.0;
    state.pendingCupBonuses = nextBonuses;

    // Ajuste anual de valoración de Liga (+5 a -5) + tabla oculta
    table.forEach((row, idx) => {
      const club = clubsById[row.clubId];
      const delta = LEAGUE_ADJUSTMENTS[idx];
      club.rating = applyRatingDelta(club.rating, delta);
      state.hiddenTable[club.id] = cleanFloat((state.hiddenTable[club.id] || 0) + delta);
    });

    // Calibración oculta cada 5 años (4 bloques fijos de 5 equipos)
    let calibrated = false;
    if (state.cycleYear >= 5) {
      calibrated = true;
      const orderedByGain = [...state.activeLeagueIds].sort(
        (a, b) => (state.hiddenTable[b] || 0) - (state.hiddenTable[a] || 0)
      );

      orderedByGain.forEach((id, rank) => {
        const club = clubsById[id];
        const mag = Math.abs(state.hiddenTable[id] || 0);
        let adjustment = 0;
        if (rank < 5) adjustment = -0.25 * mag;
        else if (rank < 10) adjustment = -0.10 * mag;
        else if (rank < 15) adjustment = 0.10 * mag;
        else adjustment = 0.25 * mag;

        club.rating = applyRatingDelta(club.rating, adjustment);
      });

      // Reinicia tabla oculta para los próximos 5 años
      state.activeLeagueIds.forEach((id) => { state.hiddenTable[id] = 0; });
      state.cycleYear = 1;
    } else {
      state.cycleYear++;
    }

    state.previousTableOrder = table.map((r) => r.clubId);

    state.history.unshift({
      season: state.seasonNumber,
      leagueChamp: clubsById[leagueChampId].name,
      leagueChampId,
      leagueRunner: clubsById[leagueRunnerId].name,
      cupChamp: clubsById[cupChampId].name,
      cupChampId,
      cupRunner: clubsById[cupRunnerId].name,
      isDouble,
      calibrated
    });

    state.awaitingNextSeason = true;
  }

  function startNextSeason(state) {
    state.seasonNumber++;
    state.awaitingNextSeason = false;
    state.season = startSeasonObject(state);
  }

  return {
    createInitialState,
    createClub,
    getClubsMap,
    computeStandings,
    getCurrentStage,
    simulateSingleMatch,
    simulateCurrentStageRemaining,
    startNextSeason,
    formatExact,
    cleanFloat
  };
})();