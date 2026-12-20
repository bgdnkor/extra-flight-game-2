import { getHorizonY, projectWorldToScreen } from './projection.js';

export function renderCanyonTerrain(ctx, world, camera, width, height) {
  const biome = world.biome;
  const horizonY = getHorizonY(camera, height);
  const rollTilt = -camera.roll * 0.24;

  ctx.save();
  ctx.translate(width * 0.5, horizonY);
  ctx.rotate(rollTilt);
  ctx.translate(-width * 0.5, -horizonY);

  drawSkyAndSun(ctx, biome, world, camera, width, height, horizonY);
  drawCloudStrata(ctx, world, biome, camera, width, height, horizonY);
  drawMountainRidges(ctx, world, biome, camera, width, height, horizonY);
  drawAlpineLake(ctx, world, biome, camera, width, height, horizonY);

  ctx.restore();

  drawCanyonWalls(ctx, world, biome, camera, width, height);
  drawFirefrontsAndSmoke(ctx, world, biome, camera, width, height);
  drawLakeDockRunway(ctx, world, biome, camera, width, height);
}

function drawSkyAndSun(ctx, biome, world, camera, width, height, horizonY) {
  const skyGrad = ctx.createLinearGradient(0, -height * 0.35, 0, horizonY + 18);
  skyGrad.addColorStop(0, biome.skyTop);
  skyGrad.addColorStop(0.45, biome.skyMid);
  skyGrad.addColorStop(0.82, biome.skyLow);
  skyGrad.addColorStop(1, biome.skyHorizon);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-width * 0.3, -height * 0.5, width * 1.6, horizonY + height * 0.55);

  const yawShift = ((camera.yaw % (Math.PI * 2)) / (Math.PI * 2)) * width * 0.6;
  const sunX = width * (0.5 + biome.sunAzimuth) - yawShift * 0.25;
  const sunY = horizonY - height * biome.sunElevation;

  const halo = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, height * 0.42);
  halo.addColorStop(0, biome.sunColor);
  halo.addColorStop(0.18, biome.sunGlow);
  halo.addColorStop(0.55, biome.ambientGlow);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(-width * 0.2, -height * 0.3, width * 1.4, horizonY + height * 0.45);

  if (!biome.isNight) {
    ctx.beginPath();
    ctx.arc(sunX, sunY, Math.max(18, height * 0.044), 0, Math.PI * 2);
    ctx.fillStyle = biome.sunColor;
    ctx.fill();
  } else {
    const horizonFire = ctx.createLinearGradient(0, horizonY - height * 0.14, 0, horizonY + 12);
    horizonFire.addColorStop(0, 'rgba(255, 86, 26, 0)');
    horizonFire.addColorStop(0.7, 'rgba(255, 96, 30, 0.32)');
    horizonFire.addColorStop(1, 'rgba(255, 146, 56, 0.55)');
    ctx.fillStyle = horizonFire;
    ctx.fillRect(-width * 0.2, horizonY - height * 0.14, width * 1.4, height * 0.18);
  }
}

