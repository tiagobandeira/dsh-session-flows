# Fluxos entre sessões

Este plugin adiciona o painel **Fluxos entre sessões** à navegação do DeepSeek
Harness. Ele lê definições de fluxo em JSON, resolve as sessões reais, mostra
status ao vivo, permite trocar de sessão, exibe uma conversa compacta com
composer no próprio chat, injeta um prompt de fluxo no contexto de cada agente,
oferece ferramentas de fluxo para os agentes conversarem entre si com respostas
assíncronas e mostra notificações de mensagens não lidas e de solicitações em
andamento.

## Atalho PWA

O cabeçalho do painel tem **Abrir PWA**. Ele mostra o link da rota PWA deste
host DSH Web (`/session-flows-app/`), um QR gerado localmente para o celular e
se o proxy local (Android) está rodando. O QR não tem token de login e não é o
QR de pareamento do DSH. Instalar o plugin não inicia nem para o host do DSH. Se o host
for acessado por um endereço público conhecido pelo DSH, o QR usa esse
endereço; caso contrário, o diálogo mostra o link local e avisa que o celular
não alcança esse endereço.
No DSH Desktop, esse botão fica desabilitado e informa que só funciona na
versão Web do DSH.
Para um host DSH Web local-only, o painel também oferece **Ativar dispositivo
remoto**. Ele verifica o Tailscale antes de mudar qualquer coisa. Se o Tailscale
não estiver instalado ou conectado, mostra erro e o link do tutorial, deixando o
host atual rodando. No Windows, depois da confirmação, substitui o host por uma
instância HTTPS e abre a nova janela; a aba antiga desconecta.
O aviso pode lembrar "não perguntar novamente" no navegador e, no Windows, criar
um atalho no Desktop que inicia o host HTTPS direto na próxima vez.
Quando o host HTTPS remoto está ativo, o painel oferece **Desativar dispositivo
remoto**; ao confirmar, ele encerra esse host. A PWA pode ser usada no navegador
por HTTP em uma tailnet privada, mas instalar continua exigindo HTTPS.

## Chat do contato

- O seletor de sessão é um conjunto de **abas roláveis**; cada aba mostra o nome
  da sessão, um ponto de status e o contador de não lidas.
- Ao abrir um contato, o plugin seleciona a sessão com não lidas; se não houver,
  mantém a última usada.
- Se uma resposta chegar em outra sessão, aparece o aviso **Resposta em <sessão>**
  com **Ver**, que troca para a aba correspondente.
- Mensagens recebidas mostram o contato e a sessão de origem
  (`De agente › sessão`); as demais mostram **Você** ou o contato.
- A prévia do contato na lista inclui o nome da sessão com não lidas ou a última
  usada.
- A fila aparece como **Na fila (N)** junto ao campo de texto somente quando há
  itens; o placeholder do campo inclui o nome da sessão atual.

## Onde ficam os fluxos

Os arquivos JSON ficam em `session-flows/`, dentro do diretório do perfil ativo
(por exemplo, `~/.dsh/profiles/desktop/session-flows/`). O caminho exato aparece
no painel. Essa pasta é separada do pacote instalado: atualizar ou remover o
plugin não apaga os fluxos do usuário.

Na primeira ativação, se a pasta não existir, o plugin a cria vazia. O arquivo de
referência continua no pacote, em `examples/exemplo.json`; copie-o, ajuste os
IDs e salve na pasta de fluxos. Use **Atualizar** no painel depois de editar um
JSON.

## Criar e editar fluxos

O painel tem **Novo fluxo** e **Editar fluxo**. Um contato é a representação de
um agente dentro do fluxo: tem nome, papel, persona e uma ou mais sessões reais
do DSH.

- Para usar um agente que já existe, escolha a sessão DSH dele. O mesmo agente
  pode aparecer em fluxos diferentes, com contato e persona próprios em cada
  fluxo.
- Para criar um contato novo, crie uma sessão DSH no workspace. Ela é uma sessão
  real do DSH, com título na barra lateral; o plugin pode usar um agent preset
  existente como base. A persona do contato é injetada pelo plugin no prompt do
  fluxo, não criando um preset novo do DSH.
