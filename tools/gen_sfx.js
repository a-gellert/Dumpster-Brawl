#!/usr/bin/env node
// Procedural sound effects for Dumpster Brawl: 16 kHz mono 16-bit WAV, no samples,
// no dependencies. Writes assets/sfx/<name>.wav + .sound and rebuilds main/audio.go.
//
//   node tools/gen_sfx.js [--report]
//
// Deterministic: seeded noise, same input -> same bytes.
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "assets", "sfx");
const GO = path.join(ROOT, "main", "audio.go");
// 16 kHz: every partial here stays below 7 kHz, and the bundle must stay under 5 MB.
const SR = 16000;
const TAU = Math.PI * 2;
fs.mkdirSync(OUT, { recursive: true });

// ---------------------------------------------------------------- DSP helpers
function rng(seed) {
	let s = seed % 2147483647;
	if (s <= 0) s += 2147483646;
	return () => {
		s = (s * 16807) % 2147483647;
		return (s / 2147483647) * 2 - 1;
	};
}
const buf = (sec) => new Float32Array(Math.round(sec * SR));
const exp = (t, k) => Math.exp(-t * k);

// Sine with a pitch glide f0 -> f1 (exponential, over `glide` seconds).
function tone(out, { t0 = 0, dur, f0, f1 = f0, glide = dur, amp = 1, decay = 0, attack = 0.002, shape = "sine", vib = 0, vibHz = 6 }) {
	let ph = 0;
	const i0 = Math.round(t0 * SR), n = Math.round(dur * SR);
	for (let i = 0; i < n && i0 + i < out.length; i++) {
		const t = i / SR;
		const k = Math.min(1, t / glide);
		const f = f0 * Math.pow(f1 / f0, k) * (1 + vib * Math.sin(TAU * vibHz * t));
		ph += (TAU * f) / SR;
		let v;
		if (shape === "tri") v = (2 / Math.PI) * Math.asin(Math.sin(ph));
		else if (shape === "saw") v = ((ph / Math.PI) % 2) - 1;
		else if (shape === "square") v = Math.tanh(Math.sin(ph) * 3);
		else v = Math.sin(ph);
		const env = Math.min(1, t / attack) * exp(t, decay) * (i > n - 40 ? (n - i) / 40 : 1);
		out[i0 + i] += v * env * amp;
	}
}

// Filtered noise burst. lp/hp in Hz (null = off); lp may glide lp -> lp1.
function noise(out, { t0 = 0, dur, amp = 1, decay = 0, attack = 0.001, lp = null, lp1 = null, hp = null, seed = 1, shape = null }) {
	const r = rng(seed);
	const i0 = Math.round(t0 * SR), n = Math.round(dur * SR);
	let y1 = 0, y2 = 0, h = 0;
	for (let i = 0; i < n && i0 + i < out.length; i++) {
		const t = i / SR;
		let x = r();
		if (lp) {
			const fc = lp1 ? lp * Math.pow(lp1 / lp, t / dur) : lp;
			const a = 1 - Math.exp((-TAU * fc) / SR);
			y1 += a * (x - y1);
			y2 += a * (y1 - y2);
			x = y2 * 1.6;
		}
		if (hp) {
			const a = 1 - Math.exp((-TAU * hp) / SR);
			h += a * (x - h);
			x = x - h;
		}
		const env = shape ? shape(t / dur) : Math.min(1, t / attack) * exp(t, decay);
		out[i0 + i] += x * env * amp * (i > n - 40 ? (n - i) / 40 : 1);
	}
}

// Inharmonic struck partials: bells, clangs, glass.
function strike(out, { t0 = 0, dur, f, ratios, decays, amps, amp = 1 }) {
	ratios.forEach((r, k) => tone(out, { t0, dur, f0: f * r, amp: amp * amps[k], decay: decays[k], attack: 0.001 }));
}

// Small Schroeder-style room: three feedback combs, mixed in.
function room(out, mix = 0.2, size = 1) {
	const delays = [0.0297, 0.0371, 0.0411].map((d) => Math.round(d * size * SR));
	const wet = new Float32Array(out.length);
	for (const d of delays) {
		const line = new Float32Array(out.length);
		for (let i = 0; i < out.length; i++) {
			line[i] = out[i] + (i >= d ? line[i - d] * 0.72 : 0);
			wet[i] += line[i] / delays.length;
		}
	}
	for (let i = 0; i < out.length; i++) out[i] = out[i] * (1 - mix) + wet[i] * mix;
}

