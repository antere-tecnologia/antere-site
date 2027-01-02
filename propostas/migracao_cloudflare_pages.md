# Migração do site e de legal.antere.com.br do Netlify para o Cloudflare Pages (plano de 10/11/2026)

**Decisão do Rodrigo (10/11):** www.antere.com.br e legal.antere.com.br saem do Netlify e vão para o Cloudflare Pages, com tudo no ar
até terça, 01/12/2026. O DNS fica na GoDaddy: mudam só os apontamentos de `www`, `legal` e da raiz. Nada de levar o DNS inteiro para a
Cloudflare. Até a migração, o Netlify fica no plano Free, sem upgrade.

**Motivo:** o plano Free do Netlify tem 300 créditos por mês e cada deploy de produção custa 15 (no máximo 20 por mês). O ciclo atual
estourou (305,6 créditos) e só renova em 16/11. Até lá nada publica (o deploy de `11e0a3e` ficou "Skipped").

## Regras até a migração

- Juntar as mudanças e publicar na `main` no máximo uma vez por semana, salvo urgência.
- `netlify.toml` tem a regra `ignore`: não publica quando nada em `public/` mudou desde o último deploy (conferido com o git: um commit
  só de `propostas/` sai 0 e cancela; um que muda `public/` sai 1 e publica; sem o commit anterior, publica).
- No Netlify, os deploy previews já estão como "Don't deploy pull requests" e os branch deploys só na produção.
- Os dois ajustes de 10/11 (`11e0a3e`: menu do 404 e razão social no topo de `exclusao-dados.html`) entram na primeira publicação
  possível: no Netlify depois de 16/11 ou já no Cloudflare Pages, o que vier primeiro.

## (a) O que o Netlify faz hoje

| Item | Onde | O que faz |
|---|---|---|
| Publicação | `netlify.toml` | `publish = "public"`, sem build (`command = ""`), mais a regra `ignore` acima. |
| Domínios | painel do Netlify | `www.antere.com.br` (principal), `antere.com.br` (raiz, redireciona para www) e `legal.antere.com.br` (desde 04/11). Certificados do Let's Encrypt emitidos pelo Netlify. |
| Regras do legal | `public/_redirects` | `https://legal.antere.com.br/` mostra `/legal/privacidade.html` (200). `https://legal.antere.com.br/*` mostra `/legal/:splat` (200). `http://legal…` redireciona para `https://` (301). |
| Cabeçalhos | `public/_headers` | `/assets/*`: `Cache-Control: public, max-age=31536000, immutable`. Todas as páginas: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`. |
| 404 | `public/404.html` | Página de erro do site, servida com status 404 em qualquer endereço que não existe. |
| HTTP para HTTPS | automático | Redireciona todo `http://` para `https://`. |
| Endereços `.html` | automático | Serve `/sobre.html` com 200, sem redirecionar. Os links do site, o sitemap, os canonicals e os endereços da Meta usam `.html`. |
| Variáveis de ambiente | — | Nenhuma (o time não tem variáveis e o site não tem build). A configuração em tempo de execução está em `public/site-config.js`. |
| Formulários, funções, Edge | — | Nenhum. O formulário de proposta vai direto para os webhooks do n8n. |

Fora do Netlify, mas dependendo do domínio:
- **CORS dos webhooks do n8n:** só aceitam a origem `https://www.antere.com.br` e `https://antere.com.br`
  (`antere-automacao/n8n/patches/site/cors_e_monitor_aplicar.json`). Num endereço `.pages.dev`, o formulário falha até a Operação
  liberar essa origem.
- **Monitor de entregas da Operação** (`Monitor_Entregas_Clientes`): confere as 3 páginas de legal.antere.com.br e o site.
- **Páginas legais:** carregam `https://www.antere.com.br/site-config.js` pelo endereço completo, o que continua funcionando.

## (b) Configuração no Cloudflare Pages (a partir do GitHub)

Dois projetos, ligados ao repositório `antere-tecnologia/antere-site`, branch de produção `main`. O Pages não aceita regras por domínio
no `_redirects` (as do legal), então o legal vira um segundo projeto, com as 3 páginas na raiz. O script `cloudflare/montar.sh` monta a
saída de cada um (testado localmente).

| | Projeto 1: `antere-site` | Projeto 2: `antere-legal` |
|---|---|---|
| Framework preset | None | None |
| Build command | `sh cloudflare/montar.sh www` | `sh cloudflare/montar.sh legal` |
| Build output directory | `dist-www` | `dist-legal` |
| Root directory | (raiz do repositório) | (raiz do repositório) |
| Domínio personalizado | `www.antere.com.br` | `legal.antere.com.br` |
| Preview deployments (Branch control) | None (só `main`) | None (só `main`) |
| Build watch paths (opcional) | incluir `public/*` e `cloudflare/*` | incluir `public/legal/*` e `cloudflare/*` |
| Variáveis | nenhuma | nenhuma |

O que o script faz:
- **www:** copia `public/` inteiro, inclusive `_headers` (que o Pages entende igual). Troca o `_redirects` do Netlify por regras
  `/<página>.html → /<página> 200`, uma para cada página do site e das legais.
- **legal:** copia as 3 páginas legais para a raiz. Cria `_redirects` com `/ → /privacidade 200` e as 3 regras `.html`, e
  `_headers` com os 3 cabeçalhos de segurança.

Por que as regras `.html`: o Pages, por padrão, redireciona `/x.html` para `/x` (308). As regras 200 servem a página no mesmo endereço
`.html`, sem redirecionar, como hoje e como cadastrado na Meta. **Isso precisa ser confirmado no teste (d).** Se o Pages ainda
redirecionar:
1. Plano B: uma Pages Function só nos 3 endereços legais (dentro do plano gratuito).
2. Plano C: aceitar o 308, com a Operação ajustando o monitor e conferindo com a Meta.

Limites do plano gratuito: 500 builds por mês, banda e requisições ilimitadas, até 100 domínios por projeto. Builds de commits que só
mexem em `propostas/` não custam nada; com os "build watch paths", nem rodam.

## (c) Troca na GoDaddy (só www, legal e a raiz)

**Não tocar:** o TXT da Meta, o SPF, o DKIM, o DMARC, os MX, os registros do Brevo e do Resend e qualquer outro TXT ou CNAME que não
seja `www`, `legal` ou o `@` (A).

**Antes da noite da troca (D-1):**
1. Fotografar (print ou exportação) a zona DNS inteira de `antere.com.br` na GoDaddy. É a referência da volta.
2. Anotar os valores atuais de `www` (CNAME), `legal` (CNAME → `antere-site.netlify.app`) e `@` (registros A).
3. Baixar o TTL de `www`, `legal` e `@` para 600 s (ou o menor que a GoDaddy permitir).

**Na noite da troca:**

| Registro | Hoje | Depois |
|---|---|---|
| `www` (CNAME) | Netlify (anotar) | `antere-site.pages.dev` (o endereço que o projeto 1 mostrar) |
| `legal` (CNAME) | `antere-site.netlify.app` | `antere-legal.pages.dev` (o endereço que o projeto 2 mostrar) |
| `@` raiz (A) | Netlify (anotar) | Encaminhamento da GoDaddy ("Forwarding") de `antere.com.br` para `https://www.antere.com.br`, permanente (301), sem mascaramento |

Sobre a raiz: o Pages só aceita o domínio raiz quando o DNS inteiro está na Cloudflare, o que foi descartado. Por isso a raiz vira um
encaminhamento da GoDaddy, que troca só os registros A do `@` e não mexe em TXT nem em MX. Conferir se o encaminhamento atende
`https://antere.com.br` (com certificado) e não só `http://`. Se não atender, a raiz fica no Netlify como está, só redirecionando para o
www, até achar outra solução. Isso não gasta deploy.

**Ordem:**
1. No Pages, adicionar o domínio personalizado em cada projeto. Ele mostra o CNAME esperado.
2. Trocar `legal` e conferir.
3. Trocar `www` e conferir.
4. Trocar a raiz e conferir.

**Volta (se algo falhar):**
1. Repor os valores anotados: `www` e `legal` voltam aos CNAME do Netlify, e `@` volta aos registros A anotados (desligando o
   encaminhamento).
2. O projeto do Netlify continua existindo, com os domínios cadastrados, até 2 semanas depois da troca. Não apagar antes disso.
3. Atenção: até 16/11 o Netlify está sem créditos. Uma volta antes dessa data cai num projeto que não publica nada novo, mas segue
   servindo o último deploy. Por isso a troca deve ser depois de 16/11.

## (d) Teste completo antes da troca (nos endereços .pages.dev)

Nos endereços provisórios `https://antere-site.pages.dev` e `https://antere-legal.pages.dev`, numa janela anônima:

1. **Status e endereço:** cada página abre com 200, no mesmo endereço `.html`, sem redirecionar:
   - site: `/`, `/como-funciona.html`, `/solucoes.html`, `/calculadora.html`, `/sobre.html`, `/contato.html`, `/proposta.html`;
   - legal: `/privacidade.html`, `/termos.html`, `/exclusao-dados.html`.
2. **Raiz do legal:** `https://antere-legal.pages.dev/` mostra a Política de Privacidade.
3. **404:** um endereço inexistente no site mostra a página 404 do site, com status 404, e o menu certo.
4. **Cabeçalhos:**
   - `/assets/` com `Cache-Control: public, max-age=31536000, immutable`;
   - as páginas com `X-Content-Type-Options`, `Referrer-Policy` e `X-Frame-Options`.
5. **Conteúdo do commit atual da main:** rodapé com a marca e o CNPJ; razão social sem ponto depois do F; menu do 404 com Calculadora;
   topo de `exclusao-dados.html` com a razão social.
6. **Aviso de cookies:** aparece; "Recusar" e "Aceitar" funcionam; a escolha fica gravada.
7. **WhatsApp:** o botão flutuante abre `wa.me/5511955032670` com a mensagem e a origem (UTM).
8. **Formulário:** a tela e as validações funcionam. O envio real ao n8n só funciona no `.pages.dev` se a Operação liberar
   temporariamente a origem `https://antere-site.pages.dev` no CORS dos webhooks. Se não liberar, o envio é testado logo depois da troca.
9. **Links internos:** rodapé, menu e caixa da LGPD apontam para `www.antere.com.br` e `legal.antere.com.br`.
10. **Testes do repositório:** `NODE_PATH=$(npm root -g) node testes/site.test.js` com tudo ok (rodam sobre `public/`).

**Depois da troca, nos endereços oficiais:**
- repetir os itens 1 a 7;
- `http://` vai para `https://`;
- `https://antere.com.br` vai para `https://www.antere.com.br`;
- os 3 endereços da Meta abrem com 200, sem redirecionar;
- um envio de teste do formulário ("ZZ TESTE", `delivered@resend.dev`), com a Operação conferindo e depois removendo;
- a Operação confere o monitor de entregas.

## (e) Data da troca

Proposta: **quinta-feira, 19/11/2026, às 21h (Brasília)**, com o clique do Rodrigo. Isso deixa:
- 16/11 (renovação do Netlify) antes da troca, para que uma volta caia num Netlify com créditos;
- de 16 a 18/11 para criar os projetos no Pages e fazer o teste (d);
- até 01/12 de folga, com uma segunda data reserva na **terça, 24/11, às 21h**.

**Quem faz o quê:**
- **Rodrigo (com o Claude no Chrome):** cria a conta e os 2 projetos no Cloudflare Pages, ligados ao GitHub, com a configuração de
  (b). Faz a troca na GoDaddy de (c).
- **Sessão Site:** acompanha, confere os testes (d) e ajusta o script ou as regras, se precisar.
- **Operação:** CORS temporário (opcional), monitor de entregas e conferência do envio de teste.

## Aprovado em 10/11 e próximos passos

Aprovado pelo Rodrigo: 2 projetos (`antere-site` e `antere-legal`); raiz por encaminhamento 301 da GoDaddy (ou mantida no Netlify só
redirecionando, se o 301 não funcionar com https); troca na quinta, 19/11, às 21h, reserva na terça, 24/11, às 21h. Os dois ajustes de
10/11 vão ao ar pelo Cloudflare Pages; o Netlify não publica mais nada.

- **16/11 (segunda), à noite:** parar os builds no Netlify (o site continua no ar com o último deploy) e criar os 2 projetos no Pages,
  sem domínio personalizado, pelo passo a passo enviado na conversa.
- **17/11 (terça):** teste (d) nos endereços `.pages.dev`; ajustes no `cloudflare/montar.sh`, se precisar.
- **18/11 (quarta):** véspera: foto da zona DNS, valores atuais anotados, TTL de `www`, `legal` e `@` em 600 s.
- **19/11 (quinta), 21h:** domínios personalizados no Pages e troca na GoDaddy, na ordem legal, www, raiz.

## Execução (registro da sessão do Site)

- **Qua 02/12, 22h32 (relógio da sessão; 23h21 no relógio do Rodrigo), G1:** branch `site-no-ar-f1e7879` criado exatamente em
  `f1e7879873f9bd2f2ad47c705a7164e3c5a95303`, sem commit novo, com o "sim" escrito do Rodrigo e exceção por escrito para a janela
  fechada dos detectores (nada toca no n8n). Antes: site no ar no deploy Netlify `6af285dcb4cfb040afd35be3` (`f1e7879`), builds
  parados. A montagem vai pelo "Build command" do painel do Cloudflare (o branch não leva script).
- **Qui 03/12, 0h17, G2 (Rodrigo, com o Claude no Chrome):** projeto `antere-site` no Cloudflare Pages (Default account, sem o domínio
  antere.com.br na conta, como previsto), produção `site-no-ar-f1e7879`, deploy do commit `f1e7879` (`09357d4b.antere-site.pages.dev`),
  build command do roteiro, saída `dist-www`, prévias: None, app do GitHub só no `antere-site`, sem domínio personalizado, DNS ou cobrança.
- **Qui 03/12, 0h17, conferência de `https://antere-site.pages.dev` (sessão do Site, só leitura), contra o `public/` de `f1e7879`:**
  - 200 e conteúdo idêntico, byte a byte, no mesmo endereço: `/`, `/como-funciona.html`, `/solucoes.html`, `/calculadora.html`,
    `/sobre.html`, `/contato.html`, `/proposta.html`, `/legal/privacidade.html`, `/legal/termos.html`, `/legal/exclusao-dados.html`,
    `site-config.js`, `robots.txt`, `sitemap.xml` e `/assets/`.
  - Sem `.html` (`/sobre`, `/calculadora`, `/proposta`, `/legal/privacidade`): 200. Com barra no fim (`/sobre/`): 308 para `/sobre`.
  - Endereço inexistente: 404 com a página `404.html` idêntica.
  - Cabeçalhos: `x-content-type-options: nosniff`, `referrer-policy: strict-origin-when-cross-origin`, `x-frame-options: DENY`;
    `/assets/` com `cache-control: public, max-age=31536000, immutable`.
  - Única diferença: `/index.html` responde 308 para `/` (o Pages faz isso sozinho). O menu "Home" aponta para `index.html`, então
    o clique passa por um redirecionamento e cai em `/`. E-mails e anúncios usam `/`, que responde 200. `/404.html` também vai para `/404`.
- **Qui 03/12, 7h10, G3 (Rodrigo, com o Claude no Chrome):** projeto `antere-legal` no Cloudflare Pages (Default account, repositório
  `antere-site`), produção `site-no-ar-f1e7879`, deploy único do commit `f1e7879` (`18af637c.antere-legal.pages.dev`), build command do
  roteiro, saída `dist-legal`, prévias: None, sem domínio personalizado, DNS ou cobrança. Decisão do Rodrigo: o `/index.html` do
  `antere-site` fica com o salto para `/`, sem regra extra.
- **Qui 03/12, 7h10, conferência de `https://antere-legal.pages.dev` (sessão do Site, só leitura), contra `public/legal/` de `f1e7879`:**
  - `/` mostra a Política de Privacidade (200, idêntica byte a byte); `/privacidade.html`, `/termos.html` e `/exclusao-dados.html`
    respondem 200 no mesmo endereço, idênticas; o link interno `./exclusao-dados.html` da política responde 200.
  - Sem `.html` (`/privacidade`, `/termos`, `/exclusao-dados`): 200.
  - Cabeçalhos: `x-content-type-options: nosniff`, `referrer-policy: strict-origin-when-cross-origin`, `x-frame-options: DENY`.
  - Endereço inexistente: 404 padrão do Cloudflare (o projeto legal não tem página 404 própria; hoje, no Netlify, o legal mostra o
    404 do site). Nenhum endereço cadastrado (Meta, e-mails) aponta para página inexistente.
