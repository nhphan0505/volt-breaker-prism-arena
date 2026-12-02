// VOLT BREAKER // PRISM ARENA — Player Magnetic Breaker Core Entity
// Same-frame zero-inertia controls, directional multi-tier Arc Bolts, invulnerable Phase-Dash
// with tether-severing blade, concentric Risk-Reward Graze Aura, and Overdrive EMP Pulse.

import { clamp, dist, normalizeVec, angleBetween } from '../core/arena-physics-and-rng.js';
import { SCORING_RULES } from '../config/arcade-rules-and-waves.js';

export class PlayerCore {
  constructor(bounds) {
    this.bounds = bounds;
    this.reset(bounds.centerX, bounds.centerY + 90);
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.prevX = x;
    this.prevY = y;
    this.vx = 0;
    this.vy = 0;
    this.aimAngle = -Math.PI * 0.5;
    this.moveAngle = -Math.PI * 0.5;
    this.visualSpin = 0;
    this.coreRadius = SCORING_RULES.playerCoreRadius;
    this.visualRadius = SCORING_RULES.playerVisualRadius;
    this.grazeRadius = SCORING_RULES.grazeRingRadius;

    // Movement tuning: instant same-frame snap with minimal drift
    this.maxSpeed = 405;
    this.dashSpeed = 960;
    this.dashDuration = 0.19;
    this.dashCooldownDuration = 0.82;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashDirX = 0;
    this.dashDirY = -1;
    this.dashGhosts = [];

    // Weapon state
    this.fireCooldown = 0;
    this.baseFireInterval = 0.105;
    this.bullets = [];
    this.muzzleFlashTimer = 0;

    // Risk-Reward Graze & Overdrive state
    this.overdrive = 0;
    this.overdrivePulseWave = null;
    this.grazeFlashTimer = 0;
    this.activeGrazeArcs = [];
    this.grazeCooldownMap = new Map();

    // Survival & invulnerability
    this.invulnTimer = 0;
    this.alive = true;
    this.hitFlashTimer = 0;
    this.thrusterPhase = 0;
  }

  isDashing() {
    return this.dashTimer > 0;
  }

  isInvulnerable() {
    return this.dashTimer > 0 || this.invulnTimer > 0;
  }

  canDash() {
    return this.dashCooldown <= 0 && this.dashTimer <= 0;
  }

  getDashChargeRatio() {
    if (this.dashTimer > 0) return 1;
    if (this.dashCooldown <= 0) return 1;
    return clamp(1 - this.dashCooldown / this.dashCooldownDuration, 0, 1);
  }

  addOverdrive(amount) {
    this.overdrive = clamp(this.overdrive + amount, 0, SCORING_RULES.overdriveMax);
  }

  refundDashCooldown(seconds) {
    this.dashCooldown = Math.max(0, this.dashCooldown - seconds);
  }

  triggerRespawnInvuln(duration) {
    this.invulnTimer = duration;
    this.hitFlashTimer = 0.35;
    this.dashTimer = 0;
    this.dashCooldown = 0;
  }

  canGrazeHazard(hazardId, nowSec) {
    const readyAt = this.grazeCooldownMap.get(hazardId) || 0;
    if (nowSec < readyAt) return false;
    this.grazeCooldownMap.set(hazardId, nowSec + SCORING_RULES.grazeCooldownPerHazard);
    if (this.grazeCooldownMap.size > 240) {
      for (const [k, t] of this.grazeCooldownMap) {
        if (t < nowSec) this.grazeCooldownMap.delete(k);
      }
    }
    return true;
  }

  registerGrazeVisual(hx, hy, color = '#ffe066') {
    this.grazeFlashTimer = 0.22;
    this.activeGrazeArcs.push({
      x1: this.x,
      y1: this.y,
      x2: hx,
      y2: hy,
      life: 0.16,
      maxLife: 0.16,
      color,
    });
    if (this.activeGrazeArcs.length > 16) {
      this.activeGrazeArcs.shift();
    }
  }

