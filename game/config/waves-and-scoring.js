// VOLT BREAKER // PRISM ARENA — Wave Choreography, Enemy Blueprints & Risk Scoring Rules
// 20 structured escalating waves + infinite Arcade Loop scaling, 6 original enemy classes,
// 4 multi-phase Boss encounters, and risk-reward Graze / Point-Blank / Tether scoring tables.

export const ARENA_CONFIG = Object.freeze({
  width: 1248,
  height: 632,
  railInset: 30,
  fixedDt: 1 / 60,
  maxFrameDt: 0.05,
  hitStopDuration: 0.25,
  respawnInvulnSec: 2.2,
  waveClearPauseSec: 1.65,
  extraLifeMilestones: [35000, 95000, 180000, 300000, 480000],
  maxLives: 5,
  startingCredits: 2,
  gridCellSize: 48,
});

export const PALETTE = Object.freeze({
  voidBg: '#060912',
  gridLine: 'rgba(28, 44, 72, 0.42)',
  gridDot: 'rgba(0, 243, 255, 0.22)',
  railCyan: '#00f3ff',
  railDim: '#173b4f',
  playerCyan: '#00f3ff',
  playerCore: '#ffffff',
  playerDash: '#7ff9ff',
  grazeGold: '#ffb703',
  grazeBright: '#ffe066',
  tetherAmber: '#ff9500',
  tetherBolt: '#fff0a6',
  threatCrimson: '#ff1e56',
  threatOrange: '#ff5a00',
  threatMagenta: '#ff2ec4',
  threatViolet: '#b44cff',
  shieldEmerald: '#00ff9d',
  crystalGold: '#ffd166',
  telegraphRed: '#ff285a',
  telegraphGold: '#ffc940',
  deathRing: '#ff1e56',
});

export const DIFFICULTY_PROFILES = Object.freeze({
  cadet: {
    id: 'cadet',
    label: 'CADET',
    startingLives: 4,
    enemyHpScale: 0.85,
    enemySpeedScale: 0.88,
    bulletSpeedScale: 0.85,
    telegraphScale: 1.2,
    scoreScale: 0.9,
    grazeDecayScale: 0.82,
  },
  arcade: {
    id: 'arcade',
    label: 'ARCADE',
    startingLives: 3,
    enemyHpScale: 1.0,
    enemySpeedScale: 1.0,
    bulletSpeedScale: 1.0,
    telegraphScale: 1.0,
    scoreScale: 1.0,
    grazeDecayScale: 1.0,
  },
  overvolt: {
    id: 'overvolt',
    label: 'OVERVOLT',
    startingLives: 3,
    enemyHpScale: 1.18,
    enemySpeedScale: 1.15,
    bulletSpeedScale: 1.16,
    telegraphScale: 0.86,
    scoreScale: 1.35,
    grazeDecayScale: 1.18,
  },
});

export const SCORING_RULES = Object.freeze({
  grazeBasePoints: 150,
  grazeLaserPoints: 220,
  grazeEnemyHullPoints: 180,
  grazeOverdriveCharge: 4.5,
  grazeLaserCharge: 7.5,
  grazeCooldownPerHazard: 0.34,
  grazeRingRadius: 48,
  playerCoreRadius: 5.5,
  playerVisualRadius: 17,
  pointBlankRadius: 155,
  pointBlankMultiplier: 2,
  tetherSnapBasePoints: 800,
  tetherSnapOverdriveCharge: 18,
  overdriveConvertPoints: 120,
  crystalPickupPoints: 90,
  waveClearBaseBonus: 1200,
  waveNoHitBonus: 1500,
  bossKillBonus: 6000,
  multiplierTiers: [1, 2, 3, 4, 5, 6, 7, 8],
  grazeStepsPerTier: 3,
  multiplierDecayBaseSec: 4.4,
  multiplierDecayMinSec: 2.3,
  overdriveMax: 100,
  overdrivePulseRadius: 340,
  overdrivePulseDamage: 42,
});

