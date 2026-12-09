#!/usr/bin/env node
// Procedural fighters for Dumpster Brawl: per-fighter body silhouettes (grey, tinted in game),
// outfit layers with shoes, sleeve limb and fist sprites, profile heads without eyes/mouth,
// shared expression overlays (eyes + mouth) and small face avatars for menus.
//
//   node tools/gen_fighters.js [--preview captures/fighters]
//
// Writes assets/gen/fighters/*.png, assets/atlas/body.atlas and assets/atlas/heads.atlas.
// Deterministic, no dependencies. Shapes are authored in the old 224x304 body frame and the
// 192x192 head frame; bodies are rendered at 3/4 of that to keep the bundle small.
"use strict";

const fs = require("fs");
const path = require("path");
const { Canvas, SDF, hex, write, decode } = require("./png");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "assets", "gen", "fighters");
const ATLAS = path.join(ROOT, "assets", "atlas");
const args = process.argv.slice(2);
const flag = (name) => {
	const i = args.indexOf(name);
	return i >= 0 ? args[i + 1] : null;
};
const PREVIEW = flag("--preview");
fs.mkdirSync(OUT, { recursive: true });

const INK = hex("#241a24");
const WHITE = [255, 252, 244];
const IRIS = hex("#4a3526");
const MOUTH_IN = [110, 35, 45];
const TONGUE = [235, 112, 128];

