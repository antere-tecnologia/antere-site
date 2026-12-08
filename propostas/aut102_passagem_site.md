# AUT-102 — Passagem do agente do site para uma pessoa, e o que falta para virar demanda na fila única

Ter 08/12/2026, sessão do Site, só leitura do repositório de automação (`origin/main`, cópias dos workflows de 28/11; nenhuma leitura
do n8n nesta manhã). Antes de gravar qualquer coisa, a Operação confirma que a versão ativa é a mesma do repositório.

## Como é hoje

1. **Não há chat no site.** O "agente do site" é o agente de WhatsApp: os botões do site abrem `wa.me/5511955032670` com a mensagem
   "Vim pelo site da Antere…". Quem responde é o workflow **Atendimento_IA_WhatsApp** (Meta Cloud API direto, sem Chatwoot no meio),
   com a seção "Conversa que começa pelo site" do prompt (`n8n/prompts/agente_site_1510.txt`, gravada em 15/10).
2. **A passagem para uma pessoa** é a ferramenta **Escalar_Atendimento**, que chama o **Sub_Escalar_Atendimento_IA** com três campos:
   telefone, motivo e resumo. Motivos: `pedido_humano`, `negociacao_em_andamento`, `reclamacao_ou_problema_tecnico`,
   `pergunta_fora_escopo`, `falha_entendimento`, `falha_ferramenta`. O agente escala quando o cliente pede uma pessoa, quando há
   negociação em andamento, reclamação, assunto fora do escopo, 2–3 tentativas sem entender ou falha de ferramenta. Há também a
   escalada automática quando a IA devolve respostas vazias ("Escalar (resposta vazia)").
3. **O Sub_Escalar** classifica a urgência (Sub_Classificar_Urgencia_WhatsApp) e **só posta um alerta no Slack #whatsapp-recebidas**
   (telefone, motivo, resumo). Devolve ao agente: "Diga ao cliente que alguém responde neste WhatsApp em horário comercial".
4. **O que não acontece hoje:** não cria linha na `pedidos_comercial`, não cria tarefa no RD, não tem dono nem prazo, não aparece no
   resumo das 23h. A conversa não leva a marca "veio do site" para fora do agente. Na cópia do repositório não achei pausa da IA depois
   da escalada (a Operação confirma na versão ativa).

## O que precisaria para virar demanda na fila única, com origem "site Antere"

O desenho do AUT-102 (`docs/desenho_aut102_gestao_vendas_2711.md`, seção 2) já prevê a porta única com origens Slack, WhatsApp (Chatwoot),
e-mail e Claude. Falta a origem do agente:

1. **Origem e chave:** nova origem `site_antere` (escalada de conversa que começou com "Vim pelo site da Antere"); as outras escaladas
   do agente ficam como `whatsapp_ia`. Chave para não duplicar: `whatsapp_ia:<id da conversa ou da mensagem do Meta>` — **nunca o telefone**
   (a fila não guarda telefone nem e-mail).
2. **Dado novo na ferramenta:** o Escalar_Atendimento passa a mandar `origem` (o agente já sabe se a conversa é do site pela primeira
   mensagem) e o id da mensagem; o Sub_Escalar repassa. Muda o prompt (uma linha) e os campos da ferramenta e do Sub.
3. **Entrada na fila:** o Sub_Escalar, depois do Slack, chama o **Sub_Pedidos_Comercial** com origem, chave, tipo e assunto. Hoje o Sub só
   entende mensagem do Slack com "pedido:"; precisa aceitar entrada estruturada (sem texto do cliente: só tipo, assunto, card e horários,
   como a regra atual).
4. **Tipo e prazo por motivo:** `pedido_humano` e `pergunta_fora_escopo` → padrão (prazo de 2 h comerciais na fase 2);
   `negociacao_em_andamento`, `reclamacao_ou_problema_tecnico` → com decisão; `falha_entendimento`/`falha_ferramenta` → a classificar.
   Urgente (pela classificação que já existe) sobe a urgência.
5. **Negociação no RD:** se o agente já criou o lead (Criar_Lead_Antere), a linha leva o `deal_id`; se não, fica `sem_negociacao` e entra
   no resumo como "criar lead" (regra 2.1 do desenho).
6. **Fechamento:** pela resposta no fio do alerta no #whatsapp-recebidas (a mesma mecânica do "pedido:" no #lumi), ou pela tarefa no RD
   quando a fase de tarefas existir.
7. **Colunas da Data Table:** `origem` e `chave_origem` na `pedidos_comercial` (já previstas na fase 2 do desenho).
8. **Teste:** cópia ZZ do Sub_Escalar e conversa simulada com número `5500…`, sem Slack real; conferir uma linha com origem `site_antere`
   e sem telefone.

**Gravações estimadas (Operação):** prompt do agente (1), Sub_Escalar (1), Sub_Pedidos_Comercial (1), colunas da Data Table (1) = 4,
dentro do teto de uma noite, depois da fase 2 do AUT-102. Dono dos workflows: Operação. Nada disso é do repositório do site.
