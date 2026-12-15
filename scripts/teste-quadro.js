/* PORTÃO DA LANÇADORA · O ENVIO POR TRÁS (H10-1174, 15/12/2026; o lado do servidor é o `portao-quadro.js` do app).
 *   node scripts/teste-quadro.js [outro-index.html]      (sai 0 se verde)
 * «Penso que o botão "Sincronizar" deveria rodar no backstage, sem levar pra uma tela diferente onde preciso ficar esperando» (Tobia, 15/12).
 *   1 · guardar, abrir, a rede voltar, 10 min e o toque enviam por um quadro invisível, sem navegar; a fila só vai a quem provou ser o quadro, endereçada à origem dele;
 *   2 · «na planilha» e «em dia» só com a resposta do servidor; queda no meio aplica o que veio e guarda o resto, com o mesmo token;
 *   3 · um envio por vez (na aba e entre abas); escondida não envia; falha espera 1, 3, 10, 30 min;
 *   4 · sem resposta do quadro em 25 s: nada muda, o automático se cala, o toque usa a página de sempre;
 *   5 · resposta com a pessoa num formulário espera ela sair dele.
 * JavaScript REAL da página (vm, DOM de mentira, relógio andado à mão), dados SINTÉTICOS. */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const ORG = 'org-teste-a', MIN = 60000;
const CAD = q => ({ etapas: [{ id: 'QUE', nome: 'Quebra', tipo: 'Beneficiamento', cad: [] }], ord: { REC: 1, QUE: 3 }, operadores: [['OP-1', 'Pessoa Teste']], lotes: [], comunidades: [['C1', 'Comunidade Teste']],
  familias: [['F1', 'Família Teste', 'C1']], materias: [['Produto Teste', 'Cadeia Teste']], geradoEm: q || new Date().toISOString(), fichas: {} });
const item = (tok, x) => Object.assign({ token: tok, tipo: 'receber', org: ORG, estado: 'guardado', quando: new Date().toISOString(), payload: { operador: 'Pessoa Teste', comunidade: 'C1', produto: 'Produto Teste', itens: [{ familia: 'F1', nome: 'Família Teste', kg: 10 }] } }, x || {});
const loja = (fila, x) => Object.assign({ lu_lista_porteiro_v1: JSON.stringify({ orgs: [{ id: ORG, nome: 'Organização Teste A', grupo: 'producao' }], em: new Date().toISOString(), quem: 'org' }), lu_lista_min_v1: JSON.stringify('2026-11-27T18:41:00Z'),
  estoque_offline_v1: JSON.stringify({ fila, cadastros: { [ORG]: CAD() }, operador: { [ORG]: 'Pessoa Teste' }, orgOffline: ORG, recebidas: [ORG] }), lu_sync_ok: JSON.stringify({ [ORG]: Date.now() }) }, x || {});
const abreCom = js => async o => { const P = pagina(js, Object.assign({ semLista: true, onLine: true, search: '?org=' + ORG + '&modo=galpao' }, o)); await P.pronto();
  P.db = () => JSON.parse(P.loja.estoque_offline_v1); P.est = t => (P.db().fila.find(i => i.token === t) || {}).estado; P.frase = () => P.run("(function(){ var e = estadoSync_(); return e.html.replace(/<[^>]+>/g, ''); })()"); return P; };
const certo = (t, c) => ({ token: t, tipo: 'receber', ok: true, codigos: ['REC-20261215-00' + (c || 1)] });
const ENC = P => { const q = P.quadro(); q.diz({ tipo: 'pronto' }); return q; };
const fimBom = (q, toks) => { toks.forEach((t, i) => q.diz({ tipo: 'item', feitos: i + 1, de: toks.length, resultado: certo(t, i + 1) })); q.diz({ tipo: 'itens', resultados: toks.map((t, i) => certo(t, i + 1)) }); q.diz({ tipo: 'fim', cadastros: CAD(), erro: '' }); };

