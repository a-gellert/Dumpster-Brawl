# Dumpster Brawl

Two-button neighborhood fighting game for Poki and Playgama. Wobbly fighters, absurd weapons, short fights.

- Engine: Defold 1.14, 2D, 1600x900 landscape
- Platforms: HTML5 (Poki-first), Playgama Bridge, mobile web
- Docs: `docs/GDD.md`, `docs/COMBAT.md`
- Plan: `C:\Users\gellert.alexandr\.opencode\plan\dumpster-brawl-execution-plan.md`

## Commands

```powershell
powershell -File tools/build.ps1              # debug web build
powershell -File tools/build.ps1 -Variant release
powershell -File tools/serve.ps1              # http://127.0.0.1:8080/
powershell -File tools/test.ps1               # LuaJIT unit tests
powershell -File tools/smoke.ps1 -Steps "wait:5;shot:boot" -Size 1600x900
powershell -File tools/smoke.ps1 -Poki -Steps "wait:5;shot:boot"
powershell -File tools/package.ps1            # dist/dumpster-brawl-web.zip
```

## Current state (phase 1)

- Menu, campaign (6 segments × 5 fights), shop and saved progress.
- Mouse/touch buttons in menus; on-screen JUMP / ATTACK in a fight.
- Six arena palettes and eight fighter profiles.
- Driven lean spring with debug hotkeys:
  - `Q`/`E` stiffness, `Z`/`X` damping, `C`/`V` jump power, `B`/`N` recoil.
- Jump in the lean direction, charged attack, damage, knockback, topple, KO.
- Bot opponent, local PvP first to 5.
- Poki SDK wrapper and mock, smoke with `-Poki`.
- Six locations with pond/road ring-out edges.
- Twelve weapons with drops, durability and pickup.
- Hold attack to charge a heavy strike.
- Coins, 5 HP upgrades, 3 skins, save/load progress.

## Menus

- `1` campaign, `2` local PvP, `3` shop.
- PvP opens fighter select: click a fighter, switch `P1`/`P2`, then `FIGHT`.
- Campaign has its own fighter select for the player.
- `Enter` fight / next / retry.
- `U` buy HP upgrade in shop, `1`/`2`/`3` skins.
- `Backspace` back / abort fight.

## Ads

- Rewarded `double coins` on the victory screen.
- Interstitial on `Next` after a win; Poki controls frequency.
- No ads during a fight or in the first fight.

## Controls

- P1: `W` jump, `S` attack (hold to charge).
- P2: `↑` jump, `↓` attack (hold to charge).
- `R` rematch, `Esc` pause, `M` mute.

## Layout

```
main/          collection, main script, GUI scene and script, audio
game/core/     lean, rng, combat (next), ai (next)
game/data/     tuning, locales, content databases
game/platform/ poki, save, i18n, audio, settings
assets/        fonts, atlas, sprites, sfx
tools/         build, serve, test, smoke, package, web patch
tests/         LuaJIT unit tests
docs/          GDD and combat spec
```
