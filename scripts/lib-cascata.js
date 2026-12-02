/* CASCATA DE BOLSO · para o Node responder «que tamanho de letra este elemento tem?» sem navegador (H10-1031 R5 r1 · crítica de 02/12/2026 · P2-6).
 *
 * `documento(html, css, { largura, altura })` devolve `{ document, getComputedStyle, naoEntendi }`: o HTML vira árvore, o CSS da página vira regras, e
 * `getComputedStyle(e)` responde `fontSize` e `display` pela cascata de verdade (origem do autor sobre a do navegador, `!important`, especificidade, ordem,
 * `@media` de largura/altura/orientação, herança, `font:inherit`). `getClientRects()` devolve vazio para o que está com `display:none` (ele ou um pai).
 * O bastante para rodar a sonda de fontes da porta (`sonda-porta.js`) sobre o HTML que a página REAL desenha (`lib-pagina.js`).
 *
 * O QUE ESTE DUBLÊ NÃO FAZ, e diz: não calcula posição nem altura (isso é do navegador: `prints.py`); seletor que ele não entende vai para `naoEntendi`
 * (o teste reprova se uma regra dessas mexer em letra ou em `display`); estado de ponteiro (`:hover`, `:active`, `:focus…`) e pseudo-elemento nunca casam. */
const VAZIOS = { area: 1, base: 1, br: 1, col: 1, embed: 1, hr: 1, img: 1, input: 1, link: 1, meta: 1, source: 1, track: 1, wbr: 1 };
const FECHA_P = { address: 1, article: 1, aside: 1, blockquote: 1, details: 1, div: 1, dl: 1, fieldset: 1, figure: 1, footer: 1, form: 1, h1: 1, h2: 1, h3: 1, h4: 1, h5: 1, h6: 1, header: 1, hr: 1, main: 1, nav: 1, ol: 1, p: 1, pre: 1, section: 1, table: 1, ul: 1 };
const DO_NAVEGADOR = 'button,input,select,textarea{font-size:13.3333px} h1{font-size:2em} h2{font-size:1.5em} h3{font-size:1.17em} h5{font-size:.83em} h6{font-size:.67em} small,sub,sup{font-size:.8333em} [hidden],head,script,style,template,title{display:none}';
const DE_PONTEIRO = { hover: 1, active: 1, focus: 1, 'focus-visible': 1, 'focus-within': 1, visited: 1, target: 1 };

