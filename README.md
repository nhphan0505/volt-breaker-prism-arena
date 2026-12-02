# volt-breaker-prism-arena

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/nhphan0505/volt-breaker-prism-arena/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/nhphan0505/volt-breaker-prism-arena/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**VOLT BREAKER // PRISM ARENA** is an original single-screen Retro-Futuristic Vector Phosphor arcade game built as 12 modular ES Modules with zero external dependencies or network requests. Pilot a high-voltage Magnetic Breaker Core inside an obsidian capacitor chamber: skim enemy fire inside your golden **Graze Ring** to stack `x1 → x8` multipliers and charge **Overdrive Pulse**, **Phase-Dash** (`Space` / `RMB`) through live **400kV Tether Wires** to snap and stun twin pylons for `+800`, score **Close Kill `x2`** bonuses at point-blank range, face 6 original enemy classes plus 4 multi-phase Bosses across 20+ escalating waves, and review exact **Hit-Stop Forensic Death Reports** with 1-frame `[R]` instant restarts.

## Run it

```sh
node serve.ts
# Then open http://localhost:8080 in Chrome (1280x800 native arcade cabinet)
# Build dossier locally:
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Controls

- `WASD` / `Arrow Keys`: Zero-inertia directional movement
- `Mouse`: Precision aim reticle (auto-aims nearest threat when playing keyboard-only)
- `Space` / `Shift` / `Right Click`: Invulnerable **Phase-Dash** (severs live 400kV plasma tethers)
- `E` / `Q`: Detonate **Overdrive EMP Pulse** at 100% charge (converts enemy bullets into gold score crystals)
- `R`: **1-Frame Instant Restart** anytime
- `P` / `Esc`: Pause · `M`: Toggle offline Web Audio chiptune synth

## Architecture (12 ES Modules)

- `game/main-arcade.js` — Fixed-timestep 60fps arcade engine, same-frame input pipeline, instant restart, deterministic `?shot=` showcase runner
- `game/config/waves-and-scoring.js` — 20 escalating wave blueprints (+ infinite Loop 2+), 6 enemy classes, 4 multi-phase bosses, risk scoring tables
- `game/core/arena-physics-and-rng.js` — Deterministic Mulberry32 PRNG, swept segment/circle intersections, graze annulus checks, nearest-threat locator
- `game/core/attract-demo-ai.js` — Autonomous live Attract-Mode pilot AI that grazes fire and severs live plasma tethers on the Title screen
- `game/entities/player-core.js` — Magnetic Breaker Core movement, multi-tier Arc Bolts, Phase-Dash i-frames, Graze Aura, and Overdrive EMP
- `game/entities/enemy-squadrons.js` — 6 original enemy archetypes (`Skitter Drone`, `Lance Charger`, `Tether Weaver`, `Prism Turret`, `Pulse Mine`, `Aegis Splitter`) with strict telegraphs
- `game/entities/boss-encounters.js` — Multi-phase Bosses every 5 waves (`Prism Warden`, `Volt Hydra`, `Arc Sovereign`, `Omega Capacitor`) with destructible pylons & sweeping laser lattices
- `game/combat/risk-combo-and-death.js` — Risk multiplier (`x1 → x8`), Point-Blank `2x` kills, Tether Snaps, local High Score table, 250ms Hit-Freeze & Forensic Death Callout
- `game/rendering/high-contrast-renderer.js` — High-contrast Vector Phosphor Canvas 2D renderer with dual-stroke neon silhouettes, laser telegraphs, and impact spotlights
- `game/rendering/particles-and-screen-fx.js` — Pooled spark particles, shockwave rings, trauma micro-shake, and high-contrast floating score badges
- `game/audio/arcade-chiptune-synth.js` — 100% offline procedural Web Audio API sound effects & dynamic wave-escalating bass sequencer
- `game/ui/cabinet-hud-and-gameover.js` — Tabular-nums top HUD (`SCORE`, `GRAZE xN`, `HIGH SCORE`, `WAVE`, `OVERDRIVE`), corner `LIVES` & `CREDITS`, Title & Game Over debrief screens

---

<sub>Entered on [make.fun](https://make.fun/?ref=33843bkt&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
