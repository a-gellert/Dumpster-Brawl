#!/usr/bin/env node
// Procedural scene + UI textures for Dumpster Brawl. Everything is white or grey
// so the arena palette tints it in the GUI; one texture serves all six arenas.
//
//   node tools/gen_scene.js [--preview captures/scene]
//
// Deterministic: a seeded Park-Miller RNG, same input -> same bytes.
"use strict";

const fs = require("fs");
const path = require("path");
const { Canvas, SDF, write, decode } = require("./png");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "assets", "gen", "scene");
const ATLAS = path.join(ROOT, "assets", "atlas");
const args = process.argv.slice(2);
const flag = (name) => {
	const i = args.indexOf(name);
	return i >= 0 ? args[i + 1] : null;
};
const PREVIEW = flag("--preview");
fs.mkdirSync(OUT, { recursive: true });

// ---------------------------------------------------------------- helpers
function rng(seed) {
	let s = seed % 2147483647;
	if (s <= 0) s += 2147483646;
	return () => {
		s = (s * 16807) % 2147483647;
		return s / 2147483647;
	};
}
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => {
	const t = clamp01((v - a) / (b - a));
	return t * t * (3 - 2 * t);
};
const ellipse = (cx, cy, rx, ry) => (x, y) =>
	(Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * Math.min(rx, ry);

// Per-pixel image: fn(x, y) -> [r, g, b, a] with a in 0..1.
function image(w, h, fn) {
	const data = Buffer.alloc(w * h * 4);
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const [r, g, b, a] = fn(x + 0.5, y + 0.5);
			const i = (y * w + x) * 4;
			data[i] = Math.round(Math.max(0, Math.min(255, r)));
			data[i + 1] = Math.round(Math.max(0, Math.min(255, g)));
			data[i + 2] = Math.round(Math.max(0, Math.min(255, b)));
			data[i + 3] = Math.round(clamp01(a) * 255);
		}
	}
	return { w, h, data };
}
function save(name, img) {
	write(path.join(OUT, name + ".png"), img.w, img.h, img.data);
}
function saveCanvas(name, c) {
	c.save(path.join(OUT, name + ".png"));
}

// Periodic value noise: wraps every `period` px horizontally (tiles seamlessly).
function noise1(seed, period, cell) {
	const n = Math.max(1, Math.round(period / cell));
	const r = rng(seed);
	const grid = [];
	for (let j = 0; j < 64; j++) {
		const row = [];
		for (let i = 0; i < n; i++) row.push(r());
		grid.push(row);
	}
	return (x, y) => {
		const gx = (x / period) * n, gy = y / cell;
		const i0 = Math.floor(gx), j0 = Math.floor(gy);
		const fx = gx - i0, fy = gy - j0;
		const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
		const g = (i, j) => grid[((j % 64) + 64) % 64][((i % n) + n) % n];
		const a = g(i0, j0) + (g(i0 + 1, j0) - g(i0, j0)) * ux;
		const b = g(i0, j0 + 1) + (g(i0 + 1, j0 + 1) - g(i0, j0 + 1)) * ux;
		return a + (b - a) * uy;
	};
}

const NAMES = [];
const add = (name) => NAMES.push(name);

// ---------------------------------------------------------------- soft shapes
// Vertical gradient: transparent at the top, opaque at the bottom.
save("grad", image(8, 256, (x, y) => [255, 255, 255, smooth(0, 256, y)]));
add("grad");

// Radial glow: lamp light, moon halo, contact shadows.
save("glow", image(128, 128, (x, y) => {
	const d = Math.hypot(x - 64, y - 64) / 64;
	return [255, 255, 255, d >= 1 ? 0 : Math.pow(1 - d, 2.2)];
}));
add("glow");

// Screen vignette: black, transparent in the middle.
save("vignette", image(320, 180, (x, y) => {
	const d = Math.hypot((x - 160) / 160, (y - 90) / 90);
	return [0, 0, 0, 0.62 * Math.pow(smooth(0.55, 1.45, d), 1.3)];
}));
add("vignette");

