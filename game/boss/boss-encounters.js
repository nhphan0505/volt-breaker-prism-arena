// VOLT BREAKER // PRISM ARENA — Multi-Phase Boss Titan Catalog & Encounter Controller
// Orchestrates 4 bespoke Boss Titans every 5 waves (Prism Warden, Volt Hydra, Arc Sovereign,
// Omega Capacitor) with destructible orbiting shield-pylons, safe-lane beams & spiral volleys.

import {
  angleBetween,
  clamp,
  rayIntersectsArena,
  wrapAngle,
} from '../core/arena-physics-and-rng.js';

export const BOSS_ARCHETYPES = Object.freeze({
  prism_warden: {
    id: 'prism_warden',
    name: 'PRISM WARDEN // MK-I',
    subtitle: 'TRI-PYLON LASER ARCHITECT',
    waveNumber: 5,
    radius: 78,
    maxHp: 640,
    pylonCount: 3,
    pylonHp: 95,
    pylonOrbitRadius: 140,
    primaryColor: '#ff2442',
    accentColor: '#ffd166',
    coreColor: '#ffe066',
    score: 6000,
    beamAttackName: 'PRISM WARDEN SWEEP BEAM',
    volleyAttackName: 'PRISM WARDEN SPIRAL BARRAGE',
    deathTip: 'Shatter its orbiting brass pylons to expose the core, and skim its sweep beams for rapid Overdrive.',
  },
  volt_hydra: {
    id: 'volt_hydra',
    name: 'VOLT HYDRA // MK-II',
    subtitle: 'TWIN-NODE CAPACITOR BEHEMOTH',
    waveNumber: 10,
    radius: 82,
    maxHp: 920,
    pylonCount: 4,
    pylonHp: 115,
    pylonOrbitRadius: 148,
    primaryColor: '#ff5a00',
    accentColor: '#2ef2a8',
    coreColor: '#ffffff',
    score: 9000,
    beamAttackName: 'VOLT HYDRA CROSS-GRID LASER',
    volleyAttackName: 'VOLT HYDRA ARC VOLLEY',
    deathTip: 'Read the pulsing crimson cross-grid corridors before they ignite hot.',
  },
  arc_sovereign: {
    id: 'arc_sovereign',
    name: 'ARC SOVEREIGN // MK-III',
    subtitle: 'ORBITAL TELEGRAPH DREADNOUGHT',
    waveNumber: 15,
    radius: 86,
    maxHp: 1240,
    pylonCount: 4,
    pylonHp: 145,
    pylonOrbitRadius: 154,
    primaryColor: '#ff2442',
    accentColor: '#2ef2d6',
    coreColor: '#ffd166',
    score: 12500,
    beamAttackName: 'ARC SOVEREIGN PRISM LATTICE',
    volleyAttackName: 'ARC SOVEREIGN NOVA CURTAIN',
    deathTip: 'Stay near mid-arena during the rotating lattice sweep so you can Phase-Dash across one beam at a time.',
  },
  omega_capacitor: {
    id: 'omega_capacitor',
    name: 'OMEGA CAPACITOR // MK-IV',
    subtitle: 'APEX PHOSPHOR OVERLORD',
    waveNumber: 20,
    radius: 90,
    maxHp: 1620,
    pylonCount: 5,
    pylonHp: 165,
    pylonOrbitRadius: 160,
    primaryColor: '#ff2442',
    accentColor: '#ffd166',
    coreColor: '#2ef2d6',
    score: 18000,
    beamAttackName: 'OMEGA CAPACITOR APOCALYPSE RAIL',
    volleyAttackName: 'OMEGA CAPACITOR STORM RING',
    deathTip: 'Save Overdrive [E] for Phase 3 bullet storms to convert dense fire into gold crystal bursts.',
  },
});

let nextBossHazardId = 90000;

export class BossEncounterController {
  constructor(bounds) {
    this.bounds = bounds;
    this.boss = null;
  }

  reset() {
    this.boss = null;
  }

