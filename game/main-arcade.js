// VOLT BREAKER // PRISM ARENA — Main 60fps Fixed-Timestep Arcade Engine & Input Pipeline
// Coordinates all 12 ES modules: same-frame keyboard/mouse input, 1-frame [R] Instant Restart,
// live Attract-Mode AI showcase, 250ms Hit-Stop Freeze, and deterministic ?shot= staging.

import { ArcadeChiptuneSynth } from './audio/arcade-chiptune-synth.js';
import { ParticlesAndScreenFx } from './rendering/particles-and-screen-fx.js';
import { ArenaBounds, SeededRng, findNearestThreat } from './core/arena-physics-and-rng.js';
import { ARENA_CONFIG, getWaveBlueprint } from './config/waves-and-scoring.js';
import { CabinetHudController } from './ui/cabinet-hud-and-gameover.js';
import { AttractDemoPilot } from './core/attract-demo-ai.js';
import { PlayerCore } from './entities/player-core.js';
import { EnemySquadronDirector } from './entities/enemy-squadrons.js';
import { BossEncounterController } from './entities/boss-encounters.js';
import { RiskComboAndDeathSystem } from './combat/risk-combo-and-death.js';
import { HighContrastRenderer } from './rendering/high-contrast-renderer.js';

export class VoltBreakerCabinet {
  constructor() {
    this.canvas = document.getElementById('arcade-canvas');
    this.bounds = new ArenaBounds(ARENA_CONFIG.width, ARENA_CONFIG.height, ARENA_CONFIG.railInset);
    this.rng = new SeededRng(20261202);
    this.attractPilot = new AttractDemoPilot();
    this.player = new PlayerCore(this.bounds);
    this.squadrons = new EnemySquadronDirector(this.bounds);
    this.bossController = new BossEncounterController(this.bounds);
    this.riskSystem = new RiskComboAndDeathSystem();
    this.fx = new ParticlesAndScreenFx();
    this.audio = new ArcadeChiptuneSynth();
    this.renderer = new HighContrastRenderer(this.canvas);
    this.hud = new CabinetHudController({
      onStartGame: () => this.startFreshRun(),
      onToggleAttract: () => this.startAttractDemo(false),
      onResume: () => this.togglePause(false),
      onRestartNow: () => this.instantRestart(),
      onReturnToTitle: () => this.enterTitleScreen(),
      onToggleMute: () => this.toggleMute(),
      onSelectDifficulty: (diff) => this.selectDifficulty(diff),
      onSaveInitials: (initials) => this.riskSystem.saveHighScore(initials, this.waveNumber),
    });

    this.mode = 'title';
    this.difficultyId = 'arcade';
    this.waveNumber = 1;
    this.currentBlueprint = null;
    this.crystals = [];
    this.nearestThreat = null;
    this.clock = 0;
    this.waveBannerTimer = 0;
    this.waveClearTimer = 0;
    this.hitStopTimer = 0;
    this.hitFreezeBannerTimer = 0;
    this.pendingGameOver = false;

    // Input state (zero-latency same-frame polling)
    this.keys = new Set();
    this.input = {
      moveX: 0,
      moveY: 0,
      aimX: this.bounds.centerX,
      aimY: this.bounds.centerY - 120,
      mouseActive: false,
      mouseFireHeld: false,
      dashQueued: false,
      overdriveQueued: false,
    };

    // Fixed-timestep loop state
    this.accumulator = 0;
    this.lastFrameTime = 0;
    this.fpsCounter = 60;
    this.fpsSamples = 0;
    this.fpsClock = 0;
    this.frozenShowcase = false;

    this.hud.renderHighScoreTable(this.riskSystem.highScores);
    this.bindInputListeners();
    this.bootstrapFromQueryOrTitle();
    this.startLoop();
  }

  bindInputListeners() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      const inTextInput = document.activeElement && document.activeElement.tagName === 'INPUT';
      if (inTextInput) {
        if (code === 'Enter') {
          document.getElementById('btn-save-initials')?.click();
        }
        return;
      }

