// VOLT BREAKER // PRISM ARENA — Arcade Cabinet HUD, Title Screen & Game Over Controller
// Drives zero-jitter tabular-nums top scoreboard, Graze multiplier badge, Wave indicator,
// segmented Overdrive capacitor, corner Lives & Credits, and bold Game Over summary screen.

import { SCORING_RULES } from '../config/waves-and-scoring.js';

const LIFE_SHIP_SVG = `
  <svg viewBox="0 0 24 22" fill="none" aria-hidden="true">
    <path d="M12 2L22 19L12 14.5L2 19L12 2Z" fill="#06212E" stroke="#00F3FF" stroke-width="2.2" stroke-linejoin="miter"/>
    <circle cx="12" cy="11" r="2.2" fill="#FFFFFF"/>
  </svg>
`;

export class CabinetHudController {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.cache = {};
    this.dom = {
      shell: document.getElementById('cabinet-shell'),
      score: document.getElementById('hud-score'),
      highScore: document.getElementById('hud-highscore'),
      grazePill: document.getElementById('hud-graze-pill'),
      multiplier: document.getElementById('hud-multiplier'),
      grazeTicks: Array.from(document.querySelectorAll('#hud-graze-ticks i')),
      waveBadge: document.getElementById('hud-wave-badge'),
      waveText: document.getElementById('hud-wave-text'),
      threatSub: document.getElementById('hud-threat-sub'),
      overdrivePct: document.getElementById('hud-overdrive-pct'),
      overdriveReady: document.getElementById('hud-overdrive-ready'),
      overdriveBar: document.getElementById('hud-overdrive-bar'),
      overdriveSegments: Array.from(document.querySelectorAll('#hud-overdrive-bar span')),
      overdriveSub: document.getElementById('hud-overdrive-sub'),
      bossBar: document.getElementById('boss-hud-bar'),
      bossTitle: document.getElementById('boss-hud-title'),
      bossPhase: document.getElementById('boss-hud-phase'),
      bossHpFill: document.getElementById('boss-hp-fill'),
      livesIcons: document.getElementById('hud-lives-icons'),
      livesCount: document.getElementById('hud-lives-count'),
      credits: document.getElementById('hud-credits'),
      dashFill: document.getElementById('hud-dash-fill'),
      pulseKeycap: document.getElementById('hud-pulse-keycap'),
      riskTicker: document.getElementById('hud-risk-ticker'),
      fpsTag: document.getElementById('hud-fps-tag'),
      waveCallout: document.getElementById('wave-callout'),
      waveCalloutKicker: document.getElementById('wave-callout-kicker'),
      waveCalloutTitle: document.getElementById('wave-callout-title'),
      waveCalloutSub: document.getElementById('wave-callout-sub'),
      deathBanner: document.getElementById('death-flash-banner'),
      deathReason: document.getElementById('death-flash-reason'),
      deathTip: document.getElementById('death-flash-tip'),
      titleOverlay: document.getElementById('title-overlay'),
      titleHighScores: document.getElementById('title-highscore-list'),
      pauseOverlay: document.getElementById('pause-overlay'),
      gameoverOverlay: document.getElementById('gameover-overlay'),
      goFinalScore: document.getElementById('go-final-score'),
      goNewRecord: document.getElementById('go-new-record'),
      goHighScore: document.getElementById('go-high-score'),
      goWaveReached: document.getElementById('go-wave-reached'),
      goMaxMult: document.getElementById('go-max-mult'),
      goGrade: document.getElementById('go-grade'),
      goDeathCause: document.getElementById('go-death-cause'),
      goDeathDetail: document.getElementById('go-death-detail'),
      goDeathTip: document.getElementById('go-death-tip'),
      goStatGraze: document.getElementById('go-stat-graze'),
      goStatClose: document.getElementById('go-stat-close'),
      goStatTether: document.getElementById('go-stat-tether'),
      goStatConvert: document.getElementById('go-stat-convert'),
      goStatKills: document.getElementById('go-stat-kills'),
      goInitialsInput: document.getElementById('go-initials-input'),
      goInitialsSaved: document.getElementById('go-initials-saved'),
      btnStart: document.getElementById('btn-start-game'),
      btnWatchDemo: document.getElementById('btn-watch-demo'),
      btnResume: document.getElementById('btn-resume-game'),
      btnPauseRestart: document.getElementById('btn-pause-restart'),
      btnPauseTitle: document.getElementById('btn-pause-title'),
      btnRestartNow: document.getElementById('btn-restart-now'),
      btnGoTitle: document.getElementById('btn-go-title'),
      btnSaveInitials: document.getElementById('btn-save-initials'),
      btnMute: document.getElementById('btn-mute-audio'),
      diffButtons: Array.from(document.querySelectorAll('.diff-btn')),
    };

