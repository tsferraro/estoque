/* PORTÃO DA LANÇADORA · B1 · LEMBRAR A ORGANIZAÇÃO ATÉ «SAIR» (c53 · 18/11/2026 · H10-980 · Mesa r4 `r4-qr` = S).
 *
 *   node scripts/teste-lembrar-org.js                       (de dentro do repositório da lançadora; sai 0 se verde)
 *   node scripts/teste-lembrar-org.js <outro-index.html>    roda sobre outro arquivo (o «antes», para ver vermelho)
 *
 * Até 18/11 a lista recebida do Porteiro valia 24 h; vencida, a tela dizia «Organização não encontrada · Entrar com o Google» e o Início nunca abria
 * (foi o que travou a reunião de 13/11). Regra nova, só de LEITURA:
 *   1 · organização recebida continua conhecida depois de 24 h (40 dias) e SEM sinal: lista, sub-lançadora, ficha do lote;
 *   2 · some SÓ com «Sair»; e o «Sair» mantém a regra de não perder a fila (o detalhe é do `teste-sair.js`);
 *   3 · GRAVAR continua passando pela conta Google no servidor: lembrar a organização não muda quem pode gravar. O envio automático que já existia segue
 *       igual e À VISTA — com sinal e lançamento guardado, a contagem «Enviando em 5 s · Cancelar»; só depois dela a fila vai ao /exec (r1 · P2-1: a frase
 *       antiga, «não envia nada sozinho», era falsa: o dublê desligava o relógio; agora o relógio anda e o teste vê os 5 s). Nada vira «na planilha» sem o
 *       retorno do servidor, e o que o servidor recusa (conta sem acesso) ou segura (conta de outra pessoa) fica recusado ou esperando;
 *   4 · nenhuma lista de organizações volta ao repositório, e a página não pede lista a arquivo nenhum.
 * Executa o JavaScript REAL de `unica/index.html` (vm + DOM de mentira, `lib-pagina.js`), com fixture SINTÉTICA. Os mutantes no fim provam o vermelho. */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const UNICO = 'AKfycbyw9syhEIyuaMaYT-ej95koauzv4hXlLJEyAXY6OMwL4Ba6socaChpIapRx9ekWcVve';
const exec = dep => 'https://script.google.com/a/macros/mandusocial.org/s/' + dep + '/exec';
const DIA = 24 * 3600e3;
const agora = () => new Date().toISOString();
const faz = ms => new Date(Date.now() - ms).toISOString();
const ORGS_PORTEIRO = [{ id: 'org-teste-a', nome: 'Organização Teste A', grupo: 'producao' }];
const ORG = 'org-teste-a';
const CAD = { etapas: [{ id: 'QUE', nome: 'Quebra', tipo: 'Beneficiamento', cad: [] }], ord: { REC: 1, QUE: 3 }, operadores: [['OP-1', 'Pessoa Teste']], lotes: [], comunidades: [['C1', 'Comunidade Teste 1']],
  familias: [['F1', 'Família Teste 1', 'C1']], materias: [['Produto Teste', 'Cadeia Teste']], geradoEm: agora(),
  fichas: { 'REC-20261001-002': ['Produto Teste', 'REC', 'Recebido', '2026-10-01', 150, 128, [['Comunidade Teste 1', 150]], [['Família Teste 1', 150]], 1, 22, 0, null, null, 0] } };
