/* PORTÃO DA LANÇADORA · P0 de 30/11 (Tobia: «ao clicar em Sincroniza … Voltar à Lançadora caio na tela [do Painel do administrador]»; «após um tempo ele roda
 * "Atualizar Cadastros" e me leva pra aba das organizações»; «repete os Lançamentos dos 2 lados»; o aviso do ícone «vai ficar pra sempre»).
 *
 *   node scripts/teste-p0-volta.js            (sai 0 se verde) · `node scripts/teste-p0-volta.js <outro-index.html>`
 *
 *   1 · o pacote do «Sincronizar» leva a volta COM a organização: `?org=<id>&modo=galpao`;
 *   2 · a volta do envio (mesmo de pacote antigo, sem `org`) no aparelho do administrador NÃO abre o Painel;
 *   3 · cadastros velhos não disparam o automático (só a fila guardada dispara);
 *   4 · o aviso do ícone traz as instruções e some depois de instalado (marca no aparelho);
 *   5 · galpão vazio no tablet: «Lançamentos deste aparelho» aparece UMA vez. */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const ORG = 'coop-exemplo';
const CAD = "{ etapas:[{id:'QUE', nome:'Quebra', tipo:'Beneficiamento', cad:[]}], ord:{REC:1,QUE:3}, operadores:[['OP-1','Gilson']], lotes:[], geradoEm: new Date(Date.now() - 7*3600e3).toISOString() }";
const semear = (fila) => "mudar(function(d){ d.modoOffline = true; d.orgOffline = '" + ORG + "'; d.recebidas = ['" + ORG + "']; d.cadastros['" + ORG + "'] = " + CAD + ";" + (fila ? " d.fila = [{ token:'t1', org:'" + ORG + "', tipo:'receber', estado:'guardado', quando:new Date().toISOString(), payload:{} }];" : '') + " });";

function roda(indexTxt) {
  let falhas = 0; const log = [];
  const ok = (c, m) => { if (!c) falhas++; log.push((c ? '  ✅ ' : '  ❌ ') + m); };
  const js = jsDe(indexTxt);
  /* 1 */
  { const P = pagina(js, { largura: 390, onLine: true });
    P.run(semear(false) + " enviar(true);");
    const u = P.nav[P.nav.length - 1] || '', m = /#f=(.*)$/.exec(u);
    let pac = null; try { pac = JSON.parse(Buffer.from(m[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')); } catch (e) {}
    ok(pac && /\?org=coop-exemplo&modo=galpao$/.test(pac.volta), '1 · a volta do «Sincronizar» leva a organização → ' + (pac && pac.volta)); }
  /* 2 */
  { const r = Buffer.from(JSON.stringify({ org: ORG, resultados: [], quando: new Date().toISOString() }), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const P = pagina(js, { largura: 1280, altura: 800, search: '?modo=galpao', hash: '#r=' + r, loja: { lu_admin_aparelho: '1' } });
    const t = P.run("lerRetorno(); " + semear(false) + " mudar(function(d){ d.modoOffline = false; }); iniciarTela(); TELA.nome");
    ok(t !== 'painel', '2 · volta do envio sem `org` no aparelho do administrador → tela «' + t + '» (nunca «painel»)'); }
  /* 3 */
  { const P = pagina(js, { largura: 390, onLine: true });
    const a = P.run(semear(false) + " TELA = { nome:'inicio' }; render();"), n = P.nav.length; P.avanca(11 * 60000);
    ok(n === 0 && P.nav.length === 0 && P.run('TELA.nome') === 'inicio', '3 · cadastros de 7 h atrás e fila vazia → o automático NÃO sai da tela, nem em 11 min (' + JSON.stringify(a) + ')');
    const b = P.run(semear(true) + " SYNC.mudo = false; SYNC.espera = 0; sincronizar_('tempo')");
    ok(b === true && P.quadros().length === 1 && P.nav.length === 0, '3 · com lançamento guardado o automático envia, por trás (' + JSON.stringify(b) + ')'); }
  /* 4 */
  { const P = pagina(js, { largura: 390 });
    const h = P.run("avisoIcone()");
    ok(/Instale o ícone/.test(h) && /data-icone-ok/.test(h) && /Adicionar à tela inicial/.test(h), '4 · aparelho sem o ícone: o aviso traz as instruções e «Já instalei»');
    P.run("marcarIconeInstalado_()");
    ok(P.run("avisoIcone()") === '' && P.run("avisoDoIcone()") === '', '4 · depois de «Já instalei» (ou do `appinstalled`) o aviso some');
    const Q = pagina(js, { largura: 390, loja: { lu_icone_instalado: '1' } });
    ok(Q.run("avisoDoIcone()") === '', '4 · aparelho que já marcou a instalação não vê o aviso ao abrir'); }
  /* 5 */
  { const P = pagina(js, { largura: 1280, altura: 800 });
    P.run(semear(false) + " TELA = { nome:'inicio' }; render();");
    const h = P.el('app').innerHTML, n = (h.match(/Lançamentos deste aparelho/g) || []).length;
    ok(/id="b2"/.test(h), '5 · o tablet desenha o painel do galpão (b2)');
    ok(n === 1, '5 · galpão vazio: «Lançamentos deste aparelho» aparece ' + n + ' vez(es) (esperado 1)'); }
  return { falhas, log };
}

const arg = process.argv[2];
const indexTxt = fs.readFileSync(arg ? path.resolve(arg) : path.join(REPO, 'unica/index.html'), 'utf8');
const base = roda(indexTxt);
console.log(base.log.join('\n'));
const M = [
  ['a volta perde a organização (como antes do P0)', indexTxt.replace("juntaParam(voltaDaFicha() || ('?org=' + encodeURIComponent(org.id)), 'modo=galpao')", "juntaParam(voltaDaFicha(), 'modo=galpao')")],
  ['a volta do envio abre o Painel de novo', indexTxt.replace("if (!VOLTOU_DO_ENVIO && !paramDaUrl(q, 'lote')", "if (!paramDaUrl(q, 'lote')")],
  ['o automático volta a sair da tela quando o quadro não responde', indexTxt.replace('SYNC.mudo = true; fimSync_(false);', 'SYNC.mudo = true; fimSync_(false); enviar(false);')],
  ['o aviso do ícone não lembra a instalação', indexTxt.replace("return localStorage.getItem(CH_ICONE_OK) === '1';", "return false;")],
  ['galpão vazio volta às 2 colunas', indexTxt.replace("  if (!rows.length) {   /* P0 30/11", "  if (false) {   /* P0 30/11")]
];
let ruim = 0;
console.log('\n── mutantes ──');
M.forEach(([nome, txt]) => {
  if (txt === indexTxt) { console.log('  🔴 o mutante «' + nome + '» NÃO aplicou'); ruim++; return; }
  let r; try { r = roda(txt); } catch (e) { r = { falhas: 1 }; }
  const v = r.falhas > 0; if (!v) ruim++;
  console.log('  ' + (v ? '✅ vermelho ' : '❌ SOBREVIVEU') + ' · ' + nome + ' (' + r.falhas + ' ❌)');
});
const total = base.falhas + ruim;
console.log('\n' + (total ? '🔴 ' + base.falhas + ' falha(s), ' + ruim + ' mutante(s) vivo(s)' : '🟢 lançadora: P0 de 30/11 (volta com a organização, sem Painel, sem automático de cadastros, aviso do ícone, galpão vazio) verde'));
process.exit(total ? 1 : 0);
