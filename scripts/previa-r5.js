/* PRÉVIA PARA PRINT · Mesa r5 (30/11/2026) — par ANTES × DEPOIS das telas que a Mesa r5 mexeu: Início do Galpão/Campo (normal, sem sinal, Teste), a escolha
 * «Galpão/Campo × App completo» (normal, aparelho que lembra, Teste), o aviso «NÃO guardou», o formulário, a ficha, a lista e o «Aparelho pronto».
 *
 *   node scripts/previa-r5.js <pasta-de-saída> [outro-index.html]
 *
 * Sem o 2º argumento usa a `unica/index.html` do repositório (o DEPOIS). Para o ANTES, o arquivo vem do commit, nunca reconstruído:
 *   git show 6aafa32:unica/index.html > "$TMPDIR/antes-index.html" && node scripts/previa-r5.js "$TMPDIR/r5-antes" "$TMPDIR/antes-index.html"
 * Cada arquivo é a página de verdade + dois <script> de bancada (o mesmo desenho da `previa-c53.js`): um ANTES do script da página (semeia o aparelho, liga ou
 * desliga o sinal) e um DEPOIS (leva a tela ao estado e trava as idas à rede). Fixture SINTÉTICA: nada aqui é dado real.
 * Grava também `ROTEIROS/<estado>.json` (passos do `prints.py` da skill webapp-mandu: 375 px e 768 px, tema claro, com o texto esperado e as medidas do
 * navegador: altura da tarja, posição dos 3 gestos, cor do botão principal). Fotografar (fora do sandbox, o Chrome sem cabeça):
 *   for e in $(ls <pasta>/ROTEIROS | sed 's/.json//'); do python3 <skill>/scripts/prints.py <pasta>/$e.html <saida>/$e <pasta>/ROTEIROS/$e.json; done */
const fs = require('fs'), path = require('path');
const REPO = path.resolve(__dirname, '..');
const saida = process.argv[2], outro = process.argv[3];
if (!saida) { console.error('uso: node scripts/previa-r5.js <pasta-de-saída> [outro-index.html]'); process.exit(2); }
const index = fs.readFileSync(outro ? path.resolve(outro) : path.join(REPO, 'unica/index.html'), 'utf8');
const MAIN = '<main class="cartao" id="app"></main>';
if (index.split(MAIN).length !== 2 || index.split('</body>').length !== 2) { console.error('🔴 a página mudou de forma: não achei os pontos de encaixe'); process.exit(1); }

const ORG = 'org-exemplo', LOTE = 'SEC-20261101-001';
const ORGS = [{ id: ORG, nome: 'Cooperativa Exemplo', grupo: 'producao' }, { id: 'org-exemplo-2', nome: 'Associação Exemplo', grupo: 'producao' }, { id: 'org-exemplo-3', nome: 'Demonstração Exemplo', grupo: 'demonstracao' }];
const hoje = new Date().toISOString(), seteH = new Date(Date.now() - 7 * 3600e3).toISOString();   /* crítica r1 · dados de 7 h atrás: a pílula âmbar */
const CAD = {
  etapas: [{ id: 'SEC', nome: 'Secagem', tipo: 'Beneficiamento', cad: [] }, { id: 'QUE', nome: 'Quebra', tipo: 'Beneficiamento', cad: [] }, { id: 'ARM', nome: 'Armazenamento', tipo: 'Movimentação', cad: [] }],
  ord: { REC: 1, SEC: 2, QUE: 3, ARM: 4 }, operadores: [['OP-1', 'Pessoa Exemplo']], geradoEm: hoje, fuso: 'America/Sao_Paulo',
  comunidades: [1, 2, 3].map(i => ['C' + i, 'Comunidade Exemplo ' + i]),
  familias: Array.from({ length: 60 }, (_, i) => ['F' + (i + 1), 'Família Exemplo ' + String(i + 1).padStart(2, '0'), 'C' + (i % 3 + 1)]),
  materias: [['Fruto Exemplo', 'Cadeia Exemplo'], ['Semente Exemplo', 'Cadeia Exemplo B']],
  lotes: [['REC-20261110-002', 'Fruto Exemplo', 'Cadeia Exemplo', 2400, 'REC', 0, 8], ['REC-20261112-001', 'Semente Exemplo', 'Cadeia Exemplo B', 1300, 'REC', 0, 6], [LOTE, 'Amêndoa Exemplo', 'Cadeia Exemplo', 128, 'SEC', 0, 17], ['QUE-20261105-003', 'Casca Exemplo', 'Cadeia Exemplo', 640, 'QUE', 1, 13]],
  abertas: [['QUE-20261114-001', 'QUE', 'Amêndoa Exemplo', 'Cadeia Exemplo', 900]],
  fichas: { [LOTE]: ['Amêndoa Exemplo', 'SEC', 'Seco', '2026-11-01', 150, 128, [['Comunidade Exemplo 1', 90], ['Comunidade Exemplo 2', 60]], [['Família Exemplo 01', 50], ['Família Exemplo 02', 40], ['Família Exemplo 03', 35], ['Família Exemplo 04', 25]], 4, 22, 0, 12, 0.62, 0] } };
