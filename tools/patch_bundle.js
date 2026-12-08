#!/usr/bin/env node
// tools/patch_bundle.js — post-build web polish.
// Copies icon and the Poki bridge into the bundle, injects meta and layout.
//
//   node tools/patch_bundle.js "bundle/web" [--release]

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const APP = process.argv[2];
const RELEASE = process.argv.includes('--release');
if (!APP) {
  console.error('usage: node tools/patch_bundle.js <app_dir> [--release]');
  process.exit(2);
}

const app = path.resolve(APP);
const index = path.join(app, 'index.html');
if (!fs.existsSync(index)) {
  console.error('index.html not found in', app);
  process.exit(1);
}

const ICON = path.join(ROOT, 'assets', 'icon.png');
const POKI = path.join(ROOT, 'tools', 'web', 'poki.js');
if (!fs.existsSync(ICON) || !fs.existsSync(POKI)) {
  console.error('missing assets/icon.png or tools/web/poki.js');
  process.exit(1);
}
fs.copyFileSync(ICON, path.join(app, 'icon.png'));
let pokiSrc = fs.readFileSync(POKI, 'utf8');
if (RELEASE) {
  pokiSrc = pokiSrc.replace('window.DuelPokiTest === true', 'false');
}
fs.writeFileSync(path.join(app, 'poki.js'), pokiSrc);

const MARK = '<!-- dumpster-web-meta -->';
const META = `${MARK}
<meta name="theme-color" content="#14121c">
<meta name="description" content="Dumpster Brawl - a two-button neighborhood fighting game. Wobble, jump, grab a sausage and win.">
<meta property="og:title" content="Dumpster Brawl">
<meta property="og:description" content="Two buttons. One neighborhood. Wobbly fighters, absurd weapons and short fights.">
<meta property="og:type" content="website">
<meta property="og:image" content="icon.png">
<link rel="icon" type="image/png" sizes="512x512" href="icon.png">
<link rel="apple-touch-icon" href="icon.png">
<style id="dumpster-layout">
html,body{background:#14121c!important;overflow:hidden!important;overscroll-behavior:none;height:100%;}
body{position:fixed;inset:0;margin:0;}
.canvas-app-container{background:#14121c!important;}
.canvas-app-canvas-container{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;display:flex!important;align-items:center!important;justify-content:center!important;}
#canvas{max-width:100%;max-height:100%;display:block;margin:auto;touch-action:none;}
.buttons-background{display:none!important;}
</style>
<script defer src="poki.js"></script>`;

let html = fs.readFileSync(index, 'utf8');
// The Defold Poki extension puts a CDN loader in the template. Replace it with the
// local bridge, which itself loads the real SDK on Poki hosts.
html = html.replace(/<script[^>]*src=["']https:\/\/game-cdn\.poki\.com\/scripts\/v2\/poki-sdk\.js["'][^>]*>\s*<\/script>/g, '');
if (!html.includes(MARK)) {
  if (!html.includes('</head>')) {
    console.error('no </head> in index.html');
    process.exit(1);
  }
  html = html.replace('</head>', `${META}\n</head>`);
}
if (/<title>[^<]*<\/title>/i.test(html)) {
  html = html.replace(/<title>[^<]*<\/title>/i, '<title>Dumpster Brawl</title>');
} else {
  html = html.replace('</head>', '<title>Dumpster Brawl</title>\n</head>');
}
fs.writeFileSync(index, html);

console.log('WEB PATCH OK (icon, favicon, meta, layout, poki bridge)');
