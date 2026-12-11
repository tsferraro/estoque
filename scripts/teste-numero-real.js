/* PORTÃO DA LANÇADORA · NÚMERO REAL EM TODA A TELA (H10-1129, 11/12/2026 — regra do Tobia: «sem arredondamento em nenhum número, considere sempre os números reais»).
 *
 *   node scripts/teste-numero-real.js                       (de dentro do repositório da lançadora; sai 0 se verde)
 *   node scripts/teste-numero-real.js <outro-index.html>    roda sobre outro arquivo (o «antes», para ver vermelho)
 *
 * A régua (H10-1129, com a D14 do Tobia, 11/12 ~13h30: «peso com até 2 casas», o que o servidor grava com `round2_`):
 *   kg · até 2 casas (380,64 kg sai «380,64 kg»), nunca `Math.round` antes do `kgTxt`; a 3ª casa em diante é ruído de ponto flutuante.
 *   %  · 2 casas FIXAS, como o `pct2_` do app («16,67 %», «100,00 %», «0,00 %»).
 *   decisões (capacidade, «passou em») · com o kg real (até 2 casas, `arred2`): 380,64 com capacidade 380 avisa e diz «passou em 0,64 kg».
 *   «Ajuste de estoque» do balanço · aparece sempre que for ≠ 0 (antes, só acima de 0,5 kg).
 * Cobre, sobre o texto que o operador vê, os 16 itens da LISTA 1 do inventário (`working/2026-12-11_entrada-4/INVENTARIO-arredondamento-lancadora.md`) e os itens
 * da LISTA 2 que viram texto: subprodutos da régua (a), despacho (k), e a sobra do Abrir (nota da linha e balanço). Crítica B r1 · M3: antes, 13 a 16 e esses
 * não tinham assert próprio, e os mutantes da crítica (`sonda-critB-mutantes.js`) ficavam vivos. M2: o «Entrou» do balanço é a entrada GRAVADA (base + quebra)
 * quando o rendimento de 4 casas confirma; a fixture antiga (100 ÷ 0,93467) era incoerente e cimentava o número derivado.
 * Executa o JavaScript REAL de `unica/index.html` (vm + DOM de mentira, `lib-pagina.js`), com fixture SINTÉTICA. Os mutantes no fim provam o vermelho. */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const agora = () => new Date().toISOString();
const ORG = 'org-teste-a', UMA = [{ id: ORG, nome: 'Organização A', grupo: 'producao' }];
const L = (cod, kg, et, ponto) => [cod, 'Fruto Exemplo', 'Cadeia Exemplo', kg, et, 0, 3, ponto || ''];
/* um ponto com capacidade 380 e UM lote de 380,64 kg nele (o REC inteiro); uma Secagem aberta de 412,37 kg */
const CAD = () => ({ etapas: [{ id: 'SEC', nome: 'Secagem', tipo: 'Beneficiamento', cad: [] }], ord: { REC: 1, SEC: 2 }, operadores: [['OP-1', 'Pessoa Exemplo']], geradoEm: agora(),
  comunidades: [['P1', 'Ponto Rio Azul', 380, null]], familias: [['F1', 'Ana Exemplo', 'P1', '']], materias: [['Fruto Exemplo', 'Cadeia Exemplo']], fichas: {},
  lotes: [L('REC-20261201-001', 380.64, 'REC', 'P1')], abertas: [['SEC-20261209-001', 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 412.37]] });
const LOJA = extra => ({ lu_lista_porteiro_v1: JSON.stringify({ orgs: UMA, em: agora(), quem: 'org' }),
  estoque_offline_v1: JSON.stringify(Object.assign({ fila: [], cadastros: { [ORG]: CAD() }, operador: {}, orgOffline: ORG, recebidas: [ORG] }, extra || {})) });
const vis = h => String(h).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&middot;/g, '·').replace(/\s+/g, ' ').trim();

