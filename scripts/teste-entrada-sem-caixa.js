/* PORTÃO DA LANÇADORA · B3 · A ENTRADA SEM A CAIXA «Galpão/Campo» (c53 · 18/11/2026 · H10-980 · Mesa r4 `r4-galpao-caixa` = S).
 *
 * c56 (27/11/2026 · H10-1031): a B3 mudou num ponto — antes de entrar, quem chega com a organização conhecida ESCOLHE «Galpão/Campo» ou «App completo»
 * (`teste-entrada-escolha.js`). Daqui para baixo vale o que acontece DEPOIS de escolher o Galpão/Campo; as seções 2, 6, 7 e 9 passam pela escolha.
 *
 *   node scripts/teste-entrada-sem-caixa.js                       (de dentro do repositório da lançadora; sai 0 se verde)
 *   node scripts/teste-entrada-sem-caixa.js <outro-index.html>    roda sobre outro arquivo (o «antes», para ver vermelho)
 *
 * Antes: marcar a caixa «Galpão/Campo», tocar «Preparar o Galpão/Campo» e esperar sem barra. Regra nova:
 *   1 · sem caixa de marcar e sem botão «Preparar», em nenhuma forma do Início nem no arquivo;
 *   2 · a organização do Início: a escolhida → a última usada → a única conhecida; várias e nenhuma escolhida → a lista; `?lista=1` → a lista;
 *   3 · 1ª abertura COM sinal: o aparelho pede os cadastros sozinho (a mesma ida ao /exec de antes) DEPOIS de uma contagem de 5 s à vista, com «Agora não» grande;
 *       uma tentativa por abertura, nunca em laço; enquanto a página do Google não toma a tela, esta diz «abrindo a página da planilha…» (r1 · P2-3, P2-5, P2-6);
 *   4 · a barra NÃO finge: são os 4 passos reais, sem percentual; a conferência lê de volta do aparelho, numa passada (nunca conta o que não está lá);
 *       cadastros que chegam sem família ou sem produto dizem isso, nunca «Aparelho pronto» (r1 · P3-5); sem aviso flutuante por cima da preparação (r1 · P3-1);
 *   5 · SEM sinal: a tela diz o que falta e o que já dá para fazer, e não navega; quando o sinal volta, segue sozinha;
 *   6 · quem já usava (com a caixa marcada, desmarcada ou nunca tocada) não perde a fila, os cadastros nem o operador na troca;
 *   7 · o app inteiro fica a um toque («Abrir o app completo»); o link de organização já recebida abre direto o Galpão/Campo;
 *   8 · UMA organização só (r1 · G1): o cabeçalho, os formulários e o envio leem a mesma função; a base antiga nunca é a organização do aparelho,
 *       e enviar a fila dela (ou voltar desse envio) não troca a organização gravada;
 *   9 · a lista diz o que o botão abre («Abrir o Galpão/Campo»), e a tela «Entrar» não repete a instrução (r1 · P3-2, P3-3).
 * O relógio é o do `lib-pagina.js` (andado à mão com `P.avanca(ms)`): o teste vê o que o operador vê a cada segundo.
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
  const abre = async opc => { const P = pagina(js, Object.assign({ semLista: true }, opc)); await P.pronto(); P.html = () => String(P.el('app').innerHTML);
    P.pinta = () => { P.run("TELA = { nome:'inicio', form:null }; render();"); return P.html(); }; P.pinta(); return P; };
  const fase = P => (/data-fase="([^"]*)"/.exec(P.html()) || [])[1] || '';
  const passos = P => { const m = /data-passos="(\d+)"/.exec(P.html()); return m ? +m[1] : null; };
  const seg = P => { const m = /id="prep-seg">(\d+)</.exec(P.html()); return m ? +m[1] : null; };
  const dbDe = P => { try { return JSON.parse(P.loja['estoque_offline_v1']); } catch (e) { return null; } };
  const vis = h => String(h).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  const prep = P => (/<section class="prep"[\s\S]*?<\/section>/.exec(P.html()) || [''])[0];
  const pacote = u => { const m = /^(.*)#f=(.*)$/.exec(u || ''); let pac = null; try { pac = JSON.parse(Buffer.from(m[2], 'base64url').toString('utf8')); } catch (e) {} return m ? [m[1], pac] : [null, null]; };
  const PEDIU = () => ({ lu_prep_v1: marca('pediu') });
  const cab = P => (/<h1>([^<]*)<\/h1>/.exec(P.html()) || [])[1];

  const ANTIGA = { id: 'base-antiga-exemplo', nome: 'Base antiga Teste', grupo: 'producao' };
  const CADN = f => ({ etapas: [{ id: 'QUE', nome: 'Quebra', tipo: 'Beneficiamento', cad: [] }], ord: { REC: 1, QUE: 3 }, operadores: [['OP-1', 'Pessoa Teste']], lotes: [], fichas: {}, geradoEm: agora(),
    comunidades: [['C1', 'Comunidade ' + f]], familias: [['F1', 'Família ' + f, 'C1']], materias: [['Produto ' + f, 'Cadeia Teste']] });
  const doisCad = () => ({ [ORG]: CADN('NOVA'), 'base-antiga-exemplo': CADN('ANTIGA') });
  const itemDe = (org, tok) => ({ token: tok, tipo: 'receber', org, estado: 'guardado', quando: agora(), payload: { produto: 'Produto Teste', comunidadeNome: 'Comunidade Teste', itens: [{ familia: 'F1', kg: 5 }] } });
  /* cada seção roda sozinha: se uma estourar (página antiga, função que não existe), as outras ainda dizem o que viram */
  const secao = async (n, f) => { try { await f(); } catch (e) { ok(false, n + ' · a seção estourou: ' + e.message); } };
  /* 1 · sem caixa e sem «Preparar» */
  await secao('1', async () => {
  const formas = [];
  { const P = await abre({ onLine: true, loja: guardada(UMA) }); formas.push(['a preparação (com sinal)', P.html()]); }
  { const P = await abre({ onLine: false, loja: guardada(UMA) }); formas.push(['a preparação (sem sinal)', P.html()]); }
  { const P = await abre({ onLine: true, sessao: PEDIU(), loja: guardada(UMA) }); formas.push(['a preparação que não voltou', P.html()]); }
  { const P = await abre({ onLine: true, loja: guardada(TRES) }); formas.push(['a lista', P.html()]); }
  { const P = await abre({ onLine: true, loja: guardada(UMA, { estoque_offline_v1: JSON.stringify({ fila: [], cadastros: { [ORG]: CAD() }, operador: {} }) }) }); formas.push(['o Galpão/Campo pronto', P.html()]); }
  formas.forEach(([n, h]) => ok(h.length > 200 && !/type="checkbox"/.test(h) && !/chk-off/.test(h) && !/btn-preparar/.test(h) && !/Preparar o Galpão/.test(vis(h)), '1 · ' + n + ': sem caixa de marcar e sem botão «Preparar o Galpão/Campo»'));
  ok(!/chk-off|btn-preparar|btn-buscar/.test(indexTxt) && !/modoOffline\s*=[^=]/.test(indexTxt), '1 · o arquivo não tem mais a caixa, o «Preparar», o «Buscar os cadastros», nem escreve `db.modoOffline`');
  });
  /* 2 · a organização do Início */
  await secao('2', async () => {
  { const P = await abre({ onLine: true, loja: guardada(UMA) });
    eq('2 · UMA organização conhecida, aparelho novo: o Início já é o dela (a preparação), sem escolher nada', [P.run('orgAtual().id'), fase(P)], [ORG, 'indo']); }
  { const P = await abre({ onLine: true, loja: guardada(TRES) });
    ok(P.run('orgAtual()') === null && /id="sel-geral"/.test(P.html()) && /id="btn-abrir-geral"/.test(P.html()) && !/id="prep"/.test(P.html()), '2 · TRÊS organizações e nenhuma escolhida: a lista (seletor + «Abrir»), nada se prepara sozinho');
    P.avanca(60000);
    eq('2 · e, com a lista na tela, nada sai sozinho nem depois de 60 s', P.nav.length, 0);
    P.el('sel-geral').value = 'org-teste-b'; P.run('ligarGeral()'); P.el('btn-abrir-geral').onclick();
    eq('2 · «Continuar» na lista: a escolha «Galpão/Campo × App completo» da organização (c56)', [P.run('TELA.nome'), P.run('TELA.org'), P.nav.length], ['escolha', 'org-teste-b', 0]);
    P.el('porta-galpao').onclick();
    eq('2 · «Galpão/Campo» na escolha: grava a organização e vai ao Galpão/Campo dela (a preparação)', [dbDe(P).orgOffline, P.run('TELA.nome'), fase(P)], ['org-teste-b', 'inicio', 'indo']); }
  { const P = await abre({ onLine: true, loja: guardada(TRES, { estoque_org: 'org-teste-c' }) });
    eq('2 · várias, com «última usada»: o Início é o dela', P.run('orgAtual().id'), 'org-teste-c'); }
  { const P = await abre({ onLine: true, search: '?lista=1', loja: guardada(UMA, { estoque_offline_v1: JSON.stringify({ fila: [], cadastros: { [ORG]: CAD() }, operador: {}, orgOffline: ORG }) }) });
    ok(/id="sel-geral"/.test(P.html()) && !/id="btn-receber"/.test(P.html()), '2 · `?lista=1` («Trocar de organização») mostra a lista mesmo com organização escolhida'); }
  { const P = await abre({ onLine: true, loja: guardada(TRES, { estoque_offline_v1: JSON.stringify({ fila: [], cadastros: {}, operador: {}, modoOffline: true }) }) });
    eq('2 · aparelho de antes com a caixa MARCADA e sem organização gravada: segue na mesma de antes (a 1ª da lista)', [P.run('orgAtual().id'), cab(P)], [ORG, 'Organização Teste A']); }
  });
  /* 3 · 1ª abertura com sinal: a contagem à vista, uma ida só */
  await secao('3', async () => {
  { const P = await abre({ onLine: true, loja: guardada(UMA) });
    eq('3 · com sinal e sem cadastros: «Preparando este aparelho», passo 2 de 4, contagem em 5 s, e NADA saiu ainda', [fase(P), passos(P), seg(P), P.nav.length, /Preparando este aparelho/.test(vis(P.html()))], ['indo', 1, 5, 0, true]);
    ok(/<button class="grande sec" id="prep-parar">Agora não<\/button>/.test(P.html()) && /Buscando na planilha em/.test(vis(prep(P))), '3 · «Agora não» é um BOTÃO grande ao lado da contagem (não um link que some)');
    ok(prep(P).indexOf('id="prep-parar"') > 0 && prep(P).indexOf('id="prep-parar"') < prep(P).indexOf('id="prep-passos"'), '3 · e fica ANTES da lista dos passos (no celular, aparece sem rolar a tela)');
    ok(/Se o Google pedir, escolha a conta da cooperativa/.test(vis(prep(P))) && !/aparece por uns segundos/.test(vis(prep(P))), '3 · a tela avisa o que a página do Google pode pedir (a conta), sem prometer «uns segundos»');
    P.avanca(3000);
    eq('3 · aos 3 s a contagem mostra 2 e nada saiu', [P.el('prep-seg').textContent, P.nav.length], [2, 0]);
    P.avanca(1999);
    eq('3 · aos 4,999 s ainda nada saiu (dá para ler e para tocar «Agora não»)', P.nav.length, 0);
    P.avanca(1);
    const [url, pac] = pacote(P.nav[0]);
    eq('3 · aos 5 s vai ao /exec da organização pedindo SÓ os cadastros (fila vazia), pelo caminho de sempre', [P.nav.length, url, pac && pac.org, pac && pac.fila], [1, exec(UNICO) + '/' + ORG + '?modo=sincronizar', ORG, []]);
    eq('3 · e a tentativa fica marcada ANTES de sair (na sessão da aba)', JSON.parse(P.sessao['lu_prep_v1'] || 'null') && JSON.parse(P.sessao['lu_prep_v1']).fase, 'pediu');
    ok(fase(P) === 'saindo' && /abrindo a página da planilha…/.test(vis(prep(P))) && /<i class="curso">/.test(prep(P)) && !/id="prep-parar"/.test(prep(P)), '3 · enquanto a página do Google não toma a tela, esta diz «abrindo a página da planilha…» (passo em curso, sem contagem)');
    P.avanca(9000);
    ok(!/id="prep-lento"/.test(prep(P)), '3 · 9 s esperando: ainda só «abrindo…»');
    P.avanca(1000);
    ok(/Está demorando/.test(vis(prep(P))) && /id="prep-denovo"/.test(prep(P)), '3 · 10 s esperando: «Está demorando» + «Tentar de novo»');
    P.avanca(120000);
    eq('3 · e nunca sai de novo sozinha (uma ida por abertura)', P.nav.length, 1);
    P.evento('pageshow', { persisted: false });
    eq('3 · `pageshow` comum (não é volta do cache) não mexe na tela', fase(P), 'saindo');
    P.evento('pageshow', { persisted: true });
    eq('3 · voltou do Google pelo Voltar (página restaurada do cache): sai de «abrindo…» e oferece «Tentar de novo»', [fase(P), /Não deu para preparar agora/.test(vis(prep(P))), /id="prep-denovo"/.test(prep(P))], ['falhou', true, true]); }
  { const P = await abre({ onLine: true, loja: guardada(UMA) });
    P.avanca(3000); P.pinta();
    eq('3 · a tela se redesenhou no meio da contagem: ela segue de onde estava (não volta para 5)', seg(P), 2);
    P.avanca(2000);
    eq('3 · e sai na hora certa', P.nav.length, 1); }
  { const P = await abre({ onLine: true, sessao: PEDIU(), loja: guardada(UMA) });
    P.avanca(60000);
    eq('3 · reabriu sem a volta (login negado, voltar do navegador): NÃO tenta de novo sozinho; oferece «Tentar de novo»', [fase(P), P.nav.length, /id="prep-denovo"/.test(P.html())], ['falhou', 0, true]);
    P.el('prep-denovo').onclick();
    eq('3 · «Tentar de novo» é um toque: vai NA HORA, sem contagem (a contagem é só para a ida que começa sozinha)', [fase(P), P.nav.length, (P.nav[0] || '').split('#')[0]], ['saindo', 1, exec(UNICO) + '/' + ORG + '?modo=sincronizar']); }
  { const P = await abre({ onLine: true, loja: guardada(UMA) });
    P.el('prep-parar').onclick(); P.el('prep-denovo').onclick();
    eq('3 · «Agora não» e depois «Preparar agora»: vai na hora', [fase(P), P.nav.length], ['saindo', 1]); }
  { const P = await abre({ onLine: true, sessao: PEDIU(), loja: guardada(UMA) });
    P.ctx.navigator.onLine = false; P.pinta(); const f0 = fase(P); P.ctx.navigator.onLine = true; P.pinta(); P.ctx.navigator.onLine = false; P.el('prep-denovo').onclick();
    eq('3 · «Tentar de novo» sem sinal: não navega e diz «Ainda sem sinal»', [f0, P.nav.length, P.el('toast').textContent], ['sem-sinal', 0, 'Ainda sem sinal.']); }
  { const P = await abre({ onLine: true, loja: guardada(UMA) });
    P.avanca(4000); P.el('prep-parar').onclick(); P.avanca(60000);
    eq('3 · «Agora não» no 4º segundo para a ida: nada navega, e a tela diz o que ficou faltando', [fase(P), P.nav.length, /ainda não guardou/.test(vis(P.html()))], ['parou', 0, true]); }
  { const P = await abre({ onLine: true, loja: guardada(TRES, { estoque_offline_v1: JSON.stringify({ fila: [], cadastros: {}, operador: {}, orgOffline: ORG }) }) });
    P.avanca(2000); P.run('paraALista()'); P.avanca(60000);
    eq('3 · saiu da preparação para a lista no meio da contagem: a ida NÃO sai com outra tela aberta', [/id="sel-geral"/.test(P.html()), P.nav.length], [true, 0]); }
  { const P = await abre({ onLine: true, loja: guardada(UMA) });
    P.avanca(2000); P.ctx.navigator.onLine = false; P.avanca(60000);
    eq('3 · o sinal caiu no meio da contagem: não navega', P.nav.length, 0); }
  });
  /* 4 · a barra não finge */
  await secao('4', async () => {
  { const telas = [];
    { const P = await abre({ onLine: true, loja: guardada(UMA) }); telas.push(['indo', prep(P)]); P.avanca(5000); telas.push(['saindo', prep(P)]); }
    { const P = await abre({ onLine: true, hash: retorno(CAD()), sessao: PEDIU(), loja: guardada(UMA) }); telas.push(['pronto', prep(P)]); }
    { const P = await abre({ onLine: false, loja: guardada(UMA) }); telas.push(['sem-sinal', prep(P)]); }
    { const P = await abre({ onLine: true, sessao: PEDIU(), loja: guardada(UMA) }); telas.push(['falhou', prep(P)]); }
    eq('4 · NENHUM estado da preparação mostra percentual (nem no texto, nem na largura da barra)', telas.filter(([n, h]) => h.length < 100 || /%/.test(vis(h)) || /width:\s*\d+%/.test(h) || /data-pct/.test(h)).map(t => t[0]), []);
    ok(!/prepPct_|data-pct|PREP_FATIA|prepPasso_/.test(indexTxt), '4 · o arquivo não tem mais a conta do percentual nem a conferência em fatias com ritmo');
    const segs = h => (h.match(/<i class="[^"]*"><\/i>/g) || []).map(x => /class="([^"]*)"/.exec(x)[1] || '-');
    eq('4 · a barra são os 4 passos: antes de ir, 1 feito e o 2º «agora»; saindo, o 2º «em curso»; na volta, os 4 feitos', [segs(telas[0][1]), segs(telas[1][1]), segs(telas[2][1])], [['feito', 'agora', '-', '-'], ['feito', 'curso', '-', '-'], ['feito', 'feito', 'feito', 'feito']]);
    ok(/role="progressbar"/.test(telas[0][1]) && /aria-valuemax="4"/.test(telas[0][1]) && /aria-valuenow="1"/.test(telas[0][1]) && /aria-valuetext="Passo 2 de 4: vai buscar na planilha"/.test(telas[0][1]), '4 · e é um `progressbar` que diz o passo em palavras («Passo 2 de 4: vai buscar na planilha»)'); }
  { const P = await abre({ onLine: true, hash: retorno(CAD()), sessao: PEDIU(), loja: guardada(UMA) });
    eq('4 · a volta com os cadastros: «Aparelho pronto», os 4 passos, totais lidos DO APARELHO (3 + 60 + 2), marca apagada', [fase(P), passos(P), P.run('PREP.grupos.map(function(g){ return [g.total, g.ok]; })'), !P.sessao['lu_prep_v1']], ['pronto', 4, [[3, 3], [60, 60], [2, 2]], true]);
    ok(/3 comunidades · 60 famílias · 2 produtos/.test(vis(P.html())) && /Aparelho pronto/.test(vis(P.html())), '4 · e a tela diz o que guardou: «3 comunidades · 60 famílias · 2 produtos»');
    eq('4 · sem aviso flutuante por cima da preparação (a tela já diz)', P.el('toast').textContent, '');
    P.el('prep-comecar').onclick();
    ok(/id="btn-receber"/.test(P.html()) && !/id="prep"/.test(P.html()), '4 · «Começar» abre o Galpão/Campo (Receber, Abrir, Fechar)'); }
  { const c = CAD(); c.familias = c.familias.slice(0, 10).concat([['', 'Família sem identificação', 'C0'], null]);
    const P = await abre({ onLine: false, loja: guardada(UMA, { estoque_offline_v1: JSON.stringify({ fila: [], cadastros: { [ORG]: c }, operador: {}, orgOffline: ORG }) }) });
    P.run("prepMarca_({ org:'" + ORG + "', fase:'pediu' }); prepVolta_('" + ORG + "', true, false);");
    eq('4 · a conferência lê o aparelho: 12 famílias guardadas, 10 inteiras e com identificação → conta 10 (nunca o que não está lá)', P.run('PREP.grupos.map(function(g){ return [g.total, g.ok]; })'), [[3, 3], [12, 10], [2, 2]]); }
  { const P = await abre({ onLine: true, sessao: PEDIU(), loja: guardada(UMA) });
    const real = P.ctx.localStorage.setItem; P.ctx.localStorage.setItem = (k, v) => { if (k === 'estoque_offline_v1') throw new Error('cota'); real(k, v); };
    P.ctx.history.replaceState(null, '', '/gestao-operacional/' + retorno(CAD())); P.run('lerRetorno()'); P.pinta();
    eq('4 · o aparelho recusou guardar (sem espaço): nunca «pronto»; a tela diz e oferece tentar de novo', [fase(P), /não couberam/.test(vis(P.html())), /id="prep-denovo"/.test(P.html())], ['cheio', true, true]); }
  { const P = await abre({ onLine: true, hash: '#r=' + b64url(JSON.stringify({ org: ORG, quando: agora(), resultados: [] })), sessao: PEDIU(), loja: guardada(UMA) });
    P.avanca(60000);
    eq('4 · a volta SEM cadastros: «Não deu para preparar agora», sem laço', [fase(P), P.nav.length], ['falhou', 0]); }
  { const c = CAD(); c.familias = [];
    const P = await abre({ onLine: true, hash: retorno(c), sessao: PEDIU(), loja: guardada(UMA) });
    const v = vis(prep(P));
    eq('4 · os cadastros chegaram SEM famílias: nunca «Aparelho pronto»; a tela diz o que falta e a quem pedir', [fase(P), /Aparelho pronto/.test(v), /respondeu sem famílias/.test(v), /Gestor da cooperativa/.test(v), /Chegou: 3 comunidades · 0 famílias · 2 produtos/.test(v)], ['vazio', false, true, true, true]);
    P.avanca(60000);
    eq('4 · e esse aviso não some sozinho', fase(P), 'vazio');
    P.el('prep-denovo').onclick();
    const [url, pac] = pacote(P.nav[0]);
    eq('4 · «Buscar de novo» vai à planilha de novo (só cadastros) e o botão trava dizendo o que faz', [url, pac && pac.fila, P.el('prep-denovo').disabled, P.el('prep-denovo').textContent], [exec(UNICO) + '/' + ORG + '?modo=sincronizar', [], true, 'Buscando na planilha…']);
    P.el('prep-comecar').onclick();
    ok(/id="btn-receber"/.test(P.html()), '4 · «Abrir assim mesmo» abre o Galpão/Campo (para ler QR e ver o estoque)'); }
  });
  /* 5 · sem sinal */
  await secao('5', async () => {
  { const P = await abre({ onLine: false, loja: guardada(UMA, { estoque_offline_v1: JSON.stringify({ fila: [FILA()[0]], cadastros: {}, operador: {} }) }) });
    const v = vis(P.html());
    P.avanca(60000);
    eq('5 · sem sinal e sem cadastros: nenhum passo feito, não navega nem depois de 60 s', [fase(P), passos(P), P.nav.length], ['sem-sinal', 0, 0]);
    ok(/O que falta:/.test(v) && /comunidades, as famílias e os produtos/.test(v) && /O que já dá para fazer:/.test(v), '5 · a tela diz o que falta e o que já dá para fazer');
    ok(/1 lançamento guardado/.test(v), '5 · e lembra o lançamento guardado que continua no aparelho');
    P.ctx.navigator.onLine = true; P.evento('online');
    eq('5 · o sinal voltou: a preparação segue sozinha, pela contagem', [fase(P), seg(P)], ['indo', 5]);
    P.avanca(5000);
    eq('5 · e vai à planilha aos 5 s', P.nav.length, 1); }
  });
  /* 6 · a fila intacta na troca */
  await secao('6', async () => {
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
    P.el('sel-geral').value = ORG; P.run('ligarGeral()'); P.el('btn-abrir-geral').onclick(); P.el('porta-galpao').onclick(); P.avanca(5000);
    eq('6 · escolher a organização na lista, o Galpão/Campo na escolha e ir à preparação não mexe na fila', [P.nav.length, dbDe(P).fila], [1, antes.fila]); }
  });
  /* 7 · o app completo e o link da organização */
  await secao('7', async () => {
  { const P = await abre({ onLine: true, loja: guardada(UMA, { estoque_offline_v1: JSON.stringify({ fila: [], cadastros: { [ORG]: CAD() }, operador: {}, orgOffline: ORG }) }) });
    ok(/id="link-app-completo"/.test(P.html()) && /Abrir o app completo/.test(vis(P.html())), '7 · o Galpão/Campo tem a porta «Abrir o app completo»');
    P.run('ligarInicio()'); P.el('link-app-completo').getAttribute = () => ORG; P.el('link-app-completo').onclick(); P.avanca(900);
    eq('7 · com sinal, ela abre o app da organização (o /exec, sem o modo de envio)', [P.run('TELA.nome'), P.nav[P.nav.length - 1]], ['abrindo', exec(UNICO) + '/' + ORG]);
    const Q = await abre({ onLine: false, loja: guardada(UMA, { estoque_offline_v1: JSON.stringify({ fila: [], cadastros: { [ORG]: CAD() }, operador: {}, orgOffline: ORG }) }) });
    Q.run("abrirAppCompleto_(achaOrg('" + ORG + "'))");
    eq('7 · sem sinal, ela avisa e fica onde está', [Q.run('TELA.nome'), Q.nav.length, /só abre com sinal/.test(Q.el('toast').textContent)], ['inicio', 0, true]); }
  { const P = await abre({ onLine: true, search: '?org=' + ORG, loja: guardada(TRES, { estoque_offline_v1: JSON.stringify({ fila: [], cadastros: { [ORG]: CAD() }, operador: {}, recebidas: [ORG] }) }) });
    P.run('rotaInicial()');
    eq('7 · o link `?org=` de organização JÁ recebida para na escolha (c56); nada é gravado antes do toque', [P.run('TELA.nome'), P.run('TELA.org'), dbDe(P).orgOffline], ['escolha', ORG, undefined]);
    const D = await abre({ onLine: true, search: '?org=' + ORG + '&modo=galpao', loja: guardada(TRES, { estoque_offline_v1: JSON.stringify({ fila: [], cadastros: { [ORG]: CAD() }, operador: {}, recebidas: [ORG] }) }) });
    D.run('rotaInicial()');
    eq('7 · com `&modo=galpao` o mesmo link abre direto o Galpão/Campo dela (sem a espera do «Abrindo»)', [D.run('TELA.nome'), dbDe(D).orgOffline], ['inicio', ORG]);
    const Q = await abre({ onLine: true, search: '?org=' + ORG, loja: guardada(TRES) });
    Q.run('rotaInicial()');
    eq('7 · 1ª vez (ainda não recebida): a mesma escolha apresenta a organização (não mais a sub-lançadora)', Q.run('TELA.nome'), 'escolha'); }
  });
  /* 8 · UMA organização só: cabeçalho, formulários e envio (G1 da crítica r1 — a sonda dela virou este portão) */
  await secao('8', async () => {
  ok((indexTxt.match(/function orgAtual\(/g) || []).length === 1 && !/function orgDoInicio_/.test(indexTxt), '8 · o arquivo tem UMA função para «a organização deste aparelho» (`orgAtual`); a 2ª regra (`orgDoInicio_`) não existe mais');
  for (const sinal of [false, true]) {
    const P = await abre({ onLine: sinal, loja: guardada([ANTIGA, UMA[0]], { estoque_offline_v1: JSON.stringify({ fila: [], cadastros: doisCad(), operador: {}, orgOffline: 'base-antiga-exemplo', recebidas: ['base-antiga-exemplo', ORG] }) }) });
    const rot = '8 · aparelho com a BASE ANTIGA gravada (' + (sinal ? 'com' : 'sem') + ' sinal): ';
    eq(rot + 'o cabeçalho e a organização dos formulários e do envio são a MESMA', [cab(P), P.run('orgAtual() && orgAtual().id'), /id="btn-receber"/.test(P.html())], ['Organização Teste A', ORG, true]);
    P.run("TELA = { nome:'receber', form:{ itens:[], busca:'' } }; render();");
    ok(/Comunidade NOVA/.test(P.html()) && !/ANTIGA/.test(P.html()), rot + 'o Receber lista as comunidades da organização do cabeçalho, nunca as da base antiga');
    P.el('sel-op').value = 'OP-1';
    P.run("TELA = { nome:'receber', form:{ comunidade:'C1', produto:'Produto NOVA', itens:[{ familia:'F1', nome:'Família NOVA', kg:'10' }], obs:'', busca:'' } }; guardar();");
    const d = dbDe(P), tok = d.fila[0] && d.fila[0].token;
    eq(rot + 'o Receber GRAVA na organização do cabeçalho', d.fila.map(i => i.org), [ORG]);
    if (!sinal) {
      ok((P.pinta().match(/<li class="[^"]*guardado/g) || []).length === 1, rot + 'e o lançamento aparece em «Lançamentos deste aparelho» (não some)');
      P.ctx.navigator.onLine = true; P.pinta();
      eq(rot + 'o envio por trás olha a mesma organização (há fila dela para enviar)', P.run('pendentesDe_(ler(), orgAtual().id).length'), 1);
      P.run('enviar(false)');
    }
    let [url, pac] = pacote(P.nav[0]);
    if (sinal) { const q = P.quadro(); url = q && q.src.replace(/&quadro=1&n=[^&]+$/, ''); if (q) { q.diz({ tipo: 'pronto' }); pac = (q.ouviu[0] || {}).m; } }   /* H10-1174 · com sinal o gesto sobe por trás, no quadro */
    eq(rot + (sinal ? 'o gesto já sobe' : 'o «Sincronizar» vai') + ' para o /exec da organização do cabeçalho, com o lançamento', [url, pac && pac.org, pac && pac.fila.map(f => f.token)], [exec(UNICO) + '/' + ORG + '?modo=sincronizar', ORG, [tok]]);
  }
  { const P = await abre({ onLine: true, loja: guardada([ANTIGA, UMA[0]], { estoque_offline_v1: JSON.stringify({ fila: [itemDe('base-antiga-exemplo', 'tk-ant'), itemDe(ORG, 'tk-a')], cadastros: doisCad(), operador: {}, orgOffline: ORG, recebidas: ['base-antiga-exemplo', ORG] }) }) });
    P.run("enviarFila_('base-antiga-exemplo')");
    const [url, pac] = pacote(P.nav[0]);
    eq('8 · «Enviar 1 de Base antiga» (na lista): vai ao /exec DELA, só com a fila DELA', [url, pac && pac.org, pac && pac.fila.map(f => f.token)], [exec(UNICO) + '/base-antiga-exemplo?modo=sincronizar', 'base-antiga-exemplo', ['tk-ant']]);
    eq('8 · e NÃO troca a organização gravada do aparelho', [dbDe(P).orgOffline, P.run('orgAtual().id')], [ORG, ORG]); }
  { const volta = '#r=' + b64url(JSON.stringify({ org: 'base-antiga-exemplo', quando: agora(), resultados: [{ token: 'tk-ant', ok: true, codigos: ['REC-20261001-009'], codigo: 'REC-20261001-009' }], cadastros: CADN('ANTIGA') }));
    const P = await abre({ onLine: false, hash: volta, loja: guardada([ANTIGA, UMA[0]], { estoque_offline_v1: JSON.stringify({ fila: [itemDe('base-antiga-exemplo', 'tk-ant')], cadastros: doisCad(), operador: {}, orgOffline: ORG, recebidas: ['base-antiga-exemplo', ORG] }) }) });
    const d = dbDe(P);
    eq('8 · a VOLTA do envio da base antiga marca o lançamento dela e NÃO troca a organização do aparelho', [d.fila[0].estado, d.orgOffline, cab(P), /1 na planilha/.test(P.el('toast').textContent)], ['enviado', ORG, 'Organização Teste A', true]); }
  { const P = await abre({ onLine: true, loja: guardada([ANTIGA].concat(TRES), { estoque_offline_v1: JSON.stringify({ fila: [itemDe(ORG, 'tk-a')], cadastros: doisCad(), operador: {}, recebidas: ['base-antiga-exemplo', ORG] }) }) });
    P.run('enviar(false)'); P.avanca(60000);
    eq('8 · várias organizações e nenhuma escolhida: não há «organização do aparelho»; `enviar` sem dono não vai a lugar nenhum', [P.run('orgAtual()'), P.nav.length, /id="sel-geral"/.test(P.html())], [null, 0, true]); }
  { const P = await abre({ onLine: false, loja: guardada([ANTIGA].concat(TRES), { estoque_offline_v1: JSON.stringify({ fila: [], cadastros: doisCad(), operador: {}, orgOffline: ORG, recebidas: ['base-antiga-exemplo', ORG] }) }) });
    const sel = (/<select class="txt" id="sel-org"[\s\S]*?<\/select>/.exec(P.html()) || [''])[0];
    ok(/value="org-teste-a"/.test(sel) && /value="org-teste-b"/.test(sel) && !/value="base-antiga-exemplo"/.test(sel), '8 · o seletor de organização do Início não oferece a base antiga'); }
  });
  /* 9 · a lista diz o que abre · a tela «Entrar» sem repetição (P3-2, P3-3) */
  await secao('9', async () => {
  { const P = await abre({ onLine: true, loja: guardada([ANTIGA].concat(TRES)) });
    ok(/<button class="grande lu-gap" id="btn-abrir-geral">Continuar<\/button>/.test(P.html()) && /id="p-app-geral" hidden>/.test(P.html()), '9 · na lista, um botão só: «Continuar» (as duas portas ficam na escolha; o link «Abrir o app completo ›» não se repete aqui)');
    P.run('ligarGeral()'); P.el('sel-geral').value = 'base-antiga-exemplo'; P.el('sel-geral').onchange();
    eq('9 · escolhida a base antiga (que só tem o app): o botão passa a dizer «Abrir o app completo» e o link repetido some', [P.el('btn-abrir-geral').textContent, P.el('p-app-geral').hidden], ['Abrir o app completo', true]);
    P.el('sel-geral').value = 'org-teste-b'; P.el('sel-geral').onchange();
    eq('9 · de volta a uma organização com as duas portas: o rótulo volta a «Continuar»', [P.el('btn-abrir-geral').textContent, P.el('p-app-geral').hidden], ['Continuar', true]); }
  { const P = await abre({ onLine: true, loja: {} });
    ok(/<div class="lu-caixa neutra" id="sem-lista">/.test(P.html()) && !/id="nota-conta"/.test(P.html()) && (vis(P.html()).match(/cooperativa cadastrou/g) || []).length === 1, '9 · aparelho novo: a caixa «Entre com a sua conta Google» é neutra (não é alerta) e a instrução aparece UMA vez'); }
  });
  return { falhas, log };
}
function abreRapido(js) { return pagina(js, { semLista: true }); }

