# Briefing para protótipo visual — notificações push na PWA

> **Pedido para o agente de protótipo:** este é um pedido de **protótipo visual**, não de implementação. Entregue imagens e/ou HTML estático, como os mocks anteriores, com as telas e os estados desenhados. Não implemente o app, não crie funcionalidade, não conecte API/backend e não é necessário que a navegação funcione de verdade. A composição e a linguagem visual seguem o PWA atual.

Este texto descreve **o que a pessoa precisa entender e conseguir fazer** nas novas telas de notificações. Ele é uma referência de produto/UX, não uma especificação de implementação. A disposição visual fica para o agente de protótipo, que deve propor a melhor solução para celular seguindo a linguagem visual do PWA atual.

## Contexto

O Session flows já tem uma PWA mobile-first com service worker, instalável em HTTPS. O DSH Web/Desktop continua sendo onde permissões nativas de ferramentas são aprovadas. A PWA já mostra aprovações de plugin e ações entre agentes.

Nesta etapa, a PWA passa a poder receber **notificações push de verdade** no celular, inclusive com o app fechado. O foco inicial é Android com Google Chrome; o desenho também deve prever os estados que aparecerão em iPhone/Safari, ainda que a validação inicial seja feita no Android.

As notificações servem para avisar quando o trabalho precisa de atenção mesmo quando a pessoa está longe do PC:

- uma sessão do DSH precisa de **permissão** para usar uma ferramenta;
- um agente pede **autorização** para realizar uma ação por meio de outro contato (o pedido aparece na aba Aprovações do app);
- um contato **termina a resposta** a uma mensagem que a pessoa enviou pelo app e ela ainda não está vendo a conversa.

Não é um centro de histórico nem uma cópia das conversas. É um aviso para a pessoa voltar ao app ou ao DSH e agir.

## Decisões de produto para esta rodada

- As notificações são **por aparelho**. O que é ligado/desligado nesta tela vale para este celular/navegador; não é uma preferência sincronizada entre dispositivos.
- O interruptor geral fica em **Configurações → Notificações**. Também deve ser possível acessar o silenciamento de um fluxo pelo próprio menu de fluxos.
- Existem três categorias iniciais: **Permissões do DSH**, **Autorizações do Session flows** e **Respostas de contatos**.
- **Permissões do DSH** e **Autorizações do Session flows** são as duas prioritárias: começam ligadas quando o aviso geral é ativado e ficam visualmente em primeiro plano.
- **Respostas de contatos** é a categoria de status, menos crítica. Também começa ligada e pode ser desligada sem desligar os avisos prioritários.
- Todas as categorias podem ser desligadas individualmente. Se uma categoria prioritária for desligada, a tela deve deixar claro que um agente pode ficar parado esperando a pessoa sem que o celular avise.
- Cada fluxo pode ser **silenciado por inteiro neste aparelho**. Silenciar um fluxo desliga todas as categorias para os avisos daquele fluxo; não apaga conversas, aprovações nem menções dentro do app.
- O conteúdo do push é propositalmente curto: mostra o tipo de aviso, o contato/agente e, quando houver, o fluxo. **Não mostra o texto da conversa nem argumentos de ferramentas.** Isso evita expor conteúdo pessoal na tela de bloqueio.
- As notificações de resposta são para conversas iniciadas por uma mensagem da pessoa pelo app, não para todo turno interno entre agentes.
- A permissão do sistema só pode ser pedida depois de um toque da pessoa. O app não deve pedir automaticamente ao abrir.

## Configurações — entrada para Notificações

A folha de **Configurações** existente precisa ganhar uma entrada clara para notificações. O usuário deve conseguir ver, já na folha de Configurações, o estado resumido do aparelho:

- **Desligadas** — ainda não foram ativadas neste aparelho.
- **Ativas neste aparelho** — permissão concedida e assinatura funcionando.
- **Permissão bloqueada** — o navegador/sistema não autoriza notificações.
- **Não disponível neste endereço** — quando o app não está em HTTPS (o endereço HTTP da tailnet pode continuar sendo usado no navegador, mas não para push).
- **Não foi possível ativar** — falha ao falar com o DSH/host; deve ser possível tentar de novo.