export const ENEMY_ARCHETYPES = Object.freeze({
  skitter: {
    id: 'skitter',
    name: 'SKITTER DRONE',
    role: 'Swarm Flanker',
    shape: 'wedge',
    radius: 17,
    hp: 16,
    speed: 175,
    score: 220,
    primaryColor: '#ff7b00',
    accentColor: '#ffd166',
    innerColor: '#2a1204',
    fireInterval: 2.3,
    telegraphDuration: 0.42,
    bulletSpeed: 290,
    crystalCount: 2,
    attackName: 'SKITTER DART BOLT',
    collisionName: 'SKITTER DRONE RAM',
    deathTip: 'Keep moving laterally and blast Skitter formations while grazing their staggered orange bolts.',
  },
  charger: {
    id: 'charger',
    name: 'LANCE CHARGER',
    role: 'Rail Sniper',
    shape: 'spear',
    radius: 19,
    hp: 26,
    speed: 135,
    dashSpeed: 760,
    score: 400,
    primaryColor: '#ff1e56',
    accentColor: '#ff8fab',
    innerColor: '#2d0614',
    lockInterval: 2.9,
    telegraphDuration: 0.72,
    chargeDuration: 0.56,
    crystalCount: 3,
    attackName: 'CRIMSON LANCE RAIL LUNGE',
    collisionName: 'LANCE CHARGER IMPALE',
    deathTip: 'Wait for the dashed crimson lock-on sightline to flash white, then Phase-Dash [SPACE] perpendicular to graze +220!',
  },
  weaver: {
    id: 'weaver',
    name: 'TETHER WEAVER',
    role: 'High-Voltage Pylon',
    shape: 'pylon',
    radius: 21,
    hp: 34,
    speed: 78,
    score: 480,
    primaryColor: '#ffb703',
    accentColor: '#fff0a6',
    innerColor: '#2d1c03',
    tetherChargeSec: 0.85,
    tetherMaxRange: 440,
    crystalCount: 4,
    attackName: '400kV PLASMA TETHER WIRE',
    collisionName: 'TETHER WEAVER PYLON COLLISION',
    deathTip: 'Phase-Dash [SPACE] directly through the amber 400kV plasma tether to SNAP it and shock-blast both pylons for +800!',
  },
  turret: {
    id: 'turret',
    name: 'PRISM TURRET',
    role: 'Tri-Vector Battery',
    shape: 'hex',
    radius: 23,
    hp: 46,
    speed: 44,
    score: 540,
    primaryColor: '#ff4d2e',
    accentColor: '#ffe066',
    innerColor: '#260b08',
    fireInterval: 2.55,
    telegraphDuration: 0.68,
    bulletSpeed: 270,
    volleyCount: 3,
    spreadAngle: 0.34,
    crystalCount: 4,
    attackName: 'PRISM TRI-SPREAD VOLLEY',
    collisionName: 'PRISM TURRET HULL',
    deathTip: 'Skim the outer edge of the 3-way gold telegraph lanes to bank rapid Graze stacks, then close in for a 2x Point-Blank kill.',
  },
  mine: {
    id: 'mine',
    name: 'PULSE MINE',
    role: 'Radial Capacitor',
    shape: 'star',
    radius: 20,
    hp: 30,
    speed: 68,
    score: 420,
    primaryColor: '#ff2ec4',
    accentColor: '#ff9ce6',
    innerColor: '#280722',
    detonateRange: 175,
    telegraphDuration: 0.82,
    burstCount: 8,
    bulletSpeed: 255,
    crystalCount: 3,
    attackName: 'PULSE MINE 8-WAY NOVA BURST',
    collisionName: 'PULSE MINE DETONATION',
    deathTip: 'When a magenta warning ring expands, back outside its radius or trigger Overdrive [E] to turn its 8 orbs into gold score crystals.',
  },
  splitter: {
    id: 'splitter',
    name: 'AEGIS SPLITTER',
    role: 'Directional Shield',
    shape: 'rhombus',
    radius: 22,
    hp: 54,
    speed: 102,
    score: 620,
    primaryColor: '#ff6b35',
    accentColor: '#00ff9d',
    innerColor: '#171c26',
    shieldArcRad: 1.45,
    fireInterval: 2.2,
    telegraphDuration: 0.55,
    bulletSpeed: 315,
    crystalCount: 5,
    attackName: 'AEGIS DEFLECTOR PLASMA',
    collisionName: 'AEGIS SPLITTER RAM',
    deathTip: 'Its emerald front arc reflects frontal shots — Phase-Dash behind its unshielded flank to score an instant Close Kill x2!',
  },
});

