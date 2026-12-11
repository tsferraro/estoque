/* PORTÃO DA LANÇADORA · ABRIR E FECHAR TRANSITÓRIOS NÃO SOMAM 2× (H10-1121, 11/12/2026 — o par do H10-1117 r2 do Receber).
 *
 *   node scripts/teste-transitorio.js                       (de dentro do repositório da lançadora; sai 0 se verde)
 *   node scripts/teste-transitorio.js <outro-index.html>    roda sobre outro arquivo (o «antes», para ver vermelho)
 *
 * O defeito: o item volta `transitorio` (o Google pode ter gravado antes de cair). Se gravou, o retrato DA VOLTA já traz o efeito (Abrir: a aberta nova e o saldo do lote
 * reduzido; Fechar: a aberta some e o lote principal aparece com o código da operação), e a projeção aplicava o item de novo. A prova é o RETRATO desta volta contra o
 * retrato que o aparelho guardava, nunca o relógio; a volta que diz «nada foi gravado» nunca marca; cada aberta/lote novo absorve UM item; o dependente que aponta pelo
 * `ref` para um item absorvido acha o código do retrato.
 * As respostas têm a forma do servidor (`processarItemOffline_`, Offline.gs: erro do `comLock_` + `mensagem` = TRANSITORIO_OFFLINE_). Fixture SINTÉTICA. */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const agora = () => new Date().toISOString();
const ORG = 'org-teste-a', UMA = [{ id: ORG, nome: 'Organização A', grupo: 'producao' }];
const L = (cod, prod, kg, et, sub) => [cod, prod, 'Cadeia Exemplo', kg, et, sub ? 1 : 0, 3, ''];
const ETAPAS = [{ id: 'SEC', nome: 'Secagem', tipo: 'Beneficiamento', cad: [['Cadeia Exemplo', 'Fruto Exemplo', 'Fruto Seco', '', '', '', null]] },
  { id: 'QUE', nome: 'Quebra', tipo: 'Beneficiamento', cad: [['Cadeia Exemplo', 'Fruto Seco', 'Amêndoa Exemplo', 'Casca Exemplo', '', '', null]] },
  { id: 'TRA', nome: 'Transporte', tipo: 'Movimentação', cad: [] }];
const CAD = (lotes, abertas) => ({ etapas: ETAPAS, ord: { REC: 1, SEC: 2, QUE: 3, TRA: 4 }, operadores: [['OP-1', 'Pessoa Exemplo']], geradoEm: agora(),
  comunidades: [['P1', 'Ponto Exemplo']], familias: [['F1', 'Ana Exemplo', 'P1', '']], materias: [['Fruto Exemplo', 'Cadeia Exemplo']], fichas: {},
  lotes: lotes, abertas: abertas });
const LOJA = (fila, cad) => ({ lu_lista_porteiro_v1: JSON.stringify({ orgs: UMA, em: agora(), quem: 'org' }),
  estoque_offline_v1: JSON.stringify({ fila: fila, cadastros: { [ORG]: cad }, operador: {}, orgOffline: ORG, recebidas: [ORG] }) });
