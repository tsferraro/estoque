/* PRÉVIA PARA PRINT · c53 (B1 · B2 · B3 · consertos r1) — gera uma página por ESTADO de tela, com a `unica/index.html` REAL e fixture SINTÉTICA.
 *
 *   node scripts/previa-c53.js <pasta-de-saída>        (a pasta fica FORA do repositório; nada aqui é dado real)
 *
 * Cada arquivo é a página de verdade + dois <script> de bancada: um ANTES do script da página (semeia o que o aparelho «já guardou», liga ou desliga o
 * sinal, põe uma câmera de mentira) e um DEPOIS (leva a tela ao estado e trava as idas à rede: nenhuma prévia navega para o Google).
 * A saída lista, por arquivo, o texto que o fotógrafo deve esperar (`prints.py --espera-texto`). `medida-inicio.html` traz, embaixo da tela, a tabela dos
 * alvos de toque do Início medidos no navegador (`getBoundingClientRect`): é a prova do «maior alvo a 360 px». */
const fs = require('fs'), path = require('path');
const REPO = path.resolve(__dirname, '..');
const saida = process.argv[2];
if (!saida) { console.error('uso: node scripts/previa-c53.js <pasta-de-saída>'); process.exit(2); }
const index = fs.readFileSync(path.join(REPO, 'unica/index.html'), 'utf8');
const MAIN = '<main class="cartao" id="app"></main>';
if (index.split(MAIN).length !== 2 || index.split('</body>').length !== 2) { console.error('🔴 a página mudou de forma: não achei os pontos de encaixe'); process.exit(1); }

const ORG = 'org-exemplo', LOTE = 'SEC-20261101-001';
const ORGS = [{ id: ORG, nome: 'Cooperativa Exemplo', grupo: 'producao' }, { id: 'org-exemplo-2', nome: 'Associação Exemplo', grupo: 'producao' }, { id: 'org-exemplo-3', nome: 'Demonstração Exemplo', grupo: 'demonstracao' }];
const hoje = new Date().toISOString();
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
const db = (comCad, extra) => ({ estoque_offline_v1: JSON.stringify(Object.assign({ fila: FILA, cadastros: comCad ? { [ORG]: CAD } : {}, operador: {}, orgOffline: ORG, recebidas: [ORG] }, extra || {})) });
const PRONTO = Object.assign({}, lista([ORGS[0]]), db(true)), NOVO = Object.assign({}, lista([ORGS[0]]), db(false, { fila: [FILA[0]] }));
/* c56 (H10-1031 · H10-1030): a escolha «Galpão/Campo × App completo» e a tarja «Teste». A organização de treino está como «producao»: só o nome a entrega */
const TREINO = { id: 'org-exemplo-treino', nome: 'Cooperativa Exemplo · Teste', grupo: 'producao' };
const PRONTO_TREINO = Object.assign({}, lista([TREINO]), { estoque_offline_v1: JSON.stringify({ fila: FILA.map(i => Object.assign({}, i, { org: TREINO.id })), cadastros: { [TREINO.id]: CAD }, operador: {}, orgOffline: TREINO.id, recebidas: [TREINO.id] }) });
const MARCA = { lu_prep_v1: JSON.stringify({ org: ORG, fase: 'pediu', em: hoje }) };
const VOLTA = '#r=' + b64url(JSON.stringify({ org: ORG, quando: hoje, resultados: [], cadastros: CAD }));
const VOLTA_VAZIA = '#r=' + b64url(JSON.stringify({ org: ORG, quando: hoje, resultados: [], cadastros: Object.assign({}, CAD, { familias: [] }) }));
/* a preparação parada no estado pedido (a foto não pode pegar a contagem andando nem a tela trocando sozinha) */
const PARA_PREP = "prepPararConta_(); prepContar_ = function(){}; PREP_LENTO_MS = 1e9; clearTimeout(ligarPreparo_._t);";
const TRAVA = "enviar = function(){}; irAoPorteiro = function(){}; abrirAppCompleto_ = function(){ toast('Prévia: aqui abriria o app completo.'); };";
const CAMERA_OK = "navigator.mediaDevices.getUserMedia = function(){ var c = document.createElement('canvas'); c.width = 720; c.height = 960; var x = c.getContext('2d'); x.fillStyle = '#6B5B45'; x.fillRect(0, 0, 720, 960); x.fillStyle = '#F4F1EA'; x.fillRect(150, 300, 420, 420); x.fillStyle = '#111'; for (var i = 0; i < 12; i++) for (var j = 0; j < 12; j++) if ((i * 7 + j * 5 + i * j) % 3 === 0 || (i < 3 && j < 3) || (i < 3 && j > 8) || (i > 8 && j < 3)) x.fillRect(180 + i * 30, 330 + j * 30, 30, 30); return Promise.resolve(c.captureStream(1)); }; window.BarcodeDetector = function(){ this.detect = function(){ return Promise.resolve([]); }; }; window.BarcodeDetector.getSupportedFormats = function(){ return Promise.resolve(['qr_code']); };";
const CAMERA_NEGADA = "navigator.mediaDevices.getUserMedia = function(){ var e = new Error('negada'); e.name = 'NotAllowedError'; return Promise.reject(e); };";
const MEDIDA = "setTimeout(function(){ var bs = [].slice.call(document.querySelectorAll('#app button, #app select')).map(function(b){ var r = b.getBoundingClientRect(); return { n:(b.id || b.className) + ' · ' + (b.innerText || '').trim().replace(/\\s+/g, ' ').slice(0, 28), w:Math.round(r.width), h:Math.round(r.height), a:Math.round(r.width * r.height) }; }).filter(function(x){ return x.a > 0; }).sort(function(a, b){ return b.a - a.a; }); var d = document.createElement('div'); d.id = 'medida'; d.style.cssText = 'max-width:460px;margin:16px auto;font:13px/1.5 ui-monospace,Menlo,monospace;background:#fff;border:2px solid #0E2A47;border-radius:12px;padding:12px'; d.innerHTML = '<b>Alvos de toque do Início · largura da janela ' + innerWidth + ' px</b><br>maior alvo: <b id=\"maior\">' + bs[0].n + '</b><table style=\"width:100%;border-collapse:collapse;margin-top:6px\">' + bs.map(function(x){ return '<tr><td>' + x.n + '</td><td style=\"text-align:right\">' + x.w + ' × ' + x.h + '</td><td style=\"text-align:right\">' + x.a + ' px²</td></tr>'; }).join('') + '</table>'; document.body.appendChild(d); }, 300);";

