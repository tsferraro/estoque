/* PORTÃO DA LANÇADORA · H10-1031 + H10-1030 · A ESCOLHA «Galpão/Campo × App completo» ANTES DE ENTRAR e A TARJA «TESTE» (c56 · 27/11/2026).
 *
 *   node scripts/teste-entrada-escolha.js                       (de dentro do repositório da lançadora; sai 0 se verde)
 *   node scripts/teste-entrada-escolha.js <outro-index.html>    roda sobre outro arquivo (o «antes», para ver vermelho)
 *
 * Tobia (27/11): «precisava antes escolher entre App Galpão/Campo ou App Completo» · «no uso do Teste, pode ter uma tarja ou algo avisando que é Teste».
 *   1 · quem chega com a organização conhecida (aparelho que lembra, link `?org=`, a lista) vê as DUAS portas (R5, 02/12/2026: a porta dupla aprovada; portão próprio em `teste-porta-sgo.js`); nada sai sozinho;
 *       QR COM lote segue direto à ficha; `?lista=1` segue na lista; a Beta segue como era;
 *   2 · «Galpão/Campo» segue o fluxo de antes (a preparação só começa DEPOIS do toque) e a aba não pergunta de novo; a volta do «Sincronizar» também não;
 *   3 · «App completo» abre o /exec pelo «Abrindo»; o «‹ voltar» e o Voltar do navegador devolvem a escolha; sem sinal, avisa e não grava nada;
 *   4 · A ESCOLHA É DADO: `?modo=galpao | completo` entra direto; «Lembrar a escolha neste aparelho» (desligado por padrão) grava a MESMA chave (`modo`) no aparelho, mas o aparelho que lembra NÃO entra sozinho (D51 do sig-mandu, Tobia 30/11: «Eu queria tirar o automático»): mostra «Continuar no …»;
 *       valor estranho é ignorado; a URL ganha do aparelho; «Sair deste aparelho» esquece;
 *   5 · do Início há volta À VISTA para a escolha, no topo (antes do «Sincronizar» e da preparação);
 *   6 · a tarja «Teste»: ambiente ≠ produção OU nome com «teste» (sem caixa, sem acento), em toda tela da organização (escolha, Início, formulários, «Abrindo», sub-lançadora);
 *       nunca na de produção, na lista nem na Beta; fixa no topo, contraste AA; o «Sincronizar» preso desce junto;
 *   7 · a prévia de link não diz mais «abra o Estoque».
 * Executa o JavaScript REAL de `unica/index.html` (vm + DOM de mentira, `lib-pagina.js`), com fixture SINTÉTICA. Os mutantes no fim provam o vermelho. */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const UNICO = 'AKfycbyw9syhEIyuaMaYT-ej95koauzv4hXlLJEyAXY6OMwL4Ba6socaChpIapRx9ekWcVve';
const exec = dep => 'https://script.google.com/a/macros/mandusocial.org/s/' + dep + '/exec';
const agora = () => new Date().toISOString();
const ORG = 'org-exemplo-a', TREINO = 'org-exemplo-treino', DEMO = 'org-exemplo-demo';
const UMA = [{ id: ORG, nome: 'Cooperativa Exemplo', grupo: 'producao' }];
const SO_TREINO = [{ id: TREINO, nome: 'Cooperativa Exemplo · TÉSTE', grupo: 'producao' }];            /* «producao» no Registro: só o nome a entrega (com caixa e acento trocados) */
const SO_DEMO = [{ id: DEMO, nome: 'Demonstração Exemplo', grupo: 'demonstracao' }];
const TRES = UMA.concat(SO_TREINO, SO_DEMO);
const CAD = () => ({ etapas: [{ id: 'QUE', nome: 'Quebra', tipo: 'Beneficiamento', cad: [] }], ord: { REC: 1, QUE: 3 }, operadores: [['OP-1', 'Pessoa Exemplo']], lotes: [], fichas: {}, geradoEm: agora(),
  comunidades: [['C1', 'Comunidade Exemplo']], familias: [['F1', 'Família Exemplo', 'C1']], materias: [['Produto Exemplo', 'Cadeia Exemplo']] });
