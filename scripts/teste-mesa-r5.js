/* PORTÃO DA LANÇADORA · MESA r5 (respostas do Tobia de 30/11/2026) + consertos baratos do pacote de notas (c56, 28/11).
 *
 *   node scripts/teste-mesa-r5.js                       (de dentro do repositório da lançadora; sai 0 se verde)
 *   node scripts/teste-mesa-r5.js <outro-index.html>    roda sobre outro arquivo (o «antes», para ver vermelho)
 *
 * O que a Mesa r5 decidiu e este portão prende (a letra do Tobia entre aspas):
 *   G1 · «Mantenha laranja Mandu e use letra azul-marinho!» → o botão que GRAVA é o laranja da marca (#FF6E00) com letra azul-marinho (≥ 4,5 : 1, medido aqui pela fórmula
 *        da WCAG sobre as cores declaradas no CSS). Nenhum botão usa branco sobre o laranja da marca (2,81 : 1) nem o laranja-escuro #B24D00 de fundo.
 *   G5 · «Use os dois papéis com marinho lê e laranja grava.» → em toda tela: azul-marinho = ler ou abrir; laranja da marca com letra marinho = gravar.
 *   G2 · a tarja «Teste» em UMA linha: «TESTE · treino, não vale para a oficial» (36 px no celular; eram 64).
 *   G3 · Receber · Abrir · Fechar logo abaixo do «Ler QR», SÓ no celular (< 768 px); o quadro «No galpão agora» desce; o tablet fica como estava.
 *   G4 · «retrato de …» vira «dados de …», com a FAIXA DE ESTADO separada do «Sincronizar» (I3): «1 guardado · sem sinal: vai quando houver» acima do botão; o botão só age.
 * Do pacote: I2 · «Tentar de novo» dentro do aviso vermelho «NÃO guardou» (Receber, Abrir, Fechar) · E1 · a escolha diz «Este aparelho lembra o App completo. Esquecer» (texto da R5 + D51, 02/12: nada abre sozinho)
 *   quando o aparelho lembra o modo · E2 · «Sair deste aparelho» à parte dos outros links (R5, 02/12: «Portal Mandū» e «Sair deste aparelho» nas duas pontas da barra da porta; o rodapé fica com «Instalar o ícone»).
 * CRÍTICA r1 (crítico independente, 30/11/2026; Início 26 → 32, escolha 27 → 29) · 3 consertos, cada um com asserts e mutante aqui (seções r1-1, r1-2, r1-3):
 *   r1-1 (M1) · dados com mais de 6 h: a pílula «dados de …» fica âmbar e diz «antigos: toque em «Sincronizar»». Só avisa: o P0 de 30/11 tirou a ida automática e ela não volta.
 *   r1-2 (M2) · a faixa de estado e o «Sincronizar» ficam num grupo preso só (`#sync-grupo`): a contagem «N guardado» segue à vista ao rolar.
 *   r1-3 (m1) · «Enviar N de …» (a caixa da fila, na escolha e na lista) veste o papel «gravar»: laranja da marca com letra marinho.
 *   `MUTANTES=<trecho> node scripts/teste-mesa-r5.js` roda só os mutantes cujo nome contém o trecho (para conferir um conserto; o portão é a rodada inteira, sem filtro).
 * A altura da tarja e a posição dos gestos DE VERDADE saem do navegador (prévia `scripts/previa-r5.js` + `prints.py`, `medidas.json`); aqui ficam a regra e os mutantes.
 * Executa o JavaScript REAL de `unica/index.html` (vm + DOM de mentira, `lib-pagina.js`), com fixture SINTÉTICA. Um mutante (ou mais) por item prova o vermelho. */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const agora = () => new Date().toISOString();
const ORG = 'org-teste-a', TREINO = 'org-teste-treino', DEMO = 'org-teste-demo', LOTE = 'REC-20261001-001';
const UMA = [{ id: ORG, nome: 'Organização A', grupo: 'producao' }];
const CAD = extra => Object.assign({ etapas: [{ id: 'QUE', nome: 'Quebra', tipo: 'Beneficiamento', cad: [] }], ord: { REC: 1, QUE: 3 }, operadores: [['OP-1', 'Pessoa Exemplo']], lotes: [], geradoEm: agora(),
  comunidades: [['C1', 'Comunidade Exemplo 1']], familias: [['F1', 'Família Exemplo 1', 'C1']], materias: [['Produto Exemplo', 'Cadeia Exemplo']], fichas: {} }, extra || {});
const COM_LOTE = () => CAD({ lotes: [[LOTE, 'Produto Exemplo', 'Cadeia Exemplo', 128, 'REC', 0, 5]], abertas: [['QUE-20261002-001', 'QUE', 'Produto Exemplo', 'Cadeia Exemplo', 90]],
  fichas: { [LOTE]: ['Produto Exemplo', 'REC', 'Recebido', '2026-10-01', 150, 128, [['Comunidade Exemplo 1', 150]], [['Família Exemplo 1', 150]], 1, 22, 0, null, null, 0] } });
const item = (tk, estado, org) => ({ token: tk, tipo: 'receber', org: org || ORG, estado, quando: agora(), enviadoEm: estado === 'enviado' ? agora() : undefined, codigo: estado === 'enviado' ? 'REC-20261001-00' + tk.slice(-1) : undefined,
  payload: { produto: 'Produto Exemplo', itens: [{ familia: 'F1', kg: 5 }] } });
const LOJA = (fila, cad, orgs, extra) => { const os = orgs || UMA, id = os[0].id;
  return Object.assign({ lu_lista_porteiro_v1: JSON.stringify({ orgs: os, em: agora(), quem: 'org' }), estoque_offline_v1: JSON.stringify({ fila: fila || [], cadastros: { [id]: cad || CAD() }, operador: {}, orgOffline: id, recebidas: [id] }) }, extra || {}); };
const vis = h => String(h).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

/* o CSS: as regras de TODA largura (sem os blocos `@media`), a declaração de um seletor EXATO (sozinho ou em lista), as cores e o contraste da WCAG */
const semMedia = css => { let o = '', i = 0; for (;;) { const k = css.indexOf('@media', i); if (k < 0) return o + css.slice(i); o += css.slice(i, k); let j = css.indexOf('{', k), n = 1; for (j++; j < css.length && n; j++) { if (css[j] === '{') n++; else if (css[j] === '}') n--; } i = j; } };
const regras = css => { const out = []; let m; const re = /([^{}]+)\{([^{}]*)\}/g, limpo = semMedia(css).replace(/\/\*[\s\S]*?\*\//g, ''); while ((m = re.exec(limpo))) out.push({ sels: m[1].split(',').map(x => x.trim()), corpo: m[2] }); return out; };
const decl = (rs, sel) => rs.filter(r => r.sels.indexOf(sel) >= 0).map(r => r.corpo).join(';');
const prop = (corpo, p) => { let v = ''; corpo.split(';').forEach(d => { const i = d.indexOf(':'); if (i > 0 && d.slice(0, i).trim() === p) v = d.slice(i + 1).trim(); }); return v; };
const px = (corpo, p) => { const m = /^([\d.]+)px/.exec(prop(corpo, p)); return m ? +m[1] : null; };
const hexDe = (rs, v) => { const m = /^var\((--[\w-]+)\)/.exec(v); if (m) { const d = new RegExp(m[1] + ':(#[0-9A-Fa-f]{3,6})').exec(decl(rs, ':root')); v = d ? d[1] : ''; }
  const h = /^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})\b/.exec(v); return h ? (h[1].length === 3 ? h[1].replace(/./g, '$&$&') : h[1]).toUpperCase() : ''; };
