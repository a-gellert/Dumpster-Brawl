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
node tools/gen_sprites.js --preview captures/sprites   # weapons, props
node tools/gen_fighters.js --preview captures/fighters # bodies, outfits, arms, heads, expressions
node tools/gen_scene.js --preview captures/scene      # arena backdrop + UI skins (scene.atlas)
node tools/gen_sfx.js --report                          # 24 synthesized sounds + main/audio.go
powershell -File tools/smoke.ps1 -Size 1600x900 -Cfg "duel.arena=beach" -Steps "wait:5;click:800,300;wait:3;shot:beach"
node tools/font_chars.js                                # rebuild .font extras
node tools/check_glyphs.js --font assets/fonts/game_font.font --locales game/data/locales --strict
```

## Current state (phase 1)

- Menu, campaign (6 segments × 5 fights), shop and saved progress.
- Big PLAY button starts the next campaign fight in one click; fighter selection and shop are optional.
- First fight shows a one-line onboarding hint; pause panel has resume, sound, language, restart, menu.
- Campaign map: a track with 30 fight dots, the segment opponent's face as each boss node,
  gold fill up to the current fight (pulsing); shown on the campaign and result screens,
  the fight just won pops. PvP select has fighter face avatars.
- HP bars: rounded frame (gold for the player), green-yellow-red fill, gloss, quarter ticks,
  a damage ghost that holds and drains, white flash and jolt on hit, low-HP pulse;
  stamina bar in the same style.
- Mouse/touch buttons in menus; on-screen JUMP / ATTACK and pause/mute in a fight.
- Six arena palettes; eight fighters with shaded profile faces and two-segment arms.
- Ten in-game languages: EN, RU, PT, TR, ES, DE, FR, IT, PL, ID.
- Jump in the lean direction, spinning attack, damage, knockback, topple, KO.
- Spin drains stamina; at zero the fighter is exhausted and cannot deal damage for a second.
- Campaign AI approaches, jumps and spins; local PvP first to 5.
- Poki SDK wrapper and mock, smoke with `-Poki`.
- Six locations with pond/road ring-out edges.
- Twelve weapons with sprites, drops, durability and pickup.
- Destructible bench, big prop and tree crown; debris and restore each round.
- Living background: drifting clouds, dust motes, swaying tree, breathing fog.
- Layered backdrops per arena (`game/view/scene.lua`): night city with lit windows, moon and
  stars, street lamps with light cones, sunset sea, tiled kitchen and office walls with a
  window; textured ground, grass, plank floors; soft contact shadows under fighters.
- Rounded bevelled buttons with drop shadows, a panel behind menu buttons, outlined text.
- Fighters have their own silhouettes (pear babushka, slim nerd, pot-bellied dacha man and
  uncle, broad security, top-heavy trainer, courier with a delivery box), shoes, sleeved arms
  with fists, and faces that react: blink, angry swing, hurt, dizzy stun, KO, tired.
- Outfit layers (tie, shawl and apron, pocket pens, tank top, reflective band, badge,
  tracksuit stripes, gold chain) lean, squash and mirror with the body; idle breathing.
- Hit FX (`game/view/fx.lua`): comic burst, shock ring, directional sparks, damage numbers,
  defender squash, trauma screen shake (world only, HUD steady, off with reduced motion),
  KO slow-mo with flash; spin trails, stun stars, sweat when exhausted, dust on jump, landing
  and skids, splash on a pond ring-out.
- Coins, 5 HP upgrades, 3 skins, save/load progress.

## Sprite generation

All art is procedural and deterministic: `tools/gen_sprites.js` writes weapons, the shaded
fighter body, cloud, tree crown, wood and metal textures, then rebuilds
`assets/atlas/weapons.atlas`, `body.atlas` and `props.atlas`. Generated PNGs are not edited by
hand; change the generator and rerun.

`tools/gen_fighters.js` builds the fighters and rewrites `body.atlas` and `heads.atlas`:
- a body silhouette per fighter (grey, tinted with the fighter or skin colour; outline baked in),
  an outfit layer with shoes (and the courier's box), sleeve `limb` and `fist` sprites;
- a profile head per fighter without eye and mouth, plus shared expression overlays
  (`expr_normal`, `blink`, `angry`, `hurt`, `dizzy`, `ko`, `tired`) placed on the head in game;
- 96 px `face_<id>` avatars for menus and the campaign map.
`fighters_db[id].sleeve` (long / short / none) decides which arm segments take the body colour.
`tools/gen_scene.js` writes the tintable scene and UI textures into `scene.atlas`; the city
layout comes from `game/core/scenery.lua` (seeded per arena) and colours from
`arenas_db[id].scene`.

## Sound

All sounds are synthesized by `tools/gen_sfx.js` (16 kHz mono WAV, deterministic) into
`assets/sfx/`, together with the `.sound` components and `main/audio.go`. Groups: `sfx`
(gameplay), `ui` (clicks, coins), `jingle` (bell, win, lose); mix levels live in the generator.

- Hits by weapon material (`weapons_db[id].sfx`: wood, metal, soft, glass), three bare-hand
  punch takes, a low layer for heavy hits, KO boom with a bell ring; pitch climbs in a combo.
- A whoosh per turn of the spinning arm (longer weapons lower), jump, landing by impact,
  a tired puff, stun twinkle, weapon pickup and weapon break.
- Props knock and break; splash on a pond ring-out, thud on the road side.
- Boxing bell when a fight or round starts, button clicks, coins, win and lose jingles.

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

- P1: `W` jump, hold `S` to spin the arm.
- P2: `↑` jump, hold `↓` to spin the arm.
- `R` rematch, `Esc` pause, `M` mute. On touch, pause and mute are the top-left buttons.
- Local PvP needs a keyboard; on phones the PvP button is hidden with a note.

## Layout

```
main/          collection, main script, GUI scene and script, audio
game/core/     lean, rng, combat (next), ai (next)
game/data/     tuning, locales, content databases
game/platform/ poki, save, i18n, audio, settings
assets/        fonts, atlas, generated sprites, sfx
tools/         build, serve, test, smoke, package, web patch
tests/         LuaJIT unit tests
docs/          GDD and combat spec
```