export const BOSS_ARCHETYPES = Object.freeze({
  prism_warden: {
    id: 'prism_warden',
    name: 'PRISM WARDEN // MK-I',
    subtitle: 'TRI-PYLON LASER ARCHITECT',
    waveNumber: 5,
    radius: 54,
    maxHp: 640,
    pylonCount: 3,
    pylonHp: 95,
    pylonOrbitRadius: 102,
    primaryColor: '#ff1e56',
    accentColor: '#ffb703',
    coreColor: '#ffe066',
    score: 6000,
    beamAttackName: 'PRISM WARDEN SWEEP BEAM',
    volleyAttackName: 'PRISM WARDEN SPIRAL BARRAGE',
    deathTip: 'Shatter its orbiting gold pylons first to break its laser lattice, and skim its spiral rings to charge Overdrive fast.',
  },
  volt_hydra: {
    id: 'volt_hydra',
    name: 'VOLT HYDRA // MK-II',
    subtitle: 'TWIN-NODE CAPACITOR BEHEMOTH',
    waveNumber: 10,
    radius: 58,
    maxHp: 920,
    pylonCount: 4,
    pylonHp: 115,
    pylonOrbitRadius: 112,
    primaryColor: '#ff5a00',
    accentColor: '#00ff9d',
    coreColor: '#ffffff',
    score: 9000,
    beamAttackName: 'VOLT HYDRA CROSS-GRID LASER',
    volleyAttackName: 'VOLT HYDRA ARC VOLLEY',
    deathTip: 'Watch the pulsing crimson cross-grid telegraph lines before they snap hot, and dash through its live tethers to stagger it.',
  },
  arc_sovereign: {
    id: 'arc_sovereign',
    name: 'ARC SOVEREIGN // MK-III',
    subtitle: 'ORBITAL TELEGRAPH DREADNOUGHT',
    waveNumber: 15,
    radius: 62,
    maxHp: 1240,
    pylonCount: 4,
    pylonHp: 145,
    pylonOrbitRadius: 120,
    primaryColor: '#ff2ec4',
    accentColor: '#00f3ff',
    coreColor: '#ffe066',
    score: 12500,
    beamAttackName: 'ARC SOVEREIGN PRISM LATTICE',
    volleyAttackName: 'ARC SOVEREIGN NOVA CURTAIN',
    deathTip: 'Stay near mid-arena during the rotating lattice sweep so you can Phase-Dash smoothly across one beam at a time.',
  },
  omega_capacitor: {
    id: 'omega_capacitor',
    name: 'OMEGA CAPACITOR // MK-IV',
    subtitle: 'APEX PHOSPHOR OVERLORD',
    waveNumber: 20,
    radius: 66,
    maxHp: 1620,
    pylonCount: 5,
    pylonHp: 165,
    pylonOrbitRadius: 126,
    primaryColor: '#ff1e56',
    accentColor: '#ffe066',
    coreColor: '#00f3ff',
    score: 18000,
    beamAttackName: 'OMEGA CAPACITOR APOCALYPSE RAIL',
    volleyAttackName: 'OMEGA CAPACITOR STORM RING',
    deathTip: 'Save Overdrive [E] for Phase 3 bullet storms to convert dense fire into huge score bursts and open clean lanes.',
  },
});