function drawCloudStrata(ctx, world, biome, camera, width, height, horizonY) {
  const yawOffset = camera.yaw * 110;
  for (const c of world.clouds) {
    const cx = ((c.x * width - yawOffset + world.time * c.speed * width) % (width * 1.6) + width * 1.6) % (width * 1.6) - width * 0.3;
    const cy = horizonY - c.y * height * 0.85;
    const cw = c.w * width;
    const ch = c.h * height;

    for (let p = 0; p < c.puffs; p++) {
      const px = cx + (p - (c.puffs - 1) * 0.5) * cw * 0.3;
      const py = cy + Math.sin(p * 1.9) * ch * 0.18;
      const rx = cw * (0.42 + (p % 2) * 0.14);
      const ry = ch * (0.55 + (p % 3) * 0.14);

      ctx.save();
      ctx.translate(px, py);
      ctx.scale(1, ry / Math.max(1, rx));
      const grad = ctx.createRadialGradient(0, rx * 0.18, rx * 0.08, 0, 0, rx);
      grad.addColorStop(0, biome.smokeLit);
      grad.addColorStop(0.55, biome.smokeShade);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = biome.isNight ? 0.28 : 0.34;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}

function drawMountainRidges(ctx, world, biome, camera, width, height, horizonY) {
  const layerCount = world.ridgeProfiles.length;
  for (let l = 0; l < layerCount; l++) {
    const profile = world.ridgeProfiles[l];
    const parallax = 0.08 + l * 0.065;
    const shiftX = ((camera.x * parallax * 0.4 + camera.yaw * 140 * parallax) % width);
    const scaleH = height * (0.52 + l * 0.12);
    const baseOffset = horizonY + (l - 1) * 6;

    ctx.beginPath();
    ctx.moveTo(-width * 0.3, horizonY + 40);
    for (let i = 0; i < profile.length; i++) {
      const pt = profile[i];
      const sx = -width * 0.25 + pt.u * width * 1.5 - shiftX * 0.25;
      const sy = baseOffset - pt.h * scaleH;
      ctx.lineTo(sx, sy);
    }
    ctx.lineTo(width * 1.3, horizonY + 40);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, baseOffset - scaleH * 0.45, 0, horizonY + 20);
    grad.addColorStop(0, biome.ridgeLayers[l]);
    grad.addColorStop(1, l === layerCount - 1 ? biome.canyonWall : biome.ridgeLayers[Math.min(layerCount - 1, l + 1)]);
    ctx.fillStyle = grad;
    ctx.fill();

    if (l >= 2) {
      ctx.strokeStyle = biome.isNight ? 'rgba(255, 114, 48, 0.22)' : 'rgba(255, 204, 132, 0.2)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < profile.length; i++) {
        const pt = profile[i];
        const sx = -width * 0.25 + pt.u * width * 1.5 - shiftX * 0.25;
        const sy = baseOffset - pt.h * scaleH;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }

    if (l < layerCount - 1) {
      const haze = ctx.createLinearGradient(0, horizonY - 46 + l * 8, 0, horizonY + 14);
      haze.addColorStop(0, 'rgba(0,0,0,0)');
      haze.addColorStop(1, biome.hazeColor);
      ctx.fillStyle = haze;
      ctx.fillRect(-width * 0.3, horizonY - 46 + l * 8, width * 1.6, 62);
    }
  }
}

function drawAlpineLake(ctx, world, biome, camera, width, height, horizonY) {
  const lakeGrad = ctx.createLinearGradient(0, horizonY, 0, height * 1.2);
  lakeGrad.addColorStop(0, biome.waterTop);
  lakeGrad.addColorStop(0.42, biome.waterMid);
  lakeGrad.addColorStop(1, biome.waterDeep);
  ctx.fillStyle = lakeGrad;
  ctx.fillRect(-width * 0.3, horizonY, width * 1.6, height * 0.85);

  // Soft sunlit atmospheric mist band kissing the horizon water line
  const mistGrad = ctx.createLinearGradient(0, horizonY - 12, 0, horizonY + height * 0.09);
  mistGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  mistGrad.addColorStop(0.45, biome.hazeColor);
  mistGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(-width * 0.3, horizonY - 12, width * 1.6, height * 0.11);

  const sunX = width * (0.5 + biome.sunAzimuth * 0.85);
  const shimmerBands = 24;
  for (let i = 0; i < shimmerBands; i++) {
    const t = i / shimmerBands;
    const y = horizonY + Math.pow(t, 1.85) * (height - horizonY + 40);
    const wave = Math.sin(world.time * 2.8 + i * 1.7 + camera.z * 0.025) * (10 + t * 26);
    const bandW = (24 + t * 145) * (0.75 + 0.25 * Math.sin(i * 3.1 + world.time * 2));
    ctx.fillStyle = biome.waterHighlight;
    ctx.globalAlpha = (1 - t * 0.65) * (biome.isNight ? 0.28 : 0.34);
    ctx.fillRect(sunX - bandW * 0.5 + wave, y, bandW, 1.5 + t * 2.8);
  }

  for (let i = 0; i < 14; i++) {
    const t = (i + 0.5) / 14;
    const y = horizonY + Math.pow(t, 1.6) * (height - horizonY);
    ctx.strokeStyle = biome.isNight ? 'rgba(255, 130, 70, 0.12)' : 'rgba(255, 224, 174, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-width * 0.2, y);
    ctx.lineTo(width * 1.2, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawCanyonWalls(ctx, world, biome, camera, width, height) {
  const visible = [];
  for (const wall of world.canyonWalls) {
    const dz = wall.z - camera.z;
    if (dz > 35 && dz < 2200) visible.push(wall);
  }
  visible.sort((a, b) => b.z - a.z);

  for (const wall of visible) {
    const base = projectWorldToScreen(wall.x, 0, wall.z, camera, width, height);
    const top = projectWorldToScreen(wall.x, wall.height, wall.z, camera, width, height);
    if (!base || !top) continue;

    const wPx = wall.width * base.scale;
    const hPx = Math.max(8, base.y - top.y);
    const dir = wall.side;
    const fog = Math.min(0.75, Math.max(0, (base.depth - 360) / 1850));

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(base.x - dir * wPx * 0.55, base.y + 4);
    ctx.lineTo(base.x - dir * wPx * 0.28, top.y + hPx * 0.18);
    ctx.lineTo(base.x + dir * wPx * 0.15, top.y);
    ctx.lineTo(base.x + dir * wPx * 0.95, top.y + hPx * 0.24);
    ctx.lineTo(base.x + dir * wPx * 1.3, base.y + 8);
    ctx.closePath();

    const grad = ctx.createLinearGradient(base.x - dir * wPx * 0.5, top.y, base.x + dir * wPx, base.y);
    grad.addColorStop(0, biome.canyonLit);
    grad.addColorStop(0.55, biome.canyonWall);
    grad.addColorStop(1, biome.ridgeLayers[4]);
    ctx.fillStyle = grad;
    ctx.globalAlpha = 1 - fog * 0.45;
    ctx.fill();

    // Faceted sunlit ridge highlight
    ctx.beginPath();
    ctx.moveTo(base.x - dir * wPx * 0.55, base.y + 4);
    ctx.lineTo(base.x - dir * wPx * 0.28, top.y + hPx * 0.18);
    ctx.lineTo(base.x + dir * wPx * 0.15, top.y);
    ctx.lineTo(base.x - dir * wPx * 0.05, base.y + 4);
    ctx.closePath();
    ctx.fillStyle = biome.isNight ? 'rgba(255, 108, 46, 0.22)' : 'rgba(255, 198, 126, 0.28)';
    ctx.fill();

    // Multi-tiered evergreen pine silhouettes along the ridge crest
    const treeCount = wall.trees;
    for (let t = 0; t < treeCount; t++) {
      const frac = t / Math.max(1, treeCount - 1);
      const tx = base.x + dir * wPx * (-0.22 + frac * 0.72);
      const ty = top.y + hPx * (0.14 - Math.sin(frac * Math.PI) * 0.12);
      const th = Math.min(28, Math.max(5, hPx * 0.13));
      const tw = th * 0.36;
      ctx.fillStyle = biome.ridgeLayers[4];
      for (let tier = 0; tier < 2; tier++) {
        const yOff = tier * th * 0.36;
        const wTier = tw * (0.72 + tier * 0.34);
        ctx.beginPath();
        ctx.moveTo(tx, ty - th + yOff);
        ctx.lineTo(tx - wTier, ty - th * 0.35 + yOff + 4);
        ctx.lineTo(tx + wTier, ty - th * 0.35 + yOff + 4);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Soft water reflection & shoreline mist so cliff bases blend naturally into the lake
    const reflH = Math.min(64, hPx * 0.28);
    const reflGrad = ctx.createLinearGradient(0, base.y, 0, base.y + reflH);
    reflGrad.addColorStop(0, biome.isNight ? 'rgba(22, 16, 20, 0.52)' : 'rgba(26, 36, 42, 0.44)');
    reflGrad.addColorStop(1, 'rgba(18, 28, 34, 0)');
    ctx.fillStyle = reflGrad;
    ctx.beginPath();
    ctx.moveTo(base.x - dir * wPx * 0.55, base.y + 3);
    ctx.lineTo(base.x + dir * wPx * 1.3, base.y + 6);
    ctx.lineTo(base.x + dir * wPx * 1.15, base.y + reflH);
    ctx.lineTo(base.x - dir * wPx * 0.45, base.y + reflH);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = biome.isNight ? 'rgba(255, 136, 68, 0.22)' : 'rgba(246, 224, 188, 0.24)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(base.x - dir * wPx * 0.55, base.y + 4);
    ctx.lineTo(base.x + dir * wPx * 1.28, base.y + 6);
    ctx.stroke();
    ctx.restore();
  }
}

function drawFirefrontsAndSmoke(ctx, world, biome, camera, width, height) {
  const ordered = [...world.fires].sort((a, b) => b.z - a.z);
  for (const fire of ordered) {
    const p = projectWorldToScreen(fire.x, fire.y, fire.z, camera, width, height);
    if (!p || p.depth > 2200) continue;
    const rad = Math.max(8, fire.radius * p.scale);
    const ratio = fire.intensity / fire.maxIntensity;

    // Water reflection of the fire
    if (!fire.extinguished && ratio > 0.05) {
      const refl = projectWorldToScreen(fire.x, 0, fire.z, camera, width, height);
      if (refl) {
        const rg = ctx.createLinearGradient(refl.x, refl.y, refl.x, refl.y + rad * 2.2);
        rg.addColorStop(0, `rgba(255, 148, 48, ${0.42 * ratio})`);
        rg.addColorStop(1, 'rgba(255, 82, 24, 0)');
        ctx.fillStyle = rg;
        ctx.fillRect(refl.x - rad * 0.55, refl.y, rad * 1.1, rad * 2.2);
      }
    }

    // Rising billowy smoke column
    const puffCount = fire.extinguished ? 3 : 6;
    for (let s = 0; s < puffCount; s++) {
      const lift = (s + 0.5) * rad * 0.58;
      const drift = Math.sin(world.time * 1.4 + fire.smokePhase + s) * rad * 0.24 + world.windX * s * 0.45 * p.scale;
      const sx = p.x + drift;
      const sy = p.y - lift;
      const sr = rad * (0.42 + s * 0.17);
      const sg = ctx.createRadialGradient(sx, sy + sr * 0.3, sr * 0.1, sx, sy, sr);
      if (fire.extinguished) {
        sg.addColorStop(0, 'rgba(220, 240, 248, 0.36)');
        sg.addColorStop(1, 'rgba(180, 210, 224, 0)');
      } else {
        sg.addColorStop(0, s < 2 ? 'rgba(255, 138, 54, 0.44)' : biome.smokeLit);
        sg.addColorStop(0.6, biome.smokeShade);
        sg.addColorStop(1, 'rgba(28, 22, 26, 0)');
      }
      ctx.globalAlpha = fire.extinguished ? 0.45 : 0.62 - s * 0.06;
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (fire.extinguished || ratio <= 0.02) continue;

    // Crisp flame tongues + hot core
    const tongues = 5;
    for (let t = 0; t < tongues; t++) {
      const ox = (t - 2) * rad * 0.28;
      const flicker = 0.8 + 0.35 * Math.sin(world.time * 11 + t * 2.3 + fire.smokePhase);
      const fh = rad * (0.8 + (t % 2) * 0.35) * ratio * flicker;
      const fw = rad * 0.24;

      ctx.beginPath();
      ctx.moveTo(p.x + ox - fw, p.y + rad * 0.12);
      ctx.quadraticCurveTo(p.x + ox - fw * 0.3, p.y - fh * 0.55, p.x + ox, p.y - fh);
      ctx.quadraticCurveTo(p.x + ox + fw * 0.3, p.y - fh * 0.55, p.x + ox + fw, p.y + rad * 0.12);
      ctx.closePath();
      ctx.fillStyle = t % 2 === 0 ? '#ff6a22' : '#ff9b2e';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(p.x + ox - fw * 0.45, p.y + rad * 0.06);
      ctx.lineTo(p.x + ox, p.y - fh * 0.58);
      ctx.lineTo(p.x + ox + fw * 0.45, p.y + rad * 0.06);
      ctx.closePath();
      ctx.fillStyle = '#fff1b3';
      ctx.fill();
    }

    // Subtle fire intensity bar only when reasonably close
    if (p.depth < 1050) {
      const bw = Math.min(54, Math.max(24, rad * 1.1));
      ctx.fillStyle = 'rgba(18, 12, 14, 0.55)';
      ctx.fillRect(p.x - bw * 0.5, p.y + rad * 0.28, bw, 4);
      ctx.fillStyle = '#ff7b2e';
      ctx.fillRect(p.x - bw * 0.5, p.y + rad * 0.28, bw * ratio, 4);
    }
  }
}

function drawLakeDockRunway(ctx, world, biome, camera, width, height) {
  const dock = world.dock;
  if (!dock) return;
  const nearZ = Math.max(camera.z + 25, dock.z - dock.length * 0.5);
  const farZ = dock.z + dock.length * 0.5;
  if (farZ <= camera.z + 20 || nearZ - camera.z > 2400) return;

  const nl = projectWorldToScreen(dock.x - dock.width * 0.5, dock.y, nearZ, camera, width, height);
  const nr = projectWorldToScreen(dock.x + dock.width * 0.5, dock.y, nearZ, camera, width, height);
  const fl = projectWorldToScreen(dock.x - dock.width * 0.5, dock.y, farZ, camera, width, height);
  const fr = projectWorldToScreen(dock.x + dock.width * 0.5, dock.y, farZ, camera, width, height);
  if (!nl || !nr || !fl || !fr) return;

  // Floating timber deck
  ctx.beginPath();
  ctx.moveTo(nl.x, nl.y);
  ctx.lineTo(nr.x, nr.y);
  ctx.lineTo(fr.x, fr.y);
  ctx.lineTo(fl.x, fl.y);
  ctx.closePath();
  const deckGrad = ctx.createLinearGradient(0, fl.y, 0, nl.y);
  deckGrad.addColorStop(0, '#5a3c28');
  deckGrad.addColorStop(1, '#3c261a');
  ctx.fillStyle = deckGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 206, 132, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Centerline guide dashes
  ctx.strokeStyle = 'rgba(255, 232, 180, 0.72)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo((nl.x + nr.x) * 0.5, (nl.y + nr.y) * 0.5);
  ctx.lineTo((fl.x + fr.x) * 0.5, (fl.y + fr.y) * 0.5);
  ctx.stroke();
  ctx.setLineDash([]);

  // Warm dock lanterns + water reflections
  const count = 8;
  for (let i = 0; i <= count; i++) {
    const z = nearZ + (farZ - nearZ) * (i / count);
    for (const side of [-1, 1]) {
      const lp = projectWorldToScreen(dock.x + side * (dock.width * 0.5 + 4), dock.y + 4, z, camera, width, height);
      if (!lp) continue;
      const r = Math.max(2.2, 6 * lp.scale);
      const glow = ctx.createRadialGradient(lp.x, lp.y, 0.5, lp.x, lp.y, r * 3.5);
      glow.addColorStop(0, '#fff2bd');
      glow.addColorStop(0.35, 'rgba(255, 184, 76, 0.7)');
      glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lp.x, lp.y, r * 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff6d1';
      ctx.beginPath();
      ctx.arc(lp.x, lp.y, r * 0.65, 0, Math.PI * 2);
      ctx.fill();

      // Reflection streak on lake
      ctx.fillStyle = 'rgba(255, 194, 92, 0.25)';
      ctx.fillRect(lp.x - r * 0.45, lp.y + r, r * 0.9, r * 4.5);
    }
  }
}
