# TEC-75 — Inventário do DNS de antere.com.br (para a migração do DNS para a Cloudflare em janeiro)

Levantado na ter 08/12/2026, de manhã, pela sessão do Site, só com leitura (consultas DNS públicas; respostas marcadas "Response from"
vieram direto dos servidores da GoDaddy, `97.74.102.13` e `173.201.70.13`). Nada foi alterado na GoDaddy nem no Cloudflare.
Códigos de verificação e chaves aparecem cortados de propósito: os valores completos se copiam da tela da GoDaddy no dia.

**Correção de 23/12:** o registro que faltava (25º da tela da GoDaddy) é o TXT `dc-fd741b8612._spfm.send` (linha 16a). Com ele, são 25.

**Atenção à contagem (08/12):** o DNS não deixa listar a zona inteira; consultei os nomes conhecidos. Achei **24 registros** (contando o SOA).
A tela da GoDaddy mostra **25**. O Rodrigo compara com a tela e me diz qual falta (ou se a tela não conta o SOA e faltam dois).

## Registros

| # | Tipo | Nome | Destino / valor | TTL | Para que serve | Na Cloudflare |
|---|---|---|---|---|---|---|
| 1 | NS | `@` | `ns25.domaincontrol.com` | 3600 | Servidor de nomes da GoDaddy | Troca pelos NS da Cloudflare (no registro do domínio) |
| 2 | NS | `@` | `ns26.domaincontrol.com` | 3600 | Servidor de nomes da GoDaddy | Idem |
| 3 | SOA | `@` | `ns25.domaincontrol.com`, serial `2026120800` | 3600 | Dados da zona | A Cloudflare cria o dela |
| 4 | A | `@` | `15.197.225.128` | 3600 | Encaminhamento da raiz da GoDaddy (ver abaixo) | Substituir por regra de redirecionamento |
| 5 | A | `@` | `3.33.251.168` | 3600 | Idem | Idem |
| 6 | MX | `@` | `0 smtp.secureserver.net` | 3600 | E-mail das caixas @antere.com.br (GoDaddy) | Copiar igual, "DNS only" |
| 7 | MX | `@` | `10 mailstore1.secureserver.net` | 3600 | Idem | Idem |
| 8 | TXT | `@` | `v=spf1 include:secureserver.net -all` | 3600 | SPF do e-mail da GoDaddy | Copiar igual |
| 9 | TXT | `@` | `facebook-domain-verification=wvz9…` | 3600 | Verificação do domínio na Meta (WhatsApp/app) | Copiar igual (não pode faltar) |
| 10 | TXT | `_dmarc` | `v=DMARC1; p=quarantine; adkim=r; aspf=r; rua=…` (relatório para o serviço da GoDaddy) | 3600 | DMARC | Copiar igual |
| 11 | CNAME | `www` | `antere-site.pages.dev` | 600 | Site (Cloudflare Pages, desde 07/12) | Vira registro da própria zona; o domínio do Pages continua |
| 12 | CNAME | `legal` | `antere-legal.pages.dev` | 600 | Páginas legais (Cloudflare Pages, desde 06/12) | Idem |
| 13 | CNAME | `email` | `email.secureserver.net` | 3600 | Webmail da GoDaddy | Copiar igual, "DNS only" |
| 14 | CNAME | `links` | `links1.resend-dns.com` | 3600 | Rastreio de cliques do Resend | Copiar igual, "DNS only" |
| 15 | MX | `send` | `10 feedback-smtp.sa-east-1.amazonses.com` | 3600 | Retorno (bounce) dos e-mails do Resend | Copiar igual |
| 16 | TXT | `send` | `v=spf1 include:dc-fd741b8612._spfm.send.antere.com.br ~all` | 3600 | SPF do Resend | Copiar igual |
| 16a | TXT | `dc-fd741b8612._spfm.send` | `v=spf1 include:amazonses.com ~all` | 3600 | SPF do Resend (o `send` inclui este nome) — **faltava** no levantamento de 08/12; achado em 23/12 | Copiar igual |
| 17 | TXT | `resend._domainkey` | `p=MIGf…` (chave pública) | 3600 | DKIM do Resend | Copiar igual, inteiro |
| 18 | TXT | `contato` | `brevo-code:8f1d…` | 3600 | Verificação do domínio na Brevo | Copiar igual |
| 19 | CNAME | `brevo1._domainkey.contato` | `b1.contato-antere-com-br.dkim.brevo.com` | 1800 | DKIM da Brevo | Copiar igual, "DNS only" |
| 20 | CNAME | `brevo2._domainkey.contato` | `b2.contato-antere-com-br.dkim.brevo.com` | 3600 | DKIM da Brevo | Idem |
| 21 | CNAME | `secureserver1._domainkey` | `s1.dkim.antere_com_br.a5f.onsecureserver.net` | 3600 | DKIM do e-mail da GoDaddy | Copiar igual, "DNS only" |
| 22 | CNAME | `secureserver2._domainkey` | `s2.dkim.antere_com_br.a5f.onsecureserver.net` | 3600 | Idem | Idem |
| 23 | SRV | `_autodiscover._tcp` | `0 0 443 autodiscover.secureserver.net` | 3600 | Configuração automática do e-mail (Outlook) | Copiar igual |
| 24 | CNAME | `_domainconnect` | `_domainconnect.gd.domaincontrol.com` | 3600 | Domain Connect da GoDaddy (configuração automática por apps) | Não levar |

Sem AAAA nem CAA no `@`.

## Encaminhamento da raiz (fora da lista de registros)

GoDaddy → Encaminhamento: `antere.com.br` → `https://www.antere.com.br`, permanente (301), sem mascaramento, desde dom 06/12 18h02.
Não repassa o caminho (`antere.com.br/qualquer` → 404; aceito pelo Rodrigo em 06/12). Certificado da raiz emitido pela GoDaddy, até 27/02/2027.
Esse encaminhamento depende do DNS da GoDaddy: com os NS na Cloudflare, ele precisa ser refeito lá (regra de redirecionamento
`antere.com.br/*` → `https://www.antere.com.br/` 301, com registro do `@` "proxied"). Dá para passar a levar o caminho junto, se o Rodrigo quiser.

## Lição de 07/12 para a migração

Na troca do `www` (seg 07/12), o CNAME foi gravado às 22h51 e o certificado do Cloudflare só saiu às ~23h09: **18 minutos fora do ar**
para quem já resolvia o endereço novo (site e formulários). Na migração dos nameservers:

1. **Deixar o certificado emitido antes de trocar os nameservers.** `www` e `legal` já têm certificado do Pages; ele continua. O ponto
   de risco é a raiz: o certificado da Cloudflare para `antere.com.br` (Universal SSL) só sai depois de a zona ficar ativa.
2. Por isso: criar a zona na Cloudflare e copiar todos os registros antes; na troca, manter o `@` em "DNS only" apontando para o
   encaminhamento da GoDaddy (`15.197.225.128`, `3.33.251.168`); só passar a raiz para a regra da Cloudflare ("proxied") quando o
   certificado da zona estiver "Active" na tela.
3. E-mail (MX, SPF, DKIM, DMARC, Brevo, Resend, Meta) sempre "DNS only" e conferido registro a registro contra esta tabela antes da troca.
4. Baixar o TTL dos NS não depende de nós (é do registro .br); contar até 48 h de convivência entre GoDaddy e Cloudflare, com as duas
   zonas iguais nesse período.
