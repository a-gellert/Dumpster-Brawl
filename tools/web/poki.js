/* Duel 4x4 — Poki SDK loader / local mock.
 * Loaded from index.html by tools/patch_bundle.js. The Defold Poki extension expects
 * window.PokiSDK and a global poki_sdk_loaded(); this bridge provides both:
 *   - on Poki hosts it loads the real SDK from the CDN;
 *   - anywhere else (localhost, itch.io) it installs a silent mock so the game runs;
 *   - with window.DuelPokiTest the mock logs every call ([poki] name) and fakes ads,
 *     which tools/smoke.ps1 --poki uses to verify the SDK call order.
 */
(function () {
  'use strict';

  var TEST = window.DuelPokiTest === true;
  var DEBUG = TEST || window.DuelPokiDebug === true;
  var real = false;
  var booted = false;

  window.__pokiLog = [];

  function note(name, extra) {
    window.__pokiLog.push({ name: name, t: Date.now(), extra: extra === undefined ? null : extra });
    if (window.__pokiLog.length > 100) window.__pokiLog.shift();
    if (DEBUG && window.console && console.log) console.log('[poki]' + ' ' + name + (extra === undefined ? '' : ' ' + extra));
  }

  function onPokiHost() {
    var h = location.hostname || '';
    return /(^|\.)poki\.com$/.test(h) || /(^|\.)poki-gdn\.com$/.test(h) || /(^|\.)poki\.dev$/.test(h);
  }

  function bootEngine() {
    if (booted) return;
    booted = true;
    if (typeof window.poki_sdk_loaded === 'function') {
      try { window.poki_sdk_loaded(); } catch (e) { note('poki_sdk_loaded-error', String(e || '')); }
    }
  }

  function installMock() {
    if (window.PokiSDK) return;
    var promiseResolve = function (value, ms) {
      return new Promise(function (resolve) { setTimeout(function () { resolve(value); }, ms); });
    };
    window.PokiSDK = {
      init: function () { note('init'); return Promise.resolve(); },
      gameLoadingProgress: function (data) { note('gameLoadingProgress', data && data.percentageDone); },
      gameLoadingFinished: function () { note('gameLoadingFinished'); },
      gameplayStart: function () { note('gameplay_start'); },
      gameplayStop: function () { note('gameplay_stop'); },
      commercialBreak: function (onStart) {
        note('commercial_break');
        if (typeof onStart === 'function') onStart();
        return promiseResolve(undefined, 700).then(function () { note('commercial_break_done'); });
      },
      rewardedBreak: function (options) {
        var opts = options || {};
        note('rewarded_break', opts.size || 'small');
        if (typeof opts.onStart === 'function') opts.onStart();
        return promiseResolve(true, 700).then(function (ok) { note('rewarded_break_done', ok); return ok; });
      },
      setDebug: function (v) { note('set_debug', v); },
      captureError: function (e) { note('capture_error', String(e || '')); },
      getURLParam: function (key) {
        try { return new URLSearchParams(location.search).get(key) || null; } catch (e) { return null; }
      },
      getDeviceInfo: function () { return { category: 'desktop' }; },
      measure: function (a, b, c) { note('measure', [a, b, c].join('/')); },
      movePill: function (a, b) { note('move_pill', a + '/' + b); },
      getUser: function () { return Promise.resolve(null); },
      getToken: function () { return Promise.resolve(null); },
      login: function () { return Promise.resolve(); },
      openExternalLink: function (url) { note('open_external_link', url); },
    };
    note('mock-ready');
  }

  function loadReal() {
    return new Promise(function (resolve) {
      if (window.PokiSDK && window.PokiSDK.init) { real = true; resolve(true); return; }
      var s = document.createElement('script');
      s.src = 'https://game-cdn.poki.com/scripts/v2/poki-sdk.js';
      s.async = true;
      s.onload = function () {
        if (window.PokiSDK && window.PokiSDK.init) { real = true; note('sdk-ready'); resolve(true); }
        else { note('sdk-missing'); resolve(false); }
      };
      s.onerror = function () { note('sdk-load-failed'); resolve(false); };
      document.head.appendChild(s);
    });
  }

  function start() {
    // The extension's built-in tag pointed here; remove any real ONLOAD dependency.
    if (onPokiHost() && !TEST) {
      loadReal().then(function (ok) {
        if (!ok) { installMock(); }
        bootEngine();
      });
    } else {
      installMock();
      bootEngine();
    }
  }

  // The engine's own setup script (end of body) defines poki_sdk_loaded() and Module.
  // A deferred script runs after parsing, so they are ready by now.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