O texto do bloco deve explicar em uma frase que os avisos são para "quando eu não estou no PC". A entrada pode abrir a nova tela de Notificações; o protótipo decide se ela é uma folha cheia, uma tela empurrada ou uma nova seção.

## Tela de Notificações

### 1. Interruptor principal

No topo, um controle inequívoco para **ativar/desativar notificações neste aparelho**.

Estados:

- **Desligadas e com permissão ainda não pedida:** o controle pede a ativação; um toque dispara o pedido do sistema.
- **Ativas:** o controle está ligado e a tela mostra o estado dos avisos.
- **Ativação em andamento:** estado curto de carregamento no controle; não deve parecer que já está ativo antes da confirmação.
- **Permissão negada/bloqueada:** o controle não pode fingir que está ativo. Explicar que a permissão precisa ser liberada nas configurações do Chrome/sistema e oferecer instruções claras.
- **Endereço sem HTTPS:** explicar que notificações exigem HTTPS e que a PWA continua utilizável no navegador, mas sem push.
- **Host indisponível/erro:** explicar que não foi possível ativar agora e permitir tentar novamente.

O pedido de permissão do Android/Chrome é uma tela do sistema; o protótipo deve mostrar uma simulação ao lado do fluxo do app. Não desenhar a permissão como se fosse concedida automaticamente.

### 2. Categorias

As categorias aparecem em dois grupos:

**Prioridade** — avisos que normalmente bloqueiam o trabalho:

- **Permissões do DSH** — "Quando uma ferramenta do DSH precisa da sua permissão para continuar."
- **Autorizações do Session flows** — "Quando um agente pede autorização para agir por meio de outro contato."

**Status** — avisos de andamento:

- **Respostas de contatos** — "Quando um contato termina uma resposta que você ainda não viu."

Requisitos:

- Cada categoria tem um controle ligável/desligável.
- As três começam ligadas quando as notificações são ativadas pela primeira vez.
- As duas prioritárias usam o destaque já associado ao DSH (amarelo) e ao plugin (cinza) no app.
- "Respostas de contatos" não deve ter o mesmo peso visual das prioritárias.
- Se uma categoria prioritária for desligada, mostrar um aviso contextual curto. Exemplo: "Um agente pode ficar parado esperando sua permissão sem que o celular avise."
- Desligar uma categoria não desliga o que já está acontecendo no DSH: as aprovações e conversas continuam aparecendo dentro do app.
- Se o interruptor principal estiver desligado, os controles das categorias ficam inativos ou visivelmente subordinados a ele. O protótipo deve mostrar esse estado.

O protótipo pode usar switches, checkboxes ou outra solução coerente com o app; o que importa é que o estado ligado/desligado e a diferença entre prioridade e status sejam imediatamente compreensíveis.

### 3. Fluxos

Uma seção "Fluxos" deve permitir escolher quais fluxos podem gerar push neste aparelho.

- Lista dos fluxos com o mesmo nome e avatar/inicial usados no drawer.
- Cada fluxo tem um controle de notificações deste fluxo. O padrão é **ligado**.
- Fluxo desligado deve ser inequívoco: mostrar "Silenciado" e um ícone de sino riscado; não usar apenas uma cor ou um estado sutil.
- Um fluxo silenciado não gera nenhuma categoria de push; continua normal dentro do app.
- Se não houver fluxos, mostrar um estado vazio explicando que os fluxos existentes aparecerão ali.
- Se o interruptor principal estiver desligado, a lista pode continuar visível para mostrar o que será usado quando as notificações forem religadas, mas os controles ficam inativos e deve estar claro que o silenciamento não está em vigor no momento.
- O silenciamento é deste aparelho.