async function roda(indexTxt) {
  let falhas = 0; const log = [];
  const ok = (c, m) => { if (!c) falhas++; log.push((c ? '  ✅ ' : '  ❌ ') + m); };
  const eq = (m, g, e) => ok(JSON.stringify(g) === JSON.stringify(e), m + ' → ' + JSON.stringify(g) + (JSON.stringify(g) === JSON.stringify(e) ? '' : '  (esperado ' + JSON.stringify(e) + ')'));
  const js = jsDe(indexTxt);
  const abre = async opc => { const P = pagina(js, Object.assign({ semLista: true, largura: 390, onLine: false, sessao: { modo: 'galpao' }, loja: LOJA() }, opc || {})); await P.pronto();
    P.html = () => String(P.el('app').innerHTML);
    P.tela = (pre, nome) => { P.run((pre || '') + " TELA = { nome:'" + nome + "', form:null }; render();"); return P.html(); }; return P; };
  const secao = async (n, f) => { try { await f(); } catch (e) { ok(false, n + ' · a seção estourou: ' + e.message); } };
  const um = (h, re) => { const m = String(h).match(re); return m ? vis(m[1]) : null; };

  /* item 1 · o formatador: até 2 casas (D14), sem o ruído de ponto flutuante */
  await secao('1', async () => {
    const P = await abre();
    eq('1 · kgTxt: 380,64 sai «380,64»; 380,6 sai «380,6»; 1000 sai «1.000»; 0,1 + 0,2 sai «0,3» (sem ruído)', P.run("[kgTxt(380.64), kgTxt(380.6), kgTxt(1000), kgTxt(0.1 + 0.2)]"), ['380,64', '380,6', '1.000', '0,3']);
  });

  /* item 2 · régua «No galpão» do Início no celular */
  await secao('2', async () => {
    const P = await abre();
    eq('2 · régua «No galpão» (celular): o rótulo do Recebido mostra o kg real', um(P.tela('', 'inicio'), /<div class="rl" data-linha="lote:REC"[\s\S]*?<span class="kg">([^<]*)<\/span>/), '380,64 kg');
  });

  /* itens 3, 4, 5 · B2 do tablet deitado */
  await secao('3-5', async () => {
    const P = await abre({ largura: 1280, altura: 800 });
    const h = P.tela("B2.sel = 'lote:REC'; B2.lote = '';", 'inicio');
    eq('3 · B2: o botão da etapa Recebido mostra o kg real', um(h, /<button class="b2-et[^"]*" data-b2="lote:REC"[\s\S]*?<span class="kg">([^<]*)<\/span>/), '380,64 kg');
    eq('5 · B2: o subtítulo do detalhe da etapa mostra o kg real', um(h, /<div class="sec b2-detalhe" id="b2-detalhe"><h3>[^<]*<\/h3><p class="b2-sub">([^<]*)<\/p>/), '380,64 kg · esperando secagem · 1');
    const ho = P.tela("B2.sel = 'op:SEC'; B2.lote = '';", 'inicio');
    ok(/<p class="b2-sub">[^<]*· 412,37 kg<\/p>/.test(ho), '4 · B2: o subtítulo da operação aberta mostra o kg real («… · 412,37 kg») · ' + um(ho, /<p class="b2-sub">([^<]*)<\/p>/));
  });

  /* itens 6, 7, 8 · Estoque por etapa e por ponto */
  await secao('6-8', async () => {
    const P = await abre();
    eq('6 · Estoque por etapa: o título do grupo mostra o kg real', um(P.tela("sess('lu_estoque_aba', 'etapa');", 'estoque'), /<div class="grupo" data-grupo="[^"]*"[^>]*><h3><b>[^<]*<\/b><span>([^<]*)<\/span>/), '380,64 kg');
    const h = P.tela("sess('lu_estoque_aba', 'ponto');", 'estoque');
    eq('7 · Estoque por ponto: «X de C kg» e o % com o kg real (2 casas fixas no %)',
      [um(h, /<div class="grupo" data-ponto="P1"[^>]*><h3><b>[^<]*<\/b><span>([^<]*)<\/span>/), um(h, /<div class="rl" data-barra="1">[\s\S]*?<span class="kg">([^<]*)<\/span>/)], ['380,64 de 380 kg', '100,17 %']);
    eq('8 · Estoque por ponto: «passou em» com o kg real', um(h, /<p class="aviso-saida" data-passou="1"[^>]*>([^<]*)<\/p>/), 'Passou da capacidade em 0,64 kg. Combine a retirada.');
  });

  /* itens 9 e 10 · aviso do Receber e botão do Início */
  await secao('9-10', async () => {
    const P = await abre({ loja: LOJA({ cadastros: { [ORG]: Object.assign(CAD(), { lotes: [L('REC-20261201-001', 379.6, 'REC', 'P1')] }) } }) });
    P.ctx.__f = { comunidade: 'P1', produto: 'Fruto Exemplo', itens: [{ familia: 'F1', nome: 'Ana Exemplo', kg: '0,8' }], busca: '', obs: '' };
    P.run("TELA = { nome:'receber', form: __f }; render();"); P.el('sel-op').value = 'OP-1'; P.run('atualizarGuardar()');
    eq('9 · Receber: 379,6 + 0,8 = 380,4 com capacidade 380 AVISA, com o kg real', vis(P.el('slot-capacidade').innerHTML), 'Ponto Rio Azul passa da capacidade: ficará com 380,4 kg de 380 kg. Combine a retirada.');
    const I = await abre({ loja: LOJA({ pontoDoAparelho: { [ORG]: 'P1' } }) });
    eq('10 · Início: «Estoque em <ponto>» com o kg real e o «passou» do mesmo número', um(I.tela('', 'inicio'), /<button class="lu-linkpeq" id="link-estoque-ponto">([^<]*)<\/button>/),
      'Estoque em Ponto Rio Azul: 380,64 kg de 380 kg · passou da capacidade ›');
  });

  /* itens 11, 12 (e o % do 13) · balanço de massa: legenda, selo, rendimento e «Ajuste de estoque» */
  await secao('11-13', async () => {
    const P = await abre();
    eq('11 · pctTxt: 2 casas FIXAS («16,67 %», «100,00 %», «0,00 %», «46,71 %»)', P.run("[pctTxt(1/6), pctTxt(1), pctTxt(0), pctTxt(0.46712)]"), ['16,67 %', '100,00 %', '0,00 %', '46,71 %']);
    eq('11 · legenda do balanço: o % de cada segmento com 2 casas', um(P.run("legendaBM([{ id:'x', nome:'X', kg:1, cor:'#000' }], 6)"), /<span class="p">([^<]*)<\/span>/), '16,67 %');
    eq('11 · selo do rendimento: real e esperado com 2 casas', vis(P.run("seloRendimento('Secagem', 0.93467, 0.99)")), 'fora do esperado · secagem 93,47 % · esperado 99,00 %');
    /* fi: [produto, etapa, status, data, base, saldo, origens, famílias, n, consumido, vendido, quebra da operação, rendimento] */
    const bal = P.run("balancoDoLoteHtml(['Fruto Seco', 'SEC', 'Disponível', '2026-12-01', 100, 49.6, [], [], 1, 50, 0, 7, 0.93467], 'SEC-20261201-001', false, 49.6, 49.6, 0)");
    eq('12 · balanço: o «Ajuste de estoque» de 0,4 kg aparece (antes, só acima de 0,5 kg)', um(bal, /<div class="bm-li" data-leg="ajuste">[\s\S]*?<span class="k">([^<]*)<\/span>/), '0,4 kg');
    eq('13 · balanço: rendimento com 2 casas', um(bal, /\(rendimento ([^)]*)\)/), '93,47 %');
    /* M2 · entrada gravada 412,37 = base 400,2 + quebra 12,17; o servidor manda o rendimento com 4 casas (400,2 ÷ 412,37 = 0,97049… → 0,9705). A divisão daria 412,36 */
    const ent = P.run("balancoDoLoteHtml(['Fruto Seco', 'SEC', 'Disponível', '2026-12-01', 400.2, 400.2, [], [], 1, 0, 0, 12.17, 0.9705], 'SEC-20261201-002', false, 400.2, 400.2, 0)");
    eq('13 · M2 · «Entrou» é a entrada gravada (400,2 + 12,17 = 412,37), não a divisão pelo rendimento de 4 casas (412,36); a linha fecha a conta', vis((ent.match(/<p class="bm-linha" id="ficha-operacao">([\s\S]*?)<\/p>/) || ['', ''])[1]),
      'Entrou 412,37 kg → saiu 400,2 kg (rendimento 97,05 %) · quebra 12,17 kg');
    const ent2 = P.run("balancoDoLoteHtml(['Fruto Seco', 'SEC', 'Disponível', '2026-12-01', 9123.45, 9123.45, [], [], 1, 0, 0, 876.55, 0.9123], 'SEC-20261201-003', false, 9123.45, 9123.45, 0)");
    eq('13 · M2 · 9.123,45 + 876,55 = 10.000 (a divisão daria 10.000,49)', um(ent2, /Entrou <b>([^<]*)<\/b>/), '10.000 kg');
    /* controle: com subproduto a base + quebra NÃO é a entrada (o rendimento não confirma) e segue a divisão */
    const ent3 = P.run("balancoDoLoteHtml(['Fruto Seco', 'SEC', 'Disponível', '2026-12-01', 50, 50, [], [], 1, 0, 0, 10, 0.5], 'SEC-20261201-004', false, 50, 50, 0)");
    eq('13 · M2 · controle: 50 de 100 com 10 de quebra (o resto foi subproduto) segue a divisão: «Entrou 100 kg»', um(ent3, /Entrou <b>([^<]*)<\/b>/), '100 kg');
  });

  /* crítica B r1 · M3 · 14 (quebra do Fechar), 15 («já usados»), 16 (sobra) e os da lista 2 que viram texto: subprodutos da régua, despacho e a sobra do Abrir.
     Fixture: um 2º lote de 10,05 kg no ponto (mínimo de 20 kg para despachar), dois subprodutos de 1,12 e 1,13 kg e um Abrir guardado com 1,25 kg do 380,64 */
  await secao('M3', async () => {
    const CADM = () => Object.assign(CAD(), { comunidades: [['P1', 'Ponto Rio Azul', 380, 20]],
      lotes: [L('REC-20261201-001', 380.64, 'REC', 'P1'), L('REC-20261202-002', 10.05, 'REC', 'P1'), ['1SUB-20261203-003', 'Casca', 'Cadeia Exemplo', 1.12, 'SEC', true, 1, ''], ['1SUB-20261203-004', 'Casca', 'Cadeia Exemplo', 1.13, 'SEC', true, 1, '']],
      fichas: { 'REC-20261201-001': ['Fruto Exemplo', 'REC', 'Disponível', '2026-12-01', 380.64, 380.64, [], [], 1, 0, 0, null, null] } });
    const P = await abre({ loja: LOJA({ cadastros: { [ORG]: CADM() } }) });
    eq('2 · régua «No galpão»: os subprodutos somam 1,12 + 1,13 = 2,25 kg', um(P.tela('', 'inicio'), /<div class="rl" data-linha="sub"[\s\S]*?<span class="kg">([^<]*)<\/span>/), '2,25 kg');
    /* 14 · quebra do Fechar: a Secagem aberta de 412,37 com saída 400,2 */
    P.run("TELA = { nome:'fechar', form:{ op:'SEC-20261209-001', pesoSaida:'400,2', principal:'', subs:['','',''], obs:'' } }; render(); atualizarFechar();");
    eq('14 · Fechar: «· quebra de 12,17 kg» (412,37 − 400,2)', P.el('quebra').textContent, '· quebra de 12,17 kg');
    /* Abrir de 5 kg do lote de 10,05: nota da linha, balanço, despacho e a pergunta da sobra */
    const notas = {};
    P.ctx.document.querySelector = sel => { const m = /data-nota="([^"]*)"/.exec(String(sel)); return m ? (notas[m[1]] = notas[m[1]] || { className: '', textContent: '' }) : null; };   /* o DOM de mentira não acha o `[data-nota]`; este dublê guarda a nota que a linha escreveria */
    P.run("TELA = { nome:'abrir', form:{ etapa:'SEC', lotes:{ 'REC-20261202-002': { kg:'5', naoAcabou:false } }, obs:'' } }; render(); atualizarAbrir();");
    eq('Abrir · nota da linha: «Sobra de 5,05 kg do lote será registrada como quebra.»', ((notas['REC-20261202-002'] || {}).textContent || '').split('. ')[0], 'Sobra de 5,05 kg do lote será registrada como quebra');
    eq('Abrir · balanço: «sai 5 kg · sobra 5,05 kg vira quebra»', um(P.el('slot-balanco').innerHTML, /<div class="nota-linha">([^<]*)<\/div>/), 'sai 5 kg · sobra 5,05 kg vira quebra');
    eq('k · despacho: «A leva de Ponto Rio Azul tem 5 kg» com 5; com «10,05», «tem 10,05 kg»', [vis(P.el('slot-despacho').innerHTML).split(';')[0],
      (P.run("TELA.form.lotes['REC-20261202-002'].kg = '10,05'; atualizarAbrir();"), vis(P.el('slot-despacho').innerHTML))], ['A leva de Ponto Rio Azul tem 5 kg', 'A leva de Ponto Rio Azul tem 10,05 kg; o mínimo para despachar é 20 kg.']);
    eq('16 · pergunta da sobra, 1 lote: «Sobraram 5,05 kg de 10,05 kg»', (vis(P.run("sobraPerguntaHtml_(sobraGrandeDoAbrir_({ lotes:{ 'REC-20261202-002': { kg:'5' } } }, projecao(ler(), orgAtual())))")).match(/^Sobraram [^ ]+ kg de [^ ]+ kg/) || [''])[0],
      'Sobraram 5,05 kg de 10,05 kg');
    eq('16 · pergunta da sobra, 2 lotes: o total «Sobraram 85,69 kg em 2 lotes» (5,05 + 80,64)', (vis(P.run("sobraPerguntaHtml_(sobraGrandeDoAbrir_({ lotes:{ 'REC-20261202-002': { kg:'5' }, 'REC-20261201-001': { kg:'300' } } }, projecao(ler(), orgAtual())))")).match(/^Sobraram [^ ]+ kg em 2 lotes/) || [''])[0],
      'Sobraram 85,69 kg em 2 lotes');
    /* 15 · «já usados» na ficha: um Abrir guardado com 1,25 kg do lote */
    const U = await abre({ loja: LOJA({ cadastros: { [ORG]: CADM() }, fila: [{ token: 'tk-u', tipo: 'abrir', org: ORG, estado: 'guardado', quando: agora(), payload: { etapa: 'SEC', lotes: [{ codigo: 'REC-20261201-001', kg: 1.25 }] } }] }) });
    U.run("abrirFicha('" + ORG + "', 'REC-20261201-001', 'inicio')"); await U.pronto();
    eq('15 · ficha: «1,25 kg já usados em lançamentos guardados neste aparelho»', (um(U.html(), /<p class="usado" id="ficha-usado">([\s\S]*?)<\/p>/) || '').split(' (')[0], '1,25 kg já usados em lançamentos guardados neste aparelho');
  });
  return { falhas, log };
}

