/* PORTÃO DA LANÇADORA · «TENTAR DE NOVO» DO ERRO PASSAGEIRO (H10-896 · B-02, e H10-922 · m1 e m2 da crítica r1).
 *
 *   node scripts/teste-denovo.js                       (de dentro do repositório da lançadora; sai 0 se verde)
 *   node scripts/teste-denovo.js <outro-index.html>    roda sobre outro arquivo (o «antes», para ver vermelho)
 *
 *   K4 (m2) · com DUAS organizações na fila, «tentar de novo» de um item reenvia SÓ a organização dele e não toca a fila da outra; sem rede nada sai da fila;
 *             o botão só aparece no item com a marca `transitorio` (o recusado de verdade não ganha).
 *   m1      · o Google pode ter falhado DEPOIS de gravar: nem a linha da fila nem o aviso do «descartar» afirmam onde o lançamento está
 *             (nada de «ainda não está na planilha» / «não vai para a planilha» no item com a marca); o item SEM a marca segue com as frases de sempre.
 * Os mutantes no fim provam que o portão fica vermelho quando o defeito volta. */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const ontem = new Date(Date.now() - 86400000).toISOString();
const pay = kg => ({ clientToken: 'x', operador: 'OPE-001', comunidade: 'COM-001', produto: 'MP-001', quando: ontem, itens: [{ familia: 'CAM-00001', nome: 'Dona Ana', kg, obs: '' }] });
const visivel = h => String(h).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