const luz = h => { const c = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contraste = (a, b) => { if (!a || !b) return 0; const x = luz(a), y = luz(b); return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 100) / 100; };
const virg = n => String(n).replace('.', ',');
const LARANJA = 'FF6E00', MARINHO = '0E2A47', ESCURO = 'B24D00';

async function roda(indexTxt) {
  let falhas = 0; const log = [];
  const ok = (c, m) => { if (!c) falhas++; log.push((c ? '  ✅ ' : '  ❌ ') + m); };
  const eq = (m, g, e) => ok(JSON.stringify(g) === JSON.stringify(e), m + ' → ' + JSON.stringify(g) + (JSON.stringify(g) === JSON.stringify(e) ? '' : '  (esperado ' + JSON.stringify(e) + ')'));
  const js = jsDe(indexTxt), css = (/<style>([\s\S]*?)<\/style>/.exec(indexTxt) || [])[1] || '', rs = regras(css);
  const cores = sel => { const d = decl(rs, sel); return { fundo: hexDe(rs, prop(d, 'background')), letra: hexDe(rs, prop(d, 'color')) }; };
  /* a aba já escolheu o Galpão/Campo (`sessionStorage.modo`), salvo quando o teste quer a tela da escolha (`escolha: true`) */
  const abre = async opc => { opc = opc || {}; const P = pagina(js, Object.assign({ semLista: true, largura: 360, onLine: false, sessao: opc.escolha ? {} : { modo: 'galpao' }, loja: LOJA([item('tk-1', 'guardado')]) }, opc)); await P.pronto();
    P.html = () => String(P.el('app').innerHTML); P.inicio = () => { P.run("TELA = { nome:'inicio', form:null }; render();"); return P.html(); }; return P; };
  const secao = async (n, f) => { try { await f(); } catch (e) { ok(false, n + ' · a seção estourou: ' + e.message); } };
  const botoesGrandes = () => { const out = {}; let m; const re = /<button class="grande([^"]*)" id="([\w-]+)"/g; while ((m = re.exec(js))) (out[m[2]] = out[m[2]] || []).push(m[1].trim()); return out; };

  /* G1 · o laranja da marca fica, a letra é azul-marinho */
  await secao('G1', async () => {
    const raiz = decl(rs, ':root');
    eq('G1 · os dois tons do CSS são os da marca: `--orange` e `--navy`', [hexDe(rs, 'var(--orange)'), hexDe(rs, 'var(--navy)'), /--orange:#FF6E00/.test(raiz)], [LARANJA, MARINHO, true]);
    const c = contraste(MARINHO, LARANJA);
    ok(c >= 4.5, 'G1 · CONTRASTE MEDIDO · letra azul-marinho #' + MARINHO + ' sobre o laranja da marca #' + LARANJA + ' = ' + virg(c) + ' : 1 (piso 4,5; branco sobre o mesmo laranja = ' + virg(contraste('FFFFFF', LARANJA)) + ' : 1)');
    const QUEM = [['.grande.grava', '«Guardar no aparelho», «Usar num Abrir», «Fechar esta operação»'], ['.sync.pend', '«Sincronizar» com o que enviar'], ['.ac.prim', 'Receber · Abrir · Fechar'], ['.toast-bt.grava', '«Tentar de novo» do aviso'], ['.bt.lar', 'botão pequeno laranja']];
    const med = QUEM.map(q => { const k = cores(q[0]); return [q[0], k.fundo, k.letra, contraste(k.letra, k.fundo)]; });
    ok(med.every(m => m[1] === LARANJA && m[2] === MARINHO && m[3] >= 4.5), 'G1 · todo botão que grava: fundo #' + LARANJA + ', letra #' + MARINHO + ' · ' + med.map(m => m[0] + ' ' + virg(m[3]) + ' : 1').join(' · '));
    ok(hexDe(rs, prop(decl(rs, '.ac.prim .s'), 'color')) === MARINHO, 'G1 · a linha pequena dentro do gesto laranja também é marinho (o cinza #5A6472 sobre o laranja daria ' + virg(contraste('5A6472', LARANJA)) + ' : 1)');
    const ruins = regras(css.replace(/@media[^{]*\{/g, '')).filter(r => { const f = hexDe(rs, prop(r.corpo, 'background')), l = hexDe(rs, prop(r.corpo, 'color')); return (f === LARANJA && (l === 'FFFFFF' || !l && /color:#fff/i.test(r.corpo))) || f === ESCURO; }).map(r => r.sels.join(','));
    eq('G1 · nenhuma regra do CSS põe branco sobre o laranja da marca nem usa o laranja-escuro #' + ESCURO + ' de fundo', ruins, []);
    ok(!/B24D00/i.test(decl(rs, '.sync') + decl(rs, '.sync.pend') + decl(rs, '.sync::before')) && !/orange-dark/.test(decl(rs, '.sync') + decl(rs, '.sync.pend')), 'G1 · o «Sincronizar» largou o laranja-escuro (fundo, letra, contorno e ícone)');
  });

  /* G5 · dois papéis: marinho lê ou abre, laranja grava */
  await secao('G5', async () => {
    const base = cores('.grande'), pri = cores('.lu-bt.pri');
    ok(base.fundo === MARINHO && base.letra === 'FFFFFF' && contraste(base.letra, base.fundo) >= 4.5, 'G5 · o botão principal sem papel de gravar é azul-marinho com letra branca (' + virg(contraste(base.letra, base.fundo)) + ' : 1)');
    ok(pri.fundo === MARINHO && pri.letra === 'FFFFFF', 'G5 · no painel e no QR de instalação o principal só lê ou abre: marinho');
    const B = botoesGrandes(), grava = Object.keys(B).filter(id => B[id].some(c => /\bgrava\b/.test(c))).sort();
    eq('G5 · quem veste o laranja (`.grava`) é quem grava, e só: Guardar (Receber, Abrir, Fechar), «Fechar esta operação», «Usar num Abrir» e «Receber em <ponto>» (H10-1091, 11/12: o mesmo gesto do Receber laranja do Início)', [grava, (B['btn-guardar'] || []).length, (B['btn-guardar'] || []).every(c => /\bgrava\b/.test(c))], [['btn-fechar-op', 'btn-guardar', 'btn-receber-ponto', 'btn-usar-abrir'], 3, true]);
    const LE = ['btn-abrir-geral', 'prep-comecar', 'btn-entrar-porteiro', 'sub-abrir', 'btn-lerqr'];   /* as duas portas saíram daqui em 02/12 (R5): não são mais `.grande`; a regra delas está logo abaixo */
    eq('G5 · quem lê ou abre NÃO veste o laranja: «Continuar», «Começar», «Entrar com o Google», «Abrir o Estoque», «Ler QR/Ler outro»', LE.map(id => !!B[id] && B[id].every(c => !/\bgrava\b/.test(c))), LE.map(() => true));
    ok(css.indexOf('.grande.grava{') > 0 && css.indexOf('.grande:disabled{') > css.indexOf('.grande.grava{'), 'G5 · a regra do desligado vem depois da do laranja (botão desligado não parece pronto para gravar)');
    { const P = await abre({ loja: LOJA([]) }), h = P.inicio(), tile = id => (new RegExp('<button class="([^"]*)" id="' + id + '"').exec(h) || [])[1];
      eq('G5 · no Início do celular: «Ler QR» marinho (`.qr-grande`), Receber laranja; Abrir e Fechar sem nada esperando ficam brancos', [tile('btn-lerqr'), tile('btn-receber'), tile('btn-abrir'), tile('btn-fechar')], ['qr-grande', 'ac prim', 'ac', 'ac']);
      eq('G5 · o «Ler QR» grande é marinho com letra branca', [hexDe(rs, prop(decl(rs, '.qr-grande'), 'background')), hexDe(rs, prop(decl(rs, '.qr-grande'), 'color'))], [MARINHO, 'FFFFFF']); }
    { const P = await abre({ loja: LOJA([], COM_LOTE()) }), h = P.inicio(), tile = id => (new RegExp('<button class="([^"]*)" id="' + id + '"').exec(h) || [])[1];
      eq('G5 · com lote esperando e operação aberta, Abrir e Fechar vestem o laranja', [tile('btn-abrir'), tile('btn-fechar')], ['ac prim', 'ac prim']);
      P.run("abrirFicha('" + ORG + "', '" + LOTE + "', 'inicio')"); await P.pronto();
      ok(/<button class="grande grava" id="btn-usar-abrir">Usar num Abrir<\/button>/.test(P.html()), 'G5 · na ficha do lote, «Usar num Abrir» é laranja com letra marinho');
      P.run("TELA = { nome:'receber', form:{ itens:[{ familia:'F1', nome:'Família Exemplo 1', kg:'5' }], busca:'', comunidade:'C1', produto:'Produto Exemplo', obs:'' } }; render();");
      ok(/<button class="grande grava" id="btn-guardar"/.test(P.html()), 'G5 · no Receber, «Guardar no aparelho» é laranja com letra marinho'); }
    { const P = await abre({ escolha: true, onLine: true }), h = P.html();
      eq('G5 · na escolha (R5, 02/12: a porta dupla aprovada), as portas abrem e NÃO vestem o laranja: Galpão/Campo com botão creme, App completo com botão na cor do programa', [P.run('TELA.nome'), /<button type="button" class="pe-bt" id="porta-galpao"/.test(h), /<button type="button" class="pe-bt" id="porta-completo"/.test(h), /class="[^"]*\bgrava\b[^"]*" id="porta-/.test(h), prop(decl(rs, '.pe-galpao .pe-bt'), 'background'), prop(decl(rs, '.pe-completo .pe-bt'), 'background')], ['escolha', true, true, false, 'var(--creme)', 'var(--prog)']); }
    { const P = await abre({ largura: 768, altura: 1024 }), h = P.inicio();
      eq('G5 · no tablet a mesma regra: Receber laranja, «Ler QR» marinho', [/<button class="ac prim" id="btn-receber">/.test(h), /<button class="ac qr" id="btn-lerqr">/.test(h)], [true, true]); }
  });

  /* G2 · a tarja «Teste» em uma linha */
  await secao('G2', async () => {
    const P = await abre({ loja: LOJA([], CAD(), [{ id: TREINO, nome: 'Organização A · Teste', grupo: 'producao' }]) }); P.inicio();
    const t = P.el('tarja-teste');
    eq('G2 · a tarja diz, numa frase só: «TESTE · treino, não vale para a oficial»', [t.hidden, String(t.innerHTML), vis(t.innerHTML)], [false, '<b>Teste</b> · treino, não vale para a oficial', 'Teste · treino, não vale para a oficial']);
    const r = decl(rs, '.tarja-teste'), b = decl(rs, '.tarja-teste b'), pad = (/padding:calc\((\d+)px \+ env\(safe-area-inset-top,0px\)\) (\d+)px (\d+)px/.exec(r) || []).map(Number), lh = px(r, 'line-height');
    const alt = pad.length ? pad[1] + lh + pad[3] : 0;
    ok(/text-transform:uppercase/.test(b) && !/display:inline-block/.test(b), 'G2 · «TESTE» em maiúsculas pelo CSS, dentro da frase (não é mais uma etiqueta que empurra o texto para a 2ª linha)');
    ok(alt > 0 && alt <= 40, 'G2 · altura de uma linha pelo CSS: ' + (pad[1] || '?') + ' + ' + lh + ' + ' + (pad[3] || '?') + ' = ' + alt + ' px (meta ~36; eram 64 no celular). A medida do navegador sai no `medidas.json` da prévia');
    const largura = vis(t.innerHTML).length * 14 * 0.6;
    ok(largura <= 360 - 2 * (pad[2] || 16), 'G2 · cabe numa linha a 360 px: ' + vis(t.innerHTML).length + ' caracteres × 14 px ≈ ' + Math.round(largura) + ' px de ' + (360 - 2 * (pad[2] || 16)) + ' (estimativa; a quebra de verdade sai no print)');
    ok(/body\.em-teste #sync-grupo\{top:var\(--tarja-h,36px\)\}/.test(css) && /t\.offsetHeight \|\| 36/.test(js), 'G2 · o «Sincronizar» preso (o grupo dele, crítica r1) desce a altura nova da tarja (36 px quando o navegador não mede)');
    const D = await abre({ loja: LOJA([], CAD(), [{ id: DEMO, nome: 'Demonstração Exemplo', grupo: 'demonstracao' }]) }); D.inicio();
    eq('G2 · a demonstração também em uma linha, sem falar em «oficial»', vis(D.el('tarja-teste').innerHTML), 'Teste · treino e demonstração, não vale');
  });

  /* G3 · os 3 gestos sobem, só no celular */
  await secao('G3', async () => {
    const ordem = (h, ids) => ids.map(i => h.indexOf(i));
    const cresce = v => v.every((x, i) => x >= 0 && (i === 0 || x > v[i - 1]));
    { const P = await abre({ loja: LOJA([item('tk-1', 'guardado')], COM_LOTE()) }), h = P.inicio();
      const o = ordem(h, ['id="btn-lerqr"', 'id="acoes"', 'id="chips-cadeia"', 'id="regua"', 'id="btn-estoque"', '<ul class="fila">']);
      ok(cresce(o), 'G3 · celular (360 px): «Ler QR» → Receber · Abrir · Fechar → filtro de cadeia → «No galpão agora» → «Estoque por etapa» → lançamentos · posições ' + JSON.stringify(o));
      const entre = h.slice(h.indexOf('id="btn-lerqr"'), h.indexOf('id="acoes"'));
      ok(!/class="sec"[^>]*>\s*<p class="lbl">No galpão agora/.test(entre) && !/id="chips-cadeia"/.test(entre), 'G3 · entre o «Ler QR» e os 3 gestos não há quadro nem filtro (logo abaixo)');
      eq('G3 · os 3 gestos seguem os mesmos, na mesma ordem, e cada um é um botão só', (h.match(/<button class="ac[^"]*" id="(btn-receber|btn-abrir|btn-fechar)"/g) || []).map(x => /id="([^"]+)"/.exec(x)[1]), ['btn-receber', 'btn-abrir', 'btn-fechar']);
      P.run('ligarInicio()'); P.el('btn-receber').onclick();
      eq('G3 · e seguem levando ao mesmo lugar (Receber abre o Receber)', P.run('TELA.nome'), 'receber'); }
    { const P = await abre({ largura: 768, altura: 1024, loja: LOJA([item('tk-1', 'guardado')], COM_LOTE()) }), h = P.inicio();
      const o = ordem(h, ['id="chips-cadeia"', 'id="acoes-b2"', 'id="b2"', 'id="b2-detalhe"']);
      ok(cresce(o) && !/id="acoes"/.test(h) && !/id="sec-acoes"/.test(h) && !/class="qr-grande"/.test(h), 'G3 · tablet (768 px): fica como estava (filtro → «O que fazer agora» com as 4 peças → etapas e detalhe) · posições ' + JSON.stringify(o)); }
    { const P = await abre({ largura: 767, altura: 1024, loja: LOJA([], COM_LOTE()) }), h = P.inicio();
      ok(/id="acoes"/.test(h) && h.indexOf('id="acoes"') < h.indexOf('id="regua"'), 'G3 · a 767 px ainda é celular: os gestos em cima'); }
  });

  /* G4 + I3 · «dados de» e a faixa de estado separada do botão */
  await secao('G4', async () => {
    const tudo = async opc => { const P = await abre(opc), h = P.inicio(); const m = /<button class="([^"]*)" id="btn-enviar">([\s\S]*?)<\/button>/.exec(h) || [], e = /<p class="([^"]*)" id="sync-estado" role="status">([\s\S]*?)<\/p>/.exec(h) || [];
      return { h, classe: m[1] || '', botao: vis(m[2] || ''), estCls: e[1] || '', estado: vis(e[2] || ''), antes: h.indexOf('id="sync-estado"') >= 0 && h.indexOf('id="sync-estado"') < h.indexOf('id="btn-enviar"') }; };
    const umSem = await tudo(), doisSem = await tudo({ loja: LOJA([item('tk-1', 'guardado'), item('tk-2', 'guardado')]) }), umCom = await tudo({ onLine: true }), doisCom = await tudo({ onLine: true, loja: LOJA([item('tk-1', 'guardado'), item('tk-2', 'guardado')]) });
    const nadaCom = await tudo({ onLine: true, loja: LOJA([item('tk-1', 'enviado')]) }), nadaSem = await tudo({ loja: LOJA([item('tk-1', 'enviado')]) });
    eq('I3 · a faixa de estado diz o que há e o que vai acontecer, antes do toque (com a concordância)', [umSem.estado, doisSem.estado, umCom.estado, doisCom.estado, nadaCom.estado, nadaSem.estado],
      ['1 guardado · sem sinal: vai quando houver', '2 guardados · sem sinal: vão quando houver', '1 guardado · ainda não está na planilha', '2 guardados · ainda não estão na planilha', 'Nada esperando envio', 'Nada esperando envio · sem sinal']);
    eq('I3 · ela fica ACIMA do botão, nos 6 estados', [umSem, doisSem, umCom, doisCom, nadaCom, nadaSem].map(x => x.antes), [true, true, true, true, true, true]);
    eq('I3 · o botão só age: o rótulo é «Sincronizar» e mais nada (a contagem saiu de dentro dele)', [umSem.botao, doisCom.botao, nadaCom.botao, /sync-n/.test(umSem.h + doisCom.h)], ['Sincronizar', 'Sincronizar', 'Sincronizar', false]);
    eq('I3 · a classe do botão segue dizendo o estado: guardado com sinal · guardado sem sinal · nada com sinal · nada sem sinal', [umCom.classe, umSem.classe, nadaCom.classe, nadaSem.classe], ['sync pend', 'sync pend sem-sinal', 'sync', 'sync sem-sinal']);
    eq('I3 · e a da faixa também (a bolinha laranja só com lançamento guardado)', [umCom.estCls, umSem.estCls, nadaCom.estCls], ['sync-estado pend', 'sync-estado pend sem-sinal', 'sync-estado']);
    ok(!/<button[^>]*id="sync-estado"/.test(umSem.h) && px(decl(rs, '.sync-estado'), 'font-size') >= 14 && contraste(hexDe(rs, prop(decl(rs, '.sync-estado'), 'color')), 'FFFFFF') >= 4.5, 'I3 · a faixa é texto (não se toca), de ' + px(decl(rs, '.sync-estado'), 'font-size') + ' px, que se lê (' + virg(contraste(hexDe(rs, prop(decl(rs, '.sync-estado'), 'color')), 'FFFFFF')) + ' : 1)');
    eq('G4 · a pílula do Início diz «dados de …» (a hora, uma vez só no topo)', [/<span class="pill" id="pill-retrato">dados de \d\d\/\d\d, \d\d:\d\d<\/span>/.test(umSem.h), (vis(umSem.h.split('id="acoes"')[0]).match(/dados de/g) || []).length], [true, 1]);
    /* nenhuma tela escreve «retrato»: Início vazio (celular e tablet), Estoque vazio, ficha achada e não achada */
    const telas = [];
    { const P = await abre({ loja: LOJA([]) }); telas.push(['Início vazio', vis(P.inicio())]); P.run("TELA = { nome:'estoque' }; render();"); telas.push(['Estoque vazio', vis(P.html())]);
      P.run("abrirFicha('" + ORG + "', 'REC-20200101-009', 'inicio')"); await P.pronto(); telas.push(['ficha não achada', vis(P.html())]); }
    { const P = await abre({ largura: 768, altura: 1024, loja: LOJA([]) }); telas.push(['Início vazio no tablet', vis(P.inicio())]); }
    { const P = await abre({ loja: LOJA([item('tk-1', 'guardado')], COM_LOTE()) }); P.inicio(); P.run("abrirFicha('" + ORG + "', '" + LOTE + "', 'inicio')"); await P.pronto(); telas.push(['ficha do lote', vis(P.html())]); }
    eq('G4 · nenhuma dessas telas escreve «retrato»: ' + telas.map(t => t[0]).join(' · '), telas.filter(t => /retrato/i.test(t[1])).map(t => t[0]), []);
    ok(/segundo os dados deste aparelho/.test(telas[0][1]) && /nos dados deste aparelho/.test(telas[1][1]) && /\(dados de \d\d\/\d\d, \d\d:\d\d\)/.test(telas[2][1]) && /dados de \d\d\/\d\d/.test(telas[4][1]), 'G4 · e escrevem «dados»: «segundo os dados deste aparelho» · «nos dados deste aparelho» · «(dados de …)» · a pílula da ficha');
    const literais = (js.replace(/\/\*[\s\S]*?\*\//g, '').match(/'[^'\n]*'/g) || []).filter(x => /retrato/i.test(x.replace(/id="[\w-]*retrato"/g, '')));
    eq('G4 · nenhum texto do código (fora dos comentários e dos `id`) diz «retrato»', literais, []);
  });

  /* r1-1 · crítica r1 (M1) · dado velho se vê: a pílula âmbar depois de 6 h; só avisa, nunca navega */
  await secao('r1-1', async () => {
    const ha = h => new Date(Date.now() - h * 3600e3).toISOString();
    const pil = async (geradoEm, opc) => { const P = await abre(Object.assign({ onLine: true, loja: LOJA([], CAD({ geradoEm })) }, opc || {})), h = P.inicio(), m = /<span class="([^"]*)" id="pill-retrato">([\s\S]*?)<\/span>/.exec(h) || []; return { P, h, classe: m[1] || '', texto: vis(m[2] || '') }; };
    const sete = await pil(ha(7)), uma = await pil(ha(1)), quase = await pil(ha(5.9)), dias = await pil(ha(96)), ruim = await pil('data ilegível'), tab = await pil(ha(7), { largura: 768, altura: 1024 });
    eq('r1-1 · dados de 7 h atrás: a pílula fica âmbar (`pill velho`) e diz o que fazer', [sete.classe, /^dados de \d\d\/\d\d, \d\d:\d\d · antigos: toque em «Sincronizar»$/.test(sete.texto)], ['pill velho', true]);
    eq('r1-1 · dados de 1 h e de 5,9 h: a pílula segue cinza, sem «antigos»', [uma.classe, /antigos/.test(uma.texto), quase.classe], ['pill', false, 'pill']);
    eq('r1-1 · 4 dias, data ilegível e o tablet: âmbar também', [dias.classe, ruim.classe, tab.classe], ['pill velho', 'pill velho', 'pill velho']);
    const k = cores('.pill.velho'), c = contraste(k.letra, k.fundo);
    ok(c >= 4.5 && k.fundo !== hexDe(rs, prop(decl(rs, '.pill'), 'background')), 'r1-1 · o âmbar se lê (#' + k.letra + ' sobre #' + k.fundo + ' = ' + virg(c) + ' : 1) e a palavra «antigos» diz o mesmo sem depender da cor');
    sete.P.run('ligarInicio()'); sete.P.avanca(10 * 60000); await sete.P.pronto();
    eq('r1-1 · SÓ AVISA (P0 de 30/11): com sinal e dados de 7 h, 10 minutos depois o aparelho não foi a lugar nenhum, não há contagem de envio e a tela segue no Início', [sete.P.nav.length, sete.P.run('autoPrecisa()'), /id="faixa-auto"/.test(String(sete.P.el('slot-auto').innerHTML)), sete.P.run('TELA.nome')], [0, '', false, 'inicio']);
    ok(/<span class="pill velho" id="pill-retrato">/.test(sete.h) && !/<(button|a) [^>]*id="pill-retrato"/.test(sete.h) && !/getElementById\('pill-retrato'\)/.test(js), 'r1-1 · a pílula é um <span>: não se toca e nenhum código liga gesto a ela');
  });

  /* r1-2 · crítica r1 (M2) · a faixa de estado e o «Sincronizar» num grupo preso só */
  await secao('r1-2', async () => {
    const grupo = h => (/<div class="sync-grupo" id="sync-grupo">([\s\S]*?)<\/div>/.exec(h) || ['', ''])[1];
    const cel = (await abre()).inicio(), tab = (await abre({ largura: 768, altura: 1024 })).inicio(), g = grupo(cel);
    eq('r1-2 · a faixa de estado e o botão moram no MESMO grupo, nessa ordem, no celular e no tablet', [/^<p class="sync-estado pend sem-sinal" id="sync-estado" role="status">/.test(g), /<button class="sync pend sem-sinal" id="btn-enviar">Sincronizar<\/button>$/.test(g), vis(g), vis(grupo(tab))],
      [true, true, '1 guardado · sem sinal: vai quando houver Sincronizar', '1 guardado · sem sinal: vai quando houver Sincronizar']);
    const gr = decl(rs, '.sync-grupo'), bt = decl(rs, '.sync');
    ok(prop(gr, 'position') === 'sticky' && prop(gr, 'top') === '0' && hexDe(rs, prop(gr, 'background')) === 'FFFFFF' && +prop(gr, 'z-index') >= 1, 'r1-2 · o grupo é preso no topo (`position:sticky;top:0`), com fundo próprio (#FFFFFF, o do cartão) e acima do que rola');
    ok(!/position:sticky/.test(bt) && !prop(bt, 'top'), 'r1-2 · o botão sozinho não é mais o que fica preso (era ele, e a contagem ficava para trás)');
    ok(+prop(gr, 'z-index') < +prop(decl(rs, '.tarja-teste'), 'z-index') && /body\.em-teste #sync-grupo\{top:var\(--tarja-h,36px\)\}/.test(css), 'r1-2 · na organização de teste o grupo prende logo abaixo da tarja (e a tarja fica por cima)');
    ok(cel.indexOf('id="slot-auto"') > cel.indexOf('id="sync-grupo"') && !/slot-auto|pill-rede/.test(g), 'r1-2 · no grupo só a contagem e o botão: a contagem do envio automático e as pílulas seguem fora (não ficam presas)');
  });

  /* r1-3 · crítica r1 (m1) · «Enviar N de …» da caixa da fila veste o papel «gravar» */
  await secao('r1-3', async () => {
    const P = await abre({ escolha: true, onLine: true }), h = P.html();
    const caixa = (/<div class="lu-caixa" id="fila-esperando">([\s\S]*?)<\/div>/.exec(h) || ['', ''])[1], bt = (/<button class="([^"]*)" data-enviar-fila="org-teste-a">([^<]*)<\/button>/.exec(caixa) || []);
    eq('r1-3 · na escolha com lançamento esperando, «Enviar 1 lançamento» (R5 r1: a barra já diz de quem é) é laranja com letra marinho (`.grande.grava`), dentro da caixa da fila', [P.run('TELA.nome'), bt[1], bt[2]], ['escolha', 'grande grava lu-gap', 'Enviar 1 lançamento']);
    eq('r1-3 · as portas não vestem o laranja (R5: creme e cor do programa): só o que grava ficou laranja', [/<button type="button" class="pe-bt" id="porta-galpao"/.test(h), /<button type="button" class="pe-bt" id="porta-completo"/.test(h), (h.match(/class="grande grava/g) || []).length], [true, true, 1]);
    ok(/<button class="grande grava lu-gap" data-enviar-fila="org-teste-a">/.test(String(P.run('filaHtml_()'))) && /\[data-enviar-fila\]/.test(js), 'r1-3 · a mesma caixa serve a lista de organizações (uma função só, `filaHtml_`) e o toque segue ligado pelo `data-enviar-fila`');
    const k = cores('.grande.grava'), cx = hexDe(rs, prop(decl(rs, '.lu-caixa'), 'background'));
    ok(contraste(k.letra, k.fundo) >= 4.5 && k.fundo !== cx, 'r1-3 · letra #' + k.letra + ' sobre #' + k.fundo + ' = ' + virg(contraste(k.letra, k.fundo)) + ' : 1, e o botão se destaca do creme da caixa (#' + cx + ')');
    const N = await abre({ escolha: true, onLine: true, loja: LOJA([]) });
    eq('r1-3 · sem fila, a escolha não tem botão laranja nenhum', [N.run('TELA.nome'), /class="grande grava/.test(N.html()), /id="fila-esperando"/.test(N.html())], ['escolha', false, false]);
  });

  /* I2 · «Tentar de novo» dentro do aviso «NÃO guardou» */
  await secao('I2', async () => {
    const P = await abre({ loja: LOJA([]) }), t = P.el('toast');
    P.run("TELA = { nome:'receber', form:{ itens:[{ familia:'F1', nome:'Família Exemplo 1', kg:'5' }], busca:'', comunidade:'C1', produto:'Produto Exemplo', obs:'' } }; render();");
    P.el('sel-op').value = 'OP-1'; const real = P.ctx.localStorage.setItem; P.ctx.localStorage.setItem = () => { throw new Error('cota'); };
    P.el('toast-denovo').onclick = null; P.run('guardar()');
    const d = P.el('toast-denovo'), f = P.el('toast-fechar');
    eq('I2 · o aparelho recusou guardar: aviso fixo, formulário aberto, nada na fila, e o aviso traz «Tentar de novo» e «Fechar»', [/O aparelho NÃO guardou/.test(t.textContent), t.className, P.run('TELA.nome'), JSON.parse(P.loja['estoque_offline_v1']).fila.length, typeof d.onclick, typeof f.onclick], [true, 'toast fixo', 'receber', 0, 'function', 'function']);
    if (typeof d.onclick === 'function') d.onclick({ stopPropagation() {} });
    eq('I2 · «Tentar de novo» com o aparelho ainda recusando: o aviso VOLTA (não some calado), nada na fila', [/O aparelho NÃO guardou/.test(t.textContent), t.className, t.style.display, JSON.parse(P.loja['estoque_offline_v1']).fila.length], [true, 'toast fixo', 'block', 0]);
    P.ctx.localStorage.setItem = real; if (typeof d.onclick === 'function') d.onclick({ stopPropagation() {} });
    const fila = JSON.parse(P.loja['estoque_offline_v1']).fila;
    eq('I2 · «Tentar de novo» com o aparelho aceitando: o MESMO lançamento entra, uma vez, e a tela volta ao Início com o aviso comum', [fila.length, fila[0] && fila[0].payload.itens[0].kg, P.run('TELA.nome'), t.className, /Guardado no aparelho/.test(t.textContent)], [1, 5, 'inicio', 'toast', true]);
    P.run("__n = 0; toast('x', true, function(){ __n++; })"); if (typeof f.onclick === 'function') f.onclick({ stopPropagation() {} });
    eq('I2 · «Fechar» só fecha (não repete o gesto)', [P.run('__n'), t.style.display, t.className], [0, 'none', 'toast']);
    P.run("toast('sem repetição', true)");
    eq('I2 · aviso fixo sem gesto para repetir: sem «Tentar de novo» ligado', [P.el('toast-denovo').onclick, typeof P.el('toast-fechar').onclick], [null, 'function']);
    eq('I2 · os 3 formulários passam o PRÓPRIO gesto de guardar ao aviso: Receber, Abrir, Fechar', ['guardar', 'guardarAbrir', 'guardarFechar'].map(fn => (js.match(new RegExp("toast\\('O aparelho NÃO guardou \\(sem espaço ou modo privado\\)\\. Anote no papel\\.', true, " + fn + "\\); return; \\}", 'g')) || []).length), [1, 1, 1]);
    ok(/id="toast-fechar">Fechar<\/button>/.test(js) && /class="toast-bt grava" id="toast-denovo">Tentar de novo<\/button>/.test(js) && /t\.appendChild\(c\)/.test(js), 'I2 · os dois são botões de verdade, dentro do aviso (`#toast`), e o «Tentar de novo» veste o papel de gravar');
    const bt = decl(rs, '.toast-bt'), k = cores('.toast-bt');
    ok(px(bt, 'min-height') >= 44 && contraste(hexDe(rs, prop(bt, 'color')), k.fundo) >= 4.5 && !/\.toast\.fixo::after/.test(css), 'I2 · alvo de ' + px(bt, 'min-height') + ' px, «Fechar» com ' + virg(contraste(hexDe(rs, prop(bt, 'color')), k.fundo)) + ' : 1; o «Fechar» de mentira (`::after`) saiu');
  });

  /* E1 · a escolha diz o que o aparelho lembra */
  await secao('E1', async () => {
    const P = await abre({ escolha: true, onLine: true, loja: LOJA([item('tk-1', 'guardado')], CAD(), UMA, { modo: 'completo' }) }), h = P.html();
    const linha = h2 => vis((/<p class="pe-ajuda pe-lembrado" id="esc-lembrado">([\s\S]*?)<\/p>/.exec(h2) || ['', ''])[1]);
    eq('E1 · o aparelho lembra «App completo»: a porta diz o que ele lembra, com «Esquecer» (R5 + D51, 02/12: não diz mais «abre direto», porque nada abre sozinho)', [P.run('TELA.nome'), linha(h)], ['escolha', 'Este aparelho lembra o App completo . Esquecer']);
    ok(/<\/label><p class="pe-ajuda pe-lembrado" id="esc-lembrado">/.test(h) && h.indexOf('id="esc-nome"') < h.indexOf('id="esc-lembrado"') && /<button type="button" class="pe-link" id="esc-esquecer">Esquecer<\/button>/.test(h) && px(decl(rs, '.pe-link'), 'min-height') >= 44, 'E1 · a linha vem junto da caixa «Lembrar» (R5: no meio das duas portas) e o «Esquecer» é um botão com ' + px(decl(rs, '.pe-link'), 'min-height') + ' px de alvo (`.pe-link`)');
    P.el('esc-esquecer').onclick();
    eq('E1 · «Esquecer» apaga o modo lembrado: a linha some, a caixa «Lembrar» desmarca e a tela avisa', [P.loja.modo === undefined, /id="esc-lembrado"/.test(P.html()), /id="esc-lembrar" checked/.test(P.html()), /não lembra mais/.test(P.el('toast').textContent), P.run('TELA.nome')], [true, false, false, true, 'escolha']);
    const G = await abre({ onLine: true, loja: LOJA([], CAD(), UMA, { modo: 'galpao' }) }); G.run('paraAEscolha_(orgAtual())');
    eq('E1 · lembrando «Galpão/Campo», a linha diz Galpão/Campo', linha(G.html()), 'Este aparelho lembra o Galpão/Campo . Esquecer');
    const N = await abre({ escolha: true, onLine: true });
    eq('E1 · sem nada lembrado: sem a linha', [N.run('TELA.nome'), /id="esc-lembrado"/.test(N.html())], ['escolha', false]);
  });

  /* E2 · o rodapé da escolha */
  await secao('E2', async () => {
    const P = await abre({ escolha: true, onLine: true }), h = P.html();
    const barra = (/<header class="pe-barra" id="esc-barra">([\s\S]*?)<\/header>/.exec(h) || ['', ''])[1], rod = (/<p class="pe-rodape" id="rodape-escolha">([\s\S]*?)<\/p>/.exec(h) || ['', ''])[1];
    /* R5 (02/12/2026, desenho aprovado): «Portal Mandū» e «Sair deste aparelho» saíram do rodapé e moram na barra da porta, um em cada ponta; o que a Mesa r5 pediu segue valendo: um link só para o Portal e o «Sair» à parte dos outros */
    eq('E2 · a barra da porta: «Portal Mandū» · o app e a organização · «Sair deste aparelho»; o rodapé é UMA linha («Instalar o ícone»)', [vis(barra), vis(rod), (h.match(/id="link-hub"/g) || []).length, /id="link-hub"/.test(barra), /id="sub-inst"/.test(rod)], ['Portal Mandū Operação Organização A Sair deste aparelho', 'Instalar o ícone', 1, true, true]);
    const hub = String(P.run('hubHtml(achaOrg(TELA.org))')), href = (/href="([^"]*)"/.exec(hub) || [])[1] || '', a = (/<a class="pe-barra-bt" id="link-hub" href="([^"]*)">/.exec(barra) || [])[1] || '';
    ok(!!a && a === href && /^https:\/\/mandu-apps\.lp\.agentesamanda\.com\/portal\/\?/.test(a), 'E2 · o «Portal Mandū» da barra abre o mesmo endereço do `hubHtml` (o do Início) → ' + a);
    ok(/<button type="button" class="pe-barra-bt" id="link-sair-aparelho" data-sair="1" aria-label="Sair deste aparelho">/.test(barra) && barra.indexOf('id="link-hub"') < barra.indexOf('id="esc-nome"') && barra.indexOf('id="esc-nome"') < barra.indexOf('id="link-sair-aparelho"') && !/link-sair-aparelho|data-sair/.test(rod), 'E2 · «Sair deste aparelho» segue À PARTE dos outros: na ponta oposta da barra, com a organização no meio (era abaixo de um fio, no rodapé)');
    P.run("TELA.instrucao = false;"); P.el('sub-inst').onclick();
    eq('E2 · «Instalar o ícone» segue abrindo a instrução de instalar', P.run('TELA.instrucao'), true);
    const I = await abre({ onLine: true });
    ok(/id="link-sair-aparelho"/.test(I.inicio()) && !/lu-sair-sep/.test(I.html()), 'E2 · o rodapé do Início não mudou nesta rodada');
  });
  return { falhas, log };
}

(async () => {
  const arg = process.argv[2];
  const indexTxt = fs.readFileSync(arg ? path.resolve(arg) : path.join(REPO, 'unica/index.html'), 'utf8');
  let base; try { base = await roda(indexTxt); } catch (e) { base = { falhas: 1, log: ['  ❌ o teste estourou: ' + e.message] }; }
  console.log(base.log.join('\n'));
  const M = [
    ['G1 · a letra do botão que grava volta a ser branca (2,81 : 1)', '.grande.grava{background:var(--orange);color:var(--navy)}', '.grande.grava{background:var(--orange);color:#fff}'],
    ['G1 · o «Sincronizar» cheio volta ao laranja-escuro com letra branca', '.sync.pend{background:var(--orange);color:var(--navy)}', '.sync.pend{background:var(--orange-dark);color:#fff}'],
    ['G1 · os gestos do Início voltam ao creme com letra laranja-escura', '.ac.prim{border-color:var(--orange);background:var(--orange);color:var(--navy)}', '.ac.prim{border-color:var(--orange);background:var(--orange-bg);color:var(--orange-dark)}'],
    ['G5 · o botão principal de ler/abrir volta ao laranja com letra branca', 'font-weight:700;font-size:17px;background:var(--navy);color:#fff}', 'font-weight:700;font-size:17px;background:var(--orange);color:#fff}'],
    ['G5 · «Usar num Abrir» (grava) passa a marinho', '<button class="grande grava" id="btn-usar-abrir">', '<button class="grande" id="btn-usar-abrir">'],
    ['G5 · «Continuar» (abre) passa a laranja', '<button class="grande lu-gap" id="btn-abrir-geral">', '<button class="grande grava lu-gap" id="btn-abrir-geral">'],
    ['G5 · o Receber do Início volta a branco', '<button class="ac prim" id="btn-receber">', '<button class="ac" id="btn-receber">'],
    ['G2 · a tarja volta ao texto de duas linhas', "var TARJA_TXT = 'treino, não vale para a oficial';", "var TARJA_TXT = 'Aqui é para treinar. Os lançamentos daqui não valem para a organização oficial.';"],
    ['G2 · a tarja volta a ter a etiqueta e a altura antigas', 'padding:calc(6px + env(safe-area-inset-top,0px)) 12px 10px;background:#E8A33D;color:#1A1A1A;font-size:14px;line-height:20px', 'padding:calc(9px + env(safe-area-inset-top,0px)) 16px 34px;background:#E8A33D;color:#1A1A1A;font-size:14px;line-height:20px'],
    ['G3 · no celular o quadro «No galpão agora» volta para cima dos gestos', "  h += '<div class=\"sec\" id=\"sec-acoes\" style=\"margin-top:0\">", "  h += chipsHtml(cad, proj) + '<div class=\"sec\"><p class=\"lbl\">No galpão agora</p>' + reguaHtml(resumoDoGalpao(cad, proj, FILTRO)) + '</div>';\n  h += '<div class=\"sec\" id=\"sec-acoes\" style=\"margin-top:0\">"],
    ['G3 · o tablet ganha a tela do celular', '  if (B2_ULTIMO) h += chipsHtml(cad, proj) + telaB2_(db, org, cad, proj, fila, fuso);', '  if (false) h += chipsHtml(cad, proj) + telaB2_(db, org, cad, proj, fila, fuso);'],
    ['G4 · a pílula volta a dizer «retrato de»', "'\" id=\"pill-retrato\">dados de ' + esc(ret)", "'\" id=\"pill-retrato\">retrato de ' + esc(ret)"],
    ['G4 · o Estoque vazio volta a dizer «retrato»', "' nos dados deste aparelho.</p>'", "' no retrato deste aparelho.</p>'"],
    ['I3 · a faixa de estado some', "'<div class=\"sync-grupo\" id=\"sync-grupo\">' + syncEstadoHtml_(pend.length) +", "'<div class=\"sync-grupo\" id=\"sync-grupo\">' +"],
    ['I3 · a contagem volta para dentro do botão', "'\" id=\"btn-enviar\">Sincronizar</button>' + '</div>';", "'\" id=\"btn-enviar\">Sincronizar' + (pend.length ? ' · ' + pend.length + ' guardado' : '') + '</button>' + '</div>';"],
    ['r1-2 · o grupo deixa de ficar preso', '.sync-grupo{position:sticky;top:0;', '.sync-grupo{position:static;top:0;'],
    ['r1-2 · a faixa de estado fica fora do grupo preso (só o botão segue à vista)', "'<div class=\"sync-grupo\" id=\"sync-grupo\">' + syncEstadoHtml_(pend.length) +", "syncEstadoHtml_(pend.length) + '<div class=\"sync-grupo\" id=\"sync-grupo\">' +"],
    ['r1-2 · o grupo preso perde o fundo (o que rola aparece por trás da contagem)', 'padding:6px 12px;background:#fff}', 'padding:6px 12px}'],
    ['r1-2 · na organização de teste o grupo preso fica por baixo da tarja', 'body.em-teste #sync-grupo{top:var(--tarja-h,36px)}', 'body.em-teste #sync-grupo-x{top:var(--tarja-h,36px)}'],
    ['I3 · sem sinal a faixa promete o que não é («ainda não está na planilha» sem dizer do sinal)', "'sem sinal: ' + (um ? 'vai' : 'vão') + ' quando houver')", "(um ? 'ainda não está na planilha' : 'ainda não estão na planilha'))"],
    ['r1-1 · a pílula dos dados nunca fica âmbar', '  return !(idade <= CADASTROS_VELHOS_H * 3600e3);', '  return false;'],
    ['r1-1 · o limite dos dados antigos vai a 8 h (7 h passa por novo)', '  return !(idade <= CADASTROS_VELHOS_H * 3600e3);', '  return !(idade <= 8 * 3600e3);'],
    ['r1-1 · a pílula âmbar não diz o que fazer', "(velhos ? ' · antigos: toque em «Sincronizar»' : '')", "''"],
    ['r1-1 · os cadastros velhos voltam a sair sozinhos (o que o P0 de 30/11 tirou)', "  return '';   /* P0 30/11 (Tobia: «após um tempo", "  return (idade <= CADASTROS_VELHOS_H * 3600e3) ? '' : 'cadastros';   /* P0 30/11 (Tobia: «após um tempo"],
    ['r1-3 · «Enviar N de …» volta a branco (o papel de quem só lê)', '<button class="grande grava lu-gap" data-enviar-fila="', '<button class="grande sec lu-gap" data-enviar-fila="'],
    ['r1-3 · «Enviar N de …» vira marinho (o papel de abrir)', '<button class="grande grava lu-gap" data-enviar-fila="', '<button class="grande lu-gap" data-enviar-fila="'],
    ['I2 · o Receber volta ao aviso sem «Tentar de novo»', "Anote no papel.', true, guardar); return; }", "Anote no papel.', true); return; }"],
    ['I2 · o Abrir volta ao aviso sem «Tentar de novo»', "Anote no papel.', true, guardarAbrir); return; }", "Anote no papel.', true); return; }"],
    ['I2 · o Fechar volta ao aviso sem «Tentar de novo»', "Anote no papel.', true, guardarFechar); return; }", "Anote no papel.', true); return; }"],
    ['I2 · «Tentar de novo» fecha o aviso e não repete o gesto', 'fecharToast_(); denovo(); } : null;', 'fecharToast_(); } : null;'],
    ['I2 · o «Fechar» de verdade some do aviso', "if (f) f.onclick = function(ev){ if (ev && ev.stopPropagation) ev.stopPropagation(); fecharToast_(); };", "if (f) f.onclick = null;"],
    ['E1 · a escolha não diz mais o que o aparelho lembra', "(lemb ? '<p class=\"pe-ajuda pe-lembrado\" id=\"esc-lembrado\">", "(false ? '<p class=\"pe-ajuda pe-lembrado\" id=\"esc-lembrado\">"],
    ['E1 · «Esquecer» não esquece', "eq.onclick = function(){ lembrarModo_('', false); render();", "eq.onclick = function(){ render();"],
    ['E2 · o «Portal Mandū» sai da barra da porta', "'<header class=\"pe-barra\" id=\"esc-barra\"><div class=\"pe-barra-in\">' + hubBarra_(o) +", "'<header class=\"pe-barra\" id=\"esc-barra\"><div class=\"pe-barra-in\">' +"],
    ['E2 · «Sair deste aparelho» some da barra da porta', "+ sairBarra_() + '</div></header>'", "+ '</div></header>'"],
    ['E2 · «Instalar» volta a não dizer o quê (crítica r1: «Instalar», sozinho, não diz o quê)', 'id="sub-inst">Instalar o ícone</button>', 'id="sub-inst">Instalar</button>']
  ];
  let ruim = 0;
  const filtro = process.env.MUTANTES || '', LISTA = filtro ? M.filter(m => m[0].indexOf(filtro) >= 0) : M;
  console.log('\n── mutantes' + (filtro ? ' (só os com «' + filtro + '»: ' + LISTA.length + ' de ' + M.length + ' · rodada PARCIAL, não é o portão)' : '') + ' ──');
  for (const [nome, de, para] of LISTA) {
    const n = indexTxt.split(de).length - 1;
    if (n < 1) { console.log('  🔴 NÃO aplicou · ' + nome); ruim++; continue; }
    let r; try { r = await roda(indexTxt.split(de).join(para)); } catch (e) { r = { falhas: 1 }; }
    const v = r.falhas > 0; if (!v) ruim++;
    console.log('  ' + (v ? '✅ vermelho ' : '❌ SOBREVIVEU') + ' · ' + nome + ' (' + r.falhas + ' ❌)');
  }
  const total = base.falhas + ruim;
  console.log('\n' + (total ? '🔴 ' + base.falhas + ' falha(s), ' + ruim + ' mutante(s) vivo(s)' : '🟢 lançadora: Mesa r5 (laranja com letra marinho, dois papéis, tarja de uma linha, gestos em cima no celular, estado fora do «Sincronizar», «dados de») + I2, E1, E2 + crítica r1 verdes · ' + LISTA.length + ' mutantes vermelhos' + (filtro ? ' (PARCIAL: ' + LISTA.length + ' de ' + M.length + ')' : '')));
  process.exit(total ? 1 : 0);
})();
