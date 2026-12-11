/* PRÉVIA PARA PRINT · H10-1031 · R5 · a porta dupla da entrada do SGO (02/12/2026): a tela da escolha «Galpão/Campo × App completo» nos estados
 * normal · aparelho que lembra (Galpão/Campo e App completo) · organização de Teste · sem sinal · com lançamento esperando envio (a escolha «Enviar e abrir o App completo» /
 * «Abrir sem enviar» na própria porta) · fila sem sinal · fila na organização de Teste (o estado mais apertado da 1ª tela).
 *
 *   node scripts/previa-porta-sgo.js <pasta-de-saída> [outro-index.html]
 *
 * Sem o 2º argumento usa a `unica/index.html` do repositório (o DEPOIS). Para o ANTES, o arquivo vem do commit, nunca reconstruído:
 *   git show abe2cc8:unica/index.html > "$TMPDIR/antes-index.html" && node scripts/previa-porta-sgo.js "$TMPDIR/porta-antes" "$TMPDIR/antes-index.html"
 * Cada arquivo é a página de verdade + dois <script> de bancada (o mesmo desenho da `previa-r5.js`): um ANTES do script da página (semeia o aparelho, liga ou
 * desliga o sinal, diz que aparelho é) e um DEPOIS (trava as idas à rede). Fixture SINTÉTICA: nada aqui é dado real.
 * O APARELHO: o Chrome sem cabeça tem sempre mouse; a bancada responde à pergunta «tem ponteiro fino que paira?» pela largura da janela (≥ 1024 px = computador,
 * abaixo = toque), para o print de 390 px sair como no celular («Sugerido neste celular») e o de 1440 px como no computador («Sugerido neste computador»).
 * Grava também `ROTEIROS/<estado>.json` (passos do `prints.py` da skill webapp-mandu: 390 e 1440 px, tema claro, a página inteira e a 1ª tela, com o texto esperado
 * e as medidas do navegador: selo, rótulos e cores dos botões, pílulas, alvos de toque, fontes usadas, sobra horizontal). O estado normal sai também a 768 px (tablet).
 * r1 (crítica de 02/12/2026) · DUAS TRAVAS NOVAS no `ok` de cada print:
 *   · `fontesForaDaEscala` tem de vir vazio. A sonda é a de `scripts/sonda-porta.js` e lê TODO texto à vista da porta, a caixa da fila inclusive (a da 1ª rodada pulava a caixa e
 *     deixou passar 15 e 17 px; o `teste-sonda-porta.js` roda a mesma sonda no Node e prova o vermelho sobre o `96efe38`);
 *   · `botoesNa1aTela`: no print da 1ª tela do computador (largura ≥ 1080 px e janela de até 900 px de altura) os botões das duas portas, e o «Abrir sem enviar» quando existe,
 *     acabam DENTRO da janela. No print de página inteira a janela tem a altura da página e a trava não se aplica (`null`).
 * Fotografar (fora do sandbox, o Chrome sem cabeça):
 *   for e in $(ls <pasta>/ROTEIROS | sed 's/.json//'); do python3 <skill>/scripts/prints.py <pasta>/$e.html <saida>/$e <pasta>/ROTEIROS/$e.json; done */
const fs = require('fs'), path = require('path');
const { SONDA_FONTES } = require('./sonda-porta.js');
const REPO = path.resolve(__dirname, '..');
const saida = process.argv[2], outro = process.argv[3];
if (!saida) { console.error('uso: node scripts/previa-porta-sgo.js <pasta-de-saída> [outro-index.html]'); process.exit(2); }
const index = fs.readFileSync(outro ? path.resolve(outro) : path.join(REPO, 'unica/index.html'), 'utf8');
const MAIN = '<main class="cartao" id="app"></main>';
if (index.split(MAIN).length !== 2 || index.split('</body>').length !== 2) { console.error('🔴 a página mudou de forma: não achei os pontos de encaixe'); process.exit(1); }

