/* PORTÃO DA LANÇADORA · H10-1031 · R5 · A PORTA DUPLA DA ENTRADA DO SGO (02/12/2026).
 *
 *   node scripts/teste-porta-sgo.js                       (de dentro do repositório da lançadora; sai 0 se verde)
 *   node scripts/teste-porta-sgo.js <outro-index.html>    roda sobre outro arquivo (o «antes», `abe2cc8`, para ver vermelho):
 *       git show abe2cc8:unica/index.html > "$TMPDIR/antes-porta.html" && node scripts/teste-porta-sgo.js "$TMPDIR/antes-porta.html"
 *
 * O desenho é o aprovado pelo Tobia em 30/11 (D49/D50 do sig-mandu): `sig-mandu/porta-de-entrada/DESIGN.md` («Entrada do SGO», «Porta dupla») e a tela
 * `sig-mandu/porta-de-entrada/direcao/canvas/project/R3-T5-entrada-sgo.dc.html`. Este portão prende o que a tela promete:
 *   A · uma cena e DUAS PORTAS de fundos trocados (Galpão/Campo cheia na cor do programa com o botão creme · App completo no creme com o botão na cor do programa),
 *       cada uma com o que se faz por ela e a pílula «Funciona sem internet» / «Precisa de internet»; a barra na cor do programa com «Portal Mandū» (a palavra «Hub» não
 *       aparece), o nome do app e o da organização; contraste, botão de 56 px, alvo de toque de 48 px e a escala de fonte 13 · 14 · 16 · 18 · 20 · 30 · 44;
 *   B · «Sugerido neste aparelho»: Galpão/Campo no celular e no tablet, App completo no computador (com internet);
 *   C · «Lembrar a escolha neste aparelho» nasce DESMARCADO; o aparelho que lembra NÃO ENTRA SOZINHO (D51 do sig-mandu = D131 do Lab = N, Tobia 30/11: «Eu queria tirar
 *       o automático, pode deixar o botão conforme já aprovado!»): a porta lembrada aparece com o selo e o botão «Continuar no …», e nada navega por relógio;
 *       `?modo=` no endereço e a aba que já escolheu seguem entrando direto;
 *   D · os estados: sem internet (o que segue funcionando), fila esperando envio (sai daqui), tarja «Teste», «Sair deste aparelho», «Trocar de organização», «Instalar o ícone»,
 *       e a volta «‹ Trocar: Galpão/Campo ou App completo» que a porta cita existe no Início;
 *   r1 · o pacote da crítica independente de 02/12 (`working/2026-12-02_porta-sgo/CRITICA-r1.md`): «da Cooperativa…» e um lançamento no singular · sem internet o botão do App completo
 *       DESLIGADO de verdade (`aria-disabled`, sem seta) e o aviso uma vez só · «Dá para trocar depois» diz as duas voltas · a caixa da fila na escala da porta (16 · 14 · 18 px, raio 10) ·
 *       com aviso, fila ou tarja a cena encolhe no computador. (A escolha «Enviar e abrir o App completo» / «Abrir sem enviar» e a volta do envio estão no `teste-escolha-r1.js`.)
 * Executa o JavaScript REAL de `unica/index.html` (vm + DOM de mentira, `lib-pagina.js`), com fixture SINTÉTICA. Os mutantes no fim provam o vermelho.
 * A aparência de verdade (recortes da cena, quebra de linha, alturas) sai do navegador: prévia `scripts/previa-porta-sgo.js` + `prints.py`. */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const UNICO = 'AKfycbyw9syhEIyuaMaYT-ej95koauzv4hXlLJEyAXY6OMwL4Ba6socaChpIapRx9ekWcVve';
const exec = dep => 'https://script.google.com/a/macros/mandusocial.org/s/' + dep + '/exec';
const agora = () => new Date().toISOString();
const ORG = 'org-exemplo-a', OUTRA = 'org-exemplo-b', TREINO = 'org-exemplo-treino';
const UMA = [{ id: ORG, nome: 'Cooperativa Exemplo', grupo: 'producao' }];
const DUAS = UMA.concat([{ id: OUTRA, nome: 'Associação Exemplo', grupo: 'producao' }]);
const HIST = [{ id: 'base-antiga-exemplo', nome: 'Base antiga Exemplo', grupo: 'producao' }];   /* `ehHistorica_`: a base antiga nunca é a organização do aparelho */
const SO_TREINO = [{ id: TREINO, nome: 'Cooperativa Exemplo · Teste', grupo: 'producao' }];
const CAD = () => ({ etapas: [{ id: 'QUE', nome: 'Quebra', tipo: 'Beneficiamento', cad: [] }], ord: { REC: 1, QUE: 3 }, operadores: [['OP-1', 'Pessoa Exemplo']], lotes: [], fichas: {}, geradoEm: agora(),
  comunidades: [['C1', 'Comunidade Exemplo']], familias: [['F1', 'Família Exemplo', 'C1']], materias: [['Produto Exemplo', 'Cadeia Exemplo']] });
const FILA = () => [{ id: 'L1', token: 'tk-1', org: ORG, estado: 'guardado', tipo: 'receber', criadoEm: agora(), quando: agora(), payload: {} }];
const guardada = (orgs, extra) => Object.assign({ lu_lista_porteiro_v1: JSON.stringify({ orgs, em: agora(), quem: 'org' }) }, extra || {});
const db = (org, extra) => ({ estoque_offline_v1: JSON.stringify(Object.assign({ fila: [], cadastros: { [org]: CAD() }, operador: {}, orgOffline: org, recebidas: [org] }, extra || {})) });
const lum = h => { const c = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contraste = (a, b) => { if (!a || !b) return 0; const x = lum(a), y = lum(b); return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 100) / 100; };
const virg = n => String(n).replace('.', ',');
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ESCALA = [16, 18, 20, 21.5, 31, 44];   /* régua da letra (Tobia, 26/12/2026: corpo ≥ 18, o resto ≥ 16) sobre a escala do DESIGN da porta 13 · 14 · 16 · 18 · 20 · 30 · 44 */

