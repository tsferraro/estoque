/* PORTÃO DA LANÇADORA · NÚMERO REAL EM TODA A TELA (H10-1129, 11/12/2026 — regra do Tobia: «sem arredondamento em nenhum número, considere sempre os números reais»).
 *
 *   node scripts/teste-numero-real.js                       (de dentro do repositório da lançadora; sai 0 se verde)
 *   node scripts/teste-numero-real.js <outro-index.html>    roda sobre outro arquivo (o «antes», para ver vermelho)
 *
 * A régua (briefing do construtor B + ajuste da orquestradora, alinhada com o app da consertos 4):
 *   kg · até 3 casas (D12 = S, Tobia 11/12: 12,345 kg sai «12,345 kg»), nunca `Math.round` antes do `kgTxt`; a 4ª casa em diante é ruído de ponto flutuante.
 *   %  · 2 casas FIXAS, como o `pct2_` do app («16,67 %», «100,00 %», «0,00 %»).
 *   decisões (capacidade, «passou em») · com o kg real (até 3 casas): 380,645 com capacidade 380 avisa e diz «passou em 0,645 kg».
 *   «Ajuste de estoque» do balanço · aparece sempre que for ≠ 0 em 3 casas (antes, só acima de 0,5 kg).
 * Um assert por superfície da LISTA 1 do inventário (`working/2026-12-11_entrada-4/INVENTARIO-arredondamento-lancadora.md`), sobre o texto que o operador vê.
 * Item 1 (o `kgTxt`) tem assert próprio; 13 («Entrou»), 14 (quebra), 15 (já usados) e 16 (sobra) passam a 3 casas pelo `arred3` (o mesmo corte do `kgTxt`): cobertos pelo assert do `kgTxt` e o do «Entrou».
 * Executa o JavaScript REAL de `unica/index.html` (vm + DOM de mentira, `lib-pagina.js`), com fixture SINTÉTICA. Os mutantes no fim provam o vermelho. */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const agora = () => new Date().toISOString();