O texto deve deixar claro que silenciar um fluxo **desliga também os avisos de permissão e autorização dele** neste aparelho. Quem quiser continuar recebendo esses avisos prioritários não deve silenciar o fluxo.

Avisos de permissão de sessões do DSH que não pertencem a nenhum fluxo continuam sujeitos apenas à categoria **Permissões do DSH**; eles não aparecem na lista de fluxos e não podem ser silenciados por fluxo.

### 4. Teste e privacidade

Disponibilizar uma ação **Enviar notificação de teste** quando as notificações estiverem ativas:

- antes de enviar: ação disponível;
- enviando: estado de progresso;
- enviada: confirmar que uma notificação de teste deve aparecer em instantes;
- falha: explicar de forma curta e permitir tentar de novo.

A tela deve ter uma frase curta de privacidade: as notificações mostram o tipo de aviso, o contato/agente e o fluxo; o conteúdo das conversas e os argumentos das ferramentas ficam no app.

Não há, nesta rodada, uma opção para mostrar prévia do conteúdo das mensagens: os exemplos de notificação usam apenas tipo de aviso, contato/agente e fluxo. A prévia do conteúdo fica para uma evolução, caso passe a ser desejada.

## Silenciar um fluxo pelo menu de fluxos

O silenciamento por fluxo também precisa estar facilmente acessível no contexto dos fluxos, sem obrigar a pessoa a abrir Configurações toda vez.

Requisitos:

- No drawer de fluxos, cada fluxo precisa ter uma ação de notificações acessível (por exemplo, um botão de sino ou um menu de três pontos no canto). O protótipo decide o desenho, mas a ação precisa ser visível e ter alvo de toque confortável.
- A ação abre um menu/ação curta com "Silenciar notificações deste fluxo" ou "Ativar notificações deste fluxo", conforme o estado.
- O fluxo silenciado precisa ser reconhecível no drawer sem abrir o menu (ícone de sino riscado e/ou rótulo "Silenciado").
- O fluxo selecionado atualmente deve deixar o estado de silenciamento visível também no cabeçalho do app, de forma discreta, para a pessoa não esquecer que aquele fluxo não está avisando. Pode ser um sino riscado próximo ao nome do fluxo.
- O menu deve estar disponível mesmo com notificações gerais desligadas; nesse caso, pode explicar que as notificações estão desligadas neste aparelho e oferecer "Abrir configurações de notificações".
- O protótipo deve mostrar o drawer com um fluxo silenciado, o outro normal e o menu aberto em pelo menos uma variação.

O menu pode ter uma opção adicional "Configurar notificações…" que leve à tela de Notificações, mas ele não deve virar um menu administrativo de fluxo: o foco é o controle de push.

## Primeiro uso

Recomendação de produto: não abrir um prompt a cada primeiro acesso a um fluxo. Isso interrompe o uso e vira ruído depois de alguns fluxos. A descoberta deve vir de dois lugares: o indicador/ação no drawer e a seção de Notificações.

Depois da **primeira ativação bem-sucedida** das notificações neste aparelho, pode aparecer uma confirmação curta e única, por exemplo:

- título: "Notificações ativadas";
- texto: "Você receberá permissões, autorizações e respostas concluídas. Pode silenciar fluxos específicos sem desligar os avisos do aparelho.";
- ações: "Escolher fluxos" (leva à lista de Fluxos em Notificações) e "Agora não".

O protótipo deve desenhar essa confirmação com pelo menos um fluxo fictício. Se não houver fluxo, a confirmação pode ser mais simples ou nem aparecer. Ela não deve ser repetida a cada abertura do app.

## Como as notificações do sistema devem ser apresentadas no protótipo

O protótipo deve incluir uma pequena prancha ilustrativa do Android/Chrome, com as três notificações, usando dados fictícios do fluxo "Teste DSH Manager":

