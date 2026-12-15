/* PORTÃO DA LANÇADORA · H10-1190 (15/12/2026) · NENHUM NOME DE ORGANIZAÇÃO REAL NO REPOSITÓRIO PÚBLICO, e o QR do saco antigo e o link da demonstração caem onde caíam.
 *   node scripts/teste-nomes-publicos.js [outro-index.html]      (a lista de nomes mora fora daqui: ver `confere-nomes.js`) */
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const { pagina, jsDe, REPO, BASE_ANTIGA, DEMO_ANTIGA } = require('./lib-pagina.js'), ORG = 'org-exemplo', agora = () => new Date().toISOString();
const ORGS = [{ id: ORG, nome: 'Org Exemplo', grupo: 'producao' }, { id: 'demo', nome: 'Demonstração', grupo: 'demonstracao' }, { id: BASE_ANTIGA, nome: 'Base antiga', grupo: 'producao' }];
const it = (org, token) => ({ org, token, tipo: 'receber', estado: 'guardado', quando: agora(), payload: { pesoTotal: 1 } });
async function roda(txt) {
  let falhas = 0; const log = [], eq = (m, g, e) => { const c = JSON.stringify(g) === JSON.stringify(e); if (!c) falhas++; log.push((c ? '  ✅ ' : '  ❌ ') + m + (c ? '' : ' → ' + JSON.stringify(g) + ' (esperado ' + JSON.stringify(e) + ')')); };
  const abre = async (search, db, semLista) => { const P = pagina(jsDe(txt), { semLista: true, search, loja: Object.assign({ estoque_offline_v1: JSON.stringify(Object.assign({ fila: [], cadastros: {}, operador: {}, orgOffline: ORG, recebidas: [ORG] }, db)) }, semLista ? { lu_fila_orgs_v1: JSON.stringify(ORGS) } : { lu_lista_porteiro_v1: JSON.stringify({ orgs: ORGS, em: agora(), quem: 'equipe' }) }) }); await P.pronto(); return P; };
  const db = P => JSON.parse(P.loja.estoque_offline_v1), ids = P => P.run("ORGS.filter(function(o){ return o.orgApp === 'demo'; }).map(function(o){ return o.id; })");
  let P = await abre('?org=' + BASE_ANTIGA.toUpperCase() + '&lote=REC-20250101-001', {});
  eq('QR do saco antigo: a ficha avisa que é da base antiga', /id="ficha-base-antiga"/.test(P.el('app').innerHTML), true);
  eq('e o aparelho NÃO troca de organização', [db(P).orgOffline, db(P).recebidas], [ORG, [ORG]]);
  eq('só a base antiga é histórica', P.run('ORGS.filter(function(o){ return o.historico; }).map(function(o){ return o.id; })'), [BASE_ANTIGA]);
  eq('reconhece a base antiga com maiúscula e espaço, e só ela', [BASE_ANTIGA, ' ' + BASE_ANTIGA.toUpperCase() + ' ', BASE_ANTIGA + '-2', ORG, ''].map(x => P.run('ehHistorica_(' + JSON.stringify(x) + ')')), [true, true, false, false, false]);
  const velha = { fila: [it(DEMO_ANTIGA, 't1')], cadastros: { [DEMO_ANTIGA]: {} } };
  P = await abre('', velha); eq('demonstração no aparelho que já a usava: o id antigo continua sendo a chave; a fila está à vista', [ids(P), P.run("filaDe_(achaOrg('demo'))"), db(P).orgOffline], [[DEMO_ANTIGA], 1, ORG]);
  P = await abre('', velha, true); eq('o mesmo sem lista (depois do «Sair»)', ids(P), [DEMO_ANTIGA]);
  P = await abre('?org=' + DEMO_ANTIGA, {}); eq('link antigo da demonstração, aparelho sem nada dela: abre a demonstração', P.run("[achaOrg('" + DEMO_ANTIGA + "').orgApp, achaOrg('demo-tobia').orgApp, TELA.org === achaOrg('demo').id]"), ['demo', 'demo', true]);
  P = await abre('', { fila: [it(DEMO_ANTIGA, 't1'), it('demo', 't2')] }); eq('lançamento esperando nos dois ids: as duas linhas à vista, nada some', ids(P), [DEMO_ANTIGA, 'demo']);
  P = await abre('', { fila: [it('demo', 't2')], cadastros: { [DEMO_ANTIGA]: {} } }); eq('esperando só no id novo: é ele que vale', ids(P), ['demo']);
  return { falhas, log };
}
function pacote() {
  let falhas = 0; const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nomes-')), ok = (c, m) => { if (!c) falhas++; console.log((c ? '  ✅ ' : '  ❌ ') + m); };
  const gera = (lista, nome) => { const f = path.join(tmp, nome + '.txt'); if (lista !== null) fs.writeFileSync(f, lista); const z = cp.spawnSync('zsh', [path.join(REPO, 'scripts/gerar-zip.sh'), '--stage', path.join(tmp, nome)], { encoding: 'utf8', env: Object.assign({}, process.env, { NOMES_ORG: f }) }); return { s: z.status, e: z.stderr + z.stdout }; };
  let r = gera('# nada daqui\nnomequenaoexiste\n', 'limpo'); ok(r.s === 0, 'pacote sem nome da lista: sai');
  r = gera('GESTÃO OPERACIONAL\n', 'sujo'); ok(r.s !== 0 && /nome de organização real/.test(r.e) && !/GESTÃO OPERACIONAL/.test(r.e), 'pacote com nome da lista (outra caixa, outro acento): reprova, e a mensagem não repete o nome');
  r = gera(null, 'sem-lista'); ok(r.s !== 0 && /falta a lista/.test(r.e), 'lista ausente: recusa'); r = gera('# só comentário\n', 'vazia'); ok(r.s !== 0 && /falta a lista/.test(r.e), 'lista vazia: recusa');
  fs.rmSync(tmp, { recursive: true, force: true });
  const g = cp.spawnSync('node', [path.join(__dirname, 'confere-nomes.js'), '--git'], { encoding: 'utf8' }); ok(g.status === 0, 'o repositório inteiro, contra a lista de verdade: ' + (g.stdout + g.stderr).trim()); return falhas;
}
(async () => {
  const arg = process.argv[2], txt = fs.readFileSync(arg || path.join(REPO, 'unica/index.html'), 'utf8'), base = await roda(txt); console.log(base.log.join('\n')); if (arg) process.exit(base.falhas ? 1 : 0);
  let ruim = pacote(); console.log('\n── mutantes ──');
  for (const [nome, de, para] of [
    ['a base antiga deixa de ser reconhecida', 'return resumoId_(id) === RESUMO_BASE_ANTIGA;', 'return false;'], ['o resumo distingue maiúscula', ".trim().toLowerCase(), a = 0xdeadbeef", ".trim(), a = 0xdeadbeef"],
    ['o id antigo da demonstração não é procurado no aparelho (a fila some)', 'if (!velho) return [al.id];', 'return [al.id];'], ['o link antigo da demonstração não acha ninguém', ' || (o.apelidoResumo && o.apelidoResumo === resumoId_(k))', ''],
    ['com os dois ids esperando, só um aparece', ': [velho, al.id];', ': [velho];'], ['esperando só no id novo, vale o velho', 'return pend.indexOf(al.id) < 0 ? [velho] : ', 'return pend.indexOf(velho) < 0 ? [velho] : ']]) {
    const n = txt.split(de).length - 1, r = n === 1 ? await roda(txt.replace(de, () => para)) : { falhas: 0 }; if (!r.falhas) ruim++; console.log('  ' + (r.falhas ? '✅ vermelho ' : '❌ ' + (n === 1 ? 'SOBREVIVEU' : 'NÃO aplicou (' + n + ')')) + ' · ' + nome); }
  const t = base.falhas + ruim; console.log('\n' + (t ? '🔴 ' + t + ' problema(s)' : '🟢 lançadora: nomes públicos verde')); process.exit(t ? 1 : 0);
})();
