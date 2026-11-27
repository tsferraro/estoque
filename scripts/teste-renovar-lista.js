/* PORTÃO DA LANÇADORA · H10-1021 · LINK DE ORGANIZAÇÃO NOVA COM A LISTA VELHA DO APARELHO (c55 · 27/11/2026).
 *
 *   node scripts/teste-renovar-lista.js                       (de dentro do repositório da lançadora; sai 0 se verde)
 *   node scripts/teste-renovar-lista.js <outro-index.html>    roda sobre outro arquivo (o «antes», para ver vermelho)
 *
 * Desde o B1 (18/11) a lista que o Porteiro entrega vale até «Sair». Quem a recebeu ANTES de uma organização nascer (a Camtauá Oficial, `camtaua-coop`, 25/11)
 * abria o link `?org=camtaua-coop` e via «Organização não encontrada» — o Tobia e as 9 pessoas da `camtaua-oficial`. Regra nova:
 *   1 · `?org=` que a lista guardada não tem, COM sinal → a aba vai ao Porteiro UMA vez para renovar a lista, guardando a intenção (`org` e `lote`);
 *   2 · a volta com a lista nova que TEM a organização → abre a organização, sem ir de novo ao Porteiro;
 *   3 · a volta com a lista nova que NÃO tem → «Organização não encontrada», e não vai de novo (sem laço);
 *   4 · a volta que falhou (janela vencida) → não vai de novo; a tela oferece «Entrar com o Google»;
 *   5 · sem sinal → não navega; a tela diz que o aparelho ainda não conhece e não afirma «não encontrada»;
 *   6 · organização que a lista JÁ tem → nada muda (não vai ao Porteiro);
 *   7 · o QR (`?org=&lote=`) de organização nova também renova, e a intenção leva o lote;
 *   8 · reabrir o link logo depois de uma ida sem volta (o «Voltar» do Google) não manda de novo sozinho: a tela oferece o botão.
 * Executa o JavaScript REAL de `unica/index.html` (vm + DOM de mentira, `lib-pagina.js`), com fixture SINTÉTICA. Os mutantes no fim provam o vermelho. */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const agora = () => new Date().toISOString();
const VELHA = [{ id: 'org-teste-a', nome: 'Organização Teste A', grupo: 'producao' }];
const NOVA = VELHA.concat([{ id: 'org-teste-nova', nome: 'Organização Teste Nova', grupo: 'producao' }]);
const guardada = extra => Object.assign({ lu_lista_porteiro_v1: JSON.stringify({ orgs: VELHA, em: '2026-11-20T10:00:00.000Z', quem: 'org' }), lu_lista_min_v1: JSON.stringify('2026-11-27T18:41:00Z') }, extra || {});   /* r1 (G2 · c56): a renovação única da lista anterior a 27/11 19h41 já foi feita; aqui o assunto é a organização nova */
const ST = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
const volta = (orgs, intencao, stateCerto) => ({
  search: '?via=porteiro&quem=org&state=' + (stateCerto === false ? 'ffffffffffffffffffffffffffffffff' : ST),
  hash: '#hub=' + encodeURIComponent(JSON.stringify({ v: 1, orgs })),
  loja: guardada({ lu_state_v1: JSON.stringify({ s: ST, em: agora() }), lu_intencao_v1: JSON.stringify(intencao) })
});
const aoPorteiro = u => /^https:\/\/script\.google\.com\/(a\/macros\/mandusocial\.org\/)?macros\/s\/[A-Za-z0-9_-]+\/exec\?quem=1&volta=/.test(String(u || '')) || /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec\?quem=1&volta=/.test(String(u || ''));