function finish(out, peak) {
	let m = 0;
	for (const v of out) m = Math.max(m, Math.abs(v));
	const k = m > 0 ? peak / m : 1;
	const fade = Math.min(out.length, Math.round(0.006 * SR));
	for (let i = 0; i < out.length; i++) {
		let v = out[i] * k;
		if (i >= out.length - fade) v *= (out.length - i) / fade;
		out[i] = Math.tanh(v * 1.1) / Math.tanh(1.1);
	}
	return out;
}

// ---------------------------------------------------------------- sounds
// group: sfx (gameplay), ui (menus), jingle (results). gain = mix level in the .sound file.
const SOUNDS = {};
const def = (name, group, gain, peak, make) => { SOUNDS[name] = { group, gain, peak, make }; };

// Bare-hand punches: three takes so repeats don't sound like a loop.
[[150, 11], [172, 23], [134, 37]].forEach(([f, seed], k) => def(`punch${k + 1}`, "sfx", 0.9, 0.95, () => {
	const o = buf(0.24);
	tone(o, { dur: 0.22, f0: f, f1: 52, glide: 0.12, amp: 1, decay: 14 });
	noise(o, { dur: 0.08, amp: 0.7, decay: 55, lp: 2600, seed });
	noise(o, { dur: 0.05, amp: 0.45, decay: 110, lp: 4200, hp: 1100, seed: seed + 1 });
	return o;
}));

def("hit_wood", "sfx", 0.9, 0.95, () => {
	const o = buf(0.28);
	strike(o, { dur: 0.26, f: 610, ratios: [1, 1.62, 2.71], decays: [26, 34, 48], amps: [0.6, 0.4, 0.2] });
	tone(o, { dur: 0.2, f0: 130, f1: 60, glide: 0.1, amp: 0.8, decay: 18 });
	noise(o, { dur: 0.03, amp: 0.5, decay: 140, hp: 2500, seed: 5 });
	return o;
});

def("hit_metal", "sfx", 0.8, 0.92, () => {
	const o = buf(0.8);
	strike(o, { dur: 0.78, f: 520, ratios: [1, 2.58, 4.25, 6.11, 8.4], decays: [5, 7, 10, 14, 20], amps: [0.55, 0.45, 0.3, 0.22, 0.12] });
	tone(o, { dur: 0.2, f0: 140, f1: 60, glide: 0.1, amp: 0.8, decay: 16 });
	noise(o, { dur: 0.05, amp: 0.6, decay: 90, hp: 1800, seed: 7 });
	return o;
});

def("hit_soft", "sfx", 0.9, 0.95, () => {
	const o = buf(0.22);
	noise(o, { dur: 0.2, amp: 1, decay: 20, lp: 1100, lp1: 400, seed: 9 });
	tone(o, { dur: 0.18, f0: 120, f1: 70, amp: 0.7, decay: 16, vib: 0.08, vibHz: 28 });
	return o;
});

def("hit_glass", "sfx", 0.8, 0.92, () => {
	const o = buf(0.45);
	strike(o, { dur: 0.44, f: 2480, ratios: [1, 1.53, 2.11, 2.79], decays: [14, 18, 24, 30], amps: [0.5, 0.35, 0.25, 0.15] });
	tone(o, { dur: 0.15, f0: 150, f1: 70, amp: 0.7, decay: 22 });
	noise(o, { dur: 0.04, amp: 0.4, decay: 120, hp: 3000, seed: 13 });
	return o;
});

// Low layer added under heavy hits.
def("heavy", "sfx", 0.85, 0.95, () => {
	const o = buf(0.5);
	tone(o, { dur: 0.48, f0: 78, f1: 36, glide: 0.25, amp: 1, decay: 7 });
	noise(o, { dur: 0.18, amp: 0.5, decay: 22, lp: 1400, seed: 17 });
	return o;
});

def("ko", "sfx", 1.0, 0.95, () => {
	const o = buf(1.6);
	tone(o, { dur: 0.7, f0: 90, f1: 32, glide: 0.4, amp: 1, decay: 5 });
	noise(o, { dur: 0.9, amp: 0.55, decay: 5, hp: 1200, lp: 7000, seed: 19 });
	noise(o, { dur: 0.12, amp: 0.7, decay: 30, lp: 2000, seed: 23 });
	strike(o, { t0: 0.14, dur: 1.3, f: 1175, ratios: [1, 2.0, 2.76, 5.4], decays: [3, 4, 6, 9], amps: [0.45, 0.25, 0.18, 0.08] });
	room(o, 0.22, 1.2);
	return o;
});

def("whoosh", "sfx", 0.45, 0.9, () => {
	const o = buf(0.24);
	noise(o, { dur: 0.24, amp: 1, lp: 700, lp1: 2600, hp: 300, seed: 29, shape: (k) => Math.sin(Math.PI * k) ** 1.6 });
	return o;
});

