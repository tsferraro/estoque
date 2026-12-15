/* H10-1190 · ESTE REPOSITÓRIO É PÚBLICO: nome de organização real não entra nele.
 *   node scripts/confere-nomes.js <pasta>    confere os textos e os nomes de arquivo da pasta (o pacote do ZIP)
 *   node scripts/confere-nomes.js --git      confere os arquivos rastreados deste repositório
 * A lista fica FORA daqui: `scripts/nomes-de-organizacao.txt` da pasta do app, ao lado do checkout principal da lançadora (ou o caminho em NOMES_ORG). Sem a lista, ou com ela vazia, RECUSA.
 * A mensagem diz arquivo e linha, sem repetir o nome. Sai 0 limpo · 1 achou nome · 2 sem lista. */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const REPO = path.resolve(__dirname, '..'), lisa = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function arquivoDaLista() {
  if (process.env.NOMES_ORG) return process.env.NOMES_ORG;
  const g = cp.spawnSync('git', ['-C', REPO, 'rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' });
  return path.join(g.status === 0 ? path.dirname(g.stdout.trim()) : REPO, '../scripts/nomes-de-organizacao.txt');
}
const anda = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? anda(path.join(d, e.name)) : [path.join(d, e.name)]);
const alvo = process.argv[2], lista = arquivoDaLista();
if (!alvo) { console.error('uso: confere-nomes.js <pasta> | --git'); process.exit(2); }
const nomes = fs.existsSync(lista) ? fs.readFileSync(lista, 'utf8').split('\n').map(l => lisa(l.trim())).filter(l => l && l[0] !== '#') : [];
if (!nomes.length) { console.error('🔴 falta a lista de nomes de organização (ou ela está vazia): ' + lista + ' · sem ela não dá para conferir, e nada sai'); process.exit(2); }
if (nomes.some(n => n.length < 4)) { console.error('🔴 a lista tem nome com menos de 4 letras: acusaria o que não é nome'); process.exit(2); }
const raiz = alvo === '--git' ? REPO : path.resolve(alvo), arqs = alvo === '--git' ? cp.execFileSync('git', ['-C', REPO, 'ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean).map(f => path.join(REPO, f)).filter(f => fs.existsSync(f)) : anda(raiz);
const achou = [];
arqs.forEach(f => {
  const rel = path.relative(raiz, f), b = fs.readFileSync(f); if (nomes.some(n => lisa(rel).includes(n))) achou.push(rel + ' (no nome do arquivo)');
  if (b.includes(0)) return;                                    /* binário: imagem e vídeo não se leem como texto */
  b.toString('utf8').split('\n').forEach((l, i) => { const x = lisa(l); if (nomes.some(n => x.includes(n))) achou.push(rel + ':' + (i + 1)); });
});
if (!arqs.length || achou.length) { console.error(achou.length ? '🔴 nome de organização real em ' + achou.length + ' lugar(es): ' + achou.slice(0, 12).join(', ') : '🔴 nenhum arquivo para conferir em ' + raiz); process.exit(1); }
console.log('✓ ' + arqs.length + ' arquivos sem nome de organização real');
