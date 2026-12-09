#!/usr/bin/env node
// Procedural sprite set for Dumpster Brawl: weapons, shaded fighter body,
// fluffy clouds, tree crown, wood and metal textures. No dependencies.
//
//   node tools/gen_sprites.js [--preview captures/sprites]
//
// Every sprite is deterministic: same input -> same bytes.
"use strict";

const fs = require("fs");
const path = require("path");
const { Canvas, SDF, hex, write, decode } = require("./png");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "assets", "gen", "sprites");
const ATLAS = path.join(ROOT, "assets", "atlas");
const args = process.argv.slice(2);
const flag = (name) => {
	const i = args.indexOf(name);
	return i >= 0 ? args[i + 1] : null;
};
const PREVIEW = flag("--preview");
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(ATLAS, { recursive: true });

const INK = hex("#241a24");
const WHITE = hex("#fff8ee");
const OUTLINE = 2.6;

const ellipse = (cx, cy, rx, ry) => (x, y) =>
	(Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * Math.min(rx, ry);
const grow = (sd, n) => (x, y) => sd(x, y) - n;
const shift = (cx, cy, rx, ry) => ellipse(cx, cy, rx, ry);

function part(c, sd, color, inflate = OUTLINE) {
	c.draw(grow(sd, inflate), INK);
	c.draw(sd, color);
	return c;
}

function shade(c, sd, color, alpha = 0.35) {
	c.draw(sd, color, alpha);
}

// ---------------------------------------------------------------- weapons
// Canvas 128x64, grip around x=8, tip around x=120. Drawn sideways.
const WEAPONS = {
	w_bottle(c) {
		const body = SDF.rect(76, 32, 23, 11, 7);
		const neck = SDF.rect(46, 32, 10, 5.5, 3);
		const cork = SDF.rect(33, 32, 7, 7, 3);
		part(c, SDF.union(body, neck, cork), hex("#73bff0"));
		c.draw(SDF.rect(76, 27, 15, 3, 2), [255, 255, 255], 0.35);
		c.draw(SDF.rect(46, 32, 6, 6, 2), hex("#c98a4b"));
		c.draw(SDF.rect(24, 32, 9, 5, 2), hex("#c98a4b"));
	},
	w_cane(c) {
		const shaft = SDF.line(30, 35, 112, 35, 6);
		const knob = SDF.circle(26, 31, 9);
		part(c, SDF.union(shaft, knob), hex("#a16a3c"));
		c.draw(SDF.line(36, 31, 106, 31, 2), [255, 240, 210], 0.32);
		c.draw(SDF.circle(24, 28, 3.4), hex("#d7a86b"));
	},
	w_sausage(c) {
		const body = SDF.line(32, 32, 104, 32, 20);
		part(c, body, hex("#d4524a"));
		c.draw(SDF.circle(28, 32, 6), hex("#b73f38"));
		c.draw(SDF.circle(108, 32, 6), hex("#b73f38"));
		c.draw(SDF.line(44, 26, 96, 26, 4), [255, 230, 210], 0.35);
		c.draw(SDF.line(38, 38, 100, 38, 2), [255, 230, 210], 0.22);
	},
	w_plunger(c) {
		const handle = SDF.line(18, 32, 82, 32, 6);
		part(c, handle, hex("#b07a45"));
		const cup = SDF.poly([[82, 18], [116, 25], [116, 39], [82, 46]]);
		part(c, cup, hex("#c84032"));
		c.draw(SDF.line(86, 26, 110, 32, 3), [255, 230, 210], 0.3);
	},
	w_rolling_pin(c) {
		const barrel = SDF.rect(64, 32, 30, 12, 7);
		part(c, barrel, hex("#c79a62"));
		part(c, SDF.line(10, 32, 32, 32, 6), hex("#8a5a32"));
		part(c, SDF.line(96, 32, 120, 32, 6), hex("#8a5a32"));
		c.draw(SDF.rect(64, 26, 24, 3, 2), [255, 245, 225], 0.35);
	},
	w_keyboard(c) {
		const slab = SDF.poly([[28, 18], [110, 24], [110, 40], [28, 46]]);
		part(c, slab, hex("#34323a"));
		for (let i = 0; i < 5; i++) {
			for (let j = 0; j < 2; j++) {
				c.draw(SDF.rect(42 + i * 13, 27 + j * 8, 4.5, 2.6, 1), [190, 196, 210], 0.75);
			}
		}
		c.draw(SDF.line(30, 20, 34, 44, 2), [90, 96, 110], 0.5);
	},
	w_shovel(c) {
		part(c, SDF.line(10, 32, 82, 32, 5), hex("#a16a3c"));
		const blade = SDF.poly([[78, 18], [108, 14], [120, 32], [108, 50], [78, 46]]);
		part(c, blade, hex("#c9ced8"));
		c.draw(SDF.poly([[84, 22], [104, 20], [110, 32], [104, 44], [84, 42]]), [235, 240, 250], 0.35);
		c.draw(SDF.rect(80, 32, 4, 8, 2), hex("#7c828f"));
	},
	w_rake(c) {
		part(c, SDF.line(10, 32, 88, 32, 5), hex("#a16a3c"));
		part(c, SDF.line(90, 12, 90, 52, 5), hex("#8f949f"));
		for (let i = 0; i < 4; i++) {
			c.draw(SDF.line(90, 14 + i * 11, 112, 8 + i * 11, 2.4), hex("#c9ced8"));
		}
		c.draw(SDF.circle(90, 32, 4), hex("#6f747f"));
	},
	w_scooter(c) {
		part(c, SDF.line(28, 46, 92, 46, 8), hex("#2fa9c9"));
		part(c, SDF.line(42, 46, 26, 18, 4.5), hex("#8f949f"));
		part(c, SDF.line(12, 18, 32, 18, 4.5), hex("#3a3f4a"));
		part(c, SDF.circle(30, 48, 9), hex("#33333c"));
		part(c, SDF.circle(92, 48, 9), hex("#33333c"));
		c.draw(SDF.circle(30, 48, 3.5), hex("#c9ced8"));
		c.draw(SDF.circle(92, 48, 3.5), hex("#c9ced8"));
		c.draw(SDF.line(40, 42, 82, 42, 2), [220, 250, 255], 0.4);
	},
	w_avoska(c) {
		part(c, SDF.line(14, 32, 38, 32, 4), hex("#c9a46a"));
		const bag = SDF.rect(76, 34, 30, 22, 16);
		part(c, bag, hex("#d8c07c"), 2.2);
		for (let i = -2; i <= 2; i++) {
			c.draw(SDF.line(76 + i * 10, 18, 76 + i * 10, 50, 1.2), [120, 100, 60], 0.45);
		}
		for (let j = -1; j <= 1; j++) {
			c.draw(SDF.line(52, 34 + j * 10, 100, 34 + j * 10, 1.2), [120, 100, 60], 0.45);
		}
		c.draw(SDF.circle(70, 26, 8), [255, 250, 220], 0.3);
	},
	w_cardboard(c) {
		const sheet = SDF.poly([[20, 22], [108, 18], [114, 42], [24, 48]]);
		part(c, sheet, hex("#b48a55"));
		for (let i = 0; i < 4; i++) {
			c.draw(SDF.line(44 + i * 16, 24 + i, 44 + i * 16, 44 + i, 1.6), [120, 90, 55], 0.5);
		}
		c.draw(SDF.poly([[70, 20], [108, 18], [112, 28], [72, 30]]), [210, 175, 120], 0.35);
	},
	w_dumbbell(c) {
		part(c, SDF.line(46, 32, 82, 32, 7), hex("#9aa0ab"));
		part(c, SDF.rect(38, 32, 10, 17, 4), hex("#3c3f48"));
		part(c, SDF.rect(90, 32, 10, 17, 4), hex("#3c3f48"));
		part(c, SDF.rect(50, 32, 4, 11, 2), hex("#5e636e"));
		part(c, SDF.rect(78, 32, 4, 11, 2), hex("#5e636e"));
		c.draw(SDF.line(34, 25, 34, 39, 1.5), [210, 216, 226], 0.4);
	},
};

for (const [name, draw] of Object.entries(WEAPONS)) {
	const c = new Canvas(128, 64);
	draw(c);
	c.save(path.join(OUT, name + ".png"));
}

// ---------------------------------------------------------------- fighter body
// 2x of the 112x152 body; grayscale so the fighter tint gives it colour.
{
	const W = 224, H = 304;
	const c = new Canvas(W, H);
	const cx = 112, cy = 152, rx = 106, ry = 146;
	const body = ellipse(cx, cy, rx, ry);
	// soft inner rim
	c.draw(body, [235, 235, 235]);
	// bottom-right shade
	const inner = shift(cx - 14, cy + 16, rx - 14, ry - 14);
	shade(c, SDF.sub(body, inner), [190, 190, 190], 0.45);
	// top-left light
	const light = shift(cx + 18, cy - 20, rx - 18, ry - 18);
	shade(c, SDF.sub(body, light), [255, 255, 255], 0.3);
	// belly highlight
	shade(c, ellipse(78, 92, 30, 42), [255, 255, 255], 0.16);
	// chipped bottom shadow line
	c.draw(SDF.sub(ellipse(cx, cy + 132, 92, 22), ellipse(cx, cy + 122, 80, 16)), [150, 150, 150], 0.25);
	c.save(path.join(OUT, "body.png"));
}

// ---------------------------------------------------------------- outfits
// Same 224x304 frame as body.png, drawn facing right (the game mirrors for facing).
// Full colour, clipped to the body ellipse, then shaded like the body.
const BODY = ellipse(112, 152, 106, 146);
const THIN = 1.8;
const outfitPart = (c, sd, color) => part(c, sd, color, THIN);

function shadeOutfit(c) {
	const { w, h, data } = c;
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const i = (y * w + x) * 4;
			if (data[i + 3] === 0) continue;
			// light from the top-left, like the body sprite
			const k = Math.max(0.74, Math.min(1.06, 1.08 - ((x - 40) / w) * 0.18 - ((y - 40) / h) * 0.22));
			for (let j = 0; j < 3; j++) data[i + j] = Math.min(255, Math.round(data[i + j] * k));
		}
	}
}