function roda(indexTxt) {
  let falhas = 0; const log = [];
  const ok = (c, m) => { if (!c) falhas++; log.push((c ? '  ✅ ' : '  ❌ ') + m); };
  const js = jsDe(indexTxt);
  const linha = (P, tok) => visivel(P.run('(function(){ var f = ler().fila, i = f.filter(function(x){ return x.token === ' + JSON.stringify(tok) + '; })[0]; return linhaFila(i, f, "America/Sao_Paulo"); })()'));
  const html = (P, tok) => String(P.run('(function(){ var f = ler().fila, i = f.filter(function(x){ return x.token === ' + JSON.stringify(tok) + '; })[0]; return linhaFila(i, f, "America/Sao_Paulo"); })()'));

  /* ── K4 · duas organizações ── */
  {
    const P = pagina(js, { onLine: true });
    const orgs = JSON.parse(P.run('JSON.stringify(orgsOffline().map(function(o){ return o.id; }))'));
    const A = orgs[0], B = orgs.find(o => o !== A);
    ok(!!A && !!B, 'K4.0 · há duas organizações com envio offline no aparelho de teste · ' + orgs.join(', '));
    if (A && B) {
      const fila = [{ token: 'k4-A1', tipo: 'receber', org: A, estado: 'guardado', transitorio: true, aviso: 'não deu para gravar agora', quando: ontem, payload: pay(5) },
                    { token: 'k4-A2', tipo: 'receber', org: A, estado: 'recusado', erro: 'sem permissão', quando: ontem, payload: pay(6) },
                    { token: 'k4-B1', tipo: 'receber', org: B, estado: 'guardado', quando: ontem, payload: pay(7) },
                    { token: 'k4-B2', tipo: 'receber', org: B, estado: 'guardado', transitorio: true, aviso: 'x', quando: ontem, payload: pay(8) }];
      P.ctx.__fila = fila;
      P.run("mudar(function(d){ d.cadastros[" + JSON.stringify(A) + "] = { fuso: 'America/Sao_Paulo' }; d.cadastros[" + JSON.stringify(B) + "] = { fuso: 'America/Sao_Paulo' }; d.modoOffline = true; d.orgOffline = " + JSON.stringify(B) + "; d.fila = JSON.parse(JSON.stringify(__fila)); })");
      const n0 = P.nav.length, foi = P.run("tentarDeNovo_('k4-A1')");
      const u = P.nav[P.nav.length - 1] || '', mm = /#f=(.*)$/.exec(u); let pac = null; try { pac = JSON.parse(Buffer.from(mm[1], 'base64url').toString('utf8')); } catch (e) {}
      ok(foi === true && P.nav.length === n0 + 1 && !!pac && pac.org === A && pac.fila.map(f => f.token).join(',') === 'k4-A1', 'K4.1 · reenvia só a fila de A (guardados de A), nada de B nem o recusado · ' + JSON.stringify(pac && { org: pac.org, tokens: pac.fila.map(f => f.token) }));
      const depois = JSON.parse(P.run('JSON.stringify(ler().fila)'));
      ok(JSON.stringify(depois.filter(i => i.org === B)) === JSON.stringify(fila.filter(i => i.org === B)), 'K4.2 · a fila de B fica intacta (estado, marca, conteúdo)');
      /* o inverso: «tentar de novo» do item de B leva só a organização B */
      const lB1 = linha(P, 'k4-B1');                                  /* 15/12 · antes de B ir à planilha: depois de ir e ficar sem resposta, a linha diz «a planilha ainda não confirmou» (teste-conserto-r1.js · G3) */
      const n1 = P.nav.length; P.run("tentarDeNovo_('k4-B2')");
      const u2 = P.nav[P.nav.length - 1] || '', m2 = /#f=(.*)$/.exec(u2); let pac2 = null; try { pac2 = JSON.parse(Buffer.from(m2[1], 'base64url').toString('utf8')); } catch (e) {}
      ok(P.nav.length === n1 + 1 && !!pac2 && pac2.org === B && pac2.fila.map(f => f.token).sort().join(',') === 'k4-B1,k4-B2', 'K4.2b · «tentar de novo» de B leva só a fila de B (B1 e B2) · ' + JSON.stringify(pac2 && { org: pac2.org, tokens: pac2.fila.map(f => f.token) }));
      /* sem rede: nada sai da fila e a página não navega */
      const Q = pagina(js, { onLine: false });
      Q.ctx.__fila = fila;
      Q.run("mudar(function(d){ d.cadastros[" + JSON.stringify(A) + "] = { fuso: 'America/Sao_Paulo' }; d.modoOffline = true; d.orgOffline = " + JSON.stringify(A) + "; d.fila = JSON.parse(JSON.stringify(__fila)); })");
      const q0 = Q.nav.length; Q.run("tentarDeNovo_('k4-A1')");
      ok(Q.nav.length === q0 && JSON.parse(Q.run('JSON.stringify(ler().fila)')).length === 4 && /Sem rede/.test(String(Q.el('toast').textContent)), 'K4.3 · sem rede: não navega, a fila segue com 4, aviso «Sem rede» · ' + Q.el('toast').textContent);
      ok(!/data-denovo/.test(html(P, 'k4-A2')) && /data-denovo/.test(html(P, 'k4-A1')) && !/data-denovo/.test(html(P, 'k4-B1')), 'K4.4 · botão só no item com a marca (A1 sim; A2 recusado e B1 comum não)');

      /* ── m1 · a linha da fila ── */
      const lA1 = linha(P, 'k4-A1');
      ok(/o Google não confirmou: toque em tentar de novo \(o que já entrou não entra duas vezes\)/.test(lA1), 'm1.1 · item com a marca: a linha diz «o Google não confirmou… tentar de novo (o que já entrou não entra duas vezes)» · «' + lA1.slice(-120) + '»');
      ok(!/ainda não está na planilha/.test(lA1) && !/não vai para a planilha/.test(lA1), 'm1.2 · item com a marca: a linha NÃO afirma «ainda não está na planilha»');
      ok(/guardado no aparelho · ainda não está na planilha/.test(lB1), 'm1.3 · item SEM a marca segue «guardado no aparelho · ainda não está na planilha» · «' + lB1.slice(-60) + '»');
      const lA2 = linha(P, 'k4-A2');
      ok(/recusado pela planilha: sem permissão/.test(lA2), 'm1.4 · o recusado de verdade segue «recusado pela planilha: …»');

      /* ── m1 · o aviso do «descartar» (o clique é simulado: o DOM de mentira não tem botões, então entrego um botão por token à ligação do Início) ── */
      const aviso = (tok, aviso) => {
        const R = pagina(js, { onLine: true });
        R.ctx.__fila = [{ token: 'd-t', tipo: 'receber', org: A, estado: 'guardado', transitorio: true, aviso: 'x', quando: ontem, payload: pay(1) },
                        { token: 'd-g', tipo: 'receber', org: A, estado: 'guardado', envios: 0, aviso: 'esperando a origem', quando: ontem, payload: pay(2) },
                        { token: 'd-r', tipo: 'receber', org: A, estado: 'recusado', erro: 'sem permissão', quando: ontem, payload: pay(3) }];
        R.run("mudar(function(d){ d.cadastros[" + JSON.stringify(A) + "] = { fuso: 'America/Sao_Paulo' }; d.fila = JSON.parse(JSON.stringify(__fila)); })");
        const btn = { dataset: { descartar: tok }, onclick: null };
        R.ctx.document.querySelectorAll = sel => sel === '[data-descartar]' ? [btn] : [];
        R.run('ligarInicio()');
        if (typeof btn.onclick !== 'function') return null;
        btn.onclick({ stopPropagation() {} });
        return R.confirmas[0] || null;
      };
      const cT = aviso('d-t'), cG = aviso('d-g'), cR = aviso('d-r');
      ok(!!cT && /Pode ser que ele já tenha entrado na planilha/.test(cT) && /se ele não entrou, ele se perde/.test(cT) && !/não vai para a planilha/.test(cT), 'm1.5 · «descartar» do item com a marca: «pode ser que ele já tenha entrado… se ele não entrou, ele se perde» · «' + cT + '»');
      ok(!!cG && !!cR && /Ele sai do aparelho e não vai para a planilha\./.test(cG) && /Ele sai do aparelho e não vai para a planilha\./.test(cR), 'm1.6 · «descartar» do item SEM a marca (esperando a origem; recusado) segue «sai do aparelho e não vai para a planilha»');
    }
  }
  return { falhas, log };
}

