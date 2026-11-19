/* PORTÃO DA LANÇADORA · c54 · REVISÃO DE USO DE 19/11/2026 (celular e tablet, no campo e no galpão) · recomendações 1, 2 e 3 + o aviso «NÃO guardou».
 *
 *   node scripts/teste-sync-legivel.js                       (de dentro do repositório da lançadora; sai 0 se verde)
 *   node scripts/teste-sync-legivel.js <outro-index.html>    roda sobre outro arquivo (o «antes», para ver vermelho)
 *
 * O que a revisão achou e este portão prende:
 *   1 · «Sincronizar» era botão no código e faixa de aviso na tela: rótulo de 3 partes em 2 linhas, branco sobre o laranja da marca (2,81 : 1) e cheio mesmo sem sinal.
 *       Agora: ícone pelo CSS, UMA linha, a contagem numa etiqueta separada do verbo (sem a hora, que já está na pílula), contraste ≥ 4,5 : 1 nos 3 estados,
 *       e sem sinal ele deixa de ficar cheio (o toque segue respondendo «Sem rede»).
 *   2 · 3 textos mandavam tocar em «Atualizar cadastros», botão que não existe no Início (a ação se chama «Sincronizar»); e «1 lançamento guardado… continua aqui e vão».
 * O contraste é calculado aqui pelas cores declaradas no CSS (fórmula da WCAG); a altura e a quebra de linha de verdade saem nos prints da prévia (`scripts/previa-c53.js`).
 * Executa o JavaScript REAL de `unica/index.html` (vm + DOM de mentira, `lib-pagina.js`), com fixture SINTÉTICA. Os mutantes no fim provam o vermelho. */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const agora = () => new Date().toISOString();
const ORG = 'org-teste-a';
const UMA = [{ id: ORG, nome: 'Organização Teste A', grupo: 'producao' }];
const CAD = extra => Object.assign({ etapas: [{ id: 'QUE', nome: 'Quebra', tipo: 'Beneficiamento', cad: [] }], ord: { REC: 1, QUE: 3 }, operadores: [['OP-1', 'Pessoa Teste']], lotes: [], geradoEm: agora(),
  comunidades: [['C1', 'Comunidade Teste 1']], familias: [['F1', 'Família Teste 1', 'C1']], materias: [['Produto Teste', 'Cadeia Teste']], fichas: {} }, extra || {});
const item = (tk, estado) => ({ token: tk, tipo: 'receber', org: ORG, estado, quando: agora(), enviadoEm: estado === 'enviado' ? agora() : undefined, codigo: estado === 'enviado' ? 'REC-20261001-00' + tk.slice(-1) : undefined,
  payload: { produto: 'Produto Teste', itens: [{ familia: 'F1', kg: 5 }] } });
