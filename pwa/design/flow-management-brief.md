# Briefing para protótipo visual — gerenciamento de fluxos na PWA

> **Pedido para o agente de protótipo:** este é um pedido de **protótipo visual**, não de implementação. Entregue imagens e/ou HTML estático, como os mocks anteriores, apenas com as telas e os estados desenhados. Não implemente o app, não crie funcionalidade, não conecte API/backend e não é necessário que a navegação funcione de verdade. O foco é conteúdo, UI e UX; a composição e a linguagem visual seguem o PWA atual.

Este texto descreve **o que o usuário precisa conseguir fazer e entender** em cada parte do gerenciamento de fluxos. Ele é uma referência de produto/UX, não uma especificação de implementação. Não descreve componentes, disposição ou aparência; isso fica para o agente de protótipo, que deve propor a melhor solução de UI/UX para celular seguindo a linguagem visual do PWA atual.

## Contexto

A PWA é o companheiro móvel do Session flows. Hoje ela acompanha fluxos, conversas, grupo, aprovações de plugin, fila e pareamento. O gerenciamento de fluxos ainda está todo no DSH Web; os atalhos da PWA apenas abrem o DSH Web, sem destino específico.

Nesta etapa, o gerenciamento passa a acontecer **dentro da PWA**: listar, criar, editar, excluir e gerar fluxos com IA, além de editar as instruções do fluxo e seus contatos/sessões. O DSH Web continua sendo a referência para edição avançada, arquivos inválidos e aprovações nativas.

Escopo: protótipos visuais das telas/etapas e seus estados. O agente de protótipo pode escolher onde cada parte vive e como organizar a informação.

## Como um fluxo é entendido hoje

- **Fluxo**: tem um nome, instruções opcionais e um ou mais contatos. O nome é obrigatório. O arquivo é identificado internamente; o nome visível pode se repetir, mas dois fluxos com o mesmo nome precisam ser distinguíveis.
- **Contato**: tem um nome obrigatório, um papel opcional, uma persona/instruções opcional e uma ou mais sessões DSH. O nome precisa ser único dentro do fluxo, sem diferenciar maiúsculas/minúsculas.
- **Sessão DSH**: é uma sessão real do DSH, de um workspace. A mesma sessão não pode aparecer duas vezes no mesmo fluxo. Cada contato precisa de pelo menos uma sessão.
- **Apelido da sessão**: opcional. Ajuda a distinguir a sessão dentro do fluxo (por exemplo, duas sessões do mesmo contato) e aparece nos cabeçalhos das mensagens entre agentes quando necessário. Sem apelido, a sessão é identificada pelo título ou pelo próprio identificador.
- **Instruções extras do fluxo**: um único conteúdo opcional, aplicado a todos os contatos do fluxo. É o que aqui chamamos de **prompt de sistema do fluxo**. Ele é acrescentado ao prompt-base de cada agente; não substitui o prompt-base do DSH. Fica salvo no fluxo.
- **Papel do contato**: uma descrição curta do papel (ex.: “Cuida do frontend”). É pública para os outros participantes.
- **Persona / instruções do contato**: conteúdo opcional, específico daquele contato, acrescentado ao prompt daquele agente. Não é compartilhado com os outros participantes. É diferente do papel e diferente das instruções do fluxo.
- **Prompt-base**: vem da sessão/preset do DSH. O gerenciamento de fluxos não edita nem substitui esse prompt. Ao criar uma sessão DSH, é possível escolher um preset que define a base do novo agente; a persona do contato continua sendo do fluxo.
- **Prompt automático do fluxo**: o sistema acrescenta automaticamente ao prompt de cada agente um trecho operacional (participação no fluxo, uso das ferramentas de fluxo, papel dos outros participantes etc.). O usuário não escreve esse trecho; ele existe além das instruções extras e da persona.

O prompt interno que a IA usa para gerar fluxos também não é editável pelo usuário nesta etapa.

## O que já existe hoje e será aproveitado

O gerenciamento atual do DSH Web já tem:

- Lista de fluxos e identificação de arquivos inválidos.
- Criação e edição de fluxo com nome, instruções extras, contatos, papel, persona/instruções do contato, sessões e apelido de sessão.
- Escolha de sessões existentes do catálogo de workspaces; a mesma sessão não pode ser usada duas vezes no fluxo.
- Criação de uma sessão DSH real a partir do fluxo, com título, workspace e preset de agente opcional.
- Reutilização de um contato de outro fluxo quando nenhuma das sessões dele já está em uso no fluxo atual.
- Geração de fluxo com IA a partir de um objetivo.
- Instruções extras do fluxo com edição separada, detecção de conflito com o arquivo e rascunhos não salvos.
- Aviso de alterações não salvas, validação e mensagens de erro.
- Estados de carregamento do catálogo, falha ao carregar workspaces/sessões, fluxo inexistente e arquivos inválidos.

O protótipo também precisa cobrir estas experiências, que ainda não existiam no gerenciamento atual:

- **Excluir fluxo**: desenhar a ação, a confirmação e as consequências.
- **Escolha de sessões com título e workspace**: o protótipo deve representar as sessões do catálogo de forma reconhecível.
- **Conflito de salvamento**: desenhar o estado em que o fluxo ou suas instruções mudaram em outro lugar.
- **Lista de fluxos com erros**: mostrar também os arquivos inválidos e seus motivos.

## Regras gerais para todos os formulários

- Nada é salvo automaticamente. O usuário precisa confirmar para salvar; alterações não salvas precisam ser reconhecidas e descartadas somente com ciência.
- Antes de salvar, validar os dados e mostrar os problemas de forma compreensível, sem perder o que o usuário já preencheu.
- O usuário precisa entender o que está sendo alterado no DSH: sessões reais podem ser criadas; sessões, conversas e mensagens não são apagadas por remover um contato, uma sessão do fluxo ou o fluxo.
- Ações destrutivas (excluir fluxo, descartar alterações, substituir conteúdo por IA) precisam de confirmação clara com a consequência.
- Fluxos e catálogo podem mudar enquanto a tela está aberta. O usuário precisa conseguir atualizar e, se houver conflito, decidir entre recarregar a versão atual ou salvar a sua.
- Só há escrita com o DSH autenticado; sem conexão, a escrita não acontece e o usuário é avisado. Não há aprovações nem escrita offline.
- O limite de cada arquivo de fluxo é 1 MiB. As instruções extras do fluxo têm limite de 100.000 caracteres.

## Formulário 1 — Gestão de fluxos

**Objetivo:** ver e administrar todos os fluxos disponíveis, não só o fluxo selecionado nas telas de conversa.

O usuário precisa:

- Encontrar seus fluxos e reconhecer, para cada um, pelo menos o nome e a quantidade de contatos; é útil distinguir fluxos com nomes repetidos e indicar problemas (sessão indisponível, arquivo inválido).
- Entender qual fluxo está selecionado no PWA.
- Iniciar as ações: **novo fluxo**, **criar com IA**, **editar**, **instruções extras do fluxo**, **excluir** e **abrir o fluxo** para voltar a acompanhar.
- Ver separadamente os arquivos que não puderam ser lidos/validados, com o nome do arquivo e o motivo. Esses arquivos não são editados pela PWA; a correção continua no DSH Web.
- Atualizar a lista e ver o estado de carregamento, vazio, erro e ausência de fluxos.
- Continuar podendo voltar ao acompanhamento normal do PWA sem perder o contexto.

A exclusão, a edição e as instruções precisam estar disponíveis também a partir de um fluxo já aberto, não apenas na lista.

## Formulário 2 — Novo fluxo (cadastro)

**Objetivo:** criar um fluxo novo, manualmente, com a possibilidade de usar IA como atalho.

O usuário precisa fornecer:

- **Nome do fluxo** (obrigatório).
- **Instruções extras do fluxo** (opcional; pode ficar em branco e ser preenchida depois ou pela IA).
- **Um ou mais contatos**, cada um com:
  - nome obrigatório, único dentro do fluxo (ignorando maiúsculas/minúsculas);
  - papel opcional;
  - persona/instruções opcional;
  - uma ou mais sessões DSH existentes, escolhidas do catálogo, com apelido opcional;
  - pelo menos uma sessão por contato; a mesma sessão não pode ser usada em dois contatos do mesmo fluxo.

