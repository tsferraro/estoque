/* PORTÃO DA LANÇADORA · ETIQUETAS PARA IMPRESSÃO (H10-1178, 15/12/2026).
 *   node scripts/teste-etiquetas.js [outro-index.html]
 * O que a etiqueta DIZ, quantas folhas e quais lotes, com o JavaScript real da página. O papel (PDF A4 com 1, 8 e 11 etiquetas, nada cortado) está em `prova-navegador.py` (h1178). */
const fs = require('fs'), path = require('path'), { pagina, jsDe, REPO } = require('./lib-pagina.js');
const ORG = 'org-teste-a', hoje = new Date().toISOString(), A = 'REC-20261201-001', B = 'SEC-20261203-006', S = 'QUE-20261204-002', V = '1SUB-20261204-003';
const fi = (p, et, st, base, saldo, coms, n, sub) => [p, et, st, '2026-12-01', base, saldo, coms, [['Família Secreta', base]], n, 0, 0, null, null, sub || 0];
const CAD = { org: { nome: 'Cooperativa Teste' }, etapas: [{ id: 'SEC', nome: 'Secagem', tipo: 'Beneficiamento', cad: [['Cadeia Teste', 'Fruto Teste', 'Fruto Seco', '', '', '', null]] }, { id: 'QUE', nome: 'Quebra', tipo: 'Beneficiamento', cad: [['Cadeia Teste', 'Fruto Seco', 'Amêndoa', 'Casca', '', '', null]] }],
  etapaNomes: { SEC: 'Secagem', QUE: 'Quebra', ARM: 'Armazenagem' }, etapasDaCadeia: { 'Cadeia Teste': ['ARM', 'QUE', 'SEC'], 'Outra Cadeia': [] }, ord: { REC: 1, SEC: 2, QUE: 3, ARM: 4 }, operadores: [['OP-1', 'Pessoa Teste']], comunidades: [['C1', 'Vila Um'], ['C2', 'Vila Dois'], ['C3', 'Vila Três']], familias: [], materias: [['Fruto Teste', 'Cadeia Teste'], ['Raiz', 'Outra Cadeia']],
  lotes: [[A, 'Fruto Teste', 'Cadeia Teste', 100.5, 'REC', 0, 3, ''], [B, 'Fruto Seco', 'Cadeia Teste', 80, 'SEC', 0, 2, ''], [S, 'Casca', 'Cadeia Teste', 10, 'QUE', 1, 2, ''], ['REC-20261202-009', 'Raiz', 'Outra Cadeia', 7, 'REC', 0, 1, ''], ['REC-20261202-010', 'Raiz', 'Outra Cadeia', 7, 'REC', 0, 1, '']], acabaVenda: { 'REC-20261202-010': 'COM-1' }, abertas: [], geradoEm: hoje,
  fichas: { [A]: fi('Fruto Teste', 'REC', 'Recebido', 120.25, 100.5, [['C1', 60], ['C2', 40], ['Vila Três', 20.25]], 5), [B]: fi('Fruto Seco', 'SEC', 'Em estoque', 80, 80, [['Vila Um', 80]], 1), [S]: fi('Casca', 'QUE', 'Subproduto em estoque', 10, 10, [], 0, 1), [V]: fi('Casca', 'QUE', 'Subproduto em estoque', 3, 0, [], 0, 1),
    'SEC-20261209-009': fi('Fruto Teste', 'SEC', 'Em processamento', 50, 50, [['C1', 50]], 1) } };