  spawnBoss(bossId, blueprint, fx, audio) {
    const spec = BOSS_ARCHETYPES[bossId] || BOSS_ARCHETYPES.prism_warden;
    const maxHp = Math.round(spec.maxHp * blueprint.hpScale);
    const cx = this.bounds.centerX;
    const cy = this.bounds.top + 190;

    const pylons = [];
    for (let i = 0; i < spec.pylonCount; i++) {
      const baseAngle = (i / spec.pylonCount) * Math.PI * 2;
      pylons.push({
        id: nextBossHazardId++,
        index: i,
        angle: baseAngle,
        x: cx + Math.cos(baseAngle) * spec.pylonOrbitRadius,
        y: cy + Math.sin(baseAngle) * spec.pylonOrbitRadius,
        radius: 26,
        hp: Math.round(spec.pylonHp * blueprint.hpScale),
        maxHp: Math.round(spec.pylonHp * blueprint.hpScale),
        alive: true,
        hitFlash: 0,
      });
    }

    this.boss = {
      id: nextBossHazardId++,
      bossId: spec.id,
      spec,
      x: cx,
      y: cy,
      targetX: cx,
      targetY: cy,
      radius: spec.radius,
      hp: maxHp,
      maxHp,
      phase: 1,
      alive: true,
      hitFlash: 0,
      orbitAngle: 0,
      innerSpin: 0,
      moveClock: 0,
      pylons,
      beams: [],
      attackState: 'spiral',
      attackTimer: 2.2,
      spiralSubTimer: 0,
      spiralAngle: 0,
      beamSpinRate: 0.42,
      bulletSpeedScale: blueprint.bulletSpeedScale,
      telegraphScale: blueprint.telegraphScale,
      scoreScale: blueprint.scoreScale,
      exposedMultiplier: 1.0,
    };

    fx.spawnShockwave(cx, cy, 24, 180, spec.primaryColor, 0.55, 5);
    fx.addShake(10);
    audio.playBossAlert();
    return this.boss;
  }

  update(dt, player, squadrons, fx, audio) {
    const b = this.boss;
    if (!b || !b.alive) return;

    b.moveClock += dt;
    b.innerSpin += dt * (1.2 + b.phase * 0.55);
    b.orbitAngle += dt * (0.72 + b.phase * 0.28);
    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);

    const hpRatio = b.hp / b.maxHp;
    const nextPhase = hpRatio <= 0.34 ? 3 : hpRatio <= 0.67 ? 2 : 1;
    if (nextPhase !== b.phase) {
      b.phase = nextPhase;
      b.beams = [];
      b.attackState = 'beam_telegraph';
      b.attackTimer = 1.05 * b.telegraphScale;
      this.setupBeamLattice(b, player);
      fx.spawnShockwave(b.x, b.y, 26, 260, b.spec.accentColor, 0.55, 5);
      fx.spawnCallout(b.x, b.y - 86, `PHASE ${b.phase} OVERCLOCK!`, '#ffd166', 1.3);
      fx.addShake(12);
      audio.playBossPhaseShift();
    }

    const spanX = (this.bounds.right - this.bounds.left) * 0.22;
    const spanY = 58;
    b.targetX = this.bounds.centerX + Math.sin(b.moveClock * (0.48 + b.phase * 0.1)) * spanX;
    b.targetY = this.bounds.top + 204 + Math.sin(b.moveClock * 0.96) * spanY;
    b.x += (b.targetX - b.x) * clamp(dt * 2.8, 0, 1);
    b.y += (b.targetY - b.y) * clamp(dt * 2.8, 0, 1);