- **Qui 03/12, 7h12, correção (Rodrigo):** no `antere-legal`, "Preview deployments" estava em "All non-Production branches" (não em
  None, como registrado às 7h10); o Rodrigo mudou para None às 7h12. Nenhum preview tinha sido criado. O `antere-site` ele confere
  hoje e avisa.
- **Decisões do Rodrigo, qui 03/12, 7h15:**
  - TTL de 600 s em `www` e `legal` na GoDaddy hoje, qui 03/12, às 21h02, com a foto da zona DNS e os valores atuais anotados antes
    (1 gravação, com o "sim" dele).
  - A raiz (`antere.com.br`) fica no Netlify na primeira noite, redirecionando para www; encaminhamento pela GoDaddy numa noite própria
    logo depois da troca, testado com https.
  - Troca: seg 07/12, a partir das 22h38 (das 21h02 às 22h21 a novo painel grava o AUT-94 e o Coletor_Ambiente); G1–G4 até 0h30.
    Se o Google não tiver respondido até sex 04/12, a sessão do Site avisa para a decisão na conferência.
  - O 404 padrão do Cloudflare no legal pode ficar.
- **Qui 03/12, 8h40 (Rodrigo):** prévias do `antere-site` conferidas no Branch control: Preview branch em None (já estava salvo).
  Os dois projetos estão com as prévias desligadas.
- **Qui 03/12, 21h02:** TTL não feito (sem presença na sessão do Site; nada gravado na zona DNS).
- **Decisões do Rodrigo, sex 04/12, 7h10:**
  - TTL de 600 s em `www` e `legal` hoje, sex 04/12, às 21h20 (a restrição de sexta é para leitura em massa por causa da Cloudfy;
    mudar só o TTL na GoDaddy está liberado), com foto da zona e valores atuais anotados antes; nada mais na zona.
  - Troca de seg 07/12 pela forma B: a partir das 23h38, só depois de a Operação confirmar que a carga das 23h02 terminou
    (G1 23h38 `legal` no Cloudflare, G2 23h40 CNAME `legal`, G3 23h47 `www` no Cloudflare, G4 23h49 CNAME `www`; conferências até 0h20).
    Sem resposta do Google até seg 07/12, 21h, a troca vai para outra noite.
  - Raiz (`antere.com.br`) pela GoDaddy: qui 10/12, às 21h02 (ter 08 e qua 09/12 estão com o banco).
- **Sex 04/12, 21h20:** TTL não feito (sem presença na sessão do Site; nada gravado na zona DNS). Proposta do Rodrigo (sáb 05/12,
  0h10): TTL no dom 06/12, às 13h, antes da Fase 0 do banco (15h02), com o mesmo roteiro.
- **Dom 06/12, 13h49, valores atuais antes do TTL (consulta pública de DNS, resposta dos servidores da GoDaddy), para a volta:**
  | Nome | Tipo | Valor | TTL |
  |---|---|---|---|
  | `antere.com.br` (`@`) | A | `75.2.60.5` (Netlify) | 3600 s |
  | `www` | CNAME | `antere-site.netlify.app` | 3600 s |
  | `legal` | CNAME | `antere-site.netlify.app` | 600 s (já estava) |
  Sem mudança: NS `ns25/ns26.domaincontrol.com`; MX `smtp.secureserver.net` (0) e `mailstore1.secureserver.net` (10); TXT do `@`
  (SPF `include:secureserver.net -all` e verificação do Facebook); TXT `_dmarc` (`p=quarantine`), todos com 3600 s.
- **Dom 06/12, 14h05 (Rodrigo):** TTL de `@` e `www` mudado para 600 s na GoDaddy ("salvo na GoDaddy" confirmado depois), valores
  sem mudança. **Conferência às 14h52 (hora do Rodrigo; o relógio da sessão marcava 14h02):** os servidores da GoDaddy ainda
  responderam **3600 s** para o `@` (`75.2.60.5`); o `www` veio do cache público, sem leitura da GoDaddy; o `legal` segue com 600 s.
  TTL do `@` não confirmado.
- **Decisões do Rodrigo, dom 06/12:** a troca segue seg 07/12 a partir das 23h38, com ou sem resposta do Google (o teto era o limite
  da espera, não condição); se a resposta chegar negativa antes das 23h38, parar e avisar; a troca depende da confirmação da Operação
  do fim da carga das 23h02; a aba tokens do Formulario_Site_Proposta fica fora da noite da troca (a Operação marca depois do
  "ZZ TESTE"). Nenhuma espera em laço na sessão.
- **Dom 06/12, nova gravação do TTL (Rodrigo):** `@` e `www` salvos de novo com 600 s, conferidos na tela da GoDaddy depois de salvar.
  Consulta única às 14h04 (relógio da sessão): o servidor da GoDaddy (173.201.70.13) ainda respondeu **3600 s** para o `@`
  (`75.2.60.5`). TTL do `@` ainda não publicado nos servidores da GoDaddy.
- **Dom 06/12, "conferir de novo" (Rodrigo: uma só linha A `@`, TTL 600 na tela). Consulta única às 14h04 (relógio da sessão):**
  o `www` veio direto do servidor da GoDaddy (173.201.70.13) com **3600 s** (`antere-site.netlify.app`); o `@` veio do cache público
  (2771 s), sem leitura da GoDaddy. A tela da GoDaddy mostra 600, mas os servidores dela ainda respondem 3600 no `www` e, na
  leitura anterior, no `@`. Próxima consulta única: no início da conferência de seg 07/12, antes da troca.
- **Dom 06/12, 14h07 (hora do Rodrigo), TTL gravado (Rodrigo):** `@` (A `75.2.60.5`) e `www` (CNAME `antere-site.netlify.app`) com
  TTL personalizado de 600 s na GoDaddy, valores sem mudança, nenhuma outra linha alterada. Segundo o Rodrigo, as consultas
  anteriores (que mostraram 3600 s) foram feitas antes desta gravação. Consulta única de `@` e `www` direto na GoDaddy no início da
  conferência de seg 07/12, antes da troca; se o `www` ainda estiver em 3600 s, contar até 1 hora de propagação.
- **Dom 06/12, troca do legal (antecipada, exceção de domingo; "sim" do Rodrigo às 14h42):**
  - 14h38: consulta única direto na GoDaddy: CNAME `legal` → `antere-site.netlify.app`, TTL 600 s (valor da volta).
    `antere-legal.pages.dev` idêntico a `f1e7879` nas 4 rotas. Diferença aceita pelo Rodrigo: no legal servido pelo Netlify,
    o link da política para a exclusão de dados sai reescrito como `/legal/exclusao-dados` e dá 404; no Cloudflare ele fica
    `./exclusao-dados.html` e abre com 200.
  - G1 (Rodrigo): domínio `legal.antere.com.br` no projeto `antere-legal` (CNAME setup). G2 (Rodrigo): CNAME `legal` →
    `antere-legal.pages.dev`, TTL 600 ("legal salvo").
  - 14h58 (relógio da sessão): GoDaddy responde CNAME `legal` → `antere-legal.pages.dev` (600 s). `@` A, MX e TXT sem mudança.
    HTTPS de `legal.antere.com.br` ainda sem certificado (falha no TLS): o Cloudflare ainda não emitiu. Aguardando "Active".
- **Dom 06/12, 15h21, conferência do legal no Cloudflare (sessão do Site, só leitura): concluída.**
  - GoDaddy (97.74.102.13): CNAME `legal` → `antere-legal.pages.dev`, 600 s.
  - `https://legal.antere.com.br` servido pelo Cloudflare (`server: cloudflare`), certificado `CN=legal.antere.com.br`, emitido pela
    Google Trust Services, válido até 06/03/2027.
  - `/`, `/privacidade.html`, `/termos.html` e `/exclusao-dados.html`: 200, no mesmo endereço, idênticas byte a byte a `f1e7879`.
  - Cabeçalhos: `nosniff`, `strict-origin-when-cross-origin`, `DENY`. `http://legal.antere.com.br/privacidade.html` → 301 para https.
  - Lembrete das 15h40 cancelado (limite não foi necessário). O Netlify continua com `legal.antere.com.br` cadastrado (volta).
- **Decisões do Rodrigo, dom 06/12, 15h47:**
  - Raiz hoje às 16h38 (janela 16h38–16h41): encaminhamento 301 da GoDaddy, sem mascaramento, para `https://www.antere.com.br`;
    depois, conferência de http/https da raiz e dos 24 registros (MX e TXT idênticos).
  - Produção do Cloudflare de volta para a `main` (publica junto o `11e0a3e`): qui 10/12, às 21h02, com ou sem resposta do Google,
    desde que o `www` esteja estável desde seg 07/12.
  - Desligamento do Netlify: seg 21/12, às 21h02, se raiz e `www` saírem até 07/12.
- **Dom 06/12, 17h30 (Rodrigo presente na GoDaddy), consulta prévia da raiz (servidores da GoDaddy):** `@` A `75.2.60.5` com **600 s**
  (TTL confirmado); `www` CNAME `antere-site.netlify.app` com **600 s** (confirmado); `legal` CNAME `antere-legal.pages.dev` 600 s;
  sem AAAA no `@`; MX, TXT do `@`, `_dmarc`, `email`, `links`, `send` (MX e TXT), `resend._domainkey`, `contato` (Brevo),
  `brevo1/brevo2._domainkey.contato`, `secureserver1/2._domainkey` e `_autodiscover._tcp` anotados para comparar depois.
  Hoje: `https://antere.com.br` → 301 `https://www.antere.com.br/`; `http://antere.com.br` → 301 `https://antere.com.br/`.
- **Dom 06/12, 18h02–18h11 (Rodrigo): raiz salva na GoDaddy.** Encaminhamento `antere.com.br` → `https://www.antere.com.br`,
  permanente (301), sem mascaramento. `@` A agora `15.197.225.128` e `3.33.251.168`, TTL 1 h (substituiu `75.2.60.5`).
  24 → 25 registros (só pelo A duplo). Nenhuma oferta aceita.
  - Volta, se precisar: apagar o encaminhamento e recriar `@` A `75.2.60.5`, TTL 600.
- **Dom 06/12, ~18h15 (sessão do Site, só leitura): conferência da raiz concluída.**
  - `@` A: resolvedor sem cache (Cloudflare DNS) já responde `15.197.225.128` e `3.33.251.168`, 3600 s. Resolvedor do Google ainda
    com `75.2.60.5` em cache (expira em poucos minutos; TTL antigo era 600 s).
  - `http://antere.com.br/` e `https://antere.com.br/`, nos dois IPs: 301 → `https://www.antere.com.br/`. Certificado da raiz
    `CN=antere.com.br`, emitido pela GoDaddy, válido até 27/02/2027. Seguindo o redirecionamento: 200 em `https://www.antere.com.br/`
    (ainda Netlify).
  - Caminhos na raiz (`/calculadora`, `/privacidade`, `/calculadora.html`) dão 404 no encaminhamento da GoDaddy (não repassa o
    caminho). O site não tem links para a raiz com caminho; o Netlify antigo (`75.2.60.5`) também responde 404 hoje para
    `/calculadora` na raiz. Sem perda constatada.
  - Registros: MX (GoDaddy, autoritativo) igual; TXT do `@` (SPF e Meta) igual; comparação dos 18 registros anotados às 17h30
    (ignorando TTL) sem diferença fora do `@` A.
- **Dom 06/12, 18h17, decisão do Rodrigo:** aceito o 404 em endereços da raiz com caminho, desde que nenhum link em uso com cliente
  dependa disso. **Checagem da sessão do Site (~18h30, só leitura):**
  - `http(s)://antere.com.br/proposta.html`: 404 no encaminhamento novo. O Netlify (`75.2.60.5`) também responde 404 hoje para
    esse endereço e para `/calculadora.html` e `/index.html` na raiz; só `/` vai para o `www` (301). Ou seja, a raiz não levava o
    caminho junto nem antes. `https://www.antere.com.br/proposta.html`: 200.
  - Repositório do site (todos os branches): nenhum link `antere.com.br/...` sem `www`.
  - Repositório de automação (inclui textos do playbook e o código dos workflows): só `antere.com.br/proposta.html` como alvo do
    monitor "Site proposta" do UptimeRobot (TEC-59), que é interno.
  - n8n, 57 workflows ativos, lidos um a um: nenhum link `antere.com.br/...` sem `www`. Só aparece a origem `https://antere.com.br`
    na lista de CORS do formulário de contato (`Site_Contato_Webhook`), que é interno e não atrapalha.
- **Dom 06/12, 18h30, Rodrigo:** página da equipe com o Playbook conferida: o link oficial é
  `https://www.antere.com.br/proposta.html?ref=...`, com `www`. **A raiz fica como está, sem volta.** Monitor "Site proposta" do
  UptimeRobot trocado para `https://www.antere.com.br/proposta.html`.
  - Regra de lotes lembrada pelo Rodrigo: a leitura dos 57 workflows do n8n, um a um, foi leitura em massa na API fora do horário.
    Leitura em massa no n8n só no domingo depois de 01h, e nos dias úteis depois de 22h20, até 20 por minuto. Não repetir fora disso.
- **Seg 07/12, 23h38, decisões do Rodrigo:** G3 (`www.antere.com.br` no projeto `antere-site`, CNAME setup) e G4 (CNAME `www` →
  `antere-site.pages.dev`, TTL 600) às 23h47, depois do aviso de "carga concluída" da Operação; sem aviso até 23h47, ficam para 0h02.
  Envio "ZZ TESTE" (`delivered@resend.dev`) adiado para qui 10/12, com a Operação. Conferência de hoje inclui os formulários.
- **Seg 07/12, ~23h40, consulta prévia (sessão do Site, só leitura):**
  - GoDaddy (97.74.102.13): `www` CNAME `antere-site.netlify.app`, **600 s**; `@` A `15.197.225.128` e `3.33.251.168` (encaminhamento).
    `https://www.antere.com.br/` ainda no Netlify (200).
  - Formulários, Netlify (`www`) × Cloudflare (`antere-site.pages.dev`): `site-config.js` idêntico byte a byte; mesmos 4 webhooks do
    n8n (`site-contato`, `site-proposta-etapa1`, `site-proposta-etapa2`, `form-proposta-dados`); tags `<form>` e scripts de
    `proposta.html` e `contato.html` idênticos. A única diferença no HTML são os links internos que o Netlify reescreve
    (`/calculadora` em vez de `calculadora.html`). No Cloudflare, `/`, `proposta`, `contato` e `calculadora` são idênticos ao `f1e7879`.
- **Seg 07/12, mudança de horário (Rodrigo):** G3 agora (cadastro no Cloudflare, sem efeito no ar); G4 na janela 22h47–22h53, ou
  23h05 se não couber. Não depende mais do aviso de fim da carga da Operação (substitui a condição anterior). "ZZ TESTE" segue para
  qui 10/12. Janelas fechadas do detector (:24–:37, :42–:46, :54–:01): 22h47–22h53 e 23h05 estão fora delas.
- **Seg 07/12, 22h37, G3 feito (Rodrigo):** `www.antere.com.br` na lista de Custom domains do `antere-site`, status "Initializing"
  (passo "Complete DNS setup later"; a tela não tinha "Activate domain"). Sem efeito no ar: o `www` segue no Netlify até o G4 (22h47).
- **Seg 07/12, 22h51, G4 salvo (Rodrigo):** CNAME `www` → `antere-site.pages.dev`, TTL 600; 25 registros conferidos, nenhum outro
  alterado, encaminhamento da raiz intocado. Status no Cloudflare: "Initializing".
- **Seg 07/12, 22h52, conferência única (sessão do Site):**
  - DNS: GoDaddy (97.74.102.13) e resolvedor do Cloudflare respondem `www` CNAME `antere-site.pages.dev`, 600 s. `@` A
    (`15.197.225.128`, `3.33.251.168`), MX e TXT (SPF e Meta) sem mudança.
  - **HTTPS do `www` falha** (handshake TLS recusado: o Cloudflare ainda não emitiu o certificado; "Initializing"). `http://www` → 409.
    Quem já resolve o CNAME novo fica sem site e sem formulário até o status virar "Active". No `legal` (06/12) a emissão levou
    entre 15 e 40 minutos. `antere-site.pages.dev`: 200.
  - Teste do site (`testes/site.test.js`, local, sem rede): 35 ok, 0 falharam. Sem `package.json`, não há `npm test`.
  - Pendentes até o "Active": certificado, servidor `cloudflare`, páginas idênticas ao `f1e7879`, formulários no `www`, http → https,
    raiz → www.
  - Volta, se o Rodrigo decidir: CNAME `www` → `antere-site.netlify.app`, TTL 600 (o Netlify segue com o domínio e o certificado).
