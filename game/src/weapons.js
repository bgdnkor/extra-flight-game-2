import { projectWorldToScreen } from './projection.js';

export function createWeaponSystem() {
  return {
    cannonShots: [],
    rockets: [],
    enemyShots: [],
    cannonCooldown: 0,
    rocketCooldown: 0,
    lockedTarget: null,
  };
}

export function findLockTarget(world, aircraft) {
  let best = null;
  let bestScore = Infinity;

  if (world.boss && world.boss.alive) {
    const dz = world.boss.z - aircraft.z;
    if (dz > 80 && dz < 1450) {
      return { kind: 'boss', ref: world.boss };
    }
  }

  for (const drone of world.drones) {
    if (!drone.alive) continue;
    const dz = drone.z - aircraft.z;
    if (dz < 60 || dz > 1150) continue;
    const offAxis = Math.hypot(drone.x - aircraft.x, drone.y - aircraft.y);
    const score = offAxis * 2.2 + dz * 0.45;
    if (score < bestScore) {
      bestScore = score;
      best = { kind: 'drone', ref: drone };
    }
  }
  return best;
}

export function fireRetardantSalvo(weapons, aircraft, state) {
  if (weapons.cannonCooldown > 0 || aircraft.ammo < 1) return false;
  weapons.cannonCooldown = 0.11;
  aircraft.ammo = Math.max(0, aircraft.ammo - 1.2);
  aircraft.droppingWater = true;

  for (const side of [-1, 1]) {
    weapons.cannonShots.push({
      x: aircraft.x + side * 10,
      y: aircraft.y - 3,
      z: aircraft.z + 24,
      vx: aircraft.vx * 0.35 + side * 4,
      vy: aircraft.vy * 0.35 - 6,
      vz: aircraft.speed + 490,
      life: 1.55,
      power: state.refits.has('foam-inject') ? 22 : 16,
    });
  }
  if (state.audio) state.audio.playWaterCannon();
  return true;
}

export function fireExtinguisherRocket(weapons, aircraft, world, state) {
  if (weapons.rocketCooldown > 0 || aircraft.missiles <= 0) return false;
  weapons.rocketCooldown = 0.45;
  aircraft.missiles -= 1;

  const target = findLockTarget(world, aircraft);
  weapons.rockets.push({
    x: aircraft.x,
    y: aircraft.y - 4,
    z: aircraft.z + 28,
    vx: aircraft.vx * 0.25,
    vy: aircraft.vy * 0.25,
    vz: aircraft.speed + 360,
    target: target ? target.ref : null,
    targetKind: target ? target.kind : null,
    trail: [],
    life: 3.4,
  });
  if (state.audio) state.audio.playRocketLaunch();
  return true;
}

export function updateProjectiles(weapons, world, aircraft, particles, state, dt) {
  weapons.cannonCooldown = Math.max(0, weapons.cannonCooldown - dt);
  weapons.rocketCooldown = Math.max(0, weapons.rocketCooldown - dt);
  weapons.lockedTarget = findLockTarget(world, aircraft);

  for (let i = weapons.cannonShots.length - 1; i >= 0; i--) {
    const s = weapons.cannonShots[i];
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.z += s.vz * dt;
    s.life -= dt;

    let hit = false;
    for (const drone of world.drones) {
      if (!drone.alive) continue;
      if (Math.hypot(s.x - drone.x, s.y - drone.y, s.z - drone.z) < 28) {
        drone.hp -= s.power;
        particles.spawnSteam(s.x, s.y, s.z, 5);
        hit = true;
        if (drone.hp <= 0) {
          drone.alive = false;
          state.enemiesDown += 1;
          const pts = Math.round(350 * state.difficulty.scoreMult);
          state.score += pts;
          particles.spawnExplosion(drone.x, drone.y, drone.z, 1.0);
          particles.spawnScorePopup(drone.x, drone.y + 20, drone.z, `+${pts} DRONE`, '#ffcf70');
          if (state.audio) state.audio.playExplosion(0.8);
        }
        break;
      }
    }

    if (!hit && world.boss && world.boss.alive) {
      const b = world.boss;
      if (Math.abs(s.x - b.x) < 76 && Math.abs(s.y - b.y) < 42 && Math.abs(s.z - b.z) < 58) {
        b.hp = Math.max(0, b.hp - s.power * 0.85);
        particles.spawnSteam(s.x, s.y, s.z, 6);
        hit = true;
        if (b.hp <= 0) defeatEmberRig(b, particles, state);
      }
    }

    if (!hit) {
      for (const fire of world.fires) {
        if (fire.extinguished) continue;
        if (Math.hypot(s.x - fire.x, s.z - fire.z) < fire.radius + 18 && Math.abs(s.y - fire.y) < 55) {
          fire.intensity = Math.max(0, fire.intensity - s.power * 1.15);
          particles.spawnSteam(fire.x, fire.y + 12, fire.z, 4);
          hit = true;
          if (fire.intensity <= 0) {
            fire.extinguished = true;
            state.firesOut += 1;
            state.ringsCleared += 1;
            const pts = Math.round(450 * state.difficulty.scoreMult);
            state.score += pts;
            particles.spawnScorePopup(fire.x, fire.y + 32, fire.z, `+${pts} DOUSED`, '#96f2ff');
            if (state.audio) state.audio.playDouseChime();
          }
          break;
        }
      }
    }

    if (hit || s.life <= 0) weapons.cannonShots.splice(i, 1);
  }

  for (let i = weapons.rockets.length - 1; i >= 0; i--) {
    const r = weapons.rockets[i];
    r.trail.push({ x: r.x, y: r.y, z: r.z });
    if (r.trail.length > 16) r.trail.shift();

    if (r.target && (r.target.alive === undefined || r.target.alive)) {
      const dx = r.target.x - r.x;
      const dy = r.target.y - r.y;
      const dz = r.target.z - r.z;
      const dist = Math.max(1, Math.hypot(dx, dy, dz));
      const spd = 560;
      r.vx += ((dx / dist) * spd - r.vx) * Math.min(1, dt * 6);
      r.vy += ((dy / dist) * spd - r.vy) * Math.min(1, dt * 6);
      r.vz += ((dz / dist) * spd - r.vz) * Math.min(1, dt * 6);
    }

    r.x += r.vx * dt;
    r.y += r.vy * dt;
    r.z += r.vz * dt;
    r.life -= dt;

    let exploded = false;
    for (const drone of world.drones) {
      if (!drone.alive) continue;
      if (Math.hypot(r.x - drone.x, r.y - drone.y, r.z - drone.z) < 36) {
        drone.alive = false;
        state.enemiesDown += 1;
        const pts = Math.round(450 * state.difficulty.scoreMult);
        state.score += pts;
        particles.spawnExplosion(drone.x, drone.y, drone.z, 1.35);
        particles.spawnScorePopup(drone.x, drone.y + 24, drone.z, `+${pts} ROCKET HIT`, '#ffe285');
        if (state.audio) state.audio.playExplosion(1.0);
        exploded = true;
        break;
      }
    }

    if (!exploded && world.boss && world.boss.alive) {
      const b = world.boss;
      if (Math.abs(r.x - b.x) < 88 && Math.abs(r.y - b.y) < 52 && Math.abs(r.z - b.z) < 64) {
        b.hp = Math.max(0, b.hp - 68);
        particles.spawnExplosion(r.x, r.y, r.z, 1.25);
        if (state.audio) state.audio.playExplosion(0.9);
        if (b.hp <= 0) defeatEmberRig(b, particles, state);
        exploded = true;
      }
    }

    if (exploded || r.life <= 0) weapons.rockets.splice(i, 1);
  }
}