// Light cone under a street lamp: narrow at the top, fades downward.
save("cone", image(128, 256, (x, y) => {
	const t = y / 256;
	const half = 10 + t * 54;
	const edge = 1 - smooth(half - 12, half, Math.abs(x - 64));
	return [255, 255, 255, edge * (1 - t * 0.85) * 0.9];
}));
add("cone");

// Four-point sparkle star.
{
	const c = new Canvas(32, 32);
	c.draw(SDF.union(SDF.line(16, 3, 16, 29, 2.4), SDF.line(3, 16, 29, 16, 2.4)), [255, 255, 255], 0.55);
	c.draw(SDF.circle(16, 16, 4), [255, 255, 255]);
	saveCanvas("star", c);
	add("star");
}

// Moon with soft craters.
{
	const c = new Canvas(128, 128);
	c.draw(SDF.circle(64, 64, 54), [250, 248, 236]);
	c.draw(SDF.sub(SDF.circle(64, 64, 54), SDF.circle(52, 54, 50)), [205, 205, 196], 0.55);
	for (const [x, y, r] of [[46, 50, 10], [80, 44, 7], [74, 80, 12], [44, 84, 6], [92, 66, 5]]) {
		c.draw(SDF.circle(x, y, r), [214, 212, 200], 0.6);
		c.draw(SDF.sub(SDF.circle(x, y, r), SDF.circle(x + 2, y + 2, r)), [255, 255, 250], 0.5);
	}
	saveCanvas("moon", c);
	add("moon");
}

// ---------------------------------------------------------------- ground
// 400x200, seamless horizontally. Lighter lip at the top, pebbles, darker depth.
{
	const W = 400, H = 200;
	const big = noise1(11, W, 50);
	const fine = noise1(23, W, 9);
	const strata = noise1(37, W, 25);
	const img = image(W, H, (x, y) => {
		let v = 214 + (big(x, y) - 0.5) * 30 + (fine(x, y) - 0.5) * 18;
		v += Math.sin((y + strata(x, y) * 26) * 0.21) * 5;
		v *= 1 - smooth(20, H, y) * 0.42;
		if (y < 12) v = 248 - y * 2;
		else if (y < 18) v -= (18 - y) * 6;
		return [v, v, v, 1];
	});
	// pebbles and cracks
	const c = { w: W, h: H, data: img.data };
	const r = rng(91);
	const stamp = (sd, color, alpha) => {
		for (let y = 0; y < H; y++) {
			for (let x = 0; x < W; x++) {
				const d = Math.min(sd(x + 0.5, y + 0.5), sd(x + 0.5 - W, y + 0.5), sd(x + 0.5 + W, y + 0.5));
				const cov = clamp01(0.5 - d) * alpha;
				if (cov <= 0) continue;
				const i = (y * W + x) * 4;
				for (let k = 0; k < 3; k++) c.data[i + k] = Math.round(color * cov + c.data[i + k] * (1 - cov));
			}
		}
	};
	for (let i = 0; i < 34; i++) {
		const x = r() * W, y = 26 + r() * (H - 36), rx = 2.5 + r() * 6, ry = rx * (0.5 + r() * 0.3);
		stamp(ellipse(x, y + 1.5, rx, ry), 120, 0.35);
		stamp(ellipse(x, y, rx, ry), 238, 0.55);
	}
	for (let i = 0; i < 6; i++) {
		const x = r() * W, y = 30 + r() * (H - 60);
		stamp(SDF.line(x, y, x + 14 + r() * 20, y + (r() - 0.5) * 10, 1.2), 110, 0.45);
	}
	save("ground", img);
	add("ground");
}

