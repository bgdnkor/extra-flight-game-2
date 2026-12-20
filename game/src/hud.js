export function drawCompassTick(ctx, x, y, label, major) {
  ctx.strokeStyle = major ? 'rgba(255, 240, 206, 0.85)' : 'rgba(255, 240, 206, 0.45)';
  ctx.lineWidth = major ? 1.5 : 1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + (major ? 7 : 4));
  ctx.stroke();
  if (label) {
    ctx.fillStyle = 'rgba(255, 242, 214, 0.9)';
    ctx.font = '600 10px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y + 18);
  }
}

export function drawMinimalAirspeedScale(ctx, speed, x, centerY) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 240, 206, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x, centerY - 62);
  ctx.lineTo(x, centerY + 62);
  ctx.stroke();

  const base = Math.floor(speed / 20) * 20;
  ctx.font = '600 10px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'right';
  for (let v = base - 40; v <= base + 40; v += 20) {
    const dy = (speed - v) * 1.15;
    if (Math.abs(dy) > 58) continue;
    const ty = centerY + dy;
    ctx.beginPath();
    ctx.moveTo(x - 6, ty);
    ctx.lineTo(x, ty);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 240, 206, 0.72)';
    ctx.fillText(String(Math.max(0, v)), x - 9, ty + 3);
  }

  // Crisp current speed caret
  ctx.fillStyle = '#fff3d6';
  ctx.font = '700 12px "Trebuchet MS", sans-serif';
  ctx.fillText(`${Math.round(speed)} KT`, x - 8, centerY - 68);
  ctx.restore();
}

export function drawMinimalAltitudeScale(ctx, altitude, x, centerY) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 240, 206, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x, centerY - 62);
  ctx.lineTo(x, centerY + 62);
  ctx.stroke();

  const altFt = Math.round(altitude * 10);
  const base = Math.floor(altFt / 200) * 200;
  ctx.font = '600 10px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  for (let v = base - 400; v <= base + 400; v += 200) {
    const dy = (altFt - v) * 0.12;
    if (Math.abs(dy) > 58) continue;
    const ty = centerY + dy;
    ctx.beginPath();
    ctx.moveTo(x, ty);
    ctx.lineTo(x + 6, ty);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 240, 206, 0.72)';
    ctx.fillText(String(Math.max(0, v)), x + 9, ty + 3);
  }

  ctx.fillStyle = '#fff3d6';
  ctx.font = '700 12px "Trebuchet MS", sans-serif';
  ctx.fillText(`${altFt} FT`, x + 8, centerY - 68);
  ctx.restore();
}