const OUTFITS = {
	office(c) {
		const shirt = SDF.poly([[74, 10], [150, 10], [112, 126]]);
		outfitPart(c, shirt, hex("#f1f3f8"));
		c.draw(SDF.line(74, 12, 108, 120, 4), [120, 70, 30], 0.35);
		c.draw(SDF.line(150, 12, 116, 120, 4), [120, 70, 30], 0.35);
		const tie = SDF.union(SDF.rect(114, 30, 9, 7, 3), SDF.poly([[106, 36], [122, 36], [128, 112], [115, 130], [101, 112]]));
		outfitPart(c, tie, hex("#c8333b"));
		c.draw(SDF.line(110, 60, 122, 72, 3), [255, 210, 200], 0.35);
		c.draw(SDF.line(108, 88, 124, 100, 3), [255, 210, 200], 0.35);
		outfitPart(c, SDF.rect(160, 96, 13, 5, 2), hex("#f1f3f8"));
		for (const y of [170, 210]) outfitPart(c, SDF.circle(118, y, 5), hex("#3b2a1c"));
	},
	babushka(c) {
		const apron = SDF.rect(118, 222, 70, 72, 26);
		outfitPart(c, apron, hex("#efe3c8"));
		c.draw(SDF.rect(112, 152, 112, 6, 3), hex("#efe3c8"));
		const dots = [[86, 186, "#e0607a"], [126, 200, "#f2b84b"], [160, 186, "#e0607a"], [100, 236, "#f2b84b"],
			[142, 244, "#e0607a"], [76, 266, "#e0607a"], [120, 276, "#f2b84b"], [164, 262, "#f2b84b"]];
		for (const [x, y, col] of dots) {
			c.draw(SDF.circle(x, y, 7), hex(col));
			c.draw(SDF.circle(x, y, 2.6), [255, 250, 230]);
		}
		for (const [x, y] of [[60, 70], [100, 50], [150, 64], [176, 110], [52, 120], [138, 112], [88, 104]]) {
			c.draw(SDF.circle(x, y, 5), [255, 236, 236], 0.55);
		}
	},
	nerd(c) {
		outfitPart(c, SDF.poly([[84, 8], [112, 30], [100, 46]]), hex("#f4f6fb"));
		outfitPart(c, SDF.poly([[140, 8], [112, 30], [124, 46]]), hex("#f4f6fb"));
		for (const y of [70, 110, 150]) outfitPart(c, SDF.circle(114, y, 4.5), hex("#e8e2cf"));
		outfitPart(c, SDF.line(150, 74, 150, 100, 4), hex("#3a6bd6"));
		outfitPart(c, SDF.line(160, 70, 160, 100, 4), hex("#d64545"));
		outfitPart(c, SDF.rect(156, 112, 18, 16, 3), hex("#2e7a4c"));
		outfitPart(c, SDF.rect(112, 196, 112, 9, 0), hex("#5a3b24"));
		outfitPart(c, SDF.rect(122, 196, 11, 9, 2), hex("#d8c068"));
	},
	dacha(c) {
		const tank = SDF.union(
			SDF.rect(112, 150, 74, 74, 30),
			SDF.line(68, 20, 76, 86, 12),
			SDF.line(156, 20, 148, 86, 12),
		);
		outfitPart(c, tank, hex("#f2efe6"));
		c.draw(SDF.circle(118, 186, 4), [160, 120, 90]);
		outfitPart(c, SDF.rect(112, 268, 112, 40, 0), hex("#3f5fa8"));
		for (const x of [70, 112, 154]) c.draw(SDF.line(x, 236, x + 6, 300, 2), [255, 255, 255], 0.35);
	},
	courier(c) {
		c.draw(SDF.rect(112, 182, 112, 8, 0), hex("#f2d34a"));
		c.draw(SDF.rect(112, 182, 112, 2.5, 0), [255, 255, 255], 0.6);
		outfitPart(c, SDF.line(58, 20, 172, 222, 15), hex("#4a3424"));
		const bag = SDF.rect(166, 236, 34, 28, 6);
		outfitPart(c, bag, hex("#d9772b"));
		outfitPart(c, SDF.rect(166, 220, 34, 10, 4), hex("#b85f1f"));
		c.draw(SDF.rect(166, 244, 12, 4, 2), [255, 240, 200], 0.6);
	},
	security(c) {
		outfitPart(c, SDF.poly([[88, 8], [136, 8], [112, 58]]), hex("#e6ecf4"));
		outfitPart(c, SDF.poly([[106, 18], [118, 18], [122, 84], [112, 96], [102, 84]]), hex("#1b1d24"));
		const badge = SDF.poly([[150, 82], [170, 88], [168, 108], [160, 118], [152, 108], [150, 88]]);
		outfitPart(c, badge, hex("#e3b946"));
		c.draw(SDF.circle(160, 100, 4), [255, 245, 200]);
		outfitPart(c, SDF.rect(112, 210, 112, 9, 0), hex("#15161b"));
		outfitPart(c, SDF.rect(118, 210, 12, 9, 2), hex("#b8bec8"));
		outfitPart(c, SDF.rect(60, 196, 10, 18, 3), hex("#22252d"));
	},
	trainer(c) {
		for (const [x0, x1] of [[34, 26], [46, 38], [178, 186], [190, 198]]) {
			c.draw(SDF.line(x0, 40, x1, 270, 6), [250, 250, 250]);
		}
		c.draw(SDF.line(116, 12, 116, 296, 3.5), [230, 230, 236]);
		outfitPart(c, SDF.rect(116, 30, 5, 10, 2), hex("#d8dbe2"));
		c.draw(SDF.line(92, 14, 128, 96, 2.5), [40, 40, 40]);
		c.draw(SDF.line(140, 14, 128, 96, 2.5), [40, 40, 40]);
		outfitPart(c, SDF.rect(132, 104, 14, 7, 4), hex("#c9ced8"));
		c.draw(SDF.circle(124, 104, 3), [60, 60, 60]);
	},
	uncle(c) {
		const chain = (x, y) => Math.max(SDF.ring(112, -6, 74, 6)(x, y), -(y - 18));
		c.draw((x, y) => chain(x, y) - 1.4, INK);
		c.draw(chain, hex("#e2b43c"));
		outfitPart(c, SDF.circle(112, 72, 10), hex("#e2b43c"));
		c.draw(SDF.circle(109, 69, 3), [255, 245, 200]);
		outfitPart(c, SDF.rect(112, 206, 112, 11, 0), hex("#2a1f19"));
		outfitPart(c, SDF.rect(118, 206, 18, 13, 3), hex("#e2b43c"));
		c.draw(SDF.rect(118, 206, 9, 6, 2), hex("#a77d1e"));
	},
};