export const WAVE_CATALOG = Object.freeze([
  {
    wave: 1,
    title: 'CALIBRATION SWARM',
    subtitle: 'SKITTER DRONES · SKIM BULLETS TO BUILD GRAZE',
    threatLevel: 'NOMINAL',
    groups: [
      { delay: 0.4, type: 'skitter', count: 5, formation: 'arc_top' },
      { delay: 3.4, type: 'skitter', count: 5, formation: 'flank_sides' },
    ],
  },
  {
    wave: 2,
    title: 'LASER SIGHTLINES',
    subtitle: 'LANCE CHARGERS INBOUND · RESPECT RED TELEGRAPHS',
    threatLevel: 'ELEVATED',
    groups: [
      { delay: 0.4, type: 'skitter', count: 4, formation: 'arc_top' },
      { delay: 1.8, type: 'charger', count: 2, formation: 'corners_top' },
      { delay: 4.5, type: 'skitter', count: 4, formation: 'flank_sides' },
      { delay: 5.5, type: 'charger', count: 2, formation: 'corners_bottom' },
    ],
  },
  {
    wave: 3,
    title: 'HIGH-VOLTAGE WIRES',
    subtitle: 'DASH [SPACE] THROUGH AMBER TETHERS TO SNAP +800',
    threatLevel: 'ELEVATED',
    groups: [
      { delay: 0.4, type: 'weaver_pair', count: 1, formation: 'upper_span' },
      { delay: 1.8, type: 'skitter', count: 5, formation: 'flank_sides' },
      { delay: 4.8, type: 'weaver_pair', count: 1, formation: 'diagonal_span' },
      { delay: 5.8, type: 'charger', count: 2, formation: 'corners_top' },
    ],
  },
  {
    wave: 4,
    title: 'PRISM BATTERY',
    subtitle: 'TRI-VECTOR TURRETS & PULSE MINES DEPLOYED',
    threatLevel: 'HIGH',
    groups: [
      { delay: 0.4, type: 'turret', count: 2, formation: 'corners_top' },
      { delay: 1.4, type: 'mine', count: 2, formation: 'mid_wings' },
      { delay: 3.8, type: 'skitter', count: 6, formation: 'ring_edge' },
      { delay: 5.6, type: 'charger', count: 2, formation: 'corners_bottom' },
      { delay: 6.8, type: 'turret', count: 1, formation: 'center_top' },
    ],
  },
  {
    wave: 5,
    title: 'BOSS // PRISM WARDEN',
    subtitle: 'SHATTER ORBITING PYLONS · GRAZE SPIRAL RINGS',
    threatLevel: 'CRITICAL',
    bossId: 'prism_warden',
    groups: [
      { delay: 6.5, type: 'skitter', count: 3, formation: 'flank_sides' },
    ],
  },
  {
    wave: 6,
    title: 'CROSSFIRE CAPACITOR',
    subtitle: 'TETHERS + LANCE RAILS + PRISM VOLLEYS',
    threatLevel: 'CRITICAL',
    groups: [
      { delay: 0.3, type: 'weaver_pair', count: 1, formation: 'upper_span' },
      { delay: 0.9, type: 'charger', count: 2, formation: 'corners_bottom' },
      { delay: 1.8, type: 'turret', count: 2, formation: 'mid_wings' },
      { delay: 3.8, type: 'skitter', count: 6, formation: 'arc_top' },
      { delay: 5.5, type: 'mine', count: 2, formation: 'corners_top' },
      { delay: 6.4, type: 'charger', count: 2, formation: 'flank_sides' },
    ],
  },
  {
    wave: 7,
    title: 'AEGIS PHALANX',
    subtitle: 'FLANK SHIELDED SPLITTERS FOR POINT-BLANK x2',
    threatLevel: 'CRITICAL',
    groups: [
      { delay: 0.4, type: 'splitter', count: 2, formation: 'mid_wings' },
      { delay: 1.6, type: 'skitter', count: 6, formation: 'arc_top' },
      { delay: 3.8, type: 'weaver_pair', count: 1, formation: 'lower_span' },
      { delay: 5.0, type: 'splitter', count: 2, formation: 'corners_top' },
      { delay: 6.2, type: 'turret', count: 2, formation: 'corners_bottom' },
    ],
  },
  {
    wave: 8,
    title: 'MAGNETIC MINEFIELD',
    subtitle: 'PULSE MINES & TWIN TETHERS · USE OVERDRIVE [E]',
    threatLevel: 'CRITICAL',
    groups: [
      { delay: 0.3, type: 'mine', count: 4, formation: 'quad_corners' },
      { delay: 1.4, type: 'weaver_pair', count: 1, formation: 'upper_span' },
      { delay: 2.8, type: 'charger', count: 3, formation: 'arc_top' },
      { delay: 5.2, type: 'weaver_pair', count: 1, formation: 'lower_span' },
      { delay: 6.0, type: 'mine', count: 3, formation: 'flank_sides' },
      { delay: 7.2, type: 'turret', count: 2, formation: 'mid_wings' },
    ],
  },
  {
    wave: 9,
    title: 'RAILGUN GAUNTLET',
    subtitle: 'SYNCHRONIZED LANCE BARRAGE & SHIELD ESCORT',
    threatLevel: 'EXTREME',
    groups: [
      { delay: 0.3, type: 'charger', count: 4, formation: 'quad_corners' },
      { delay: 1.8, type: 'splitter', count: 2, formation: 'mid_wings' },
      { delay: 3.6, type: 'turret', count: 3, formation: 'arc_top' },
      { delay: 5.4, type: 'weaver_pair', count: 1, formation: 'diagonal_span' },
      { delay: 6.6, type: 'charger', count: 3, formation: 'flank_sides' },
      { delay: 7.8, type: 'skitter', count: 6, formation: 'ring_edge' },
    ],
  },
  {
    wave: 10,
    title: 'BOSS // VOLT HYDRA',
    subtitle: 'CROSS-GRID LASERS & LIVE CAPACITOR ARCS',
    threatLevel: 'EXTREME',
    bossId: 'volt_hydra',
    groups: [
      { delay: 7.5, type: 'weaver_pair', count: 1, formation: 'lower_span' },
    ],
  },
  {
    wave: 11,
    title: 'TESLA MESH',
    subtitle: 'DUAL TETHER GRID · CHAIN SNAP MULTIPLIERS',
    threatLevel: 'EXTREME',
    groups: [
      { delay: 0.3, type: 'weaver_pair', count: 1, formation: 'upper_span' },
      { delay: 0.8, type: 'weaver_pair', count: 1, formation: 'lower_span' },
      { delay: 2.2, type: 'skitter', count: 8, formation: 'ring_edge' },
      { delay: 4.5, type: 'turret', count: 3, formation: 'corners_top' },
      { delay: 6.2, type: 'charger', count: 3, formation: 'corners_bottom' },
    ],
  },
  {
    wave: 12,
    title: 'PRISM FORTRESS',
    subtitle: 'HEAVY TURRET MATRIX WITH AEGIS GUARDIANS',
    threatLevel: 'EXTREME',
    groups: [
      { delay: 0.3, type: 'turret', count: 4, formation: 'quad_corners' },
      { delay: 1.6, type: 'splitter', count: 3, formation: 'arc_top' },
      { delay: 4.2, type: 'mine', count: 4, formation: 'mid_wings' },
      { delay: 6.0, type: 'charger', count: 3, formation: 'flank_sides' },
      { delay: 7.6, type: 'skitter', count: 7, formation: 'ring_edge' },
    ],
  },
  {
    wave: 13,
    title: 'SURGE INTERCEPT',
    subtitle: 'HIGH-SPEED CHARGERS & NOVA CAPACITORS',
    threatLevel: 'EXTREME',
    groups: [
      { delay: 0.3, type: 'charger', count: 4, formation: 'flank_sides' },
      { delay: 1.4, type: 'mine', count: 4, formation: 'quad_corners' },
      { delay: 3.4, type: 'weaver_pair', count: 1, formation: 'diagonal_span' },
      { delay: 5.0, type: 'splitter', count: 3, formation: 'corners_top' },
      { delay: 6.8, type: 'turret', count: 3, formation: 'corners_bottom' },
    ],
  },
  {
    wave: 14,
    title: 'CORE OVERLOAD',
    subtitle: 'ALL SIX HOSTILE CLASSES ENGAGED',
    threatLevel: 'OMEGA',
    groups: [
      { delay: 0.3, type: 'weaver_pair', count: 1, formation: 'upper_span' },
      { delay: 0.9, type: 'turret', count: 3, formation: 'corners_bottom' },
      { delay: 2.0, type: 'splitter', count: 3, formation: 'mid_wings' },
      { delay: 3.8, type: 'charger', count: 4, formation: 'quad_corners' },
      { delay: 5.5, type: 'mine', count: 4, formation: 'arc_top' },
      { delay: 7.0, type: 'skitter', count: 8, formation: 'ring_edge' },
    ],
  },
  {
    wave: 15,
    title: 'BOSS // ARC SOVEREIGN',
    subtitle: 'ORBITAL LATTICE DREADNOUGHT DETECTED',
    threatLevel: 'OMEGA',
    bossId: 'arc_sovereign',
    groups: [
      { delay: 8.0, type: 'charger', count: 2, formation: 'corners_bottom' },
    ],
  },
  {
    wave: 16,
    title: 'PHOSPHOR TEMPEST',
    subtitle: 'TRIPLE TETHER WEAVE & SWARM ESCORT',
    threatLevel: 'OMEGA',
    groups: [
      { delay: 0.3, type: 'weaver_pair', count: 1, formation: 'upper_span' },
      { delay: 1.0, type: 'weaver_pair', count: 1, formation: 'lower_span' },
      { delay: 2.2, type: 'skitter', count: 10, formation: 'ring_edge' },
      { delay: 4.4, type: 'charger', count: 4, formation: 'quad_corners' },
      { delay: 6.4, type: 'turret', count: 4, formation: 'mid_wings' },
    ],
  },
  {
    wave: 17,
    title: 'SHIELDED CRUCIBLE',
    subtitle: 'AEGIS WALLS BACKED BY PRISM VOLLEYS',
    threatLevel: 'OMEGA',
    groups: [
      { delay: 0.3, type: 'splitter', count: 4, formation: 'quad_corners' },
      { delay: 1.5, type: 'turret', count: 4, formation: 'arc_top' },
      { delay: 3.8, type: 'mine', count: 5, formation: 'ring_edge' },
      { delay: 5.8, type: 'charger', count: 4, formation: 'flank_sides' },
      { delay: 7.4, type: 'weaver_pair', count: 1, formation: 'diagonal_span' },
    ],
  },
  {
    wave: 18,
    title: 'KILLBOX LATTICE',
    subtitle: 'ZERO-ERROR GRAZE CORRIDOR TEST',
    threatLevel: 'OMEGA',
    groups: [
      { delay: 0.2, type: 'charger', count: 5, formation: 'arc_top' },
      { delay: 1.6, type: 'weaver_pair', count: 1, formation: 'upper_span' },
      { delay: 2.2, type: 'weaver_pair', count: 1, formation: 'lower_span' },
      { delay: 4.0, type: 'turret', count: 4, formation: 'quad_corners' },
      { delay: 6.0, type: 'mine', count: 5, formation: 'mid_wings' },
      { delay: 7.5, type: 'splitter', count: 3, formation: 'corners_bottom' },
    ],
  },
  {
    wave: 19,
    title: 'FINAL CAPACITOR SIEGE',
    subtitle: 'LAST DEFENSE BEFORE OMEGA OVERLORD',
    threatLevel: 'OMEGA',
    groups: [
      { delay: 0.2, type: 'turret', count: 4, formation: 'quad_corners' },
      { delay: 1.0, type: 'splitter', count: 4, formation: 'flank_sides' },
      { delay: 2.4, type: 'weaver_pair', count: 1, formation: 'diagonal_span' },
      { delay: 3.8, type: 'charger', count: 5, formation: 'ring_edge' },
      { delay: 5.6, type: 'mine', count: 5, formation: 'arc_top' },
      { delay: 7.2, type: 'skitter', count: 10, formation: 'ring_edge' },
    ],
  },
  {
    wave: 20,
    title: 'BOSS // OMEGA CAPACITOR',
    subtitle: 'APEX PHOSPHOR OVERLORD · MAXIMUM OVERDRIVE',
    threatLevel: 'OMEGA',
    bossId: 'omega_capacitor',
    groups: [
      { delay: 8.5, type: 'mine', count: 2, formation: 'corners_bottom' },
    ],
  },
]);

