// VOLT BREAKER // PRISM ARENA — Main 60fps Fixed-Timestep Arcade Engine & Input Pipeline
// Coordinates 17 focused ES modules: same-frame keyboard/mouse input, 1-frame [R] Instant Restart,
// live Attract-Mode AI showcase, 250ms Forensic Hit-Stop, and deterministic ?shot= staging.

import { ArcadeChiptuneSynth } from './audio/arcade-chiptune-synth.js';
import { ParticlesAndScreenFx } from './rendering/particles-and-screen-fx.js';
import { ArenaBounds, SeededRng, findNearestThreat } from './core/arena-physics-and-rng.js';
import { ARENA_CONFIG, getWaveBlueprint } from './config/arcade-rules-and-waves.js';
import { CabinetHudController } from './ui/cabinet-hud-and-gameover.js';
import { AttractDemoPilot } from './ai/attract-demo-ai.js';
import { PlayerCore } from './entities/player-core.js';
import { EnemySquadronDirector } from './entities/enemy-squadrons.js';
import { BossEncounterController } from './boss/boss-encounters.js';
import { HighScoreCabinetStore } from './combat/highscore-cabinet-store.js';
import { ForensicDeathTracker } from './combat/forensic-death-tracker.js';
import { GrazeScoringEngine } from './combat/graze-and-overdrive.js';
import { VoltModDraftSystem } from './combat/volt-mod-draft.js';
import { ArenaStageRenderer } from './rendering/arena-stage-renderer.js';