for (const [name, draw] of Object.entries(OUTFITS)) {
	const c = new Canvas(224, 304);
	draw(c);
	c.erase((x, y) => -BODY(x, y));
	shadeOutfit(c);
	c.save(path.join(OUT, "outfit_" + name + ".png"));
}

// ---------------------------------------------------------------- props
{
	// cloud, 512x256
	const c = new Canvas(512, 256);
	const puffs = [
		[128, 154, 66], [214, 118, 82], [318, 128, 76], [408, 158, 58],
		[258, 176, 82], [166, 178, 58], [356, 178, 56],
	];
	const cloud = SDF.union(...puffs.map(([x, y, r]) => SDF.circle(x, y, r)));
	c.draw(cloud, [250, 250, 250], 0.96);
	const under = SDF.union(...puffs.map(([x, y, r]) => SDF.circle(x - 4, y + 16, r - 6)));
	shade(c, SDF.sub(cloud, under), [190, 195, 205], 0.28);
	c.save(path.join(OUT, "cloud.png"));
}

{
	// tree crown, 384x384
	const c = new Canvas(384, 384);
	const blobs = [
		[190, 188, 142], [116, 160, 78], [272, 148, 84], [180, 104, 80],
		[96, 224, 66], [294, 222, 68], [200, 246, 86],
	];
	const crown = SDF.union(...blobs.map(([x, y, r]) => SDF.circle(x, y, r)));
	c.draw(grow(crown, 7), INK);
	c.draw(crown, [232, 232, 232]);
	const dark = SDF.union(...blobs.map(([x, y, r]) => SDF.circle(x - 8, y + 14, r - 8)));
	shade(c, SDF.sub(crown, dark), [170, 170, 170], 0.38);
	for (const [x, y, r] of [[130, 120, 46], [200, 96, 44], [92, 170, 34]]) {
		shade(c, ellipse(x, y, r, r * 0.7), [255, 255, 255], 0.3);
	}
	// a few dark leaf gaps
	for (const [x, y, r] of [[150, 200, 10], [232, 176, 8], [258, 224, 9], [118, 236, 7]]) {
		c.draw(SDF.circle(x, y, r), [70, 70, 70], 0.35);
	}
	c.save(path.join(OUT, "tree_crown.png"));
}