- **Seg 07/12, ~23h09, `www` "Active" no Cloudflare com SSL (Rodrigo).** Fora do ar para quem já resolvia o CNAME novo: de ~22h51
  a ~23h09 (certificado em emissão). Lembrete das 23h20 cancelado; sem volta do CNAME.
  - Conferência do Rodrigo pelo Chrome (23h09–23h12): servidor `cloudflare` (GRU), produção `f1e7879` (deploy `09357d4b`), 7 páginas
    200, formulários íntegros e sem referência ao Netlify, http → https, raiz → www, `legal` intacto.
  - Conferência da sessão do Site (~23h15, só leitura): certificado `CN=www.antere.com.br`, Google Trust Services, válido até
    08/03/2027; as 7 páginas (`/`, `proposta`, `contato`, `calculadora`, `como-funciona`, `solucoes`, `sobre`) e `site-config.js`
    idênticos byte a byte ao `f1e7879` (mesmos 4 webhooks do n8n); `http://www` → 301 https; `https://antere.com.br` → `https://www.antere.com.br/` (200).
  - **www, legal e raiz fora do Netlify.** Próximos: qui 10/12, 21h02, produção do Cloudflare de volta para a `main` (publica o
    `11e0a3e`) e "ZZ TESTE" com a Operação; seg 21/12, 21h02, desligar o Netlify.
- **Ter 08/12, ~6h56 (relógio da sessão), conferência da manhã (sessão do Site, só leitura):** `https://www.antere.com.br` com servidor
  `cloudflare`, certificado `CN=www.antere.com.br` (Google Trust Services, até 08/03/2027); as 7 páginas e o `site-config.js` idênticos
  byte a byte ao `f1e7879`; formulários com os mesmos 4 webhooks (`site-contato`, `site-proposta-etapa1`, `site-proposta-etapa2`,
  `form-proposta-dados`); `http://www` → 301 https; raiz → `https://www.antere.com.br/` (200); `legal` servido pelo `cloudflare` (200).

## Roteiro da produção de volta para a `main` (antecipada para qua 09/12, 23h02) e do "ZZ TESTE" (qui 10/12)

**O que muda no ar:** a `main` (`b2049bc`) difere do `f1e7879` em só 2 arquivos de `public/` (o `11e0a3e`): o menu do 404 com a
Calculadora e a razão social no topo de `legal/exclusao-dados.html`. Formulários, `site-config.js` e webhooks não mudam.

**Antes (sessão, só leitura, 21h02):** `www` e `legal` servidos pelo `cloudflare` e iguais ao `f1e7879`; GoDaddy sem mudança; deploy de
produção atual de cada projeto anotado (www: `09357d4b`; legal: anotar na tela).

**Passos (Rodrigo, no painel do Cloudflare; fora das janelas :24–:37, :42–:46, :54–:01):**
1. Workers & Pages → `antere-site` → Settings → Builds (Branch control) → Production branch: `site-no-ar-f1e7879` → `main` → Save.
   Prévias continuam "None". Build command e saída não mudam.
2. Deployments → se não começou um build da `main`, criar o build da produção pela `main` (botão de novo deploy/retry no último
   commit da `main`; se o painel não oferecer, a sessão propõe outra forma antes de qualquer gravação). Esperar "Success".
3. Repetir 1 e 2 no `antere-legal`.
4. Escrever "produção na main" com a hora e os ids dos dois deploys.

**Conferência (sessão, uma vez):** as 7 páginas do `www`, as 3 legais e o `404` iguais byte a byte à `main`; formulários com os mesmos
4 webhooks; certificado e servidor; `http` → https; raiz → www; `legal` com os cabeçalhos (`nosniff`, `strict-origin-when-cross-origin`,
`DENY`). Teste do site (`node testes/site.test.js`).

**Volta:** Deployments → deploy anterior (`f1e7879`) → "Rollback to this deployment", nos dois projetos; depois, Production branch de
volta para `site-no-ar-f1e7879`. DNS não muda em nenhum caso.

**"ZZ TESTE" com a Operação (depois da conferência, com a Operação pronta para conferir e remover):**
1. `https://www.antere.com.br/proposta.html`: etapa 1 com nome "ZZ TESTE Site 10/12 proposta", e-mail `delivered@resend.dev`,
   WhatsApp e CNPJ de teste combinados com a Operação (WhatsApp `5500…`, modo teste), aceite da LGPD; etapa 2 preenchida até o fim.
2. `https://www.antere.com.br/contato.html`: nome "ZZ TESTE Site 10/12 contato", o mesmo e-mail, mensagem "ZZ TESTE".
3. Quem envia: o Rodrigo pelo navegador (ou a sessão, só com o "sim" escrito). Um envio por formulário, sem repetir.
4. A Operação confere a chegada no n8n (execuções dos 4 webhooks), o lead, o aviso no Slack e o e-mail (entregue ao `delivered@resend.dev`),
   e remove os registros de teste. Anotar a hora de cada envio e o "conferido e removido" da Operação.
**Volta do teste:** nada no site; se algo falhar, a Operação diz o que ficou gravado e remove.

## Roteiro de seg 21/12, 21h02: desligar o Netlify

**Substituído (13/12):** roteiro novo em `propostas/tec57_desligar_netlify.md`, com a data de qua 16/12, 20h30.

**Condição:** `www`, `legal` e raiz fora do Netlify desde 07/12 (cumprida) e produção do Cloudflare na `main` estável desde 10/12.

**Antes (sessão, só leitura):** GoDaddy responde `www` → `antere-site.pages.dev`, `legal` → `antere-legal.pages.dev`, `@` A
`15.197.225.128`/`3.33.251.168` (nada aponta para `antere-site.netlify.app` nem `75.2.60.5`); `www`, `legal` e raiz servidos pelo
`cloudflare`/encaminhamento. Busca no repositório do site e nos textos conhecidos por `netlify.app` em uso.

**Passos (Rodrigo, no painel do Netlify, projeto `antere-site`):**
1. Domain management → remover `legal.antere.com.br`, `antere.com.br` e `www.antere.com.br` (nessa ordem; o principal por último).
2. Pausar o projeto: se o painel tiver a opção de pausar/desativar, usar; se não tiver, manter "Stop builds" ligado e não apagar o
   projeto (a remoção definitiva fica para outra decisão). Escrever "Netlify desligado" com a hora.

**Conferência (sessão, uma vez):** `www`, `legal` e raiz seguem 200/301 pelo Cloudflare/encaminhamento, com os mesmos certificados;
`antere-site.netlify.app` sem o site ou com a página de projeto parado.

**Volta:** recadastrar os três domínios no Netlify (o certificado do Let's Encrypt é reemitido em minutos) e, só se for voltar de fato,
apontar o CNAME `www` para `antere-site.netlify.app` (TTL 600). Enquanto o DNS apontar para o Cloudflare, a volta do Netlify não tem efeito no ar.

**Pendência de conteúdo (depois da resposta do Google):** a política (`legal/privacidade.html`, seção 5) cita o Netlify como hospedagem;
com o Netlify desligado, trocar por Cloudflare. Também sobram no repositório `netlify.toml` e o `_redirects` do Netlify em `public/`.
- **Ter 08/12, decisão do Rodrigo:** produção do Cloudflare de volta para a `main` antecipada para **qua 09/12, 23h02** (era qui 10/12
  21h02), pelo roteiro acima; o "ZZ TESTE" dos formulários fica na qui 10/12, com a Operação. Se trocar o branch não disparar o build,
  a sessão propõe a forma antes de gravar. Volta: "Rollback to this deployment" no `f1e7879` e o branch de volta.
  - Pontos para o Rodrigo decidir: (a) a grade da Operação de qua 09/12 já tem 4 gravações (21h02, 21h38, 22h02, 22h47); a troca do
    branch nos dois projetos seria a 5ª da noite (teto de 4), salvo exceção dele. (b) Na qui 10/12 a Operação pediu nenhum envio de teste
    do formulário entre 21h02 e 21h23 (patch 7 às 21h02, patch 8 às 21h38): o "ZZ TESTE" às 21h02 colide; proposta: 21h47–21h53.
  - Política (seção 5, Netlify → Cloudflare): mudança pronta em `propostas/politica_secao5_cloudflare.diff` (sobre a `main`; troca o
    item e a data para "9 de dezembro de 2026", ajusta o teste; 32 ok, 0 falharam). Só entra na `main` antes da troca se o conteúdo já
    puder mudar (resposta do Google à verificação do anunciante) e com o "sim" do Rodrigo; senão, fica para depois e a data muda para a
    do dia em que entrar.
- **Qua 09/12, decisão do Rodrigo (opção A):** a política (seção 5, Netlify → Cloudflare, "9 de dezembro de 2026") sai junto com a
  publicação de qua 09/12 23h02. O Google não está analisando (Google Ads pausado: prazo da verificação do anunciante vencido); o Rodrigo
  envia a verificação depois da publicação, com a política certa. A troca do branch conta no teto da sessão do Site, sem choque com a Operação.
  - Mudança aplicada sobre a `main` (`b2049bc`) num commit local, ainda não enviado: teste do site 32 ok, 0 falharam (com as regras do n8n).
    Vai para a `main` às 23h02, logo antes da troca do branch, para o build da produção já sair com ela (a `main` não publica nada antes
    disso: produção do Cloudflare no `site-no-ar-f1e7879`, prévias "None", Netlify com "Stop builds"). Se o commit local se perder, refazer
    pelo `propostas/politica_secao5_cloudflare.diff`.
  - Conferência depois da troca inclui `https://legal.antere.com.br/privacidade.html` (e `/`): seção 5 com Cloudflare e a data nova.
- **Decisões do Rodrigo de 08/12 (recebidas qua 09/12):**
  1. "ZZ TESTE" dos formulários: **qui 10/12, 21h47–21h53**, enviado pela sessão do Site pelo navegador dela (Playwright), com
     `delivered@resend.dev` e o CNPJ e o WhatsApp de teste que a Operação passar pelo Chicão até qui 10/12 18h. Um envio em
     `proposta.html` (etapas 1 e 2) e um em `contato.html`. A Operação grava às 21h02, 21h38, 22h02 e 22h38; a janela está livre.
     Sem os dados de teste até 18h, não envia e avisa. O ambiente da sessão alcança o host do n8n (conferido em 09/12, só a página inicial).
  2. Contagem do DNS (TEC-75): o A duplo da raiz já está nos 24 que achei (linhas 4 e 5 do inventário, e conto o SOA). Ver
     `propostas/tec75_inventario_dns.md`.
  3. Paga Legal: retomar a partir de qui 10/12, depois da publicação, pelo capítulo de pendências do site da especificação do funil.
  4. Qua 09/12, 23h02: confirmado o roteiro (política `d88def2` para a `main`, troca do Production branch pelo Rodrigo, conferência).
  5. Depois da publicação, o Rodrigo envia a verificação do anunciante no Google Ads.
- **Qua 09/12, novas decisões do Rodrigo:**
  1. "ZZ TESTE" dos formulários **mudou para qui 10/12, 23h47–23h53** (a Operação grava até 23h38 e limpa as linhas do teste entre 0h02
     e 0h23). Envia a sessão do Site pelo navegador dela: `proposta.html` (etapas 1 e 2) e `contato.html`, nome "ZZ TESTE", e-mail
     `delivered@resend.dev`, CNPJ = `CNPJ_TESTE` de `n8n/code/zzoptin0511/planejar.js` (antere-automacao, branch
     `claude/busy-mccarthy-mh9fss`; conferido que existe), lido pelo script sem digitar nem gravar; o WhatsApp de teste o Rodrigo digita
     na sessão na hora (não vai para arquivo). No plano, só a hora e o status de cada envio.
  2. DNS: falta 1 registro no inventário (2, se a tela não mostrar o SOA); o Rodrigo manda o print da tela até 18/12.
  3. Paga Legal: a partir de qui 10/12, depois da publicação; o Rodrigo informa o repositório até qui.
  4. Hoje, qua 09/12, 23h02: política na `main` e troca do Production branch, como no roteiro. Commit local `d88def2` conferido.
- **Qua 09/12, ~17h45, ajuste do Rodrigo:** a política não vai direto para a `main`. Com o "sim" dele, branch `claude/politica-cloudflare-0912`
  criado a partir da `main` (`b2049bc`) só com o commit `d88def2`; teste do site no branch: 32 ok, 0 falharam (com as regras do n8n).
  PR para a `main`: https://github.com/antere-tecnologia/antere-site/pull/1 — diff com 2 arquivos (`public/legal/privacidade.html` e
  `testes/site.test.js`), nenhum outro de `public/`. Às 23h02 o Rodrigo faz o merge e troca o Production branch; a sessão confere contra a `main`.
  O branch `claude/kind-galileo-2wjuc2` fica como está (AUT-52 e opt-in fora da `main`).
- **Qua 09/12, ~22h, item novo (Rodrigo): WhatsApp do site com a mensagem pronta "Olá! Vim pelo site da Antere".** Montado e testado no
  `claude/kind-galileo-2wjuc2` (commit `9fe87dd`), fora do PR #1.
  - Antes: 10 dos 13 links já abriam com "Olá! Vim pelo site da Antere e quero saber mais sobre as soluções."; 3 abriam sem texto (cartão
    da página de contato e os dois botões do formulário sem JavaScript). Agora os 13 levam só "Olá! Vim pelo site da Antere" (o script
    continua acrescentando "Origem: …" quando a visita tem UTM). O cartão do contato ganhou `data-wa` (origem e evento `whatsapp_click`).
  - A frase é a que `lib/origem_conversa.js` (antere-automacao) reconhece como origem `site` (saudação opcional, frase no começo); o prompt
    do agente reconhece "Vim pelo site da Antere" no começo, como já acontece hoje com o "Olá!" antes.
  - Teste novo: todo link `wa.me` de `public/` com o texto exato; teste do site no branch 36 ok, 0 falharam. Sobre a `main` (`b2049bc`) o
    commit entra sem conflito: 33 ok, 0 falharam.
  - Publicação proposta: depois do "ZZ TESTE" de qui 10/12, por um branch novo a partir da `main` só com esse commit e PR para a `main`
    (como o PR #1), com merge do Rodrigo; sugestão seg 14/12, 21h47 (janela livre da grade da Operação: 21h02, 21h38, 22h02, 22h38).
    Depois do merge: conferência dos 13 links no ar e um clique de teste no celular do Rodrigo (o agente responde como conversa do site).
- **Qua 09/12, ~22h20 (com o "sim" do Rodrigo):** branch `claude/whatsapp-mensagem-1412` a partir da `main` (`b2049bc`) só com o commit do
  WhatsApp (cópia do `9fe87dd`, `83fadf7`); teste 33 ok, 0 falharam; sem conflito com o PR #1 (juntos: 33 ok). PR:
  https://github.com/antere-tecnologia/antere-site/pull/2. **Publicação: seg 14/12, 21h47, merge do Rodrigo**; depois, a sessão confere os
  13 links no ar e o Rodrigo faz o clique de teste no celular. PR #1 não foi tocado.
- **Qua 09/12, 22h48, conferência antes da troca:** `www` e `legal` iguais ao `f1e7879`; PR #1 já com merge na `main` (`0f76421`, só política
  e teste; teste 32 ok, 0 falharam).
- **Qua 09/12, 23h41, conferência depois do aviso "produção na main" (mensagem chegou com hora e ids em branco):** **nenhum dos dois projetos
  serve a `main`.** `legal.antere.com.br/privacidade.html`, `/exclusao-dados.html` e o 404 do `www` iguais ao `f1e7879` (política com
  Netlify e "4 de novembro de 2026"; o mesmo em `antere-legal.pages.dev`). As páginas que não mudaram são iguais nos dois commits. Aguardando
  o Rodrigo conferir no painel o Production branch e a lista de Deployments dos dois projetos.
- **Qua 09/12, 23h39–23h51:** Production branch = `main` no `antere-site` (~23h39) e no `antere-legal` (23h47), confirmados; deploy automático
  "Enabled" nos dois (23h49). Trocar o branch não disparou build (o `0f76421` ficou como prévia; produção segue no `f1e7879`). Decisão do
  Rodrigo: commit novo na `main` por PR, só documentação. Branch `claude/readme-cloudflare-0912` (`7ff4839`, 1 linha do `README.md`, nada em
  `public/`): https://github.com/antere-tecnologia/antere-site/pull/3. Merge do Rodrigo entre 0h02 e 0h23; se o build não começar, não clicar e avisar.
- **Qua 09/12, 23h53, merge do PR #3 (Rodrigo) → produção na `main` (`2c810b9`).** Deploys de produção "Success": `antere-site` `8215b4d1`
  (23h54m20s) e `antere-legal` `842d1599` (23h54m08s).