const ORG = 'org-exemplo', hoje = new Date().toISOString();
const COOP = { id: ORG, nome: 'Cooperativa Exemplo', grupo: 'producao' }, TREINO = { id: 'org-exemplo-treino', nome: 'Cooperativa Exemplo · Teste', grupo: 'producao' };
const CAD = { etapas: [{ id: 'SEC', nome: 'Secagem', tipo: 'Beneficiamento', cad: [] }, { id: 'QUE', nome: 'Quebra', tipo: 'Beneficiamento', cad: [] }], ord: { REC: 1, SEC: 2, QUE: 3 }, operadores: [['OP-1', 'Pessoa Exemplo']], geradoEm: hoje, fuso: 'America/Sao_Paulo',
  comunidades: [['C1', 'Comunidade Exemplo 1']], familias: [['F1', 'Família Exemplo 01', 'C1'], ['F2', 'Família Exemplo 02', 'C1']], materias: [['Fruto Exemplo', 'Cadeia Exemplo']], lotes: [], fichas: {} };
/* H10-1128 (11/12) · o aparelho com DUAS organizações (o computador da equipe): a escolha da organização na 1ª vista da porta. `aparelhoDuas` semeia as duas, a 1ª escolhida */
const OUTRA = { id: 'org-outra', nome: 'Associação Exemplo do Rio', grupo: 'producao' };
const aparelhoDuas = () => ({ lu_lista_porteiro_v1: JSON.stringify({ orgs: [COOP, OUTRA], em: hoje, quem: 'equipe' }),
  estoque_offline_v1: JSON.stringify({ fila: [], cadastros: { [COOP.id]: CAD, [OUTRA.id]: CAD }, operador: {}, orgOffline: COOP.id, recebidas: [COOP.id, OUTRA.id] }) });
const TROCA = "var s = document.getElementById('esc-org'); if (s) { s.value = 'org-outra'; s.dispatchEvent(new Event('change')); }";
const ESPERANDO = { token: 'p-1', tipo: 'receber', org: ORG, estado: 'guardado', quando: hoje, payload: { produto: 'Fruto Exemplo', comunidadeNome: 'Comunidade Exemplo 1', itens: [{ familia: 'F1', kg: 42 }] } };
const aparelho = (org, fila, extra) => Object.assign({ lu_lista_porteiro_v1: JSON.stringify({ orgs: [org], em: hoje, quem: 'org' }),
  estoque_offline_v1: JSON.stringify({ fila: (fila || []).map(i => Object.assign({}, i, { org: org.id })), cadastros: { [org.id]: CAD }, operador: {}, orgOffline: org.id, recebidas: [org.id] }) }, extra || {});
const TRAVA = "enviar = function(){}; irAoPorteiro = function(){}; abrirAppCompleto_ = function(){ toast('Prévia: aqui abriria o app completo.'); };";

/* as medidas que o navegador devolve (vão para o `medidas.json` do prints.py). `ok` reprova só o que a tela promete em todo estado: as duas portas, nada sobrando para o lado,
   nenhum alvo de toque abaixo do piso (48 px no celular, 44 px acima de 768 px); o resto são números para quem lê o print */