(async () => {
  const arg = process.argv[2];
  const indexTxt = fs.readFileSync(arg ? path.resolve(arg) : path.join(REPO, 'unica/index.html'), 'utf8');
  let base; try { base = await roda(indexTxt); } catch (e) { base = { falhas: 1, log: ['  ❌ o teste estourou: ' + e.message] }; }
  console.log(base.log.join('\n'));
  const M = [
    ['a barra volta a inventar percentual', "'<p class=\"prep-pct\"><b id=\"prep-passo\">' + txt + '</b>", "'<p class=\"prep-pct\"><b id=\"prep-passo\">' + (25 * (n + 1)) + ' %</b>"],
    ['a conferência conta tudo sem olhar o item', "    arr.forEach(function(x){ if (Array.isArray(x) && String(x[0] == null ? '' : x[0]).trim()) ok++; });", "    ok = arr.length;"],
    ['a volta diz «pronto» sem ler o aparelho', "  PREP = prepConfere_(orgId);", "  PREP = { org:orgId, visto:false, vazio:false, grupos:[] };"],
    ['a ida não marca a tentativa (laço de preparação)', "  prepMarca_({ org:org.id, fase:'pediu', em:new Date().toISOString() });\n", ""],
    ['sem sinal a preparação tenta sair', "!navigator.onLine ? 'sem-sinal' : (meu && m.fase === 'pediu')", "false ? 'sem-sinal' : (meu && m.fase === 'pediu')"],
    ['o Início volta a depender da caixa marcada', "var org0 = paramDaUrl(location.search, 'lista') ? null : orgAtual(), cad0", "var org0 = paramDaUrl(location.search, 'lista') ? null : (db.modoOffline ? orgAtual() : null), cad0"],
    ['o botão «Preparar o Galpão/Campo» volta', "<button class=\"grande sec\" id=\"prep-parar\">Agora não</button>", "<button class=\"grande\" id=\"btn-preparar\">Preparar o Galpão/Campo</button>"],
    ['escolher o Galpão/Campo apaga a fila', "function entrarNoGalpao_(o){ marcarRecebida(o, true); mudar(function(d){ d.orgOffline = o.id; });", "function entrarNoGalpao_(o){ marcarRecebida(o, true); mudar(function(d){ d.orgOffline = o.id; d.fila = []; });"],
    ['com várias organizações o aparelho escolhe uma sozinho', "  return lista.length === 1 ? lista[0] : null;", "  return lista[0];"],
    ['o aparelho que recusou guardar diz «pronto»', "  if (cheio) { prepMarca_({ org:orgId, fase:'cheio' }); return true; }\n", ""],
    ['a ida sai em 1 s (não dá para ler nem tocar «Agora não»)', "PREP_CONT.falta = AUTO_SEG; PREP_CONT.pintura = PINTURA;", "PREP_CONT.falta = 1; PREP_CONT.pintura = PINTURA;"],
    ['a contagem recomeça a cada redesenho da tela', "  if (PREP_CONT.timer && PREP_CONT.org === org.id) return; ", "  "],
    ['a contagem segue com outra tela aberta (sai sozinha da lista)', "if (PREP_CONT.pintura !== PINTURA || !navigator.onLine ||", "if (!navigator.onLine ||"],
    ['a ida não diz que está abrindo a página da planilha', "  PREP_SAINDO = org.id; PREP_LENTO = false; render();\n", ""],
    ['quem espera 10 s na ida não recebe aviso nem saída', "if (PREP_SAINDO === org.id && !PREP_LENTO) { PREP_LENTO = true; render(); }", ""],
    ['voltou do Google pelo cache e a tela fica presa em «abrindo…»', "  PREP_SAINDO = ''; PREP_LENTO = false;\n  if ((TELA.nome === 'inicio' || TELA.nome === 'ficha') && luEl('prep')) render();", "  "],
    ['«Tentar de novo» faz esperar a contagem de novo', "    prepararAgora_(org); };", "    render(); };"],
    ['«Agora não» fica depois da lista dos passos (fora da 1ª dobra)', "         prepPassosHtml_(e) +\n         (e.fase === 'pronto' ?", "         (e.fase === 'pronto' ?"],
    ['cadastros sem família dizem «Aparelho pronto»', "vazio: grupos.some(function(g){ return g.ok === 0; }) };", "vazio: false };"],
    ['o aviso flutuante volta por cima da preparação', "  if (daPrep && !(r.resultados || []).length) return; ", "  "],
    ['G1 · a organização do aparelho volta a aceitar a base antiga', "function orgsDoAparelho_(){ return orgsOffline().filter(function(o){ return !o.historico; }); }", "function orgsDoAparelho_(){ return orgsOffline(); }"],
    ['G1 · o cabeçalho volta a ter regra própria (a 1ª da lista)', "var org0 = paramDaUrl(location.search, 'lista') ? null : orgAtual(), cad0", "var org0 = paramDaUrl(location.search, 'lista') ? null : (orgsOffline()[0] || null), cad0"],
    ['G1 · o Receber grava na organização gravada, não na do cabeçalho', "  var f = TELA.form, org = orgAtual(), db = ler(), cad = db.cadastros[org.id];\n  var op = document.getElementById('sel-op').value;", "  var f = TELA.form, org = achaOrg(ler().orgOffline) || orgAtual(), db = ler(), cad = db.cadastros[org.id];\n  var op = document.getElementById('sel-op').value;"],
    ['G1 · o envio vai para a organização gravada, não para a do cabeçalho', "  var org = orgEnvio || orgAtual(), db = ler();", "  var org = orgEnvio || achaOrg(ler().orgOffline) || orgAtual(), db = ler();"],
    ['G1 · a volta do envio da base antiga troca a organização do aparelho', "    if (!porTras && !ehHistorica_(r.org)) db.orgOffline = r.org;", "    db.orgOffline = r.org;"],
    ['G1 · enviar a fila da base antiga troca a organização do aparelho', "  if (!o.historico && o.offline) mudar(function(d){ d.orgOffline = o.id; });\n  enviar(false, o, depois);", "  mudar(function(d){ d.orgOffline = o.id; });\n  enviar(false, o, depois);"],
    ['G1 · «Enviar N de <outra>» manda a fila da organização do aparelho', "  enviar(false, o, depois);\n}", "  enviar(false, undefined, depois);\n}"],
    ['o botão da lista volta a dizer só «Abrir»', "h += '<button class=\"grande lu-gap\" id=\"btn-abrir-geral\">' + rotuloAbrirGeral_(sel) + '</button>';", "h += '<button class=\"grande lu-gap\" id=\"btn-abrir-geral\">Abrir</button>';"],
    ['a tela «Entrar» volta a repetir a instrução no rodapé', "h += telaGeral(db) + (semLista_() ? '' : '<p class=\"aviso\" id=\"nota-conta\">", "h += telaGeral(db) + (false ? '' : '<p class=\"aviso\" id=\"nota-conta\">"]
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