- **Qua 09/12, ~23h58, conferência contra a `main` (sessão do Site, só leitura): concluída.**
  - `www`: as 7 páginas, `site-config.js` e o 404 (resposta 404 de uma página inexistente) idênticos byte a byte à `main`; os 4 webhooks
    (`site-contato`, `site-proposta-etapa1`, `site-proposta-etapa2`, `form-proposta-dados`).
  - `legal`: `/privacidade.html`, `/termos.html`, `/exclusao-dados.html` e `/` idênticos à `main` (também em `www/legal/…`). Política no ar com
    **Cloudflare** na seção 5 e "Última atualização: 9 de dezembro de 2026"; `exclusao-dados` com a razão social no topo (`11e0a3e`).
  - `http://www` → 301 https; `http://legal` → 301 https; raiz → `https://www.antere.com.br/` (200). Cabeçalhos do `legal`: `nosniff`,
    `strict-origin-when-cross-origin`, `DENY`. Certificados: `www` até 08/03/2027, `legal` até 06/03/2027.
  - Teste do site na `main`: 32 ok, 0 falharam (com as regras do n8n).
  - **Produção do Cloudflare de volta na `main`.** O branch `site-no-ar-f1e7879` pode ser apagado em ~1 semana (com o "sim"). Próximos:
    "ZZ TESTE" qui 10/12 23h47; PR #2 (WhatsApp) seg 14/12 21h47; Netlify desligado seg 21/12 21h02; verificação do anunciante pelo Rodrigo.
- **Qui 10/12, decisão do Rodrigo (MKT-21):** a verificação do anunciante não será feita na conta atual do Google Ads (pessoal do Rodrigo);
  o Ads vai para uma conta nova da empresa no fim de semana. Depois, a sessão troca a tag `AW-18479570694` pelo código novo num PR (o
  Rodrigo manda o código quando a conta existir). Levantamento na `main` (`2c810b9`): `AW-18479570694` em `_src/componentes.py` (4), nas
  8 páginas de `public/` (5 cada; `proposta.html` 4), nas 3 legais (3 cada) e no teste (2); rótulo de conversão `4-TPCPzV6ZcdEIa-3-tE` em
  `_src/componentes.py` (2), nas 8 páginas (1 cada) e no teste (1). A conta nova traz também um rótulo de conversão novo: pedir junto.
  A política (seção 5, Google Ads) não cita o ID; não muda.
- **Qui 10/12, Rodrigo:** repositório do site da Paga Legal ainda indefinido (outra conta do GitHub ou outra ferramenta); ele confere no fim de
  semana. **Paga Legal não começa até lá**; a sessão segue com a lista da Antere. Lembrete do "ZZ TESTE" ajustado (sem a retomada do Paga Legal).
- **Qui 10/12, 21h16, simulação do "ZZ TESTE" (sessão do Site, nada enviado ao n8n):** script Playwright no site no ar com os webhooks
  interceptados (respostas simuladas). `proposta.html`: etapa 1 → etapa 2 → tela final; `contato.html`: "Recebemos sua mensagem". Corpos
  conferidos só pelos nomes dos campos (etapa 1: nome, whatsapp, email, cnpj, caixas, produtos `tef`, LGPD, opt-in, UTM vazias,
  `ref=site_institucional`; etapa 2: lead_id, pedido_token, razao_social, sistema_pdv, lojas; contato: nome, email, telefone vazio, mensagem).
  CNPJ lido do `CNPJ_TESTE` pelo script, sem imprimir; WhatsApp fictício na simulação. Envio real às 23h47–23h53, com o "sim" do Rodrigo.
- **Qui 10/12, 23h40–23h41:** envio programado para 23h47 (tarefa em segundo plano `bxhp2eubi`) **cancelado a pedido do Rodrigo às 23h41**,
  antes de começar (parou na espera; nada enviado; nenhum processo ficou rodando). O envio real roda só quando o Rodrigo escrever "pode
  enviar" às 23h47, com o clique dele no comando; se a sessão reiniciar antes, nada é enviado e o Rodrigo é avisado.
  Limpeza dos registros do teste: **Operação, seg 14/12 22h12 (reserva 0h02)**, não hoje.
- **Qui 10/12, 23h51, "ZZ TESTE" enviado (sessão do Site, "pode enviar" do Rodrigo às 23h51; das 23h51m26s às 23h51m53s):**
  - `proposta.html` etapa 1 (`site-proposta-etapa1`): **200**, seguiu para a etapa 2.
  - `proposta.html` etapa 2 (`site-proposta-etapa2`): **200**, tela final.
  - `contato.html` (`site-contato`): **200**, "Recebemos sua mensagem".
  - Um envio por formulário, sem repetir. Limpeza dos registros: Operação, seg 14/12 22h12 (reserva 0h02).
- **Sex 11/12 (nada grava):**
  - PR #2: `main` (`2c810b9`) trazida para o `claude/whatsapp-mensagem-1412` por merge (`30b0a34`, sem conflito); teste do site com saída 0
    (33 ok, 0 falharam, com as regras do n8n); sem comentários nem revisões pendentes. Pronto para o merge do Rodrigo em seg 14/12 21h47.
  - Regra do Rodrigo de 10/12 ("Pix grátis e ilimitado, sem condição"), leitura da `main`: trechos que ligam o Pix ao C6 Pay ou a condição/volume:
    `proposta.html` (texto e descrição: "C6 Pay: crédito…, débito… e Pix grátis e ilimitado"); `calculadora.html` (descrição e topo: "taxas
    C6 Pay e PIX grátis pela conta C6 Bank"; campo "Faturamento mensal recebido via PIX"; nota "PIX recebido via conta C6 Bank tem tarifa
    zero, dentro da política vigente do C6 Bank para PJ"; resultado "Só no PIX, você deixaria de pagar R$ …/mês"); `index.html` ("Compare o
    que paga hoje em débito, crédito, parcelado e PIX com as condições reais C6 Pay"; "Adquirência C6 Pay: … PIX e link"); `solucoes.html`
    ("Adquirência C6 Pay: … PIX e link"). Nada alterado.
  - Proposta (só com o "ok"): link do Instagram `@antere.oficial` no rodapé.
- **Sex 11/12: PR #4 (Pix sem condição + Instagram no rodapé)**, branch `claude/pix-instagram-1412` a partir da `main` (`2c810b9`), commit
  `0a19aab`: https://github.com/antere-tecnologia/antere-site/pull/4. Teste com saída 0 (33 ok); sem conflito com o PR #2 (juntos 34 ok).
  Merge do Rodrigo em seg 14/12, depois do PR #2. Ponto para o Rodrigo: o resultado da calculadora diz "porque com a conta C6 Bank o PIX
  recebido é isento" (mantido, por ser o resultado da economia).
- **Dom 13/12, redesenho SIT-05 (decisões do Rodrigo de 13/12), primeira entrega: só a página inicial.** Branch `claude/redesenho-inicio`
  (a partir da `main` com os PRs #2 e #4), PR em rascunho: https://github.com/antere-tecnologia/antere-site/pull/5 — não publicar antes da
  aprovação. Teste 35 ok, 0 falharam. Prints antes e depois (390 e 1280 px, claro e escuro) enviados ao Rodrigo.
  - PR #4 atualizado com a regra do Pix de 13/12 ("somente no C6 Bank; nos demais bancos, condição de cada um"), commit `33a16b9`, no
    lugar do "sem condição" de 10/12; teste 33 ok. O merge de seg 14/12 já sai com a regra nova.
  - Migração: concluída (www 07/12, produção na `main` 09/12); o merge do PR #5 publica o site novo pelo Cloudflare, sem passo extra.
  - MKT-08: os rascunhos (prazo 11/12) não foram feitos nesta sessão; não há PR para 14/12. Páginas novas não tocam a página inicial
    (só arquivos novos, `sitemap.xml` e o gerador): sem conflito com o redesenho se forem feitas depois dele, no visual novo.
- **Dom 13/12, 15h15, decisões do Rodrigo:** cronograma aprovado (ajustes da página inicial ter 15 e qua 16/12; publicação qui 17/12 21h47,
  merge do PR #5 pelo Rodrigo com o "sim" e conferência no ar; `/solucoes` e `/calculadora` sex 18 e ter 22/12, publicação ter 05/01 21h47).
  - **MKT-08 atrasado:** rascunhos não entregues até 11/12 e nenhuma página em 14/12. Novas datas: 04, 08 e 11/01, no visual novo, dentro do
    prazo de 15/01.
  - "Tem mensalidade?": texto do Rodrigo aplicado no PR #5 (`d23dc7d`). Subtítulo do topo, "Problema e ganho", "Para quem é" e o termo de
    "Quem somos" ficam marcados ("Texto a aprovar") até o Rodrigo navegar na prévia.
  - Prévia: o Rodrigo liga no Cloudflare a prévia só do branch `claude/redesenho-inicio`. Já no PR #5: `X-Robots-Tag: noindex` nos endereços
    de branch e "Receber proposta" desligado fora de `www.antere.com.br` (conferido num endereço simulado de prévia: 0 pedidos ao formulário).
    A `/proposta.html` da prévia é o formulário real: não preencher.
  - **Link da bio do Instagram (MKT-20):** `antere.com.br/proposta.html?utm_source=instagram…` dá **404** (o encaminhamento da raiz não leva
    o caminho, decisão de 06/12); `www.antere.com.br/proposta.html?utm_source=instagram…` abre o formulário (200). Ajuste mínimo: trocar o
    link da bio para o endereço com `www` (sem mudança no site). O formulário manda `utm_source/medium/campaign` à Geração de Proposta, que
    grava a última origem e as UTM do contato (`code/geracao/contato_so_vazios.js`, TEC-07); a chegada ao card do RD como "Instagram" é da
    Operação conferir com um envio de teste.
- **Estado para o projeto do Claude Code (TEC-85, a partir de sex 18/12):**
  - PR #5 (rascunho): https://github.com/antere-tecnologia/antere-site/pull/5, branch `claude/redesenho-inicio` (`d23dc7d`), teste 35 ok.
    A página inicial é montada por `_src/inicio/montar_inicio.py` (não pelo `build_site.py`, que ainda gera a página antiga).
  - Falta até qui 17/12: respostas do Rodrigo aos 4 textos marcados e tirar as marcas; ajustes da prévia; trazer a `main` depois do merge de
    #2 e #4 (seg 14/12) e rodar o teste; conferência em 390 e 1280 px; publicação qui 17/12 21h47 e conferência no ar.
  - Depois: `/solucoes` e `/calculadora` (sex 18 e ter 22/12, publicação ter 05/01 21h47), botões com o texto novo nas outras páginas
    (ponto 13), MKT-08 (04, 08 e 11/01), troca da tag do Google Ads (MKT-21), Netlify (seg 21/12), branch `site-no-ar-f1e7879` (~16/12).
- **Dom 13/12, ~15h25, Rodrigo:** prévia ligada no Cloudflare só para o branch `claude/redesenho-inicio` (Custom branches; produção na `main`).
  Push no branch (`3344f01`, `_src/inicio/LEIA.md` de como a página é montada) para gerar o deploy de prévia; build em andamento às 15h26.
  Endereço esperado: https://claude-redesenho-inicio.antere-site.pages.dev/ (conferência única marcada para ~15h32).
  - Link da bio do Instagram: o Rodrigo troca para `https://www.antere.com.br/proposta.html` com os mesmos UTM; a conferência da origem
    Instagram no RD fica com a Operação.
  - **Para janeiro (TEC-75):** correção definitiva do caminho perdido na raiz sem `www` (`antere.com.br/<caminho>` → 404), junto com a ida
    do DNS para o Cloudflare: regra de redirecionamento `antere.com.br/*` → `https://www.antere.com.br/${1}` (301), levando o caminho e os UTM.
- **Dom 13/12, ~15h35, prévia conferida (sessão do Site, só leitura):** build "Deploy successful!" do `3344f01`. Endereço do branch:
  https://claude-redesenho-inicio.antere-site.pages.dev/ (e o do deploy, `https://0223adef.antere-site.pages.dev`). Página idêntica ao
  `public/index.html` do branch; `X-Robots-Tag: noindex` nos dois endereços; no celular (390 px), "Receber proposta" mostra o aviso da prévia,
  fica no mesmo endereço e não faz nenhum pedido ao formulário nem aos webhooks. Produção (`www.antere.com.br`) igual à `main`.
- **Dom 13/12, ajustes da prévia (Rodrigo, 15h50), PR #5 `f153bf3`:** números de processo mantidos; saem "acaba o erro" e "proposta em
  instantes"; "Receber proposta" só no topo e no fim, WhatsApp como link secundário, sem bolha (medição mantida); mini simulação com estado
  inicial e premissa; diagrama no topo (ilustrativo); "Quem somos" com o nome copiado da política publicada (termo do contrato pendente);
  prévia sem formulário real em todas as páginas (`site-config.js`; simulado num endereço de prévia: 0 pedidos ao n8n). Pix sem mudança.
  Teste 35 ok. O "prompt único" anexo não chegou à sessão: os itens dele além das 7 correções ficam para quando o anexo vier.
  Calculadora e `/calculadora`: fase 2 (sex 18 e ter 22/12).
- **Dom 13/12, prompt único colado pelo Rodrigo, PR #5 `5a38541`:** textos de 13/12 (subtítulo, pares problema/ganho, para quem é), nova ordem
  da página, linhas com filetes em vez de grades de cards, sem sobrancelhas, sem "terminais ilimitados", Quem somos com Termos de uso e sem
  selos internos; cookies de ~21% para 16% da tela no celular; verde do WhatsApp mais claro no escuro (8,98). Aceite: 0 px de rolagem lateral
  em 390 px, menu e FAQ abrem, tema troca sem recarregar. Teste 35 ok. Pendente: termo do contrato (Rodrigo). `/calculadora`: fase 2.
- **Dom 13/12, linguagem visual "Operação" (Rodrigo, 16h40), PR #5 `8ede4a2`:** tokens, Inter Tight + JetBrains Mono, cupom no topo (mesmo
  valor no PDV e no terminal, legenda), caminho PDV → terminal → recebível reestilizado, quatro números mantidos, numeração [01], etapas em
  colunas, mini simulação com total/crédito/taxa (faixa pelo total, economia sobre o crédito, estados de taxa menor e igual), "Antere é o
  nome comercial de" + nome da política. Aceite em 390 px: cupom começa a 532 px (dentro da dobra de 844), 0 px de rolagem lateral,
  APROVADA com contraste 5,02 (claro) e 9,80 (escuro), botão 7,1/6,8. Teste 36 ok.
  - Prévia sem destinos reais no HTML: `cloudflare/previa.sh` pronto e testado; depende de o Rodrigo acrescentar no comando de build do
    `antere-site`: `&& if [ -f cloudflare/previa.sh ]; then sh cloudflare/previa.sh dist-www; fi`. Até lá, a camada JS bloqueia (conferido
    no endereço real: 0 pedidos ao formulário).
  - A mensagem do Rodrigo chegou cortada no fim do "Aceite"; o que veio foi aplicado.
- **Dom 13/12, Rodrigo:** o comando de build do Cloudflare não muda (vale também para a produção); a prévia fica com a proteção por script e o
  `noindex` (cabeçalho). `cloudflare/previa.sh` fica no repositório, sem uso. O fim cortado do "Aceite" não traz critério novo (números de
  processo, mini simulação com a lógica e os estados, contraste AA no escuro, conferência em 390 px e no computador, claro e escuro: já cobertos).
  "Quem implanta": o Rodrigo passa o termo do contrato até qua 16/12; se não chegar, publica com o nome da empresa, como está.
- **Dom 13/12, 17h10, Rodrigo:** tema claro com fundo branco `#FFFFFF`; cupom e mini simulação (extrato e campos) com `#F6F6F3` e borda
  `#DDDCD6`, sem sombra. Contraste no branco: secundário 6,93, roxo 7,10, APROVADA no cupom 4,63 (AA). Divisórias `#DDDCD6` visíveis
  sobre o branco (conferido nas capturas). Escuro sem mudança. Teste 36 ok.
- **Dom 13/12, Rodrigo:** divisórias `#CFCEC7` no tema claro (um tom mais escuras sobre o branco); escuro sem mudança. Teste 36 ok.
- **Dom 13/12, 17h20, Rodrigo (substitui o ponto 21):** site sempre claro, com fundo branco, mesmo com o aparelho no modo escuro. Página
  inicial sem tema escuro (sem `prefers-color-scheme: dark`, `color-scheme: light`, logo claro sempre), PR #5 `f9439e0`; demais
  páginas na fase 2. Conferido com o aparelho em modo escuro (390 e 1280 px): fundo branco, texto #101010, cupom #F6F6F3, 0 px de rolagem
  lateral. Teste 36 ok.
- **Dom 13/12, 17h25, Rodrigo:** visual da página inicial APROVADO; publicação HOJE (no lugar de qui 17/12). "Quem implanta" sai só com o
  nome da empresa; o termo do contrato entra depois.
  - PR #5 contém a `main` (`2c810b9`) e os PRs #2 e #4 (heads `30b0a34` e `33a16b9` são ancestrais do `f9439e0`); teste 36 ok; tirado do
    rascunho (mergeable, clean); build da prévia "success".
  - Checagem do build de produção (simulado com o comando de build do painel sobre o `f9439e0`, host `www`): 5 links do formulário do n8n
    no HTML (no ar, a chave do formulário os leva a `/proposta.html` com `ref` e UTM) e 3 links `wa.me`; sem `noindex` (o `X-Robots-Tag` do
    `_headers` vale só para `*.antere-site.pages.dev` de branch); sem aviso de demonstração; tag do Google carregando e eventos
    `proposta_click` e `whatsapp_click` disparando; Pix na regra de 13/12; os quatro números; fundo branco com o aparelho em modo escuro.
  - Volta: no Cloudflare, `antere-site` → Deployments → deploy de produção anterior `8215b4d1` (`2c810b9`) → "Rollback to this
    deployment"; depois, no GitHub, "Revert" no PR #5 e merge do PR de reversão, para a `main` voltar a bater com o que está no ar.
- **Dom 13/12, 17h29, merge do PR #5 pelo Rodrigo → produção `66b5a66`** (com os PRs #2 e #4, que o GitHub marcou como incorporados).
  Deploy de produção do `antere-site` "success" (`6eb9ed4c`); `antere-legal` "success". Conferência (~17h40): `www` igual à `main`, servido
  pelo Cloudflare, sem `noindex`; celular e computador com o aparelho em modo escuro mostram a página clara; "Receber proposta" abre o
  formulário real (`/proposta.html?ref=site_institucional&utm_…`, sem envio); WhatsApp com "Olá! Vim pelo site da Antere" e a origem;
  link da bio do Instagram com `www` abre o formulário. Volta: rollback para `8215b4d1` (`2c810b9`) e revert do PR #5.
- **Dom 13/12, 17h34, Rodrigo:** todas as páginas internas (como-funciona, solucoes, calculadora, sobre, contato) ganham o layout novo hoje;
  substitui a decisão das 15h49. Prévia até 20h30, PR pronto até 21h, merge do Rodrigo; o que não ficar bom fica fora. A fase 2 do TEC-85
  passa a ter só o que surgir depois da publicação.
- **Dom 13/12, ~17h55, páginas internas no layout novo:** como-funciona, solucoes, calculadora, sobre, contato e 404 (gerador único
  `_src/inicio/montar_inicio.py` + `paginas/`), commit `f9154c2` no `claude/redesenho-inicio`. PR pronto para merge:
  https://github.com/antere-tecnologia/antere-site/pull/6 (mergeable, clean). Teste 36 ok. Prévia real conferida (cinco páginas: 200,
  `noindex`, igual ao branch, fundo branco com o aparelho em modo escuro). Checagem do build de produção nas 7 páginas: links reais de proposta
  (com ref e UTM) e `wa.me`, sem `noindex`, sem aviso de prévia, medição disparando, Pix na regra de 13/12, os quatro números na inicial e em
  Como funciona, sempre claro. Fora do PR: `proposta.html` (formulário) e as 3 páginas legais, que seguem como estão.
  - Volta: rollback para o deploy de produção do `66b5a66` (`6eb9ed4c`) e revert do PR #6.
  - Fase 2 do TEC-85: sem as páginas internas; só o que surgir depois da publicação.
- **Dom 13/12, 17h56 (Brasília):** a mensagem "Merge do PR #6 feito às HHhMM" veio sem a hora; a API mostra o PR #6 aberto e a `main` em `66b5a66`.
  A checagem de produção das 7 páginas fica para depois do merge real (lembrete de seg 14/12 21h40 de Brasília, 00h40 UTC de ter 15/12, mantido).
- **Dom 13/12, 18h02 (Brasília), PR à parte (prazo seg 14/12 21h):** branch `claude/proposta-clara-1412` (commit `8c4f023`, base `claude/redesenho-inicio`).
  `proposta.html` sempre clara no tema das outras páginas (bloco `<style id="tema">` com o `inicio.css`, via `montar_inicio.py`); tudo depois
  do `</head>` igual (campos, envio, ref/UTM, medição). `_src/build_site.py` retirado. O build do Cloudflare não roda gerador: o comando do
  painel só copia `public/` para `dist-www/` e escreve o `_redirects`. Teste 36 ok. Prévia (capturas locais) enviada ao Rodrigo.
- **Dom 13/12, 18h45 (Brasília):** nova mensagem "merge do PR #6 às HHhMM", de novo sem a hora; a API segue com o #6 aberto e a `main` em
  `66b5a66`. Checagem de produção adiada. PR #7 aprovado pelo Rodrigo e tirado do rascunho; a base passa para `main` logo depois do merge
  do #6 (antes disso, o #7 levaria junto todo o #6). Horários: a partir daqui, sempre de Brasília. Os horários "20h56" e "21h02" do
  relatório anterior estavam em UTC (eram 17h56 e 18h02 de Brasília). O lembrete de seg 14/12 21h40 já estava em Brasília (00h40 UTC).
- **Dom 13/12, 18h51 (Brasília): merge do PR #6** pelo Rodrigo, `main` em `d30e91e`. Deploy do Cloudflare com sucesso (antere-site e
  antere-legal). Conferência de produção às ~18h55: as 7 páginas em `www` iguais byte a byte à `main`, status 200 e servidas pelo Cloudflare;
  endereço inexistente dá 404. No navegador, com o aparelho em modo escuro, celular e computador: fundo branco; links de proposta para
  `/proposta.html?ref=site_institucional` com as UTM da visita; WhatsApp com "Olá! Vim pelo site da Antere" e a origem; sem `noindex`, sem
  aviso de demonstração, sem bolha do WhatsApp; tag do Google carregada. Nada enviado. Capturas enviadas ao Rodrigo.
  - PR #7 (formulário claro): base trocada para `main` às 18h53; 1 commit, sem conflito; pronto para o merge do Rodrigo.
  - Lembrete de seg 14/12 21h40 (Brasília): tirada a menção à limpeza das 22h12 da Operação; passa a conferir também o formulário se o #7 entrar.
  - Volta do #6: rollback para o deploy do `66b5a66` (`6eb9ed4c`) e revert do PR #6.
