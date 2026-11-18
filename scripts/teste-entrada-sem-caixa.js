/* PORTÃO DA LANÇADORA · B3 · A ENTRADA SEM A CAIXA «Galpão/Campo» (c53 · 18/11/2026 · H10-980 · Mesa r4 `r4-galpao-caixa` = S).
 *
 *   node scripts/teste-entrada-sem-caixa.js                       (de dentro do repositório da lançadora; sai 0 se verde)
 *   node scripts/teste-entrada-sem-caixa.js <outro-index.html>    roda sobre outro arquivo (o «antes», para ver vermelho)
 *
 * Antes: marcar a caixa «Galpão/Campo», tocar «Preparar o Galpão/Campo» e esperar sem barra. Regra nova:
 *   1 · sem caixa de marcar e sem botão «Preparar», em nenhuma forma do Início nem no arquivo;
 *   2 · a organização do Início: a escolhida → a última usada → a única conhecida; várias e nenhuma escolhida → a lista; `?lista=1` → a lista;
 *   3 · 1ª abertura COM sinal: o aparelho pede os cadastros sozinho (a mesma ida ao /exec de antes), uma tentativa por abertura, nunca em laço;
 *   4 · a barra é MEDIDA: 25 % por passo real, e o último passo anda com os itens lidos de volta do aparelho (nunca conta o que não está lá);
 *   5 · SEM sinal: a tela diz o que falta e o que já dá para fazer, e não navega; quando o sinal volta, segue sozinha;
 *   6 · quem já usava (com a caixa marcada, desmarcada ou nunca tocada) não perde a fila, os cadastros nem o operador na troca;
 *   7 · o app inteiro fica a um toque («Abrir o app completo»); o link de organização já recebida abre direto o Galpão/Campo.
 * Executa o JavaScript REAL de `unica/index.html` (vm + DOM de mentira, `lib-pagina.js`), com fixture SINTÉTICA. Os mutantes no fim provam o vermelho. */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const UNICO = 'AKfycbyw9syhEIyuaMaYT-ej95koauzv4hXlLJEyAXY6OMwL4Ba6socaChpIapRx9ekWcVve';
const exec = dep => 'https://script.google.com/a/macros/mandusocial.org/s/' + dep + '/exec';
const agora = () => new Date().toISOString();
const UMA = [{ id: 'org-teste-a', nome: 'Organização Teste A', grupo: 'producao' }];
const TRES = UMA.concat([{ id: 'org-teste-b', nome: 'Organização Teste B', grupo: 'producao' }, { id: 'org-teste-c', nome: 'Organização Teste C', grupo: 'teste' }]);
const ORG = 'org-teste-a';
const N = { comunidades: 3, familias: 60, materias: 2 }, TOTAL = 65;
const lista = n => Array.from({ length: n }, (_, i) => i);
const CAD = () => ({ etapas: [{ id: 'QUE', nome: 'Quebra', tipo: 'Beneficiamento', cad: [] }], ord: { REC: 1, QUE: 3 }, operadores: [['OP-1', 'Pessoa Teste']], lotes: [], fichas: {}, geradoEm: agora(),
  comunidades: lista(N.comunidades).map(i => ['C' + i, 'Comunidade Teste ' + i]), familias: lista(N.familias).map(i => ['F' + i, 'Família Teste ' + i, 'C' + (i % 3)]), materias: lista(N.materias).map(i => ['Produto Teste ' + i, 'Cadeia Teste']) });
const FILA = () => [
  { token: 'tk-g', tipo: 'receber', org: ORG, estado: 'guardado', quando: agora(), payload: { produto: 'Produto Teste 0', comunidadeNome: 'Comunidade Teste 0', itens: [{ familia: 'F0', kg: 12.5 }] } },
  { token: 'tk-r', tipo: 'receber', org: ORG, estado: 'recusado', erro: 'x', quando: agora(), payload: { produto: 'Produto Teste 1', itens: [{ familia: 'F1', kg: 3 }] } },
  { token: 'tk-e', tipo: 'receber', org: ORG, estado: 'enviado', codigos: ['REC-20261001-001'], codigo: 'REC-20261001-001', enviadoEm: agora(), quando: agora(), payload: { produto: 'Produto Teste 0', itens: [{ familia: 'F2', kg: 7 }] } }];