{
	// wood, 128x64, repeats as a stretched plank
	const c = new Canvas(128, 64);
	c.draw(SDF.rect(64, 32, 64, 32, 0), [244, 244, 244]);
	for (let i = 0; i < 9; i++) {
		const y = 6 + i * 6.5;
		const x0 = i % 2 ? 0 : 14;
		c.draw(SDF.line(x0, y, 128, y + (i % 3) - 1, 1.1), [190, 190, 190], 0.55);
	}
	shade(c, ellipse(30, 22, 3.5, 2.2), [160, 160, 160], 0.6);
	shade(c, ellipse(94, 44, 3, 2), [160, 160, 160], 0.6);
	c.draw(SDF.rect(64, 2, 64, 2, 0), [255, 255, 255], 0.4);
	c.save(path.join(OUT, "wood.png"));
}

{
	// metal, 128x128
	const c = new Canvas(128, 128);
	c.draw(SDF.rect(64, 64, 64, 64, 0), [235, 235, 235]);
	shade(c, SDF.rect(64, 20, 64, 18, 0), [195, 195, 195], 0.3);
	shade(c, SDF.rect(64, 104, 64, 20, 0), [185, 185, 185], 0.35);
	for (const y of [30, 96]) {
		c.draw(SDF.rect(64, y, 64, 1.5, 0), [140, 140, 140], 0.55);
	}
	for (const [x, y] of [[12, 14], [116, 14], [12, 114], [116, 114]]) {
		c.draw(SDF.circle(x, y, 3.2), [160, 160, 160], 0.7);
		c.draw(SDF.circle(x, y, 1.4), [245, 245, 245], 0.6);
	}
	for (let i = 0; i < 3; i++) {
		c.draw(SDF.line(34 + i * 18, 48, 42 + i * 18, 92, 1), [200, 200, 200], 0.4);
	}
	c.save(path.join(OUT, "metal.png"));
}