// ---------------------------------------------------------------- helpers
const ell = (cx, cy, rx, ry) => (x, y) => (Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * Math.min(rx, ry);
const grow = (sd, n) => (x, y) => sd(x, y) - n;
const moved = (sd, dx, dy, shrink = 0) => (x, y) => sd(x - dx, y - dy) + shrink;
const clip = (sd, keep) => (x, y) => Math.max(sd(x, y), keep(x, y));
const smooth = (t) => t * t * (3 - 2 * t);

// Egg whose half-width goes from rxTop to rxBot between `top` and `bot`.
const egg = (cx, top, bot, rxTop, rxBot) => {
	const cy = (top + bot) / 2, ry = (bot - top) / 2;
	return (x, y) => {
		const t = Math.max(0, Math.min(1, (y - top) / (bot - top)));
		const rx = rxTop + (rxBot - rxTop) * smooth(t);
		return (Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * Math.min(rx, ry);
	};
};

// Canvas proxy: author in a bigger frame (s > 1 shrinks), optionally offset.
function view(c, s = 1, ox = 0, oy = 0) {
	return {
		draw: (sd, col, a) => c.draw((x, y) => sd(x * s + ox, y * s + oy) / s, col, a),
		erase: (sd) => c.erase((x, y) => sd(x * s + ox, y * s + oy) / s),
	};
}
function part(c, sd, color, outline = 2.6) {
	c.draw(grow(sd, outline), INK);
	c.draw(sd, color);
}

const NAMES = { body: [], heads: [] };
function save(group, name, c) {
	c.save(path.join(OUT, name + ".png"));
	NAMES[group].push(name);
}

// ---------------------------------------------------------------- body silhouettes
// Authoring frame 224x304, facing right (+x is the front), bottom at y~298.
const SHAPES = {
	office: egg(112, 8, 298, 88, 104),
	babushka: egg(112, 26, 298, 64, 108),
	nerd: egg(112, 4, 298, 72, 84),
	dacha: SDF.union(egg(108, 12, 298, 84, 98), ell(148, 196, 70, 74)),
	courier: egg(112, 8, 298, 86, 100),
	security: SDF.union(egg(112, 10, 298, 96, 98), SDF.rect(112, 76, 102, 46, 44)),
	trainer: egg(112, 6, 298, 106, 80),
	uncle: SDF.union(egg(106, 14, 298, 90, 100), ell(146, 200, 72, 82)),
};
const BW = 168, BH = 228, BS = 224 / 168; // render at 3/4 of the authoring frame

function bodySprite(sd) {
	const c = new Canvas(BW, BH);
	const v = view(c, BS);
	v.draw(grow(sd, 3.2), INK);
	v.draw(sd, [236, 236, 236]);
	v.draw(SDF.sub(sd, moved(sd, -14, -18, 12)), [172, 172, 172], 0.55); // shade bottom-right
	v.draw(SDF.sub(sd, moved(sd, 16, 20, 14)), [255, 255, 255], 0.35);   // light top-left
	v.draw(ell(82, 104, 26, 40), [255, 255, 255], 0.14);
	return c;
}

// ---------------------------------------------------------------- outfits
const THIN = 2;
const op = (c, sd, color) => part(c, sd, color, THIN);

function shoes(c, col, sole = [70, 60, 60], lace = null) {
	const back = SDF.union(ell(80, 291, 25, 10), ell(72, 284, 15, 10));
	const front = SDF.union(ell(150, 291, 31, 10), ell(140, 284, 17, 10));
	for (const s of [back, front]) {
		c.draw(grow(s, 2.4), INK);
		c.draw(s, col);
		c.draw(clip(s, (x, y) => 295 - y), sole);
	}
	c.draw(ell(156, 284, 12, 4), [255, 255, 255], 0.3);
	if (lace) c.draw(SDF.line(134, 281, 146, 279, 2.5), lace);
}

// Draws clipped to the silhouette; extras (shoes, backpack) sit outside it.
const OUTFITS = {
	office: {
		draw(c) {
			op(c, SDF.poly([[74, 10], [150, 10], [112, 126]]), hex("#f1f3f8"));
			c.draw(SDF.line(74, 12, 108, 120, 4), [120, 70, 30], 0.35);
			c.draw(SDF.line(150, 12, 116, 120, 4), [120, 70, 30], 0.35);
			op(c, SDF.union(SDF.rect(114, 30, 9, 7, 3), SDF.poly([[106, 36], [122, 36], [128, 112], [115, 130], [101, 112]])), hex("#c8333b"));
			c.draw(SDF.line(110, 60, 122, 72, 3), [255, 210, 200], 0.35);
			c.draw(SDF.line(108, 88, 124, 100, 3), [255, 210, 200], 0.35);
			op(c, SDF.rect(160, 96, 13, 5, 2), hex("#f1f3f8"));
			for (const y of [168, 208]) op(c, SDF.circle(118, y, 5), hex("#3b2a1c"));
			c.draw(SDF.rect(112, 246, 112, 6, 0), [0, 0, 0], 0.18);
		},
		extra(c) { shoes(c, hex("#2a2220"), [20, 16, 16]); },
	},
	babushka: {
		draw(c) {
			// knitted shawl over the shoulders
			op(c, SDF.poly([[28, 40], [196, 40], [112, 150]]), hex("#c9923a"));
			for (let i = 0; i < 5; i++) c.draw(SDF.line(52 + i * 30, 52, 82 + i * 12, 118 - i * 6, 2), [255, 230, 170], 0.35);
			for (let i = 0; i < 6; i++) c.draw(SDF.line(70 + i * 16, 150 - Math.abs(i - 2.5) * 14, 70 + i * 16, 162 - Math.abs(i - 2.5) * 14, 3), hex("#a8752a"));
			op(c, SDF.rect(118, 226, 68, 70, 26), hex("#efe3c8"));
			c.draw(SDF.rect(112, 160, 112, 6, 3), hex("#efe3c8"));
			for (const [x, y, col] of [[88, 190, "#e0607a"], [128, 204, "#f2b84b"], [160, 190, "#e0607a"], [100, 238, "#f2b84b"],
				[142, 246, "#e0607a"], [76, 268, "#e0607a"], [120, 278, "#f2b84b"], [166, 264, "#f2b84b"]]) {
				c.draw(SDF.circle(x, y, 7), hex(col));
				c.draw(SDF.circle(x, y, 2.6), [255, 250, 230]);
			}
		},
		extra(c) { shoes(c, hex("#7a4a3a"), [60, 34, 28]); },
	},
	nerd: {
		draw(c) {
			op(c, SDF.poly([[84, 6], [112, 30], [100, 46]]), hex("#f4f6fb"));
			op(c, SDF.poly([[140, 6], [112, 30], [124, 46]]), hex("#f4f6fb"));
			op(c, SDF.poly([[104, 32], [120, 32], [112, 42]]), hex("#d64545"));
			for (const y of [72, 112, 152]) op(c, SDF.circle(114, y, 4.5), hex("#e8e2cf"));
			op(c, SDF.line(150, 74, 150, 100, 4), hex("#3a6bd6"));
			op(c, SDF.line(160, 70, 160, 100, 4), hex("#d64545"));
			op(c, SDF.rect(156, 112, 18, 16, 3), hex("#2e7a4c"));
			op(c, SDF.rect(112, 184, 112, 9, 0), hex("#5a3b24"));
			op(c, SDF.rect(122, 184, 11, 9, 2), hex("#d8c068"));
			op(c, SDF.rect(112, 250, 112, 52, 0), hex("#5b6a8a"));
		},
		extra(c) { shoes(c, hex("#f2f2f2"), [190, 60, 60], [180, 60, 60]); },
	},
	dacha: {
		draw(c) {
			const tank = SDF.union(SDF.rect(122, 160, 84, 80, 34), SDF.line(70, 18, 80, 90, 13), SDF.line(150, 16, 146, 90, 13));
			op(c, tank, hex("#f2efe6"));
			c.draw(SDF.circle(178, 200, 4), [160, 120, 90]);
			op(c, SDF.rect(112, 272, 112, 34, 0), hex("#3f5fa8"));
			for (const x of [72, 114, 158]) c.draw(SDF.line(x, 244, x + 6, 300, 2), [255, 255, 255], 0.35);
		},
		extra(c) {
			// flip-flops: thin soles with a strap over bare feet
			for (const [x, w] of [[80, 25], [150, 30]]) {
				const foot = ell(x, 286, w - 6, 9);
				c.draw(grow(foot, 2), INK);
				c.draw(foot, hex("#f0c49a"));
				const sole = SDF.rect(x, 296, w, 3.5, 3);
				c.draw(grow(sole, 1.8), INK);
				c.draw(sole, hex("#3fa86a"));
				c.draw(SDF.line(x - 8, 292, x + 2, 280, 3), hex("#3fa86a"));
			}
		},
	},
	courier: {
		draw(c) {
			c.draw(SDF.rect(112, 186, 112, 8, 0), hex("#f2d34a"));
			c.draw(SDF.rect(112, 186, 112, 2.5, 0), [255, 255, 255], 0.6);
			op(c, SDF.line(126, 14, 160, 150, 12), hex("#3a2a1e"));
			op(c, SDF.rect(158, 122, 8, 6, 2), hex("#c9ced8"));
			op(c, SDF.rect(112, 262, 112, 40, 0), hex("#2b3446"));
		},
		extra(c) {
			// delivery box on the back
			const box = SDF.rect(26, 128, 26, 58, 7);
			c.draw(grow(box, 2.6), INK);
			c.draw(box, hex("#f2a23a"));
			c.draw(SDF.rect(26, 96, 26, 8, 3), hex("#d9852a"));
			c.draw(SDF.rect(26, 136, 14, 14, 4), hex("#fff3d6"));
			c.draw(SDF.rect(26, 136, 6, 6, 2), hex("#f2a23a"));
			shoes(c, hex("#e04848"), [240, 240, 240], [255, 255, 255]);
		},
	},
	security: {
		draw(c) {
			op(c, SDF.poly([[88, 8], [136, 8], [112, 58]]), hex("#e6ecf4"));
			op(c, SDF.poly([[106, 18], [118, 18], [122, 84], [112, 96], [102, 84]]), hex("#1b1d24"));
			for (const x of [36, 188]) op(c, SDF.rect(x, 52, 24, 8, 4), hex("#15161b"));
			op(c, SDF.poly([[150, 82], [170, 88], [168, 108], [160, 118], [152, 108], [150, 88]]), hex("#e3b946"));
			c.draw(SDF.circle(160, 100, 4), [255, 245, 200]);
			op(c, SDF.rect(112, 214, 112, 9, 0), hex("#15161b"));
			op(c, SDF.rect(118, 214, 12, 9, 2), hex("#b8bec8"));
			op(c, SDF.rect(56, 198, 10, 18, 3), hex("#22252d"));
			c.draw(SDF.line(56, 180, 56, 166, 2), INK);
		},
		extra(c) { shoes(c, hex("#15161b"), [10, 10, 12]); },
	},
	trainer: {
		draw(c, sd) {
			// two stripes that follow the silhouette edge
			for (const off of [-9, -19]) {
				const band = (x, y) => Math.max(Math.abs(sd(x, y) - off) - 3, 58 - Math.abs(x - 112), 40 - y, y - 268);
				c.draw(band, [250, 250, 250]);
			}
			c.draw(SDF.line(116, 12, 116, 296, 3.5), [230, 230, 236]);
			op(c, SDF.rect(116, 30, 5, 10, 2), hex("#d8dbe2"));
			c.draw(SDF.line(92, 14, 128, 96, 2.5), [40, 40, 40]);
			c.draw(SDF.line(140, 14, 128, 96, 2.5), [40, 40, 40]);
			op(c, SDF.rect(132, 104, 14, 7, 4), hex("#c9ced8"));
			c.draw(SDF.circle(124, 104, 3), [60, 60, 60]);
		},
		extra(c) { shoes(c, hex("#f4f4f4"), [200, 50, 40], [200, 50, 40]); },
	},
	uncle: {
		draw(c) {
			// open collar: a V of chest with a few hairs, then the gold chain
			op(c, SDF.poly([[90, 8], [134, 8], [112, 60]]), hex("#e6c39c"));
			for (const [x, y] of [[106, 30], [116, 36], [110, 44], [120, 24]]) c.draw(SDF.line(x, y, x + 4, y - 5, 1.6), [90, 70, 60]);
			const chain = (x, y) => Math.max(SDF.ring(112, -6, 74, 6)(x, y), -(y - 18));
			c.draw(grow(chain, 1.4), INK);
			c.draw(chain, hex("#e2b43c"));
			op(c, SDF.circle(112, 72, 10), hex("#e2b43c"));
			c.draw(SDF.circle(109, 69, 3), [255, 245, 200]);
			for (const [x, y] of [[70, 110], [150, 130], [96, 160], [176, 176], [66, 214], [134, 222]]) {
				c.draw(SDF.circle(x, y, 9), [255, 255, 255], 0.12);
			}
			op(c, SDF.rect(112, 226, 112, 11, 0), hex("#2a1f19"));
			op(c, SDF.rect(130, 226, 18, 13, 3), hex("#e2b43c"));
			c.draw(SDF.rect(130, 226, 9, 6, 2), hex("#a77d1e"));
		},
		extra(c) { shoes(c, hex("#8a5a32"), [50, 30, 18]); },
	},
};

function shadeOutfit(c) {
	const { w, h, data } = c;
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const i = (y * w + x) * 4;
			if (data[i + 3] === 0) continue;
			const k = Math.max(0.74, Math.min(1.06, 1.08 - (x / w) * 0.18 - (y / h) * 0.22));
			for (let j = 0; j < 3; j++) data[i + j] = Math.min(255, Math.round(data[i + j] * k));
		}
	}
}

