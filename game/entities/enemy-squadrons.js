// VOLT BREAKER // PRISM ARENA — 6 Original Enemy Classes, Formation Spawner & Plasma Tethers
// Implements Skitter Drone, Lance Charger (red telegraph laser), Tether Weaver (severable 400kV
// twin plasma wire), Prism Turret (3-way telegraph spread), Pulse Mine (8-way nova), and
// Aegis Splitter (directional emerald front shield). Every lethal attack telegraphs clearly.

import {
  angleBetween,
  angleDiff,
  clamp,
  dist,
  normalizeVec,
  rayIntersectsArena,
  wrapAngle,
} from '../core/arena-physics-and-rng.js';
import { getFormationPositions } from '../config/arcade-rules-and-waves.js';

export const ENEMY_ARCHETYPES = Object.freeze({
  skitter: {
    id: 'skitter', name: 'SKITTER DRONE', role: 'Swarm Flanker', shape: 'wedge',
    radius: 18, hp: 16, speed: 175, score: 220,
    primaryColor: '#ff6b35', accentColor: '#ffd166', innerColor: '#5c2208',
    fireInterval: 2.3, telegraphDuration: 0.42, bulletSpeed: 290, crystalCount: 2,
    attackName: 'SKITTER DART BOLT', collisionName: 'SKITTER DRONE RAM',
    deathTip: 'Keep moving laterally and skim Skitter bolts inside your gold Graze Ring.',
  },
  charger: {
    id: 'charger', name: 'LANCE CHARGER', role: 'Rail Sniper', shape: 'spear',
    radius: 21, hp: 26, speed: 135, dashSpeed: 760, score: 400,
    primaryColor: '#ff2442', accentColor: '#ffd166', innerColor: '#5e0e29',
    lockInterval: 2.9, telegraphDuration: 0.72, chargeDuration: 0.56, crystalCount: 3,
    attackName: 'PRISM LANCE VOLLEY', collisionName: 'LANCE CHARGER IMPALE',
    deathTip: 'Wait for the dashed crimson rail to flash white, then Phase-Dash [SPACE] perpendicular to bank +220 GRAZE!',
  },
  weaver: {
    id: 'weaver', name: 'TETHER WEAVER', role: 'High-Voltage Pylon', shape: 'pylon',
    radius: 22, hp: 34, speed: 78, score: 480,
    primaryColor: '#ffd166', accentColor: '#fff4bd', innerColor: '#5c3906',
    tetherChargeSec: 0.85, tetherMaxRange: 440, crystalCount: 4,
    attackName: '400kV PLASMA TETHER WIRE', collisionName: 'TETHER WEAVER PYLON COLLISION',
    deathTip: 'Phase-Dash [SPACE] through the gold plasma wire to SNAP it and shock both pylons for +800!',
  },
  turret: {
    id: 'turret', name: 'PRISM TURRET', role: 'Tri-Vector Battery', shape: 'hex',
    radius: 25, hp: 46, speed: 44, score: 540,
    primaryColor: '#ff4d2e', accentColor: '#ffd166', innerColor: '#59160f',
    fireInterval: 2.55, telegraphDuration: 0.68, bulletSpeed: 270, volleyCount: 3, spreadAngle: 0.34, crystalCount: 4,
    attackName: 'PRISM TRI-SPREAD VOLLEY', collisionName: 'PRISM TURRET HULL',
    deathTip: 'Skim the outer lanes of its 3-way volley to stack Graze, then move in for a Close Kill 2x.',
  },
  mine: {
    id: 'mine', name: 'NOVA MINE', role: 'Radial Capacitor', shape: 'star',
    radius: 22, hp: 30, speed: 68, score: 420,
    primaryColor: '#ff2442', accentColor: '#ffd166', innerColor: '#541126',
    detonateRange: 175, telegraphDuration: 0.82, burstCount: 8, bulletSpeed: 255, crystalCount: 3,
    attackName: 'NOVA MINE 8-WAY BURST', collisionName: 'NOVA MINE DETONATION',
    deathTip: 'Step outside the scarlet blast ring or trigger Overdrive [E] to convert all 8 orbs into gold crystals.',
  },
  splitter: {
    id: 'splitter', name: 'AEGIS SPLITTER', role: 'Directional Shield', shape: 'rhombus',
    radius: 23, hp: 54, speed: 102, score: 620,
    primaryColor: '#d96b38', accentColor: '#2ef2a8', innerColor: '#4a2417',
    shieldArcRad: 1.45, fireInterval: 2.2, telegraphDuration: 0.55, bulletSpeed: 315, crystalCount: 5,
    attackName: 'AEGIS DEFLECTOR PLASMA', collisionName: 'AEGIS SPLITTER RAM',
    deathTip: 'Its emerald shield reflects frontal fire — Phase-Dash behind its flank for a 2x Close Kill!',
  },
});