// Indoor floor 400x200, seamless: plank rows, staggered joints, light top edge.
{
	const W = 400, H = 200;
	const grain = noise1(41, W, 7);
	const r = rng(29);
	const rows = [];
	for (let y = 18, i = 0; y < H; y += 30, i++) {
		const joints = [];
		const off = r() * 140;
		for (let x = off; x < off + W; x += 130 + r() * 60) joints.push(x % W);
		rows.push({ y, joints, tone: (r() - 0.5) * 18 });
	}
	save("planks", image(W, H, (x, y) => {
		if (y < 12) return [248 - y * 2, 248 - y * 2, 248 - y * 2, 1];
		if (y < 18) return [176, 176, 176, 1];
		const row = rows[Math.min(rows.length - 1, Math.floor((y - 18) / 30))];
		let v = 214 + row.tone + (grain(x, y * 0.25) - 0.5) * 16;
		const ly = (y - 18) % 30;
		if (ly < 2) v = 150;
		else if (ly < 4) v += 18;
		for (const jx of row.joints) {
			if (Math.abs(x - jx) < 1.2 && ly >= 2) v = 160;
		}
		v *= 1 - smooth(20, H, y) * 0.35;
		return [v, v, v, 1];
	}));
	add("planks");
}

// Grass fringe strip 400x48, seamless, blades grow from the bottom.
{
	const W = 400, H = 48;
	const c = new Canvas(W, H);
	const r = rng(57);
	c.draw(SDF.rect(W / 2, H - 6, W / 2 + 2, 6, 0), [170, 170, 170]);
	const blades = [];
	for (let i = 0; i < 150; i++) {
		const x = r() * W, h = 12 + r() * 30, lean = (r() - 0.5) * 12;
		blades.push([x, h, lean, 150 + r() * 105]);
	}
	blades.sort((a, b) => b[1] - a[1]);
	for (const [x, h, lean, v] of blades) {
		for (const ox of [-W, 0, W]) {
			c.draw(SDF.poly([[x + ox - 3, H], [x + ox + 3, H], [x + ox + lean, H - h]]), [v, v, v]);
		}
	}
	saveCanvas("grass", c);
	add("grass");
}

// Hedge / bushes silhouette strip 400x120, seamless.
{
	const W = 400, H = 120;
	const c = new Canvas(W, H);
	const r = rng(73);
	const blobs = [];
	for (let i = 0; i < 16; i++) blobs.push([i * 25 + r() * 12, 56 + r() * 26, 24 + r() * 18]);
	const shape = SDF.union(
		SDF.rect(W / 2, H - 20, W / 2 + 4, 20, 0),
		...blobs.flatMap(([x, y, rad]) => [SDF.circle(x, y, rad), SDF.circle(x - W, y, rad), SDF.circle(x + W, y, rad)]),
	);
	c.draw(shape, [190, 190, 190]);
	const lit = SDF.union(...blobs.flatMap(([x, y, rad]) => [SDF.circle(x - 5, y - 7, rad * 0.72), SDF.circle(x - 5 + W, y - 7, rad * 0.72), SDF.circle(x - 5 - W, y - 7, rad * 0.72)]));
	c.draw((x, y) => Math.max(shape(x, y), lit(x, y)), [255, 255, 255], 0.55);
	saveCanvas("hedge", c);
	add("hedge");
}

// Water surface strip 128x32: bright wave crests on transparent.
{
	const c = new Canvas(128, 32);
	for (let i = 0; i < 3; i++) {
		const y = 6 + i * 10, ph = i * 1.7;
		for (let x = 0; x < 128; x += 2) {
			const yy = y + Math.sin((x / 128) * Math.PI * 4 + ph) * 2.5;
			c.draw(SDF.circle(x, yy, 1.3), [255, 255, 255], 0.5 - i * 0.12);
		}
	}
	saveCanvas("wave", c);
	add("wave");
}

// Street lamp, 96x400: pole, arm and head. Light comes from separate glow nodes.
{
	const c = new Canvas(96, 400);
	const pole = SDF.union(
		SDF.rect(30, 220, 6, 180, 2),
		SDF.rect(30, 392, 14, 8, 3),
		SDF.line(30, 48, 40, 26, 6),
		SDF.line(40, 26, 66, 24, 6),
	);
	c.draw((x, y) => pole(x, y) - 2.2, [40, 40, 40]);
	c.draw(pole, [190, 190, 190]);
	const head = SDF.poly([[54, 22], [82, 22], [78, 38], [58, 38]]);
	c.draw((x, y) => head(x, y) - 2.2, [40, 40, 40]);
	c.draw(head, [210, 210, 210]);
	c.draw(SDF.rect(68, 40, 9, 3, 2), [255, 255, 255]);
	c.draw(SDF.rect(27, 220, 2, 170, 1), [255, 255, 255], 0.3);
	saveCanvas("lamp", c);
	add("lamp");
}

