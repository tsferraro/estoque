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
 *   3 · no celular, 5 alvos ficavam abaixo do piso de 44 px do próprio projeto (filtros de 25 px, «Estoque por etapa» de 40, «Cancelar» de 30, «‹ voltar» de 25, links do rodapé
 *       de 32 a 37) e o aviso flutuante engolia o toque. As regras que o tablet já tinha saíram de dentro do `min-width:768px`: valem em toda largura.
 *   4 · «O aparelho NÃO guardou», o aviso da única situação em que o dado se perde, sumia sozinho em 4,2 s. Agora fica até a pessoa tocar em «Fechar».
 * MESA r5 (respostas do Tobia de 30/11/2026) · três regras deste portão foram REVOGADAS e reescritas aqui para a regra nova (o portão dela é o `teste-mesa-r5.js`):
 *   · o cheio era o laranja-escuro #B24D00 com letra branca → «Mantenha laranja Mandu e use letra azul-marinho!»: laranja da MARCA com letra marinho (5,19 : 1);
 *   · a contagem morava numa etiqueta dentro do botão (`.sync-n`) → o botão só age; o estado («1 guardado · …») fica na faixa `#sync-estado`, acima dele;
 *   · «retrato de 〈quando〉» → «dados de 〈quando〉»; e o «Fechar» do aviso fixo deixou de ser um `::after`: é botão de verdade, ao lado do «Tentar de novo».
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
const regra = (css, sel) => { const m = new RegExp('(?:^|[}\\s])' + sel.replace(/[.#:+]/g, '\\$&') + '\\{([^}]*)\\}').exec(css); return m ? m[1] : ''; };
const prop = (r, p) => { const m = new RegExp('(?:^|;)' + p + ':([^;]+)').exec(r); return m ? m[1].trim() : ''; };
const px = (r, p) => { const m = /^([\d.]+)px/.exec(prop(r, p)); return m ? +m[1] : null; };
const hex = (css, v) => { const m = /^var\((--[\w-]+)\)/.exec(v); if (m) { const d = new RegExp(m[1] + ':(#[0-9A-Fa-f]{3,6})').exec(regra(css, ':root')); v = d ? d[1] : ''; }
  const h = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})\b/.exec(v); return h ? (h[1].length === 3 ? h[1].replace(/./g, '$&$&') : h[1]).toUpperCase() : ''; };
/* o CSS que vale em TODA largura (sem os blocos `@media`) e a maior `min-height` declarada para um seletor, sozinho ou em lista (`.bt,.tudo{…}`) */
const semMedia = css => { let o = '', i = 0; for (;;) { const k = css.indexOf('@media', i); if (k < 0) return o + css.slice(i); o += css.slice(i, k); let j = css.indexOf('{', k), n = 1; for (j++; j < css.length && n; j++) { if (css[j] === '{') n++; else if (css[j] === '}') n--; } i = j; } };
const piso = (css, sel) => { let m, alt = 0; const re = /([^{}]+)\{([^{}]*)\}/g; while ((m = re.exec(css))) if (m[1].replace(/\/\*[\s\S]*?\*\//g, '').split(',').map(x => x.trim()).indexOf(sel) >= 0) alt = Math.max(alt, px(m[2], 'min-height') || 0); return alt; };
const luz = h => { const c = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contraste = (a, b) => { if (!a || !b) return 0; const x = luz(a), y = luz(b); return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 100) / 100; };

async function roda(indexTxt) {
  let falhas = 0; const log = [];
  const ok = (c, m) => { if (!c) falhas++; log.push((c ? '  ✅ ' : '  ❌ ') + m); };
  const eq = (m, g, e) => ok(JSON.stringify(g) === JSON.stringify(e), m + ' → ' + JSON.stringify(g) + (JSON.stringify(g) === JSON.stringify(e) ? '' : '  (esperado ' + JSON.stringify(e) + ')'));
  const js = jsDe(indexTxt), css = (/<style>([\s\S]*?)<\/style>/.exec(indexTxt) || [])[1] || '';
  const abre = async opc => { const P = pagina(js, Object.assign({ semLista: true, largura: 360, onLine: false, sessao: { modo: 'galpao' }, loja: LOJA([item('tk-1', 'guardado')]) }, opc || {}));   /* H10-1031 (c56) · a aba já escolheu o Galpão/Campo (`sessionStorage.modo`): sem isso a carga da página para na escolha «Galpão/Campo × App completo» (teste-entrada-escolha.js) */ await P.pronto();
    P.html = () => String(P.el('app').innerHTML); P.inicio = () => { P.run("TELA = { nome:'inicio', form:null }; render();"); return P.html(); }; return P; };
  const secao = async (n, f) => { try { await f(); } catch (e) { ok(false, n + ' · a seção estourou: ' + e.message); } };
  const botao = h => { const m = /<button class="([^"]*)" id="btn-enviar">([\s\S]*?)<\/button>/.exec(h) || []; return { classe: m[1] || '', dentro: m[2] || '', texto: vis(m[2] || '') }; };

  /* 1 · «Sincronizar» se lê como botão */
  await secao('1', async () => {
    const semSinal = botao((await abre()).inicio()), comSinal = botao((await abre({ onLine: true })).inicio());
    const dois = botao((await abre({ onLine: true, loja: LOJA([item('tk-1', 'guardado'), item('tk-2', 'guardado')]) })).inicio());
    const P0 = await abre({ onLine: true, loja: LOJA([item('tk-1', 'enviado')]) }), h0 = P0.inicio(), limpo = botao(h0), limpoSem = botao((await abre({ loja: LOJA([item('tk-1', 'enviado')]) })).inicio());
    /* Mesa r5 (I3 + G4, 30/11/2026): a contagem saiu de dentro do botão (era a etiqueta `.sync-n`) e foi para a faixa de estado, acima dele; «retrato de» virou «dados de» */
    eq('1 · o rótulo é só o verbo, sem a contagem e sem a hora (Mesa r5): 1 guardado · 2 guardados · nada guardado', [comSinal.texto, dois.texto, limpo.texto], ['Sincronizar', 'Sincronizar', 'Sincronizar']);
    const faixa = h => vis((/<p class="[^"]*" id="sync-estado" role="status">([\s\S]*?)<\/p>/.exec(h) || ['', ''])[1]);
    eq('1 · a contagem está na faixa de estado, fora do botão (Mesa r5; não há mais `.sync-n`)', [faixa((await abre({ onLine: true })).inicio()), /sync-n/.test(comSinal.dentro), /sync-n/.test(css)], ['1 guardado · ainda não está na planilha', false, false]);
    eq('1 · a hora dos dados aparece UMA vez no topo do Início (na pílula «dados de», Mesa r5), não no botão', [/dados de|retrato de|\d\d:\d\d/.test(comSinal.texto), (vis(h0.split('id="chips-cadeia"')[0]).match(/dados de/g) || []).length, /retrato de/.test(vis(h0))], [false, 1, false]);
    eq('1 · a classe diz o estado: guardado com sinal · guardado sem sinal · nada com sinal · nada sem sinal', [comSinal.classe, semSinal.classe, limpo.classe, limpoSem.classe], ['sync pend', 'sync pend sem-sinal', 'sync', 'sync sem-sinal']);
    const base = regra(css, '.sync'), pend = regra(css, '.sync.pend'), sem = regra(css, '.sync.sem-sinal'), ico = regra(css, '.sync::before'), etq = regra(css, '.sync-n');
    ok(/white-space:nowrap/.test(base) && px(base, 'min-height') >= 44, '1 · uma linha só (`white-space:nowrap`) e alvo de toque de pelo menos 44 px (' + px(base, 'min-height') + ' px)');
    ok(/content:""/.test(ico) && /background:[^;]*url\("data:image\/svg\+xml/.test(ico) && px(ico, 'width') >= 18, '1 · o ícone vem pelo CSS (`.sync::before`, ' + px(ico, 'width') + ' px): o rótulo segue começando por «Sincronizar»');
    const cT = hex(css, prop(base, 'color')), cF = hex(css, prop(base, 'background')), pF = hex(css, prop(pend, 'background')), pT = hex(css, prop(pend, 'color')), sF = hex(css, prop(sem, 'background')), sT = hex(css, prop(sem, 'color'));
    const medidas = [['guardado com sinal (cheio)', contraste(pT, pF)], ['nada guardado (contorno)', contraste(cT, cF)], ['sem sinal', contraste(sT, sF)]];   /* Mesa r5: a etiqueta `.sync-n` não existe mais */
    ok(pF === 'FF6E00' && pT === '0E2A47', '1 · o cheio é o laranja da MARCA com letra azul-marinho (Mesa r5 · G1: «Mantenha laranja Mandu e use letra azul-marinho!»), não mais o laranja-escuro · #' + pF + ' / #' + pT);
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

  /* 3 · piso de toque de 44 px no celular (o CSS que vale fora do `@media` do tablet) */
  await secao('3', async () => {
    const base = semMedia(css), ALVOS = [['.chip', 'filtros de cadeia'], ['.bt', '«Estoque por etapa»'], ['.faixa-auto button', '«Cancelar» do envio automático'], ['.link', '«‹ voltar», «descartar»'], ['.lu-linkpeq', 'links do rodapé']];
    const med = ALVOS.map(a => [a[1], piso(base, a[0])]);
    ok(med.every(m => m[1] >= 44), '3 · alvo de toque ≥ 44 px no celular: ' + med.map(m => m[0] + ' ' + m[1] + ' px').join(' · '));
    const h = (await abre({ onLine: true })).inicio();
    ok(/<button class="chip on" data-cadeia="">Todas<\/button>/.test(h) && /<button class="bt" id="btn-estoque">/.test(h) && /<button class="lu-linkpeq" id="link-app-completo"/.test(h), '3 · e são essas as classes que o Início do celular usa (filtro, «Estoque por etapa», rodapé)');
    ok(px(regra(base, '.lu-centro + .lu-centro'), 'margin-top') >= 12, '3 · 12 px entre os links do rodapé («Abrir o app completo» · «Portal Mandū» · «Sair deste aparelho»)');
    ok(/pointer-events:none/.test(regra(base, '.toast')), '3 · o aviso flutuante não engole o toque no que está embaixo (`pointer-events:none`)');
    const q = regra(css, '.qr-grande'), larg = 360 - 2 * 16 - 2 * 18;
    ok(px(q, 'min-height') * larg > piso(base, '.bt') * (larg - 26), '3 · «Ler QR» segue o maior alvo do Início: ' + px(q, 'min-height') * larg + ' px² contra ' + piso(base, '.bt') * (larg - 26) + ' do «Estoque por etapa»');
  });

  /* 4 · «O aparelho NÃO guardou» fica na tela até a pessoa fechar */
  await secao('4', async () => {
    const P = await abre({ loja: LOJA([]) }), t = P.el('toast');
    P.run("TELA = { nome:'receber', form:{ itens:[{ familia:'F1', nome:'Família Teste 1', kg:'5' }], busca:'', comunidade:'C1', produto:'Produto Teste', obs:'' } }; render();");
    P.el('sel-op').value = 'OP-1'; P.ctx.localStorage.setItem = () => { throw new Error('cota'); };            /* aparelho sem espaço ou em modo privado */
    const r = P.run('guardar()');
    eq('4 · o aparelho recusou guardar: a tela avisa, o formulário segue aberto e nada entrou na fila', [r === undefined, /O aparelho NÃO guardou/.test(t.textContent), t.style.display, P.run('TELA.nome'), JSON.parse(P.loja['estoque_offline_v1']).fila.length], [true, true, 'block', 'receber', 0]);
    P.avanca(60000);
    eq('4 · 60 s depois o aviso CONTINUA na tela (antes sumia em 4,2 s)', [t.style.display, t.className], ['block', 'toast fixo']);
    ok(typeof t.onclick === 'function', '4 · e tem como fechar: o toque no aviso'); if (typeof t.onclick === 'function') t.onclick();
    eq('4 · tocou em «Fechar»: o aviso sai', [t.style.display, t.className], ['none', 'toast']);
    P.run("toast('aviso comum')"); const antes = [t.style.display, t.className, t.onclick]; P.avanca(4300);
    eq('4 · o aviso comum segue como era: aparece, não tem «Fechar» e some em 4,2 s', [antes, t.style.display], [['block', 'toast', null], 'none']);
    P.run("toast('fica', true); toast('Guardado no aparelho ✓ — ainda não está na planilha.')"); P.avanca(4300);
    eq('4 · um aviso novo (o «Guardado ✓» da nova tentativa) toma o lugar do fixo e some sozinho', [t.className, t.style.display], ['toast', 'none']);
    eq('4 · os 3 formulários (Receber, Abrir, Fechar) usam o aviso fixo', (js.match(/toast\('O aparelho NÃO guardou \(sem espaço ou modo privado\)\. Anote no papel\.', true, guardar(?:Abrir|Fechar)?\);/g) || []).length, 3);   /* Mesa r5 (I2): cada um passa o próprio gesto, para o «Tentar de novo» */
    /* Mesa r5 (I2): o «Fechar» era um `::after` (texto de enfeite); agora é o botão `#toast-fechar` (`.toast-bt`), ao lado do «Tentar de novo» */
    const fx = regra(css, '.toast.fixo'), bt = regra(css, '.toast-bt'), c = contraste('FFFFFF', hex(css, prop(fx, 'background'))), cb = contraste(hex(css, prop(bt, 'color')), hex(css, prop(bt, 'background')));
    ok(/pointer-events:auto/.test(fx) && c >= 4.5 && /id="toast-fechar">Fechar<\/button>/.test(js) && px(bt, 'min-height') >= 44 && cb >= 4.5, '4 · o aviso fixo recebe o toque, é vermelho com texto que se lê (' + String(c).replace('.', ',') + ' : 1) e traz «Fechar» de ' + px(bt, 'min-height') + ' px (' + String(cb).replace('.', ',') + ' : 1)');
  });
  return { falhas, log };
}

(async () => {
  const arg = process.argv[2];
  const indexTxt = fs.readFileSync(arg ? path.resolve(arg) : path.join(REPO, 'unica/index.html'), 'utf8');
  let base; try { base = await roda(indexTxt); } catch (e) { base = { falhas: 1, log: ['  ❌ o teste estourou: ' + e.message] }; }
  console.log(base.log.join('\n'));
  const M = [
    ['o cheio volta a ter letra branca sobre o laranja da marca (2,81 : 1)', '.sync.pend{background:var(--orange);color:var(--navy)}', '.sync.pend{background:var(--orange);color:#fff}'],
    ['o cheio volta ao laranja-escuro com letra branca (regra revogada pela Mesa r5)', '.sync.pend{background:var(--orange);color:var(--navy)}', '.sync.pend{background:var(--orange-dark);color:#fff}'],
    ['sem sinal o botão segue cheio', "(navigator.onLine ? '' : ' sem-sinal') + '\" id=\"btn-enviar\">Sincronizar</button>'", "'' + '\" id=\"btn-enviar\">Sincronizar</button>'"],
    ['a hora volta para dentro do botão', "'\" id=\"btn-enviar\">Sincronizar</button>'", "'\" id=\"btn-enviar\">Sincronizar · dados de ' + esc(ret) + '</button>'"],
    ['a contagem volta para dentro do rótulo (Mesa r5: ela mora na faixa de estado)', "'\" id=\"btn-enviar\">Sincronizar</button>'", "'\" id=\"btn-enviar\">Sincronizar' + (pend.length ? ' · ' + pend.length + (pend.length === 1 ? ' guardado' : ' guardados') : '') + '</button>'"],
    ['a contagem some da faixa de estado', "'<b>' + n + (um ? ' guardado' : ' guardados') + '</b> · '", "''"],
    ['o rótulo volta a quebrar em 2 linhas', 'line-height:1.25;text-align:center;white-space:nowrap}', 'line-height:1.25;text-align:center}'],
    ['o ícone some', '.sync::before{content:"";', '.sync-x::before{content:"";'],
    ['a volta do envio manda tocar em «Atualizar cadastros»', "' · cadastros NÃO atualizados — toque em «Sincronizar»'", "' · cadastros NÃO atualizados — toque em «Atualizar cadastros»'"],
    ['o «Abrir» sem etapas manda tocar em «Atualizar cadastros»', 'Volte e toque em «Sincronizar», com sinal.', 'Volte e toque em «Atualizar cadastros», com sinal.'],
    ['o «Fechar» sem operação manda tocar em «Atualizar cadastros»', 'volte e toque em «Sincronizar», com sinal, para ela aparecer aqui.', 'toque em «Atualizar cadastros», com sinal, para ela aparecer aqui.'],
    ['«1 lançamento… continua aqui e vão»', "(guardados === 1 ? 'continua aqui e vai' : 'continuam aqui e vão')", "(guardados === 1 ? 'continua aqui e vão' : 'continuam aqui e vão')"],
    ['o filtro volta a 25 px no celular', 'padding:0 16px;min-height:44px;display:inline-flex;align-items:center;white-space:nowrap;background:#fff;color:var(--navy);flex:none}', 'padding:5px 11px;white-space:nowrap;background:#fff;color:var(--navy);flex:none}'],
    ['os botões pequenos voltam para dentro do tablet', '  .bt,.tudo,.faixa-auto button{min-height:44px}', '  @media (min-width:768px){ .bt,.tudo,.faixa-auto button{min-height:44px} }'],
    ['o «‹ voltar» volta a 25 px', 'padding:4px 0;font-size:13px;min-height:44px;display:inline-flex;align-items:center}', 'padding:4px 0;font-size:13px}'],
    ['os links do rodapé voltam a 37 px', 'font-size:14px;cursor:pointer;min-height:44px;display:inline-flex;align-items:center}', 'font-size:14px;cursor:pointer}'],
    ['os links do rodapé voltam a encostar', '.lu-centro + .lu-centro{margin-top:12px}', '.lu-centro + .lu-centro{margin-top:5px}'],
    ['o aviso flutuante volta a engolir o toque', 'display:none;z-index:9;pointer-events:none}', 'display:none;z-index:9}'],
    ['«NÃO guardou» volta a sumir sozinho', "toast._t = fixo ? 0 : setTimeout(", "toast._t = setTimeout("],
    ['o Receber volta ao aviso que some', "Anote no papel.', true, guardar);", "Anote no papel.');"],
    ['o Abrir volta ao aviso que some', "Anote no papel.', true, guardarAbrir);", "Anote no papel.');"],
    ['o Fechar volta ao aviso que some', "Anote no papel.', true, guardarFechar);", "Anote no papel.');"],
    ['o aviso fixo não tem como fechar', "t.onclick = fixo ? fecharToast_ : null;", "t.onclick = null;"],
    ['o aviso fixo não recebe o toque', '.toast.fixo{background:var(--erro);pointer-events:auto;', '.toast.fixo{background:var(--erro);'],
    ['o aviso comum herda o vermelho do fixo', "t.className = fixo ? 'toast fixo' : 'toast';", "if (fixo) t.className = 'toast fixo';"],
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
