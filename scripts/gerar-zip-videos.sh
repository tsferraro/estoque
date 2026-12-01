#!/bin/zsh
# APOSENTADO 01/12/2026 (H10-1061, Tobia: «Sim, só YouTube»): os vídeos não sobem à plataforma; o app toca só o YouTube. Guardado sem uso (o gerador não embute mais m/po, e este script recusa).
# Gera os ZIPs dos VÍDEOS do «Como usar» do SGO Mandū para a plataforma Mandū, UM POR PACOTE. SÓ LOCAL: não envia nada a lugar nenhum.
#
#   lancadora/scripts/gerar-zip-videos.sh                         → <checkout principal>/lancadora-zip/sgo-videos-N-AAAAMMDD-HHMM.zip (N = 1…)
#   lancadora/scripts/gerar-zip-videos.sh --gerador <caminho>     → usa outro como-usar/gerar-dados-app.py (ex.: o de um worktree) e o mapa ao lado dele
#
# H10-1049 (Tobia, 30/11: «Pq vc está usando o Guthub Pages? Vamos retirá-lo do SGO, deixando apenas o link do amandadamandu.»): os vídeos moram na plataforma.
# H10-1060 (01/12): a plataforma aceita até 20 MB por ZIP e o Chrome sobe até 10 MB por envio; os 26 vídeos somam ~123 MB. Então cada PACOTE do mapa
# `como-usar/hospedagem/pacotes-videos.json` (gerado por `repartir-videos.py`, teto 9,5 MB) vira UM conteúdo na plataforma:
#   https://mandu-apps.lp.agentesamanda.com/sgo-videos-N/como-usar/<arquivo>
#
# Dentro de cada ZIP (a raiz do ZIP = a pasta `sgo-videos-N/` da plataforma):
#   index.html              página mínima (a plataforma serve a pasta; sem ela a raiz daria 404 — não é usada pelo app)
#   como-usar/*.mp4 *.jpg   só os arquivos dos vídeos daquele pacote
#
# Falha alto se: o mapa não confere (vídeo fora do mapa, pacote acima do teto); algum `m`/`po` que o gerador embute no app não estiver
# em https://mandu-apps.lp.agentesamanda.com/sgo-videos-N/como-usar/ ou não estiver DENTRO do ZIP do pacote N; algum ZIP passar de 10 MB.
set -euo pipefail
setopt null_glob
AQUI=${0:A:h}
REPO=${AQUI:h}
PRINCIPAL=${REPO:h}
FONTE="$REPO/videos/como-usar"
SAIDA_DIR="$PRINCIPAL/lancadora-zip"
PLAT="https://mandu-apps.lp.agentesamanda.com/"
GERADOR="$PRINCIPAL/como-usar/gerar-dados-app.py"
if [[ "${1:-}" == "--gerador" ]]; then GERADOR="${2:?uso: --gerador <caminho do gerar-dados-app.py>}"; fi
[[ -s "$GERADOR" ]] || { echo "🔴 não achei o gerador $GERADOR"; exit 1; }
REPARTIR="${GERADOR:h}/hospedagem/repartir-videos.py"
[[ -s "$REPARTIR" ]] || { echo "🔴 não achei $REPARTIR"; exit 1; }
LIMITE_ZIP=10000000   # o Chrome sobe até 10 MB por envio (a plataforma aceita 20 MB)

python3 "$REPARTIR" --conferir > /dev/null || { python3 "$REPARTIR" --conferir; exit 1; }

PASTA="$(mktemp -d "${TMPDIR:-/tmp}/sgo-videos.XXXXXX")"
trap 'rm -rf "${PASTA:?}"' EXIT

# os endereços que o app embute (`m` e `po`) e o mapa pacote → arquivos, pelo MESMO gerador que escreve o bloco no app/index.html
python3 - "$GERADOR" "$PASTA" <<'EOF_PY'
import importlib.util, json, os, sys
spec = importlib.util.spec_from_file_location("gerar_dados_app", sys.argv[1])
g = importlib.util.module_from_spec(spec); spec.loader.exec_module(g)
out = sys.argv[2]
with open(os.path.join(out, ".esperados"), "w") as f:
    for v in g.dados()["videos"]:
        for k in ("m", "po"):
            if v.get(k): f.write(v[k] + "\n")
m = json.load(open(g.MAPA_PACOTES, encoding="utf-8"))
with open(os.path.join(out, ".pacotes"), "w") as f:
    for p in m["pacotes"]:
        f.write(p["pasta"] + " " + " ".join(p["arquivos"]) + "\n")