const ORG = 'org-teste-a', UMA = [{ id: ORG, nome: 'Organização A', grupo: 'producao' }];
const L = (cod, kg, et, ponto) => [cod, 'Fruto Exemplo', 'Cadeia Exemplo', kg, et, 0, 3, ponto || ''];
/* um ponto com capacidade 380 e UM lote de 380,645 kg nele (o REC inteiro); uma Secagem aberta de 412,375 kg */
const CAD = () => ({ etapas: [{ id: 'SEC', nome: 'Secagem', tipo: 'Beneficiamento', cad: [] }], ord: { REC: 1, SEC: 2 }, operadores: [['OP-1', 'Pessoa Exemplo']], geradoEm: agora(),
  comunidades: [['P1', 'Ponto Rio Azul', 380, null]], familias: [['F1', 'Ana Exemplo', 'P1', '']], materias: [['Fruto Exemplo', 'Cadeia Exemplo']], fichas: {},
  lotes: [L('REC-20261201-001', 380.645, 'REC', 'P1')], abertas: [['SEC-20261209-001', 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 412.375]] });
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

  /* item 1 · o formatador: até 3 casas, sem o ruído de ponto flutuante */
  await secao('1', async () => {
    const P = await abre();
    eq('1 · kgTxt: 12,345 sai «12,345»; 380,6 sai «380,6»; 1000 sai «1.000»; 0,1 + 0,2 sai «0,3» (sem ruído)', P.run("[kgTxt(12.345), kgTxt(380.6), kgTxt(1000), kgTxt(0.1 + 0.2)]"), ['12,345', '380,6', '1.000', '0,3']);
  });

  /* item 2 · régua «No galpão» do Início no celular */
  await secao('2', async () => {
    const P = await abre();
    eq('2 · régua «No galpão» (celular): o rótulo do Recebido mostra o kg real', um(P.tela('', 'inicio'), /<div class="rl" data-linha="lote:REC"[\s\S]*?<span class="kg">([^<]*)<\/span>/), '380,645 kg');
  });

  /* itens 3, 4, 5 · B2 do tablet deitado */
  await secao('3-5', async () => {
    const P = await abre({ largura: 1280, altura: 800 });
    const h = P.tela("B2.sel = 'lote:REC'; B2.lote = '';", 'inicio');
    eq('3 · B2: o botão da etapa Recebido mostra o kg real', um(h, /<button class="b2-et[^"]*" data-b2="lote:REC"[\s\S]*?<span class="kg">([^<]*)<\/span>/), '380,645 kg');
    eq('5 · B2: o subtítulo do detalhe da etapa mostra o kg real', um(h, /<div class="sec b2-detalhe" id="b2-detalhe"><h3>[^<]*<\/h3><p class="b2-sub">([^<]*)<\/p>/), '380,645 kg · esperando secagem · 1');
    const ho = P.tela("B2.sel = 'op:SEC'; B2.lote = '';", 'inicio');
    ok(/<p class="b2-sub">[^<]*· 412,375 kg<\/p>/.test(ho), '4 · B2: o subtítulo da operação aberta mostra o kg real («… · 412,375 kg») · ' + um(ho, /<p class="b2-sub">([^<]*)<\/p>/));
  });

  /* itens 6, 7, 8 · Estoque por etapa e por ponto */
  await secao('6-8', async () => {
    const P = await abre();
    eq('6 · Estoque por etapa: o título do grupo mostra o kg real', um(P.tela("sess('lu_estoque_aba', 'etapa');", 'estoque'), /<div class="grupo" data-grupo="[^"]*"[^>]*><h3><b>[^<]*<\/b><span>([^<]*)<\/span>/), '380,645 kg');
    const h = P.tela("sess('lu_estoque_aba', 'ponto');", 'estoque');
    eq('7 · Estoque por ponto: «X de C kg» e o % com o kg real (2 casas fixas no %)',
      [um(h, /<div class="grupo" data-ponto="P1"[^>]*><h3><b>[^<]*<\/b><span>([^<]*)<\/span>/), um(h, /<div class="rl" data-barra="1">[\s\S]*?<span class="kg">([^<]*)<\/span>/)], ['380,645 de 380 kg', '100,17 %']);
    eq('8 · Estoque por ponto: «passou em» com o kg real', um(h, /<p class="aviso-saida" data-passou="1"[^>]*>([^<]*)<\/p>/), 'Passou da capacidade em 0,645 kg. Combine a retirada.');
  });

  /* itens 9 e 10 · aviso do Receber e botão do Início */
  await secao('9-10', async () => {
    const P = await abre({ loja: LOJA({ cadastros: { [ORG]: Object.assign(CAD(), { lotes: [L('REC-20261201-001', 379.605, 'REC', 'P1')] }) } }) });
    P.ctx.__f = { comunidade: 'P1', produto: 'Fruto Exemplo', itens: [{ familia: 'F1', nome: 'Ana Exemplo', kg: '0,8' }], busca: '', obs: '' };
    P.run("TELA = { nome:'receber', form: __f }; render();"); P.el('sel-op').value = 'OP-1'; P.run('atualizarGuardar()');
    eq('9 · Receber: 379,605 + 0,8 = 380,405 com capacidade 380 AVISA, com o kg real', vis(P.el('slot-capacidade').innerHTML), 'Ponto Rio Azul passa da capacidade: ficará com 380,405 kg de 380 kg. Combine a retirada.');
    const I = await abre({ loja: LOJA({ pontoDoAparelho: { [ORG]: 'P1' } }) });
    eq('10 · Início: «Estoque em <ponto>» com o kg real e o «passou» do mesmo número', um(I.tela('', 'inicio'), /<button class="lu-linkpeq" id="link-estoque-ponto">([^<]*)<\/button>/),
      'Estoque em Ponto Rio Azul: 380,645 kg de 380 kg · passou da capacidade ›');
  });

  /* itens 11, 12 (e o % do 13) · balanço de massa: legenda, selo, rendimento e «Ajuste de estoque» */
  await secao('11-13', async () => {
    const P = await abre();
    eq('11 · pctTxt: 2 casas FIXAS («16,67 %», «100,00 %», «0,00 %», «46,71 %»)', P.run("[pctTxt(1/6), pctTxt(1), pctTxt(0), pctTxt(0.46712)]"), ['16,67 %', '100,00 %', '0,00 %', '46,71 %']);
    eq('11 · legenda do balanço: o % de cada segmento com 2 casas', um(P.run("legendaBM([{ id:'x', nome:'X', kg:1, cor:'#000' }], 6)"), /<span class="p">([^<]*)<\/span>/), '16,67 %');
    eq('11 · selo do rendimento: real e esperado com 2 casas', vis(P.run("seloRendimento('Secagem', 0.93467, 0.99)")), 'fora do esperado · secagem 93,47 % · esperado 99,00 %');
    /* fi: [produto, etapa, status, data, base, saldo, origens, famílias, n, consumido, vendido, quebra da operação, rendimento] */
    const bal = P.run("balancoDoLoteHtml(['Fruto Seco', 'SEC', 'Disponível', '2026-12-01', 100, 49.596, [], [], 1, 50, 0, 7, 0.93467], 'SEC-20261201-001', false, 49.596, 49.596, 0)");
    eq('12 · balanço: o «Ajuste de estoque» de 0,404 kg aparece com as 3 casas (antes, só acima de 0,5 kg)', um(bal, /<div class="bm-li" data-leg="ajuste">[\s\S]*?<span class="k">([^<]*)<\/span>/), '0,404 kg');
    eq('13 · balanço: rendimento com 2 casas e «Entrou» com até 3 (100 ÷ 0,93467 = 106,9896…, que em 3 casas é 106,990)', [um(bal, /\(rendimento ([^)]*)\)/), um(bal, /Entrou <b>([^<]*)<\/b>/)], ['93,47 %', '106,99 kg']);
  });
  return { falhas, log };
}

