/* PORTÃO DA LANÇADORA · H10-1031 R5 r1 · A SONDA DE FONTES DA PORTA DO SGO E A ESCALA DE LETRA DE TUDO QUE A PORTA DESENHA (crítica de 02/12/2026 · P2-6).
 *
 *   node scripts/teste-sonda-porta.js                       (de dentro do repositório da lançadora; sai 0 se verde)
 *   node scripts/teste-sonda-porta.js <outro-index.html>    roda sobre outro arquivo (o «antes», `96efe38`, para ver vermelho):
 *       git show 96efe38:unica/index.html > "$TMPDIR/antes-sonda.html" && node scripts/teste-sonda-porta.js "$TMPDIR/antes-sonda.html"
 *
 * O furo: a sonda `fontesUsadas` da prévia (`previa-porta-sgo.js`) pulava a caixa da fila, e por isso o portão de escala do print passou com 15 px (título) e 17 px (botão
 * «Enviar») dentro da porta. Este portão roda a MESMA sonda (`sonda-porta.js`, o texto que vai ao navegador) no Node: o HTML é o que a página REAL desenha
 * (`lib-pagina.js`), e o tamanho de cada letra sai da cascata do CSS da página (`lib-cascata.js`: origem, especificidade, ordem, `@media`, herança).
 *   1 · em todo estado da porta (normal · fila · fila de outra organização · fila sem dono conhecido · sem internet · porta lembrada · teste · instrução de instalar),
 *       a 390 e a 1440 px, nenhum texto à vista fica fora da escala 13 · 14 · 16 · 18 · 20 · 30 · 44;
 *   2 · a sonda enxerga a caixa da fila (o título, o texto e o botão dela entram na conta) e a cascata não é cega (a pergunta sai a 20 px no celular e a 44 px no computador);
 *   3 · controle vermelho: com o botão da fila de volta aos 17 px, a sonda ACUSA (e os mutantes da sonda provam que é ela quem acusa).
 * O que este portão NÃO mede: posição, altura e quebra de linha. Isso é do navegador (`prints.py` com os roteiros da prévia). */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const { documento } = require('./lib-cascata.js');
const { ESCALA, SONDA_FONTES } = require('./sonda-porta.js');
const agora = () => new Date().toISOString();
const ORG = 'org-exemplo-a', OUTRA = 'org-exemplo-b', TREINO = 'org-exemplo-treino';
const UMA = [{ id: ORG, nome: 'Cooperativa Exemplo', grupo: 'producao' }], DUAS = UMA.concat([{ id: OUTRA, nome: 'Associação Exemplo', grupo: 'producao' }]);
const SO_TREINO = [{ id: TREINO, nome: 'Cooperativa Exemplo · Teste', grupo: 'producao' }];
const CAD = () => ({ etapas: [{ id: 'QUE', nome: 'Quebra', tipo: 'Beneficiamento', cad: [] }], ord: { REC: 1, QUE: 3 }, operadores: [['OP-1', 'Pessoa Exemplo']], lotes: [], fichas: {}, geradoEm: agora(),
  comunidades: [['C1', 'Comunidade Exemplo']], familias: [['F1', 'Família Exemplo', 'C1']], materias: [['Produto Exemplo', 'Cadeia Exemplo']] });
const FILA = org => [{ id: 'L1', token: 'tk-1', org, estado: 'guardado', tipo: 'receber', criadoEm: agora(), quando: agora(), payload: {} }];
const guardada = (orgs, extra) => Object.assign({ lu_lista_porteiro_v1: JSON.stringify({ orgs, em: agora(), quem: 'org' }) }, extra || {});
const db = (org, extra) => ({ estoque_offline_v1: JSON.stringify(Object.assign({ fila: [], cadastros: { [org]: CAD() }, operador: {}, orgOffline: org, recebidas: [org] }, extra || {})) });
const ESTADOS = {
  'normal':                 { loja: guardada(UMA, db(ORG)) },
  'fila':                   { loja: guardada(UMA, db(ORG, { fila: FILA(ORG) })) },
  'fila de outra':          { search: '?org=' + ORG, loja: guardada(DUAS, db(ORG, { fila: FILA(OUTRA), cadastros: { [ORG]: CAD(), [OUTRA]: CAD() }, recebidas: [ORG, OUTRA] })) },
  'fila sem dono conhecido': { loja: guardada(UMA, db(ORG, { fila: FILA(ORG).concat(FILA('org-que-saiu-da-lista')) })) },
  'sem internet':           { onLine: false, loja: guardada(UMA, db(ORG, { fila: FILA(ORG) })) },
  'porta lembrada':         { loja: guardada(UMA, Object.assign(db(ORG), { modo: 'completo' })) },
  'teste':                  { loja: guardada(SO_TREINO, db(TREINO)) },
  'instrução de instalar':  { loja: guardada(UMA, db(ORG)), depois: 'TELA.instrucao = true; render();' }
};
const TELAS = [{ largura: 390, altura: 844 }, { largura: 1440, altura: 900 }];

