# Briefing para protótipo visual — aba Explorar

> **Pedido para o agente de protótipo:** este é um pedido de **protótipo visual**, não de implementação. Entregue imagens e/ou HTML estático, como os mocks anteriores, com as telas e os estados desenhados. Não implemente o app, não crie funcionalidade, não conecte API/backend e não é necessário que a navegação funcione de verdade. O agente de protótipo decide a composição e a linguagem visual segue o PWA atual.

## Contexto

O gerenciamento de fluxos já existe na PWA. O objetivo agora é uma nova área no rodapé para **modelos e sugestões**, para que a pessoa entenda como um fluxo funciona sem encontrar uma tela vazia. O app faz mais sentido quando já existem fluxos; os modelos padrão dão esse ponto de partida.

A página deve ser simples por fora e mostrar, em camadas, o suficiente para a pessoa entender o que é um fluxo: quem coordena, quem participa, quais conversas do DSH entram, qual é o trabalho compartilhado e qual é o resultado esperado.

## Escopo desta página

- Uma nova aba no rodapé chamada **Explorar**.
- A página lista modelos organizados em três grupos:
  - **Modelos padrão** — exemplos prontos e gerais, curados.
  - **Meus modelos** — modelos que a própria pessoa salvou.
  - **Gerados** — fluxos sugeridos pela IA a partir do uso das sessões.
- A ação principal fica **na parte de baixo da página**: **“✦ Me sugira um fluxo”**. Ela dispara uma análise sob demanda.
- Modelos padrão e Meus modelos são **modelos de trabalho** (sem sessões vinculadas). Gerados são **fluxos sugeridos** com sessões reais quando possível.
- O protótipo não precisa implementar nada; os estados abaixo são para desenhar.

## Modelos padrão

Os modelos devem ser úteis de verdade, não só uma aula sobre o plugin. Cada um representa um fluxo de trabalho completo: um orquestrador, contatos especialistas, sessões DSH, instruções compartilhadas, etapas e um entregável claro. A pessoa escolhe quais conversas do DSH vão ocupar cada sessão; o modelo não traz sessões fictícias.

Proposta inicial: **três modelos gerais e um modelo específico comum**.

### 1. Explorar uma ideia

- **Para que serve:** levar uma ideia ou um problema de uma exploração inicial até uma proposta clara, sem pular direto para a solução.
- **História:** você tem uma ideia (ou um problema) e quer entender o que faz sentido, comparar caminhos e sair com algo que outra pessoa consiga executar.
- **Equipe:** Orquestrador, Pesquisador, Produto, Técnico.
- **Sessões que o fluxo espera:** uma conversa de pesquisa/contexto; uma de produto/estratégia; uma de viabilidade técnica; uma de coordenação.
- **Etapas e responsáveis principais:**
  - **Exploração** — levantamento de problemas, necessidades e oportunidades. *(Pesquisador)*
  - **Ideação** — proposição de funcionalidades e possíveis soluções. *(Produto)*
  - **Análise** — discussão de viabilidade técnica, financeira e operacional. *(Técnico, com o time)*
  - **Deliberação** — comparação das alternativas e definição do caminho. *(Orquestrador, com o time)*
  - **Especificação** — formalização do que será desenvolvido (Product Specs). *(Produto)*
  - **Planejamento** — definição de prioridades, responsáveis e próximos passos. *(Orquestrador, com o time)*
- **Entregável:** um brief de oportunidade, um Product Spec e um plano de próximos passos.
- **Formato:** o modelo é **um fluxo único com quatro contatos**; as seis etapas são um roteiro que o Orquestrador conduz. A pessoa pode dividir o trabalho em mais contatos ou em fluxos separados depois; o exemplo não precisa fazer isso para ensinar o conceito. Depois deste fluxo, o caminho natural é um fluxo de execução, como *Construção de app web*.

### 2. Planejamento estratégico

- **Para que serve:** transformar contexto e ambições em cenários, objetivos, viabilidade e ações.
- **História:** você precisa sair do “achismo” e transformar o contexto em um plano que faça sentido.
- **Equipe:** Orquestrador, Analista de cenários, Estrategista, Operações/Financeiro.
- **Sessões que o fluxo espera:** uma conversa de contexto/estratégia; uma de cenários; uma de operações/finanças; uma de coordenação.
- **Etapas:** contexto; cenários; objetivos; iniciativas; viabilidade; plano de ações e indicadores.
- **Entregável:** plano estratégico com cenários, objetivos, iniciativas, viabilidade e próximos passos.

### 3. Pesquisa e síntese

- **Para que serve:** investigar um tema e produzir uma síntese confiável, com fontes e revisão.
- **História:** você precisa entender um assunto a fundo e transformar a pesquisa em um material que outra pessoa consiga usar.
- **Equipe:** Orquestrador, Pesquisador, Redator, Revisor.
- **Sessões que o fluxo espera:** uma conversa de pesquisa; uma de escrita/estrutura; uma de revisão; uma de coordenação.
- **Etapas:** pergunta e escopo; coleta; notas; síntese; revisão; entrega.
- **Entregável:** relatório ou nota de síntese com fontes, limitações e recomendação.

### 4. Construção de app web

- **Para que serve:** levar uma ideia de aplicação web até uma entrega funcional.
- **História:** você tem uma ideia de app e quer sair de uma conversa solta para uma primeira versão que funcione.
- **Equipe:** Orquestrador, Backend, Frontend, QA/Docs.
- **Sessões que o fluxo espera:** uma conversa de coordenação/arquitetura; uma de backend; uma de frontend; uma de QA/documentação.
- **Etapas:** escopo e contrato; backend; frontend; integração; QA; entrega e documentação.
- **Entregável:** uma primeira versão funcional, com contrato, documentação e validação.

