# TEC-75: o que conferir logo depois da troca de DNS (sáb 19/12, 10h, Brasília)

Lista pronta em 17/12 (SIT-06). A sessão do Site confere tudo isto uma vez, só leitura, logo depois do aviso "DNS trocado às HHhMM", e registra o
resultado no plano (`migracao_cloudflare_pages.md`). Os formulários não são enviados: webhooks bloqueados no navegador de teste.

## Estado antes da troca (17/12, 19h37)

- `www`: as 7 páginas abrem com e sem `.html` (200; `/calculadora/` → 308 para `/calculadora`; `/index` e `/index.html` → 308 para `/`).
- Raiz sem `www`: só `/` funciona (301 para `https://www.antere.com.br/`). Qualquer caminho (`/calculadora`, `/calculadora.html`,
  `/como-funciona`, `/proposta.html?...`) dá **404**: o encaminhamento da GoDaddy não leva o caminho (decisão de 06/12). É isso que o TEC-75 corrige.
- `legal.antere.com.br`: as 3 páginas abrem com e sem `.html`.

## 1. Páginas do site: 7 × com/sem `www` × com/sem `.html` (28 endereços)

Páginas: `/` (index), `como-funciona`, `solucoes`, `calculadora`, `sobre`, `contato`, `404`.

| Endereço | Esperado |
|---|---|
| `https://www.antere.com.br/<página>` | 200, servidor `cloudflare`, HTML igual à `main` |
| `https://www.antere.com.br/<página>.html` | 200, mesma página (o `index.html` vai com 308 para `/`) |
| `https://antere.com.br/<página>` | 301/308 para `https://www.antere.com.br/<página>`, levando o caminho |
| `https://antere.com.br/<página>.html` | 301/308 para o `www`, levando o caminho; no fim, 200 na página certa |
| `http://` (com e sem `www`) | 301 para `https://www…`, levando o caminho |
| Endereço inexistente (com e sem `www`) | 404 com a página "Página não encontrada" |

Mais: as 3 páginas de busca (`tef-integrado`, `pix-no-caixa`, `maquininha-integrada`) com e sem `www` e `.html`; `sitemap.xml` e
`robots.txt` com e sem `www`.

## 2. Formulário de proposta com ref e UTM

- `https://antere.com.br/proposta.html?ref=site_institucional&utm_source=teste&utm_medium=conferencia&utm_campaign=tec75` termina em
  `https://www.antere.com.br/proposta.html` **com a mesma query** (ref e as 3 UTM).
- O mesmo sem `.html` (`/proposta?...`) e com `www`.
- Link da bio do Instagram (`…/proposta.html?utm_source=instagram…`) com e sem `www`: abre o formulário, UTM preservadas.
- Na página: os campos da etapa 1 aparecem; "Receber proposta" da inicial leva ao `/proposta.html` com `ref` e as UTM da visita.

## 3. WhatsApp

- Links `wa.me` das 7 páginas e do formulário com "Olá! Vim pelo site da Antere" e a origem (UTM), com a visita começando sem `www`.

## 4. Páginas legais (`legal.antere.com.br`, cadastradas na Meta)

- `privacidade`, `termos` e `exclusao-dados`, com e sem `.html`: 200, servidor `cloudflare`, iguais à `main`; `/` abre a privacidade.
- Sem a faixa "Prévia de demonstração" e com o botão do WhatsApp abrindo.
- `termos.html#comunicacao` abre na seção 5.

## 5. Certificados e o resto do DNS

- Certificado válido em `antere.com.br` e em `www` (emissor, validade).
- MX, TXT (SPF, Meta, DMARC, DKIM do Resend e do Brevo) e os demais registros iguais à lista de `propostas/tec75_inventario_dns.md`.

## 6. Se algo falhar

- Volta do DNS conforme o TEC-75 (registros anotados antes da troca). O site em `www` não depende da raiz: se só a raiz falhar, o `www` segue no ar.