const MEDE = "var q = function(s){ return document.querySelector(s); }, T = function(s){ var e = q(s); return e ? e.innerText.replace(/\\s+/g, ' ').trim() : null; };" +
  " var cs = function(s){ var e = q(s); if (!e) return null; var c = getComputedStyle(e), r = e.getBoundingClientRect(); return { fundo: c.backgroundColor, letra: c.color, fonte: c.fontSize, larg: Math.round(r.width), alt: Math.round(r.height), topo: Math.round(r.top + scrollY), fim: Math.round(r.bottom + scrollY) }; };" +
  " " + SONDA_FONTES +
  " var piso = innerWidth < 768 ? 48 : 44, alvos = [].map.call(document.querySelectorAll('#porta-sgo a, #porta-sgo button, #porta-sgo label'), function(e){ var r = e.getBoundingClientRect(); return { quem: e.id || e.className, alt: Math.round(r.height), larg: Math.round(r.width) }; }).filter(function(a){ return a.alt > 0; });" +
  " var baixos = alvos.filter(function(a){ return a.alt < piso; }), selo = q('.pe-selo'), sp = selo ? selo.closest('section') : null, t = document.getElementById('tarja-teste'), sobra = document.documentElement.scrollWidth - innerWidth, cena = q('#esc-cena'), lem = document.getElementById('esc-lembrar');" +
  " var fimDe = function(s){ var e = q(s); return e ? Math.round(e.getBoundingClientRect().bottom + scrollY) : null; }, dobra = { galpao: fimDe('#porta-galpao'), completo: fimDe('#porta-completo'), semEnviar: fimDe('#porta-completo-sem-enviar'), janela: innerHeight }," +
  " mede1a = innerWidth >= 1080 && innerHeight <= 900, barraJunta = (function(){ var a = q('.pe-quem'), b = q('#esc-org-linha'); if (!a || !b) return true; var rg = document.createRange(); rg.selectNodeContents(a); var ra = rg.getBoundingClientRect(), rb = b.getBoundingClientRect(); return (rb.top >= ra.bottom - 1 || ra.top >= rb.bottom - 1) || Math.round(ra.right) <= Math.round(rb.left); })(), na1a = [dobra.galpao, dobra.completo, dobra.semEnviar].every(function(v){ return v === null || v <= innerHeight; }), bcomp = q('#porta-completo'), raiz = q('#porta-sgo');" +
  " return { ok: !!q('#porta-galpao') && !!q('#porta-completo') && sobra <= 0 && !baixos.length && !fontesFora.length && (!mede1a || na1a) && barraJunta, barraSemSobrepor: barraJunta, largura: innerWidth, alturaJanela: innerHeight, alturaPagina: document.documentElement.scrollHeight, sobraHorizontal: sobra, fundoDaPagina: getComputedStyle(document.body).backgroundColor," +
  " barra: cs('#esc-barra'), app: T('.pe-quem strong'), organizacao: T('#esc-nome'), portal: T('#link-hub'), sair: T('#link-sair-aparelho'), pergunta: T('#esc-pergunta'), perguntaFonte: (cs('#esc-pergunta') || {}).fonte, frase: (cena && cena.offsetHeight) ? T('#esc-sub') : null," +
  " cena: cena && cena.offsetHeight ? { larg: cena.offsetWidth, alt: cena.offsetHeight } : null, selo: selo ? selo.innerText.trim() : null, seloNaPorta: sp ? sp.id : null," +
  " portaGalpao: cs('#sec-porta-galpao'), botaoGalpao: cs('#porta-galpao'), rotuloGalpao: T('#porta-galpao'), pilulaGalpao: T('#porta-galpao-rede')," +
  " portaCompleto: cs('#sec-porta-completo'), botaoCompleto: cs('#porta-completo'), rotuloCompleto: T('#porta-completo'), pilulaCompleto: T('#porta-completo-rede'), botaoCompletoDesligado: bcomp ? bcomp.getAttribute('aria-disabled') === 'true' : null, semEnviar: T('#porta-completo-sem-enviar'), notaSemEnviar: T('#porta-completo-nota'), estadoDaPorta: raiz ? raiz.className : null," +
  " lembrarMarcado: lem ? lem.checked : null, lembrado: T('#esc-lembrado'), ajudaLembrar: T('#esc-lembrar-txt'), trocarDepois: T('#esc-trocar-txt'), semInternet: T('#esc-sem-internet'), fila: T('#fila-esperando'), enviarFila: cs('[data-enviar-fila]'), rodape: T('#rodape-escolha')," +
  " tarjaAltura: t && !t.hidden ? Math.round(t.getBoundingClientRect().height) : 0, tarjaTexto: t && !t.hidden ? t.innerText.trim() : null, fontesUsadas: Object.keys(fontes).sort(), fontesForaDaEscala: fontesFora, botoesNa1aTela: mede1a ? na1a : null, fimDosBotoes: dobra, pisoDeToque: piso, alvosAbaixoDoPiso: baixos, menorAlvo: alvos.length ? Math.min.apply(null, alvos.map(function(a){ return a.alt; })) : null };";