Os modelos padrão devem deixar visível, sem exigir que a pessoa adivinhe:

- que há um orquestrador e por que ele coordena o trabalho;
- que cada contato tem um papel e uma sessão DSH;
- que as sessões são conversas reais que a pessoa já tem ou pode criar;
- que as instruções compartilhadas valem para todos e que as conversas entre agentes acontecem pelo fluxo;
- que “Usar como base” cria um fluxo novo com esses contatos e instruções, mas com as sessões em aberto para a pessoa escolher.

O detalhe de um modelo deve contar a história, mostrar a equipe, o que cada um faz, as etapas e o resultado. É o lugar para ensinar o conceito de fluxo sem virar um manual.

## Meus modelos

É a seção dos modelos que a própria pessoa salvou. Um modelo é um fluxo de trabalho sem as sessões: nome, história, instruções, contatos, papéis, personas e etapas. A pessoa pode usar um modelo como base ou editar seus dados.

O protótipo deve prever:

- o estado vazio, explicando que um fluxo pode ser salvo como modelo para ser reaproveitado;
- pelo menos um estado com modelos da pessoa, para mostrar como a lista fica;
- a noção de que um modelo pode ser usado como base sem alterar o original.

Se o agente de protótipo quiser mostrar o caminho de “salvar um fluxo como modelo”, ótimo; isso pode aparecer no contexto de um fluxo. O foco principal desta página é listar, entender e usar.

## Gerados

É a seção das sugestões feitas pela IA. A ação “Me sugira um fluxo” fica no rodapé e é a única forma de disparar a análise — nada é gerado automaticamente ao abrir a página.

A sugestão deve mostrar:

- **por que** foi sugerida: quais sessões/workspaces foram percebidos como relacionados e qual tema se repetiu;
- um nome e uma história curta para o fluxo;
- os contatos/papéis sugeridos e as sessões reais que a IA escolheu;
- as instruções compartilhadas e o resultado esperado;
- o que a pessoa pode fazer a seguir: revisar/abrir o fluxo, usar como base, descartar a sugestão.

As sugestões usam sessões existentes; a IA não cria sessões. A pessoa pode revisar, ajustar e salvar o fluxo; nada é salvo automaticamente.

A seção deve ter estado vazio (“nenhuma sugestão ainda”), estado com sugestões e estado de erro. As sugestões anteriores podem permanecer visíveis.

## “✦ Me sugira um fluxo”

A ação fica na parte de baixo da página, sempre acessível depois da lista de modelos. Ela não pede um objetivo; a análise parte do uso recente das sessões e workspaces da pessoa.

Enquanto roda, a página deve mostrar que a análise está em andamento, com etapas compreensíveis e possibilidade de cancelar. As etapas não precisam ser técnicas; a pessoa precisa entender o que está sendo feito. Proposta de status:

- lendo as sessões e os workspaces recentes;
- entendendo os assuntos dessas conversas;
- procurando temas que se repetem;
- selecionando as sessões que podem entrar no fluxo;
- montando a proposta;
- validando o fluxo sugerido.

O texto deve deixar claro que é uma análise sob demanda, que pode levar algum tempo, que a pessoa pode cancelar e que o resultado é uma sugestão. A IA deve olhar para sessões recentes, agrupá-las por tema/recorrência e propor um fluxo que faça sentido para o trabalho que já vem sendo feito; não é um formulário de objetivo nem uma nova forma de “Preencher com IA”.

Estados a prever:

- análise em andamento com progresso e cancelar;
- sessões insuficientes para sugerir;
- nenhum tema recorrente encontrado;
- IA indisponível;
- falha ou demora excessiva, com chance de tentar de novo;
- sugestão gerada (que então entra em Gerados).

Privacidade e segurança precisam estar visíveis em uma frase curta: a análise usa as sessões do próprio DSH da pessoa, não altera nenhuma sessão e nenhum fluxo é salvo sem a ação dela.

## Detalhe e uso de um modelo

Ao abrir um modelo, a pessoa precisa entender:

- o que ele resolve e quando faz sentido usá-lo;
- quem coordena, quem participa e o que cada contato faz;
- que tipo de sessão cada contato espera;
- as etapas e o resultado esperado;
- que “Usar como base” cria um fluxo novo, com os contatos e as instruções do modelo, mas as sessões precisam ser escolhidas.

Ao usar como base, a pessoa deve poder escolher conversas existentes do DSH ou criar sessões novas; o fluxo segue para o editor para revisão e salvamento. O modelo original não é alterado.

## Estados e vazios que o protótipo deve cobrir

- **Explorar** com os modelos padrão já visíveis; Meus modelos e Gerados vazios com textos que explicam como aparecem.
- **Explorar** com Meus modelos e Gerados preenchidos.
- **Detalhe de modelo** (pelo menos Explorar uma ideia e Planejamento estratégico), com a história, a equipe e as etapas.
- **Usar como base** com as sessões em aberto para escolha.
- **Análise** em andamento com etapas e cancelar.
- **Sugestão gerada**, com evidência das sessões e o fluxo proposto.
- **Meus modelos** vazio e preenchido.
- **Gerados** vazio, preenchido e com erro.
- **IA indisponível**, sem sessões recentes e sem tema recorrente.

## O que espero do protótipo

Protótipos visuais de alta fidelidade para celular, em português, cobrindo a página Explorar e seus estados principais, com pelo menos os quatro modelos padrão e um exemplo de sugestão gerada. Entregar como imagens e/ou HTML estático, no mesmo formato dos mocks anteriores; não é necessário implementar o app. A composição, a navegação e a disposição são decisões do agente de protótipo; a linguagem visual deve seguir o PWA atual. Use dados fictícios realistas para preencher as telas.