const guardada = (orgs, extra) => Object.assign({ lu_lista_porteiro_v1: JSON.stringify({ orgs, em: agora(), quem: 'org' }) }, extra || {});
const b64url = t => Buffer.from(t, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const retorno = (cad, org) => '#r=' + b64url(JSON.stringify({ org: org || ORG, quando: agora(), resultados: [], cadastros: cad }));
const marca = fase => JSON.stringify({ org: ORG, fase, em: agora() });

async function roda(indexTxt) {
  let falhas = 0; const log = [];
  const ok = (c, m) => { if (!c) falhas++; log.push((c ? '  ✅ ' : '  ❌ ') + m); };
  const eq = (m, g, e) => ok(JSON.stringify(g) === JSON.stringify(e), m + ' → ' + JSON.stringify(g) + (JSON.stringify(g) === JSON.stringify(e) ? '' : '  (esperado ' + JSON.stringify(e) + ')'));
  const js = jsDe(indexTxt);
  /* `abre` devolve a página com os temporizadores capturados (`P.tempos`): a preparação começa por `setTimeout`, e o teste a dispara na mão */
  const abre = async opc => { const P = pagina(js, Object.assign({ semLista: true }, opc)); P.tempos = []; P.ctx.setTimeout = (fn, ms) => { P.tempos.push({ fn, ms }); return P.tempos.length; };
    await P.pronto(); P.html = () => String(P.el('app').innerHTML); P.pinta = () => { P.tempos.length = 0; P.run("TELA = { nome:'inicio', form:null }; render();"); return P.html(); };
    P.dispara = () => { const t = P.tempos.slice(); P.tempos.length = 0; t.forEach(x => { try { x.fn(); } catch (e) {} }); }; P.pinta(); return P; };
  const fase = P => (/data-fase="([^"]*)"/.exec(P.html()) || [])[1] || '';
  const pct = P => { const m = /data-pct="(\d+)"/.exec(P.html()); return m ? +m[1] : null; };
  const dbDe = P => { try { return JSON.parse(P.loja['estoque_offline_v1']); } catch (e) { return null; } };
  const vis = h => String(h).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');

  /* 1 · sem caixa e sem «Preparar» */
  const formas = [];
  { const P = await abre({ onLine: true, loja: guardada(UMA) }); formas.push(['a preparação (com sinal)', P.html()]); }
  { const P = await abre({ onLine: false, loja: guardada(UMA) }); formas.push(['a preparação (sem sinal)', P.html()]); }
  { const P = await abre({ onLine: true, loja: guardada(UMA, { lu_prep_v1: marca('pediu') }) }); formas.push(['a preparação que não voltou', P.html()]); }
  { const P = await abre({ onLine: true, loja: guardada(TRES) }); formas.push(['a lista', P.html()]); }
  { const P = await abre({ onLine: true, loja: guardada(UMA, { estoque_offline_v1: JSON.stringify({ fila: [], cadastros: { [ORG]: CAD() }, operador: {} }) }) }); formas.push(['o Galpão/Campo pronto', P.html()]); }
  formas.forEach(([n, h]) => ok(h.length > 200 && !/type="checkbox"/.test(h) && !/chk-off/.test(h) && !/btn-preparar/.test(h) && !/Preparar o Galpão/.test(vis(h)), '1 · ' + n + ': sem caixa de marcar e sem botão «Preparar o Galpão/Campo»'));
  ok(!/chk-off|btn-preparar|btn-buscar/.test(indexTxt) && !/modoOffline\s*=[^=]/.test(indexTxt), '1 · o arquivo não tem mais a caixa, o «Preparar», o «Buscar os cadastros», nem escreve `db.modoOffline`');

  /* 2 · a organização do Início */
  { const P = await abre({ onLine: true, loja: guardada(UMA) });
    eq('2 · UMA organização conhecida, aparelho novo: o Início já é o dela (a preparação), sem escolher nada', [P.run('orgDoInicio_(ler()).id'), fase(P)], [ORG, 'indo']); }
  { const P = await abre({ onLine: true, loja: guardada(TRES) });
    ok(P.run('orgDoInicio_(ler())') === null && /id="sel-geral"/.test(P.html()) && /id="btn-abrir-geral"/.test(P.html()) && !/id="prep"/.test(P.html()), '2 · TRÊS organizações e nenhuma escolhida: a lista (seletor + «Abrir»), nada se prepara sozinho');
    P.el('sel-geral').value = 'org-teste-b'; P.run('ligarGeral()'); P.tempos.length = 0; P.el('btn-abrir-geral').onclick();
    eq('2 · «Abrir» na lista: escolhe a organização e vai ao Galpão/Campo dela (a preparação)', [dbDe(P).orgOffline, P.run('TELA.nome'), fase(P)], ['org-teste-b', 'inicio', 'indo']); }
  { const P = await abre({ onLine: true, loja: guardada(TRES, { estoque_org: 'org-teste-c' }) });
    eq('2 · várias, com «última usada»: o Início é o dela', P.run('orgDoInicio_(ler()).id'), 'org-teste-c'); }
  { const P = await abre({ onLine: true, search: '?lista=1', loja: guardada(UMA, { estoque_offline_v1: JSON.stringify({ fila: [], cadastros: { [ORG]: CAD() }, operador: {}, orgOffline: ORG }) }) });
    ok(/id="sel-geral"/.test(P.html()) && !/id="btn-receber"/.test(P.html()), '2 · `?lista=1` («Trocar de organização») mostra a lista mesmo com organização escolhida'); }
  { const P = await abre({ onLine: true, loja: guardada(TRES, { estoque_offline_v1: JSON.stringify({ fila: [], cadastros: {}, operador: {}, modoOffline: true }) }) });
    eq('2 · aparelho de antes com a caixa MARCADA e sem organização gravada: segue na mesma de antes (a 1ª da lista)', [P.run('orgDoInicio_(ler()).id'), P.run('orgAtual().id')], [ORG, ORG]); }

  /* 3 · 1ª abertura com sinal: pede sozinho, uma vez */
  { const P = await abre({ onLine: true, loja: guardada(UMA) });
    eq('3 · com sinal e sem cadastros: a tela é «Preparando este aparelho», 25 %, e NADA saiu ainda', [fase(P), pct(P), P.nav.length, /Preparando este aparelho/.test(vis(P.html()))], ['indo', 25, 0, true]);
    ok(P.tempos.length === 1 && P.tempos[0].ms >= 800 && P.tempos[0].ms <= 3000, '3 · a ida está agendada sozinha (um temporizador de ' + (P.tempos[0] && P.tempos[0].ms) + ' ms: dá para ler e para tocar «Agora não»)');
    P.dispara();
    const m = /^(.*)#f=(.*)$/.exec(P.nav[0] || ''); let pac = null; try { pac = JSON.parse(Buffer.from(m[2], 'base64url').toString('utf8')); } catch (e) {}
    eq('3 · o temporizador leva ao /exec da organização pedindo SÓ os cadastros (fila vazia), pelo caminho de sempre', m && [m[1], pac && pac.org, pac && pac.fila], [exec(UNICO) + '/' + ORG + '?modo=sincronizar', ORG, []]);
    eq('3 · e a tentativa fica marcada ANTES de sair', JSON.parse(P.loja['lu_prep_v1'] || 'null') && JSON.parse(P.loja['lu_prep_v1']).fase, 'pediu'); }
  { const P = await abre({ onLine: true, loja: guardada(UMA, { lu_prep_v1: marca('pediu') }) });
    eq('3 · reabriu sem a volta (login negado, voltar do navegador): NÃO tenta de novo sozinho; oferece «Tentar de novo»', [fase(P), P.tempos.length, P.nav.length, /id="prep-denovo"/.test(P.html())], ['falhou', 0, 0, true]);
    P.el('prep-denovo').onclick();
    eq('3 · «Tentar de novo» recomeça a preparação', [fase(P), P.tempos.length], ['indo', 1]); }
  { const P = await abre({ onLine: true, loja: guardada(UMA) });
    P.el('prep-parar').onclick(); P.dispara();
    eq('3 · «Agora não» para a ida: nada navega, e a tela diz o que ficou faltando', [fase(P), P.nav.length, /ainda não guardou/.test(vis(P.html()))], ['parou', 0, true]); }

  /* 4 · a barra é medida */
  eq('4 · `prepPct_`: 0 sem sinal · 25 com sinal · 50 pedido · 75 recebido · 85 com 26 de 65 conferidos · 100 só com todos',
    [{}, { sinal: 1 }, { sinal: 1, pediu: 1 }, { sinal: 1, pediu: 1, chegou: 1, total: 65, conferidos: 0 }, { sinal: 1, pediu: 1, chegou: 1, total: 65, conferidos: 26 }, { sinal: 1, pediu: 1, chegou: 1, total: 65, conferidos: 64 }, { sinal: 1, pediu: 1, chegou: 1, total: 65, conferidos: 65 }]
      .map(e => (abreRapido(js).run('prepPct_(' + JSON.stringify(e) + ')'))), [0, 25, 50, 75, 85, 99, 100]);
  { const P = await abre({ onLine: true, hash: retorno(CAD()), loja: guardada(UMA, { lu_prep_v1: marca('pediu') }) });
    eq('4 · a volta com os cadastros: 75 %, «conferindo», totais lidos DO APARELHO (3 + 60 + 2)', [fase(P), pct(P), P.run('PREP.grupos.map(function(g){ return g.total; })'), !P.loja['lu_prep_v1']], ['conferindo', 75, [3, 60, 2], true]);
    ok(/role="progressbar"/.test(P.html()) && /aria-valuenow="75"/.test(P.html()) && /<i style="width:75%">/.test(P.html()) && !/class="lu-barra"/.test(P.html()), '4 · a barra é um `progressbar` com a largura do percentual (não a barra animada do «Abrindo»)');
    const serie = [pct(P)]; let voltas = 0;
    while (fase(P) === 'conferindo' && voltas++ < 20) { P.dispara(); serie.push(pct(P)); }
    eq('4 · cada passo confere 25 itens lidos de volta: 75 → 84 → 94 → 100, e só então «Aparelho pronto»', [serie, fase(P), P.run('PREP.grupos.map(function(g){ return g.ok; })')], [[75, 84, 94, 100], 'pronto', [3, 60, 2]]);
    ok(/3 comunidades · 60 famílias · 2 produtos/.test(vis(P.html())) && /Aparelho pronto/.test(vis(P.html())), '4 · e a tela diz o que guardou: «3 comunidades · 60 famílias · 2 produtos»');
    P.el('prep-comecar').onclick();
    ok(/id="btn-receber"/.test(P.html()) && !/id="prep"/.test(P.html()), '4 · «Começar» abre o Galpão/Campo (Receber, Abrir, Fechar)'); }
  { const P = await abre({ onLine: true, hash: retorno(CAD()), loja: guardada(UMA, { lu_prep_v1: marca('pediu') }) });
    const d = dbDe(P); d.cadastros[ORG].familias = d.cadastros[ORG].familias.slice(0, 10); P.loja['estoque_offline_v1'] = JSON.stringify(d);
    let voltas = 0; while (fase(P) === 'conferindo' && voltas++ < 20) P.dispara();
    eq('4 · se o aparelho só tem 10 das 60 famílias, a conferência conta 10 (nunca o que não está lá)', P.run('PREP.grupos.map(function(g){ return g.ok; })'), [3, 10, 2]); }
  { const P = await abre({ onLine: true, loja: guardada(UMA, { lu_prep_v1: marca('pediu') }) });
    const real = P.ctx.localStorage.setItem; P.ctx.localStorage.setItem = (k, v) => { if (k === 'estoque_offline_v1') throw new Error('cota'); real(k, v); };
    P.ctx.history.replaceState(null, '', '/gestao-operacional/' + retorno(CAD())); P.run('lerRetorno()'); P.pinta();
    eq('4 · o aparelho recusou guardar (sem espaço): nunca «pronto»; a tela diz e oferece tentar de novo', [fase(P), /não couberam/.test(vis(P.html())), /id="prep-denovo"/.test(P.html())], ['cheio', true, true]); }
  { const P = await abre({ onLine: true, hash: '#r=' + b64url(JSON.stringify({ org: ORG, quando: agora(), resultados: [] })), loja: guardada(UMA, { lu_prep_v1: marca('pediu') }) });
    eq('4 · a volta SEM cadastros: «Não deu para preparar agora», sem laço', [fase(P), P.tempos.length], ['falhou', 0]); }

  /* 5 · sem sinal */
  { const P = await abre({ onLine: false, loja: guardada(UMA, { estoque_offline_v1: JSON.stringify({ fila: [FILA()[0]], cadastros: {}, operador: {} }) }) });
    const v = vis(P.html());
    eq('5 · sem sinal e sem cadastros: não navega nem agenda nada', [fase(P), pct(P), P.tempos.length, P.nav.length], ['sem-sinal', 0, 0, 0]);
    ok(/O que falta:/.test(v) && /comunidades, as famílias e os produtos/.test(v) && /O que já dá para fazer:/.test(v), '5 · a tela diz o que falta e o que já dá para fazer');
    ok(/1 lançamento guardado/.test(v), '5 · e lembra o lançamento guardado que continua no aparelho');
    P.ctx.navigator.onLine = true; P.pinta();
    eq('5 · o sinal voltou: a preparação segue sozinha', [fase(P), P.tempos.length], ['indo', 1]); }

  /* 6 · a fila intacta na troca */
  for (const [rot, modo] of [['caixa MARCADA', true], ['caixa desmarcada (modo «link»)', false], ['caixa nunca tocada', undefined]]) {
    const antes = { fila: FILA(), cadastros: { [ORG]: CAD() }, operador: { [ORG]: 'OP-1' }, recebidas: [ORG], orgOffline: ORG }; if (modo !== undefined) antes.modoOffline = modo;
    const P = await abre({ onLine: false, loja: guardada(TRES, { estoque_offline_v1: JSON.stringify(antes), estoque_org: ORG }) });
    const d = dbDe(P);
    ok(JSON.stringify(d.fila) === JSON.stringify(antes.fila) && JSON.stringify(d.cadastros) === JSON.stringify(antes.cadastros) && JSON.stringify(d.operador) === JSON.stringify(antes.operador), '6 · ' + rot + ': a fila (guardado, recusado, enviado), os cadastros e o operador ficam byte a byte iguais');
    ok(d.modoOffline === antes.modoOffline, '6 · ' + rot + ': a marca antiga não é tocada (' + JSON.stringify(d.modoOffline) + ')');
    ok(/id="btn-receber"/.test(P.html()) && /tk-g|Produto Teste 0/.test(P.html()) && (P.html().match(/<li class="[^"]*(guardado|recusado|enviado)/g) || []).length === 3, '6 · ' + rot + ': o Início é o Galpão/Campo e mostra os 3 lançamentos do aparelho');
  }
  { const antes = { fila: FILA(), cadastros: {}, operador: {} };
    const P = await abre({ onLine: true, loja: guardada(TRES, { estoque_offline_v1: JSON.stringify(antes) }) });
    P.el('sel-geral').value = ORG; P.run('ligarGeral()'); P.el('btn-abrir-geral').onclick(); P.dispara();
    eq('6 · escolher a organização na lista e começar a preparação não mexe na fila', dbDe(P).fila, antes.fila); }

  /* 7 · o app completo e o link da organização */
  { const P = await abre({ onLine: true, loja: guardada(UMA, { estoque_offline_v1: JSON.stringify({ fila: [], cadastros: { [ORG]: CAD() }, operador: {}, orgOffline: ORG }) }) });
    ok(/id="link-app-completo"/.test(P.html()) && /Abrir o app completo/.test(vis(P.html())), '7 · o Galpão/Campo tem a porta «Abrir o app completo»');
    P.run('ligarInicio()'); P.tempos.length = 0; P.el('link-app-completo').getAttribute = () => ORG; P.el('link-app-completo').onclick(); P.dispara();
    eq('7 · com sinal, ela abre o app da organização (o /exec, sem o modo de envio)', [P.run('TELA.nome'), P.nav[P.nav.length - 1]], ['abrindo', exec(UNICO) + '/' + ORG]);
    const Q = await abre({ onLine: false, loja: guardada(UMA, { estoque_offline_v1: JSON.stringify({ fila: [], cadastros: { [ORG]: CAD() }, operador: {}, orgOffline: ORG }) }) });
    Q.run("abrirAppCompleto_(achaOrg('" + ORG + "'))");
    eq('7 · sem sinal, ela avisa e fica onde está', [Q.run('TELA.nome'), Q.nav.length, /só abre com sinal/.test(Q.el('toast').textContent)], ['inicio', 0, true]); }
  { const P = await abre({ onLine: true, search: '?org=' + ORG, loja: guardada(TRES, { estoque_offline_v1: JSON.stringify({ fila: [], cadastros: { [ORG]: CAD() }, operador: {}, recebidas: [ORG] }) }) });
    P.run('rotaInicial()');
    eq('7 · o link `?org=` de organização JÁ recebida abre direto o Galpão/Campo dela (sem a espera do «Abrindo»)', [P.run('TELA.nome'), dbDe(P).orgOffline], ['inicio', ORG]);
    const Q = await abre({ onLine: true, search: '?org=' + ORG, loja: guardada(TRES) });
    Q.run('rotaInicial()');
    eq('7 · 1ª vez (ainda não recebida): a sub-lançadora apresenta a organização', Q.run('TELA.nome'), 'sub'); }
  return { falhas, log };
}
function abreRapido(js) { return pagina(js, { semLista: true }); }