// ---------------------------------------------------------------- atlases
function atlas(file, images) {
	const body = images.map((img) => (img.startsWith("assets/") ? img : "assets/gen/sprites/" + img))
		.map((img) => `images {\n  image: "/${img}"\n}\n`)
		.join("") + "margin: 2\nextrude_borders: 2\n";
	fs.writeFileSync(path.join(ATLAS, file), body, "utf8");
}
atlas("weapons.atlas", Object.keys(WEAPONS).map((n) => n + ".png"));
atlas("body.atlas", ["body.png", ...Object.keys(OUTFITS).map((n) => "outfit_" + n + ".png")]);
atlas("props.atlas", ["cloud.png", "tree_crown.png", "wood.png", "metal.png"]);

// ---------------------------------------------------------------- previews
function preview(files, out, cellW, cellH, cols) {
	const rows = Math.ceil(files.length / cols);
	const W = cols * cellW, H = rows * cellH;
	const sheet = Buffer.alloc(W * H * 4);
	for (let y = 0; y < H; y++) {
		for (let x = 0; x < W; x++) {
			const i = (y * W + x) * 4;
			const c = ((x >> 3) + (y >> 3)) % 2 ? 232 : 206;
			sheet[i] = sheet[i + 1] = sheet[i + 2] = c;
			sheet[i + 3] = 255;
		}
	}
	files.forEach((name, n) => {
		const img = decode(path.join(OUT, name + ".png"));
		const ox = (n % cols) * cellW + Math.floor((cellW - img.w) / 2);
		const oy = Math.floor(n / cols) * cellH + Math.floor((cellH - img.h) / 2);
		for (let y = 0; y < img.h; y++) {
			for (let x = 0; x < img.w; x++) {
				const s = (y * img.w + x) * 4;
				const a = img.data[s + 3] / 255;
				if (a <= 0) continue;
				const d = ((oy + y) * W + ox + x) * 4;
				for (let k = 0; k < 3; k++) {
					sheet[d + k] = Math.round(img.data[s + k] * a + sheet[d + k] * (1 - a));
				}
			}
		}
	});
	write(out, W, H, sheet);
}