/* devolver um `Math.round` (ou o limiar/as casas de antes) a uma superfície → vermelho */
const MUT = [
  ['Math.round volta à régua «No galpão»', "</i></span><span class=\"kg\">' + kgTxt(r.kg) + ' kg</span></div>';", "</i></span><span class=\"kg\">' + kgTxt(Math.round(r.kg)) + ' kg</span></div>';"],
  ['Math.round volta ao título do grupo do Estoque por etapa', "'</b><span>' + kgTxt(g.kg) + ' kg</span></h3>'", "'</b><span>' + kgTxt(Math.round(g.kg)) + ' kg</span></h3>'"],
  ['Math.round volta ao aviso do Receber', "var fica = arred3(kgNoPonto_(", "var fica = Math.round(kgNoPonto_("],
  ['Math.round volta ao subtítulo da operação no B2', "esc(r.sub) + ' · ' + kgTxt(r.kg) + ' kg</p>'", "esc(r.sub) + ' · ' + kgTxt(Math.round(r.kg)) + ' kg</p>'"],
  ['Math.round volta ao Início («Estoque em <ponto>»)', "var kg = arred3(kgNoPonto_(db, org, cad, p[0]))", "var kg = Math.round(kgNoPonto_(db, org, cad, p[0]))"],
  ['o % volta a 1 casa', "minimumFractionDigits:2, maximumFractionDigits:2 }) + ' %'; }", "minimumFractionDigits:0, maximumFractionDigits:1 }) + ' %'; }"],
  ['o «Ajuste de estoque» volta ao limiar de 0,5 kg', "if (ajuste > 0) segs.push(", "if (ajuste > 0.5) segs.push("],
  ['o kg volta a 2 casas', "maximumFractionDigits:3}); }", "maximumFractionDigits:2}); }"],
  ['o kg do Estoque por ponto volta ao corte de 2 casas', "kg = arred3(g.kg), pct = cap", "kg = arred2(g.kg), pct = cap"]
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
  console.log('\n' + (ok ? '🟢 lançadora: número real em toda a tela (kg até 3 casas, % com 2 casas fixas, decisões com o real) verde · ' + MUT.length + ' mutantes vermelhos'
    : '🔴 ' + base.falhas + ' falha(s), ' + vivos + ' mutante(s) vivo(s), ' + naoAplicou + ' não aplicado(s)'));
  process.exit(ok ? 0 : 1);
})();
