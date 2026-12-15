/* PORTÃO DA LANÇADORA · PONTO DE COLETA (H10-1093 · H10-1083 · H10-1091 · H10-1085 · C20, 11/12/2026 — demonstração de 14/12).
 *
 *   node scripts/teste-ponto.js                       (de dentro do repositório da lançadora; sai 0 se verde)
 *   node scripts/teste-ponto.js <outro-index.html>    roda sobre outro arquivo (o «antes», para ver vermelho)
 *
 * O que ele prende (a letra de quem pediu entre aspas):
 *   1 · Receber pelo ponto: o 1º passo pergunta «Em qual ponto de coleta?»; a lista mostra as famílias da casa E as que também entregam ali (regra do servidor:
 *       casa = X, outras = «todas», ou X na lista de outras); a de outra casa leva «mora em <casa>»; o item guardado leva `pontoEntrega` (e `comunidade` como antes).
 *   2 · Ponto deste aparelho («a pessoa do ponto poder colocar ali, para mim, é o principal» · «Só lança as quantidades»): lembrado no `db` por organização;
 *       o Receber já abre nele; o Início mostra «Receber em <ponto>» e «Estoque em <ponto>: N kg»; Abrir, Fechar e Estoque seguem à vista; esquecer volta ao de hoje.
 *   3 · Estoque por ponto (C20): soma os lotes de etapa REC pelo `[7]` + os Receber guardados no aparelho; lote sem ponto vai a «Ponto não informado»; capacidade com barra e aviso.
 *   4 · Aviso de capacidade no Receber (só acima do limite; o botão segue ligado) · 5 · aviso do despacho mínimo no Abrir (só um ponto, só abaixo do mínimo).
 *   6 · A volta do envio guarda `it.avisos` (só se vier não vazio), conta no aviso flutuante e a lista mostra o texto.
 *   7 · Cadastro SEM os campos novos: o comportamento de hoje (família só da casa, nenhum aviso, nada inventado).
 * Executa o JavaScript REAL de `unica/index.html` (vm + DOM de mentira, `lib-pagina.js`), com fixture SINTÉTICA. Os mutantes no fim provam o vermelho. */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const agora = () => new Date().toISOString();
const ORG = 'org-teste-a', UMA = [{ id: ORG, nome: 'Organização A', grupo: 'producao' }];
const L = (cod, kg, et, ponto) => { const l = [cod, 'Fruto Exemplo', 'Cadeia Exemplo', kg, et, 0, 3]; if (ponto !== undefined) l.push(ponto); return l; };
const CAD = extra => Object.assign({ etapas: [{ id: 'SEC', nome: 'Secagem', tipo: 'Beneficiamento', cad: [] }], ord: { REC: 1, SEC: 2 }, operadores: [['OP-1', 'Pessoa Exemplo']], geradoEm: agora(),
  comunidades: [['P1', 'Ponto Rio Azul', 1000, 500], ['P2', 'Ponto Igarapé', null, null], ['P3', 'Ponto Vazio']],
  familias: [['F1', 'Ana Exemplo', 'P1', ''], ['F2', 'Bia Exemplo', 'P2', 'P1; P3'], ['F3', 'Caio Exemplo', 'Ponto Igarapé', 'TODAS'], ['F4', 'Davi Exemplo', 'P2', ''], ['F5', 'Edu Exemplo', 'P3', 'P2,P1']],
  materias: [['Fruto Exemplo', 'Cadeia Exemplo']], fichas: {},
  lotes: [L('REC-20261201-001', 600, 'REC', 'P1'), L('REC-20261202-002', 300, 'REC', 'P2'), L('REC-20261203-003', 50, 'REC'), L('SEC-20261201-004', 700, 'SEC', 'P1'), L('REC-20261204-005', 0, 'REC', 'P1')] }, extra || {});
/* o cadastro de ANTES (sem capacidade, sem outras, sem `[7]`) */
const CAD_VELHO = () => ({ etapas: [{ id: 'SEC', nome: 'Secagem', tipo: 'Beneficiamento', cad: [] }], ord: { REC: 1, SEC: 2 }, operadores: [['OP-1', 'Pessoa Exemplo']], geradoEm: agora(),
  comunidades: [['C1', 'Comunidade Um'], ['C2', 'Comunidade Dois']], familias: [['F1', 'Ana Exemplo', 'C1'], ['F2', 'Bia Exemplo', 'C2'], ['F3', 'Caio Exemplo', 'Comunidade Um']],
  materias: [['Fruto Exemplo', 'Cadeia Exemplo']], fichas: {}, lotes: [L('REC-20261201-001', 900, 'REC'), L('REC-20261202-002', 100, 'REC')] });
const rec = (tk, estado, kg, pay, org) => ({ token: tk, tipo: 'receber', org: org || ORG, estado, quando: agora(), enviadoEm: estado === 'enviado' ? agora() : undefined,
  payload: Object.assign({ produto: 'Fruto Exemplo', operador: 'OP-1', itens: [{ familia: 'F1', nome: 'Ana Exemplo', kg }] }, pay) });
const FILA = () => [rec('tk-1', 'guardado', 250, { comunidade: 'P1', comunidadeNome: 'Ponto Rio Azul', pontoEntrega: 'P1' }),
  rec('tk-2', 'guardado', 40, { comunidade: 'P2', comunidadeNome: 'Ponto Igarapé' }),                   /* item de ANTES: sem `pontoEntrega`, vale a `comunidade` */
  rec('tk-3', 'enviado', 999, { comunidade: 'P1', pontoEntrega: 'P1' }), rec('tk-4', 'guardado', 777, { comunidade: 'P1', pontoEntrega: 'P1' }, 'outra-org')];
const LOJA = (fila, cad, extra) => ({ lu_lista_porteiro_v1: JSON.stringify({ orgs: UMA, em: agora(), quem: 'org' }),
  estoque_offline_v1: JSON.stringify(Object.assign({ fila: fila || [], cadastros: { [ORG]: cad || CAD() }, operador: {}, orgOffline: ORG, recebidas: [ORG] }, extra || {})) });
