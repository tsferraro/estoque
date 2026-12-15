/* PORTÃO DA LANÇADORA · CONSERTOS DA CRÍTICA r1 DO ENVIO POR TRÁS (15/12/2026; H10-1174 e H10-1175).
 *   node scripts/teste-conserto-r1.js [outro-index.html]      (sai 0 se verde)
 *   G1 · «Sair» (ou trocar de organização) com o envio em curso: a resposta atrasada não traz de volta o que o aparelho esqueceu.
 *   G2 · a planilha aceitou o gesto e não gravou o que a pessoa digitou (operação que outro aparelho já fechou, valor de quem não informa preço, data trocada): «1 para conferir», nunca «em dia».
 *   G3 · «descartar» só afirma «não vai para a planilha» quando se sabe; sem saber, diz que pode já estar lá e confere na planilha (consulta que não grava).
 *   M1 · valor e pagamento seguem a PESSOA escolhida em «Quem está lançando», não a conta Google do tablet (a regra do app completo e a da gravação).
 *   M2 · «não deu · tentar» diz o motivo em uma linha e o que acontece a seguir; da 2ª falha seguida em diante oferece a página de envio.
 *   M3 · «Atualizar agora», na ficha do lote, usa o envio por trás e fica na ficha; a página de envio é só a reserva.
 *   menores · o valor que trava o «Guardar» fica à vista; o toque com outra janela enviando responde; a rede que cai no meio aparece; o QR leva o nome de hoje da organização.
 *   A1 · (crítica r2) aparelho sem espaço: a resposta que não coube conta como falha, com motivo e espera; e nenhum caminho abre mais de um quadro a cada 30 s sem a pessoa tocar ou guardar.
 *   A2 · (crítica r2) a pessoa sai numa aba: a outra para o envio e volta à entrada; não sai sozinha para a página do Google.
 *   A3 · (crítica r2) fechamento com uma ida anterior sem resposta: a planilha tem outro peso, e a tela não afirma que o daqui não entrou (pode ter entrado e sido corrigido).
 * JavaScript REAL da página (vm, DOM de mentira, relógio andado à mão), dados SINTÉTICOS. Cada item tem mutantes: o defeito de volta deixa o portão vermelho. */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const ORG = 'org-teste-a', ORG_B = 'org-teste-b', MIN = 60000;
const CAD = x => Object.assign({ etapas: [{ id: 'SEC', nome: 'Secagem', tipo: 'Beneficiamento', cad: [] }], ord: { REC: 1, SEC: 3 }, operadores: [['OP-1', 'Pessoa Teste']], lotes: [], comunidades: [['C1', 'Comunidade Teste']],
  familias: [['F1', 'Família Teste', 'C1']], materias: [['Produto Teste', 'Cadeia Teste']], geradoEm: new Date().toISOString(), fichas: {} }, x || {});
const item = (tok, x) => Object.assign({ token: tok, tipo: 'receber', org: ORG, estado: 'guardado', quando: new Date().toISOString(), payload: { operador: 'Pessoa Teste', comunidade: 'C1', produto: 'Produto Teste', itens: [{ familia: 'F1', nome: 'Família Teste', kg: 10 }] } }, x || {});
const fechar = (tok, x) => Object.assign({ token: tok, tipo: 'fechar', org: ORG, estado: 'guardado', envios: 0, quando: new Date().toISOString(), payload: { operador: 'Pessoa Teste', codigo: 'SEC-20261214-001', etapa: 'SEC', etapaNome: 'Secagem', pesoSaida: 45 } }, x || {});
const loja = (fila, x, cads) => Object.assign({ lu_lista_porteiro_v1: JSON.stringify({ orgs: [{ id: ORG, nome: 'Organização Teste A', grupo: 'producao' }, { id: ORG_B, nome: 'Organização Teste B', grupo: 'producao' }], em: new Date().toISOString(), quem: 'org' }), lu_lista_min_v1: JSON.stringify('2026-11-27T18:41:00Z'),
  estoque_offline_v1: JSON.stringify({ fila, cadastros: cads || { [ORG]: CAD() }, operador: { [ORG]: 'Pessoa Teste' }, orgOffline: ORG, recebidas: [ORG] }), lu_sync_ok: JSON.stringify({ [ORG]: Date.now(), [ORG_B]: Date.now() }) }, x || {});
const abreCom = js => async o => { const P = pagina(js, Object.assign({ semLista: true, onLine: true, search: '?org=' + ORG + '&modo=galpao' }, o)); await P.pronto();
  P.db = () => JSON.parse(P.loja.estoque_offline_v1 || '{"fila":[],"cadastros":{}}'); P.it = t => P.db().fila.find(i => i.token === t) || {}; P.est = t => P.it(t).estado;
  P.frase = () => P.run("(function(){ var e = estadoSync_(); return e.html.replace(/<[^>]+>/g, ''); })()"); P.toast = () => String(P.el('toast').textContent); P.tela = () => String(P.el('app').innerHTML); return P; };
const certo = (t, x) => Object.assign({ token: t, tipo: 'receber', ok: true, codigos: ['REC-20261215-001'] }, x || {});
const ENC = P => { const q = P.quadro(); q.diz({ tipo: 'pronto' }); return q; };
const fim = (q, rs, cad) => { q.diz({ tipo: 'itens', resultados: rs }); q.diz({ tipo: 'fim', cadastros: cad === undefined ? CAD() : cad, erro: '' }); };
const NOME = /Família Teste|Comunidade Teste/;

