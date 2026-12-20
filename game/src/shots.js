import { createAircraftState } from './aircraft.js';
import { createCameraState, updateCameraFromAircraft } from './projection.js';
import { buildCanyonWorld } from './world.js';

export function parseShotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seedRaw = Number(params.get('seed'));
  const seed = Number.isFinite(seedRaw) && seedRaw > 0 ? Math.floor(seedRaw) : 42;
  return { shot, seed };
}

export function applyDeterministicShot(state, shot, seed) {
  state.seed = seed;
  state.paused = false;
  state.hangarOpen = false;
  state.weapons.cannonShots.length = 0;
  state.weapons.rockets.length = 0;
  state.weapons.enemyShots.length = 0;
  state.particles.items.length = 0;
  state.particles.popups.length = 0;

  if (shot === 'title') {
    state.screen = 'title';
    state.selectedBiome = 0;
    state.selectedAirframe = 0;
    state.world = buildCanyonWorld(seed, 0, 0);
    state.world.time = 2.4;
    state.aircraft = createAircraftState(0, state.refits);
    state.aircraft.x = -24;
    state.aircraft.y = 74;
    state.aircraft.z = 120;
    state.aircraft.roll = -0.22;
    state.aircraft.pitch = 0.06;
    state.aircraft.propPhase = 0.6;
    state.camera = createCameraState();
    updateCameraFromAircraft(state.camera, state.aircraft, 1);
    return true;
  }

  if (shot === 'play') {
    state.screen = 'play';
    state.world = buildCanyonWorld(seed, 0, 0);
    state.world.time = 4.2;
    state.aircraft = createAircraftState(0, state.refits);
    state.aircraft.x = -12;
    state.aircraft.y = 64;
    state.aircraft.z = 320;
    state.aircraft.roll = -0.24;
    state.aircraft.pitch = -0.05;
    state.aircraft.speed = 152;
    state.aircraft.ammo = 78;
    state.aircraft.missiles = 6;
    state.aircraft.hull = 92;
    state.aircraft.droppingWater = true;
    state.aircraft.propPhase = 1.1;
    state.score = 1650;
    state.firesOut = 2;
    state.ringsCleared = 2;
    state.enemiesDown = 2;

    // Clear foreground buoys/corridors near the aircraft so the drop curtain & locked drone shine
    for (const c of state.world.thermals) {
      if (Math.abs(c.z - state.aircraft.z) < 550) c.cleared = true;
    }
    for (const b of state.world.waterPickups) {
      if (Math.abs(b.z - state.aircraft.z) < 600) b.collected = true;
    }

    // Position an active ridge fire right ahead of the drop curtain and an arson drone locked cleanly
    if (state.world.fires[0]) {
      state.world.fires[0].x = 46;
      state.world.fires[0].y = 14;
      state.world.fires[0].z = 590;
      state.world.fires[0].intensity = 72;
      state.world.fires[0].extinguished = false;
    }
    if (state.world.drones[0]) {
      state.world.drones[0].x = -46;
      state.world.drones[0].y = 82;
      state.world.drones[0].z = 690;
      state.world.drones[0].alive = true;
      state.weapons.lockedTarget = { kind: 'drone', ref: state.world.drones[0] };
    }
    if (state.world.drones[1]) {
      state.world.drones[1].alive = false;
    }

    // Slim homing rocket trail flying toward the locked drone
    state.weapons.rockets.push({
      x: -24,
      y: 72,
      z: 560,
      vx: -12,
      vy: 4,
      vz: 420,
      target: state.world.drones[0] || null,
      trail: [
        { x: -12, y: 62, z: 365 },
        { x: -15, y: 65, z: 410 },
        { x: -18, y: 68, z: 460 },
        { x: -21, y: 70, z: 510 },
        { x: -24, y: 72, z: 560 },
      ],
      life: 2.0,
    });

    // Retardant cannon stream & steam sparks
    for (let i = 0; i < 4; i++) {
      state.weapons.cannonShots.push({
        x: -10 + i * 8,
        y: 58 - i * 4,
        z: 380 + i * 52,
        vx: 0,
        vy: -5,
        vz: 500,
        life: 1.0,
        power: 16,
      });
    }
    state.particles.spawnSteam(44, 24, 590, 10);
    state.particles.spawnEmbers(48, 20, 590, 8);

    state.camera = createCameraState();
    state.camera.mode = 'chase';
    updateCameraFromAircraft(state.camera, state.aircraft, 1);
    return true;
  }

  if (shot === 'boss') {
    state.screen = 'play';
    state.world = buildCanyonWorld(seed, 3, 1);
    state.world.time = 6.5;
    state.aircraft = createAircraftState(0, state.refits);
    state.aircraft.x = 0;
    state.aircraft.y = 76;
    state.aircraft.z = 1410;
    state.aircraft.roll = 0.14;
    state.aircraft.pitch = 0.04;
    state.aircraft.speed = 168;
    state.aircraft.boosting = true;
    state.aircraft.ammo = 64;
    state.aircraft.missiles = 5;
    state.aircraft.hull = 84;
    state.score = 3450;
    state.enemiesDown = 6;

    for (const c of state.world.thermals) c.cleared = true;
    for (const b of state.world.waterPickups) b.collected = true;
    for (const f of state.world.fires) {
      if (Math.abs(f.z - state.aircraft.z) < 350) f.extinguished = true;
    }
    for (const d of state.world.drones) {
      if (Math.abs(d.z - state.world.boss.z) < 500) d.alive = false;
    }

    if (state.world.boss) {
      state.world.boss.x = 4;
      state.world.boss.y = 92;
      state.world.boss.z = 1860;
      state.world.boss.hp = 294;
      state.world.boss.maxHp = 420;
      state.world.boss.lockTelegraph = 0.2;
      state.weapons.lockedTarget = { kind: 'boss', ref: state.world.boss };
    }

    state.weapons.rockets.push({
      x: 18,
      y: 84,
      z: 1620,
      vx: -6,
      vy: 4,
      vz: 480,
      target: state.world.boss,
      trail: [
        { x: 6, y: 74, z: 1460 },
        { x: 10, y: 77, z: 1505 },
        { x: 14, y: 80, z: 1555 },
        { x: 18, y: 84, z: 1620 },
      ],
      life: 2.0,
    });

    for (let i = 0; i < 24; i++) {
      state.particles.items.push({
        kind: 'ember',
        x: (Math.sin(i * 7.3) * 180),
        y: 25 + (i % 7) * 22,
        z: 1520 + (i % 5) * 85,
        vx: 4,
        vy: 18,
        vz: 0,
        life: 1.4,
        maxLife: 2.0,
        size: 3.2,
      });
    }
    state.particles.spawnExplosion(-42, 92, 1810, 1.0);

    state.camera = createCameraState();
    state.camera.mode = 'chase';
    updateCameraFromAircraft(state.camera, state.aircraft, 1);
    return true;
  }

  if (shot === 'cockpit') {
    state.screen = 'play';
    state.world = buildCanyonWorld(seed, 4, 2);
    state.world.time = 5.1;
    state.world.windX = 12;
    state.aircraft = createAircraftState(0, state.refits);
    state.aircraft.x = -14;
    state.aircraft.y = 42;
    state.aircraft.z = state.world.dock.z - 420;
    state.aircraft.roll = 0.05;
    state.aircraft.pitch = -0.09;
    state.aircraft.speed = 114;
    state.aircraft.gearDown = true;
    state.aircraft.flapsDown = true;
    state.aircraft.ammo = 88;
    state.aircraft.missiles = 4;
    state.aircraft.hull = 95;
    state.score = 2850;
    state.firesOut = 4;

    for (const c of state.world.thermals) c.cleared = true;
    for (const b of state.world.waterPickups) b.collected = true;
    for (const f of state.world.fires) {
      if (Math.abs(f.z - state.world.dock.z) < 600) f.extinguished = true;
    }
    for (const d of state.world.drones) d.alive = false;

    state.camera = createCameraState();
    state.camera.mode = 'cockpit';
    updateCameraFromAircraft(state.camera, state.aircraft, 1);
    return true;
  }

  if (shot === 'victory' || shot === 'defeat') {
    state.screen = shot;
    state.world = buildCanyonWorld(seed, 0, 0);
    state.aircraft = createAircraftState(0, state.refits);
    state.score = shot === 'victory' ? 4250 : 1120;
    state.firesOut = shot === 'victory' ? 5 : 2;
    state.enemiesDown = shot === 'victory' ? 4 : 1;
    state.landingGrade = shot === 'victory' ? 'PERFECT TOUCHDOWN' : '';
    state.endReason = shot === 'victory' ? 'All ridge fires contained & lake dock secured' : 'Hull integrity lost in canyon firestorm';
    state.camera = createCameraState();
    updateCameraFromAircraft(state.camera, state.aircraft, 1);
    return true;
  }

  return false;
}
