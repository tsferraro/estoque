/* PORTÃO DA LANÇADORA · B2 · «LER QR»: BOTÃO GRANDE NO INÍCIO + PÁGINA FOCADA (c53 · 18/11/2026 · H10-981 · Mesa r4 `r4-galpao` = S).
 *
 *   node scripts/teste-qr-pagina.js                       (de dentro do repositório da lançadora; sai 0 se verde)
 *   node scripts/teste-qr-pagina.js <outro-index.html>    roda sobre outro arquivo (o «antes», para ver vermelho)
 *
 * Antes: «Ler QR» era um botão pequeno ao lado de «Estoque por etapa», e «Ler outro QR» ficava no fim da ficha. Regra nova:
 *   1 · o botão «Ler QR» é o MAIOR alvo do Início a 360 px (largura toda, em cima, fora das grades de botões pequenos);
 *   2 · a página abre a câmera sem toque a mais;
 *   3 · leu → a ficha do lote, com «Ler outro» fixo embaixo; «Ler outro» volta para a câmera;
 *   4 · câmera bloqueada, ausente, em uso, ou navegador que não deixa → a tela diz o que houve e o que fazer, e o campo de digitar o código já vem aberto;
 *   5 · digitar o código abre a mesma ficha; código torto avisa no campo e não perde o que foi digitado;
 *   6 · «voltar» sai da página para a tela de onde se veio, como estava (filtro, fila, cadastros), e a câmera para.
 * O «maior alvo» é conferido aqui pelo CSS declarado (largura cheia × altura mínima contra o teto dos outros botões do Início); a medida no navegador de verdade
 * (`getBoundingClientRect` a 360 px) sai na página de prévia (`scripts/previa-c53.js`), que a orquestração fotografa.
 * Executa o JavaScript REAL de `unica/index.html` (vm + DOM de mentira, `lib-pagina.js`), com fixture SINTÉTICA. Os mutantes no fim provam o vermelho. */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const agora = () => new Date().toISOString();
const ORG = 'org-teste-a', LOTE = 'REC-20261001-002';
const UMA = [{ id: ORG, nome: 'Organização Teste A', grupo: 'producao' }];
const CAD = () => ({ etapas: [{ id: 'QUE', nome: 'Quebra', tipo: 'Beneficiamento', cad: [] }], ord: { REC: 1, QUE: 3 }, operadores: [['OP-1', 'Pessoa Teste']], lotes: [], geradoEm: agora(),
  comunidades: [['C1', 'Comunidade Teste 1']], familias: [['F1', 'Família Teste 1', 'C1']], materias: [['Produto Teste', 'Cadeia Teste']],
  fichas: { [LOTE]: ['Produto Teste', 'REC', 'Recebido', '2026-10-01', 150, 128, [['Comunidade Teste 1', 150]], [['Família Teste 1', 150]], 1, 22, 0, null, null, 0] } });
const FILA = () => [{ token: 'tk-g', tipo: 'receber', org: ORG, estado: 'guardado', quando: agora(), payload: { produto: 'Produto Teste', itens: [{ familia: 'F1', kg: 5 }] } }];
const LOJA = () => ({ lu_lista_porteiro_v1: JSON.stringify({ orgs: UMA, em: agora(), quem: 'org' }), estoque_offline_v1: JSON.stringify({ fila: FILA(), cadastros: { [ORG]: CAD() }, operador: {}, orgOffline: ORG, recebidas: [ORG] }) });
const vis = h => String(h).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');