export function getWaveBlueprint(waveNumber, difficultyId = 'arcade') {
  const diff = DIFFICULTY_PROFILES[difficultyId] || DIFFICULTY_PROFILES.arcade;
  const loopIndex = Math.floor((waveNumber - 1) / WAVE_CATALOG.length);
  const catalogIndex = (waveNumber - 1) % WAVE_CATALOG.length;
  const base = WAVE_CATALOG[catalogIndex];
  const loopHpMult = 1 + loopIndex * 0.38;
  const loopSpeedMult = 1 + loopIndex * 0.14;
  const loopCountBonus = loopIndex > 0 ? Math.min(4, loopIndex * 2) : 0;

  return {
    wave: waveNumber,
    loop: loopIndex + 1,
    title: loopIndex > 0 ? `LOOP ${loopIndex + 1} // ${base.title}` : base.title,
    subtitle: base.subtitle,
    threatLevel: loopIndex > 0 ? 'OMEGA+' : base.threatLevel,
    bossId: base.bossId || null,
    hpScale: diff.enemyHpScale * loopHpMult * (1 + Math.min(0.65, (waveNumber - 1) * 0.032)),
    speedScale: diff.enemySpeedScale * loopSpeedMult * (1 + Math.min(0.32, (waveNumber - 1) * 0.015)),
    bulletSpeedScale: diff.bulletSpeedScale * (1 + Math.min(0.35, (waveNumber - 1) * 0.018)),
    telegraphScale: Math.max(0.65, diff.telegraphScale * (1 - Math.min(0.22, (waveNumber - 1) * 0.01))),
    scoreScale: diff.scoreScale * (1 + loopIndex * 0.25),
    groups: base.groups.map((g) => ({
      ...g,
      count: g.type === 'weaver_pair' ? g.count : g.count + loopCountBonus,
    })),
  };
}