    this.bindEvents();
  }

  bindEvents() {
    this.dom.btnStart.addEventListener('click', () => this.callbacks.onStartGame());
    this.dom.btnWatchDemo.addEventListener('click', () => this.callbacks.onToggleAttract());
    this.dom.btnResume.addEventListener('click', () => this.callbacks.onResume());
    this.dom.btnPauseRestart.addEventListener('click', () => this.callbacks.onRestartNow());
    this.dom.btnPauseTitle.addEventListener('click', () => this.callbacks.onReturnToTitle());
    this.dom.btnRestartNow.addEventListener('click', () => this.callbacks.onRestartNow());
    this.dom.btnGoTitle.addEventListener('click', () => this.callbacks.onReturnToTitle());
    this.dom.btnMute.addEventListener('click', () => this.callbacks.onToggleMute());

    this.dom.btnSaveInitials.addEventListener('click', () => {
      const val = this.dom.goInitialsInput.value;
      const updated = this.callbacks.onSaveInitials(val);
      this.renderHighScoreTable(updated);
      this.dom.goInitialsSaved.classList.remove('hidden');
      this.dom.btnSaveInitials.disabled = true;
    });

    this.dom.diffButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const diff = btn.dataset.diff || 'arcade';
        this.setActiveDifficulty(diff);
        this.callbacks.onSelectDifficulty(diff);
      });
    });
  }

  setActiveDifficulty(diffId) {
    this.dom.diffButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.diff === diffId);
    });
  }

  formatScore(value) {
    const n = Math.max(0, Math.floor(value));
    const digits = String(n).padStart(6, '0');
    return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  renderHighScoreTable(rows) {
    this.dom.titleHighScores.innerHTML = '';
    rows.slice(0, 5).forEach((row, index) => {
      const li = document.createElement('li');
      li.innerHTML =
        `<span class="hs-rank">#${index + 1}</span>` +
        `<span class="hs-name">${row.initials}</span>` +
        `<span class="hs-score">${Math.floor(row.score).toLocaleString('en-US')}</span>` +
        `<span class="hs-wave">WAVE ${String(row.wave).padStart(2, '0')}</span>`;
      this.dom.titleHighScores.appendChild(li);
    });
  }

  setMode(mode) {
    this.dom.shell.dataset.mode = mode;
    this.dom.titleOverlay.classList.toggle('hidden', mode !== 'title');
    this.dom.pauseOverlay.classList.toggle('hidden', mode !== 'paused');
    this.dom.gameoverOverlay.classList.toggle('hidden', mode !== 'gameover');
    if (mode !== 'playing' && mode !== 'hit_stop') {
      this.dom.deathBanner.classList.add('hidden');
    }
  }

  setMuted(muted) {
    this.dom.btnMute.textContent = muted ? 'SFX: OFF [M]' : 'SFX: ON [M]';
    this.dom.btnMute.classList.toggle('muted', muted);
  }

  showWaveBanner(waveNumber, title, subtitle, isBoss) {
    this.dom.waveCallout.classList.remove('hidden');
    this.dom.waveCallout.classList.toggle('is-boss', Boolean(isBoss));
    this.dom.waveCalloutKicker.textContent = isBoss ? '▲ BOSS INTERCEPT WARNING ▲' : 'SECTOR BREACH';
    this.dom.waveCalloutTitle.textContent = `WAVE ${String(waveNumber).padStart(2, '0')} // ${title}`;
    this.dom.waveCalloutSub.textContent = subtitle;
  }

  hideWaveBanner() {
    this.dom.waveCallout.classList.add('hidden');
  }

  showForensicDeathBanner(report) {
    if (!report) return;
    this.dom.deathReason.textContent = `FATAL HIT: ${report.sourceName}`;
    this.dom.deathTip.textContent = `TIP: ${report.tip}`;
    this.dom.deathBanner.classList.remove('hidden');
  }

  hideForensicDeathBanner() {
    this.dom.deathBanner.classList.add('hidden');
  }

  showGameOver(riskSystem, waveNumber) {
    const score = Math.floor(riskSystem.score);
    const topScore = riskSystem.getTopScore();
    const report = riskSystem.lastImpact || {
      sourceName: 'CORE BREACH',
      detail: `Wave ${String(waveNumber).padStart(2, '0')} · Final capacitor failure`,
      tip: 'Use Phase-Dash [SPACE] i-frames to cross laser rails and sever live tethers.',
    };

    this.dom.goFinalScore.textContent = this.formatScore(score);
    this.dom.goHighScore.textContent = topScore.toLocaleString('en-US');
    this.dom.goWaveReached.textContent = `WAVE ${String(waveNumber).padStart(2, '0')}`;
    this.dom.goMaxMult.textContent = `x${riskSystem.stats.maxMultiplier}`;
    this.dom.goGrade.textContent = riskSystem.computeRankGrade();
    this.dom.goNewRecord.classList.toggle('hidden', !riskSystem.stats.isNewRecord);

    this.dom.goDeathCause.textContent = `STRUCK BY ${report.sourceName}`;
    this.dom.goDeathDetail.textContent = report.detail;
    this.dom.goDeathTip.textContent = `COUNTERPLAY: ${report.tip}`;

    this.dom.goStatGraze.textContent = `+${riskSystem.stats.grazeBonus.toLocaleString('en-US')} (${riskSystem.stats.grazeCount}x)`;
    this.dom.goStatClose.textContent = `${riskSystem.stats.closeKills}`;
    this.dom.goStatTether.textContent = `${riskSystem.stats.tetherSnaps}`;
    this.dom.goStatConvert.textContent = `${riskSystem.stats.bulletsConverted}`;
    this.dom.goStatKills.textContent = `${riskSystem.stats.enemiesDestroyed}`;

    this.dom.goInitialsSaved.classList.add('hidden');
    this.dom.btnSaveInitials.disabled = false;
    this.setMode('gameover');
  }

  updateLiveHud(world) {
    const risk = world.riskSystem;
    const player = world.player;
    const bp = world.currentBlueprint;
    const boss = world.bossController.boss;

    // 1. Score & High Score
    const scoreStr = this.formatScore(risk.score);
    if (this.cache.score !== scoreStr) {
      this.cache.score = scoreStr;
      this.dom.score.textContent = scoreStr;
    }

    const hiStr = risk.getTopScore().toLocaleString('en-US');
    if (this.cache.hi !== hiStr) {
      this.cache.hi = hiStr;
      this.dom.highScore.textContent = hiStr;
    }

    // 2. Graze Multiplier Pill & Decay Ticks
    if (this.cache.mult !== risk.multiplier) {
      this.cache.mult = risk.multiplier;
      this.dom.multiplier.textContent = `x${risk.multiplier}`;
      this.dom.grazePill.dataset.tier = String(risk.multiplier);
      this.dom.grazePill.classList.add('pulse-pop');
      window.setTimeout(() => this.dom.grazePill.classList.remove('pulse-pop'), 95);
    }

    const litTicks = Math.round(risk.getMultiplierDecayRatio() * this.dom.grazeTicks.length);
    if (this.cache.litTicks !== litTicks) {
      this.cache.litTicks = litTicks;
      for (let i = 0; i < this.dom.grazeTicks.length; i++) {
        this.dom.grazeTicks[i].classList.toggle('lit', i < litTicks);
      }
    }

    // 3. Wave & Threat Telemetry
    const waveLabel = `WAVE ${String(world.waveNumber).padStart(2, '0')}`;
    const isBossWave = Boolean(bp && bp.bossId);
    if (this.cache.waveLabel !== waveLabel || this.cache.isBossWave !== isBossWave) {
      this.cache.waveLabel = waveLabel;
      this.cache.isBossWave = isBossWave;
      this.dom.waveText.textContent = waveLabel;
      this.dom.waveBadge.classList.toggle('boss-wave', isBossWave);
      const threat = bp ? bp.threatLevel : 'NOMINAL';
      this.dom.threatSub.textContent = `SUB-GRID THREAT: ${threat}`;
      this.dom.threatSub.classList.toggle('critical', isBossWave || threat === 'CRITICAL' || threat === 'EXTREME' || threat === 'OMEGA');
    }

    // 4. Segmented Overdrive Capacitor
    const odPct = Math.round((player.overdrive / SCORING_RULES.overdriveMax) * 100);
    if (this.cache.odPct !== odPct) {
      this.cache.odPct = odPct;
      this.dom.overdrivePct.textContent = `${odPct}%`;
      this.dom.overdriveBar.setAttribute('aria-valuenow', String(odPct));
      const ready = odPct >= 100;
      this.dom.overdriveReady.textContent = ready ? 'READY // PRESS [E]' : 'CHARGING';
      this.dom.overdriveReady.classList.toggle('is-ready', ready);
      this.dom.pulseKeycap.classList.toggle('ready', ready);
      this.dom.overdriveSub.textContent = ready
        ? 'PULSE CHARGE: MAXIMIZED — CONVERT BULLETS!'
        : 'GRAZE OR SEVER TETHERS TO CHARGE';

      const segs = this.dom.overdriveSegments;
      const activeCount = Math.round((odPct / 100) * segs.length);
      for (let i = 0; i < segs.length; i++) {
        segs[i].className = '';
        if (i < activeCount) {
          if (i >= 10) segs[i].classList.add('seg-hot');
          else if (i >= 7) segs[i].classList.add('seg-gold');
          else segs[i].classList.add('seg-cyan');
        }
      }
    }

    // 5. Boss HP Bar
    const showBoss = Boolean(boss && boss.alive);
    if (this.cache.showBoss !== showBoss) {
      this.cache.showBoss = showBoss;
      this.dom.bossBar.classList.toggle('hidden', !showBoss);
    }
    if (showBoss) {
      const hpPct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
      this.dom.bossTitle.textContent = boss.spec.name;
      this.dom.bossPhase.textContent = `PHASE ${boss.phase} / 3 · ${boss.pylons.filter((p) => p.alive).length} PYLONS`;
      this.dom.bossHpFill.style.width = `${hpPct.toFixed(1)}%`;
    }

    // 6. Corner Lives Vector Ships & Credits
    if (this.cache.lives !== risk.lives || this.cache.maxLives !== risk.maxLives) {
      this.cache.lives = risk.lives;
      this.cache.maxLives = risk.maxLives;
      const slots = Math.max(3, risk.lives);
      let html = '';
      for (let i = 0; i < slots; i++) {
        html += `<span class="life-ship-icon${i >= risk.lives ? ' lost' : ''}">${LIFE_SHIP_SVG}</span>`;
      }
      this.dom.livesIcons.innerHTML = html;
      this.dom.livesCount.textContent = `x${risk.lives}`;
    }

    const credStr = String(risk.credits).padStart(2, '0');
    if (this.cache.credits !== credStr) {
      this.cache.credits = credStr;
      this.dom.credits.textContent = credStr;
    }

    // 7. Phase Dash Cooldown Bar
    const dashPct = Math.round(player.getDashChargeRatio() * 100);
    if (this.cache.dashPct !== dashPct) {
      this.cache.dashPct = dashPct;
      this.dom.dashFill.style.width = `${dashPct}%`;
    }

    // 8. Bottom Live Risk Ticker
    const tickerText = world.mode === 'attract'
      ? 'ATTRACT MODE DEMO RUNNING LIVE · PRESS [ENTER] OR [SPACE] TO TAKE CONTROL'
      : risk.multiplier >= 6
        ? `MAXIMUM RISK VOLTAGE x${risk.multiplier} · CLOSE KILLS AWARD DOUBLE SCORE!`
        : 'GRAZE RING ACTIVE · SKIM FIRE TO MULTIPLY x8 · DASH THROUGH 400kV WIRES TO SNAP +800';
    if (this.cache.ticker !== tickerText) {
      this.cache.ticker = tickerText;
      this.dom.riskTicker.textContent = tickerText;
    }
  }

  updateFpsReadout(fps) {
    const rounded = Math.round(fps);
    if (this.cache.fps !== rounded) {
      this.cache.fps = rounded;
      this.dom.fpsTag.textContent = `● INTERLOCK ENGAGED · ${rounded} FPS`;
    }
  }
}
