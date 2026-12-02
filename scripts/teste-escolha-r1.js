/* PORTÃO DA LANÇADORA · H10-1031/1030 r1 · CONSERTO DA CRÍTICA DE 27/11/2026 (c56) SOBRE A ESCOLHA «Galpão/Campo × App completo» E A TARJA «TESTE».
 *
 *   node scripts/teste-escolha-r1.js                       (de dentro do repositório da lançadora; sai 0 se verde)
 *   node scripts/teste-escolha-r1.js <outro-index.html>    roda sobre outro arquivo (o «antes», `8fc712c`, para ver vermelho)
 *
 *   G1 · a fila offline não fica parada nem invisível: a caixa «N lançamentos esperando envio» na escolha; com fila daquela organização o app completo NÃO abre
 *        sozinho (nem pelo `?modo=completo`, nem pela lista; o «lembrar» do aparelho não abre mais nada sozinho desde a R5: D51, Tobia 30/11); o toque em «App completo» com fila pergunta «Enviar antes?» (OK envia, Cancelar segue);
 *   G2 · a lista do Porteiro guardada ANTES de 27/11 19h41 (Paris) renova UMA vez, pelo caminho do H10-1021 (sem sinal não vai; a volta não vai de novo; não se repete);
 *   M1 · antes de ir ao app completo, o `modo` sai do endereço e a aba fica marcada: o Voltar sem cache não manda de volta;
 *   M3 · a volta do «Sincronizar» (com ou sem `#r=`) leva `modo=galpao`: cai no Galpão/Campo, não na pergunta;
 *   m1 · «teste» só como palavra («Testemunhas», «Contestado» não ligam a tarja) · m3 · a tarja é medida de novo ao girar · m5 · demonstração sem «organização oficial» ·
 *   m6 · o «Lembrar» diz que guarda a escolha tocada.
 * Executa o JavaScript REAL de `unica/index.html` (vm + DOM de mentira, `lib-pagina.js`), com fixture SINTÉTICA. Os mutantes no fim provam o vermelho. */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const agora = () => new Date().toISOString();
const ORG = 'org-exemplo-a', DEMO = 'org-exemplo-demo';
const UMA = [{ id: ORG, nome: 'Cooperativa Exemplo', grupo: 'producao' }];
const CAD = () => ({ etapas: [{ id: 'QUE', nome: 'Quebra', tipo: 'Beneficiamento', cad: [] }], ord: { REC: 1, QUE: 3 }, operadores: [['OP-1', 'Pessoa Exemplo']], lotes: [], fichas: {}, geradoEm: agora(),
  comunidades: [['C1', 'Comunidade Exemplo']], familias: [['F1', 'Família Exemplo', 'C1']], materias: [['Produto Exemplo', 'Cadeia Exemplo']] });
const FILA = () => [{ id: 'L1', token: 'tk-1', org: ORG, estado: 'guardado', tipo: 'receber', criadoEm: agora(), quando: agora(), payload: {} }];
const ANTIGA = '2026-11-25T10:00:00.000Z', MARCA = { lu_lista_min_v1: JSON.stringify('2026-11-27T18:41:00Z') };
const guardada = (orgs, extra, em) => Object.assign({ lu_lista_porteiro_v1: JSON.stringify({ orgs, em: em || agora(), quem: 'org' }) }, extra || {});
const db = (org, extra) => ({ estoque_offline_v1: JSON.stringify(Object.assign({ fila: [], cadastros: { [org]: CAD() }, operador: {}, orgOffline: org, recebidas: [org] }, extra || {})) });
const aoPorteiro = u => /^https:\/\/script\.google\.com\/.*\/exec\?quem=1&volta=/.test(String(u || ''));
const aoApp = u => /^https:\/\/script\.google\.com\//.test(String(u || '')) && !aoPorteiro(u) && !/modo=sincronizar/.test(String(u || ''));
const aoEnvio = u => /modo=sincronizar/.test(String(u || ''));

