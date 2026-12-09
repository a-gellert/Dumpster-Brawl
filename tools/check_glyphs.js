#!/usr/bin/env node
// Glyph coverage audit: every character used by a locale must exist in the game font.
// Parses TrueType/OpenType cmap and Defold .font character sets directly, no dependencies.
//
//   node check_glyphs.js --font assets/fonts/regular.ttf --locales app/state/locales --strict
//   node check_glyphs.js --font main/assets/fonts/game_font.font --locales main/modules/i18n.lua
//
// Source: D_Projects/Numbert-Brain-Puzzles-Trainer/scripts/check_glyphs.js (TTF cmap)
//         D_Projects/Merge/tools/verify_font_coverage.js (Defold .font characters)
'use strict';

const fs = require('fs');
const path = require('path');

// ---------------------------------------------------------------- args
const argv = process.argv.slice(2);
const fonts = [];
const values = { locales: null, ext: 'lua,json', ignore: '' };
let strict = false, recursive = false, includeAscii = false;

for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  const next = () => argv[++i];
  if (a === '--font') fonts.push(next());
  else if (a === '--locales') values.locales = next();
  else if (a === '--ext') values.ext = next();
  else if (a === '--ignore') values.ignore = next();
  else if (a === '--strict') strict = true;
  else if (a === '--recursive') recursive = true;
  else if (a === '--all') includeAscii = true;
  else if (a === '--help' || a === '-h') usage(0);
  else usage(2, `Unknown argument: ${a}`);
}

if (!fonts.length || !values.locales) usage(2, 'Both --font and --locales are required.');

function usage(code, message) {
  if (message) console.error(message);
  console.error('Usage: node check_glyphs.js --font <file> [--font <file>] --locales <dir|file>');
  console.error('         [--ext lua,json] [--recursive] [--strict] [--all] [--ignore "chars"]');
  process.exit(code);
}

// ---------------------------------------------------------------- TrueType cmap
function u16(b, o) { return b.readUInt16BE(o); }
function u32(b, o) { return b.readUInt32BE(o); }

function readTtfCmap(file) {
  const b = fs.readFileSync(file);
  const numTables = u16(b, 4);
  let cmap = null;
  for (let i = 0; i < numTables; i++) {
    const o = 12 + i * 16;
    if (b.toString('ascii', o, o + 4) === 'cmap') {
      cmap = { off: u32(b, o + 8), len: u32(b, o + 12) };
      break;
    }
  }
  if (!cmap) throw new Error('no cmap table in ' + file);

  const base = cmap.off;
  const n = u16(b, base + 2);
  const subs = [];
  for (let i = 0; i < n; i++) {
    const r = base + 4 + i * 8;
    const off = base + u32(b, r + 4);
    subs.push({ platform: u16(b, r), encoding: u16(b, r + 2), off, format: u16(b, off) });
  }
  // Prefer the full Unicode subtable (format 12), fall back to BMP (format 4).
  const sub = subs.find((s) => s.format === 12) || subs.find((s) => s.format === 4);
  if (!sub) throw new Error('no usable cmap subtable in ' + file);

  const set = new Set();
  const t = sub.off;
  if (sub.format === 12) {
    const groups = u32(b, t + 12);
    for (let i = 0; i < groups; i++) {
      const g = t + 16 + i * 12;
      const start = u32(b, g), end = u32(b, g + 4);
      for (let c = start; c <= end; c++) set.add(c);
    }
  } else {
    const segX2 = u16(b, t + 6), seg = segX2 / 2;
    const endPos = t + 14;
    const startPos = endPos + segX2 + 2;
    const deltaPos = startPos + segX2;
    const rangePos = deltaPos + segX2;
    for (let i = 0; i < seg; i++) {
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

// ---------------------------------------------------------------- Defold .font
// characters: "..." stores UTF-8 bytes as octal escapes (\320 etc.) or literal text.
function readDefoldFont(file) {
  const src = fs.readFileSync(file, 'utf8');
  const m = src.match(/characters:\s*"([\s\S]*?)"\s*$/m) || src.match(/characters:\s*"([\s\S]*?)"/);
  if (!m) throw new Error('no characters field in ' + file);
  const raw = m[1];
  const bytes = [];
  for (let i = 0; i < raw.length;) {
    if (raw[i] === '\\') {
      const oct = raw.substr(i + 1, 3);
      if (/^[0-7]{3}$/.test(oct)) { bytes.push(parseInt(oct, 8)); i += 4; continue; }
      const ch = raw[i + 1];
      const map = { n: 10, r: 13, t: 9, '\\': 92, '"': 34, "'": 39 };
      if (map[ch] !== undefined) { bytes.push(map[ch]); i += 2; continue; }
      bytes.push(raw.charCodeAt(i + 1)); i += 2; continue;
    }
    const cp = raw.codePointAt(i);
    const enc = Buffer.from(String.fromCodePoint(cp), 'utf8');
    for (const byte of enc) bytes.push(byte);
    i += cp > 0xffff ? 2 : 1;
  }
  return new Set([...Buffer.from(bytes).toString('utf8')].map((c) => c.codePointAt(0)));
}

function readFontCharset(file) {
  const ext = path.extname(file).toLowerCase();
  if (ext === '.ttf' || ext === '.otf' || ext === '.ttc') return readTtfCmap(file);
  if (ext === '.font' || ext === '.fnt') return readDefoldFont(file);
  throw new Error('unsupported font type: ' + file);
}

// ---------------------------------------------------------------- locale strings
function unescapeLua(src) {
  return src.replace(/\\(x[0-9a-fA-F]{2}|u\{[0-9a-fA-F]+\}|\d{1,3}|.)/g, (all, esc) => {
    if (esc[0] === 'x') return String.fromCharCode(parseInt(esc.slice(1), 16));
    if (esc.startsWith('u{')) return String.fromCodePoint(parseInt(esc.slice(2, -1), 16));
    if (/^\d+$/.test(esc)) return String.fromCharCode(parseInt(esc, 10));
    return { n: '\n', r: '\r', t: '\t', '\\': '\\', '"': '"', "'": "'" }[esc] ?? esc;
  });
}

// Values of table entries: ["key"] = "…", [M.LANG_EN] = "…", key = "…".
// Preferring keyed entries avoids non-ASCII comments and stray strings.
function charsFromLua(file) {
  const src = fs.readFileSync(file, 'utf8').replace(/\\\r?\n/g, '\\n');
  const keyed = [...src.matchAll(/\[[^\]\n]+\]\s*=\s*"((?:\\.|[^"\\])*)"/g)];
  if (keyed.length) return keyed.map((m) => unescapeLua(m[1]));
  const out = [];
  for (const m of src.matchAll(/"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'/g)) {
    out.push(unescapeLua(m[1] ?? m[2]));
  }
  return out;
}

function walkJson(node, out) {
  if (typeof node === 'string') out.push(node);
  else if (Array.isArray(node)) for (const v of node) walkJson(v, out);
  else if (node && typeof node === 'object') for (const v of Object.values(node)) walkJson(v, out);
}

function charsFromJson(file) {
  const src = fs.readFileSync(file, 'utf8');
  try {
    const out = [];
    walkJson(JSON.parse(src), out);
    return out;
  } catch {
    // Broken JSON is common while editing; fall back to quoted literals.
    const out = [];
    for (const m of src.matchAll(/"((?:\\.|[^"\\])*)"/g)) out.push(JSON.parse(`"${m[1]}"`));
    return out;
  }
}

function localeFiles(target) {
  const stat = fs.statSync(target);
  if (stat.isFile()) return [target];
  const exts = values.ext.split(',').map((e) => '.' + e.trim().replace(/^\./, '').toLowerCase());
  const out = [];
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) {
      if (recursive) out.push(...localeFiles(full));
    } else if (exts.includes(path.extname(entry.name).toLowerCase())) {
      out.push(full);
    }
  }
  return out.sort();
}

