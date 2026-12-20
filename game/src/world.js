import { BIOMES, SORTIES, createSeededRng } from './config.js';

export function buildCanyonWorld(seed, sortieIndex = 0, biomeOverride = null) {
  const rng = createSeededRng(seed + sortieIndex * 131);
  const sortie = SORTIES[sortieIndex] || SORTIES[0];
  const biomeIndex = biomeOverride !== null ? biomeOverride : sortie.biomeIndex;
  const biome = BIOMES[biomeIndex] || BIOMES[0];

  const ridgeProfiles = [];
  for (let layer = 0; layer < 5; layer++) {
    const pts = [];
    const segs = 44;
    const baseAmp = 0.055 + layer * 0.028;
    const phase1 = rng() * Math.PI * 2;
    const phase2 = rng() * Math.PI * 2;
    const phase3 = rng() * Math.PI * 2;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const canyonDip = layer >= 2 ? Math.pow(Math.abs(u - 0.5) * 2, 1.55) * (0.12 + layer * 0.025) : 0;
      const peak =
        Math.sin(u * Math.PI * (3 + layer) + phase1) * baseAmp * 0.55 +
        Math.sin(u * Math.PI * (7 + layer * 2) + phase2) * baseAmp * 0.3 +
        Math.cos(u * Math.PI * (15 + layer * 3) + phase3) * baseAmp * 0.15;
      pts.push({
        u,
        h: Math.max(0.015, 0.06 + peak + canyonDip),
        pine: layer >= 2 ? (rng() > 0.28 ? 0.012 + rng() * 0.016 : 0) : 0,
      });
    }
    ridgeProfiles.push(pts);
  }

  const clouds = [];
  for (let i = 0; i < 14; i++) {
    clouds.push({
      x: (rng() - 0.5) * 2.2,
      y: 0.08 + rng() * 0.34,
      w: 0.12 + rng() * 0.16,
      h: 0.026 + rng() * 0.032,
      speed: 0.002 + rng() * 0.004,
      puffs: 3 + Math.floor(rng() * 3),
    });
  }

  const canyonWalls = [];
  for (let i = 0; i < 28; i++) {
    const z = 140 + i * 165;
    const side = i % 2 === 0 ? -1 : 1;
    canyonWalls.push({
      x: side * (220 + rng() * 140),
      y: 0,
      z,
      width: 110 + rng() * 90,
      height: 115 + rng() * 130,
      side,
      trees: 4 + Math.floor(rng() * 5),
      lit: rng() * 0.4 + 0.6,
    });
  }

  const fires = [];
  const fireCount = sortie.fireCount;
  for (let i = 0; i < fireCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    fires.push({
      id: `fire-${i}`,
      x: side * (75 + rng() * 95),
      y: 12 + rng() * 24,
      z: 520 + i * 480 + rng() * 120,
      radius: 42 + rng() * 16,
      intensity: 100,
      maxIntensity: 100,
      extinguished: false,
      ringBonus: false,
      smokePhase: rng() * Math.PI * 2,
    });
  }

  const thermals = [];
  for (let i = 0; i < 6; i++) {
    thermals.push({
      id: `corridor-${i}`,
      x: (rng() - 0.5) * 160,
      y: 52 + rng() * 58,
      z: 380 + i * 520,
      radius: 36,
      cleared: false,
      updraft: 12 + rng() * 10,
    });
  }

  const waterPickups = [];
  for (let i = 0; i < 5; i++) {
    waterPickups.push({
      id: `buoy-${i}`,
      x: (rng() - 0.5) * 120,
      y: 14,
      z: 460 + i * 640,
      collected: false,
    });
  }

  const drones = [];
  for (let i = 0; i < sortie.droneCount; i++) {
    drones.push({
      id: `drone-${i}`,
      x: (rng() - 0.5) * 210,
      y: 48 + rng() * 68,
      z: 650 + i * 380 + rng() * 140,
      vx: (rng() - 0.5) * 22,
      vy: 0,
      vz: -32 - rng() * 18,
      hp: 40,
      maxHp: 40,
      alive: true,
      fireCooldown: 1.1 + rng() * 1.6,
      patrolPhase: rng() * Math.PI * 2,
      kind: i % 3 === 0 ? 'flare-heavy' : 'arson-scout',
    });
  }

  const boss = sortie.hasBoss
    ? {
        active: true,
        alive: true,
        name: 'EMBER RIG',
        x: 0,
        y: 86,
        z: 1850,
        vx: 0,
        vy: 0,
        hp: 420,
        maxHp: 420,
        phase: 0,
        ventTimer: 1.4,
        lockTimer: 0,
        lockTelegraph: 0,
        searchlightAngle: 0,
        vents: [
          { ox: -54, oy: 12, hp: 100 },
          { ox: 0, oy: 24, hp: 120 },
          { ox: 54, oy: 12, hp: 100 },
        ],
      }
    : null;

  const dock = {
    x: 0,
    y: 2,
    z: sortie.hasBoss ? 3400 : 2950,
    length: 340,
    width: 68,
    lanterns: 12,
    landed: false,
  };

  return {
    seed,
    sortie,
    biome,
    biomeIndex,
    ridgeProfiles,
    clouds,
    canyonWalls,
    fires,
    thermals,
    waterPickups,
    drones,
    boss,
    dock,
    windX: biome.crosswind,
    time: 0,
    lakeLevel: 0,
  };
}