export function getFormationPositions(formation, count, width, height, inset) {
  const minX = inset + 42;
  const maxX = width - inset - 42;
  const minY = inset + 42;
  const maxY = height - inset - 42;
  const cx = width * 0.5;
  const cy = height * 0.5;
  const points = [];

  if (formation === 'upper_span') {
    return [
      { x: minX + (maxX - minX) * 0.22, y: minY + 72 },
      { x: minX + (maxX - minX) * 0.58, y: minY + 72 },
    ];
  }
  if (formation === 'lower_span') {
    return [
      { x: minX + (maxX - minX) * 0.28, y: maxY - 82 },
      { x: minX + (maxX - minX) * 0.72, y: maxY - 82 },
    ];
  }
  if (formation === 'diagonal_span') {
    return [
      { x: minX + 135, y: minY + 92 },
      { x: maxX - 155, y: maxY - 108 },
    ];
  }
  if (formation === 'quad_corners') {
    const corners = [
      { x: minX + 55, y: minY + 55 },
      { x: maxX - 55, y: minY + 55 },
      { x: minX + 55, y: maxY - 55 },
      { x: maxX - 55, y: maxY - 55 },
    ];
    for (let i = 0; i < count; i++) points.push(corners[i % corners.length]);
    return points;
  }
  if (formation === 'corners_top') {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      points.push({ x: minX + 80 + t * (maxX - minX - 160), y: minY + 46 });
    }
    return points;
  }
  if (formation === 'corners_bottom') {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      points.push({ x: minX + 80 + t * (maxX - minX - 160), y: maxY - 46 });
    }
    return points;
  }
  if (formation === 'mid_wings') {
    for (let i = 0; i < count; i++) {
      const left = i % 2 === 0;
      const tier = Math.floor(i / 2);
      const yOffset = (tier - 0.5) * 115;
      points.push({
        x: left ? minX + 56 : maxX - 56,
        y: Math.max(minY + 44, Math.min(maxY - 44, cy + yOffset)),
      });
    }
    return points;
  }
  if (formation === 'flank_sides') {
    for (let i = 0; i < count; i++) {
      const left = i % 2 === 0;
      const frac = (Math.floor(i / 2) + 1) / (Math.ceil(count / 2) + 1);
      points.push({
        x: left ? minX + 36 : maxX - 36,
        y: minY + frac * (maxY - minY),
      });
    }
    return points;
  }
  if (formation === 'center_top') {
    for (let i = 0; i < count; i++) {
      points.push({ x: cx + (i - (count - 1) * 0.5) * 110, y: minY + 56 });
    }
    return points;
  }
  if (formation === 'ring_edge') {
    for (let i = 0; i < count; i++) {
      const ang = (i / Math.max(1, count)) * Math.PI * 2 - Math.PI * 0.5;
      points.push({
        x: cx + Math.cos(ang) * (width * 0.41),
        y: cy + Math.sin(ang) * (height * 0.39),
      });
    }
    return points;
  }

  // Default: arc_top
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const x = minX + 70 + t * (maxX - minX - 140);
    const arch = Math.sin(t * Math.PI) * 58;
    points.push({ x, y: minY + 95 - arch });
  }
  return points;
}
