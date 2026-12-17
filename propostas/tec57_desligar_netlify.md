# TEC-57: desligar o Netlify, qua 16/12/2026, 20h47 (Brasília)

**Atualização (17/12, Rodrigo):** o desligamento não aconteceu em 16/12 e fica para **depois da troca de DNS do TEC-75** (sáb 19/12 10h) e da
conferência pós-troca (`propostas/tec75_conferencia_pos_troca.md`). Dia e hora a combinar, sem gravação de risco da Operação e fora das janelas
fechadas. A conferência "antes" (seção 1) é refeita minutos antes, porque depois do TEC-75 o DNS fica na Cloudflare.

Para o Rodrigo executar no painel do Netlify. A sessão do Site confere antes e depois (só leitura). Substitui o rascunho
"Roteiro de seg 21/12, 21h02" de `migracao_cloudflare_pages.md`, que fica como histórico.

**Data (decisão do Rodrigo, 13/12 22h41):** saiu de seg 21/12 21h02, que chocava com uma gravação de risco da Operação, e foi para
**qua 16/12**. Horário final (Rodrigo, 13/12 22h54): conferência "antes" pela sessão às **20h38** (lembrete marcado) e
desligamento **de uma vez a partir das 20h47**, depois da janela :42–:46.

**O que muda:** o Netlify deixa de ter os domínios da Antere e para de vez de publicar. **O que não muda:** o site no ar. Desde 07/12,
`www`, `legal` e a raiz já são servidos pelo Cloudflare e pelo encaminhamento da GoDaddy; o Netlify não recebe visita nenhuma pelos domínios.

**Duração:** uns 10 minutos, tudo de uma vez a partir das 20h47. **Atenção:** a janela fechada :54–:01 começa às 20h54. Se algum
passo não terminar até 20h53, parar onde estiver e continuar às 21h02. Remover só parte dos domínios não muda nada no ar, porque o DNS
já aponta para o Cloudflare.

## 1. Antes (sessão do Site, qua 16/12 às 20h38, só leitura)

Estado conferido em 13/12, 22h10, e repetido no dia:

| Item | Esperado | Em 13/12 |
|---|---|---|
| DNS `www` | CNAME `antere-site.pages.dev` | ok |
| DNS `legal` | CNAME `antere-legal.pages.dev` | ok |
| DNS raiz `@` | A `15.197.225.128` e `3.33.251.168` (encaminhamento da GoDaddy) | ok |
| Nada aponta para o Netlify | nenhum `antere-site.netlify.app` nem `75.2.60.5` no DNS | ok |
| `https://www.antere.com.br` | 200, servidor `cloudflare`, igual à `main` | ok |
| `https://legal.antere.com.br/privacidade.html` | 200, servidor `cloudflare` | (conferir no dia) |
| `https://antere.com.br` | 301 → `https://www.antere.com.br/` | (conferir no dia) |
| Monitor "Site proposta" (UptimeRobot) | `https://www.antere.com.br/proposta.html`, com `www` | trocado em 06/12 |

**Se algum item falhar, não desligar.** A sessão avisa e o desligamento fica para outra noite.

Anotar antes de começar (o Rodrigo, no painel do Netlify, para a volta): a lista de domínios do projeto `antere-site` em
**Project configuration → Domain management → Production domains** (esperado: `www.antere.com.br` como principal, `antere.com.br` e
`legal.antere.com.br`).

## 2. O que clicar (Rodrigo, em app.netlify.com, projeto `antere-site`)

Só o projeto **`antere-site`**. Não mexer no `antere-tally-c6-guia` (outro projeto da mesma conta, fora deste pedido).

1. **Remover os domínios.** Project configuration → Domain management → Production domains. Em cada domínio, no botão **Options**,
   **Remove domain**, e confirmar. Nesta ordem:
   1. `legal.antere.com.br`
   2. `antere.com.br`
   3. `www.antere.com.br` (o principal, por último)

   Se o painel pedir para escolher um novo domínio principal, deixar o próprio `antere-site.netlify.app`.
2. **Garantir que não publica mais.** Project configuration → Build & deploy → Continuous deployment:
   - em **Build settings**, conferir **Stop builds** ligado (está desde 16/11);
   - em **Repository**, **Manage repository → Unlink**. Assim nenhum push no GitHub dispara build no Netlify. Dá para religar depois
     com **Link repository**.
3. **Não apagar o projeto.** Fica parado, sem domínio, como volta até pelo menos 21/01/2027. Apagar é outra decisão.
4. Me mandar **"Netlify desligado às HHhMM"**, com a hora real.

## 3. Depois (sessão do Site, uma vez, logo após o aviso)

- `www`, `legal` e a raiz respondem como antes: 200 e 301, servidor `cloudflare`, mesmos certificados (`www`: Google Trust Services, até 08/03/2027).
- As 7 páginas, as páginas de busca, se já publicadas, e o `proposta.html` iguais à `main`. Formulário aberto sem enviar nada (webhooks bloqueados).
- `antere-site.netlify.app` ainda responde com o deploy antigo (`f1e7879`). É esperado: o projeto existe, só não tem domínio nem build.
- Registro no plano (`migracao_cloudflare_pages.md`) com a hora de Brasília.

Uma vez, sem laço. Se algo estiver diferente, a sessão avisa na hora com o que viu.

## 4. Como voltar, se algo cair

O desligamento não mexe no DNS. Então **remover os domínios do Netlify não derruba o site**. Se o site cair depois disso, a causa é outra,
quase sempre o Cloudflare. A volta vai do mais leve ao mais pesado:

1. **Página errada ou quebrada no Cloudflare:** Cloudflare → Workers & Pages → `antere-site` (ou `antere-legal`) → Deployments → deploy
   anterior → **Rollback to this deployment**. Depois, "Revert" do PR que causou o problema, para a `main` bater com o que está no ar.
2. **Cloudflare Pages fora do ar por muito tempo (caso raro), voltar para o Netlify:**
   1. No Netlify, projeto `antere-site`: Domain management → **Add a domain** → `www.antere.com.br` (definir como principal) e depois
      `legal.antere.com.br`. O aviso de "DNS não aponta para o Netlify" é esperado nesse momento.
   2. Na GoDaddy (DNS de `antere.com.br`): CNAME `www` → `antere-site.netlify.app`, TTL 600; se o `legal` também caiu, CNAME `legal`
      → `antere-site.netlify.app`, TTL 600. A raiz fica como está (o encaminhamento manda para o `www`).
   3. O Netlify emite o certificado em alguns minutos. Quem já tinha o endereço antigo em cache leva até 10 minutos (TTL 600) para mudar.
   4. **Atenção:** o Netlify serve o deploy antigo `f1e7879`, com o layout e o formulário de antes de 13/12. Serve para não ficar fora do ar,
      não como site final. Para publicar a `main` lá, seria preciso religar o repositório (Link repository) e tirar o "Stop builds",
      e o plano Free tem 300 créditos por mês, a 15 por deploy.
   5. Quando o Cloudflare voltar, desfazer os passos 2 e 1, nessa ordem.

## 5. Depois do desligamento (repositório, num PR à parte, com o "sim" do Rodrigo)

- Retirar o `netlify.toml` e o `public/_redirects` do Netlify. O build do Cloudflare já apaga esse arquivo do `dist-www` e escreve o próprio.
- README: tirar as menções ao Netlify como hospedagem atual.
- A política (seção 5) já cita o Cloudflare desde 09/12. Nada a mudar nela.