/* o CSS declarado de um seletor (a 1ª regra `sel{…}` do <style>) e um número dele */
const regra = (css, sel) => { const m = new RegExp('(?:^|[}\\s])' + sel.replace(/[.#]/g, '\\$&') + '\\{([^}]*)\\}').exec(css); return m ? m[1] : ''; };
const px = (r, prop) => { const m = new RegExp('(?:^|;)' + prop + ':([\\d.]+)px').exec(r); return m ? +m[1] : null; };
const pad = r => { const m = /(?:^|;)padding:([\d.]+)px(?: ([\d.]+)px)?/.exec(r); return m ? { v: +m[1], h: m[2] === undefined ? +m[1] : +m[2] } : { v: 0, h: 0 }; };

async function roda(indexTxt) {
  let falhas = 0; const log = [];
  const ok = (c, m) => { if (!c) falhas++; log.push((c ? '  ✅ ' : '  ❌ ') + m); };
  const eq = (m, g, e) => ok(JSON.stringify(g) === JSON.stringify(e), m + ' → ' + JSON.stringify(g) + (JSON.stringify(g) === JSON.stringify(e) ? '' : '  (esperado ' + JSON.stringify(e) + ')'));
  const js = jsDe(indexTxt), css = (/<style>([\s\S]*?)<\/style>/.exec(indexTxt) || [])[1] || '';
  /* a página com a câmera de mentira: `cam` = 'ok' | nome do erro | 'sem-api'; `lido` = o que o leitor devolve */
  const abre = async (cam, opc) => {
    const P = pagina(js, Object.assign({ semLista: true, largura: 360, onLine: false, loja: LOJA() }, opc || {}));
    P.tempos = []; P.ctx.setTimeout = (fn, ms) => { P.tempos.push({ fn, ms }); return P.tempos.length; };
    P.pedidos = []; P.paradas = 0; P.lido = '';
    const stream = () => ({ getTracks: () => [{ stop() { P.paradas++; } }] });
    if (cam !== 'sem-api') P.ctx.navigator.mediaDevices = { getUserMedia: c => { P.pedidos.push(c); return cam === 'ok' ? Promise.resolve(stream()) : Promise.reject(Object.assign(new Error('x'), { name: cam })); } };
    P.ctx.BarcodeDetector = function () { this.detect = () => Promise.resolve(P.lido ? [{ rawValue: P.lido }] : []); };
    P.ctx.BarcodeDetector.getSupportedFormats = () => Promise.resolve(['qr_code']);
    await P.pronto(); P.html = () => String(P.el('app').innerHTML);
    P.dispara = async () => { const t = P.tempos.slice(); P.tempos.length = 0; t.forEach(x => { try { x.fn(); } catch (e) {} }); await P.pronto(); };
    P.el('video').readyState = 4;
    P.tela = () => P.run('TELA.nome'); P.db = () => JSON.parse(P.loja['estoque_offline_v1']);
    return P;
  };
  const entra = async P => { P.run('abrirLeitor()'); await P.pronto(); };

  /* 1 · o botão grande no Início a 360 px */
  { const P = await abre('ok'); P.run("TELA = { nome:'inicio', form:null }; render();");
    const h = P.html(), iQR = h.indexOf('id="btn-lerqr"');
    eq('1 · o Início do celular tem UM «Ler QR», da classe `qr-grande`', [(h.match(/id="btn-lerqr"/g) || []).length, /<button class="qr-grande" id="btn-lerqr">/.test(h), /Ler QR/.test(vis(h))], [1, true, true]);
    ok(iQR > -1 && iQR < h.indexOf('id="chips-cadeia"') && iQR < h.indexOf('id="regua') && iQR < h.indexOf('id="acoes"'), '1 · ele vem em cima: antes do filtro, do «No galpão agora» e do «O que fazer agora»');
    const ac3 = (h.match(/<div class="ac3" id="acoes">[\s\S]*?<\/div>/) || [''])[0], bot = (h.match(/<div class="botoes[^"]*">[\s\S]*?<\/div>/) || [''])[0];
    ok(ac3.indexOf('btn-lerqr') < 0 && bot.indexOf('btn-lerqr') < 0 && /btn-estoque/.test(bot), '1 · e fora das grades de botões pequenos (as 3 ações e o «Estoque por etapa»)');
    const q = regra(css, '.qr-grande'), corpo = pad(regra(css, 'body')), cartao = pad(regra(css, '.cartao')), sec = pad(regra(css, '.sec'));
    const larg = 360 - 2 * corpo.h - 2 * cartao.h, altQR = px(q, 'min-height'), areaQR = larg * altQR;
    const sync = regra(css, '.sync'), altSync = 2 * pad(sync).v + 2 * Math.ceil(px(sync, 'font-size') * 1.25) + 3;             /* o «Sincronizar» em DUAS linhas (o pior caso) */
    const larAc = (larg - 2 * sec.h - 3) / 3, altAc = 2 * pad(regra(css, '.ac')).v + 24 + 20 + 2 * 14 + 4 + 3;               /* número + verbo + 2 linhas de legenda */
    const bt = regra(css, '.bt'), altBt = 2 * pad(bt).v + Math.ceil(px(bt, 'font-size') * 1.3) + 3;
    ok(/width:100%/.test(q) && altQR >= 80, '1 · `.qr-grande` ocupa a largura toda (' + larg + ' px a 360) e tem pelo menos 80 px de altura (' + altQR + ' px)');
    const outros = [['Sincronizar', larg * altSync], ['Receber/Abrir/Fechar', larAc * altAc], ['Estoque por etapa', (larg - 2 * sec.h) * altBt]];
    ok(outros.every(o => areaQR > o[1]), '1 · é o maior alvo do Início: ' + Math.round(areaQR) + ' px² contra ' + outros.map(o => o[0] + ' ≤ ' + Math.round(o[1])).join(' · '));
    P.run('ligarInicio()'); P.el('btn-lerqr').onclick(); await P.pronto();
    eq('1 · tocar nele abre a página do QR', P.tela(), 'leitor'); }
  { const P = await abre('ok', { largura: 1024, altura: 768 }); P.run("TELA = { nome:'inicio', form:null }; render();");
    eq('1 · no tablet «Ler QR» segue sendo UM, como 4ª peça do «O que fazer agora»', [(P.html().match(/id="btn-lerqr"/g) || []).length, /<button class="ac qr" id="btn-lerqr">/.test(P.html())], [1, true]); }

  /* 2 · a câmera abre ao entrar */
  { const P = await abre('ok'); P.run("TELA = { nome:'inicio', form:null }; render();");
    await entra(P);
    eq('2 · entrar na página já pede a câmera de trás, UMA vez, sem toque a mais', [P.pedidos.length, P.pedidos[0] && P.pedidos[0].video && P.pedidos[0].video.facingMode, P.pedidos[0] && P.pedidos[0].audio], [1, 'environment', false]);
    const h = P.html();
    ok(/<video id="video"/.test(h) && /class="qr-mira"/.test(h) && !/id="qr-erro"/.test(h) && /id="btn-digitar"/.test(h) && !/id="cod-manual"/.test(h), '2 · a página é só a câmera com a mira, o recado de estado e o botão «Digitar o código» (campo fechado)');
    eq('2 · o recado de estado diz o que fazer', [P.run('TELA.cam'), P.el('leitor-msg').textContent], ['lendo', 'Aponte para o QR da etiqueta.']); }

  /* 3 · leu → ficha → «Ler outro» */
  { const P = await abre('ok'); P.run("FILTRO = 'Cadeia Teste'; TELA = { nome:'estoque' }; render();");
    await entra(P); P.lido = 'https://x/gestao-operacional/?org=' + ORG + '&lote=' + LOTE.toLowerCase(); await P.dispara();
    const h = P.html();
    eq('3 · leu o QR do lote: a ficha dele aparece, e a câmera para', [P.tela(), P.run('TELA.via'), P.run('TELA.lote'), P.paradas], ['ficha', 'leitor', LOTE, 1]);
    ok(/id="ficha-produto"/.test(h) && /Produto Teste/.test(h) && /128/.test(vis(h)) && /id="qr-lido"/.test(h), '3 · a ficha mostra o produto e o saldo, com a marca «lido agora»');
    ok(/<div class="qr-fixo" id="qr-fixo"><button class="grande qr" id="btn-lerqr">Ler outro<\/button><\/div>/.test(h) && /position:sticky/.test(regra(css, '.qr-fixo')), '3 · «Ler outro» fica fixo embaixo (não some no fim da ficha)');
    P.el('btn-lerqr').onclick(); await P.pronto();
    eq('3 · «Ler outro» volta para a câmera (pede de novo) e guarda de onde se veio', [P.tela(), P.run('TELA.cam'), P.pedidos.length, P.run('TELA.de && TELA.de.nome')], ['leitor', 'lendo', 2, 'estoque']);
    P.lido = 'https://exemplo.org/qualquer'; await P.dispara();
    eq('3 · QR que não é de lote: avisa e continua lendo', [P.tela(), /não é de um lote/.test(P.el('leitor-msg').textContent), P.tempos.length], ['leitor', true, 1]); }
  { const P = await abre('ok'); P.run("TELA = { nome:'ficha', org:'" + ORG + "', lote:'" + LOTE + "', via:'link' }; render();");
    ok(!/id="qr-fixo"/.test(P.html()) && /<button class="grande sec" id="btn-lerqr">Ler QR<\/button>/.test(P.html()), '3 · a ficha aberta pelo link (fora da página do QR) segue com o botão comum «Ler QR»'); }

  /* 4 · sem câmera */
  for (const [cam, titulo, fazer] of [['NotAllowedError', /bloqueada/, /libere a câmera/], ['NotFoundError', /não tem câmera/, /Digite o código/], ['NotReadableError', /Outro aplicativo/, /Feche o outro aplicativo/], ['sem-api', /não abre a câmera aqui/, /ícone da tela de início/]]) {
    const P = await abre(cam); P.run("TELA = { nome:'inicio', form:null }; render();"); await entra(P);
    const h = P.html(), v = vis(h);
    eq('4 · ' + cam + ': a página vira o estado de erro', [P.tela(), P.run('TELA.cam')], ['leitor', 'erro']);
    ok(/id="qr-erro" role="alert"/.test(h) && titulo.test(v) && fazer.test(v), '4 · ' + cam + ': diz o que houve e o que fazer («' + (/<b class="t" id="qr-erro-t">([^<]*)/.exec(h) || [])[1] + '»)');
    ok(/id="cod-manual"/.test(h) && /código que está na etiqueta/.test(v) && /id="btn-cod"/.test(h) && !/<video/.test(h), '4 · ' + cam + ': o campo de digitar o código já vem aberto (sem caixa preta de câmera)');
    ok(/id="btn-cam-denovo"/.test(h), '4 · ' + cam + ': e oferece «Tentar de novo»');
  }
  { const P = await abre('NotAllowedError'); P.run("TELA = { nome:'inicio', form:null }; render();"); await entra(P);
    P.el('cod-manual').value = 'REC-2026'; P.el('btn-cam-denovo').onclick(); await P.pronto();
    eq('4 · «Tentar de novo» pede a câmera outra vez e não apaga o que já foi digitado', [P.pedidos.length, P.run('TELA.cod')], [2, 'REC-2026']); }

  /* 5 · digitar o código */
  { const P = await abre('ok'); P.run("TELA = { nome:'inicio', form:null }; render();"); await entra(P);
    P.el('btn-digitar').onclick(); await P.pronto();
    eq('5 · «Digitar o código» abre o campo sem pedir a câmera de novo (a mesma segue ligada)', [/id="cod-manual"/.test(P.html()), P.pedidos.length, P.paradas], [true, 1, 0]);
    P.el('cod-manual').value = 'abc'; P.el('btn-cod').onclick();
    eq('5 · código torto: fica na página, avisa no campo e guarda o que foi digitado', [P.tela(), P.el('cod-erro').hidden, P.run('TELA.cod')], ['leitor', false, 'abc']);
    P.run('render()'); ok(/value="abc"/.test(P.html()) && !/id="cod-erro" role="alert" hidden/.test(P.html()), '5 · e, se a tela se redesenha, o digitado e o aviso continuam lá');
    P.el('cod-manual').value = ' rec-20261001-002 '; P.el('btn-cod').onclick();
    eq('5 · código certo (minúsculo, com espaço): abre a mesma ficha, como «lido»', [P.tela(), P.run('TELA.lote'), P.run('TELA.via'), /id="qr-fixo"/.test(P.html())], ['ficha', LOTE, 'leitor', true]); }

  /* 6 · voltar sem perder estado */
  { const P = await abre('ok'); const antes = P.loja['estoque_offline_v1'];
    P.run("FILTRO = 'Cadeia Teste'; TELA = { nome:'estoque' }; render();"); await entra(P);
    P.el('btn-cancelar').onclick();
    eq('6 · «voltar» na câmera: volta ao Estoque por etapa, com o filtro que estava, e a câmera para', [P.tela(), P.run('FILTRO'), P.paradas], ['estoque', 'Cadeia Teste', 1]);
    await P.pronto();                                                 /* r1 · P2-2 · o navegador avisa do `history.back()` DEPOIS (o `popstate`): o dublê agora entrega esse aviso */
    eq('6 · e CONTINUA no Estoque depois do aviso do histórico (o `popstate` do próprio «voltar» não recalcula a rota), sem marca presa', [P.tela(), P.run('FILTRO'), P.run('LEITOR.meuPop')], ['estoque', 'Cadeia Teste', false]);
    await entra(P); P.lido = LOTE; await P.dispara();
    P.el('btn-voltar').onclick(); await P.pronto();
    eq('6 · «voltar» na ficha lida: também volta para de onde se veio (não para o Início), mesmo depois do aviso do histórico', [P.tela(), P.run('FILTRO')], ['estoque', 'Cadeia Teste']);
    eq('6 · a fila e os cadastros do aparelho ficam byte a byte iguais', P.loja['estoque_offline_v1'] === antes, true);
    await entra(P); const paradas = P.paradas; P.voltarDoAparelho();
    eq('6 · o Voltar do APARELHO (o `popstate` de verdade) fecha a página do QR, devolve a origem e para a câmera', [P.tela(), P.run('FILTRO'), P.paradas - paradas], ['estoque', 'Cadeia Teste', 1]);
    await entra(P); P.lido = LOTE; await P.dispara(); P.voltarDoAparelho();
    eq('6 · o Voltar do aparelho na ficha lida também devolve a origem', P.tela(), 'estoque'); }
  { const P = await abre('ok'); P.run("TELA = { nome:'inicio', form:null }; render();"); await entra(P); P.el('btn-cancelar').onclick(); await P.pronto();
    eq('6 · vindo do Início, volta ao Início', P.tela(), 'inicio'); }
  return { falhas, log };
}

(async () => {
  const arg = process.argv[2];
  const indexTxt = fs.readFileSync(arg ? path.resolve(arg) : path.join(REPO, 'unica/index.html'), 'utf8');
  let base; try { base = await roda(indexTxt); } catch (e) { base = { falhas: 1, log: ['  ❌ o teste estourou: ' + e.message] }; }
  console.log(base.log.join('\n'));
  const M = [
    ['o «Ler QR» do Início encolhe (40 px de altura)', "width:100%;min-height:84px;margin:0 0 12px;padding:14px 18px", "width:100%;min-height:40px;margin:0 0 12px;padding:14px 18px"],
    ['o botão grande some do Início do celular', "  if (!B2_ULTIMO) h += '<button class=\"qr-grande\" id=\"btn-lerqr\">'", "  if (false) h += '<button class=\"qr-grande\" id=\"btn-lerqr\">'"],
    ['a câmera só abre com outro toque', "  iniciarLeitor();\n}\nfunction falhaDoLeitor_", "}\nfunction falhaDoLeitor_"],
    ['o que foi lido abre a ficha comum (sem «Ler outro» fixo)', "  pararCamera(); abrirFicha(p.org, p.lote, 'leitor'); return true;", "  pararCamera(); abrirFicha(p.org, p.lote, 'link'); return true;"],
    ['«Ler outro» fixo some da ficha lida', "var ler_outro = doLeitor ? '<div class=\"qr-fixo\"", "var ler_outro = false ? '<div class=\"qr-fixo\""],
    ['sem câmera, o campo de digitar não aparece', "'<button class=\"grande sec lu-gap\" id=\"btn-cam-denovo\">Tentar de novo</button>' + campo :", "'<button class=\"grande sec lu-gap\" id=\"btn-cam-denovo\">Tentar de novo</button>' :"],
    ['câmera bloqueada sem dizer o que fazer', "p:'Nas configurações do navegador, em «Permissões do site», libere a câmera para esta página e toque em «Tentar de novo». Ou digite o código que está na etiqueta do lote.'", "p:''"],
    ['«voltar» sempre cai no Início (perde de onde veio)', "  LEITOR.hist = false;\n  TELA = de; render();", "  LEITOR.hist = false;\n  TELA = { nome:'inicio', form:null }; render();"],
    ['o aviso do histórico do próprio «voltar» recalcula a rota (o Estoque vira Início)', "  if (LEITOR.meuPop) { LEITOR.meuPop = false; clearTimeout(LEITOR.popT); return; } ", "  "],
    ['a marca do «voltar» fica presa e engole o próximo Voltar do aparelho', "  if (LEITOR.meuPop) { LEITOR.meuPop = false; clearTimeout(LEITOR.popT); return; } ", "  if (LEITOR.meuPop) { return; } "],
    ['o Voltar do aparelho não fecha a página do QR', "{ voltarDoLeitor_(true); return; }   /* B2 · o Voltar do aparelho fecha a página do QR */", "{ }"],
    ['abrir o campo de digitar pede a câmera de novo', "  if (LEITOR.stream && LEITOR.ativo) {", "  if (false) {"],
    ['qualquer texto digitado abre ficha', "  if (/^[A-Za-z0-9]+-\\d{8}-\\d+$/.test(t)) return { org: '', lote: t.toUpperCase() };", "  if (t) return { org: '', lote: t.toUpperCase() };"],
    ['o código torto apaga o que foi digitado', "      if (!abrirLeitura(t)) { TELA.cod = t; TELA.codErro = true;", "      if (!abrirLeitura(t)) { TELA.cod = ''; TELA.codErro = true;"]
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
  console.log('\n' + (total ? '🔴 ' + base.falhas + ' falha(s), ' + ruim + ' mutante(s) vivo(s)' : '🟢 lançadora: «Ler QR» grande e a página do QR verde'));
  process.exit(total ? 1 : 0);
})();