(() => {
  const arg = process.argv[2];
  const indexTxt = fs.readFileSync(arg ? path.resolve(arg) : path.join(REPO, 'unica/index.html'), 'utf8');
  const base = roda(indexTxt);
  console.log(base.log.join('\n'));
  const M = [
    ['`tentarDeNovo_` ignora a organização do item (reenvia a organização ativa, não a do item) — m2', "  enviarFila_(it.org);\n  return true;", "  enviarFila_(orgAtual().id);\n  return true;"],
    ['`tentarDeNovo_` reenvia a fila de todas as organizações (sem filtro de organização) — m2', "  enviarFila_(it.org);\n  return true;", "  (ler().fila || []).forEach(function(x){ if (x.estado === 'guardado') enviarFila_(x.org); });\n  return true;"],
    ['a linha da fila volta a afirmar «ainda não está na planilha» no item com a marca — m1', "st = 'o Google não confirmou: toque em tentar de novo (o que já entrou não entra duas vezes)';", "st = 'ainda não está na planilha: ' + i.aviso;"],
    ['o aviso do «descartar» volta a afirmar «não vai para a planilha» no item com a marca — m1', "filter(semCerteza_)[0];", "filter(function(){ return false; })[0];"],
    ['o botão «tentar de novo» aparece também no recusado de verdade', "((i.estado === 'guardado' && i.transitorio === true && !depRecusado) ? '<button class=\"link\" data-denovo=", "((true) ? '<button class=\"link\" data-denovo="]
  ];
  let ruim = 0;
  console.log('\n── mutantes ──');
  for (const [nome, de, para] of M) {
    const n = indexTxt.split(de).length - 1;
    if (n !== 1) { console.log('  🔴 o mutante «' + nome + '» NÃO aplicou (' + n + ' ocorrências)'); ruim++; continue; }
    let r; try { r = roda(indexTxt.replace(de, () => para)); } catch (e) { r = { falhas: 1, log: [] }; }
    const v = r.falhas > 0; if (!v) ruim++;
    console.log('  ' + (v ? '✅ vermelho ' : '❌ SOBREVIVEU') + ' · ' + nome + ' (' + r.falhas + ' ❌: ' + r.log.filter(l => /❌/.test(l)).map(l => l.trim().split(' ')[1]).join(', ') + ')');
  }
  const total = base.falhas + ruim;
  console.log('\n' + (total ? '🔴 ' + base.falhas + ' falha(s), ' + ruim + ' mutante(s) vivo(s)' : '🟢 lançadora: «tentar de novo» (K4 + frases do m1) verde'));
  process.exit(total ? 1 : 0);
})();