// ---------------------------------------------------------------- indoor walls
// Kitchen tiles: 256x256 = 4x4 tiles with grout and a glossy corner.
{
	const c = new Canvas(256, 256);
	c.draw(SDF.rect(128, 128, 128, 128, 0), [204, 204, 204]);
	for (let j = 0; j < 4; j++) {
		for (let i = 0; i < 4; i++) {
			const cx = i * 64 + 32, cy = j * 64 + 32;
			c.draw(SDF.rect(cx, cy, 30, 30, 4), [232, 232, 232]);
			c.draw(SDF.rect(cx - 8, cy - 8, 16, 16, 6), [255, 255, 255], 0.18);
		}
	}
	saveCanvas("tiles", c);
	add("tiles");
}

// Office wall: two tall panels with a bevel, 256x256.
{
	const c = new Canvas(256, 256);
	c.draw(SDF.rect(128, 128, 128, 128, 0), [210, 210, 210]);
	for (const cx of [64, 192]) {
		c.draw(SDF.rect(cx, 128, 52, 112, 4), [182, 182, 182]);
		c.draw(SDF.rect(cx + 2, 130, 50, 110, 4), [228, 228, 228]);
		c.draw(SDF.rect(cx, 128, 48, 108, 3), [206, 206, 206]);
	}
	saveCanvas("panel", c);
	add("panel");
}

// Window frame with a see-through glass area (the sky node shows behind it).
{
	const c = new Canvas(256, 200);
	const outer = SDF.rect(128, 100, 124, 96, 6);
	const glass = SDF.union(SDF.rect(70, 100, 50, 80, 2), SDF.rect(186, 100, 50, 80, 2));
	c.draw((x, y) => Math.max(outer(x, y), -glass(x, y)), [230, 230, 230]);
	c.draw((x, y) => Math.max(SDF.rect(128, 190, 124, 6, 3)(x, y), -glass(x, y)), [255, 255, 255], 0.6);
	c.draw((x, y) => Math.max(SDF.rect(128, 100, 6, 92, 2)(x, y), -glass(x, y)), [200, 200, 200], 0.6);
	c.draw(SDF.line(34, 40, 60, 24, 4), [255, 255, 255], 0.22);
	c.draw(SDF.line(150, 40, 176, 24, 4), [255, 255, 255], 0.22);
	saveCanvas("window", c);
	add("window");
}

// ---------------------------------------------------------------- hit FX
// Comic impact burst: irregular spiky star with a dark rim and a bright core.
{
	const c = new Canvas(160, 160);
	const r = rng(13);
	const pts = [];
	const n = 11;
	for (let i = 0; i < n * 2; i++) {
		const a = -Math.PI / 2 + (i * Math.PI) / n;
		const rad = i % 2 === 0 ? 62 + r() * 14 : 30 + r() * 8;
		pts.push([80 + Math.cos(a) * rad, 80 + Math.sin(a) * rad]);
	}
	const star = SDF.poly(pts);
	c.draw((x, y) => star(x, y) - 3, [70, 70, 70]);
	c.draw(star, [214, 214, 214]);
	const inner = SDF.poly(pts.map(([x, y]) => [80 + (x - 80) * 0.55, 80 + (y - 80) * 0.55]));
	c.draw(inner, [255, 255, 255]);
	saveCanvas("burst", c);
	add("burst");
}
// Shock ring.
save("ring", image(128, 128, (x, y) => {
	const d = Math.abs(Math.hypot(x - 64, y - 64) - 54);
	return [255, 255, 255, clamp01(1 - d / 7) * (1 - smooth(0, 7, d) * 0.4)];
}));
add("ring");
// Dust puff: three soft lumps.
save("puff", image(64, 64, (x, y) => {
	const lumps = [[26, 38, 18], [40, 34, 16], [33, 26, 14]];
	let a = 0;
	for (const [cx, cy, rad] of lumps) a = Math.max(a, 1 - smooth(rad * 0.55, rad, Math.hypot(x - cx, y - cy)));
	return [255, 255, 255, a * 0.9];
}));
add("puff");
// Spark streak, long axis along x.
{
	const c = new Canvas(64, 16);
	c.draw(SDF.poly([[2, 8], [40, 3], [62, 8], [40, 13]]), [255, 255, 255]);
	saveCanvas("spark", c);
	add("spark");
}
// Sweat drop, tip up.
{
	const c = new Canvas(32, 44);
	const drop = SDF.union(SDF.circle(16, 28, 12), SDF.poly([[16, 2], [26, 24], [6, 24]]));
	c.draw((x, y) => drop(x, y) - 1.6, [60, 90, 120]);
	c.draw(drop, [255, 255, 255]);
	c.draw(SDF.circle(12, 28, 4), [255, 255, 255], 0.9);
	saveCanvas("drop", c);
	add("drop");
}

