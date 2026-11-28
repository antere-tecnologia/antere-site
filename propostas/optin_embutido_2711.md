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
3. Opt-in que ainda se perde (correção da Operação de 28/11, item AUT-133): a saída "tem CNPJ" do `08_if_sem_cnpj` no
   `Sub_Criar_Lead_RDStation` está sem ligação **de propósito** desde 06/10: nesse caminho, quem grava a linha da base é a Geração de
   Proposta, que grava o opt-in desde 10/11. O que ainda se perde é o opt-in de quem não chega à etapa 2 (abandono ou só PDVet) e o da
   proposta gerada pelo link do card. A correção entra no AUT-133, da Operação. (A leitura da sessão do Site, de 27/11, que apontava a
   saída sem ligação como a causa para todo lead novo com CNPJ, procedia só em parte.)
4. Quem enviou antes não muda: a v1 fica com o texto e a data dela; sem opt-in continua sem. Novo envio grava a v2 só se a linha estiver
   vazia (regra "nunca sobrescrever").

## Ordem e publicação

- A Operação publica primeiro (aceitando também o formato atual); o site depois.
- O site só publica depois da resposta do Google à verificação do anunciante e com a produção do Cloudflare de volta na main
  (TEC-57). Pode ir na mesma publicação do `11e0a3e`. 1 gravação com clique.
