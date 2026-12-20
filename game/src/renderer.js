import { AIRFRAMES, BIOMES, DIFFICULTIES, GAME_SUBTITLE, GAME_TITLE, REFITS } from './config.js';
import { drawArsonDrone, drawEmberRig, drawFirebomber } from './aircraft.js';
import { drawThermalCorridorsAndBuoys } from './entities.js';
import { renderCockpitCanopyAndInstruments, renderInstrumentOverlay } from './hud.js';
import { renderCanyonTerrain } from './terrain.js';
import { renderProjectilesAndReticle } from './weapons.js';

export function renderFrame(ctx, state, width, height) {
  state.uiButtons = [];

  ctx.save();
  if (state.camera.shake > 0.01 && state.screen === 'play' && !state.paused) {
    const mag = state.camera.shake * 7;
    ctx.translate((Math.sin(state.world.time * 47) * mag), (Math.cos(state.world.time * 53) * mag));
  }

  renderCanyonTerrain(ctx, state.world, state.camera, width, height);

  if (state.screen === 'title') {
    drawTitleHeroScene(ctx, state, width, height);
    ctx.restore();
    return;
  }

  drawThermalCorridorsAndBuoys(ctx, state.world, state.camera, width, height, state.world.time);

  // Depth-sort drones and boss
  const actors = [];
  for (const d of state.world.drones) {
    if (d.alive) actors.push({ kind: 'drone', z: d.z, ref: d });
  }
  if (state.world.boss && state.world.boss.alive) {
    actors.push({ kind: 'boss', z: state.world.boss.z, ref: state.world.boss });
  }
  actors.sort((a, b) => b.z - a.z);
  for (const a of actors) {
    if (a.kind === 'drone') drawArsonDrone(ctx, a.ref, state.camera, width, height, state.world.time);
    else drawEmberRig(ctx, a.ref, state.camera, width, height, state.world.time);
  }

  renderProjectilesAndReticle(ctx, state.weapons, state.camera, width, height);
  state.particles.render(ctx, state.camera, width, height);

  if (state.camera.mode === 'chase') {
    const planeX = width * 0.5 + state.aircraft.roll * 46;
    const planeY = height * 0.69 - state.aircraft.pitch * 36;
    const planeScale = Math.max(0.72, Math.min(1.18, width / 960));
    drawFirebomber(ctx, state.aircraft, planeX, planeY, planeScale, state.world.time);
  } else {
    renderCockpitCanopyAndInstruments(ctx, state, width, height);
  }

  renderInstrumentOverlay(ctx, state, width, height);

  if (state.paused && state.screen === 'play') {
    drawPauseOverlay(ctx, state, width, height);
  } else if (state.screen === 'victory' || state.screen === 'defeat') {
    drawEndScreenOverlay(ctx, state, width, height);
  }

  ctx.restore();
}