- **Dom 13/12, 19h22 (Brasília): merge do PR #7** pelo Rodrigo, `main` em `5680665`. Deploy do Cloudflare com sucesso (antere-site e
  antere-legal). Conferência às ~19h23: `/proposta.html` e `/proposta` com status 200, `proposta.html` igual byte a byte à `main`;
  `_src/build_site.py` fora da `main`. No navegador, entrando pelo "Receber proposta" da inicial com UTM de teste, celular e computador,
  aparelho em modo escuro: chega em `/proposta.html?ref=site_institucional&utm_source=…&utm_medium=…&utm_campaign=…`; fundo e campos brancos,
  controles nativos claros; os campos da etapa 1 e os 4 produtos presentes; validação na tela com erro em vermelho escuro; tag do Google
  carregada; `noindex` do formulário mantido (já existia). Webhooks bloqueados: nenhuma chamada de envio. Capturas enviadas ao Rodrigo.
  - Lembrete de seg 14/12 21h40 (Brasília): passa a conferir as 7 páginas e o formulário, todos já publicados. Ajuste feito às 19h24, dentro
    da janela fechada :24–:37 (escorregão; mudança só no agendamento, nada no site nem no n8n).
  - Volta do #7: rollback no Cloudflare para o deploy do `d30e91e` e revert do PR #7.
- **Dom 13/12, 22h, pedido do Rodrigo: adiantar o que estava para janeiro, só no repositório e na prévia, sem merge.**
  - **MKT-08 (22h09):** três páginas de busca (`tef-integrado`, `pix-no-caixa`, `maquininha-integrada`) no layout novo, no branch
    `claude/redesenho-inicio` (avançado para a `main` `5680665` e depois o commit `d32b1f6`). Links a partir de Soluções e no sitemap;
    fora do menu. Teste 37 ok. Prévia: 200, `noindex`, idêntica ao branch. Build de produção simulado sem `noindex` nem aviso, com proposta
    e `wa.me` reais. PR em rascunho: https://github.com/antere-tecnologia/antere-site/pull/9. Texto das páginas enviado para aprovação.
  - **TEC-57:** passo a passo do desligamento do Netlify (seg 21/12, 21h02) em `propostas/tec57_desligar_netlify.md`. Conferido em
    13/12 22h10, só leitura: `www` e `legal` em CNAME do Pages, raiz no encaminhamento, nada aponta para o Netlify; o projeto `antere-site`
    do Netlify segue com o deploy `6af285dcb4cfb040afd35be3` (`f1e7879`). O roteiro antigo, mais acima, fica como histórico.
- **Dom 13/12, 22h15 a 22h38 (Brasília), MKT-08 com outros bancos e adquirentes:** C6 primeiro; frase de cartão ("Além do C6 Pay, o TEF
  funciona com …") em TEF e maquininha; "Também recebemos Pix integrado pelo Bradesco, Itaú, Sicredi, Sicoob e Cielo." nas três, com a frase
  de custo mantida. Nomes conferidos com `n8n/lib/implantacao_paygo.js` (antere-automacao, `main`): todos, nenhum a mais; sem bandeiras e
  sem logos. Teste 37 ok (confere os nomes com o formulário de ativação). Aprovado pelo Rodrigo às 22h27. Push `ff215a1` às 22h38; prévia
  conferida (200, `noindex`, idêntica ao branch). PR #9 fora do rascunho às 22h38, `mergeable` clean; o merge é do Rodrigo.
  - Fica para um PR à parte: bandeiras de cartão (lista do Rodrigo) e o Pix da Sipag (confirmação da PayGo).
- **Dom 13/12, 22h41 (Brasília), Rodrigo:**
  - "Merge do PR #9 às __h", de novo sem a hora; a API mostra o #9 aberto. A `main` está em `92c4ae7` (PR #8, CLAUDE.md), que o branch do #9 já contém. Conferência de produção das páginas de busca fica para depois do merge real.
  - Lembrete de seg 14/12 21h40: confere também as três páginas de busca, se o #9 tiver entrado.
  - **TEC-57 remarcado:** o desligamento do Netlify sai de seg 21/12 21h02 (choque com gravação de risco da Operação) e vai para
    **qua 16/12, 20h30**. Conferência "antes" pela sessão às 20h20 (lembrete). Roteiro atualizado em `propostas/tec57_desligar_netlify.md`.
    20h30 cai na janela fechada :24–:37; a proposta é começar às 20h38. Fica a decisão do Rodrigo.
  - Bandeiras de cartão e Pix da Sipag: PR à parte, com a lista do Rodrigo e a confirmação da PayGo.
- **Dom 13/12, 22h43 (Brasília): merge do PR #9** (MKT-08), `main` em `23fc37a`. A hora veio em branco na mensagem; tirei da API. O merge
  caiu na janela fechada :42–:46. Deploy do Cloudflare com sucesso (antere-site e antere-legal). Conferência às ~22h48: as três páginas
  de busca, Soluções e a inicial em `www` iguais byte a byte à `main`; status 200, sem `noindex`; sitemap com os três endereços. No navegador,
  celular e computador, aparelho em modo escuro: fundo branco; proposta com ref e UTM; WhatsApp com a mensagem padrão; sem aviso de prévia;
  sem rolagem lateral. Nada enviado. Capturas enviadas ao Rodrigo.
  - Volta: rollback no Cloudflare para o deploy da `92c4ae7` e revert do PR #9.
  - Lembrete de seg 14/12 21h40 já inclui as três páginas. Lembrete novo do TEC-57: qua 16/12, 20h20.
- **Dom 13/12, 22h52 (Brasília), Rodrigo: TEC-57 às 20h40 da qua 16/12**, com a conferência "antes" às 20h38 (lembrete movido de 20h20 para 20h38).
  Roteiro ajustado: a janela :42–:46 começa 2 minutos depois do início; passo 1 (domínios) até 20h42, passo 2 (Unlink) e o aviso a partir de 20h47.
- **Dom 13/12, 22h54 (Brasília), Rodrigo: TEC-57 de uma vez a partir das 20h47 da qua 16/12**, com a conferência "antes" às 20h38 (mantida).
  Roteiro ajustado: se não terminar até 20h53 (janela :54–:01), continua às 21h02.
- **Dom 13/12, 23h a 23h21 (Brasília), pedidos do Rodrigo das 23h (QA de produção):**
  - **A, calculadoras (BUG-01 a 04):** PR https://github.com/antere-tecnologia/antere-site/pull/10 (`bc37ed6`, branch `claude/redesenho-inicio`),
    pronto para o merge. Leitura separada em `_src/inicio/calc_leitura.js`; taxa com ponto ou vírgula decimal; limites (taxa 0,1% a 30%, valor até
    R$ 10 milhões); faixa da mini simulação pelo total em cartão, com bloqueio de crédito maior que o total; mensagem por campo, sem letras. Teste 38 ok.
    Prévia conferida (igual ao branch; "1.5" e "1,5" iguais; mensagens).
  - **B, BUG-05:** tabela conferida com a aba `c6pay_taxas` (Leads Site, gid 1018233910), só leitura da aba de taxas, às 23h15: igual linha a linha.
    Na D+1, "8 mil a 30 mil" e "acima de 30 mil" têm as mesmas taxas na própria tabela oficial (débito 0,82%, crédito 2,95%, parcelado 2 a 6 2,14%,
    7 a 12 2,44%). Não é linha faltando. A aba tem hoje 30 linhas: as 27 de 15/10 mais "Adicional por parcela" na D+31 a 0,00%. Nenhuma taxa mudou.
  - **C a F:** prontos no branch local `claude/pr-b-1312` (`64c40a1`, em cima do `bc37ed6`), teste 39 ok. Vão para `claude/redesenho-inicio` e
    num PR novo depois do merge do #10 (o único branch com prévia).
  - **D, celular 390 px:** nenhuma página com rolagem lateral; na inicial, o cupom começa a 532 px e as três linhas (PDV, terminal, APROVADA)
    ficam visíveis na primeira tela, mesmo com a faixa de cookies; a nota e o código de barras ficam abaixo.
  - Pendências: bandeiras de cartão saem da lista (decisão do Rodrigo: não listar). Pix da Sipag fica para depois da confirmação da PayGo, junto
    com o formulário de ativação.
  - **G (TEC-57):** roteiro já estava como pedido (tudo de uma vez a partir das 20h47 da qua 16/12; conferência às 20h38).
- **Dom 13/12, 23h24 (Brasília), respostas do Rodrigo:**
  - "PR #10 mergeado às HHhMM": a API mostra o #10 aberto e a `main` em `23fc37a`. A checagem de produção das calculadoras espera o merge real.
  - Aviso neutro na calculadora: quando o campo só apagou uma letra, a mensagem fica sem borda vermelha e sem `aria-invalid` (o valor que ficou
    entra na conta). Commit `claude/pr-b-1312`; vai no PR de C a F. Teste 39 ok.
  - **Consentimento do Contato:** fica só a caixa na tela. **Item novo para janeiro, com a Operação:** gravar o "sim" do Contato no n8n (data e
    texto aceito). O envio do site não muda até lá.
  - **BUG-05, pedido à Operação:** a aba `c6pay_taxas` (Leads Site, gid 1018233910) tem **30 linhas** de taxa, não 27: as 27 de 15/10 mais 3 de
    "Adicional por parcela" na D+31, a 0,00%. A calculadora do site confere com ela, linha a linha (13/12, 23h15). **Operação: corrigir o número
    de linhas em `docs/afirmacoes_aprovadas.md` (seção 1, "Leitura de 15/10/2026": "27 linhas").** A sessão do Site não escreve no antere-automacao.
  - **Pix da Sipag:** continua aguardando a confirmação da PayGo; não entra no site antes disso.
- **Dom 13/12, 23h27 (Brasília): merge do PR #10** (calculadoras), `main` em `1c331c3`. O merge caiu na janela fechada :24–:37. Deploy do
  Cloudflare com sucesso (antere-site e antere-legal). Conferência às ~23h29 (só leitura): inicial e calculadora em `www` iguais byte a byte à `main`.
  No navegador, celular e computador, aparelho em modo escuro: mini simulação "1.5" → "Sua taxa atual já é menor"; "3.5" → R$ 44; crédito maior
  que o total → bloqueado com mensagem; taxa 45% → "no máximo 30%"; calculadora 5.000 a 1.5 + 20.000 a 3.5 → R$ 144; taxa 45% → bloqueado. Nada
  enviado. Capturas enviadas ao Rodrigo.
  - Volta: rollback no Cloudflare para o deploy da `23fc37a` e revert do PR #10.
  - `claude/pr-b-1312` rebaseado sobre a `1c331c3` (C a F + aviso neutro), teste 39 ok; sobe para `claude/redesenho-inicio` às 23h38 ou depois.
- **Dom 13/12, 23h38 (Brasília): PR de C a F aberto**, https://github.com/antere-tecnologia/antere-site/pull/11 (`944f4bf`, push às 23h38 em
  `claude/redesenho-inicio`). Prévia publicada e conferida: 200, `noindex`, idêntica ao branch nas páginas mudadas; capturas da prévia
  enviadas (inclui o aviso neutro). `mergeable` clean. Teste 39 ok. O merge é do Rodrigo.