function defeatEmberRig(boss, particles, state) {
  boss.alive = false;
  state.enemiesDown += 1;
  const pts = Math.round(2500 * state.difficulty.scoreMult);
  state.score += pts;
  particles.spawnExplosion(boss.x, boss.y, boss.z, 2.2);
  particles.spawnSteam(boss.x, boss.y, boss.z, 24);
  particles.spawnScorePopup(boss.x, boss.y + 40, boss.z, `+${pts} EMBER RIG DOWN`, '#ffe794');
  if (state.audio) state.audio.playExplosion(1.3);
}

export function renderProjectilesAndReticle(ctx, weapons, camera, width, height) {
  // Retardant cannon bursts (crisp cyan-white hydro bolts)
  for (const s of weapons.cannonShots) {
    const p = projectWorldToScreen(s.x, s.y, s.z, camera, width, height);
    const tail = projectWorldToScreen(s.x, s.y, s.z - 22, camera, width, height);
    if (!p || !tail) continue;
    ctx.strokeStyle = 'rgba(182, 244, 255, 0.92)';
    ctx.lineWidth = Math.max(1.8, 5.5 * p.scale);
    ctx.beginPath();
    ctx.moveTo(tail.x, tail.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }

  // Homing cryo-rockets + slim vapor trails
  for (const r of weapons.rockets) {
    if (r.trail.length > 1) {
      ctx.strokeStyle = 'rgba(255, 242, 214, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      let started = false;
      for (const pt of r.trail) {
        const sp = projectWorldToScreen(pt.x, pt.y, pt.z, camera, width, height);
        if (!sp) continue;
        if (!started) {
          ctx.moveTo(sp.x, sp.y);
          started = true;
        } else {
          ctx.lineTo(sp.x, sp.y);
        }
      }
      ctx.stroke();
    }
    const head = projectWorldToScreen(r.x, r.y, r.z, camera, width, height);
    if (head) {
      ctx.fillStyle = '#fff5cf';
      ctx.beginPath();
      ctx.arc(head.x, head.y, Math.max(2.6, 7 * head.scale), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Enemy arson-flare bolts
  for (const e of weapons.enemyShots) {
    const p = projectWorldToScreen(e.x, e.y, e.z, camera, width, height);
    if (!p) continue;
    const rad = Math.max(2.8, 8 * p.scale);
    ctx.fillStyle = '#ff6b26';
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff4c2';
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp lock-on targeting bracket
  if (weapons.lockedTarget && weapons.lockedTarget.ref) {
    const t = weapons.lockedTarget.ref;
    const p = projectWorldToScreen(t.x, t.y, t.z, camera, width, height);
    if (p) {
      const sz = weapons.lockedTarget.kind === 'boss' ? Math.max(36, Math.min(84, 92 * p.scale)) : Math.max(18, Math.min(44, 38 * p.scale));
      const c = sz * 0.34;
      ctx.save();
      ctx.strokeStyle = '#ffd56b';
      ctx.lineWidth = 2;
      const corners = [
        [-sz, -sz, 1, 1],
        [sz, -sz, -1, 1],
        [sz, sz, -1, -1],
        [-sz, sz, 1, -1],
      ];
      for (const [cx, cy, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(p.x + cx, p.y + cy + dy * c);
        ctx.lineTo(p.x + cx, p.y + cy);
        ctx.lineTo(p.x + cx + dx * c, p.y + cy);
        ctx.stroke();
      }
      ctx.font = '600 10px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#ffe599';
      ctx.textAlign = 'center';
      ctx.fillText(weapons.lockedTarget.kind === 'boss' ? 'LOCK: EMBER RIG' : 'LOCK', p.x, p.y - sz - 6);
      ctx.restore();
    }
  }
}
