// VOLT BREAKER // PRISM ARENA — Forensic Hit-Stop & Kill-Cam Death Attribution Tracker
// Captures exact impact coordinates, killer origin vector, hazard name, wave context,
// and tailored counterplay tip on every player breach so no death ever feels ambiguous.

import { ARENA_CONFIG } from '../config/arcade-rules-and-waves.js';

export class ForensicDeathTracker {
  constructor() {
    this.reset();
  }

  reset() {
    this.lastImpact = null;
    this.history = [];
  }

  recordImpact({
    player,
    scoring,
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
  }) {
    scoring.onPlayerDamaged();

    const report = {
      x: Math.round(impactX),
      y: Math.round(impactY),
      killerX: Math.round(killerX ?? impactX),
      killerY: Math.round(killerY ?? impactY),
      wave: waveNumber,
      sourceName,
      detail: `Wave ${String(waveNumber).padStart(2, '0')} · Core breached at [${Math.round(impactX)}, ${Math.round(impactY)}]`,
      tip: deathTip,
      pulseTime: 0,
    };
    this.lastImpact = report;
    this.history.push(report);

    fx.addShake(15);
    fx.triggerScreenFlash('#ff1e56', 0.34);
    fx.spawnShockwave(impactX, impactY, 12, 155, '#ff1e56', 0.46, 5);
    fx.spawnBurst(impactX, impactY, 36, '#ff1e56', 330, 0.56);
    fx.spawnBurst(impactX, impactY, 20, '#ffffff', 230, 0.36);
    audio.playPlayerHit();

    if (isAttract) {
      player.triggerRespawnInvuln(1.8);
      return { gameOver: false, hitStop: false, report };
    }

    scoring.lives = Math.max(0, scoring.lives - 1);
    const gameOver = scoring.lives <= 0;
    if (!gameOver) {
      player.triggerRespawnInvuln(ARENA_CONFIG.respawnInvulnSec);
    } else {
      player.alive = false;
    }

    return { gameOver, hitStop: true, report };
  }
}