let nextEntityId = 1;

export class EnemySquadronDirector {
  constructor(bounds) {
    this.bounds = bounds;
    this.reset();
  }

  reset() {
    this.enemies = [];
    this.enemyBullets = [];
    this.tethers = [];
    this.activeTelegraphs = [];
    this.spawnPortals = [];
    this.pendingGroups = [];
    this.waveElapsed = 0;
    this.blueprint = null;
  }

  loadWave(blueprint, player, rng) {
    this.blueprint = blueprint;
    this.waveElapsed = 0;
    this.pendingGroups = blueprint.groups.map((g) => ({ ...g, spawned: false }));
    this.spawnPortals = [];
    this.activeTelegraphs = [];
    this.clearOrphanTethers();
    // Schedule immediate spawns cleanly with 0.55s warp portals
    this.processSchedule(0, player, rng);
  }

  clearOrphanTethers() {
    this.tethers = this.tethers.filter((t) => t.active && t.a.alive && t.b.alive);
  }

  isWaveCleared(boss) {
    if (this.pendingGroups.some((g) => !g.spawned)) return false;
    if (this.spawnPortals.length > 0) return false;
    if (this.enemies.some((e) => e.alive)) return false;
    if (boss && boss.alive) return false;
    return true;
  }

  processSchedule(dt, player, rng) {
    this.waveElapsed += dt;
    for (let i = 0; i < this.pendingGroups.length; i++) {
      const group = this.pendingGroups[i];
      if (!group.spawned && this.waveElapsed >= group.delay) {
        group.spawned = true;
        this.queueFormation(group, player, rng);
      }
    }
  }

  queueFormation(group, player, rng) {
    const bp = this.blueprint;
    const isWeaverPair = group.type === 'weaver_pair';
    const rawPositions = getFormationPositions(
      group.formation,
      isWeaverPair ? 2 : group.count,
      this.bounds.width,
      this.bounds.height,
      this.bounds.inset
    );

    const pairId = isWeaverPair ? nextEntityId++ : null;

    for (let i = 0; i < rawPositions.length; i++) {
      const raw = rawPositions[i];
      const safe = this.bounds.ensureSafeSpawn(
        raw.x + rng.signed() * 14,
        raw.y + rng.signed() * 14,
        player.x,
        player.y,
        175
      );
      this.spawnPortals.push({
        id: nextEntityId++,
        x: safe.x,
        y: safe.y,
        type: isWeaverPair ? 'weaver' : group.type,
        pairId,
        pairSlot: i,
        timer: 0.62,
        maxTimer: 0.62,
        color: ENEMY_ARCHETYPES[isWeaverPair ? 'weaver' : group.type].primaryColor,
        blueprint: bp,
      });
    }
  }