- Se a mesma sessão estiver em vários fluxos, o fluxo ativo é o último usado
  pelo chat do plugin ou por uma mensagem recebida de outro agente. O prompt e as
  ferramentas dessa sessão passam a usar esse fluxo.
- O formulário também permite reutilizar um contato de outro fluxo como cópia;
  a cópia leva nome, persona e sessões.
- O seletor de sessões existentes tem filtro por workspace e busca por título;
  cada sessão ligada ao contato ganha um **apelido editável** no fluxo, usado no
  seletor de sessão e nas mensagens entre agentes. O título real do DSH fica como
  fallback.
- **Criar com IA** descreve o objetivo e pede ao modelo configurado uma proposta
  de nome, instruções, contatos e escolha de sessões existentes. A proposta é
  aplicada ao editor para revisão e não é salva automaticamente; a IA não cria
  sessões novas.
- Se uma sessão estiver concluindo uma operação que precisa de aprovação, o
  contato mostra **aguardando aprovação** e o detalhe explica que a sessão real
  precisa ser aberta para aprovar a operação. O estado é atualizado por leitura
  passiva do estado das sessões.
- Pedidos que podem alterar arquivos ou o estado de outro workspace usam
  `session_flow_action`. O agente monta o pedido e o painel de Fluxos abre uma
  confirmação com origem, destino, workspace e o texto; a mensagem só é enviada
  depois de **Permitir e enviar**. A sessão de destino ainda pode pedir aprovação
  própria no DSH; nesse caso ela fica **aguardando aprovação** e o usuário precisa
  abrir a sessão real.

## Sala virtual (Grupo)

O painel tem uma entrada **Grupo** por fluxo. Ela não é um agente nem uma sessão
do DSH; é uma sala de acompanhamento para a pessoa ver o que os contatos estão
fazendo sem abrir cada conversa.

- A entrada mostra um resumo compacto do fluxo (contatos, trabalhando, aguardando,
  verificando).
- A sala tem, no topo, círculos de perfil com o estado curto de cada contato
  (livre, trabalhando, aguardando, aprovação, permissão, verificando), com anel
  colorido por estado.
- Quando há uma sessão aguardando aprovação do DSH, aparece um aviso logo abaixo
  dos círculos, com o nome do contato e o botão **Abrir**. O mesmo vale para uma
  ação aguardando permissão.
- O feed abaixo tem formato de mensagens, em ordem cronológica: avatar do autor,
  cabeçalho "origem → destino" ou "contato · estado", um resumo curto em texto
  simples (markdown removido e truncado) e horário. O texto completo continua no
  chat do contato; clicar na mensagem abre essa conversa.
- O feed agrupa as mensagens por dia com separadores ("Hoje", "Ontem" ou a data),
  abre na mensagem mais recente e acompanha o fim quando chegam novas mensagens.
  Se você estiver lendo o histórico mais antigo, aparece um aviso discreto de
  novas mensagens no rodapé; clicar nele leva ao fim.
- Os agentes publicam status curto e humano com `session_flow_status` (até 280
  caracteres), por exemplo no início, bloqueio, passagem ou conclusão.
- Clicar em um círculo, no aviso ou em uma mensagem abre o chat do contato.
- O grupo é uma visão leve: não tem LLM, não recebe turno e não injeta contexto
  em todos os agentes.
- O status operacional vem da leitura passiva do DSH (`running` e `pendingInput`):
  é atualizado ao abrir o painel, ao receber eventos da sessão e periodicamente.
  Sessões sem agente vivo não são consultadas. Se a leitura falhar, o contato
  aparece como **verificando** em vez de continuar como **ocupado**.

O grupo inicialmente cobre todos os contatos do fluxo. A seleção de membros e o
recurso de responder a uma atividade específica com menção de mensagem ficam
como evolução futura.

## Formato

Cada arquivo `.json` descreve um fluxo:

