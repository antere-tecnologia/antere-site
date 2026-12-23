# antere-site

Site institucional da Antere (`www.antere.com.br`) e páginas legais (`legal.antere.com.br`). Detalhes de cada recurso no `README.md`;
montagem das páginas em `_src/inicio/LEIA.md`.

## Como o site é publicado

- **O que vai ao ar é o que está em `public/`.** O build do Cloudflare Pages não roda gerador: só copia `public/` para `dist-www/`
  (e `dist-legal/`) e escreve o `_redirects` (`cloudflare/montar.sh`). Não mude o comando de build no painel.
- **As 7 páginas** (index, como-funciona, solucoes, calculadora, sobre, contato e 404) saem de `python3 _src/inicio/montar_inicio.py`, que
  também troca o tema do `proposta.html`. Edite em `_src/inicio/` (conteúdo das internas em `_src/inicio/paginas/`) e monte de novo; não edite as
  páginas de `public/` à mão. Formulário (`proposta.html`) e páginas de `legal/` ficam fora do gerador.
- **Gravar na `main` publica**, inclusive as páginas legais cadastradas na Meta. A `main` só recebe código por PR, com o merge do Rodrigo.
- **Prévia:** cada branch liberada no Cloudflare ganha `https://<branch>.antere-site.pages.dev`, com `noindex` (`public/_headers`).
  Hoje só `claude/redesenho-inicio` está liberada (Custom branches); outra branch precisa de liberação pelo Rodrigo.
- **Volta:** rollback no Cloudflare (Deployments → deploy anterior → "Rollback to this deployment") e "Revert" do PR, para a `main` bater com o ar.

## Antes de pedir o merge

- `NODE_PATH=$(npm root -g) node testes/site.test.js` com 0 falhas (Chromium, sem rede; precisa do Playwright).
- Checagem do build de produção: rodar o mesmo build sobre o branch e abrir como se fosse o `www`. Conferir: links reais de proposta (com `ref` e
  UTM) e `wa.me`, sem `noindex`, sem aviso de prévia, medição (`proposta_click`, `whatsapp_click`), as regras de conteúdo abaixo e o tema
  sempre claro com o aparelho em modo escuro.
- Merge e push fora das janelas fechadas dos detectores (:24–:37, :42–:46, :54–:01). Horários sempre de Brasília, em relatórios, commits e lembretes.
- Mandar capturas (celular e computador) da prévia antes e da produção depois.

## Regras de conteúdo (decisões do Rodrigo de 13/12/2026)

- **Pix**, sempre com este sentido: "Pix grátis e ilimitado somente no C6 Bank. Nos demais bancos que atendemos, cada um tem a sua condição, e o
  cliente trata direto com o banco." Nunca "como em qualquer banco".
- **Números:** só os de processo: 0 redigitação, conciliação em minutos, diagnóstico em menos de 2 minutos, ativação em até 10 dias úteis.
  Nada de volume de clientes nem cliente citado (a PDVet aparece como produto, "Novo na Antere", não como cliente).
- **"Quem implanta":** só o nome da empresa, até o Rodrigo passar o termo do contrato com PayGo e C6.
- **Um botão principal por página** e visual "Operação": fundo branco, sempre claro, sem tema escuro e sem seguir o modo escuro do aparelho.
- **Razão social:** "F de Carvalho Spahn Consultoria em Tecnologia da Informação Ltda", como no README.
- **Links do site** em qualquer material: sempre com `www` (`https://www.antere.com.br/...`), que é o endereço canônico. O endereço sem `www` redireciona para o `www`, levando o caminho junto.
- Sem logo do C6, sem símbolo do Pix, sem marcas de terceiros além dos nomes.

## Dados pessoais e segredos

- Nada de dados pessoais nos testes, capturas ou relatórios; testes de formulário nunca enviam de verdade (webhooks bloqueados ou simulados).
- O número do WhatsApp e as chaves públicas (Google Ads, chave do formulário) ficam em `_src/componentes.py` e `public/site-config.js`;
  nenhuma outra chave entra no repositório.