function drawTitleHeroScene(ctx, state, width, height) {
  // Subtle warm sunset backlight behind the hero aircraft for thumbnail contrast
  const heroScale = Math.max(0.9, Math.min(1.42, width / 760));
  const bankX = width * 0.52;
  const bankY = height * 0.57 + Math.sin(state.world.time * 1.4) * 5;
  const rim = ctx.createRadialGradient(bankX, bankY - 8, 12, bankX, bankY - 8, 185 * heroScale);
  rim.addColorStop(0, 'rgba(255, 210, 128, 0.24)');
  rim.addColorStop(1, 'rgba(255, 160, 72, 0)');
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(bankX, bankY - 8, 185 * heroScale, 0, Math.PI * 2);
  ctx.fill();

  drawFirebomber(ctx, state.aircraft, bankX, bankY, heroScale, state.world.time);
  state.particles.render(ctx, state.camera, width, height);

  // Subtle top vignette behind title text only (keeps 80%+ of canvas pure art)
  const topShade = ctx.createLinearGradient(0, 0, 0, height * 0.28);
  topShade.addColorStop(0, 'rgba(18, 12, 16, 0.56)');
  topShade.addColorStop(1, 'rgba(18, 12, 16, 0)');
  ctx.fillStyle = topShade;
  ctx.fillRect(0, 0, width, height * 0.28);

  // Bold top-center title + subtitle
  ctx.save();
  ctx.textAlign = 'center';
  const titleSize = Math.round(Math.max(36, Math.min(62, width * 0.062)));
  ctx.font = `900 ${titleSize}px "Trebuchet MS", "Arial Black", sans-serif`;
  ctx.shadowColor = 'rgba(16, 8, 6, 0.85)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#fff3db';
  ctx.fillText(GAME_TITLE, width * 0.5, height * 0.145);

  const subSize = Math.round(Math.max(13, Math.min(19, width * 0.02)));
  ctx.font = `700 ${subSize}px "Trebuchet MS", sans-serif`;
  ctx.fillStyle = '#ffb85c';
  ctx.fillText(`—  ${GAME_SUBTITLE}  —`, width * 0.5, height * 0.145 + subSize + 10);
  ctx.restore();

  // Compact bottom control bar (ONE selector pill row + glowing LAUNCH SORTIE CTA)
  const bottomY = height - 48;
  const pillH = 30;
  const airframe = AIRFRAMES[state.selectedAirframe];
  const biome = BIOMES[state.selectedBiome];
  const diff = DIFFICULTIES[state.selectedDifficulty];

  const items = [
    { id: 'cycle-airframe', label: `AIRFRAME: ${airframe.short}` },
    { id: 'cycle-biome', label: `BIOME: ${biome.short}` },
    { id: 'cycle-diff', label: `MODE: ${diff.name.toUpperCase()}` },
    { id: 'toggle-hangar', label: `[H] HANGAR REFITS (${state.refits.size})` },
  ];

  const gap = 8;
  const pillW = Math.min(168, (width - 64 - gap * (items.length - 1)) / items.length);
  const rowW = pillW * items.length + gap * (items.length - 1);
  let rx = width * 0.5 - rowW * 0.5;
  const rowY = bottomY - 42;

  for (const item of items) {
    drawPillButton(ctx, rx, rowY, pillW, pillH, item.label, 'rgba(22, 16, 18, 0.68)', 'rgba(255, 214, 152, 0.45)', '#f7e7cc', 10.5);
    state.uiButtons.push({ id: item.id, x: rx, y: rowY, w: pillW, h: pillH });
    rx += pillW + gap;
  }

  // Primary CTA pill
  const ctaW = Math.min(248, width * 0.34);
  const ctaH = 36;
  const ctaX = width * 0.5 - ctaW * 0.5;
  const ctaY = bottomY - 2;
  drawPillButton(ctx, ctaX, ctaY, ctaW, ctaH, 'LAUNCH SORTIE  [ENTER]', 'rgba(214, 62, 34, 0.92)', '#ffd98a', '#fff9ec', 13);
  state.uiButtons.push({ id: 'start-game', x: ctaX, y: ctaY, w: ctaW, h: ctaH });

  // Optional collapsed Hangar Refits drawer (only shown when user toggles [H])
  if (state.hangarOpen) {
    drawHangarDrawer(ctx, state, width, height);
  }
}

function drawHangarDrawer(ctx, state, width, height) {
  const w = Math.min(540, width * 0.78);
  const h = Math.min(280, height * 0.58);
  const x = width * 0.5 - w * 0.5;
  const y = height * 0.25;

  ctx.save();
  ctx.fillStyle = 'rgba(20, 15, 18, 0.9)';
  ctx.strokeStyle = 'rgba(255, 198, 120, 0.55)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffe5b4';
  ctx.font = '700 14px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HANGAR REFITS — CLICK TO EQUIP / REMOVE', width * 0.5, y + 26);

  const cols = 3;
  const pad = 12;
  const cw = (w - pad * (cols + 1)) / cols;
  const ch = 64;
  for (let i = 0; i < REFITS.length; i++) {
    const r = REFITS[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const bx = x + pad + col * (cw + pad);
    const by = y + 42 + row * (ch + 10);
    const equipped = state.refits.has(r.id);

    ctx.fillStyle = equipped ? 'rgba(212, 82, 38, 0.42)' : 'rgba(38, 30, 34, 0.78)';
    ctx.strokeStyle = equipped ? '#ffd27a' : 'rgba(255, 224, 180, 0.25)';
    roundRect(ctx, bx, by, cw, ch, 6);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff2d8';
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    ctx.fillText(r.name, bx + 8, by + 22);
    ctx.fillStyle = 'rgba(240, 220, 196, 0.78)';
    ctx.font = '400 10px "Trebuchet MS", sans-serif';
    ctx.fillText(r.desc, bx + 8, by + 40);

    state.uiButtons.push({ id: `refit:${r.id}`, x: bx, y: by, w: cw, h: ch });
  }
  ctx.restore();
}

