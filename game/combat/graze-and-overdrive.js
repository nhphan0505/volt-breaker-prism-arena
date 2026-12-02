// VOLT BREAKER // PRISM ARENA — Risk-Reward Graze Scoring & Overdrive EMP Conversion Engine
// Drives the core 10-second rule: skimming fire boosts Graze x1..x8 and charges Overdrive EMP,
// converting lethal bullets into gold crystals, while rewarding Close Kills (2x) & Tether Snaps.

import {
  ARENA_CONFIG,
  DIFFICULTY_PROFILES,
  SCORING_RULES,
} from '../config/arcade-rules-and-waves.js';
import {
  checkGrazeAnnulus,
  circleHitsCircle,
  clamp,
  dist,
  pointToSegmentClosest,
  sweptDashHitsSegment,
} from '../core/arena-physics-and-rng.js';

export class OverdriveEmpSystem {
  resolveActivePulse(world, scoring, fx, audio) {
    const player = world.player;
    const wave = player.overdrivePulseWave;
    if (!wave) return;

    const squadrons = world.squadrons;
    const bossCtrl = world.bossController;
    const boss = bossCtrl.boss;

    for (let i = squadrons.enemyBullets.length - 1; i >= 0; i--) {
      const eb = squadrons.enemyBullets[i];
      if (dist(wave.x, wave.y, eb.x, eb.y) <= wave.radius) {
        scoring.stats.bulletsConverted++;
        scoring.addScore(SCORING_RULES.overdriveConvertPoints * scoring.multiplier, null);
        scoring.spawnCrystals(world, eb.x, eb.y, 1, '#ffd166');
        fx.spawnBurst(eb.x, eb.y, 5, '#2ef2d6', 140, 0.22);
        squadrons.enemyBullets.splice(i, 1);
      }
    }

    for (let i = 0; i < squadrons.enemies.length; i++) {
      const e = squadrons.enemies[i];
      if (!e.alive || wave.damagedIds.has(e.id)) continue;
      if (dist(wave.x, wave.y, e.x, e.y) <= wave.radius + e.radius) {
        wave.damagedIds.add(e.id);
        e.hp -= SCORING_RULES.overdrivePulseDamage;
        e.hitFlash = 0.2;
        e.stunTimer = Math.max(e.stunTimer, 0.55);
        if (e.hp <= 0) {
          scoring.handleEnemyKilled(world, e, player.isPointBlank(e.x, e.y), fx, audio);
        }
      }
    }

    if (boss && boss.alive && !wave.damagedIds.has(boss.id)) {
      if (dist(wave.x, wave.y, boss.x, boss.y) <= wave.radius + boss.radius) {
        wave.damagedIds.add(boss.id);
        const killed = bossCtrl.damageCore(SCORING_RULES.overdrivePulseDamage * 1.15, fx, audio);
        if (killed) scoring.onBossDefeated(world, boss, fx);
      }
    }
  }
}

export class GrazeScoringEngine {
  constructor(highScoreStore, deathTracker) {
    this.highScoreStore = highScoreStore;
    this.deathTracker = deathTracker;
    this.overdriveEmp = new OverdriveEmpSystem();
    this.difficultyId = 'arcade';
    this.resetRun('arcade');
  }

  get highScores() {
    return this.highScoreStore.rows;
  }

  get lastImpact() {
    return this.deathTracker.lastImpact;
  }

  saveHighScore(initials, wave) {
    return this.highScoreStore.saveEntry(initials, this.score, wave, this.difficultyId);
  }

  getTopScore() {
    return this.highScoreStore.getTopScore(this.score);
  }

  computeRankGrade() {
    return this.highScoreStore.computeRankGrade(this.score);
  }

  resetRun(difficultyId = 'arcade') {
    this.difficultyId = difficultyId;
    const profile = DIFFICULTY_PROFILES[difficultyId] || DIFFICULTY_PROFILES.arcade;
    this.profile = profile;

    this.score = 0;
    this.lives = profile.startingLives;
    this.maxLives = Math.max(profile.startingLives, 3);
    this.credits = ARENA_CONFIG.startingCredits;
    this.nextExtraLifeIdx = 0;

    this.multiplier = 1;
    this.grazeProgress = 0;
    this.multiplierTimer = 0;
    this.multiplierMaxTimer = SCORING_RULES.multiplierDecayBaseSec;
    this.waveNoHit = true;

    this.stats = {
      grazeCount: 0,
      grazeBonus: 0,
      closeKills: 0,
      tetherSnaps: 0,
      bulletsConverted: 0,
      enemiesDestroyed: 0,
      maxMultiplier: 1,
      waveReached: 1,
      isNewRecord: false,
    };

    this.deathTracker.reset();
  }

