/* PORTÃO DA LANÇADORA · QR NA FICHA DO LOTE (H10-1177, 15/12/2026).
 *   node scripts/teste-qr-lote.js [outro-index.html]
 * O texto do QR é o MESMO do app completo (`linkQrLote`: endereço da lançadora + `?org=…&lote=…`) e volta pelo `interpretarQR` da própria lançadora. O desenho lido de verdade por um leitor está em `prova-navegador.py` (h1177). */
const fs = require('fs'), path = require('path'), { pagina, jsDe, REPO } = require('./lib-pagina.js');
const ORG = 'org-teste-a', LOTE = 'REC-20261201-001', hoje = new Date().toISOString();
const CAD = { etapas: [], ord: { REC: 1 }, operadores: [['OP-1', 'Pessoa Teste']], comunidades: [['C1', 'Comunidade Teste']], familias: [], materias: [['Produto Teste', 'Cadeia Teste']], lotes: [[LOTE, 'Produto Teste', 'Cadeia Teste', 100.5, 'REC', 0, 3, '']], abertas: [], geradoEm: hoje,
  fichas: { [LOTE]: ['Produto Teste', 'REC', 'Recebido', '2026-12-01', 120, 100.5, [['Comunidade Teste', 120]], [['Família Um', 120]], 1, 19.5, 0, null, null, 0] } };
async function roda(txt) {
  let falhas = 0; const log = [], eq = (m, a, b) => { const v = JSON.stringify(a) === JSON.stringify(b); if (!v) falhas++; log.push((v ? '  ✅ ' : '  ❌ ') + m + (v ? '' : ' → ' + JSON.stringify(a))); };
  try {
    const P = pagina(jsDe(txt), { semLista: true, onLine: false, search: '?org=' + ORG + '&modo=galpao', loja: { lu_lista_porteiro_v1: JSON.stringify({ orgs: [{ id: ORG, nome: 'Organização Teste A', grupo: 'producao' }], em: hoje, quem: 'org' }), lu_lista_min_v1: JSON.stringify('2026-11-27T18:41:00Z'),
      estoque_offline_v1: JSON.stringify({ fila: [], cadastros: { [ORG]: CAD }, operador: { [ORG]: 'OP-1' }, orgOffline: ORG, recebidas: [ORG] }) } }); await P.pronto();
    const link = P.run("linkQrLote_(achaOrg('" + ORG + "'), '" + LOTE + "')");
    eq('o texto do QR é o do app completo', link, 'https://mandu-apps.lp.agentesamanda.com/gestao-operacional/?org=' + ORG + '&lote=' + LOTE);
    eq('e a própria lançadora entende o que leu', P.run('interpretarQR(' + JSON.stringify(link) + ')'), { org: ORG, lote: LOTE });
    const f = c => { P.run("TELA = { nome:'ficha', org:'" + ORG + "', lote:'" + c + "', via:'' }"); return P.run('telaFicha(ler())'); };
    const h = f(LOTE); eq('a ficha tem o QR, entre o número grande e as origens', [h.indexOf('id="ficha-saldo"') < h.indexOf('id="btn-qr-lote"'), h.indexOf('id="btn-qr-lote"') < h.indexOf('id="ficha-sub-com"')], [true, true]);
    eq('lote que o aparelho não conhece: nenhum QR que pareça conferido', /btn-qr-lote/.test(f('REC-20200101-999')), false);
  } catch (e) { falhas++; log.push('  ❌ estourou: ' + e.message); }
  return { falhas, log };
}
(async () => {
  const txt = fs.readFileSync(process.argv[2] || path.join(REPO, 'unica/index.html'), 'utf8'), base = await roda(txt); console.log(base.log.join('\n')); if (process.argv[2]) process.exit(base.falhas ? 1 : 0);
  const M = [['o QR leva só a organização', " + '&lote=' + encodeURIComponent(String(cod || ''));", ';'], ['o QR leva só o código', "return linkDe({ id: o.orgApp && achaOrg(o.orgApp) === o ? o.orgApp : o.id }) + '&lote=' + encodeURIComponent(String(cod || ''));", 'return cod;'], ['a ficha sem o bloco', '  h += blocoQrLote_(cod, proc); ', '  ']];
  let vivos = 0; console.log('\n── mutantes ──');
  for (const [n, a, b] of M) { const q = txt.split(a).length - 1; if (q !== 1) { vivos++; console.log('  🔴 não aplicou (' + q + ') · ' + n); continue; } const r = await roda(txt.replace(a, () => b)); if (!r.falhas) vivos++; console.log('  ' + (r.falhas ? '✅ vermelho ' : '❌ SOBREVIVEU') + ' · ' + n); }
  console.log('\n' + (base.falhas || vivos ? '🔴 ' + base.falhas + ' falha(s), ' + vivos + ' mutante(s) vivo(s)' : '🟢 lançadora: QR na ficha verde')); process.exit(base.falhas || vivos ? 1 : 0);
})();