async function roda(indexTxt) {
  let falhas = 0; const log = [];
  const ok = (c, m) => { if (!c) falhas++; log.push((c ? '  ✅ ' : '  ❌ ') + m); };
  const eq = (m, g, e) => ok(JSON.stringify(g) === JSON.stringify(e), m + ' → ' + JSON.stringify(g) + (JSON.stringify(g) === JSON.stringify(e) ? '' : '  (esperado ' + JSON.stringify(e) + ')'));
  const js = jsDe(indexTxt);
  const abre = async opc => { const P = pagina(js, Object.assign({ semLista: true }, opc)); await P.pronto(); return P; };
  const tela = P => String(P.el('app').innerHTML);
  const intencao = P => { try { return JSON.parse(P.loja['lu_intencao_v1']); } catch (e) { return null; } };

  /* 1 · link de organização nova, lista velha, com sinal → vai ao Porteiro uma vez */
  { const P = await abre({ onLine: true, search: '?org=org-teste-nova', loja: guardada() });
    eq('1 · `?org=` fora da lista guardada, com sinal: a aba vai ao Porteiro UMA vez', [P.nav.length, aoPorteiro(P.nav[0])], [1, true]);
    eq('1 · e guarda a intenção (a organização do link) para depois da volta', intencao(P), { org: 'org-teste-nova', lote: '' });
    ok(!/Organização não encontrada/.test(tela(P)), '1 · enquanto vai, a tela NÃO diz «Organização não encontrada»'); }

  /* 2 · volta com a lista nova que tem a organização */
  { const v = volta(NOVA, { org: 'org-teste-nova', lote: '' });
    const P = await abre(Object.assign({ onLine: true }, v));
    eq('2 · volta com a lista nova: a lista guardada passa a ter a organização', JSON.parse(P.loja['lu_lista_porteiro_v1']).orgs.map(o => o.id), ['org-teste-a', 'org-teste-nova']);
    eq('2 · e abre a organização do link, sem ir de novo ao Porteiro', [P.nav.filter(aoPorteiro).length, P.run('achaOrg("org-teste-nova") ? achaOrg("org-teste-nova").id : null'), /Organização não encontrada/.test(tela(P))], [0, 'org-teste-nova', false]); }

  /* 3 · volta com a lista nova SEM a organização → erro, sem laço */
  { const v = volta(VELHA, { org: 'org-teste-nova', lote: '' });
    const P = await abre(Object.assign({ onLine: true }, v));
    eq('3 · a lista renovada continua sem a organização: «Organização não encontrada» e NÃO vai de novo (sem laço)', [P.nav.filter(aoPorteiro).length, /Organização não encontrada/.test(tela(P))], [0, true]); }

  /* 4 · volta que falhou (state errado) → não vai de novo; oferece o botão */
  { const v = volta(NOVA, { org: 'org-teste-nova', lote: '' }, false);
    const P = await abre(Object.assign({ onLine: true }, v));
    eq('4 · volta que não confirmou a conta: não vai de novo sozinho, não afirma «não encontrada» e oferece «Entrar com o Google»',
      [P.nav.filter(aoPorteiro).length, /Organização não encontrada/.test(tela(P)), /btn-entrar-porteiro/.test(tela(P))], [0, false, true]); }

  /* 5 · sem sinal */
  { const P = await abre({ onLine: false, search: '?org=org-teste-nova', loja: guardada() });
    eq('5 · sem sinal: não navega, não afirma «não encontrada» e diz para abrir com sinal',
      [P.nav.length, /Organização não encontrada/.test(tela(P)), /sub-desconhecida/.test(tela(P)), /entrar-sem-sinal/.test(tela(P))], [0, false, true, true]); }

  /* 6 · organização que a lista já tem */
  { const P = await abre({ onLine: true, search: '?org=org-teste-a', loja: guardada() });
    eq('6 · organização que a lista guardada já tem: não vai ao Porteiro', P.nav.filter(aoPorteiro).length, 0); }

  /* 7 · QR de organização nova */
  { const P = await abre({ onLine: true, search: '?org=org-teste-nova&lote=REC-20261125-001', loja: guardada() });
    eq('7 · QR (`?org=&lote=`) de organização nova: vai ao Porteiro uma vez e a intenção leva o lote', [P.nav.filter(aoPorteiro).length, intencao(P)], [1, { org: 'org-teste-nova', lote: 'REC-20261125-001' }]); }

  /* 8 · reabrir logo depois de uma ida sem volta */
  { const P1 = await abre({ onLine: true, search: '?org=org-teste-nova', loja: guardada() });
    const loja2 = Object.assign({}, P1.loja); delete loja2['lu_state_v1']; delete loja2['lu_intencao_v1'];
    const P = await abre({ onLine: true, search: '?org=org-teste-nova', loja: loja2 });
    eq('8 · reabrir o link minutos depois de uma ida sem volta: não manda de novo sozinho; a tela oferece «Entrar com o Google»',
      [P.nav.filter(aoPorteiro).length, /btn-entrar-porteiro/.test(tela(P)), /Organização não encontrada/.test(tela(P))], [0, true, false]); }
  /* r1 · consertos da crítica de 27/11 */
  { const P = await abre({ onLine: true, search: '?org=org-teste-nova', loja: guardada() });
    P.evento('pageshow', { persisted: true });
    eq('r1 (L1) · «Voltar» da página do Google restaurado do cache: sai do «Conferindo…» e oferece «Entrar com o Google»',
      [/sub-renovando/.test(tela(P)), /btn-entrar-porteiro/.test(tela(P))], [false, true]); }
  { const P = await abre({ onLine: true, search: '?org=org-teste-nova&lote=REC-20261125-001', loja: guardada() });
    eq('r1 (L2) · QR de organização nova: enquanto vai, a tela é a do «Conferindo…», nunca a ficha «Confira o QR»',
      [/sub-renovando/.test(tela(P)), /ficha-msg/.test(tela(P))], [true, false]); }
  { const v = volta(VELHA, { org: 'org-teste-nova', lote: '' }, false);
    const P = await abre(Object.assign({ onLine: true }, v));
    ok(/sub-aviso-porteiro/.test(tela(P)) && /Não consegui confirmar a sua conta/.test(tela(P)), 'r1 (L3) · a volta que não confirmou a conta diz o porquê na tela do link'); }
  { const P = await abre({ onLine: true, search: '?org=camtaua&lote=REC-20250101-001', loja: guardada() });
    eq('r1 (L6) · QR da base antiga (`camtaua`): não vai ao Google', P.nav.filter(aoPorteiro).length, 0); }
  { const P = await abre({ onLine: true, search: '', loja: guardada() });
    P.run("history.pushState(null, '', '/gestao-operacional/?org=org-teste-nova'); iniciarTela(); render();");
    eq('r1 (L7) · rota refeita depois da carga (o «Voltar» interno): não vai ao Google sem gesto', P.nav.filter(aoPorteiro).length, 0); }
  return { falhas, log };
}

