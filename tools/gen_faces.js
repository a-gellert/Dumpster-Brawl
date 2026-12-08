#!/usr/bin/env node
// Procedural 128x128 faces for Dumpster Brawl. No external assets.
const fs = require("fs");
const path = require("path");
const { Canvas, SDF, hex } = require("./png");

const OUT = path.resolve(__dirname, "..", "assets", "gen", "faces");
fs.mkdirSync(OUT, { recursive: true });

const SKIN = hex("#ffd7a8");
const INK = hex("#241a24");
const WHITE = hex("#fff8ee");
const HAIR = hex("#3a2a22");

function face(id, skin, hair, accessor) {
	const c = new Canvas(128, 128);
	c.draw(SDF.circle(64, 64, 54), INK);
	if (hair) c.draw(SDF.circle(64, 40, 45), hair);
	c.draw(SDF.circle(64, 66, 50), skin);
	// ears
	c.draw(SDF.circle(30, 68, 9), skin);
	c.draw(SDF.circle(98, 68, 9), skin);
	// eyes
	c.draw(SDF.circle(45, 58, 10), WHITE);
	c.draw(SDF.circle(83, 58, 10), WHITE);
	c.draw(SDF.circle(47, 60, 5), INK);
	c.draw(SDF.circle(85, 60, 5), INK);
	c.draw(SDF.circle(49, 58, 2), WHITE);
	c.draw(SDF.circle(87, 58, 2), WHITE);
	// brows
	c.draw(SDF.line(34, 44, 55, 42, 4), INK);
	c.draw(SDF.line(73, 42, 94, 44, 4), INK);
	// mouth
	c.draw(SDF.line(52, 87, 76, 87, 4), INK);
	c.draw(SDF.line(52, 87, 56, 83, 3), INK);
	c.draw(SDF.line(76, 87, 72, 83, 3), INK);
	if (accessor) accessor(c);
	c.save(path.join(OUT, "face_" + id + ".png"));
}

face("office", SKIN, HAIR, () => {});
face("babushka", hex("#ffe0bd"), null, (c) => {
	c.draw(SDF.ring(64, 46, 54, 14), hex("#b83a4b"));
	c.draw(SDF.circle(20, 58, 12), hex("#b83a4b"));
	c.draw(SDF.line(20, 58, 8, 84, 10), hex("#b83a4b"));
});
face("nerd", hex("#e8f5dc"), hex("#4a3428"), (c) => {
	c.draw(SDF.ring(45, 58, 12, 3), INK);
	c.draw(SDF.ring(83, 58, 12, 3), INK);
	c.draw(SDF.line(57, 58, 71, 58, 3), INK);
});
face("dacha", hex("#f6d6a8"), hex("#5a4a2a"), (c) => {
	c.draw(SDF.rect(64, 22, 48, 15, 5), hex("#3f6b3a"));
	c.draw(SDF.rect(64, 38, 58, 7, 3), hex("#2c4c28"));
});
face("courier", hex("#f2d2a8"), hex("#2a2a2a"), (c) => {
	c.draw(SDF.rect(64, 22, 46, 14, 5), hex("#2f6fd0"));
	c.draw(SDF.rect(64, 38, 56, 6, 3), hex("#1d4a94"));
	c.draw(SDF.circle(64, 22, 6), hex("#ffd34a"));
});
face("security", hex("#e8c89a"), hex("#20242c"), (c) => {
	c.draw(SDF.rect(64, 22, 46, 14, 5), hex("#20242c"));
	c.draw(SDF.rect(64, 38, 56, 6, 3), hex("#141820"));
	c.draw(SDF.circle(64, 20, 7), hex("#d8b24a"));
});
face("trainer", hex("#f0b080"), hex("#2a1e18"), (c) => {
	c.draw(SDF.rect(64, 34, 50, 10, 3), hex("#c84032"));
});
face("uncle", hex("#e8c8a0"), hex("#8a8078"), (c) => {
	c.draw(SDF.rect(64, 92, 36, 18, 8), hex("#9a9088"));
	c.draw(SDF.rect(64, 78, 30, 6, 3), hex("#9a9088"));
	c.draw(SDF.line(52, 87, 76, 87, 4), INK);
	c.draw(SDF.line(52, 87, 56, 83, 3), INK);
	c.draw(SDF.line(76, 87, 72, 83, 3), INK);
});

console.log("faces:", fs.readdirSync(OUT).length);