const vis = h => String(h).replace(/<svg.*?<\/svg>/g, '').replace(/<\/(div|span|b)>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
async function roda(txt) {
  let falhas = 0; const log = [], eq = (m, a, b) => { const v = JSON.stringify(a) === JSON.stringify(b); if (!v) falhas++; log.push((v ? '  ✅ ' : '  ❌ ') + m + (v ? '' : ' → ' + JSON.stringify(a))); };
  try {
    const fila = [{ token: 'tk-local-000000001', tipo: 'receber', org: ORG, estado: 'guardado', quando: hoje, payload: { operador: 'OP-1', comunidade: 'C1', produto: 'Fruto Teste', itens: [{ familia: 'F', nome: 'X', kg: 30 }] } }];
    const P = pagina(jsDe(txt), { semLista: true, onLine: false, search: '?org=' + ORG + '&modo=galpao', loja: { lu_lista_porteiro_v1: JSON.stringify({ orgs: [{ id: ORG, nome: 'Organização Teste A', grupo: 'producao' }], em: hoje, quem: 'org' }), lu_lista_min_v1: JSON.stringify('2026-11-27T18:41:00Z'),
      estoque_offline_v1: JSON.stringify({ fila, cadastros: { [ORG]: CAD }, operador: { [ORG]: 'OP-1' }, orgOffline: ORG, recebidas: [ORG] }) } }); await P.pronto();
    P.run("window.qrcode = function(){ var t = ''; return { addData:function(x){ t = x; }, make:function(){}, getModuleCount:function(){ return 1; }, isDark:function(){ return true; } }; };");
    const d = c => P.run("vis_ = etqHtml_(etqDados_(ler(), achaOrg('" + ORG + "'), '" + c + "'), 'simples')");
    eq('a etiqueta diz o que o app diz: organização, produto, código, onde nasceu, origem sem família e peso de nascimento', vis(d(A)), 'Cooperativa Teste Lote Fruto Teste REC-20261201-001 Nasceu: Recebimento · 01/12/2026 Origem: Vila Um, Vila Dois e mais 1 · 5 famílias Lote nasceu com: 120,25 kg Saldo e etapa de hoje: «Ler QR» no app Saco nº de kg');
    eq('nem saldo nem nome de família no papel', [/100,5/.test(d(A)), /Secreta/.test(d(A))], [false, false]);
    eq('o QR é o da ficha', d(A).includes('lote=' + A), true);
    eq('subproduto: a etapa do código; o código antigo não diz a etapa e a etiqueta não inventa', [vis(d(S)).match(/Nasceu: [^·]+/)[0].trim(), vis(d(V)).match(/Nasceu: [^·]+/)[0].trim()], ['Nasceu: Quebra (subproduto)', 'Nasceu: Subproduto']);
    eq('lote sem ficha no aparelho: diz o que falta', /Lote nasceu com: peso não registrado/.test(vis(d('REC-20261202-009'))) && !/Origem/.test(d('REC-20261202-009')), true);
    eq('«Com etapas»: as da cadeia, na ordem do cadastro, ☒ só onde nasceu', P.run("etqDados_(ler(), achaOrg('" + ORG + "'), '" + B + "').etapas").map(e => (e.nasceu ? '☒' : '☐') + e.nome), ['☐Recebimento', '☒Secagem', '☐Quebra', '☐Armazenagem']);
    const t = (sel, mod, so) => P.run("TELA = { nome:'etiquetas', org:'" + ORG + "', so:'" + (so || '') + "', sel:" + JSON.stringify(sel) + ", modelo:'" + (mod || 'simples') + "', de:{ nome:'estoque' } }; telaEtiquetas(ler())");
    const res = h => [h.match(/id="etq-resumo">([^<]*)/)[1], (h.match(/class="etq-folha/g) || []).length, (h.match(/class="etq-et"/g) || []).length];
    eq('1, 8, 9, 11: folhas A4', [1, 8, 9, 11].map(n => res(t({ [A]: n }))), [['1 etiqueta · 1 folha A4', 1, 1], ['8 etiquetas · 1 folha A4', 1, 8], ['9 etiquetas · 2 folhas A4', 2, 9], ['11 etiquetas · 2 folhas A4', 2, 11]]);
    eq('cada lote em folha nova; «Com etapas» cabe 4', [res(t({ [A]: 3, [B]: 2 })), res(t({ [A]: 5 }, 'etapas'))], [['5 etiquetas · 2 folhas A4', 2, 5], ['5 etiquetas · 2 folhas A4', 2, 5]]);
    const h0 = t({}); eq('a lista: com código e saldo, fora de venda; o guardado sem código é dito', [(h0.match(/data-etqmarca="[^"]*"/g) || []).map(x => x.slice(15, -1)), /1 lote guardado neste aparelho ainda não tem código/.test(h0), /btn-imprimir" disabled/.test(h0)], [[A, B, S, 'REC-20261202-009'], true, true]);
    eq('marcado: liga o botão', /id="btn-imprimir">Imprimir etiquetas/.test(t({ [A]: 1 })), true);
    P.run('window.qrcode = null; ETQ_QR = {};'); eq('sem o desenho do QR pronto, não imprime etiqueta sem código', /btn-imprimir" disabled/.test(t({ [A]: 1 })), true);
    eq('operação aberta: a ficha diz quando a etiqueta sai, sem botão', [P.run("blocoQrLote_('X', true)").includes('btn-etiqueta'), P.run("blocoQrLote_('X', false)").includes('btn-etiqueta')], [false, true]);
  } catch (e) { falhas++; log.push('  ❌ estourou: ' + e.message); }
  return { falhas, log };
}
(async () => {
  const txt = fs.readFileSync(process.argv[2] || path.join(REPO, 'unica/index.html'), 'utf8'), base = await roda(txt); console.log(base.log.join('\n')); if (process.argv[2]) process.exit(base.falhas ? 1 : 0);
  const M = [['o saldo no lugar do peso de nascimento', "fi && fi[4] > 0 ? kgTxt(fi[4])", "fi && fi[4] > 0 ? kgTxt(fi[5])"], ['lotes diferentes na mesma folha', "for (var k = 0; k < g.n; k += por) {", "for (var k = 0; k < (folhas ? 0 : g.n); k += por) {"], ['9 por folha', 'ETQ_POR_FOLHA = { simples:8,', 'ETQ_POR_FOLHA = { simples:9,'], ['o lote guardado entra na lista', 'return l.codigo && !l.local &&', 'return '], ['o da venda entra na lista', " && !acabaVendaDe(cad, l) && (!FILTRO || l.cadeia === FILTRO); }); }\nfunction etqQtdHtml_", " && (!FILTRO || l.cadeia === FILTRO); }); }\nfunction etqQtdHtml_"],
    ['imprime sem QR', "(p.total && pronto ? '' : ' disabled')", "(p.total ? '' : ' disabled')"], ['todas as etapas como nascidas', 'nasceu:id === nasc }; });', 'nasceu:true }; });'], ['nome de família no papel', "var ns = (fi[6] || [])", "var ns = (fi[7] || [])"], ['operação aberta ganha etiqueta', "(aberto ? '<span id=\"qr-lote-aberto\">", "(false ? '<span id=\"qr-lote-aberto\">"]];
  let vivos = 0; console.log('\n── mutantes ──');
  for (const [n, a, b] of M) { const q = txt.split(a).length - 1; if (q !== 1) { vivos++; console.log('  🔴 não aplicou (' + q + ') · ' + n); continue; } const r = await roda(txt.replace(a, () => b)); if (!r.falhas) vivos++; console.log('  ' + (r.falhas ? '✅ vermelho ' : '❌ SOBREVIVEU') + ' · ' + n); }
  console.log('\n' + (base.falhas || vivos ? '🔴 ' + base.falhas + ' falha(s), ' + vivos + ' mutante(s) vivo(s)' : '🟢 lançadora: etiquetas verde')); process.exit(base.falhas || vivos ? 1 : 0);
})();
