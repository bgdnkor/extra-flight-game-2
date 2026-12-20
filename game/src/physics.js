import { clamp } from './config.js';

export function updateFlightModel(aircraft, input, world, refitSet, dt, callbacks = {}) {
  const frame = aircraft.frame;
  const speedMult = refitSet.has('turbo-props') ? 1.12 : 1;
  const turnMult = refitSet.has('aileron-trim') ? 1.15 : 1;
  const coolMult = refitSet.has('heat-sink') ? 1.3 : 1;
  const scoopMult = refitSet.has('wide-scoop') ? 1.4 : 1;

  // Steering from keyboard + subtle mouse nudge
  const steerX = clamp((input.right ? 1 : 0) - (input.left ? 1 : 0) + input.mouseNudgeX * 0.45, -1, 1);
  const steerY = clamp((input.up ? 1 : 0) - (input.down ? 1 : 0) - input.mouseNudgeY * 0.35, -1, 1);

  const targetRoll = steerX * 0.72;
  const targetPitch = steerY * 0.52;
  aircraft.roll += (targetRoll - aircraft.roll) * Math.min(1, dt * 6.5 * turnMult);
  aircraft.pitch += (targetPitch - aircraft.pitch) * Math.min(1, dt * 5.8);

  // Heading changes with roll & lateral bank
  aircraft.heading += aircraft.roll * frame.turnRate * turnMult * dt * 0.85;
  aircraft.heading = ((aircraft.heading % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

  // Boost & thermal gauge
  aircraft.boosting = Boolean(input.boost && aircraft.boost > 2 && aircraft.thermal < 96);
  if (aircraft.boosting) {
    aircraft.boost = Math.max(0, aircraft.boost - dt * 26);
    aircraft.thermal = Math.min(100, aircraft.thermal + dt * 24);
  } else {
    aircraft.boost = Math.min(100, aircraft.boost + dt * 14 * coolMult);
    aircraft.thermal = Math.max(10, aircraft.thermal - dt * 18 * coolMult);
  }

  // Flaps & gear drag
  const drag = (aircraft.flapsDown ? 0.16 : 0) + (aircraft.gearDown ? 0.1 : 0);
  const maxSpd = frame.maxSpeed * speedMult * (1 - drag);
  const cruiseSpd = frame.cruiseSpeed * speedMult * (1 - drag * 0.7);
  const targetSpeed = aircraft.boosting ? maxSpd : cruiseSpd - aircraft.pitch * 32;
  aircraft.speed += (targetSpeed - aircraft.speed) * Math.min(1, dt * 3.2);
  aircraft.speed = clamp(aircraft.speed, 68, maxSpd + 16);

  // Stall warning when climbing steeply at low speed
  aircraft.stallWarning = aircraft.speed < 86 && aircraft.pitch > 0.22;

  // Lateral velocity + crosswind
  const bankLateral = Math.sin(aircraft.roll) * aircraft.speed * 0.82;
  const windDrift = world.windX * (aircraft.flapsDown ? 0.55 : 0.9);
  aircraft.vx = bankLateral + windDrift;

  // Vertical climb / dive
  const liftBonus = aircraft.flapsDown ? 10 : 0;
  aircraft.vy = Math.sin(aircraft.pitch) * aircraft.speed * 0.72 + (aircraft.stallWarning ? -18 : liftBonus * 0.15);

  aircraft.vz = aircraft.speed;
  aircraft.x = clamp(aircraft.x + aircraft.vx * dt, -260, 260);
  aircraft.y = clamp(aircraft.y + aircraft.vy * dt, 7, 240);
  aircraft.z += aircraft.vz * dt;

  // Lake-skimming water scoop
  aircraft.scooping = aircraft.y <= 15 && aircraft.speed >= 85 && aircraft.ammo < aircraft.ammoMax;
  if (aircraft.scooping) {
    aircraft.ammo = Math.min(aircraft.ammoMax, aircraft.ammo + dt * 34 * scoopMult);
    if (callbacks.onScoop) callbacks.onScoop(aircraft);
  }

  // Canyon wall glancing collision
  if (Math.abs(aircraft.x) > 246 && aircraft.y < 115) {
    applyAircraftDamage(aircraft, 14 * dt, callbacks.onDamage);
    aircraft.x = Math.sign(aircraft.x) * 244;
  }

  // Regenerate mist heat-shield slowly when not taking hits
  if (aircraft.hitFlash > 0) {
    aircraft.hitFlash = Math.max(0, aircraft.hitFlash - dt * 3.5);
  } else if (aircraft.shield < aircraft.shieldMax) {
    aircraft.shield = Math.min(aircraft.shieldMax, aircraft.shield + dt * 3.5);
  }

  aircraft.propPhase = (aircraft.propPhase + dt * (aircraft.boosting ? 36 : 24)) % (Math.PI * 2);
}

export function applyAircraftDamage(aircraft, amount, onDamage) {
  if (amount <= 0) return;
  let rem = amount;
  if (aircraft.shield > 0) {
    const absorbed = Math.min(aircraft.shield, rem);
    aircraft.shield -= absorbed;
    rem -= absorbed;
  }
  if (rem > 0) {
    aircraft.hull = Math.max(0, aircraft.hull - rem);
  }
  aircraft.hitFlash = 1;
  if (onDamage) onDamage(amount);
}

export function evaluateDockLanding(aircraft, world, refitSet) {
  const dock = world.dock;
  if (!dock || dock.landed) return null;
  const dz = Math.abs(aircraft.z - dock.z);
  const dx = Math.abs(aircraft.x - dock.x);
  const margin = refitSet.has('ils-optics') ? 1.3 : 1.0;

  if (dz < dock.length * 0.55 && dx < dock.width * 0.68 * margin && aircraft.y <= 22) {
    const aligned = dx < 22 * margin && Math.abs(aircraft.roll) < 0.25;
    const smooth = aircraft.speed < 145 && (aircraft.gearDown || aircraft.flapsDown);
    const grade = aligned && smooth ? 'PERFECT TOUCHDOWN' : aligned ? 'SAFE WATER LANDING' : 'ROUGH DOCKING';
    const bonus = aligned && smooth ? 1200 : aligned ? 800 : 450;
    dock.landed = true;
    return { grade, bonus };
  }
  return null;
}