function langName(file) {
  return path.basename(file, path.extname(file));
}

// ---------------------------------------------------------------- audit
const ignored = new Set([...values.ignore]);
// Format characters and variation selectors have no glyph by design.
for (const cp of [0x200b, 0x200c, 0x200d, 0x200e, 0x200f, 0x2060, 0xfe0e, 0xfe0f]) ignored.add(String.fromCodePoint(cp));

const files = localeFiles(values.locales);
if (!files.length) {
  console.error(`No locale files found in ${values.locales} (ext ${values.ext}).`);
  process.exit(2);
}

const byLang = new Map();
for (const file of files) {
  const ext = path.extname(file).toLowerCase();
  const strings = ext === '.json' ? charsFromJson(file) : charsFromLua(file);
  const set = new Set();
  for (const text of strings) {
    for (const ch of text) {
      const cp = ch.codePointAt(0);
      if (!includeAscii && cp <= 127) continue;
      if (ignored.has(ch)) continue;
      set.add(ch);
    }
  }
  // Several files may share a language (en.json + en.lua): merge, don't overwrite.
  const lang = langName(file);
  if (!byLang.has(lang)) byLang.set(lang, new Set());
  for (const ch of set) byLang.get(lang).add(ch);
}

let totalMissing = 0;
for (const font of fonts) {
  let charset;
  try {
    charset = readFontCharset(font);
  } catch (e) {
    console.error(`[ERROR] ${font}: ${e.message}`);
    process.exitCode = 2;
    continue;
  }
  console.log(`\n${font}: ${charset.size} mapped code points`);

  for (const [lang, chars] of [...byLang].sort((a, b) => a[0].localeCompare(b[0]))) {
    const missing = [...chars].filter((ch) => !charset.has(ch.codePointAt(0)));
    totalMissing += missing.length;
    if (!missing.length) {
      console.log(`  [PASS] ${lang.padEnd(5)} ${chars.size} unique chars`);
    } else {
      const sample = missing.slice(0, 16).join('');
      const codes = missing.slice(0, 16).map((c) => 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')).join(' ');
      console.log(`  [FAIL] ${lang.padEnd(5)} missing ${missing.length}: ${sample}  (${codes})`);
    }
  }
}

console.log('');
if (totalMissing === 0) {
  console.log('OK: every non-ASCII character used by locales has a glyph.');
} else {
  console.log(`Total missing glyph uses: ${totalMissing}${strict ? ' (strict: failing)' : ' (run with --strict to fail the build)'}`);
  if (strict) process.exitCode = 1;
}