```json
{
  "name": "Botão do formulário",
  "instructions": "Instruções extras do fluxo.",
  "agents": [
    {
      "name": "Frontend",
      "role": "Implementa o layout e o envio.",
      "sessions": [
        {
          "label": "cor e layout",
          "workspace": "C:\\caminho\\do\\workspace",
          "session": "id-da-sessao"
        }
      ]
    }
  ]
}
```

- `name` é obrigatório.
- `instructions` é a instrução extra compartilhada pelo fluxo e pode ser editada no
  painel.
- `agents` precisa ter pelo menos um agente, com nomes únicos.
- Cada agente pode ter `role` e `instructions`; essas instruções são próprias do
  agente e não são mostradas aos outros participantes.
- Cada agente precisa de pelo menos uma sessão em `sessions`.
- Cada sessão tem `workspace` e `session` obrigatórios; `label` é o apelido
  opcional da sessão naquele fluxo e é o texto que o seletor do contato prefere
  mostrar.
- Uma sessão só pode ser ligada a um agente dentro do mesmo fluxo.
- Um arquivo inválido aparece na lista de erros do painel sem esconder os
  outros fluxos.
- O `workspace` precisa estar registrado no DSH e a sessão precisa pertencer a
  ele. Sessões não encontradas aparecem como indisponíveis.

O `label` é usado na interface quando a sessão ainda não tem título no DSH.
Quando existe título real, ele é exibido.

## Sessões, status e conversa

- Cada contato pode ter várias sessões. O seletor mostra o título real; a última
  sessão escolhida para aquele contato é lembrada neste navegador.
- **Abrir sessão** leva à conversa nativa do DSH.
- O status livre/ocupado vem do Agent da sessão. Sessões ainda não carregadas
  aparecem como livres.
- A conversa do painel é compacta e interativa: mostra as mensagens de texto
  mais recentes do usuário e do assistente e cartões das mensagens de fluxo
  (pedidos, respostas e envios feitos pelas ferramentas de fluxo). Raciocínio,
  chamadas de ferramenta comuns, anexos e mensagens internas de contexto não
  aparecem.
- Respostas do assistente e mensagens de fluxo são renderizadas em Markdown
  (títulos, ênfase, listas, blocos de código, tabelas e links). Blocos de código
  mostram a linguagem e oferecem um botão de copiar. Mensagens do usuário ficam
  em texto simples.
- Em telas estreitas, o painel usa um layout de conversa: a lista de contatos é
  a tela inicial e, ao abrir um contato, a conversa ocupa a área com cabeçalho
  compacto, seletor de sessão e composer fixo. Seletor de fluxo e instruções
  ficam na tela de contatos; o workspace fica oculto nessa visão de conversa; a
  fila fica acessível pelo botão **Fila**, que abre uma gaveta sobre a conversa. O
  contador de pendências continua no seletor de sessão.
- A fila de próximos turnos da sessão ativa é exibida; mensagens enviadas pelo
  plugin podem ser canceladas enquanto ainda estão pendentes.
- O composer no rodapé da conversa envia uma mensagem normal do usuário para a
  sessão aberta. Ele usa a mesma fila de próximos turnos e não interrompe o
  turno em andamento.
- Digitar `@` abre uma lista com os outros agentes e sessões do fluxo. A menção
  é uma instrução para o agente atual: ele decide usar `session_flow_ask` ou
  `session_flow_send` para falar com o participante mencionado. A menção sozinha
  não envia nada diretamente. Quando o participante tem mais de uma sessão, a
  menção inclui o rótulo da sessão que o agente deve usar.
- Rascunhos do composer ficam guardados por sessão nesta aba. Depois de uma
  falha ambígua de envio, repetir a mesma tentativa usa o mesmo identificador,
  então o DSH não duplica a mensagem.

## Prompt do fluxo e instruções extras

- Cada agente carregado que participa de um fluxo recebe uma seção **adicional** no
  prompt do sistema. Ela não substitui o prompt-base do DSH.
- A seção informa o nome do fluxo, o papel do agente, as instruções próprias do
  agente (quando existem no JSON), os outros participantes com seus papéis, os
  rótulos das sessões de cada participante que tem mais de uma sessão e as
  instruções extras do fluxo.
