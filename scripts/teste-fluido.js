/* PORTÃO DA LANÇADORA · REGISTRO FLUIDO (H10-1176, 15/12/2026) · «processo fluído, intuitivo, sem tantos impedimentos, telas extras» (Tobia, 15/12).
 *   node scripts/teste-fluido.js [outro-index.html]
 * Guardar (Receber, Abrir, Fechar) volta ao Início com uma linha curta e «Lançar outro», sem sair da página; pergunta de uma resposta só não se faz; e o que protege o dado continua (a pergunta da sobra grande,
 * o clique duplo, o aparelho que recusa guardar). Os toques contados no navegador de verdade estão em `prova-navegador.py`. */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const ORG = 'org-teste-a', hoje = new Date().toISOString();
const ET = id => ({ id, nome: { SEC: 'Secagem', QUE: 'Quebra' }[id], tipo: 'Beneficiamento', cad: [['Cadeia Teste', 'Produto Teste', 'Produto Teste']] });
const CAD = x => Object.assign({ etapas: [ET('SEC')], ord: { REC: 1, SEC: 2, QUE: 3 }, operadores: [['OP-1', 'Pessoa Teste']], comunidades: [['C1', 'Comunidade Teste']], familias: [['F1', 'Família Teste', 'C1']], materias: [['Produto Teste', 'Cadeia Teste']],
  lotes: [['REC-20261201-001', 'Produto Teste', 'Cadeia Teste', 100, 'REC', 0, 3, '']], abertas: [['SEC-20261209-009', 'SEC', 'Produto Teste', 'Cadeia Teste', 50]], geradoEm: hoje, fichas: {} }, x || {});