const vis = h => String(h).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const b64url = t => Buffer.from(t, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function roda(indexTxt) {
  let falhas = 0; const log = [];
  const ok = (c, m) => { if (!c) falhas++; log.push((c ? '  ✅ ' : '  ❌ ') + m); };
  const eq = (m, g, e) => ok(JSON.stringify(g) === JSON.stringify(e), m + ' → ' + JSON.stringify(g) + (JSON.stringify(g) === JSON.stringify(e) ? '' : '  (esperado ' + JSON.stringify(e) + ')'));
  const js = jsDe(indexTxt);
  const abre = async opc => { opc = opc || {}; const P = pagina(js, Object.assign({ semLista: true, largura: 390, onLine: false, sessao: { modo: 'galpao' }, loja: LOJA(FILA()) }, opc)); await P.pronto();
    P.html = () => String(P.el('app').innerHTML); P.db = () => { try { return JSON.parse(P.loja.estoque_offline_v1); } catch (e) { return {}; } };
    P.inicio = () => { P.run("TELA = { nome:'inicio', form:null }; render();"); return P.html(); };
    P.receber = form => { P.ctx.__f = form; P.run("TELA = { nome:'receber', form: Object.assign({ itens:[], busca:'', obs:'' }, __f) }; render();"); return P.html(); };
    P.estoque = aba => { P.run("sess('lu_estoque_aba', " + JSON.stringify(aba) + "); TELA = { nome:'estoque' }; render();"); return P.html(); }; return P; };
  const secao = async (n, f) => { try { await f(); } catch (e) { ok(false, n + ' · a seção estourou: ' + e.message); } };
  const grupos = h => { const o = []; let m; const re = /<div class="grupo" data-ponto="([^"]*)" data-kg="([^"]*)"/g; while ((m = re.exec(h))) o.push([m[1], +m[2]]); return o; };
  const familias = h => { const o = []; let m; const re = /<label class="fam"><input type="checkbox" data-fam="([^"]*)"><span>([^<]*)(?:<small[^>]*>([^<]*)<\/small>)?<\/span>/g; while ((m = re.exec(h))) o.push([m[1], m[3] || '']); return o; };

  /* 1 · Receber pelo ponto */
  await secao('1', async () => {
    const P = await abre();
    const h0 = P.receber({ comunidade: '' });
    ok(/Em qual ponto de coleta\?/.test(h0) && /data-com="P1"[^>]*>Ponto Rio Azul</.test(h0) && /data-com="P3"/.test(h0), '1 · o 1º passo do Receber pergunta «Em qual ponto de coleta?» com a lista dos pontos');
    const h = P.receber({ comunidade: 'P1', produto: 'Fruto Exemplo' });
    eq('1 · no Ponto Rio Azul: as da casa (Ana) e as que também entregam ali (Bia pela lista «P1; P3», Caio por «TODAS», Edu por «P2,P1»), com «mora em» na de outra casa; Davi (só P2) fora',
      familias(h), [['F1', ''], ['F2', 'mora em Ponto Igarapé'], ['F3', 'mora em Ponto Igarapé'], ['F5', 'mora em Ponto Vazio']]);
    eq('1 · no Ponto Igarapé: Bia, Caio (casa pelo NOME) e Davi da casa; Edu por «P2,P1»', familias(P.receber({ comunidade: 'P2', produto: 'Fruto Exemplo' })).map(x => x[0]), ['F2', 'F3', 'F4', 'F5']);
    P.receber({ comunidade: 'P1', produto: 'Fruto Exemplo', itens: [{ familia: 'F2', nome: 'Bia Exemplo', kg: '12,5' }] });
    P.el('sel-op').value = 'OP-1'; P.run('guardar()');
    const it = (P.db().fila || []).slice(-1)[0] || {}, pl = it.payload || {};
    eq('1 · o item guardado leva `pontoEntrega` = o ponto escolhido, e segue com `comunidade` e `comunidadeNome`', [it.estado, pl.pontoEntrega, pl.comunidade, pl.comunidadeNome, (pl.itens || []).map(i => [i.familia, i.kg])],
      ['guardado', 'P1', 'P1', 'Ponto Rio Azul', [['F2', 12.5]]]);
  });

  /* 2 · Ponto deste aparelho */
  await secao('2', async () => {
    const P = await abre();
    let h = P.inicio();
    ok(!/id="btn-receber-ponto"/.test(h) && /id="link-ponto-aparelho"[^>]*>Este aparelho é de um ponto de coleta\?/.test(h), '2 · sem ponto lembrado: o Início de hoje + o link discreto «Este aparelho é de um ponto de coleta?»');
    ok(/<button class="ac prim" id="btn-receber">.*?<span class="s">entrega nova<\/span>/.test(h), '2 · r1 · sem ponto lembrado o tile «Receber / entrega nova» segue laranja');
    P.run('ligarInicio()'); P.el('btn-receber').onclick();
    eq('2 · sem ponto lembrado o Receber abre no 1º passo (escolher o ponto)', [P.run('TELA.nome'), P.run('TELA.form.comunidade')], ['receber', '']);
    P.run("TELA = { nome:'ponto' }; render();"); h = P.html();
    ok(/Ponto deste aparelho/.test(h) && ['P1', 'P2', 'P3'].every(id => h.indexOf('data-ponto-aparelho="' + id + '"') >= 0), '2 · a tela «Ponto deste aparelho» lista os pontos para escolher');
    P.run("escolherPontoDoAparelho_('P1')");
    eq('2 · escolher grava o ponto no aparelho, por organização, e volta ao Início', [(P.db().pontoDoAparelho || {})[ORG], P.run('TELA.nome')], ['P1', 'inicio']);
    eq('2 · r1 · o aviso flutuante sem o artigo dobrado: «Este aparelho agora é de Ponto Rio Azul.»', P.el('toast').textContent, 'Este aparelho agora é de Ponto Rio Azul.');
    h = P.inicio();
    ok(/<button class="grande grava" id="btn-receber-ponto">Receber em Ponto Rio Azul<\/button>/.test(h), '2 · com ponto lembrado: o botão grande «Receber em Ponto Rio Azul»');
    ok(/Estoque em Ponto Rio Azul: 850 kg de 1\.000 kg/.test(vis(h)), '2 · e a linha «Estoque em Ponto Rio Azul: 850 kg de 1.000 kg» (600 do retrato + 250 guardados no aparelho)');
    ok(h.indexOf('id="btn-receber-ponto"') < h.indexOf('id="acoes"') && ['btn-receber', 'btn-abrir', 'btn-fechar'].every(i => new RegExp('<button class="ac[^"]*" id="' + i + '"').test(h)) && /<button class="bt" id="btn-estoque">/.test(h), '2 · no topo das ações, e Receber, Abrir, Fechar e Estoque seguem à vista');
    ok(/Ponto deste aparelho: <b>Ponto Rio Azul<\/b> · <button class="lu-linkpeq" id="link-ponto-aparelho">trocar<\/button>/.test(h), '2 · o link discreto vira «Ponto deste aparelho: Ponto Rio Azul · trocar»');
    P.run('ligarInicio()'); P.el('btn-receber-ponto').onclick();
    eq('2 · «Receber em …» abre o Receber já no ponto (pula o 1º passo)', [P.run('TELA.nome'), P.run('TELA.form.comunidade'), /Em qual ponto de coleta/.test(P.html()), /id="troca-com"[^>]*>Ponto Rio Azul ✕/.test(P.html())], ['receber', 'P1', false, true]);
    h = P.inicio();
    ok(/<button class="ac" id="btn-receber"><span class="n">&nbsp;<\/span><span class="v">Receber<\/span><span class="s">outro ponto<\/span><\/button>/.test(h) && (h.match(/class="grande grava"|class="ac prim" id="btn-receber"/g) || []).length === 1,
      '2 · r1 · com ponto lembrado o tile «Receber» deixa de ser laranja e diz «outro ponto» (um só botão laranja de Receber)');
    P.run('ligarInicio()'); P.el('btn-receber').onclick();
    eq('2 · r1 · …e abre o 1º passo, para escolher OUTRO ponto', [P.run('TELA.nome'), P.run('TELA.form.comunidade'), /Em qual ponto de coleta\?/.test(P.html())], ['receber', '', true]);
    P.inicio(); P.run('ligarInicio()'); P.el('link-estoque-ponto').onclick();
    eq('2 · tocar na linha do estoque leva ao Estoque, na aba «Por ponto»', [P.run('TELA.nome'), /id="estoque-ponto"/.test(P.html())], ['estoque', true]);
    const T = await abre({ largura: 1024, altura: 768, loja: LOJA(FILA(), CAD(), { pontoDoAparelho: { [ORG]: 'P1' } }) });
    ok(/id="btn-receber-ponto"/.test(T.inicio()) && /id="acoes-b2"/.test(T.html()), '2 · no tablet o mesmo «Receber em …», no topo das 4 peças');
    P.run("escolherPontoDoAparelho_('')");
    eq('2 · «Este aparelho não é de um ponto» esquece e o Início volta ao de hoje', [(P.db().pontoDoAparelho || {})[ORG] || null, /id="btn-receber-ponto"/.test(P.inicio())], [null, false]);
    const Q = await abre({ loja: LOJA(FILA(), CAD(), { pontoDoAparelho: { [ORG]: 'P-QUE-SUMIU' } }) });
    ok(!/id="btn-receber-ponto"/.test(Q.inicio()), '2 · ponto lembrado que não existe mais nos cadastros: nada de botão (nunca inventa)');
  });

  /* 3 · Estoque por ponto */
  await secao('3', async () => {
    const P = await abre();
    let h = P.estoque('etapa');
    ok(/<h2>Estoque por etapa<\/h2>/.test(h) && /id="estoque"/.test(h) && /data-aba="etapa"/.test(h) && /class="opc on"[^>]*data-aba="etapa"/.test(h), '3 · a aba «Por etapa» é a de hoje (e é a primeira)');
    h = P.estoque('ponto');
    eq('3 · «Por ponto»: P1 = 600 + 250 guardados; P2 = 300 + 40 (item antigo, pela `comunidade`); lote sem ponto em «Ponto não informado» (50), ao fim · sem SEC, sem saldo 0, sem enviado, sem outra organização',
      grupos(h), [['P1', 850], ['P2', 340], ['', 50]]);
    ok(/<h2>Estoque por ponto de coleta<\/h2>/.test(h) && /Ponto não informado/.test(h), '3 · título e o grupo «Ponto não informado»');
    ok(/data-ponto="P1"[^>]*data-cap="1000"><h3><b>Ponto Rio Azul<\/b><span>850 de 1\.000 kg<\/span>/.test(h) && /data-barra="1"/.test(h), '3 · ponto com capacidade: «850 de 1.000 kg» e a barra');
    ok(/data-ficha="REC-20261201-001"/.test(h) && /guardado no aparelho/.test(h), '3 · o lote do retrato abre a ficha; o guardado aparece «guardado no aparelho»');
    ok(!/data-passou/.test(h) && /Nada parado em: Ponto Vazio\./.test(vis(h)), '3 · abaixo da capacidade sem aviso; o ponto sem nada numa linha só');
    const Q = await abre({ loja: LOJA(FILA().concat([rec('tk-9', 'guardado', 300, { comunidade: 'P1', pontoEntrega: 'P1' })])) });
    h = Q.estoque('ponto');
    ok(/data-ponto="P1" data-kg="1150"/.test(h) && /Passou da capacidade em 150 kg\. Combine a retirada\./.test(vis(h)), '3 · passou (1.150 de 1.000): o aviso «Passou da capacidade em 150 kg»');
    ok(/data-ponto="P1"[^]*?<span class="bar"><i class="passou" style="width:100\.0%">/.test(h) && !/<i class="passou"/.test(P.estoque('ponto')),
      '3 · r1 · acima de 100 % a barra ganha a classe «passou» (o tom de alerta); a 85 % fica a de sempre');
    eq('3 · a aba fica lembrada só nesta aba do navegador (sessionStorage)', [Q.sessao.lu_estoque_aba, Q.loja.lu_estoque_aba], ['ponto', undefined]);
  });

  /* 4 · aviso de capacidade no Receber */
  await secao('4', async () => {
    const P = await abre();
    const cap = kg => { P.receber({ comunidade: 'P1', produto: 'Fruto Exemplo', itens: [{ familia: 'F1', nome: 'Ana Exemplo', kg }] }); P.el('sel-op').value = 'OP-1'; P.run('atualizarGuardar()');
      return { aviso: vis(P.el('slot-capacidade').innerHTML), naTela: /id="aviso-capacidade"/.test(P.html()), desligado: P.el('btn-guardar').disabled }; };
    eq('4 · 850 + 100 = 950 de 1.000: sem aviso', cap('100'), { aviso: '', naTela: false, desligado: false });
    eq('4 · 850 + 150 = 1.000, igual à capacidade: sem aviso (passar é > , não ≥)', cap('150'), { aviso: '', naTela: false, desligado: false });
    const a = cap('151');
    ok(/^Ponto Rio Azul passa da capacidade: ficará com 1\.001 kg de 1\.000 kg\. Combine a retirada\.$/.test(a.aviso) && a.naTela, '4 · 850 + 151: «Ponto Rio Azul passa da capacidade: ficará com 1.001 kg de 1.000 kg. Combine a retirada.» (r1 · sem «O ponto Ponto»)');
    eq('4 · …e o «Guardar no aparelho» segue ligado (só avisa)', a.desligado, false);
    const h = P.html(); ok(h.indexOf('id="aviso-capacidade"') < h.indexOf('id="btn-guardar"'), '4 · o aviso fica ACIMA do «Guardar no aparelho»');
    P.run('guardar()'); ok((P.db().fila || []).some(i => i.tipo === 'receber' && i.payload.itens[0].kg === 151), '4 · e guardar com o aviso guarda');
    P.receber({ comunidade: 'P2', produto: 'Fruto Exemplo', itens: [{ familia: 'F4', nome: 'Davi Exemplo', kg: '99999' }] }); P.run('atualizarGuardar()');
    eq('4 · ponto sem capacidade (null): nunca avisa', vis(P.el('slot-capacidade').innerHTML), '');
  });

  /* 5 · despacho mínimo no Abrir */
  await secao('5', async () => {
    const P = await abre();
    const abrir = lotes => { P.ctx.__l = lotes; P.run("TELA = { nome:'abrir', form:{ etapa:'SEC', lotes:{}, obs:'' } }; Object.keys(__l).forEach(function(k){ TELA.form.lotes[k] = { kg: String(__l[k]), naoAcabou: false }; }); render(); atualizarAbrir();");
      return vis(P.el('slot-despacho').innerHTML); };
    ok(/^A leva de Ponto Rio Azul tem 499 kg; o mínimo para despachar é 500 kg\.$/.test(abrir({ 'REC-20261201-001': 499 })), '5 · só lotes do Ponto Rio Azul, 499 de 500: o aviso do mínimo (r1 · «A leva de Ponto Rio Azul», sem «do ponto Ponto»; H10-1133 · «mínimo para despachar», a palavra do cadastro e do app)');
    eq('5 · H10-1133 · a frase velha («valer o transporte») não aparece em lugar nenhum da página', (indexTxt.match(/valer o transporte/g) || []).length, 0);
    eq('5 · 500, igual ao mínimo: sem aviso', abrir({ 'REC-20261201-001': 500 }), '');
    eq('5 · lotes de dois pontos (P1 + P2): sem aviso (a leva não é de UM ponto)', abrir({ 'REC-20261202-002': 100, 'REC-20261201-001': 100 }), '');
    eq('5 · lote sem ponto: sem aviso', abrir({ 'REC-20261203-003': 10 }), '');
    eq('5 · lote de outra etapa (SEC), mesmo com ponto: sem aviso', abrir({ 'SEC-20261201-004': 10 }), '');
    abrir({ 'REC-20261201-001': 100 }); P.el('sel-op').value = 'OP-1'; P.run('atualizarAbrir()');
    eq('5 · com o aviso, o «Guardar» segue ligado (só avisa)', P.el('btn-guardar').disabled, false);
  });

  /* 6 · os avisos do servidor na volta */
  await secao('6', async () => {
    const volta = { org: ORG, quando: agora(), resultados: [{ token: 'tk-1', ok: true, codigo: 'REC-20261211-001', avisos: ['Ponto Rio Azul passou da capacidade (1.150 de 1.000 kg).'] }, { token: 'tk-2', ok: true, codigo: 'REC-20261211-002', avisos: [] }] };
    const P = await abre({ hash: '#r=' + b64url(JSON.stringify(volta)) });
    const f = P.db().fila || [], a = f.find(i => i.token === 'tk-1') || {}, b = f.find(i => i.token === 'tk-2') || {};
    eq('6 · a volta guarda `it.avisos` no item (só quando vem não vazio)', [a.estado, a.avisos, b.estado, 'avisos' in b], ['enviado', ['Ponto Rio Azul passou da capacidade (1.150 de 1.000 kg).'], 'enviado', false]);
    ok(/2 na planilha · 1 aviso/.test(P.el('toast').textContent), '6 · o aviso flutuante conta: «… · 1 aviso» · «' + P.el('toast').textContent + '»');
    const h = P.inicio();
    ok(/data-aviso-item="1"[^>]*>Ponto Rio Azul passou da capacidade \(1\.150 de 1\.000 kg\)\.<\/div>/.test(h), '6 · a lista de lançamentos mostra o aviso ao lado do item enviado');
  });

  /* 7 · cadastro SEM os campos novos = o comportamento de hoje */
  await secao('7', async () => {
    const P = await abre({ loja: LOJA([rec('tk-v', 'guardado', 50, { comunidade: 'C1', comunidadeNome: 'Comunidade Um' })], CAD_VELHO()) });
    eq('7 · Receber em Comunidade Um: só as famílias da casa (pelo id e pelo nome), sem «mora em»', familias(P.receber({ comunidade: 'C1', produto: 'Fruto Exemplo' })), [['F1', ''], ['F3', '']]);
    P.receber({ comunidade: 'C1', produto: 'Fruto Exemplo', itens: [{ familia: 'F1', nome: 'Ana Exemplo', kg: '999999' }] }); P.el('sel-op').value = 'OP-1'; P.run('atualizarGuardar()');
    eq('7 · sem capacidade no cadastro: nenhum aviso no Receber, botão ligado', [vis(P.el('slot-capacidade').innerHTML), P.el('btn-guardar').disabled], ['', false]);
    P.run("TELA = { nome:'abrir', form:{ etapa:'SEC', lotes:{ 'REC-20261201-001': { kg:'1', naoAcabou:false } }, obs:'' } }; render(); atualizarAbrir();");
    eq('7 · sem mínimo no cadastro: nenhum aviso no Abrir', vis(P.el('slot-despacho').innerHTML), '');
    const h = P.inicio();
    ok(!/id="btn-receber-ponto"/.test(h) && !/link-ponto-aparelho|ponto de coleta/i.test(h), '7 · r1 · o Início de hoje, sem o link do ponto (nenhum ponto tem capacidade nem mínimo: o recurso não liga)');
    const he = P.estoque('ponto');
    ok(/<h2>Estoque por etapa<\/h2>/.test(he) && !/data-aba=|id="estoque-ponto"/.test(he), '7 · r1 · Estoque sem a aba «Por ponto» (mesmo com a aba «ponto» lembrada na sessão)');
    ok(/<p class="lbl">De qual comunidade\?<\/p>/.test(P.receber({ comunidade: '' })), '7 · r1 · o Receber pergunta «De qual comunidade?»');
  });

  /* 8 · r1 (crítica de 11/12): a régua de ligar, «outras» só por id, casa sem acento, arredondamento, filtro de cadeia, avisos velhos e ponto por organização */
  await secao('8', async () => {
    /* G1 · organização sem pontos: a comunidade é a ORIGEM; lote com `[7]` preenchido, comunidades SEM capacidade nem mínimo → o recurso não liga */
    const ORIGEM = () => CAD({ comunidades: [['P1', 'Água Branca'], ['P2', 'Ponto Igarapé', 0, '']], lotes: [L('REC-20261201-001', 900, 'REC', 'P1')] });
    const G = await abre({ loja: LOJA(FILA(), ORIGEM(), { pontoDoAparelho: { [ORG]: 'P1' } }) });
    let h = G.inicio();
    ok(!/id="btn-receber-ponto"|link-ponto-aparelho|link-estoque-ponto|ponto de coleta/i.test(h) && /<button class="ac prim" id="btn-receber">/.test(h),
      '8 · G1 · comunidades sem capacidade/mínimo (com `[7]` no lote e ponto lembrado): Início sem «Receber em…», sem link do ponto, tile laranja de sempre');
    h = G.estoque('ponto');
    ok(/<h2>Estoque por etapa<\/h2>/.test(h) && !/data-aba=|id="estoque-ponto"|parados em/.test(h), '8 · G1 · …Estoque sem a aba «Por ponto» (nada de «900 kg parados em Água Branca»)');
    G.run('ligarInicio()');
    eq('8 · G1 · …o Receber não abre no ponto lembrado e pergunta «De qual comunidade?»', [G.run("formReceber_().comunidade"), /<p class="lbl">De qual comunidade\?<\/p>/.test(G.receber({ comunidade: '' }))], ['', true]);
    const hf = G.receber({ comunidade: 'P1', produto: 'Fruto Exemplo' });
    ok(/<p class="lbl">Marcar famílias de Água Branca · /.test(hf) && /aria-label="Famílias da comunidade"/.test(hf) && !/ponto/i.test(vis(hf).replace(/Ponto Igarapé|Ponto Vazio/g, '')),
      '8 · G1 · …e a lista diz «Marcar famílias de Água Branca» (o par «nesta comunidade»), sem «ponto»');
    G.receber({ comunidade: 'P1', produto: 'Fruto Exemplo', itens: [{ familia: 'F1', nome: 'Ana Exemplo', kg: '5' }] }); G.el('sel-op').value = 'OP-1'; G.run('guardar()');
    eq('8 · G1 · …o payload segue com `pontoEntrega` (o servidor grava `Ponto_Entrega` de qualquer forma)', ((G.db().fila || []).slice(-1)[0] || {}).payload.pontoEntrega, 'P1');
    const M = await abre({ loja: LOJA([], CAD({ comunidades: [['P1', 'Ponto Rio Azul', null, 300], ['P2', 'Ponto Igarapé']] })) });
    ok(/id="link-ponto-aparelho"/.test(M.inicio()) && /data-aba="ponto"/.test(M.estoque('etapa')), '8 · G1 · controle: só o mínimo de despacho (sem capacidade) já liga, como no app');

    /* M1 · «outras» só pelo ID, como o servidor (`familiaEntregaEm_` do Escrita.gs recusa o nome) */
    const N = await abre({ loja: LOJA([], CAD({ familias: [['F1', 'Ana Exemplo', 'P1', ''], ['F6', 'Gil Exemplo', 'P2', 'Ponto Rio Azul'], ['F7', 'Hugo Exemplo', 'P2', ' P1 ']] })) });
    eq('8 · M1 · família com «outras» pelo NOME fica fora da lista do ponto; pelo id (com espaço) entra', familias(N.receber({ comunidade: 'P1', produto: 'Fruto Exemplo' })).map(x => x[0]), ['F1', 'F7']);

    /* 7 · a casa compara sem acento e sem maiúscula, como o `chaveTexto_` do servidor */
    const A = await abre({ loja: LOJA([], CAD({ comunidades: [['P1', 'Ponto Rio Azul', 1000, 500], ['P4', 'Água Branca']], familias: [['F8', 'Iara Exemplo', 'agua  BRANCA', ''], ['F9', 'Juca Exemplo', 'P1', '']] })) });
    eq('8 · casa «agua  BRANCA» (sem acento, maiúscula, espaço duplo) aparece em «Água Branca»', familias(A.receber({ comunidade: 'P4', produto: 'Fruto Exemplo' })), [['F8', '']]);

    /* 6 · o Início e o Estoque comparam o número que mostram (1.000,4 de 1.000) · H10-1129: o número mostrado é o REAL (2 casas), e 1.000,4 passa */
    const R = await abre({ loja: LOJA([], CAD({ lotes: [L('REC-20261201-001', 1000.4, 'REC', 'P1')] }), { pontoDoAparelho: { [ORG]: 'P1' } }) });
    h = vis(R.inicio());
    ok(/Estoque em Ponto Rio Azul: 1\.000,4 kg de 1\.000 kg · passou da capacidade ›/.test(h), '8 · H10-1129 · 1.000,4 de 1.000 no Início: «1.000,4 kg de 1.000 kg · passou da capacidade» (o real, e o «passou» do mesmo número) · «' + (h.match(/Estoque em [^›]*›/) || [''])[0] + '»');
    h = R.estoque('ponto');
    ok(/<span>1\.000,4 de 1\.000 kg<\/span>/.test(h) && /data-passou/.test(h) && /class="passou"/.test(h), '8 · H10-1129 · 1.000,4 de 1.000 no Estoque por ponto: «1.000,4 de 1.000 kg», com o aviso e a barra no tom de «passou»');

    /* 3b · o Estoque por ponto respeita o filtro de cadeia */
    const lOutra = ['REC-20261205-006', 'Outro Fruto', 'Outra Cadeia', 120, 'REC', 0, 3, 'P1'];
    const F = await abre({ loja: LOJA(FILA(), CAD({ materias: [['Fruto Exemplo', 'Cadeia Exemplo'], ['Outro Fruto', 'Outra Cadeia']], lotes: CAD().lotes.concat([lOutra]) })) });
    const p1 = () => (grupos(F.estoque('ponto')).find(g => g[0] === 'P1') || [])[1];
    const semFiltro = p1(); F.run("FILTRO = 'Cadeia Exemplo'"); const comFiltro = p1(); F.run("FILTRO = ''");
    eq('8 · o Estoque por ponto respeita o filtro de cadeia: P1 = 970 sem filtro, 850 na «Cadeia Exemplo» (sai o lote da Outra Cadeia)', [semFiltro, comFiltro], [970, 850]);

    /* 3a · a volta sem aviso apaga o aviso velho do item */
    const v1 = { org: ORG, quando: agora(), resultados: [{ token: 'tk-1', ok: true, transitorio: true, pendente: true, mensagem: 'o Google demorou', avisos: ['Ponto Rio Azul passou da capacidade.'] }] };
    const V = await abre({ hash: '#r=' + b64url(JSON.stringify(v1)) });
    const v2 = { org: ORG, quando: agora(), resultados: [{ token: 'tk-1', ok: true, codigo: 'REC-20261211-001' }] };
    const V2p = await abre({ hash: '#r=' + b64url(JSON.stringify(v2)), loja: Object.assign({}, V.loja) });
    const i1 = (V.db().fila || []).find(i => i.token === 'tk-1') || {}, i2 = (V2p.db().fila || []).find(i => i.token === 'tk-1') || {};
    eq('8 · a 1ª volta guarda o aviso; a 2ª volta, sem aviso, não deixa o aviso velho no item', [i1.avisos, 'avisos' in i2, /data-aviso-item/.test(V2p.inicio())], [['Ponto Rio Azul passou da capacidade.'], false, false]);

    /* 3c · aparelho com 2 organizações: o ponto lembrado é POR organização */
    const DUAS = [{ id: ORG, nome: 'Organização A', grupo: 'producao' }, { id: 'org-teste-b', nome: 'Organização B', grupo: 'producao' }];
    const loja2 = qual => ({ lu_lista_porteiro_v1: JSON.stringify({ orgs: DUAS, em: agora(), quem: 'org' }),
      estoque_offline_v1: JSON.stringify({ fila: [], cadastros: { [ORG]: CAD(), 'org-teste-b': CAD() }, operador: {}, orgOffline: qual, recebidas: [ORG, 'org-teste-b'], pontoDoAparelho: { [ORG]: 'P1' } }) });
    const OA = await abre({ loja: loja2(ORG) }), OB = await abre({ loja: loja2('org-teste-b') });
    eq('8 · ponto lembrado só na organização A: Início da A com «Receber em Ponto Rio Azul», o da B sem', [OA.run('orgAtual().id'), /id="btn-receber-ponto"/.test(OA.inicio()), OB.run('orgAtual().id'), /id="btn-receber-ponto"|Receber em/.test(OB.inicio())],
      [ORG, true, 'org-teste-b', false]);
  });

  /* 9 · os 3 menores da crítica do ponto (H10-1116 · H10-1117 · H10-1115, 11/12) */
  await secao('9', async () => {
    /* H10-1116 · UM só valor (o kg que a tela mostra) alimenta o «X de C kg», o % e o «passou em N kg» — no Estoque por ponto, no Início e no aviso do Receber.
       H10-1129 (Tobia 11/12: «sem arredondamento em nenhum número») · esse valor deixa de ser o inteiro e passa a ser o kg REAL (até 2 casas, D14: o que o servidor grava com `round2_`); o % tem 2 casas fixas.
       A coerência do H10-1116 segue: nunca «100,00 %» ao lado de «passou» (a sobra menor que 0,005 % diz «mais de 100,00 %») */
    const estP1 = async (kg, cap) => { const E = await abre({ loja: LOJA([], CAD({ comunidades: [['P1', 'Ponto Rio Azul', cap || 1000, 500]], lotes: [L('REC-20261201-001', kg, 'REC', 'P1')] }), { pontoDoAparelho: { [ORG]: 'P1' } }) });
      const h = E.estoque('ponto'), v = vis(h);
      return { de: (h.match(/data-ponto="P1"[^>]*><h3><b>[^<]*<\/b><span>([^<]*)<\/span>/) || [])[1], pct: (h.match(/data-barra="1">[^]*?<span class="kg">([^<]*)<\/span>/) || [])[1],
        passou: (v.match(/Passou da capacidade em ([^ ]+) kg/) || [])[1] || null, barra: /<i class="passou"/.test(h), inicio: (vis(E.inicio()).match(/Estoque em Ponto Rio Azul: [^›]*›/) || [''])[0] }; };
    eq('9 · 1129 · 1.000,6 de 1.000 no Estoque por ponto: «1.000,6 de 1.000 kg», «100,06 %» e «passou em 0,6 kg» · barra em alerta · Início igual',
      await estP1(1000.6), { de: '1.000,6 de 1.000 kg', pct: '100,06 %', passou: '0,6', barra: true, inicio: 'Estoque em Ponto Rio Azul: 1.000,6 kg de 1.000 kg · passou da capacidade ›' });
    eq('9 · 1129 · 999,6 de 1.000: «999,6 de 1.000 kg», «99,96 %», sem «passou»', await estP1(999.6),
      { de: '999,6 de 1.000 kg', pct: '99,96 %', passou: null, barra: false, inicio: 'Estoque em Ponto Rio Azul: 999,6 kg de 1.000 kg ›' });
    eq('9 · 1129 · 1.000,4 de 1.000: «1.000,4 de 1.000 kg», «100,04 %», «passou em 0,4 kg» (antes do H10-1129: «1.000 de 1.000», sem «passou»)', await estP1(1000.4),
      { de: '1.000,4 de 1.000 kg', pct: '100,04 %', passou: '0,4', barra: true, inicio: 'Estoque em Ponto Rio Azul: 1.000,4 kg de 1.000 kg · passou da capacidade ›' });
    eq('9 · 1129 · o % vem do MESMO kg: 10,4 de 10 mostra «10,4 de 10 kg» e «104,00 %» (nunca 104 % ao lado de «10 de 10»)', await estP1(10.4, 10),
      { de: '10,4 de 10 kg', pct: '104,00 %', passou: '0,4', barra: true, inicio: 'Estoque em Ponto Rio Azul: 10,4 kg de 10 kg · passou da capacidade ›' });
    eq('9 · 1129 · coerência do 1116: 10.000,4 de 10.000 (100,004 %) com «passou» diz «mais de 100,00 %», nunca «100,00 %»', await estP1(10000.4, 10000),
      { de: '10.000,4 de 10.000 kg', pct: 'mais de 100,00 %', passou: '0,4', barra: true, inicio: 'Estoque em Ponto Rio Azul: 10.000,4 kg de 10.000 kg · passou da capacidade ›' });
    eq('9 · 1129 · exatamente na capacidade: «1.000 de 1.000 kg», «100,00 %», sem «passou»', await estP1(1000),
      { de: '1.000 de 1.000 kg', pct: '100,00 %', passou: null, barra: false, inicio: 'Estoque em Ponto Rio Azul: 1.000 kg de 1.000 kg ›' });
    const P = await abre();
    const avisoRec = kg => { P.receber({ comunidade: 'P1', produto: 'Fruto Exemplo', itens: [{ familia: 'F1', nome: 'Ana Exemplo', kg }] }); P.el('sel-op').value = 'OP-1'; P.run('atualizarGuardar()'); return vis(P.el('slot-capacidade').innerHTML); };
    eq('9 · 1129 · Receber: 850 + 150,6 = 1.000,6 → «ficará com 1.000,6 kg de 1.000 kg» (o número que o Estoque por ponto vai mostrar)', avisoRec('150,6'), 'Ponto Rio Azul passa da capacidade: ficará com 1.000,6 kg de 1.000 kg. Combine a retirada.');
    eq('9 · 1129 · Receber: 850 + 150,4 = 1.000,4 → AVISA (antes do H10-1129 o inteiro 1.000 calava o aviso)', avisoRec('150,4'), 'Ponto Rio Azul passa da capacidade: ficará com 1.000,4 kg de 1.000 kg. Combine a retirada.');
    eq('9 · 1129 · Receber: 850 + 150 = 1.000 → sem aviso (igual à capacidade não passa)', avisoRec('150'), '');

    /* H10-1117 r2 · a PROVA é o LOTE, não o relógio. O retrato não carrega o token do envio (`cadastrosOffline_`, Offline.gs: [código, produto, cadeia, saldo, etapa, sub, dias, ponto]),
       e o retrato da volta é SEMPRE posterior à tentativa (r1: a regra do tempo escondia o Receber que o cadeado recusou). O item transitório só sai da soma quando o retrato DA VOLTA
       traz um lote REC NOVO (fora do retrato que o aparelho guardava) com o mesmo produto, ponto e kg; cada lote absorve UM item; a recusa «nada foi gravado» nunca marca.
       As respostas têm a forma do servidor: `processarItemOffline_` (erro do `comLock_` + `mensagem` = TRANSITORIO_OFFLINE_). */
    const MSG_T = 'não deu para gravar agora (o Google estava ocupado ou demorou) — fica guardado no aparelho; envie de novo, sem lançar outra vez: o que já entrou não entra duas vezes';
    const CADEADO = 'Outra gravação está em andamento. Tente de novo em instantes.';
    const CAIU = 'O Google demorou a responder e a gravação pode ter ficado pela metade. Toque em salvar de novo — repetir não duplica e termina o que faltou.';
    const resT = (tk, erro) => ({ token: tk, tipo: 'receber', ok: false, pendente: true, transitorio: true, erro, mensagem: MSG_T });
    const NOVO = L('REC-20261211-009', 250, 'REC', 'P1'), JA = L('REC-20261210-008', 250, 'REC', 'P1');
    const COM = (...ls) => CAD({ lotes: CAD().lotes.concat(ls) });
    const volta = (res, cad) => Object.assign({ org: ORG, quando: agora(), resultados: res }, cad ? { cadastros: cad } : {});
    const mede = async (v, loja) => { const E = await abre(Object.assign({ hash: '#r=' + b64url(JSON.stringify(v)) }, loja ? { loja } : {}));
      const he = E.estoque('etapa'), p1 = (grupos(E.estoque('ponto')).find(g => g[0] === 'P1') || [])[1], rec = +((he.match(/data-grupo="REC" data-kg="([^"]*)"/) || [])[1]);
      const hi = E.inicio(), abrir = +((hi.match(/id="n-abrir">(\d+)</) || [])[1]), pode = (vis(hi).match(/pode já estar na planilha/g) || []).length;
      E.receber({ comunidade: 'P1', produto: 'Fruto Exemplo', itens: [{ familia: 'F1', nome: 'Ana Exemplo', kg: '160' }] }); E.el('sel-op').value = 'OP-1'; E.run('atualizarGuardar()');
      return { p1, rec, abrir, pode, aviso: vis(E.el('slot-capacidade').innerHTML), marcas: (E.db().fila || []).filter(i => i.loteNoRetrato).map(i => [i.token, i.loteNoRetrato]), E }; };
    const sem = o => { const c = Object.assign({}, o); delete c.E; return c; };
    const AVISO = kg => 'Ponto Rio Azul passa da capacidade: ficará com ' + kg + ' kg de 1.000 kg. Combine a retirada.';
    /* S1 · o grave da r1: cadeado ocupado (nada foi gravado), retrato da volta SEM o lote → o item SOMA */
    eq('9 · 1117 r2 · S1 · cadeado ocupado («Outra gravação está em andamento»), retrato da volta sem o lote: o Receber SOMA · P1 850 · REC 1.240 · «Abrir» 5 · aviso «ficará com 1.010 kg de 1.000 kg» · sem «pode já estar na planilha»',
      sem(await mede(volta([resT('tk-1', CADEADO)], CAD()))), { p1: 850, rec: 1240, abrir: 5, pode: 0, aviso: AVISO('1.010'), marcas: [] });
    eq('9 · 1117 r2 · S1 · cadeado ocupado e o retrato traz um lote REC novo que casa (de outro aparelho): a recusa «nada foi gravado» NUNCA marca · P1 = 600 + 250 + 250',
      sem(await mede(volta([resT('tk-1', CADEADO)], COM(NOVO)))), { p1: 1100, rec: 1490, abrir: 6, pode: 0, aviso: AVISO('1.260'), marcas: [] });
    eq('9 · 1117 r2 · S1 · volta transitória SEM cadastros: nada a provar, o item soma (sem relógio)',
      sem(await mede(volta([resT('tk-1', CAIU)]))), { p1: 850, rec: 1240, abrir: 5, pode: 0, aviso: AVISO('1.010'), marcas: [] });
    /* S2 · o objetivo do 1117: o servidor gravou e caiu, o retrato da volta traz o lote REC NOVO que casa → não soma 2× */
    const s2 = await mede(volta([resT('tk-1', CAIU)], COM(NOVO)));
    eq('9 · 1117 r2 · S2 · o Google caiu depois de gravar e o retrato da volta traz o lote novo (250 kg, P1, mesmo produto): NÃO soma 2× · P1 850 (não 1.100) · REC 1.240 (não 1.490) · aviso «1.010» (não «1.260») · a fila diz «pode já estar na planilha»',
      sem(s2), { p1: 850, rec: 1240, abrir: 5, pode: 1, aviso: AVISO('1.010'), marcas: [['tk-1', 'REC-20261211-009']] });
    const s2b = await mede(volta([resT('tk-1', CAIU)]), Object.assign({}, s2.E.loja));
    eq('9 · 1117 r2 · S2 · a volta transitória seguinte, sem cadastros, mantém a prova (o lote segue na planilha): P1 850', [s2b.p1, s2b.marcas], [850, [['tk-1', 'REC-20261211-009']]]);
    const s2c = await mede({ org: ORG, quando: agora(), resultados: [{ token: 'tk-1', ok: true, repetido: true, codigo: 'REC-20261211-009' }] }, Object.assign({}, s2.E.loja));
    eq('9 · 1117 r2 · S2 · a volta que confirma (`repetido`): o item sai de transitório e perde a marca', [((s2c.E.db().fila || []).find(i => i.token === 'tk-1') || {}).estado, s2c.marcas], ['enviado', []]);
    /* S3 · o lote do retrato que casa mas JÁ estava no retrato anterior não é prova */
    eq('9 · 1117 r2 · S3 · o retrato traz um lote REC que já existia no retrato anterior (casa por produto, ponto e kg): o item SOMA · P1 = 600 + 250 + 250',
      sem(await mede(volta([resT('tk-1', CAIU)], COM(JA)), LOJA(FILA(), COM(JA)))), { p1: 1100, rec: 1490, abrir: 6, pode: 0, aviso: AVISO('1.260'), marcas: [] });
    const s3b = await mede(volta([resT('tk-1', CAIU)], COM(L('REC-20261211-010', 249.5, 'REC', 'P1'), L('REC-20261211-011', 250, 'REC', 'P2'), ['REC-20261211-012', 'Outro Fruto', 'Cadeia Exemplo', 250, 'REC', 0, 3, 'P1'])));
    eq('9 · 1117 r2 · S3 · lote novo de outro kg (249,5), de outro ponto (P2) ou de outro produto: nenhum absorve o item · P1 = 600 + 249,5 + 250 do Outro Fruto + 250 do item',
      [s3b.p1, s3b.pode, s3b.marcas], [1349.5, 0, []]);
    /* S4 · dois itens transitórios iguais e UM lote novo: só um é absorvido */
    const DOIS = FILA().concat([rec('tk-5', 'guardado', 250, { comunidade: 'P1', comunidadeNome: 'Ponto Rio Azul', pontoEntrega: 'P1' })]);
    eq('9 · 1117 r2 · S4 · dois Receber transitórios iguais (250 kg, P1) e UM lote novo no retrato: só o 1º é absorvido · P1 = 600 + 250 do lote + 250 do outro item',
      sem(await mede(volta([resT('tk-1', CAIU), resT('tk-5', CAIU)], COM(NOVO)), LOJA(DOIS))), { p1: 1100, rec: 1490, abrir: 6, pode: 1, aviso: AVISO('1.260'), marcas: [['tk-1', 'REC-20261211-009']] });

    /* H10-1115 · «outras» compara o id COM caixa, como o servidor (`familiaEntregaEm_`, Escrita.gs: `String(x).trim() === String(idCom)`): «p1» ≠ «P1» → fora; «P1» → dentro */
    const C = await abre({ loja: LOJA([], CAD({ familias: [['F1', 'Ana Exemplo', 'P1', ''], ['F6', 'Gil Exemplo', 'P2', 'p1'], ['F7', 'Hugo Exemplo', 'P2', 'P1'], ['F8', 'Iara Exemplo', 'P3', 'P3; p1 ']] })) });
    eq('9 · 1115 · «outras» com o id em minúscula («p1») fica FORA do Ponto Rio Azul (P1), como no servidor; «P1» entra', familias(C.receber({ comunidade: 'P1', produto: 'Fruto Exemplo' })).map(x => x[0]), ['F1', 'F7']);
  });

  /* 10 · H10-1126 · ponto INATIVO (`comunidades[i][4] === false`, H10-1114 no servidor) não liga o «ponto de coleta» nem aparece nas grades; o pacote de antes (4 posições) = ativo */
  await secao('10', async () => {
    const grade = h => { const o = []; let m; const re = /data-(?:com|ponto-aparelho)="([^"]*)"/g; while ((m = re.exec(h))) o.push(m[1]); return o; };
    const INATIVO = () => CAD({ comunidades: [['P9', 'Ponto Velho', 2000, null, false], ['P2', 'Ponto Igarapé', null, null, true], ['P3', 'Ponto Vazio']], lotes: [L('REC-20261201-001', 900, 'REC', 'P2')] });
    const I = await abre({ loja: LOJA([], INATIVO(), { pontoDoAparelho: { [ORG]: 'P2' } }) });
    let h = I.inicio();
    ok(!/id="btn-receber-ponto"|link-ponto-aparelho|link-estoque-ponto|ponto de coleta/i.test(h) && /<button class="ac prim" id="btn-receber">/.test(h),
      '10 · 1126 · o único ponto com limite está INATIVO (P9, 2.000 kg, [4] = false): Início sem «ponto de coleta», sem «Receber em…», tile laranja de sempre');
    ok(/<h2>Estoque por etapa<\/h2>/.test(I.estoque('ponto')) && !/data-aba=|id="estoque-ponto"/.test(I.estoque('ponto')), '10 · 1126 · …Estoque sem a aba «Por ponto»');
    const hr = I.receber({ comunidade: '' });
    eq('10 · 1126 · …o Receber pergunta «De qual comunidade?» e a grade não oferece o P9 inativo (o P3 do pacote de antes, sem [4], segue)', [/<p class="lbl">De qual comunidade\?<\/p>/.test(hr), grade(hr)], [true, ['P2', 'P3']]);
    const ATIVO = () => CAD({ comunidades: [['P9', 'Ponto Velho', 2000, null, false], ['P1', 'Ponto Rio Azul', 1000, 500, true], ['P3', 'Ponto Vazio']] });
    const A = await abre({ loja: LOJA([], ATIVO()) });
    ok(/id="link-ponto-aparelho"/.test(A.inicio()), '10 · 1126 · controle: com um ponto ATIVO com limite (P1, [4] = true) o recurso liga');
    eq('10 · 1126 · …e as duas grades (Receber e «Ponto deste aparelho») oferecem P1 e P3, sem o P9 inativo', [grade(A.receber({ comunidade: '' })), grade((A.run("TELA = { nome:'ponto' }; render();"), A.html()))], [['P1', 'P3'], ['P1', 'P3']]);
    const K = await abre({ loja: LOJA([], ATIVO(), { pontoDoAparelho: { [ORG]: 'P9' } }) });
    K.run("TELA = { nome:'ponto' }; render();");
    eq('10 · 1126 · o ponto JÁ escolhido no aparelho segue na grade «Ponto deste aparelho» mesmo inativo (como o app faz com o chip da família), aceso', [grade(K.html()), /class="opc on" data-ponto-aparelho="P9"/.test(K.html())], [['P9', 'P1', 'P3'], true]);
    const V = await abre({ loja: LOJA([], CAD({ comunidades: [['P9', 'Ponto Velho', 2000, null], ['P8', 'Ponto Novo', null, null]] })) });
    ok(/id="link-ponto-aparelho"/.test(V.inicio()) && grade(V.receber({ comunidade: '' })).join() === 'P9,P8', '10 · 1126 · pacote de antes (4 posições, sem `ativa`): o ponto com limite liga como hoje e aparece na grade');
  });
  return { falhas, log };
}

