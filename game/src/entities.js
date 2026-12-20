import { projectWorldToScreen } from './projection.js';

export function resolveWaterDrop(aircraft, world, particles, state, dt) {
  let dousedAny = false;
  const power = state.refits.has('foam-inject') ? 68 : 54;

  for (const fire of world.fires) {
    if (fire.extinguished) continue;
    const dx = fire.x - aircraft.x;
    const dz = fire.z - aircraft.z;
    const distXZ = Math.hypot(dx, dz);
    if (distXZ < fire.radius + 54 && dz > -35 && dz < 190) {
      fire.intensity = Math.max(0, fire.intensity - power * dt);
      dousedAny = true;
      if (Math.random() < 0.45) {
        particles.spawnSteam(fire.x + (Math.random() - 0.5) * 24, fire.y + 12, fire.z, 3);
      }
      if (fire.intensity <= 0) {
        fire.extinguished = true;
        state.firesOut += 1;
        state.ringsCleared += 1;
        const pts = Math.round(450 * state.difficulty.scoreMult);
        state.score += pts;
        particles.spawnSteam(fire.x, fire.y + 16, fire.z, 18);
        particles.spawnScorePopup(fire.x, fire.y + 38, fire.z, `+${pts} FIRE DOUSED`, '#96f2ff');
        if (state.audio) state.audio.playDouseChime();
      }
    }
  }
  return dousedAny;
}

export function updateWorldEntities(world, aircraft, particles, state, dt) {
  // Thermal corridors (fly-through updraft gates)
  for (const corridor of world.thermals) {
    if (corridor.cleared) continue;
    const dist = Math.hypot(corridor.x - aircraft.x, corridor.y - aircraft.y);
    const dz = Math.abs(corridor.z - aircraft.z);
    if (dist < corridor.radius + 14 && dz < 34) {
      corridor.cleared = true;
      state.ringsCleared += 1;
      aircraft.boost = Math.min(100, aircraft.boost + 24);
      const pts = Math.round(250 * state.difficulty.scoreMult);
      state.score += pts;
      particles.spawnScorePopup(corridor.x, corridor.y + 18, corridor.z, `+${pts} THERMAL`, '#ffd87a');
      if (state.audio) state.audio.playDouseChime();
    }
  }

  // Water supply buoys
  for (const buoy of world.waterPickups) {
    if (buoy.collected) continue;
    const dist = Math.hypot(buoy.x - aircraft.x, buoy.z - aircraft.z);
    if (dist < 42 && aircraft.y < 36) {
      buoy.collected = true;
      aircraft.ammo = aircraft.ammoMax;
      aircraft.missiles = Math.min(aircraft.missilesMax, aircraft.missiles + 2);
      const pts = 150;
      state.score += pts;
      particles.spawnSteam(buoy.x, 12, buoy.z, 10);
      particles.spawnScorePopup(buoy.x, 26, buoy.z, '+TANK FULL', '#8be8ff');
    }
  }

  // Loop distant entities in free flight so the canyon stays alive
  if (world.sortie.freeFlight) {
    for (const fire of world.fires) {
      if (fire.z < aircraft.z - 120) {
        fire.z = aircraft.z + 1800 + Math.random() * 600;
        fire.intensity = fire.maxIntensity;
        fire.extinguished = false;
      }
    }
    for (const drone of world.drones) {
      if (!drone.alive || drone.z < aircraft.z - 140) {
        drone.z = aircraft.z + 1200 + Math.random() * 800;
        drone.hp = drone.maxHp;
        drone.alive = true;
      }
    }
  }
}

export function drawThermalCorridorsAndBuoys(ctx, world, camera, width, height, time) {
  // Subtle sunlit thermal air-stream brackets (organic amber wind arcs, not neon cyan rings)
  for (const c of world.thermals) {
    if (c.cleared) continue;
    const p = projectWorldToScreen(c.x, c.y, c.z, camera, width, height);
    if (!p || p.depth > 1600) continue;
    const r = Math.max(10, c.radius * p.scale);
    const pulse = 0.5 + 0.25 * Math.sin(time * 4 + c.z * 0.01);

    ctx.save();
    ctx.strokeStyle = `rgba(255, 214, 134, ${pulse})`;
    ctx.lineWidth = Math.max(1.4, r * 0.06);
    ctx.setLineDash([r * 0.45, r * 0.35]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Floating water pickup buoys
  for (const b of world.waterPickups) {
    if (b.collected) continue;
    const p = projectWorldToScreen(b.x, b.y, b.z, camera, width, height);
    if (!p || p.depth > 1400) continue;
    const r = Math.max(4, 11 * p.scale);
    ctx.fillStyle = '#53d2eb';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
}