async function roda(indexTxt) {
  let falhas = 0; const log = [];
  const ok = (c, m) => { if (!c) falhas++; log.push((c ? '  ✅ ' : '  ❌ ') + m); };
  const eq = (m, g, e) => ok(JSON.stringify(g) === JSON.stringify(e), m + ' → ' + JSON.stringify(g) + (JSON.stringify(g) === JSON.stringify(e) ? '' : '  (esperado ' + JSON.stringify(e) + ')'));
  const js = jsDe(indexTxt);
  const abre = async opc => { const P = pagina(js, Object.assign({ semLista: true, onLine: true }, opc)); await P.pronto(); P.html = () => String(P.el('app').innerHTML); return P; };
  const tela = P => P.run('TELA.nome');
  const fila = P => { try { return JSON.parse(P.loja['estoque_offline_v1']).fila.map(i => i.estado); } catch (e) { return null; } };
  const secao = async (n, f) => { try { await f(); } catch (e) { ok(false, n + ' · a seção estourou: ' + e.message); } };

  /* G1 · a fila offline */
  await secao('G1', async () => {
  { const P = await abre({ loja: guardada(UMA, db(ORG, { fila: FILA() })) }); const h = P.html();
    eq('G1 · aparelho com 1 lançamento guardado: a escolha mostra a caixa da fila, com o botão de enviar desta organização',
      [tela(P), /id="fila-esperando"/.test(h), /1 lançamento esperando envio/.test(h), /data-enviar-fila="org-exemplo-a"/.test(h)], ['escolha', true, true, true]);
    ok(h.indexOf('id="fila-esperando"') < h.indexOf('id="porta-galpao"'), 'G1 · a caixa vem antes das portas (logo depois do nome)');
    P.run("enviarFila_('" + ORG + "')");
    eq('G1 · o «Enviar 1 de …» da caixa leva a fila ao /exec?modo=sincronizar', [P.nav.length, aoEnvio(P.nav[0])], [1, true]); }
  { const P = await abre({ loja: guardada(UMA, Object.assign(db(ORG, { fila: FILA() }), { modo: 'completo' })) });
    P.avanca(5000);
    eq('G1 · «lembrar App completo» + fila: o app completo NÃO abre sozinho; fica na escolha, com a caixa da fila', [P.nav.length, tela(P), /id="fila-esperando"/.test(P.html()), fila(P)], [0, 'escolha', true, ['guardado']]); }
  { const P = await abre({ search: '?org=' + ORG + '&modo=completo', loja: guardada(UMA, db(ORG, { fila: FILA() })) });
    P.avanca(5000);
    eq('G1 · `?modo=completo` + fila: também não abre sozinho', [P.nav.length, tela(P)], [0, 'escolha']); }
  { const P = await abre({ search: '?modo=completo', loja: guardada(UMA, db(ORG, { fila: FILA(), orgOffline: '' })) });
    P.run("entrar(achaOrg('" + ORG + "'))"); P.avanca(5000);
    eq('G1 · pela lista, com `?modo=completo` e fila: fica na escolha, sem abrir o app', [P.nav.length, tela(P)], [0, 'escolha']); }
  { const P = await abre({ loja: guardada(UMA, db(ORG, { fila: FILA() })), confirm: () => true });
    P.el('porta-completo').onclick(); P.avanca(5000);
    ok(P.confirmas.length === 1 && /1 lançamento\(s\) esperando envio/.test(P.confirmas[0]) && /Enviar antes/.test(P.confirmas[0]), 'G1 · tocar «App completo» com fila pergunta «Enviar antes?» · «' + String(P.confirmas[0] || '').split('\n')[0] + '»');
    eq('G1 · «OK» envia a fila (vai ao /exec?modo=sincronizar), não ao app completo', [P.nav.length, aoEnvio(P.nav[0])], [1, true]); }
  { const P = await abre({ loja: guardada(UMA, db(ORG, { fila: FILA() })), confirm: () => false });
    P.el('porta-completo').onclick(); P.avanca(5000);
    eq('G1 · «Cancelar» segue para o app completo (a fila continua guardada aqui)', [P.confirmas.length, P.nav.length, aoApp(P.nav[0]), fila(P)], [1, 1, true, ['guardado']]); }
  { const P = await abre({ loja: guardada(UMA, db(ORG)) });
    P.el('porta-completo').onclick(); P.avanca(5000);
    eq('G1 · sem fila, «App completo» abre direto, sem pergunta (controle verde)', [P.confirmas.length, P.nav.length, aoApp(P.nav[0])], [0, 1, true]); }
  { const P = await abre({ search: '?org=' + ORG + '&modo=completo', loja: guardada(UMA, db(ORG)) });
    P.avanca(5000);
    eq('G1 · sem fila, o `?modo=completo` do endereço segue abrindo sozinho (controle verde; o «lembrar» do aparelho não abre mais sozinho: D51, Tobia 30/11, portão `teste-porta-sgo.js`)', [P.nav.length, aoApp(P.nav[0])], [1, true]); }
  });

  /* G2 · a lista guardada antes do nome novo */
  await secao('G2', async () => {
  const VELHA = [{ id: 'org-exemplo-coop', nome: 'Cooperativa Exemplo', grupo: 'producao' }, { id: ORG, nome: 'Cooperativa Exemplo', grupo: 'producao' }];
  { const P = await abre({ loja: guardada(VELHA, db(ORG), ANTIGA) });
    eq('G2 · lista guardada antes de 27/11 19h41, com sinal: a aba vai ao Porteiro UMA vez para renovar', [P.nav.filter(aoPorteiro).length, P.nav.length], [1, 1]);
    eq('G2 · e guarda a marca da renovação única antes de ir', P.loja['lu_lista_min_v1'], JSON.stringify('2026-11-27T18:41:00Z'));
    ok(/id="sub-renovando"/.test(P.html()) && /lista deste aparelho é antiga/.test(P.html()), 'G2 · enquanto vai, a tela diz que está buscando a lista atualizada');
    P.evento('pageshow', { persisted: true });
    eq('G2 · voltou do Google sem entrar (página do cache): sai do «Conferindo…» e segue com a lista que tem, sem ir de novo', [tela(P), /sub-renovando/.test(P.html()), P.nav.length], ['escolha', false, 1]); }
  { const P = await abre({ search: '?org=' + ORG + '&modo=galpao', loja: guardada(VELHA, db(ORG), ANTIGA) });
    eq('G2 · a intenção leva a organização e o `modo` do link', JSON.parse(P.loja['lu_intencao_v1'] || 'null'), { org: ORG, lote: '', modo: 'galpao' }); }
  { const P = await abre({ onLine: false, loja: guardada(VELHA, db(ORG), ANTIGA) });
    eq('G2 · sem sinal: não navega nem grava a marca', [P.nav.length, 'lu_lista_min_v1' in P.loja, tela(P)], [0, false, 'escolha']); }
  { const P = await abre({ loja: guardada(VELHA, Object.assign(db(ORG), MARCA), ANTIGA) });
    eq('G2 · a renovação já foi tentada (marca guardada): não vai de novo', P.nav.length, 0); }
  { const P = await abre({ loja: guardada(UMA, db(ORG)) });
    eq('G2 · lista guardada depois das 19h41: não vai ao Porteiro (controle verde)', P.nav.length, 0); }
  { const ST = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
    const P = await abre({ search: '?via=porteiro&quem=org&state=ffffffffffffffffffffffffffffffff', hash: '#hub=' + encodeURIComponent(JSON.stringify({ v: 1, orgs: UMA })),
      loja: guardada(VELHA, Object.assign(db(ORG), { lu_state_v1: JSON.stringify({ s: ST, em: agora() }) }), ANTIGA) });
    eq('G2 · a volta do Porteiro que não trouxe lista nova nunca vai de novo sozinha (sem laço)', P.nav.filter(aoPorteiro).length, 0); }
  { const P = await abre({ hash: '#r=xx', loja: guardada(VELHA, db(ORG), ANTIGA) });
    eq('G2 · a volta do envio (`#r=`) não sai para o Google: renova na próxima carga', P.nav.filter(aoPorteiro).length, 0); }
  { const P = await abre({ loja: guardada(VELHA, db(ORG), ANTIGA) }); P.run('iniciarTela(); render();');
    eq('G2 · a rota refeita depois da carga (o Voltar interno) não vai ao Google', P.nav.length, 1); }
  });

  /* M1 · o Voltar do aparelho a partir do `?modo=completo` */
  await secao('M1', async () => {
  { const P = await abre({ search: '?org=' + ORG + '&modo=completo', loja: guardada(UMA, db(ORG)) });
    P.avanca(1000);
    eq('M1 · `?modo=completo` abre o app completo e, antes de navegar, tira o `modo` do endereço e marca a aba',
      [P.nav.length, P.run('location.search'), P.sessao['modo_auto_feito']], [1, '?org=' + ORG, '1']);
    const Q = await abre({ search: P.run('location.search'), sessao: P.sessao, loja: Object.assign({}, P.loja, { modo: 'completo' }) });
    Q.avanca(5000);
    eq('M1 · Voltar sem cache (carga nova, mesma aba, «lembrar completo»): fica na escolha, não volta ao app', [Q.nav.length, tela(Q)], [0, 'escolha']);
    const R = await abre({ search: '?org=' + ORG + '&modo=completo', sessao: P.sessao, loja: P.loja });
    R.avanca(5000);
    eq('M1 · mesmo com o endereço antigo (`?modo=completo`) na mesma aba: não abre sozinho de novo', [R.nav.length, tela(R)], [0, 'escolha']); }
  });

  /* M3 · a volta do «Sincronizar» */
  await secao('M3', async () => {
  { const P = await abre({ loja: guardada(UMA, db(ORG, { fila: FILA() })), sessao: { modo: 'galpao' } });
    P.run("enviarFila_('" + ORG + "')");
    const m = /#f=(.*)$/.exec(P.nav[0] || ''); let pac = null; try { pac = JSON.parse(Buffer.from(m[1], 'base64url').toString('utf8')); } catch (e) {}
    const volta = pac && pac.volta;
    ok(/^https:\/\/x\/gestao-operacional\/\?org=[a-z0-9-]+&modo=galpao$/.test(String(volta)), 'M3 · o endereço de volta do envio leva a organização e `modo=galpao` (P0 30/11: sem `org` o administrador caía no Painel) · ' + volta);
    ok(/^https:\/\/mandu-apps\.lp\.agentesamanda\.com\/gestao-operacional\/[A-Za-z0-9._~\/-]*(?:\?[A-Za-z0-9._~=&-]*)?$/.test(String(volta).replace('https://x/', 'https://mandu-apps.lp.agentesamanda.com/')),
      'M3 · e continua dentro da lista fechada do servidor e da página (`VOLTA_PERMITIDA_`/`VOLTA_OK`: consulta simples)');
    const Q = await abre({ search: String(volta || '').replace(/^[^?]*/, ''), loja: P.loja });
    eq('M3 · a volta SEM `#r=` (aba nova, ícone do iPhone: outra sessão) cai no Galpão/Campo, não na pergunta', tela(Q), 'inicio'); }
  });

  /* menores */
  await secao('menores', async () => {
  { const P = await abre({ loja: guardada(UMA) });
    const t = ['Testemunhas do Cerrado', 'Contestado', 'Cooperativa Nordeste', 'Cooperativa Exemplo · TÉSTE', 'Teste da Cooperativa'].map(n => P.run('ehTeste_(' + JSON.stringify({ nome: n, ambiente: 'producao' }) + ')'));
    eq('m1 · «teste» só como palavra (sem caixa e sem acento)', t, [false, false, false, true, true]); }
  { const P = await abre({ search: '?org=' + DEMO, loja: guardada([{ id: DEMO, nome: 'Demonstração Exemplo', grupo: 'demonstracao' }], db(DEMO)) });
    const t = String(P.el('tarja-teste').innerHTML);
    ok(P.el('tarja-teste').hidden === false && /treino e demonstração, não vale/.test(t) && !/oficial/.test(t), 'm5 · demonstração: a tarja não fala em «oficial» (Mesa r5, 30/11: texto de uma linha) · «' + t.replace(/<[^>]*>/g, ' ').trim() + '»'); }
  { const P = await abre({ loja: guardada(UMA, db(ORG)) });
    ok(/<span>Lembrar a escolha neste aparelho<\/span>/.test(P.html()) && /guarda a porta que você tocar/.test(P.html()), 'm6 · o «Lembrar» diz que guarda a escolha (a porta tocada; texto da R5)'); }
  ok(/window\.addEventListener\('resize', function\(\)\{ pintarTarja_\(\); \}\);/.test(indexTxt), 'm3 · a tarja é medida de novo quando a tela muda de tamanho (girar o celular)');
  });
  return { falhas, log };
}