  spawnEnemyImmediate(type, x, y, blueprint, pairId = null, pairSlot = 0) {
    const spec = ENEMY_ARCHETYPES[type];
    const hp = Math.round(spec.hp * blueprint.hpScale);
    const enemy = {
      id: nextEntityId++,
      type,
      spec,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: spec.radius,
      hp,
      maxHp: hp,
      angle: 0,
      spin: 0,
      alive: true,
      hitFlash: 0,
      stunTimer: 0,
      state: 'active',
      stateTimer: 0.7 + (nextEntityId % 5) * 0.25,
      telegraphProgress: 0,
      lockAngle: 0,
      lockEndX: x,
      lockEndY: y,
      pairId,
      pairSlot,
      anchorX: x,
      anchorY: y,
      orbitPhase: (nextEntityId * 1.17) % (Math.PI * 2),
      speedScale: blueprint.speedScale,
      bulletSpeedScale: blueprint.bulletSpeedScale,
      telegraphScale: blueprint.telegraphScale,
      scoreScale: blueprint.scoreScale,
    };

    this.enemies.push(enemy);

    // Pair Weaver pylons into a live severable 400kV plasma tether!
    if (type === 'weaver' && pairId !== null) {
      const partner = this.enemies.find(
        (e) => e.alive && e.type === 'weaver' && e.pairId === pairId && e.id !== enemy.id
      );
      if (partner) {
        this.tethers.push({
          id: nextEntityId++,
          a: partner,
          b: enemy,
          chargeTimer: spec.tetherChargeSec * blueprint.telegraphScale,
          maxCharge: spec.tetherChargeSec * blueprint.telegraphScale,
          active: false,
          severed: false,
          pulsePhase: 0,
        });
      }
    }

    return enemy;
  }

  spawnEnemyBullet(x, y, angle, speed, radius, color, sourceName, deathTip) {
    this.enemyBullets.push({
      id: nextEntityId++,
      x,
      y,
      prevX: x,
      prevY: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius,
      color,
      sourceName,
      deathTip,
      age: 0,
      maxLife: 6.2,
    });
  }

