# Agent rules — Dumpster Brawl

## Project

- Defold 1.14, 2D, HTML5, 1600x900 landscape.
- `shared_state = 1`.
- Main entry: `main/main.script`, rendering and fight loop: `main/game.gui_script`.
- Pure logic lives in `game/core/*.lua` without Defold API.
- Numbers live in `game/data/tuning.lua`, never hardcoded in the fight loop.

## Commands

```powershell
powershell -File tools/build.ps1
powershell -File tools/test.ps1
powershell -File tools/smoke.ps1 -Steps "wait:5;shot:boot" -Size 1600x900
node tools/font_chars.js
node tools/check_glyphs.js --font assets/fonts/game_font.font --locales game/data/locales --strict
```

Локали: 10 языков, ключи должны совпадать с `en.lua` (`tests/test_locales.lua`).
После правок строк — `node tools/font_chars.js` и проверка глифов.

## Rules

- One mechanic per step; build + smoke + commit after each closed step.
- No `math.random` in gameplay logic: use `game/core/rng.lua` with an explicit seed.
- Never use `os.time()` inside the fight simulation; seed is passed in.
- Every visible string goes through `game.platform.i18n`; no literals in the GUI.
- Do not add new content (fighters/weapons/arenas) before the core feel gate passes.
- Do not add Box2D for movement; the lean is a custom spring in `game/core/lean.lua`.
- Poki: `gameplay_start` on first input, `gameplay_stop` on pause/result, no ads during a fight.
- Keep the release bundle under 5 MB initial; check `tools/build.ps1` after every asset batch.
- Debug overlay and tuning hotkeys stay in debug builds; remove before submission.

## Git

- Commit after every closed mechanic or gate.
- Do not push without an explicit request.
- Do not rewrite history.