for (const [id, sd] of Object.entries(SHAPES)) {
	save("body", "body_" + id, bodySprite(sd));
	const c = new Canvas(BW, BH);
	const v = view(c, BS);
	OUTFITS[id].draw(v, sd);
	v.erase((x, y) => -sd(x, y));
	OUTFITS[id].extra(v);
	shadeOutfit(c);
	save("body", "outfit_" + id, c);
}

// Sleeve segment: 24x72 capsule, 9-slice top/bottom 12. White, tinted in game.
{
	const c = new Canvas(24, 72);
	const limb = SDF.line(12, 12, 12, 60, 17);
	c.draw(grow(limb, 2.6), INK);
	c.draw(limb, [238, 238, 238]);
	c.draw(SDF.line(9, 14, 9, 58, 4), [255, 255, 255], 0.45);
	c.draw(SDF.line(15.5, 14, 15.5, 58, 3), [170, 170, 170], 0.4);
	save("body", "limb", c);
}

// Fist, knuckles to the right, thumb on top. White, tinted with the skin colour.
{
	const c = new Canvas(64, 64);
	const fist = SDF.union(SDF.rect(28, 33, 17, 15, 9), SDF.circle(42, 24, 8.5), SDF.circle(44, 33, 8.5), SDF.circle(42, 42, 8.5));
	c.draw(grow(fist, 2.6), INK);
	c.draw(fist, [240, 240, 240]);
	c.draw(SDF.line(36, 30, 46, 30, 1.8), [150, 150, 150], 0.7);
	c.draw(SDF.line(36, 38, 46, 38, 1.8), [150, 150, 150], 0.7);
	const thumb = SDF.line(20, 22, 38, 19, 10);
	c.draw(grow(thumb, 2.2), INK);
	c.draw(thumb, [248, 248, 248]);
	c.draw(ell(24, 44, 8, 4), [170, 170, 170], 0.4);
	save("body", "fist", c);
}