    let alivePylons = 0;
    for (let i = 0; i < b.pylons.length; i++) {
      const p = b.pylons[i];
      if (!p.alive) continue;
      alivePylons++;
      if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt);
      const ang = b.orbitAngle + (i / b.pylons.length) * Math.PI * 2;
      p.angle = ang;
      p.x = b.x + Math.cos(ang) * b.spec.pylonOrbitRadius;
      p.y = b.y + Math.sin(ang) * b.spec.pylonOrbitRadius;
    }
    b.exposedMultiplier = alivePylons === 0 ? 1.45 : 0.82;

    b.attackTimer -= dt;

    if (b.attackState === 'spiral') {
      b.spiralSubTimer -= dt;
      const fireCadence = b.phase === 3 ? 0.14 : b.phase === 2 ? 0.18 : 0.23;
      if (b.spiralSubTimer <= 0) {
        b.spiralSubTimer = fireCadence;
        const arms = b.phase + 2;
        b.spiralAngle = wrapAngle(b.spiralAngle + 0.29);
        for (let a = 0; a < arms; a++) {
          const ang = b.spiralAngle + (a / arms) * Math.PI * 2;
          squadrons.spawnEnemyBullet(
            b.x + Math.cos(ang) * (b.radius + 6),
            b.y + Math.sin(ang) * (b.radius + 6),
            ang,
            (235 + b.phase * 28) * b.bulletSpeedScale,
            8.2,
            '#ff2442',
            b.spec.volleyAttackName,
            b.spec.deathTip
          );
        }
        audio.playEnemyFire('boss_spiral');
      }
      if (b.attackTimer <= 0) {
        b.attackState = 'beam_telegraph';
        b.attackTimer = 1.02 * b.telegraphScale;
        this.setupBeamLattice(b, player);
        audio.playTelegraphCharge(1.35);
      }
    } else if (b.attackState === 'beam_telegraph') {
      const total = 1.02 * b.telegraphScale;
      const progress = clamp(1 - b.attackTimer / total, 0, 1);
      for (let i = 0; i < b.beams.length; i++) {
        const bm = b.beams[i];
        bm.progress = progress;
        bm.active = false;
        const ray = rayIntersectsArena(b.x, b.y, Math.cos(bm.angle), Math.sin(bm.angle), this.bounds);
        bm.ax = b.x;
        bm.ay = b.y;
        bm.bx = ray.x;
        bm.by = ray.y;
      }
      if (b.attackTimer <= 0) {
        b.attackState = 'beam_sweep';
        b.attackTimer = 1.85;
        b.beamSpinRate = (b.phase >= 2 ? 0.46 : 0.32) * (Math.floor(b.moveClock) % 2 === 0 ? 1 : -1);
        for (let i = 0; i < b.beams.length; i++) {
          b.beams[i].active = true;
          b.beams[i].progress = 1;
        }
        fx.addShake(6);
        audio.playBossBeamFire();
      }
    } else if (b.attackState === 'beam_sweep') {
      for (let i = 0; i < b.beams.length; i++) {
        const bm = b.beams[i];
        bm.angle = wrapAngle(bm.angle + b.beamSpinRate * dt);
        const ray = rayIntersectsArena(b.x, b.y, Math.cos(bm.angle), Math.sin(bm.angle), this.bounds);
        bm.ax = b.x;
        bm.ay = b.y;
        bm.bx = ray.x;
        bm.by = ray.y;
      }
      if (b.attackTimer <= 0) {
        b.beams = [];
        b.attackState = 'pylon_nova';
        b.attackTimer = 1.35;
        this.firePylonVolley(b, player, squadrons, fx, audio);
      }
    } else if (b.attackState === 'pylon_nova') {
      if (b.attackTimer <= 0) {
        b.attackState = 'spiral';
        b.attackTimer = b.phase === 3 ? 3.2 : 2.7;
      }
    }
  }

  setupBeamLattice(b, player) {
    const beamCount = b.phase === 1 ? 2 : b.phase === 2 ? 3 : 4;
    const baseAngle = angleBetween(b.x, b.y, player.x, player.y) + 0.36;
    b.beams = [];
    for (let i = 0; i < beamCount; i++) {
      const ang = wrapAngle(baseAngle + (i / beamCount) * Math.PI * 2);
      const ray = rayIntersectsArena(b.x, b.y, Math.cos(ang), Math.sin(ang), this.bounds);
      b.beams.push({
        id: nextBossHazardId++,
        angle: ang,
        ax: b.x,
        ay: b.y,
        bx: ray.x,
        by: ray.y,
        progress: 0,
        active: false,
        width: 14,
      });
    }
  }

  firePylonVolley(b, player, squadrons, fx, audio) {
    const emitters = b.pylons.filter((p) => p.alive);
    const sources = emitters.length > 0 ? emitters : [b];
    for (let i = 0; i < sources.length; i++) {
      const src = sources[i];
      const aim = angleBetween(src.x, src.y, player.x, player.y);
      const fan = [-0.26, 0, 0.26];
      for (let f = 0; f < fan.length; f++) {
        squadrons.spawnEnemyBullet(
          src.x,
          src.y,
          aim + fan[f],
          (250 + b.phase * 25) * b.bulletSpeedScale,
          8.0,
          '#ff2442',
          b.spec.volleyAttackName,
          b.spec.deathTip
        );
      }
      fx.spawnShockwave(src.x, src.y, 8, 48, b.spec.accentColor, 0.26);
    }
    audio.playEnemyFire('volley');
  }

  damagePylon(pylon, amount, fx, audio) {
    pylon.hp -= amount;
    pylon.hitFlash = 0.1;
    if (pylon.hp <= 0 && pylon.alive) {
      pylon.alive = false;
      fx.spawnShockwave(pylon.x, pylon.y, 12, 95, '#ffd166', 0.36, 4);
      fx.spawnBurst(pylon.x, pylon.y, 26, '#ffb703', 280, 0.45);
      fx.spawnCallout(pylon.x, pylon.y - 24, 'PYLON SHATTERED +1,500', '#ffd166', 1.15);
      fx.addShake(8);
      audio.playExplosion('large');
      return true;
    }
    return false;
  }

  damageCore(amount, fx, audio) {
    const b = this.boss;
    if (!b || !b.alive) return false;
    b.hp -= amount * b.exposedMultiplier;
    b.hitFlash = 0.08;
    if (b.hp <= 0) {
      b.hp = 0;
      b.alive = false;
      b.beams = [];
      for (let i = 0; i < b.pylons.length; i++) b.pylons[i].alive = false;
      fx.spawnShockwave(b.x, b.y, 22, 320, '#2ef2d6', 0.65, 6);
      fx.spawnShockwave(b.x, b.y, 18, 240, '#ffd166', 0.5, 4);
      fx.spawnBurst(b.x, b.y, 65, b.spec.primaryColor, 380, 0.8);
      fx.spawnBurst(b.x, b.y, 40, '#ffd166', 300, 0.65);
      fx.triggerScreenFlash('#ffffff', 0.3);
      fx.addShake(16);
      audio.playBossDefeat();
      return true;
    }
    return false;
  }
}
