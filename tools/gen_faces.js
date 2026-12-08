#!/usr/bin/env node
// Procedural 128x128 PROFILE faces for Dumpster Brawl. Faces look right; the game flips them for P2.
const fs = require("fs");
const path = require("path");
const { Canvas, SDF, hex } = require("./png");

const OUT = path.resolve(__dirname, "..", "assets", "gen", "faces");
fs.mkdirSync(OUT, { recursive: true });

const INK = hex("#241a24");
const WHITE = hex("#fff8ee");
const HAIR = hex("#3a2a22");

function face(id, skin, hair, accessor) {
	const c = new Canvas(128, 128);
	// outline
	c.draw(SDF.circle(60, 64, 54), INK);
	if (hair) c.draw(SDF.circle(52, 40, 45), hair);
	c.draw(SDF.circle(60, 66, 50), skin);
	// ear
	c.draw(SDF.circle(18, 66, 10), INK);
	c.draw(SDF.circle(18, 66, 7), skin);
	c.draw(SDF.ring(18, 66, 4, 2), INK);
	// nose (profile, pointing right)
	c.draw(SDF.poly([[100, 54], [119, 68], [100, 82]]), INK);
	c.draw(SDF.poly([[103, 58], [115, 68], [103, 78]]), skin);
	// eye
	c.draw(SDF.circle(84, 56, 10), WHITE);
	c.draw(SDF.circle(88, 58, 5), INK);
	c.draw(SDF.circle(90, 56, 2), WHITE);
	// brow
	c.draw(SDF.line(70, 42, 99, 42, 4), INK);
	// mouth
	c.draw(SDF.line(84, 88, 105, 88, 4), INK);
	c.draw(SDF.line(84, 88, 88, 84, 3), INK);
	if (accessor) accessor(c);
	c.save(path.join(OUT, "face_" + id + ".png"));
}

face("office", hex("#ffd7a8"), HAIR, () => {});
face("babushka", hex("#ffe0bd"), null, (c) => {
	c.draw(SDF.ring(60, 46, 54, 14), hex("#b83a4b"));
	c.draw(SDF.circle(14, 82, 12), hex("#b83a4b"));
	c.draw(SDF.line(14, 82, 4, 108, 10), hex("#b83a4b"));
});
face("nerd", hex("#e8f5dc"), hex("#4a3428"), (c) => {
	c.draw(SDF.ring(84, 56, 12, 3), INK);
	c.draw(SDF.line(96, 56, 104, 60, 3), INK);
});
face("dacha", hex("#f6d6a8"), hex("#5a4a2a"), (c) => {
	c.draw(SDF.rect(60, 22, 46, 14, 5), hex("#3f6b3a"));
	c.draw(SDF.rect(98, 37, 26, 7, 3), hex("#2c4c28"));
});
face("courier", hex("#f2d2a8"), hex("#2a2a2a"), (c) => {
	c.draw(SDF.rect(60, 22, 44, 14, 5), hex("#2f6fd0"));
	c.draw(SDF.rect(98, 37, 26, 6, 3), hex("#1d4a94"));
	c.draw(SDF.circle(60, 22, 6), hex("#ffd34a"));
});
face("security", hex("#e8c89a"), hex("#20242c"), (c) => {
	c.draw(SDF.rect(60, 22, 44, 14, 5), hex("#20242c"));
	c.draw(SDF.rect(98, 37, 26, 6, 3), hex("#141820"));
	c.draw(SDF.circle(60, 20, 7), hex("#d8b24a"));
});
face("trainer", hex("#f0b080"), hex("#2a1e18"), (c) => {
	c.draw(SDF.rect(60, 34, 50, 10, 3), hex("#c84032"));
});
face("uncle", hex("#e8c8a0"), hex("#8a8078"), (c) => {
	c.draw(SDF.rect(68, 96, 34, 18, 8), hex("#9a9088"));
	c.draw(SDF.rect(74, 84, 26, 6, 3), hex("#9a9088"));
	c.draw(SDF.line(84, 88, 105, 88, 4), INK);
	c.draw(SDF.line(84, 88, 88, 84, 3), INK);
});

console.log("profile faces:", fs.readdirSync(OUT).length);