- **Dom 13/12, 23h44 (Brasília): merge do PR #11** (itens B a F e aviso neutro), `main` em `b1f596e`. O merge caiu na janela fechada :42–:46.
  Deploy do Cloudflare com sucesso (antere-site e antere-legal). Conferência às ~23h45 (só leitura): 11 páginas em `www` iguais byte a byte à
  `main`. No navegador, celular e computador, aparelho em modo escuro: Soluções com o bloco de adquirentes e Pix (C6 antes das listas); inicial com
  "Fase 01/02/03", "Ver as sete etapas", a linha nova e a frase da implantação; "Pular para o conteúdo" no primeiro Tab; rodapé com "Termos de
  Serviço" e sem logos escuros; aviso neutro (sem `aria-invalid`, R$ 44); Contato pede a caixa antes de enviar; formulário com um só `h1`; fundo
  branco. Webhooks bloqueados: nenhum envio. Capturas enviadas ao Rodrigo.
  - Volta: rollback no Cloudflare para o deploy da `1c331c3` e revert do PR #11.
- **Seg 14/12, 0h02 (Brasília), PR #12** (pedido do Rodrigo de 13/12 23h49): https://github.com/antere-tecnologia/antere-site/pull/12 (`1882a99`).
  Faixa roxa do formulário com a frase do Pix completa; C6 Pay sem mudança; mesma troca em `_src/componentes.py`. No corpo das páginas, era o único
  lugar com a frase curta. Ficam curtas, porque passariam de 160 caracteres: as meta descriptions (e `og:description`) de `proposta.html`,
  `pix-no-caixa.html` e `calculadora.html`. Teste novo da frase completa no corpo de todas as páginas; 40 ok. Prévia publicada, idêntica ao
  branch; capturas enviadas. `mergeable` clean. Merge do Rodrigo: entre 0h02 e 0h23, ou amanhã fora das janelas.
- **Seg 14/12, 0h03 (Brasília): merge do PR #12** (frase do Pix completa no formulário), `main` em `a25f86e`, fora das janelas. Deploy com sucesso.
  Conferência às ~0h05 (só leitura): `proposta.html` em `www` igual byte a byte à `main`; no navegador, celular e computador, aparelho em modo
  escuro, a faixa roxa traz a frase completa e o C6 Pay sem mudança. Nada enviado. Capturas enviadas. Volta: rollback para o deploy da `b1f596e` e revert do #12.
- **Seg 14/12, 0h07, PR #13** (decisão do Rodrigo de 0h05: descrições ficam curtas, só a da calculadora ganha o "somente"):
  https://github.com/antere-tecnologia/antere-site/pull/13 (`2056c7b`). `description` e `og:description` da calculadora com "ilimitado somente no
  C6 Bank" (137 caracteres). Teste novo: toda descrição com "ilimitado" tem o "somente" e cabe em 160 caracteres; 40 ok. Prévia publicada,
  idêntica ao branch. `mergeable` clean. Merge do Rodrigo, fora das janelas.
- **Seg 14/12, 0h08 (Brasília): merge do PR #13** (descrição da calculadora), `main` em `d51edba`, fora das janelas. Deploy do Cloudflare com
  sucesso (antere-site e antere-legal). Conferência às ~0h09 (só leitura): `calculadora` em `www` igual byte a byte à `main`, sem `noindex`;
  `description` e `og:description` = "Simule quanto sua empresa economiza com as taxas do C6 Pay e o Pix grátis e ilimitado somente no C6 Bank,
  comparando com o que paga hoje." (137 caracteres). Volta: rollback para o deploy da `a25f86e` e revert do PR #13.
