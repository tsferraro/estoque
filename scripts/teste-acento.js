/* PORTÃO DA LANÇADORA · ACENTO NA BUSCA DE FAMÍLIA (H10-1151, 14/12/2026 — print do Tobia, Mac + Chrome, tela Receber: «^» + «o» virava «Antˆonia» em vez de «Antônia»).
 *
 *   node scripts/teste-acento.js                       (de dentro do repositório da lançadora; sai 0 se verde)
 *   node scripts/teste-acento.js <outro-index.html>    roda sobre outro arquivo (o «antes», para ver vermelho)
 *
 * Causa: o `oninput` da #busca chamava `render()` a cada evento `input`, inclusive no meio da composição (tecla morta/IME); o render recria o <input> e a composição morre.
 * Régua: durante a composição (`isComposing`) NADA é redesenhado (o #busca segue o mesmo nó) e o texto é guardado; ao fim (`compositionend` e o `input` final) a lista filtra.
 * O DOM de mentira devolve sempre o mesmo objeto por id, então «o mesmo nó» se mede pelo que o navegador faria: cada `render()` escreve `#app.innerHTML`; contamos as escritas.
 * Executa o JavaScript REAL de `unica/index.html` (vm + DOM de mentira, `lib-pagina.js`), com fixture SINTÉTICA. */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const agora = () => new Date().toISOString();
const ORG = 'org-teste-a', UMA = [{ id: ORG, nome: 'Organização A', grupo: 'producao' }];
const CAD = () => ({ etapas: [], ord: { REC: 1 }, operadores: [['OP-1', 'Pessoa Exemplo']], geradoEm: agora(),
  comunidades: [['P1', 'Ponto Rio Azul', 380, null]], familias: [['F1', 'Antônia Exemplo', 'P1', ''], ['F2', 'Beto Exemplo', 'P1', ''], ['F3', 'Carla Exemplo', 'P1', '']],
  materias: [['Fruto Exemplo', 'Cadeia Exemplo']], fichas: {}, lotes: [], abertas: [] });
const LOJA = () => ({ lu_lista_porteiro_v1: JSON.stringify({ orgs: UMA, em: agora(), quem: 'org' }),
  estoque_offline_v1: JSON.stringify({ fila: [], cadastros: { [ORG]: CAD() }, operador: {}, orgOffline: ORG, recebidas: [ORG] }) });

(async () => {
  const indexTxt = fs.readFileSync(process.argv[2] || path.join(REPO, 'unica/index.html'), 'utf8');
  let falhas = 0;
  const ok = (c, m) => { if (!c) falhas++; console.log((c ? '  ✅ ' : '  ❌ ') + m); };
  const P = pagina(jsDe(indexTxt), { semLista: true, largura: 390, onLine: false, sessao: { modo: 'galpao' }, loja: LOJA() });
  await P.pronto();
  P.ctx.__f = { comunidade: 'P1', produto: 'Fruto Exemplo', itens: [], busca: '', obs: '' };
  P.run("TELA = { nome:'receber', form: __f }; render();");
  /* conta as escritas em #app.innerHTML (= renders) e esvazia os ouvintes do #busca a cada render, como o navegador (nó novo, sem ouvinte velho) */
  const app = P.el('app'); let html = String(app.innerHTML), renders = 0;
  Object.defineProperty(app, 'innerHTML', { get: () => html, set: v => { html = String(v); renders++; const b = P.el('busca'); if (b._ls) b._ls = {}; } });
  P.run("render();"); renders = 0;
  const busca = P.el('busca'), f = P.ctx.__f;
  const lista = () => (String(app.innerHTML).match(/data-fam="[^"]*"/g) || []).map(x => x.slice(10, -1));
  ok(typeof busca.oninput === 'function', 'a #busca existe e tem oninput');
  ok(JSON.stringify(lista()) === '["F1","F2","F3"]', 'começa com as 3 famílias · ' + lista());

  /* a composição de «^» + «o»: input isComposing com «ˆ», depois com «ô»; nada de render no meio */
  busca.value = 'Antˆ'; busca.oninput({ type: 'input', isComposing: true });
  busca.value = 'Antô'; busca.oninput({ type: 'input', isComposing: true });
  ok(renders === 0, '(a) durante a composição o #busca NÃO foi recriado (renders = ' + renders + ', esperado 0)');
  ok(f.busca === 'Antô', 'o texto digitado segue guardado no formulário durante a composição · «' + f.busca + '»');

  /* o fim da composição: compositionend, depois o input final «Antônia» */
  busca.value = 'Antônia'; busca.dispara('compositionend', { data: 'ô' }); busca.oninput({ type: 'input', isComposing: false });
  ok(renders >= 1, 'ao fim da composição a lista é redesenhada (renders = ' + renders + ')');
  ok(f.busca === 'Antônia', 'o formulário guarda «Antônia» sem o «ˆ» solto · «' + f.busca + '»');
  ok(JSON.stringify(lista()) === '["F1"]', '(b) ao fim a lista filtra pela «Antônia Exemplo» (só F1) · ' + lista());

  /* controle: digitar normal (sem composição) continua filtrando na hora */
  const B2 = P.el('busca'); B2.value = 'Beto'; B2.oninput({ type: 'input', isComposing: false });
  ok(JSON.stringify(lista()) === '["F2"]', 'controle · digitação normal «Beto» filtra na hora (só F2) · ' + lista());

  console.log('\n' + (falhas === 0 ? '🟢 lançadora: o acento da tecla morta na busca de família não derruba a composição' : '🔴 ' + falhas + ' falha(s)'));
  process.exit(falhas === 0 ? 0 : 1);
})();