O usuário precisa conseguir:

- Adicionar e remover contatos.
- Adicionar e remover sessões de um contato, sem apagar a sessão real do DSH.
- Reutilizar um contato de outro fluxo quando as sessões dele ainda não estiverem em uso no fluxo atual; a cópia traz nome, papel, persona e sessões, que podem ser ajustados antes de salvar.
- Encontrar sessões do catálogo com clareza de **título e workspace** e escolher somente sessões existentes.
- Criar uma sessão DSH real quando necessário (detalhes no Formulário 6).
- Abrir a criação com IA para preencher o formulário com uma proposta; a proposta não é salva até a ação de salvar.
- Salvar ou cancelar; se houver alterações, o descarte precisa ser confirmado.

Também precisa entender:

- O que é obrigatório e o que é opcional.
- Que o nome do fluxo pode ser repetido, mas o sistema cria um arquivo próprio; se já existir outro fluxo com o mesmo nome, isso deve ser sinalizado.
- Que o fluxo só existe depois de salvar.
- Que uma sessão nova ainda não vinculada ao fluxo precisa ser concluída ou cancelada antes de salvar.
- Que a IA não cria sessões; ela escolhe sessões existentes.

Estados: carregando catálogo, catálogo indisponível com possibilidade de tentar de novo, salvando, erro de salvamento, ausência de sessões/workspaces, sessão em criação, título da sessão não aplicado, proposta de IA aplicada, conflito de arquivo e alterações não salvas.

## Formulário 3 — Editar fluxo

**Objetivo:** alterar um fluxo existente sem criar outro.

O usuário precisa:

- Ver e alterar os mesmos dados do cadastro: nome, instruções extras, contatos, papéis, personas/instruções, sessões, apelidos e a criação de novas sessões.
- Adicionar, remover e reutilizar contatos; adicionar e remover sessões; a sessão real do DSH não é apagada por remover o vínculo.
- Usar a IA para substituir o conteúdo do formulário por uma proposta; antes de substituir alterações não salvas, pedir confirmação; nada é salvo até a ação de salvar.
- Ver quando uma sessão vinculada não existe mais ou está indisponível e entender o que precisa ser corrigido.
- Ver quando o fluxo foi removido ou alterado em outro lugar desde a abertura, e decidir como continuar sem sobrescrever silenciosamente.
- Ver a versão atual do arquivo se houver conflito nas instruções extras, e escolher entre usar a versão atual ou salvar a sua.
- Salvar as alterações ou cancelar; descartar somente com ciência.
- Excluir o fluxo (detalhes no Formulário 7).

## Formulário 4 — Criar com IA

**Objetivo:** gerar uma proposta completa de fluxo a partir de um objetivo, para revisão e edição antes de salvar.

O usuário precisa fornecer:

- Um **objetivo** que descreva o trabalho, o contexto, quem participa e o resultado esperado. O texto é obrigatório e deve ser orientado a objetivo, não a um JSON ou schema técnico. Limite de 12.000 caracteres.
- A IA deve usar sessões DSH **existentes**; ela não cria sessões novas. Hoje o DSH Web oferece todas as sessões do catálogo; para a PWA, é importante deixar claro quais sessões estão sendo consideradas. Recomendação: permitir restringir as sessões candidatas antes de gerar, para evitar que a IA escolha sessões irrelevantes; se o protótipo mantiver todas, isso precisa estar explícito.
- A geração usa o modelo padrão do DSH; não é necessário escolher provedor nesta etapa.

O usuário precisa ver e fazer:

- O início da geração, o andamento e a possibilidade de entender que ela pode demorar.
- Uma proposta que contém: nome do fluxo, instruções extras (prompt do fluxo), contatos com nome, papel, persona/instruções e as sessões escolhidas com apelido.
- Que a proposta é uma sugestão: revisar, ajustar e salvar manualmente; nada é salvo automaticamente.
- Aviso quando houver alterações não salvas antes de substituir o conteúdo do formulário; se o usuário cancelar a substituição, o formulário permanece como estava.
- A IA pode não encontrar sessões, falhar, estar indisponível, devolver proposta inválida ou demorar demais. Cada caso precisa ser compreendido e dar chance de tentar de novo sem perder o que estava no formulário.
- Que a IA não cria sessões DSH; as sessões usadas são existentes.
- Que a IA respeita os limites de contatos/sessões e as mesmas regras de unicidade de nome, sessão e contato.

A IA pode ser aberta a partir do novo fluxo e da edição; no caso da edição, o resultado preenche o formulário, mas só substitui o fluxo salvo depois da ação de salvar.

## Formulário 5 — Prompt do fluxo / instruções extras (“prompt de sistema”)

**Objetivo:** editar o texto compartilhado que será acrescentado ao prompt de sistema de todos os agentes do fluxo.

O que o usuário precisa entender:

- Esse texto vale para **todos os contatos** do fluxo. Ele não é a persona de um contato específico e não é o prompt-base do DSH.
- Ele é **acrescentado**, não substitui o prompt-base nem o prompt automático do plugin. O agente continua com sua base/preset do DSH e recebe o trecho do fluxo.
- O conteúdo é para regras compartilhadas: objetivo comum, convenções, etapas, critérios de qualidade, como os contatos devem cooperar, restrições gerais. O papel e a persona de cada contato ficam no próprio contato.
- É opcional; pode ficar vazio. A IA pode preenchê-lo em uma proposta, e o usuário pode ajustar depois.

O usuário precisa:

- Escolher o fluxo a que se refere.
- Ver a versão atual do texto e o estado de salvamento.
- Editar o conteúdo e salvar ou descartar.
- Ser avisado quando o arquivo tiver mudado em outro lugar desde a abertura: ver a versão atual do arquivo, decidir entre usar a versão atual do arquivo ou salvar a sua, e não sobrescrever sem ciência.
- Ter rascunhos locais preservados quando sair e voltar, mas com clareza do que ainda não foi salvo.
- Ver que as instruções extras também são salvas quando o fluxo inteiro é salvo; o ideal é existir uma única fonte de verdade, sem duas áreas mostrando versões diferentes do mesmo texto.
- Se o fluxo tiver sido removido, entender que não é possível salvar mais ali.
- Ser avisado se o conteúdo deixar o arquivo do fluxo acima de 1 MiB.

A persona/instruções de um contato específico é editada no contexto do contato, não aqui. O papel do contato é público; a persona/instruções é específica daquele agente e não é mostrada aos outros.

## Formulário 6 — Contato, sessões e nova sessão DSH

**Objetivo:** definir quem participa do fluxo e quais sessões DSH cada um usa.

O usuário precisa:

- Informar nome, papel, persona/instruções e sessões do contato.
- Ver e editar o apelido de cada sessão no fluxo.
- Adicionar sessões existentes a partir do catálogo, distinguindo por título e workspace; a mesma sessão não pode ser usada duas vezes no fluxo.
- Remover uma sessão do contato; isso não apaga a sessão real nem suas conversas.
- Criar uma sessão DSH real quando a sessão desejada ainda não existir.

Na criação de uma sessão DSH, o usuário precisa entender e fornecer:

- **Título da sessão** (desejado para identificar na barra lateral do DSH).
- **Workspace** onde a sessão será criada (obrigatório).
- **Preset de agente do DSH** (opcional; “Padrão do DSH” quando não escolhido). O preset define a base do novo agente; a persona do contato continua sendo do fluxo.
- A sessão criada é real e aparece no DSH; ela é vinculada ao contato ao final.
- Se o título não puder ser aplicado, a sessão ainda foi criada e o usuário precisa ser avisado; ela pode ser vinculada com o título disponível.
- Enquanto uma sessão nova está sendo criada, o fluxo não deve ser salvo de forma que deixe essa sessão pendente.
- O usuário precisa ser avisado de que a sessão só será criada depois de confirmar, e que isso tem efeito real no DSH.