async function roda(txt, so) {
  let falhas = 0; const log = [], abre = abreCom(jsDe(txt));
  const ok = (c, m) => { if (!c) falhas++; log.push((c ? '  ✅ ' : '  ❌ ') + m); };
  const eq = (m, a, b) => { const v = JSON.stringify(a) === JSON.stringify(b); ok(v, m + (v ? '' : ' → ' + JSON.stringify(a))); };
  const sec = async (n, f) => { if (so && n !== so) return; try { await f(); } catch (e) { ok(false, n + ' → estourou: ' + e.message); } };
  const guardadoNoAparelho = P => Object.keys(P.loja).some(k => NOME.test(P.loja[k]));
  const sai = async P => { P.run('sairDoAparelho()'); await P.pronto(); };
  await sec('G1', async () => {
    const V = { lu_sync_ok: JSON.stringify({ [ORG]: Date.now() - 11 * MIN }) };
    const P = await abre({ loja: loja([], V) }); const q = ENC(P); const antes = [P.quadros().length, guardadoNoAparelho(P)];
    await sai(P); const naHora = [P.quadros().length, guardadoNoAparelho(P), P.run('SYNC.n'), 'lu_sync_vez' in P.loja, 'lu_sync_ok' in P.loja];
    fim(q, []); P.avanca(3 * MIN);
    eq('G1 · sair com o envio em curso: o quadro sai na hora e a resposta atrasada não traz os nomes de volta', [antes, naHora, guardadoNoAparelho(P), P.quadros().length], [[1, true], [0, false, '', false, false], false, 0]);
    const F = await abre({ confirm: m => !/Enviar agora/.test(m), loja: loja([item('tk-1')]) }); const f = ENC(F); f.diz({ tipo: 'item', feitos: 1, de: 1, resultado: certo('tk-1') }); await sai(F); fim(f, [certo('tk-1')]);
    eq('G1 · sair mantendo um guardado: o lançamento continua no aparelho, os cadastros não voltam', [F.est('tk-1'), Object.keys(F.db().cadastros)], ['guardado', []]);
    /* outra aba saiu: esta ainda tem o quadro, e a resposta chega */
    const O = await abre({ loja: loja([item('tk-1')]) }); const o = ENC(O); O.loja.estoque_offline_v1 = JSON.stringify({ fila: [item('tk-1')], cadastros: {}, operador: {} }); delete O.loja.lu_sync_ok; fim(o, [certo('tk-1')]);
    eq('G1 · outra aba saiu no meio: o lançamento vira «na planilha», os cadastros não voltam e a hora do «em dia» também não', [O.est('tk-1'), Object.keys(O.db().cadastros), 'lu_sync_ok' in O.loja], ['enviado', [], false]);
    const Z = await abre({ loja: loja([], V) }); const z = ENC(Z); delete Z.loja.estoque_offline_v1; fim(z, []); eq('G1 · outra aba saiu e não sobrou nada: a resposta não recria o banco do aparelho', 'estoque_offline_v1' in Z.loja, false);
    /* a resposta que espera a pessoa sair do formulário */
    const R = await abre({ loja: loja([], V) }); const r = ENC(R); R.run("TELA = { nome:'receber', form:{ comunidade:'C1', produto:'Produto Teste', itens:[], obs:'', busca:'' } }; render();"); fim(r, []);
    const esperando = 'lu_retorno_guardado' in R.loja; await sai(R); eq('G1 · sair com resposta esperando o formulário: ela também é esquecida', [esperando, guardadoNoAparelho(R), R.run('RETORNO_MEM')], [true, false, null]);
    const S = await abre({ loja: loja([], V) }); const s = ENC(S); S.run("TELA = { nome:'receber', form:{ comunidade:'C1', produto:'Produto Teste', itens:[], obs:'', busca:'' } }; render();"); delete S.loja.estoque_offline_v1; fim(s, []);
    eq('G1 · outra aba saiu e esta está num formulário: os nomes não ficam nem na resposta guardada', guardadoNoAparelho(S), false);
    const X = await abre({ loja: loja([item('tk-1')]) }); X.run('RETORNO_MEM = { aba:ABA, em:Date.now(), r:{ org:' + JSON.stringify(ORG) + ', resultados:[' + JSON.stringify(certo('tk-1')) + '], cadastros:' + JSON.stringify(CAD()) + ', quando:new Date().toISOString() } }'); X.loja.estoque_offline_v1 = JSON.stringify({ fila: [item('tk-1')], cadastros: {}, operador: {} }); X.run('entregarGuardado_(true)');
    eq('G1 · resposta que esperava na memória, entregue depois de outra aba sair: marca o lançamento e não traz os cadastros', [X.est('tk-1'), Object.keys(X.db().cadastros)], ['enviado', []]);
    /* trocar de organização no meio: a resposta é da organização que pediu; a do aparelho não muda, e a falha de uma não vira falha da outra */
    const T = await abre({ loja: loja([item('tk-1')], null, { [ORG]: CAD(), [ORG_B]: CAD({ familias: [['F9', 'Outra', 'C1']] }) }) }); const t = ENC(T); T.run("mudar(function(d){ d.orgOffline = 'org-teste-b'; }); render();"); fim(t, [certo('tk-1')], CAD({ familias: [['F2', 'Nova', 'C1']] }));
    eq('G1 · trocar de organização no meio: os cadastros entram na que pediu, a outra não é tocada, a do aparelho não muda', [T.est('tk-1'), T.db().cadastros[ORG].familias[0][1], T.db().cadastros[ORG_B].familias[0][1], T.db().orgOffline], ['enviado', 'Nova', 'Outra', ORG_B]);
    const U = await abre({ loja: loja([item('tk-1')], null, { [ORG]: CAD(), [ORG_B]: CAD() }) }); const u = ENC(U); U.run("mudar(function(d){ d.orgOffline = 'org-teste-b'; }); TELA = { nome:'receber', form:{ comunidade:'C1', produto:'Produto Teste', itens:[], obs:'', busca:'' } }; render();"); u.diz({ tipo: 'erro', erro: 'x' });
    ok(!/não deu/.test(U.frase()), 'G1 · a falha do envio de uma organização não aparece como falha da outra (' + U.frase() + ')');
  });
  await sec('G2', async () => {
    const ja = t => ({ token: t, tipo: 'fechar', ok: true, repetido: true, jaFechada: true, codigo: 'SEC-20261214-001', codigos: ['SEC-20261214-001'], mensagem: 'já estava fechada — confira o peso no app', avisos: [] });
    const P = await abre({ loja: loja([fechar('tk-f')]) }); P.run("FEITO = { token:'tk-f', tipo:'fechar', txt:'Fechar Secagem · 45 kg', form:{} }; render();"); const ver0 = /Guardado ✓/.test(P.tela()); fim(ENC(P), [ja('tk-f')]);
    eq('G2 · operação que outro aparelho já fechou: a linha diz «1 para conferir · veja na lista», nunca «em dia», e o «Guardado ✓» sai', [P.frase(), ver0, /Guardado ✓/.test(P.tela())], ['1 para conferir · veja na lista', true, false]);
    ok(/1 fechamento não entrou: a operação já estava fechada/.test(P.toast()), 'G2 · o aviso flutuante diz que o fechamento não entrou (' + P.toast() + ')');
    const li = P.run("(function(){ var f = ler().fila; return linhaFila(f[0], f, 'America/Sao_Paulo'); })()");
    ok(/45 kg\) não entrou/.test(li) && /já estava fechada/.test(li) && /app completo/.test(li) && /Corrigir peso/.test(li) && /data-visto="tk-f"/.test(li) && /class="enviado alerta"/.test(li), 'G2 · a linha da lista diz o peso que não entrou, onde conferir, o que fazer, e tem «já conferi»');
    P.avanca(16 * MIN); P.ctx.navigator.onLine = false; eq('G2 · continua dizendo depois de 16 min e sem rede', P.frase(), '1 para conferir · sem rede'); P.ctx.navigator.onLine = true;
    P.run("jaConferi_('tk-f')"); const li2 = P.run("(function(){ var f = ler().fila; return linhaFila(f[0], f, 'America/Sao_Paulo'); })()");
    eq('G2 · «já conferi»: a linha volta ao normal e o lançamento continua na lista, com a mesma frase', [/conferir/.test(P.frase()), P.est('tk-f'), /não entrou/.test(li2), /data-visto|alerta/.test(li2)], [false, 'enviado', true, false]);
    const D = await abre({ loja: loja([item('a'), item('b'), item('c'), item('d')]) }); fim(ENC(D), [certo('a', { mensagem: 'gravado · REC-20261215-001 · com a data de hoje (a do aparelho não valia)' }), certo('b', { valorIgnorado: true, avisos: ['O peso entrou, mas o valor e o pagamento não foram gravados: quem está lançando não informa preço.'] }), certo('c'), { token: 'd', tipo: 'receber', ok: false, erro: 'Família não existe' }]);
    eq('G2 · data trocada e valor que não entrou também pedem conferência; o que entrou inteiro, não; o recusado segue à vista', D.frase(), '2 para conferir · 1 recusado · veja na lista');
    const T = await abre({ largura: 1280, altura: 900, loja: loja([fechar('tk-f')], null, { [ORG]: CAD({ lotes: [['REC-20261201-001', 'Produto Teste', 'REC', 100, 'Cadeia Teste', false]] }) }) }); fim(ENC(T), [ja('tk-f')], CAD({ lotes: [['REC-20261201-001', 'Produto Teste', 'REC', 100, 'Cadeia Teste', false]] }));
    ok(/Lançamentos deste aparelho<\/span><span class="b2-selos"><span class="b2-badge">1 para conferir<\/span>/.test(T.tela()), 'G2 · na tela larga, «Lançamentos deste aparelho» ganha o selo «1 para conferir»');
    T.run('verLista_()'); eq('G2 · «veja na lista» abre a lista na tela larga', T.run('B2.sel'), 'fila');
    const N = await abre({ largura: 1280, altura: 900, loja: loja([fechar('tk-f', { estado: 'enviado', alerta: true, enviadoEm: new Date().toISOString(), codigos: ['X'] })], null, { [ORG]: CAD({ lotes: [['REC-20261201-001', 'Produto Teste', 'REC', 100, 'Cadeia Teste', false]] }) }) });
    eq('G2 · abrir o app com algo para conferir: a tela larga já abre na lista', N.run('B2.sel'), 'fila');
    const velho = new Date(Date.now() - 40 * 864e5).toISOString(), L = await abre({ loja: loja([fechar('tk-v', { estado: 'enviado', alerta: true, enviadoEm: velho }), item('tk-ok', { estado: 'enviado', enviadoEm: velho }), item('tk-1')]) }); fim(ENC(L), [certo('tk-1')]);
    eq('G2 · o que falta conferir não sai sozinho da lista aos 30 dias; o resto sai', L.db().fila.map(i => i.token), ['tk-v', 'tk-1']);
    const W = await abre({ loja: loja([fechar('tk-f')]), hash: '#r=' + Buffer.from(JSON.stringify({ org: ORG, resultados: [ja('tk-f')], cadastros: CAD(), quando: new Date().toISOString() })).toString('base64url') });
    ok(/^0 na planilha · 1 fechamento não entrou/.test(W.toast()) && /1 para conferir/.test(W.frase()), 'G2 · a volta da página de envio também não conta como «na planilha» (' + W.toast() + ')');
  });
  await sec('G3', async () => {
    const AF = /não vai para a planilha/, PODE = /Pode ser que ele já tenha entrado na planilha/, av = { aviso: 'esperando a conta de quem lançou', envios: 0 }, AUTO = { estoque_auto_off: '1' };
    const clica = (P, t) => { const b = { dataset: { descartar: t }, onclick: null }, era = P.ctx.document.querySelectorAll; P.ctx.document.querySelectorAll = s => s === '[data-descartar]' ? [b] : []; P.run('ligarInicio()'); P.ctx.document.querySelectorAll = era; const n = P.confirmas.length; b.onclick({ stopPropagation() {} }); return P.confirmas.slice(n); };
    /* a resposta já está no aparelho, guardada por outra aba há menos de 15 min */
    const g = { aba: 'a1', em: Date.now(), r: { org: ORG, resultados: [certo('tk-1')], cadastros: CAD(), quando: new Date().toISOString() } };
    const A = await abre({ sessao: { lu_aba: 'a2' }, loja: loja([item('tk-1', av)], Object.assign({ lu_retorno_guardado: JSON.stringify(g) }, AUTO)) }); const ca = clica(A, 'tk-1');
    eq('G3 · a resposta guardada entra antes: o lançamento já estava na planilha, nada é perguntado nem descartado', [ca, A.est('tk-1'), /já está na planilha/.test(A.toast())], [[], 'enviado', true]);
    /* nunca foi: a frase de sempre */
    const B = await abre({ loja: loja([item('tk-1', av)], AUTO) }); const cb = clica(B, 'tk-1'); eq('G3 · nunca enviado: «não vai para a planilha», e sai', [cb.length, AF.test(cb[0]), B.db().fila.length], [1, true, 0]);
    /* foi e a resposta se perdeu */
    const perde = async conf => { const P = await abre({ confirm: conf, loja: loja([item('tk-1', av)]) }); ENC(P); P.avanca(121000); return P; };
    const C = await perde(() => true); const env = C.it('tk-1').envios, cc = clica(C, 'tk-1'), q = C.quadro();
    ok(env === 1 && cc.length === 1 && PODE.test(cc[0]) && !AF.test(cc[0]) && /Conferir na planilha/.test(cc[0]) && C.db().fila.length === 1, 'G3 · enviado e sem resposta: diz que pode já estar na planilha, oferece conferir, e nada sai (' + (cc[0] || '').slice(0, 60) + '…)');
    q.diz({ tipo: 'pronto' }); eq('G3 · conferir pergunta só por ele, pelo quadro invisível, sem navegar', [q.ouviu[0].m.tipo, q.ouviu[0].m.fila.map(i => i.token), C.nav.length, C.frase()], ['conferir', ['tk-1'], 0, '1 guardado · conferindo na planilha…']);
    eq('G3 · conferir não conta como envio', C.it('tk-1').envios, 1);
    q.diz({ tipo: 'conferido', token: 'tk-1', achei: 'sim', resultado: certo('tk-1', { repetido: true }) });
    eq('G3 · achou: o lançamento vira «na planilha» e o aviso diz', [C.est('tk-1'), C.quadros().length <= 1, /já está na planilha/.test(C.toast())], ['enviado', true, true]);
    /* não achou */
    const D = await perde(() => true); D.avanca(7 * MIN); D.run('pararEnvio_()'); D.run('SYNC.espera = Date.now() + 9e6'); D.run("mudar(function(d){ d.fila[0].envios = 1; d.fila[0].tentadoEm = Date.now() - 7 * 60000; })");
    clica(D, 'tk-1'); let d = D.quadro(); d.diz({ tipo: 'pronto' }); d.diz({ tipo: 'conferido', token: 'tk-1', achei: 'nao' });
    ok(D.est('tk-1') === 'guardado' && /não está na planilha/.test(D.run("(function(){ var f = ler().fila; return linhaFila(f[0], f, 'America/Sao_Paulo'); })()")), 'G3 · não achou: continua guardado e a linha diz que foi conferido');
    D.run('pararEnvio_()'); const cd = clica(D, 'tk-1'); eq('G3 · depois de conferido, «descartar» pode afirmar, e sai', [cd.length, AF.test(cd[0]), PODE.test(cd[0]), D.db().fila.length], [1, true, false, 0]);
    /* não achou, mas o envio foi agora: o Google ainda pode estar gravando */
    const E = await perde(() => true); clica(E, 'tk-1'); let e = E.quadro(); e.diz({ tipo: 'pronto' }); e.diz({ tipo: 'conferido', token: 'tk-1', achei: 'nao' });
    ok(!E.it('tk-1').conferidoEm && /alguns minutos/.test(E.toast()), 'G3 · não achou, mas o envio foi há pouco: não afirma; pede para conferir de novo (' + E.toast() + ')');
    /* a consulta não sabe, ou cai */
    const F = await perde(() => true); clica(F, 'tk-1'); let f = F.quadro(); f.diz({ tipo: 'pronto' }); f.diz({ tipo: 'conferido', token: 'tk-1', achei: 'nao-sei' }); ok(F.db().fila.length === 1 && /App completo/.test(F.toast()) && !F.it('tk-1').conferidoEm, 'G3 · a planilha não tem como dizer: nada sai, e o aviso manda conferir no App completo');
    const G = await perde(() => true); clica(G, 'tk-1'); G.quadro().diz({ tipo: 'pronto' }); G.avanca(45000); ok(G.run('SYNC.conferir') === '' && /App completo/.test(G.toast()), 'G3 · sem resposta da consulta em 40 s: para e diz');
    /* cancela a conferência e descarta assim mesmo */
    const H = await perde((m, n) => !/Conferir na planilha/.test(m)); const ch = clica(H, 'tk-1'); eq('G3 · sem conferir: a 2ª pergunta também não afirma; «OK» nela descarta', [ch.length, PODE.test(ch[1]), AF.test(ch.join(' ')), H.db().fila.length], [2, true, false, 0]);
    const I = await perde(() => false); const ci = clica(I, 'tk-1'); eq('G3 · cancelar as duas: nada sai', [ci.length, I.db().fila.length], [2, 1]);
    const J = await perde(() => true); J.ctx.navigator.onLine = false; const cj = clica(J, 'tk-1'); ok(cj.length === 1 && PODE.test(cj[0]) && !AF.test(cj[0]) && /App completo/.test(cj[0]), 'G3 · sem rede não há como conferir aqui: uma pergunta só, que diz onde conferir');
    /* a resposta que prova que não gravou volta a dar certeza; uma tentativa perdida antes dela, não */
    const K = await abre({ loja: loja([item('tk-1', av)]) }); fim(ENC(K), [{ token: 'tk-1', tipo: 'receber', ok: false, erro: 'Família não existe' }]); const ke = K.it('tk-1').envios, ck = clica(K, 'tk-1'); eq('G3 · recusado pela planilha: pode afirmar', [ke, AF.test(ck[0])], [0, true]);
    const L = await perde(() => true); L.run("sincronizar_('toque')"); fim(ENC(L), [{ token: 'tk-1', tipo: 'receber', ok: false, pendente: true, identidade: true, mensagem: 'esperando a conta' }]); const cl = clica(L, 'tk-1'); eq('G3 · uma tentativa perdida antes da resposta «não gravei»: segue sem afirmar', [L.it('tk-1').envios, PODE.test(cl[0]), AF.test(cl[0])], [1, true, false]);
    const M = await abre({ loja: loja([item('tk-1', av)]) }); ENC(M).diz({ tipo: 'erro', erro: 'x' }); eq('G3 · o servidor recusou o pedido antes de gravar qualquer um: a tentativa não conta', M.it('tk-1').envios, 0);
    const N = await abre({ loja: loja([item('tk-1', av)]) }); N.avanca(25001); N.run("sincronizar_('toque')"); eq('G3 · a página de envio também conta como tentativa', [N.nav.length, N.it('tk-1').envios], [1, 1]);
    const O = await abre({ loja: loja([item('tk-1', { aviso: 'x' })], AUTO) }); const co = clica(O, 'tk-1'); ok(PODE.test(co[0]) && !AF.test(co[0]), 'G3 · lançamento guardado por uma versão anterior (sem a conta de envios): não afirma');
  });
  await sec('G3', async () => {
    const A = await abre({ loja: loja([item('tk-1', { envios: 1, tentadoEm: 1, aviso: 'sem resposta' })], { estoque_auto_off: '1' }) }); const a = A.frase(); A.run("mudar(function(d){ d.fila[0].aviso = ''; d.fila[0].envios = 0; }); ''");
    const B = await abre({ loja: loja([item('tk-1', { envios: 1, tentadoEm: 1 })], { estoque_auto_off: '1' }) });
    eq('G3 · a linha de estado também não afirma que o lançamento enviado e sem resposta está fora da planilha; o nunca enviado, sim', [B.frase(), A.frase()], ['1 guardado · a planilha ainda não confirmou', '1 guardado · ainda não está na planilha']);
    const C = await abre({ loja: loja([item('tk-1', { envios: 1, tentadoEm: 1, transitorio: true, aviso: 'x' })], { estoque_auto_off: '1' }) }); C.run("conferir_(ler().fila[0])"); ENC(C).diz({ tipo: 'conferido', token: 'tk-1', achei: 'sim', resultado: certo('tk-1') });
    const f1 = C.frase(), n1 = C.quadros().length; delete C.loja.estoque_auto_off; C.avanca(MIN + 1000); const n2 = C.quadros().length; if (n2) fim(ENC(C), []);
    eq('G3 · achou na planilha, mas os cadastros ainda não têm o lote: não diz «em dia», e os busca no minuto seguinte, uma vez só', [/em dia/.test(f1), n1, n2, /em dia/.test(C.frase()), C.quadros().length], [false, 0, 1, true, 0]);
  });
  await sec('M1', async () => {
    const GENTE = [['OP-1', 'Pessoa Um', false], ['OP-2', 'Pessoa Dois', true]], F = { itens: [{ familia: 'F1', nome: 'Família Teste', kg: '10' }], busca: '', comunidade: 'C1', produto: 'Produto Teste' };
    const abreR = async (eu, op, gente, x) => { const l = loja([], { estoque_auto_off: '1' }, { [ORG]: CAD({ eu, operadores: gente || GENTE }) }), b = JSON.parse(l.estoque_offline_v1); b.operador = op ? { [ORG]: op } : {}; l.estoque_offline_v1 = JSON.stringify(b);
      const P = await abre({ loja: l }); P.el('sel-op').value = op || ''; P.run("TELA = { nome:'receber', form:Object.assign(" + JSON.stringify(F) + ", " + JSON.stringify(x || {}) + ") }; render();"); return P; };
    const bloco = P => /id="btn-valor"/.test(P.tela()), troca = (P, op) => { P.el('sel-op').value = op; P.el('sel-op').onchange(); };
    const A = await abreR({ operador: '', veReais: false }, 'OP-2', null, { unit: '4,50', pagto: 'A pagar' }); const vA = bloco(A); A.run('guardar();'); const p = A.db().fila[0].payload;
    eq('M1 · conta do ponto, sem pessoa ligada, e quem lança informa preço: o bloco aparece e o valor vai', [vA, p.valorUnitario, p.statusPagamento], [true, 4.5, 'A pagar']);
    const B = await abreR({ operador: 'OP-2', veReais: true }, 'OP-1', null, { unit: '4,50', pagto: 'Pago' }); const vB = bloco(B), tot = String(B.el('total').textContent), tb = B.tela(); B.run('guardar();'); const pb = B.db().fila[0].payload;
    eq('M1 · o inverso: a conta vê preço, quem lança não informa: sem bloco, sem R$ no total e nada vai calado', [vB, /R\$/.test(tot), /Pessoa Um não informa preço: o valor não vai/.test(tb), 'valorUnitario' in pb, 'statusPagamento' in pb], [false, false, true, false, false]);
    const C = await abreR({ operador: '', veReais: false }, 'OP-1'); const c1 = bloco(C); troca(C, 'OP-2'); const c2 = bloco(C); troca(C, 'OP-1'); eq('M1 · trocar a pessoa mostra e esconde o bloco na hora', [c1, c2, bloco(C), C.db().operador[ORG]], [false, true, false, 'OP-1']);
    const D = await abreR({ operador: 'OP-2', veReais: true }, 'OP-1', null, { unit: 'abc' }); D.run('atualizarGuardar()'); eq('M1 · valor escondido que não é número não trava o «Guardar»', [D.el('btn-guardar').disabled, (D.run('guardar();'), D.db().fila.length)], [false, 1]);
    const velho = [['OP-1', 'Pessoa Um'], ['OP-2', 'Pessoa Dois']]; const E = await abreR({ operador: 'OP-2', veReais: true }, 'OP-2', velho), G = await abreR({ operador: 'OP-2', veReais: true }, 'OP-1', velho), H = await abreR({ operador: 'OP-1' }, 'OP-1', velho);
    eq('M1 · cadastro sem a resposta por pessoa: vale a da conta, e só para a pessoa da conta', [bloco(E), bloco(G), bloco(H)], [true, false, false]);
    eq('M1 · ninguém escolhido: sem bloco', bloco(await abreR({ operador: '', veReais: false }, '')), false);
  });
  await sec('M2', async () => {
    const txtDe = P => P.run("motivoHtml_().replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' ').trim()"), falha = async (m, f) => { const P = await abre({ loja: loja([item('tk-1')]) }); const q = ENC(P); if (f) f(q, P); else q.diz(m); return P; };
    const A = await falha({ tipo: 'erro', erro: 'Este envio tem lançamentos demais (301). Envie pela lançadora em partes menores.' });
    eq('M2 · o servidor recusou o envio inteiro: a frase curta continua, e a linha de baixo traz o motivo dele e a hora da próxima', [A.frase(), /^Este envio tem lançamentos demais \(301\)\. Envie pela lançadora em partes menores\. Vai de novo sozinho às \d\dh\d\d\.$/.test(txtDe(A)), /não deu|lançamentos demais/.test(A.tela())], ['1 guardado · não deu · tentar', true, true]);
    ok(!A.el('sync-motivo').hidden && /lançamentos demais/.test(A.el('sync-motivo').innerHTML), 'M2 · a linha do motivo está à vista, logo abaixo do estado');
    const casos = [['NetworkError: Connection failure due to HTTP 0', 'A conexão caiu no meio'], ['Exceeded maximum execution time', 'A planilha demorou a responder'], ['Service invoked too many times for one day', 'O Google está com pedidos demais agora'], ['You do not have permission to call openById', 'A conta Google aberta não tem acesso a esta planilha'], ["TypeError: Cannot read properties of undefined (reading 'x')", 'A planilha não respondeu como devia'], ['<b>x</b>', 'A planilha não respondeu como devia'], ['', 'A planilha não respondeu como devia']];
    const deu = []; for (const [e] of casos) deu.push(txtDe(await falha({ tipo: 'erro', erro: e })).split('. ')[0]); eq('M2 · erro do Google vira português de gente, sem código nem inglês', deu, casos.map(c => c[1]));
    eq('M2 · calou no meio (2 min): diz que demorou', txtDe(await falha(null, (q, P) => P.avanca(2 * MIN + 1000))).split('. ')[0], 'A planilha demorou a responder');
    eq('M2 · um lançamento ficou sem resposta: o motivo é o dele', txtDe(await falha(null, q => fim(q, [{ token: 'tk-1', ok: false, pendente: true, semResposta: true, erro: 'NetworkError: HTTP 0' }]))).split('. ')[0], 'A conexão caiu no meio');
    eq('M2 · os lançamentos entraram e só os cadastros não vieram: diz isso', txtDe(await falha(null, q => { q.diz({ tipo: 'itens', resultados: [certo('tk-1')] }); q.diz({ tipo: 'fim', cadastros: null, erro: 'Exceeded maximum execution time' }); })).split('. ')[0], 'Os cadastros novos não vieram: a planilha demorou a responder');
    const B = await falha({ tipo: 'erro', erro: 'x' }), b1 = /data-paginaenvio/.test(B.run('motivoHtml_()')); B.run("sincronizar_('toque')"); ENC(B).diz({ tipo: 'erro', erro: 'x' }); const b2 = /data-paginaenvio/.test(B.run('motivoHtml_()')), antes = B.nav.length; B.run("sincronizar_('toque')"); const porTras = [B.quadros().length, B.nav.length - antes];
    eq('M2 · na 1ª falha, só a linha; da 2ª em diante, o botão da página de envio; «tentar» continua por trás', [b1, b2, porTras], [false, true, [1, 0]]);
    B.quadro().diz({ tipo: 'pronto' }); fim(B.quadro(), [certo('tk-1')]); eq('M2 · deu certo: o motivo some', [txtDe(B), B.el('sync-motivo').hidden], ['', true]);
    const C = await falha({ tipo: 'erro', erro: 'x' }); C.run("sincronizar_('toque')"); ENC(C).diz({ tipo: 'erro', erro: 'x' }); C.run('paginaDeEnvio_()'); ok(/modo=sincronizar#f=/.test(C.nav[C.nav.length - 1] || ''), 'M2 · o botão abre a página de envio, com a fila');
    const D = await falha({ tipo: 'erro', erro: 'x' }); D.loja.estoque_auto_off = '1'; ok(!/sozinho/.test(txtDe(D)), 'M2 · com o envio automático desligado, não promete ir sozinho (' + txtDe(D) + ')');
  });
  await sec('M3', async () => {
    const ficha = async (o, orgF) => { const c = CAD({ lotes: [], fichas: { 'SEC-20261214-001': ['Produto Teste', 'SEC', 'Disponível', '2026-12-14', 45, 45, [], [], [], 0] } });
      const P = await abre(Object.assign({ loja: loja([], { lu_sync_ok: JSON.stringify({ [ORG]: Date.now(), [ORG_B]: Date.now() }) }, { [ORG]: c, [ORG_B]: c }) }, o)); P.run("TELA = { nome:'ficha', org:" + JSON.stringify(orgF || ORG) + ", lote:'SEC-20261214-001', via:'estoque' }; render();"); P.n0 = P.nav.length; return P; };
    const P = await ficha(); const a0 = /id="btn-atualizar">Atualizar agora</.test(P.tela()); P.el('btn-atualizar').onclick();
    eq('M3 · «Atualizar agora» não sai da página: abre o envio por trás e o botão diz «Atualizando…»', [a0, P.nav.length - P.n0, P.quadros().length, P.el('btn-atualizar').disabled, P.el('btn-atualizar').textContent], [true, 0, 1, true, 'Atualizando…']);
    const q = ENC(P), novo = CAD({ fichas: { 'SEC-20261214-001': ['Produto Teste', 'SEC', 'Disponível', '2026-12-14', 45, 12, [], [], [], 33] } }); fim(q, [], novo);
    eq('M3 · chegou: continua na ficha, já com o número novo, e o botão volta', [P.run('TELA.nome'), /id="ficha-saldo">12 kg/.test(P.tela()), /id="btn-atualizar">Atualizar agora</.test(P.tela())], ['ficha', true, true]);
    const F = await ficha(); F.el('btn-atualizar').onclick(); ENC(F).diz({ tipo: 'erro', erro: 'NetworkError: HTTP 0' }); eq('M3 · não deu: fica na ficha e o aviso diz o motivo', [F.run('TELA.nome'), /Não deu para atualizar\. A conexão caiu no meio/.test(F.toast()), F.nav.length - F.n0], ['ficha', true, 0]);
    const M = await ficha(); M.run('SYNC.mudo = true'); M.el('btn-atualizar').onclick(); ok(/modo=sincronizar#f=/.test(M.nav[M.nav.length - 1] || '') && !M.quadros().length, 'M3 · o navegador não deixa enviar por trás: a página de envio é a reserva');
    const O = await ficha(null, ORG_B); O.el('btn-atualizar').onclick(); ok(O.quadros().length === 1 && O.run('SYNC.org') === ORG_B, 'M3 · a ficha de outra organização do aparelho atualiza a dela, não a do aparelho'); fim(ENC(O), []); eq('M3 · e a do aparelho não muda', O.db().orgOffline, ORG);
  });
  await sec('menores', async () => {
    const V = await abre({ loja: loja([], null, { [ORG]: CAD({ eu: { operador: 'OP-1', veReais: true } }) }) }); V.run("mudar(function(d){ d.operador['" + ORG + "'] = 'OP-1'; }); TELA = { nome:'receber', form:{ itens:[{ familia:'F1', nome:'Família Teste', kg:'10' }], busca:'', comunidade:'C1', produto:'Produto Teste', unit:'abc' } }; render();");
    const btn = V.el('btn-valor'); btn.getAttribute = () => 'true'; btn.onclick(); const preso = /id="rc-unit"/.test(V.tela()); V.run("TELA.form.unit = '4,50'"); btn.onclick(); eq('menores · valor que não é número não deixa fechar o bloco; valor certo deixa', [preso, /id="rc-unit"/.test(V.tela())], [true, false]);
    const O = await abre({ loja: loja([item('tk-1')], { lu_sync_vez: JSON.stringify({ aba: 'outra', ate: Date.now() + 100000 }) }) }); O.run("sincronizar_('toque')"); eq('menores · toque com outra janela enviando: diz isso, e não abre outro envio', [O.quadros().length, /^Outra janela da lançadora está enviando/.test(O.toast())], [0, true]);
    const R = await abre({ loja: loja([item('tk-1')]) }); ENC(R); const antes = R.frase(); R.ctx.navigator.onLine = false; eq('menores · a rede cai no meio do envio: a linha diz «sem rede»', [antes, R.frase()], ['1 guardado · sincronizando…', '1 guardado · sem rede']);
    const Q = await abre({ loja: loja([]) }), qr = x => Q.run("(function(){ var o = Object.assign({}, achaOrg('" + ORG + "')), v = ORGS; o.orgApp = 'org-nova'; o.apelidos = " + JSON.stringify(x) + "; ORGS = [o]; var l = linkQrLote_(o, 'REC-1'), r = [l.split('?')[1], (achaOrg(interpretarQR(l).org) || {}).id]; ORGS = v; return r; })()");
    eq('menores · o QR leva o nome de hoje da organização, e a lançadora o reconhece; nome que ela não reconhece não vai ao papel', [qr(['org-nova']), qr([])], [['org=org-nova&lote=REC-1', ORG], ['org=' + ORG + '&lote=REC-1', ORG]]);
  });
  await sec('A1', async () => {
    const velho = x => { const l = loja([], x), b = JSON.parse(l.estoque_offline_v1); b.cadVelho = { [ORG]: true }; l.estoque_offline_v1 = JSON.stringify(b); return l; };
    const cheio = P => P.run("(function(){ var s = localStorage.setItem; localStorage.setItem = function(k, v){ if (k === 'estoque_offline_v1') throw new Error('QuotaExceededError'); return s.call(localStorage, k, v); }; })()");
    /* 5 minutos de relógio, segundo a segundo; a planilha responde na hora a cada quadro. Devolve quando (em s) cada quadro abriu e quantos havia por vez */
    const cinco = (P, cada, resp) => { const em = []; const ve = s => { for (let k = 0; k < 50 && P.quadro(); k++) { em.push(s); (resp || (q => fim(q, [])))(ENC(P)); } }; ve(0); for (let s = 1; s <= 300; s++) { P.avanca(1000); ve(s); if (cada) { cada(P, s); ve(s); } } return em; };
    const menor = em => em.slice(1).reduce((m, t, i) => Math.min(m, t - em[i]), 999);
    const A = await abre({ loja: velho() }); cheio(A); const a = cinco(A);
    eq('A1 · aparelho sem espaço com cadastro velho: 3 quadros em 5 min (espera de 1 e de 3 min), não um atrás do outro', a.length, 3);
    eq('A1 · e a tela diz por quê', [/não deu/.test(A.frase()), /^O aparelho está sem espaço para guardar a resposta\./.test(String(A.run('motivoHtml_()')))], [true, true]);
    const N = await abre({ loja: velho() }); const n = cinco(N); eq('A1 · com espaço: 1 quadro resolve, e «em dia»', [n.length, /em dia/.test(N.frase())], [1, true]);
    const mexe = P => { P.run("SYNC.espera = 0; render(); sincronizar_('tempo'); sincronizar_('abrir');"); P.evento('online'); };
    const R = await abre({ loja: velho() }); const r = cinco(R, mexe, q => q.diz({ tipo: 'erro', erro: 'x' })); ok(r.length <= 11 && r.length >= 8 && menor(r) >= 30, 'A1 · teto geral, com a rede indo e voltando, a tela redesenhada e tudo falhando a cada segundo: ' + r.length + ' quadros em 5 min, o menor intervalo ' + menor(r) + ' s');
    const C = await abre({ loja: velho() }); cheio(C); const c = cinco(C, mexe); ok(c.length <= 11 && menor(c) >= 30, 'A1 · o mesmo com o aparelho cheio: ' + c.length + ' quadros, o menor intervalo ' + menor(c) + ' s');
    const V = await abre({ loja: velho({ lu_sync_abriu: JSON.stringify(Date.now() - 5000) }) }); const v0 = V.quadros().length; V.avanca(24000); const v1 = V.quadros().length; V.avanca(2000); eq('A1 · a página recarregada também espera os 30 s, e vai sozinha quando eles passam', [v0, v1, V.quadros().length], [0, 0, 1]);
    const T = await abre({ loja: velho({ lu_sync_abriu: JSON.stringify(Date.now() - 5000) }) }); T.run("sincronizar_('toque')"); eq('A1 · o toque da pessoa não espera', T.quadros().length, 1);
    const G = await abre({ loja: loja([]) }); G.run("SYNC.abriu = Date.now() - 3000; mudar(function(d){ d.fila.push(" + JSON.stringify(item('tk-1')) + "); }); voltarGuardado_(ler().fila[0]);"); const g1 = G.quadros().length; fim(ENC(G), [certo('tk-1')]); G.run("mudar(function(d){ d.cadVelho = { '" + ORG + "': true }; }); render();"); eq('A1 · guardar um lançamento é gesto da pessoa: ele vai na hora, e só ele', [g1, G.quadros().length], [1, 0]);
    const F = await abre({ loja: velho({ lu_sync_abriu: JSON.stringify(Date.now() + 99 * MIN) }) }); eq('A1 · relógio do aparelho que voltou atrás não prende o envio', F.quadros().length, 1);
  });
  await sec('A2', async () => {
    const outraAba = (P, novo) => { const antes = P.loja.estoque_offline_v1; if (novo) P.loja.estoque_offline_v1 = JSON.stringify(novo); else delete P.loja.estoque_offline_v1; P.evento('storage', { key: 'estoque_offline_v1', oldValue: antes, newValue: novo ? JSON.stringify(novo) : null }); };
    const A = await abre({ loja: loja([item('tk-1')]) }); const q = ENC(A), n0 = A.nav.length; outraAba(A, { fila: [item('tk-1', { envios: 1 })], cadastros: {}, operador: {}, recebidas: [ORG] }); fim(q, [certo('tk-1')]); A.avanca(MIN);
    const foi = A.nav.slice(n0); eq('A2 · saiu na outra aba: o envio daqui para, a página volta à entrada e nunca vai ao Google; o guardado continua', [A.quadros().length, foi.length, foi.some(u => /script\.google|\?/.test(u)), A.est('tk-1'), guardadoNoAparelho(Object.assign({}, A, { loja: { x: JSON.stringify(A.db().cadastros) } }))], [0, 1, false, 'guardado', false]);
    const B = await abre({ loja: loja([]) }); const b0 = B.nav.length; outraAba(B, null); eq('A2 · saiu e não sobrou nada: idem', [B.nav.length - b0, /script\.google/.test(B.nav[b0] || '')], [1, false]);
    const C = await abre({ loja: loja([]) }); const c0 = C.nav.length, d = C.db(); d.fila.push(item('tk-2')); outraAba(C, d); d.cadastros[ORG_B] = CAD(); outraAba(C, d); d.cadastros[ORG] = CAD({ lotes: [] }); outraAba(C, d); eq('A2 · a outra aba guardou, recebeu outra organização ou atualizou os cadastros: esta não sai do lugar', C.nav.length - c0, 0);
  });
  await sec('A3', async () => {
    const ja = t => ({ token: t, tipo: 'fechar', ok: true, repetido: true, jaFechada: true, codigo: 'SEC-20261214-001', codigos: ['SEC-20261214-001'], mensagem: 'já estava fechada — confira o peso no app', avisos: [] });
    const lin = (P, t) => String(P.run("(function(){ var f = ler().fila; return linhaFila(f.filter(function(i){ return i.token === '" + t + "'; })[0], f, 'America/Sao_Paulo'); })()"));
    const P = await abre({ loja: loja([fechar('tk-a', { envios: 1, tentadoEm: 1 }), fechar('tk-b', { envios: 0 })]) }); fim(ENC(P), [ja('tk-a'), ja('tk-b')]); const a = lin(P, 'tk-a'), b = lin(P, 'tk-b');
    eq('A3 · ida anterior sem resposta: diz que a planilha tem outro peso e que o daqui pode ter entrado; nunca «não entrou»', [/a planilha tem outro peso nesta operação; o seu \(45 kg\) pode ter entrado e sido corrigido depois\. Confira no App completo/.test(a), /não entrou|Corrigir peso/.test(a)], [true, false]);
    ok(/o peso daqui \(45 kg\) não entrou/.test(b), 'A3 · primeira ida, respondida: continua afirmando que não entrou');
    eq('A3 · os dois seguem «para conferir», e o aviso separa um do outro', [P.frase(), /1 fechamento não entrou: a operação já estava fechada · 1 fechamento com outro peso na planilha/.test(P.toast())], ['2 para conferir · veja na lista', true]);
    const V = await abre({ loja: loja([fechar('tk-v', { envios: undefined })]) }); fim(ENC(V), [ja('tk-v')]); ok(/pode ter entrado/.test(lin(V, 'tk-v')), 'A3 · guardado por uma versão anterior (não se sabe se já foi): também não afirma');
    const R = await abre({ loja: loja([fechar('tk-r', { envios: 1, tentadoEm: 1 })]) }); R.run("marcarTentativa_([{ token:'tk-r' }]); aplicarRetorno_({ org:'" + ORG + "', resultados:[" + JSON.stringify(ja('tk-r')) + "], cadastros:null, quando:new Date().toISOString() }, false);"); ok(/pode ter entrado/.test(lin(R, 'tk-r')) && !/não entrou/.test(R.toast()) && /outro peso/.test(R.toast()), 'A3 · pela página de envio, a mesma coisa (' + R.toast() + ')');
  });
  /*SECOES*/
  return { falhas, log };
}
(async () => {
  const txt = fs.readFileSync(process.argv[2] || path.join(REPO, 'unica/index.html'), 'utf8'), base = await roda(txt);
  console.log(base.log.join('\n')); if (process.argv[2]) process.exit(base.falhas ? 1 : 0);
  const M = [
    ['G1', 'sair não para o envio', '  pararEnvio_();   /* conserto r1 · G1', '  /* conserto r1 · G1'],
    ['G1', 'a resposta traz os cadastros de quem já saiu', 'if (!aindaNoAparelho_(dbA, r.org)) r.cadastros = null;', ''],
    ['G1', 'os nomes ficam na resposta guardada para o formulário', 'if (cadastros && !aindaNoAparelho_(ler(), orgId)) cadastros = null;', ''],
    ['G1', 'a falha de uma organização aparece na outra', 'if (SYNC.falhou && SYNC.org === org.id)', 'if (SYNC.falhou)'],
    ['G2', 'o «para conferir» some da linha de estado', "var c = conf ?", "var c = false ?"],
    ['G2', 'o fechamento que não entrou conta como entrado', "it.alerta = !!res.jaFechada;", "it.alerta = false;"],
    ['G2', 'o valor que não entrou passa calado', "i.alerta || i.valorFora ||", "i.alerta ||"],
    ['G2', 'a lista não diz o peso que não entrou', "' kg) não entrou: a operação", "' kg): a operação"],
    ['G2', 'o que falta conferir sai sozinho aos 30 dias', " || aConferir_(i); });", "; });"],
    ['G3', 'a resposta guardada não entra antes de descartar', "  entregarGuardado_(true);                                         /* conserto r1 · G3", "  /* conserto r1 · G3"],
    ['G3', 'sem saber, volta a afirmar', "function semCerteza_(i){ return", "function semCerteza_(i){ return false &&"],
    ['G3', 'o envio por trás não conta a tentativa', "if (pend.length) marcarTentativa_(pend); }", "}"],
    ['G3', 'a página de envio não conta a tentativa', "marcarTentativa_(pend);\n  location.href", "location.href"],
    ['G3', 'qualquer resposta negativa dá certeza', "it.envios = Math.max(0, it.envios - 1)", "it.envios = 0"],
    ['G3', '«não achei» logo depois do envio vira certeza', "Date.now() - (Number(it.tentadoEm) || 0) > 6 * 60000", "true"],
    ['G3', 'conferir manda gravar', "p.tipo = 'conferir'", "p.tipo = 'enviar'"],
    ['M1', 'o bloco volta a olhar só a conta', "if (o && typeof o[2] === 'boolean') return o[2];", ""],
    ['M1', 'a resposta da conta vale para qualquer pessoa', "cad.eu.veReais === true && cad.eu.operador === op", "cad.eu.veReais === true"],
    ['M1', 'trocar a pessoa não repinta', "if (vePreco_(c, sop.value) !== via) redesenhar_(); else atualizarGuardar();", "atualizarGuardar();"],
    ['M1', 'valor de quem não informa preço aparece no total', "function precoDoForm_(f){ return vePrecoAgora_() ? precoDe_(f.unit) : ''; }", "function precoDoForm_(f){ return precoDe_(f.unit); }"],
    ['M2', 'o motivo do servidor se perde', "fimSync_(false, null, m.erro)", "fimSync_(false)"],
    ['M2', 'o erro do Google passa cru', "  if (/http|error|exception|[<>{}]/i.test(s) || !/[à-ú]/i.test(s) || s.length > 160) return 'a planilha não respondeu como devia';", ""],
    ['M2', 'nunca oferece a página de envio', "SYNC.falhas >= 2 ?", "false ?"],
    ['M2', 'promete ir sozinho com o automático desligado', "autoDesligado() ? ' Toque em", "false ? ' Toque em"],
    ['M3', '«Atualizar agora» volta a sair da página', "sincronizar_('toque', org);", "enviar(true);"],
    ['M3', 'a ficha não se redesenha quando a resposta chega', "|| TELA.nome === 'estoque' || TELA.nome === 'ficha') redesenhar_(); else pintarSync_();\n  if (!SYNC.n", "|| TELA.nome === 'estoque') redesenhar_(); else pintarSync_();\n  if (!SYNC.n"],
    ['M3', 'a ficha atualiza a organização errada', "org = daOrg || orgAtual()", "org = orgAtual()"],
    ['menores', 'o bloco fecha com valor que trava o «Guardar»', " || precoDoForm_(f) === null; render();", "; render();"],
    ['menores', 'o toque com outra janela enviando fica mudo', "if (toque) toast('Outra janela", "if (false) toast('Outra janela"],
    ['menores', 'sem rede continua «sincronizando»', "if (navigator.onLine && (SYNC.n || vezDeOutra_()))", "if (SYNC.n || vezDeOutra_())"],
    ['menores', 'o QR leva o nome antigo', "o.orgApp && achaOrg(o.orgApp) === o ? o.orgApp : o.id", "o.id"],
    ['G3', 'a linha de estado afirma o que não sabe', "pend.some(semCerteza_) ? 'a planilha ainda não confirmou' : ", ""],
    ['G3', '«em dia» com cadastro velho', "if (em && !velho && Date", "if (em && Date"],
    ['G3', 'cadastro velho espera 10 min', "SYNC.falhou || (db.cadVelho || {})[org.id] ||", "SYNC.falhou ||"],
    ['A1', 'a resposta que não coube não conta como falha', "falhaDeItem || !coube)", "falhaDeItem)"],
    ['A1', 'a espera de 30 s entre quadros some', "var falta = toque || SYNC.livre ? 0 : faltaParaAbrir_();", "var falta = 0;"],
    ['A1', 'a página recarregada esquece quando abriu o último', "Math.max(SYNC.abriu, Number(lsGet_(CH_ABRIU)) || 0)", "SYNC.abriu"],
    ['A1', 'quem guardou libera todos os envios seguintes', "SYNC.livre = false; lsSet_(CH_ABRIU", "lsSet_(CH_ABRIU"],
    ['A2', 'a outra aba segue como se nada fosse', "if (ev.key === CHAVE && saiuNoutraAba_(ev.oldValue)) {", "if (false) {"],
    ['A2', 'qualquer gravação da outra aba tira esta do lugar', "return !!velho && Object.keys(velho).some(function(id){ return !agora[id]; });", "return !!velho;"],
    ['A3', 'a dúvida se perde', "if (it.envios > 1) it.duvida = true;", ""],
    ['A3', 'a dúvida vale para todo fechamento', "if (it.envios > 1) it.duvida = true;", "it.duvida = true;"],
    ['A3', 'o aviso conta a dúvida como «não entrou»', "if (it.alerta && it.duvida) nDuv++; else if (it.alerta) nFech++;", "if (it.alerta) nFech++;"],
    /*MUTANTES*/
  ];
  let vivos = 0; console.log('\n── mutantes ──');
  for (const [so, nome, de, para] of M) { const n = txt.split(de).length - 1; if (n !== 1) { vivos++; console.log('  🔴 não aplicou (' + n + ') · ' + nome); continue; }
    const r = await roda(txt.replace(de, () => para), so); if (!r.falhas) vivos++; console.log('  ' + (r.falhas ? '✅ vermelho ' : '❌ SOBREVIVEU') + ' · ' + so + ' · ' + nome + ' (' + r.falhas + ' ❌)'); }
  console.log('\n' + (base.falhas || vivos ? '🔴 ' + base.falhas + ' falha(s), ' + vivos + ' mutante(s) vivo(s)' : '🟢 lançadora: consertos da r1 verdes')); process.exit(base.falhas || vivos ? 1 : 0);
})();