async function roda(indexTxt) {
  let falhas = 0; const log = [];
  const ok = (c, m) => { if (!c) falhas++; log.push((c ? '  ✅ ' : '  ❌ ') + m); };
  const eq = (m, g, e) => ok(JSON.stringify(g) === JSON.stringify(e), m + ' → ' + JSON.stringify(g) + (JSON.stringify(g) === JSON.stringify(e) ? '' : '  (esperado ' + JSON.stringify(e) + ')'));
  const js = jsDe(indexTxt), css = (/<style>([\s\S]*?)<\/style>/.exec(indexTxt) || ['', ''])[1];
  const abre = async opc => { const P = pagina(js, Object.assign({ semLista: true, onLine: true }, opc)); await P.pronto(); P.html = () => String(P.el('app').innerHTML); return P; };
  const vis = h => String(h).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const tela = P => P.run('TELA.nome');
  const secao = async (n, f) => { try { await f(); } catch (e) { ok(false, n + ' · a seção estourou: ' + e.message); } };
  const porta = (h, m) => (new RegExp('<section class="([^"]*)" id="sec-porta-' + m + '"[\\s\\S]*?</section>').exec(h) || ['', ''])[0];
  const classeDaPorta = (h, m) => (new RegExp('<section class="([^"]*)" id="sec-porta-' + m + '"').exec(h) || ['', ''])[1];
  const botao = (h, m) => vis((new RegExp('<button type="button" class="pe-bt" id="porta-' + m + '" data-modo="' + m + '"[^>]*>([\\s\\S]*?)</button>').exec(h) || ['', ''])[1]);
  const selo = (h, m) => vis((/<p class="pe-selo" id="esc-selo">([^<]*)<\/p>/.exec(porta(h, m)) || ['', ''])[1]);
  const tarja = P => { const t = P.el('tarja-teste'); return t.hidden === false && /Teste/.test(String(t.innerHTML)); };
  const comMouse = P => { P.ctx.matchMedia = q => ({ matches: /hover:hover/.test(String(q)), media: q, addEventListener() {}, removeEventListener() {} }); P.run('render()'); return P; };
  /* o CSS da porta: do comentário do R5 até o fim da folha; a regra de base de um seletor (a 1ª, fora dos `@media`, que vêm depois) e as cores, resolvendo `var(--x)` pelos tokens do `.pe` */
  const cssPorta = css.indexOf('H10-1031 · R5') >= 0 ? css.slice(css.indexOf('H10-1031 · R5')) : '';
  const regra = sel => (new RegExp('(?:^|\\n|\\})\\s*' + reEsc(sel) + '\\{([^}]*)\\}').exec(cssPorta) || ['', ''])[1];
  const prop = (corpo, p) => { let v = ''; corpo.split(';').forEach(d => { const i = d.indexOf(':'); if (i > 0 && d.slice(0, i).trim() === p) v = d.slice(i + 1).trim(); }); return v; };
  const cor = v => { const m = /^var\((--[\w-]+)\)/.exec(v); if (m) v = (new RegExp(reEsc(m[1]) + ':(#[0-9A-Fa-f]{3,6})').exec(regra('.pe')) || ['', ''])[1]; const h = /^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})\b/.exec(v || ''); return h ? (h[1].length === 3 ? h[1].replace(/./g, '$&$&') : h[1]).toUpperCase() : ''; };
  const px = (corpo, p) => { const m = /^([\d.]+)px/.exec(prop(corpo, p)); return m ? +m[1] : null; };

  /* A · uma cena e duas portas de fundos trocados */
  await secao('A', async () => {
    const P = await abre({ loja: guardada(UMA, db(ORG)) }), h = P.html(), g = porta(h, 'galpao'), c = porta(h, 'completo');
    eq('A · o aparelho que lembra a organização para na porta, que ocupa a página (fora do cartão branco)', [tela(P), P.run('TELA.org'), P.el('app').className, /<div class="pe" id="porta-sgo">/.test(h)], ['escolha', ORG, 'cartao lu-estreito lu-porta', true]);
    eq('A · DUAS portas, Galpão/Campo primeiro: cada uma é uma seção com o título dela', [classeDaPorta(h, 'galpao'), classeDaPorta(h, 'completo'), h.indexOf('id="sec-porta-galpao"') > 0 && h.indexOf('id="sec-porta-galpao"') < h.indexOf('id="sec-porta-completo"'),
      /<h2 id="porta-galpao-tit">Galpão\/Campo<\/h2>/.test(g), /<h2 id="porta-completo-tit">App completo<\/h2>/.test(c)], ['pe-porta pe-galpao', 'pe-porta pe-completo', true, true, true]);
    eq('A · um botão por porta, o mesmo componente (`pe-bt`), dizendo aonde leva', [botao(h, 'galpao'), botao(h, 'completo'), (h.match(/class="pe-bt"/g) || []).length], ['Entrar no Galpão/Campo', 'Abrir o App completo', 2]);
    eq('A · as pílulas: «Funciona sem internet» no Galpão/Campo e «Precisa de internet» no App completo (cada uma na porta dela, com ícone)',
      [vis((/<p class="pe-pilula" id="porta-galpao-rede">([\s\S]*?)<\/p>/.exec(g) || ['', ''])[1]), vis((/<p class="pe-pilula" id="porta-completo-rede">([\s\S]*?)<\/p>/.exec(c) || ['', ''])[1]), /Precisa de internet/.test(g), /Funciona sem internet/.test(c), /id="porta-galpao-rede"><svg /.test(g) && /id="porta-completo-rede"><svg /.test(c)],
      ['Funciona sem internet', 'Precisa de internet', false, false, true]);
    eq('A · cada porta diz o que se faz por ela', [(g.match(/<li>[\s\S]*?<\/li>/g) || []).map(vis), (c.match(/<li>[\s\S]*?<\/li>/g) || []).map(vis), /id="porta-galpao-txt">Para o trabalho do dia, com o celular na mão\.</.test(g), /id="porta-completo-txt">Para cuidar da gestão, com tudo à mão\.</.test(c), /id="porta-completo-resumo">Cadastros, relatórios e balanço de massa\.</.test(c)],
      [['Receber entrega', 'Abrir e fechar lote', 'Ler QR'], ['Cadastros', 'Relatórios', 'Balanço de massa'], true, true, true]);
    ok((h.match(/class="pe-cena"/g) || []).length === 1 && /<div class="pe-cena" id="esc-cena" role="img" aria-label="Ilustração: [^"]*galpão[^"]*gestora[^"]*ponte[^"]*"><\/div>/.test(h), 'A · UMA cena só, com descrição para quem não vê (o galpão, a gestora, a ponte)');
    ok(h.indexOf('id="esc-cena"') < h.indexOf('id="sec-porta-galpao"') && h.indexOf('id="esc-pergunta"') < h.indexOf('id="esc-cena"'), 'A · a ordem: a pergunta, a cena, as portas');
    const imgs = cssPorta.match(/url\(([^)]*)\)/g) || [];
    eq('A · a cena é UMA imagem embutida (nenhum pedido novo à rede): as regras da porta só citam `data:`; a tela não traz endereço de imagem de fora', [imgs.length, imgs.every(u => /^url\("data:image\/webp;base64,[A-Za-z0-9+\/=]+"\)$/.test(u)), /\.pe-cena,\.pe-recorte\{[^}]*background-image:url\("data:image\/webp;base64,/.test(cssPorta), /<img[^>]+src="(?!data:)/.test(h), /url\(/.test(h)], [1, true, true, false, false]);
    eq('A · a barra diz o app e a organização; a pergunta é a do desenho', [/<p class="pe-quem"><strong>Operação<\/strong><span id="esc-nome">Cooperativa Exemplo<\/span><\/p>/.test(h), /<h1 id="esc-pergunta">Por onde você entra hoje\?<\/h1>/.test(h), /id="esc-sub">Operação é o estoque e a produção da Cooperativa Exemplo\. Tem duas portas\.</.test(h)], [true, true, true]);
    eq('A · r1 · a preposição concorda com o nome («da Cooperativa…», «do Instituto…»; nome próprio fica com «de»)', ['Cooperativa Exemplo', 'Associação Exemplo', 'Rede Exemplo', 'Instituto Exemplo', 'Aninga', 'COOPEXEMPLO'].map(n => P.run('deOrg_(' + JSON.stringify(n) + ')')),
      ['da Cooperativa Exemplo', 'da Associação Exemplo', 'da Rede Exemplo', 'do Instituto Exemplo', 'de Aninga', 'de COOPEXEMPLO']);
    const hub = /<a class="pe-barra-bt" id="link-hub" href="([^"]*)">[\s\S]*?<span>Portal Mandū<\/span><\/a>/.exec(h) || [];
    eq('A · «Portal Mandū» na barra, UM link só, para o `/portal/` (com a barra final) da organização; a palavra «Hub» não aparece na tela', [(h.match(/id="link-hub"/g) || []).length, /^https:\/\/mandu-apps\.lp\.agentesamanda\.com\/portal\/\?org=org-exemplo-a&amp;hub=1$/.test(hub[1] || ''), hub[1] === String(P.run('esc(linkHub(achaOrg(TELA.org)))')), /\bHub\b/i.test(vis(h)), h.indexOf('id="link-hub"') < h.indexOf('id="esc-pergunta"')], [1, true, true, false, true]);
    /* fundos trocados, medidos no CSS declarado */
    const G = regra('.pe-galpao'), GB = regra('.pe-galpao .pe-bt'), C = regra('.pe-completo'), CB = regra('.pe-completo .pe-bt'), B = regra('.pe-bt'), BA = regra('.pe-barra'), Q = regra('.pe-quem span');
    eq('A · FUNDOS TROCADOS: Galpão/Campo cheia na cor do programa com botão creme; App completo no creme, contorno e botão na cor do programa (D8: #005A50)', [cor(prop(G, 'background')), cor(prop(GB, 'background')), cor(prop(C, 'background')), cor(prop(CB, 'background')), /border:2px solid var\(--prog\)/.test(C), cor(prop(BA, 'background'))], ['005A50', 'FFF7EF', 'FFF7EF', '005A50', true, '005A50']);
    const med = [['texto creme na porta Galpão/Campo', cor(prop(G, 'color')), cor(prop(G, 'background'))], ['botão «Entrar no Galpão/Campo»', cor(prop(GB, 'color')), cor(prop(GB, 'background'))], ['botão «Abrir o App completo»', cor(prop(CB, 'color')), cor(prop(CB, 'background'))],
      ['texto da página', cor(prop(regra('.pe'), 'color')), cor(prop(regra('.pe'), 'background'))], ['nome da organização na barra', cor(prop(Q, 'color')), cor(prop(BA, 'background'))], ['ajuda (texto 2) no creme', cor('var(--tinta2)'), cor('var(--creme)')], ['link azul no creme', cor(prop(regra('.pe-link'), 'color')), cor('var(--creme)')],
      ['aviso «sem internet»', cor(prop(regra('.pe'), 'color')), cor(prop(regra('.pe-aviso'), 'background'))]].map(m => [m[0], contraste(m[1], m[2])]);
    ok(med.every(m => m[1] >= 4.5), 'A · CONTRASTE MEDIDO (piso 4,5) · ' + med.map(m => m[0] + ' ' + virg(m[1])).join(' · '));
    ok(!/FF6E00|var\(--orange\)/i.test(cssPorta.replace(/\/\*[\s\S]*?\*\//g, '')) && !/class="[^"]*\bgrava\b/.test(g + c), 'A · nenhuma porta veste o laranja: ele segue só em quem grava (Mesa r5, G5)');
    eq('A · MEDIDA: botão da porta 56 px; alvos de 48 px no celular («Lembrar», links, barra); caixa de marcar 24 px', [px(B, 'min-height'), px(regra('.pe-lembrar'), 'min-height'), px(regra('.pe-link'), 'min-height'), px(regra('.pe-barra-bt'), 'min-height'), px(regra('.pe-lembrar input'), 'width')], [56, 48, 48, 48, 24]);
    const fontes = (cssPorta.replace(/\/\*[\s\S]*?\*\//g, '').match(/font-size:[^;}]+/g) || []).map(f => f.slice(10));
    eq('A · ESCALA DE FONTE do DESIGN (16 · 18 · 20 · 21,5 · 31 · 44, régua da letra de 26/12): todo `font-size` da porta está nela', [fontes.length > 15, fontes.filter(f => !/^\d+(\.\d+)?px$/.test(f) || ESCALA.indexOf(parseFloat(f)) < 0)], [true, []]);
    ok(/@media \(min-width:768px\)\{/.test(cssPorta) && /@media \(min-width:1080px\)\{[\s\S]*grid-template-columns:minmax\(0,424px\) minmax\(150px,192px\) minmax\(0,424px\)/.test(cssPorta) && /@media \(prefers-reduced-motion:reduce\)/.test(cssPorta), 'A · celular primeiro (coluna); no computador as duas margens (porta · meio · porta); movimento reduzido respeitado');
  });

  /* B · a porta sugerida neste aparelho */
  await secao('B', async () => {
    const C = await abre({ loja: guardada(UMA, db(ORG)) }), hc = C.html();
    eq('B · celular (390 px): «Sugerido neste celular» no Galpão/Campo, e só nele', [selo(hc, 'galpao'), selo(hc, 'completo'), (hc.match(/class="pe-selo"/g) || []).length], ['Sugerido neste celular', '', 1]);
    const T = await abre({ largura: 768, altura: 1024, loja: guardada(UMA, db(ORG)) });
    eq('B · tablet (768 × 1024): «Sugerido neste tablet» no Galpão/Campo', [selo(T.html(), 'galpao'), selo(T.html(), 'completo')], ['Sugerido neste tablet', '']);
    const D = await abre({ largura: 844, altura: 390, loja: guardada(UMA, db(ORG)) });
    eq('B · celular deitado (844 × 390): continua celular (vale o menor lado)', selo(D.html(), 'galpao'), 'Sugerido neste celular');
    const M = comMouse(await abre({ largura: 1440, altura: 900, loja: guardada(UMA, db(ORG)) }));
    eq('B · computador (tem mouse): «Sugerido neste computador» no App completo', [selo(M.html(), 'galpao'), selo(M.html(), 'completo')], ['', 'Sugerido neste computador']);
    const S = comMouse(await abre({ onLine: false, largura: 1440, altura: 900, loja: guardada(UMA, db(ORG)) }));
    eq('B · computador SEM internet: sugere o Galpão/Campo (o App completo não abre agora)', [selo(S.html(), 'galpao'), selo(S.html(), 'completo')], ['Sugerido neste computador', '']);
  });

  /* C · «Lembrar» e o aparelho que lembra: nada entra sozinho (D51) */
  await secao('C', async () => {
    { const P = await abre({ loja: guardada(UMA, db(ORG)) }), h = P.html();
      ok(/<label class="pe-lembrar" id="esc-lembrar-rot"><input type="checkbox" id="esc-lembrar"><span>Lembrar a escolha neste aparelho<\/span><\/label>/.test(h), 'C · «Lembrar a escolha neste aparelho» existe e nasce DESMARCADO');
      ok(/id="esc-lembrar-txt">Marcado, este aparelho guarda a porta que você tocar e mostra «Continuar» nela da próxima vez\.</.test(h) && !/id="esc-lembrado"/.test(h), 'C · a ajuda diz o que marcar faz (guarda a porta tocada; da próxima vez mostra «Continuar»), sem prometer abrir sozinho');
      P.el('porta-galpao').onclick();
      eq('C · sem marcar, tocar numa porta não grava nada no aparelho', [tela(P), 'modo' in P.loja], ['inicio', false]); }
    { const P = await abre({ loja: guardada(UMA, db(ORG)) });
      P.el('esc-lembrar').checked = true; P.el('porta-galpao').onclick();
      eq('C · marcado + «Entrar no Galpão/Campo»: grava `modo=galpao` no aparelho e entra', [P.loja.modo, tela(P)], ['galpao', 'inicio']);
      const Q = await abre({ loja: Object.assign({}, P.loja) }); let h = Q.html();
      eq('C · a PRÓXIMA abertura (outra aba) NÃO entra sozinha: fica na porta', [tela(Q), /id="btn-receber"/.test(h)], ['escolha', false]);
      Q.avanca(60000);
      eq('C · e nada sai por relógio: 60 s depois, nenhuma navegação e a mesma tela', [Q.nav.length, tela(Q)], [0, 'escolha']);
      eq('C · a porta lembrada aparece como tal: selo «Porta lembrada neste celular» e botão «Continuar no Galpão/Campo»; a outra porta segue igual', [selo(h, 'galpao'), botao(h, 'galpao'), selo(h, 'completo'), botao(h, 'completo'), (h.match(/class="pe-selo"/g) || []).length], ['Porta lembrada neste celular', 'Continuar no Galpão/Campo', '', 'Abrir o App completo', 1]);
      eq('C · a caixa «Lembrar» vem marcada e a tela diz o que o aparelho lembra, com «Esquecer»', [/<input type="checkbox" id="esc-lembrar" checked>/.test(h), vis((/<p class="pe-ajuda pe-lembrado" id="esc-lembrado">([\s\S]*?)<\/p>/.exec(h) || ['', ''])[1]), /<button type="button" class="pe-link" id="esc-esquecer">Esquecer<\/button>/.test(h)], [true, 'Este aparelho lembra o Galpão/Campo . Esquecer', true]);
      Q.el('esc-lembrar').checked = /id="esc-lembrar" checked>/.test(h);   /* o dublê não lê o HTML: a caixa fica como a tela a desenhou (marcada) */
      Q.el('porta-galpao').onclick();
      eq('C · o TOQUE em «Continuar no Galpão/Campo» entra (e o aparelho segue lembrando)', [tela(Q), /id="btn-receber"/.test(Q.html()), Q.loja.modo], ['inicio', true, 'galpao']); }
    { const P = await abre({ loja: guardada(UMA, db(ORG)) });
      P.el('esc-lembrar').checked = true; P.el('porta-completo').onclick();
      eq('C · marcado + «Abrir o App completo» (com internet): grava `modo=completo`', P.loja.modo, 'completo');
      const Q = await abre({ loja: Object.assign({}, P.loja) }); const h = Q.html();
      Q.avanca(60000);
      eq('C · a próxima abertura com «App completo» lembrado: fica na porta; 60 s depois não abriu o «Abrindo» nem navegou', [tela(Q), Q.nav.length, /id="abrindo"/.test(Q.html())], ['escolha', 0, false]);
      eq('C · a porta lembrada é o App completo: selo e «Continuar no App completo»; o Galpão/Campo segue «Entrar no Galpão/Campo»', [selo(h, 'completo'), botao(h, 'completo'), selo(h, 'galpao'), botao(h, 'galpao')], ['Porta lembrada neste celular', 'Continuar no App completo', '', 'Entrar no Galpão/Campo']);
      Q.el('porta-completo').onclick();
      eq('C · o toque em «Continuar no App completo» passa pelo «Abrindo» (com «‹ voltar»)', [tela(Q), /id="abrindo-cancelar">‹ voltar</.test(Q.html()), Q.nav.length], ['abrindo', true, 0]);
      Q.avanca(900);
      eq('C · e abre o /exec da organização', Q.nav, [exec(UNICO) + '/' + ORG]);
      const E = await abre({ loja: Object.assign({}, P.loja) });
      E.el('esc-esquecer').onclick(); const he = E.html();
      eq('C · «Esquecer»: apaga o modo do aparelho, a porta volta a «Abrir o App completo», o selo volta a ser o «Sugerido», a caixa desmarca e a tela avisa', ['modo' in E.loja, botao(he, 'completo'), selo(he, 'completo'), selo(he, 'galpao'), /id="esc-lembrar" checked/.test(he), /não lembra mais/.test(E.el('toast').textContent), tela(E)], [false, 'Abrir o App completo', '', 'Sugerido neste celular', false, true, 'escolha']);
      const U = await abre({ search: '?modo=galpao', loja: Object.assign({}, P.loja) });
      eq('C · NÃO QUEBROU: `?modo=galpao` no endereço entra direto no Galpão/Campo (e ganha do que o aparelho lembra)', [tela(U), /id="btn-receber"/.test(U.html())], ['inicio', true]); }
    { const P = await abre({ search: '?org=' + ORG + '&modo=completo', loja: guardada(UMA, db(ORG)) });
      eq('C · NÃO QUEBROU: `?org=…&modo=completo` no endereço vai direto ao «Abrindo»', [tela(P), P.nav.length], ['abrindo', 0]);
      P.avanca(900);
      eq('C · … e ao /exec da organização em 0,9 s', P.nav, [exec(UNICO) + '/' + ORG]); }
    { const P = await abre({ sessao: { modo: 'galpao' }, loja: guardada(UMA, db(ORG)) });
      eq('C · NÃO QUEBROU: a aba que já escolheu o Galpão/Campo (recarregar, a volta do «Sincronizar») não pergunta de novo', [tela(P), /id="btn-receber"/.test(P.html())], ['inicio', true]); }
  });

  /* D · os estados e o que a lançadora já tinha */
  await secao('D', async () => {
    { const P = await abre({ onLine: false, loja: guardada(UMA, db(ORG)) }); let h = P.html();
      eq('D · SEM INTERNET: a tela diz, antes das portas, o que segue funcionando', [vis((/<p class="pe-aviso" id="esc-sem-internet" role="status">([\s\S]*?)<\/p>/.exec(h) || ['', ''])[1]), h.indexOf('id="esc-sem-internet"') > 0 && h.indexOf('id="esc-sem-internet"') < h.indexOf('id="sec-porta-galpao"')],
        ['Sem internet agora. O Galpão/Campo funciona assim mesmo. O App completo abre quando a internet voltar.', true]);
      const bc = (/<button type="button" class="pe-bt" id="porta-completo" data-modo="completo" aria-disabled="true">([\s\S]*?)<\/button>/.exec(porta(h, 'completo')) || ['', ''])[1], DS = regra('.pe-bt[aria-disabled="true"]');
      eq('D · r1 · … e o botão do App completo fica DESLIGADO de verdade: `aria-disabled`, sem a seta, com o rótulo «Abre quando a internet voltar»; a frase repetida dentro da porta saiu («Sem internet agora» aparece UMA vez na tela)',
        [classeDaPorta(h, 'completo'), vis(bc.replace(/<svg[\s\S]*?<\/svg>/g, '')), bc.indexOf(String(P.run('PE_ICO.vai'))) < 0, /id="porta-completo-sem"/.test(h), (vis(h).match(/Sem internet agora/g) || []).length, classeDaPorta(h, 'galpao')],
        ['pe-porta pe-completo pe-sem-rede', 'Abre quando a internet voltar', true, false, 1, 'pe-porta pe-galpao']);
      eq('D · r1 · … com cara de desligado (creme-2, sem tracejado, cursor comum, sem resposta ao toque) e letra legível (texto 2 sobre creme-2, piso 4,5)',
        [cor(prop(DS, 'background')), prop(DS, 'cursor'), /dashed/.test(cssPorta.replace(/\/\*[\s\S]*?\*\//g, '')), /\.pe-bt\[aria-disabled="true"\]:active\{filter:none\}/.test(cssPorta), contraste(cor(prop(DS, 'color')), cor(prop(DS, 'background'))) >= 4.5],
        ['EFE7DB', 'default', false, true, true]);
      P.el('esc-lembrar').checked = true; P.el('porta-completo').onclick(); P.avanca(5000);
      eq('D · tocar no botão desligado, sem internet: só avisa; fica na porta, não navega e NÃO grava o «lembrar»', [tela(P), P.nav.length, /Sem internet agora\. O App completo só abre com internet\./.test(P.el('toast').textContent), 'modo' in P.loja], ['escolha', 0, true, false]);
      P.ctx.navigator.onLine = true; P.evento('online'); h = P.html();
      eq('D · a internet voltou: a tela se redesenha sozinha, sem o aviso e com a porta normal', [tela(P), /id="esc-sem-internet"/.test(h), classeDaPorta(h, 'completo'), /aria-disabled/.test(porta(h, 'completo')), botao(h, 'completo')], ['escolha', false, 'pe-porta pe-completo', false, 'Abrir o App completo']);
      const G = await abre({ onLine: false, loja: guardada(UMA, db(ORG)) }); G.el('porta-galpao').onclick();
      ok(tela(G) === 'inicio' && /id="btn-receber"/.test(G.html()), 'D · e o Galpão/Campo abre sem internet'); }
    { const P = await abre({ loja: guardada(UMA, db(ORG)) });
      eq('D · com internet e sem fila: nenhum aviso antes das portas (a caixa dos avisos fica vazia e some pelo CSS)', [/<div class="pe-avisos" id="esc-avisos"><\/div>/.test(P.html()), /\.pe-avisos:empty\{display:none\}/.test(cssPorta)], [true, true]); }
    { const P = await abre({ loja: guardada(UMA, db(ORG, { fila: FILA() })) }), h = P.html();
      const txtFila = x => vis((/<span class="fila-txt">([\s\S]*?)<\/span>/.exec(x) || ['', ''])[1]);
      eq('D · FILA esperando envio: a caixa aparece antes das portas, no SINGULAR, com o «Enviar 1 lançamento» no papel de gravar (r1: a barra já diz de quem é)', [/id="fila-esperando"/.test(h) && h.indexOf('id="fila-esperando"') < h.indexOf('id="sec-porta-galpao"'), txtFila(h), /<button class="grande grava lu-gap" data-enviar-fila="org-exemplo-a">Enviar 1 lançamento<\/button>/.test(h)],
        [true, '1 lançamento esperando envio Está guardado neste aparelho e vai para a planilha quando você enviar (com sinal).', true]);
      const D2 = await abre({ loja: guardada(UMA, db(ORG, { fila: FILA().concat([Object.assign(FILA()[0], { id: 'L2', token: 'tk-2' })]) })) });
      eq('D · r1 · com 2 lançamentos, tudo no plural', [txtFila(D2.html()), /data-enviar-fila="org-exemplo-a">Enviar 2 lançamentos<\/button>/.test(D2.html())], ['2 lançamentos esperando envio Estão guardados neste aparelho e vão para a planilha quando você enviar (com sinal).', true]);
      const O = await abre({ search: '?org=' + ORG, loja: guardada(DUAS, db(ORG, { fila: FILA().map(i => Object.assign(i, { org: OUTRA })), cadastros: { [ORG]: CAD(), [OUTRA]: CAD() }, recebidas: [ORG, OUTRA] })) });
      eq('D · r1 · fila de OUTRA organização na porta desta: o botão da caixa diz de quem é, com a preposição certa, e a porta do App completo segue com um botão só', [tela(O), /data-enviar-fila="org-exemplo-b">Enviar 1 da Associação Exemplo<\/button>/.test(O.html()), botao(O.html(), 'completo'), /id="porta-completo-sem-enviar"/.test(O.html())], ['escolha', true, 'Abrir o App completo', false]);
      const CX = regra('.pe .lu-caixa'), CT = regra('.pe .lu-caixa b.t'), CB = regra('.pe .lu-caixa .grande');
      eq('D · r1 · a caixa da fila, dentro da porta, veste a escala e o raio da porta (texto 16 · título 18 · botão 20 px e 56 px de altura · raio 10) e segue na cor de quem grava (a porta não troca a cor dela)',
        [px(CX, 'font-size'), px(CX, 'border-radius'), px(CT, 'font-size'), px(CB, 'font-size'), px(CB, 'min-height'), px(CB, 'border-radius'), /background|color/.test(CB), /\.grande\.grava\{background:var\(--orange\);color:var\(--navy\)\}/.test(css)], [16, 10, 18, 20, 56, 10, false, true]);
      P.run("enviarFila_('" + ORG + "')");
      eq('D · e a fila SAI daqui: o «Enviar» leva ao /exec?modo=sincronizar', [P.nav.length, /modo=sincronizar/.test(P.nav[0] || '')], [1, true]); }
    { const P = await abre({ loja: guardada(SO_TREINO, db(TREINO)) });
      eq('D · organização de TESTE: a tarja «Teste», em uma linha, acima da porta', [tela(P), tarja(P), vis(P.el('tarja-teste').innerHTML)], ['escolha', true, 'Teste · treino, não vale para a oficial']);
      ok(/id="esc-nome">Cooperativa Exemplo · Teste</.test(P.html()) && /id="esc-sub">Operação é o estoque e a produção da Cooperativa Exemplo\. Tem duas portas\.</.test(P.html()), 'D · r1 · na organização de teste a frase usa o nome sem o « · Teste» (a barra e a tarja já dizem)');
      ok(/body\.na-porta \.tarja-teste\{margin:0\}/.test(css) && /document\.body\.classList\.toggle\('na-porta', TELA\.nome === 'escolha'\)/.test(js), 'D · a página da porta é creme de borda a borda, e a tarja acompanha (sem a margem do cartão)'); }
    { const P = await abre({ loja: guardada(UMA, db(ORG)) }), h = P.html();
      const sair = /<button type="button" class="pe-barra-bt" id="link-sair-aparelho" data-sair="1" aria-label="Sair deste aparelho">Sair<span class="pe-largo"> deste aparelho<\/span><\/button>/.exec(h);
      ok(!!sair && sair.index > h.indexOf('id="esc-nome"') && sair.index < h.indexOf('id="esc-pergunta"') && (h.match(/data-sair="1"/g) || []).length === 1, 'D · «Sair deste aparelho» fica na barra, no canto oposto ao «Portal Mandū» (no celular o rótulo encurta para «Sair»; o gesto é o mesmo `data-sair`)');
      eq('D · uma organização só: o rodapé traz «Instalar o ícone» (sem «Trocar de organização»)', vis((/<p class="pe-rodape" id="rodape-escolha">([\s\S]*?)<\/p>/.exec(h) || ['', ''])[1]), 'Instalar o ícone');
      P.run('TELA.instrucao = false;'); P.el('sub-inst').onclick();
      eq('D · «Instalar o ícone» abre a instrução de instalar', P.run('TELA.instrucao'), true); }
    { const P = await abre({ search: '?org=' + ORG, loja: guardada(UMA.concat(HIST), db(ORG)) }), h = P.html();
      eq('D · H10-1128 · uma organização do aparelho e a base antiga: sem seletor na barra, e «Trocar de organização» no rodapé leva à lista (a base antiga só se abre por ela)', [tela(P), /id="esc-org"/.test(h), vis((/<p class="pe-rodape" id="rodape-escolha">([\s\S]*?)<\/p>/.exec(h) || ['', ''])[1])], ['escolha', false, 'Trocar de organização Instalar o ícone']);
      P.el('esc-trocar-org').onclick();
      ok(tela(P) === 'inicio' && /id="sel-geral"/.test(P.html()), 'D · … a lista de organizações'); }
    { const cls = x => (/<div class="([^"]*)" id="porta-sgo">/.exec(x) || ['', ''])[1], filaDe = o => FILA().map(i => Object.assign(i, { org: o }));
      const N = await abre({ loja: guardada(UMA, db(ORG)) }), S = await abre({ onLine: false, loja: guardada(UMA, db(ORG)) }), T = await abre({ loja: guardada(SO_TREINO, db(TREINO)) }),
        F = await abre({ loja: guardada(UMA, db(ORG, { fila: filaDe(ORG) })) }), FT = await abre({ loja: guardada(SO_TREINO, db(TREINO, { fila: filaDe(TREINO) })) });
      eq('D · r1 · com aviso, fila ou tarja a porta diz o estado dela (normal · sem internet · teste · fila · fila e teste)', [cls(N.html()), cls(S.html()), cls(T.html()), cls(F.html()), cls(FT.html())], ['pe', 'pe pe-av', 'pe pe-av', 'pe pe-av pe-av-fila', 'pe pe-av pe-av-fila pe-av-justa']);
      const largo = (/@media \(min-width:1080px\)\{([\s\S]*?)\n  \}/.exec(cssPorta) || ['', ''])[1];
      eq('D · r1 · … e no computador (≥ 1080 px) a cena ENCOLHE por estado, para os botões das duas portas caberem na 1ª tela: 760 · 576 · 496 px, nesta ordem (a normal segue em 960). A medida de verdade sai do navegador (`botoesNa1aTela` da prévia)',
        [/\.pe-av \.pe-cena\{max-width:760px\}/.test(largo), /\.pe-av-fila \.pe-cena\{max-width:576px\}/.test(largo), /\.pe-av-justa \.pe-cena\{max-width:496px\}/.test(largo), /\.pe-cena\{[^}]*max-width:960px/.test(cssPorta),
         largo.indexOf('.pe-av .pe-cena') > 0 && largo.indexOf('.pe-av .pe-cena') < largo.indexOf('.pe-av-fila .pe-cena') && largo.indexOf('.pe-av-fila .pe-cena') < largo.indexOf('.pe-av-justa .pe-cena'), /\.pe-sub\{[^}]*max-width:72ch/.test(cssPorta)], [true, true, true, true, true, true]); }
    { const P = await abre({ loja: guardada(UMA, db(ORG)) }), dica = vis((/<p class="pe-troca" id="esc-trocar-txt">([\s\S]*?)<\/p>/.exec(P.html()) || ['', ''])[1]);
      P.el('porta-galpao').onclick();
      const rot = (/<button class="lu-linkpeq" id="volta-escolha">‹ ([^<]*)<\/button>/.exec(P.html()) || ['', ''])[1], citado = (/o botão «([^»]*)»/.exec(dica) || ['', ''])[1];
      eq('D · r1 · «Dá para trocar depois» diz as DUAS voltas e só cita botão que EXISTE: no Galpão/Campo, o do alto (pelo começo do rótulo dele); no App completo, abrir o link de novo (nenhum botão citado)',
        [dica, rot, !!citado && rot.indexOf(citado + ':') === 0, (dica.match(/«/g) || []).length], ['Dá para trocar depois No Galpão/Campo, o botão «Trocar» fica no alto. No App completo, é só abrir este link de novo.', 'Trocar: Galpão/Campo ou App completo', true, 1]);
      P.el('volta-escolha').onclick();
      eq('D · … e ele devolve a porta', [tela(P), /id="sec-porta-galpao"/.test(P.html())], ['escolha', true]); }
  });

  /* H10-1128 (Tobia 11/12 11h40: «Ponha pra eu selecionar a organização na tela do Porteiro, senão ele aparece a última que acessei, certo?») */
  await secao('H10-1128', async () => {
    const barraDe = h => (/<header class="pe-barra" id="esc-barra">([\s\S]*?)<\/header>/.exec(h) || ['', ''])[1];
    const opcoes = h => [...String((/<select id="esc-org">([\s\S]*?)<\/select>/.exec(h) || ['', ''])[1]).matchAll(/<option value="([^"]*)"( selected)?>([^<]*)<\/option>/g)].map(m => (m[2] ? '* ' : '') + m[3]);
    const rotulo = h => vis((/<label for="esc-org">([^<]*)<\/label>/.exec(barraDe(h)) || ['', ''])[1]);
    const dbDe = P => JSON.parse(P.loja['estoque_offline_v1']);
    { const P = await abre({ loja: guardada(DUAS, db(ORG, { recebidas: [ORG, OUTRA], cadastros: { [ORG]: CAD(), [OUTRA]: CAD() } })) }), h = P.html();
      eq('H10-1128 · duas organizações no aparelho: a escolha da organização está NA BARRA da porta (o topo, à vista sem rolar), com o rótulo «Organização» e a atual marcada',
        [tela(P), rotulo(h), opcoes(h), /<select id="esc-org">/.test(barraDe(h)), h.indexOf('id="esc-org"') < h.indexOf('id="esc-pergunta"')], ['escolha', 'Organização', ['* Cooperativa Exemplo', 'Associação Exemplo'], true, true]);
      eq('H10-1128 · … e o «Trocar de organização» do rodapé sai (o seletor já troca; sem base antiga não sobra nada que só a lista ofereça)', vis((/<p class="pe-rodape" id="rodape-escolha">([\s\S]*?)<\/p>/.exec(h) || ['', ''])[1]), 'Instalar o ícone');
      P.el('esc-org').value = OUTRA; P.el('esc-org').onchange();
      const h2 = P.html();
      eq('H10-1128 · escolher a 2ª ali mesmo REDESENHA a porta com ela (seletor, frase, botões) e ela passa a ser a organização do aparelho; nada navega',
        [tela(P), P.run('TELA.org'), opcoes(h2), vis((/<p class="pe-sub" id="esc-sub">([\s\S]*?)<\/p>/.exec(h2) || ['', ''])[1]), /id="porta-galpao"/.test(h2) && /id="porta-completo"/.test(h2), dbDe(P).orgOffline, P.nav.length],
        ['escolha', OUTRA, ['Cooperativa Exemplo', '* Associação Exemplo'], 'Operação é o estoque e a produção da Associação Exemplo. Tem duas portas.', true, OUTRA, 0]);
      P.el('porta-galpao').onclick();
      eq('H10-1128 · … e o Galpão/Campo que se abre depois é o da 2ª', [tela(P), P.run('orgAtual().id')], ['inicio', OUTRA]); }
    { const P = await abre({ loja: guardada(DUAS, db(ORG, { recebidas: [ORG, OUTRA], cadastros: { [ORG]: CAD(), [OUTRA]: CAD() }, fila: FILA() })) });
      const antes = JSON.stringify(dbDe(P).fila);
      P.el('esc-org').value = OUTRA; P.el('esc-org').onchange();
      P.el('esc-org').value = ORG; P.el('esc-org').onchange();
      const h = P.html();
      eq('H10-1128 · trocar com lançamento guardado da atual não envia nem apaga nada: a fila é a mesma e, de volta a ela, a caixa «Enviar 1 lançamento» segue na porta',
        [P.nav.length, JSON.stringify(dbDe(P).fila) === antes, P.run('TELA.org'), vis((/<button class="grande grava lu-gap" data-enviar-fila="([^"]*)">([^<]*)<\/button>/.exec(h) || ['', '', ''])[2])], [0, true, ORG, 'Enviar 1 lançamento']); }
    /* crítica B r1 · m1 · a porta aberta por link ou ícone (`?org=A`): escolher B troca o `?org=` do endereço, e recarregar a aba reabre B (antes reabria A) */
    { const P = await abre({ loja: guardada(DUAS, db(ORG, { recebidas: [ORG, OUTRA], cadastros: { [ORG]: CAD(), [OUTRA]: CAD() } })), search: '?org=' + ORG });
      const antes = [tela(P), P.run('TELA.org')];
      P.el('esc-org').value = OUTRA; P.el('esc-org').onchange();
      const R = await abre({ loja: Object.assign({}, P.loja), search: P.ctx.location.search });
      eq('H10-1128 r1 · m1 · aberta por «?org=A», escolher B troca o endereço para «?org=B»; recarregar reabre a porta de B, com B marcada no seletor',
        [antes, P.ctx.location.search, P.nav.length, tela(R), R.run('TELA.org'), (/<option value="([^"]*)" selected>/.exec(R.html()) || ['', ''])[1]], [['escolha', ORG], '?org=' + OUTRA, 0, 'escolha', OUTRA, OUTRA]); }
    { const P = await abre({ loja: guardada(DUAS, db(ORG, { recebidas: [ORG, OUTRA], cadastros: { [ORG]: CAD(), [OUTRA]: CAD() } })) });
      P.el('esc-org').value = OUTRA; P.el('esc-org').onchange();
      eq('H10-1128 r1 · m1 · sem «?org=» no endereço, trocar não põe um', P.ctx.location.search, ''); }
    { const P = await abre({ loja: guardada(UMA, db(ORG)) }), h = P.html();
      eq('H10-1128 · uma organização só: nada muda (sem seletor; a barra segue com o nome)', [/id="esc-org"/.test(h), /id="esc-nome">Cooperativa Exemplo</.test(h)], [false, true]); }
  });
  return { falhas, log };
}

(async () => {
  const arg = process.argv[2];
  const indexTxt = fs.readFileSync(arg ? path.resolve(arg) : path.join(REPO, 'unica/index.html'), 'utf8');
  let base; try { base = await roda(indexTxt); } catch (e) { base = { falhas: 1, log: ['  ❌ o teste estourou: ' + e.message] }; }
  console.log(base.log.join('\n'));
  const M = [
    ['o modo lembrado volta a ENTRAR SOZINHO no Galpão/Campo (o automático que o Tobia tirou)', "  return modoValido_(paramDaUrl(location.search, CH_MODO)) || (sess(CH_MODO) === 'galpao' ? 'galpao' : '');", "  return modoValido_(paramDaUrl(location.search, CH_MODO)) || (sess(CH_MODO) === 'galpao' ? 'galpao' : '') || modoLembrado_();"],
    ['o «App completo» lembrado volta a abrir sozinho, por relógio', "  if (m === 'completo' && PRIMEIRA_ROTA && !filaDe_(o)", "  if ((m || modoLembrado_()) === 'completo' && PRIMEIRA_ROTA && !filaDe_(o)"],
    ['«Lembrar» nasce marcado', "<input type=\"checkbox\" id=\"esc-lembrar\"' + (lemb ? ' checked' : '') +", "<input type=\"checkbox\" id=\"esc-lembrar\"' + ' checked' +"],
    ['a porta lembrada perde o «Continuar no …»', "(lemb === m ? 'Continuar no ' + PE_NOME[m] : rot)", "(rot)"],
    ['a porta lembrada perde o selo', "return lemb === m ? '<p class=\"pe-selo\" id=\"esc-selo\">Porta lembrada neste ' + ap + '</p>' : ", "return "],
    ['o selo «Sugerido neste aparelho» some', "(sug === m ? '<p class=\"pe-selo\" id=\"esc-selo\">Sugerido neste ' + ap + '</p>' : '')", "('')"],
    ['com algo lembrado, o «Sugerido» aparece junto (dois selos)', "sug = lemb ? '' : modoSugerido_();", "sug = modoSugerido_() === 'galpao' ? 'completo' : 'galpao';"],
    ['o computador sem internet sugere o App completo', "return (navigator.onLine && aparelho_() === 'computador') ? 'completo' : 'galpao';", "return (aparelho_() === 'computador') ? 'completo' : 'galpao';"],
    ['o celular deitado vira «tablet»', "Math.min(window.innerWidth || 0, window.innerHeight || 0) >= 600", "(window.innerWidth || 0) >= 600"],
    ['a pílula «Funciona sem internet» some', "'Funciona sem internet</p>'", "'</p>'"],
    ['a pílula «Precisa de internet» vai para a porta errada (some do App completo)', "'<p class=\"pe-pilula\" id=\"porta-completo-rede\">' + peIco_('internet', 18) + 'Precisa de internet</p></div></div>'", "'</div></div>'"],
    ['a porta perde a lista do que se faz por ela', "li('receber', 'Receber entrega') + li('lote', 'Abrir e fechar lote') + li('qr', 'Ler QR')", "li('receber', 'Receber entrega')"],
    ['os fundos deixam de ser trocados (botão do Galpão/Campo na cor do programa)', '.pe-galpao .pe-bt{background:var(--creme);color:var(--tinta)}', '.pe-galpao .pe-bt{background:var(--prog);color:var(--creme)}'],
    ['o botão do App completo perde o contraste (verde claro sobre o verde)', '.pe-completo .pe-bt{margin-top:10px;background:var(--prog);color:#fff}', '.pe-completo .pe-bt{margin-top:10px;background:var(--prog);color:#4F8F86}'],
    ['a porta veste o laranja de quem grava', '.pe-galpao .pe-bt{background:var(--creme);color:var(--tinta)}', '.pe-galpao .pe-bt{background:var(--orange);color:var(--tinta)}'],
    ['o botão da porta cai para 44 px', 'gap:10px;width:100%;min-height:56px;', 'gap:10px;width:100%;min-height:44px;'],
    ['uma fonte fora da escala (12 px no selo)', 'box-shadow:0 2px 0 var(--tinta);color:var(--tinta);font-size:16px;', 'box-shadow:0 2px 0 var(--tinta);color:var(--tinta);font-size:12px;'],
    ['a cena passa a vir da rede', '.pe-cena,.pe-recorte{background-repeat:no-repeat;background-image:url("data:image/webp;base64,', '.pe-cena,.pe-recorte{background-repeat:no-repeat;background-image:url("https://exemplo.invalid/cena.webp#'],
    ['a cena some da tela', "'<div class=\"pe-palco\"><div class=\"pe-cena\" id=\"esc-cena\" role=\"img\"", "'<div class=\"pe-palco\"><div class=\"pe-sem-cena\" id=\"esc-cena\" role=\"img\""],
    ['o «Portal Mandū» some da barra', "'<header class=\"pe-barra\" id=\"esc-barra\"><div class=\"pe-barra-in\">' + hubBarra_(o) +", "'<header class=\"pe-barra\" id=\"esc-barra\"><div class=\"pe-barra-in\">' +"],
    ['a palavra «Hub» volta à tela', "'<span>Portal Mandū</span></a>'", "'<span>Hub Mandū</span></a>'"],
    ['o link da barra aponta para outro lugar', "function hubBarra_(org){ return '<a class=\"pe-barra-bt\" id=\"link-hub\" href=\"' + esc(linkHub(org)) + '\">'", "function hubBarra_(org){ return '<a class=\"pe-barra-bt\" id=\"link-hub\" href=\"' + esc(HUB_MANDU) + '\">'"],
    ['«Sair deste aparelho» some da barra', "+ sairBarra_() + '</div></header>'", "+ '</div></header>'"],
    ['o aviso «sem internet» some', "(on ? '' : '<p class=\"pe-aviso\" id=\"esc-sem-internet\"", "(true ? '' : '<p class=\"pe-aviso\" id=\"esc-sem-internet\""],
    ['r1 · o botão do App completo sem internet perde o `aria-disabled` (volta a ter cara de clicável)', " aria-disabled=\"true\">' + peIco_('semInternet', 22)", ">' + peIco_('semInternet', 22)"],
    ['r1 · o botão desligado volta a ter a seta', "<span>Abre quando a internet voltar</span></button>'", "<span>Abre quando a internet voltar</span>' + peIco_('vai', 22, true) + '</button>'"],
    ['r1 · a frase «sem internet» volta a aparecer duas vezes', "       cb + '</div></section>';", "       cb + (on ? '' : '<p class=\"pe-ajuda\">Sem internet agora: abre quando ela voltar.</p>') + '</div></section>';"],
    ['r1 · o botão desligado volta ao tracejado', '.pe-bt[aria-disabled="true"]{justify-content:flex-start;background:var(--creme2);border-color:transparent;', '.pe-bt[aria-disabled="true"]{justify-content:flex-start;background:transparent;border:2px dashed var(--prog);'],
    ['«App completo» sem internet grava o «lembrar»', "    if (!navigator.onLine) { toast('Sem internet agora. O App completo só abre com internet.'); return; }   /* sem internet nada é gravado: a pergunta fica na tela */\n", ""],
    ['a caixa da fila some da porta', "  h += fh;                                                          /* r1 (G1)", "  /* r1 (G1)"],
    ['r1 · «de Cooperativa…» volta à frase', "esc(deOrg_(nomeSemTeste_(o)))", "'de ' + esc(nomeSemTeste_(o))"],
    ['r1 · a frase repete o « · Teste»', "esc(deOrg_(nomeSemTeste_(o)))", "esc(deOrg_(o.nome))"],
    ['r1 · um lançamento volta a ser tratado no plural', "(r.n === 1 ? 'Está guardado neste aparelho e vai para a planilha quando você enviar (com sinal).' : ", "("],
    ['r1 · «Enviar 1 de <organização>» volta ao botão da fila da porta', "o && ids.length === 1 && naPorta === o.id ? ", "false ? "],
    ['r1 · a fila de outra organização perde o nome no botão', "o && ids.length === 1 && naPorta === o.id ? ", "o && ids.length === 1 ? "],
    ['r1 · a caixa da fila volta ao botão de 17 px', ".pe .lu-caixa .grande{min-height:56px;padding:8px 20px;border-radius:10px;font-size:20px;", ".pe .lu-caixa .grande{min-height:56px;padding:8px 20px;border-radius:10px;font-size:17px;"],
    ['r1 · a caixa da fila volta ao raio antigo (12)', ".pe .lu-caixa{border-radius:10px;font-size:16px;line-height:22.9px}", ".pe .lu-caixa{border-radius:12px;font-size:16px;line-height:22.9px}"],
    ['r1 · a cena não encolhe com aviso ou tarja', "((!on || fh || teste) ? ' pe-av' : '')", "''"],
    ['r1 · a cena não encolhe mais com fila', "(fh ? ' pe-av-fila' : '')", "''"],
    ['r1 · a tarja deixa de contar para o estado da porta', "((!on || fh || teste) ? ' pe-av' : '')", "((!on || fh) ? ' pe-av' : '')"],
    ['r1 · o CSS da cena com fila some', "    .pe-av-fila .pe-cena{max-width:576px}\n", ""],
    ['«Trocar de organização» some do rodapé', "  if (orgsOffline().length > 1 && orgsOffline().length > orgs.length) links.push(", "  if (false) links.push("],
    ['H10-1128 · o seletor da organização some da barra', "comSel = orgs.length > 1 && orgs.some(", "comSel = false && orgs.some("],
    ['H10-1128 · escolher outra organização não troca (a porta fica na mesma)', "  marcarRecebida(n, true); mudar(function(d){ d.orgOffline = n.id; }); paraAEscolha_(n);", "  marcarRecebida(n, true); render();"],
    ['H10-1128 · trocar leva à lista em vez de redesenhar a porta', "  marcarRecebida(n, true); mudar(function(d){ d.orgOffline = n.id; }); paraAEscolha_(n);", "  marcarRecebida(n, true); mudar(function(d){ d.orgOffline = n.id; }); paraALista();"],
    ['H10-1128 · trocar apaga a fila guardada', "  marcarRecebida(n, true); mudar(function(d){ d.orgOffline = n.id; }); paraAEscolha_(n);", "  marcarRecebida(n, true); mudar(function(d){ d.orgOffline = n.id; d.fila = []; }); paraAEscolha_(n);"],
    ['H10-1128 r1 · m1 · trocar não mexe no «?org=» do endereço', "if (q.has('org')) { q.set('org', n.id); history.replaceState(", "if (false) { q.set('org', n.id); history.replaceState("],
    ['H10-1128 · o seletor também com UMA organização', "comSel = orgs.length > 1 && orgs.some(", "comSel = orgs.length > 0 && orgs.some("],
    ['«Dá para trocar depois» cita um botão que não existe («Mudar de porta»)', "No Galpão/Campo, o botão «Trocar» fica no alto.", "No Galpão/Campo, o botão «Mudar de porta» fica no alto."],
    ['r1 · «Dá para trocar depois» não diz como voltar do App completo', " No App completo, é só abrir este link de novo.", ""],
    ['a página da porta volta para dentro do cartão branco', "  if (nome === 'escolha') return 'cartao lu-estreito lu-porta';", "  if (nome === 'escolha') return 'cartao lu-estreito';"],
    ['«Esquecer» não esquece', "eq.onclick = function(){ lembrarModo_('', false); render();", "eq.onclick = function(){ render();"]
  ];
  let ruim = 0;
  const filtro = process.env.MUTANTES || '', LISTA = filtro ? M.filter(m => m[0].indexOf(filtro) >= 0) : M;
  console.log('\n── mutantes' + (filtro ? ' (só os com «' + filtro + '»: ' + LISTA.length + ' de ' + M.length + ' · rodada PARCIAL, não é o portão)' : '') + ' ──');
  if (arg) console.log('  (arquivo de fora: os mutantes só rodam sobre `unica/index.html`)');
  else for (const [nome, de, para] of LISTA) {
    const n = indexTxt.split(de).length - 1;
    if (n !== 1) { console.log('  🔴 o mutante «' + nome + '» NÃO aplicou (' + n + ' ocorrências)'); ruim++; continue; }
    let r; try { r = await roda(indexTxt.replace(de, () => para)); } catch (e) { r = { falhas: 1 }; }
    const v = r.falhas > 0; if (!v) ruim++;
    console.log('  ' + (v ? '✅ vermelho ' : '❌ SOBREVIVEU') + ' · ' + nome + ' (' + r.falhas + ' ❌)');
  }
  const total = base.falhas + ruim;
  console.log('\n' + (total ? '🔴 ' + base.falhas + ' falha(s), ' + ruim + ' mutante(s) vivo(s)' : '🟢 lançadora: a porta dupla da entrada do SGO (R5 · duas portas, pílulas, sugerido, lembrar sem entrada automática, estados) verde · ' + (arg ? 'sem mutantes (arquivo de fora)' : LISTA.length + ' mutantes vermelhos')));
  process.exit(total ? 1 : 0);
})();