const item = (estado, tok) => ({ token: tok, tipo: 'receber', org: ORG, estado, quando: agora(), payload: { operador: 'x', kg: 1 } });
const dbCom = (fila, extra) => JSON.stringify(Object.assign({ fila, cadastros: { [ORG]: CAD }, operador: {}, orgOffline: ORG, recebidas: [ORG] }, extra || {}));
const guardada = (ms, extra) => Object.assign({ lu_lista_porteiro_v1: JSON.stringify({ orgs: ORGS_PORTEIRO, em: faz(ms), quem: 'org' }), lu_lista_min_v1: JSON.stringify('2026-11-27T18:41:00Z') }, extra || {});   /* r1 (G2 · c56): a marca diz que este aparelho já fez a renovação única da lista anterior a 27/11 19h41; aqui o assunto é a lista não vencer pelo relógio (B1) */
const b64url = t => Buffer.from(t, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const retorno = resultados => '#r=' + b64url(JSON.stringify({ org: ORG, quando: agora(), resultados }));

async function roda(indexTxt) {
  let falhas = 0; const log = [];
  const ok = (c, m) => { if (!c) falhas++; log.push((c ? '  ✅ ' : '  ❌ ') + m); };
  const eq = (m, g, e) => ok(JSON.stringify(g) === JSON.stringify(e), m + ' → ' + JSON.stringify(g) + (JSON.stringify(g) === JSON.stringify(e) ? '' : '  (esperado ' + JSON.stringify(e) + ')'));
  const js = jsDe(indexTxt);
  const abre = async opc => { const pedidos = []; const spy = u => { pedidos.push(String(u)); const p = Promise.reject(new Error('sem rede')); p.catch(() => {}); return p; };
    const P = pagina(js, Object.assign({ semLista: true, fetch: spy, sessao: { modo: 'galpao' } }, opc));   /* H10-1031 (c56) · a aba já escolheu o Galpão/Campo (`sessionStorage.modo`): sem isso a carga da página para na escolha «Galpão/Campo × App completo» (teste-entrada-escolha.js) */ await P.pronto(); P.pedidos = pedidos; return P; };
  const naoBeta = P => P.run("ORGS.filter(function(o){ return o.grupo !== 'beta'; }).map(function(o){ return o.id; })");
  const dbDe = P => { try { return JSON.parse(P.loja['estoque_offline_v1']); } catch (e) { return null; } };
  const estadoDe = (P, tok) => { const d = dbDe(P), i = d && (d.fila || []).filter(x => x.token === tok)[0]; return i ? i.estado : null; };

  /* 1 · lembrada depois de 24 h e sem sinal */
  for (const [rot, ms] of [['25 h', 25 * 3600e3], ['40 dias', 40 * DIA]]) {
    const P = await abre({ onLine: false, loja: guardada(ms, { estoque_offline_v1: dbCom([]) }) });
    eq('1 · lista de ' + rot + ', SEM sinal: a organização continua conhecida', [P.run('LISTA_ORIGEM'), naoBeta(P)], ['aparelho', [ORG]]);
    P.run("TELA = { nome:'sub', org:'" + ORG + "' }; render();");
    ok(!/sub-desconhecida/.test(P.el('app').innerHTML), '1 · ' + rot + ': o link `?org=` da organização NÃO cai em «não encontrada»');
    P.run("TELA = { nome:'ficha', org:'" + ORG + "', lote:'REC-20261001-002', via:'link' }; render();");
    const f = P.el('app').innerHTML;
    ok(/id="ficha-produto"/.test(f) && /Produto Teste/.test(f) && !/btn-entrar-porteiro|entrar-sem-sinal/.test(f), '1 · ' + rot + ': a ficha do lote abre com o que o aparelho guardou, sem pedir «Entrar com o Google»');
    const g = String(P.run('telaGeral(ler(), "")'));
    ok(!/venc/i.test(g) && !/Entre com a sua conta Google/.test(g), '1 · ' + rot + ': a lista não fala em «venceu» nem pede a conta de novo');
  }
  { const P = await abre({ onLine: false, loja: guardada(40 * DIA) });
    ok(P.pedidos.length === 0, '1 · e a página não pede lista (nem nada) à rede para lembrar (' + P.pedidos.length + ' pedido(s))'); }

  /* 2 · some só com «Sair» */
  { const P = await abre({ onLine: false, loja: guardada(40 * DIA, { estoque_offline_v1: dbCom([]) }) });
    const r = await P.run('sairDoAparelho()'); await P.pronto();
    ok(r === true && !P.loja['lu_lista_porteiro_v1'], '2 · «Sair» (confirmado) apaga a lista do aparelho');
    eq('2 · depois do «Sair» a organização deixa de ser conhecida', [P.run('LISTA_ORIGEM'), naoBeta(P)], ['nenhuma', []]);
    ok(/Entre com a sua conta Google/.test(String(P.run('telaGeral(ler(), "")'))), '2 · e a tela volta a pedir a conta Google');
    P.run("TELA = { nome:'sub', org:'" + ORG + "' }; render();");
    ok(/sub-desconhecida/.test(P.el('app').innerHTML), '2 · o link `?org=` volta a não conhecer a organização (até entrar de novo)'); }
  { const P = await abre({ onLine: false, confirm: () => false, loja: guardada(40 * DIA, { estoque_offline_v1: dbCom([]) }) });
    const r = P.run('sairDoAparelho()'); await P.pronto();
    ok(r === false && !!P.loja['lu_lista_porteiro_v1'] && naoBeta(P).length === 1, '2 · «Sair» cancelado: a lista fica (só o toque confirmado apaga)'); }
  { const P = await abre({ onLine: false, loja: guardada(40 * DIA, { estoque_offline_v1: dbCom([item('guardado', 'tk-1'), item('guardado', 'tk-2')]) }) });
    await P.run('sairDoAparelho()'); await P.pronto();
    const d = dbDe(P);
    eq('2 · «Sair» com 2 lançamentos esperando: a fila fica inteira e a organização dela continua à vista para enviar', [d && d.fila.map(i => i.token + ':' + i.estado), P.run('LISTA_ORIGEM'), naoBeta(P)], [['tk-1:guardado', 'tk-2:guardado'], 'fila', [ORG]]); }

  /* 3 · gravar continua passando pela conta Google no servidor */
  { const P = await abre({ onLine: true, loja: guardada(40 * DIA, { estoque_offline_v1: dbCom([item('guardado', 'tk-1')]) }) });
    const faixa = () => String(P.el('slot-auto').innerHTML);
    eq('3 · abrir a página COM sinal e com lançamento guardado: nada sai na hora; a contagem «Enviando em 5 s · Cancelar» fica à vista',
      [P.nav.length, estadoDe(P, 'tk-1'), /Enviando em <b id="auto-seg">5<\/b> s/.test(faixa()), /<button id="btn-auto-cancelar">Cancelar<\/button>/.test(faixa())], [0, 'guardado', true, true]);
    P.avanca(4999);
    eq('3 · aos 4,999 s ainda nada saiu (a contagem mostra 1)', [P.nav.length, P.el('auto-seg').textContent], [0, 1]);
    P.avanca(1);
    const m = /^(.*)#f=(.*)$/.exec(P.nav[0] || ''); let pac = null; try { pac = JSON.parse(Buffer.from(m[2], 'base64url').toString('utf8')); } catch (e) {}
    eq('3 · aos 5 s a fila vai ao /exec da organização (quem assina é a conta Google aberta lá): o envio automático existe, e é à vista', m && [P.nav.length, m[1], pac && pac.fila.map(f => f.token)], [1, exec(UNICO) + '/' + ORG + '?modo=sincronizar', ['tk-1']]);
    eq('3 · e, sem o retorno do servidor, o lançamento continua «guardado» (nada vira «na planilha» no aparelho)', estadoDe(P, 'tk-1'), 'guardado');
    P.run("TELA = { nome:'inicio', form:null }; render();"); P.avanca(120000);
    eq('3 · uma tentativa por volta da rede: a marca fica na SESSÃO da aba e nada sai de novo sozinho', [P.sessao['estoque_auto'], 'estoque_auto' in P.loja, P.nav.length], ['tentou', false, 1]); }
  { const P = await abre({ onLine: true, loja: guardada(40 * DIA, { estoque_offline_v1: dbCom([item('guardado', 'tk-1')]) }) });
    P.avanca(3000); P.el('btn-auto-cancelar').onclick(); P.avanca(120000);
    eq('3 · «Cancelar» no 3º segundo: nada sai, o lançamento segue guardado e a faixa some', [P.nav.length, estadoDe(P, 'tk-1'), P.sessao['estoque_auto'], String(P.el('slot-auto').innerHTML)], [0, 'guardado', 'cancelou', '']); }
  { const P = await abre({ onLine: true, loja: guardada(40 * DIA, { estoque_offline_v1: dbCom([]) }) });
    P.avanca(120000);
    eq('3 · sem lançamento guardado e com os cadastros do dia: lembrar a organização, só por lembrar, não manda nada (2 min com sinal)', [P.nav.length, String(P.el('slot-auto').innerHTML)], [0, '']); }
  { const P = await abre({ onLine: true, loja: guardada(40 * DIA, { estoque_offline_v1: dbCom([item('guardado', 'tk-1')]) }) });
    P.run('enviar(false)');
    eq('3 · o «Sincronizar» (toque) é a mesma ida ao /exec, na hora', [P.nav.length, (P.nav[0] || '').split('#')[0]], [1, exec(UNICO) + '/' + ORG + '?modo=sincronizar']); }
  { const P = await abre({ onLine: true, hash: retorno([{ token: 'tk-1', ok: false, erro: 'esta conta não tem acesso a esta organização' }]), loja: guardada(40 * DIA, { estoque_offline_v1: dbCom([item('guardado', 'tk-1')]) }) });
    eq('3 · servidor RECUSA (conta sem acesso): o lançamento fica «recusado», nunca «enviado»', estadoDe(P, 'tk-1'), 'recusado'); }
  { const P = await abre({ onLine: true, hash: retorno([{ token: 'tk-1', pendente: true, identidade: true, mensagem: 'espera a conta de quem lançou' }]), loja: guardada(40 * DIA, { estoque_offline_v1: dbCom([item('guardado', 'tk-1')]) }) });
    eq('3 · servidor SEGURA (conta de outra pessoa): o lançamento continua «guardado», esperando a conta certa', estadoDe(P, 'tk-1'), 'guardado'); }
  { const P = await abre({ onLine: false, loja: guardada(40 * DIA, { estoque_offline_v1: dbCom([item('guardado', 'tk-1')]) }) });
    P.run('enviar(false)');
    eq('3 · sem sinal: não navega e nada sai da fila', [P.nav.length, estadoDe(P, 'tk-1')], [0, 'guardado']); }

  /* 4 · nenhuma lista no repositório */
  { const achados = [];
    const varre = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => { if (e.name === '.git' || e.name === 'node_modules') return; const p = path.join(d, e.name); if (e.isDirectory()) varre(p); else if (/organiza[cç][oõ]es.*\.json$/i.test(e.name)) achados.push(path.relative(REPO, p)); });
    varre(REPO);
    eq('4 · nenhum arquivo de lista de organizações no repositório', achados, []);
    ok(!/"organizacoes"\s*:\s*\[\s*\{/.test(indexTxt) && !/organizacoes\.json/.test(indexTxt.split('\n').filter(l => !/^\s*(\/\*|\*|\/\/)/.test(l)).join('\n')), '4 · a página não embute lista de organizações nem pede o arquivo antigo'); }
  return { falhas, log };
}

(async () => {
  const arg = process.argv[2];
  const indexTxt = fs.readFileSync(arg ? path.resolve(arg) : path.join(REPO, 'unica/index.html'), 'utf8');
  const base = await roda(indexTxt);
  console.log(base.log.join('\n'));
  const M = [
    ['a lista volta a vencer em 24 h', 'function listaGuardada_(g){ return !!(g && Array.isArray(g.orgs) && g.orgs.length); }', 'function listaGuardada_(g){ return !!(g && Array.isArray(g.orgs) && g.orgs.length) && idadeMs_(g.em) < 24 * 3600e3; }'],
    ['a lista lembrada só vale com sinal', 'if (listaGuardada_(g)) {', 'if (navigator.onLine && listaGuardada_(g)) {'],
    ['«Sair» deixa a lista no aparelho', "[CH_LISTA, CHAVE_LEGADA, CH_STATE, CH_INTENCAO, 'estoque_org'", "[CHAVE_LEGADA, CH_STATE, CH_INTENCAO, 'estoque_org'"],
    ['o retorno marca «na planilha» mesmo quando o servidor recusou', "else if (res.ok) { delete it.transitorio; it.estado = 'enviado';", "else if (true) { delete it.transitorio; it.estado = 'enviado';"],
    ['o envio automático sai sem dar tempo de ler (1 s)', "  if (!AUTO.timer) { AUTO.falta = AUTO_SEG; AUTO.motivo = motivo;", "  if (!AUTO.timer) { AUTO.falta = 1; AUTO.motivo = motivo;"],
    ['«Cancelar» da contagem não cancela', "  document.getElementById('btn-auto-cancelar').onclick = function(){ sess('estoque_auto', 'cancelou'); pararAuto(true); };", "  document.getElementById('btn-auto-cancelar').onclick = function(){};"],
    ['o envio automático não marca a tentativa (sairia de novo a cada volta à tela)', "      pararAuto(true); sess('estoque_auto', 'tentou');           /* a marca vai ANTES", "      pararAuto(true);           /* a marca vai ANTES"],
    ['lembrar a organização passa a enviar mesmo sem nada guardado', "  return (idade <= CADASTROS_VELHOS_H * 3600e3) ? '' : 'cadastros';", "  return 'cadastros';"],
    ['o lançamento que espera a conta certa vira «enviado»', "else if (res.pendente) { delete it.transitorio; it.estado = 'guardado';", "else if (res.pendente) { delete it.transitorio; it.estado = 'enviado';"]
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
  console.log('\n' + (total ? '🔴 ' + base.falhas + ' falha(s), ' + ruim + ' mutante(s) vivo(s)' : '🟢 lançadora: lembrar a organização até «Sair» verde'));
  process.exit(total ? 1 : 0);
})();
