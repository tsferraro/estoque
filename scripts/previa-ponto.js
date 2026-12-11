/* PRÉVIA PARA PRINT · PONTO DE COLETA (H10-1091/1093/1083/1085 · C20, 11/12/2026): as 4 telas do pedido + 2 da r1 (organização SEM pontos: Receber e Início), a 390 px, com cadastros SINTÉTICOS que já trazem os campos novos.
 *
 *   node scripts/previa-ponto.js <pasta-de-saída> [outro-index.html]
 *   for e in receber-ponto inicio-ponto estoque-ponto estoque-ponto-1000-6 aviso-capacidade receber-sem-pontos inicio-sem-pontos; do python3 ~/.claude/skills/webapp-mandu/scripts/prints.py <pasta>/$e.html <saida> <pasta>/ROTEIROS/$e.json; done   (fora do sandbox)
 * O desenho é o da `previa-r5.js`: a página de verdade + um <script> ANTES (semeia o aparelho) e um DEPOIS (leva ao estado e trava as idas à rede). */
const fs = require('fs'), path = require('path');
const REPO = path.resolve(__dirname, '..');
const saida = process.argv[2], outro = process.argv[3];
if (!saida) { console.error('uso: node scripts/previa-ponto.js <pasta-de-saída> [outro-index.html]'); process.exit(2); }
const index = fs.readFileSync(outro ? path.resolve(outro) : path.join(REPO, 'unica/index.html'), 'utf8');
const MAIN = '<main class="cartao" id="app"></main>';
if (index.split(MAIN).length !== 2 || index.split('</body>').length !== 2) { console.error('🔴 a página mudou de forma: não achei os pontos de encaixe'); process.exit(1); }

const ORG = 'org-exemplo', hoje = new Date().toISOString();
const L = (cod, prod, kg, et, dias, ponto) => [cod, prod, 'Cadeia Exemplo', kg, et, 0, dias, ponto == null ? '' : ponto];
const CAD = {
  etapas: [{ id: 'TRA', nome: 'Transporte', tipo: 'Movimentação', cad: [] }, { id: 'SEC', nome: 'Secagem', tipo: 'Beneficiamento', cad: [] }],
  ord: { REC: 1, TRA: 2, SEC: 3 }, operadores: [['OP-1', 'Pessoa Exemplo']], geradoEm: hoje, fuso: 'America/Sao_Paulo',
  comunidades: [['P1', 'Ponto Rio Azul', 1000, 500], ['P2', 'Ponto Igarapé Grande', 2500, 800], ['P3', 'Ponto Vila Nova', null, null], ['P4', 'Ponto Boa Vista', 600, null]],
  familias: [['F1', 'Ana Exemplo', 'P1', ''], ['F2', 'Benedita Exemplo', 'P1', ''], ['F3', 'Carlos Exemplo', 'P2', 'P1'], ['F4', 'Dalva Exemplo', 'P3', 'todas'], ['F5', 'Edson Exemplo', 'P1', ''],
    ['F6', 'Francisca Exemplo', 'P2', ''], ['F7', 'Gilberto Exemplo', 'P1', ''], ['F8', 'Helena Exemplo', 'P4', 'P1; P2']],
  materias: [['Fruto Exemplo', 'Cadeia Exemplo'], ['Semente Exemplo', 'Cadeia Exemplo']], fichas: {},
  lotes: [L('REC-20261205-001', 'Fruto Exemplo', 620, 'REC', 6, 'P1'), L('REC-20261208-002', 'Fruto Exemplo', 310, 'REC', 3, 'P1'), L('REC-20261207-003', 'Semente Exemplo', 1480, 'REC', 4, 'P2'),
    L('REC-20261209-004', 'Fruto Exemplo', 240, 'REC', 2, 'P4'), L('REC-20261201-005', 'Fruto Exemplo', 75, 'REC', 10), L('SEC-20261203-006', 'Fruto Exemplo', 900, 'SEC', 8, 'P1')] };