function arvore(html) {
  const raiz = { nodeType: 9, tagName: '#document', childNodes: [], parentNode: null, attrs: {} };
  let no = raiz, ult = 0, m;
  const re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<\/([a-zA-Z][a-zA-Z0-9]*)\s*>|<([a-zA-Z][a-zA-Z0-9]*)((?:\s+[^\s"'<>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'<>=]+))?)*)\s*(\/?)>/gi;
  const texto = t => { if (t) no.childNodes.push({ nodeType: 3, textContent: t.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'), parentNode: no }); };
  while ((m = re.exec(html))) {
    texto(html.slice(ult, m.index)); ult = re.lastIndex;
    if (m[1]) { const t = m[1].toLowerCase(); let p = no; while (p && p !== raiz && p.tag !== t) p = p.parentNode; if (p && p !== raiz) no = p.parentNode; continue; }
    if (!m[2]) continue;
    const tag = m[2].toLowerCase(), attrs = {};
    (m[3] || '').replace(/([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>=]+)))?/g, (x, k, a, b, c) => { attrs[k.toLowerCase()] = a !== undefined ? a : b !== undefined ? b : c !== undefined ? c : ''; return ''; });
    if (FECHA_P[tag] && no.tag === 'p') no = no.parentNode;
    const e = { nodeType: 1, tag, tagName: tag.toUpperCase(), attrs, id: attrs.id || '', className: attrs.class || '', childNodes: [], parentNode: no };
    no.childNodes.push(e);
    if (!VAZIOS[tag] && !m[4]) no = e;
  }
  texto(html.slice(ult));
  return raiz;
}
const todos = (no, f) => { (no.childNodes || []).forEach(c => { if (c.nodeType === 1) { f(c); todos(c, f); } }); };
const filhosEl = e => (e.childNodes || []).filter(c => c.nodeType === 1);

/* ── seletores ── */
function composto(txt) {   /* um seletor composto (`a.b#c[d="e"]:not(.f)`) → { tag, id, classes, attrs, nots, pseudos, nunca, estranho } */
  const s = { tag: '', id: '', classes: [], attrs: [], nots: [], pseudos: [], nunca: false, estranho: false };
  let r = txt, m;
  if ((m = /^(\*|[a-zA-Z][a-zA-Z0-9-]*)/.exec(r))) { s.tag = m[1] === '*' ? '' : m[1].toLowerCase(); r = r.slice(m[0].length); }
  while (r) {
    if ((m = /^#([\w-]+)/.exec(r))) s.id = m[1];
    else if ((m = /^\.([\w-]+)/.exec(r))) s.classes.push(m[1]);
    else if ((m = /^\[([\w-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]/.exec(r))) s.attrs.push([m[1].toLowerCase(), m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4]]);
    else if ((m = /^::[\w-]+(?:\([^)]*\))?/.exec(r))) s.nunca = true;
    else if ((m = /^:not\(([^()]*)\)/.exec(r))) s.nots.push(composto(m[1].trim()));
    else if ((m = /^:([\w-]+)/.exec(r))) { const p = m[1].toLowerCase(); if (p === 'before' || p === 'after' || DE_PONTEIRO[p]) s.nunca = true; else if (['empty', 'first-child', 'last-child', 'checked', 'disabled', 'root'].indexOf(p) >= 0) s.pseudos.push(p); else s.estranho = true; }
    else { s.estranho = true; break; }
    r = r.slice(m[0].length);
  }
  return s;
}
function complexo(txt) {   /* `a b > c + d` → [{ c: composto, comb: ' ' | '>' | '+' | '~' | '' }] da esquerda para a direita */
  const partes = []; let comb = '';
  txt.trim().replace(/\s*([>+~])\s*/g, ' $1 ').split(/\s+/).forEach(p => { if (p === '>' || p === '+' || p === '~') { comb = p; return; } partes.push({ c: composto(p), comb: partes.length ? (comb || ' ') : '' }); comb = ''; });
  return partes;
}
const peso = partes => { const e = [0, 0, 0], soma = c => { if (c.id) e[0]++; e[1] += c.classes.length + c.attrs.length + c.pseudos.length; if (c.tag) e[2]++; c.nots.forEach(soma); }; partes.forEach(p => soma(p.c)); return e; };
function casaComposto(e, c) {
  if (!e || e.nodeType !== 1 || c.nunca || c.estranho) return false;
  if (c.tag && c.tag !== e.tag) return false;
  if (c.id && c.id !== e.id) return false;
  const cl = e.className ? e.className.trim().split(/\s+/) : [];
  if (c.classes.some(k => cl.indexOf(k) < 0)) return false;
  if (c.attrs.some(a => !(a[0] in e.attrs) || (a[1] !== undefined && e.attrs[a[0]] !== a[1]))) return false;
  if (c.nots.some(n => casaComposto(e, n))) return false;
  return c.pseudos.every(p => {
    const irm = e.parentNode ? filhosEl(e.parentNode) : [e];
    if (p === 'empty') return !e.childNodes.some(n => n.nodeType === 1 || (n.nodeType === 3 && n.textContent.length));
    if (p === 'first-child') return irm[0] === e;
    if (p === 'last-child') return irm[irm.length - 1] === e;
    if (p === 'checked') return 'checked' in e.attrs;
    if (p === 'disabled') return 'disabled' in e.attrs;
    return e.tag === 'html';   /* :root */
  });
}
function casa(e, partes, i) {
  if (i === undefined) i = partes.length - 1;
  if (!casaComposto(e, partes[i].c)) return false;
  if (i === 0) return true;
  const comb = partes[i].comb, pai = e.parentNode;
  if (comb === '>') return !!pai && pai.nodeType === 1 && casa(pai, partes, i - 1);
  if (comb === '+' || comb === '~') { const irm = pai ? filhosEl(pai) : [], k = irm.indexOf(e); if (comb === '+') return k > 0 && casa(irm[k - 1], partes, i - 1); return irm.slice(0, Math.max(0, k)).some(x => casa(x, partes, i - 1)); }
  for (let p = pai; p && p.nodeType === 1; p = p.parentNode) if (casa(p, partes, i - 1)) return true;
  return false;
}

/* ── folha de estilo ── */
function midia(cond, v) {
  return cond.split(',').some(alt => alt.trim().replace(/^@media\s*/, '').split(/\s+and\s+/).every(p => {
    p = p.trim().replace(/^\(|\)$/g, '').replace(/\s+/g, ''); let m;
    if (p === 'screen' || p === 'all') return true;
    if ((m = /^min-width:([\d.]+)px$/.exec(p))) return v.largura >= +m[1];
    if ((m = /^max-width:([\d.]+)px$/.exec(p))) return v.largura <= +m[1];
    if ((m = /^min-height:([\d.]+)px$/.exec(p))) return v.altura >= +m[1];
    if ((m = /^max-height:([\d.]+)px$/.exec(p))) return v.altura <= +m[1];
    if (p === 'orientation:landscape') return v.largura > v.altura;
    if (p === 'orientation:portrait') return v.largura <= v.altura;
    return false;   /* print, prefers-reduced-motion, hover… : não valem numa tela comum */
  }));
}
function folha(css, v, origem, regras, naoEntendi) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\(\s*"[^"]*"\s*\)/g, 'url(x)');
  const bloco = (txt, vale) => {
    let i = 0;
    while (i < txt.length) {
      const a = txt.indexOf('{', i); if (a < 0) break;
      const pre = txt.slice(i, a).trim(); let prof = 1, j = a + 1;
      while (j < txt.length && prof) { if (txt[j] === '{') prof++; else if (txt[j] === '}') prof--; j++; }
      const dentro = txt.slice(a + 1, j - 1); i = j;
      if (/^@media/i.test(pre)) { bloco(dentro, vale && midia(pre, v)); continue; }
      if (pre[0] === '@' || !vale) continue;
      const decl = [];
      dentro.split(';').forEach(d => { const k = d.indexOf(':'); if (k < 0) return; let val = d.slice(k + 1).trim(), imp = false; if (/!important$/i.test(val)) { imp = true; val = val.replace(/\s*!important$/i, ''); } decl.push({ p: d.slice(0, k).trim().toLowerCase(), v: val, imp }); });
      pre.split(',').forEach(sel => {
        const partes = complexo(sel);
        if (partes.some(p => p.c.estranho)) { naoEntendi.push({ seletor: sel.trim(), mexeEm: decl.map(d => d.p).filter(p => p === 'font' || p === 'font-size' || p === 'display') }); return; }
        if (partes.some(p => p.c.nunca)) return;
        regras.push({ partes, peso: peso(partes), decl, origem, n: regras.length });
      });
    }
  };
  bloco(css, true);
}

function documento(html, css, opc) {
  const v = { largura: (opc && opc.largura) || 390, altura: (opc && opc.altura) || 844 }, regras = [], naoEntendi = [], raiz = arvore(html), els = [];
  folha(DO_NAVEGADOR, v, 0, regras, []);
  folha(css, v, 1, regras, naoEntendi);
  todos(raiz, e => els.push(e));
  const memo = new Map();
  const proprio = e => {   /* o que a cascata declara para ESTE elemento: { 'font-size', display } (sem herança) */
    if (memo.has(e)) return memo.get(e);
    const r = {}, ach = [];
    regras.forEach(g => { if (casa(e, g.partes)) g.decl.forEach(d => { if (d.p === 'font' || d.p === 'font-size' || d.p === 'display') ach.push({ d, g }); }); });
    if (e.attrs.style) e.attrs.style.split(';').forEach(d => { const k = d.indexOf(':'); if (k > 0) { const p = d.slice(0, k).trim().toLowerCase(); if (p === 'font' || p === 'font-size' || p === 'display') ach.push({ d: { p, v: d.slice(k + 1).trim().replace(/\s*!important$/i, ''), imp: /!important/i.test(d) }, g: { origem: 2, peso: [0, 0, 0], n: 1e9 } }); } });
    ach.sort((a, b) => (a.d.imp - b.d.imp) || (a.g.origem - b.g.origem) || (a.g.peso[0] - b.g.peso[0]) || (a.g.peso[1] - b.g.peso[1]) || (a.g.peso[2] - b.g.peso[2]) || (a.g.n - b.g.n));
    ach.forEach(x => { if (x.d.p === 'display') r.display = x.d.v; else if (x.d.p === 'font-size') r['font-size'] = x.d.v; else { const m = /([\d.]+(?:px|em|rem|%))/.exec(x.d.v); r['font-size'] = m ? m[1] : 'inherit'; } });
    memo.set(e, r); return r;
  };
  const tamanho = e => {
    if (!e || e.nodeType !== 1) return 16;
    const val = proprio(e)['font-size'], pai = () => tamanho(e.parentNode); let m;
    if (!val || val === 'inherit' || val === 'unset') return pai();
    if ((m = /^([\d.]+)px$/.exec(val))) return +m[1];
    if ((m = /^([\d.]+)em$/.exec(val))) return +m[1] * pai();
    if ((m = /^([\d.]+)rem$/.exec(val))) return +m[1] * 16;
    if ((m = /^([\d.]+)%$/.exec(val))) return +m[1] / 100 * pai();
    throw new Error('lib-cascata: tamanho de letra que não sei ler: «' + val + '»');
  };
  const some = e => { for (let p = e; p && p.nodeType === 1; p = p.parentNode) if (proprio(p).display === 'none') return true; return false; };
  const sel = s => s.split(',').map(complexo);
  els.forEach(e => {
    e.closest = s => { const L = sel(s); for (let p = e; p && p.nodeType === 1; p = p.parentNode) if (L.some(x => casa(p, x))) return p; return null; };
    e.getClientRects = () => (some(e) ? [] : [{}]);
    e.getAttribute = k => (k in e.attrs ? e.attrs[k] : null);
  });
  const document = { querySelectorAll: s => { const L = sel(s); return els.filter(e => L.some(x => casa(e, x))); }, querySelector: s => document.querySelectorAll(s)[0] || null, getElementById: id => els.find(e => e.id === id) || null };
  const getComputedStyle = e => ({ fontSize: String(+tamanho(e).toFixed(4)) + 'px', display: some(e) ? 'none' : (proprio(e).display || '') });
  return { document, getComputedStyle, naoEntendi, regras: regras.length, elementos: els.length };
}
module.exports = { documento };