// ---------------------------------------------------------------- UI
// 9-slice button 64x64: rounded, lighter top, darker bevel at the bottom.
{
	const sd = SDF.rect(32, 32, 30, 30, 14);
	const img = image(64, 64, (x, y) => {
		const d = sd(x, y);
		const a = clamp01(0.5 - d);
		let v = 252 - smooth(8, 62, y) * 26;
		if (y > 50) v -= (y - 50) * 4.5;
		if (y < 14 && d > -4) v = 255;
		return [v, v, v, a];
	});
	save("btn", img);
	add("btn");
}
// Pill for bars and tracks: 48x16, radius 8; 9-slice left/right 8, stretches to any width.
{
	const sd = SDF.rect(24, 8, 23, 7, 7);
	save("pill", image(48, 16, (x, y) => [255, 255, 255, clamp01(0.5 - sd(x, y))]));
	add("pill");
}
// Plain rounded fill for outlines, shadows and panels.
{
	const sd = SDF.rect(32, 32, 30, 30, 14);
	save("round", image(64, 64, (x, y) => [255, 255, 255, clamp01(0.5 - sd(x, y))]));
	add("round");
}

// ---------------------------------------------------------------- atlas
// Margin + extruded borders: stretched gradients must not sample their atlas neighbours.
const body = NAMES.map((n) => `images {\n  image: "/assets/gen/scene/${n}.png"\n}\n`).join("")
	+ "margin: 2\nextrude_borders: 2\n";
fs.writeFileSync(path.join(ATLAS, "scene.atlas"), body, "utf8");

// ---------------------------------------------------------------- preview
if (PREVIEW) {
	fs.mkdirSync(PREVIEW, { recursive: true });
	const cell = 420, cols = 4, rows = Math.ceil(NAMES.length / cols);
	const W = cols * cell, H = rows * cell;
	const sheet = Buffer.alloc(W * H * 4);
	for (let y = 0; y < H; y++) {
		for (let x = 0; x < W; x++) {
			const i = (y * W + x) * 4;
			const v = ((x >> 4) + (y >> 4)) % 2 ? 70 : 52;
			sheet[i] = v; sheet[i + 1] = v; sheet[i + 2] = v + 12; sheet[i + 3] = 255;
		}
	}
	NAMES.forEach((name, n) => {
		const img = decode(path.join(OUT, name + ".png"));
		const ox = (n % cols) * cell + Math.max(0, Math.floor((cell - img.w) / 2));
		const oy = Math.floor(n / cols) * cell + Math.max(0, Math.floor((cell - img.h) / 2));
		for (let y = 0; y < Math.min(img.h, cell); y++) {
			for (let x = 0; x < Math.min(img.w, cell); x++) {
				const s = (y * img.w + x) * 4;
				const a = img.data[s + 3] / 255;
				if (a <= 0) continue;
				const d = ((oy + y) * W + ox + x) * 4;
				for (let k = 0; k < 3; k++) sheet[d + k] = Math.round(img.data[s + k] * a + sheet[d + k] * (1 - a));
			}
		}
	});
	write(path.join(PREVIEW, "scene.png"), W, H, sheet);
}

console.log(`scene: ${NAMES.length} textures -> assets/gen/scene, atlas scene.atlas`);
