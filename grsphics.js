/* ==========================================================================
   PitchSim · graphics.js
   High-Res PNG Generator (1080x1080 Match · Auto-Height Matchday & Table)
   iOS Dark Minimal · Thick Liquid Glass Crests · Temporadas desde 1867-68
   ========================================================================== */

(() => {
  'use strict';

  const FONT_FAMILY = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", system-ui, sans-serif';

  // --------------------------------------------------------------------------
  // Helpers: Season Year, Colors, Images, Filenames & Canvas Geometry
  // --------------------------------------------------------------------------

  function getSeasonYear(seasonNum) {
    if (window.PitchEngine && typeof window.PitchEngine.getSeasonYear === 'function') {
      return window.PitchEngine.getSeasonYear(seasonNum);
    }
    const n = Math.max(1, parseInt(seasonNum, 10) || 1);
    const startYear = 1866 + n;
    const endShort = String((startYear + 1) % 100).padStart(2, '0');
    return `${startYear}-${endShort}`;
  }

  function formatSeasonFull(seasonNum) {
    return `Temporada ${seasonNum} · ${getSeasonYear(seasonNum)}`;
  }

  function getCompName(state, comp) {
    const s = (state && state.settings) || {};
    if (comp === 'cup') return s.cupName || 'Copa Nacional';
    if (comp === 'supercup') return s.supercupName || 'Supercopa';
    return s.leagueName || 'Primera División';
  }

  function getMedia(state, key) {
    return (state && state.settings && state.settings.media && state.settings.media[key]) || '';
  }

  function getClub(state, id) {
    return (state.clubs || []).find(c => c.id === id) || null;
  }

  function findRivalry(state, idA, idB) {
    return (state.rivalries || []).find(r =>
      (r.clubA === idA && r.clubB === idB) || (r.clubA === idB && r.clubB === idA)
    ) || null;
  }

  function hexToRgba(hex, alpha) {
    const clean = String(hex || '#0a84ff').replace('#', '');
    const full = clean.length === 3
      ? clean.split('').map(c => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
    const r = parseInt(full.slice(0, 2), 16) || 10;
    const g = parseInt(full.slice(2, 4), 16) || 132;
    const b = parseInt(full.slice(4, 6), 16) || 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function slugify(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'img';
  }

  function loadImage(src) {
    return new Promise((resolve) => {
      if (!src) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function truncateText(ctx, text, maxWidth) {
    const str = String(text || '');
    if (ctx.measureText(str).width <= maxWidth) return str;
    let out = str;
    while (out.length > 1 && ctx.measureText(out + '…').width > maxWidth) {
      out = out.slice(0, -1);
    }
    return out + '…';
  }

  function drawContainedImage(ctx, img, x, y, boxW, boxH) {
    if (!img || !img.width || !img.height) return;
    const scale = Math.min(boxW / img.width, boxH / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    const dx = x + (boxW - dw) / 2;
    const dy = y + (boxH - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  function triggerDownload(canvas, filename) {
    return new Promise((resolve) => {
      if (canvas.toBlob) {
        canvas.toBlob((blob) => {
          if (!blob) {
            const link = document.createElement('a');
            link.download = filename;
            link.href = canvas.toDataURL('image/png');
            link.click();
            resolve();
            return;
          }
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.download = filename;
          link.href = url;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(() => URL.revokeObjectURL(url), 1500);
          resolve();
        }, 'image/png');
      } else {
        const link = document.createElement('a');
        link.download = filename;
        link.href = canvas.toDataURL('image/png');
        link.click();
        resolve();
      }
    });
  }

  // --------------------------------------------------------------------------
  // Reusable Visual Primitives (Dark Glass Cards & Thick Glass Crests)
  // --------------------------------------------------------------------------

  function drawCanvasBase(ctx, w, h, leftGlowHex, rightGlowHex) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);

    // Subtle top ambient sheen
    const topGlow = ctx.createRadialGradient(w * 0.5, -h * 0.08, 10, w * 0.5, 0, w * 0.85);
    topGlow.addColorStop(0, 'rgba(255, 255, 255, 0.07)');
    topGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, w, h);

    if (leftGlowHex) {
      const lg = ctx.createRadialGradient(w * 0.16, h * 0.46, 20, w * 0.16, h * 0.46, w * 0.58);
      lg.addColorStop(0, hexToRgba(leftGlowHex, 0.28));
      lg.addColorStop(0.55, hexToRgba(leftGlowHex, 0.08));
      lg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, w, h);
    }

    if (rightGlowHex) {
      const rg = ctx.createRadialGradient(w * 0.84, h * 0.46, 20, w * 0.84, h * 0.46, w * 0.58);
      rg.addColorStop(0, hexToRgba(rightGlowHex, 0.28));
      rg.addColorStop(0.55, hexToRgba(rightGlowHex, 0.08));
      rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
    }
  }

  function drawGlassPanel(ctx, x, y, w, h, r, opts = {}) {
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = opts.shadowBlur || 24;
    ctx.shadowOffsetY = opts.shadowY || 10;

    roundRectPath(ctx, x, y, w, h, r);
    ctx.fillStyle = opts.fill || 'rgba(22, 22, 27, 0.86)';
    ctx.fill();
    ctx.restore();

    if (opts.tintLeft || opts.tintRight) {
      ctx.save();
      roundRectPath(ctx, x, y, w, h, r);
      ctx.clip();
      const grad = ctx.createLinearGradient(x, y, x + w, y);
      grad.addColorStop(0, opts.tintLeft || 'rgba(0,0,0,0)');
      grad.addColorStop(0.45, 'rgba(22, 22, 27, 0)');
      grad.addColorStop(0.55, 'rgba(22, 22, 27, 0)');
      grad.addColorStop(1, opts.tintRight || 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);
      ctx.restore();
    }

    // Border + top specular line
    ctx.save();
    roundRectPath(ctx, x, y, w, h, r);
    ctx.strokeStyle = opts.border || 'rgba(255, 255, 255, 0.11)';
    ctx.lineWidth = opts.borderWidth || 1.5;
    ctx.stroke();

    ctx.clip();
    const spec = ctx.createLinearGradient(x, y, x, y + 3);
    spec.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
    spec.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = spec;
    ctx.fillRect(x, y, w, 3);
    ctx.restore();
  }

  /**
   * Renders a club crest or competition logo encapsulated under thick beveled liquid glass.
   */
  function drawThickGlassBadge(ctx, x, y, size, c1, c2, img, fallbackText) {
    const r = Math.round(size * 0.25);

    // 1. Outer drop shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = Math.max(12, size * 0.18);
    ctx.shadowOffsetY = Math.max(5, size * 0.08);
    roundRectPath(ctx, x, y, size, size, r);
    ctx.fillStyle = '#0c0e14';
    ctx.fill();
    ctx.restore();

    // 2. Clipped glass slab contents
    ctx.save();
    roundRectPath(ctx, x, y, size, size, r);
    ctx.clip();

    // Vibrant club color base underneath
    const bgGrad = ctx.createLinearGradient(x, y, x + size, y + size);
    bgGrad.addColorStop(0, c1 || '#0a84ff');
    bgGrad.addColorStop(1, c2 || '#1c1c28');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(x, y, size, size);

    // Subtle bottom vignette for depth
    const depthGrad = ctx.createLinearGradient(x, y + size * 0.55, x, y + size);
    depthGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    depthGrad.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
    ctx.fillStyle = depthGrad;
    ctx.fillRect(x, y, size, size);

    // 3. Recessed crest (under the glass dome)
    if (img) {
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.58)';
      ctx.shadowBlur = Math.max(6, size * 0.08);
      ctx.shadowOffsetY = Math.max(3, size * 0.04);
      const pad = size * 0.14;
      drawContainedImage(ctx, img, x + pad, y + pad, size - pad * 2, size - pad * 2);
      ctx.restore();
    } else if (fallbackText) {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.round(size * 0.3)}px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = Math.max(4, size * 0.05);
      ctx.shadowOffsetY = Math.max(2, size * 0.02);
      ctx.fillText(String(fallbackText).slice(0, 4), x + size / 2, y + size / 2 + size * 0.02);
      ctx.restore();
    }

    // 4. Curved glossy dome highlight OVER the crest
    const domeGrad = ctx.createRadialGradient(
      x + size * 0.46, y - size * 0.14, size * 0.05,
      x + size * 0.46, y - size * 0.14, size * 0.85
    );
    domeGrad.addColorStop(0, 'rgba(255, 255, 255, 0.46)');
    domeGrad.addColorStop(0.46, 'rgba(255, 255, 255, 0.16)');
    domeGrad.addColorStop(0.51, 'rgba(255, 255, 255, 0.02)');
    domeGrad.addColorStop(0.58, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = domeGrad;
    ctx.fillRect(x, y, size, size);

    // Diagonal glass sheen
    const diagGrad = ctx.createLinearGradient(x, y, x + size, y + size);
    diagGrad.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
    diagGrad.addColorStop(0.28, 'rgba(255, 255, 255, 0.04)');
    diagGrad.addColorStop(0.52, 'rgba(255, 255, 255, 0)');
    diagGrad.addColorStop(0.82, 'rgba(255, 255, 255, 0)');
    diagGrad.addColorStop(1, 'rgba(255, 255, 255, 0.16)');
    ctx.fillStyle = diagGrad;
    ctx.fillRect(x, y, size, size);

    // Bottom caustic bounce light
    const bottomBounce = ctx.createRadialGradient(
      x + size * 0.52, y + size * 1.04, size * 0.02,
      x + size * 0.52, y + size * 1.04, size * 0.45
    );
    bottomBounce.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
    bottomBounce.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = bottomBounce;
    ctx.fillRect(x, y, size, size);

    // 5. Inner thick-glass bevel wall contour
    const bevelInset = Math.max(2, size * 0.042);
    roundRectPath(
      ctx,
      x + bevelInset,
      y + bevelInset,
      size - bevelInset * 2,
      size - bevelInset * 2,
      Math.max(4, r - bevelInset)
    );
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = Math.max(1, size * 0.012);
    ctx.stroke();

    ctx.restore();

    // 6. Outer glass rim specular stroke
    ctx.save();
    roundRectPath(ctx, x + 0.75, y + 0.75, size - 1.5, size - 1.5, r);
    const rimGrad = ctx.createLinearGradient(x, y, x, y + size);
    rimGrad.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
    rimGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.18)');
    rimGrad.addColorStop(1, 'rgba(255, 255, 255, 0.34)');
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = Math.max(1.2, size * 0.016);
    ctx.stroke();
    ctx.restore();
  }

  function drawPill(ctx, cx, cy, text, opts = {}) {
    ctx.save();
    const fontSize = opts.fontSize || 20;
    const fontWeight = opts.fontWeight || 700;
    ctx.font = `${fontWeight} ${fontSize}px ${FONT_FAMILY}`;
    const textW = ctx.measureText(text).width;
    const padX = opts.padX || 26;
    const h = opts.height || Math.round(fontSize * 2.1);
    const w = Math.max(opts.minWidth || 0, textW + padX * 2);
    const x = cx - w / 2;
    const y = cy - h / 2;

    roundRectPath(ctx, x, y, w, h, h / 2);
    ctx.fillStyle = opts.fill || 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.strokeStyle = opts.border || 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = opts.color || '#f5f5f7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy + 1);
    ctx.restore();
  }

  function drawCompHeader(ctx, w, state, comp, titleLine, subtitleLine, compLogoImg) {
    const badgeSize = 84;
    const leftX = 64;
    const topY = 56;
    const c1 = comp === 'cup' ? '#bf5af2' : comp === 'supercup' ? '#ffd60a' : '#0a84ff';

    drawThickGlassBadge(ctx, leftX, topY, badgeSize, c1, '#14141c', compLogoImg, getCompName(state, comp).slice(0, 2).toUpperCase());

    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    // Competition name kicker
    ctx.fillStyle = 'rgba(235, 235, 245, 0.52)';
    ctx.font = `700 20px ${FONT_FAMILY}`;
    ctx.fillText(getCompName(state, comp).toUpperCase(), leftX + badgeSize + 24, topY + 26);

    // Main title (e.g. Jornada 4 / Tabla de Posiciones)
    ctx.fillStyle = '#f5f5f7';
    ctx.font = `800 38px ${FONT_FAMILY}`;
    ctx.fillText(truncateText(ctx, titleLine, w - leftX - badgeSize - 100), leftX + badgeSize + 24, topY + 70);

    // Season badge on right
    const seasonText = subtitleLine || formatSeasonFull(state.season);
    ctx.font = `700 20px ${FONT_FAMILY}`;
    const pillW = ctx.measureText(seasonText).width + 40;
    drawPill(ctx, w - 64 - pillW / 2, topY + badgeSize / 2, seasonText, {
      fontSize: 19,
      padX: 20,
      height: 44,
      fill: 'rgba(255, 255, 255, 0.07)',
      border: 'rgba(255, 255, 255, 0.14)',
      color: 'rgba(245, 245, 247, 0.88)'
    });

    ctx.restore();

    // Hairline divider
    const divY = topY + badgeSize + 30;
    const divGrad = ctx.createLinearGradient(64, divY, w - 64, divY);
    divGrad.addColorStop(0, 'rgba(255, 255, 255, 0.04)');
    divGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.16)');
    divGrad.addColorStop(1, 'rgba(255, 255, 255, 0.04)');
    ctx.fillStyle = divGrad;
    ctx.fillRect(64, divY, w - 128, 1.5);

    return divY + 34;
  }

  // --------------------------------------------------------------------------
  // 1. Single Match Result Card (Square · 1080 × 1080 px)
  // --------------------------------------------------------------------------

  async function downloadMatchImage(state, match, comp = 'league', roundLabel = '') {
    const home = getClub(state, match.homeId);
    const away = getClub(state, match.awayId);
    if (!home || !away) return;

    const W = 1080;
    const H = 1080;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const [homeImg, awayImg, compImg] = await Promise.all([
      loadImage(home.crest),
      loadImage(away.crest),
      loadImage(getMedia(state, `${comp}Logo`))
    ]);

    const cHome = home.colorPrimary || '#0a84ff';
    const cAway = away.colorPrimary || '#30d158';
    const rivalry = findRivalry(state, home.id, away.id);

    // Base dark backdrop with dual club glows
    drawCanvasBase(ctx, W, H, cHome, cAway);

    // Top competition header centered
    const compAccent = comp === 'cup' ? '#bf5af2' : comp === 'supercup' ? '#ffd60a' : '#0a84ff';
    drawThickGlassBadge(ctx, W / 2 - 44, 62, 88, compAccent, '#14141c', compImg, getCompName(state, comp).slice(0, 2).toUpperCase());

    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5f5f7';
    ctx.font = `800 32px ${FONT_FAMILY}`;
    ctx.fillText(truncateText(ctx, getCompName(state, comp), W - 160), W / 2, 194);

    ctx.fillStyle = 'rgba(235, 235, 245, 0.56)';
    ctx.font = `700 22px ${FONT_FAMILY}`;
    const metaLine = [roundLabel, formatSeasonFull(state.season)].filter(Boolean).join(' · ');
    ctx.fillText(metaLine, W / 2, 232);
    ctx.restore();

    // Optional rivalry pill
    if (rivalry) {
      drawPill(ctx, W / 2, 286, (rivalry.name || 'Clásico').toUpperCase(), {
        fontSize: 18,
        fontWeight: 800,
        height: 40,
        padX: 26,
        fill: 'rgba(255, 159, 10, 0.2)',
        border: 'rgba(255, 159, 10, 0.52)',
        color: '#ffd08a'
      });
    }

    // Main Match Glass Panel
    const cardX = 64;
    const cardY = rivalry ? 334 : 300;
    const cardW = W - 128;
    const cardH = 528;
    drawGlassPanel(ctx, cardX, cardY, cardW, cardH, 36, {
      fill: 'rgba(20, 20, 25, 0.82)',
      tintLeft: hexToRgba(cHome, 0.22),
      tintRight: hexToRgba(cAway, 0.22),
      border: rivalry ? 'rgba(255, 159, 10, 0.42)' : 'rgba(255, 255, 255, 0.14)',
      borderWidth: 1.8
    });

    // Clubs + Score layout
    const badgeSize = 216;
    const leftCenterX = cardX + 216;
    const rightCenterX = cardX + cardW - 216;
    const badgeY = cardY + 92;

    drawThickGlassBadge(
      ctx,
      leftCenterX - badgeSize / 2,
      badgeY,
      badgeSize,
      home.colorPrimary,
      home.colorSecondary,
      homeImg,
      home.abbr || home.name.slice(0, 3).toUpperCase()
    );

    drawThickGlassBadge(
      ctx,
      rightCenterX - badgeSize / 2,
      badgeY,
      badgeSize,
      away.colorPrimary,
      away.colorSecondary,
      awayImg,
      away.abbr || away.name.slice(0, 3).toUpperCase()
    );

    // Center Scoreboard
    const scoreY = badgeY + badgeSize / 2 + 12;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (match.played) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 118px ${FONT_FAMILY}`;
      ctx.fillText(`${match.homeGoals}`, W / 2 - 74, scoreY);
      ctx.fillText(`${match.awayGoals}`, W / 2 + 74, scoreY);

      ctx.fillStyle = 'rgba(235, 235, 245, 0.35)';
      ctx.font = `800 72px ${FONT_FAMILY}`;
      ctx.fillText('-', W / 2, scoreY - 8);
    } else {
      ctx.fillStyle = 'rgba(235, 235, 245, 0.45)';
      ctx.font = `900 68px ${FONT_FAMILY}`;
      ctx.fillText('VS', W / 2, scoreY);
    }
    ctx.restore();

    // Status pill under score
    const statusText = !match.played
      ? 'POR DISPUTAR'
      : match.penalties
        ? `PENALES ${match.penalties.home} - ${match.penalties.away}`
        : 'FINAL';

    drawPill(ctx, W / 2, badgeY + badgeSize + 32, statusText, {
      fontSize: 18,
      fontWeight: 800,
      height: 40,
      padX: 24,
      fill: match.penalties ? 'rgba(255, 214, 10, 0.16)' : 'rgba(255, 255, 255, 0.1)',
      border: match.penalties ? 'rgba(255, 214, 10, 0.44)' : 'rgba(255, 255, 255, 0.18)',
      color: match.penalties ? '#ffe24a' : '#f5f5f7'
    });

    // Club Abbr & Full Names
    const abbrY = badgeY + badgeSize + 54;
    const nameY = abbrY + 38;
    ctx.save();
    ctx.textAlign = 'center';

    ctx.fillStyle = '#ffffff';
    ctx.font = `800 34px ${FONT_FAMILY}`;
    ctx.fillText(home.abbr || home.name.slice(0, 3).toUpperCase(), leftCenterX, abbrY);
    ctx.fillText(away.abbr || away.name.slice(0, 3).toUpperCase(), rightCenterX, abbrY);

    ctx.fillStyle = 'rgba(235, 235, 245, 0.72)';
    ctx.font = `600 22px ${FONT_FAMILY}`;
    ctx.fillText(truncateText(ctx, home.name, 330), leftCenterX, nameY);
    ctx.fillText(truncateText(ctx, away.name, 330), rightCenterX, nameY);
    ctx.restore();

    // Stadium & City footer pill
    const stadium = match.stadium || home.stadium || 'Estadio Municipal';
    const city = match.city || home.city || '';
    const venueStr = city ? `${stadium} · ${city}` : stadium;
    drawPill(ctx, W / 2, cardY + cardH + 74, venueStr, {
      fontSize: 21,
      fontWeight: 650,
      height: 50,
      padX: 30,
      fill: 'rgba(24, 24, 30, 0.85)',
      border: 'rgba(255, 255, 255, 0.12)',
      color: 'rgba(235, 235, 245, 0.78)'
    });

    // Bottom subtle season stamp
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(235, 235, 245, 0.34)';
    ctx.font = `700 18px ${FONT_FAMILY}`;
    ctx.fillText(`${getCompName(state, comp).toUpperCase()}  ·  ${formatSeasonFull(state.season).toUpperCase()}`, W / 2, H - 46);
    ctx.restore();

    const filename = `pitchsim-T${state.season}-${getSeasonYear(state.season)}-${slugify(roundLabel || comp)}-${slugify(home.abbr || home.name)}-vs-${slugify(away.abbr || away.name)}.png`;
    await triggerDownload(canvas, filename);
  }

  // --------------------------------------------------------------------------
  // 2. Full Matchday Results Graphic (1080 px width · Auto Height)
  // --------------------------------------------------------------------------

  async function downloadMatchdayImage(state, matchdayNum) {
    const fixtures = (state.league && state.league.fixtures) || [];
    const matches = fixtures[matchdayNum - 1] || [];
    if (!matches.length) return;

    const W = 1080;
    const headerHeight = 204;
    const rowHeight = 138;
    const rowGap = 18;
    const footerHeight = 74;
    const H = headerHeight + matches.length * rowHeight + Math.max(0, matches.length - 1) * rowGap + footerHeight;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Preload league logo and all unique club crests
    const logoImg = await loadImage(getMedia(state, 'leagueLogo'));
    const crestMap = {};
    const uniqueIds = new Set();
    matches.forEach(m => {
      uniqueIds.add(m.homeId);
      uniqueIds.add(m.awayId);
    });
    await Promise.all(Array.from(uniqueIds).map(async (id) => {
      const c = getClub(state, id);
      crestMap[id] = c && c.crest ? await loadImage(c.crest) : null;
    }));

    drawCanvasBase(ctx, W, H, '#0a84ff', '#1c1c28');
    let y = drawCompHeader(
      ctx,
      W,
      state,
      'league',
      `Resultados · Jornada ${matchdayNum}`,
      formatSeasonFull(state.season),
      logoImg
    );

    const cardX = 64;
    const cardW = W - 128;

    matches.forEach((match) => {
      const home = getClub(state, match.homeId);
      const away = getClub(state, match.awayId);
      if (!home || !away) return;

      const rivalry = findRivalry(state, home.id, away.id);
      const cHome = home.colorPrimary || '#0a84ff';
      const cAway = away.colorPrimary || '#30d158';

      drawGlassPanel(ctx, cardX, y, cardW, rowHeight, 24, {
        fill: 'rgba(22, 22, 27, 0.86)',
        tintLeft: hexToRgba(cHome, 0.18),
        tintRight: hexToRgba(cAway, 0.18),
        border: rivalry ? 'rgba(255, 159, 10, 0.45)' : 'rgba(255, 255, 255, 0.1)',
        borderWidth: rivalry ? 1.8 : 1.3,
        shadowBlur: 18,
        shadowY: 8
      });

      const midY = y + rowHeight / 2 - 8;
      const badgeSize = 72;

      // Home badge
      drawThickGlassBadge(
        ctx,
        cardX + 26,
        midY - badgeSize / 2,
        badgeSize,
        home.colorPrimary,
        home.colorSecondary,
        crestMap[home.id],
        home.abbr || home.name.slice(0, 3).toUpperCase()
      );

      // Away badge
      drawThickGlassBadge(
        ctx,
        cardX + cardW - 26 - badgeSize,
        midY - badgeSize / 2,
        badgeSize,
        away.colorPrimary,
        away.colorSecondary,
        crestMap[away.id],
        away.abbr || away.name.slice(0, 3).toUpperCase()
      );

      // Home & Away names
      ctx.save();
      ctx.textBaseline = 'middle';

      ctx.textAlign = 'left';
      ctx.fillStyle = '#f5f5f7';
      ctx.font = `750 25px ${FONT_FAMILY}`;
      ctx.fillText(truncateText(ctx, home.name, 265), cardX + 26 + badgeSize + 20, midY - 10);
      ctx.fillStyle = 'rgba(235, 235, 245, 0.46)';
      ctx.font = `700 17px ${FONT_FAMILY}`;
      ctx.fillText(home.abbr || '', cardX + 26 + badgeSize + 20, midY + 18);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#f5f5f7';
      ctx.font = `750 25px ${FONT_FAMILY}`;
      ctx.fillText(truncateText(ctx, away.name, 265), cardX + cardW - 26 - badgeSize - 20, midY - 10);
      ctx.fillStyle = 'rgba(235, 235, 245, 0.46)';
      ctx.font = `700 17px ${FONT_FAMILY}`;
      ctx.fillText(away.abbr || '', cardX + cardW - 26 - badgeSize - 20, midY + 18);
      ctx.restore();

      // Center score capsule
      const pillW = 152;
      const pillH = 60;
      const pillX = W / 2 - pillW / 2;
      const pillY = midY - pillH / 2;

      roundRectPath(ctx, pillX, pillY, pillW, pillH, 18);
      ctx.fillStyle = match.played ? 'rgba(255, 255, 255, 0.09)' : 'rgba(255, 255, 255, 0.04)';
      ctx.fill();
      ctx.strokeStyle = match.played ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (match.played) {
        ctx.fillStyle = '#ffffff';
        ctx.font = `850 36px ${FONT_FAMILY}`;
        ctx.fillText(`${match.homeGoals} - ${match.awayGoals}`, W / 2, midY + 2);
      } else {
        ctx.fillStyle = 'rgba(235, 235, 245, 0.42)';
        ctx.font = `800 24px ${FONT_FAMILY}`;
        ctx.fillText('VS', W / 2, midY + 1);
      }
      ctx.restore();

      // Bottom venue / rivalry strip inside card
      const stadium = match.stadium || home.stadium || 'Estadio Municipal';
      const city = match.city || home.city || '';
      const venueLine = city ? `${stadium} · ${city}` : stadium;

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      if (rivalry) {
        ctx.fillStyle = '#ffd08a';
        ctx.font = `750 15px ${FONT_FAMILY}`;
        ctx.fillText(`${(rivalry.name || 'Clásico').toUpperCase()}  ·  ${venueLine}`, W / 2, y + rowHeight - 14);
      } else {
        ctx.fillStyle = 'rgba(235, 235, 245, 0.4)';
        ctx.font = `600 15px ${FONT_FAMILY}`;
        ctx.fillText(truncateText(ctx, venueLine, cardW - 80), W / 2, y + rowHeight - 14);
      }
      ctx.restore();

      y += rowHeight + rowGap;
    });

    // Footer
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(235, 235, 245, 0.36)';
    ctx.font = `700 17px ${FONT_FAMILY}`;
    ctx.fillText(`${getCompName(state, 'league').toUpperCase()}  ·  JORNADA ${matchdayNum}  ·  ${formatSeasonFull(state.season).toUpperCase()}`, W / 2, H - 28);
    ctx.restore();

    const filename = `pitchsim-T${state.season}-${getSeasonYear(state.season)}-Jornada-${matchdayNum}.png`;
    await triggerDownload(canvas, filename);
  }

  // --------------------------------------------------------------------------
  // 3. League Standings Graphic for Any Matchday (1080 px width · Auto Height)
  // --------------------------------------------------------------------------

  async function downloadStandingsImage(state, matchdayNum, rows) {
    if (!rows || !rows.length) return;

    const W = 1080;
    const headerHeight = 204;
    const tableHeadH = 58;
    const rowH = 74;
    const tablePadBottom = 10;
    const legendHeight = 86;
    const tableH = tableHeadH + rows.length * rowH + tablePadBottom;
    const H = headerHeight + tableH + legendHeight;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Preload league logo and all club crests
    const logoImg = await loadImage(getMedia(state, 'leagueLogo'));
    const crestMap = {};
    await Promise.all(rows.map(async (r) => {
      const c = getClub(state, r.clubId);
      crestMap[r.clubId] = c && c.crest ? await loadImage(c.crest) : null;
    }));

    drawCanvasBase(ctx, W, H, '#0a84ff', '#ffd60a');
    const tableY = drawCompHeader(
      ctx,
      W,
      state,
      'league',
      `Tabla · Jornada ${matchdayNum}`,
      formatSeasonFull(state.season),
      logoImg
    );

    const tableX = 52;
    const tableW = W - 104;
    drawGlassPanel(ctx, tableX, tableY, tableW, tableH, 26, {
      fill: 'rgba(20, 20, 25, 0.88)',
      border: 'rgba(255, 255, 255, 0.12)',
      borderWidth: 1.5
    });

    // Column X coordinates (inside tableX .. tableX + tableW)
    const cols = {
      pos: tableX + 36,
      club: tableX + 76,
      pj: tableX + 510,
      g: tableX + 572,
      e: tableX + 632,
      p: tableX + 692,
      dg: tableX + 760,
      pts: tableX + 832,
      form: tableX + 914
    };

    // Table column headers
    ctx.save();
    ctx.fillStyle = 'rgba(235, 235, 245, 0.45)';
    ctx.font = `750 17px ${FONT_FAMILY}`;
    ctx.textBaseline = 'middle';
    const thY = tableY + tableHeadH / 2 + 2;

    ctx.textAlign = 'center';
    ctx.fillText('#', cols.pos, thY);
    ctx.textAlign = 'left';
    ctx.fillText('CLUB', cols.club, thY);
    ctx.textAlign = 'center';
    ctx.fillText('PJ', cols.pj, thY);
    ctx.fillText('G', cols.g, thY);
    ctx.fillText('E', cols.e, thY);
    ctx.fillText('P', cols.p, thY);
    ctx.fillText('DG', cols.dg, thY);
    ctx.fillText('PTS', cols.pts, thY);
    ctx.fillText('FORMA', cols.form, thY);
    ctx.restore();

    // Header bottom divider
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(tableX + 14, tableY + tableHeadH, tableW - 28, 1);

    const totalClubs = rows.length;
    const relegationCount = totalClubs >= 8 ? 2 : totalClubs >= 4 ? 1 : 0;

    rows.forEach((r, idx) => {
      const club = getClub(state, r.clubId);
      if (!club) return;

      const pos = idx + 1;
      const ry = tableY + tableHeadH + idx * rowH;
      const midY = ry + rowH / 2;
      const isTop = pos === 1;
      const isBottom = pos > totalClubs - relegationCount;

      // Subtle alternating or zone row tint
      if (isTop) {
        ctx.fillStyle = 'rgba(255, 214, 10, 0.06)';
        ctx.fillRect(tableX + 2, ry, tableW - 4, rowH);
      } else if (isBottom) {
        ctx.fillStyle = 'rgba(255, 69, 58, 0.055)';
        ctx.fillRect(tableX + 2, ry, tableW - 4, rowH);
      } else if (idx % 2 === 1) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
        ctx.fillRect(tableX + 2, ry, tableW - 4, rowH);
      }

      // Zone accent bar on left edge
      if (isTop || isBottom) {
        roundRectPath(ctx, tableX + 8, ry + 14, 5, rowH - 28, 3);
        ctx.fillStyle = isTop ? '#ffd60a' : '#ff453a';
        ctx.fill();
      }

      // Position number
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isTop ? '#ffd60a' : isBottom ? '#ff6961' : 'rgba(235, 235, 245, 0.72)';
      ctx.font = `800 22px ${FONT_FAMILY}`;
      ctx.fillText(String(pos), cols.pos, midY);

      // Club glass badge + name
      const badgeSize = 44;
      drawThickGlassBadge(
        ctx,
        cols.club,
        midY - badgeSize / 2,
        badgeSize,
        club.colorPrimary,
        club.colorSecondary,
        crestMap[club.id],
        club.abbr || club.name.slice(0, 3).toUpperCase()
      );

      ctx.textAlign = 'left';
      ctx.fillStyle = '#f5f5f7';
      ctx.font = `700 23px ${FONT_FAMILY}`;
      ctx.fillText(truncateText(ctx, club.name, 355), cols.club + badgeSize + 16, midY);

      // Stats columns
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(235, 235, 245, 0.78)';
      ctx.font = `600 21px ${FONT_FAMILY}`;
      ctx.fillText(String(r.pj), cols.pj, midY);
      ctx.fillText(String(r.g), cols.g, midY);
      ctx.fillText(String(r.e), cols.e, midY);
      ctx.fillText(String(r.p), cols.p, midY);

      const dgText = r.dg > 0 ? `+${r.dg}` : String(r.dg);
      ctx.fillStyle = r.dg > 0 ? '#69e88a' : r.dg < 0 ? '#ff7c75' : 'rgba(235, 235, 245, 0.65)';
      ctx.fillText(dgText, cols.dg, midY);

      // Points bold
      ctx.fillStyle = '#ffffff';
      ctx.font = `850 24px ${FONT_FAMILY}`;
      ctx.fillText(String(r.pts), cols.pts, midY);

      // Form dots (5 slots)
      const dotR = 6;
      const dotGap = 17;
      const startDotX = cols.form - (4 * dotGap) / 2;
      const formArr = r.form || [];
      for (let f = 0; f < 5; f++) {
        const res = formArr[f];
        ctx.beginPath();
        ctx.arc(startDotX + f * dotGap, midY, dotR, 0, Math.PI * 2);
        if (res === 'W') ctx.fillStyle = '#30d158';
        else if (res === 'D') ctx.fillStyle = 'rgba(162, 162, 174, 0.65)';
        else if (res === 'L') ctx.fillStyle = '#ff453a';
        else ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.fill();
      }
      ctx.restore();

      // Row divider
      if (idx < rows.length - 1) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.fillRect(tableX + 20, ry + rowH, tableW - 40, 1);
      }
    });

    // Bottom legend + season stamp
    const legY = tableY + tableH + 44;
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.font = `650 17px ${FONT_FAMILY}`;

    // Leader dot
    ctx.beginPath();
    ctx.arc(tableX + 16, legY, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd60a';
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(235, 235, 245, 0.62)';
    ctx.fillText('Líder / Campeón', tableX + 30, legY);

    if (relegationCount > 0) {
      ctx.beginPath();
      ctx.arc(tableX + 216, legY, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#ff453a';
      ctx.fill();
      ctx.fillText('Zona de descenso', tableX + 230, legY);
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(235, 235, 245, 0.36)';
    ctx.font = `700 17px ${FONT_FAMILY}`;
    ctx.fillText(`${getCompName(state, 'league').toUpperCase()}  ·  ${formatSeasonFull(state.season).toUpperCase()}`, tableX + tableW - 8, legY);
    ctx.restore();

    const filename = `pitchsim-T${state.season}-${getSeasonYear(state.season)}-Tabla-J${matchdayNum}.png`;
    await triggerDownload(canvas, filename);
  }

  // Export public API
  window.PitchGraphics = {
    downloadMatchImage,
    downloadMatchdayImage,
    downloadStandingsImage
  };
})();
