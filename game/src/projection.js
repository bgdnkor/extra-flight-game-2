export function createCameraState() {
  return {
    x: 0,
    y: 72,
    z: 0,
    pitch: 0,
    roll: 0,
    yaw: 0,
    fov: 540,
    mode: 'chase',
    shake: 0,
  };
}

export function updateCameraFromAircraft(camera, aircraft, dt) {
  const isCockpit = camera.mode === 'cockpit';
  const targetX = aircraft.x + (isCockpit ? 0 : Math.sin(aircraft.roll) * 14);
  const targetY = aircraft.y + (isCockpit ? 3.5 : 15 - aircraft.pitch * 18);
  const targetZ = aircraft.z + (isCockpit ? 8 : -78);

  const follow = Math.min(1, dt * 8.5);
  camera.x += (targetX - camera.x) * follow;
  camera.y += (targetY - camera.y) * follow;
  camera.z += (targetZ - camera.z) * follow;
  camera.pitch += (aircraft.pitch * (isCockpit ? 0.95 : 0.55) - camera.pitch) * follow;
  camera.roll += (aircraft.roll * (isCockpit ? 0.85 : 0.42) - camera.roll) * follow;
  camera.yaw = aircraft.heading;
  camera.shake = Math.max(0, camera.shake - dt * 2.8);
}

export function getHorizonY(camera, height) {
  const pitchOffset = Math.tan(camera.pitch) * height * 0.56;
  return height * 0.46 + pitchOffset;
}

export function projectWorldToScreen(wx, wy, wz, camera, width, height) {
  const dx = wx - camera.x;
  const dy = wy - camera.y;
  const dz = wz - camera.z;
  if (dz <= 4) return null;

  const cosR = Math.cos(-camera.roll * 0.45);
  const sinR = Math.sin(-camera.roll * 0.45);
  const rx = dx * cosR - dy * sinR;
  const ry = dx * sinR + dy * cosR;

  const focal = (camera.fov / 720) * height;
  const scale = focal / dz;
  const horizonY = getHorizonY(camera, height);

  const sx = width * 0.5 + rx * scale;
  const sy = horizonY - ry * scale;
  return { x: sx, y: sy, scale, depth: dz };
}

export function projectWaterReflection(wx, wy, wz, camera, width, height) {
  return projectWorldToScreen(wx, -Math.max(2, wy), wz, camera, width, height);
}