export class VoltBreakerCabinet {
  constructor() {
    this.canvas = document.getElementById('arcade-canvas');
    this.bounds = new ArenaBounds(ARENA_CONFIG.width, ARENA_CONFIG.height, ARENA_CONFIG.railInset);
    this.rng = new SeededRng(20261202);
    this.attractPilot = new AttractDemoPilot();
    this.player = new PlayerCore(this.bounds);
    this.squadrons = new EnemySquadronDirector(this.bounds);
    this.bossController = new BossEncounterController(this.bounds);
    this.highScoreStore = new HighScoreCabinetStore();
    this.deathTracker = new ForensicDeathTracker();
    this.riskSystem = new GrazeScoringEngine(this.highScoreStore, this.deathTracker);
    this.modDraft = new VoltModDraftSystem();
    this.fx = new ParticlesAndScreenFx();
    this.audio = new ArcadeChiptuneSynth();
    this.renderer = new ArenaStageRenderer(this.canvas);
    this.hud = new CabinetHudController({
      onStartGame: () => this.startFreshRun(),
      onToggleAttract: () => this.startAttractDemo(false),
      onResume: () => this.togglePause(false),
      onRestartNow: () => this.instantRestart(),
      onContinueCredit: () => this.continueWithCredit(),
      onPickMod: (idx) => this.applyDraftedMod(idx),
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

      if (this.mode === 'draft') {
        if (code === 'Digit1') this.applyDraftedMod(0);
        else if (code === 'Digit2') this.applyDraftedMod(1);
        else if (code === 'Digit3') this.applyDraftedMod(2);
        return;
      }

      if (this.mode === 'gameover' && code === 'KeyC') {
        this.continueWithCredit();
        return;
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
    this.resetWorldState(3, 'arcade');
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

  continueWithCredit() {
    if (this.mode !== 'gameover' || this.riskSystem.credits <= 0) return;
    this.frozenShowcase = false;
    this.audio.unlock();
    this.audio.playStartCoin();
    this.riskSystem.credits--;
    this.riskSystem.lives = this.riskSystem.profile.startingLives;
    this.riskSystem.multiplier = 1;
    this.riskSystem.grazeProgress = 0;
    this.riskSystem.multiplierTimer = 0;
    this.squadrons.enemyBullets = [];
    this.player.alive = true;
    this.player.x = this.bounds.centerX;
    this.player.y = this.bounds.centerY + 86;
    this.player.triggerRespawnInvuln(2.6);
    this.fx.spawnShockwave(this.player.x, this.player.y, 16, 220, '#00f3ff', 0.45, 5);
    this.fx.spawnCallout(this.player.x, this.player.y - 54, 'CREDIT CONTINUE!', '#ffe066', 1.3);
    this.mode = 'playing';
    this.hud.setMode('playing');
    this.hud.hideForensicDeathBanner();
    this.hud.updateLiveHud(this);
    this.renderer.render(this);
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

  applyDraftedMod(index) {
    if (this.mode !== 'draft') return;
    const mod = this.modDraft.selectChoice(index);
    if (!mod) return;
    this.player.grazeRadius = Math.round(60 * this.modDraft.modifiers.grazeRadiusMult);
    this.player.maxSpeed = Math.round(405 * this.modDraft.modifiers.moveSpeedMult);
    this.player.dashCooldownDuration = 0.82 * this.modDraft.modifiers.dashCooldownMult;
    this.player.baseFireInterval = 0.105 * this.modDraft.modifiers.fireRateMult;
    this.audio.playOverdriveReady();
    this.mode = 'playing';
    this.hud.setMode('playing');
    this.beginWave(this.waveNumber + 1);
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
    this.modDraft.reset();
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
          this.hud.showGameOver(this.riskSystem, this.waveNumber, this.modDraft.evaluateMedals(this.riskSystem.stats));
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
          if (!isAttract && this.modDraft.shouldDraftAfterWave(this.waveNumber)) {
            const choices = this.modDraft.rollChoices(this.rng);
            this.mode = 'draft';
            this.hud.showModDraft(choices);
            return;
          }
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
      for (let i = 0; i < 110; i++) this.stepSimulation(ARENA_CONFIG.fixedDt);

      // Enrich visible outer arena margins around the translucent marquee with live attract combat
      this.player.x = 1152;
      this.player.y = 334;
      this.player.aimAngle = Math.atan2(190 - 334, 960 - 1152);
      this.player.registerGrazeVisual(1118, 304, '#ffe066');
      this.player.fireArcVolley(5, this.audio);

      const pairTag = 5501;
      this.squadrons.spawnEnemyImmediate('weaver', 92, 118, this.currentBlueprint, pairTag, 0);
      this.squadrons.spawnEnemyImmediate('weaver', 218, 492, this.currentBlueprint, pairTag, 1);
      for (let i = 0; i < this.squadrons.tethers.length; i++) {
        this.squadrons.tethers[i].active = true;
        this.squadrons.tethers[i].chargeTimer = 0;
      }

      const mine = this.squadrons.spawnEnemyImmediate('mine', 1142, 126, this.currentBlueprint);
      mine.state = 'telegraph';
      mine.telegraphProgress = 0.62;

      const charger = this.squadrons.spawnEnemyImmediate('charger', 1148, 548, this.currentBlueprint);
      charger.state = 'telegraph';
      charger.telegraphProgress = 0.7;
      charger.lockAngle = Math.atan2(350 - 548, 120 - 1148);
      charger.angle = charger.lockAngle;

      this.squadrons.spawnEnemyBullet(1108, 292, 0.4, 240, 8.2, '#ff1e56', 'SKITTER DART BOLT', 'Skim bolts');
      this.squadrons.spawnEnemyBullet(1122, 378, -0.35, 250, 8.2, '#ff7b00', 'SKITTER DART BOLT', 'Skim bolts');
      this.squadrons.spawnEnemyBullet(128, 312, 0.2, 240, 8.2, '#ff4d2e', 'PRISM TRI-SPREAD VOLLEY', 'Skim bolts');
      this.squadrons.spawnEnemyBullet(154, 578, -0.5, 250, 8.2, '#ff2ec4', 'PULSE MINE 8-WAY NOVA BURST', 'Skim bolts');

      this.riskSystem.score = 0;
      this.riskSystem.multiplier = 1;
      this.riskSystem.multiplierTimer = 0;
      this.player.overdrive = 0;
      this.fx.callouts = [];
      this.frozenShowcase = true;
      this.hud.updateLiveHud(this);
      this.renderer.render(this);
      return;
    }

    if (shot === 'wave6' || shot === 'wave7') {
      // Simulate real Wave 7 climax action: blazing GRAZE x8 ring, live 400kV Tether,
      // Lance Charger crimson rail, Prism Turret tri-spread, Aegis Splitter & Pulse Mine!
      const targetWave = shot === 'wave6' ? 6 : 7;
      this.resetWorldState(targetWave, 'arcade');
      this.mode = 'attract';
      this.hud.setMode('playing');
      this.hud.hideWaveBanner();
      this.riskSystem.score = 68420;
      this.riskSystem.lives = 3;
      this.riskSystem.multiplier = 8;
      this.riskSystem.multiplierTimer = 3.5;
      this.riskSystem.multiplierMaxTimer = 3.8;
      this.riskSystem.stats.maxMultiplier = 8;
      this.riskSystem.stats.grazeCount = 54;
      this.riskSystem.stats.grazeBonus = 36800;
      this.player.overdrive = 94;

      for (let i = 0; i < 85; i++) {
        this.stepSimulation(ARENA_CONFIG.fixedDt);
      }

      // Clear noisy fragments and stage a COMPLETELY FRESH, ZERO-OVERLAP hero composition!
      // Strict 3-color visual language: Ice-White/Cyan Player | Solar-Gold Risk | Scarlet-White Threats!
      this.squadrons.enemies = [];
      this.squadrons.enemyBullets = [];
      this.squadrons.tethers = [];
      this.squadrons.spawnPortals = [];
      this.player.bullets = [];
      this.fx.reset();

      this.mode = 'playing';
      this.hud.setMode('playing');
      this.hud.hideWaveBanner();
      this.riskSystem.score = 74850;
      this.riskSystem.lives = 3;
      this.riskSystem.multiplier = 8;
      this.riskSystem.multiplierTimer = 3.55;
      this.riskSystem.multiplierMaxTimer = 3.8;
      this.player.overdrive = 100;

      // Hero White-Cyan Starfighter in a 100% CLEAN, UNOBSTRUCTED, WIDE-OPEN SPOTLIGHT!
      this.player.x = 468;
      this.player.y = 414;
      this.player.aimAngle = Math.atan2(236 - 414, 838 - 468);
      this.player.dashGhosts = [
        { x: 392, y: 462, angle: this.player.aimAngle, life: 0.13, maxLife: 0.2 },
        { x: 430, y: 438, angle: this.player.aimAngle, life: 0.17, maxLife: 0.2 },
      ];

      // Upper-left crackling 400kV Twin Tether Weaver pair
      const pairTag = 7771;
      this.squadrons.spawnEnemyImmediate('weaver', 124, 122, this.currentBlueprint, pairTag, 0);
      this.squadrons.spawnEnemyImmediate('weaver', 428, 122, this.currentBlueprint, pairTag, 1);
      for (let i = 0; i < this.squadrons.tethers.length; i++) {
        this.squadrons.tethers[i].active = true;
        this.squadrons.tethers[i].chargeTimer = 0;
      }

      // Clean perimeter enemies with 2.5D drop shadows (ZERO clutter near the player!)
      const chargerBot = this.squadrons.spawnEnemyImmediate('charger', 1106, 536, this.currentBlueprint);
      chargerBot.state = 'telegraph';
      chargerBot.telegraphProgress = 0.72;
      chargerBot.lockAngle = Math.atan2(528 - 536, 468 - 1106);
      chargerBot.angle = chargerBot.lockAngle;

      const turret = this.squadrons.spawnEnemyImmediate('turret', 1096, 330, this.currentBlueprint);
      turret.state = 'telegraph';
      turret.telegraphProgress = 0.68;
      turret.lockAngle = Math.atan2(414 - 330, 468 - 1096);
      turret.angle = turret.lockAngle;

      const splitter = this.squadrons.spawnEnemyImmediate('splitter', 862, 472, this.currentBlueprint);
      splitter.angle = Math.atan2(414 - 472, 468 - 862);

      const skitterA = this.squadrons.spawnEnemyImmediate('skitter', 1044, 148, this.currentBlueprint);
      skitterA.angle = Math.atan2(414 - 148, 468 - 1044);
      const skitterB = this.squadrons.spawnEnemyImmediate('skitter', 132, 336, this.currentBlueprint);
      skitterB.angle = Math.atan2(414 - 336, 468 - 132);
      const skitterC = this.squadrons.spawnEnemyImmediate('skitter', 166, 514, this.currentBlueprint);
      skitterC.angle = Math.atan2(414 - 514, 468 - 166);

      // Subtle low-profile aim previews — blazing vermilion-white live bullets are the #1 threat signal!
      this.squadrons.activeTelegraphs = [
        { ax: chargerBot.x, ay: chargerBot.y, bx: 48, by: 522, progress: 0.72, color: '#ff5c8a', kind: 'lance' },
        { ax: turret.x, ay: turret.y, bx: turret.x + Math.cos(turret.lockAngle) * 240, by: turret.y + Math.sin(turret.lockAngle) * 240, progress: 0.68, color: '#ffd166', kind: 'turret' },
        { ax: turret.x, ay: turret.y, bx: turret.x + Math.cos(turret.lockAngle - 0.3) * 240, by: turret.y + Math.sin(turret.lockAngle - 0.3) * 240, progress: 0.68, color: '#ffd166', kind: 'turret' },
        { ax: turret.x, ay: turret.y, bx: turret.x + Math.cos(turret.lockAngle + 0.3) * 240, by: turret.y + Math.sin(turret.lockAngle + 0.3) * 240, progress: 0.68, color: '#ffd166', kind: 'turret' },
      ];

      // Blazing dark-rimmed vermilion-white live bullets cleanly grazing the Solar-Gold Ring!
      const grazeOrbs = [
        { x: 522, y: 368, vx: -265, vy: 76, col: '#ff2442' },
        { x: 530, y: 448, vx: -270, vy: -42, col: '#ff2442' },
        { x: 696, y: 394, vx: -275, vy: 34, col: '#ff2442' },
        { x: 768, y: 336, vx: -265, vy: 62, col: '#ff2442' },
        { x: 716, y: 472, vx: -255, vy: -24, col: '#ff2442' },
        { x: 266, y: 452, vx: 260, vy: -42, col: '#ff2442' },
      ];
      for (let i = 0; i < grazeOrbs.length; i++) {
        const o = grazeOrbs[i];
        this.squadrons.spawnEnemyBullet(o.x, o.y, Math.atan2(o.vy, o.vx), Math.hypot(o.vx, o.vy), 9.6, o.col, 'PRISM TRI-SPREAD VOLLEY', 'Skim outer lanes');
      }

      // Crisp golden Graze lightning arcs bridging the clean visible gap to the 2 skimming bullets!
      this.player.activeGrazeArcs = [];
      this.player.registerGrazeVisual(522, 368, '#ffd166');
      this.player.registerGrazeVisual(530, 448, '#ffd166');

      // Player bright cyan-white twin hyper-barrage slicing cleanly toward upper-right!
      this.player.fireArcVolley(8, this.audio);
      for (let step = 0; step < 4; step++) {
        for (let b = 0; b < this.player.bullets.length; b++) {
          this.player.bullets[b].x += this.player.bullets[b].vx * 0.036;
          this.player.bullets[b].y += this.player.bullets[b].vy * 0.036;
        }
        if (step < 3) this.player.fireArcVolley(8, this.audio);
      }

      // Golden Prism score crystals bursting from fresh Close Kill in upper-right!
      this.crystals = [
        { x: 762, y: 214, vx: 0, vy: 0, radius: 8, color: '#ffe066', life: 6, spin: 0.4 },
        { x: 824, y: 252, vx: 0, vy: 0, radius: 8, color: '#ffd166', life: 6, spin: 1.2 },
        { x: 794, y: 184, vx: 0, vy: 0, radius: 8, color: '#ffe066', life: 6, spin: 2.1 },
        { x: 736, y: 250, vx: 0, vy: 0, radius: 8, color: '#ffd166', life: 6, spin: 2.8 },
      ];

      // Equip 2 earned Volt Mods by Wave 7 to showcase live buildcraft depth!
      this.modDraft.equipById('solar_halo');
      this.modDraft.equipById('arc_rail');

      // Zero-overlap dramatic shockwaves & crystal-clear callouts (no '!' touching digits!)
      this.fx.spawnShockwave(784, 224, 22, 96, '#2ef2a8', 0.36, 4.8);
      this.fx.spawnBurst(784, 224, 24, '#ffd166', 250, 0.4);
      this.fx.spawnCallout(784, 126, 'CLOSE KILL ×2  +2,640', '#2ef2a8', 1.12, 1.2);
      this.fx.spawnShockwave(this.player.x, this.player.y, 44, 96, '#ffd166', 0.28, 3.6);
      this.fx.spawnCallout(this.player.x - 10, this.player.y - 116, 'GRAZE ×8  +1,200', '#ffd166', 1.38, 1.2);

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
      // Unmistakable EPIC Wave 5 Boss Encounter: Massive Solid-Armored PRISM WARDEN Titan!
      this.resetWorldState(5, 'arcade');
      this.mode = 'attract';
      this.hud.setMode('playing');
      this.hud.hideWaveBanner();

      for (let i = 0; i < 90; i++) {
        this.stepSimulation(ARENA_CONFIG.fixedDt);
      }

      this.squadrons.enemies = [];
      this.squadrons.enemyBullets = [];
      this.squadrons.spawnPortals = [];
      this.player.bullets = [];
      this.fx.reset();

      this.riskSystem.score = 108640;
      this.riskSystem.lives = 3;
      this.riskSystem.multiplier = 7;
      this.riskSystem.multiplierTimer = 3.35;
      this.riskSystem.multiplierMaxTimer = 3.6;
      this.riskSystem.stats.maxMultiplier = 7;
      this.player.overdrive = 100;

      const boss = this.bossController.boss;
      if (boss && boss.alive) {
        boss.x = 816;
        boss.y = 324;
        boss.hp = Math.round(boss.maxHp * 0.56);
        boss.phase = 2;
        boss.attackState = 'beam_telegraph';
        boss.attackTimer = 0.24;
        boss.pylons[0].alive = false;
        boss.pylons[1].alive = true;
        boss.pylons[1].x = boss.x + Math.cos(0.42) * boss.spec.pylonOrbitRadius;
        boss.pylons[1].y = boss.y + Math.sin(0.42) * boss.spec.pylonOrbitRadius;
        boss.pylons[2].alive = true;
        boss.pylons[2].x = boss.x + Math.cos(2.68) * boss.spec.pylonOrbitRadius;
        boss.pylons[2].y = boss.y + Math.sin(2.68) * boss.spec.pylonOrbitRadius;

        // Clean clear graze separation below the blazing boss beam!
        this.player.x = 428;
        this.player.y = 496;
        this.player.aimAngle = Math.atan2(boss.y - this.player.y, boss.x - this.player.x);
        this.player.dashGhosts = [
          { x: 368, y: 534, angle: this.player.aimAngle, life: 0.14, maxLife: 0.2 },
          { x: 398, y: 515, angle: this.player.aimAngle, life: 0.18, maxLife: 0.2 },
        ];

        this.player.fireArcVolley(7, this.audio);
        for (let step = 0; step < 4; step++) {
          for (let b = 0; b < this.player.bullets.length; b++) {
            this.player.bullets[b].x += this.player.bullets[b].vx * 0.036;
            this.player.bullets[b].y += this.player.bullets[b].vy * 0.036;
          }
          if (step < 3) this.player.fireArcVolley(7, this.audio);
        }

        boss.beams = [
          { id: 99001, angle: 2.75, ax: boss.x, ay: boss.y, bx: 26, by: 544, progress: 1.0, active: true, width: 18 },
          { id: 99002, angle: 0.96, ax: boss.x, ay: boss.y, bx: 1044, by: 630, progress: 0.74, active: false, width: 16 },
          { id: 99003, angle: -1.16, ax: boss.x, ay: boss.y, bx: 944, by: 26, progress: 0.74, active: false, width: 16 },
        ];

        for (let a = 0; a < 16; a++) {
          const ang = a * (Math.PI * 2 / 16) + 0.18;
          const rad = 192 + (a % 2) * 70;
          const bx = boss.x + Math.cos(ang) * rad;
          const by = boss.y + Math.sin(ang) * rad;
          if (bx > 54 && bx < 1210 && by > 96 && by < 606) {
            this.squadrons.spawnEnemyBullet(bx, by, ang, 260, 8.8, a % 2 === 0 ? '#ff1e56' : '#ffb703', boss.spec.volleyAttackName, boss.spec.deathTip);
          }
        }

        // Electric Graze arcs bridging the clean gap between the blazing beam and player's golden ring!
        this.player.activeGrazeArcs = [];
        this.player.registerGrazeVisual(416, 444, '#00f3ff');
        this.player.registerGrazeVisual(464, 434, '#ffe066');

        this.modDraft.equipById('solar_halo');
        this.fx.spawnShockwave(boss.x - 122, boss.y - 82, 18, 102, '#ffd166', 0.42, 4.8);
        this.fx.spawnBurst(boss.x - 122, boss.y - 82, 30, '#ffd166', 265, 0.45);
        this.fx.spawnBurst(boss.x - 66, boss.y + 24, 18, '#2ef2d6', 215, 0.34);
        this.fx.spawnCallout(boss.x - 216, boss.y - 120, 'PYLON SHATTERED  +1,500', '#ffd166', 1.12, 1.2);
        this.fx.spawnCallout(this.player.x + 12, this.player.y + 84, 'BEAM GRAZE ×7  +1,540', '#2ef2d6', 1.28, 1.2);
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
      // Split-Stage Forensic Kill-Cam Game Over: Left half bright unobstructed fatal breach + Right half bold Final Score!
      this.resetWorldState(8, 'arcade');
      this.mode = 'attract';
      this.hud.hideWaveBanner();
      for (let i = 0; i < 65; i++) this.stepSimulation(ARENA_CONFIG.fixedDt);

      this.squadrons.enemies = [];
      this.squadrons.enemyBullets = [];
      this.squadrons.tethers = [];
      this.squadrons.spawnPortals = [];
      this.player.bullets = [];
      this.fx.reset();

      // Stage crisp frozen Wave 8 fatal collision with 100% unobstructed killer laser vector!
      const impactX = 352;
      const impactY = 332;
      const killerX = 124;
      const killerY = 172;

      const killer = this.squadrons.spawnEnemyImmediate('charger', killerX, killerY, this.currentBlueprint);
      killer.state = 'charging';
      killer.angle = Math.atan2(impactY - killerY, impactX - killerX);

      const turret = this.squadrons.spawnEnemyImmediate('turret', 124, 520, this.currentBlueprint);
      turret.angle = Math.atan2(impactY - 520, impactX - 124);

      const splitter = this.squadrons.spawnEnemyImmediate('splitter', 524, 162, this.currentBlueprint);
      splitter.angle = Math.atan2(impactY - 162, impactX - 524);

      this.squadrons.spawnEnemyBullet(232, 474, -0.55, 250, 8.6, '#ff7b00', 'PRISM TRI-SPREAD VOLLEY', 'Skim outer lanes');
      this.squadrons.spawnEnemyBullet(266, 522, -0.35, 250, 8.6, '#ff4d2e', 'PRISM TRI-SPREAD VOLLEY', 'Skim outer lanes');
      this.squadrons.spawnEnemyBullet(482, 266, 2.2, 260, 8.6, '#ff1e56', 'PRISM LANCE VOLLEY', 'Dash perpendicular');
      this.squadrons.spawnEnemyBullet(506, 504, -2.1, 240, 8.6, '#e639ff', 'PULSE MINE 8-WAY NOVA BURST', 'Back off');

      this.crystals = [
        { x: 446, y: 312, vx: 0, vy: 0, radius: 7, color: '#ffe066', life: 6, spin: 0.7 },
        { x: 242, y: 326, vx: 0, vy: 0, radius: 7, color: '#ffd166', life: 6, spin: 1.9 },
      ];

      this.player.x = impactX;
      this.player.y = impactY;

      this.riskSystem.score = 184920;
      this.riskSystem.lives = 1;
      this.riskSystem.stats.maxMultiplier = 8;
      this.riskSystem.stats.grazeCount = 92;
      this.riskSystem.stats.grazeBonus = 74800;
      this.riskSystem.stats.closeKills = 23;
      this.riskSystem.stats.tetherSnaps = 9;
      this.riskSystem.stats.bulletsConverted = 138;
      this.riskSystem.stats.enemiesDestroyed = 112;
      this.riskSystem.stats.isNewRecord = true;

      this.riskSystem.recordPlayerHit(
        this.player,
        8,
        impactX,
        impactY,
        'PRISM LANCE VOLLEY',
        'Wait for the dashed crimson rail to flash white, then Phase-Dash [SPACE] perpendicular to bank +220 GRAZE!',
        killerX,
        killerY,
        this.fx,
        this.audio,
        false
      );
      this.fx.flashAlpha = 0;
      this.mode = 'gameover';
      this.hud.showGameOver(this.riskSystem, 8, this.modDraft.evaluateMedals(this.riskSystem.stats));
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

      this.fpsSamples++;
      this.fpsClock += rawDt;
      if (this.fpsClock >= 0.5) {
        this.fpsCounter = this.fpsSamples / this.fpsClock;
        this.fpsSamples = 0;
        this.fpsClock = 0;
        this.hud.updateFpsReadout(this.fpsCounter);
      }

      if (!this.frozenShowcase && this.mode !== 'paused' && this.mode !== 'gameover' && this.mode !== 'draft') {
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