/* devolver um `Math.round` (ou o limiar/as casas de antes) a uma superfície → vermelho */
const MUT = [
  ['Math.round volta à régua «No galpão»', "</i></span><span class=\"kg\">' + kgTxt(r.kg) + ' kg</span></div>';", "</i></span><span class=\"kg\">' + kgTxt(Math.round(r.kg)) + ' kg</span></div>';"],
  ['Math.round volta ao título do grupo do Estoque por etapa', "'</b><span>' + kgTxt(g.kg) + ' kg</span></h3>'", "'</b><span>' + kgTxt(Math.round(g.kg)) + ' kg</span></h3>'"],
  ['Math.round volta ao aviso do Receber', "var fica = arred2(kgNoPonto_(", "var fica = Math.round(kgNoPonto_("],
  ['Math.round volta ao subtítulo da operação no B2', "esc(r.sub) + ' · ' + kgTxt(r.kg) + ' kg</p>'", "esc(r.sub) + ' · ' + kgTxt(Math.round(r.kg)) + ' kg</p>'"],
  ['Math.round volta ao Início («Estoque em <ponto>»)', "var kg = arred2(kgNoPonto_(db, org, cad, p[0]))", "var kg = Math.round(kgNoPonto_(db, org, cad, p[0]))"],
  ['o % volta a 1 casa', "minimumFractionDigits:2, maximumFractionDigits:2 }) + ' %'; }", "minimumFractionDigits:0, maximumFractionDigits:1 }) + ' %'; }"],
  ['o «Ajuste de estoque» volta ao limiar de 0,5 kg', "if (ajuste > 0) segs.push(", "if (ajuste > 0.5) segs.push("],
  ['o kg volta a 1 casa', "maximumFractionDigits:2}); }", "maximumFractionDigits:1}); }"],
  ['o kg do Estoque por ponto volta ao inteiro', "kg = arred2(g.kg), pct = cap", "kg = Math.round(g.kg), pct = cap"],
  /* crítica B r1 · M2 e M3: os mutantes da crítica (`sonda-critB-mutantes-1129.json`, vivos no bc7289e) na régua D14, onde o corte de 2 casas é o certo e o defeito é voltar ao inteiro */
  ['M2 · o «Entrou» volta à divisão pelo rendimento de 4 casas', "var entrou = (qop != null && Math.abs(base / rend - (base + qop)) <= base * 0.00006 / (rend * rend)) ? arred2(base + qop) : arred2(base / rend);", "var entrou = arred2(base / rend);"],
  ['13 · o «Entrou» volta a inteiro', "? arred2(base + qop) : arred2(base / rend);", "? Math.round(base + qop) : Math.round(base / rend);"],
  ['14 · a quebra do Fechar volta a inteiro', "'· quebra de ' + kgTxt(arred2(op.kg - saiu))", "'· quebra de ' + kgTxt(Math.round(op.kg - saiu))"],
  ['15 · «já usados» volta a inteiro', "return arred2(t);   /* H10-1129", "return Math.round(t);   /* H10-1129"],
  ['16 · a sobra (resto) volta a inteiro', "var resto = arred2(s - v);", "var resto = Math.round(s - v);"],
  ['16 · a sobra (total) volta a inteiro', "tot = arred2(tot + x.resto);", "tot = Math.round(tot + x.resto);"],
  ['2 · os subprodutos da régua voltam a inteiro', "n: subs.length, kg: arred2(subs.reduce(", "n: subs.length, kg: Math.round(subs.reduce("],
  ['k · o despacho volta a inteiro', "soma = arred2(soma);   /* D14", "soma = Math.round(soma);   /* D14"],
  ['Abrir · a nota da sobra volta a inteiro', "'Sobra de ' + kgTxt(arred2(l.saldo - v))", "'Sobra de ' + kgTxt(Math.round(l.saldo - v))"],
  ['Abrir · o balanço da sobra volta a inteiro', "sobra: Math.max(0, arred2(l.saldo - v))", "sobra: Math.max(0, Math.round(l.saldo - v))"]
];