// ---------------------------------------------------------------- heads (192 frame)
// Base head: everything but the eye and the mouth, which come from expression overlays.
function head(c, opts) {
	const skin = hex(opts.skin);
	const hair = opts.hair ? hex(opts.hair) : INK;
	const shape = SDF.union(SDF.circle(94, 100, 76), ell(124, 148, 38, 24));
	if (opts.back) opts.back(c, { skin, hair });
	c.draw(grow(shape, 5), INK);
	c.draw(shape, skin);
	c.draw(SDF.sub(shape, ell(86, 90, 68, 68)), [130, 70, 45], 0.16);
	c.draw(SDF.sub(shape, ell(104, 112, 66, 64)), [255, 255, 255], 0.14);
	c.draw(ell(150, 124, 13, 8), [235, 120, 110], 0.22); // cheek
	c.draw(grow(SDF.circle(30, 116, 16), 3), INK);
	c.draw(SDF.circle(30, 116, 16), skin);
	c.draw(SDF.ring(30, 116, 6.5, 3), INK);
	c.draw(SDF.line(108, 72, 154, 68, opts.brow_w || 8), hair);
	const nose = SDF.union(ell(168, 114, 16, 13), SDF.poly([[154, 100], [176, 108], [168, 126], [154, 124]]));
	c.draw(grow(nose, 3), INK);
	c.draw(nose, skin);
	c.draw(ell(172, 110, 5, 3), [255, 255, 255], 0.4);
	c.draw(SDF.circle(168, 124, 2.4), [80, 40, 30], 0.5);
	if (opts.fringe) opts.fringe(c, { skin, hair });
	if (opts.beard) opts.beard(c, { skin, hair });
	if (opts.top) opts.top(c, { skin, hair });
	if (opts.detail) opts.detail(c, { skin, hair });
}