const LOJA = (fila, cad) => ({ lu_lista_porteiro_v1: JSON.stringify({ orgs: UMA, em: agora(), quem: 'org' }), estoque_offline_v1: JSON.stringify({ fila, cadastros: { [ORG]: cad || CAD() }, operador: {}, orgOffline: ORG, recebidas: [ORG] }) });
const b64url = t => Buffer.from(t, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const vis = h => String(h).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

/* o CSS declarado de um seletor (a 1ª regra `sel{…}` do <style>), as variáveis do `:root` e o contraste da WCAG entre duas cores declaradas */
const regra = (css, sel) => { const m = new RegExp('(?:^|[}\\s])' + sel.replace(/[.#:]/g, '\\$&') + '\\{([^}]*)\\}').exec(css); return m ? m[1] : ''; };
const prop = (r, p) => { const m = new RegExp('(?:^|;)' + p + ':([^;]+)').exec(r); return m ? m[1].trim() : ''; };
const px = (r, p) => { const m = /^([\d.]+)px/.exec(prop(r, p)); return m ? +m[1] : null; };
const hex = (css, v) => { const m = /^var\((--[\w-]+)\)/.exec(v); if (m) { const d = new RegExp(m[1] + ':(#[0-9A-Fa-f]{3,6})').exec(regra(css, ':root')); v = d ? d[1] : ''; }
  const h = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})\b/.exec(v); return h ? (h[1].length === 3 ? h[1].replace(/./g, '$&$&') : h[1]).toUpperCase() : ''; };
const luz = h => { const c = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contraste = (a, b) => { if (!a || !b) return 0; const x = luz(a), y = luz(b); return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 100) / 100; };

async function roda(indexTxt) {
  let falhas = 0; const log = [];
  const ok = (c, m) => { if (!c) falhas++; log.push((c ? '  ✅ ' : '  ❌ ') + m); };
  const eq = (m, g, e) => ok(JSON.stringify(g) === JSON.stringify(e), m + ' → ' + JSON.stringify(g) + (JSON.stringify(g) === JSON.stringify(e) ? '' : '  (esperado ' + JSON.stringify(e) + ')'));
  const js = jsDe(indexTxt), css = (/<style>([\s\S]*?)<\/style>/.exec(indexTxt) || [])[1] || '';
  const abre = async opc => { const P = pagina(js, Object.assign({ semLista: true, largura: 360, onLine: false, loja: LOJA([item('tk-1', 'guardado')]) }, opc || {})); await P.pronto();
    P.html = () => String(P.el('app').innerHTML); P.inicio = () => { P.run("TELA = { nome:'inicio', form:null }; render();"); return P.html(); }; return P; };
  const secao = async (n, f) => { try { await f(); } catch (e) { ok(false, n + ' · a seção estourou: ' + e.message); } };
  const botao = h => { const m = /<button class="([^"]*)" id="btn-enviar">([\s\S]*?)<\/button>/.exec(h) || []; return { classe: m[1] || '', dentro: m[2] || '', texto: vis(m[2] || '') }; };

  /* 1 · «Sincronizar» se lê como botão */
  await secao('1', async () => {
    const semSinal = botao((await abre()).inicio()), comSinal = botao((await abre({ onLine: true })).inicio());
    const dois = botao((await abre({ onLine: true, loja: LOJA([item('tk-1', 'guardado'), item('tk-2', 'guardado')]) })).inicio());
    const P0 = await abre({ onLine: true, loja: LOJA([item('tk-1', 'enviado')]) }), h0 = P0.inicio(), limpo = botao(h0), limpoSem = botao((await abre({ loja: LOJA([item('tk-1', 'enviado')]) })).inicio());
    eq('1 · o rótulo é o verbo + a contagem, sem a hora: 1 guardado · 2 guardados · nada guardado', [comSinal.texto, dois.texto, limpo.texto], ['Sincronizar 1 guardado', 'Sincronizar 2 guardados', 'Sincronizar']);
    ok(/^Sincronizar <span class="sync-n" id="sync-n">1 guardado<\/span>$/.test(comSinal.dentro), '1 · a contagem é uma etiqueta à parte do verbo (`.sync-n`), não um pedaço do rótulo · ' + comSinal.dentro);
    eq('1 · a hora dos dados aparece UMA vez no topo do Início (na pílula), não no botão', [/retrato de|\d\d:\d\d/.test(comSinal.texto), (vis(h0.split('id="chips-cadeia"')[0]).match(/retrato de/g) || []).length], [false, 1]);
    eq('1 · a classe diz o estado: guardado com sinal · guardado sem sinal · nada com sinal · nada sem sinal', [comSinal.classe, semSinal.classe, limpo.classe, limpoSem.classe], ['sync pend', 'sync pend sem-sinal', 'sync', 'sync sem-sinal']);
    const base = regra(css, '.sync'), pend = regra(css, '.sync.pend'), sem = regra(css, '.sync.sem-sinal'), ico = regra(css, '.sync::before'), etq = regra(css, '.sync-n');
    ok(/white-space:nowrap/.test(base) && px(base, 'min-height') >= 44, '1 · uma linha só (`white-space:nowrap`) e alvo de toque de pelo menos 44 px (' + px(base, 'min-height') + ' px)');
    ok(/content:""/.test(ico) && /background:[^;]*url\("data:image\/svg\+xml/.test(ico) && px(ico, 'width') >= 18, '1 · o ícone vem pelo CSS (`.sync::before`, ' + px(ico, 'width') + ' px): o rótulo segue começando por «Sincronizar»');
    const cT = hex(css, prop(base, 'color')), cF = hex(css, prop(base, 'background')), pF = hex(css, prop(pend, 'background')), pT = hex(css, prop(pend, 'color')), sF = hex(css, prop(sem, 'background')), sT = hex(css, prop(sem, 'color'));
    const medidas = [['guardado com sinal (cheio)', contraste(pT, pF)], ['nada guardado (contorno)', contraste(cT, cF)], ['sem sinal', contraste(sT, sF)],
      ['etiqueta no cheio', contraste(hex(css, prop(etq, 'color')), hex(css, prop(regra(css, '.sync.pend .sync-n'), 'background')))], ['etiqueta sem sinal', contraste(hex(css, prop(etq, 'color')), hex(css, prop(regra(css, '.sync.sem-sinal .sync-n'), 'background')))]];
    ok(medidas.every(m => m[1] >= 4.5), '1 · contraste do texto ≥ 4,5 : 1 em todo estado: ' + medidas.map(m => m[0] + ' ' + String(m[1]).replace('.', ',') + ' : 1').join(' · '));
    ok(sF && sF !== pF && /box-shadow:none/.test(sem) && /dashed/.test(sem) && css.indexOf('.sync.sem-sinal{') > css.indexOf('.sync.pend{'), '1 · sem sinal ele deixa de ficar cheio: fundo #' + sF + ' (o cheio é #' + pF + '), tracejado, sem sombra; a regra vem depois da do cheio (ganha dela)');
    ok(/url\(/.test(prop(regra(css, '.sync.sem-sinal::before'), 'background-image')), '1 · e o ícone troca (riscado)');
    const Q = await abre(); Q.inicio(); Q.run('ligarInicio()'); Q.el('btn-enviar').onclick(); await Q.pronto();
    eq('1 · sem sinal o toque segue respondendo (não navega; diz que está guardado)', [Q.nav.length, /Sem rede/.test(Q.el('toast').textContent), /guardado no aparelho/.test(Q.el('toast').textContent)], [0, true, true]);
  });

  /* 2 · um nome só para a ação, e a concordância */
  await secao('2', async () => {
    const telas = h => Object.keys(BOTOES).filter(n => new RegExp('«' + n + '»').test(h));
    const BOTOES = { 'Atualizar cadastros': 0, 'Sincronizar': 1 };
    eq('2 · o Início tem o botão «Sincronizar» e nenhum «Atualizar cadastros»', [/id="btn-enviar">Sincronizar/.test((await abre()).inicio()), /Atualizar cadastros<\/button>/.test(indexTxt)], [true, false]);
    { const P = await abre({ loja: LOJA([], CAD({ etapas: [] })) }); P.run("TELA = { nome:'abrir', form:{ etapa:'', lotes:{} } }; render();");
      const v = vis(P.html()); eq('2 · «Abrir» sem as etapas guardadas manda tocar no botão que existe', [/ainda não guardou as etapas/.test(v), telas(v)], [true, ['Sincronizar']]); }
    { const P = await abre(); P.run("TELA = { nome:'fechar', form:{ op:'' } }; render();");
      const v = vis(P.html()); eq('2 · «Fechar» sem operação aberta, idem (e diz «volte»: o botão fica no Início)', [/Nenhuma operação aberta/.test(v), /volte e toque em «Sincronizar»/.test(v), telas(v)], [true, true, ['Sincronizar']]); }
    { const volta = '#r=' + b64url(JSON.stringify({ org: ORG, quando: agora(), resultados: [{ token: 'tk-1', ok: true, codigos: ['REC-20261001-009'], codigo: 'REC-20261001-009' }] }));
      const P = await abre({ hash: volta }), t = String(P.el('toast').textContent);
      eq('2 · a volta do envio SEM os cadastros diz o que houve e manda tocar em «Sincronizar»', [/1 na planilha/.test(t), /cadastros NÃO atualizados/.test(t), telas(t)], [true, true, ['Sincronizar']]); }
    ok(!/«Atualizar cadastros»/.test(js), '2 · nenhum texto da página cita «Atualizar cadastros» entre aspas (o nome de um botão que não existe)');
    const prep = async n => { const P = await abre({ loja: { lu_lista_porteiro_v1: JSON.stringify({ orgs: UMA, em: agora(), quem: 'org' }), estoque_offline_v1: JSON.stringify({ fila: Array.from({ length: n }, (_, i) => item('tk-' + i, 'guardado')), cadastros: {}, operador: {} }) } });
      return (/<p class="prep-nota" id="prep-fila">([\s\S]*?)<\/p>/.exec(P.html()) || ['', ''])[1].replace(/<[^>]*>/g, ''); };
    eq('2 · a nota da preparação concorda: 1 continua e vai · 2 continuam e vão', [await prep(1), await prep(2)],
      ['1 lançamento guardado neste aparelho continua aqui e vai para a planilha no próximo envio.', '2 lançamentos guardados neste aparelho continuam aqui e vão para a planilha no próximo envio.']);
  });
  return { falhas, log };
}

(async () => {
  const arg = process.argv[2];
  const indexTxt = fs.readFileSync(arg ? path.resolve(arg) : path.join(REPO, 'unica/index.html'), 'utf8');
  let base; try { base = await roda(indexTxt); } catch (e) { base = { falhas: 1, log: ['  ❌ o teste estourou: ' + e.message] }; }
  console.log(base.log.join('\n'));
  const M = [
    ['o cheio volta ao laranja da marca (2,81 : 1)', '.sync.pend{background:var(--orange-dark);color:#fff}', '.sync.pend{background:var(--orange);color:#fff}'],
    ['sem sinal o botão segue cheio', "(navigator.onLine ? '' : ' sem-sinal') + '\" id=\"btn-enviar\">Sincronizar'", "'' + '\" id=\"btn-enviar\">Sincronizar'"],
    ['a hora volta para dentro do botão', "'\" id=\"btn-enviar\">Sincronizar' + ", "'\" id=\"btn-enviar\">Sincronizar · retrato de ' + esc(ret) + "],
    ['a contagem volta a ser texto corrido do rótulo', "' <span class=\"sync-n\" id=\"sync-n\">' + pend.length + (pend.length === 1 ? ' guardado' : ' guardados') + '</span>'", "' · ' + pend.length + (pend.length === 1 ? ' guardado' : ' guardados')"],
    ['o rótulo volta a quebrar em 2 linhas', 'line-height:1.25;text-align:center;white-space:nowrap}', 'line-height:1.25;text-align:center}'],
    ['o ícone some', '.sync::before{content:"";', '.sync-x::before{content:"";'],
    ['a volta do envio manda tocar em «Atualizar cadastros»', "' · cadastros NÃO atualizados — toque em «Sincronizar»'", "' · cadastros NÃO atualizados — toque em «Atualizar cadastros»'"],
    ['o «Abrir» sem etapas manda tocar em «Atualizar cadastros»', 'Volte e toque em «Sincronizar», com sinal.', 'Volte e toque em «Atualizar cadastros», com sinal.'],
    ['o «Fechar» sem operação manda tocar em «Atualizar cadastros»', 'volte e toque em «Sincronizar», com sinal, para ela aparecer aqui.', 'toque em «Atualizar cadastros», com sinal, para ela aparecer aqui.'],
    ['«1 lançamento… continua aqui e vão»', "(guardados === 1 ? 'continua aqui e vai' : 'continuam aqui e vão')", "(guardados === 1 ? 'continua aqui e vão' : 'continuam aqui e vão')"],
    ['a regra do sem sinal perde para a do cheio', '.sync.sem-sinal{background:var(--bg);', '.sync.sem-sinal{background:var(--orange-dark);']
  ];
  let ruim = 0;
  console.log('\n── mutantes ──');
  for (const [nome, de, para] of M) {
    const n = indexTxt.split(de).length - 1;
    if (n < 1) { console.log('  🔴 NÃO aplicou · ' + nome); ruim++; continue; }
    let r; try { r = await roda(indexTxt.split(de).join(para)); } catch (e) { r = { falhas: 1 }; }
    const v = r.falhas > 0; if (!v) ruim++;
    console.log('  ' + (v ? '✅ vermelho ' : '❌ SOBREVIVEU') + ' · ' + nome + ' (' + r.falhas + ' ❌)');
  }
  const total = base.falhas + ruim;
  console.log('\n' + (total ? '🔴 ' + base.falhas + ' falha(s), ' + ruim + ' mutante(s) vivo(s)' : '🟢 lançadora: «Sincronizar» legível, um nome só e piso de toque verde'));
  process.exit(total ? 1 : 0);
})();
