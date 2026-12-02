// VOLT BREAKER // PRISM ARENA — High-Contrast Vector Phosphor Canvas 2D Renderer
// Renders deep obsidian capacitor arena, razor-sharp dual-stroke neon vector sprites,
// unmistakable crimson/gold laser telegraphs, crackling 400kV plasma tethers, concentric
// Graze Ring with live lightning arcs, Boss lattices, and forensic hit-freeze rings.

import { PALETTE, ARENA_CONFIG } from '../config/waves-and-scoring.js';
import { clamp, angleBetween } from '../core/arena-physics-and-rng.js';

export class HighContrastRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.width = ARENA_CONFIG.width;
    this.height = ARENA_CONFIG.height;
    this.gridBgCanvas = this.buildStaticGridLayer();
  }

  buildStaticGridLayer() {
    const off = document.createElement('canvas');
    off.width = this.width;
    off.height = this.height;
    const g = off.getContext('2d');
    const inset = ARENA_CONFIG.railInset;
    const cell = ARENA_CONFIG.gridCellSize;

    // Deep obsidian base with subtle radial cathode focus
    const grad = g.createRadialGradient(
      this.width * 0.5,
      this.height * 0.5,
      40,
      this.width * 0.5,
      this.height * 0.5,
      this.width * 0.65
    );
    grad.addColorStop(0, '#0a1020');
    grad.addColorStop(0.65, '#060912');
    grad.addColorStop(1, '#04060d');
    g.fillStyle = grad;
    g.fillRect(0, 0, this.width, this.height);

    // Subtle low-noise recessed vector coordinate grid
    g.strokeStyle = PALETTE.gridLine;
    g.lineWidth = 1;
    g.beginPath();
    for (let x = inset; x <= this.width - inset; x += cell) {
      g.moveTo(x + 0.5, inset);
      g.lineTo(x + 0.5, this.height - inset);
    }
    for (let y = inset; y <= this.height - inset; y += cell) {
      g.moveTo(inset, y + 0.5);
      g.lineTo(this.width - inset, y + 0.5);
    }
    g.stroke();

    // Precision grid intersection ticks
    g.fillStyle = PALETTE.gridDot;
    for (let x = inset; x <= this.width - inset; x += cell * 2) {
      for (let y = inset; y <= this.height - inset; y += cell * 2) {
        g.fillRect(x - 1, y - 1, 2.5, 2.5);
      }
    }

    // Center subtle calibration ring
    g.strokeStyle = 'rgba(0, 243, 255, 0.08)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(this.width * 0.5, this.height * 0.5, 118, 0, Math.PI * 2);
    g.stroke();

    // Dashed outer capacitor arena rails
    g.save();
    g.strokeStyle = 'rgba(0, 243, 255, 0.34)';
    g.lineWidth = 2;
    g.setLineDash([18, 10]);
    g.strokeRect(inset, inset, this.width - inset * 2, this.height - inset * 2);
    g.restore();

    // Chamfered corner brackets (45-degree precision guards)
    const bLen = 42;
    const corners = [
      [inset, inset, 1, 1],
      [this.width - inset, inset, -1, 1],
      [inset, this.height - inset, 1, -1],
      [this.width - inset, this.height - inset, -1, -1],
    ];
    g.strokeStyle = PALETTE.railCyan;
    g.lineWidth = 2.5;
    g.shadowColor = PALETTE.railCyan;
    g.shadowBlur = 10;
    for (let i = 0; i < corners.length; i++) {
      const [cx, cy, sx, sy] = corners[i];
      g.beginPath();
      g.moveTo(cx + sx * bLen, cy);
      g.lineTo(cx, cy);
      g.lineTo(cx, cy + sy * bLen);
      g.stroke();

      // Inner chamfer accent bar
      g.beginPath();
      g.moveTo(cx + sx * 24, cy + sy * 6);
      g.lineTo(cx + sx * 6, cy + sy * 24);
      g.stroke();
    }
    g.shadowBlur = 0;

    // Corner coordinate micro-stamps
    g.font = '700 10px "Cascadia Mono", Consolas, monospace';
    g.fillStyle = 'rgba(142, 164, 194, 0.55)';
    g.fillText('+ [0000, 0000]', inset + 6, inset - 9);
    g.textAlign = 'right';
    g.fillText(`+ [${this.width}, 0000]`, this.width - inset - 6, inset - 9);
    g.textAlign = 'left';
    g.fillText(`+ [0000, ${this.height}]`, inset + 6, this.height - inset + 16);
    g.textAlign = 'right';
    g.fillText(`+ [${this.width}, ${this.height}]`, this.width - inset - 6, this.height - inset + 16);

    return off;
  }

  render(world) {
    const ctx = this.ctx;
    const fx = world.fx;

    ctx.save();
    ctx.drawImage(this.gridBgCanvas, 0, 0);
    ctx.translate(fx.shakeOffsetX, fx.shakeOffsetY);

    // 1. Spawn warp portals & telegraph warning rails (drawn cleanly below actors)
    this.renderSpawnPortals(ctx, world.squadrons.spawnPortals, world.clock);
    this.renderTelegraphs(ctx, world.squadrons.activeTelegraphs, world.clock);
    this.renderMineTelegraphRings(ctx, world.squadrons.enemies);

    // 2. Boss Laser Lattice (telegraph rails & active high-intensity beams)
    if (world.bossController.boss && world.bossController.boss.alive) {
      this.renderBossBeams(ctx, world.bossController.boss, world.clock);
    }

    // 3. Live 400kV Tether Weaver plasma wires
    this.renderPlasmaTethers(ctx, world.squadrons.tethers, world.clock);

    // 4. Gold voltage crystals
    this.renderCrystals(ctx, world.crystals);

    // 5. Overdrive EMP Pulse Wave
    if (world.player.overdrivePulseWave) {
      this.renderOverdrivePulse(ctx, world.player.overdrivePulseWave);
    }

    // 6. Enemy Squadrons (6 distinct high-contrast vector silhouettes)
    this.renderEnemies(ctx, world.squadrons.enemies, world.clock);

    // 7. Boss Core & Orbiting Armor Pylons
    if (world.bossController.boss && world.bossController.boss.alive) {
      this.renderBoss(ctx, world.bossController.boss, world.clock);
    }

    // 8. Projectiles (Player cyan/gold bolts & Fiery white-core enemy plasma orbs)
    this.renderPlayerBullets(ctx, world.player.bullets);
    this.renderEnemyBullets(ctx, world.squadrons.enemyBullets);

    // 9. Player Magnetic Breaker Core, Graze Ring, Lightning Arcs & Nearest-Threat Arrow
    if (world.player.alive || world.mode === 'hit_stop') {
      this.renderPlayer(ctx, world.player, world.riskSystem.multiplier, world.nearestThreat, world.clock);
    }

    // 10. Particles & Shockwaves
    fx.renderWorldEffects(ctx);

    // 11. Forensic Hit-Freeze / Fatal Breach Red Target Ring
    if (world.riskSystem.lastImpact && (world.mode === 'hit_stop' || world.mode === 'gameover' || world.hitFreezeBannerTimer > 0)) {
      this.renderForensicImpactRing(ctx, world.riskSystem.lastImpact, world.clock);
    }

    // 12. Aim Crosshair (active gameplay only)
    if (world.mode === 'playing' && world.input.mouseActive) {
      this.renderAimCrosshair(ctx, world.input.aimX, world.input.aimY, world.player.overdrive >= 100);
    }

    ctx.restore();

    // 13. Floating High-Contrast Score Callouts & Screen Flash (unshaken for crystal readability)
    fx.renderCallouts(ctx);
  }

  renderSpawnPortals(ctx, portals, clock) {
    for (let i = 0; i < portals.length; i++) {
      const p = portals[i];
      const progress = 1 - clamp(p.timer / p.maxTimer, 0, 1);
      const radius = 34 * (1 - progress * 0.55);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(clock * 4 + i);
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = 0.45 + progress * 0.55;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(10, 0);
      ctx.moveTo(0, -10);
      ctx.lineTo(0, 10);
      ctx.stroke();
      ctx.restore();
    }
  }

  renderTelegraphs(ctx, telegraphs, clock) {
    for (let i = 0; i < telegraphs.length; i++) {
      const t = telegraphs[i];
      const hotFlash = t.progress > 0.78 && Math.floor(clock * 28) % 2 === 0;
      ctx.save();
      ctx.strokeStyle = hotFlash ? '#ffffff' : t.color;
      ctx.globalAlpha = 0.35 + t.progress * 0.65;
      ctx.lineWidth = t.kind === 'lance' ? 2 + t.progress * 2.5 : 1.8 + t.progress * 1.4;
      ctx.shadowColor = t.color;
      ctx.shadowBlur = 10;
      ctx.setLineDash(hotFlash ? [] : [12, 8]);
      ctx.lineDashOffset = -clock * 120;
      ctx.beginPath();
      ctx.moveTo(t.ax, t.ay);
      ctx.lineTo(t.bx, t.by);
      ctx.stroke();

      // Target lock marker along Lance telegraph rail
      if (t.kind === 'lance') {
        const mx = t.ax + (t.bx - t.ax) * 0.35;
        const my = t.ay + (t.by - t.ay) * 0.35;
        ctx.setLineDash([]);
        ctx.fillStyle = hotFlash ? '#ffffff' : '#ff1e56';
        ctx.font = '800 10px "Cascadia Mono", Consolas, monospace';
        ctx.fillText('! LOCK', mx + 8, my - 6);
      }
      ctx.restore();
    }
  }

  renderMineTelegraphRings(ctx, enemies) {
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.alive || e.type !== 'mine' || e.state !== 'telegraph') continue;
      const p = e.telegraphProgress;
      const maxR = 105;
      ctx.save();
      ctx.strokeStyle = p > 0.8 ? '#ffffff' : '#ff2ec4';
      ctx.fillStyle = `rgba(255, 46, 196, ${0.06 + p * 0.14})`;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(e.x, e.y, maxR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner expanding detonation ring
      ctx.setLineDash([]);
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 18 + (maxR - 18) * p, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  renderPlasmaTethers(ctx, tethers, clock) {
    for (let i = 0; i < tethers.length; i++) {
      const wire = tethers[i];
      if (wire.severed || !wire.a.alive || !wire.b.alive) continue;
      const ax = wire.a.x;
      const ay = wire.a.y;
      const bx = wire.b.x;
      const by = wire.b.y;
      const dx = bx - ax;
      const dy = by - ay;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;

      ctx.save();
      if (!wire.active) {
        // Charging dashed telegraph wire before going live
        const prog = 1 - clamp(wire.chargeTimer / wire.maxCharge, 0, 1);
        ctx.strokeStyle = '#ffb703';
        ctx.globalAlpha = 0.35 + prog * 0.55;
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      } else {
        // Live crackling 400kV multi-strand amber-white plasma wire!
        const segments = 14;
        ctx.shadowColor = '#ffb703';
        ctx.shadowBlur = 16;

        // Outer amber high-voltage arc
        ctx.strokeStyle = '#ff9500';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        for (let s = 1; s < segments; s++) {
          const t = s / segments;
          const jitter = Math.sin(clock * 28 + s * 2.7 + wire.id) * 11;
          ctx.lineTo(ax + dx * t + nx * jitter, ay + dy * t + ny * jitter);
        }
        ctx.lineTo(bx, by);
        ctx.stroke();

        // Inner white-hot core filament
        ctx.strokeStyle = '#fff5c2';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        for (let s = 1; s < segments; s++) {
          const t = s / segments;
          const jitter = Math.cos(clock * 36 + s * 3.1 + wire.id) * 6;
          ctx.lineTo(ax + dx * t + nx * jitter, ay + dy * t + ny * jitter);
        }
        ctx.lineTo(bx, by);
        ctx.stroke();

        // Crisp tactical callout badge near midpoint
        const mx = (ax + bx) * 0.5;
        const my = (ay + by) * 0.5 - 16;
        ctx.shadowBlur = 0;
        ctx.font = '800 10px "Cascadia Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(6, 9, 18, 0.82)';
        ctx.fillRect(mx - 66, my - 9, 132, 16);
        ctx.strokeStyle = 'rgba(255, 183, 3, 0.65)';
        ctx.lineWidth = 1;
        ctx.strokeRect(mx - 66, my - 9, 132, 16);
        ctx.fillStyle = '#ffe066';
        ctx.fillText('400kV · DASH TO SNAP', mx, my + 3);
      }
      ctx.restore();
    }
  }

  renderEnemies(ctx, enemies, clock) {
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.alive) continue;
      const spec = e.spec;
      const flash = e.hitFlash > 0;
      const strokeCol = flash ? '#ffffff' : spec.primaryColor;
      const accentCol = flash ? '#ffffff' : spec.accentColor;

      ctx.save();
      ctx.translate(e.x, e.y);

      if (e.stunTimer > 0) {
        // Stunned electric ring
        ctx.strokeStyle = '#00f3ff';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.shadowColor = strokeCol;
      ctx.shadowBlur = 13;
      ctx.fillStyle = flash ? 'rgba(255,255,255,0.45)' : spec.innerColor;
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2.6;

      if (e.type === 'skitter') {
        ctx.rotate(e.angle);
        ctx.beginPath();
        ctx.moveTo(19, 0);
        ctx.lineTo(-14, -13);
        ctx.lineTo(-7, 0);
        ctx.lineTo(-14, 13);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Hot core dot
        ctx.fillStyle = accentCol;
        ctx.beginPath();
        ctx.arc(3, 0, 3.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'charger') {
        ctx.rotate(e.angle);
        ctx.beginPath();
        ctx.moveTo(24, 0);
        ctx.lineTo(-12, -14);
        ctx.lineTo(-18, -7);
        ctx.lineTo(-10, 0);
        ctx.lineTo(-18, 7);
        ctx.lineTo(-12, 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Inner white rail spike
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.lineTo(17, 0);
        ctx.stroke();
      } else if (e.type === 'weaver') {
        // Triangular 400kV capacitor pylon
        const r = 21;
        ctx.beginPath();
        for (let k = 0; k < 3; k++) {
          const a = -Math.PI * 0.5 + (k * Math.PI * 2) / 3;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner rotating triangle
        ctx.rotate(e.spin);
        ctx.strokeStyle = accentCol;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let k = 0; k < 3; k++) {
          const a = (k * Math.PI * 2) / 3;
          const px = Math.cos(a) * 10;
          const py = Math.sin(a) * 10;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      } else if (e.type === 'turret') {
        // Rotating heavy hexagon battery
        ctx.rotate(e.spin);
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          const px = Math.cos(a) * 23;
          const py = Math.sin(a) * 23;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.rotate(-e.spin + e.angle);
        ctx.strokeStyle = accentCol;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(22, 0);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'mine') {
        // 8-point magenta star capacitor
        ctx.rotate(e.spin);
        ctx.beginPath();
        for (let k = 0; k < 16; k++) {
          const a = (k * Math.PI) / 8;
          const r = k % 2 === 0 ? 21 : 11;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        const pulse = 5 + Math.sin(clock * 14) * 2;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, pulse, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'splitter') {
        ctx.rotate(e.angle);
        // Rhombus body
        ctx.beginPath();
        ctx.moveTo(20, 0);
        ctx.lineTo(0, -17);
        ctx.lineTo(-20, 0);
        ctx.lineTo(0, 17);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Bold Emerald Directional Front Deflector Shield Arc!
        if (e.stunTimer <= 0) {
          ctx.strokeStyle = '#00ff9d';
          ctx.shadowColor = '#00ff9d';
          ctx.shadowBlur = 14;
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.arc(0, 0, 26, -spec.shieldArcRad * 0.5, spec.shieldArcRad * 0.5);
          ctx.stroke();
        }
      }

      ctx.restore();

      // Compact HP micro-bar when damaged
      if (e.hp < e.maxHp) {
        const bw = 34;
        const ratio = clamp(e.hp / e.maxHp, 0, 1);
        ctx.fillStyle = 'rgba(6, 9, 18, 0.85)';
        ctx.fillRect(e.x - bw * 0.5, e.y - e.radius - 11, bw, 4);
        ctx.fillStyle = spec.primaryColor;
        ctx.fillRect(e.x - bw * 0.5, e.y - e.radius - 11, bw * ratio, 4);
      }
    }
  }

  renderBossBeams(ctx, boss, clock) {
    for (let i = 0; i < boss.beams.length; i++) {
      const bm = boss.beams[i];
      ctx.save();
      if (!bm.active) {
        // Bold crimson/gold telegraph rail with animated convergence chevrons
        const hot = bm.progress > 0.75 && Math.floor(clock * 26) % 2 === 0;
        ctx.strokeStyle = hot ? '#ffffff' : '#ff1e56';
        ctx.globalAlpha = 0.4 + bm.progress * 0.6;
        ctx.lineWidth = 3 + bm.progress * 4;
        ctx.shadowColor = '#ff1e56';
        ctx.shadowBlur = 14;
        ctx.setLineDash([18, 10]);
        ctx.lineDashOffset = -clock * 180;
        ctx.beginPath();
        ctx.moveTo(bm.ax, bm.ay);
        ctx.lineTo(bm.bx, bm.by);
        ctx.stroke();

        // Warning corridor edge lines converging inward
        const dx = bm.bx - bm.ax;
        const dy = bm.by - bm.ay;
        const len = Math.max(1, Math.hypot(dx, dy));
        const nx = (-dy / len) * (24 * (1 - bm.progress) + 6);
        const ny = (dx / len) * (24 * (1 - bm.progress) + 6);
        ctx.setLineDash([]);
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = '#ffb703';
        ctx.beginPath();
        ctx.moveTo(bm.ax + nx, bm.ay + ny);
        ctx.lineTo(bm.bx + nx, bm.by + ny);
        ctx.moveTo(bm.ax - nx, bm.ay - ny);
        ctx.lineTo(bm.bx - nx, bm.by - ny);
        ctx.stroke();
      } else {
        // Blinding Active Sweeping Plasma Beam!
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255, 30, 86, 0.45)';
        ctx.lineWidth = bm.width * 2.2;
        ctx.shadowColor = '#ff1e56';
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.moveTo(bm.ax, bm.ay);
        ctx.lineTo(bm.bx, bm.by);
        ctx.stroke();

        ctx.strokeStyle = '#ff1e56';
        ctx.lineWidth = bm.width;
        ctx.beginPath();
        ctx.moveTo(bm.ax, bm.ay);
        ctx.lineTo(bm.bx, bm.by);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = bm.width * 0.38;
        ctx.beginPath();
        ctx.moveTo(bm.ax, bm.ay);
        ctx.lineTo(bm.bx, bm.by);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  renderBoss(ctx, boss, clock) {
    const spec = boss.spec;
    const flash = boss.hitFlash > 0;

    // 1. Energy conduits linking core to surviving orbiting pylons
    ctx.save();
    for (let i = 0; i < boss.pylons.length; i++) {
      const p = boss.pylons[i];
      if (!p.alive) continue;
      ctx.strokeStyle = 'rgba(255, 183, 3, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -clock * 65;
      ctx.beginPath();
      ctx.moveTo(boss.x, boss.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Boss Main Octagonal Vector Fortress
    ctx.save();
    ctx.translate(boss.x, boss.y);

    // Outer phase aura ring
    ctx.strokeStyle = boss.exposedMultiplier > 1 ? '#00f3ff' : spec.primaryColor;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, boss.radius + 16, clock * 0.8, clock * 0.8 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Outer armored octagon
    ctx.rotate(boss.innerSpin * 0.45);
    ctx.fillStyle = flash ? 'rgba(255,255,255,0.45)' : '#1e0713';
    ctx.strokeStyle = flash ? '#ffffff' : spec.primaryColor;
    ctx.lineWidth = 3.6;
    ctx.shadowColor = spec.primaryColor;
    ctx.shadowBlur = 22;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      const r = k % 2 === 0 ? boss.radius : boss.radius * 0.84;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Counter-rotating inner prism diamond
    ctx.rotate(-boss.innerSpin * 1.15);
    ctx.strokeStyle = spec.accentColor;
    ctx.lineWidth = 2.8;
    ctx.shadowColor = spec.accentColor;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      const px = Math.cos(a) * (boss.radius * 0.56);
      const py = Math.sin(a) * (boss.radius * 0.56);
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    // White-hot reactor core
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 12 + Math.sin(clock * 12) * 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Orbiting Destructible Armor Pylons
    for (let i = 0; i < boss.pylons.length; i++) {
      const p = boss.pylons[i];
      if (!p.alive) continue;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle + Math.PI * 0.5);
      ctx.fillStyle = p.hitFlash > 0 ? '#ffffff' : '#261705';
      ctx.strokeStyle = p.hitFlash > 0 ? '#ffffff' : spec.accentColor;
      ctx.lineWidth = 2.8;
      ctx.shadowColor = spec.accentColor;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(0, -p.radius);
      ctx.lineTo(p.radius * 0.86, p.radius * 0.72);
      ctx.lineTo(-p.radius * 0.86, p.radius * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  renderCrystals(ctx, crystals) {
    for (let i = 0; i < crystals.length; i++) {
      const c = crystals[i];
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.spin);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 2;
      ctx.shadowColor = c.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(5.5, 0);
      ctx.lineTo(0, 7);
      ctx.lineTo(-5.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  renderPlayerBullets(ctx, bullets) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < bullets.length; i++) {
      const b = bullets[i];
      const tx = b.x - Math.cos(b.angle) * 18;
      const ty = b.y - Math.sin(b.angle) * 18;
      ctx.strokeStyle = b.color;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 10;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(tx + (b.x - tx) * 0.35, ty + (b.y - ty) * 0.35);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderEnemyBullets(ctx, bullets) {
    ctx.save();
    for (let i = 0; i < bullets.length; i++) {
      const b = bullets[i];
      // Motion streak tail for instant trajectory reading
      ctx.strokeStyle = b.color;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = b.radius * 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - b.vx * 0.045, b.y - b.vy * 0.045);
      ctx.stroke();

      // High-contrast outer fiery halo + pure white center dot (unmistakable even at 256px!)
      ctx.globalAlpha = 1;
      ctx.fillStyle = b.color;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 0.46, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderOverdrivePulse(ctx, wave) {
    const alpha = clamp(wave.life / wave.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha * 0.22;
    ctx.fillStyle = '#00f3ff';
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#00f3ff';
    ctx.lineWidth = 5;
    ctx.shadowColor = '#00f3ff';
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  renderPlayer(ctx, player, multiplier, nearestThreat, clock) {
    // 1. Dash Ghost Afterimages
    for (let i = 0; i < player.dashGhosts.length; i++) {
      const g = player.dashGhosts[i];
      const alpha = (g.life / g.maxLife) * 0.55;
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.angle);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#7ff9ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(-14, -14);
      ctx.lineTo(-7, 0);
      ctx.lineTo(-14, 14);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // 2. Active Electric Graze Lightning Arcs snapping from skimming hazards to Graze Ring!
    for (let i = 0; i < player.activeGrazeArcs.length; i++) {
      const arc = player.activeGrazeArcs[i];
      const alpha = clamp(arc.life / arc.maxLife, 0, 1);
      const midX = (arc.x1 + arc.x2) * 0.5 + Math.sin(clock * 65 + i * 3) * 10;
      const midY = (arc.y1 + arc.y2) * 0.5 + Math.cos(clock * 65 + i * 3) * 10;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = arc.color;
      ctx.lineWidth = 2.6;
      ctx.shadowColor = arc.color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(arc.x1, arc.y1);
      ctx.lineTo(midX, midY);
      ctx.lineTo(arc.x2, arc.y2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Concentric Dashed Gold Graze Ring (illuminates bright gold while grazing!)
    ctx.save();
    ctx.translate(player.x, player.y);
    const grazing = player.grazeFlashTimer > 0;
    ctx.rotate(clock * (grazing ? 2.4 : 0.7));
    ctx.strokeStyle = grazing ? '#ffe066' : multiplier >= 4 ? '#ffb703' : 'rgba(255, 183, 3, 0.58)';
    ctx.lineWidth = grazing ? 3.0 : 1.8;
    ctx.shadowColor = '#ffb703';
    ctx.shadowBlur = grazing ? 18 : 8;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.arc(0, 0, player.grazeRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Nearest-Threat Directional Danger Chevron right outside Graze Ring
    if (nearestThreat && nearestThreat.dist < 260) {
      ctx.rotate(-clock * (grazing ? 2.4 : 0.7));
      const ang = angleBetween(player.x, player.y, nearestThreat.x, nearestThreat.y);
      ctx.rotate(ang);
      const r = player.grazeRadius + 9;
      ctx.fillStyle = nearestThreat.urgent ? '#ff1e56' : '#ffb703';
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(r + 8, 0);
      ctx.lineTo(r - 2, -6);
      ctx.lineTo(r - 2, 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 4. Player Electric-Cyan Breaker Core Ship
    const blinkHide = player.invulnTimer > 0 && !player.isDashing() && Math.floor(clock * 20) % 2 === 0;
    if (blinkHide) return;

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.aimAngle);

    // Twin ion thruster plumes
    const flame = 12 + Math.sin(player.thrusterPhase) * 5 + (player.isDashing() ? 16 : 0);
    ctx.strokeStyle = player.isDashing() ? '#ffffff' : '#00f3ff';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#00f3ff';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - flame, -2);
    ctx.moveTo(-12, 5);
    ctx.lineTo(-12 - flame, 2);
    ctx.stroke();

    // Primary cyan vector delta-interceptor silhouette
    ctx.fillStyle = player.isDashing() ? 'rgba(0, 243, 255, 0.42)' : '#061c28';
    ctx.strokeStyle = player.isDashing() ? '#ffffff' : '#00f3ff';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-14, -15);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-14, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner wing chevron struts
    ctx.strokeStyle = '#7ff9ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-8, -8);
    ctx.moveTo(10, 0);
    ctx.lineTo(-8, 8);
    ctx.stroke();

    // Pure white 3.5px true hitbox core dot (always unmistakable!)
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, player.coreRadius * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  renderForensicImpactRing(ctx, impact, clock) {
    const pulse = 30 + Math.sin(clock * 14) * 6;
    ctx.save();

    // Dashed vector trace line from killer to impact point
    ctx.strokeStyle = 'rgba(255, 30, 86, 0.78)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(impact.killerX, impact.killerY);
    ctx.lineTo(impact.x, impact.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Bold Crimson Impact Ring right over the fatal breach coordinate
    ctx.strokeStyle = '#ff1e56';
    ctx.lineWidth = 3.5;
    ctx.shadowColor = '#ff1e56';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(impact.x, impact.y, pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(impact.x, impact.y, 13, 0, Math.PI * 2);
    ctx.stroke();

    // Crosshair notches
    ctx.beginPath();
    ctx.moveTo(impact.x - pulse - 10, impact.y);
    ctx.lineTo(impact.x - pulse + 6, impact.y);
    ctx.moveTo(impact.x + pulse - 6, impact.y);
    ctx.lineTo(impact.x + pulse + 10, impact.y);
    ctx.moveTo(impact.x, impact.y - pulse - 10);
    ctx.lineTo(impact.x, impact.y - pulse + 6);
    ctx.moveTo(impact.x, impact.y + pulse - 6);
    ctx.lineTo(impact.x, impact.y + pulse + 10);
    ctx.stroke();
    ctx.restore();
  }

  renderAimCrosshair(ctx, x, y, overdriveReady) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = overdriveReady ? '#ffe066' : '#00f3ff';
    ctx.lineWidth = 1.8;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.moveTo(-17, 0);
    ctx.lineTo(-6, 0);
    ctx.moveTo(6, 0);
    ctx.lineTo(17, 0);
    ctx.moveTo(0, -17);
    ctx.lineTo(0, -6);
    ctx.moveTo(0, 6);
    ctx.lineTo(0, 17);
    ctx.stroke();
    ctx.restore();
  }
}
