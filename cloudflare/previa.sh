#!/bin/sh
# Prévia (SIT-05, 13/12/2026): depois do build do projeto www, se o branch NÃO for a main, tira do HTML todos os destinos reais
# (formulário de proposta do n8n, /proposta.html e wa.me), troca por "#demonstracao" (o site-config.js mostra o aviso de demonstração)
# e põe <meta name="robots" content="noindex"> em toda página. Na produção (main) não faz nada: destinos reais e indexação continuam.
#   Uso no comando de build do Cloudflare (antere-site), no fim:  && sh cloudflare/previa.sh dist-www
#   Teste local: CF_PAGES_BRANCH=claude/x sh cloudflare/previa.sh dist-www
set -eu
d="${1:-dist-www}"
ramo="${CF_PAGES_BRANCH:-main}"
[ "$ramo" = "main" ] && { echo "previa.sh: produção ($ramo), nada a fazer"; exit 0; }
n=0
for f in $(find "$d" -name '*.html'); do
  sed -i -E \
    -e 's#href="https://raregoat-n8n\.cloudfy\.live/form/proposta[^"]*"#href="\#demonstracao" data-destino="proposta"#g' \
    -e 's#href="/?proposta\.html[^"]*"#href="\#demonstracao" data-destino="proposta"#g' \
    -e 's#href="https://www\.antere\.com\.br/proposta\.html[^"]*"#href="\#demonstracao" data-destino="proposta"#g' \
    -e 's# data-wa="# data-wa-demo="#g' \
    -e 's#href="https://wa\.me/[^"]*"#href="\#demonstracao" data-destino="whatsapp"#g' \
    "$f"
  grep -q '<meta name="robots"' "$f" || sed -i -e '0,/<head>/s#<head>#<head>\n<meta name="robots" content="noindex">#' "$f"
  n=$((n+1))
done
echo "previa.sh: $ramo, $n páginas sem destinos reais e com noindex"