const HEADS = {
	office: {
		skin: "#f2c79a", hair: "#3a2a22",
		back(c, { hair }) { c.draw(ell(78, 48, 58, 34), hair); c.draw(SDF.rect(46, 70, 12, 16, 5), hair); },
		fringe(c, { hair }) {
			c.draw(SDF.poly([[38, 74], [66, 26], [128, 48], [122, 68], [78, 54]]), hair);
			c.draw(SDF.poly([[120, 46], [144, 54], [136, 72], [118, 66]]), hair);
		},
		detail(c) { for (const [x, y] of [[122, 154], [132, 160], [142, 156], [114, 148]]) c.draw(SDF.circle(x, y, 1.4), [70, 45, 35], 0.35); },
	},
	babushka: {
		skin: "#f7d7b4", hair: "#b8a89a",
		top(c) {
			const dome = ell(92, 36, 86, 42), knot = SDF.circle(18, 160, 15);
			const t1 = SDF.poly([[12, 168], [34, 174], [20, 190]]), t2 = SDF.poly([[8, 160], [24, 172], [6, 184]]);
			const all = SDF.union(dome, knot, t1, t2);
			c.draw(grow(all, 4), INK);
			c.draw(all, hex("#b83a4b"));
			c.draw(SDF.line(18, 74, 170, 70, 6), hex("#8f2b3a"));
			c.draw(SDF.circle(18, 160, 11), hex("#a33342"));
			for (let i = 0; i < 5; i++) c.draw(SDF.circle(48 + i * 24, 40 + (i % 2) * 8, 3.2), [255, 220, 180], 0.35);
		},
		detail(c) { c.draw(SDF.line(112, 104, 126, 108, 2), [90, 50, 35], 0.35); },
	},
	nerd: {
		skin: "#e8f0d8", hair: "#4a3428",
		back(c, { hair }) {
			c.draw(ell(78, 50, 60, 36), hair);
			c.draw(SDF.poly([[24, 62], [46, 26], [64, 46], [82, 22], [102, 44], [126, 30], [128, 60], [60, 72]]), hair);
		},
		fringe(c, { hair }) { c.draw(SDF.poly([[38, 70], [62, 34], [92, 52], [82, 70], [110, 48], [128, 68], [120, 76], [70, 64]]), hair); },
		top(c) {
			c.draw(grow(SDF.ring(132, 94, 27, 4), 1.6), INK);
			c.draw(SDF.ring(132, 94, 27, 4), hex("#3b3a44"));
			c.draw(SDF.line(159, 96, 170, 106, 3.6), INK);
			c.draw(SDF.line(105, 94, 42, 116, 3.4), INK);
		},
		detail(c) { for (const [x, y] of [[112, 130], [146, 130], [118, 160]]) c.draw(SDF.circle(x, y, 2), [200, 80, 80], 0.4); },
	},
	dacha: {
		skin: "#f0c49a", hair: "#4a3a22",
		top(c) {
			const cap = ell(92, 38, 64, 38), brim = SDF.poly([[118, 62], [186, 68], [186, 80], [118, 78]]);
			c.draw(grow(SDF.union(cap, brim), 4), INK);
			c.draw(cap, hex("#3f6b3a"));
			c.draw(brim, hex("#2c4c28"));
			c.draw(SDF.line(40, 68, 146, 62, 7), hex("#2c4c28"));
			c.draw(SDF.circle(72, 46, 8), hex("#2c4c28"));
		},
		detail(c) { c.draw(SDF.line(120, 156, 150, 154, 2), [80, 70, 60], 0.4); c.draw(SDF.circle(104, 130, 3), [150, 90, 60], 0.5); },
	},
	courier: {
		skin: "#ecc59c", hair: "#2a2a2a",
		back(c, { hair }) { c.draw(ell(74, 54, 50, 30), hair); c.draw(SDF.rect(42, 76, 10, 16, 4), hair); },
		top(c) {
			const cap = ell(92, 40, 62, 36), brim = SDF.poly([[116, 64], [184, 70], [184, 80], [116, 78]]);
			c.draw(grow(SDF.union(cap, brim), 4), INK);
			c.draw(cap, hex("#2f6fd0"));
			c.draw(brim, hex("#1d4a94"));
			c.draw(SDF.line(42, 66, 144, 62, 6), hex("#1d4a94"));
			c.draw(SDF.circle(74, 46, 10), hex("#ffd34a"));
			c.draw(SDF.circle(74, 46, 4.5), hex("#1d4a94"));
		},
	},
	security: {
		skin: "#e2b98c", hair: "#20242c", brow_w: 9,
		back(c, { hair }) { c.draw(ell(78, 56, 52, 30), hair); c.draw(SDF.rect(42, 76, 12, 18, 4), hair); },
		top(c) {
			const dome = ell(92, 40, 68, 36), cap = SDF.rect(92, 26, 70, 12, 8);
			const visor = SDF.poly([[114, 66], [186, 72], [186, 84], [114, 80]]);
			c.draw(grow(SDF.union(dome, cap, visor), 4), INK);
			c.draw(SDF.union(dome, cap), hex("#20242c"));
			c.draw(visor, hex("#141820"));
			c.draw(SDF.line(30, 62, 148, 58, 7), hex("#141820"));
			c.draw(SDF.circle(70, 44, 9), hex("#d8b24a"));
			c.draw(SDF.circle(70, 44, 4), hex("#20242c"));
		},
		detail(c) { c.draw(SDF.line(104, 128, 118, 134, 2.4), [120, 60, 40], 0.4); c.draw(SDF.line(118, 158, 150, 156, 3), [80, 70, 60], 0.5); },
	},
	trainer: {
		skin: "#e8a878", hair: "#2a1e18", brow_w: 9,
		back(c, { hair }) { c.draw(ell(76, 48, 54, 34), hair); },
		fringe(c, { hair }) { c.draw(SDF.poly([[40, 70], [60, 30], [100, 46], [96, 66], [124, 48], [128, 68], [72, 64]]), hair); },
		top(c) {
			const band = SDF.rect(96, 58, 78, 8, 3);
			const t1 = SDF.poly([[18, 58], [40, 64], [30, 92]]), t2 = SDF.poly([[18, 62], [34, 72], [12, 94]]);
			c.draw(grow(SDF.union(band, t1, t2), 3), INK);
			c.draw(SDF.union(band, t1, t2), hex("#c84032"));
		},
		detail(c) { c.draw(SDF.line(110, 160, 140, 168, 2.5), [120, 70, 50], 0.35); },
	},
	uncle: {
		skin: "#e6c39c", hair: "#9a9088", brow_w: 10,
		back(c, { hair }) { c.draw(ell(76, 50, 54, 32), hair); },
		fringe(c, { hair }) { c.draw(SDF.poly([[40, 70], [58, 32], [98, 48], [94, 66], [126, 50], [128, 68], [72, 64]]), hair); },
		beard(c, { hair }) {
			const beard = SDF.sub(SDF.union(ell(126, 154, 44, 32), ell(86, 146, 30, 30), ell(156, 146, 22, 24)), ell(150, 146, 22, 12));
			c.draw(grow(beard, 4), INK);
			c.draw(beard, hair);
			c.draw(SDF.line(128, 134, 164, 132, 7), hair);
			for (const [x, y, x2, y2] of [[100, 152, 110, 166], [124, 160, 128, 174]]) c.draw(SDF.line(x, y, x2, y2, 2), [120, 112, 104], 0.5);
		},
	},
};