async function roda(txt) {
  let falhas = 0; const log = [], js = jsDe(txt);
  const eq = (m, a, b) => { const v = JSON.stringify(a) === JSON.stringify(b); if (!v) falhas++; log.push((v ? '  ✅ ' : '  ❌ ') + m + (v ? '' : ' → ' + JSON.stringify(a))); };
  const abre = async cad => { const P = pagina(js, { semLista: true, onLine: false, search: '?org=' + ORG + '&modo=galpao', loja: { lu_lista_porteiro_v1: JSON.stringify({ orgs: [{ id: ORG, nome: 'Organização Teste A', grupo: 'producao' }], em: hoje, quem: 'org' }), lu_lista_min_v1: JSON.stringify('2026-11-27T18:41:00Z'),
    estoque_offline_v1: JSON.stringify({ fila: [], cadastros: { [ORG]: cad }, operador: { [ORG]: 'OP-1' }, orgOffline: ORG, recebidas: [ORG] }) } }); await P.pronto(); P.el('sel-op').value = 'OP-1'; P.h = () => String(P.el('app').innerHTML); P.fila = () => JSON.parse(P.loja.estoque_offline_v1).fila; return P; };
  const vai = (P, nome, form) => P.run("TELA = { nome:'" + nome + "', form:" + JSON.stringify(form) + " }; render();");
  try {
    const P = await abre(CAD());
    vai(P, 'receber', { itens: [], busca: '', comunidade: '' });
    eq('uma comunidade e um produto: o Receber abre direto nas famílias, sem «✕» que não troca nada', [P.run('TELA.form.comunidade'), P.run('TELA.form.produto'), /Marcar famílias/.test(P.h()), /id="troca-/.test(P.h())], ['C1', 'Produto Teste', true, false]);
    P.run("TELA.form.itens = [{ familia:'F1', nome:'Família Teste', kg:'12,5' }]; guardar();");
    eq('guardar o Receber: no Início, com a linha curta e «Lançar outro», sem sair da página', [P.run('TELA.nome'), /Guardado ✓<\/b> Receber · 12,5 kg/.test(P.h()), /data-outro/.test(P.h()), P.nav.length, P.fila().length], ['inicio', true, true, 0, 1]);
    eq('«Lançar outro» guarda a comunidade e o produto, e começa sem família nem peso', P.run('JSON.stringify([FEITO.form.comunidade, FEITO.form.produto, FEITO.form.itens])'), JSON.stringify(['C1', 'Produto Teste', []]));
    const D = await abre(CAD()), igual = "TELA.form.itens = [{ familia:'F1', nome:'Família Teste', kg:'30' }]; guardar();"; vai(D, 'receber', { itens: [], busca: '', comunidade: '' }); D.run(igual); vai(D, 'receber', { itens: [], busca: '', comunidade: '' }); D.run(igual); const dup = D.fila().length;
    vai(D, 'receber', { itens: [], busca: '', comunidade: '', outro: true }); D.run(igual); eq('o mesmo conteúdo repetido em 1 min é clique duplo (1 só); por «Lançar outro» é outro lançamento (2)', [dup, D.fila().length], [1, 2]);
    P.run("TELA = FEITO && { nome:FEITO.tipo, form:FEITO.form }; render();"); P.run("TELA = { nome:'inicio' }; render();"); eq('a linha some quando a pessoa sai do Início', /data-outro/.test(P.h()), false);
    vai(P, 'abrir', { etapa: '', lotes: {}, obs: '' }); eq('uma etapa só: o Abrir já vem nela', P.run('TELA.form.etapa'), 'SEC');
    P.run("TELA.form.lotes = { 'REC-20261201-001': { kg:'40', naoAcabou:false } }; guardarAbrir();"); eq('a sobra grande continua perguntando antes de virar quebra', [P.run('TELA.nome'), P.run('TELA.form.perguntaSobra'), P.fila().length], ['abrir', true, 1]);
    P.run("TELA.form.perguntaSobra = false; TELA.form.lotes['REC-20261201-001'] = { kg:'100', naoAcabou:false }; guardarAbrir();"); eq('guardar o Abrir: no Início com a linha curta', [P.run('TELA.nome'), /Guardado ✓<\/b> Abrir Secagem · 100 kg/.test(P.h()), P.fila().length], ['inicio', true, 2]);
    const Q = await abre(CAD()); vai(Q, 'fechar', { op: '', pesoSaida: '', principal: '', subs: ['', '', ''], obs: '' }); eq('uma operação aberta: o Fechar já vem nela', Q.run('TELA.form.op'), 'SEC-20261209-009');
    Q.run("TELA.form.pesoSaida = '45'; guardarFechar();"); eq('guardar o Fechar: no Início; sem outra operação aberta, não oferece «Lançar outro»', [Q.run('TELA.nome'), /Guardado ✓<\/b> Fechar Secagem · 45 kg/.test(Q.h()), /data-outro/.test(Q.h())], ['inicio', true, false]);
    const R = await abre(CAD({ comunidades: [['C1', 'Um'], ['C2', 'Dois']], materias: [['A', 'X'], ['B', 'X']], etapas: [ET('SEC'), ET('QUE')] })); vai(R, 'receber', { itens: [], busca: '', comunidade: '' });
    eq('com duas comunidades a pergunta continua', [R.run('TELA.form.comunidade'), /De qual comunidade/.test(R.h())], ['', true]); vai(R, 'receber', { itens: [], busca: '', comunidade: 'C1', produto: 'A' }); eq('e as pílulas trocam', /id="troca-com"/.test(R.h()) && /id="troca-prod"/.test(R.h()), true);
    vai(R, 'abrir', { etapa: '', lotes: {}, obs: '' }); eq('com duas etapas, idem', R.run('TELA.form.etapa'), '');
  } catch (e) { falhas++; log.push('  ❌ estourou: ' + e.message); }
  return { falhas, log };
}
(async () => {
  const txt = fs.readFileSync(process.argv[2] || path.join(REPO, 'unica/index.html'), 'utf8'), base = await roda(txt); console.log(base.log.join('\n')); if (process.argv[2]) process.exit(base.falhas ? 1 : 0);
  const M = [['a única comunidade volta a ser perguntada', 'if (g.length === 1) f.comunidade = g[0][0];', ''], ['escolhe a 1ª comunidade mesmo havendo duas', 'if (g.length === 1) f.comunidade', 'if (g.length) f.comunidade'], ['a única operação volta a ser perguntada', "if (TELA.nome === 'fechar' && !f.op && proj.alista.length === 1) f.op = proj.alista[0];", ''],
    ['«Lançar outro» esquece a comunidade', "busca:'', comunidade:p.comunidade, produto:p.produto }", "busca:'', comunidade:'' }"], ['«Lançar outro» repete os pesos (entrega em dobro)', "f = { itens:[], busca:'', comunidade:p.comunidade", "f = { itens:p.itens, busca:'', comunidade:p.comunidade"], ['a linha «Guardado» fica para sempre', "if (TELA.nome !== 'inicio') FEITO = null;", ''],
    ['«Lançar outro» com o mesmo peso se perde', "if (!f.outro && ultimo && JSON.stringify(ultimo.payload)", "if (ultimo && JSON.stringify(ultimo.payload)"],
    ['a pergunta da sobra some', 'if (perguntarSobraSeGrandeAbrir_(f, proj)) return;', '']];
  let vivos = 0; console.log('\n── mutantes ──');
  for (const [n, a, b] of M) { const q = txt.split(a).length - 1; if (q !== 1) { vivos++; console.log('  🔴 não aplicou (' + q + ') · ' + n); continue; } const r = await roda(txt.replace(a, () => b)); if (!r.falhas) vivos++; console.log('  ' + (r.falhas ? '✅ vermelho ' : '❌ SOBREVIVEU') + ' · ' + n); }
  console.log('\n' + (base.falhas || vivos ? '🔴 ' + base.falhas + ' falha(s), ' + vivos + ' mutante(s) vivo(s)' : '🟢 lançadora: registro fluido verde')); process.exit(base.falhas || vivos ? 1 : 0);
})();
