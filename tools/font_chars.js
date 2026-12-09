#!/usr/bin/env node
// Rebuild the Defold .font extra_characters from every string in the locales,
// and verify the TTF actually has those glyphs. No dependencies.
//
//   node tools/font_chars.js
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const LOCALES = path.join(ROOT, "game", "data", "locales");
const FONT = path.join(ROOT, "assets", "fonts", "game_font.font");
const TTF = path.join(ROOT, "assets", "fonts", "game_font.ttf");

function u16(b, o) { return b.readUInt16BE(o); }
function u32(b, o) { return b.readUInt32BE(o); }

function readTtfCmap(file) {
	const b = fs.readFileSync(file);
	const numTables = u16(b, 4);
	let cmap = null;
	for (let i = 0; i < numTables; i++) {
		const o = 12 + i * 16;
		if (b.toString("ascii", o, o + 4) === "cmap") {
			cmap = { off: u32(b, o + 8), len: u32(b, o + 12) };
			break;
		}
	}
	if (!cmap) throw new Error("no cmap table in " + file);
	const base = cmap.off;
	const n = u16(b, base + 2);
	const subs = [];
	for (let i = 0; i < n; i++) {
		const r = base + 4 + i * 8;
		const off = base + u32(b, r + 4);
		subs.push({ off, format: u16(b, off) });
	}
	const sub = subs.find((s) => s.format === 12) || subs.find((s) => s.format === 4);
	if (!sub) throw new Error("no usable cmap subtable in " + file);
	const set = new Set();
	const t = sub.off;
	if (sub.format === 12) {
		const groups = u32(b, t + 12);
		for (let i = 0; i < groups; i++) {
			const g = t + 16 + i * 12;
			for (let c = u32(b, g), end = u32(b, g + 4); c <= end; c++) set.add(c);
		}
	} else {
		const segX2 = u16(b, t + 6);
		const endPos = t + 14;
		const startPos = endPos + segX2 + 2;
		const deltaPos = startPos + segX2;
		const rangePos = deltaPos + segX2;
		for (let i = 0; i < segX2 / 2; i++) {
			const start = u16(b, startPos + i * 2), end = u16(b, endPos + i * 2);
			const delta = b.readInt16BE(deltaPos + i * 2);
			const ro = u16(b, rangePos + i * 2);
			for (let c = start; c <= end; c++) {
				let gid;
				if (ro === 0) gid = (c + delta) & 0xffff;
				else {
					const addr = rangePos + i * 2 + ro + 2 * (c - start);
					if (addr + 1 >= b.length) continue;
					gid = u16(b, addr);
					if (gid !== 0) gid = (gid + delta) & 0xffff;
				}
				if (gid !== 0) set.add(c);
			}
		}
	}
	return set;
}

function unescapeLua(s) {
	return s.replace(/\\(x[0-9a-fA-F]{2}|u\{[0-9a-fA-F]+\}|\d{1,3}|.)/g, (all, esc) => {
		if (esc[0] === "x") return String.fromCharCode(parseInt(esc.slice(1), 16));
		if (esc.startsWith("u{")) return String.fromCodePoint(parseInt(esc.slice(2, -1), 16));
		if (/^\d+$/.test(esc)) return String.fromCharCode(parseInt(esc, 10));
		return { n: "\n", r: "\r", t: "\t", "\\": "\\", '"': '"', "'": "'" }[esc] ?? esc;
	});
}

const chars = new Set();
const files = fs.readdirSync(LOCALES).filter((f) => f.endsWith(".lua")).sort();
for (const file of files) {
	const src = fs.readFileSync(path.join(LOCALES, file), "utf8");
	for (const m of src.matchAll(/"((?:\\.|[^"\\])*)"/g)) {
		for (const ch of unescapeLua(m[1])) {
			if (ch.codePointAt(0) > 127) chars.add(ch);
		}
	}
}

const ttf = readTtfCmap(TTF);
const missing = [...chars].filter((ch) => !ttf.has(ch.codePointAt(0)));
const sorted = [...chars].sort((a, b) => a.codePointAt(0) - b.codePointAt(0));

let font = fs.readFileSync(FONT, "utf8");
const escaped = sorted.map((ch) => {
	const bytes = Buffer.from(ch, "utf8");
	return [...bytes].map((b) => "\\" + b.toString(8).padStart(3, "0")).join("");
}).join("");
font = font.replace(/extra_characters:\s*"[\s\S]*?"/, 'extra_characters: "' + escaped + '"');
fs.writeFileSync(FONT, font, "utf8");

console.log("locales:", files.length, "files");
console.log("extra chars:", sorted.length, sorted.join(""));
console.log("TTF glyphs:", ttf.size);
if (missing.length) {
	console.log("MISSING IN TTF:", missing.join(" "), missing.map((c) => "U+" + c.codePointAt(0).toString(16).toUpperCase()).join(" "));
	process.exitCode = 1;
} else {
	console.log("OK: TTF covers every non-ASCII locale character");
}