  update(input, dt, multiplier, fx, audio) {
    this.prevX = this.x;
    this.prevY = this.y;
    this.visualSpin += dt * (2.2 + multiplier * 0.35);
    this.thrusterPhase += dt * 24;

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.grazeFlashTimer > 0) this.grazeFlashTimer = Math.max(0, this.grazeFlashTimer - dt);
    if (this.muzzleFlashTimer > 0) this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);

    // Update aiming angle immediately on same frame
    if (input.aimX !== null && input.aimY !== null) {
      this.aimAngle = angleBetween(this.x, this.y, input.aimX, input.aimY);
    }

    // Trigger Phase-Dash on exact frame pressed
    if (input.dashPressed && this.canDash()) {
      let dx = input.moveX;
      let dy = input.moveY;
      if (Math.hypot(dx, dy) < 0.15) {
        dx = Math.cos(this.aimAngle);
        dy = Math.sin(this.aimAngle);
      }
      const dir = normalizeVec(dx, dy);
      this.dashDirX = dir.x;
      this.dashDirY = dir.y;
      this.dashTimer = this.dashDuration;
      this.dashCooldown = this.dashCooldownDuration;
      this.moveAngle = Math.atan2(dir.y, dir.x);
      fx.spawnShockwave(this.x, this.y, 12, 58, '#00f3ff', 0.22);
      fx.spawnBurst(this.x, this.y, 12, '#7ff9ff', 220, 0.24);
      audio.playDash();
    }

    // Movement integration (same-frame zero-lag feel)
    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      const speed = this.dashSpeed * (0.85 + 0.3 * (this.dashTimer / this.dashDuration));
      this.vx = this.dashDirX * speed;
      this.vy = this.dashDirY * speed;
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      this.dashGhosts.push({
        x: this.x,
        y: this.y,
        angle: this.aimAngle,
        life: 0.2,
        maxLife: 0.2,
      });
    } else {
      const moveLen = Math.hypot(input.moveX, input.moveY);
      if (moveLen > 0.05) {
        const nx = input.moveX / moveLen;
        const ny = input.moveY / moveLen;
        this.vx = nx * this.maxSpeed;
        this.vy = ny * this.maxSpeed;
        this.moveAngle = Math.atan2(ny, nx);
      } else {
        this.vx *= 0.45;
        this.vy *= 0.45;
        if (Math.abs(this.vx) < 4) this.vx = 0;
        if (Math.abs(this.vy) < 4) this.vy = 0;
      }
      this.x += this.vx * dt;
      this.y += this.vy * dt;
    }

    this.bounds.clampEntity(this, this.visualRadius + 4);

    // Update Dash Ghost afterimages
    for (let i = this.dashGhosts.length - 1; i >= 0; i--) {
      this.dashGhosts[i].life -= dt;
      if (this.dashGhosts[i].life <= 0) this.dashGhosts.splice(i, 1);
    }

    // Update Graze Lightning Arcs
    for (let i = this.activeGrazeArcs.length - 1; i >= 0; i--) {
      const arc = this.activeGrazeArcs[i];
      arc.x1 = this.x;
      arc.y1 = this.y;
      arc.life -= dt;
      if (arc.life <= 0) this.activeGrazeArcs.splice(i, 1);
    }

    // Trigger Overdrive EMP Pulse when charged to 100%
    let triggeredPulse = false;
    if (input.overdrivePressed && this.overdrive >= SCORING_RULES.overdriveMax && !this.overdrivePulseWave) {
      this.overdrive = 0;
      this.invulnTimer = Math.max(this.invulnTimer, 0.9);
      this.overdrivePulseWave = {
        x: this.x,
        y: this.y,
        radius: 20,
        maxRadius: SCORING_RULES.overdrivePulseRadius,
        life: 0.48,
        maxLife: 0.48,
        damagedIds: new Set(),
      };
      fx.addShake(11);
      fx.triggerScreenFlash('#00f3ff', 0.24);
      fx.spawnShockwave(this.x, this.y, 24, SCORING_RULES.overdrivePulseRadius, '#00f3ff', 0.46, 5);
      fx.spawnShockwave(this.x, this.y, 18, SCORING_RULES.overdrivePulseRadius * 0.78, '#ffe066', 0.36, 3);
      fx.spawnCallout(this.x, this.y - 44, 'OVERDRIVE PULSE!', '#00f3ff', 1.35);
      audio.playOverdrivePulse();
      triggeredPulse = true;
    }

    // Advance active Overdrive EMP ring
    if (this.overdrivePulseWave) {
      const wave = this.overdrivePulseWave;
      wave.life -= dt;
      const progress = 1 - Math.max(0, wave.life / wave.maxLife);
      wave.radius = 24 + (wave.maxRadius - 24) * (1 - Math.pow(1 - progress, 2.2));
      if (wave.life <= 0) {
        this.overdrivePulseWave = null;
      }
    }

    // Weapon firing (auto-fire enabled for pure arcade twin-stick flow)
    this.fireCooldown -= dt;
    if (input.firing && this.fireCooldown <= 0 && !this.isDashing()) {
      this.fireArcVolley(multiplier, audio);
    }

    // Advance player projectiles
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.prevX = b.x;
      b.prevY = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || this.bounds.isOutOfBounds(b.x, b.y, 18)) {
        this.bullets.splice(i, 1);
      }
    }

    return { triggeredPulse };
  }

  fireArcVolley(multiplier, audio) {
    const rateBoost = multiplier >= 6 ? 0.86 : multiplier >= 3 ? 0.93 : 1.0;
    this.fireCooldown = this.baseFireInterval * rateBoost;
    this.muzzleFlashTimer = 0.055;

    const dirX = Math.cos(this.aimAngle);
    const dirY = Math.sin(this.aimAngle);
    const perpX = -dirY;
    const perpY = dirX;
    const speed = 940;
    const noseX = this.x + dirX * 18;
    const noseY = this.y + dirY * 18;

    // Tier 1-3: Twin precision cyan bolts
    const lateral = 6.5;
    this.spawnBolt(noseX + perpX * lateral, noseY + perpY * lateral, this.aimAngle, speed, 8.5, '#00f3ff');
    this.spawnBolt(noseX - perpX * lateral, noseY - perpY * lateral, this.aimAngle, speed, 8.5, '#00f3ff');

    // Tier 4-8: High-Risk Center Gold Rail Bolt!
    if (multiplier >= 4) {
      this.spawnBolt(noseX + dirX * 4, noseY + dirY * 4, this.aimAngle, speed * 1.12, 9.5, '#ffe066');
    }

    // Tier 7-8: Outer flanking plasma arcs!
    if (multiplier >= 7) {
      this.spawnBolt(noseX, noseY, this.aimAngle - 0.13, speed * 0.96, 6.5, '#7ff9ff');
      this.spawnBolt(noseX, noseY, this.aimAngle + 0.13, speed * 0.96, 6.5, '#7ff9ff');
    }

    audio.playPlayerShot(multiplier);
  }

  spawnBolt(x, y, angle, speed, damage, color) {
    this.bullets.push({
      x,
      y,
      prevX: x,
      prevY: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      angle,
      radius: 4.5,
      damage,
      color,
      life: 1.4,
    });
  }

  isPointBlank(targetX, targetY) {
    return dist(this.x, this.y, targetX, targetY) <= SCORING_RULES.pointBlankRadius;
  }
}
