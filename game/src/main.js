import { AIRFRAMES, BIOMES, DIFFICULTIES, SORTIES } from './config.js';
import { createAircraftState } from './aircraft.js';
import { updateArsonDrones, updateEmberRigBoss, updateEnemyProjectiles } from './ai.js';
import { createAudioEngine } from './audio.js';
import { resolveWaterDrop, updateWorldEntities } from './entities.js';
import { createInputController } from './input.js';
import { createParticleSystem } from './particles.js';
import { evaluateDockLanding, updateFlightModel } from './physics.js';
import { createCameraState, updateCameraFromAircraft } from './projection.js';
import { renderFrame } from './renderer.js';
import { applyDeterministicShot, parseShotParams } from './shots.js';
import { createWeaponSystem, fireExtinguisherRocket, fireRetardantSalvo, updateProjectiles } from './weapons.js';
import { buildCanyonWorld } from './world.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const audio = createAudioEngine();
const particles = createParticleSystem();
const weapons = createWeaponSystem();
const { shot: initialShot, seed: initialSeed } = parseShotParams();

const state = {
  screen: 'title',
  seed: initialSeed,
  sortieIndex: 0,
  selectedAirframe: 0,
  selectedBiome: 0,
  selectedDifficulty: 1,
  difficulty: DIFFICULTIES[1],
  refits: new Set(),
  hangarOpen: false,
  paused: false,
  score: 0,
  firesOut: 0,
  ringsCleared: 0,
  enemiesDown: 0,
  landingGrade: '',
  endReason: '',
  world: buildCanyonWorld(initialSeed, 0, 0),
  aircraft: createAircraftState(0, new Set()),
  camera: createCameraState(),
  weapons,
  particles,
  audio,
  uiButtons: [],
  staticShotMode: false,
};

function startSortie(sortieIdx = state.sortieIndex, biomeOverride = state.selectedBiome) {
  state.sortieIndex = sortieIdx % SORTIES.length;
  state.difficulty = DIFFICULTIES[state.selectedDifficulty] || DIFFICULTIES[1];
  state.world = buildCanyonWorld(state.seed, state.sortieIndex, biomeOverride);
  state.aircraft = createAircraftState(state.selectedAirframe, state.refits);
  state.camera = createCameraState();
  state.weapons.cannonShots.length = 0;
  state.weapons.rockets.length = 0;
  state.weapons.enemyShots.length = 0;
  state.particles.items.length = 0;
  state.particles.popups.length = 0;
  state.score = 0;
  state.firesOut = 0;
  state.ringsCleared = 0;
  state.enemiesDown = 0;
  state.landingGrade = '';
  state.endReason = '';
  state.paused = false;
  state.hangarOpen = false;
  state.screen = 'play';
  state.staticShotMode = false;
  updateCameraFromAircraft(state.camera, state.aircraft, 1);
  audio.playUiClick();
}

function returnToTitle() {
  state.screen = 'title';
  state.paused = false;
  state.hangarOpen = false;
  state.world = buildCanyonWorld(state.seed, 0, state.selectedBiome);
  state.aircraft = createAircraftState(state.selectedAirframe, state.refits);
  state.aircraft.roll = -0.22;
  state.aircraft.pitch = 0.05;
  state.camera = createCameraState();
  updateCameraFromAircraft(state.camera, state.aircraft, 1);
  audio.playUiClick();
}

function handleUiButton(id) {
  if (id === 'start-game') {
    startSortie(state.sortieIndex, state.selectedBiome);
  } else if (id === 'cycle-airframe') {
    state.selectedAirframe = (state.selectedAirframe + 1) % AIRFRAMES.length;
    state.aircraft = createAircraftState(state.selectedAirframe, state.refits);
    state.aircraft.roll = -0.22;
    audio.playUiClick();
  } else if (id === 'cycle-biome') {
    state.selectedBiome = (state.selectedBiome + 1) % BIOMES.length;
    state.world = buildCanyonWorld(state.seed, 0, state.selectedBiome);
    audio.playUiClick();
  } else if (id === 'cycle-diff') {
    state.selectedDifficulty = (state.selectedDifficulty + 1) % DIFFICULTIES.length;
    state.difficulty = DIFFICULTIES[state.selectedDifficulty];
    audio.playUiClick();
  } else if (id === 'toggle-hangar') {
    state.hangarOpen = !state.hangarOpen;
    audio.playUiClick();
  } else if (id.startsWith('refit:')) {
    const rid = id.slice(6);
    if (state.refits.has(rid)) state.refits.delete(rid);
    else state.refits.add(rid);
    audio.playUiClick();
  } else if (id === 'next-sortie') {
    const nextIdx = (state.sortieIndex + 1) % SORTIES.length;
    startSortie(nextIdx, SORTIES[nextIdx].biomeIndex);
  } else if (id === 'restart-game') {
    startSortie(state.sortieIndex, state.world.biomeIndex);
  } else if (id === 'go-title') {
    returnToTitle();
  }
}

