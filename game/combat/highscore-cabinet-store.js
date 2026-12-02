// VOLT BREAKER // PRISM ARENA — Offline Arcade Cabinet High-Score & Rank Persistence
// Manages local Top-5 cabinet leaderboard in localStorage, operator initials entry,
// new-record detection, and run performance rank grades (S+, S, A, B, C).

import { DIFFICULTY_PROFILES } from '../config/arcade-rules-and-waves.js';

const STORAGE_KEY = 'volt_breaker_prism_highscores_v2';

const DEFAULT_HIGH_SCORES = Object.freeze([
  { initials: 'VLT', score: 125400, wave: 12, diff: 'ARCADE' },
  { initials: 'NYX', score: 94850, wave: 9, diff: 'ARCADE' },
  { initials: 'KAI', score: 68200, wave: 7, diff: 'ARCADE' },
  { initials: 'ARC', score: 42600, wave: 5, diff: 'ARCADE' },
  { initials: 'ZED', score: 21400, wave: 3, diff: 'CADET' },
]);

export class HighScoreCabinetStore {
  constructor() {
    this.rows = this.load();
  }

  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.slice(0, 5);
        }
      }
    } catch {
      // Offline / sandboxed storage fallback
    }
    return DEFAULT_HIGH_SCORES.map((row) => ({ ...row }));
  }

  getTopScore(currentScore = 0) {
    const tableBest = this.rows.length > 0 ? this.rows[0].score : 0;
    return Math.max(tableBest, Math.floor(currentScore));
  }

  isNewRecord(score) {
    const tableBest = this.rows.length > 0 ? this.rows[0].score : 0;
    return Math.floor(score) > tableBest;
  }

  saveEntry(initials, score, wave, difficultyId = 'arcade') {
    const clean = (initials || 'VLT').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'VLT';
    const diff = (DIFFICULTY_PROFILES[difficultyId] || DIFFICULTY_PROFILES.arcade).label;
    this.rows.push({
      initials: clean.padEnd(3, '_'),
      score: Math.floor(score),
      wave,
      diff,
    });
    this.rows.sort((a, b) => b.score - a.score);
    this.rows = this.rows.slice(0, 5);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.rows));
    } catch {
      // Sandboxed storage ignored gracefully
    }
    return this.rows;
  }

  computeRankGrade(score) {
    if (score >= 160000) return 'S+';
    if (score >= 95000) return 'S';
    if (score >= 52000) return 'A';
    if (score >= 24000) return 'B';
    return 'C';
  }
}
