import { AIRFRAMES } from './config.js';
import { projectWorldToScreen } from './projection.js';

export function createAircraftState(airframeIndex = 0, refitSet = new Set()) {
  const frame = AIRFRAMES[airframeIndex] || AIRFRAMES[0];
  const hullBonus = refitSet.has('ceramic-hull') ? 25 : 0;
  const shieldBonus = refitSet.has('flare-screen') ? 25 : 0;
  const missileBonus = refitSet.has('seeker-rack') ? 4 : 0;

  return {
    airframeIndex,
    frame,
    x: 0,
    y: 66,
    z: 0,
    vx: 0,
    vy: 0,
    vz: frame.cruiseSpeed,
    speed: frame.cruiseSpeed,
    pitch: 0,
    roll: 0,
    heading: 0,
    throttle: 0.62,
    boost: 100,
    boosting: false,
    thermal: 12,
    hull: frame.hullMax + hullBonus,
    hullMax: frame.hullMax + hullBonus,
    shield: 60 + shieldBonus,
    shieldMax: 60 + shieldBonus,
    ammo: frame.tankMax,
    ammoMax: frame.tankMax,
    missiles: frame.missilesMax + missileBonus,
    missilesMax: frame.missilesMax + missileBonus,
    gearDown: false,
    flapsDown: false,
    scooping: false,
    droppingWater: false,
    stallWarning: false,
    propPhase: 0,
    hitFlash: 0,
    wingTrails: [],
  };
}