export function renderInstrumentOverlay(ctx, state, width, height) {
  const { aircraft, world, camera } = state;
  const headingDeg = Math.round(((aircraft.heading * 180) / Math.PI + 360) % 360);

  ctx.save();
  ctx.shadowColor = 'rgba(12, 8, 8, 0.85)';
  ctx.shadowBlur = 4;

  // Slim top compass ribbon (borderless, no dark box)
  const compY = 18;
  const compW = Math.min(260, width * 0.28);
  ctx.strokeStyle = 'rgba(255, 240, 206, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(width * 0.5 - compW * 0.5, compY);
  ctx.lineTo(width * 0.5 + compW * 0.5, compY);
  ctx.stroke();

  const cardinals = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
  const startDeg = Math.floor((headingDeg - 45) / 15) * 15;
  for (let d = startDeg; d <= headingDeg + 45; d += 15) {
    const diff = d - headingDeg;
    const tx = width * 0.5 + (diff / 45) * (compW * 0.5);
    if (tx < width * 0.5 - compW * 0.5 || tx > width * 0.5 + compW * 0.5) continue;
    const norm = ((d % 360) + 360) % 360;
    const major = norm % 30 === 0;
    const lbl = cardinals[norm] || (major ? String(norm).padStart(3, '0') : '');
    drawCompassTick(ctx, tx, compY, lbl, major);
  }

  // Boss HP bar (slim hairline bar with clean vertical clearance below compass)
  if (world.boss && world.boss.alive) {
    const bw = Math.min(300, width * 0.32);
    const bx = width * 0.5 - bw * 0.5;
    const by = 60;
    const ratio = Math.max(0, world.boss.hp / world.boss.maxHp);
    ctx.fillStyle = 'rgba(255, 224, 178, 0.94)';
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`EMBER RIG  ${Math.round(ratio * 100)}%`, width * 0.5, by - 5);
    ctx.fillStyle = 'rgba(24, 14, 14, 0.58)';
    ctx.fillRect(bx, by, bw, 6);
    const hpGrad = ctx.createLinearGradient(bx, by, bx + bw, by);
    hpGrad.addColorStop(0, '#ff4d24');
    hpGrad.addColorStop(1, '#ffb13d');
    ctx.fillStyle = hpGrad;
    ctx.fillRect(bx, by, bw * ratio, 6);
  }

  // Hairline side airspeed & altitude scales in chase view
  if (camera.mode === 'chase') {
    const midY = height * 0.48;
    drawMinimalAirspeedScale(ctx, aircraft.speed, Math.max(54, width * 0.08), midY);
    drawMinimalAltitudeScale(ctx, aircraft.y, Math.min(width - 54, width * 0.92), midY);
  }

  // Top-left subtle borderless telemetry (HULL / TANK / ROCKETS)
  const leftX = 20;
  ctx.textAlign = 'left';
  ctx.font = '700 11px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText(`HULL ${Math.round(aircraft.hull)}%`, leftX, 24);
  drawHairlineBar(ctx, leftX, 29, 86, aircraft.hull / aircraft.hullMax, '#f05a36');

  ctx.fillStyle = '#bceeff';
  ctx.fillText(`TANK ${Math.round(aircraft.ammo)}%   RKT ${aircraft.missiles}`, leftX, 49);
  drawHairlineBar(ctx, leftX, 54, 86, aircraft.ammo / aircraft.ammoMax, '#5fd6f0');

  // Top-right subtle borderless telemetry (SCORE / HDG / STATUS)
  const rightX = width - 20;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '700 13px "Trebuchet MS", sans-serif';
  ctx.fillText(`SCORE ${String(state.score).padStart(5, '0')}`, rightX, 25);
  ctx.font = '600 11px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255, 236, 206, 0.85)';
  ctx.fillText(`SPD ${Math.round(aircraft.speed)}  ALT ${Math.round(aircraft.y * 10)}  HDG ${String(headingDeg).padStart(3, '0')}°`, rightX, 43);

  // Contextual alerts (Scooping / Stall / Lock Warning)
  ctx.textAlign = 'center';
  if (aircraft.scooping) {
    ctx.fillStyle = '#8ef0ff';
    ctx.font = '700 13px "Trebuchet MS", sans-serif';
    ctx.fillText('SCOOPING LAKE WATER', width * 0.5, height - 30);
  } else if (aircraft.stallWarning) {
    ctx.fillStyle = '#ff6d42';
    ctx.font = '700 13px "Trebuchet MS", sans-serif';
    ctx.fillText('STALL WARNING — LOWER NOSE', width * 0.5, height - 30);
  } else if (world.boss && world.boss.alive && world.boss.lockTelegraph > 0.35) {
    ctx.fillStyle = '#ff7b3a';
    ctx.font = '700 13px "Trebuchet MS", sans-serif';
    ctx.fillText('EMBER LOCK INCOMING — EVADE', width * 0.5, height - 30);
  }

  ctx.restore();
}