// ---------------------------------------------------------------- expressions
// Eye around (132, 94), mouth around (150, 146), in the 192 head frame.
const EYE = { x: 132, y: 95, rx: 19, ry: 14 };
function eyeBall(c, sd, iris = true, keep = null) {
	const k = keep || (() => -1);
	c.draw(clip(grow(sd, 2.2), k), INK);
	c.draw(clip(sd, k), WHITE);
	if (iris) {
		c.draw(clip(SDF.circle(141, 96, 8.5), (x, y) => Math.max(sd(x, y), k(x, y))), IRIS);
		c.draw(clip(SDF.circle(142, 96, 5), (x, y) => Math.max(sd(x, y), k(x, y))), INK);
		c.draw(clip(SDF.circle(144, 92, 2.6), (x, y) => Math.max(sd(x, y), k(x, y))), [255, 255, 255]);
	}
}
const smirk = (c) => {
	c.draw(SDF.line(138, 144, 164, 143, 4), INK);
	c.draw(SDF.line(138, 144, 145, 139, 3), INK);
};
function openMouth(c, cx, cy, rx, ry, tongue = true) {
	const m = ell(cx, cy, rx, ry);
	c.draw(grow(m, 2.4), INK);
	c.draw(m, MOUTH_IN);
	if (tongue) c.draw(clip(ell(cx, cy + ry * 0.55, rx * 0.7, ry * 0.45), m), TONGUE);
}