const guardada = (orgs, extra) => Object.assign({ lu_lista_porteiro_v1: JSON.stringify({ orgs, em: agora(), quem: 'org' }) }, extra || {});
const db = (org, extra) => ({ estoque_offline_v1: JSON.stringify(Object.assign({ fila: [], cadastros: { [org]: CAD() }, operador: {}, orgOffline: org, recebidas: [org] }, extra || {})) });
const b64url = t => Buffer.from(t, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const lum = h => { const c = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

async function roda(indexTxt) {
  let falhas = 0; const log = [];
  const ok = (c, m) => { if (!c) falhas++; log.push((c ? '  ✅ ' : '  ❌ ') + m); };
  const eq = (m, g, e) => ok(JSON.stringify(g) === JSON.stringify(e), m + ' → ' + JSON.stringify(g) + (JSON.stringify(g) === JSON.stringify(e) ? '' : '  (esperado ' + JSON.stringify(e) + ')'));
  const js = jsDe(indexTxt);
  const abre = async opc => { const P = pagina(js, Object.assign({ semLista: true, onLine: true }, opc)); await P.pronto(); P.html = () => String(P.el('app').innerHTML); return P; };
  const vis = h => String(h).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  const tela = P => P.run('TELA.nome');
  const dbDe = P => { try { return JSON.parse(P.loja['estoque_offline_v1']); } catch (e) { return null; } };
  const fase = P => (/data-fase="([^"]*)"/.exec(P.html()) || [])[1] || '';
  const tarja = P => { const t = P.el('tarja-teste'); return t.hidden === false && /Teste/.test(String(t.innerHTML)); };
  const secao = async (n, f) => { try { await f(); } catch (e) { ok(false, n + ' · a seção estourou: ' + e.message); } };

  /* 1 · a escolha antes de entrar */
  await secao('1', async () => {
  { const P = await abre({ loja: guardada(UMA, db(ORG)) }); const h = P.html();
    eq('1 · aparelho que lembra a organização (com os cadastros): a carga para na ESCOLHA dela, não no Início', [tela(P), P.run('TELA.org'), /id="btn-receber"/.test(h)], ['escolha', ORG, false]);
    ok(/id="esc-nome">Cooperativa Exemplo</.test(h), '1 · a tela diz o nome da organização');
    const pg = /<button type="button" class="([^"]*)" id="porta-galpao" data-modo="galpao"><span>([^<]*)<\/span>/.exec(h) || [], pc = /<button type="button" class="([^"]*)" id="porta-completo" data-modo="completo"><span>([^<]*)<\/span>/.exec(h) || [];
    eq('1 · duas portas (R5, 02/12/2026: a porta dupla aprovada tomou o lugar das duas lajes iguais), cada uma com o botão do MESMO componente', [pg[1], pc[1], pg[2], pc[2]], ['pe-bt', 'pe-bt', 'Entrar no Galpão/Campo', 'Abrir o App completo']);
    ok(/id="porta-galpao-txt">[^<]*trabalho do dia[^<]*<\/p>/i.test(h) && /id="porta-galpao-rede">(?:<svg[\s\S]*?<\/svg>)?Funciona sem internet<\/p>/.test(h) && /id="porta-completo-txt">[^<]*gestão[^<]*<\/p>/i.test(h) && /id="porta-completo-rede">(?:<svg[\s\S]*?<\/svg>)?Precisa de internet<\/p>/.test(h), '1 · cada porta diz para que serve e se precisa de internet (R5: «Funciona sem internet» · «Precisa de internet»)');
    ok(h.indexOf('id="porta-galpao"') < h.indexOf('id="porta-completo"') && !/id="prep"/.test(h), '1 · Galpão/Campo vem primeiro; nada de preparação por baixo da pergunta');
    P.avanca(60000);
    eq('1 · e, com a pergunta na tela, nada sai sozinho nem depois de 60 s', [P.nav.length, tela(P)], [0, 'escolha']); }
  { const P = await abre({ loja: guardada(UMA) });
    eq('1 · aparelho que lembra a organização mas ainda SEM cadastros: também a escolha (a preparação não começa antes do toque)', [tela(P), /id="prep"/.test(P.html())], ['escolha', false]);
    P.avanca(60000); eq('1 · e a ida à planilha não sai por trás da pergunta', P.nav.length, 0); }
  { const P = await abre({ search: '?org=' + ORG, loja: guardada(TRES, db(ORG)) });
    eq('1 · link `?org=` (ou QR sem lote) de organização JÁ recebida: a escolha', [tela(P), P.run('TELA.org')], ['escolha', ORG]);
    const Q = await abre({ search: '?org=' + ORG, loja: guardada(TRES) });
    eq('1 · link `?org=` na 1ª vez (ainda não recebida): a mesma escolha (não mais a sub-lançadora)', [tela(Q), /id="porta-galpao"/.test(Q.html()), /id="sub-inst"/.test(Q.html())], ['escolha', true, true]); }
  { const P = await abre({ search: '?org=' + ORG + '&lote=SEC-20261101-001', loja: guardada(UMA, db(ORG)) });
    eq('1 · QR COM lote: direto à ficha do lote, sem pergunta', tela(P), 'ficha'); }
  { const P = await abre({ search: '?lista=1', loja: guardada(TRES, db(ORG)) });
    ok(tela(P) === 'inicio' && /id="sel-geral"/.test(P.html()), '1 · `?lista=1` («Trocar de organização») segue mostrando a lista'); }
  { const P = await abre({ loja: guardada(TRES) });
    ok(tela(P) === 'inicio' && /id="sel-geral"/.test(P.html()) && /<button class="grande lu-gap" id="btn-abrir-geral">Continuar<\/button>/.test(P.html()) && /id="p-app-geral" hidden/.test(P.html()), '1 · várias organizações e nenhuma escolhida: a lista, com um botão só («Continuar»)');
    P.el('sel-geral').value = TREINO; P.run('ligarGeral()'); P.el('btn-abrir-geral').onclick();
    eq('1 · «Continuar» leva à escolha da organização selecionada', [tela(P), P.run('TELA.org'), /id="porta-completo"/.test(P.html())], ['escolha', TREINO, true]); }
  { const P = await abre({ search: '?org=beta', loja: guardada(UMA) });
    eq('1 · a Beta segue como era: a sub-lançadora dela, com o selo «Beta», sem a pergunta e sem a tarja', [tela(P), /id="pill-beta"/.test(P.html()), /id="porta-galpao"/.test(P.html()), tarja(P)], ['sub', true, false, false]); }
  });

  /* 2 · a porta Galpão/Campo */
  await secao('2', async () => {
  { const P = await abre({ loja: guardada(UMA) });
    P.el('porta-galpao').onclick();
    eq('2 · «Galpão/Campo» em aparelho sem cadastros: o fluxo de antes (a preparação, contagem de 5 s) começa DEPOIS do toque', [tela(P), fase(P), dbDe(P).orgOffline, P.nav.length], ['inicio', 'indo', ORG, 0]);
    P.avanca(5000);
    eq('2 · e aos 5 s vai buscar os cadastros no /exec da organização', [P.nav.length, (P.nav[0] || '').split('#')[0]], [1, exec(UNICO) + '/' + ORG + '?modo=sincronizar']);
    eq('2 · a escolha fica na ABA (não pergunta de novo nesta aba) e NÃO no aparelho («lembrar» nasce desligado)', [P.sessao.modo, 'modo' in P.loja], ['galpao', false]); }
  { const P = await abre({ loja: guardada(UMA, db(ORG)) });
    P.el('porta-galpao').onclick();
    ok(tela(P) === 'inicio' && /id="btn-receber"/.test(P.html()), '2 · «Galpão/Campo» em aparelho pronto: o Início de sempre (Receber, Abrir, Fechar)'); }
  { const P = await abre({ sessao: { modo: 'galpao' }, loja: guardada(UMA, db(ORG)) });
    ok(tela(P) === 'inicio' && /id="btn-receber"/.test(P.html()), '2 · recarregar na mesma aba (a aba já escolheu): direto no Início, sem pergunta'); }
  { const volta = '#r=' + b64url(JSON.stringify({ org: ORG, quando: agora(), resultados: [], cadastros: CAD() }));
    const P = await abre({ hash: volta, loja: guardada(UMA, db(ORG)) });
    eq('2 · a volta do «Sincronizar» (`#r=`), mesmo sem a marca da aba: o Início, nunca a pergunta', [tela(P), /id="porta-galpao"/.test(P.html())], ['inicio', false]); }
  });

  /* 3 · a porta App completo */
  await secao('3', async () => {
  { const P = await abre({ loja: guardada(UMA, db(ORG)) });
    P.el('porta-completo').onclick();
    eq('3 · «App completo» com sinal: a tela «Abrindo» da organização', [tela(P), /id="abrindo"/.test(P.html()), P.nav.length], ['abrindo', true, 0]);
    ok(/<button class="lu-linkpeq" id="abrindo-cancelar">‹ voltar<\/button>/.test(P.html()), '3 · com «‹ voltar» (não «voltar à lista»)');
    P.avanca(900);
    eq('3 · e abre o /exec da organização, como o link de antes', P.nav, [exec(UNICO) + '/' + ORG]);
    eq('3 · sem «lembrar», nada fica gravado como modo (nem na aba: voltar não reabre o app sozinho)', ['modo' in P.loja, 'modo' in P.sessao], [false, false]);
    P.evento('pageshow', { persisted: true });
    eq('3 · voltou do app pelo Voltar do navegador (página do cache): a escolha de novo, não a lista', [tela(P), P.run('TELA.org'), /id="porta-galpao"/.test(P.html())], ['escolha', ORG, true]); }
  { const P = await abre({ loja: guardada(UMA, db(ORG)) });
    P.el('porta-completo').onclick(); P.el('abrindo-cancelar').onclick(); P.avanca(5000);
    eq('3 · «‹ voltar» no «Abrindo»: devolve a escolha e cancela a ida', [tela(P), P.nav.length], ['escolha', 0]); }
  { const P = await abre({ onLine: false, loja: guardada(UMA, db(ORG)) });
    ok(/<p class="pe-aviso" id="esc-sem-internet" role="status">/.test(P.html()) && /<b>Sem internet agora\.<\/b>/.test(P.html()), '3 · sem sinal a porta diz «Sem internet agora» (R5: o aviso tomou o lugar da pílula «sem rede»)');
    P.el('esc-lembrar').checked = true; P.el('porta-completo').onclick(); P.avanca(5000);
    eq('3 · «App completo» sem sinal: avisa, fica na escolha, não navega e NÃO grava o «lembrar»', [tela(P), P.nav.length, /só abre com internet/.test(P.el('toast').textContent), 'modo' in P.loja], ['escolha', 0, true, false]);
    P.el('porta-galpao').onclick();
    ok(tela(P) === 'inicio' && /id="btn-receber"/.test(P.html()), '3 · e o Galpão/Campo segue abrindo sem sinal'); }
  });

  /* 4 · a escolha é dado */
  await secao('4', async () => {
  { const P = await abre({ search: '?org=' + ORG + '&modo=galpao', loja: guardada(TRES, db(ORG, { orgOffline: '', recebidas: [] })) });
    eq('4 · `?org=…&modo=galpao`: entra direto no Galpão/Campo dela, sem perguntar, e a organização fica gravada', [tela(P), /id="btn-receber"/.test(P.html()), dbDe(P).orgOffline], ['inicio', true, ORG]); }
  { const P = await abre({ search: '?modo=galpao', loja: guardada(UMA, db(ORG)) });
    eq('4 · `?modo=galpao` no aparelho que lembra a organização: direto', tela(P), 'inicio'); }
  { const P = await abre({ search: '?org=' + ORG + '&modo=completo', loja: guardada(UMA, db(ORG)) });
    eq('4 · `?org=…&modo=completo`: direto ao «Abrindo»', [tela(P), P.nav.length], ['abrindo', 0]);
    P.avanca(900);
    eq('4 · e ao /exec da organização', P.nav, [exec(UNICO) + '/' + ORG]); }
  { const P = await abre({ search: '?org=' + ORG + '&modo=sincronizar', loja: guardada(UMA, db(ORG)) });
    eq('4 · `modo` com valor que não é dos dois: ignorado, pergunta', tela(P), 'escolha'); }
  { const P = await abre({ loja: guardada(UMA, db(ORG)) });
    ok(/<input type="checkbox" id="esc-lembrar"><span>Lembrar a escolha neste aparelho<\/span>/.test(P.html()), '4 · «Lembrar a escolha neste aparelho» (o texto aprovado na R5) existe e nasce DESMARCADO');
    P.el('esc-lembrar').checked = true; P.el('porta-galpao').onclick();
    eq('4 · marcado + «Galpão/Campo»: grava a mesma chave estável no aparelho (`modo=galpao`)', P.loja.modo, 'galpao');
    const Q = await abre({ loja: Object.assign({}, P.loja) }); Q.avanca(60000);
    /* D51 do sig-mandu (= D131 do Lab = N, Tobia 30/11: «Eu queria tirar o automático, pode deixar o botão conforme já aprovado!») · o aparelho que lembra NÃO entra mais sozinho */
    eq('4 · D51: a próxima abertura (outra aba) NÃO entra sozinha: fica na porta, com «Continuar no Galpão/Campo», e 60 s depois nada navegou', [tela(Q), /id="btn-receber"/.test(Q.html()), /<span>Continuar no Galpão\/Campo<\/span>/.test(Q.html()), Q.nav.length], ['escolha', false, true, 0]);
    ok(/<input type="checkbox" id="esc-lembrar" checked>/.test(Q.html()), '4 · na porta, a caixa aparece marcada (o aparelho lembra)');
    Q.el('esc-lembrar').checked = false; Q.el('porta-galpao').onclick();
    eq('4 · desmarcar e escolher de novo apaga a chave do aparelho (e o toque entra)', ['modo' in Q.loja, tela(Q)], [false, 'inicio']); }
  { const P = await abre({ loja: guardada(UMA, db(ORG)) });
    P.el('esc-lembrar').checked = true; P.el('porta-completo').onclick();
    eq('4 · marcado + «App completo» (com sinal): grava `modo=completo`', P.loja.modo, 'completo');
    const Q = await abre({ loja: Object.assign({}, P.loja) }); Q.avanca(60000);
    eq('4 · D51: com «App completo» lembrado a próxima abertura fica na porta (o «Abrindo» não começa mais sozinho); 60 s depois nada saiu, e o botão diz «Continuar no App completo»', [tela(Q), Q.nav.length, /<span>Continuar no App completo<\/span>/.test(Q.html())], ['escolha', 0, true]);
    Q.el('esc-lembrar').checked = true; Q.el('porta-completo').onclick();   /* o dublê não lê o HTML: a caixa fica como a tela a desenhou (marcada) */
    eq('4 · o TOQUE em «Continuar no App completo» abre o «Abrindo» (com o «‹ voltar» à vista)', [tela(Q), /id="abrindo-cancelar">‹ voltar</.test(Q.html())], ['abrindo', true]);
    Q.avanca(899); eq('4 · … que espera 0,9 s: aos 0,899 s nada saiu', Q.nav.length, 0);
    Q.avanca(1); eq('4 · e aos 0,9 s vai ao /exec', Q.nav, [exec(UNICO) + '/' + ORG]);
    const L = await abre({ search: '?lista=1', loja: Object.assign({}, P.loja) });
    L.el('sel-geral').value = ORG; L.run('ligarGeral()'); L.el('btn-abrir-geral').onclick(); L.avanca(5000);
    eq('4 · pela lista («Trocar de organização») o «lembrar» não entra sozinho: a pessoa veio escolher', [tela(L), L.nav.length], ['escolha', 0]);
    const R = await abre({ onLine: false, loja: Object.assign({}, P.loja) }); R.avanca(5000);
    eq('4 · a mesma abertura SEM sinal: fica na escolha (dá para entrar no Galpão/Campo) e não navega', [tela(R), R.nav.length, /id="porta-galpao"/.test(R.html())], ['escolha', 0, true]);
    const S = await abre({ search: '?modo=galpao', loja: Object.assign({}, P.loja) });
    eq('4 · a URL ganha do aparelho: `?modo=galpao` com `completo` lembrado entra no Galpão/Campo', tela(S), 'inicio');
    const T = await abre({ search: '?org=' + ORG + '&modo=completo', loja: guardada(UMA, db(ORG)) }); T.el('abrindo-cancelar').onclick(); T.run("irPara('?painel=x', { nome:'painel' })"); T.voltarDoAparelho(); T.avanca(5000);
    eq('4 · `?modo=completo` (o único «Abrindo» que ainda começa sozinho): cancelou, foi a outra tela e tocou o Voltar do aparelho: a página não dispara o app de novo sozinha (só a carga dispara)', [tela(T), T.nav.length], ['escolha', 0]); }
  { const P = await abre({ sessao: { modo: 'galpao' }, loja: guardada(UMA, Object.assign({ modo: 'galpao' }, db(ORG))) });
    P.run('limparAparelho_(ler(), false)');
    eq('4 · «Sair deste aparelho» esquece o modo (no aparelho e na aba)', ['modo' in P.loja, 'modo' in P.sessao], [false, false]); }
  });

  /* 5 · a volta à vista, do Início para a escolha */
  await secao('5', async () => {
  { const P = await abre({ sessao: { modo: 'galpao' }, loja: guardada(UMA, db(ORG)) }); const h = P.html();
    ok(/<button class="lu-linkpeq" id="volta-escolha">‹ Trocar: Galpão\/Campo ou App completo<\/button>/.test(h), '5 · o Início tem a volta à escolha, dizendo para onde leva');
    ok(h.indexOf('id="volta-escolha"') > 0 && h.indexOf('id="volta-escolha"') < h.indexOf('id="btn-enviar"') && h.indexOf('id="volta-escolha"') < h.indexOf('id="rodape-inicio"'), '5 · no TOPO (antes do «Sincronizar»), não só no rodapé');
    ok(/id="link-app-completo"/.test(h), '5 · o «Abrir o app completo» do rodapé continua');
    P.el('volta-escolha').onclick();
    eq('5 · o toque devolve a escolha e solta a marca da aba', [tela(P), P.run('TELA.org'), 'modo' in P.sessao], ['escolha', ORG, false]); }
  { const P = await abre({ sessao: { modo: 'galpao' }, loja: guardada(UMA) }); const h = P.html();
    ok(/id="prep"/.test(h) && h.indexOf('id="volta-escolha"') > 0 && h.indexOf('id="volta-escolha"') < h.indexOf('id="prep"'), '5 · a preparação (1ª abertura) também tem a volta, antes dela');
    P.avanca(2000); P.el('volta-escolha').onclick(); P.avanca(60000);
    eq('5 · voltar à escolha no meio da contagem: a ida à planilha NÃO sai com a pergunta na tela', [tela(P), P.nav.length], ['escolha', 0]); }
  });

  /* 6 · a tarja «Teste» */
  await secao('6', async () => {
  { const P = await abre({ loja: guardada(SO_TREINO, db(TREINO)) });
    eq('6 · organização «producao» com «TÉSTE» no nome: a tarja na ESCOLHA', [tela(P), tarja(P)], ['escolha', true]);
    const t = vis(P.el('tarja-teste').innerHTML);
    /* Mesa r5 (G2 = S, 30/11/2026): a regra do texto longo em 2 linhas foi revogada; a tarja é UMA linha, «TESTE · treino, não vale para a oficial» (portão: teste-mesa-r5.js) */
    ok(/treino/.test(t) && /não vale para a oficial/.test(t), '6 · o texto diz que ali é treino e que não vale para a oficial (Mesa r5: uma linha) · «' + t.trim() + '»');
    P.el('porta-galpao').onclick();
    eq('6 · … no INÍCIO', [tela(P), tarja(P)], ['inicio', true]);
    for (const [nome, js1] of [['Receber', "TELA = { nome:'receber', form:{ itens:[], busca:'' } }; render();"], ['Abrir', "TELA = { nome:'abrir', form:{ etapa:'', lotes:{}, obs:'' } }; render();"],
      ['Fechar', "TELA = { nome:'fechar', form:{ op:'', pesoSaida:'', principal:'', subs:['','',''], obs:'' } }; render();"], ['Estoque por etapa', "TELA = { nome:'estoque' }; render();"],
      ['«Abrindo»', "TELA = { nome:'abrindo', org:'" + TREINO + "' }; render();"], ['sub-lançadora', "TELA = { nome:'sub', org:'" + TREINO + "' }; render();"]]) {
      P.el('tarja-teste').hidden = true; P.run(js1);
      eq('6 · … em ' + nome, [P.run('TELA.nome') !== 'inicio', tarja(P)], [true, true]); } }
  { const P = await abre({ sessao: { modo: 'galpao' }, loja: guardada(SO_DEMO) });
    eq('6 · ambiente «demonstracao» (nome sem «teste»): a tarja, já na preparação', [/id="prep"/.test(P.html()), tarja(P)], [true, true]); }
  { const P = await abre({ loja: guardada(UMA, db(ORG)) });
    P.el('tarja-teste').hidden = false;
    P.run('render()'); const naEscolha = tarja(P); P.el('porta-galpao').onclick();
    eq('6 · organização de PRODUÇÃO sem «teste» no nome: sem tarja (na escolha e no Início)', [naEscolha, tarja(P), P.el('tarja-teste').hidden, String(P.el('tarja-teste').innerHTML)], [false, false, true, '']); }
  { const P = await abre({ loja: guardada(TRES, db(TREINO)) });
    eq('6 · várias organizações, a de teste escolhida: a tarja', tarja(P), true);
    P.run('paraALista()');
    eq('6 · na LISTA (tela de nenhuma organização) a tarja some', [/id="sel-geral"/.test(P.html()), tarja(P)], [true, false]); }
  { const P = await abre({ search: '?org=' + TREINO, loja: guardada(TRES) });
    eq('6 · link da organização de teste num aparelho que ainda não a escolheu: a tarja é a da organização DA TELA (a escolha)', [tela(P), P.run('orgAtual()'), tarja(P)], ['escolha', null, true]);
    P.el('tarja-teste').hidden = true; P.run("TELA = { nome:'abrindo', org:'" + TREINO + "' }; render();");
    eq('6 · … e a do «Abrindo» também', [P.run('orgAtual()'), tarja(P)], [null, true]); }
  { const css = (/<style>([\s\S]*?)<\/style>/.exec(indexTxt) || ['', ''])[1], r = (/\.tarja-teste\{([^}]*)\}/.exec(css) || ['', ''])[1];
    const fundo = (/background:#([0-9A-Fa-f]{6})/.exec(r) || [])[1], tinta = (/(?:^|;)color:#([0-9A-Fa-f]{6})/.exec(r) || [])[1], c = fundo && tinta ? contraste(fundo, tinta) : 0;
    ok(/position:sticky;top:0/.test(r) && /\.tarja-teste\[hidden\]\{display:none\}/.test(css), '6 · a tarja é presa no topo (`position:sticky;top:0`) e some de verdade quando escondida');
    ok(c >= 4.5 && Number((/font-size:(\d+)px/.exec(r) || [])[1]) >= 14, '6 · legível: texto de ' + ((/font-size:(\d+)px/.exec(r) || [])[1]) + ' px, contraste ' + c.toFixed(2).replace('.', ',') + ' : 1 (AA pede 4,5)');
    ok(/<div class="tarja-teste" id="tarja-teste" role="note"[^>]*hidden><\/div>\s*<main class="cartao" id="app">/.test(indexTxt), '6 · mora FORA do #app (o redesenho da tela não a apaga) e nasce escondida');
    /* crítica r1 da Mesa r5 (M2, 30/11/2026): quem fica preso é o grupo `#sync-grupo` (faixa de estado + «Sincronizar»), não mais o botão sozinho */
    ok(/body\.em-teste #sync-grupo\{top:var\(--tarja-h/.test(css), '6 · o «Sincronizar» preso (o grupo dele) desce a altura da tarja (não fica por baixo dela)');
    ok(fundo && fundo.toUpperCase() !== 'FF6E00' && fundo.toUpperCase() !== '0E2A47', '6 · não usa o laranja da marca nem o marinho do selo «Beta»'); }
  });

  /* 7 · a prévia de link */
  await secao('7', async () => {
    const metas = ['<meta name="description"', '<meta property="og:description"', '<meta name="twitter:description"'].map(m => (new RegExp(m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' content="([^"]*)"').exec(indexTxt) || [])[1] || '');
    ok(metas.every(t => /abra o SGO da sua organização/.test(t) && !/Estoque/.test(t)), '7 · as 3 descrições da prévia falam do SGO, não de «abra o Estoque»');
    ok(/<meta property="og:image" content="https:\/\/mandu-apps\.lp\.agentesamanda\.com\/gestao-operacional\/og-sgo-mandu\.png">/.test(indexTxt), '7 · a imagem da prévia não mudou');
  });
  return { falhas, log };
}

(async () => {
  const arg = process.argv[2];
  const indexTxt = fs.readFileSync(arg ? path.resolve(arg) : path.join(REPO, 'unica/index.html'), 'utf8');
  let base; try { base = await roda(indexTxt); } catch (e) { base = { falhas: 1, log: ['  ❌ o teste estourou: ' + e.message] }; }
  console.log(base.log.join('\n'));
  const M = [
    ['o link `?org=` volta a entrar sem perguntar', "    if (querEscolha_(oo)) { rotaDaEscolha_(oo, true); return; }", "    "],
    ['o aparelho que lembra a organização volta a entrar sem perguntar', "var oa = orgAtual(); if (querEscolha_(oa)) rotaDaEscolha_(oa, false); }", "var oa = orgAtual(); if (false) rotaDaEscolha_(oa, false); }"],
    ['o botão de uma porta sai do componente das portas', "function bt(m, rot){ return '<button type=\"button\" class=\"pe-bt\" id=\"porta-' + m", "function bt(m, rot){ return '<button type=\"button\" class=\"' + (m === 'completo' ? 'grande sec' : 'pe-bt') + '\" id=\"porta-' + m"],
    ['a porta perde a linha que diz para que serve', "'<p class=\"pe-para\" id=\"porta-completo-txt\">Para cuidar da gestão, com tudo à mão.</p>' +", "'' +"],
    ['«lembrar» nasce ligado (grava o modo sem a pessoa pedir)', "  lembrarModo_(modo, lembrar); entrarNoGalpao_(o);", "  lembrarModo_(modo, true); entrarNoGalpao_(o);"],
    ['a caixa «lembrar» não grava nada', "function lembrarModo_(modo, lembrar){ try { if (lembrar) localStorage.setItem(CH_MODO, modo);", "function lembrarModo_(modo, lembrar){ try { if (false) localStorage.setItem(CH_MODO, modo);"],
    ['`?modo=` na URL é ignorado', "  return modoValido_(paramDaUrl(location.search, CH_MODO)) || (sess(CH_MODO)", "  return (sess(CH_MODO)"],
    ['qualquer valor de `modo` passa a valer', "return MODOS.indexOf(v) >= 0 ? v : ''; }", "return v ? 'galpao' : ''; }"],
    ['a aba esquece a escolha (a volta pergunta de novo)', "mudar(function(d){ d.orgOffline = o.id; }); sess(CH_MODO, 'galpao'); paraOInicio_(); }", "mudar(function(d){ d.orgOffline = o.id; }); paraOInicio_(); }"],
    ['a volta do «Sincronizar» cai na pergunta', "  if (VOLTOU_DO_ENVIO) return VOLTA_DESTINO === 'completo' ? (PRIMEIRA_ROTA ? 'completo' : '') : 'galpao';", "  if (false) return '';"],
    ['«App completo» sem sinal grava o «lembrar»', "    if (!navigator.onLine) { toast('Sem internet agora. O App completo só abre com internet.'); return; }   /* sem internet nada é gravado: a pergunta fica na tela */\n", ""],
    ['o `?modo=completo` dispara de novo no Voltar interno', "  if (m === 'completo' && PRIMEIRA_ROTA && !filaDe_(o)", "  if (m === 'completo' && !filaDe_(o)"],
    ['D51 · o modo lembrado volta a entrar sozinho (o automático que o Tobia tirou)', "  return modoValido_(paramDaUrl(location.search, CH_MODO)) || (sess(CH_MODO) === 'galpao' ? 'galpao' : '');", "  return modoValido_(paramDaUrl(location.search, CH_MODO)) || (sess(CH_MODO) === 'galpao' ? 'galpao' : '') || modoLembrado_();"],
    ['o «Abrindo» volta para a lista, não para a escolha', "var o = TELA.de === 'escolha' ? achaOrg(TELA.org) : null; clearTimeout(entrar._t);", "var o = null; clearTimeout(entrar._t);"],
    ['a volta à escolha some do topo do Início', "(querEscolha_(org0) ? '<p class=\"lu-aviso\" id=\"p-volta-escolha\"", "(false ? '<p class=\"lu-aviso\" id=\"p-volta-escolha\""],
    ['a Beta passa a ter a pergunta', "!o.pendente && o.ambiente !== 'beta'); }", "!o.pendente); }"],
    ['«Sair deste aparelho» não esquece o modo', " lsDel_(CH_MODO); sess(CH_MODO, null);\n", "\n"],
    ['a tarja ignora o nome («Camtauá · Teste» em produção fica sem tarja)', "  return o.ambiente !== 'producao' || [o.nome, o.nomeCoop, o.nomeAdm]", "  return o.ambiente !== 'producao' && [o.nome, o.nomeCoop, o.nomeAdm]"],
    ['a tarja só olha o nome (demonstração fica sem tarja)', "  return o.ambiente !== 'producao' || [o.nome, o.nomeCoop, o.nomeAdm]", "  return [o.nome, o.nomeCoop, o.nomeAdm]"],
    ['a tarja aparece na Beta', "  if (!o || o.ambiente === 'beta') return false;", "  if (!o) return false;"],
    ['a tarja some dos formulários', "  if (n === 'inicio' && paramDaUrl(location.search, 'lista')) return null;\n  return orgAtual();", "  if (n === 'inicio' && paramDaUrl(location.search, 'lista')) return null;\n  return n === 'inicio' ? orgAtual() : null;"],
    ['a tarja some da escolha e do «Abrindo»', "  if (n === 'sub' || n === 'abrindo' || n === 'escolha') return achaOrg(TELA.org);", "  if (n === 'sub') return achaOrg(TELA.org);"],
    ['a tarja fica na lista', "  if (n === 'inicio' && paramDaUrl(location.search, 'lista')) return null;\n", ""],
    ['a tarja não diz que não vale (Mesa r5: o texto de uma linha)', "var TARJA_TXT = 'treino, não vale para a oficial';", "var TARJA_TXT = 'Ambiente de homologação.';"],
    ['a tarja não é repintada a cada tela', "  pintarTarja_();                                                  /* H10-1030", "  /* H10-1030"],
    ['a tarja perde o contraste (texto claro no âmbar)', "background:#E8A33D;color:#1A1A1A;font-size:14px", "background:#E8A33D;color:#FFFFFF;font-size:14px"],
    ['a prévia volta a dizer «abra o Estoque»', '<meta property="og:description" content="Sistema de Gestão Operacional da Mandū Inovação Social: abra o SGO da sua organização', '<meta property="og:description" content="Sistema de Gestão Operacional da Mandū Inovação Social: escolha a sua organização e abra o Estoque']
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
  console.log('\n' + (total ? '🔴 ' + base.falhas + ' falha(s), ' + ruim + ' mutante(s) vivo(s)' : '🟢 lançadora: a escolha «Galpão/Campo × App completo» e a tarja «Teste» verdes'));
  process.exit(total ? 1 : 0);
})();