- **Permissão do DSH:** título "DSH · permissão necessária"; corpo "Frontend DSH aguarda sua permissão para continuar em Teste DSH Manager."
- **Autorização do Session flows:** título "Session flows · autorização pendente"; corpo "Gerenciamento DSH quer pedir uma ação a Frontend DSH."
- **Resposta concluída:** título "Frontend DSH respondeu"; corpo "Teste DSH Manager · toque para abrir a conversa."
- **Teste:** título "Notificações ativadas"; corpo "Este é um aviso de teste do Session flows neste aparelho."

O título deve deixar a categoria reconhecível à primeira vista; o corpo deve identificar o agente/contato e, quando houver, o fluxo, sem revelar conteúdo da conversa. Um toque deve levar ao lugar certo: permissão nativa ao DSH Web, autorização do plugin à aba Aprovações e resposta concluída à conversa do contato.

Não incluir no protótipo uma promessa de cor de destaque da notificação. O Android/iOS controlam a cor, o som e a vibração; o Web Push pode personalizar título, corpo, ícone, badge e agrupamento, mas não a cor de fundo nem garantir vibração no modo silencioso. A diferença entre DSH e Session flows deve aparecer por texto, ícone e rótulo do app; as cores amarela/cinza ficam claras dentro da PWA, nas configurações e nas aprovações.

## iPhone/Safari (suporte previsto)

O suporte a Web Push no iPhone exige que a PWA esteja adicionada à Tela de Início e que a pessoa conceda a permissão a partir de um toque (iOS 16.4 ou posterior). O app deve mostrar essa orientação nesse estado, em vez de oferecer um botão que falha silenciosamente. O protótipo pode incluir uma variação dessa tela; a validação inicial desta rodada continua no Android com Google Chrome.

## Estados que o protótipo deve cobrir

- Configurações com a nova entrada de Notificações: desligadas, ativas, permissão bloqueada e endereço sem HTTPS.
- Notificações desligadas, com permissão ainda não solicitada.
- Pedido de permissão do sistema (simulação Android/Chrome) e retorno com permissão concedida/negada.
- Notificações ativas com todas as categorias ligadas.
- Categoria prioritária desligada, com o aviso contextual.
- "Respostas de contatos" desligada e prioritárias ligadas.
- Interruptor principal desligado com as categorias e fluxos visivelmente inativos.
- Lista de fluxos vazia, com fluxos ligados e com pelo menos um fluxo silenciado.
- Drawer com fluxo silenciado, fluxo normal e menu de notificações aberto.
- Cabeçalho com o fluxo atual silenciado.
- Confirmação de primeira ativação com "Escolher fluxos"/"Agora não".
- Notificação de teste enviada e falha ao ativar ou testar.
- Host indisponível, HTTPS ausente e permissão bloqueada.
- Prancha ilustrativa das notificações do sistema para as três categorias.
- Orientação de iPhone/Tela de Início (variação opcional).

## Fora do escopo desta rodada

- Implementar push, service worker, API ou qualquer tela no app.
- Mostrar prévia do conteúdo das mensagens na notificação.
- Aprovar permissões nativas do DSH dentro da PWA; continuam no DSH Web.
- Notificações personalizadas de agentes (por exemplo, "frontend pronto" com o backend ainda rodando), perguntas bloqueantes do DSH, histórico/central de notificações, horários de silêncio ou agendamento.
- Configuração de notificações por categoria dentro de cada fluxo; o silenciamento por fluxo vale para todas as categorias.
- Sincronizar preferências entre aparelhos.

## O que espero do protótipo

Protótipos visuais de alta fidelidade para celular, em português, cobrindo a nova entrada em Configurações, a tela de Notificações, o controle por fluxo no drawer e no cabeçalho, a confirmação de primeira ativação e os principais estados de permissão, erro, desligado e silenciado. Entregar como imagens e/ou HTML estático, no mesmo formato dos mocks anteriores; não é necessário implementar o app. Incluir uma prancha ilustrativa das notificações do sistema no Android. Use dados fictícios realistas (por exemplo, fluxo "Teste DSH Manager", contatos "Gerenciamento DSH", "Frontend DSH" e "Backend DSH") para preencher as telas.