- **Seg 14/12, 21h41–21h43 (Brasília), conferência pós-publicação do lembrete (só leitura, uma vez):** `main` em `d51edba` (PR #13), sem mudança
  desde 0h08; deploys do Cloudflare com sucesso. Em `www`: as 7 páginas, `proposta.html` e as três páginas de busca (o PR #9 entrou em 13/12 22h43)
  com 200, servidor `cloudflare`, sem `noindex` no cabeçalho e iguais byte a byte à `main`; `sitemap.xml`, `robots.txt` e `site-config.js` iguais;
  páginas legais 200. No navegador, celular e computador, aparelho em modo escuro: fundo branco em tudo; "Receber proposta" com ref e UTM;
  WhatsApp com "Olá! Vim pelo site da Antere" e a origem; sem aviso de demonstração nem bolha; tag do Google carregada; formulário com os
  campos, os 4 produtos, controles claros e a validação na tela (webhooks bloqueados, nenhum envio); calculadoras com os estados ("1.5", R$ 44,
  crédito maior que o total e taxa 45% bloqueados; R$ 144 na calculadora); páginas de busca com links de Soluções, no sitemap, C6 antes dos
  outros bancos e adquirentes, sem rolagem lateral. Pix na regra de 13/12 no corpo das 11 páginas. Link da bio do Instagram com `www`
  (`/proposta.html?utm_source=instagram…`): 200; sem `www`: 404, como esperado até o TEC-75. Capturas enviadas ao Rodrigo.
- **Respostas do Rodrigo à conferência de seg 14/12 (aceita):**
  - Capturas `*_proposta_faixa_pix.png`: há dois envios com o mesmo nome. Os de 0h02 (13/12→14/12) são da **prévia** do PR #12
    (`claude-redesenho-inicio.antere-site.pages.dev`), por isso têm o aviso "Prévia de demonstração"; os de 0h05 são da **produção** (`www`, `main`
    `a25f86e`), sem o aviso. Daqui em diante, capturas de prévia e de produção vão com prefixo no nome (`previa_` e `producao_`).
  - Correção de 27 para 30 linhas em `docs/afirmacoes_aprovadas.md`: feita pela Operação em 14/12 (branch `claude/operacao-1112-nova`); entra na
    `main` do antere-automacao no próximo PR dela. Sai da lista do Site.
  - Consentimento do Contato gravado no n8n: virou o **AUT-153** (Operação). Sai da lista do Site.
  - TEC-57 confirmado: qua 16/12, "pode desligar" às 20h38 (lembrete `trig_011THdgMhk8BmPNgoHjFSouJ`) e desligamento a partir das 20h47.
- **Qua 16/12, 0h01–0h04 (Brasília), consentimento pelos termos** (decisão do Rodrigo de 15/12 23h56: "Falou conosco, tem permissão para falarmos no
  WhatsApp"): PR https://github.com/antere-tecnologia/antere-site/pull/14 (`4b3be30`, `claude/redesenho-inicio`).
  - Formulário, etapa 1: "Ao enviar, você aceita receber contato da Antere por e-mail, telefone e WhatsApp. Veja os termos." acima do "Continuar",
    com link para `legal.antere.com.br/termos.html#comunicacao`; sem caixa nova. Corpo da etapa 1 igual ao da `main` (17 chaves, teste).
  - Termos: seção 5 "Comunicação com você" (e-mail, telefone e WhatsApp sobre a proposta e o serviço; parar com SAIR ou pelo e-mail); seções
    seguintes renumeradas; data 16/12/2026. Política: item na seção 4 e como parar na seção 7; data 16/12/2026. Endereços das páginas legais iguais.
  - Fica fora: a versão de 27/11 do commit `0d10166` (branch `claude/kind-galileo-2wjuc2`), que tirava a caixa opcional do WhatsApp e mandava
    campos `optin_*` no envio (mudaria o payload). A caixa opcional atual continua como está.
  - Teste 41 ok; builds de produção simulados (www e legal) corretos; prévia publicada, idêntica ao branch; capturas enviadas.
  - **Escorregão:** o push do `4b3be30` saiu às 0h01, dentro da janela :54–:01 (faltou conferir a hora antes do push). Só no branch de prévia;
    nada na `main` nem no n8n.
- **Qua 16/12, 0h04 (Brasília): merge do PR #14** (consentimento pelos termos), `main` em `bf349c4`. Deploy com sucesso (antere-site e antere-legal).
  Conferência às ~0h07 (só leitura): `proposta.html`, `legal/termos.html` e `legal/privacidade.html` iguais byte a byte à `main`, 200, servidor
  `cloudflare`, sem `x-robots-tag` (o `proposta.html` tem o `noindex` próprio de sempre, no HTML). Frase acima do "Continuar"; o link "termos" abre
  `legal.antere.com.br/termos.html#comunicacao` já na seção 5; Termos e Política com o texto novo; fundo claro com o aparelho em modo escuro;
  nada enviado. Capturas `producao_*` enviadas. Volta: rollback para o deploy da `d51edba` e revert do PR #14.
  - **Erro encontrado (da sessão do Site, desde 13/12 17h29):** as 3 páginas legais carregam `https://www.antere.com.br/site-config.js`, e a
    proteção da prévia (13/12) só tratava `www.antere.com.br` e `antere.com.br` como site oficial. Em `legal.antere.com.br`, em produção, aparece a
    faixa "Prévia de demonstração" e o clique no WhatsApp ("Fale com a gente") não abre (conferido às ~0h09 nas 3 páginas). As conferências
    de 13 e 14/12 não abriram as páginas legais no navegador. Correção pronta no commit local `claude/redesenho-inicio` (site oficial inclui
    `legal.antere.com.br`; teste por endereço; 42 ok), **aguardando o "sim" do Rodrigo** para push, prévia e PR.
- **Qua 16/12, 0h12 (Brasília), "sim" do Rodrigo:** push do `88b0148` em `claude/redesenho-inicio` às 0h12 (hora conferida antes) e PR
  https://github.com/antere-tecnologia/antere-site/pull/15 (proteção da prévia não age em `legal.antere.com.br`). Prévia publicada; `site-config.js`
  da prévia igual ao branch. Conferido simulando `legal.antere.com.br` (páginas legais de produção + `site-config.js` da prévia): nas 3 páginas, sem
  a faixa e com o WhatsApp abrindo (WhatsApp interceptado, nada enviado); hoje em produção, com a faixa e o WhatsApp travado. Capturas enviadas.
  Teste 42 ok. Merge do Rodrigo fora das janelas; depois, conferência das 3 páginas legais em produção.
  - **Caixa opcional do WhatsApp no formulário:** continua por enquanto; sai junto com o AUT-133, no patch do `Formulario_Site_Proposta` de
    dom 27/12, coordenado com a Operação.
- **Qua 16/12, 0h13 (Brasília): merge do PR #15**, `main` em `be88ccc`, fora das janelas. Deploy com sucesso (antere-site e antere-legal).
  Conferência às ~6h33 (só leitura): `site-config.js` e as 3 páginas legais em produção iguais byte a byte à `main`. Em `legal.antere.com.br`
  (privacidade, termos e exclusão de dados): sem a faixa "Prévia de demonstração" e o clique no WhatsApp abre (WhatsApp interceptado, nada
  enviado). No www (inicial e formulário), também sem a faixa. Capturas `producao_*` enviadas. O erro durou de 13/12 17h29 a 16/12 0h13.
  Volta: rollback para o deploy da `bf349c4` e revert do PR #15.
- **Qua 16/12, 20h38 (Brasília), TEC-57, conferência "antes" (só leitura):** DNS (resolvedor do Cloudflare): `www` CNAME `antere-site.pages.dev`,
  `legal` CNAME `antere-legal.pages.dev`, raiz A `15.197.225.128` e `3.33.251.168` (encaminhamento); nada aponta para `antere-site.netlify.app`
  nem `75.2.60.5`. `https://www.antere.com.br/` 200 (`cloudflare`), igual à `main` `be88ccc`; `legal/privacidade.html` 200 (`cloudflare`);
  raiz → 301 `https://www.antere.com.br/`; `http://www` → 301 https. **"Pode desligar"** enviado ao Rodrigo às 20h39.
- **Qui 17/12, 19h37 (Brasília), SIT-06 (teste do Rodrigo das 19h16):** não reproduzido no `www`. Às 19h37, `https://www.antere.com.br/<página>` sem
  `.html` responde 200 com a página certa nas 7 páginas (curl e navegador); com `.html` também; `/calculadora/` → 308 para `/calculadora`;
  só `/Calculadora` (maiúscula) dá 404. `main` em `be88ccc`, sem mudança desde 16/12 0h13. Nada a corrigir no `_redirects` nem no gerador sem saber
  como a falha apareceu (pedido ao Rodrigo: navegador/aparelho, endereço exato e o que a tela mostrou). Sem `www` (`antere.com.br/calculadora.html`,
  `antere.com.br/como-funciona`): 404, como esperado até o TEC-75.
  - Lista do que conferir depois da troca de DNS do TEC-75 (sáb 19/12 10h): `propostas/tec75_conferencia_pos_troca.md`.
  - Links sem `www` ou sem `.html` (item 5): no repositório do site, nenhum. No antere-automacao (`main`), nenhum link que o cliente veja; só as
    origens autorizadas (CORS) `https://antere.com.br` dos webhooks `Site_Contato_Webhook` e `Formulario_Site_Proposta` (corretas), domínio de
    e-mail e testes. O n8n ao vivo não foi lido (leitura em massa só depois das 22h20).
- **Qui 17/12, 19h40 (Brasília), TEC-57 remarcado:** o Netlify não foi desligado em 16/12. Pré-condições conferidas de novo às 19h40 (só leitura):
  `www` CNAME `antere-site.pages.dev` (A e AAAA do Cloudflare), `legal` CNAME `antere-legal.pages.dev`, raiz A `15.197.225.128`/`3.33.251.168`
  (encaminhamento); nada aponta para `antere-site.netlify.app` nem `75.2.60.5`; `www` 200 pelo `cloudflare`; nenhuma referência a `netlify` no
  código de produção do antere-automacao (workflows, src, dist, code, lib) nem em `public/`/`_src/` do site. Recomendação da sessão: desligar
  **depois** da troca de DNS do TEC-75 (sáb 19/12 10h) e da conferência pós-troca, num dia e hora sem gravação de risco da Operação. Google Ads:
  nenhum anúncio aponta para endereço sem `www` (Rodrigo).
- **Qui 17/12, decisão do Rodrigo:** TEC-57 (desligar o Netlify) **depois do TEC-75** e da conferência pós-troca; dia e hora a combinar. Roteiro
  `propostas/tec57_desligar_netlify.md` atualizado (conferência "antes" refeita minutos antes, já com o DNS na Cloudflare).
- **Qui 17/12, 19h42 (Brasília), TEC-57, correção do Rodrigo:** o Netlify **foi desligado em 16/12** (hora não registrada); substitui a anotação
  de 19h41 ("depois do TEC-75"). Conferência "depois" (só leitura):
  - Netlify (API, leitura): projeto `antere-site` com endereço principal `https://antere-site.netlify.app` (antes, `https://www.antere.com.br`):
    os domínios saíram. O projeto segue existindo, com o deploy `6af285dcb4cfb040afd35be3` (`f1e7879`), e `antere-site.netlify.app` ainda
    responde (200, servidor `Netlify`), como previsto no roteiro. `antere-tally-c6-guia` intocado.
  - DNS: `www` → `antere-site.pages.dev`, `legal` → `antere-legal.pages.dev` (A e AAAA do Cloudflare), raiz → encaminhamento da GoDaddy;
    nada aponta para o Netlify. `www` e `legal` 200 pelo `cloudflare`, iguais à `main` (`be88ccc`); `http://www` e a raiz → 301 para o `www`.
  - Formulário (`proposta.html?ref=site_institucional&utm_...`): 200, campos e os 4 produtos, ref e UTM na URL, nada enviado. Páginas legais
    (privacidade, termos, exclusão de dados): 200, sem a faixa de prévia, WhatsApp abrindo.
  - Nada dependia do Netlify: nenhum registro de DNS, redirecionamento ou código de produção (site e antere-automacao) aponta para ele.
  - Pendente (roteiro, seção 5, PR à parte com o "sim" do Rodrigo): tirar `netlify.toml` e o `public/_redirects` do Netlify do repositório e as
    menções ao Netlify como hospedagem no README.
- **Qui 17/12 (Brasília):** a falha de `www.antere.com.br/calculadora` das 19h16 foi um teste do Chicão que não se confirmou (Rodrigo); nada a
  investigar. **PR de limpeza do Netlify** ("sim" do Rodrigo): https://github.com/antere-tecnologia/antere-site/pull/16 (`f6aa253`, push às 20h02;
  o commit é de 19h59, o push esperou a janela :54–:01). Sai o `netlify.toml`; o `public/_redirects` fica só com comentários (o comando do painel
  apaga `dist-www/_redirects` com `rm` sem `-f`; sem o arquivo, o build pararia); README e `montar.sh` com o Netlify como histórico. `dist-www`
  gerado com o comando do painel idêntico ao da `main`; `montar.sh www` e `legal` ok; 42 testes ok; prévia publicada (200). `mergeable` clean.
  Merge do Rodrigo, fora das janelas.
- **Qui 17/12, 20h06 (Brasília): merge do PR #16** (limpeza do Netlify), `main` em `9bac9f3`, fora das janelas. Deploys com sucesso (antere-site e
  antere-legal). Conferência às ~20h07 (só leitura): no `www`, as 11 páginas (7 + formulário + 3 de busca) com e sem `.html`, 200 e iguais à `main`
  (só `/404.html` → 308 para `/404`, como antes: o build não muda); endereço inexistente → 404; `sitemap.xml`, `robots.txt`, `site-config.js` 200;
  `_redirects` e `_headers` não ficam públicos. Em `legal.antere.com.br`: as 3 páginas com e sem `.html` 200 (`cloudflare`), iguais à `main`; `/` abre a
  privacidade; sem faixa de prévia; WhatsApp abrindo. Formulário com ref e UTM, campos e os 4 produtos, nada enviado. Volta: revert do PR #16.
- **Dom 20/12, ~11h20–11h27 (Brasília), conferência do TEC-75 pedida pelo Rodrigo (só leitura, lista `tec75_conferencia_pos_troca.md`):**
  - **A troca de DNS não aparece.** NS no registro.br e nos resolvedores: `ns25/ns26.domaincontrol.com` (GoDaddy); "last changed" do domínio no
    registro.br: 13/08/2026; SOA com o mesmo serial de 08/12 (`2026120800`); raiz `@` A `15.197.225.128`/`3.33.251.168` (encaminhamento da GoDaddy).
  - Raiz: `https://antere.com.br/` e `http://antere.com.br/` → 301 `https://www.antere.com.br/` (como desde 06/12). **Com caminho, 404 (página em
    branco):** `/proposta.html` (com e sem ref/UTM), `/calculadora`, `/calculadora.html`, `/como-funciona`, também em `http://`.
  - `www`: as 7 páginas, formulário com ref e UTM (campos, 4 produtos, nada enviado), WhatsApp com a mensagem padrão, sem aviso de prévia, fundo
    claro com o aparelho em modo escuro. `legal.antere.com.br`: 3 páginas 200, sem faixa de prévia, WhatsApp abrindo.
  - Certificados (transparência de certificados; o proxy da sessão intercepta o TLS): `www` Google Trust Services até 08/03/2027; `legal` Google
    Trust Services até 06/03/2027; raiz GoDaddy até 27/02/2027. (Os Let's Encrypt eram do Netlify; não servem mais nada.)
  - E-mail e demais registros iguais ao inventário de 08/12: MX (`smtp`/`mailstore1.secureserver.net`), SPF, Meta, DMARC (`p=quarantine`), DKIM
    GoDaddy (`secureserver1/2`), Resend (`resend._domainkey`, `send` MX e SPF, `links`), Brevo (`contato`, `brevo1/2`), `email`, SRV autodiscover.
  - Regra do CLAUDE.md sobre o 404 sem `www`: **continua valendo** até a troca acontecer; texto novo proposto ao Rodrigo para depois.
- **Dom 20/12, Rodrigo:** a troca de DNS do TEC-75 **ainda está pendente**. Até ela acontecer, vale a regra do CLAUDE.md (o endereço sem `www` dá
  404 com caminho; links sempre com `www`). Depois da troca, a sessão roda de novo `propostas/tec75_conferencia_pos_troca.md` e propõe o texto
  novo da regra (já redigido na conversa de 20/12).
- **Dom 20/12, ~11h50 (Brasília), TEC-75 preparado (só repositório, sem gravar na `main`):** releitura pública às 11h48 igual ao inventário de 08/12
  (23 registros + SOA; sem DS no `.br`, DNSSEC desligado). Arquivo de zona para importar na Cloudflare: `propostas/tec75_zona_cloudflare.txt` (BIND,
  16 registros, validado com um leitor de zona; os 3 com código ou chave, que são a verificação da Meta, o código da Brevo e o DKIM do Resend, vão
  comentados, sem valor, para criar à mão copiando da GoDaddy). Passo a passo e checklist: `propostas/tec75_passo_a_passo_cloudflare.md` (zona e
  importação → conferência registro a registro, 19 na Cloudflare → regra de redirecionamento da raiz com caminho e query → troca dos servidores de
  nomes no registro.br → aviso da hora para a conferência).
- **Seg 21/12, 20h40 (Brasília), após o aviso "NS trocados às 14h10" (só leitura):** a troca **não aparece**. RDAP do registro.br: servidores de
  nomes `ns25/ns26.domaincontrol.com`, "last changed" 13/08/2026, status `active`; resolvedores do Cloudflare e do Google: os mesmos NS (TTL 3600).
  Nada caiu: `www` e `legal` 200, raiz `/` → 301 para o `www`, MX iguais. Raiz com caminho segue em 404. A lista pós-troca não foi rodada (nada mudou).
- **Qua 23/12, 0h16 (Brasília): troca dos servidores de nomes efetivada no registro.br** (pela GoDaddy, provedora do domínio): RDAP com
  `kimora.ns.cloudflare.com` e `remy.ns.cloudflare.com`, "last changed" 03:16:36Z. Zona na Cloudflare (conta Prismaops, Free): 20 registros (Rodrigo).
  - **Inventário corrigido:** faltava o TXT `dc-fd741b8612._spfm.send` = `v=spf1 include:amazonses.com ~all` (SPF do Resend; era o 25º da tela).
    Entrou em `tec75_inventario_dns.md` (linha 16a), em `tec75_zona_cloudflare.txt` (17 registros + 3 à mão = 20) e no passo a passo.
  - **0h19, propagação em curso:** resolvedores do Cloudflare e do Google ainda com os NS da GoDaddy em cache (TTL 3600). A zona da GoDaddy mudou hoje
    (SOA `2026122301`): a raiz passou de `15.197.225.128`/`3.33.251.168` (encaminhamento) para `15.197.148.33`/`3.33.130.190`, que servem a **página de
    estacionamento da GoDaddy** (`/lander`) em vez do 301 para o `www`, para quem ainda consulta a GoDaddy. `www`, `legal` e MX iguais. As consultas DNS
    diretas (UDP) da sessão são interceptadas pela rede dela (respostas vazias até para `cloudflare.com`): só dá para ler pelos resolvedores públicos.
- **Qua 23/12, 0h21 (Brasília), decisão do Rodrigo: esperar a propagação** (sem religar o encaminhamento na GoDaddy). Às 0h21 os resolvedores do
  Cloudflare e do Google já respondem `kimora/remy.ns.cloudflare.com`; raiz A `104.21.24.117`/`172.67.218.96` (proxy da Cloudflare). Raiz em HTTPS
  ainda falha (o proxy da sessão não conecta) e nenhum certificado novo da Cloudflare para `antere.com.br` aparece na transparência de certificados:
  esperado até a zona ficar "Active" e o certificado universal sair (em 07/12, no `www`, levou ~18 minutos). Em HTTP, o 403 visto vem do proxy da
  sessão, não da Cloudflare. Conferência completa no lembrete de 8h10.
- **Qua 23/12, 0h23 (Brasília), Rodrigo: zona `antere.com.br` Active na Cloudflare** (propagou em ~7 min) e certificado universal Active para
  `antere.com.br` e `*.antere.com.br`, até 22/03/2027. Conferência rápida da sessão às 0h25 (só leitura): `https://antere.com.br/` → 301
  `https://www.antere.com.br/`; `/como-funciona` → 301 `…/como-funciona`; `/calculadora.html` → 301 `…/calculadora.html`;
  `/proposta.html?ref=site_institucional&utm_…` → 301 `https://www.antere.com.br/proposta.html?ref=…&utm_…` (servidor `cloudflare`), final 200.
  Caminho e query preservados. Lista completa no lembrete de 8h10.
- **Qua 23/12, 8h11–8h14 (Brasília), conferência completa pós-troca (`tec75_conferencia_pos_troca.md`, só leitura): tudo passou.**
  - NS: `kimora/remy.ns.cloudflare.com` no Cloudflare e no Google (DoH) e no RDAP do registro.br (alterado 0h16). Raiz A/AAAA da Cloudflare (proxy).
  - Páginas: as 7 + as 3 de busca + `sitemap.xml` e `robots.txt`. Com `www`: 200 (`/index.html` e `/404.html` → 308). Sem `www`: 301 para o `www`
    com o mesmo caminho, final 200. `http://` (com e sem `www`) → 301 para `https://www…` com caminho. Endereço inexistente: 404 "Página não
    encontrada" (sem `www`: 301 e depois 404). Servidor `cloudflare`. HTML de todas igual à `main` (9bac9f3).
  - Proposta: `/proposta.html?ref=…&utm_…` e `/proposta?…` sem `www` → 301 com a query inteira, final 200; link da bio do Instagram idem.
    "Receber proposta" da inicial (visita sem `www`, com UTM) leva `ref=site_institucional` e as 3 UTM.
  - WhatsApp: `wa.me` com "Olá! Vim pelo site da Antere" nas 7 páginas; no formulário, com "Origem: teste / conferencia / tec75".
  - Legal: 3 páginas com e sem `.html` + `/`: 200, iguais à `main`, sem faixa de prévia, botão do WhatsApp presente; `termos.html#comunicacao` abre na seção 5.
  - Certificados (certspotter): emitidos pela Cloudflare em 23/12 para `antere.com.br` e `*.antere.com.br` (Let's Encrypt e SSL.com), até 23/03/2027.
  - DNS de e-mail igual ao inventário: MX GoDaddy (0 smtp / 10 mailstore1), SPF raiz, DMARC, DKIM GoDaddy (secureserver1/2), Meta, `email`, SRV
    autodiscover; Resend: `send` MX e TXT, `dc-fd741b8612._spfm.send`, `resend._domainkey` (218 caracteres), `links`; Brevo: `contato` e
    `brevo1/2._domainkey.contato`.
  - Tema claro no modo escuro (fundo branco), capturas `producao_` de celular e computador.
  - Pendente: teste de recebimento de e-mail (envio do Rodrigo).
- **Qua 23/12, 10h51 (Brasília): PR #17 mesclado pelo Rodrigo (main 546438a).** Entraram a regra nova dos links no `CLAUDE.md` (sempre `www`;
  a raiz redireciona levando o caminho) e os documentos de `propostas/`. `public/` igual à 9bac9f3. Conferência em produção às 10h52: as 11
  páginas do `www` e as 3 legais iguais à `main`; raiz `/como-funciona` → 301 para o `www`.
  - Os 3 commits antigos de código fora da `main` não entraram: frase do WhatsApp (já no ar), opt-in junto do botão (substituído pelo PR #14) e
    AUT-52. **AUT-52 (espera de 60 s e "Recebemos seu pedido") fica arquivado** por decisão do Rodrigo; rever depois do formulário novo de
    dom 27/12 (AUT-133), com dados de quantos pedidos passam de 30 s na consulta do CNPJ.
  - Pendente: teste de recebimento de e-mail (Rodrigo).
- **Sáb 26/12, 14h49–14h52 (Brasília): AUT-156 no site, PR #18 aberto** (pedido da Operação em 25/12; título aprovado pelo Rodrigo: "Recebemos seu
  pedido." / "Nossa equipe vai entrar em contato."; ordem invertida pelo Rodrigo: o site entra ANTES do AUT-156). Tela final da etapa 2 com o
  texto de rede quando a resposta é 200, `ok: true`, `status: "proposta_enviada"` e o `lojas` enviado ≥ 2; vence o escalonar; PDVet continua;
  1 loja, sem TEF, 409/erros e 200 sem status ficam na tela de hoje. Commit aaa2217 em `claude/redesenho-inicio` (push 14h49, remoto = local).
  Testes 43 ok. Checagem do build de produção e capturas `previa_` (3 lojas e 1 loja, celular e computador) ok. Merge do Rodrigo até ter 29/12, 13h.
  Aviso de ordem à Operação: repassado pelo Rodrigo (esta sessão não tem como mandar mensagem a outra sessão).
- **Seg 28/12 (Brasília), decisões do Rodrigo e conferências (só leitura):**
  - **PR #18 (AUT-156):** merge do Rodrigo na ter 29/12 entre 12h02 e 12h23; conferência em produção com `aut156_prod.sh` (scratchpad da
    sessão; ensaiado às 12h29 contra a produção de hoje: "NÃO ESTÁ NO AR", como esperado) e "está no ar" até 13h10 (a Operação depende às 13h20).
    Repasses à Operação (ordem: site antes do AUT-156) e à Playbook (texto da tela de rede) feitos pelo Rodrigo.
  - **TEC-57:** fica aberto; fecha na ter 05/01 se a produção estiver conferida depois do PR #18 e o Netlify não tiver sido usado como volta.
    Até lá, nada muda no Netlify. Lembrete de 05/01, 10h10.
  - **TEC-98 (13h45, DoH):** SPF, DKIM e DMARC publicados e válidos (raiz: SPF GoDaddy `-all`, DKIM secureserver1/2 e resend, DMARC
    `p=quarantine` relaxado; `send`: SPF do Resend; `contato`: DKIM brevo1/2, herda o DMARC da raiz). Rodrigo: comercial@antere.com.br passou em
    SPF, DKIM e DMARC; Resend e Brevo ficam com a Operação; relatórios do DMARC (hoje vão para a GoDaddy): rever em janeiro.
  - **SIT-06:** sem `www` já redireciona com o caminho desde 23/12 (reconferido às 13h45). Falta só a leitura do n8n ao vivo (hoje, 22h25);
    sem achado, fecha na ter 29/12.
- **Seg 28/12, 14h08 (Brasília): PR #18 (AUT-156) mesclado pelo Rodrigo** (antes do previsto para ter 29/12; main dda3fa7). Conferência em
  produção (só leitura, webhooks simulados no navegador): às 14h09 o deploy ainda não tinha chegado; às 14h12, **ESTÁ NO AR**: as 14 páginas
  iguais à main; 3 lojas → "Recebemos seu pedido." / "Nossa equipe vai entrar em contato.", sem escalonar, PDVet mantida; 1 loja → tela de hoje;
  sem faixa de prévia; `wa.me` com a origem; tema claro. Capturas `producao_` (celular e computador). Condição 1 do fechamento do TEC-57 cumprida.
- **Seg 28/12, 22h25–22h40 (Brasília), SIT-06, último item (só leitura, ≤ 20 leituras/min):** n8n ao vivo, 25 workflows ativos com texto ao
  cliente (formulário do site, contato, 04_Regua_Followup, réguas de aceite e implantação, descadastro, proposta TEF e PDF, boas-vindas, criação
  de lead, aceite, entregas, campanha e adesão PDVet, WhatsApp PDVet, escalonamento). **Nenhum link do site sem `www`**: só `www.antere.com.br`
  (calculadora na proposta TEF, CTA do site), e-mails @antere.com.br e as origens CORS `https://www.antere.com.br,https://antere.com.br`
  (corretas). Código do antere-automacao (main 13538223): idem, além de endereços de teste `ZZ_`. Limite: a busca foi pelo texto `antere.com.br`.
  Proposta: fechar o SIT-06 na ter 29/12.
- **Ter 29/12, 0h03 (Brasília):** **SIT-06 fechado** pelo Rodrigo, com a leitura de 28/12 como prova (e965295). **PR #19 aberto** (014e227 em
  `claude/redesenho-inicio`): D+31 com "menor taxa no crédito à vista" no lugar de "taxa menor" (calculadora e pergunta frequente de index e
  maquininha-integrada). Tabela da calculadora conferida com a aba `c6pay_taxas` em 29/12: igual. **Não mesclar** antes da resposta do Rodrigo
  sobre a tabela oficial do C6 (qua 30/12, 12h); se alguma taxa mudar, os valores fixos mudam no mesmo PR. Texto do n8n "a taxa mais baixa do
  mercado" (RECEBIMENTO no Formulario_Site_Proposta e no Formulario_Site_Abandono): para a Operação, via Rodrigo.
- **Ter 29/12, 0h06–0h13 (Brasília):**
  - **AUT-156 no www** (pedido para antes das 12h; a gravação da Operação às 13h38 depende disto): `aut156_prod.sh` às 0h06, **ESTÁ NO AR**;
    com 2 e com 3 lojas, "Recebemos seu pedido." / "Nossa equipe vai entrar em contato."; com 1 loja, a tela de hoje. Webhooks simulados no
    navegador, nenhum envio real.
  - **PR #19, commit 7f85624:** teste das taxas (parte 1). `testes/c6pay_taxas.json` (cópia da aba, 2026-12-29 00:05), teste "taxas do C6"
    no `site.test.js` (toda TABELA_C6 contra a cópia; caso que prova a falha; falha real provada mudando uma taxa e desfazendo) e seção
    "Taxas do C6" no README. 45 testes ok. Merge continua à espera da tabela do C6 (qua 30/12, 12h).
  - Parte 2 (planilha ao vivo × site): proposta para a Operação avaliar em janeiro, entregue ao Rodrigo; nada gravado.
  - "A taxa mais baixa do mercado" no n8n: com a Operação (Geração em ter 12/01, 22h38; rótulos do formulário e do abandono depois da prova).
- **Ter 29/12, 1h04 (Brasília), PR #19, commit 88671ac:** aviso do adicional por parcela do D+1 junto do resultado da calculadora ("Não inclui o
  adicional por parcela do D+1. O custo real do parcelado é maior."), só com venda parcelada em D+1; adicional na TABELA_C6 (0,99/0,69/0,69 no
  D+1, 0 no D+31) e no teste contra a cópia (24 valores); mini simulação da inicial usa só o crédito à vista (teste). 47 testes ok; capturas
  `previa_` dos 4 casos. Merge continua à espera da tabela do C6. JSON estático `c6pay_taxas.json`: aprovado pelo Rodrigo para janeiro, em PR
  próprio. Correção completa do parcelado (número médio de parcelas): proposta para janeiro, à espera da regra do C6.