async function roda(indexTxt, sonda) {
  let falhas = 0; const log = [];
  const ok = (c, m) => { if (!c) falhas++; log.push((c ? '  ✅ ' : '  ❌ ') + m); };
  const js = jsDe(indexTxt), css = (/<style>([\s\S]*?)<\/style>/.exec(indexTxt) || ['', ''])[1];
  /* a página real desenha a porta; a cascata diz o tamanho de cada letra; a sonda (o texto que vai ao navegador) lê */
  const mede = async (est, tela, cssDaVez) => {
    const P = pagina(js, Object.assign({ semLista: true, onLine: true }, tela, est)); await P.pronto();
    if (est.depois) P.run(est.depois);
    const html = '<html><body class="na-porta"><main class="' + P.el('app').className + '" id="app">' + String(P.el('app').innerHTML) + '</main></body></html>';
    const D = documento(html, cssDaVez || css, tela);
    const r = new Function('document', 'getComputedStyle', sonda + ' return { usadas: Object.keys(fontes).sort(function(a, b){ return parseFloat(a) - parseFloat(b); }), fora: fontesFora, naCaixa: [].filter.call(document.querySelectorAll("#fila-esperando, #fila-esperando *"), function(e){ return [].some.call(e.childNodes, function(n){ return n.nodeType === 3 && n.textContent.trim(); }); }).length };')(D.document, D.getComputedStyle);
    return Object.assign(r, { tela: P.run('TELA.nome'), naoEntendi: D.naoEntendi, porta: !!D.document.getElementById('porta-sgo') });
  };
  const dizFora = f => f.map(x => x.fonte + ' em ' + x.quem + (x.em ? ' (#' + x.em + ')' : '')).join(' · ');
  try {
    /* 1 · todo estado, nas duas larguras */
    for (const nome of Object.keys(ESTADOS)) for (const tela of TELAS) {
      const r = await mede(ESTADOS[nome], tela);
      ok(r.tela === 'escolha' && r.porta && r.usadas.length >= 4 && !r.fora.length, '1 · ' + nome + ' · ' + tela.largura + ' px: todo texto à vista na escala ' + ESCALA.join(' · ') + ' → usadas ' + r.usadas.map(f => parseFloat(f)).join(' · ') + (r.fora.length ? '  ❗ FORA: ' + dizFora(r.fora) : ''));
    }
    /* 2 · a sonda enxerga a caixa da fila; a cascata não é cega */
    { const c = await mede(ESTADOS.fila, TELAS[0]), d = await mede(ESTADOS.fila, TELAS[1]), n = await mede(ESTADOS.normal, TELAS[0]);
      ok(c.naCaixa >= 3 && n.naCaixa === 0, '2 · com fila, a caixa tem texto para a sonda ler (' + c.naCaixa + ' elementos: título, frase, botão); sem fila, nenhum (' + n.naCaixa + ')');
      ok(c.usadas.indexOf('20px') >= 0 && c.usadas.indexOf('44px') < 0 && d.usadas.indexOf('44px') >= 0, '2 · a cascata lê o `@media`: a pergunta sai a 20 px no celular e a 44 px no computador (celular ' + c.usadas.join(' ') + ' · computador ' + d.usadas.join(' ') + ')');
      const mexe = c.naoEntendi.filter(x => x.mexeEm.length);
      ok(!mexe.length, '2 · nenhuma regra que a cascata de bolso não entende mexe em letra ou em `display` (' + c.naoEntendi.length + ' seletor(es) não entendido(s)' + (mexe.length ? ': ' + mexe.map(x => x.seletor).join(' | ') : '') + ')'); }
    /* 3 · controle vermelho: a sonda acusa o que está fora da escala DENTRO da caixa da fila */
    { const DE = '.pe .lu-caixa .grande{min-height:56px;padding:8px 20px;border-radius:10px;font-size:20px;', n = css.split(DE).length - 1;
      if (n !== 1) log.push('  ·  3 · (este arquivo não tem a regra da caixa da fila na porta: o controle vermelho só roda sobre a `unica/index.html` atual)');
      else { const r = await mede(ESTADOS.fila, TELAS[1], css.replace(DE, () => DE.replace('font-size:20px;', 'font-size:17px;')));
        ok(r.fora.length === 1 && r.fora[0].fonte === '17px' && r.fora[0].em === 'fila-esperando' && /^button\.grande/.test(r.fora[0].quem), '3 · controle vermelho: com o botão «Enviar» da fila de volta aos 17 px, a sonda ACUSA, e diz onde → ' + (dizFora(r.fora) || 'nada')); } }
  } catch (e) { ok(false, 'o teste estourou: ' + e.message); }
  return { falhas, log };
}