const FILA = [{ token: 'p-1', tipo: 'receber', org: ORG, estado: 'guardado', quando: hoje, payload: { produto: 'Fruto Exemplo', comunidade: 'P1', comunidadeNome: 'Ponto Rio Azul', pontoEntrega: 'P1', operador: 'OP-1', itens: [{ familia: 'F1', nome: 'Ana Exemplo', kg: 140 }] } },
  { token: 'p-2', tipo: 'receber', org: ORG, estado: 'enviado', codigos: ['REC-20261210-007'], codigo: 'REC-20261210-007', enviadoEm: hoje, quando: hoje, avisos: ['Ponto Rio Azul passou da capacidade: 1.070 kg de 1.000 kg.'],
    payload: { produto: 'Fruto Exemplo', comunidade: 'P1', comunidadeNome: 'Ponto Rio Azul', pontoEntrega: 'P1', itens: [{ familia: 'F2', kg: 90 }] } }];
/* r1 · G1 · a organização em que a comunidade é a ORIGEM (nenhum ponto com capacidade nem mínimo): o recurso não liga, mesmo com `[7]` no lote */
const CAD_SEM = Object.assign({}, CAD, { comunidades: [['C1', 'Água Branca'], ['C2', 'Boa Esperança'], ['C3', 'São Raimundo']], familias: [['F1', 'Ana Exemplo', 'C1', ''], ['F2', 'Benedita Exemplo', 'C2', '']],
  lotes: [L('REC-20261205-001', 'Fruto Exemplo', 900, 'REC', 6, 'C1')] });
const loja = extra => ({ lu_lista_porteiro_v1: JSON.stringify({ orgs: [{ id: ORG, nome: 'Cooperativa Exemplo', grupo: 'producao' }], em: hoje, quem: 'org' }),
  estoque_offline_v1: JSON.stringify(Object.assign({ fila: FILA, cadastros: { [ORG]: CAD }, operador: { [ORG]: 'OP-1' }, orgOffline: ORG, recebidas: [ORG] }, extra || {})) });
const lojaSem = () => ({ lu_lista_porteiro_v1: JSON.stringify({ orgs: [{ id: ORG, nome: 'Cooperativa Exemplo', grupo: 'producao' }], em: hoje, quem: 'org' }),
  estoque_offline_v1: JSON.stringify({ fila: [], cadastros: { [ORG]: CAD_SEM }, operador: { [ORG]: 'OP-1' }, orgOffline: ORG, recebidas: [ORG], pontoDoAparelho: { [ORG]: 'C1' } }) });