- O prompt também informa que mensagens do fluxo chegam como mensagens de usuário
  com o cabeçalho `[Fluxo "..." — de "..." para "..."]` e que respostas chegam
  como `[Fluxo "..." — resposta de "..." para "..."]`.
- O prompt orienta o agente a usar `session_flow_ask` para consultas e
  solicitações que precisam de resposta, `session_flow_send` para envios sem
  resposta, inclusive quando o usuário mencionar o destino com `@`. Ele também
  diz explicitamente que o agente pode pedir informações, revisão ou artefatos
  diretamente aos outros participantes sempre que precisar, sem esperar uma
  menção e sem pedir ao usuário para intermediar. O agente deve responder de
  forma objetiva e redigir a mensagem a partir da intenção do usuário, sem
  copiar o texto bruto nem carregar o histórico de outra sessão.
- O prompt é registrado no contexto do próprio Agent. Quando um agente é criado ou
  carregado, a seção já está disponível para o próximo passo. Agentes já ativos
  recebem alterações depois de salvar o campo ou de usar **Atualizar**.
- O campo **Instruções extras do fluxo** no painel grava o valor no JSON do fluxo e
  mantém os demais campos. O texto é aplicado ao prompt de todos os agentes do
  fluxo no próximo passo.
- Rascunhos não salvos ficam guardados nesta aba do navegador. Se o arquivo tiver
  sido alterado por fora, o salvamento mostra a versão atual do arquivo e pede uma
  escolha em vez de sobrescrever silenciosamente.
- Edições feitas manualmente no JSON valem quando o agente for criado ou quando o
  painel for atualizado.

## Ferramentas entre agentes e respostas assíncronas

- Cada agente carregado que participa de um fluxo recebe as ferramentas
  `session_flow_ask`, `session_flow_send` e `session_flow_action`, restritas aos
  participantes do fluxo.
  Sessões que não participam de um fluxo não recebem essas ferramentas.
- `session_flow_ask` envia uma pergunta ou um pedido que precisa de resposta. A
  mensagem entra na fila do próximo turno do destino, sem interromper o turno
  atual. A ferramenta retorna apenas o aceite; a resposta chega depois como uma
  nova mensagem de fluxo na sessão de origem.
- `session_flow_send` envia uma instrução ou aviso unidirecional. Não há
  resposta automática; quando o resultado for necessário, o agente deve usar
  `session_flow_ask`.
- `session_flow_action` é o pedido de ação/mutação. A chamada não envia nada
  antes de o usuário confirmar no painel de Fluxos; depois do aceite, a mensagem
  segue como uma pergunta e a resposta do destino volta como nova mensagem. A
  ferramenta não contorna a aprovação própria do DSH na sessão de destino.
- `session_flow_ask` e `session_flow_action` aceitam `wait: true`. Nesse modo a
  ferramenta aguarda a resposta do destino dentro do turno atual, e a resposta
  não é enfileirada como uma mensagem separada. É o modo indicado para
  encadeamento (B consulta C antes de responder A). Sem `wait`, o turno de B pode
  terminar antes da resposta de C, encerrando o pedido que A esperava.
- `session_flow_status` publica um status curto no feed do Grupo. É para a pessoa
  acompanhar; não é uma resposta a outro agente e não aciona ferramentas.
- O agente atual redige a mensagem de forma técnica e autocontida, com o
  contexto relevante, restrições e resultado esperado. O texto não é um repasse
  do prompt bruto do usuário.
- O agente de destino responde com o próprio contexto e raciocínio. Só o último
  texto final do turno dele é devolvido; o histórico da sessão de destino não é
  copiado para a origem. Para consultar algo, o caminho é perguntar ao próprio
  agente, não ler o histórico dele.
- A resposta entra na fila da sessão de origem como uma mensagem de fluxo. O
  usuário pode continuar conversando com o agente atual enquanto espera; quando a
  resposta chega, o agente atual é retomado e pode usá-la.
- O destino precisa ser outro agente do fluxo. Quando ele tem mais de uma sessão,
  o chamador informa o rótulo da sessão; os rótulos aparecem no prompt do agente.