const input = createInputController(canvas, {
  isTitle: () => state.screen === 'title',
  onAnyGesture: () => audio.unlock(),
  onSpaceOrEnter: () => {
    if (state.screen === 'title') startSortie(state.sortieIndex, state.selectedBiome);
    else if (state.screen === 'victory') handleUiButton('next-sortie');
    else if (state.screen === 'defeat') handleUiButton('restart-game');
  },
  onRocket: () => {
    if (state.screen === 'play' && !state.paused) {
      fireExtinguisherRocket(state.weapons, state.aircraft, state.world, state);
    }
  },
  onToggleCamera: () => {
    if (state.screen === 'play') {
      state.camera.mode = state.camera.mode === 'chase' ? 'cockpit' : 'chase';
      audio.playUiClick();
    }
  },
  onToggleGear: () => {
    if (state.screen === 'play') {
      state.aircraft.gearDown = !state.aircraft.gearDown;
      audio.playUiClick();
    }
  },
  onToggleFlaps: () => {
    if (state.screen === 'play') {
      state.aircraft.flapsDown = !state.aircraft.flapsDown;
      audio.playUiClick();
    }
  },
  onToggleHangar: () => {
    if (state.screen === 'title') {
      state.hangarOpen = !state.hangarOpen;
      audio.playUiClick();
    }
  },
  onTogglePause: () => {
    if (state.screen === 'play') {
      state.paused = !state.paused;
      audio.playUiClick();
    }
  },
  onToggleMute: () => {
    audio.toggleMute();
  },
  onRestart: () => {
    if (state.screen !== 'title') startSortie(state.sortieIndex, state.world.biomeIndex);
  },
  onTitle: () => {
    returnToTitle();
  },
  onCanvasClick: (cx, cy) => {
    for (let i = state.uiButtons.length - 1; i >= 0; i--) {
      const b = state.uiButtons[i];
      if (cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h) {
        handleUiButton(b.id);
        return true;
      }
    }
    return false;
  },
});

function resizeCanvas() {
  const w = Math.max(320, window.innerWidth);
  const h = Math.max(240, window.innerHeight);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}

function stepSimulation(dt) {
  state.world.time += dt;

  if (state.screen === 'title') {
    state.aircraft.propPhase = (state.aircraft.propPhase + dt * 20) % (Math.PI * 2);
    state.aircraft.roll = -0.22 + Math.sin(state.world.time * 0.9) * 0.06;
    state.aircraft.z += 28 * dt;
    updateCameraFromAircraft(state.camera, state.aircraft, dt);
    audio.updatePropHum(90, false);
    return;
  }

  if (state.screen !== 'play' || state.paused) {
    audio.updatePropHum(0, false);
    return;
  }

  state.aircraft.droppingWater = false;
  updateFlightModel(state.aircraft, input, state.world, state.refits, dt, {
    onScoop: () => {
      if (Math.random() < 0.4) particles.spawnSteam(state.aircraft.x, 8, state.aircraft.z - 12, 2);
    },
    onDamage: () => {
      state.camera.shake = 0.5;
    },
  });

  if (input.fire) {
    fireRetardantSalvo(state.weapons, state.aircraft, state);
    resolveWaterDrop(state.aircraft, state.world, state.particles, state, dt);
  }

  updateWorldEntities(state.world, state.aircraft, state.particles, state, dt);
  updateArsonDrones(state.world, state.aircraft, state.weapons, state.particles, state, dt);
  updateEmberRigBoss(state.world, state.aircraft, state.weapons, state.particles, state, dt);
  updateProjectiles(state.weapons, state.world, state.aircraft, state.particles, state, dt);
  updateEnemyProjectiles(state.weapons, state.aircraft, state.particles, state, dt);
  state.particles.update(dt);
  updateCameraFromAircraft(state.camera, state.aircraft, dt);
  audio.updatePropHum(state.aircraft.speed, true);

  // Ambient rising canyon embers
  if (Math.random() < (state.world.biome.isNight ? 0.55 : 0.2)) {
    particles.spawnEmbers(state.aircraft.x + (Math.random() - 0.5) * 320, 12, state.aircraft.z + 240 + Math.random() * 480, 1);
  }

  // Victory / Defeat checks
  if (state.aircraft.hull <= 0) {
    state.screen = 'defeat';
    state.endReason = 'Airframe hull lost in canyon firestorm';
    audio.playExplosion(1.1);
  } else if (!state.world.sortie.freeFlight) {
    const landing = evaluateDockLanding(state.aircraft, state.world, state.refits);
    const bossDone = !state.world.boss || !state.world.boss.alive;
    if (landing && bossDone) {
      state.landingGrade = landing.grade;
      state.score += landing.bonus;
      state.endReason = `${state.world.sortie.title} — Dock Secured`;
      state.screen = 'victory';
      audio.playDouseChime();
    } else if (state.aircraft.z > state.world.dock.z + 260 && bossDone) {
      state.endReason = `${state.world.sortie.title} — Sector Cleared`;
      state.screen = 'victory';
      audio.playDouseChime();
    }
  }
}

function getPublicState() {
  return {
    screen: state.screen,
    score: Math.round(state.score),
    hull: Math.round(state.aircraft.hull),
    shield: Math.round(state.aircraft.shield),
    altitude: Math.round(state.aircraft.y),
    speed: Math.round(state.aircraft.speed),
    heading: Math.round(((state.aircraft.heading * 180) / Math.PI + 360) % 360),
    boost: Math.round(state.aircraft.boost),
    ammo: Math.round(state.aircraft.ammo),
    missiles: state.aircraft.missiles,
    ringsCleared: state.ringsCleared,
    enemiesDown: state.enemiesDown,
    paused: state.paused,
    muted: audio.muted,
  };
}

window.__VALKYRIE__ = { getState: getPublicState };

resizeCanvas();
window.addEventListener('resize', resizeCanvas);

if (initialShot && applyDeterministicShot(state, initialShot, initialSeed)) {
  state.staticShotMode = true;
  renderFrame(ctx, state, canvas.width, canvas.height);
} else {
  returnToTitle();
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;
  resizeCanvas();
  if (!state.staticShotMode) {
    stepSimulation(dt);
  }
  renderFrame(ctx, state, canvas.width, canvas.height);
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