(async () => {
  const arg = process.argv[2];
  const indexTxt = fs.readFileSync(arg ? path.resolve(arg) : path.join(REPO, 'unica/index.html'), 'utf8');
  const base = await roda(indexTxt);
  console.log(base.log.join('\n'));
  if (arg) { console.log('\n' + (base.falhas ? '🔴 ' + base.falhas + ' falha(s) sobre ' + arg : '🟢 verde sobre ' + arg)); process.exit(base.falhas ? 1 : 0); }
  const M = [
    ['a página não renova mais (volta o erro de hoje)', 'if (org && renovarListaPara_(org)) return;', ''],
    ['sem a trava do laço (a volta vai de novo)', 'if (achaOrg(org) || VOLTOU_DO_PORTEIRO ||', 'if (achaOrg(org) ||'],
    ['sem a trava da ida recente', 'if (tentouHaPouco_(org)) return false;', ''],
    ['renova também sem sinal', "if (!navigator.onLine) return false;   /* H10-1021 */", ''],
    ['o «Voltar» do cache fica preso no «Conferindo…»', 'if (TELA.renovando) { delete TELA.renovando; render(); return; }', ''],
    ['a ficha do QR cobre a renovação', 'if (!renovando) abrirDoEndereco(); }', 'abrirDoEndereco(); }'],
    ['a base antiga também vai ao Google', "if (HISTORICO_IDS.indexOf(String(org).trim().toLowerCase()) >= 0) return false;", ''],
    ['renova também no «Voltar» interno', "LISTA_ORIGEM !== 'aparelho' || !PRIMEIRA_ROTA) return false;", "LISTA_ORIGEM !== 'aparelho') return false;"],
    ['o erro duro volta para toda lista guardada', "var naoAchou = LISTA_ORIGEM === 'aparelho' && VOLTOU_DO_PORTEIRO && !AVISO_PORTEIRO;", "var naoAchou = LISTA_ORIGEM === 'aparelho';"]
  ];
  let ruim = 0;
  console.log('\n── mutantes ──');
  for (const [nome, de, para] of M) {
    const n = indexTxt.split(de).length - 1;
    if (n !== 1) { console.log('  🔴 o mutante «' + nome + '» NÃO aplicou (' + n + ' ocorrências)'); ruim++; continue; }
    let r; try { r = await roda(indexTxt.replace(de, () => para)); } catch (e) { r = { falhas: 1 }; }
    if (r.falhas) console.log('  ✅ mutante «' + nome + '» ficou vermelho (' + r.falhas + ' falha(s))');
    else { console.log('  🔴 mutante «' + nome + '» passou verde: o portão não o vê'); ruim++; }
  }
  const total = base.falhas + ruim;
  console.log('\n' + (total ? '🔴 ' + base.falhas + ' falha(s), ' + ruim + ' mutante(s) sem vermelho' : '🟢 verde · ' + M.length + ' mutantes vermelhos'));
  process.exit(total ? 1 : 0);
})();
