// VOLT BREAKER // PRISM ARENA — Pooled Particles, Shockwaves, Floating Callouts & Screen FX
// Renders crisp phosphor sparks, radial shockwave rings, trauma-decayed micro-shake, screen
// hit flashes, and high-contrast beveled combat score callouts readable even at 256px scale.

import { clamp } from '../core/arena-physics-and-rng.js';

export class ParticlesAndScreenFx {
  constructor() {
    this.reset();
  }

  reset() {
    this.particles = [];
    this.shockwaves = [];
    this.callouts = [];
    this.shakeTrauma = 0;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
    this.flashColor = null;
    this.flashAlpha = 0;
    this.shakePhase = 0;
  }

  addShake(intensity) {
    this.shakeTrauma = clamp(this.shakeTrauma + intensity, 0, 22);
  }

  triggerScreenFlash(color, alpha = 0.28) {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  spawnBurst(x, y, count, color, speed = 220, life = 0.36) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= 420) this.particles.shift();
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
      const spd = speed * (0.38 + Math.random() * 0.78);
      const maxLife = life * (0.65 + Math.random() * 0.55);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 1.8 + Math.random() * 2.8,
        color,
        life: maxLife,
        maxLife,
        drag: 0.92,
      });
    }
  }

  spawnSparkTrail(x, y, vx, vy, color, size = 2.4, life = 0.22) {
    if (this.particles.length >= 420) this.particles.shift();
    this.particles.push({
      x,
      y,
      vx,
      vy,
      size,
      color,
      life,
      maxLife: life,
      drag: 0.9,
    });
  }

  spawnShockwave(x, y, startRadius, endRadius, color, duration = 0.34, lineWidth = 3) {
    if (this.shockwaves.length >= 28) this.shockwaves.shift();
    this.shockwaves.push({
      x,
      y,
      startRadius,
      endRadius,
      radius: startRadius,
      color,
      life: duration,
      maxLife: duration,
      lineWidth,
    });
  }

  spawnCallout(x, y, text, color = '#ffe066', scale = 1.0, duration = 0.95) {
    if (this.callouts.length >= 22) this.callouts.shift();
    // Prevent overlapping callouts right on top of each other
    let adjustedY = y;
    for (let i = 0; i < this.callouts.length; i++) {
      const c = this.callouts[i];
      if (Math.abs(c.x - x) < 110 && Math.abs(c.y - adjustedY) < 26) {
        adjustedY -= 26;
      }
    }
    this.callouts.push({
      x: clamp(x, 120, 1128),
      y: clamp(adjustedY, 56, 580),
      text,
      color,
      scale,
      life: duration,
      maxLife: duration,
      vy: -36,
    });
  }

  update(dt) {
    // Trauma-based screen micro-shake
    this.shakePhase += dt * 52;
    if (this.shakeTrauma > 0.05) {
      this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 28);
      const amp = this.shakeTrauma * 0.65;
      this.shakeOffsetX = Math.sin(this.shakePhase * 1.3) * amp;
      this.shakeOffsetY = Math.cos(this.shakePhase * 1.9) * amp;
    } else {
      this.shakeTrauma = 0;
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;
    }

    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.45);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const progress = 1 - s.life / s.maxLife;
      const eased = 1 - Math.pow(1 - progress, 2.4);
      s.radius = s.startRadius + (s.endRadius - s.startRadius) * eased;
    }

    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.callouts.splice(i, 1);
        continue;
      }
      c.y += c.vy * dt;
      c.vy *= 0.94;
    }
  }

  renderWorldEffects(ctx) {
    // 1. Expanding Vector Shockwave Rings
    for (let i = 0; i < this.shockwaves.length; i++) {
      const s = this.shockwaves[i];
      const alpha = clamp(s.life / s.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = Math.max(1, s.lineWidth * alpha);
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Crisp Vector Spark Streaks
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = p.color;
      ctx.fillStyle = p.color;
      ctx.lineWidth = p.size * 0.85;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.032, p.y - p.vy * 0.032);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  renderCallouts(ctx) {
    for (let i = 0; i < this.callouts.length; i++) {
      const c = this.callouts[i];
      const ratio = clamp(c.life / c.maxLife, 0, 1);
      const alpha = ratio < 0.25 ? ratio / 0.25 : 1;
      const fontSize = Math.round(16 * c.scale);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${fontSize}px "Bahnschrift", "Cascadia Mono", Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const textWidth = ctx.measureText(c.text).width;
      const padX = 10;
      const boxW = textWidth + padX * 2;
      const boxH = fontSize + 10;

      // Dark chamfered telemetry plate ensures pop even when shrunk to 256px!
      ctx.fillStyle = 'rgba(6, 9, 18, 0.86)';
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 1.6;
      ctx.shadowColor = c.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.rect(c.x - boxW * 0.5, c.y - boxH * 0.5, boxW, boxH);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 6;
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y + 1);
      ctx.restore();
    }

    // Screen flash overlay
    if (this.flashAlpha > 0.01 && this.flashColor) {
      ctx.save();
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.restore();
    }
  }
}
