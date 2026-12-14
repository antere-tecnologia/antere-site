# Página inicial redesenhada (SIT-05)

As páginas do site (inicial, como-funciona, solucoes, calculadora, sobre, contato e 404) são montadas por `montar_inicio.py` (o antigo `build_site.py` foi retirado em
13/12/2026). Conteúdo das internas em `paginas/`. O formulário de proposta (`public/proposta.html`) não é montado daqui: o script só troca
o bloco `<style id="tema">` dele pelo `inicio.css`, para ficar no mesmo tema claro. As páginas legais seguem fora.

- `casca_antes.html`: head (tag do Google, site-config.js, fontes) e barra do topo; `{{CSS}}` recebe `inicio.css`.
- `inicio.css`: todas as cores em variáveis; sempre claro (sem tema escuro, decisão de 13/12/2026).
- `inicio_main.html`: as seções; `{{CTAS:<local>}}` vira o par "Receber proposta" e "Falar no WhatsApp" com o local na medição.
- `casca_depois.html`: rodapé e os scripts de sempre (UTM, chave do formulário, conversão, WhatsApp, cookies); `{{JS}}` recebe `inicio.js`.
- `inicio.js`: mini simulação (mesma tabela e conta da calculadora), medição sem dados digitados e o bloqueio do formulário fora do site
  oficial (prévias).

Montar: `python3 _src/inicio/montar_inicio.py` na raiz; depois `NODE_PATH=$(npm root -g) node testes/site.test.js`.
Prévia: endereços de branch do Cloudflare (`https://<branch>.antere-site.pages.dev`), com `noindex` (`public/_headers`).

Páginas de busca (MKT-08, 13/12/2026): `tef-integrado`, `pix-no-caixa` e `maquininha-integrada`, em `paginas/`, montadas pelo mesmo script.
Ficam fora do menu; os links saem de Soluções e das próprias páginas, e os endereços estão no `public/sitemap.xml` (que é editado à mão).

Calculadoras (QA de 13/12, BUG-01 a BUG-04): a leitura e os limites dos campos ficam em `calc_leitura.js`, incluído antes do script da
inicial e da calculadora. Valor: ponto é milhar e vírgula é centavo; taxa: ponto ou vírgula decimal; taxa entre 0,1% e 30%; valor até R$ 10 milhões.