const EXPR = {
	normal(c) {
		eyeBall(c, ell(EYE.x, EYE.y, EYE.rx, EYE.ry));
		c.draw(SDF.line(116, 106, 148, 107, 2), [90, 50, 35], 0.3);
		smirk(c);
	},
	blink(c) {
		c.draw(SDF.line(114, 95, 132, 101, 4), INK);
		c.draw(SDF.line(132, 101, 150, 95, 4), INK);
		smirk(c);
	},
	angry(c) {
		// eye cut by a slanting lid: glaring towards the nose
		const lid = (x) => 84 + (x - 112) * 0.42;
		const keep = (x, y) => lid(x) - y;
		eyeBall(c, ell(133, 98, 18, 13), true, keep);
		c.draw(SDF.line(112, 84, 154, 102, 5), INK);
		const teeth = SDF.rect(151, 146, 15, 8, 3);
		c.draw(grow(teeth, 2.4), INK);
		c.draw(teeth, [250, 250, 245]);
		c.draw(SDF.line(136, 146, 166, 146, 1.6), INK, 0.8);
		for (const x of [144, 151, 158]) c.draw(SDF.line(x, 139, x, 153, 1.6), INK, 0.8);
	},
	hurt(c) {
		c.draw(SDF.line(120, 84, 147, 95, 5), INK);
		c.draw(SDF.line(147, 95, 120, 106, 5), INK);
		const tear = SDF.union(SDF.circle(118, 116, 4.5), SDF.poly([[118, 106], [122.5, 115], [113.5, 115]]));
		c.draw(tear, [140, 205, 255], 0.9);
		openMouth(c, 151, 149, 12, 14);
	},
	dizzy(c) {
		eyeBall(c, SDF.circle(132, 95, 16), false);
		let px = 132, py = 95;
		for (let t = 0.3; t < Math.PI * 4.2; t += 0.3) {
			const r = 1.2 * t;
			const x = 132 + Math.cos(t) * r, y = 95 + Math.sin(t) * r;
			c.draw(SDF.line(px, py, x, y, 2.6), INK);
			px = x; py = y;
		}
		const pts = [[136, 147], [143, 142], [150, 148], [157, 142], [164, 147]];
		for (let i = 0; i < pts.length - 1; i++) c.draw(SDF.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 3.6), INK);
	},
	ko(c) {
		eyeBall(c, SDF.circle(132, 95, 15), false);
		c.draw(SDF.line(123, 86, 141, 104, 5), INK);
		c.draw(SDF.line(141, 86, 123, 104, 5), INK);
		c.draw(SDF.line(138, 143, 164, 145, 4), INK);
		const tongue = SDF.union(ell(154, 153, 7, 9), SDF.rect(154, 146, 7, 3, 2));
		c.draw(grow(tongue, 2.2), INK);
		c.draw(tongue, TONGUE);
		c.draw(SDF.line(154, 148, 154, 158, 1.5), [190, 70, 90]);
	},
	tired(c) {
		const keep = (x, y) => 95 - y;
		eyeBall(c, ell(132, 97, 18, 13), true, keep);
		c.draw(SDF.line(113, 95, 151, 95, 5), INK);
		c.draw(SDF.line(118, 112, 146, 113, 2), [90, 50, 35], 0.35);
		openMouth(c, 152, 148, 9, 8);
	},
};
// Overlay crop in head-frame coordinates.
const EX = { x: 104, y: 72, w: 76, h: 100 };