def("jump", "sfx", 0.55, 0.9, () => {
	const o = buf(0.2);
	tone(o, { dur: 0.18, f0: 240, f1: 640, glide: 0.1, amp: 0.8, decay: 12, shape: "tri", vib: 0.03, vibHz: 18 });
	noise(o, { dur: 0.05, amp: 0.25, decay: 60, lp: 1500, seed: 31 });
	return o;
});

def("land", "sfx", 0.6, 0.92, () => {
	const o = buf(0.22);
	tone(o, { dur: 0.2, f0: 115, f1: 48, glide: 0.1, amp: 1, decay: 20 });
	noise(o, { dur: 0.14, amp: 0.55, decay: 30, lp: 700, seed: 37 });
	return o;
});

def("knock", "sfx", 0.6, 0.9, () => {
	const o = buf(0.16);
	strike(o, { dur: 0.15, f: 310, ratios: [1, 1.51, 2.6], decays: [30, 40, 60], amps: [0.7, 0.35, 0.15] });
	noise(o, { dur: 0.02, amp: 0.4, decay: 160, hp: 2000, seed: 41 });
	return o;
});

def("break", "sfx", 0.9, 0.95, () => {
	const o = buf(0.8);
	noise(o, { dur: 0.08, amp: 1, decay: 40, hp: 1800, seed: 43 });
	tone(o, { dur: 0.25, f0: 120, f1: 55, amp: 0.8, decay: 14 });
	const r = rng(47);
	for (let k = 0; k < 9; k++) {
		const t0 = 0.06 + ((r() + 1) / 2) * 0.55;
		const f = 500 + ((r() + 1) / 2) * 1400;
		strike(o, { t0, dur: 0.08, f, ratios: [1, 1.7], decays: [60, 80], amps: [0.25 * (1 - t0), 0.12] });
	}
	return o;
});

def("splash", "sfx", 0.8, 0.92, () => {
	const o = buf(0.9);
	noise(o, { dur: 0.85, amp: 1, lp: 5000, lp1: 700, seed: 53, shape: (k) => Math.min(1, k * 40) * Math.exp(-k * 4.5) });
	const r = rng(59);
	for (let k = 0; k < 6; k++) {
		const t0 = 0.12 + ((r() + 1) / 2) * 0.5;
		tone(o, { t0, dur: 0.07, f0: 380 + k * 60, f1: 900 + k * 80, amp: 0.18, decay: 30 });
	}
	return o;
});

def("pickup", "sfx", 0.55, 0.9, () => {
	const o = buf(0.22);
	tone(o, { dur: 0.08, f0: 880, amp: 0.6, decay: 22, shape: "tri" });
	tone(o, { t0: 0.07, dur: 0.15, f0: 1320, amp: 0.7, decay: 16, shape: "tri" });
	return o;
});

def("weapon_break", "sfx", 0.75, 0.92, () => {
	const o = buf(0.36);
	noise(o, { dur: 0.06, amp: 1, decay: 50, hp: 2200, seed: 61 });
	strike(o, { t0: 0.02, dur: 0.3, f: 900, ratios: [1, 1.9, 3.1], decays: [22, 30, 40], amps: [0.4, 0.25, 0.15] });
	const r = rng(67);
	for (let k = 0; k < 4; k++) {
		strike(o, { t0: 0.08 + k * 0.05 + r() * 0.01, dur: 0.06, f: 1400 + k * 260, ratios: [1], decays: [70], amps: [0.18] });
	}
	return o;
});

def("tired", "sfx", 0.55, 0.85, () => {
	const o = buf(0.55);
	noise(o, { dur: 0.5, amp: 1, lp: 2200, lp1: 600, hp: 400, seed: 71, shape: (k) => Math.min(1, k * 8) * (1 - k) ** 1.5 });
	tone(o, { dur: 0.45, f0: 900, f1: 380, amp: 0.25, decay: 4, attack: 0.04 });
	return o;
});

def("stun", "sfx", 0.5, 0.85, () => {
	const o = buf(0.6);
	[1760, 2093, 2637, 2093].forEach((f, k) => tone(o, { t0: k * 0.1, dur: 0.22, f0: f, amp: 0.5, decay: 14, vib: 0.01, vibHz: 12 }));
	return o;
});

def("click", "ui", 0.45, 0.8, () => {
	const o = buf(0.06);
	tone(o, { dur: 0.05, f0: 1500, f1: 650, glide: 0.03, amp: 1, decay: 90 });
	noise(o, { dur: 0.015, amp: 0.25, decay: 300, hp: 3000, seed: 73 });
	return o;
});