- **Ter 29/12, ~1h10 (Brasília), decisões do Rodrigo:** aviso do D+1 do PR #19 aprovado (merge só depois da resposta sobre a tabela do C6, até
  qua 30/12 12h). JSON estático das taxas: PR na qua 06/01 (lembrete às 10h12), merge até sex 08/01, com as linhas do "Adicional por
  parcela"; a Operação liga a conferência em qua 27/01. Correção completa do parcelado: janeiro, depois das respostas do C6, com fórmula e
  exemplo numérico antes do PR (aceitar 1 parcela ou explicar por que o campo começa em 2).
- **Ter 29/12, 1h17 (Brasília): tabela do C6 confirmada pelo Rodrigo** (as taxas oficiais são as da aba `c6pay_taxas`; pendência retirada) e
  **PR #19 mesclado** (main 95e3e70). Conferência em produção às 1h19: as 14 páginas iguais à main; calculadora com "menor taxa no crédito à
  vista" e o aviso do adicional só no D+1 com parcelado (D+1 com parcelado R$ 198 e aviso; D+1 sem R$ 110; D+31 com R$ 380; D+31 sem R$ 308;
  celular e computador, sem aviso no D+31); pergunta frequente da inicial com o texto novo; raiz `/calculadora` → 301 para o www. Capturas
  `producao_`. Parcelado: 1 parcela = crédito à vista, sem o adicional (aprovado); a regra do adicional continua em aberto (fórmula em janeiro).
- **Ter 29/12, 15h04–15h12 (Brasília), AUT-133 (optin_versao), PR #20 aberto (f3bfb0f, não mesclar):** a etapa 1 passa a mandar
  `optin_versao: "site-v1-3010"`, a versão do texto da caixa de hoje, sem mudar a tela. A tabela `OPTIN_VERSOES` da Operação (5afd691e) só tem
  `site-v2-2711` (texto embutido de 27/11, que nunca foi ao ar); com `site-v1-3010`, o n8n de hoje descarta o opt-in. Merge só depois de a
  Operação incluir `site-v1-3010` com o texto da caixa e confirmar a R das 18h02. Proposta de 27/11: substituída em parte pela decisão de 15/12
  (aceite pelos termos, PR #14); a caixa opcional continua. Não há registro de dependência da advogada para estes textos.
- **Ter 29/12, 15h40 (Brasília), decisões do Rodrigo sobre o AUT-133:** caminho A aprovado (`site-v1-3010`, tela como está, caixa opcional
  continua); o texto v2 de 27/11 não vai ao ar; a retirada da caixa fica para decisão em janeiro (nada preparado). **PR #20 passado para
  rascunho** às 15h40; sai do rascunho só com a R da Operação confirmada e o teste contra o código dela passando (checagem às 19h12). Merge
  do Rodrigo qua 30/12 10h10 se a versão entrar às 18h02 (senão, dia seguinte à confirmação, mesmo horário); conferência em produção às 10h20.
  Sem espera pela advogada (o texto não muda).
- **Ter 29/12, 19h00–19h06 (Brasília), revisão da pouca visita (pedido do Rodrigo por voz, repassado pela sessão Playbook; "mergear agora"):**
  PR com título da inicial ("TEF, Pix e maquininha integrados ao seu PDV · Antere") e as páginas de TEF, Pix no caixa e maquininha integrada
  no rodapé de todas as páginas do gerador e na inicial ("Por produto"). Menu sem mudança (formato a decidir). Branch da sessão (sem prévia no
  Cloudflare): build de produção e capturas locais. 48 testes ok. Repositório do site público no GitHub: decisão do Rodrigo.
- **Ter 29/12, 19h13 (Brasília), PR #20 fora do rascunho:** a Operação aplicou o opt-in às 18h02 (Formulario_Site_Proposta d44cadfb → 769c558b,
  `site-v1-3010` no nó 02; backlog da Operação 9d90ad46) e `n8n/lib/optin_versao.js` tem `"site-v1-3010": "Quero receber a proposta e o
  acompanhamento da Antere pelo WhatsApp"`; o teste do site contra essa lib passa (48 ok). Merge do Rodrigo qua 30/12 10h10. PR #20 e PR #21
  conflitam só em `testes/site.test.js`: o que for mesclado por último recebe a main antes (checagem qua 30/12 9h38).
- **Ter 29/12, 19h39 (Brasília): PR #21 mesclado pelo Rodrigo** (main 62ba516). Conferência em produção às 21h08: título da inicial novo, as 3
  páginas de busca no rodapé (inicial, calculadora, TEF) e no bloco "Por produto" da inicial, as 3 respondem 200; as 11 páginas do www iguais à
  main **tirando o script do Cloudflare Web Analytics**, que passou a ser injetado antes do `</body>` (medição ligada no painel); legais iguais.
  Capturas `producao_`. A Política não cita a medição (sem cookies): avaliar menção.
- **Ter 29/12, 21h06 (Brasília), decisão do Rodrigo (revoga a opção A):** a caixa do WhatsApp sai do formulário, sem frase nova; texto completo
  só na Política; todo cliente que envia recebe proposta e mensagens por e-mail e WhatsApp. **PR #20 de volta ao rascunho às 21h07, título "NÃO
  MESCLAR"**; merge das 10h10 suspenso (lembretes de 9h38 e 10h20 cancelados). Commit 6689d1b: sem a caixa, `optin_whatsapp` sempre true,
  `optin_whatsapp_texto` = frase do `#t-contato`, `optin_versao` `site-v3-2912`; Política (seções 4 e 7) e Termos (seção 5) a partir dos textos
  de 27/11, data com `__DATA_PUBLICACAO__`. Travas nos testes: versão na tabela da Operação (hoje só v2 e v1) e marcador de data. Prévia e
  capturas feitas. Pedido de teste da Operação de hoje (`utm_campaign=zzteste_2912`) não é cliente.
- **Ter 29/12, 21h20–21h40 (Brasília), PR #20, commit 41da323 (rascunho, NÃO MESCLAR):** texto da Política e dos Termos aprovado pelo Rodrigo,
  com "use o link Descadastrar, quando houver no e-mail"; Política, seção 5: o Cloudflare conta as visitas e mostra só números agregados, sem
  cookies (documentação: agregado; conferido no ar: o script não grava cookie nem storage); título de cada etapa do formulário sem borda de foco,
  mantendo o foco do script (teste: clique e Enter, computador e celular). 50 testes ok + trava da data (e a da versão, contra a Operação).
  **No dia do merge** (marcado pelo Rodrigo depois da Operação confirmar `site-v3-2912` no ar): trocar a data, rodar os testes contra o código
  dela e tirar do rascunho pelo menos 1 hora antes. PR #21: conferência aceita. Prévia do menu com as 3 páginas em "Soluções": até sex 08/01,
  sem publicar (lembrete ter 05/01 14h12). O rodapé do formulário (`proposta.html`, fora do gerador) ainda não tem as 3 páginas de busca.
- **Ter 29/12, ~21h50 (Brasília), PR #20 aceito pelo Rodrigo, com 2 ajustes (commit 59da867):** vírgula em "use o link Descadastrar, quando
  houver no e-mail, ou escreva para…" (Política e Termos); item do Cloudflare termina em "nos mostra só números agregados." (sai "essa contagem
  não usa cookies").
  - **Verificação guardada (29/12, 21h20):** documentação do Cloudflare Web Analytics (developers.cloudflare.com/web-analytics, FAQ e
    data-metrics): dados agregados e amostrados no painel, coleta de página, referência, país, aparelho, navegador e sistema; "Cloudflare does
    not track individual end users across our customers' Internet properties"; não fala de cookies, IP nem fingerprinting. No site no ar
    (Playwright, /sobre e /calculadora): o beacon (static.cloudflareinsights.com e POST cloudflareinsights.com/cdn-cgi/rum) não gravou cookie,
    localStorage nem sessionStorage, não mandou nem recebeu cookie.
  - **Merge:** qua 30/12, 20h47, se o opt-in entrar (Operação aplica o Formulario às 19h38, reserva 20h02, e avisa `site-v3-2912` no ar; o
    Rodrigo passa o aviso). Aviso até 19h50: trocar a data, testes contra o código da Operação, tirar do rascunho até 20h30 (lembrete 19h51).
    Sem aviso até 20h10: seg 04/01 10h10 (lembrete 20h11). Nada na véspera de Ano-Novo.
  - Rodapé do formulário com os 3 links: junto com a prévia do menu (até 08/01). Repositório privado: conferência e passo a passo na ter 05/01,
    junto do TEC-57. Segmentos e página Sobre: tabela de opções até 08/01.
- **Qua 30/12, 01h23 (Brasília), TEC-57, só leitura:** Netlify desligado do domínio (DoH: `www` → `antere-site.pages.dev`, `legal` →
  `antere-legal.pages.dev`; as duas com `server: cloudflare`). Projeto `antere-site` do Netlify ainda existe, sem deploy novo (o último é o de
  09/11 23h47, commit f1e7879); `antere-site.netlify.app` mostra essa versão antiga, sem domínio. O branch `site-no-ar-f1e7879` ainda existe
  (f1e7879, ancestral da `main`) e não serve mais de volta (produção na `main`; volta = rollback do Cloudflare + "Revert" do PR).
  - **Rodrigo (30/12): "Apagar em 05/01".** No lembrete de ter 05/01 10h10: conferir, apagar fora das janelas, trocar no roteiro de volta da
    migração o passo do branch pelo caminho atual. Volta da exclusão: recriar o branch no mesmo commit.
- **Qua 30/12, 19h51 (Brasília), PR #20:** aviso da v3 não chegou; nada mudou (rascunho, "NÃO MESCLAR", 59da867, sem conflito). Backlog da
  Operação (leitura): lib com `site-v3-2912` e a frase exata; o opt-in de hoje saiu (10h27) e foi para dom 03/01, 9h47–15h20.
  - **Rodrigo (30/12): merge do PR #20 dom 03/01, 15h08–15h20**, depois do aviso escrito dele. Data da Política e dos Termos: "3 de janeiro de
    2027". Tirar do rascunho até 14h08 (lembretes dom 03/01 12h47 e 13h47). Sem aviso até 13h50, não sai do rascunho e pedir nova data
    (reserva da Operação: sáb 09/01). O lembrete de 20h11 (seg 04/01) foi apagado.
  - **Rodrigo (30/12, 20h02): reserva do merge sáb 09/01, 15h08–15h20**, se domingo não der (lembrete de dom 13h47 cria os de 09/01, com a
    data "9 de janeiro de 2027"). Conferência pedida até sáb 02/01 12h (lembrete 10h12): sem conflito, testes, formulário sem caixa nem janela de
    WhatsApp. Estado em 30/12 20h03: 59da867, `clean`, `main` contida; com a lib da Operação, 50 ok e 1 falha (só a trava da data).
  - **Rodrigo (30/12): "Manter o aviso"** "Ao enviar, você aceita receber contato da Antere por e-mail, telefone e WhatsApp. Veja os termos."
    acima do botão do formulário (é o texto gravado pela `site-v3-2912`). O texto longo do consentimento fica só na Política e nos Termos.
- **Qua 30/12, 20h07 (Brasília), decisão do Rodrigo: a caixa do WhatsApp sai hoje, em PR separado e mínimo.** PR #22
  (`claude/sem-caixa-whatsapp-3012`, 435e5f7, da `main` 62ba516): fora `f-optin` e `t-optin` em `proposta.html` e `_src/componentes.py`;
  etapa 1 com `optin_whatsapp: false` e `optin_whatsapp_texto: ""`, sem `optin_versao` (na regra `optinEtapa1` da Operação: opt-in vazio, igual
  à caixa desmarcada). Frase acima do botão, LGPD, Política, Termos e etapa 2 sem mudança. Testes 48 ok, 0 falhas (também com a lib da
  Operação); build de produção servido como `www`, modo escuro, envio simulado: sem caixa, LGPD obrigatória, etapa 1 com `false`, chega à
  etapa 2; capturas `local_` em celular e computador.
  - Merge do Rodrigo hoje 20h47–20h53 (reservas 21h38–21h41 e 21h47–21h53); conferência no `www` e `main` no branch do PR #20 (versão do
    PR #20 nos 3 arquivos em conflito; teste de merge local já feito) no lembrete de 20h56. Volta: "Revert" do PR #22 e rollback no Cloudflare.
    O PR #20 segue para dom 03/01, 15h08–15h20.
  - **PR #22 mesclado pelo Rodrigo às 20h13 (dd6f79f); Cloudflare publicou às 20h14.** Reservas de 20h47/21h38/21h47 canceladas.
    Conferência no `www` às 20h16 (sem pedido real, webhooks simulados, n8n bloqueado): 14 páginas iguais à `main` (sem o beacon); caixa e
    frase dela fora; aviso acima do botão mantido; LGPD obrigatória; etapa 1 com `optin_whatsapp: false`, texto vazio, sem `optin_versao`;
    chega à etapa 2; fundo branco em modo escuro. Capturas `producao_` em celular e computador.
  - **PR #20:** `main` trazida para o branch (bd8346c, merge de 59da867 e dd6f79f), conflito nos 3 arquivos resolvido com a versão do PR #20
    (conteúdo igual ao de 59da867). Testes: 50 ok, 1 falha (só a trava da data), com e sem a lib da Operação. Push a partir de 21h02; não
    mesclado, segue rascunho para dom 03/01 15h08–15h20 (reserva sáb 09/01). Lembrete de sáb 02/01 10h12 atualizado.
- **Sáb 02/01, 10h12–10h17 (Brasília), conferência pedida pelo Rodrigo (só leitura e teste local):**
  - **www:** 14 páginas iguais à `main` dd6f79f (sem o beacon); formulário sem a caixa do WhatsApp, sem janela de WhatsApp, aviso acima do
    botão mantido, LGPD obrigatória, etapa 1 com `optin_whatsapp: false`, texto vazio, sem `optin_versao`, chega à etapa 2 (webhooks
    simulados, n8n bloqueado). Capturas `producao_`.
  - **PR #20:** bd8346c, `clean`, `main` contida (a `main` não mudou desde 30/12). Testes com a lib da Operação (e7fc989, frase da v3
    exata): 50 ok, 1 falha, só a trava da data. Prévia: sem caixa, sem janela, aviso mantido, etapa 1 com `true`, a frase e `site-v3-2912`.
    Capturas `previa_`. Backlog da Operação: opt-in segue para dom 03/01 (lista em `docs/lista_final_dom_0301.md`).
  - Contêiner novo nesta sessão: `antere-automacao` clonado de novo (raso) e worktree do PR #20 recriada; nada se perdeu do que estava no remoto.