const TRAVA = "enviar = function(){}; irAoPorteiro = function(){}; abrirAppCompleto_ = function(){};";
const SEM_AUTO = 'pararAuto(true); agendarAuto = function(){}; ';
const ESTADOS = {
  'receber-ponto':    { loja: loja(), depois: SEM_AUTO + "TELA = { nome:'receber', form:{ itens:[], busca:'', comunidade:'P1', produto:'Fruto Exemplo', obs:'' } }; render();", espera: 'mora em' },
  'inicio-ponto':     { loja: loja({ pontoDoAparelho: { [ORG]: 'P1' } }), depois: SEM_AUTO + "TELA = { nome:'inicio', form:null }; render();", espera: 'Receber em Ponto Rio Azul' },
  'estoque-ponto':    { loja: loja({ pontoDoAparelho: { [ORG]: 'P1' } }), depois: SEM_AUTO + "sess('lu_estoque_aba', 'ponto'); TELA = { nome:'estoque' }; render();", espera: 'Passou da capacidade' },
  /* H10-1116 → H10-1129 · 1.000,6 kg no Ponto Rio Azul (capacidade 1.000): «1.000,6 de 1.000 kg», «100,06 %» e «passou em 0,6 kg» do MESMO número real (antes do 1129: «1.001», «100 %», «1 kg») */
  'estoque-ponto-1000-6': { larguras: [390, 1280], loja: loja({ fila: [], pontoDoAparelho: { [ORG]: 'P1' }, cadastros: { [ORG]: Object.assign({}, CAD, { lotes: [L('REC-20261205-001', 'Fruto Exemplo', 620, 'REC', 6, 'P1'), L('REC-20261208-002', 'Fruto Exemplo', 380.6, 'REC', 3, 'P1'), L('REC-20261207-003', 'Semente Exemplo', 1480, 'REC', 4, 'P2')] }) } }), depois: SEM_AUTO + "sess('lu_estoque_aba', 'ponto'); TELA = { nome:'estoque' }; render();", espera: 'Passou da capacidade' },
  /* H10-1129 · o Início com kg quebrado (380,64 no Recebido, 412,37 na Secagem aberta): a régua (390) e o B2 (1280) mostram o real, sem arredondar a inteiro */
  'inicio-1129': { larguras: [390, 1280], loja: loja({ fila: [], pontoDoAparelho: { [ORG]: 'P1' }, cadastros: { [ORG]: Object.assign({}, CAD, { lotes: [L('REC-20261205-001', 'Fruto Exemplo', 620, 'REC', 6, 'P1'),
      L('REC-20261208-002', 'Fruto Exemplo', 380.64, 'REC', 3, 'P1'), L('SEC-20261203-006', 'Fruto Exemplo', 900.37, 'SEC', 8, 'P1')], abertas: [['SEC-20261209-009', 'SEC', 'Fruto Exemplo', 'Cadeia Exemplo', 412.37]] }) } }),
    depois: SEM_AUTO + "TELA = { nome:'inicio', form:null }; render();", espera: 'Receber em Ponto Rio Azul' },
  'receber-sem-pontos': { loja: lojaSem(), depois: SEM_AUTO + "TELA = { nome:'receber', form:{ itens:[], busca:'', comunidade:'', obs:'' } }; render();", espera: 'De qual comunidade?' },
  'inicio-sem-pontos':  { loja: lojaSem(), depois: SEM_AUTO + "TELA = { nome:'inicio', form:null }; render();", espera: 'O que fazer agora' },
  'aviso-capacidade': { loja: loja({ pontoDoAparelho: { [ORG]: 'P1' } }), depois: SEM_AUTO + "TELA = { nome:'receber', form:{ itens:[{ familia:'F5', nome:'Edson Exemplo', kg:'180' }, { familia:'F3', nome:'Carlos Exemplo', kg:'95', casa:'Ponto Igarapé Grande' }], busca:'', comunidade:'P1', produto:'Fruto Exemplo', obs:'' } }; render(); atualizarGuardar(); var a = document.getElementById('aviso-capacidade'); if (a) a.scrollIntoView({ block:'center' });", espera: 'passa da capacidade', rola: true }
};
fs.mkdirSync(path.join(saida, 'ROTEIROS'), { recursive: true });
Object.keys(ESTADOS).forEach(nome => {
  const e = ESTADOS[nome];
  const antes = '<script>/* bancada da prévia do ponto · «' + nome + '» · fixture sintética */\ntry { localStorage.clear(); sessionStorage.setItem("modo", "galpao"); } catch (x) {}\n' +
    'var __loja = ' + JSON.stringify(e.loja) + '; Object.keys(__loja).forEach(function(k){ localStorage.setItem(k, __loja[k]); });\n' +
    'try { Object.defineProperty(navigator, "onLine", { get: function(){ return false; }, configurable: true }); } catch (x) {}\n' +
    'try { Object.defineProperty(navigator, "serviceWorker", { get: function(){ return { register: function(){ return Promise.resolve({ scope: location.href }); } }; }, configurable: true }); } catch (x) {}\n</script>';
  const depois = '<script>/* nenhuma prévia vai à rede */\n' + TRAVA + '\nsetTimeout(function(){ ' + e.depois + ' }, 50);\n</script>';
  fs.writeFileSync(path.join(saida, nome + '.html'), index.replace(MAIN, () => MAIN + '\n' + antes).replace('</body>', () => depois + '\n</body>').replace('<link rel="manifest" href="manifest.webmanifest">', ''));
  const passo = { nome, largura: 390, altura: 844, tema: 'light', espera: 0.8, espera_texto: e.espera, pagina_inteira: !e.rola, tolera_erros: true,
    verifica: "return { ok: !!document.body.innerText, largura: innerWidth };" };
  const passos = (e.larguras || [390]).map(w => Object.assign({}, passo, w === 390 ? {} : { nome: nome + '-' + w, largura: w, altura: 800 }));   /* H10-1129 · celular e computador, quando o estado pede */
  fs.writeFileSync(path.join(saida, 'ROTEIROS', nome + '.json'), JSON.stringify(passos, null, 1));
});
console.log('🟢 ' + Object.keys(ESTADOS).length + ' estados em ' + path.resolve(saida));
