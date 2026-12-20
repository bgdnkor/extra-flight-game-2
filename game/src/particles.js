import { projectWorldToScreen } from './projection.js';

export function createParticleSystem() {
  const items = [];
  const popups = [];

  function spawnEmbers(x, y, z, count = 6) {
    for (let i = 0; i < count; i++) {
      items.push({
        kind: 'ember',
        x: x + (Math.random() - 0.5) * 28,
        y: y + Math.random() * 12,
        z: z + (Math.random() - 0.5) * 28,
        vx: (Math.random() - 0.5) * 26,
        vy: 18 + Math.random() * 34,
        vz: (Math.random() - 0.5) * 18,
        life: 0.9 + Math.random() * 1.1,
        maxLife: 2.0,
        size: 2.2 + Math.random() * 2.4,
      });
    }
  }

  function spawnSteam(x, y, z, count = 8) {
    for (let i = 0; i < count; i++) {
      items.push({
        kind: 'steam',
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 10,
        z: z + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 32,
        vy: 14 + Math.random() * 26,
        vz: (Math.random() - 0.5) * 24,
        life: 0.65 + Math.random() * 0.55,
        maxLife: 1.2,
        size: 6 + Math.random() * 8,
      });
    }
  }

  function spawnExplosion(x, y, z, power = 1) {
    // Crisp shockwave ring + hot core + radial spark streaks (never blurry orange blobs)
    items.push({
      kind: 'shockwave',
      x,
      y,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0.42,
      maxLife: 0.42,
      size: 28 * power,
    });
    const sparkCount = Math.round(14 * power);
    for (let i = 0; i < sparkCount; i++) {
      const a = (i / sparkCount) * Math.PI * 2 + Math.random() * 0.25;
      const spd = (48 + Math.random() * 75) * power;
      items.push({
        kind: 'spark',
        x,
        y,
        z,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.8,
        vz: (Math.random() - 0.5) * spd * 0.6,
        life: 0.36 + Math.random() * 0.24,
        maxLife: 0.6,
        size: 3.5 * power,
      });
    }
  }

  function spawnScorePopup(x, y, z, text, color = '#ffe599') {
    popups.push({ x, y, z, text, color, life: 1.35, maxLife: 1.35 });
  }

  function update(dt) {
    for (let i = items.length - 1; i >= 0; i--) {
      const p = items[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.life -= dt;
      if (p.life <= 0) items.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y += 18 * dt;
      pop.life -= dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }
  }

  function render(ctx, camera, width, height) {
    for (const p of items) {
      const sp = projectWorldToScreen(p.x, p.y, p.z, camera, width, height);
      if (!sp || sp.depth > 1800) continue;
      const t = Math.max(0, p.life / p.maxLife);

      if (p.kind === 'ember') {
        const sz = Math.min(4.8, Math.max(1.6, p.size * sp.scale * 1.35));
        ctx.fillStyle = `rgba(255, 198, 96, ${t})`;
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y, sz * 0.55, sz * 1.35, -0.25, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'steam') {
        const r = Math.max(3, p.size * sp.scale * (1.8 - t * 0.7));
        ctx.fillStyle = `rgba(222, 246, 255, ${t * 0.52})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'shockwave') {
        const r = Math.max(8, p.size * sp.scale * (1.9 - t * 1.4) * 3.5);
        ctx.strokeStyle = `rgba(255, 244, 198, ${t})`;
        ctx.lineWidth = Math.max(1.5, 4 * t);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
        ctx.stroke();
        if (t > 0.45) {
          ctx.fillStyle = `rgba(255, 250, 224, ${(t - 0.45) * 1.6})`;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, r * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (p.kind === 'spark') {
        const tail = projectWorldToScreen(p.x - p.vx * 0.05, p.y - p.vy * 0.05, p.z - p.vz * 0.05, camera, width, height);
        if (!tail) continue;
        ctx.strokeStyle = t > 0.5 ? '#fff6c7' : `rgba(255, 128, 42, ${t * 1.4})`;
        ctx.lineWidth = Math.max(1.4, 2.8 * t);
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        ctx.lineTo(sp.x, sp.y);
        ctx.stroke();
      }
    }

    ctx.save();
    ctx.font = '700 13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    for (const pop of popups) {
      const sp = projectWorldToScreen(pop.x, pop.y, pop.z, camera, width, height);
      if (!sp) continue;
      ctx.globalAlpha = Math.min(1, pop.life / 0.5);
      ctx.fillStyle = 'rgba(18, 12, 12, 0.72)';
      ctx.fillText(pop.text, sp.x + 1, sp.y + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, sp.x, sp.y);
    }
    ctx.restore();
  }

  return { items, popups, spawnEmbers, spawnSteam, spawnExplosion, spawnScorePopup, update, render };
}