def("coin", "ui", 0.6, 0.9, () => {
	const o = buf(0.45);
	tone(o, { dur: 0.12, f0: 988, amp: 0.55, decay: 14 });
	tone(o, { t0: 0.06, dur: 0.38, f0: 1319, amp: 0.7, decay: 9 });
	tone(o, { t0: 0.06, dur: 0.3, f0: 2638, amp: 0.15, decay: 12 });
	return o;
});

// Boxing-ring bell, struck twice: the fight starts.
def("bell", "jingle", 0.7, 0.9, () => {
	const o = buf(1.4);
	for (const t0 of [0, 0.2]) {
		strike(o, { t0, dur: 1.2, f: 880, ratios: [1, 2.42, 3.9, 5.37], decays: [3.2, 4.5, 6, 8], amps: [0.5, 0.3, 0.18, 0.1] });
		noise(o, { t0, dur: 0.02, amp: 0.3, decay: 200, hp: 3000, seed: 79 });
	}
	room(o, 0.18);
	return o;
});

// Victory: bouncy major arpeggio with a bass and a final chord.
def("win", "jingle", 0.75, 0.9, () => {
	const o = buf(1.7);
	const lead = [[0, 523], [0.12, 659], [0.24, 784], [0.36, 1047], [0.6, 988], [0.72, 1047]];
	lead.forEach(([t0, f], k) => tone(o, { t0, dur: k === lead.length - 1 ? 0.9 : 0.2, f0: f, amp: 0.45, decay: k === lead.length - 1 ? 3 : 9, shape: "square", vib: k === lead.length - 1 ? 0.006 : 0 }));
	[[0, 131], [0.36, 196], [0.72, 262]].forEach(([t0, f]) => tone(o, { t0, dur: 0.6, f0: f, amp: 0.5, decay: 5, shape: "tri" }));
	[659, 784].forEach((f) => tone(o, { t0: 0.72, dur: 0.9, f0: f, amp: 0.22, decay: 3, shape: "tri" }));
	room(o, 0.2);
	return o;
});

// Defeat: a sad trombone-ish descending slide, wobbling on the last note.
def("lose", "jingle", 0.55, 0.9, () => {
	const o = buf(2.0);
	const notes = [[0, 392, 0.32], [0.34, 370, 0.32], [0.68, 349, 0.32], [1.02, 330, 0.9]];
	notes.forEach(([t0, f, d], k) => {
		const last = k === notes.length - 1;
		tone(o, { t0, dur: d, f0: f, f1: last ? f * 0.94 : f, glide: d, amp: 0.55, decay: last ? 2.2 : 3, attack: 0.03, shape: "saw", vib: last ? 0.025 : 0.004, vibHz: last ? 6 : 5 });
	});
	// soften the saw: simple lowpass pass
	let y = 0;
	const a = 1 - Math.exp((-TAU * 1400) / SR);
	for (let i = 0; i < o.length; i++) { y += a * (o[i] - y); o[i] = y; }
	room(o, 0.15);
	return o;
});

// ---------------------------------------------------------------- write
function wav(samples) {
	const data = Buffer.alloc(samples.length * 2);
	samples.forEach((v, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2));
	const h = Buffer.alloc(44);
	h.write("RIFF", 0); h.writeUInt32LE(36 + data.length, 4); h.write("WAVE", 8);
	h.write("fmt ", 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
	h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
	h.write("data", 36); h.writeUInt32LE(data.length, 40);
	return Buffer.concat([h, data]);
}

const report = [];
let total = 0;
for (const [name, s] of Object.entries(SOUNDS)) {
	const samples = finish(s.make(), s.peak);
	const bytes = wav(samples);
	fs.writeFileSync(path.join(OUT, name + ".wav"), bytes);
	fs.writeFileSync(path.join(OUT, name + ".sound"),
		`sound: "/assets/sfx/${name}.wav"\nlooping: 0\ngroup: "${s.group}"\ngain: ${s.gain.toFixed(2)}\npan: 0.0\nspeed: 1.0\n`, "utf8");
	let rms = 0;
	for (const v of samples) rms += v * v;
	rms = Math.sqrt(rms / samples.length);
	report.push(`${name.padEnd(13)} ${s.group.padEnd(7)} ${(samples.length / SR).toFixed(2)}s  rms ${(20 * Math.log10(rms + 1e-9)).toFixed(1)} dB  ${(bytes.length / 1024).toFixed(1)} KB`);
	total += bytes.length;
}
fs.writeFileSync(GO, Object.keys(SOUNDS)
	.map((n) => `components {\n  id: "${n}"\n  component: "/assets/sfx/${n}.sound"\n}\n`).join(""), "utf8");

if (process.argv.includes("--report")) console.log(report.join("\n"));
console.log(`sfx: ${Object.keys(SOUNDS).length} sounds, ${(total / 1024).toFixed(0)} KB -> assets/sfx, main/audio.go`);
