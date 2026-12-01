#!/bin/zsh
# Gera o ZIP dos VÍDEOS do «Como usar» do SGO Mandū para a plataforma Mandū. SÓ LOCAL: não envia nada a lugar nenhum (o upload é gesto do Tobia).
#
#   lancadora/scripts/gerar-zip-videos.sh                         → <checkout principal>/lancadora-zip/sgo-videos-AAAAMMDD-HHMM.zip
#   lancadora/scripts/gerar-zip-videos.sh --gerador <caminho>     → confere contra outro como-usar/gerar-dados-app.py (ex.: o de um worktree)
#
# H10-1049 (Tobia, 30/11: «Pq vc está usando o Guthub Pages? Vamos retirá-lo do SGO, deixando apenas o link do amandadamandu.»):
# os vídeos saem do GitHub Pages e moram numa pasta PRÓPRIA da plataforma, separada da lançadora (o ZIP da lançadora não vira 125 MB a cada subida):
#   https://mandu-apps.lp.agentesamanda.com/sgo-videos/como-usar/<arquivo>
# Molde: scripts/gerar-zip.sh (a lançadora).
#
# Dentro do ZIP (a raiz do ZIP = a pasta `sgo-videos/` da plataforma):
#   index.html              página mínima (a plataforma serve a pasta; sem ela a raiz daria 404 — não é usada pelo app)
#   como-usar/*.mp4 *.jpg   cópia de lancadora/videos/como-usar/ (a mesma pasta que o gerador lê para decidir se o vídeo tem `m`/`po`)
#
# Falha alto se: a pasta de vídeos estiver vazia; algum `m`/`po` que o gerador embute no app NÃO começar pelo endereço da plataforma
# (gerador ainda apontando para o GitHub Pages = não mesclado) ou não estiver dentro do ZIP; o ZIP não sair.
set -euo pipefail
setopt null_glob
AQUI=${0:A:h}
REPO=${AQUI:h}
PRINCIPAL=${REPO:h}
FONTE="$REPO/videos/como-usar"
SAIDA_DIR="$PRINCIPAL/lancadora-zip"
BASE="https://mandu-apps.lp.agentesamanda.com/sgo-videos/"
GERADOR="$PRINCIPAL/como-usar/gerar-dados-app.py"
if [[ "${1:-}" == "--gerador" ]]; then GERADOR="${2:?uso: --gerador <caminho do gerar-dados-app.py>}"; fi
[[ -s "$GERADOR" ]] || { echo "🔴 não achei o gerador $GERADOR"; exit 1; }

ARQS=("$FONTE"/*.mp4 "$FONTE"/*.jpg)
(( ${#ARQS} > 0 )) || { echo "🔴 $FONTE não tem .mp4 nem .jpg"; exit 1; }

PASTA="$(mktemp -d "${TMPDIR:-/tmp}/sgo-videos.XXXXXX")"
trap 'rm -rf "${PASTA:?}"' EXIT
mkdir -p "$PASTA/como-usar"
cp $ARQS "$PASTA/como-usar/"
cat > "$PASTA/index.html" <<'EOF_HTML'
<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Vídeos do SGO Mandū</title><meta name="robots" content="noindex">
<style>body{font-family:Ubuntu,system-ui,sans-serif;margin:0;padding:32px 16px;text-align:center;color:#0E2A47;background:#F7F8FA}a{color:#B24D00;font-weight:700}</style>
</head><body>
<p>Esta pasta guarda os vídeos do «Como usar» do SGO Mandū. Eles abrem de dentro do aplicativo.</p>
<p><a href="https://mandu-apps.lp.agentesamanda.com/gestao-operacional/">Abrir o SGO Mandū</a></p>
</body></html>
EOF_HTML

# os endereços que o app embute (`m` e `po` do COMO_USAR), pelo MESMO gerador que escreve o bloco no app/index.html
LISTA="$PASTA/.esperados"
python3 - "$GERADOR" > "$LISTA" <<'EOF_PY'
import importlib.util, sys
spec = importlib.util.spec_from_file_location("gerar_dados_app", sys.argv[1])
g = importlib.util.module_from_spec(spec); spec.loader.exec_module(g)
for v in g.dados()["videos"]:
    for k in ("m", "po"):
        if v.get(k): print(v[k])
EOF_PY
N=$(wc -l < "$LISTA" | tr -d ' ')
(( N > 0 )) || { echo "🔴 o gerador não embute nenhum vídeo hospedado (m/po vazios)"; exit 1; }
FORA=$(grep -vc "^${BASE}" "$LISTA" || true)
[[ "$FORA" == 0 ]] || { echo "🔴 $FORA endereço(s) do app fora de ${BASE} (o gerador $GERADOR ainda aponta para outro lugar):"; grep -v "^${BASE}" "$LISTA" | head -5; exit 1; }

SAIDA="$SAIDA_DIR/sgo-videos-$(date +%Y%m%d-%H%M).zip"
mkdir -p "$SAIDA_DIR"
rm -f "$SAIDA"
# vídeo e jpg já são comprimidos: -0 (só guarda) poupa minutos e não muda o tamanho
( cd "$PASTA" && zip -q -0 -r -X "$SAIDA" index.html como-usar -x '*.DS_Store' )
[[ -s "$SAIDA" ]] || { echo "🔴 o ZIP não foi gerado"; exit 1; }

# conferência de DENTRO do ZIP: todo m/po do app está lá, no caminho que o endereço diz
NOZIP="$PASTA/.nozip"
unzip -Z1 "$SAIDA" > "$NOZIP"
grep -qx "index.html" "$NOZIP" || { echo "🔴 o ZIP não tem index.html na raiz"; exit 1; }
FALTA=0
while IFS= read -r u; do
  rel="${u#$BASE}"
  grep -qxF "$rel" "$NOZIP" || { echo "🔴 o app aponta para $u e o ZIP não tem $rel"; FALTA=$((FALTA+1)); }
done < "$LISTA"
(( FALTA == 0 )) || { rm -f "$SAIDA"; echo "🔴 $FALTA arquivo(s) faltando: ZIP apagado"; exit 1; }
NARQ=$(grep -c '^como-usar/.' "$NOZIP" || true)
(( NARQ == ${#ARQS} )) || { echo "🔴 o ZIP tem $NARQ arquivos em como-usar/ e a pasta tem ${#ARQS}"; exit 1; }
echo "✓ $N endereços do app (m/po) presentes no ZIP · $NARQ arquivos em como-usar/ + index.html"
echo "✅ $SAIDA ($(du -h "$SAIDA" | cut -f1)) — suba na plataforma como a pasta sgo-videos; endereço: ${BASE}como-usar/"