function drawPauseOverlay(ctx, state, width, height) {
  ctx.save();
  ctx.fillStyle = 'rgba(14, 10, 12, 0.58)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff2d8';
  ctx.font = '800 32px "Trebuchet MS", sans-serif';
  ctx.fillText('SORTIE PAUSED', width * 0.5, height * 0.44);
  ctx.font = '600 14px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd592';
  ctx.fillText('[P] RESUME   •   [R] RESTART   •   [T] TITLE   •   [M] MUTE', width * 0.5, height * 0.52);
  ctx.restore();
}

function drawEndScreenOverlay(ctx, state, width, height) {
  const isWin = state.screen === 'victory';
  ctx.save();
  ctx.fillStyle = 'rgba(14, 10, 14, 0.68)';
  ctx.fillRect(0, 0, width, height);

  const w = Math.min(440, width * 0.72);
  const h = 240;
  const x = width * 0.5 - w * 0.5;
  const y = height * 0.5 - h * 0.5;

  ctx.fillStyle = 'rgba(26, 18, 20, 0.9)';
  ctx.strokeStyle = isWin ? '#ffd27a' : '#ff6a42';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = isWin ? '#ffe7a6' : '#ff8a65';
  ctx.font = '800 28px "Trebuchet MS", sans-serif';
  ctx.fillText(isWin ? 'SORTIE COMPLETE' : 'AIRFRAME LOST', width * 0.5, y + 48);

  ctx.fillStyle = '#f8ead4';
  ctx.font = '600 14px "Trebuchet MS", sans-serif';
  ctx.fillText(state.endReason || (isWin ? 'Ridge fires contained & dock reached' : 'Hull integrity depleted'), width * 0.5, y + 78);
  ctx.fillText(`SCORE: ${state.score}   •   FIRES: ${state.firesOut}   •   DRONES: ${state.enemiesDown}`, width * 0.5, y + 114);
  if (state.landingGrade) {
    ctx.fillStyle = '#8ef5c8';
    ctx.fillText(`TOUCHDOWN: ${state.landingGrade}`, width * 0.5, y + 142);
  }

  const bw = 150;
  const bh = 34;
  const b1x = width * 0.5 - bw - 10;
  const b2x = width * 0.5 + 10;
  const by = y + h - 54;
  drawPillButton(ctx, b1x, by, bw, bh, isWin ? 'NEXT SORTIE [ENTER]' : 'RETRY [R]', 'rgba(214, 62, 34, 0.9)', '#ffd98a', '#fff9ec', 12);
  drawPillButton(ctx, b2x, by, bw, bh, 'TITLE [T]', 'rgba(42, 32, 36, 0.85)', 'rgba(255, 224, 180, 0.45)', '#f7e7cc', 12);
  state.uiButtons.push({ id: isWin ? 'next-sortie' : 'restart-game', x: b1x, y: by, w: bw, h: bh });
  state.uiButtons.push({ id: 'go-title', x: b2x, y: by, w: bw, h: bh });

  ctx.restore();
}

function drawPillButton(ctx, x, y, w, h, label, bg, border, fg, fontSize) {
  ctx.save();
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.4;
  roundRect(ctx, x, y, w, h, h * 0.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.font = `700 ${fontSize}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w * 0.5, y + h * 0.5 + 0.5);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
