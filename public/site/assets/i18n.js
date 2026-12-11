/* RadiologyOS — English version of the public site (11.12.2026).
   The Ukrainian pages stay the only source: the server renders a page in Ukrainian and translates its text with the
   dictionary of i18n-en.js (site-i18n.mjs); in the browser this script translates whatever the page scripts write
   later (free hours, the booking form, «Мій запис»…) the moment it appears, so the scripts themselves keep working
   with the Ukrainian data of the CRM. A text the dictionary does not know stays in Ukrainian — never machine-made.
   Works in the browser (window.SiteI18n; translates only on <html lang="en"> with i18n-en.js loaded first) and in
   Node (require: the server and the tests). */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else root.SiteI18n = api;
})(typeof window !== 'undefined' ? window : this, function (root) {
  'use strict';
  var CYR = /[А-Яа-яЇїІіЄєҐґ]/;
  var index = null, patterns = [];
  var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  // Key of the dictionary: spaces collapsed (incl. no-break), one kind of apostrophe.
  var norm = function (s) { return String(s).replace(/[   ]/g, ' ').replace(/[ʼ'`]/g, '’').replace(/\s+/g, ' ').trim(); };

  function use(data) {
    index = {};
    Object.keys((data && data.dict) || {}).forEach(function (k) { index[norm(k)] = data.dict[k]; });
    patterns = ((data && data.patterns) || []).map(function (p) { return [p[0] instanceof RegExp ? p[0] : new RegExp(p[0]), p[1]]; });
  }

  // Ways a text the dictionary does not know as a whole is cut into known parts (the separator stays as it is).
  var SPLITS = [/(\s*\n\s*)/, /(\.\s+)/, /(\s+·\s+)/, /(;\s+)/, /(:\s+)/, /(\s+—\s+)/, /(,\s+)/];
  function core(k, depth) {
    if (!CYR.test(k)) return k;
    if (has(index, k)) return index[k];
    if (depth > 5) return null;
    var sub = function (x) { return x == null ? '' : core(norm(x), depth + 1); };
    for (var i = 0; i < patterns.length; i++) {
      var m = patterns[i][0].exec(k);
      if (!m) continue;
      var r = typeof patterns[i][1] === 'function' ? patterns[i][1](m, sub) : patterns[i][1];
      if (r != null && !CYR.test(r)) return r;
    }
    for (var j = 0; j < SPLITS.length; j++) {
      var parts = k.split(SPLITS[j]);
      if (parts.length < 3) continue;
      var out = '', ok = true;
      for (var n = 0; n < parts.length && ok; n++) {
        if (n % 2) { out += parts[n]; continue; }
        var piece = parts[n].trim();
        // «Текст.» — the dot of a sentence that was cut off goes back to the piece for the look-up.
        var dot = n + 1 < parts.length && /^\.\s+$/.test(parts[n + 1]);
        var r2 = piece === '' ? '' : (dot && has(index, piece + '.') ? index[piece + '.'].replace(/\.$/, '') : core(piece, depth + 1));
        if (r2 == null) ok = false; else out += r2;
      }
      if (ok) return out;
    }
    return null;
  }

  // Ukrainian text → English; unknown → the text itself (a sentence is never half-translated).
  function t(text) {
    if (text == null || !index) return text;
    var s = String(text);
    if (!CYR.test(s)) return s;
    var out = core(norm(s), 0);
    if (out == null) return s;
    return /^\s*/.exec(s)[0] + out + /\s*$/.exec(s)[0];
  }
  // Does the dictionary know the whole text? (a text edited in the CRM is shown on the English page only then)
  function known(text) { return !CYR.test(t(text)); }

  // Addresses of the public pages → their English pages (query and #part kept). Other addresses stay.
  var ROUTES = {
    '/': '/en/', '/index.html': '/en/', '/site/': '/en/', '/site/index.html': '/en/',
    '/site/price.html': '/en/price', '/price': '/en/price', '/site/military.html': '/en/military', '/military': '/en/military',
    '/site/privacy.html': '/en/privacy', '/site/my-booking.html': '/en/my-booking', '/my': '/en/my-booking',
    '/ct': '/en/ct', '/ct/contrast': '/en/ct/contrast', '/xray': '/en/xray', '/fluorography': '/en/fluorography',
    '/site/ct.html': '/en/ct', '/site/ct-contrast.html': '/en/ct/contrast', '/site/xray.html': '/en/xray', '/site/fluorography.html': '/en/fluorography'
  };
  function href(h) {
    if (typeof h !== 'string') return h;
    var m = /^(https:\/\/radiologyos\.tech)?(\/[^?#\s]*)([?#][^\s]*)?$/.exec(h);
    if (!m || !has(ROUTES, m[2])) return h;
    return (m[1] || '') + ROUTES[m[2]] + (m[3] || '');
  }

  var api = { t: t, known: known, href: href, use: use, norm: norm, ROUTES: ROUTES, CYR: CYR, lang: 'uk' };
  if (typeof document === 'undefined' || !document.documentElement) return api;
  if (document.documentElement.lang !== 'en' || !root.SiteI18nEN) return api;
  use(root.SiteI18nEN);
  api.lang = 'en';

  var ATTRS = ['title', 'placeholder', 'aria-label', 'alt'];
  var SKIP = /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/;
  function doText(n) {
    var v = n.nodeValue, p = n.parentNode;
    if (!v || !CYR.test(v) || !p || SKIP.test(p.nodeName)) return;
    if (p.closest && p.closest('[lang="uk"]')) return;
    var r = t(v);
    if (r === v) return;
    // The Ukrainian text stays readable for the page scripts that match it (e.g. group names of the price list).
    if (p.nodeType === 1 && p.childNodes.length === 1) p.setAttribute('data-uk', norm(v));
    n.nodeValue = r;
  }
  function doEl(el) {
    if (el.getAttribute('lang') === 'uk') return;
    for (var i = 0; i < ATTRS.length; i++) {
      var v = el.getAttribute(ATTRS[i]);
      if (v && CYR.test(v)) { var r = t(v); if (r !== v) el.setAttribute(ATTRS[i], r); }
    }
    if (el.tagName === 'A' && !el.classList.contains('lang-switch')) {
      var h = el.getAttribute('href'), h2 = href(h);
      if (h2 !== h) el.setAttribute('href', h2);
    }
    if (el.tagName === 'INPUT' && /^(button|submit)$/i.test(el.type) && CYR.test(el.value)) el.value = t(el.value);
  }
  function walk(node) {
    if (node.nodeType === 3) { doText(node); return; }
    if (node.nodeType !== 1 || SKIP.test(node.nodeName)) return;
    doEl(node);
    var w = document.createTreeWalker(node, 5 /* elements and texts */, null), n;
    var texts = [], els = [];
    while ((n = w.nextNode())) (n.nodeType === 3 ? texts : els).push(n);
    els.forEach(doEl);
    texts.forEach(doText);
  }
  api.walk = walk;
  new MutationObserver(function (list) {
    list.forEach(function (m) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') doEl(m.target);
      else Array.prototype.forEach.call(m.addedNodes, walk);
    });
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat(['href']) });
  // Messages of the page scripts (alert/confirm) too.
  ['alert', 'confirm'].forEach(function (fn) {
    var orig = root[fn];
    if (typeof orig === 'function') root[fn] = function (msg) { return orig.call(root, t(msg)); };
  });
  document.addEventListener('DOMContentLoaded', function () { walk(document.documentElement); });
  return api;
});
