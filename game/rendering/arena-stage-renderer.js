// VOLT BREAKER // PRISM ARENA — Art-Deco Prism Forge Stage, Telegraphs & Forensic Kill-Cam Renderer
// Renders a signature warm-obsidian & burnished-brass octagonal reactor arena with recessed
// marble-slate deck geometry, subtle laser sights, safe-lane Boss beams, and unobstructed Kill-Cam.

import { ARENA_CONFIG } from '../config/arcade-rules-and-waves.js';
import { clamp } from '../core/arena-physics-and-rng.js';
import { PrismSpriteRenderer } from './prism-sprite-renderer.js';

export class ArenaStageRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.width = ARENA_CONFIG.width;
    this.height = ARENA_CONFIG.height;
    this.sprites = new PrismSpriteRenderer();
    this.stageBgCanvas = this.buildArtDecoStageLayer();
  }

  buildArtDecoStageLayer() {
    const off = document.createElement('canvas');
    off.width = this.width;
    off.height = this.height;
    const g = off.getContext('2d');
    const inset = ARENA_CONFIG.railInset;
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;

    // Signature Illuminated Slate-Obsidian & Burnished Brass Architectural Floor
    // Brighter sculptural tonal separation so every 250x156 thumbnail reads effortlessly!
    const bgGrad = g.createRadialGradient(cx, cy, 40, cx, cy, this.width * 0.68);
    bgGrad.addColorStop(0, '#262338');
    bgGrad.addColorStop(0.45, '#1a1829');
    bgGrad.addColorStop(0.8, '#12101d');
    bgGrad.addColorStop(1, '#0b0a12');
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, this.width, this.height);

    // Sculpted Architectural Octagonal Floor Slabs & Warm Brass Sunburst Inlays
    g.save();
    g.translate(cx, cy);
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8;
      g.strokeStyle = k % 2 === 0 ? 'rgba(244, 196, 94, 0.14)' : 'rgba(244, 196, 94, 0.06)';
      g.lineWidth = k % 2 === 0 ? 2 : 1.1;
      g.beginPath();
      g.moveTo(Math.cos(a) * 96, Math.sin(a) * 96);
      g.lineTo(Math.cos(a) * 640, Math.sin(a) * 640);
      g.stroke();
    }

    // Warm Luminous Central Reactor Medallion (gives bright architectural centerpiece!)
    const medGrad = g.createRadialGradient(0, 0, 18, 0, 0, 235);
    medGrad.addColorStop(0, 'rgba(255, 209, 102, 0.2)');
    medGrad.addColorStop(0.48, 'rgba(46, 242, 214, 0.08)');
    medGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = medGrad;
    g.beginPath();
    g.arc(0, 0, 235, 0, Math.PI * 2);
    g.fill();

    const octRadii = [96, 194, 304];
    for (let i = 0; i < octRadii.length; i++) {
      const r = octRadii[i];
      g.strokeStyle = i === 0
        ? 'rgba(255, 209, 102, 0.44)'
        : i === 1
          ? 'rgba(244, 196, 94, 0.24)'
          : 'rgba(155, 168, 214, 0.18)';
      g.lineWidth = i === 0 ? 2.6 : 1.6;
      g.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4 + Math.PI / 8;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (k === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.stroke();
    }

    g.strokeStyle = 'rgba(255, 209, 102, 0.28)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(0, 0, 145, 0, Math.PI * 2);
    g.stroke();
    g.restore();

    // Beveled Double-Line Art-Deco Brass & Obsidian Arena Containment Wall
    const cut = 28;
    const left = inset;
    const right = this.width - inset;
    const top = inset;
    const bottom = this.height - inset;

    // Outer recessed shadow channel
    g.strokeStyle = 'rgba(0, 0, 0, 0.72)';
    g.lineWidth = 10;
    this.traceChamferRect(g, left, top, right, bottom, cut);
    g.stroke();

    // Main burnished-brass containment frame
    g.strokeStyle = 'rgba(232, 184, 92, 0.62)';
    g.lineWidth = 2.8;
    this.traceChamferRect(g, left, top, right, bottom, cut);
    g.stroke();

    // Inner hairline accent frame
    g.strokeStyle = 'rgba(46, 242, 214, 0.24)';
    g.lineWidth = 1.2;
    this.traceChamferRect(g, left + 7, top + 7, right - 7, bottom - 7, cut - 4);
    g.stroke();

    // 4 Corner Warm Solar-Gold Art-Deco Sconce Brackets
    const bLen = 64;
    const corners = [
      [left, top, 1, 1],
      [right, top, -1, 1],
      [left, bottom, 1, -1],
      [right, bottom, -1, -1],
    ];
    g.strokeStyle = '#ffd166';
    g.lineWidth = 4;
    g.shadowColor = '#ffb703';
    g.shadowBlur = 14;
    for (let i = 0; i < corners.length; i++) {
      const [kx, ky, sx, sy] = corners[i];
      g.beginPath();
      g.moveTo(kx + sx * bLen, ky);
      g.lineTo(kx + sx * cut, ky);
      g.lineTo(kx, ky + sy * cut);
      g.lineTo(kx, ky + sy * bLen);
      g.stroke();

      // Corner brass capacitor node
      g.fillStyle = '#fff3c4';
      g.beginPath();
      g.arc(kx + sx * 22, ky + sy * 22, 4.2, 0, Math.PI * 2);
      g.fill();
    }
    g.shadowBlur = 0;

    return off;
  }

  traceChamferRect(g, L, T, R, B, cut) {
    g.beginPath();
    g.moveTo(L + cut, T);
    g.lineTo(R - cut, T);
    g.lineTo(R, T + cut);
    g.lineTo(R, B - cut);
    g.lineTo(R - cut, B);
    g.lineTo(L + cut, B);
    g.lineTo(L, B - cut);
    g.lineTo(L, T + cut);
    g.closePath();
  }

  render(world) {
    const ctx = this.ctx;
    const fx = world.fx;

    ctx.save();
    ctx.drawImage(this.stageBgCanvas, 0, 0);
    ctx.translate(fx.shakeOffsetX, fx.shakeOffsetY);

    this.renderArenaResonance(ctx, world);
    this.renderSpawnPortals(ctx, world.squadrons.spawnPortals, world.clock);
    this.renderTelegraphs(ctx, world.squadrons.activeTelegraphs, world.clock);
    this.renderMineTelegraphRings(ctx, world.squadrons.enemies);

    if (world.bossController.boss && world.bossController.boss.alive) {
      this.renderBossBeams(ctx, world.bossController.boss, world.clock);
    }

    this.renderPlasmaTethers(ctx, world.squadrons.tethers, world.clock);
    this.sprites.renderCrystals(ctx, world.crystals);

    if (world.player.overdrivePulseWave) {
      this.renderOverdrivePulse(ctx, world.player.overdrivePulseWave);
    }

    this.sprites.renderEnemies(ctx, world.squadrons.enemies, world.clock);

    if (world.bossController.boss && world.bossController.boss.alive) {
      this.sprites.renderBoss(ctx, world.bossController.boss, world.clock);
    }

    this.sprites.renderPlayerBullets(ctx, world.player.bullets);
    this.sprites.renderEnemyBullets(ctx, world.squadrons.enemyBullets);

    if (world.player.alive || world.mode === 'hit_stop') {
      this.sprites.renderPlayer(ctx, world.player, world.riskSystem, world.nearestThreat, world.clock);
    } else if (world.mode === 'gameover' && world.riskSystem.lastImpact) {
      this.sprites.renderShatteredHullFragments(ctx, world.riskSystem.lastImpact, world.clock);
    }

    fx.renderWorldEffects(ctx);

    if (world.riskSystem.lastImpact && (world.mode === 'hit_stop' || world.mode === 'gameover' || world.hitFreezeBannerTimer > 0)) {
      this.renderForensicImpactRing(ctx, world.riskSystem.lastImpact, world.clock, world.mode === 'gameover');
    }

    if (world.mode === 'playing' && world.input.mouseActive) {
      this.renderAimCrosshair(ctx, world.input.aimX, world.input.aimY, world.player.overdrive >= 100);
    }

    ctx.restore();
    fx.renderCallouts(ctx);
  }

  renderArenaResonance(ctx, world) {
    const isBoss = Boolean(world.bossController.boss && world.bossController.boss.alive);
    const highGraze = world.riskSystem.multiplier >= 6;
    if (!isBoss && !highGraze) return;

    const inset = ARENA_CONFIG.railInset;
    const color = isBoss ? '#ff2442' : '#ffd166';
    const pulse = 0.3 + Math.sin(world.clock * (isBoss ? 5 : 4)) * 0.1;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = pulse;
    ctx.lineWidth = 4;
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    this.traceChamferRect(ctx, inset, inset, this.width - inset, this.height - inset, 28);
    ctx.stroke();
    ctx.restore();
  }

  renderSpawnPortals(ctx, portals, clock) {
    for (let i = 0; i < portals.length; i++) {
      const p = portals[i];
      const progress = 1 - clamp(p.timer / p.maxTimer, 0, 1);
      const radius = 36 * (1 - progress * 0.52);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(clock * 4.5 + i);
      ctx.strokeStyle = '#ffd166';
      ctx.globalAlpha = 0.55 + progress * 0.45;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  renderTelegraphs(ctx, telegraphs, clock) {
    for (let i = 0; i < telegraphs.length; i++) {
      const t = telegraphs[i];
      const hotFlash = t.progress > 0.85 && Math.floor(clock * 28) % 2 === 0;
      const dx = t.bx - t.ax;
      const dy = t.by - t.ay;
      const len = Math.max(1, Math.hypot(dx, dy));
      const ang = Math.atan2(dy, dx);

      ctx.save();
      // Subtle translucent aim preview — live vermilion bullets remain the #1 loudest threat!
      ctx.strokeStyle = hotFlash ? '#ffffff' : t.kind === 'lance' ? 'rgba(255, 130, 145, 0.65)' : 'rgba(244, 196, 94, 0.55)';
      ctx.globalAlpha = 0.34 + t.progress * 0.32;
      ctx.lineWidth = t.kind === 'lance' ? 1.8 + t.progress * 0.8 : 1.5 + t.progress * 0.5;
      ctx.setLineDash(hotFlash ? [] : [10, 12]);
      ctx.lineDashOffset = -clock * 140;
      ctx.beginPath();
      ctx.moveTo(t.ax, t.ay);
      ctx.lineTo(t.bx, t.by);
      ctx.stroke();
      ctx.setLineDash([]);

      if (t.kind === 'lance') {
        const step = 170;
        const shift = (clock * 180) % step;
        ctx.strokeStyle = hotFlash ? '#ffffff' : 'rgba(255, 148, 160, 0.72)';
        ctx.lineWidth = 1.8;
        for (let d = 95 + shift; d < len - 60; d += step) {
          const px = t.ax + (dx / len) * d;
          const py = t.ay + (dy / len) * d;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(-6, -5);
          ctx.lineTo(4, 0);
          ctx.lineTo(-6, 5);
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
    }
  }

  renderMineTelegraphRings(ctx, enemies) {
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.alive || e.type !== 'mine' || e.state !== 'telegraph') continue;
      const p = e.telegraphProgress;
      const maxR = 96;
      ctx.save();
      // Crisp scarlet-gold blast boundary (NOT an ambiguous giant purple circle!)
      ctx.strokeStyle = p > 0.8 ? '#ffffff' : '#ff4d6d';
      ctx.fillStyle = `rgba(255, 36, 66, ${0.08 + p * 0.12})`;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(e.x, e.y, maxR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 20 + (maxR - 20) * p, 0, Math.PI * 2);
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
        const prog = 1 - clamp(wire.chargeTimer / wire.maxCharge, 0, 1);
        ctx.strokeStyle = '#ffd166';
        ctx.globalAlpha = 0.45 + prog * 0.55;
        ctx.lineWidth = 2.6;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      } else {
        const segments = 14;
        ctx.shadowColor = '#ffb703';
        ctx.shadowBlur = 18;

        ctx.strokeStyle = 'rgba(255, 170, 0, 0.42)';
        ctx.lineWidth = 15;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        for (let s = 1; s < segments; s++) {
          const t = s / segments;
          const jitter = Math.sin(clock * 28 + s * 2.7 + wire.id) * 10;
          ctx.lineTo(ax + dx * t + nx * jitter, ay + dy * t + ny * jitter);
        }
        ctx.lineTo(bx, by);
        ctx.stroke();

        ctx.strokeStyle = '#ffae00';
        ctx.lineWidth = 5.5;
        ctx.stroke();

        ctx.strokeStyle = '#fffbe0';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        for (let s = 1; s < segments; s++) {
          const t = s / segments;
          const jitter = Math.cos(clock * 36 + s * 3.1 + wire.id) * 5.5;
          ctx.lineTo(ax + dx * t + nx * jitter, ay + dy * t + ny * jitter);
        }
        ctx.lineTo(bx, by);
        ctx.stroke();

        const mx = (ax + bx) * 0.5;
        const my = (ay + by) * 0.5;
        ctx.fillStyle = '#fffbe0';
        ctx.strokeStyle = '#ffb703';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(mx, my - 10);
        ctx.lineTo(mx + 10, my);
        ctx.lineTo(mx, my + 10);
        ctx.lineTo(mx - 10, my);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  renderBossBeams(ctx, boss, clock) {
    for (let i = 0; i < boss.beams.length; i++) {
      const bm = boss.beams[i];
      ctx.save();
      if (!bm.active) {
        // Crisp, clean thin gold-crimson telegraph corridor leaving WIDE unmistakable safe lanes!
        const hot = bm.progress > 0.78 && Math.floor(clock * 26) % 2 === 0;
        const dx = bm.bx - bm.ax;
        const dy = bm.by - bm.ay;
        const len = Math.max(1, Math.hypot(dx, dy));
        const ang = Math.atan2(dy, dx);
        const halfCorridor = 20 * (1 - bm.progress) + 6;
        const nx = (-dy / len) * halfCorridor;
        const ny = (dx / len) * halfCorridor;

        ctx.fillStyle = `rgba(255, 36, 66, ${0.08 + bm.progress * 0.1})`;
        ctx.beginPath();
        ctx.moveTo(bm.ax + nx, bm.ay + ny);
        ctx.lineTo(bm.bx + nx, bm.by + ny);
        ctx.lineTo(bm.bx - nx, bm.by - ny);
        ctx.lineTo(bm.ax - nx, bm.ay - ny);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = hot ? '#ffffff' : 'rgba(255, 86, 112, 0.85)';
        ctx.lineWidth = 2.8 + bm.progress * 2.2;
        ctx.setLineDash([16, 10]);
        ctx.lineDashOffset = -clock * 200;
        ctx.beginPath();
        ctx.moveTo(bm.ax, bm.ay);
        ctx.lineTo(bm.bx, bm.by);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.78)';
        ctx.beginPath();
        ctx.moveTo(bm.ax + nx, bm.ay + ny);
        ctx.lineTo(bm.bx + nx, bm.by + ny);
        ctx.moveTo(bm.ax - nx, bm.ay - ny);
        ctx.lineTo(bm.bx - nx, bm.by - ny);
        ctx.stroke();

        const step = 125;
        const shift = (clock * 180) % step;
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = 2.2;
        for (let d = 105 + shift; d < len - 40; d += step) {
          const px = bm.ax + (dx / len) * d;
          const py = bm.ay + (dy / len) * d;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(-7, -7);
          ctx.lineTo(5, 0);
          ctx.lineTo(-7, 7);
          ctx.stroke();
          ctx.restore();
        }
      } else {
        // Blinding Vermilion-White Active Sweeping Plasma Cannon!
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255, 36, 66, 0.42)';
        ctx.lineWidth = bm.width * 3.1;
        ctx.shadowColor = '#ff2442';
        ctx.shadowBlur = 30;
        ctx.beginPath();
        ctx.moveTo(bm.ax, bm.ay);
        ctx.lineTo(bm.bx, bm.by);
        ctx.stroke();

        ctx.strokeStyle = '#ff2442';
        ctx.lineWidth = bm.width * 1.4;
        ctx.stroke();

        ctx.strokeStyle = '#ffd6dc';
        ctx.lineWidth = bm.width * 0.72;
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = bm.width * 0.36;
        ctx.stroke();

        const wallGrad = ctx.createRadialGradient(bm.bx, bm.by, 2, bm.bx, bm.by, 42);
        wallGrad.addColorStop(0, '#ffffff');
        wallGrad.addColorStop(0.45, 'rgba(255, 36, 66, 0.92)');
        wallGrad.addColorStop(1, 'rgba(255, 36, 66, 0)');
        ctx.fillStyle = wallGrad;
        ctx.beginPath();
        ctx.arc(bm.bx, bm.by, 42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  renderOverdrivePulse(ctx, wave) {
    const alpha = clamp(wave.life / wave.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha * 0.24;
    ctx.fillStyle = '#2ef2d6';
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#2ef2d6';
    ctx.lineWidth = 6.5;
    ctx.shadowColor = '#2ef2d6';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  renderForensicImpactRing(ctx, impact, clock, isGameOver) {
    const pulse = (isGameOver ? 48 : 38) + Math.sin(clock * 12) * 5;
    ctx.save();

    const spot = ctx.createRadialGradient(impact.x, impact.y, 10, impact.x, impact.y, pulse * 2.1);
    spot.addColorStop(0, 'rgba(255, 36, 66, 0.48)');
    spot.addColorStop(0.58, 'rgba(255, 36, 66, 0.16)');
    spot.addColorStop(1, 'rgba(255, 36, 66, 0)');
    ctx.fillStyle = spot;
    ctx.beginPath();
    ctx.arc(impact.x, impact.y, pulse * 2.1, 0, Math.PI * 2);
    ctx.fill();

    const kdx = impact.x - impact.killerX;
    const kdy = impact.y - impact.killerY;
    const kLen = Math.hypot(kdx, kdy);
    if (kLen > 24) {
      const kAng = Math.atan2(kdy, kdx);

      ctx.strokeStyle = 'rgba(255, 36, 66, 0.42)';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(impact.killerX, impact.killerY);
      ctx.lineTo(impact.x, impact.y);
      ctx.stroke();

      ctx.strokeStyle = '#ff2442';
      ctx.lineWidth = 4;
      ctx.shadowColor = '#ff2442';
      ctx.shadowBlur = 16;
      ctx.setLineDash([14, 7]);
      ctx.beginPath();
      ctx.moveTo(impact.killerX, impact.killerY);
      ctx.lineTo(impact.x, impact.y);
      ctx.stroke();
      ctx.setLineDash([]);

      const tipX = impact.x - Math.cos(kAng) * (pulse + 8);
      const tipY = impact.y - Math.sin(kAng) * (pulse + 8);
      ctx.save();
      ctx.translate(tipX, tipY);
      ctx.rotate(kAng);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#ff2442';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-11, -10);
      ctx.lineTo(-11, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(impact.killerX, impact.killerY - 32);
      ctx.lineTo(impact.killerX + 32, impact.killerY);
      ctx.lineTo(impact.killerX, impact.killerY + 32);
      ctx.lineTo(impact.killerX - 32, impact.killerY);
      ctx.closePath();
      ctx.stroke();
    }

    ctx.strokeStyle = '#ff2442';
    ctx.lineWidth = 5.5;
    ctx.shadowColor = '#ff2442';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(impact.x, impact.y, pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.8;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.arc(impact.x, impact.y, pulse * 0.66, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(impact.x, impact.y, 14, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#ff2442';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(impact.x - pulse - 16, impact.y);
    ctx.lineTo(impact.x - pulse + 8, impact.y);
    ctx.moveTo(impact.x + pulse - 8, impact.y);
    ctx.lineTo(impact.x + pulse + 16, impact.y);
    ctx.moveTo(impact.x, impact.y - pulse - 16);
    ctx.lineTo(impact.x, impact.y - pulse + 8);
    ctx.moveTo(impact.x, impact.y + pulse - 8);
    ctx.lineTo(impact.x, impact.y + pulse + 16);
    ctx.stroke();

    const badgeText = `▲ HIT BY: ${impact.sourceName}`;
    const killerAbove = impact.killerY <= impact.y;
    const labelY = killerAbove && impact.y < this.height - 130
      ? impact.y + pulse + 42
      : impact.y - pulse - 42;
    const maxRight = isGameOver && impact.x < this.width * 0.52 ? this.width * 0.5 - 190 : this.width - 210;
    const clampedX = clamp(impact.x, 210, Math.max(210, maxRight));

    ctx.font = '900 22px "Segoe UI", "Trebuchet MS", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textW = ctx.measureText(badgeText).width;
    const bw = textW + 30;
    const bh = 40;
    const bx = clampedX - bw * 0.5;
    const by = labelY - bh * 0.5;

    ctx.strokeStyle = '#ff2442';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(clampedX, labelY > impact.y ? by : by + bh);
    ctx.lineTo(impact.x, labelY > impact.y ? impact.y + pulse : impact.y - pulse);
    ctx.stroke();

    ctx.fillStyle = 'rgba(42, 7, 18, 0.96)';
    ctx.strokeStyle = '#ff2442';
    ctx.lineWidth = 3.2;
    ctx.shadowColor = '#ff2442';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(bx + 10, by);
    ctx.lineTo(bx + bw, by);
    ctx.lineTo(bx + bw - 10, by + bh);
    ctx.lineTo(bx, by + bh);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(badgeText, clampedX, labelY + 1);
    ctx.restore();
  }

  renderAimCrosshair(ctx, x, y, overdriveReady) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = overdriveReady ? '#ffd166' : '#2ef2d6';
    ctx.lineWidth = 2.4;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.moveTo(-20, 0);
    ctx.lineTo(-7, 0);
    ctx.moveTo(7, 0);
    ctx.lineTo(20, 0);
    ctx.moveTo(0, -20);
    ctx.lineTo(0, -7);
    ctx.moveTo(0, 7);
    ctx.lineTo(0, 20);
    ctx.stroke();
    ctx.restore();
  }
}