async function roda(txt) {
  let falhas = 0; const log = [], abre = abreCom(jsDe(txt));
  const ok = (c, m) => { if (!c) falhas++; log.push((c ? '  ✅ ' : '  ❌ ') + m); };
  const eq = (m, a, b) => { const v = JSON.stringify(a) === JSON.stringify(b); ok(v, m + (v ? '' : ' → ' + JSON.stringify(a))); };
  const sec = async (n, f) => { try { await f(); } catch (e) { ok(false, n + ' → estourou: ' + e.message); } };
  await sec('1', async () => {
    const P = await abre({ loja: loja([item('tk-1'), item('tk-2')]) });
    const q = P.quadro();
    ok(!!q && /\/exec\/org-teste-a\?modo=sincronizar&quadro=1&n=[A-Za-z0-9-.]{16,64}$/.test(q.src) && !/#|fila|tk-1/.test(q.src) && P.nav.length === 0, '1 · abrir com lançamento guardado: o quadro abre no /exec da organização, sem a fila no endereço, e a página não navega');
    for (const [rot, ev, m] of [['outro site', { origin: 'https://mal.com' }], ['origem parecida', { origin: 'https://n-x-script.googleusercontent.com.mal.com' }], ['outro conteúdo do Google', { origin: 'https://lh3.googleusercontent.com' }], ['número errado', {}, { n: 'outro' }]]) {
      q.diz(Object.assign({ tipo: 'pronto' }, m || {}), ev); eq('1 · «pronto» de ' + rot + ' não recebe a fila', q.ouviu.length, 0); }
    q.diz({ tipo: 'fim', cadastros: CAD() }); eq('1 · antes do «pronto» nada mais é ouvido', [P.quadros().length, P.est('tk-1')], [1, 'guardado']);
    q.diz({ tipo: 'pronto' });
    const r = q.ouviu[0];
    eq('1 · ao «pronto» a fila vai endereçada à origem do quadro, com os tokens, a volta e a organização', [q.ouviu.length, r.alvo, r.m.tipo, r.m.n === q.n, r.m.fila.map(i => i.token), r.m.orgApp !== undefined, /org=org-teste-a/.test(r.m.volta)], [1, 'https://n-abc123-0lu-script.googleusercontent.com', 'enviar', true, ['tk-1', 'tk-2'], true, true]);
    q.diz({ tipo: 'pronto' }); eq('1 · um segundo «pronto» não manda a fila de novo', q.ouviu.length, 1);
    q.diz({ tipo: 'item', feitos: 2, de: 2, resultado: certo('tk-1') }, { source: {} }); eq('1 · depois do «pronto», outra janela com o número certo não é ouvida', P.run('SYNC.feitos'), 0);
    q.diz({ tipo: 'item', feitos: 1, de: 2, resultado: certo('tk-1') }); eq('1 · o andamento aparece, e nada vira «na planilha» antes do fim', [P.frase(), P.est('tk-1')], ['2 guardados · sincronizando · 1 de 2…', 'guardado']);
    fimBom(q, ['tk-1', 'tk-2']);
    eq('2 · no fim: os dois «na planilha», o quadro sai, a página não navegou, «em dia» com a hora', [P.est('tk-1'), P.est('tk-2'), P.quadros().length, P.nav.length, /^em dia · \d\dh\d\d$/.test(P.frase())], ['enviado', 'enviado', 0, 0, true]);
    P.avanca(10 * MIN + 5000); ok(P.quadros().length === 1, '1 · 10 min depois, com a tela à vista, atualiza sozinho');
    const V = await abre({ loja: loja([], { estoque_auto_off: '1', lu_sync_ok: JSON.stringify({ [ORG]: Date.now() - 16 * MIN }) }) }); ok(/^dados de /.test(V.frase()), '2 · sem resposta do servidor há mais de 15 min a linha não diz «em dia»; diz de quando são os dados (' + V.frase() + ')');
  });
  await sec('1b', async () => {
    const P = await abre({ loja: loja([]) }); eq('1 · abrir em dia, sem nada guardado: nenhuma chamada', P.quadros().length, 0);
    P.el('sel-op').value = 'Pessoa Teste';
    P.run("TELA = { nome:'receber', form:{ comunidade:'C1', produto:'Produto Teste', itens:[{ familia:'F1', nome:'Família Teste', kg:'10' }], obs:'', busca:'' } }; guardar();");
    const f = P.db().fila; eq('1 · guardar: o lançamento está no aparelho, a tela volta ao Início e o envio começa por trás', [f.length, P.run('TELA.nome'), P.quadros().length, P.nav.length], [1, 'inicio', 1, 0]);
    ok(/Guardado ✓<\/b> Receber · 10 kg/.test(P.el('app').innerHTML) && /data-outro/.test(P.el('app').innerHTML), '1 · a linha «Guardado ✓ · Lançar outro» no Início');
    const q = ENC(P); P.run("TELA = { nome:'receber', form:{ comunidade:'C1', produto:'Produto Teste', itens:[{ familia:'F1', nome:'Família Teste', kg:'11' }], obs:'', busca:'' } }; guardar(); TELA = { nome:'estoque' }; render();"); const novo = P.db().fila[1].token; fimBom(q, [f[0].token]);
    eq('3 · o que foi guardado durante o envio não entra na resposta dele e sai em seguida', [P.est(f[0].token), P.est(novo), P.quadros().length, P.quadro().n !== q.n], ['enviado', 'guardado', 1, true]);
  });
  await sec('2', async () => {
    const P = await abre({ loja: loja([item('tk-1'), item('tk-2')]) }); const q = ENC(P);
    q.diz({ tipo: 'item', feitos: 1, de: 2, resultado: certo('tk-1') }); P.avanca(121000);
    eq('2 · o quadro morre no meio: o respondido vale, o outro segue guardado, «não deu · tentar»', [P.est('tk-1'), P.est('tk-2'), P.quadros().length, P.frase()], ['enviado', 'guardado', 0, '1 guardado · não deu · tentar']);
    P.avanca(50000); const antes = P.quadros().length; P.avanca(15000); eq('3 · espera 1 min e tenta de novo, sozinho, com o MESMO token', [antes, P.quadros().length, ENC(P).ouviu[0].m.fila.map(i => i.token)], [0, 1, ['tk-2']]);
    P.quadro().diz({ tipo: 'erro', erro: 'x' });
    const Z = await abre({ loja: loja([item('tk-1')]) }); let z = ENC(Z); z.diz({ tipo: 'erro', erro: 'x' }); Z.avanca(MIN + 5000); z = ENC(Z); z.diz({ tipo: 'erro', erro: 'x' });
    Z.avanca(2 * MIN); const dois = Z.quadros().length; Z.avanca(2 * MIN); eq('3 · a 2ª falha espera mais (3 min)', [dois, Z.quadros().length], [0, 1]);
    z = ENC(Z); z.diz({ tipo: 'erro', erro: 'x' }); Z.run("sincronizar_('toque')"); eq('3 · o toque não espera', Z.quadros().length, 1);
    const R = await abre({ loja: loja([item('tk-1')]) }); const r = ENC(R); r.diz({ tipo: 'itens', resultados: [{ token: 'tk-1', tipo: 'receber', ok: false, erro: 'Família não existe' }] }); r.diz({ tipo: 'fim', cadastros: CAD() });
    eq('2 · recusado pelo servidor: fica recusado, à vista, e nunca «em dia»', [R.est('tk-1'), R.frase()], ['recusado', '1 recusado · veja na lista']);
  });
  await sec('3', async () => {
    const P = await abre({ loja: loja([item('tk-1')]) }); P.run("sincronizar_('toque'); sincronizar_('rede'); sincronizar_('tempo')"); eq('3 · um envio por vez na aba', P.quadros().length, 1);
    const B = await abre({ loja: loja([item('tk-1')], { lu_sync_vez: JSON.stringify({ aba: 'outra', ate: Date.now() + 30000 }) }) });
    const nB = B.quadros().length, fB = B.frase(); B.avanca(61000); eq('3 · outra aba enviando: esta espera; vencida a vez, vai', [nB, fB, B.quadros().length], [0, '1 guardado · sincronizando…', 1]);
    const E = await abre({ onLine: false, loja: loja([item('tk-1')]) }); eq('3 · sem rede: nenhuma tentativa e a linha diz', [E.quadros().length, E.frase()], [0, '1 guardado · sem rede']);
    E.ctx.document.visibilityState = 'hidden'; E.ctx.navigator.onLine = true; E.evento('online'); const esc = E.quadros().length; E.avanca(30 * MIN);
    const esc2 = E.quadros().length; E.ctx.document.visibilityState = 'visible'; E.avanca(MIN); eq('3 · escondida não envia, nem quando a rede volta; à vista, envia', [esc, esc2, E.quadros().length], [0, 0, 1]);
    const F = await abre({ onLine: false, loja: loja([item('tk-1')]) }); F.ctx.navigator.onLine = true; F.evento('online'); eq('1 · a rede voltou: envia', F.quadros().length, 1);
    const G = await abre({ loja: loja([item('tk-1', { aviso: 'x' })]) }); const n0 = G.db().fila.length; G.run('SYNC.n'); ok(/Espere o envio terminar/.test(jsDe(txt)) && n0 === 1, '3 · descartar espera o envio em curso');
  });
  await sec('4', async () => {
    const P = await abre({ loja: loja([item('tk-1')]) }); P.avanca(25001);
    eq('4 · 25 s sem «pronto»: o quadro sai, o lançamento segue guardado, a linha diz o que fazer, ninguém navega', [P.quadros().length, P.est('tk-1'), P.frase(), P.nav.length], [0, 'guardado', '1 guardado · toque em «Sincronizar» para enviar', 0]);
    P.avanca(60 * MIN); eq('4 · e o automático se cala', P.quadros().length, 0);
    P.el('btn-enviar').onclick(); ok(P.nav.length === 1 && /modo=sincronizar#f=/.test(P.nav[0]) && P.quadros().length === 0, '4 · o toque abre a página de sempre, com a fila');
    P.evento('online'); eq('4 · a rede voltar liga de novo', P.quadros().length, 1);
  });
  await sec('5', async () => {
    const P = await abre({ loja: loja([item('tk-1')]) }); const q = ENC(P);
    P.run("TELA = { nome:'receber', form:{ comunidade:'C1', produto:'Produto Teste', itens:[{ familia:'F1', nome:'Família Teste', kg:'7' }], obs:'', busca:'' } }; render();"); const h = P.el('app').innerHTML;
    P.el('app').innerHTML = 'DIGITANDO'; fimBom(q, ['tk-1']);
    eq('5 · a resposta chega com o Receber aberto: a tela não é redesenhada e a resposta fica guardada', [P.el('app').innerHTML, P.est('tk-1'), !!P.loja.lu_retorno_guardado, P.frase(), P.run('TELA.form.itens[0].kg')], ['DIGITANDO', 'guardado', true, 'a planilha já respondeu · atualiza ao voltar', '7']);
    P.avanca(30 * MIN); eq('5 · e nenhum outro envio sai por cima dela', P.quadros().length, 0);
    P.run("TELA = { nome:'inicio' }; render();"); eq('5 · ao sair do formulário, entra', [P.est('tk-1'), !!P.loja.lu_retorno_guardado, h.length > 100], ['enviado', false, true]);
    const L = loja([item('tk-1')], { lu_retorno_guardado: JSON.stringify({ aba: 'a1', em: Date.now(), r: { org: ORG, resultados: [certo('tk-1')], cadastros: CAD(), quando: new Date().toISOString() } }) });
    const R = await abre({ loja: L, sessao: { lu_aba: 'a1' } }); eq('5 · página recarregada no meio do formulário: a resposta guardada não se perde', R.est('tk-1'), 'enviado');
    const O = await abre({ loja: L, sessao: { lu_aba: 'a2' } }); const o1 = O.est('tk-1'); O.run("sincronizar_('toque')"); eq('5 · a resposta de outra aba espera o toque (ou 15 min)', [o1, O.est('tk-1')], ['guardado', 'enviado']);
  });
  return { falhas, log };
}
(async () => {
  const txt = fs.readFileSync(process.argv[2] || path.join(REPO, 'unica/index.html'), 'utf8'), base = await roda(txt);
  console.log(base.log.join('\n')); if (process.argv[2]) process.exit(base.falhas ? 1 : 0);
  const M = [
    ['a origem do quadro não é conferida', '!ORIGEM_QUADRO.test(String(ev.origin)) || ', ''],
    ['a origem passa a valer por começo', 'script\\.googleusercontent\\.com$/;', 'script\\.googleusercontent\\.com/;'],
    ['o número não é conferido', ' || m.n !== SYNC.n) return;', ') return;'],
    ['depois do «pronto» qualquer janela é ouvida', "if (SYNC.fonte ? ev.source !== SYNC.fonte : m.tipo !== 'pronto') return;", "if (!SYNC.fonte && m.tipo !== 'pronto') return;"],
    ['a fila vai a qualquer endereço', 'ev.source.postMessage(p, ev.origin);', "ev.source.postMessage(p, '*');"],
    ['dois envios ao mesmo tempo', '  if (SYNC.n) return true;\n', ''],
    ['a vez entre abas não vale', 'if (vezDeOutra_()) return false; lsSet_(CH_VEZ', 'lsSet_(CH_VEZ'],
    ['o automático envia escondido', "document.visibilityState === 'hidden' || !noGalpao_()", '!noGalpao_()'],
    ['a espera da falha some', 'Date.now() < SYNC.espera || ', ''],
    ['sem o quadro, o automático insiste', '!toque && (SYNC.mudo || ', '!toque && ('],
    ['sem o quadro, o toque também insiste nele', 'if (toque && SYNC.mudo) { enviar(false, org); return true; }', ''],
    ['«em dia» sem resposta recente', 'if (em && !velho && Date.now() - em < 15 * 60000)', 'if (true)'],
    ['a queda no meio joga fora o que veio', '!(rs.length || cadastros) || receber', '!cadastros || receber'],
    ['a resposta entra por cima do formulário', 'if (emFormulario_()) { if (!lsSet_(CH_RETORNO, g)) RETORNO_MEM = g; return true; }', ''],
    ['o que foi guardado durante o envio fica parado', "  if (!SYNC.n && !SYNC.falhou) sincronizar_('tempo');", '']
  ];
  let vivos = 0; console.log('\n── mutantes ──');
  for (const [nome, de, para] of M) { const n = txt.split(de).length - 1; if (n !== 1) { vivos++; console.log('  🔴 não aplicou (' + n + ') · ' + nome); continue; }
    const r = await roda(txt.replace(de, () => para)); if (!r.falhas) vivos++; console.log('  ' + (r.falhas ? '✅ vermelho ' : '❌ SOBREVIVEU') + ' · ' + nome + ' (' + r.falhas + ' ❌)'); }
  console.log('\n' + (base.falhas || vivos ? '🔴 ' + base.falhas + ' falha(s), ' + vivos + ' mutante(s) vivo(s)' : '🟢 lançadora: envio por trás verde')); process.exit(base.falhas || vivos ? 1 : 0);
})();
