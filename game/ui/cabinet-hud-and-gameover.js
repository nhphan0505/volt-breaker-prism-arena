// VOLT BREAKER // PRISM ARENA — Arcade Cabinet HUD, Title Screen & Forensic Kill-Cam Controller
// Drives high-contrast tabular-nums top scoreboard, bold Graze x8 multiplier badge, Wave readout,
// Overdrive capacitor, corner Lives & Credits, and Split-Stage Forensic Kill-Cam Game Over UI.

import { ARENA_CONFIG, SCORING_RULES, getOnboardingHint } from '../config/arcade-rules-and-waves.js';

const LIFE_SHIP_SVG = `
  <svg viewBox="0 0 28 24" fill="none" aria-hidden="true">
    <path d="M14 2L26 21L14 15.5L2 21L14 2Z" fill="#092C3E" stroke="#00F3FF" stroke-width="2.6" stroke-linejoin="miter"/>
    <polygon points="14,8 17,12 14,15 11,12" fill="#FFFFFF"/>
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
      diffTag: document.getElementById('hud-diff-tag'),
      grazePill: document.getElementById('hud-graze-pill'),
      multiplier: document.getElementById('hud-multiplier'),
      grazeFill: document.getElementById('hud-graze-fill'),
      onboardingHint: document.getElementById('onboarding-hint'),
      waveBadge: document.getElementById('hud-wave-badge'),
      waveText: document.getElementById('hud-wave-text'),
      overdrivePct: document.getElementById('hud-overdrive-pct'),
      overdriveReady: document.getElementById('hud-overdrive-ready'),
      overdriveBar: document.getElementById('hud-overdrive-bar'),
      overdriveSegments: Array.from(document.querySelectorAll('#hud-overdrive-bar span')),
      bossBar: document.getElementById('boss-hud-bar'),
      bossTitle: document.getElementById('boss-hud-title'),
      bossPhase: document.getElementById('boss-hud-phase'),
      bossHpFill: document.getElementById('boss-hp-fill'),
      livesIcons: document.getElementById('hud-lives-icons'),
      livesCount: document.getElementById('hud-lives-count'),
      credits: document.getElementById('hud-credits'),
      dashFill: document.getElementById('hud-dash-fill'),
      activeMods: document.getElementById('hud-active-mods'),
      pulseKeycap: document.getElementById('hud-pulse-keycap'),
      waveCallout: document.getElementById('wave-callout'),
      waveCalloutKicker: document.getElementById('wave-callout-kicker'),
      waveCalloutTitle: document.getElementById('wave-callout-title'),
      waveCalloutSub: document.getElementById('wave-callout-sub'),
      deathBanner: document.getElementById('death-flash-banner'),
      deathReason: document.getElementById('death-flash-reason'),
      deathTip: document.getElementById('death-flash-tip'),
      titleOverlay: document.getElementById('title-overlay'),
      titleHighScores: document.getElementById('title-highscore-list'),
      modDraftOverlay: document.getElementById('mod-draft-overlay'),
      modDraftCards: document.getElementById('mod-draft-cards'),
      pauseOverlay: document.getElementById('pause-overlay'),
      gameoverOverlay: document.getElementById('gameover-overlay'),
      goFinalScore: document.getElementById('go-final-score'),
      goNewRecord: document.getElementById('go-new-record'),
      goHighScore: document.getElementById('go-high-score'),
      goWaveReached: document.getElementById('go-wave-reached'),
      goMaxMult: document.getElementById('go-max-mult'),
      goGrade: document.getElementById('go-grade'),
      goDeathCause: document.getElementById('go-death-cause'),
      goDeathTip: document.getElementById('go-death-tip'),
      goStatGraze: document.getElementById('go-stat-graze'),
      goStatClose: document.getElementById('go-stat-close'),
      goStatTether: document.getElementById('go-stat-tether'),
      goMedalsRow: document.getElementById('go-medals-row'),
      goInitialsInput: document.getElementById('go-initials-input'),
      goInitialsSaved: document.getElementById('go-initials-saved'),
      btnStart: document.getElementById('btn-start-game'),
      btnWatchDemo: document.getElementById('btn-watch-demo'),
      btnResume: document.getElementById('btn-resume-game'),
      btnPauseRestart: document.getElementById('btn-pause-restart'),
      btnPauseTitle: document.getElementById('btn-pause-title'),
      btnRestartNow: document.getElementById('btn-restart-now'),
      btnContinueCredit: document.getElementById('btn-continue-credit'),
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
    if (this.dom.btnContinueCredit) {
      this.dom.btnContinueCredit.addEventListener('click', () => this.callbacks.onContinueCredit?.());
    }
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
    if (this.dom.diffTag) {
      this.dom.diffTag.textContent = (diffId || 'arcade').toUpperCase();
    }
  }

  formatScore(value) {
    const n = Math.max(0, Math.floor(value));
    const digits = String(n).padStart(6, '0');
    return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  renderHighScoreTable(rows) {
    this.dom.titleHighScores.innerHTML = '';
    rows.slice(0, 3).forEach((row, index) => {
      const li = document.createElement('li');
      li.innerHTML =
        `<span class="hs-rank">#${index + 1}</span>` +
        `<span class="hs-name">${row.initials}</span>` +
        `<span class="hs-score">${Math.floor(row.score).toLocaleString('en-US')}</span>` +
        `<span class="hs-wave">W${String(row.wave).padStart(2, '0')}</span>`;
      this.dom.titleHighScores.appendChild(li);
    });
  }

  setMode(mode) {
    this.dom.shell.dataset.mode = mode;
    this.dom.titleOverlay.classList.toggle('hidden', mode !== 'title');
    this.dom.pauseOverlay.classList.toggle('hidden', mode !== 'paused');
    this.dom.gameoverOverlay.classList.toggle('hidden', mode !== 'gameover');
    if (this.dom.modDraftOverlay) {
      this.dom.modDraftOverlay.classList.toggle('hidden', mode !== 'draft');
    }
    if (mode !== 'playing' && mode !== 'hit_stop') {
      this.dom.deathBanner.classList.add('hidden');
    }
  }

  showModDraft(choices) {
    if (!this.dom.modDraftCards) return;
    this.dom.modDraftCards.innerHTML = '';
    choices.forEach((mod, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mod-card-btn';
      btn.innerHTML =
        `<span class="mod-card-key">[${idx + 1}] · ${mod.code}</span>` +
        `<span class="mod-card-name">${mod.name}</span>` +
        `<span class="mod-card-desc">${mod.desc}</span>`;
      btn.addEventListener('click', () => this.callbacks.onPickMod?.(idx));
      this.dom.modDraftCards.appendChild(btn);
    });
    this.setMode('draft');
  }

  renderActiveMods(equipped) {
    if (!this.dom.activeMods) return;
    const key = equipped.map((m) => m.id).join(',');
    if (this.cache.modsKey === key) return;
    this.cache.modsKey = key;
    this.dom.activeMods.innerHTML = equipped
      .slice(0, 2)
      .map((m) => `<span class="active-mod-chip">${m.name}</span>`)
      .join('');
  }

  setMuted(muted) {
    this.dom.btnMute.textContent = muted ? 'MUTED [M]' : 'AUDIO [M]';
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
    this.dom.deathReason.textContent = `HIT BY: ${report.sourceName} — WAVE ${String(report.wave).padStart(2, '0')}`;
    this.dom.deathTip.textContent = `COUNTERPLAY: ${report.tip}`;
    this.dom.deathBanner.classList.remove('hidden');
  }

  hideForensicDeathBanner() {
    this.dom.deathBanner.classList.add('hidden');
  }

  showGameOver(riskSystem, waveNumber, medals = []) {
    const score = Math.floor(riskSystem.score);
    const topScore = riskSystem.getTopScore();
    const waveStr = `WAVE ${String(waveNumber).padStart(2, '0')}`;
    const report = riskSystem.lastImpact || {
      x: ARENA_CONFIG.width * 0.28,
      y: ARENA_CONFIG.height * 0.5,
      sourceName: 'CORE BREACH',
      tip: 'Use Phase-Dash [SPACE] i-frames to cross laser rails and sever live tethers.',
    };

    const impactOnLeft = (report.x ?? 0) <= ARENA_CONFIG.width * 0.52;
    this.dom.gameoverOverlay.classList.toggle('align-right', impactOnLeft);
    this.dom.gameoverOverlay.classList.toggle('align-left', !impactOnLeft);

    this.dom.goFinalScore.textContent = this.formatScore(score);
    this.dom.goHighScore.textContent = topScore.toLocaleString('en-US');
    this.dom.goWaveReached.textContent = waveStr;
    this.dom.goMaxMult.textContent = `×${riskSystem.stats.maxMultiplier}`;
    this.dom.goGrade.textContent = `RANK ${riskSystem.computeRankGrade()}`;
    this.dom.goNewRecord.classList.toggle('hidden', !riskSystem.stats.isNewRecord);

    this.dom.goDeathCause.textContent = `HIT BY: ${report.sourceName} — ${waveStr}`;
    this.dom.goDeathTip.textContent = `COUNTERPLAY: ${report.tip}`;

    this.dom.goStatGraze.textContent = `+${riskSystem.stats.grazeBonus.toLocaleString('en-US')} (${riskSystem.stats.grazeCount}x)`;
    this.dom.goStatClose.textContent = `${riskSystem.stats.closeKills}`;
    this.dom.goStatTether.textContent = `${riskSystem.stats.tetherSnaps} · ${riskSystem.stats.bulletsConverted}`;

    if (this.dom.goMedalsRow) {
      this.dom.goMedalsRow.innerHTML = medals.slice(0, 3).map((m) => `<span class="medal-chip">★ ${m}</span>`).join('');
    }

    this.dom.goInitialsSaved.classList.add('hidden');
    this.dom.btnSaveInitials.disabled = false;
    if (this.dom.btnContinueCredit) {
      const hasCredit = riskSystem.credits > 0;
      this.dom.btnContinueCredit.disabled = !hasCredit;
      this.dom.btnContinueCredit.textContent = hasCredit ? `CONTINUE [C]` : 'NO CREDITS';
    }
    this.setMode('gameover');
  }

  updateLiveHud(world) {
    const risk = world.riskSystem;
    const player = world.player;
    const bp = world.currentBlueprint;
    const boss = world.bossController.boss;
    const isTitle = world.mode === 'title';

    // 1. Score & High Score (Title screen stays cleanly zeroed until player starts!)
    const scoreStr = this.formatScore(isTitle ? 0 : risk.score);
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
    const shownMult = isTitle ? 1 : risk.multiplier;
    if (this.cache.mult !== shownMult) {
      this.cache.mult = shownMult;
      this.dom.multiplier.textContent = `x${shownMult}`;
      this.dom.grazePill.dataset.tier = String(shownMult);
      if (!isTitle) {
        this.dom.grazePill.classList.add('pulse-pop');
        window.setTimeout(() => this.dom.grazePill.classList.remove('pulse-pop'), 95);
      }
    }

    const grazePct = isTitle ? 0 : Math.round(risk.getMultiplierDecayRatio() * 100);
    if (this.cache.grazePct !== grazePct) {
      this.cache.grazePct = grazePct;
      if (this.dom.grazeFill) {
        this.dom.grazeFill.style.width = `${grazePct}%`;
      }
    }

    // In-game 10-second rule onboarding hint (Wave 1 until player grazes!)
    const hintText = world.mode === 'playing' && !world.frozenShowcase
      ? getOnboardingHint(world.waveNumber, risk.multiplier)
      : null;
    if (this.cache.hintText !== hintText && this.dom.onboardingHint) {
      this.cache.hintText = hintText;
      this.dom.onboardingHint.classList.toggle('hidden', !hintText);
      if (hintText) this.dom.onboardingHint.textContent = hintText;
    }

    // 3. Wave Indicator (Title displays WAVE 01 cleanly instead of background demo wave!)
    const shownWave = isTitle ? 1 : world.waveNumber;
    const waveLabel = `WAVE ${String(shownWave).padStart(2, '0')}`;
    const isBossWave = !isTitle && Boolean(bp && bp.bossId);
    if (this.cache.waveLabel !== waveLabel || this.cache.isBossWave !== isBossWave) {
      this.cache.waveLabel = waveLabel;
      this.cache.isBossWave = isBossWave;
      this.dom.waveText.textContent = waveLabel;
      this.dom.waveBadge.classList.toggle('boss-wave', isBossWave);
    }

    // 4. Chunky 10-Segment Overdrive Capacitor
    const odPct = isTitle ? 0 : Math.round((player.overdrive / SCORING_RULES.overdriveMax) * 100);
    if (this.cache.odPct !== odPct) {
      this.cache.odPct = odPct;
      this.dom.overdrivePct.textContent = `${odPct}%`;
      this.dom.overdriveBar.setAttribute('aria-valuenow', String(odPct));
      const ready = odPct >= 100;
      this.dom.overdriveReady.textContent = ready ? 'READY [E]' : 'CHARGING';
      this.dom.overdriveReady.classList.toggle('is-ready', ready);
      this.dom.pulseKeycap.classList.toggle('ready', ready);

      const segs = this.dom.overdriveSegments;
      const activeCount = Math.round((odPct / 100) * segs.length);
      for (let i = 0; i < segs.length; i++) {
        segs[i].className = '';
        if (i < activeCount) {
          if (i >= 8) segs[i].classList.add('seg-hot');
          else if (i >= 5) segs[i].classList.add('seg-gold');
          else segs[i].classList.add('seg-cyan');
        }
      }
    }

    // 5. Bold Boss HP Telemetry Bar
    const showBoss = Boolean(boss && boss.alive && !isTitle);
    if (this.cache.showBoss !== showBoss) {
      this.cache.showBoss = showBoss;
      this.dom.bossBar.classList.toggle('hidden', !showBoss);
    }
    if (showBoss) {
      const hpPct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
      this.dom.bossTitle.textContent = `BOSS // ${boss.spec.name}`;
      this.dom.bossPhase.textContent = `PHASE ${boss.phase}/3 · ${boss.pylons.filter((p) => p.alive).length} PYLONS`;
      this.dom.bossHpFill.style.width = `${hpPct.toFixed(1)}%`;
    }

    // 6. Corner Lives Vector Ships & Credits
    const shownLives = isTitle ? 3 : risk.lives;
    if (this.cache.lives !== shownLives || this.cache.maxLives !== risk.maxLives) {
      this.cache.lives = shownLives;
      this.cache.maxLives = risk.maxLives;
      const slots = Math.max(3, shownLives);
      let html = '';
      for (let i = 0; i < slots; i++) {
        html += `<span class="life-ship-icon${i >= shownLives ? ' lost' : ''}">${LIFE_SHIP_SVG}</span>`;
      }
      this.dom.livesIcons.innerHTML = html;
      this.dom.livesCount.textContent = `x${shownLives}`;
    }

    const credStr = String(risk.credits).padStart(2, '0');
    if (this.cache.credits !== credStr) {
      this.cache.credits = credStr;
      this.dom.credits.textContent = credStr;
    }

    // 7. Phase Dash Cooldown Bar
    const dashPct = isTitle ? 100 : Math.round(player.getDashChargeRatio() * 100);
    if (this.cache.dashPct !== dashPct) {
      this.cache.dashPct = dashPct;
      this.dom.dashFill.style.width = `${dashPct}%`;
    }

    if (world.modDraft) {
      this.renderActiveMods(isTitle ? [] : world.modDraft.equipped);
    }
  }

  updateFpsReadout() {
    // Frame pacing monitored internally without cluttering arcade bezel with micro-telemetry
  }
}
