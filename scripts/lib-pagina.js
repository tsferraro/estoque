/* Auxiliar dos portões novos da lançadora (C3 · H10-510): carrega o JavaScript REAL de `unica/index.html` num `vm` com um DOM de mentira e devolve `{ run, el, ctx, org, loja }`.
 * É a mesma `pagina()` do `teste-chip.js` (copiada, para não mexer nele); `largura` e `retrato` ajustam `window.innerWidth/innerHeight` e o `matchMedia` (tablet/celular).
 *
 * r1 (crítica de 18/11/2026 · P2-1) · O DUBLÊ RECUSA O QUE O NAVEGADOR RECUSA. Antes ele desligava o tempo (`setTimeout: () => 0`), juntava `sessionStorage` com
 * `localStorage` e não tinha `popstate`; por isso passaram verdes uma frase falsa («não envia nada sozinho»: envia aos 5 s) e o «‹ voltar» que caía no Início. Agora:
 *   · RELÓGIO de verdade, andado à mão: `setTimeout`/`setInterval` entram numa fila com hora; `P.avanca(ms)` anda o relógio e dispara o que venceu, na ordem.
 *     Sem `avanca`, nada dispara (como antes), mas os temporizadores existem e têm número (o `if (!AUTO.timer)` da página vale como no navegador).
 *   · `sessionStorage` SEPARADO do `localStorage`: `opc.sessao` semeia, `P.sessao` lê (a marca da preparação e a do envio automático moram lá).
 *   · HISTÓRICO com pilha: `pushState` empilha, `history.back()` só AGENDA a volta e o `popstate` chega depois, em `P.voltas()` (ou no `pronto()`), como no navegador.
 *     `P.voltarDoAparelho()` = o botão Voltar do aparelho. `P.evento(tipo, ev)` dispara os ouvintes que a página pôs na janela (`pageshow`, `online`, `offline`…). */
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
const ORIGEM_QUADRO_TESTE = 'https://n-abc123-0lu-script.googleusercontent.com';
function jsDe(indexTxt) { return [...indexTxt.matchAll(/<script(?![^>]*\ssrc)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).sort((a, b) => b.length - a.length)[0]; }
/* H10-1190 · o repositório é público: a página conhece os dois ids antigos (a base antiga e a demonstração) só pelo RESUMO. Aqui os resumos passam a ser os de dois nomes de EXEMPLO, com a conta da
   própria página; num `index.html` de antes, troca-se o nome escrito. `nomesReais:true` deixa a página como está (a conferência com os nomes de verdade mora fora deste repositório). */
const BASE_ANTIGA = 'base-antiga-exemplo', DEMO_ANTIGA = 'demo-antiga-exemplo';
function comExemplos(js) {
  const f = /function resumoId_\(id\)\{[\s\S]*?\n\}/.exec(js);
  if (!f) return js.replace(/var HISTORICO_IDS = \['[^']+'\]/, "var HISTORICO_IDS = ['" + BASE_ANTIGA + "']").replace(/demo: +\{ id:'[^']+'/, "demo: { id:'" + DEMO_ANTIGA + "'");
  const r = vm.runInNewContext('(' + f[0] + ')'), a = /(var RESUMO_BASE_ANTIGA = ')[0-9a-f]{16}'/, b = /(id:'demo', resumo:')[0-9a-f]{16}'/;
  if (!a.test(js) || !b.test(js)) throw new Error('não achei os dois resumos na página');
  return js.replace(a, "$1" + r(BASE_ANTIGA) + "'").replace(b, "$1" + r(DEMO_ANTIGA) + "'");
}
function pagina(js, opc) {
  opc = opc || {}; if (!opc.nomesReais) js = comExemplos(js);
  const els = {};
  const mk = id => ({ id, innerHTML: '', textContent: '', style: {}, dataset: {}, hidden: false, className: '', value: '', checked: false, disabled: false,
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, addEventListener(t, f) { (this._ls = this._ls || {})[t] = (this._ls[t] || []).concat(f); }, removeEventListener() {}, selectionStart: 0, setSelectionRange() {},
    dispara(t, ev) { (((this._ls || {})[t]) || []).slice().forEach(f => f.call(this, Object.assign({ type: t }, ev || {}))); },   /* H10-1151 · ouvintes de `addEventListener` guardados; `dispara('compositionend')` os chama */ setAttribute() {}, getAttribute: () => null,
    removeAttribute() {}, appendChild() {}, focus() {}, blur() {}, click() {}, querySelector: () => null, querySelectorAll: () => [], closest: () => null, scrollIntoView() {} });
  const el = id => els[id] || (els[id] = mk(id));
  const loja = Object.assign({}, opc.loja || {}), sessao = Object.assign({}, opc.sessao || {}), nav = [], hist = [], confirmas = [], loc = { search: opc.search || '', hash: opc.hash || '' };   /* `opc.loja` = o que o aparelho já tinha guardado antes de abrir a página; `opc.sessao` = o que esta aba já tinha */
  const guarda = o => ({ getItem: k => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = String(v); }, removeItem: k => { delete o[k]; }, clear() { Object.keys(o).forEach(k => delete o[k]); } });
  const stor = guarda(loja), storSessao = guarda(sessao);
  /* o relógio, andado à mão */
  const rel = { agora: 0, seq: 0, fila: [] };
  const poe = (fn, ms, repete) => { const id = ++rel.seq, d = Math.max(0, +ms || 0); rel.fila.push({ id, fn, em: rel.agora + d, cada: repete ? Math.max(1, d) : 0 }); return id; };
  const tira = id => { const i = rel.fila.findIndex(t => t.id === id); if (i >= 0) rel.fila.splice(i, 1); };
  const avanca = ms => { const fim = rel.agora + ms; for (let voltas = 0; voltas < 100000; voltas++) { const t = rel.fila.filter(x => x.em <= fim).sort((a, b) => a.em - b.em || a.id - b.id)[0]; if (!t) break; rel.agora = t.em; if (t.cada) t.em += t.cada; else tira(t.id); try { if (typeof t.fn === 'function') t.fn(); } catch (e) {} } rel.agora = fim; };
  /* o histórico, com pilha; e os ouvintes que a página põe na janela */
  const ouvintes = {}, H = { pilha: [{ search: loc.search, hash: loc.hash }], i: 0, pend: 0 };
  const poeUrl = u => { const m = /^([^?#]*)(\?[^#]*)?(#.*)?$/.exec(String(u)); if (m) { loc.search = m[2] || ''; loc.hash = m[3] || ''; } };
  const evento = (tipo, ev) => (ouvintes[tipo] || []).slice().forEach(f => { try { f(Object.assign({ type: tipo }, ev || {})); } catch (e) {} });
  const voltas = () => { while (H.pend > 0) { H.pend--; if (H.i <= 0) continue; H.i--; loc.search = H.pilha[H.i].search; loc.hash = H.pilha[H.i].hash; evento('popstate', { state: null }); } };
  const corpo = Object.assign(mk('body'), { filhos: [], appendChild(e) { corpo.filhos.push(e); e.remove = () => { const i = corpo.filhos.indexOf(e); if (i >= 0) corpo.filhos.splice(i, 1); }; return e; } });   /* H10-1174 · o quadro do envio entra e sai do corpo da página */
  class Dia extends Date { constructor(...a) { if (a.length) super(...a); else super(Date.now() + rel.agora); } static now() { return Date.now() + rel.agora; } }   /* a hora da página anda junto com o relógio de mão (`avanca`) */
  const doc = { getElementById: el, querySelector: () => null, querySelectorAll: () => [], createElement: t => { const e = mk('c'); e.tag = t; return e; }, addEventListener() {}, body: corpo, documentElement: mk('html'), head: mk('head'), referrer: '', title: '' };
  const ctx = { console: { log() {}, error() {}, warn() {} }, document: doc, localStorage: stor, sessionStorage: storSessao,
    navigator: { onLine: opc.onLine === true, userAgent: 'node' },
    location: { get href() { return 'https://x/gestao-operacional/' + loc.search + loc.hash; }, set href(v) { nav.push(String(v)); }, assign(v) { nav.push(String(v)); }, replace(v) { nav.push(String(v)); },
      get search() { return loc.search; }, pathname: '/gestao-operacional/', get hash() { return loc.hash; }, origin: 'https://x' },
    scrollTo() {}, history: { replaceState(a, b, u) { hist.push(String(u)); poeUrl(u); H.pilha[H.i] = { search: loc.search, hash: loc.hash }; },
      pushState(a, b, u) { if (u != null) poeUrl(u); H.pilha = H.pilha.slice(0, H.i + 1); H.pilha.push({ search: loc.search, hash: loc.hash }); H.i++; },
      back() { H.pend++; }, get length() { return H.pilha.length; } },
    confirm: m => { confirmas.push(String(m)); return opc.confirm ? opc.confirm(String(m), confirmas.length) : true; }, matchMedia: q => ({ matches: consulta(q, opc), media: q, addEventListener() {}, removeEventListener() {} }), innerWidth: opc.largura || 390, innerHeight: opc.altura || 800, fetch: opc.fetch || (() => Promise.reject(new Error('sem rede'))),
    setTimeout: (fn, ms) => poe(fn, ms, false), clearTimeout: tira, setInterval: (fn, ms) => poe(fn, ms, true), clearInterval: tira,
    addEventListener(tipo, f) { (ouvintes[tipo] = ouvintes[tipo] || []).push(f); }, removeEventListener() {}, requestAnimationFrame: () => 0,
    Promise, JSON, Math, Date: Dia, Number, String, Array, Object, RegExp, Error, parseInt, parseFloat, isFinite, isNaN, encodeURIComponent, decodeURIComponent, escape, unescape,
    btoa: s => Buffer.from(s, 'binary').toString('base64'), atob: s => Buffer.from(s, 'base64').toString('binary'), URL, URLSearchParams, Intl, Uint8Array, Map, Set, crypto: { randomUUID: () => 'tok-' + Math.random() }, print() {} };
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(js, ctx, { filename: 'unica/index.html' });
  const run = e => { try { return vm.runInContext(e, ctx); } catch (er) { return 'ESTOUROU: ' + er.message; } };
  if (opc.semLista !== true) {                                  /* a página NÃO lê arquivo de lista: os testes entregam a lista de teste a ela */
    ctx.__orgs = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/orgs-teste.json'), 'utf8'));
    run('montarLista(__orgs)');
  }
  const org = run('(orgAtual() || orgsOffline()[0] || {}).id') || null;   /* a organização do aparelho; sem nenhuma escolhida (várias na lista), a 1ª da fixture — só para o teste montar o cenário */
  /* `pronto()` espera a abertura da página (promessas do carregamento) terminar e entrega as voltas do histórico pendentes */
  const pronto = async () => { for (let i = 0; i < 8; i++) await new Promise(r => setImmediate(r)); voltas(); };
  /* H10-1174 · os quadros do envio por trás que estão na página agora; `quadro()` é o lado de lá: `diz(m)` manda uma mensagem como o Apps Script manda (origem googleusercontent), `ouviu` guarda o que a página respondeu a ele */
  const quadros = () => corpo.filhos.filter(e => e.tag === 'iframe');
  const quadro = () => { const q = quadros()[0]; if (!q) return null; const n = new URL(q.src).searchParams.get('n'), ouviu = [], janela = { postMessage: (m, alvo) => ouviu.push({ m: JSON.parse(JSON.stringify(m)), alvo }) };
    return { src: q.src, n, ouviu, janela, diz: (m, ev) => evento('message', Object.assign({ origin: ORIGEM_QUADRO_TESTE, source: janela, data: Object.assign({ sgo: 'quadro', n }, m) }, ev || {})) }; };
  return { quadros, quadro, run, el, ctx, org, loja, sessao, nav, hist, confirmas, pronto, avanca, voltas, evento, voltarDoAparelho: () => { H.pend++; voltas(); }, temporizadores: () => rel.fila.map(t => ({ ms: t.em - rel.agora, repete: !!t.cada })) };
}


module.exports = { comExemplos, BASE_ANTIGA, DEMO_ANTIGA, pagina, jsDe, consulta, REPO };
