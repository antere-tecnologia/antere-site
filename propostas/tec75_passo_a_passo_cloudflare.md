# TEC-75: levar o DNS de antere.com.br para a Cloudflare (passo a passo para o Rodrigo)

Preparado em 20/12/2026 pela sessão do Site, só com leitura pública. Arquivo de zona: `propostas/tec75_zona_cloudflare.txt`. Inventário:
`propostas/tec75_inventario_dns.md`. Conferência depois da troca: `propostas/tec75_conferencia_pos_troca.md`.

**Por que:** hoje a raiz (`antere.com.br`) só funciona em `/`. Com caminho (`/proposta.html`, `/calculadora`), dá página em branco (404 do
encaminhamento da GoDaddy, conferido em 20/12). Com o DNS na Cloudflare, uma regra leva qualquer endereço da raiz para o `www` com o caminho
e a query (ref e UTM) junto.

**O que não muda:** `www` e `legal` continuam no Cloudflare Pages; o e-mail continua na GoDaddy, no Resend e na Brevo, com os mesmos registros.

## Checklist, nesta ordem

### 1. Criar a zona e importar (nada muda no ar ainda)

1. Na GoDaddy, **exporte o arquivo de zona** (DNS de `antere.com.br` → "…" → Export Zone File). Guarde: é a fotografia de antes e a fonte dos
   3 valores com código ou chave.
2. Na Cloudflare: **Add a domain** → `antere.com.br` → plano Free. Se ela oferecer a varredura automática (Quick scan), deixe rodar.
3. Em **DNS > Records**: apague o que a varredura trouxe de errado ou repetido. Atenção aos 2 A da raiz (`15.197.225.128` e `3.33.251.168`):
   eles **não** entram.
4. **Import and Export > Import DNS records** → envie `tec75_zona_cloudflare.txt`. Se a Cloudflare reclamar de registro repetido, apague o da
   varredura e importe de novo.
5. Crie à mão os 3 registros que o arquivo traz comentados, com o valor **inteiro** copiado da GoDaddy:
   - TXT `@`: `facebook-domain-verification=…` (verificação da Meta; não pode faltar);
   - TXT `contato`: `brevo-code:…` (Brevo);
   - TXT `resend._domainkey`: `p=…` (DKIM do Resend, a chave pública inteira, sem cortar).

### 2. Conferir registro a registro (antes de qualquer troca)

Compare a lista da Cloudflare com o arquivo exportado da GoDaddy e com a tabela do inventário. Devem ficar exatamente estes:

| Tipo | Nome | Valor | Proxy |
|---|---|---|---|
| A | `@` | `192.0.2.1` | **Proxied** (laranja) |
| CNAME | `www` | `antere-site.pages.dev` | DNS only |
| CNAME | `legal` | `antere-legal.pages.dev` | DNS only |
| MX | `@` | `0 smtp.secureserver.net` e `10 mailstore1.secureserver.net` | — |
| TXT | `@` | `v=spf1 include:secureserver.net -all` | — |
| TXT | `@` | `facebook-domain-verification=…` | — |
| TXT | `_dmarc` | `v=DMARC1; p=quarantine; adkim=r; aspf=r; rua=mailto:dmarc_rua@onsecureserver.net;` | — |
| CNAME | `secureserver1._domainkey` e `secureserver2._domainkey` | `s1`/`s2.dkim.antere_com_br.a5f.onsecureserver.net` | DNS only |
| CNAME | `email` | `email.secureserver.net` | DNS only |
| SRV | `_autodiscover._tcp` | `0 0 443 autodiscover.secureserver.net` | — |
| MX | `send` | `10 feedback-smtp.sa-east-1.amazonses.com` | — |
| TXT | `send` | `v=spf1 include:dc-fd741b8612._spfm.send.antere.com.br ~all` | — |
| TXT | `dc-fd741b8612._spfm.send` | `v=spf1 include:amazonses.com ~all` (o par do SPF do Resend; faltava no inventário, corrigido em 23/12) | — |
| TXT | `resend._domainkey` | `p=…` (inteira) | — |
| CNAME | `links` | `links1.resend-dns.com` | DNS only |
| TXT | `contato` | `brevo-code:…` | — |
| CNAME | `brevo1._domainkey.contato` e `brevo2._domainkey.contato` | `b1`/`b2.contato-antere-com-br.dkim.brevo.com` | DNS only |

São 20 linhas na Cloudflare (contando cada MX e cada DKIM separado). Tudo que é de e-mail fica **DNS only**. Se o export da GoDaddy tiver um
registro que não está aqui (o inventário achou 24 contra 25 na tela), **pare** e me mande o nome e o tipo antes de seguir.

### 3. Regra de redirecionamento da raiz para o www, levando o caminho

Em **Rules > Overview > Create rule > Redirect Rule** (é uma "Single Redirect"; Bulk Redirect não é preciso):

1. **Rule name:** `raiz para www`.
2. **If incoming requests match… → Custom filter expression:** campo `Hostname`, operador `equals`, valor `antere.com.br`.
   (Expressão: `(http.host eq "antere.com.br")`.)
3. **Then… URL redirect:** Type `Dynamic`; Expression: `concat("https://www.antere.com.br", http.request.uri.path)`;
   Status code `301`; **Preserve query string: ligado** (leva o `ref` e as UTM).
4. **Deploy.**
5. Em **SSL/TLS > Edge Certificates**: **Always Use HTTPS** ligado. O modo de SSL pode ficar o padrão; a raiz não chega a nenhum servidor.

A regra fica pronta antes da troca, mas só passa a valer quando os servidores de nomes forem os da Cloudflare.

### 4. Só então: trocar os servidores de nomes no registro.br

1. A Cloudflare mostra 2 servidores de nomes (`algo.ns.cloudflare.com`). Anote-os.
2. **DNSSEC:** hoje não há DS no `.br` (conferido em 20/12): nada a desligar. Não ligue o DNSSEC na Cloudflare antes da troca terminar.
3. No **registro.br** → domínio `antere.com.br` → DNS → "Alterar servidores DNS" → troque `ns25/ns26.domaincontrol.com` pelos 2 da Cloudflare.
4. A Cloudflare avisa quando a zona fica **Active** (de minutos a algumas horas). Durante a propagação, uns veem a GoDaddy e outros a Cloudflare.
   Como os registros são iguais, nada cai; só a raiz com caminho passa de 404 a funcionar aos poucos.
5. Faça a troca fora das janelas fechadas dos detectores (:24–:37, :42–:46, :54–:01) e sem gravação de risco da Operação na hora.

### 5. Avisar a hora

Mande "NS trocados às HHhMM" (e "zona Active às HHhMM", quando a Cloudflare avisar). A sessão do Site roda a lista
`tec75_conferencia_pos_troca.md`, só leitura, e registra no plano.

## Volta, se algo der errado

- **Antes do passo 4:** nada muda no ar; basta apagar a zona na Cloudflare.
- **Depois do passo 4:** no registro.br, volte os servidores de nomes para `ns25.domaincontrol.com` e `ns26.domaincontrol.com`. A zona da GoDaddy
  continua lá, intacta (não apague nada na GoDaddy até a conferência passar e por pelo menos 2 semanas).
- **E-mail com problema** (algo deixou de chegar ou sair): confira primeiro MX, SPF e os DKIM na Cloudflare contra o export da GoDaddy. Se não achar a
  diferença logo, use a volta dos servidores de nomes.