  update(dt, player, rng, fx, audio) {
    this.activeTelegraphs = [];
    this.processSchedule(dt, player, rng);

    // Resolve warp-in spawn portals
    for (let i = this.spawnPortals.length - 1; i >= 0; i--) {
      const p = this.spawnPortals[i];
      p.timer -= dt;
      if (p.timer <= 0) {
        this.spawnEnemyImmediate(p.type, p.x, p.y, p.blueprint, p.pairId, p.pairSlot);
        fx.spawnShockwave(p.x, p.y, 6, 36, p.color, 0.22);
        this.spawnPortals.splice(i, 1);
      }
    }

    // Update each enemy archetype
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e.alive) {
        this.enemies.splice(i, 1);
        continue;
      }

      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.stunTimer > 0) {
        e.stunTimer = Math.max(0, e.stunTimer - dt);
        e.vx *= 0.88;
        e.vy *= 0.88;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        this.bounds.clampEntity(e, e.radius + 8);
        continue;
      }

      e.orbitPhase += dt * 1.9;
      if (e.type === 'skitter') this.updateSkitter(e, dt, player, audio);
      else if (e.type === 'charger') this.updateCharger(e, dt, player, fx, audio);
      else if (e.type === 'weaver') this.updateWeaver(e, dt, player);
      else if (e.type === 'turret') this.updateTurret(e, dt, player, audio);
      else if (e.type === 'mine') this.updateMine(e, dt, player, fx, audio);
      else if (e.type === 'splitter') this.updateSplitter(e, dt, player, audio);
    }

    // Update Twin-Node Plasma Tethers
    for (let i = this.tethers.length - 1; i >= 0; i--) {
      const wire = this.tethers[i];
      if (wire.severed || !wire.a.alive || !wire.b.alive) {
        this.tethers.splice(i, 1);
        continue;
      }
      wire.pulsePhase += dt * 16;
      if (!wire.active) {
        wire.chargeTimer -= dt;
        if (wire.chargeTimer <= 0) {
          wire.active = true;
          audio.playTelegraphCharge(0.75);
        }
      }
    }

    // Update enemy projectiles
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      b.prevX = b.x;
      b.prevY = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.age += dt;
      if (b.age >= b.maxLife || this.bounds.isOutOfBounds(b.x, b.y, 26)) {
        this.enemyBullets.splice(i, 1);
      }
    }
  }

  updateSkitter(e, dt, player, audio) {
    const spec = e.spec;
    const toPlayer = normalizeVec(player.x - e.x, player.y - e.y);
    const sway = Math.sin(e.orbitPhase * 1.7) * 0.65;
    const perpX = -toPlayer.y;
    const perpY = toPlayer.x;
    const speed = spec.speed * e.speedScale;

    e.vx = (toPlayer.x * 0.72 + perpX * sway) * speed;
    e.vy = (toPlayer.y * 0.72 + perpY * sway) * speed;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.angle = Math.atan2(e.vy, e.vx);
    this.bounds.clampEntity(e, e.radius + 6);

    e.stateTimer -= dt;
    if (e.state === 'active' && e.stateTimer <= 0) {
      e.state = 'telegraph';
      e.stateTimer = spec.telegraphDuration * e.telegraphScale;
      e.lockAngle = angleBetween(e.x, e.y, player.x, player.y);
    } else if (e.state === 'telegraph') {
      const dur = spec.telegraphDuration * e.telegraphScale;
      e.telegraphProgress = clamp(1 - e.stateTimer / dur, 0, 1);
      if (e.stateTimer <= 0) {
        this.spawnEnemyBullet(
          e.x + Math.cos(e.lockAngle) * 16,
          e.y + Math.sin(e.lockAngle) * 16,
          e.lockAngle,
          spec.bulletSpeed * e.bulletSpeedScale,
          6.5,
          '#ff7b00',
          spec.attackName,
          spec.deathTip
        );
        audio.playEnemyFire('dart');
        e.state = 'active';
        e.telegraphProgress = 0;
        e.stateTimer = spec.fireInterval;
      }
    }
  }

  updateCharger(e, dt, player, fx, audio) {
    const spec = e.spec;
    if (e.state === 'active') {
      // Strafe at comfortable sniping distance
      const d = dist(e.x, e.y, player.x, player.y);
      const toP = normalizeVec(player.x - e.x, player.y - e.y);
      const desired = d < 240 ? -0.8 : d > 390 ? 0.85 : 0.15;
      const strafe = Math.cos(e.orbitPhase * 0.9) * 0.85;
      const spd = spec.speed * e.speedScale;
      e.vx = (toP.x * desired - toP.y * strafe) * spd;
      e.vy = (toP.y * desired + toP.x * strafe) * spd;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.angle = angleBetween(e.x, e.y, player.x, player.y);
      this.bounds.clampEntity(e, e.radius + 10);

      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'telegraph';
        e.stateTimer = spec.telegraphDuration * e.telegraphScale;
        e.lockAngle = angleBetween(e.x, e.y, player.x, player.y);
        audio.playTelegraphCharge(1.0);
      }
    } else if (e.state === 'telegraph') {
      const dur = spec.telegraphDuration * e.telegraphScale;
      e.stateTimer -= dt;
      e.telegraphProgress = clamp(1 - e.stateTimer / dur, 0, 1);

      // Track slightly during first half of lock-on, then freeze rail so dodge is 100% fair!
      if (e.telegraphProgress < 0.5) {
        const targetAng = angleBetween(e.x, e.y, player.x, player.y);
        e.lockAngle = wrapAngle(e.lockAngle + angleDiff(e.lockAngle, targetAng) * clamp(dt * 4.5, 0, 1));
      }
      e.angle = e.lockAngle;

      const hitWall = rayIntersectsArena(e.x, e.y, Math.cos(e.lockAngle), Math.sin(e.lockAngle), this.bounds);
      e.lockEndX = hitWall.x;
      e.lockEndY = hitWall.y;
      this.activeTelegraphs.push({
        ax: e.x,
        ay: e.y,
        bx: hitWall.x,
        by: hitWall.y,
        progress: e.telegraphProgress,
        color: '#ff1e56',
        kind: 'lance',
      });

      if (e.stateTimer <= 0) {
        e.state = 'charging';
        e.stateTimer = spec.chargeDuration;
        const dashSpd = spec.dashSpeed * e.speedScale;
        e.vx = Math.cos(e.lockAngle) * dashSpd;
        e.vy = Math.sin(e.lockAngle) * dashSpd;
        fx.spawnBurst(e.x, e.y, 10, '#ff1e56', 180, 0.25);
        audio.playEnemyFire('lance');
      }
    } else if (e.state === 'charging') {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.stateTimer -= dt;
      const hitRail = this.bounds.clampEntity(e, e.radius + 8);
      if (hitRail || e.stateTimer <= 0) {
        if (hitRail) {
          fx.spawnBurst(e.x, e.y, 9, '#ff5c8a', 190, 0.24);
        }
        e.state = 'active';
        e.telegraphProgress = 0;
        e.stateTimer = spec.lockInterval;
        e.vx *= 0.2;
        e.vy *= 0.2;
      }
    }
  }

  updateWeaver(e, dt) {
    const spec = e.spec;
    const swayX = Math.cos(e.orbitPhase * 0.72 + e.pairSlot * 1.6) * spec.speed * e.speedScale;
    const swayY = Math.sin(e.orbitPhase * 0.55 + e.pairSlot * 2.1) * spec.speed * 0.55 * e.speedScale;
    e.vx = swayX;
    e.vy = swayY;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.spin += dt * 2.4;
    this.bounds.bounceEntity(e, e.radius + 16, 0.95);
  }

  updateTurret(e, dt, player, audio) {
    const spec = e.spec;
    // Slow geometric patrol + crisp aim toward player
    e.x += Math.cos(e.orbitPhase * 0.6) * spec.speed * e.speedScale * dt;
    e.y += Math.sin(e.orbitPhase * 0.48) * spec.speed * e.speedScale * dt;
    this.bounds.clampEntity(e, e.radius + 14);
    e.spin += dt * 1.1;

    if (e.state === 'active') {
      e.angle = angleBetween(e.x, e.y, player.x, player.y);
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'telegraph';
        e.stateTimer = spec.telegraphDuration * e.telegraphScale;
        e.lockAngle = angleBetween(e.x, e.y, player.x, player.y);
        audio.playTelegraphCharge(0.85);
      }
    } else if (e.state === 'telegraph') {
      const dur = spec.telegraphDuration * e.telegraphScale;
      e.stateTimer -= dt;
      e.telegraphProgress = clamp(1 - e.stateTimer / dur, 0, 1);
      e.angle = e.lockAngle;

      // Project all 3 spread sightlines so player can position directly into Graze lanes!
      const half = Math.floor(spec.volleyCount / 2);
      for (let k = -half; k <= half; k++) {
        const ang = e.lockAngle + k * spec.spreadAngle;
        this.activeTelegraphs.push({
          ax: e.x,
          ay: e.y,
          bx: e.x + Math.cos(ang) * 260,
          by: e.y + Math.sin(ang) * 260,
          progress: e.telegraphProgress,
          color: '#ffb703',
          kind: 'turret',
        });
      }

      if (e.stateTimer <= 0) {
        for (let k = -half; k <= half; k++) {
          const ang = e.lockAngle + k * spec.spreadAngle;
          this.spawnEnemyBullet(
            e.x + Math.cos(ang) * 20,
            e.y + Math.sin(ang) * 20,
            ang,
            spec.bulletSpeed * e.bulletSpeedScale,
            7.2,
            '#ff4d2e',
            spec.attackName,
            spec.deathTip
          );
        }
        audio.playEnemyFire('volley');
        e.state = 'active';
        e.telegraphProgress = 0;
        e.stateTimer = spec.fireInterval;
      }
    }
  }

  updateMine(e, dt, player, fx, audio) {
    const spec = e.spec;
    e.spin += dt * (e.state === 'telegraph' ? 8.5 : 1.8);
    if (e.state === 'active') {
      const toP = normalizeVec(player.x - e.x, player.y - e.y);
      const spd = spec.speed * e.speedScale;
      e.vx = toP.x * spd;
      e.vy = toP.y * spd;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      this.bounds.clampEntity(e, e.radius + 14);
      e.stateTimer -= dt;
      const d = dist(e.x, e.y, player.x, player.y);
      if (d <= spec.detonateRange || e.stateTimer <= -2.2) {
        e.state = 'telegraph';
        e.stateTimer = spec.telegraphDuration * e.telegraphScale;
        audio.playTelegraphCharge(1.2);
      }
    } else if (e.state === 'telegraph') {
      const dur = spec.telegraphDuration * e.telegraphScale;
      e.stateTimer -= dt;
      e.telegraphProgress = clamp(1 - e.stateTimer / dur, 0, 1);
      if (e.stateTimer <= 0) {
        const count = spec.burstCount;
        const offset = e.spin;
        for (let k = 0; k < count; k++) {
          const ang = offset + (k / count) * Math.PI * 2;
          this.spawnEnemyBullet(
            e.x + Math.cos(ang) * 14,
            e.y + Math.sin(ang) * 14,
            ang,
            spec.bulletSpeed * e.bulletSpeedScale,
            7,
            '#ff2ec4',
            spec.attackName,
            spec.deathTip
          );
        }
        fx.spawnShockwave(e.x, e.y, 12, 86, '#ff2ec4', 0.3);
        audio.playEnemyFire('nova');
        e.state = 'active';
        e.telegraphProgress = 0;
        e.stateTimer = 2.6;
      }
    }
  }

  updateSplitter(e, dt, player, audio) {
    const spec = e.spec;
    const targetAng = angleBetween(e.x, e.y, player.x, player.y);
    // Shield turns at readable angular rate so player can flank or Phase-Dash behind it!
    e.angle = wrapAngle(e.angle + angleDiff(e.angle, targetAng) * clamp(dt * 2.25, 0, 1));
    const spd = spec.speed * e.speedScale;
    e.vx = Math.cos(e.angle) * spd;
    e.vy = Math.sin(e.angle) * spd;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    this.bounds.clampEntity(e, e.radius + 12);

    e.stateTimer -= dt;
    if (e.state === 'active' && e.stateTimer <= 0) {
      e.state = 'telegraph';
      e.stateTimer = spec.telegraphDuration * e.telegraphScale;
    } else if (e.state === 'telegraph') {
      const dur = spec.telegraphDuration * e.telegraphScale;
      e.telegraphProgress = clamp(1 - e.stateTimer / dur, 0, 1);
      if (e.stateTimer <= 0) {
        const spread = [-0.18, 0.18];
        for (let i = 0; i < spread.length; i++) {
          const ang = e.angle + spread[i];
          this.spawnEnemyBullet(
            e.x + Math.cos(ang) * 20,
            e.y + Math.sin(ang) * 20,
            ang,
            spec.bulletSpeed * e.bulletSpeedScale,
            6.8,
            '#ff6b35',
            spec.attackName,
            spec.deathTip
          );
        }
        audio.playEnemyFire('dart');
        e.state = 'active';
        e.telegraphProgress = 0;
        e.stateTimer = spec.fireInterval;
      }
    }
  }

  isShotBlockedByShield(enemy, bulletX, bulletY) {
    if (enemy.type !== 'splitter' || enemy.stunTimer > 0) return false;
    const hitAngle = angleBetween(enemy.x, enemy.y, bulletX, bulletY);
    return Math.abs(angleDiff(enemy.angle, hitAngle)) <= enemy.spec.shieldArcRad * 0.5;
  }

  severTether(wire, hitX, hitY, fx) {
    wire.severed = true;
    wire.active = false;
    const blastDamage = 26;
    const targets = [wire.a, wire.b];
    for (let i = 0; i < targets.length; i++) {
      const pylon = targets[i];
      if (!pylon.alive) continue;
      pylon.hp -= blastDamage;
      pylon.hitFlash = 0.25;
      pylon.stunTimer = 1.4;
      fx.spawnBurst(pylon.x, pylon.y, 14, '#ffe066', 240, 0.34);
    }
    fx.spawnShockwave(hitX, hitY, 12, 92, '#ffb703', 0.32, 4);
    fx.spawnBurst(hitX, hitY, 22, '#fff0a6', 320, 0.38);
    fx.addShake(7);
  }
}