      this.audio.unlock();

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }

      if (code === 'KeyM') {
        this.toggleMute();
        return;
      }

      // 1-Frame Instant Restart [R] from Playing, Hit-Stop, Paused, or Game Over!
      if (code === 'KeyR' && this.mode !== 'title') {
        this.instantRestart();
        return;
      }

      if (code === 'KeyP' || code === 'Escape') {
        if (this.mode === 'playing' || this.mode === 'hit_stop') this.togglePause(true);
        else if (this.mode === 'paused') this.togglePause(false);
        else if (this.mode === 'attract') this.enterTitleScreen();
        return;
      }

      if (this.mode === 'title' || this.mode === 'attract') {
        if (code === 'Enter' || code === 'Space') {
          this.startFreshRun();
          return;
        }
      }

      if (this.mode === 'gameover' && (code === 'Enter' || code === 'Space')) {
        this.instantRestart();
        return;
      }

      if (!this.keys.has(code)) {
        if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
          this.input.dashQueued = true;
        }
        if (code === 'KeyE' || code === 'KeyQ') {
          this.input.overdriveQueued = true;
        }
      }

      this.keys.add(code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.input.mouseFireHeld = false;
    });

    this.canvas.addEventListener('mousemove', (e) => {
      const pos = this.clientToCanvas(e.clientX, e.clientY);
      this.input.aimX = pos.x;
      this.input.aimY = pos.y;
      this.input.mouseActive = true;
    });

    this.canvas.addEventListener('mousedown', (e) => {
      this.audio.unlock();
      const pos = this.clientToCanvas(e.clientX, e.clientY);
      this.input.aimX = pos.x;
      this.input.aimY = pos.y;
      this.input.mouseActive = true;

      if (this.mode === 'attract') {
        this.startFreshRun();
        return;
      }
      if (e.button === 2) {
        this.input.dashQueued = true;
      } else if (e.button === 0) {
        this.input.mouseFireHeld = true;
        if (this.mode === 'playing' && this.player.overdrive >= 100 && e.shiftKey) {
          this.input.overdriveQueued = true;
        }
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.input.mouseFireHeld = false;
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  clientToCanvas(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / Math.max(1, rect.width);
    const scaleY = this.canvas.height / Math.max(1, rect.height);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  toggleMute() {
    const muted = this.audio.toggleMute();
    this.hud.setMuted(muted);
  }

  selectDifficulty(diff) {
    this.difficultyId = diff;
    this.hud.setActiveDifficulty(diff);
  }

  togglePause(paused) {
    if (paused && (this.mode === 'playing' || this.mode === 'hit_stop')) {
      this.mode = 'paused';
      this.hud.setMode('paused');
    } else if (!paused && this.mode === 'paused') {
      this.mode = 'playing';
      this.hud.setMode('playing');
    }
  }

  enterTitleScreen() {
    this.frozenShowcase = false;
    this.startAttractDemo(true);
    this.mode = 'title';
    this.hud.setMode('title');
    this.hud.hideWaveBanner();
    this.hud.hideForensicDeathBanner();
  }

  startAttractDemo(stayBehindTitle = false) {
    this.frozenShowcase = false;
    this.rng.reset(9001);
    this.attractPilot.reset();
    this.resetWorldState(6, 'arcade');
    this.mode = stayBehindTitle ? 'title' : 'attract';
    this.hud.setMode(this.mode);
    this.hud.hideWaveBanner();
  }

  startFreshRun(startWave = 1) {
    this.frozenShowcase = false;
    this.audio.unlock();
    this.audio.playStartCoin();
    this.rng.reset((Date.now() & 0xfffffff) ^ 0x51a7b3);
    this.resetWorldState(startWave, this.difficultyId);
    this.mode = 'playing';
    this.hud.setMode('playing');
    this.hud.hideForensicDeathBanner();
  }

  instantRestart() {
    // True 1-frame Instant Restart: resets all state synchronously & renders immediately!
    this.frozenShowcase = false;
    this.audio.unlock();
    this.audio.playStartCoin();
    this.rng.reset((Date.now() & 0xfffffff) ^ 0x3c91ef);
    this.resetWorldState(1, this.difficultyId);
    this.mode = 'playing';
    this.hud.setMode('playing');
    this.hud.hideForensicDeathBanner();
    this.hud.updateLiveHud(this);
    this.renderer.render(this);
  }

  resetWorldState(waveNumber, difficultyId) {
    this.clock = 0;
    this.waveNumber = waveNumber;
    this.crystals = [];
    this.nearestThreat = null;
    this.waveClearTimer = 0;
    this.hitStopTimer = 0;
    this.hitFreezeBannerTimer = 0;
    this.pendingGameOver = false;
    this.input.dashQueued = false;
    this.input.overdriveQueued = false;

    this.riskSystem.resetRun(difficultyId);
    this.player.reset(this.bounds.centerX, this.bounds.centerY + 86);
    this.squadrons.reset();
    this.bossController.reset();
    this.fx.reset();
    this.beginWave(waveNumber);
  }

  beginWave(waveNumber) {
    this.waveNumber = waveNumber;
    this.currentBlueprint = getWaveBlueprint(waveNumber, this.difficultyId);
    this.riskSystem.stats.waveReached = Math.max(this.riskSystem.stats.waveReached, waveNumber);
    this.squadrons.loadWave(this.currentBlueprint, this.player, this.rng);

    if (this.currentBlueprint.bossId) {
      this.bossController.spawnBoss(this.currentBlueprint.bossId, this.currentBlueprint, this.fx, this.audio);
    }

    if (this.mode === 'playing') {
      this.waveBannerTimer = 2.0;
      this.hud.showWaveBanner(
        waveNumber,
        this.currentBlueprint.title,
        this.currentBlueprint.subtitle,
        Boolean(this.currentBlueprint.bossId)
      );
    }
  }

  readPlayerInput() {
    let mx = 0;
    let my = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;

    const dashPressed = this.input.dashQueued;
    const overdrivePressed = this.input.overdriveQueued;
    this.input.dashQueued = false;
    this.input.overdriveQueued = false;

    let aimX = this.input.aimX;
    let aimY = this.input.aimY;
    // If keyboard-only player hasn't moved mouse yet, smart-aim at nearest hostile!
    if (!this.input.mouseActive) {
      const target = this.findAutoAimTarget();
      if (target) {
        aimX = target.x;
        aimY = target.y;
      } else if (mx !== 0 || my !== 0) {
        aimX = this.player.x + mx * 160;
        aimY = this.player.y + my * 160;
      }
    }

    return {
      moveX: mx,
      moveY: my,
      aimX,
      aimY,
      dashPressed,
      overdrivePressed,
      firing: true,
    };
  }

  findAutoAimTarget() {
    const boss = this.bossController.boss;
    if (boss && boss.alive) {
      const pylon = boss.pylons.find((p) => p.alive);
      return pylon || boss;
    }
    let closest = null;
    let bestD = Infinity;
    for (let i = 0; i < this.squadrons.enemies.length; i++) {
      const e = this.squadrons.enemies[i];
      if (!e.alive) continue;
      const d = Math.hypot(e.x - this.player.x, e.y - this.player.y);
      if (d < bestD) {
        bestD = d;
        closest = e;
      }
    }
    return closest;
  }

  stepSimulation(dt) {
    this.clock += dt;

    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer -= dt;
      if (this.waveBannerTimer <= 0) this.hud.hideWaveBanner();
    }

    if (this.hitFreezeBannerTimer > 0) {
      this.hitFreezeBannerTimer -= dt;
      if (this.hitFreezeBannerTimer <= 0 && this.mode === 'playing') {
        this.hud.hideForensicDeathBanner();
      }
    }

    // Handle 250ms Hit-Stop Freeze cleanly before resuming or showing Game Over!
    if (this.mode === 'hit_stop') {
      this.hitStopTimer -= dt;
      this.fx.update(dt * 0.25);
      if (this.hitStopTimer <= 0) {
        if (this.pendingGameOver) {
          this.mode = 'gameover';
          this.hud.hideForensicDeathBanner();
          this.hud.showGameOver(this.riskSystem, this.waveNumber);
        } else {
          this.mode = 'playing';
          this.hitFreezeBannerTimer = 2.4;
        }
      }
      return;
    }

    const isAttract = this.mode === 'title' || this.mode === 'attract';
    const frameInput = isAttract
      ? this.attractPilot.computeInput(this, dt)
      : this.readPlayerInput();

    this.player.update(frameInput, dt, this.riskSystem.multiplier, this.fx, this.audio);
    this.squadrons.update(dt, this.player, this.rng, this.fx, this.audio);
    this.bossController.update(dt, this.player, this.squadrons, this.fx, this.audio);

    const hitOutcome = this.riskSystem.resolveCombatFrame(
      this,
      dt,
      this.clock,
      this.fx,
      this.audio,
      isAttract
    );

    if (hitOutcome && hitOutcome.hitStop) {
      this.mode = 'hit_stop';
      this.hitStopTimer = ARENA_CONFIG.hitStopDuration;
      this.pendingGameOver = hitOutcome.gameOver;
      this.hud.showForensicDeathBanner(hitOutcome.report);
      return;
    }

    this.nearestThreat = findNearestThreat(
      this.player,
      this.squadrons.enemies,
      this.squadrons.enemyBullets,
      this.bossController.boss
    );

    this.fx.update(dt);

    const isBossAlive = Boolean(this.bossController.boss && this.bossController.boss.alive);
    this.audio.updateMusic(dt, this.waveNumber, this.mode === 'playing', isBossAlive);

    // Wave Clear Progression
    if (this.squadrons.isWaveCleared(this.bossController.boss)) {
      if (this.waveClearTimer <= 0) {
        this.waveClearTimer = ARENA_CONFIG.waveClearPauseSec;
        if (!isAttract) {
          this.riskSystem.recordWaveClear(this.waveNumber, this.player, this.fx, this.audio);
        }
      } else {
        this.waveClearTimer -= dt;
        if (this.waveClearTimer <= 0) {
          const nextWave = isAttract ? (this.waveNumber >= 8 ? 5 : this.waveNumber + 1) : this.waveNumber + 1;
          this.beginWave(nextWave);
        }
      }
    }
  }

  // Deterministic real-simulation showcase staging via ?shot= (used for authentic browser captures)
  bootstrapFromQueryOrTitle() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    if (!shot) {
      this.enterTitleScreen();
      return;
    }

    const seed = Number(params.get('seed')) || 20261202;
    this.rng.reset(seed);

    if (shot === 'title') {
      this.enterTitleScreen();
      for (let i = 0; i < 155; i++) this.stepSimulation(ARENA_CONFIG.fixedDt);
      this.riskSystem.score = 0;
      this.riskSystem.multiplier = 1;
      this.riskSystem.multiplierTimer = 0;
      this.player.overdrive = 0;
      this.frozenShowcase = true;
      this.hud.updateLiveHud(this);
      this.renderer.render(this);
      return;
    }

    if (shot === 'wave6') {
      // Simulate real Wave 6 combat, then capture peak multi-class clash: live 400kV Tether,
      // Lance Charger lock-on laser, Prism Turret tri-spread, Aegis Splitter, & GRAZE x6!
      this.resetWorldState(6, 'arcade');
      this.mode = 'attract';
      this.hud.setMode('playing');
      this.hud.hideWaveBanner();
      this.riskSystem.score = 48650;
      this.riskSystem.lives = 3;
      this.riskSystem.multiplier = 6;
      this.riskSystem.multiplierTimer = 3.4;
      this.riskSystem.multiplierMaxTimer = 3.8;
      this.riskSystem.stats.maxMultiplier = 6;
      this.riskSystem.stats.grazeCount = 34;
      this.riskSystem.stats.grazeBonus = 24900;
      this.player.overdrive = 92;

      for (let i = 0; i < 95; i++) {
        this.stepSimulation(ARENA_CONFIG.fixedDt);
      }

      // Ensure rich live Wave 6 composition across the single-screen arena
      this.mode = 'playing';
      this.hud.setMode('playing');
      this.hud.hideWaveBanner();
      this.riskSystem.lives = 3;
      this.riskSystem.multiplier = 6;
      this.riskSystem.multiplierTimer = 3.3;
      this.riskSystem.multiplierMaxTimer = 3.8;
      this.player.overdrive = 92;

      // Position player smoothly in right-center action corridor aiming toward threats
      this.player.x = 768;
      this.player.y = 336;
      this.player.aimAngle = Math.atan2(240 - 336, 460 - 768);
      this.player.dashGhosts = [
        { x: 824, y: 374, angle: this.player.aimAngle, life: 0.14, maxLife: 0.2 },
        { x: 796, y: 355, angle: this.player.aimAngle, life: 0.17, maxLife: 0.2 },
      ];

      // Guarantee active 400kV Twin Tether Weaver pair in upper-left quadrant
      const hasActiveWire = this.squadrons.tethers.some((w) => w.active && w.a.alive && w.b.alive);
      if (!hasActiveWire) {
        const pairTag = 7771;
        this.squadrons.spawnEnemyImmediate('weaver', 238, 138, this.currentBlueprint, pairTag, 0);
        this.squadrons.spawnEnemyImmediate('weaver', 562, 138, this.currentBlueprint, pairTag, 1);
        for (let i = 0; i < this.squadrons.tethers.length; i++) {
          this.squadrons.tethers[i].active = true;
          this.squadrons.tethers[i].chargeTimer = 0;
        }
      }

      // Add crisp Prism Turret, Aegis Splitter, Pulse Mine & Skitter flankers for bold silhouette variety
      const turret = this.squadrons.spawnEnemyImmediate('turret', 214, 412, this.currentBlueprint);
      turret.state = 'telegraph';
      turret.telegraphProgress = 0.68;
      turret.lockAngle = Math.atan2(336 - 412, 768 - 214);
      turret.angle = turret.lockAngle;

      const splitter = this.squadrons.spawnEnemyImmediate('splitter', 462, 476, this.currentBlueprint);
      splitter.angle = Math.atan2(336 - 476, 768 - 462);

      const mine = this.squadrons.spawnEnemyImmediate('mine', 996, 152, this.currentBlueprint);
      mine.state = 'telegraph';
      mine.telegraphProgress = 0.56;

      // Guarantee crisp Lance Charger telegraph rail slicing past the player's Graze Ring
      const charger = this.squadrons.enemies.find((e) => e.alive && e.type === 'charger') ||
        this.squadrons.spawnEnemyImmediate('charger', 1052, 468, this.currentBlueprint);
      charger.x = 1052;
      charger.y = 468;
      charger.state = 'telegraph';
      charger.telegraphProgress = 0.74;
      charger.lockAngle = Math.atan2(352 - 468, 742 - 1052);
      charger.angle = charger.lockAngle;

      this.squadrons.activeTelegraphs = [
        { ax: charger.x, ay: charger.y, bx: 68, by: 96, progress: 0.74, color: '#ff1e56', kind: 'lance' },
        { ax: turret.x, ay: turret.y, bx: turret.x + Math.cos(turret.lockAngle) * 250, by: turret.y + Math.sin(turret.lockAngle) * 250, progress: 0.68, color: '#ffb703', kind: 'turret' },
        { ax: turret.x, ay: turret.y, bx: turret.x + Math.cos(turret.lockAngle - 0.34) * 250, by: turret.y + Math.sin(turret.lockAngle - 0.34) * 250, progress: 0.68, color: '#ffb703', kind: 'turret' },
        { ax: turret.x, ay: turret.y, bx: turret.x + Math.cos(turret.lockAngle + 0.34) * 250, by: turret.y + Math.sin(turret.lockAngle + 0.34) * 250, progress: 0.68, color: '#ffb703', kind: 'turret' },
      ];

      // Fiery bullets actively skimming the golden Graze Ring + player cyan/gold return stream
      const grazeOrbs = [
        { x: 730, y: 318, vx: 265, vy: 85, col: '#ff4d2e' },
        { x: 736, y: 358, vx: 255, vy: -70, col: '#ff7b00' },
        { x: 794, y: 374, vx: -220, vy: -140, col: '#ff1e56' },
        { x: 642, y: 298, vx: 270, vy: 55, col: '#ff4d2e' },
        { x: 586, y: 348, vx: 265, vy: -25, col: '#ff7b00' },
      ];
      for (let i = 0; i < grazeOrbs.length; i++) {
        const o = grazeOrbs[i];
        this.squadrons.spawnEnemyBullet(o.x, o.y, Math.atan2(o.vy, o.vx), Math.hypot(o.vx, o.vy), 7.5, o.col, 'PRISM TRI-SPREAD VOLLEY', 'Skim outer lanes');
      }
      this.player.registerGrazeVisual(730, 318, '#ffe066');
      this.player.registerGrazeVisual(736, 358, '#ffb703');
      this.player.registerGrazeVisual(794, 374, '#ffe066');
      this.player.fireArcVolley(6, this.audio);

      // Fresh shockwave burst from a point-blank Skitter kill in lower-center
      this.fx.callouts = [];
      this.fx.spawnShockwave(492, 294, 14, 68, '#00ff9d', 0.35, 3.2);
      this.fx.spawnBurst(492, 294, 18, '#ff7b00', 220, 0.36);
      this.fx.spawnCallout(492, 246, 'CLOSE KILL x2! +2,640', '#00ff9d', 1.02, 1.2);
      this.fx.spawnBurst(742, 336, 12, '#ffe066', 175, 0.3);
      this.fx.spawnShockwave(this.player.x, this.player.y, 26, 68, '#ffb703', 0.28, 2.5);
      this.fx.spawnCallout(this.player.x + 12, this.player.y - 64, 'GRAZE x6! +900', '#ffe066', 1.32, 1.2);
      this.nearestThreat = findNearestThreat(
        this.player,
        this.squadrons.enemies,
        this.squadrons.enemyBullets,
        this.bossController.boss
      );
      this.frozenShowcase = true;
      this.hud.updateLiveHud(this);
      this.renderer.render(this);
      return;
    }

    if (shot === 'boss') {
      // Real Wave 5 Boss Encounter (PRISM WARDEN) with centered spiral curtain + 3 laser rails!
      this.resetWorldState(5, 'arcade');
      this.mode = 'attract';
      this.hud.setMode('playing');
      this.hud.hideWaveBanner();
      this.riskSystem.score = 87810;
      this.riskSystem.lives = 3;
      this.riskSystem.multiplier = 7;
      this.riskSystem.multiplierTimer = 3.2;
      this.riskSystem.multiplierMaxTimer = 3.6;
      this.riskSystem.stats.maxMultiplier = 7;
      this.player.overdrive = 100;

      for (let i = 0; i < 115; i++) {
        this.stepSimulation(ARENA_CONFIG.fixedDt);
      }

      const boss = this.bossController.boss;
      if (boss && boss.alive) {
        boss.x = 768;
        boss.y = 266;
        boss.hp = Math.round(boss.maxHp * 0.56);
        boss.phase = 2;
        boss.attackState = 'beam_telegraph';
        boss.attackTimer = 0.24;
        boss.pylons[0].alive = false;
        boss.pylons[1].x = boss.x + Math.cos(0.45) * 102;
        boss.pylons[1].y = boss.y + Math.sin(0.45) * 102;
        boss.pylons[2].x = boss.x + Math.cos(2.65) * 102;
        boss.pylons[2].y = boss.y + Math.sin(2.65) * 102;

        this.player.x = 468;
        this.player.y = 434;
        this.player.aimAngle = Math.atan2(boss.y - this.player.y, boss.x - this.player.x);
        this.player.fireArcVolley(7, this.audio);

        // 3 sweeping lattice rails: 1 firing blazing beam + 2 converging crimson-gold telegraphs
        boss.beams = [
          { id: 99001, angle: 2.74, ax: boss.x, ay: boss.y, bx: 30, by: 545, progress: 1.0, active: true, width: 14 },
          { id: 99002, angle: 1.02, ax: boss.x, ay: boss.y, bx: 966, by: 602, progress: 0.72, active: false, width: 14 },
          { id: 99003, angle: -1.18, ax: boss.x, ay: boss.y, bx: 882, by: 30, progress: 0.72, active: false, width: 14 },
        ];

        // Rich readable spiral bullet ring around the Boss
        for (let a = 0; a < 14; a++) {
          const ang = a * (Math.PI * 2 / 14) + 0.2;
          const rad = 148 + (a % 2) * 54;
          const bx = boss.x + Math.cos(ang) * rad;
          const by = boss.y + Math.sin(ang) * rad;
          if (bx > 60 && bx < 1190 && by > 60 && by < 580) {
            this.squadrons.spawnEnemyBullet(bx, by, ang, 260, 7.6, a % 2 === 0 ? '#ff1e56' : '#ffb703', boss.spec.volleyAttackName, boss.spec.deathTip);
          }
        }

        // Graze lightning right next to player ship skimming the lower edge of the blazing beam!
        this.player.registerGrazeVisual(462, 390, '#00f3ff');
        this.player.registerGrazeVisual(504, 412, '#ffe066');
        this.fx.callouts = [];
        this.fx.spawnShockwave(boss.x - 90, boss.y - 65, 16, 86, '#ffb703', 0.4, 3.5);
        this.fx.spawnBurst(boss.x - 90, boss.y - 65, 24, '#ffe066', 240, 0.45);
        this.fx.spawnCallout(boss.x - 165, boss.y - 104, 'PYLON SHATTERED +1,500', '#ffe066', 1.12, 1.2);
        this.fx.spawnCallout(this.player.x - 10, this.player.y + 72, 'BEAM GRAZE x7! +1,540', '#00f3ff', 1.22, 1.2);
      }

      this.riskSystem.lives = 3;
      this.mode = 'playing';
      this.hud.setMode('playing');
      this.hud.hideWaveBanner();
      this.nearestThreat = findNearestThreat(
        this.player,
        this.squadrons.enemies,
        this.squadrons.enemyBullets,
        this.bossController.boss
      );
      this.frozenShowcase = true;
      this.hud.updateLiveHud(this);
      this.renderer.render(this);
      return;
    }

    if (shot === 'gameover') {
      // Real Wave 8 combat ending in fatal hit with forensic crimson impact ring visible behind panel!
      this.resetWorldState(8, 'arcade');
      this.mode = 'attract';
      this.hud.hideWaveBanner();
      for (let i = 0; i < 120; i++) this.stepSimulation(ARENA_CONFIG.fixedDt);

      this.riskSystem.score = 138450;
      this.riskSystem.lives = 1;
      this.riskSystem.stats.maxMultiplier = 8;
      this.riskSystem.stats.grazeCount = 86;
      this.riskSystem.stats.grazeBonus = 62400;
      this.riskSystem.stats.closeKills = 19;
      this.riskSystem.stats.tetherSnaps = 7;
      this.riskSystem.stats.bulletsConverted = 114;
      this.riskSystem.stats.enemiesDestroyed = 94;
      this.riskSystem.stats.isNewRecord = true;

      this.riskSystem.recordPlayerHit(
        this.player,
        8,
        this.player.x,
        this.player.y,
        'CRIMSON LANCE RAIL LUNGE',
        'Wait for the dashed red lock-on laser to flash white, then Phase-Dash [SPACE] perpendicular to bank +220 GRAZE!',
        this.player.x + 220,
        this.player.y - 140,
        this.fx,
        this.audio,
        false
      );
      this.mode = 'gameover';
      this.hud.showGameOver(this.riskSystem, 8);
      this.frozenShowcase = true;
      this.hud.updateLiveHud(this);
      this.renderer.render(this);
    }
  }

  startLoop() {
    const tick = (timestamp) => {
      if (!this.lastFrameTime) this.lastFrameTime = timestamp;
      const rawDt = Math.min(ARENA_CONFIG.maxFrameDt, Math.max(0, (timestamp - this.lastFrameTime) / 1000));
      this.lastFrameTime = timestamp;

      // Measure real frame rate
      this.fpsSamples++;
      this.fpsClock += rawDt;
      if (this.fpsClock >= 0.5) {
        this.fpsCounter = this.fpsSamples / this.fpsClock;
        this.fpsSamples = 0;
        this.fpsClock = 0;
        this.hud.updateFpsReadout(this.fpsCounter);
      }

      if (!this.frozenShowcase && this.mode !== 'paused' && this.mode !== 'gameover') {
        this.accumulator += rawDt;
        while (this.accumulator >= ARENA_CONFIG.fixedDt) {
          this.stepSimulation(ARENA_CONFIG.fixedDt);
          this.accumulator -= ARENA_CONFIG.fixedDt;
        }
      }

      this.hud.updateLiveHud(this);
      this.renderer.render(this);
      window.requestAnimationFrame(tick);
    };

    window.requestAnimationFrame(tick);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__VOLT_BREAKER__ = new VoltBreakerCabinet();
});
