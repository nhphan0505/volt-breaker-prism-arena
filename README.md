# volt-breaker-prism-arena

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/nhphan0505/volt-breaker-prism-arena/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/nhphan0505/volt-breaker-prism-arena/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**VOLT BREAKER // PRISM ARENA** is an original single-screen Art-Deco Prism Forge arcade game built as 16 focused ES Modules with zero external dependencies or network requests. Pilot a Porcelain-Ivory & Electric-Turquoise Starfighter inside a burnished-brass octagonal reactor: skim enemy fire inside your golden **Graze Ring** to stack `×1 → ×8` multipliers and charge **Overdrive EMP Pulse**, **Phase-Dash** (`Space` / `RMB`) through live **400kV Tether Wires** to snap and stun twin pylons for `+800`, score **Close Kill `×2`** bonuses at point-blank range, draft between-wave **Volt Mods** (`1` / `2` / `3`) across 20+ escalating waves with **Loop Mutators** and 4 multi-phase Boss Titans, earn **Arcade Medals**, and review exact **Split-Stage Kill-Cam Death Reports** with `[C]` Continues and 1-frame `[R]` instant restarts.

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
- `1` / `2` / `3`: Draft a between-wave **Volt Mod** augment
- `C`: Use a **Continue** credit on Game Over · `R`: **1-Frame Instant Restart** anytime
- `P` / `Esc`: Pause · `M`: Toggle offline Web Audio chiptune synth

## Architecture (16 ES Modules + HTML/CSS)

- `game/main-arcade.js` — Fixed-timestep 60fps arcade cabinet loop, input pipeline, Continue `[C]`, 1-frame `[R]` restart, deterministic `?shot=` showcase staging
- `game/ai/attract-demo-ai.js` — Autonomous live Attract-Mode pilot AI that grazes bullets, severs tethers, and fights bosses behind the Title screen
- `game/audio/arcade-chiptune-synth.js` — 100% offline procedural Web Audio API sound effects, rising Graze chimes, and wave-escalating bass + arpeggio sequencer
- `game/boss/boss-encounters.js` — Multi-phase Art-Deco Boss Titans every 5 waves (`Prism Warden`, `Volt Hydra`, `Arc Sovereign`, `Omega Capacitor`) with destructible shield pylons and safe-lane sweeping laser lattices
- `game/combat/forensic-death-tracker.js` — 250ms Hit-Stop freeze & Forensic Kill-Cam fatal cause + counterplay attribution
- `game/combat/graze-and-overdrive.js` — `GrazeScoringEngine` (`×1 → ×8` graze streaks, point-blank `×2` close kills, tether snaps) & `OverdriveEmpSystem` (bullet-to-prism EMP conversion)
- `game/combat/highscore-cabinet-store.js` — LocalStorage arcade leaderboard persistence (`volt_breaker_prism_highscores_v2`) and run rank grading
- `game/combat/volt-mod-draft.js` — Between-wave `VoltModDraftSystem` (`SOLAR HALO`, `TWIN ARC RAIL`, etc.) & end-of-run `ARCADE_MEDALS` evaluation
- `game/config/arcade-rules-and-waves.js` — 20 escalating wave blueprints, `LOOP_MUTATORS`, `DIFFICULTY_PROFILES`, `SCORING_RULES`, and Wave-1 onboarding hints
- `game/core/arena-physics-and-rng.js` — Deterministic Mulberry32 `SeededRng`, arena bounds, swept dash-segment intersections, graze annulus checks, and nearest-threat locator
- `game/entities/enemy-squadrons.js` — 6 original enemy classes (`Skitter Drone`, `Lance Charger`, `Tether Weaver`, `Prism Turret`, `Pulse Mine`, `Aegis Splitter`) with readable aim telegraphs
- `game/entities/player-core.js` — Starfighter physics, multi-tier Twin Arc Rail bolts, Phase-Dash i-frames, Graze Aura, and Overdrive capacitor
- `game/rendering/arena-stage-renderer.js` — Illuminated Art-Deco Prism Forge arena stage, laser telegraphs, Boss beams, and unobstructed Kill-Cam overlay
- `game/rendering/prism-sprite-renderer.js` — Solid-shaded 2.5D sprites with drop shadows, dark-rimmed incandescent enemy bullets, and sculpted Boss Automaton
- `game/rendering/particles-and-screen-fx.js` — Pooled spark bursts, shockwave rings, micro-shake, and chamfered high-contrast floating score callouts
- `game/ui/cabinet-hud-and-gameover.js` — High-contrast arcade top/bottom HUD, Title cabinet, Volt-Mod Draft modal, and Split-Stage Kill-Cam Game Over debrief

---

<sub>Entered on [make.fun](https://make.fun/?ref=33843bkt&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
