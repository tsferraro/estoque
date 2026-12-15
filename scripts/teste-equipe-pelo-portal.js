/* PORTÃO DA LANÇADORA · H10-1076/1077 · A EQUIPE QUE O PORTAL JÁ CONHECE (10/12/2026, depois de uma demonstração).
 *
 *   node scripts/teste-equipe-pelo-portal.js                    (sai 0 se verde)
 *   node scripts/teste-equipe-pelo-portal.js <outro-index.html> (o «antes», para ver vermelho)
 *
 * O caso real (Chrome do Tobia, 10/12): o Portal Mandū, na MESMA origem, guardava `hub_quem_v1 = {tipo:'equipe', fonte:'porteiro'}` e a lançadora guardava a lista de
 * 02/12 com `quem:'org'` e só a demo. A lançadora ia ao Porteiro pela forma CURTA e o Google respondia «Page Not Found» (2 contas). Regra nova:
 *   1 · lista «org» + Portal «equipe» → a carga vai ao Porteiro UMA vez, pela forma LONGA, para trazer a lista inteira;
 *   2 · sem o Portal dizer «equipe» → nada muda (não vai);
 *   3 · já foi há pouco (marca `*equipe*`) → não vai de novo sozinho (sem laço);
 *   4 · lista já «equipe» → não vai;
 *   5 · `?org=` fora da lista, com o Portal «equipe» → a ida do H10-1021 sai pela forma LONGA;
 *   6 · o Portal com `fonte` que não é o Porteiro não vale. */
const fs = require('fs'), path = require('path');
const { pagina, jsDe, REPO } = require('./lib-pagina.js');
const LISTA_ORG = JSON.stringify({ orgs: [{ id: 'coco-babacu', nome: 'Demo', grupo: 'demonstracao' }], em: '2026-12-02T12:14:11.147Z', quem: 'org' });
const LISTA_EQ = JSON.stringify({ orgs: [{ id: 'coco-babacu', nome: 'Demo', grupo: 'demonstracao' }], em: '2026-12-02T12:14:11.147Z', quem: 'equipe' });
const PORTAL_EQ = JSON.stringify({ tipo: 'equipe', fonte: 'porteiro', em: '2026-12-10T12:03:44.522Z' });
const LONGA = u => /^https:\/\/script\.google\.com\/a\/macros\/mandusocial\.org\/s\/[A-Za-z0-9_-]+\/exec\?quem=1&volta=/.test(String(u || ''));
const CURTA = u => /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec\?quem=1&volta=/.test(String(u || ''));
const loja = extra => Object.assign({ lu_lista_porteiro_v1: LISTA_ORG }, extra || {});

async function roda(indexTxt) {
  let falhas = 0; const log = [];
  const ok = (c, m) => { if (!c) falhas++; log.push((c ? '  ✅ ' : '  ❌ ') + m); };
  const js = jsDe(indexTxt);
  const abre = async opc => { const P = pagina(js, Object.assign({ semLista: true, onLine: true }, opc)); await P.pronto(); return P; };
  { const P = await abre({ loja: loja({ hub_quem_v1: PORTAL_EQ }) });
    ok(P.nav.length === 1 && LONGA(P.nav[0]), '1 · lista «org» + Portal «equipe»: vai UMA vez ao Porteiro pela forma LONGA · ' + JSON.stringify(P.nav)); }
  { const P = await abre({ loja: loja() });
    ok(P.nav.length === 0, '2 · sem o Portal dizer «equipe»: não vai · ' + JSON.stringify(P.nav)); }
  { const P = await abre({ loja: loja({ hub_quem_v1: PORTAL_EQ, lu_renovou_v1: JSON.stringify({ org: '*equipe*', em: new Date().toISOString() }) }) });
    ok(P.nav.length === 0, '3 · já foi há pouco: não vai de novo sozinho · ' + JSON.stringify(P.nav)); }
  { const P = await abre({ loja: { lu_lista_porteiro_v1: LISTA_EQ, hub_quem_v1: PORTAL_EQ } });
    ok(P.nav.length === 0, '4 · lista já «equipe»: não vai · ' + JSON.stringify(P.nav)); }
  { const P = await abre({ search: '?org=rede-exemplo', loja: loja({ hubmav_quem_v2: PORTAL_EQ, lu_renovou_v1: JSON.stringify({ org: '*equipe*', em: new Date().toISOString() }) }) });
    ok(P.nav.length === 1 && LONGA(P.nav[0]) && !CURTA(P.nav[0]), '5 · `?org=rede-exemplo` fora da lista com o Portal «equipe»: a ida sai pela forma LONGA · ' + JSON.stringify(P.nav)); }
  { const P = await abre({ loja: loja({ hub_quem_v1: JSON.stringify({ tipo: 'equipe', fonte: 'aparelho' }) }) });
    ok(P.nav.length === 0, '6 · Portal com `fonte` que não é o Porteiro: não vale · ' + JSON.stringify(P.nav)); }
  return { falhas, log };
}
(async () => {
  const alvo = process.argv[2] || path.join(REPO, 'unica', 'index.html');
  const r = await roda(fs.readFileSync(alvo, 'utf8'));
  console.log(r.log.join('\n'));
  console.log(r.falhas ? '🔴 VERMELHO: ' + r.falhas : '🟢 VERDE');
  process.exit(r.falhas ? 1 : 0);
})();