  onPlayerDamaged() {
    this.waveNoHit = false;
    this.multiplier = Math.max(1, Math.floor(this.multiplier * 0.5));
    this.grazeProgress = 0;
    this.multiplierTimer = 2.2;
  }

  addScore(points, fx, x = null, y = null, tag = null, color = '#ffd166', scale = 1.0) {
    const earned = Math.round(points * this.profile.scoreScale);
    this.score += earned;
    if (this.highScoreStore.isNewRecord(this.score)) {
      this.stats.isNewRecord = true;
    }

    if (
      this.nextExtraLifeIdx < ARENA_CONFIG.extraLifeMilestones.length &&
      this.score >= ARENA_CONFIG.extraLifeMilestones[this.nextExtraLifeIdx]
    ) {
      this.nextExtraLifeIdx++;
      if (this.lives < ARENA_CONFIG.maxLives) {
        this.lives++;
        if (fx && x !== null && y !== null) {
          fx.spawnCallout(x, y - 54, '1UP EXTRA CORE!', '#2ef2a8', 1.28);
        }
      }
    }

    if (fx && tag && x !== null && y !== null) {
      fx.spawnCallout(x, y, `${tag} +${earned.toLocaleString('en-US')}`, color, scale);
    }
    return earned;
  }

  registerGraze(player, hx, hy, basePoints, chargeAmount, fx, audio, label = 'GRAZE') {
    this.stats.grazeCount++;
    this.grazeProgress++;

    const stepsNeeded = SCORING_RULES.grazeStepsPerTier;
    if (this.grazeProgress >= stepsNeeded && this.multiplier < 8) {
      this.grazeProgress = 0;
      this.multiplier = Math.min(8, this.multiplier + 1);
      if (this.multiplier > this.stats.maxMultiplier) {
        this.stats.maxMultiplier = this.multiplier;
      }
    } else if (this.multiplier === 8) {
      this.grazeProgress = stepsNeeded;
    }

    const decaySpan = Math.max(
      SCORING_RULES.multiplierDecayMinSec,
      (SCORING_RULES.multiplierDecayBaseSec - (this.multiplier - 1) * 0.25) / this.profile.grazeDecayScale
    );
    this.multiplierMaxTimer = decaySpan;
    this.multiplierTimer = decaySpan;

    const earned = this.addScore(basePoints * this.multiplier, null);
    this.stats.grazeBonus += earned;
    const wasReady = player.overdrive >= SCORING_RULES.overdriveMax;
    player.addOverdrive(chargeAmount);
    if (!wasReady && player.overdrive >= SCORING_RULES.overdriveMax) {
      audio.playOverdriveReady();
    }
    player.registerGrazeVisual(hx, hy, '#ffd166');

    const midX = (player.x + hx) * 0.5;
    const midY = (player.y + hy) * 0.5;
    fx.spawnBurst(midX, midY, 5, '#ffd166', 145, 0.2);

    if (this.stats.grazeCount % 2 === 1 || this.multiplier >= 4) {
      fx.spawnCallout(
        player.x + (player.x - hx) * 0.25,
        player.y - 38,
        `${label} x${this.multiplier}! +${earned.toLocaleString('en-US')}`,
        '#ffd166',
        this.multiplier >= 6 ? 1.12 : 0.96
      );
    }
    audio.playGraze(this.multiplier);
    return earned;
  }

  updateMultiplierDecay(dt) {
    if (this.multiplier <= 1 && this.grazeProgress === 0) return;
    this.multiplierTimer -= dt;
    if (this.multiplierTimer <= 0) {
      if (this.multiplier > 1) {
        this.multiplier--;
        this.grazeProgress = 0;
        this.multiplierTimer = 2.0;
        this.multiplierMaxTimer = 2.0;
      } else {
        this.grazeProgress = 0;
        this.multiplierTimer = 0;
      }
    }
  }

  getMultiplierDecayRatio() {
    if (this.multiplier <= 1 && this.grazeProgress === 0) return 0;
    return clamp(this.multiplierTimer / Math.max(0.01, this.multiplierMaxTimer), 0, 1);
  }