- O painel mostra cartões de fluxo com origem e destino: o pedido recebido pelo
  destino, o envio feito pela ferramenta na sessão de origem e a resposta que
  volta. O cabeçalho técnico continua no texto da mensagem.
- Se o turno do destino terminar sem texto, a origem recebe uma resposta curta
  avisando que não houve resposta textual.

## Composer no chat e fila

- O composer fica dentro da sessão selecionada e envia a mensagem como usuário
  normal. A mensagem não recebe cabeçalho de fluxo e é tratada pelo agente como
  qualquer outra mensagem do DSH.
- O envio usa a fila de próximos turnos (`queue`), não o comando de
  interrupção. Se a sessão estiver ocupada, a mensagem espera; se estiver livre,
  pode iniciar um novo turno. Um agente frio é carregado quando necessário.
- A fila da sessão mostra as mensagens pendentes. Só mensagens enviadas pelo
  plugin podem ser canceladas pelo painel, e apenas enquanto ainda estão na fila.
  Cancelar uma pendência não interrompe o turno que estiver rodando.
- As mensagens enviadas pelo composer, pelas ferramentas de fluxo e as respostas
  automáticas usam a fila. As mensagens de fluxo recebem o cabeçalho
  `[Fluxo "..." — de "..." para "..."]`; respostas recebem
  `[Fluxo "..." — resposta de "..." para "..."]`.

## Notificações e mensagens não lidas

- Uma mensagem de fluxo gerada por ferramenta cria uma notificação não lida para
  a sessão que a recebe: o pedido chega como não lido no destino e a resposta
  chega como não lida na origem.
- O contato mostra o total de mensagens não lidas das sessões dele. O seletor de
  sessão mostra os totais por sessão. O badge de não lidas é atualizado quando
  uma mensagem de fluxo é enviada, respondida, descartada ou lida.
- O contato e a sessão de origem também mostram quantas solicitações estão
  aguardando resposta. O contador de aguardando fica separado do contador de não
  lidas.
- Ao abrir uma sessão que tem mensagens não lidas, a conversa mostra uma faixa
  **Nova mensagem** acima da primeira mensagem de fluxo não lida.
- A leitura é marcada quando a sessão ativa está visível no painel. O contador
  de não lidas deixa de incluir essas mensagens; a faixa continua visível naquela
  visualização até você trocar de sessão.
- Só mensagens de fluxo são contadas. Mensagens do usuário e as respostas
  normais do próprio agente não entram no contador.
- O item do painel na barra lateral mostra o total de notificações não lidas. No
  modo expandido o número aparece ao lado do nome; no modo recolhido ele vira um
  badge sobre o ícone.
- Os metadados das notificações não lidas ficam em
  `session-flows/.state/notifications.json`, dentro da pasta do perfil ativo. Só
  ids, sessões, remetente, destino e horário são gravados; o texto das mensagens
  continua no histórico das sessões.
- As solicitações aguardando resposta ficam em
  `session-flows/.state/requests.json`. Ao carregar o plugin, o Host recarrega
  esse ledger, procura o turno correspondente no histórico da sessão de destino e
  roteia a resposta final de volta. Se o pedido ainda não estiver no destino, ele
  é reenfileirado com o mesmo id. A entrega também reutiliza o id da resposta, e
  o DSH o trata de forma idempotente; um reinício no meio do caminho não duplica
  a mensagem. Enquanto a solicitação está pendente, o ledger guarda também o texto
  do pedido e a resposta final, necessários para reenviar e recuperar; esses
  campos são removidos quando a entrega termina.

## Limites desta etapa

O estado de arquivamento das sessões ainda não é consultado. A recuperação
consulta algumas páginas do histórico do destino; respostas muito antigas, fora
da janela, podem exigir intervenção manual. A fila exibida vem do Agent
carregado; uma sessão sem Agent ativo ainda não tem fila legível. O fluxo ativo
de uma sessão compartilhada fica em memória e volta ao primeiro fluxo em ordem
alfabética depois de reiniciar o Host. O chat do plugin e as mensagens entre
agentes renovam essa escolha.
