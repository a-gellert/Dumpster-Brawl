# Store assets

## Poki

- `poki/thumb.png` — 1080×1080 static thumbnail, full-bleed, no title text.
- `poki/thumb.mp4` — 1080×1080 animated thumbnail, 50 fps, 4.48 s, muted, H.264.
- Source frames: `captures/smoke/cast_*.jpg` (not committed); the crop is 900×900 from x=150.
- Rebuild:

```powershell
ffmpeg -y -i captures/smoke/cast_0030.jpg -vf "crop=900:900:50:0,scale=1080:1080" -frames:v 1 store/poki/thumb.png
ffmpeg -y -framerate 23 -i captures/smoke/cast_%04d.jpg -vf "crop=900:900:50:0,scale=1080:1080,fps=50" -t 4.5 -c:v libx264 -pix_fmt yuv420p -an -movflags +faststart store/poki/thumb.mp4
```

## Screenshots

`store/screenshots/*.png`, 1600×900:

1. `menu` — one-click play.
2. `fight` — action with weapon and HUD.
3. `select` — local PvP fighter picker.
4. `shop` — HP and skins.
5. `campaign` — progress / next fight.

## Remaining

- Poki account + Inspector.
- Final art approval for the thumbnail (static/animated).
- Animated thumbnail may be re-shot after final balance.
- Playgama covers: 800×800, 1080×1920, 1920×1080 (not generated yet).
