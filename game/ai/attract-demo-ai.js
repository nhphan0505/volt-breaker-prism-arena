// VOLT BREAKER // PRISM ARENA — Live Arcade Attract-Mode Autonomous Pilot AI
// Drives the live background combat showcase on the Title screen: evaluates danger vectors,
// deliberately skims bullets inside the Graze Ring, severs live tethers, and fires Overdrive.

import { clamp, dist, normalizeVec, pointToSegmentClosest } from '../core/arena-physics-and-rng.js';
import { SCORING_RULES } from '../config/arcade-rules-and-waves.js';

export class AttractDemoPilot {
  constructor() {
    this.aimX = 632;
    this.aimY = 328;
    this.orbitDir = 1;
    this.orbitSwitchTimer = 2.8;
    this.dashCooldownHold = 0;
  }

  reset() {
    this.aimX = 632;
    this.aimY = 328;
    this.orbitDir = 1;
    this.orbitSwitchTimer = 2.4;
    this.dashCooldownHold = 0;
  }

  computeInput(world, dt) {
    const player = world.player;
    const bounds = world.bounds;
    const boss = world.bossController && world.bossController.boss;
    this.orbitSwitchTimer -= dt;
    if (this.orbitSwitchTimer <= 0) {
      this.orbitDir *= -1;
      this.orbitSwitchTimer = 2.1 + world.rng.next() * 2.2;
    }
    if (this.dashCooldownHold > 0) this.dashCooldownHold -= dt;

    let steerX = 0;
    let steerY = 0;
    let wantDash = false;
    let wantOverdrive = false;
    let nearbyDangerBullets = 0;

    const toCenterX = bounds.centerX - player.x;
    const toCenterY = bounds.centerY - player.y;
    const centerDist = Math.hypot(toCenterX, toCenterY);
    if (centerDist > 120) {
      steerX += (toCenterX / centerDist) * 0.55;
      steerY += (toCenterY / centerDist) * 0.55;
    }

    const margin = 90;
    if (player.x < bounds.left + margin) steerX += 1.6;
    if (player.x > bounds.right - margin) steerX -= 1.6;
    if (player.y < bounds.top + margin) steerY += 1.6;
    if (player.y > bounds.bottom - margin) steerY -= 1.6;

    const bullets = world.squadrons.enemyBullets;
    for (let i = 0; i < bullets.length; i++) {
      const b = bullets[i];
      const dx = player.x - b.x;
      const dy = player.y - b.y;
      const d = Math.hypot(dx, dy);
      if (d > 190) continue;

      const futureX = b.x + b.vx * 0.22;
      const futureY = b.y + b.vy * 0.22;
      const closest = pointToSegmentClosest(player.x, player.y, b.x, b.y, futureX, futureY);
      const predDist = Math.sqrt(closest.distSq);
      if (d < 130) nearbyDangerBullets++;

      if (predDist < 44) {
        const away = normalizeVec(player.x - closest.x, player.y - closest.y);
        const weight = clamp((50 - predDist) / 22, 0.8, 3.8);
        steerX += away.x * weight;
        steerY += away.y * weight;
        if (predDist < 24 && d < 60 && player.canDash() && this.dashCooldownHold <= 0) {
          wantDash = true;
          this.dashCooldownHold = 0.5;
        }
      } else if (d > SCORING_RULES.grazeRingRadius * 0.72 && d < 115) {
        const tangentX = (-dy / Math.max(1, d)) * this.orbitDir;
        const tangentY = (dx / Math.max(1, d)) * this.orbitDir;
        steerX += tangentX * 0.35;
        steerY += tangentY * 0.35;
      }
    }

    const telegraphs = world.squadrons.activeTelegraphs;
    for (let i = 0; i < telegraphs.length; i++) {
      const t = telegraphs[i];
      const cl = pointToSegmentClosest(player.x, player.y, t.ax, t.ay, t.bx, t.by);
      const td = Math.sqrt(cl.distSq);
      if (td < 64) {
        const away = normalizeVec(player.x - cl.x, player.y - cl.y);
        steerX += away.x * 3.4;
        steerY += away.y * 3.4;
        if (td < 28 && t.progress > 0.72 && player.canDash() && this.dashCooldownHold <= 0) {
          wantDash = true;
          this.dashCooldownHold = 0.55;
        }
      }
    }

    if (boss && boss.alive) {
      for (let i = 0; i < boss.beams.length; i++) {
        const bm = boss.beams[i];
        const cl = pointToSegmentClosest(player.x, player.y, bm.ax, bm.ay, bm.bx, bm.by);
        const bd = Math.sqrt(cl.distSq);
        if (bd < 80) {
          const away = normalizeVec(player.x - cl.x, player.y - cl.y);
          steerX += away.x * 3.8;
          steerY += away.y * 3.8;
          if (bd < 36 && bm.active && player.canDash() && this.dashCooldownHold <= 0) {
            wantDash = true;
            this.dashCooldownHold = 0.5;
          }
        }
      }
    }

    const tethers = world.squadrons.tethers;
    let severTarget = null;
    if (player.canDash() && this.dashCooldownHold <= 0 && tethers.length > 0) {
      let bestDist = 230;
      for (let i = 0; i < tethers.length; i++) {
        const wire = tethers[i];
        if (!wire.active) continue;
        const midX = (wire.a.x + wire.b.x) * 0.5;
        const midY = (wire.a.y + wire.b.y) * 0.5;
        const md = dist(player.x, player.y, midX, midY);
        if (md < bestDist) {
          bestDist = md;
          severTarget = { x: midX, y: midY, dist: md };
        }
      }
    }

    if (severTarget) {
      const toWire = normalizeVec(severTarget.x - player.x, severTarget.y - player.y);
      steerX = steerX * 0.4 + toWire.x * 2.2;
      steerY = steerY * 0.4 + toWire.y * 2.2;
      if (severTarget.dist < 135) {
        wantDash = true;
        this.dashCooldownHold = 0.8;
      }
    }

    const enemies = world.squadrons.enemies;
    let bestTarget = null;
    let bestTargetScore = Infinity;

    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.alive) continue;
      const d = dist(player.x, player.y, e.x, e.y);
      if (d < 120) {
        const away = normalizeVec(player.x - e.x, player.y - e.y);
        steerX += away.x * 2.1;
        steerY += away.y * 2.1;
      }
      const priority = e.type === 'charger' ? 0.72 : e.type === 'turret' ? 0.8 : 1.0;
      if (d * priority < bestTargetScore) {
        bestTargetScore = d * priority;
        bestTarget = e;
      }
    }

    if (boss && boss.alive) {
      const d = dist(player.x, player.y, boss.x, boss.y);
      if (d < 210) {
        const away = normalizeVec(player.x - boss.x, player.y - boss.y);
        steerX += away.x * 2.6;
        steerY += away.y * 2.6;
      }
      const activePylon = boss.pylons.find((p) => p.alive);
      bestTarget = activePylon || boss;
    }

    const crystals = world.crystals;
    for (let i = 0; i < crystals.length; i++) {
      const c = crystals[i];
      const d = dist(player.x, player.y, c.x, c.y);
      if (d < 170) {
        const toward = normalizeVec(c.x - player.x, c.y - player.y);
        steerX += toward.x * 0.45;
        steerY += toward.y * 0.45;
      }
    }

    if (bestTarget) {
      this.aimX += (bestTarget.x - this.aimX) * clamp(dt * 12, 0, 1);
      this.aimY += (bestTarget.y - this.aimY) * clamp(dt * 12, 0, 1);
    }

    if (player.overdrive >= SCORING_RULES.overdriveMax && (nearbyDangerBullets >= 5 || (boss && boss.alive))) {
      wantOverdrive = true;
    }

    const move = normalizeVec(steerX, steerY);
    return {
      moveX: move.len > 0.08 ? move.x : 0,
      moveY: move.len > 0.08 ? move.y : 0,
      aimX: this.aimX,
      aimY: this.aimY,
      dashPressed: wantDash,
      overdrivePressed: wantOverdrive,
      firing: true,
    };
  }
}