if (PREVIEW) {
	fs.mkdirSync(PREVIEW, { recursive: true });
	const names = Object.keys(WEAPONS);
	preview(names, path.join(PREVIEW, "weapons.png"), 140, 76, 3);
	preview(["body", "tree_crown", "cloud", "wood", "metal"], path.join(PREVIEW, "props.png"), 540, 380, 2);
	// outfits over a tinted body, so the preview shows them as in the game
	const tints = { office: [242, 163, 61], babushka: [168, 71, 92], nerd: [61, 148, 92], dacha: [115, 138, 56],
		courier: [51, 140, 224], security: [51, 66, 117], trainer: [214, 77, 61], uncle: [107, 97, 87] };
	const body = decode(path.join(OUT, "body.png"));
	const outfitNames = Object.keys(OUTFITS);
	const cw = 240, ch = 320, W = cw * 4, H = ch * 2;
	const sheet = Buffer.alloc(W * H * 4);
	for (let i = 0; i < W * H; i++) { sheet[i * 4] = 40; sheet[i * 4 + 1] = 38; sheet[i * 4 + 2] = 56; sheet[i * 4 + 3] = 255; }
	const blit = (img, ox, oy, tint) => {
		for (let y = 0; y < img.h; y++) {
			for (let x = 0; x < img.w; x++) {
				const s = (y * img.w + x) * 4, a = img.data[s + 3] / 255;
				if (a <= 0) continue;
				const d = ((oy + y) * W + ox + x) * 4;
				for (let k = 0; k < 3; k++) {
					const v = tint ? (img.data[s + k] * tint[k]) / 255 : img.data[s + k];
					sheet[d + k] = Math.round(v * a + sheet[d + k] * (1 - a));
				}
			}
		}
	};
	outfitNames.forEach((name, i) => {
		const ox = (i % 4) * cw + 8, oy = Math.floor(i / 4) * ch + 8;
		blit(body, ox, oy, tints[name]);
		blit(decode(path.join(OUT, "outfit_" + name + ".png")), ox, oy, null);
	});
	write(path.join(PREVIEW, "outfits.png"), W, H, sheet);
}

console.log(`sprites: ${Object.keys(WEAPONS).length} weapons + body + 4 props`);
console.log("atlases: weapons.atlas, body.atlas, props.atlas");
