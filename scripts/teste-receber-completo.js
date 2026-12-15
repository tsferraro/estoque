/* PORTÃO DA LANÇADORA · RECEBER COMPLETO (H10-1175, 15/12/2026) · teclado do app, preço de compra, pago/a pagar e balanço de massa no Receber (o teclado, também no Abrir e no Fechar).
 *   node scripts/teste-receber-completo.js [outro-index.html]
 * Confere as CONTAS e o que vai à fila com o JavaScript real da página; o toque nas teclas, o foco e o teclado físico estão em `prova-navegador.py` (h1175). */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const ORG = 'org-teste-a', hoje = new Date().toISOString();
const CAD = eu => ({ eu, etapas: [{ id: 'SEC', nome: 'Secagem', tipo: 'Beneficiamento', cad: [['Cadeia Teste', 'Produto Teste', 'Produto Seco', 'Casca', '', '', 0.385]] }], ord: { REC: 1, SEC: 2 }, operadores: [['OP-1', 'Pessoa Teste']], comunidades: [['C1', 'Comunidade Teste']],
  familias: [['F1', 'Família Um', 'C1'], ['F2', 'Família Dois', 'C1']], materias: [['Produto Teste', 'Cadeia Teste']], lotes: [['REC-20261201-001', 'Produto Teste', 'Cadeia Teste', 100.5, 'REC', 0, 3, '']], abertas: [['SEC-20261209-009', 'SEC', 'Produto Teste', 'Cadeia Teste', 412]], geradoEm: hoje, fichas: {} });
