import { applyAircraftDamage } from './physics.js';

export function updateArsonDrones(world, aircraft, weapons, particles, state, dt) {
  for (const drone of world.drones) {
    if (!drone.alive) continue;
    const dz = drone.z - aircraft.z;
    if (dz < -90 || dz > 1600) continue;

    drone.patrolPhase += dt * 2.1;
    drone.x += Math.sin(drone.patrolPhase) * 32 * dt;
    drone.y += Math.cos(drone.patrolPhase * 1.3) * 14 * dt;
    drone.z += (aircraft.speed * 0.45 + drone.vz) * dt;

    drone.fireCooldown -= dt;
    if (drone.fireCooldown <= 0 && dz > 140 && dz < 950) {
      drone.fireCooldown = 1.65 + (drone.kind === 'flare-heavy' ? 0.5 : 0);
      const dx = aircraft.x - drone.x;
      const dy = aircraft.y - drone.y;
      const dist = Math.max(1, Math.hypot(dx, dy, -dz));
      weapons.enemyShots.push({
        x: drone.x,
        y: drone.y,
        z: drone.z - 12,
        vx: (dx / dist) * 260,
        vy: (dy / dist) * 260,
        vz: (-dz / dist) * 260 + aircraft.speed * 0.2,
        life: 3.2,
        damage: 9 * state.difficulty.enemyDamage,
      });
    }
  }
}

export function telegraphEmberLock(boss, aircraft, dt) {
  if (!boss || !boss.alive) return false;
  const dz = boss.z - aircraft.z;
  if (dz > 120 && dz < 1400) {
    boss.lockTimer += dt;
    if (boss.lockTimer > 2.4) {
      boss.lockTelegraph = Math.min(1, boss.lockTelegraph + dt * 1.4);
      return true;
    }
  } else {
    boss.lockTelegraph = Math.max(0, boss.lockTelegraph - dt * 2);
  }
  return false;
}

export function updateEmberRigBoss(world, aircraft, weapons, particles, state, dt) {
  const boss = world.boss;
  if (!boss || !boss.alive) return;

  const targetZ = aircraft.z + 440;
  if (boss.z < targetZ) {
    boss.z += (targetZ - boss.z) * Math.min(1, dt * 4.5);
  } else if (boss.z - aircraft.z < 900) {
    boss.z += aircraft.speed * 0.88 * dt;
  }

  boss.phase += dt * 1.1;
  boss.x = Math.sin(boss.phase * 0.75) * 95;
  boss.y = 84 + Math.sin(boss.phase * 1.4) * 18;
  boss.searchlightAngle = Math.sin(boss.phase * 0.9) * 0.35;

  const locking = telegraphEmberLock(boss, aircraft, dt);
  if (locking && boss.lockTelegraph >= 0.98) {
    boss.lockTimer = 0;
    boss.lockTelegraph = 0;
    if (state.audio) state.audio.playLockWarning();
    for (const v of boss.vents) {
      const vx = boss.x + v.ox;
      const vy = boss.y + v.oy;
      const dx = aircraft.x - vx;
      const dy = aircraft.y - vy;
      const dz = aircraft.z - boss.z;
      const dist = Math.max(1, Math.hypot(dx, dy, dz));
      weapons.enemyShots.push({
        x: vx,
        y: vy,
        z: boss.z - 20,
        vx: (dx / dist) * 320,
        vy: (dy / dist) * 320,
        vz: (dz / dist) * 320,
        life: 3.4,
        damage: 13 * state.difficulty.enemyDamage,
      });
    }
  }

  boss.ventTimer -= dt;
  if (boss.ventTimer <= 0 && boss.z - aircraft.z < 1100) {
    boss.ventTimer = 1.35;
    particles.spawnEmbers(boss.x + (Math.random() - 0.5) * 90, boss.y + 18, boss.z, 8);
  }
}

export function updateEnemyProjectiles(weapons, aircraft, particles, state, dt) {
  for (let i = weapons.enemyShots.length - 1; i >= 0; i--) {
    const s = weapons.enemyShots[i];
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.z += s.vz * dt;
    s.life -= dt;

    const hitDist = Math.hypot(s.x - aircraft.x, s.y - aircraft.y, s.z - aircraft.z);
    if (hitDist < 24) {
      applyAircraftDamage(aircraft, s.damage, () => {
        if (state.camera) state.camera.shake = 0.65;
        if (state.audio) state.audio.playExplosion(0.5);
      });
      particles.spawnExplosion(aircraft.x, aircraft.y, aircraft.z + 10, 0.7);
      weapons.enemyShots.splice(i, 1);
      continue;
    }

    if (s.life <= 0 || s.z < aircraft.z - 80) {
      weapons.enemyShots.splice(i, 1);
    }
  }
}