  recordWaveClear(waveNumber, player, fx, audio) {
    const base = SCORING_RULES.waveClearBaseBonus + waveNumber * 250;
    const noHit = this.waveNoHit ? SCORING_RULES.waveNoHitBonus : 0;
    const total = this.addScore(base + noHit, null);
    const label = this.waveNoHit
      ? `WAVE ${String(waveNumber).padStart(2, '0')} NO-HIT CLEAR!`
      : `WAVE ${String(waveNumber).padStart(2, '0')} CLEARED!`;
    fx.spawnCallout(player.x, player.y - 54, `${label} +${total.toLocaleString('en-US')}`, '#2ef2a8', 1.2);
    audio.playWaveClear();
    this.waveNoHit = true;
    this.stats.waveReached = Math.max(this.stats.waveReached, waveNumber + 1);
  }

  recordPlayerHit(player, waveNumber, impactX, impactY, sourceName, deathTip, killerX, killerY, fx, audio, isAttract) {
    return this.deathTracker.recordImpact({
      player,
      scoring: this,
      waveNumber,
      impactX,
      impactY,
      sourceName,
      deathTip,
      killerX,
      killerY,
      fx,
      audio,
      isAttract,
    });
  }

  spawnCrystals(world, x, y, count, color = '#ffd166') {
    for (let i = 0; i < count; i++) {
      const ang = world.rng.angle();
      const spd = world.rng.range(60, 175);
      world.crystals.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: 7.5,
        color,
        life: 7.5,
        spin: world.rng.angle(),
      });
    }
  }

  handleEnemyKilled(world, enemy, wasPointBlank, fx, audio) {
    enemy.alive = false;
    this.stats.enemiesDestroyed++;
    const base = enemy.spec.score * enemy.scoreScale;
    const closeMult = wasPointBlank ? SCORING_RULES.pointBlankMultiplier : 1;
    const totalPoints = base * this.multiplier * closeMult;

    if (wasPointBlank) {
      this.stats.closeKills++;
      world.player.refundDashCooldown(0.24);
      world.player.addOverdrive(5.5);
      this.addScore(totalPoints, fx, enemy.x, enemy.y - 20, 'CLOSE KILL x2!', '#2ef2a8', 1.1);
      fx.spawnShockwave(enemy.x, enemy.y, 12, 86, '#2ef2a8', 0.3, 3.8);
      audio.playCloseKill();
    } else {
      world.player.addOverdrive(3.0);
      this.addScore(totalPoints, fx, enemy.x, enemy.y - 14, '', '#8efce9', 0.88);
      audio.playExplosion('medium');
    }

    fx.spawnBurst(enemy.x, enemy.y, 20, enemy.spec.primaryColor, 265, 0.38);
    fx.spawnBurst(enemy.x, enemy.y, 9, '#ffffff', 165, 0.24);
    fx.addShake(wasPointBlank ? 5 : 3);
    this.spawnCrystals(world, enemy.x, enemy.y, enemy.spec.crystalCount);
  }

  resolveCombatFrame(world, dt, nowSec, fx, audio, isAttract) {
    const player = world.player;
    const squadrons = world.squadrons;
    const bossCtrl = world.bossController;
    const boss = bossCtrl.boss;

    this.updateMultiplierDecay(dt);
    this.overdriveEmp.resolveActivePulse(world, this, fx, audio);

    for (let bi = player.bullets.length - 1; bi >= 0; bi--) {
      const b = player.bullets[bi];
      let consumed = false;

      for (let ei = 0; ei < squadrons.enemies.length; ei++) {
        const e = squadrons.enemies[ei];
        if (!e.alive) continue;
        if (circleHitsCircle(b.x, b.y, b.radius, e.x, e.y, e.radius)) {
          consumed = true;
          if (squadrons.isShotBlockedByShield(e, b.x, b.y)) {
            fx.spawnBurst(b.x, b.y, 5, '#2ef2a8', 150, 0.16);
            audio.playShieldPing();
          } else {
            e.hp -= b.damage;
            e.hitFlash = 0.08;
            fx.spawnBurst(b.x, b.y, 4, b.color, 130, 0.15);
            if (e.hp <= 0) {
              this.handleEnemyKilled(world, e, player.isPointBlank(e.x, e.y), fx, audio);
            }
          }
          break;
        }
      }

      if (!consumed && boss && boss.alive) {
        for (let pi = 0; pi < boss.pylons.length; pi++) {
          const pylon = boss.pylons[pi];
          if (!pylon.alive) continue;
          if (circleHitsCircle(b.x, b.y, b.radius, pylon.x, pylon.y, pylon.radius)) {
            consumed = true;
            fx.spawnBurst(b.x, b.y, 4, '#ffd166', 140, 0.14);
            const broken = bossCtrl.damagePylon(pylon, b.damage, fx, audio);
            if (broken) {
              this.addScore(1500 * this.multiplier, null);
              this.spawnCrystals(world, pylon.x, pylon.y, 6, '#ffd166');
            }
            break;
          }
        }
        if (!consumed && circleHitsCircle(b.x, b.y, b.radius, boss.x, boss.y, boss.radius)) {
          consumed = true;
          fx.spawnBurst(b.x, b.y, 4, '#ff5c77', 150, 0.14);
          const defeated = bossCtrl.damageCore(b.damage, fx, audio);
          if (defeated) this.onBossDefeated(world, boss, fx);
        }
      }

      if (consumed) player.bullets.splice(bi, 1);
    }

    for (let i = world.crystals.length - 1; i >= 0; i--) {
      const c = world.crystals[i];
      c.life -= dt;
      c.spin += dt * 5;
      const d = dist(player.x, player.y, c.x, c.y);
      if (d < 185) {
        const pull = clamp((185 - d) / 185, 0.15, 1) * 760;
        c.vx += ((player.x - c.x) / Math.max(1, d)) * pull * dt * 7;
        c.vy += ((player.y - c.y) / Math.max(1, d)) * pull * dt * 7;
      }
      c.vx *= 0.94;
      c.vy *= 0.94;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      world.bounds.clampEntity(c, 12);

      if (d <= player.visualRadius + c.radius + 10) {
        this.addScore(SCORING_RULES.crystalPickupPoints * this.multiplier, null);
        player.addOverdrive(1.1);
        audio.playCrystalPickup();
        world.crystals.splice(i, 1);
      } else if (c.life <= 0) {
        world.crystals.splice(i, 1);
      }
    }

    for (let i = squadrons.tethers.length - 1; i >= 0; i--) {
      const wire = squadrons.tethers[i];
      if (!wire.active || wire.severed) continue;

      if (player.isDashing()) {
        const severHit = sweptDashHitsSegment(
          player.prevX,
          player.prevY,
          player.x,
          player.y,
          wire.a.x,
          wire.a.y,
          wire.b.x,
          wire.b.y,
          26
        );
        if (severHit) {
          squadrons.severTether(wire, severHit.x, severHit.y, fx);
          this.stats.tetherSnaps++;
          player.addOverdrive(SCORING_RULES.tetherSnapOverdriveCharge);
          player.refundDashCooldown(0.32);
          this.addScore(
            SCORING_RULES.tetherSnapBasePoints * this.multiplier,
            fx,
            severHit.x,
            severHit.y - 24,
            'TETHER SNAP!',
            '#ffd166',
            1.28
          );
          audio.playTetherSnap();
          if (wire.a.alive && wire.a.hp <= 0) this.handleEnemyKilled(world, wire.a, true, fx, audio);
          if (wire.b.alive && wire.b.hp <= 0) this.handleEnemyKilled(world, wire.b, true, fx, audio);
          continue;
        }
      }

      const cl = pointToSegmentClosest(player.x, player.y, wire.a.x, wire.a.y, wire.b.x, wire.b.y);
      const wireDist = Math.sqrt(cl.distSq);
      if (wireDist <= player.coreRadius + 6) {
        if (!player.isInvulnerable()) {
          return this.recordPlayerHit(
            player,
            world.waveNumber,
            cl.x,
            cl.y,
            wire.a.spec.attackName,
            wire.a.spec.deathTip,
            (wire.a.x + wire.b.x) * 0.5,
            (wire.a.y + wire.b.y) * 0.5,
            fx,
            audio,
            isAttract
          );
        }
      } else if (wireDist <= player.grazeRadius + 6 && player.canGrazeHazard(`wire_${wire.id}`, nowSec)) {
        this.registerGraze(
          player,
          cl.x,
          cl.y,
          SCORING_RULES.grazeLaserPoints,
          SCORING_RULES.grazeLaserCharge,
          fx,
          audio,
          'ARC GRAZE'
        );
      }
    }

    for (let i = squadrons.enemyBullets.length - 1; i >= 0; i--) {
      const eb = squadrons.enemyBullets[i];
      const check = checkGrazeAnnulus(
        player.x,
        player.y,
        player.coreRadius,
        player.grazeRadius,
        eb.x,
        eb.y,
        eb.radius
      );

      if (check.hit) {
        if (!player.isInvulnerable()) {
          squadrons.enemyBullets.splice(i, 1);
          return this.recordPlayerHit(
            player,
            world.waveNumber,
            eb.x,
            eb.y,
            eb.sourceName,
            eb.deathTip,
            eb.x - eb.vx * 0.25,
            eb.y - eb.vy * 0.25,
            fx,
            audio,
            isAttract
          );
        } else if (player.canGrazeHazard(`eb_${eb.id}`, nowSec)) {
          this.registerGraze(
            player,
            eb.x,
            eb.y,
            SCORING_RULES.grazeBasePoints,
            SCORING_RULES.grazeOverdriveCharge,
            fx,
            audio,
            'PHASE GRAZE'
          );
        }
      } else if (check.grazed && player.canGrazeHazard(`eb_${eb.id}`, nowSec)) {
        this.registerGraze(
          player,
          eb.x,
          eb.y,
          SCORING_RULES.grazeBasePoints,
          SCORING_RULES.grazeOverdriveCharge,
          fx,
          audio,
          'GRAZE'
        );
      }
    }

    for (let i = 0; i < squadrons.enemies.length; i++) {
      const e = squadrons.enemies[i];
      if (!e.alive) continue;
      const check = checkGrazeAnnulus(
        player.x,
        player.y,
        player.coreRadius,
        player.grazeRadius,
        e.x,
        e.y,
        e.radius * 0.82
      );
      if (check.hit) {
        if (!player.isInvulnerable()) {
          const attackLabel = e.state === 'charging' ? e.spec.attackName : e.spec.collisionName;
          return this.recordPlayerHit(
            player,
            world.waveNumber,
            (player.x + e.x) * 0.5,
            (player.y + e.y) * 0.5,
            attackLabel,
            e.spec.deathTip,
            e.x,
            e.y,
            fx,
            audio,
            isAttract
          );
        } else if (player.canGrazeHazard(`hull_${e.id}`, nowSec)) {
          this.registerGraze(
            player,
            e.x,
            e.y,
            SCORING_RULES.grazeEnemyHullPoints,
            SCORING_RULES.grazeOverdriveCharge,
            fx,
            audio,
            'HULL GRAZE'
          );
        }
      } else if (check.grazed && player.canGrazeHazard(`hull_${e.id}`, nowSec)) {
        this.registerGraze(
          player,
          e.x,
          e.y,
          SCORING_RULES.grazeEnemyHullPoints,
          SCORING_RULES.grazeOverdriveCharge,
          fx,
          audio,
          'GRAZE'
        );
      }
    }

    if (boss && boss.alive) {
      for (let i = 0; i < boss.beams.length; i++) {
        const bm = boss.beams[i];
        if (!bm.active) continue;
        const cl = pointToSegmentClosest(player.x, player.y, bm.ax, bm.ay, bm.bx, bm.by);
        const bd = Math.sqrt(cl.distSq);
        if (bd <= player.coreRadius + bm.width * 0.45) {
          if (!player.isInvulnerable()) {
            return this.recordPlayerHit(
              player,
              world.waveNumber,
              cl.x,
              cl.y,
              boss.spec.beamAttackName,
              boss.spec.deathTip,
              boss.x,
              boss.y,
              fx,
              audio,
              isAttract
            );
          }
        } else if (bd <= player.grazeRadius + bm.width * 0.5 && player.canGrazeHazard(`beam_${bm.id}`, nowSec)) {
          this.registerGraze(
            player,
            cl.x,
            cl.y,
            SCORING_RULES.grazeLaserPoints,
            SCORING_RULES.grazeLaserCharge,
            fx,
            audio,
            'BEAM GRAZE'
          );
        }
      }

      if (circleHitsCircle(player.x, player.y, player.coreRadius, boss.x, boss.y, boss.radius * 0.9)) {
        if (!player.isInvulnerable()) {
          return this.recordPlayerHit(
            player,
            world.waveNumber,
            player.x,
            player.y,
            `${boss.spec.name} CORE COLLISION`,
            boss.spec.deathTip,
            boss.x,
            boss.y,
            fx,
            audio,
            isAttract
          );
        }
      }
    }

    return null;
  }

  onBossDefeated(world, boss, fx) {
    const earned = this.addScore(
      boss.spec.score * this.multiplier * boss.scoreScale,
      fx,
      boss.x,
      boss.y - 38,
      'BOSS SHATTERED!',
      '#ffd166',
      1.45
    );
    this.spawnCrystals(world, boss.x, boss.y, 18, '#ffd166');
    world.squadrons.enemyBullets = [];
    return earned;
  }
}