export function renderCockpitCanopyAndInstruments(ctx, state, width, height) {
  const { aircraft, world } = state;
  const cx = width * 0.5;
  const cy = height * 0.45;

  ctx.save();

  // Riveted vintage-modern canopy struts (upper frame + side pillars)
  ctx.strokeStyle = '#241f21';
  ctx.lineWidth = Math.max(9, width * 0.011);
  ctx.beginPath();
  ctx.moveTo(0, height * 0.18);
  ctx.lineTo(width * 0.19, height * 0.068);
  ctx.lineTo(width * 0.81, height * 0.068);
  ctx.lineTo(width, height * 0.18);
  ctx.stroke();

  ctx.lineWidth = Math.max(8, width * 0.01);
  ctx.beginPath();
  ctx.moveTo(width * 0.19, height * 0.068);
  ctx.lineTo(width * 0.135, height * 0.855);
  ctx.moveTo(width * 0.81, height * 0.068);
  ctx.lineTo(width * 0.865, height * 0.855);
  ctx.stroke();

  // Subtle brass rivet highlights along upper canopy bow
  ctx.fillStyle = 'rgba(218, 178, 126, 0.55)';
  for (let i = 0; i <= 10; i++) {
    const rx = width * (0.21 + i * 0.058);
    ctx.beginPath();
    ctx.arc(rx, height * 0.068, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clean central pitch ladder (rotates with roll, shifts with pitch)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-aircraft.roll * 0.65);
  ctx.strokeStyle = 'rgba(182, 248, 224, 0.78)';
  ctx.lineWidth = 1.4;
  for (let deg = -20; deg <= 20; deg += 10) {
    const y = (deg + aircraft.pitch * 55) * 3.1;
    if (Math.abs(y) > height * 0.2) continue;
    const half = deg === 0 ? 52 : 28;
    ctx.beginPath();
    ctx.moveTo(-half, y);
    ctx.lineTo(-12, y);
    ctx.moveTo(12, y);
    ctx.lineTo(half, y);
    ctx.stroke();
  }
  ctx.restore();

  // Fixed boresight gull-wing reticle
  ctx.strokeStyle = '#ffdf9e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 22, cy);
  ctx.lineTo(cx - 8, cy);
  ctx.lineTo(cx, cy + 7);
  ctx.lineTo(cx + 8, cy);
  ctx.lineTo(cx + 22, cy);
  ctx.stroke();

  // ILS Glideslope diamond (aligned to floating lake dock)
  const dock = world.dock;
  if (dock) {
    const dxNorm = Math.max(-1, Math.min(1, (dock.x - aircraft.x) / 140));
    const idealAlt = Math.max(12, (dock.z - aircraft.z) * 0.09);
    const dyNorm = Math.max(-1, Math.min(1, (idealAlt - aircraft.y) / 60));

    // Localizer scale (bottom of HUD glass)
    const locY = cy + height * 0.2;
    ctx.strokeStyle = 'rgba(255, 232, 184, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 70, locY);
    ctx.lineTo(cx + 70, locY);
    ctx.stroke();
    drawDiamond(ctx, cx + dxNorm * 64, locY, 5.5, '#7ef5c8');

    // Glideslope scale (right of pitch ladder, well outside center)
    const gsX = cx + Math.max(116, width * 0.125);
    ctx.beginPath();
    ctx.moveTo(gsX, cy - 60);
    ctx.lineTo(gsX, cy + 60);
    ctx.stroke();
    drawDiamond(ctx, gsX, cy - dyNorm * 54, 5.5, '#7ef5c8');
    ctx.fillStyle = 'rgba(126, 245, 200, 0.9)';
    ctx.font = '700 10px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ILS', gsX, cy - 68);
  }

  // Warm backlit cockpit instrument coaming sill at bottom (compact, <= 13% height)
  const sillY = height * 0.84;
  const sillGrad = ctx.createLinearGradient(0, sillY, 0, height);
  sillGrad.addColorStop(0, '#2a2324');
  sillGrad.addColorStop(1, '#141112');
  ctx.fillStyle = sillGrad;
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, sillY + 14);
  ctx.lineTo(width * 0.14, sillY);
  ctx.lineTo(width * 0.86, sillY);
  ctx.lineTo(width, sillY + 14);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 182, 118, 0.42)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Cleanly spaced analog/digital indicators on the sill (zero overlap with pitch ladder)
  const dialY = height * 0.92;
  drawMiniDial(ctx, width * 0.24, dialY, 24, aircraft.speed / 240, 'IAS', `${Math.round(aircraft.speed)}`);
  drawMiniDial(ctx, width * 0.36, dialY, 24, aircraft.y / 240, 'ALT', `${Math.round(aircraft.y * 10)}`);
  drawMiniDial(ctx, width * 0.64, dialY, 24, aircraft.ammo / aircraft.ammoMax, 'TANK', `${Math.round(aircraft.ammo)}%`);
  drawMiniDial(ctx, width * 0.76, dialY, 24, aircraft.thermal / 100, 'TEMP', `${Math.round(aircraft.thermal)}°`);

  // Center sill status strip: GEAR, FLAPS, WIND — generous margin, zero overlap
  ctx.textAlign = 'center';
  ctx.font = '700 12px "Trebuchet MS", sans-serif';
  ctx.fillStyle = aircraft.gearDown ? '#82f5b4' : 'rgba(255, 224, 180, 0.62)';
  ctx.fillText(`GEAR ${aircraft.gearDown ? 'DN' : 'UP'}`, width * 0.455, dialY - 6);
  ctx.fillStyle = aircraft.flapsDown ? '#82f5b4' : 'rgba(255, 224, 180, 0.62)';
  ctx.fillText(`FLAPS ${aircraft.flapsDown ? 'SET' : '0°'}`, width * 0.545, dialY - 6);
  ctx.fillStyle = '#ffd994';
  ctx.fillText(`WIND ${Math.round(Math.abs(world.windX))}KT  ILS ACTIVE`, width * 0.5, dialY + 15);

  ctx.restore();
}

function drawHairlineBar(ctx, x, y, w, ratio, color) {
  const clamped = Math.max(0, Math.min(1, ratio));
  ctx.fillStyle = 'rgba(255, 242, 218, 0.18)';
  ctx.fillRect(x, y, w, 3);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * clamped, 3);
}

function drawDiamond(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  ctx.fill();
}

function drawMiniDial(ctx, x, y, r, frac, label, val) {
  ctx.save();
  ctx.fillStyle = '#181416';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 206, 134, 0.5)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  const a = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = '#ffba52';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * (r - 5), y + Math.sin(a) * (r - 5));
  ctx.stroke();

  ctx.fillStyle = '#f8e6c8';
  ctx.font = '700 9px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x, y - 5);
  ctx.fillStyle = '#ffcf78';
  ctx.fillText(val, x, y + 12);
  ctx.restore();
}