(async () => {
  const indexTxt = fs.readFileSync(process.argv[2] || path.join(REPO, 'unica/index.html'), 'utf8');
  const base = await roda(indexTxt);
  console.log(base.log.join('\n'));
  let vivos = 0, naoAplicou = 0;
  console.log('\n── mutantes ──');
  for (const [nome, de, para] of MUT) {
    const n = indexTxt.split(de).length - 1;
    if (n !== 1) { console.log('  🔴 o mutante «' + nome + '» NÃO aplicou (' + n + ' ocorrências; precisa de 1)'); naoAplicou++; continue; }
    const r = await roda(indexTxt.split(de).join(para));
    if (r.falhas > 0) console.log('  ✅ vermelho  · ' + nome + ' (' + r.falhas + ' ❌)'); else { console.log('  🔴 VIVO      · ' + nome); vivos++; }
  }
  const ok = base.falhas === 0 && vivos === 0 && naoAplicou === 0;
  console.log('\n' + (ok ? '🟢 lançadora: número real em toda a tela (kg até 2 casas, % com 2 casas fixas, decisões com o real) verde · ' + MUT.length + ' mutantes vermelhos'
    : '🔴 ' + base.falhas + ' falha(s), ' + vivos + ' mutante(s) vivo(s), ' + naoAplicou + ' não aplicado(s)'));
  process.exit(ok ? 0 : 1);
})();
