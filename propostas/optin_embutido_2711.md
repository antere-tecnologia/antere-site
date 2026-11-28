# Opt-in embutido no pedido de proposta (item novo, separado do TEC-57; aprovado pelo Rodrigo em 27/11/2026)

## Lado do site (pronto no branch `claude/kind-galileo-2wjuc2`, fora da main)

- Sai a caixa opcional "Quero receber a proposta e o acompanhamento da Antere pelo WhatsApp".
- Entra, logo acima do botão "Continuar" da etapa 1, sem caixa e sem clique a mais (`#t-optin`):
  "Ao solicitar a proposta, você concorda em receber as comunicações da Antere sobre ela por e-mail e por WhatsApp. Para parar,
  responda SAIR a qualquer mensagem."
- A caixa da LGPD continua obrigatória e igual.
- Corpo da etapa 1 (`POST /webhook/site-proposta-etapa1`), compatível com o n8n de hoje até a Operação publicar a parte dela:
  - `optin_whatsapp`: sempre `true` (o envio é o aceite);
  - `optin_whatsapp_texto`: o texto acima, lido da tela;
  - `optin_versao`: `site-v2-2711` (trocar sempre que o texto mudar; a v1 era a caixa opcional de 30/10).
  - Data e hora não vão do aparelho: ficam com o servidor, no recebimento (Brasília).
- Etapa 2 sem mudança.
- Política de Privacidade: item novo na seção 4 e parágrafo na seção 7 (textos aprovados em 27/11). "Última atualização" está com o
  marcador `__DATA_PUBLICACAO__`: trocar pela data do dia da publicação.
- Testes: "opt-in embutido" e "política: opt-in embutido" (35 ok).

## Pedido à Operação (dona do contrato e da base)

1. Opt-in de e-mail: campo próprio (`optin_email`) ou um só para os dois canais. Decisão da Operação.
2. Versão do texto: coluna `optin_versao`; o n8n grava o texto da tabela de versões dele (`site-v2-2711` → texto acima), nunca o texto
   recebido. Hoje o `08b_linha_base_so_vazios` grava fixo o texto da caixa antiga (`OPTIN_TEXTO_SITE`).
3. Lacuna (leitura de 27/11, versão de 11/11 do `Sub_Criar_Lead_RDStation`): a saída "tem CNPJ" do `08_if_sem_cnpj` segue sem ligação,
   então o opt-in de lead novo do formulário (sempre com CNPJ) não é gravado. O caminho da negociação reaproveitada já grava (dd8–dd10).
4. Quem enviou antes não muda: a v1 fica com o texto e a data dela; sem opt-in continua sem. Novo envio grava a v2 só se a linha estiver
   vazia (regra "nunca sobrescrever").

## Ordem e publicação

- A Operação publica primeiro (aceitando também o formato atual); o site depois.
- O site só publica depois da resposta do Google à verificação do anunciante e com a produção do Cloudflare de volta na main
  (TEC-57). Pode ir na mesma publicação do `11e0a3e`. 1 gravação com clique.
