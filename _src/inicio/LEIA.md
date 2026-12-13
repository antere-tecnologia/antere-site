# Página inicial redesenhada (SIT-05)

As páginas do site (inicial, como-funciona, solucoes, calculadora, sobre, contato e 404) são montadas por `montar_inicio.py`, não pelo `build_site.py` (que ainda gera as páginas antigas e não
deve ser usado para elas). Conteúdo das internas em `paginas/`; formulário de proposta e páginas legais seguem fora.

- `casca_antes.html`: head (tag do Google, site-config.js, fontes) e barra do topo; `{{CSS}}` recebe `inicio.css`.
- `inicio.css`: todas as cores em variáveis; tema claro por padrão e escuro pelo aparelho.
- `inicio_main.html`: as seções; `{{CTAS:<local>}}` vira o par "Receber proposta" e "Falar no WhatsApp" com o local na medição.
- `casca_depois.html`: rodapé e os scripts de sempre (UTM, chave do formulário, conversão, WhatsApp, cookies); `{{JS}}` recebe `inicio.js`.
- `inicio.js`: mini simulação (mesma tabela e conta da calculadora), medição sem dados digitados e o bloqueio do formulário fora do site
  oficial (prévias).

Montar: `python3 _src/inicio/montar_inicio.py` na raiz; depois `NODE_PATH=$(npm root -g) node testes/site.test.js`.
Prévia: endereços de branch do Cloudflare (`https://<branch>.antere-site.pages.dev`), com `noindex` (`public/_headers`).