Reutilizar um contato de outro fluxo deve trazer nome, papel, persona e sessões, desde que nenhuma das sessões já esteja em uso no fluxo atual; depois o usuário pode ajustar.

## Formulário 7 — Excluir fluxo

**Objetivo:** remover um fluxo com segurança.

O usuário precisa:

- Entender exatamente qual fluxo será excluído e a consequência: o fluxo e suas instruções deixam de existir; as sessões DSH, conversas, mensagens e outros fluxos **não** são apagados. Uma sessão que também pertence a outro fluxo continua nele.
- Confirmar a exclusão; não deve ser possível excluir por engano com uma única ação.
- Saber que a exclusão não é recuperável hoje (não há lixeira/desfazer) e que, se o fluxo excluído era o selecionado no PWA, o acompanhamento precisa voltar para outro fluxo ou para um estado vazio.
- Ver erro se o fluxo já não existir; atualizar a lista depois.

O protótipo deve incluir essa experiência, mesmo que o gerenciamento atual ainda não ofereça a exclusão.

## Validações, limites e estados que os protótipos devem cobrir

**Obrigatório/opcional**

- Nome do fluxo: obrigatório; não vazio.
- Instruções extras do fluxo: opcional; até 100.000 caracteres.
- Pelo menos um contato.
- Nome do contato: obrigatório, único no fluxo sem diferenciar maiúsculas/minúsculas.
- Papel do contato: opcional.
- Persona/instruções do contato: opcional.
- Pelo menos uma sessão por contato.
- Sessão: existente, de um workspace; única no fluxo; apelido opcional.
- Sessão nova DSH: workspace obrigatório; título opcional; preset opcional.
- Nome do fluxo pode se repetir; o arquivo é único e o PWA precisa sinalizar/distinguir.
- Arquivo do fluxo: limite de 1 MiB.

**Limites da IA**

- Objetivo: até 12.000 caracteres.
- A IA recebe no máximo 500 sessões candidatas e propõe no máximo 20 contatos.
- A IA não cria sessões e não repete sessões entre contatos.

**Estados e erros que precisam estar previstos**

- Inicial/carregando; vazio; catálogo carregando; catálogo indisponível; catálogo sem workspaces/sessões.
- Salvando; salvo; alterações não salvas; descarte confirmado; erro de salvamento.
- Conflito de instruções; conflito de fluxo alterado em outro lugar; fluxo removido.
- Sessão indisponível/removida do DSH; sessão duplicada; contato duplicado; nome vazio; sem contatos; contato sem sessão.
- Criação de sessão em andamento; sessão criada; título não aplicado; erro ao criar sessão.
- IA em andamento; IA sem sessões; IA indisponível; proposta inválida; falha/demora; proposta aplicada; substituição cancelada.
- Exclusão: confirmação, sucesso, fluxo já removido, erro.
- Arquivos inválidos na lista; limites de tamanho.
- Sessão expirada do DSH/pareamento: o gerenciamento não pode fingir que salvou; voltar ao fluxo de pareamento.

## Fora do escopo desta rodada

- Aprovações nativas do DSH na PWA (continuam no DSH Web).
- Biblioteca de modelos/stories/marketplace de fluxos prontos; exemplos especializados e clones ficam para a evolução seguinte.
- Editar o prompt-base/internal do DSH ou o prompt do gerador de IA.
- Editar o JSON bruto do fluxo, excluir sessões DSH, excluir conversas, histórico/versões, colaboração multiusuário.
- Duplicar um fluxo inteiro (não existe hoje; pode ser uma evolução).
- Escrita offline.

## O que espero do protótipo

Protótipos visuais de alta fidelidade para celular, em português, cobrindo as telas/etapas de gerenciamento, criação, edição, IA, prompt do fluxo, contato/sessões, nova sessão e exclusão, com os principais estados e erros. Entregar como imagens e/ou HTML estático, no mesmo formato dos mocks anteriores; não é necessário implementar o app. A composição visual, a navegação e a disposição são decisões do agente de protótipo; a linguagem visual deve seguir o PWA atual. Use dados fictícios realistas para preencher as telas.