/* estado → { loja, sinal, hash, antes (JS antes da página), depois (JS depois), espera (texto que aparece quando a tela está pronta) } */
const ESTADOS = {
  'inicio':          { loja: PRONTO, sinal: false, espera: 'Ler QR' },
  /* c56 · `escolha: true` = a aba ainda NÃO escolheu por onde entrar (as outras prévias nascem com a aba no Galpão/Campo, como depois do toque) */
  'escolha':         { loja: PRONTO, sinal: true, escolha: true, espera: 'Escolha por onde abrir' },
  'escolha-sem-sinal': { loja: PRONTO, sinal: false, escolha: true, espera: 'sem rede' },
  'escolha-teste':   { loja: PRONTO_TREINO, sinal: true, escolha: true, espera: 'treino, não vale para a oficial' },
  'inicio-teste':    { loja: PRONTO_TREINO, sinal: true, depois: 'pararAuto(true); agendarAuto = function(){};', espera: 'treino, não vale para a oficial' },
  'receber-teste':   { loja: PRONTO_TREINO, sinal: true, depois: "pararAuto(true); TELA = { nome:'receber', form:{ itens:[], busca:'' } }; render();", espera: 'treino, não vale para a oficial' },
  'abrindo-teste':   { loja: PRONTO_TREINO, sinal: true, escolha: true, depois: "TELA = { nome:'abrindo', org:'" + TREINO.id + "', de:'escolha' }; render();", espera: 'Abrindo' },
  'medida-inicio':   { loja: PRONTO, sinal: false, depois: MEDIDA, espera: 'maior alvo' },
  'qr-camera':       { loja: PRONTO, sinal: false, antes: CAMERA_OK, depois: 'abrirLeitor();', espera: 'Aponte para o QR da etiqueta.' },
  'qr-ficha':        { loja: PRONTO, sinal: false, antes: CAMERA_OK, depois: "abrirLeitor(); abrirFicha('" + ORG + "', '" + LOTE + "', 'leitor');", espera: 'Ler outro' },
  'qr-sem-camera':   { loja: PRONTO, sinal: false, antes: CAMERA_NEGADA, depois: 'abrirLeitor();', espera: 'A câmera está bloqueada' },
  'qr-digitar-erro': { loja: PRONTO, sinal: false, antes: CAMERA_OK, depois: "abrirLeitor(); setTimeout(function(){ TELA.digitar = true; TELA.cod = 'REC-2026'; TELA.codErro = true; render(); }, 400);", espera: 'Isso não parece um código de lote' },
  /* r1 · a preparação: a contagem de 5 s com «Agora não» · «abrindo a página da planilha…» · a mesma espera depois de 10 s · pronto · cadastros incompletos */
  'preparando':      { loja: NOVO, sinal: true, depois: PARA_PREP, espera: 'Buscando na planilha em' },
  'saindo':          { loja: NOVO, sinal: true, depois: PARA_PREP + ' prepararAgora_(orgAtual());', espera: 'abrindo a página da planilha' },
  'saindo-lento':    { loja: NOVO, sinal: true, depois: PARA_PREP + ' prepararAgora_(orgAtual()); PREP_LENTO = true; render();', espera: 'Está demorando' },
  'pronto':          { loja: Object.assign({}, NOVO, MARCA), sinal: true, hash: VOLTA, depois: PARA_PREP + " ligarPreparo_ = function(){}; TELA = { nome:'inicio', form:null }; render();", espera: 'Aparelho pronto' },
  'vazio':           { loja: Object.assign({}, NOVO, MARCA), sinal: true, hash: VOLTA_VAZIA, depois: PARA_PREP + " ligarPreparo_ = function(){}; TELA = { nome:'inicio', form:null }; render();", espera: 'Os cadastros chegaram incompletos' },
  'sem-sinal':       { loja: NOVO, sinal: false, espera: 'Falta sinal para preparar este aparelho' },
  'nao-deu':         { loja: Object.assign({}, NOVO, MARCA), sinal: true, espera: 'Não deu para preparar agora' },
  'lista':           { loja: Object.assign({}, lista(ORGS), { estoque_offline_v1: JSON.stringify({ fila: [], cadastros: {}, operador: {} }) }), sinal: true, espera: 'Continuar' },
  'entrar':          { loja: {}, sinal: true, espera: 'Entre com a sua conta Google' }
};
fs.mkdirSync(saida, { recursive: true });
const linhas = [];
Object.keys(ESTADOS).forEach(nome => {
  const e = ESTADOS[nome];
  const antes = '<script>/* bancada da prévia c53 · estado «' + nome + '» · fixture sintética */\n' +
    'try { localStorage.clear(); sessionStorage.clear(); } catch (x) {}\n' +
    (e.escolha ? '' : 'try { sessionStorage.setItem("modo", "galpao"); } catch (x) {}\n') +
    'var __loja = ' + JSON.stringify(e.loja) + '; Object.keys(__loja).forEach(function(k){ (k === "lu_prep_v1" ? sessionStorage : localStorage).setItem(k, __loja[k]); });\n' +
    'try { Object.defineProperty(navigator, "onLine", { get: function(){ return ' + (e.sinal ? 'true' : 'false') + '; }, configurable: true }); } catch (x) {}\n' +
    'try { Object.defineProperty(navigator, "serviceWorker", { get: function(){ return { register: function(){ return Promise.resolve({ scope: location.href }); } }; }, configurable: true }); } catch (x) {}\n' +
    'if (!navigator.mediaDevices) { try { Object.defineProperty(navigator, "mediaDevices", { value: {}, configurable: true }); } catch (x) {} }\n' +
    (e.hash ? 'try { history.replaceState(null, "", location.pathname + ' + JSON.stringify(e.hash) + '); } catch (x) { location.hash = ' + JSON.stringify(e.hash) + '; }\n' : '') +
    (e.antes || '') + '\n</script>';
  const depois = '<script>/* bancada da prévia c53: nenhuma prévia vai à rede */\n' + TRAVA + '\nsetTimeout(function(){ ' + (e.depois || '') + ' }, 50);\n</script>';
  const html = index.replace(MAIN, () => MAIN + '\n' + antes).replace('</body>', () => depois + '\n</body>').replace('<link rel="manifest" href="manifest.webmanifest">', '');
  fs.writeFileSync(path.join(saida, nome + '.html'), html);
  linhas.push(nome + '.html\t' + e.espera);
});
/* a galeria: todos os estados lado a lado, em moldura de celular de 360 px (para UMA foto a 1440) */
fs.writeFileSync(path.join(saida, 'todas.html'), '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Prévia c53 · lançadora</title>' +
  '<style>body{margin:0;padding:24px;background:#E9ECF1;font-family:Ubuntu,-apple-system,"Segoe UI",sans-serif;color:#0E2A47}h1{font-size:20px;margin:0 0 16px}.g{display:flex;flex-wrap:wrap;gap:24px}figure{margin:0}figcaption{font-size:14px;font-weight:700;margin:0 0 6px}iframe{width:360px;height:760px;border:0;border-radius:18px;background:#fff;box-shadow:0 2px 18px rgba(14,42,71,.18)}</style>' +
  '<h1>Lançadora · c53 · estados a 360 px (fixture sintética)</h1><div class="g">' + Object.keys(ESTADOS).filter(n => n !== 'medida-inicio').map(n => '<figure><figcaption>' + n + '</figcaption><iframe src="' + n + '.html" title="' + n + '"></iframe></figure>').join('') + '</div></html>');
fs.writeFileSync(path.join(saida, 'ESPERAS.tsv'), linhas.join('\n') + '\n');
console.log('🟢 ' + Object.keys(ESTADOS).length + ' estados + todas.html em ' + path.resolve(saida) + '\n\narquivo\tespera-texto\n' + linhas.join('\n'));