const DOIS = "[{ familia:'F1', nome:'Família Um', kg:'10' }, { familia:'F2', nome:'Família Dois', kg:'32,5' }]";
async function roda(txt) {
  let falhas = 0; const log = [], js = jsDe(txt);
  const eq = (m, a, b) => { const v = JSON.stringify(a) === JSON.stringify(b); if (!v) falhas++; log.push((v ? '  ✅ ' : '  ❌ ') + m + (v ? '' : ' → ' + JSON.stringify(a))); };
  const abre = async eu => { const P = pagina(js, { semLista: true, onLine: false, search: '?org=' + ORG + '&modo=galpao', loja: { lu_lista_porteiro_v1: JSON.stringify({ orgs: [{ id: ORG, nome: 'Organização Teste A', grupo: 'producao' }], em: hoje, quem: 'org' }), lu_lista_min_v1: JSON.stringify('2026-11-27T18:41:00Z'),
    estoque_offline_v1: JSON.stringify({ fila: [], cadastros: { [ORG]: CAD(eu) }, operador: { [ORG]: 'OP-1' }, orgOffline: ORG, recebidas: [ORG] }) } }); await P.pronto(); P.el('sel-op').value = 'OP-1'; P.h = () => String(P.el('app').innerHTML); P.fila = () => JSON.parse(P.loja.estoque_offline_v1).fila;
    P.receber = x => { P.run("TELA = { nome:'receber', form:Object.assign({ itens:" + DOIS + ", busca:'', comunidade:'C1', produto:'Produto Teste' }, " + JSON.stringify(x || {}) + ") }; render();"); return P.h(); }; return P; };
  const vis = h => String(h).replace(/<[^>]+>/g, ' ').replace(/[\s ]+/g, ' ').trim();
  try {
    const P = await abre({ operador: 'OP-1', veReais: true });
    const h = P.receber({ unit: '4,50', pagto: 'A pagar' });
    eq('quem vê preço: o bloco nasce aberto, com os nomes do app', [/Valor unitário \(R\$\/kg\) · opcional/.test(h), /Pagamento · opcional/.test(h), (h.match(/data-pagto="[^"]+"/g) || [])], [true, true, ['data-pagto="Pago"', 'data-pagto="A pagar"']]);
    eq('nenhum dos dois nasce aceso; só o escolhido acende, e com «✓»', [/class="chip on"/.test(P.receber({})), vis(P.receber({ pagto: 'Pago' })).includes('✓ Pago A pagar')], [false, true]);
    P.receber({ unit: '4,50', pagto: 'A pagar' });
    eq('as contas: total da compra e o total ao lado do peso', [vis(P.el('rc-total').innerHTML), P.el('total').textContent.replace(/ /g, ' ')], ['Total da compra: R$ 191,25 (42,5 kg × R$ 4,50)', '42,5 kg · R$ 191,25']);
    eq('por família: peso × valor, com a palavra do pagamento', P.run("totalDaFamiliaTxt_({ kg:'32,5' }, { unit:'4,50', pagto:'A pagar' })"), 'R$ 146,25 · a pagar');
    const b = P.el('slot-balanco').innerHTML; eq('balanço: as famílias do maior ao menor, com kg e %, e tudo entra em Recebimento; nunca «Perda»', [vis(b), /perda/i.test(b)], ['Balanço de Massa Famílias 42,5 kg 2 famílias 32,5 10 Família Dois 32,5 kg 76,47 % Família Um 10 kg 23,53 % Entra em Recebimento 42,5', false]);
    P.run('guardar();'); let p = P.fila()[0].payload; eq('vão na fila com os nomes que o servidor lê', [p.valorUnitario, p.statusPagamento, p.itens.map(i => i.kg)], [4.5, 'A pagar', [10, 32.5]]);
    P.receber({}); P.run('guardar();'); p = P.fila()[1].payload; eq('sem preço: o lançamento sai igual ao de sempre (nem a chave vai)', ['valorUnitario' in p, 'statusPagamento' in p], [false, false]);
    P.receber({ unit: 'abc' }); eq('o que não é preço é dito na linha e não é guardado', [/não é um valor por quilo/.test(P.el('rc-total').innerHTML), P.el('btn-guardar').disabled], [true, true]); P.run('guardar();'); eq('nem forçando', P.fila().length, 2);
    const N = await abre({ operador: 'OP-1', veReais: false }); const hn = N.receber({ unit: '4,50', pagto: 'Pago' }); N.run('guardar();'); eq('quem não vê preço: sem bloco e nada de preço na fila', [/valor e pagamento/.test(hn), 'valorUnitario' in N.fila()[0].payload], [false, false]);
    const V = await abre({ operador: 'OP-1' }); eq('servidor de antes (o cadastro não diz `veReais`): sem preço na tela, para ele não se perder calado', [/valor e pagamento/.test(V.receber({})), /rc-unit/.test(V.h())], [false, false]);
    const T = (a, v, d) => P.run('teclaNoValor_(' + [a, v, d || { tudo: null, esperado: null }].map(x => JSON.stringify(x)).join(',') + ')');
    eq('as teclas', [T('', '4'), T('4', '00'), T('40', ','), T('40,', '5'), T('40,5', ','), T('40,5', 'del'), T('40', 'limpar'), T('4', 'tudo'), T('4', 'tudo', { tudo: 100.5 }), T('4', 'esperado', { esperado: 159 })], ['4', '400', '40,', '40,5', '40,5', '40,', '', '4', '100,5', '159']);
    eq('«tudo» no Receber não existe; no Abrir é o saldo', [P.run("dadosDoAlvo_('kg:1')"), P.run("(function(){ TELA = { nome:'abrir', form:{ etapa:'SEC', lotes:{} } }; return dadosDoAlvo_('kgde:REC-20261201-001'); })()")], [{ rotulo: 'Família Dois', tudo: null, esperado: null }, { rotulo: 'Produto Teste · 1/dez', tudo: 100.5, esperado: null }]);
    P.run("TELA = { nome:'fechar', form:{ op:'SEC-20261209-009', subs:['','',''] } }"); eq('no Fechar, «esperado» do cadastro no principal (412 × 38,5 %); no subproduto, nada', [P.run("dadosDoAlvo_('pprinc')"), P.run("dadosDoAlvo_('psub:0')")], [{ rotulo: 'Produto Seco', tudo: 412, esperado: 159 }, { rotulo: 'Casca', tudo: null, esperado: null }]);
    const K = () => P.run("tecladoHtml_('40', { rotulo:'x', tudo:null, esperado:null }, false)"); P.loja.lu_teclado = 'app'; const k = K(), ord = (k.match(/data-teck="([^"]+)"/g) || []).map(x => x.slice(11, -1)).join(' ');
    eq('as 17 teclas na ordem do app, «tudo» desligada sem total', [ord, /data-teck="tudo" disabled/.test(k)], ['1 2 3 del 4 5 6 limpar 7 8 9 tudo , 0 00 000 ok', true]); P.loja.lu_teclado = 'sistema'; eq('no do sistema só a escolha fica à vista', [/data-teck/.test(K()), /data-teclado="app"/.test(K())], [false, true]);
  } catch (e) { falhas++; log.push('  ❌ estourou: ' + e.message); }
  return { falhas, log };
}
(async () => {
  const txt = fs.readFileSync(process.argv[2] || path.join(REPO, 'unica/index.html'), 'utf8'), base = await roda(txt); console.log(base.log.join('\n')); if (process.argv[2]) process.exit(base.falhas ? 1 : 0);
  const M = [['servidor antigo mostra o preço (e o perde)', 'cad.eu.veReais === true', 'cad.eu.veReais !== false'], ['o preço não vai à fila', "if (un !== '') item.payload.valorUnitario = un;", ''], ['o pagamento nasce «Pago»', 'f.pagto === s ? \' on\'', "(f.pagto || 'Pago') === s ? ' on'"], ['quem não vê preço manda preço', "var ve = vePreco_(cad, op),", "var ve = true,"], ['texto vira preço zero', "if (!/^[\\d.,]+$/.test(s)) return null;", "if (!/^[\\d.,]+$/.test(s)) return '';"],
    ['o total soma a 1ª família só', 'function totalDoReceber_(f){ return f.itens.reduce(', 'function totalDoReceber_(f){ return f.itens.slice(0, 1).reduce('], ['o balanço sai sem ordem', '.sort(function(a, b){ return b.kg - a.kg; }), n = com.length, t = arred2', ', n = com.length, t = arred2'], ['a 2ª vírgula entra', "if (v === ',' && atual.indexOf(',') >= 0) return atual;", ''],
    ['«tudo» no Receber', "|| {}).nome || '', tudo:null, esperado:null };", "|| {}).nome || '', tudo:100, esperado:null };"], ['o esperado vira a entrada inteira', 'Math.round(op.kg * r)', 'Math.round(op.kg)']];
  let vivos = 0; console.log('\n── mutantes ──');
  for (const [n, a, b] of M) { const q = txt.split(a).length - 1; if (q !== 1) { vivos++; console.log('  🔴 não aplicou (' + q + ') · ' + n); continue; } const r = await roda(txt.replace(a, () => b)); if (!r.falhas) vivos++; console.log('  ' + (r.falhas ? '✅ vermelho ' : '❌ SOBREVIVEU') + ' · ' + n); }
  console.log('\n' + (base.falhas || vivos ? '🔴 ' + base.falhas + ' falha(s), ' + vivos + ' mutante(s) vivo(s)' : '🟢 lançadora: Receber completo verde')); process.exit(base.falhas || vivos ? 1 : 0);
})();