const MUT = [
  ['H10-1133 · o aviso do mínimo volta a «valer o transporte»', "kg; o mínimo para despachar é ' + kgTxt(min)", "kg; o mínimo para valer o transporte é ' + kgTxt(min)"],
  ['a família de outra casa some (tira o `outras`)', "  var o = String(fa[3] == null ? '' : fa[3]).trim(); if (!o) return false;", "  var o = ''; if (!o) return false;"],
  ['o Estoque por ponto soma lote de etapa que não é REC', "if (l.etapa !== 'REC' || !(l.saldo > 0.001)", "if (!(l.saldo > 0.001)"],
  ['o Estoque por ponto esquece a fila guardada', "if (l.etapa !== 'REC' || !(l.saldo > 0.001)", "if (l.local || l.etapa !== 'REC' || !(l.saldo > 0.001)"],
  ['o item de antes (só `comunidade`) perde o ponto', "ponto: p.pontoEntrega || p.comunidade || ''", "ponto: p.pontoEntrega || ''"],
  ['lote sem `[7]` vai ao 1º ponto (inventa)', "var c = pontoDe_(cad, l.ponto), g = c ? mapa[c[0]] : ni;", "var c = pontoDe_(cad, l.ponto) || (cad.comunidades || [])[0], g = c ? mapa[c[0]] : ni;"],
  ['o aviso de capacidade trava o botão', "&& sop && sop.value);\n  var sc = document.getElementById('slot-capacidade');", "&& sop && sop.value) || !!avisoCapacidadeHtml_(ler(), orgAtual(), ler().cadastros[orgAtual().id], f);\n  var sc = document.getElementById('slot-capacidade');"],
  ['a capacidade compara ≥ em vez de >', "if (!(fica > cap)) return '';", "if (!(fica >= cap)) return '';"],
  ['o mínimo de despacho compara ≤ em vez de <', "if (!min || !(soma < min)) return '';", "if (!min || !(soma <= min)) return '';"],
  ['o despacho mínimo mistura pontos', "if (!c || (ponto && ponto[0] !== c[0])) return '';", "if (!c) return '';"],
  ['o payload perde `pontoEntrega`', "pontoEntrega: f.comunidade, ", ""],
  ['a volta ignora `res.avisos`', "{ it.avisos = res.avisos.map(String); nAvisos += it.avisos.length; }", "{ }"],
  ['o ponto lembrado não abre o Receber nele', "comunidade: p ? p[0] : '' }; }", "comunidade: '' }; }"],
  ['some o «mora em»', "(casa ? '<small class=\"nota-linha\" data-mora=\"1\"", "(false ? '<small class=\"nota-linha\" data-mora=\"1\""],
  ['o Estoque por ponto não avisa a capacidade passada', "(passou ? '<p class=\"aviso-saida\" data-passou", "(false ? '<p class=\"aviso-saida\" data-passou"],
  ['G1 · a régua de ligar vira «sempre» (comunidade de origem vira ponto)', "function trabalhaComPontos_(cad){ return ((cad && cad.comunidades) || []).some(", "function trabalhaComPontos_(cad){ return true || ((cad && cad.comunidades) || []).some("],
  ['G1 · a régua de ligar só olha a capacidade (esquece o mínimo)', "(capDe_(c) > 0 || minDe_(c) > 0); }); }", "(capDe_(c) > 0); }); }"],
  ['1126 · a régua de ligar esquece o `ativaPac_` (ponto inativo com limite liga)', "return ativaPac_(c) && (capDe_(c) > 0 || minDe_(c) > 0); }); }", "return (capDe_(c) > 0 || minDe_(c) > 0); }); }"],
  ['1126 · as grades oferecem o ponto inativo', "return ativaPac_(c) || (!!idAtual && c[0] === idAtual); }); }", "return true; }); }"],
  ['1126 · a grade esquece o ponto já escolhido inativo', "return ativaPac_(c) || (!!idAtual && c[0] === idAtual); }); }", "return ativaPac_(c); }); }"],
  ['1126 · o pacote de antes (sem [4]) vira inativo', "function ativaPac_(c){ return !!c && c[4] !== false; }", "function ativaPac_(c){ return !!c && c[4] === true; }"],
  ['M1 · «outras» volta a aceitar o NOME do ponto', "return String(x).trim() === String(com[0]).trim(); });", "return mesmoPonto_(x, com); });"],
  ['a casa compara com acento', "function chavePonto_(v){ return semAcento(v).replace(", "function chavePonto_(v){ return String(v == null ? '' : v).toLowerCase().replace("],
  ['a barra acima de 100 % fica no laranja de sempre', "(passou ? ' class=\"passou\"' : '')", "''"],
  ['o Estoque por ponto ignora o filtro de cadeia', "(filtro && l.cadeia !== filtro)", "(false)"],
  ['a volta sem aviso deixa o aviso velho no item', "nAvisos += it.avisos.length; } else delete it.avisos;", "nAvisos += it.avisos.length; }"],
  ['o ponto lembrado sem chave por organização', "var id = org && (db.pontoDoAparelho || {})[org.id];", "var id = org && Object.keys(db.pontoDoAparelho || {}).map(function(k){ return db.pontoDoAparelho[k]; })[0];"],
  ['o tile «Receber» segue laranja com ponto lembrado', "'<button class=\"ac\" id=\"btn-receber\"><span class=\"n\">&nbsp;</span><span class=\"v\">Receber</span><span class=\"s\">outro ponto", "'<button class=\"ac prim\" id=\"btn-receber\"><span class=\"n\">&nbsp;</span><span class=\"v\">Receber</span><span class=\"s\">outro ponto"],
  ['o aviso de capacidade volta a dizer «O ponto»', "role=\"status\" style=\"margin:12px 0 0\"><b>' + esc(c[1])", "role=\"status\" style=\"margin:12px 0 0\">O ponto <b>' + esc(c[1])"],
  ['o aviso flutuante volta a dizer «do ponto»', "'Este aparelho agora é de ' + p[1]", "'Este aparelho agora é do ponto ' + p[1]"],
  ['o Início com ponto lembrado esconde o Abrir', "'<button class=\"ac' + (nAbrir ? ' prim' : '') + '\" id=\"btn-abrir\">", "(pontoDoAparelho_(db, org, cad) ? '<i ' : '<button class=\"ac' + (nAbrir ? ' prim' : '') + '\" ') + 'id=\"btn-abrir\">"],
  /* H10-1129 · os 2 mutantes do H10-1116 «o Início / o Estoque por ponto compara o kg sem arredondar» saíram: com o kg real (até 2 casas, D14; o `kgNoPonto_` já vem do `arred2`) eles viraram EQUIVALENTES.
     No lugar, os 5 abaixo devolvem o arredondamento (ou tiram a coerência) e ficam vermelhos */
  ['1129 · o Estoque por ponto volta ao kg inteiro (1.000,4 «1.000 de 1.000», sem passar)', "kg = arred2(g.kg), pct = cap", "kg = Math.round(g.kg), pct = cap"],
  ['1129 · o aviso do Receber volta ao inteiro (1.000,4 cala)', "var fica = arred2(kgNoPonto_(", "var fica = Math.round(kgNoPonto_("],
  ['1129 · o Início volta ao inteiro (1.000,4 «1.000 kg de 1.000 kg»)', "var kg = arred2(kgNoPonto_(db, org, cad, p[0]))", "var kg = Math.round(kgNoPonto_(db, org, cad, p[0]))"],
  ['1129 · coerência do 1116: «100,00 %» ao lado de «passou»', "return (kg > cap && t === pctTxt(1)) ? 'mais de ' + t : t;", "return t;"],
  ['1129 · o % da capacidade volta ao inteiro', "pctCapTxt_(kg, cap) + '</span></div>'", "kgTxt(Math.round(kg / cap * 100)) + ' %</span></div>'"],
  ['1117 r2 · (m-a) marca sempre, como antes (sem lote que case)', "  if (!l) return '';\n  l.livre = false; return l.codigo;", "  if (!l) return 'sempre';\n  l.livre = false; return l.codigo;"],
  ['1117 r2 · (m-b) ignora a recusa «nada foi gravado» (cadeado)', "/nada foi gravado|outra gravação está em andamento/i.test(", "/(?!)/.test("],
  ['1117 r2 · (m-c) aceita lote que já estava no retrato anterior', "return l && l[4] === 'REC' && !antes[String(l[0])]; })", "return l && l[4] === 'REC'; })"],
  ['1117 r2 · (m-d) um lote absorve 2 itens', "  l.livre = false; return l.codigo;", "  return l.codigo;"],
  ['1117 r2 · a projeção volta a somar o item absorvido', "    if (talvezNaPlanilha_(it)) return;", "    if (false) return;"],
  ['1117 r2 · o kg não entra no casamento', " && Math.abs(n.kg - kg) < 1e-6 && ", " && "],
  ['1117 r2 · o ponto não entra no casamento', " && mesmoPontoDoLote_(cad, n.ponto, ponto); });", "; });"],
  ['1117 r2 · o item confirmado fica com a marca velha', "      if (it.transitorio !== true) { delete it.loteNoRetrato; delete it.filhosNoRetrato; }\n", ""],
  ['1117 r2 · o item absorvido não diz «pode já estar na planilha»', "    if (talvezNaPlanilha_(i)) st = st.replace(", "    if (false) st = st.replace("],
  ['1115 · «outras» compara o id sem caixa («p1» = «P1»)', "return String(x).trim() === String(com[0]).trim(); });", "return String(x).trim().toLowerCase() === String(com[0]).trim().toLowerCase(); });"]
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
  console.log('\n' + (ok ? '🟢 lançadora: ponto de coleta (Receber pelo ponto, ponto do aparelho, Estoque por ponto, avisos de capacidade e despacho, avisos da volta) verde · ' + MUT.length + ' mutantes vermelhos'
    : '🔴 ' + base.falhas + ' falha(s), ' + vivos + ' mutante(s) vivo(s), ' + naoAplicou + ' não aplicado(s)'));
  process.exit(ok ? 0 : 1);
})();