/* estado → { loja, sinal, espera (texto que tem de estar na tela), tablet (true = também o print de 768 px) } */
const ESTADOS = {
  'porta':                 { loja: aparelho(COOP), sinal: true, espera: 'Por onde você entra hoje?', tablet: true },
  'porta-lembra':          { loja: aparelho(COOP, [], { modo: 'galpao' }), sinal: true, espera: 'Continuar no Galpão/Campo' },
  'porta-lembra-completo': { loja: aparelho(COOP, [], { modo: 'completo' }), sinal: true, espera: 'Continuar no App completo' },
  'porta-teste':           { loja: aparelho(TREINO), sinal: true, espera: 'treino, não vale para a oficial' },
  'porta-sem-sinal':       { loja: aparelho(COOP), sinal: false, espera: 'Sem internet agora' },
  'porta-fila':            { loja: aparelho(COOP, [ESPERANDO]), sinal: true, espera: 'Enviar e abrir o App completo' },
  'porta-fila-sem-sinal':  { loja: aparelho(COOP, [ESPERANDO]), sinal: false, espera: 'Abre quando a internet voltar' },
  'porta-fila-teste':      { loja: aparelho(TREINO, [ESPERANDO]), sinal: true, espera: 'Abrir sem enviar' },
  /* H10-1128 · 1ª vista no celular (390), no tablet em pé (768) e deitado (1024, crítica B r1 M1: a barra não pode sobrepor «Operação» ao seletor — trava `barraSemSobrepor`) e no computador (1280 × 800), antes e depois de escolher a 2ª organização no seletor; mais a página inteira no celular */
  'porta-duas-orgs':       { loja: aparelhoDuas(), sinal: true, espera: 'Por onde você entra hoje?',
    passos: p => [p(390, 844, false), p(1280, 800, false), p(390, 844, true), Object.assign(p(768, 1024, false), { nome: 'porta-duas-orgs-768' }), Object.assign(p(1024, 768, false), { nome: 'porta-duas-orgs-1024' }), Object.assign(p(390, 844, false), { nome: 'porta-duas-orgs-trocou-1a-tela', js: TROCA, espera_texto: 'Associação Exemplo do Rio' }),
      Object.assign(p(1280, 800, false), { nome: 'porta-duas-orgs-trocou-1a-tela', js: TROCA, espera_texto: 'Associação Exemplo do Rio' })] }
};
fs.mkdirSync(path.join(saida, 'ROTEIROS'), { recursive: true });
const linhas = [];
Object.keys(ESTADOS).forEach(nome => {
  const e = ESTADOS[nome];
  const antes = '<script>/* bancada da prévia da porta · estado «' + nome + '» · fixture sintética */\n' +
    'try { localStorage.clear(); sessionStorage.clear(); } catch (x) {}\n' +
    'var __loja = ' + JSON.stringify(e.loja) + '; Object.keys(__loja).forEach(function(k){ localStorage.setItem(k, __loja[k]); });\n' +
    'try { Object.defineProperty(navigator, "onLine", { get: function(){ return ' + (e.sinal ? 'true' : 'false') + '; }, configurable: true }); } catch (x) {}\n' +
    'try { Object.defineProperty(navigator, "serviceWorker", { get: function(){ return { register: function(){ return Promise.resolve({ scope: location.href }); } }; }, configurable: true }); } catch (x) {}\n' +
    '/* o aparelho: o Chrome sem cabeça tem sempre mouse; aqui 1024 px ou mais = computador, menos = toque */\n' +
    '(function(){ var real = window.matchMedia ? window.matchMedia.bind(window) : null, mouse = innerWidth >= 1024; window.matchMedia = function(q){ if (/hover:\\s*hover/.test(q) && /pointer:\\s*fine/.test(q)) return { matches: mouse, media: q, addEventListener: function(){}, removeEventListener: function(){}, addListener: function(){}, removeListener: function(){} }; return real ? real(q) : { matches: false, media: q, addEventListener: function(){}, removeEventListener: function(){} }; }; })();\n</script>';
  const depois = '<script>/* bancada da prévia da porta: nenhuma prévia vai à rede */\n' + TRAVA + '\n</script>';
  fs.writeFileSync(path.join(saida, nome + '.html'), index.replace(MAIN, () => MAIN + '\n' + antes).replace('</body>', () => depois + '\n</body>').replace('<link rel="manifest" href="manifest.webmanifest">', ''));
  const passo = (larg, alt, inteira) => ({ nome: nome + (inteira ? '' : '-1a-tela'), largura: larg, altura: alt, tema: 'light', espera: 0.8, espera_texto: e.espera, pagina_inteira: inteira, verifica: MEDE, tolera_erros: true });
  const passos = e.passos ? e.passos(passo) : [passo(390, 844, true), passo(1440, 900, true), passo(390, 844, false), passo(1440, 900, false)];
  if (e.tablet) passos.push(passo(768, 1024, true));
  fs.writeFileSync(path.join(saida, 'ROTEIROS', nome + '.json'), JSON.stringify(passos, null, 1));
  linhas.push(nome + '.html\t' + e.espera);
});
console.log('🟢 ' + Object.keys(ESTADOS).length + ' estados em ' + path.resolve(saida) + ' (roteiros do prints.py em ROTEIROS/: 390 e 1440 px, tema claro)\n' + linhas.join('\n'));