for (const [state, draw] of Object.entries(EXPR)) {
	const c = new Canvas(EX.w, EX.h);
	draw(view(c, 1, EX.x, EX.y));
	save("heads", "expr_" + state, c);
}
for (const [id, opts] of Object.entries(HEADS)) {
	const c = new Canvas(192, 192);
	head(c, opts);
	save("heads", "head_" + id, c);
	// menu avatar: half size, normal expression
	const a = new Canvas(96, 96);
	const av = view(a, 2);
	head(av, opts);
	EXPR.normal(av);
	save("heads", "face_" + id, a);
}

// ---------------------------------------------------------------- atlases
function atlas(file, names) {
	const body = names.map((n) => `images {\n  image: "/assets/gen/fighters/${n}.png"\n}\n`).join("") + "margin: 2\nextrude_borders: 2\n";
	fs.writeFileSync(path.join(ATLAS, file), body, "utf8");
}
atlas("body.atlas", NAMES.body);
atlas("heads.atlas", NAMES.heads);

// ---------------------------------------------------------------- preview: assembled fighters
if (PREVIEW) {
	fs.mkdirSync(PREVIEW, { recursive: true });
	const tints = { office: [242, 163, 61], babushka: [168, 71, 92], nerd: [61, 148, 92], dacha: [115, 138, 56],
		courier: [51, 140, 224], security: [51, 66, 117], trainer: [214, 77, 61], uncle: [107, 97, 87] };
	const ids = Object.keys(SHAPES);
	const cw = 220, ch = 340, W = cw * 4, H = ch * 2 + 130;
	const sheet = Buffer.alloc(W * H * 4);
	for (let i = 0; i < W * H; i++) { sheet[i * 4] = 44; sheet[i * 4 + 1] = 40; sheet[i * 4 + 2] = 60; sheet[i * 4 + 3] = 255; }
	const blit = (img, ox, oy, tint, scale = 1, mirror = false) => {
		const w = Math.round(img.w * scale), h = Math.round(img.h * scale);
		for (let y = 0; y < h; y++) {
			for (let x = 0; x < w; x++) {
				const sx = Math.min(img.w - 1, Math.floor((mirror ? w - 1 - x : x) / scale)), sy = Math.min(img.h - 1, Math.floor(y / scale));
				const s = (sy * img.w + sx) * 4, a = img.data[s + 3] / 255;
				if (a <= 0) continue;
				const X = ox + x, Y = oy + y;
				if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
				const d = (Y * W + X) * 4;
				for (let k = 0; k < 3; k++) {
					const v = tint ? (img.data[s + k] * tint[k]) / 255 : img.data[s + k];
					sheet[d + k] = Math.round(v * a + sheet[d + k] * (1 - a));
				}
			}
		}
	};
	const load = (n) => decode(path.join(OUT, n + ".png"));
	ids.forEach((id, i) => {
		const ox = (i % 4) * cw + 26, oy = Math.floor(i / 4) * ch + 110;
		blit(load("body_" + id), ox, oy, tints[id]);
		blit(load("outfit_" + id), ox, oy, null);
		const hs = 82 / 192 * 1.5; // head at game proportions to the 1.5x body
		const hx = ox + 84 - 96 * hs, hy = oy + 228 - 240 - 96 * hs;
		blit(load("head_" + id), Math.round(hx), Math.round(hy), null, hs);
		blit(load("expr_normal"), Math.round(hx + EX.x * hs), Math.round(hy + EX.y * hs), null, hs);
	});
	const states = Object.keys(EXPR);
	states.forEach((s, i) => blit(load("expr_" + s), 20 + i * 110, H - 116, null, 1));
	write(path.join(PREVIEW, "fighters.png"), W, H, sheet);
	console.log("preview:", path.join(PREVIEW, "fighters.png"));
}

console.log(`fighters: ${Object.keys(SHAPES).length} bodies + outfits, limb, fist, ${Object.keys(HEADS).length} heads + avatars, ${Object.keys(EXPR).length} expressions`);