EOF_PY
N=$(wc -l < "$PASTA/.esperados" | tr -d ' ')
(( N > 0 )) || { echo "🔴 o gerador não embute nenhum vídeo hospedado (m/po vazios)"; exit 1; }
FORA=$(grep -Evc "^${PLAT//./\\.}sgo-videos-[0-9]+/como-usar/" "$PASTA/.esperados" || true)
[[ "$FORA" == 0 ]] || { echo "🔴 $FORA endereço(s) do app fora de ${PLAT}sgo-videos-N/como-usar/:"; grep -Ev "sgo-videos-[0-9]+/como-usar/" "$PASTA/.esperados" | head -5; exit 1; }

cat > "$PASTA/index.html" <<'EOF_HTML'
<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Vídeos do SGO Mandū</title><meta name="robots" content="noindex">
<style>body{font-family:Ubuntu,system-ui,sans-serif;margin:0;padding:32px 16px;text-align:center;color:#0E2A47;background:#F7F8FA}a{color:#B24D00;font-weight:700}</style>
</head><body>
<p>Esta pasta guarda vídeos do «Como usar» do SGO Mandū. Eles abrem de dentro do aplicativo.</p>
<p><a href="https://mandu-apps.lp.agentesamanda.com/gestao-operacional/">Abrir o SGO Mandū</a></p>
</body></html>
EOF_HTML

mkdir -p "$SAIDA_DIR"
CARIMBO=$(date +%Y%m%d-%H%M)
TOTAL_ARQ=0; ZIPS=()
while read -r pasta arqs; do
  D="$PASTA/z-$pasta"; mkdir -p "$D/como-usar"; cp "$PASTA/index.html" "$D/"
  for a in ${=arqs}; do
    for f in "$FONTE/$a-720p.mp4" "$FONTE/$a-poster.jpg"; do [[ -f "$f" ]] && cp "$f" "$D/como-usar/"; done
  done
  SAIDA="$SAIDA_DIR/$pasta-$CARIMBO.zip"; rm -f "$SAIDA"
  ( cd "$D" && zip -q -0 -r -X "$SAIDA" index.html como-usar -x '*.DS_Store' )   # vídeo e jpg já são comprimidos: -0
  [[ -s "$SAIDA" ]] || { echo "🔴 o ZIP de $pasta não saiu"; exit 1; }
  T=$(stat -f %z "$SAIDA")
  (( T <= LIMITE_ZIP )) || { echo "🔴 $pasta tem $T bytes, acima de $LIMITE_ZIP"; exit 1; }
  unzip -Z1 "$SAIDA" | sed "s|^|$pasta/|" >> "$PASTA/.nozip"
  TOTAL_ARQ=$(( TOTAL_ARQ + $(unzip -Z1 "$SAIDA" | grep -c '^como-usar/.') ))
  ZIPS+=("$SAIDA")
done < "$PASTA/.pacotes"

# conferência de DENTRO dos ZIPs: todo m/po do app está no ZIP do pacote que o endereço diz
FALTA=0
while IFS= read -r u; do
  rel="${u#$PLAT}"
  grep -qxF "$rel" "$PASTA/.nozip" || { echo "🔴 o app aponta para $u e o ZIP do pacote não tem esse arquivo"; FALTA=$((FALTA+1)); }
done < "$PASTA/.esperados"
(( FALTA == 0 )) || { rm -f $ZIPS; echo "🔴 $FALTA arquivo(s) faltando: ZIPs apagados"; exit 1; }
# cada arquivo de vídeo do mapa (720p + pôster que existam) entra uma vez; arquivo da pasta fora do catálogo não vai (o app não aponta para ele)
ESPERA=0
while read -r pasta arqs; do for a in ${=arqs}; do for f in "$FONTE/$a-720p.mp4" "$FONTE/$a-poster.jpg"; do [[ -f "$f" ]] && ESPERA=$((ESPERA+1)); done; done; done < "$PASTA/.pacotes"
(( TOTAL_ARQ == ESPERA )) || { echo "🔴 os ZIPs somam $TOTAL_ARQ arquivos e o mapa pede $ESPERA"; exit 1; }
ARQS=("$FONTE"/*.mp4 "$FONTE"/*.jpg)
(( ${#ARQS} == ESPERA )) || echo "  (aviso: $(( ${#ARQS} - ESPERA )) arquivo(s) da pasta fora do catálogo não vão: o app não aponta para eles)"
echo "✓ $N endereços do app (m/po) presentes nos ZIPs · $TOTAL_ARQ arquivos em ${#ZIPS} pacotes"
for z in $ZIPS; do echo "  $(du -h "$z" | cut -f1)  $z"; done
echo "✅ ${#ZIPS} ZIPs — cada um sobe na plataforma como a pasta do nome dele (sgo-videos-N); endereço: ${PLAT}sgo-videos-N/como-usar/"