const FILA = [
  { token: 'p-1', tipo: 'receber', org: ORG, estado: 'guardado', quando: hoje, payload: { produto: 'Fruto Exemplo', comunidadeNome: 'Comunidade Exemplo 1', itens: [{ familia: 'F1', kg: 42 }, { familia: 'F2', kg: 31.5 }] } },
  { token: 'p-2', tipo: 'receber', org: ORG, estado: 'enviado', codigos: ['REC-20261112-001'], codigo: 'REC-20261112-001', enviadoEm: hoje, quando: hoje, payload: { produto: 'Semente Exemplo', comunidadeNome: 'Comunidade Exemplo 2', itens: [{ familia: 'F5', kg: 1300 }] } }];
const b64url = t => Buffer.from(t, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const lista = orgs => ({ lu_lista_porteiro_v1: JSON.stringify({ orgs, em: hoje, quem: 'org' }) });
const db = (fila, extra) => ({ estoque_offline_v1: JSON.stringify(Object.assign({ fila, cadastros: { [ORG]: CAD }, operador: {}, orgOffline: ORG, recebidas: [ORG] }, extra || {})) });
const PRONTO = Object.assign({}, lista([ORGS[0]]), db(FILA)), LIMPO = Object.assign({}, lista([ORGS[0]]), db([FILA[1]]));
const NOVO = Object.assign({}, lista([ORGS[0]]), { estoque_offline_v1: JSON.stringify({ fila: [FILA[0]], cadastros: {}, operador: {}, orgOffline: ORG, recebidas: [ORG] }) });
const TREINO = { id: 'org-exemplo-treino', nome: 'Cooperativa Exemplo · Teste', grupo: 'producao' };
const CAD_7H = Object.assign({}, CAD, { geradoEm: seteH });
const PRONTO_7H = Object.assign({}, lista([ORGS[0]]), { estoque_offline_v1: JSON.stringify({ fila: FILA, cadastros: { [ORG]: CAD_7H }, operador: {}, orgOffline: ORG, recebidas: [ORG] }) });
const PRONTO_TREINO = Object.assign({}, lista([TREINO]), { estoque_offline_v1: JSON.stringify({ fila: FILA.map(i => Object.assign({}, i, { org: TREINO.id })), cadastros: { [TREINO.id]: CAD }, operador: {}, orgOffline: TREINO.id, recebidas: [TREINO.id] }) });
const PRONTO_TREINO_7H = Object.assign({}, lista([TREINO]), { estoque_offline_v1: JSON.stringify({ fila: FILA.map(i => Object.assign({}, i, { org: TREINO.id })), cadastros: { [TREINO.id]: CAD_7H }, operador: {}, orgOffline: TREINO.id, recebidas: [TREINO.id] }) });
const MARCA = { lu_prep_v1: JSON.stringify({ org: ORG, fase: 'pediu', em: hoje }) };
const VOLTA = '#r=' + b64url(JSON.stringify({ org: ORG, quando: hoje, resultados: [], cadastros: CAD }));
const PARA_PREP = "prepPararConta_(); prepContar_ = function(){}; PREP_LENTO_MS = 1e9; clearTimeout(ligarPreparo_._t);";
const TRAVA = "enviar = function(){}; irAoPorteiro = function(){}; abrirAppCompleto_ = function(){ toast('Prévia: aqui abriria o app completo.'); };";
const SEM_AUTO = 'pararAuto(true); agendarAuto = function(){}; render();';
const RECEBER = "pararAuto(true); TELA = { nome:'receber', form:{ itens:[{ familia:'F1', nome:'Família Exemplo 01', kg:'42' }], busca:'', comunidade:'C1', produto:'Fruto Exemplo', obs:'' } }; render(); document.getElementById('sel-op').value = 'OP-1'; atualizarGuardar();";

/* as medidas que o navegador devolve (vão para o `medidas.json` do prints.py). `ok` só reprova o que o estado promete; os números são a prova */
const cor = sel => "(function(){ var e = document.querySelector('" + sel + "'); if (!e) return null; var s = getComputedStyle(e); return { fundo: s.backgroundColor, letra: s.color, alt: Math.round(e.getBoundingClientRect().height) }; })()";
const MED_INICIO = "var q = function(i){ var e = document.getElementById(i); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : null; }; var t = document.getElementById('tarja-teste');" +
  " return { ok: true, largura: innerWidth, alturaJanela: innerHeight, tarjaAltura: t && !t.hidden ? Math.round(t.getBoundingClientRect().height) : 0, topoLerQR: q('btn-lerqr'), topoReceber: q('btn-receber'), fimDosGestos: (function(){ var e = document.getElementById('btn-fechar'); return e ? Math.round(e.getBoundingClientRect().bottom + scrollY) : null; })()," +
  " topoGalpao: (function(){ var e = document.getElementById('regua') || document.getElementById('b2'); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : null; })(), sincronizar: " + cor('#btn-enviar') + ", estado: (document.getElementById('sync-estado') || {}).innerText || null," +
  " receber: " + cor('#btn-receber') + ", abrir: " + cor('#btn-abrir') + ", pilula: (document.getElementById('pill-retrato') || {}).innerText || null, pilulaCor: " + cor('#pill-retrato') + "," +
  " rolagem: Math.round(scrollY), grupoPreso: (function(){ var g = document.getElementById('sync-grupo'), e = document.getElementById('sync-estado'), b = document.getElementById('btn-enviar'); if (!e || !b) return null; var re = e.getBoundingClientRect(), rb = b.getBoundingClientRect(); return { temGrupo: !!g, estadoTopo: Math.round(re.top), estadoVisivel: re.top >= 0 && re.bottom <= innerHeight, botaoTopo: Math.round(rb.top), botaoVisivel: rb.top >= 0 && rb.bottom <= innerHeight, altura: g ? Math.round(g.getBoundingClientRect().height) : null }; })() };";
const MED_ESCOLHA = "var ef = document.querySelector('[data-enviar-fila]'); window.__enviar = ef ? { fundo: getComputedStyle(ef).backgroundColor, letra: getComputedStyle(ef).color, texto: ef.innerText } : null; var t = document.getElementById('tarja-teste'); var r = document.getElementById('rodape-escolha'), s = document.getElementById('link-sair-aparelho');" +
  " return { ok: true, largura: innerWidth, tarjaAltura: t && !t.hidden ? Math.round(t.getBoundingClientRect().height) : 0, tarjaTexto: t && !t.hidden ? t.innerText : null, portaGalpao: " + cor('#porta-galpao') + ", portaCompleto: " + cor('#porta-completo') + "," +
  " enviarFila: window.__enviar, lembrado: (document.getElementById('esc-lembrado') || {}).innerText || null, rodape: r ? r.innerText.replace(/\\s+/g, ' ').trim() : null, rodapeAltura: r ? Math.round(r.getBoundingClientRect().height) : null, sairAbaixo: r && s ? Math.round(s.getBoundingClientRect().top - r.getBoundingClientRect().bottom) : null };";
const MED_AVISO = "var t = document.getElementById('toast'), d = document.getElementById('toast-denovo'), f = document.getElementById('toast-fechar');" +
  " return { ok: true, largura: innerWidth, aviso: t.innerText.replace(/\\s+/g, ' ').trim(), avisoAltura: Math.round(t.getBoundingClientRect().height), tentarDeNovo: " + cor('#toast-denovo') + ", fechar: " + cor('#toast-fechar') + ", guardar: " + cor('#btn-guardar') + " };";
const MED_BOTAO = id => "return { ok: true, largura: innerWidth, botao: " + cor('#' + id) + ", texto: (document.getElementById('" + id + "') || {}).innerText || null };";

/* estado → { loja, sinal, escolha, hash, depois, espera, mede, dobra (true = também o print da 1ª tela, sem rolar) } */
const ESTADOS = {
  'inicio':            { loja: PRONTO, sinal: true, depois: SEM_AUTO, espera: 'Ler QR', mede: MED_INICIO, dobra: true },
  'inicio-sem-sinal':  { loja: PRONTO, sinal: false, espera: 'Ler QR', mede: MED_INICIO, dobra: true },
  'inicio-nada':       { loja: LIMPO, sinal: true, depois: SEM_AUTO, espera: 'Ler QR', mede: MED_INICIO },
  'inicio-teste':      { loja: PRONTO_TREINO, sinal: true, depois: SEM_AUTO, espera: 'Ler QR', mede: MED_INICIO, dobra: true },
  /* crítica r1 (30/11) · dados de 7 h atrás (pílula âmbar) e o print ROLADO 700 px (o grupo preso: a contagem segue à vista) */
  'inicio-7h':         { loja: PRONTO_7H, sinal: true, depois: SEM_AUTO, espera: 'antigos', mede: MED_INICIO, dobra: true, rola: 700 },
  'inicio-teste-7h':   { loja: PRONTO_TREINO_7H, sinal: true, depois: SEM_AUTO, espera: 'antigos', mede: MED_INICIO, dobra: true, rola: 700 },
  'escolha':           { loja: PRONTO, sinal: true, escolha: true, espera: 'Escolha por onde abrir', mede: MED_ESCOLHA },
  'escolha-lembra':    { loja: Object.assign({}, PRONTO, { modo: 'completo' }), sinal: true, escolha: true, espera: 'Escolha por onde abrir', mede: MED_ESCOLHA },
  'escolha-teste':     { loja: PRONTO_TREINO, sinal: true, escolha: true, espera: 'Escolha por onde abrir', mede: MED_ESCOLHA },
  'nao-guardou':       { loja: PRONTO, sinal: false, depois: RECEBER + " Storage.prototype.setItem = function(){ throw new Error('cota'); }; guardar();", espera: 'NÃO guardou', mede: MED_AVISO, dobra: true },
  'receber':           { loja: PRONTO, sinal: false, depois: RECEBER, espera: 'Guardar no aparelho', mede: MED_BOTAO('btn-guardar') },
  'ficha':             { loja: PRONTO, sinal: false, depois: "abrirFicha('" + ORG + "', '" + LOTE + "', 'inicio');", espera: 'Usar num Abrir', mede: MED_BOTAO('btn-usar-abrir') },
  'pronto':            { loja: Object.assign({}, NOVO, MARCA), sinal: true, hash: VOLTA, depois: PARA_PREP + " ligarPreparo_ = function(){}; TELA = { nome:'inicio', form:null }; render();", espera: 'Aparelho pronto', mede: MED_BOTAO('prep-comecar') },
  'lista':             { loja: Object.assign({}, lista(ORGS), { estoque_offline_v1: JSON.stringify({ fila: [], cadastros: {}, operador: {} }) }), sinal: true, espera: 'Continuar', mede: MED_BOTAO('btn-abrir-geral') }
};
fs.mkdirSync(path.join(saida, 'ROTEIROS'), { recursive: true });
const linhas = [];
Object.keys(ESTADOS).forEach(nome => {
  const e = ESTADOS[nome];
  const antes = '<script>/* bancada da prévia r5 · estado «' + nome + '» · fixture sintética */\n' +
    'try { localStorage.clear(); sessionStorage.clear(); } catch (x) {}\n' +
    (e.escolha ? '' : 'try { sessionStorage.setItem("modo", "galpao"); } catch (x) {}\n') +
    'var __loja = ' + JSON.stringify(e.loja) + '; Object.keys(__loja).forEach(function(k){ (k === "lu_prep_v1" ? sessionStorage : localStorage).setItem(k, __loja[k]); });\n' +
    'try { Object.defineProperty(navigator, "onLine", { get: function(){ return ' + (e.sinal ? 'true' : 'false') + '; }, configurable: true }); } catch (x) {}\n' +
    'try { Object.defineProperty(navigator, "serviceWorker", { get: function(){ return { register: function(){ return Promise.resolve({ scope: location.href }); } }; }, configurable: true }); } catch (x) {}\n' +
    (e.hash ? 'try { history.replaceState(null, "", location.pathname + ' + JSON.stringify(e.hash) + '); } catch (x) { location.hash = ' + JSON.stringify(e.hash) + '; }\n' : '') + '\n</script>';
  const depois = '<script>/* bancada da prévia r5: nenhuma prévia vai à rede */\n' + TRAVA + '\nsetTimeout(function(){ ' + (e.depois || '') + ' }, 50);\n</script>';
  fs.writeFileSync(path.join(saida, nome + '.html'), index.replace(MAIN, () => MAIN + '\n' + antes).replace('</body>', () => depois + '\n</body>').replace('<link rel="manifest" href="manifest.webmanifest">', ''));
  const passo = (larg, alt, inteira) => ({ nome: nome + (inteira ? '' : '-1a-tela'), largura: larg, altura: alt, tema: 'light', espera: 0.8, espera_texto: e.espera, pagina_inteira: inteira, verifica: e.mede, tolera_erros: true });
  const passos = [passo(375, 667, true), passo(768, 1024, true)];
  if (e.dobra) passos.push(passo(375, 667, false), passo(768, 1024, false));
  if (e.rola) [[375, 667], [768, 1024]].forEach(d => passos.push(Object.assign(passo(d[0], d[1], false), { nome: nome + '-rolado', js: 'window.scrollTo(0, ' + e.rola + ')' })));
  fs.writeFileSync(path.join(saida, 'ROTEIROS', nome + '.json'), JSON.stringify(passos, null, 1));
  linhas.push(nome + '.html\t' + e.espera);
});
console.log('🟢 ' + Object.keys(ESTADOS).length + ' estados em ' + path.resolve(saida) + ' (roteiros do prints.py em ROTEIROS/)\n' + linhas.join('\n'));
