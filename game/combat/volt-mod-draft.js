// VOLT BREAKER // PRISM ARENA — Tactical Volt-Mod Buildcraft Draft & Arcade Medals System
// Awards playable 3-choice Volt Mods after milestone waves (1/2/3 or click) and tracks
// high-skill Arcade Medals (Untouched Wave, Graze Master, Tether Reaper, Warden Slayer).

export const VOLT_MOD_CATALOG = Object.freeze([
  {
    id: 'solar_halo',
    code: 'M1',
    name: 'SOLAR HALO',
    desc: '+22% Graze Ring radius & +25% Graze score',
    color: '#ffd166',
    apply: (mods) => {
      mods.grazeRadiusMult *= 1.22;
      mods.grazeScoreMult *= 1.25;
    },
  },
  {
    id: 'arc_rail',
    code: 'M2',
    name: 'TWIN ARC RAIL',
    desc: '+24% fire rate & high-velocity turquoise bolts',
    color: '#2ef2d6',
    apply: (mods) => {
      mods.fireRateMult *= 0.8;
      mods.damageMult *= 1.18;
    },
  },
  {
    id: 'phase_blade',
    code: 'M3',
    name: 'PHASE BLADE',
    desc: '-28% Dash cooldown & +30% Tether Snap charge',
    color: '#2ef2a8',
    apply: (mods) => {
      mods.dashCooldownMult *= 0.72;
      mods.overdriveChargeMult *= 1.3;
    },
  },
  {
    id: 'prism_magnet',
    code: 'M4',
    name: 'PRISM MAGNET',
    desc: '+60% crystal pull range & +15% Overdrive pulse radius',
    color: '#ffd166',
    apply: (mods) => {
      mods.crystalPullMult *= 1.6;
      mods.pulseRadiusMult *= 1.15;
    },
  },
  {
    id: 'overclock_core',
    code: 'M5',
    name: 'OVERCLOCK CORE',
    desc: '+14% move speed & +15% Close Kill bonus',
    color: '#ff6b81',
    apply: (mods) => {
      mods.moveSpeedMult *= 1.14;
      mods.closeKillMult *= 1.15;
    },
  },
]);

export const ARCADE_MEDALS = Object.freeze([
  { id: 'graze_master', label: 'GRAZE MASTER', check: (s) => s.maxMultiplier >= 8 },
  { id: 'tether_reaper', label: 'TETHER REAPER', check: (s) => s.tetherSnaps >= 3 },
  { id: 'close_ace', label: 'POINT-BLANK ACE', check: (s) => s.closeKills >= 10 },
  { id: 'warden_slayer', label: 'WARDEN SLAYER', check: (s) => s.waveReached >= 6 },
]);

export class VoltModDraftSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.equipped = [];
    this.pendingChoices = [];
    this.modifiers = {
      grazeRadiusMult: 1.0,
      grazeScoreMult: 1.0,
      fireRateMult: 1.0,
      damageMult: 1.0,
      dashCooldownMult: 1.0,
      overdriveChargeMult: 1.0,
      crystalPullMult: 1.0,
      pulseRadiusMult: 1.0,
      moveSpeedMult: 1.0,
      closeKillMult: 1.0,
    };
  }

  shouldDraftAfterWave(waveNumber) {
    return waveNumber === 3 || waveNumber === 5 || waveNumber === 8 || waveNumber === 10 || waveNumber === 15;
  }

  rollChoices(rng) {
    const ownedIds = new Set(this.equipped.map((m) => m.id));
    const pool = VOLT_MOD_CATALOG.filter((m) => !ownedIds.has(m.id));
    const source = pool.length >= 3 ? pool : VOLT_MOD_CATALOG.slice();
    const picks = [];
    const copy = source.slice();
    while (picks.length < 3 && copy.length > 0) {
      const idx = Math.floor(rng.next() * copy.length);
      picks.push(copy.splice(idx, 1)[0]);
    }
    this.pendingChoices = picks;
    return picks;
  }

  selectChoice(index) {
    const mod = this.pendingChoices[index];
    if (!mod) return null;
    this.equipped.push(mod);
    mod.apply(this.modifiers);
    this.pendingChoices = [];
    return mod;
  }

  equipById(modId) {
    const mod = VOLT_MOD_CATALOG.find((m) => m.id === modId);
    if (!mod || this.equipped.some((e) => e.id === modId)) return null;
    this.equipped.push(mod);
    mod.apply(this.modifiers);
    return mod;
  }

  evaluateMedals(stats) {
    return ARCADE_MEDALS.filter((m) => m.check(stats)).map((m) => m.label);
  }
}
