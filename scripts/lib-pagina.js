/* Auxiliar dos portões novos da lançadora (C3 · H10-510): carrega o JavaScript REAL de `unica/index.html` num `vm` com um DOM de mentira e devolve `{ run, el, ctx, org, loja }`.
 * É a mesma `pagina()` do `teste-chip.js` (copiada, para não mexer nele); `largura` e `retrato` ajustam `window.innerWidth/innerHeight` e o `matchMedia` (tablet/celular). */
const fs = require('fs'), path = require('path'), vm = require('vm');
const REPO = path.resolve(__dirname, '..');
/* o `matchMedia` de mentira: entende `(min-width:Npx)`, `(max-width:Npx)` e `(orientation:landscape|portrait)` sobre a largura/altura pedidas */
function consulta(q, opc) {
  const w = opc.largura || 390, h = opc.altura || 800; q = String(q);
  const partes = q.split(/\)\s*and\s*\(/).map(x => x.replace(/^\s*\(|\)\s*$/g, ''));
  return partes.every(p => {
    let m;
    if ((m = /^min-width:\s*(\d+)px$/.exec(p))) return w >= +m[1];
    if ((m = /^max-width:\s*(\d+)px$/.exec(p))) return w <= +m[1];
    if (/^orientation:\s*landscape$/.test(p)) return w > h;
    if (/^orientation:\s*portrait$/.test(p)) return w <= h;
    return false;
  });
}
function jsDe(indexTxt) { return [...indexTxt.matchAll(/<script(?![^>]*\ssrc)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).sort((a, b) => b.length - a.length)[0]; }
function pagina(js, opc) {
  opc = opc || {};
  const els = {};
  const mk = id => ({ id, innerHTML: '', textContent: '', style: {}, dataset: {}, hidden: false, className: '', value: '', checked: false, disabled: false,
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, addEventListener() {}, removeEventListener() {}, setAttribute() {}, getAttribute: () => null,
    removeAttribute() {}, appendChild() {}, focus() {}, blur() {}, click() {}, querySelector: () => null, querySelectorAll: () => [], closest: () => null, scrollIntoView() {} });
  const el = id => els[id] || (els[id] = mk(id));
  const loja = {};
  const stor = { getItem: k => (k in loja ? loja[k] : null), setItem: (k, v) => { loja[k] = String(v); }, removeItem: k => { delete loja[k]; } };
  const doc = { getElementById: el, querySelector: () => null, querySelectorAll: () => [], createElement: () => mk('c'), addEventListener() {}, body: mk('body'), documentElement: mk('html'), head: mk('head'), referrer: '', title: '' };
  const ctx = { console: { log() {}, error() {}, warn() {} }, document: doc, localStorage: stor, sessionStorage: stor,
    navigator: { onLine: false, userAgent: 'node' }, location: { href: 'https://x/gestao-operacional/', search: '', pathname: '/gestao-operacional/', hash: '', origin: 'https://x' },
    history: { replaceState() {}, pushState() {} }, matchMedia: q => ({ matches: consulta(q, opc), media: q, addEventListener() {}, removeEventListener() {} }), innerWidth: opc.largura || 390, innerHeight: opc.altura || 800, fetch: () => Promise.reject(new Error('sem rede')),
    setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, addEventListener() {}, removeEventListener() {}, requestAnimationFrame: () => 0,
    Promise, JSON, Math, Date, Number, String, Array, Object, RegExp, Error, parseInt, parseFloat, isFinite, isNaN, encodeURIComponent, decodeURIComponent, escape, unescape,
    btoa: s => Buffer.from(s, 'binary').toString('base64'), atob: s => Buffer.from(s, 'base64').toString('binary'), URL, URLSearchParams, Intl, Uint8Array, Map, Set, crypto: { randomUUID: () => 'tok-' + Math.random() }, print() {} };
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(js, ctx, { filename: 'unica/index.html' });
  const run = e => { try { return vm.runInContext(e, ctx); } catch (er) { return 'ESTOUROU: ' + er.message; } };
  ctx.__orgs = JSON.parse(fs.readFileSync(path.join(REPO, 'unica/organizacoes.json'), 'utf8'));
  run('montarLista(__orgs)');
  const org = run('orgAtual().id');
  return { run, el, ctx, org, loja };
}


module.exports = { pagina, jsDe, consulta, REPO };