export function drawFirebomber(ctx, aircraft, screenX, screenY, scale = 1, time = 0) {
  const f = aircraft.frame;
  ctx.save();
  ctx.translate(screenX, screenY);
  ctx.rotate(aircraft.roll * 0.78);
  ctx.scale(scale, scale);

  const pitchY = -aircraft.pitch * 26;

  // Water drop curtain streaming from belly bay doors
  if (aircraft.droppingWater) {
    const curtainGrad = ctx.createLinearGradient(0, 14, 0, 145);
    curtainGrad.addColorStop(0, 'rgba(224, 250, 255, 0.92)');
    curtainGrad.addColorStop(0.45, 'rgba(130, 224, 246, 0.72)');
    curtainGrad.addColorStop(1, 'rgba(180, 240, 255, 0)');
    ctx.fillStyle = curtainGrad;
    ctx.beginPath();
    ctx.moveTo(-14, 14);
    ctx.lineTo(14, 14);
    ctx.lineTo(44, 145);
    ctx.lineTo(-44, 145);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.6;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 5, 16);
      ctx.lineTo(i * 15 + Math.sin(time * 16 + i) * 4, 128);
      ctx.stroke();
    }
  }

  // Wingtip vapor trails
  ctx.strokeStyle = 'rgba(255, 244, 228, 0.42)';
  ctx.lineWidth = 2.2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 108, -6 + pitchY * 0.25);
    ctx.quadraticCurveTo(side * 124, 14, side * 136, 48);
    ctx.stroke();
  }

  // Under-wing amphibious stabilizing pontoons
  for (const side of [-1, 1]) {
    ctx.fillStyle = f.trim;
    ctx.beginPath();
    ctx.ellipse(side * 76, 13 + pitchY * 0.15, 7.5, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = f.accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(side * 74, -2 + pitchY * 0.2);
    ctx.lineTo(side * 76, 10 + pitchY * 0.15);
    ctx.stroke();
  }

  // Deployed landing gear struts if gearDown
  if (aircraft.gearDown) {
    ctx.strokeStyle = '#252122';
    ctx.lineWidth = 2.5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 16, 14);
      ctx.lineTo(side * 20, 27);
      ctx.stroke();
      ctx.fillStyle = '#181617';
      ctx.beginPath();
      ctx.arc(side * 20, 28, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Main high wing (crimson base + sunlit top edge + cream stripes + gold tips)
  ctx.beginPath();
  ctx.moveTo(-110, -8 + pitchY * 0.22);
  ctx.lineTo(110, -8 + pitchY * 0.22);
  ctx.lineTo(104, 3 + pitchY * 0.22);
  ctx.lineTo(-104, 3 + pitchY * 0.22);
  ctx.closePath();
  ctx.fillStyle = f.fuselage;
  ctx.fill();

  // Cream recognition stripes on wing
  ctx.fillStyle = f.trim;
  ctx.fillRect(-66, -7.5 + pitchY * 0.22, 16, 10);
  ctx.fillRect(50, -7.5 + pitchY * 0.22, 16, 10);

  // Wingtip safety accents
  ctx.fillStyle = f.wingTip;
  ctx.fillRect(-110, -8 + pitchY * 0.22, 11, 10.5);
  ctx.fillRect(99, -8 + pitchY * 0.22, 11, 10.5);

  // Sunlit wing leading highlight
  ctx.strokeStyle = 'rgba(255, 240, 210, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-108, -7.5 + pitchY * 0.22);
  ctx.lineTo(108, -7.5 + pitchY * 0.22);
  ctx.stroke();

  // Twin engine nacelles & spinning prop discs
  for (const side of [-1, 1]) {
    const nx = side * 34;
    const ny = -3 + pitchY * 0.24;

    // Nacelle cowling
    ctx.fillStyle = f.accent;
    ctx.beginPath();
    ctx.ellipse(nx, ny, 8.5, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = f.trim;
    ctx.beginPath();
    ctx.ellipse(nx, ny - 2, 6, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Spinning prop disc
    const propR = 19;
    const discGrad = ctx.createRadialGradient(nx, ny, 2, nx, ny, propR);
    discGrad.addColorStop(0, 'rgba(255, 245, 220, 0.42)');
    discGrad.addColorStop(0.75, 'rgba(220, 224, 232, 0.16)');
    discGrad.addColorStop(1, 'rgba(255, 224, 160, 0.34)');
    ctx.fillStyle = discGrad;
    ctx.beginPath();
    ctx.arc(nx, ny, propR, 0, Math.PI * 2);
    ctx.fill();

    // Blurred prop blades
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.55)';
    ctx.lineWidth = 2.2;
    const angle = aircraft.propPhase + side * 0.9;
    for (let b = 0; b < 3; b++) {
      const a = angle + (b * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(nx, ny);
      ctx.lineTo(nx + Math.cos(a) * propR, ny + Math.sin(a) * propR);
      ctx.stroke();
    }
  }

  // Amphibious boat-hull fuselage
  ctx.beginPath();
  ctx.moveTo(-16, -3 + pitchY * 0.3);
  ctx.quadraticCurveTo(0, -17 + pitchY * 0.3, 16, -3 + pitchY * 0.3);
  ctx.lineTo(14, 13 + pitchY * 0.2);
  ctx.lineTo(0, 21 + pitchY * 0.2);
  ctx.lineTo(-14, 13 + pitchY * 0.2);
  ctx.closePath();
  ctx.fillStyle = aircraft.hitFlash > 0 ? '#ffffff' : f.fuselage;
  ctx.fill();

  // Cream lower boat hull chine
  ctx.beginPath();
  ctx.moveTo(-14, 6 + pitchY * 0.22);
  ctx.lineTo(14, 6 + pitchY * 0.22);
  ctx.lineTo(13, 13 + pitchY * 0.2);
  ctx.lineTo(0, 21 + pitchY * 0.2);
  ctx.lineTo(-13, 13 + pitchY * 0.2);
  ctx.closePath();
  ctx.fillStyle = f.trim;
  ctx.fill();

  // Cockpit glass reflection
  ctx.beginPath();
  ctx.ellipse(0, -7 + pitchY * 0.32, 9, 4.5, 0, Math.PI, 0);
  ctx.fillStyle = '#2d4454';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 232, 186, 0.7)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Tall vertical tailfin + high horizontal stabilizer (T-tail)
  ctx.beginPath();
  ctx.moveTo(-4, -10 + pitchY * 0.4);
  ctx.lineTo(4, -10 + pitchY * 0.4);
  ctx.lineTo(2.5, -42 + pitchY * 0.55);
  ctx.lineTo(-2.5, -42 + pitchY * 0.55);
  ctx.closePath();
  ctx.fillStyle = f.fuselage;
  ctx.fill();

  // Cream tail stripe
  ctx.fillStyle = f.trim;
  ctx.fillRect(-3, -34 + pitchY * 0.5, 6, 5);

  // Horizontal stabilizer
  ctx.beginPath();
  ctx.moveTo(-34, -27 + pitchY * 0.5);
  ctx.lineTo(34, -27 + pitchY * 0.5);
  ctx.lineTo(30, -22 + pitchY * 0.5);
  ctx.lineTo(-30, -22 + pitchY * 0.5);
  ctx.closePath();
  ctx.fillStyle = f.fuselage;
  ctx.fill();
  ctx.fillStyle = f.wingTip;
  ctx.fillRect(-34, -27 + pitchY * 0.5, 6, 5);
  ctx.fillRect(28, -27 + pitchY * 0.5, 6, 5);

  // Boost exhaust glow when boosting
  if (aircraft.boosting) {
    for (const side of [-1, 1]) {
      const gx = side * 34;
      const gy = 2 + pitchY * 0.24;
      const eg = ctx.createRadialGradient(gx, gy, 1, gx, gy, 14);
      eg.addColorStop(0, '#fff7cf');
      eg.addColorStop(0.5, 'rgba(255, 146, 48, 0.85)');
      eg.addColorStop(1, 'rgba(255, 86, 20, 0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(gx, gy, 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function drawArsonDrone(ctx, drone, camera, width, height, time) {
  const p = projectWorldToScreen(drone.x, drone.y, drone.z, camera, width, height);
  if (!p || p.depth > 1800) return null;
  const s = Math.max(0.32, Math.min(2.6, p.scale * 24));

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(s, s);

  // Dark angular twin-rotor arson drone silhouette
  ctx.fillStyle = '#232026';
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(18, -2);
  ctx.lineTo(12, 6);
  ctx.lineTo(-12, 6);
  ctx.lineTo(-18, -2);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#ff6d2e';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Glowing flare core
  const pulse = 0.75 + 0.25 * Math.sin(time * 12 + drone.patrolPhase);
  ctx.fillStyle = `rgba(255, 114, 42, ${pulse})`;
  ctx.beginPath();
  ctx.arc(0, 1, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff1b8';
  ctx.beginPath();
  ctx.arc(0, 1, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  return p;
}

export function drawEmberRig(ctx, boss, camera, width, height, time) {
  if (!boss || !boss.alive) return null;
  const p = projectWorldToScreen(boss.x, boss.y, boss.z, camera, width, height);
  if (!p) return null;
  const s = Math.max(0.45, Math.min(2.8, p.scale * 5.2));

  ctx.save();
  ctx.translate(p.x, p.y);

  // Soft-fading searchlight beams sweeping from the Ember Rig
  for (const side of [-1, 1]) {
    const beamAngle = side * 0.32 + Math.sin(time * 1.1 + side) * 0.16;
    ctx.save();
    ctx.translate(side * 46 * s, 14 * s);
    ctx.rotate(beamAngle);
    const bg = ctx.createLinearGradient(0, 0, 0, 210 * s);
    bg.addColorStop(0, 'rgba(255, 224, 160, 0.34)');
    bg.addColorStop(0.55, 'rgba(255, 168, 84, 0.12)');
    bg.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-6 * s, 0);
    ctx.lineTo(6 * s, 0);
    ctx.lineTo(44 * s, 210 * s);
    ctx.lineTo(-44 * s, 210 * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.scale(s, s);

  // Massive armored furnace airship hull
  ctx.fillStyle = '#1b171d';
  ctx.beginPath();
  ctx.moveTo(-98, -14);
  ctx.lineTo(-56, -34);
  ctx.lineTo(56, -34);
  ctx.lineTo(98, -14);
  ctx.lineTo(86, 22);
  ctx.lineTo(36, 36);
  ctx.lineTo(-36, 36);
  ctx.lineTo(-86, 22);
  ctx.closePath();
  ctx.fill();

  // Warm rim highlight from horizon fire
  ctx.strokeStyle = 'rgba(255, 126, 52, 0.72)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Upper command bridge & twin smokestacks
  ctx.fillStyle = '#292229';
  ctx.fillRect(-34, -52, 68, 22);
  ctx.fillRect(-52, -62, 12, 30);
  ctx.fillRect(40, -62, 12, 30);

  // Glowing furnace vents
  for (let i = 0; i < boss.vents.length; i++) {
    const v = boss.vents[i];
    const glowR = 16 + Math.sin(time * 8 + i * 2) * 3;
    const vg = ctx.createRadialGradient(v.ox, v.oy - 12, 2, v.ox, v.oy - 12, glowR);
    vg.addColorStop(0, '#fff5bf');
    vg.addColorStop(0.45, '#ff7324');
    vg.addColorStop(1, 'rgba(255, 64, 16, 0)');
    ctx.fillStyle = vg;
    ctx.beginPath();
    ctx.arc(v.ox, v.oy - 12, glowR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffae3b';
    ctx.fillRect(v.ox - 10, v.oy - 16, 20, 8);
  }

  // Bridge visor glow
  ctx.fillStyle = '#ff6a26';
  ctx.fillRect(-22, -45, 44, 5);

  // Under-hull turbine thrusters
  for (const tx of [-64, 0, 64]) {
    const tg = ctx.createRadialGradient(tx, 34, 2, tx, 34, 22);
    tg.addColorStop(0, '#ffe69e');
    tg.addColorStop(0.5, 'rgba(255, 110, 32, 0.75)');
    tg.addColorStop(1, 'rgba(255, 64, 16, 0)');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.arc(tx, 34, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return p;
}