const b64url = t => Buffer.from(t, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const vis = h => String(h).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

const MSG_T = 'não deu para gravar agora (o Google estava ocupado ou demorou) — fica guardado no aparelho; envie de novo, sem lançar outra vez: o que já entrou não entra duas vezes';
const CADEADO = 'Outra gravação está em andamento. Tente de novo em instantes.';
const CAIU = 'O Google demorou a responder e a gravação pode ter ficado pela metade. Toque em salvar de novo — repetir não duplica e termina o que faltou.';
const resT = (tk, tipo, erro) => ({ token: tk, tipo, ok: false, pendente: true, transitorio: true, erro, mensagem: MSG_T });
const volta = (res, cad) => Object.assign({ org: ORG, quando: agora(), resultados: res }, cad ? { cadastros: cad } : {});

/* o retrato de ANTES: o lote REC com 600 kg, a SEC aberta (300 kg de Fruto Exemplo) que o Fechar fecha */
const R_REC = 'REC-20261201-001', OP = 'SEC-20261210-001';
const ANTES = () => CAD([L(R_REC, 'Fruto Exemplo', 600, 'REC')], [[OP, 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 300]]);
const abrir = (tk, lotes, etapa) => ({ token: tk, tipo: 'abrir', org: ORG, estado: 'guardado', quando: agora(),
  payload: { etapa: etapa || 'SEC', etapaNome: 'Secagem', produto: 'Fruto Exemplo', cadeia: 'Cadeia Exemplo', operador: 'OP-1', obs: '', lotes } });
const fechar = (tk, pay) => ({ token: tk, tipo: 'fechar', org: ORG, estado: 'guardado', quando: agora(),
  payload: Object.assign({ etapa: 'SEC', etapaNome: 'Secagem', produtoEntrada: 'Fruto Exemplo', cadeia: 'Cadeia Exemplo', operador: 'OP-1', obs: '' }, pay) });
const receber = (tk, kg) => ({ token: tk, tipo: 'receber', org: ORG, estado: 'guardado', quando: agora(),
  payload: { produto: 'Fruto Exemplo', operador: 'OP-1', comunidade: 'P1', comunidadeNome: 'Ponto Exemplo', pontoEntrega: 'P1', itens: [{ familia: 'F1', nome: 'Ana Exemplo', kg }] } });

async function roda(indexTxt) {
  let falhas = 0; const log = [];
  const ok = (c, m) => { if (!c) falhas++; log.push((c ? '  ✅ ' : '  ❌ ') + m); };
  const eq = (m, g, e) => ok(JSON.stringify(g) === JSON.stringify(e), m + ' → ' + JSON.stringify(g) + (JSON.stringify(g) === JSON.stringify(e) ? '' : '  (esperado ' + JSON.stringify(e) + ')'));
  const js = jsDe(indexTxt);
  const secao = async (n, f) => { try { await f(); } catch (e) { ok(false, n + ' · a seção estourou: ' + e.message); } };
  /* abre a página na VOLTA do envio e mede a projeção: o saldo de cada lote, as abertas e as marcas */
  const mede = async (v, fila, cad, loja) => {
    const P = pagina(js, { semLista: true, largura: 390, onLine: false, sessao: { modo: 'galpao' }, loja: loja || LOJA(fila, cad), hash: '#r=' + b64url(JSON.stringify(v)) }); await P.pronto();
    const pj = JSON.parse(P.run("JSON.stringify((function(){ var p = projecao(ler(), orgAtual()); return { lotes: p.lista.map(function(k){ var l = p.lotes[k]; return [k, l.produto, l.saldo]; }), abertas: p.alista.map(function(k){ var a = p.abertas[k]; return [k, a.kg]; }) }; })())"));
    const db = JSON.parse(P.loja.estoque_offline_v1);
    P.run("TELA = { nome:'inicio', form:null }; render();");
    return { lotes: pj.lotes, abertas: pj.abertas, marcas: (db.fila || []).filter(i => i.loteNoRetrato).map(i => [i.token, i.loteNoRetrato]),
      pode: (vis(P.el('app').innerHTML).match(/pode já estar na planilha \(não conta de novo no estoque\)/g) || []).length, P };
  };
  const saldo = (m, cod) => { const l = m.lotes.find(x => x[0] === cod); return l ? l[2] : null; };

  /* A · ABRIR */
  await secao('A', async () => {
    const AB = () => [abrir('ab-1', [{ codigo: R_REC, kg: 100, esgotou: false }])];
    const DEPOIS = () => CAD([L(R_REC, 'Fruto Exemplo', 500, 'REC')], [[OP, 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 300], ['SEC-20261211-002', 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 100]]);
    const a1 = await mede(volta([resT('ab-1', 'abrir', CAIU)], DEPOIS()), AB(), ANTES());
    eq('A1 · Abrir gravado e caiu; o retrato traz a aberta nova (SEC, Fruto Exemplo, 100 kg) e o lote já com 500: o saldo NÃO cai 2× (500, não 400) e há UMA aberta nova (não duas)',
      [saldo(a1, R_REC), a1.abertas, a1.marcas], [500, [[OP, 300], ['SEC-20261211-002', 100]], [['ab-1', 'SEC-20261211-002']]]);
    eq('A1 · a fila diz «pode já estar na planilha (não conta de novo no estoque)»', a1.pode, 1);
    const a2 = await mede(volta([resT('ab-1', 'abrir', CADEADO)], ANTES()), AB(), ANTES());
    eq('A2 · cadeado ocupado («nada foi gravado»), retrato sem a aberta: o Abrir SOMA (saldo 600 → 500, aberta `ref:ab-1` com 100 kg)',
      [saldo(a2, R_REC), a2.abertas, a2.marcas, a2.pode], [500, [[OP, 300], ['ref:ab-1', 100]], [], 0]);
    const a2b = await mede(volta([resT('ab-1', 'abrir', CADEADO)], DEPOIS()), AB(), ANTES());
    eq('A2 · cadeado ocupado e o retrato traz uma aberta nova que casa (de outro aparelho): a recusa «nada foi gravado» NUNCA marca',
      [saldo(a2b, R_REC), a2b.abertas.map(x => x[0]), a2b.marcas], [400, [OP, 'SEC-20261211-002', 'ref:ab-1'], []]);
    const IGUAL = () => CAD([L(R_REC, 'Fruto Exemplo', 600, 'REC')], [[OP, 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 300], ['SEC-20261209-009', 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 100]]);
    /* r1 (M1) · o retrato novo traz o lote JÁ baixado (500): a única guarda que segura A3 é «a aberta já existia» */
    const IGUAL_BAIXOU = () => CAD([L(R_REC, 'Fruto Exemplo', 500, 'REC')], [[OP, 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 300], ['SEC-20261209-009', 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 100]]);
    const a3 = await mede(volta([resT('ab-1', 'abrir', CAIU)], IGUAL_BAIXOU()), AB(), IGUAL());
    eq('A3 · o retrato traz uma aberta igual (SEC, 100 kg) que JÁ existia no retrato anterior (e o lote baixado): o item SOMA (500 − 100 = 400, aberta `ref:ab-1`)',
      [saldo(a3, R_REC), a3.abertas.map(x => x[0]), a3.marcas], [400, [OP, 'SEC-20261209-009', 'ref:ab-1'], []]);
    const DOIS = () => [abrir('ab-1', [{ codigo: R_REC, kg: 100, esgotou: false }]), abrir('ab-2', [{ codigo: R_REC, kg: 100, esgotou: false }])];
    const a4 = await mede(volta([resT('ab-1', 'abrir', CAIU), resT('ab-2', 'abrir', CAIU)], DEPOIS()), DOIS(), ANTES());
    eq('A4 · dois Abrir iguais e UMA aberta nova: só o 1º é absorvido (saldo 500 − 100 do 2º = 400; abertas: a nova + `ref:ab-2`)',
      [saldo(a4, R_REC), a4.abertas.map(x => x[0]), a4.marcas], [400, [OP, 'SEC-20261211-002', 'ref:ab-2'], [['ab-1', 'SEC-20261211-002']]]);
    const a5 = await mede(volta([resT('ab-1', 'abrir', CAIU)]), AB(), ANTES());
    eq('A5 · volta transitória SEM cadastros: nada a provar, o item soma', [saldo(a5, R_REC), a5.abertas.map(x => x[0]), a5.marcas], [500, [OP, 'ref:ab-1'], []]);
    const a6 = await mede(volta([resT('ab-1', 'abrir', CAIU)], CAD([L(R_REC, 'Fruto Exemplo', 500, 'REC')], [[OP, 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 300], ['SEC-20261211-002', 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 99.5], ['QUE-20261211-003', 'QUE', 'Fruto Exemplo', 'Cadeia Exemplo', 100]])), AB(), ANTES());
    eq('A6 · aberta nova de outro kg (99,5) ou de outra etapa (QUE): nenhuma absorve o item', [a6.marcas, a6.abertas.map(x => x[0]).indexOf('ref:ab-1') >= 0], [[], true]);
    const s2c = await mede({ org: ORG, quando: agora(), resultados: [{ token: 'ab-1', ok: true, repetido: true, codigo: 'SEC-20261211-002' }] }, null, null, Object.assign({}, a1.P.loja));
    eq('A7 · a volta que confirma (`repetido`): o item vira «enviado» e perde a marca', [((JSON.parse(s2c.P.loja.estoque_offline_v1).fila || []).find(i => i.token === 'ab-1') || {}).estado, s2c.marcas], ['enviado', []]);
    /* Movimentação abre e fecha no mesmo gesto: nunca vira aberta; a prova é o lote NOVO daquela etapa com o mesmo kg */
    const MOV = () => [abrir('mv-1', [{ codigo: R_REC, kg: 100, esgotou: false }], 'TRA')];
    const a8 = await mede(volta([resT('mv-1', 'abrir', CAIU)], CAD([L(R_REC, 'Fruto Exemplo', 500, 'REC'), L('TRA-20261211-004', 'Fruto Exemplo', 100, 'TRA')], [[OP, 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 300]])), MOV(), ANTES());
    eq('A8 · Abrir de Movimentação gravado e caiu; o retrato traz o lote novo da etapa (TRA, 100 kg): o saldo não cai 2× (500)', [saldo(a8, R_REC), a8.marcas], [500, [['mv-1', 'TRA-20261211-004']]]);
    const JA_TRA = () => CAD([L(R_REC, 'Fruto Exemplo', 600, 'REC'), L('TRA-20261209-003', 'Fruto Exemplo', 100, 'TRA')], [[OP, 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 300]]);
    const JA_TRA_BAIXOU = () => CAD([L(R_REC, 'Fruto Exemplo', 500, 'REC'), L('TRA-20261209-003', 'Fruto Exemplo', 100, 'TRA')], [[OP, 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 300]]);
    const a9 = await mede(volta([resT('mv-1', 'abrir', CAIU)], JA_TRA_BAIXOU()), MOV(), JA_TRA());
    eq('A9 · Movimentação: o lote da etapa (TRA, 100 kg) JÁ estava no retrato anterior (r1: e o lote baixado): não é prova, o item soma (500 → 400)', [saldo(a9, R_REC), a9.marcas], [400, []]);
    /* r1 (M1 · S1 e S4 da crítica A) · o gesto igual de OUTRO aparelho não absorve o item que não gravou: o lote do payload tem de ter BAIXADO no retrato novo */
    const R_B = 'REC-20261201-002';
    const S_ANTES = () => CAD([L(R_REC, 'Fruto Exemplo', 100, 'REC'), L(R_B, 'Fruto Exemplo', 100, 'REC')], [[OP, 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 300]]);
    const s1 = await mede(volta([resT('ab-1', 'abrir', CAIU)], CAD([L(R_REC, 'Fruto Exemplo', 100, 'REC')], [[OP, 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 300], ['SEC-20261211-077', 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 100]])),
      [abrir('ab-1', [{ codigo: R_REC, kg: 100, esgotou: true }])], S_ANTES());
    eq('A10 · r1 (M1 · S1) · o Abrir de REC-A não gravou e OUTRO aparelho abriu a Secagem com REC-B (mesmo produto, 100 kg): REC-A segue no retrato com 100, então NÃO absorve (REC-A 0 no aparelho, aberta `ref:ab-1`, sem marca)',
      [saldo(s1, R_REC), s1.abertas.map(x => x[0]), s1.marcas, s1.pode], [0, [OP, 'SEC-20261211-077', 'ref:ab-1'], [], 0]);
    const s4 = await mede(volta([resT('mv-1', 'abrir', CAIU)], CAD([L(R_REC, 'Fruto Exemplo', 100, 'REC'), L(R_B, 'Fruto Exemplo', 100, 'REC'), L('TRA-20261211-090', 'Outro Fruto', 100, 'TRA')], [[OP, 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 300]])),
      [abrir('mv-1', [{ codigo: R_REC, kg: 100, esgotou: false }], 'TRA')], S_ANTES());
    eq('A11 · r1 (M1 · S4) · a Movimentação de REC-A não gravou e OUTRO aparelho moveu 100 kg de outro produto para o Transporte: NÃO absorve (REC-A 100 − 100 = 0, sem marca)',
      [saldo(s4, R_REC), s4.marcas], [0, []]);
    /* r1 (M2 · S2) · gravou a linha, caiu antes da quebra da sobra: o retrato traz REC-A com 100 (a sobra) e a aberta nova de 500; «Acabou» marcado → o lote zera no aparelho */
    const s2 = await mede(volta([resT('ab-2', 'abrir', CAIU)], CAD([L(R_REC, 'Fruto Exemplo', 100, 'REC')], [[OP, 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 300], ['SEC-20261211-078', 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 500]])),
      [abrir('ab-2', [{ codigo: R_REC, kg: 500, esgotou: true }])], ANTES());
    eq('A12 · r1 (M2 · S2) · Abrir absorvido com «Acabou»: o lote ZERA no aparelho (a sobra de 100 não volta a ser oferecida) e há UMA aberta nova',
      [saldo(s2, R_REC), s2.abertas.map(x => x[0]), s2.marcas], [0, [OP, 'SEC-20261211-078'], [['ab-2', 'SEC-20261211-078']]]);
    const s13 = await mede(volta([resT('ab-3', 'abrir', CAIU)], CAD([], [[OP, 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 300], ['SEC-20261211-079', 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 600]])),
      [abrir('ab-3', [{ codigo: R_REC, kg: 600, esgotou: true }])], ANTES());
    eq('A13 · r1 (M1) · o lote que o Abrir esgotou SOME do retrato novo: conta como 0 (baixou), e o item é absorvido pela aberta nova de 600 kg',
      [saldo(s13, R_REC), s13.abertas.map(x => x[0]), s13.marcas], [null, [OP, 'SEC-20261211-079'], [['ab-3', 'SEC-20261211-079']]]);
  });

  /* F · FECHAR */
  await secao('F', async () => {
    const FE = () => [fechar('fe-1', { codigo: OP, pesoSaida: 120, produtoSaida: 'Fruto Seco' })];
    const DEPOIS = () => CAD([L(R_REC, 'Fruto Exemplo', 600, 'REC'), L(OP, 'Fruto Seco', 120, 'SEC')], []);
    const conta = (m, prod, kg) => m.lotes.filter(x => x[1] === prod && x[2] === kg).length;
    const f1 = await mede(volta([resT('fe-1', 'fechar', CAIU)], DEPOIS()), FE(), ANTES());
    eq('F1 · Fechar gravado e caiu; o retrato sem a aberta e com o lote gerado (código da operação, 120 kg): o lote aparece 1× (não 2×), aberta nenhuma',
      [conta(f1, 'Fruto Seco', 120), f1.lotes.map(x => x[0]).filter(k => /^ref:/.test(k)), f1.abertas, f1.marcas], [1, [], [], [['fe-1', OP]]]);
    eq('F1 · a fila diz «pode já estar na planilha (não conta de novo no estoque)»', f1.pode, 1);
    const f2 = await mede(volta([resT('fe-1', 'fechar', CADEADO)], ANTES()), FE(), ANTES());
    eq('F2 · cadeado ocupado: a aberta some pela projeção e o lote gerado aparece 1× (`ref:fe-1#principal`), como hoje',
      [conta(f2, 'Fruto Seco', 120), f2.abertas, f2.marcas], [1, [], []]);
    const f2b = await mede(volta([resT('fe-1', 'fechar', CADEADO)], DEPOIS()), FE(), ANTES());
    eq('F2 · cadeado ocupado e o retrato já com a operação fechada (outro aparelho): a recusa «nada foi gravado» NUNCA marca', f2b.marcas, []);
    const f3 = await mede(volta([resT('fe-1', 'fechar', CAIU)], CAD([L(R_REC, 'Fruto Exemplo', 600, 'REC'), L(OP, 'Fruto Seco', 150, 'SEC')], [])), FE(), ANTES());
    eq('F3 · a operação fechou com OUTRO peso (150 kg, outro aparelho): o item não é absorvido', f3.marcas, []);
    const f4 = await mede(volta([resT('fe-1', 'fechar', CAIU)], CAD([L(R_REC, 'Fruto Exemplo', 600, 'REC'), L(OP, 'Fruto Seco', 120, 'SEC')], [[OP, 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 300]])), FE(), ANTES());
    eq('F4 · o retrato ainda traz a aberta: o item não é absorvido', f4.marcas, []);
    const f5 = await mede(volta([resT('fe-1', 'fechar', CAIU)], DEPOIS()), FE(), CAD([L(R_REC, 'Fruto Exemplo', 600, 'REC'), L(OP, 'Fruto Seco', 120, 'SEC')], []));
    eq('F5 · o retrato anterior não trazia a aberta (e já trazia o lote com o código da operação): não é prova desta volta', f5.marcas, []);
    const f6 = await mede({ org: ORG, quando: agora(), resultados: [{ token: 'fe-1', ok: true, repetido: true, codigo: OP }] }, null, null, Object.assign({}, f1.P.loja));
    const i6 = (JSON.parse(f6.P.loja.estoque_offline_v1).fila || []).find(i => i.token === 'fe-1') || {};
    eq('F6 · a volta que confirma (`repetido`): o Fechar vira «enviado» e perde as marcas (o código e o mapa dos filhos)', [i6.estado, 'loteNoRetrato' in i6, 'filhosNoRetrato' in i6], ['enviado', false, false]);
  });

  /* R · a cadeia `ref` */
  await secao('R', async () => {
    /* R1 · Receber absorvido + Abrir guardado que usa o lote dele pelo `ref` */
    const R_NOVO = 'REC-20261211-009';
    const FILA = () => [Object.assign(receber('rc-1', 250), { transitorio: true, loteNoRetrato: R_NOVO }), abrir('ab-9', [{ ref: 'rc-1', kg: 100, esgotou: false }])];
    const CADR = CAD([L(R_REC, 'Fruto Exemplo', 600, 'REC'), [R_NOVO, 'Fruto Exemplo', 'Cadeia Exemplo', 250, 'REC', 0, 0, 'P1']], []);
    const r1 = await mede(volta([], CADR), FILA(), CADR);
    eq('R1 · Receber absorvido (lote REC-…-009 no retrato) + Abrir guardado com `ref` para ele: o Abrir desconta do lote do retrato (250 → 150), sem lote fantasma `ref:rc-1`',
      [saldo(r1, R_NOVO), r1.lotes.map(x => x[0]).filter(k => /^ref:/.test(k)), r1.abertas], [150, [], [['ref:ab-9', 100]]]);
    /* R2 · Abrir absorvido + Fechar guardado com `ref` para ele: fecha a aberta do retrato */
    const AB_NOVA = 'SEC-20261211-002';
    const FILA2 = () => [Object.assign(abrir('ab-1', [{ codigo: R_REC, kg: 100, esgotou: false }]), { transitorio: true, loteNoRetrato: AB_NOVA }), fechar('fe-9', { ref: 'ab-1', pesoSaida: 90, produtoSaida: 'Fruto Seco' })];
    const CAD2 = CAD([L(R_REC, 'Fruto Exemplo', 500, 'REC')], [[AB_NOVA, 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 100]]);
    const r2 = await mede(volta([], CAD2), FILA2(), CAD2);
    eq('R2 · Abrir absorvido (aberta SEC-…-002) + Fechar guardado com `ref` para ele: a aberta do retrato some e o lote gerado aparece 1×',
      [r2.abertas, r2.lotes.filter(x => x[1] === 'Fruto Seco').map(x => [x[0], x[2]]), saldo(r2, R_REC)], [[], [['ref:fe-9#principal', 90]], 500]);
    /* R3 · Fechar absorvido (multi-saída) + Abrir que usa o principal e o subproduto pelo `ref` */
    const OPQ = 'QUE-20261210-005', CASCA = 'QUE-20261211-006';
    const FEQ = () => [fechar('fq-1', { etapa: 'QUE', codigo: OPQ, produtoEntrada: 'Fruto Seco', principal: { produto: 'Amêndoa Exemplo', kg: 40 }, subprodutos: [{ produto: 'Casca Exemplo', kg: 50 }] }),
      abrir('ab-7', [{ ref: 'fq-1', filho: 'principal', kg: 10, esgotou: false }], 'TRA'), abrir('ab-8', [{ ref: 'fq-1', filho: 0, kg: 5, esgotou: false }], 'TRA')];
    const ANTESQ = CAD([L(R_REC, 'Fruto Exemplo', 600, 'REC')], [[OPQ, 'QUE', 'Fruto Seco', 'Cadeia Exemplo', 100]]);
    const DEPOISQ = CAD([L(R_REC, 'Fruto Exemplo', 600, 'REC'), L(OPQ, 'Amêndoa Exemplo', 40, 'QUE'), L(CASCA, 'Casca Exemplo', 50, 'QUE', true)], []);
    const r3 = await mede(volta([resT('fq-1', 'fechar', CAIU)], DEPOISQ), FEQ(), ANTESQ);
    eq('R3 · Fechar multi-saída absorvido (principal = código da operação, casca = lote novo com sub): os Abrir pelo `ref` descontam dos lotes do retrato (40 → 30, 50 → 45), sem lote fantasma',
      [saldo(r3, OPQ), saldo(r3, CASCA), r3.lotes.map(x => x[0]).filter(k => /^ref:/.test(k)), r3.marcas], [30, 45, [], [['fq-1', OPQ]]]);
  });
  return { falhas, log };
}

const MUT = [
  ['marcar sempre (Abrir, sem aberta que case)', "  if (!a) return '';\n  /* H10-1121 r1 (M1)", "  if (!a) return 'sempre';\n  /* H10-1121 r1 (M1)"],
  ['r1 (M1) · tirar a exigência do lote baixar', "  if (!lotesBaixaram_(p.lotes, pv)) return '';", ""],
  ['r1 (M1) · o lote ausente do retrato novo não conta como 0', "return (pv.saldoAgora[c] || 0) <=", "return (c in pv.saldoAgora ? pv.saldoAgora[c] : pv.saldoAntes[c]) <="],
  ['r1 (M2) · tirar o zerar do «Acabou» no Abrir absorvido', "var l0 = l.esgotou ? P.lotes[chaveNaProjecao_(abs, l)] : null; if (l0) l0.saldo = 0;", "var l0 = null;"],
  ['marcar sempre (Fechar, sem lote que case)', "  if (!l) return null;\n  l.livre = false;\n  var filhos", "  if (!l) return { codigo: op, filhos: { principal: op } };\n  l.livre = false;\n  var filhos"],
  ['ignorar «nada foi gravado» (todos os tipos)', "/nada foi gravado|outra gravação está em andamento/i.test(", "/(?!)/.test("],
  ['ignorar «nada foi gravado» no Abrir', "if (!it || it.tipo !== 'abrir' || nadaGravado_(res) || !pv) return '';", "if (!it || it.tipo !== 'abrir' || !pv) return '';"],
  ['ignorar «nada foi gravado» no Fechar', "if (!it || it.tipo !== 'fechar' || nadaGravado_(res) || !pv", "if (!it || it.tipo !== 'fechar' || !pv"],
  ['aceitar aberta já existente', "pv.abertas = novo.abertas.filter(function(a){ return a && !pv.abertasAntes[String(a[0])]; })", "pv.abertas = novo.abertas.filter(function(a){ return a; })"],
  ['aceitar lote já existente (Fechar e Movimentação)', "pv.lotes = novo.lotes.filter(function(l){ return l && !antes[String(l[0])]; })", "pv.lotes = novo.lotes.filter(function(l){ return l; })"],
  ['uma aberta absorve 2 itens', "  a.livre = false; return a.codigo;", "  return a.codigo;"],
  ['o kg não entra no casamento da aberta', "n.produto === prod && Math.abs(n.kg - kg) < 1e-6; })", "n.produto === prod; })"],
  ['a etapa não entra no casamento da aberta', "return n.livre && n.etapa === et && n.produto === prod", "return n.livre && n.produto === prod"],
  ['Fechar: aberta que segue no retrato vale', "if (pv.abertasAgora[op] || !(", "if (!("],
  ['Fechar: o kg do principal não entra', "n.codigo === op && Math.abs(n.kg - kgP) < 1e-6; })", "n.codigo === op; })"],
  ['tirar a resolução da cadeia `ref` (Abrir)', "var l0 = P.lotes[chaveNaProjecao_(abs, l)];", "var l0 = P.lotes[chaveLote(l)];"],
  ['tirar a resolução da cadeia `ref` (Fechar)', "var opk = p.codigo || chaveNaProjecao_(abs, { ref: p.ref }),", "var opk = p.codigo || ('ref:' + p.ref),"],
  ['a cadeia esquece o filho do Fechar (subproduto vira o principal)', "return (temFilho(l) ? a.filhos[l.filho] : a.codigo) || chaveLote(l);", "return a.codigo || chaveLote(l);"],
  ['o Fechar absorvido não mapeia o subproduto', "if (sl) { sl.livre = false; filhos[k] = sl.codigo; }", "if (sl) { sl.livre = false; }"],
  ['a projeção soma o Abrir/Fechar absorvido (marca só do Receber)', "(it.tipo === 'receber' || it.tipo === 'abrir' || it.tipo === 'fechar'); }", "(it.tipo === 'receber'); }"],
  ['a fila não diz «não conta de novo» no Abrir/Fechar', "(i.tipo === 'receber' ? 'não soma' : 'não conta')", "'não soma'"],
  ['o item confirmado fica com a marca dos filhos', "{ delete it.loteNoRetrato; delete it.filhosNoRetrato; }", "{ delete it.loteNoRetrato; }"]
];

(async () => {
  const indexTxt = fs.readFileSync(process.argv[2] || path.join(REPO, 'unica/index.html'), 'utf8');
  const base = await roda(indexTxt);
  console.log(base.log.join('\n'));
  let vivos = 0, naoAplicou = 0;
  console.log('\n── mutantes ──');
  const filtro = process.env.MUTANTES || '';
  for (const [nome, de, para] of MUT) {
    if (filtro && nome.indexOf(filtro) < 0) continue;
    const n = indexTxt.split(de).length - 1;
    if (n < 1) { console.log('  🔴 o mutante «' + nome + '» NÃO aplicou (' + n + ' ocorrências)'); naoAplicou++; continue; }
    const r = await roda(indexTxt.split(de).join(para));
    if (r.falhas > 0) console.log('  ✅ vermelho  · ' + nome + ' (' + r.falhas + ' ❌)'); else { console.log('  🔴 VIVO      · ' + nome); vivos++; }
  }
  const ok = base.falhas === 0 && vivos === 0 && naoAplicou === 0;
  console.log('\n' + (ok ? '🟢 lançadora: Abrir e Fechar transitórios não somam 2× · ' + MUT.length + ' mutantes vermelhos'
    : '🔴 ' + base.falhas + ' falha(s), ' + vivos + ' mutante(s) vivo(s), ' + naoAplicou + ' não aplicado(s)'));
  process.exit(ok ? 0 : 1);
})();
