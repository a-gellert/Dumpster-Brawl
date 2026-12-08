#!/usr/bin/env node
// Procedural 192x192 profile faces for Dumpster Brawl.
// Profile looks right; the game mirrors the node for P2.
// Same SDF/PNG toolkit as gen_sprites.js. No dependencies, deterministic.
//
//   node tools/gen_faces.js [--preview captures/sprites]
"use strict";

const fs = require("fs");
const path = require("path");
const { Canvas, SDF, hex, write, decode } = require("./png");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "assets", "gen", "faces");
const args = process.argv.slice(2);
const flag = (name) => {
	const i = args.indexOf(name);
	return i >= 0 ? args[i + 1] : null;
};
const PREVIEW = flag("--preview");
fs.mkdirSync(OUT, { recursive: true });

const W = 192;
const INK = hex("#241a24");
const WHITE = [255, 252, 244];
const OUTLINE = 5;

const ell = (cx, cy, rx, ry) => (x, y) =>
	(Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * Math.min(rx, ry);
const grow = (sd, n) => (x, y) => sd(x, y) - n;

function part(c, sd, color, outline = OUTLINE) {
	c.draw(grow(sd, outline), INK);
	c.draw(sd, color);
}

function mouth(c, x0, y0, x1, y1, color = INK, w = 4) {
	c.draw(SDF.line(x0, y0, x1, y1, w), color);
	c.draw(SDF.line(x0, y0, x0 + 7, y0 - 5, 3), color);
}

function face(opts) {
	const c = new Canvas(W, W);
	const skin = hex(opts.skin);
	const hair = opts.hair ? hex(opts.hair) : INK;
	const head = SDF.union(SDF.circle(94, 100, 76), ell(124, 148, 38, 24));

	if (opts.back) opts.back(c, { skin, hair });

	c.draw(grow(head, OUTLINE), INK);
	c.draw(head, skin);

	// jaw shadow and forehead light
	c.draw(SDF.sub(head, ell(86, 90, 68, 68)), [130, 70, 45], 0.16);
	c.draw(SDF.sub(head, ell(104, 112, 66, 64)), [255, 255, 255], 0.14);

	// ear
	c.draw(grow(SDF.circle(30, 116, 16), 3), INK);
	c.draw(SDF.circle(30, 116, 16), skin);
	c.draw(SDF.ring(30, 116, 6.5, 3), INK);

	// eye
	c.draw(ell(132, 94, 19, 15), WHITE);
	c.draw(SDF.circle(141, 96, 8.5), hex(opts.iris || "#4a3526"));
	c.draw(SDF.circle(142, 96, 5), INK);
	c.draw(SDF.circle(144, 92, 2.6), [255, 255, 255]);
	c.draw(SDF.line(114, 84, 150, 82, 2.6), [90, 50, 35], 0.35);

	// brow
	c.draw(SDF.line(108, 72, 154, 68, opts.brow_w || 8), hair);

	// nose
	const nose = SDF.poly([[158, 104], [180, 118], [158, 134]]);
	c.draw(grow(nose, 3), INK);
	c.draw(nose, skin);
	c.draw(SDF.circle(161, 124, 2), [80, 40, 30], 0.5);
	c.draw(SDF.line(158, 108, 158, 132, 2), [255, 255, 255], 0.18);

	if (opts.fringe) opts.fringe(c, { skin, hair });
	if (opts.beard) opts.beard(c, { skin, hair });

	// mouth
	const m = opts.mouth || {};
	mouth(c, m.x0 || 136, m.y0 || 142, m.x1 || 164, m.y1 || 142, m.color || INK, m.w || 4);

	if (opts.top) opts.top(c, { skin, hair });
	if (opts.detail) opts.detail(c, { skin, hair });
	return c;
}

// ---------------------------------------------------------------- characters
const faces = {
	face_office() {
		return face({
			skin: "#f2c79a",
			hair: "#3a2a22",
			back(c, { hair }) {
				c.draw(ell(78, 48, 58, 34), hair);
				c.draw(SDF.rect(46, 70, 12, 16, 5), hair);
			},
			fringe(c, { hair }) {
				c.draw(SDF.poly([[38, 74], [66, 26], [128, 48], [122, 68], [78, 54]]), hair);
				c.draw(SDF.poly([[120, 46], [144, 54], [136, 72], [118, 66]]), hair);
			},
			detail(c) {
				c.draw(SDF.line(114, 102, 154, 100, 2), [90, 50, 35], 0.4);
				c.draw(SDF.line(118, 108, 148, 106, 2), [90, 50, 35], 0.25);
				for (const [x, y] of [[122, 152], [132, 158], [142, 154], [150, 148], [114, 146]]) {
					c.draw(SDF.circle(x, y, 1.4), [70, 45, 35], 0.35);
				}
			},
			mouth: { y0: 142, y1: 143, x1: 162 },
		});
	},

	face_babushka() {
		return face({
			skin: "#f7d7b4",
			hair: "#b8a89a",
			top(c) {
				const dome = ell(92, 36, 86, 42);
				const knot = SDF.circle(18, 160, 15);
				const tail1 = SDF.poly([[12, 168], [34, 174], [20, 190]]);
				const tail2 = SDF.poly([[8, 160], [24, 172], [6, 184]]);
				c.draw(grow(SDF.union(dome, knot, tail1, tail2), 4), INK);
				c.draw(SDF.union(dome, knot, tail1, tail2), hex("#b83a4b"));
				c.draw(SDF.line(18, 74, 170, 70, 6), hex("#8f2b3a"));
				c.draw(SDF.line(28, 60, 160, 56, 2), [255, 210, 180], 0.3);
				c.draw(SDF.circle(18, 160, 11), hex("#a33342"));
				c.draw(SDF.circle(20, 156, 4), [255, 255, 255], 0.25);
				for (let i = 0; i < 5; i++) {
					c.draw(SDF.circle(48 + i * 24, 40 + (i % 2) * 8, 3.2), [255, 220, 180], 0.35);
				}
			},
			detail(c) {
				c.draw(ell(108, 118, 14, 10), [225, 120, 110], 0.28);
				c.draw(SDF.line(112, 104, 126, 108, 2), [90, 50, 35], 0.35);
				c.draw(SDF.line(106, 96, 118, 100, 2), [90, 50, 35], 0.3);
			},
			mouth: { y0: 142, y1: 140, x1: 164, w: 4 },
		});
	},

	face_nerd() {
		return face({
			skin: "#e8f0d8",
			hair: "#4a3428",
			back(c, { hair }) {
				c.draw(ell(78, 50, 60, 36), hair);
				c.draw(SDF.poly([[24, 62], [46, 26], [64, 46], [82, 22], [102, 44], [126, 30], [128, 60], [60, 72]]), hair);
			},
			fringe(c, { hair }) {
				c.draw(SDF.poly([[38, 70], [62, 34], [92, 52], [82, 70], [110, 48], [128, 68], [120, 76], [70, 64]]), hair);
			},
			top(c) {
				c.draw(grow(SDF.ring(132, 94, 27, 4), 1.6), INK);
				c.draw(SDF.ring(132, 94, 27, 4), hex("#3b3a44"));
				c.draw(SDF.line(159, 96, 170, 106, 3.6), INK);
				c.draw(SDF.line(105, 94, 42, 116, 3.4), INK);
				c.draw(SDF.line(114, 80, 126, 76, 2), [255, 255, 255], 0.5);
			},
			detail(c) {
				for (const [x, y] of [[112, 128], [146, 128], [138, 156], [118, 158]]) {
					c.draw(SDF.circle(x, y, 2), [200, 80, 80], 0.4);
				}
				c.draw(SDF.line(112, 104, 156, 102, 1.8), [90, 50, 35], 0.4);
			},
			mouth: { y0: 144, y1: 140, x1: 160, w: 3.6 },
		});
	},

	face_dacha() {
		return face({
			skin: "#f0c49a",
			hair: "#4a3a22",
			top(c) {
				const cap = ell(92, 38, 64, 38);
				const brim = SDF.poly([[118, 62], [186, 68], [186, 80], [118, 78]]);
				c.draw(grow(SDF.union(cap, brim), 4), INK);
				c.draw(cap, hex("#3f6b3a"));
				c.draw(brim, hex("#2c4c28"));
				c.draw(SDF.line(40, 68, 146, 62, 7), hex("#2c4c28"));
				c.draw(SDF.circle(72, 46, 8), hex("#2c4c28"));
				c.draw(SDF.line(120, 70, 176, 74, 2), [180, 220, 160], 0.3);
			},
			detail(c) {
				c.draw(SDF.line(112, 104, 152, 102, 2), [90, 50, 35], 0.35);
				c.draw(SDF.line(120, 152, 150, 150, 2), [80, 70, 60], 0.4);
			},
			mouth: { y0: 142, y1: 144, x1: 162 },
		});
	},

	face_courier() {
		return face({
			skin: "#ecc59c",
			hair: "#2a2a2a",
			back(c, { hair }) {
				c.draw(ell(74, 54, 50, 30), hair);
				c.draw(SDF.rect(42, 76, 10, 16, 4), hair);
			},
			top(c) {
				const cap = ell(92, 40, 62, 36);
				const brim = SDF.poly([[116, 64], [184, 70], [184, 80], [116, 78]]);
				c.draw(grow(SDF.union(cap, brim), 4), INK);
				c.draw(cap, hex("#2f6fd0"));
				c.draw(brim, hex("#1d4a94"));
				c.draw(SDF.line(42, 66, 144, 62, 6), hex("#1d4a94"));
				c.draw(SDF.circle(74, 46, 10), hex("#ffd34a"));
				c.draw(SDF.circle(74, 46, 4.5), hex("#1d4a94"));
				c.draw(SDF.line(118, 70, 176, 74, 2), [190, 225, 255], 0.35);
			},
			detail(c) {
				c.draw(SDF.line(112, 104, 152, 102, 2), [90, 50, 35], 0.35);
				c.draw(SDF.poly([[100, 108], [108, 120], [100, 124]]), [120, 200, 255], 0.45);
			},
			mouth: { y0: 142, y1: 146, x1: 164 },
		});
	},

	face_security() {
		return face({
			skin: "#e2b98c",
			hair: "#20242c",
			back(c, { hair }) {
				c.draw(ell(78, 56, 52, 30), hair);
				c.draw(SDF.rect(42, 76, 12, 18, 4), hair);
			},
			top(c) {
				const dome = ell(92, 40, 68, 36);
				const top = SDF.rect(92, 26, 70, 12, 8);
				const visor = SDF.poly([[114, 66], [186, 72], [186, 84], [114, 80]]);
				c.draw(grow(SDF.union(dome, top, visor), 4), INK);
				c.draw(SDF.union(dome, top), hex("#20242c"));
				c.draw(visor, hex("#141820"));
				c.draw(SDF.line(30, 62, 148, 58, 7), hex("#141820"));
				c.draw(SDF.circle(70, 44, 9), hex("#d8b24a"));
				c.draw(SDF.circle(70, 44, 4), hex("#20242c"));
				c.draw(SDF.line(120, 72, 178, 78, 2), [200, 210, 230], 0.25);
			},
			brow_w: 8,
			detail(c) {
				c.draw(SDF.line(114, 104, 154, 102, 2), [90, 50, 35], 0.45);
				c.draw(SDF.line(104, 128, 118, 134, 2.4), [120, 60, 40], 0.4);
				c.draw(SDF.line(120, 154, 150, 152, 3), [80, 70, 60], 0.5);
			},
			mouth: { y0: 142, y1: 140, x1: 160, w: 4.5 },
		});
	},

	face_trainer() {
		return face({
			skin: "#e8a878",
			hair: "#2a1e18",
			back(c, { hair }) {
				c.draw(ell(76, 48, 54, 34), hair);
			},
			fringe(c, { hair }) {
				c.draw(SDF.poly([[40, 70], [60, 30], [100, 46], [96, 66], [124, 48], [128, 68], [72, 64]]), hair);
			},
			top(c) {
				const band = SDF.rect(96, 58, 78, 8, 3);
				const tail1 = SDF.poly([[18, 58], [40, 64], [30, 92]]);
				const tail2 = SDF.poly([[18, 62], [34, 72], [12, 94]]);
				c.draw(grow(SDF.union(band, tail1, tail2), 3), INK);
				c.draw(SDF.union(band, tail1, tail2), hex("#c84032"));
				c.draw(SDF.line(30, 62, 158, 56, 3), [255, 200, 160], 0.3);
			},
			brow_w: 8,
			detail(c) {
				c.draw(SDF.line(114, 104, 152, 102, 2), [90, 50, 35], 0.4);
				c.draw(SDF.poly([[102, 108], [110, 118], [102, 122]]), [120, 200, 255], 0.4);
			},
			mouth: { y0: 142, y1: 148, x1: 166 },
		});
	},

	face_uncle() {
		const gray = "#9a9088";
		return face({
			skin: "#e6c39c",
			hair: gray,
			back(c) {
				c.draw(ell(76, 50, 54, 32), hex(gray));
			},
			fringe(c) {
				c.draw(SDF.poly([[40, 70], [58, 32], [98, 48], [94, 66], [126, 50], [128, 68], [72, 64]]), hex(gray));
			},
			beard(c) {
				const beard = SDF.union(ell(126, 152, 44, 34), ell(86, 146, 30, 30), ell(156, 144, 22, 24));
				const open = ell(138, 136, 26, 13);
				const shape = SDF.sub(beard, open);
				c.draw(grow(shape, 4), INK);
				c.draw(shape, hex(gray));
				c.draw(SDF.line(124, 132, 156, 128, 6), hex(gray));
				for (const [x, y, x2, y2] of [[100, 150, 110, 164], [124, 158, 128, 172], [150, 154, 148, 168]]) {
					c.draw(SDF.line(x, y, x2, y2, 2), [120, 112, 104], 0.5);
				}
			},
			brow_w: 9,
			detail(c) {
				c.draw(SDF.line(112, 104, 152, 102, 2), [90, 50, 35], 0.4);
				c.draw(SDF.line(104, 94, 116, 96, 2), [90, 50, 35], 0.3);
				c.draw(SDF.line(108, 118, 124, 120, 2), [120, 80, 60], 0.3);
			},
			mouth: { y0: 142, y1: 140, x1: 160, color: INK },
		});
	},
};

for (const [name, make] of Object.entries(faces)) {
	make().save(path.join(OUT, name + ".png"));
}
console.log(`profile faces: ${Object.keys(faces).length}`);

if (PREVIEW) {
	fs.mkdirSync(PREVIEW, { recursive: true });
	const names = Object.keys(faces);
	const cell = W + 12;
	const cols = 4;
	const rows = Math.ceil(names.length / cols);
	const PWW = cols * cell, PHH = rows * cell;
	const sheet = Buffer.alloc(PWW * PHH * 4);
	for (let y = 0; y < PHH; y++) {
		for (let x = 0; x < PWW; x++) {
			const i = (y * PWW + x) * 4;
			const v = ((x >> 3) + (y >> 3)) % 2 ? 232 : 206;
			sheet[i] = sheet[i + 1] = sheet[i + 2] = v;
			sheet[i + 3] = 255;
		}
	}
	names.forEach((name, n) => {
		const img = decode(path.join(OUT, name + ".png"));
		const ox = (n % cols) * cell + 6;
		const oy = Math.floor(n / cols) * cell + 6;
		for (let y = 0; y < img.h; y++) {
			for (let x = 0; x < img.w; x++) {
				const s = (y * img.w + x) * 4;
				const a = img.data[s + 3] / 255;
				if (a <= 0) continue;
				const d = ((oy + y) * PWW + ox + x) * 4;
				for (let k = 0; k < 3; k++) {
					sheet[d + k] = Math.round(img.data[s + k] * a + sheet[d + k] * (1 - a));
				}
			}
		}
	});
	write(path.join(PREVIEW, "faces.png"), PWW, PHH, sheet);
	console.log("preview:", path.join(PREVIEW, "faces.png"));
}