(async () => {
  const arg = process.argv[2];
  const indexTxt = fs.readFileSync(arg ? path.resolve(arg) : path.join(REPO, 'unica/index.html'), 'utf8');
  let base; try { base = await roda(indexTxt); } catch (e) { base = { falhas: 1, log: ['  ❌ o teste estourou: ' + e.message] }; }
  console.log(base.log.join('\n'));
  const M = [
    ['G1 · a caixa da fila some da escolha', "  h += filaHtml_();                                                 /* r1 (G1)", "  /* r1 (G1)"],
    ['G1 · o «completo» lembrado abre sozinho mesmo com fila', "PRIMEIRA_ROTA && !filaDe_(o) && !sess(CH_AUTO_FEITO)", "PRIMEIRA_ROTA && !sess(CH_AUTO_FEITO)"],
    ['G1 · «App completo» com fila não pergunta', "    if (n && confirm(", "    if (false && confirm("],
    ['G1 · a lista abre o app completo com fila', "navigator.onLine && !filaDe_(o)) abrirAppCompleto_(o);", "navigator.onLine) abrirAppCompleto_(o);"],
    ['G2 · a lista velha não renova', "  if (renovarListaVelha_()) return;", "  if (false) return;"],
    ['G2 · a renovação se repete (marca ignorada)', "  if (lsGet_(CH_LISTA_MIN) === LISTA_MIN_EM) return false;\n", ""],
    ['G2 · vai sem sinal', "|| !PRIMEIRA_ROTA || !navigator.onLine) return false;\n  var g = lsGet_(CH_LISTA);", "|| !PRIMEIRA_ROTA) return false;\n  var g = lsGet_(CH_LISTA);"],
    ['G2 · renova também a lista nova', "if (isFinite(em) && em >= Date.parse(LISTA_MIN_EM)) return false;", "if (false) return false;"],
    ['G2 · a volta do Porteiro vai de novo (laço)', "  if (VOLTOU_DO_PORTEIRO || VOLTOU_DO_ENVIO || LISTA_ORIGEM", "  if (VOLTOU_DO_ENVIO || LISTA_ORIGEM"],
    ['G2 · a volta do envio sai para o Google', "  if (VOLTOU_DO_PORTEIRO || VOLTOU_DO_ENVIO || LISTA_ORIGEM", "  if (VOLTOU_DO_PORTEIRO || LISTA_ORIGEM"],
    ['G2 · a intenção perde o `modo`', "modo ? { org:org, lote:lote, modo:modo } : { org:org, lote:lote }", "{ org:org, lote:lote }"],
    ['G2 · o Voltar do Google fica em «Conferindo…» com a tela errada', "  if (TELA.listaVelha) { iniciarTela(); render(); return; }", "  if (false) { iniciarTela(); render(); return; }"],
    ['M1 · o `modo` fica no endereço', "{ semModoNaUrl_(); sess(CH_AUTO_FEITO, '1'); location.href = o.url; }", "{ sess(CH_AUTO_FEITO, '1'); location.href = o.url; }"],
    ['M1 · a aba não fica marcada', "{ semModoNaUrl_(); sess(CH_AUTO_FEITO, '1'); location.href = o.url; }", "{ semModoNaUrl_(); location.href = o.url; }"],
    ['M1 · a marca da aba é ignorada', "!filaDe_(o) && !sess(CH_AUTO_FEITO)) { TELA.auto", "!filaDe_(o)) { TELA.auto"],
    ['M3 · a volta do envio perde o `modo=galpao`', "juntaParam(voltaDaFicha() || ('?org=' + encodeURIComponent(org.id)), 'modo=galpao')", "(voltaDaFicha() || ('?org=' + encodeURIComponent(org.id)))"],
    ['m1 · «teste» volta a valer como pedaço de palavra', "return /\\bteste\\b/.test(semAcento(n)); });", "return /teste/.test(semAcento(n)); });"],
    ['m5 · a demonstração fala em «organização oficial»', "return o && o.ambiente === 'demonstracao' ? TARJA_DEMO_TXT : TARJA_TXT; }", "return TARJA_TXT; }"],
    ['m6 · o «Lembrar» não diz o que guarda', "Marcado, este aparelho guarda a porta que você tocar e mostra «Continuar» nela da próxima vez.", "Marcado, este aparelho mostra «Continuar» da próxima vez."],
    ['m3 · a tarja não é medida ao girar', "window.addEventListener('resize', function(){ pintarTarja_(); });", "window.addEventListener('resize', function(){ });"]
  ];
  let ruim = 0;
  console.log('\n── mutantes ──');
  if (arg) console.log('  (arquivo de fora: os mutantes só rodam sobre `unica/index.html`)');
  else for (const [nome, de, para] of M) {
    const n = indexTxt.split(de).length - 1;
    if (n !== 1) { console.log('  🔴 o mutante «' + nome + '» NÃO aplicou (' + n + ' ocorrências)'); ruim++; continue; }
    let r; try { r = await roda(indexTxt.replace(de, () => para)); } catch (e) { r = { falhas: 1 }; }
    const v = r.falhas > 0; if (!v) ruim++;
    console.log('  ' + (v ? '✅ vermelho ' : '❌ SOBREVIVEU') + ' · ' + nome + ' (' + r.falhas + ' ❌)');
  }
  const total = base.falhas + ruim;
  console.log('\n' + (total ? '🔴 ' + base.falhas + ' falha(s), ' + ruim + ' mutante(s) vivo(s)' : '🟢 lançadora: o conserto r1 da escolha e da tarja (fila, lista antiga, Voltar, volta do envio, menores) verde'));
  process.exit(total ? 1 : 0);
})();