(async () => {
  const arg = process.argv[2];
  const indexTxt = fs.readFileSync(arg ? path.resolve(arg) : path.join(REPO, 'unica/index.html'), 'utf8');
  const base = await roda(indexTxt, SONDA_FONTES);
  console.log(base.log.join('\n'));
  /* mutantes: da SONDA (o instrumento) e da PÁGINA (o que ela mede) */
  const S = [
    ['a sonda volta a pular a caixa da fila (o furo da 1ª rodada)', "if (e.closest('svg')) return;", "if (e.closest('.lu-caixa') || e.closest('svg')) return;"],
    ['a sonda lista os tamanhos mas não acusa nenhum', "if (__escala.indexOf(parseFloat(f)) < 0) fontesFora.push(", "if (false) fontesFora.push("],
    ['a sonda só olha a porta do Galpão/Campo', "document.querySelectorAll('#porta-sgo *')", "document.querySelectorAll('#sec-porta-galpao *')"]
  ];
  const M = [
    ['o título da caixa da fila volta aos 15 px', '  .pe .lu-caixa b.t{font-size:18px;line-height:24.8px}\n', ''],
    ['o botão «Enviar» da fila volta aos 17 px', '.pe .lu-caixa .grande{min-height:56px;padding:8px 20px;border-radius:10px;font-size:20px;', '.pe .lu-caixa .grande{min-height:56px;padding:8px 20px;border-radius:10px;'],
    ['a linha «organização que este aparelho não reconhece» volta aos 12,5 px', '  .pe .lu-caixa .lu-mini{font-size:16px;line-height:22.2px}\n', '  .pe .lu-caixa .lu-mini{font-size:12.5px;line-height:22.2px}\n'],   /* régua da letra (26/12): sem a regra, o .lu-mini da página já sai a 16 px; o mutante põe o 12,5 de volta */
    ['a frase da caixa da fila sai da escala (15 px)', '.pe .lu-caixa{border-radius:10px;font-size:16px;line-height:22.9px}', '.pe .lu-caixa{border-radius:10px;font-size:15px;line-height:22.9px}'],
    ['o «Abrir sem enviar» sai da escala (15 px no link da porta)', 'color:var(--azul);font:inherit;font-size:16px;font-weight:700;text-decoration:underline;', 'color:var(--azul);font:inherit;font-size:15px;font-weight:700;text-decoration:underline;']
  ];
  let ruim = 0;
  console.log('\n── mutantes ──');
  if (arg) console.log('  (arquivo de fora: os mutantes só rodam sobre `unica/index.html`)');
  else {
    for (const [nome, de, para] of S) {
      const n = SONDA_FONTES.split(de).length - 1;
      if (n !== 1) { console.log('  🔴 o mutante da sonda «' + nome + '» NÃO aplicou (' + n + ' ocorrências)'); ruim++; continue; }
      const r = await roda(indexTxt, SONDA_FONTES.replace(de, () => para)), v = r.falhas > 0; if (!v) ruim++;
      console.log('  ' + (v ? '✅ vermelho ' : '❌ SOBREVIVEU') + ' · sonda · ' + nome + ' (' + r.falhas + ' ❌)');
    }
    for (const [nome, de, para] of M) {
      const n = indexTxt.split(de).length - 1;
      if (n !== 1) { console.log('  🔴 o mutante «' + nome + '» NÃO aplicou (' + n + ' ocorrências)'); ruim++; continue; }
      const r = await roda(indexTxt.replace(de, () => para), SONDA_FONTES), v = r.falhas > 0; if (!v) ruim++;
      console.log('  ' + (v ? '✅ vermelho ' : '❌ SOBREVIVEU') + ' · ' + nome + ' (' + r.falhas + ' ❌)');
    }
  }
  const total = base.falhas + ruim;
  console.log('\n' + (total ? '🔴 ' + base.falhas + ' falha(s), ' + ruim + ' mutante(s) vivo(s)' : '🟢 lançadora: a sonda de fontes da porta enxerga a caixa da fila e todo texto da porta está na escala ' + ESCALA.join(' · ') + (arg ? ' · sem mutantes (arquivo de fora)' : ' · ' + (S.length + M.length) + ' mutantes vermelhos')));
  process.exit(total ? 1 : 0);
})();