(async () => {
  const arg = process.argv[2];
  const indexTxt = fs.readFileSync(arg ? path.resolve(arg) : path.join(REPO, 'unica/index.html'), 'utf8');
  let base; try { base = await roda(indexTxt); } catch (e) { base = { falhas: 1, log: ['  ❌ o teste estourou: ' + e.message] }; }
  console.log(base.log.join('\n'));
  const M = [
    ['a barra vira enfeite (sempre cheia)', "  return Math.min(100, p + Math.floor(25 * (e.total > 0 ? Math.min(e.conferidos, e.total) / e.total : (e.fim ? 1 : 0))));", "  return 100;"],
    ['a conferência conta tudo de uma vez, sem ler o aparelho', "    while (resta > 0 && g.i < g.total) { var x = arr[g.i]; if (Array.isArray(x) && String(x[0] == null ? '' : x[0]).trim()) g.ok++; g.i++; resta--; }", "    g.i = g.total; g.ok = g.total;"],
    ['a volta já nasce «pronto», sem conferir', "PREP = { org:orgId, fim:false, visto:false,", "PREP = { org:orgId, fim:true, visto:false,"],
    ['a ida não marca a tentativa (laço de preparação)', "  prepMarca_({ org:org.id, fase:'pediu', em:new Date().toISOString() });\n", ""],
    ['sem sinal a preparação tenta sair', "!navigator.onLine ? 'sem-sinal' : (meu && m.fase === 'pediu')", "false ? 'sem-sinal' : (meu && m.fase === 'pediu')"],
    ['o Início volta a depender da caixa marcada', "var org0 = paramDaUrl(location.search, 'lista') ? null : orgDoInicio_(db), cad0", "var org0 = paramDaUrl(location.search, 'lista') ? null : (db.modoOffline ? orgDoInicio_(db) : null), cad0"],
    ['o botão «Preparar o Galpão/Campo» volta', "<p class=\"lu-centro\"><button class=\"lu-linkpeq\" id=\"prep-parar\">Agora não</button></p>", "<button class=\"grande\" id=\"btn-preparar\">Preparar o Galpão/Campo</button>"],
    ['escolher a organização apaga a fila', "  if (o.offline && !o.historico) { mudar(function(d){ d.orgOffline = o.id; }); paraOInicio_(); return; }\n  abrirAppCompleto_(o);", "  if (o.offline && !o.historico) { mudar(function(d){ d.orgOffline = o.id; d.fila = []; }); paraOInicio_(); return; }\n  abrirAppCompleto_(o);"],
    ['com várias organizações o aparelho escolhe uma sozinho', "  return lista.length === 1 ? lista[0] : null;", "  return lista[0];"],
    ['o aparelho que recusou guardar diz «pronto»', "  if (cheio) { prepMarca_({ org:orgId, fase:'cheio' }); return; }\n", ""]
  ];
  let ruim = 0;
  console.log('\n── mutantes ──');
  for (const [nome, de, para] of M) {
    const n = indexTxt.split(de).length - 1;
    if (n !== 1) { console.log('  🔴 o mutante «' + nome + '» NÃO aplicou (' + n + ' ocorrências)'); ruim++; continue; }
    let r; try { r = await roda(indexTxt.replace(de, () => para)); } catch (e) { r = { falhas: 1 }; }
    const v = r.falhas > 0; if (!v) ruim++;
    console.log('  ' + (v ? '✅ vermelho ' : '❌ SOBREVIVEU') + ' · ' + nome + ' (' + r.falhas + ' ❌)');
  }
  const total = base.falhas + ruim;
  console.log('\n' + (total ? '🔴 ' + base.falhas + ' falha(s), ' + ruim + ' mutante(s) vivo(s)' : '🟢 lançadora: a entrada sem a caixa «Galpão/Campo» verde'));
  process.exit(total ? 1 : 0);
})();
