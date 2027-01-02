/**
 * Curated workflow models shown in Explorar. A model is a workflow template:
 * it has no sessions. The user picks real DSH conversations when applying it.
 */

export const DEFAULT_MODELS = [
  {
    id: 'default-explorar-ideia',
    source: 'default',
    name: 'Explorar uma ideia',
    tagline: 'Da ideia solta a uma proposta clara',
    story: 'Você tem uma ideia ou um problema e quer comparar caminhos antes de pular para a solução.',
    result: 'Brief de oportunidade, Product Spec e próximos passos.',
    teamLabel: 'Pesquisador · Produto · Técnico',
    instructions: [
      'Conduza uma ideia em seis etapas: Exploração (problemas, necessidades e oportunidades), Ideação (proposição de funcionalidades e possíveis soluções), Análise (viabilidade técnica, financeira e operacional), Deliberação (comparação das alternativas e escolha do caminho), Especificação (formalização do que será desenvolvido, em um Product Spec) e Planejamento (prioridades, responsáveis e próximos passos).',
      'O Orquestrador coordena o roteiro e mantém o time informado. O Pesquisador puxa a Exploração; o Produto puxa a Ideação e a Especificação; o Técnico puxa a Análise. A Deliberação e o Planejamento são conduzidos pelo Orquestrador com o time.',
      'Não avance para a Especificação sem ter comparado alternativas e discutido a viabilidade. O resultado final é um brief de oportunidade, um Product Spec e um plano de próximos passos.',
    ].join('\n\n'),
    agents: [
      {
        name: 'Orquestrador',
        role: 'Conduz o roteiro e fecha decisões',
        sessionHint: 'coordenação',
        instructions: 'Você conduz o roteiro de seis etapas, garante que os contatos certos participem e consolida as decisões. Não pule a Deliberação.',
      },
      {
        name: 'Pesquisador',
        role: 'Levanta problemas e oportunidades',
        sessionHint: 'pesquisa',
        instructions: 'Você levanta problemas, necessidades e oportunidades com evidências. Traga achados objetivos e lacunas.',
      },
      {
        name: 'Produto',
        role: 'Propõe soluções e escreve a spec',
        sessionHint: 'estratégia',
        instructions: 'Você transforma os achados em ideias e, depois da Deliberação, escreve o Product Spec do caminho escolhido.',
      },
      {
        name: 'Técnico',
        role: 'Avalia viabilidade',
        sessionHint: 'técnica',
        instructions: 'Você avalia a viabilidade técnica, financeira e operacional das alternativas e aponta riscos.',
      },
    ],
    stages: [
      { name: 'Exploração', owner: 'Pesquisador' },
      { name: 'Ideação', owner: 'Produto' },
      { name: 'Análise', owner: 'Técnico + time' },
      { name: 'Deliberação', owner: 'Orquestrador + time' },
      { name: 'Especificação', owner: 'Produto' },
      { name: 'Planejamento', owner: 'Orquestrador + time' },
    ],
  },
  {
    id: 'default-planejamento-estrategico',
    source: 'default',
    name: 'Planejamento estratégico',
    tagline: 'Do contexto a objetivos e ações',
    story: 'Você precisa sair do “achismo” e transformar o contexto em um plano que faça sentido.',
    result: 'Plano com cenários, objetivos, iniciativas e próximos passos.',
    teamLabel: 'Cenários · Estratégia · Operações',
    instructions: [
      'Conduza o planejamento em seis etapas: Contexto (leitura do cenário atual), Cenários (alternativas e incertezas), Objetivos (o que precisa mudar), Iniciativas (o que será feito), Viabilidade (o que é possível financeira e operacionalmente) e Plano e indicadores (prioridades, responsáveis e próximos passos).',
      'O Orquestrador coordena e consolida o plano. O Analista de cenários monta e compara cenários. O Estrategista define objetivos e iniciativas. Operações/Financeiro testa a viabilidade.',
      'O plano final deve dizer o que fazer, em que ordem, com qual viabilidade e como acompanhar. Não misture objetivo com iniciativa.',
    ].join('\n\n'),
    agents: [
      {
        name: 'Orquestrador',
        role: 'Coordena e consolida o plano',
        sessionHint: 'coordenação',
        instructions: 'Você coordena as etapas e consolida o plano com prioridades e próximos passos.',
      },
      {
        name: 'Analista de cenários',
        role: 'Monta e compara cenários',
        sessionHint: 'cenários',
        instructions: 'Você monta cenários alternativos e compara os possíveis caminhos, deixando explícitas as incertezas.',
      },
      {
        name: 'Estrategista',
        role: 'Define objetivos e iniciativas',
        sessionHint: 'estratégia',
        instructions: 'Você define objetivos e iniciativas e prioriza com base no contexto.',
      },
      {
        name: 'Operações/Financeiro',
        role: 'Testa a viabilidade',
        sessionHint: 'finanças',
        instructions: 'Você testa a viabilidade financeira e operacional das iniciativas e aponta restrições.',
      },
    ],
    stages: [
      { name: 'Contexto', owner: 'Estrategista' },
      { name: 'Cenários', owner: 'Analista' },
      { name: 'Objetivos', owner: 'Estrategista' },
      { name: 'Iniciativas', owner: 'Estrategista' },
      { name: 'Viabilidade', owner: 'Operações' },
      { name: 'Plano e indicadores', owner: 'Orquestrador' },
    ],
  },
  {
    id: 'default-pesquisa-e-sintese',
    source: 'default',
    name: 'Pesquisa e síntese',
    tagline: 'Um relatório com fontes e revisão',
    story: 'Você precisa entender um assunto a fundo e transformar a pesquisa em um material que outra pessoa consiga usar.',
    result: 'Relatório com fontes, limitações e recomendação.',
    teamLabel: 'Pesquisador · Redator · Revisor',
    instructions: [
      'Investigue o tema em seis etapas: Escopo (pergunta e limites), Coleta (fontes e evidências), Notas (o que foi encontrado e o que falta), Síntese (organização e escrita), Revisão (precisão, lacunas e clareza) e Entrega.',
      'O Orquestrador define a pergunta e distribui o trabalho. O Pesquisador reúne fontes confiáveis e registra lacunas. O Redator estrutura e escreve a síntese. O Revisor questiona a precisão, as lacunas e a clareza antes da entrega.',
      'Toda afirmação relevante deve ter uma fonte ou indicar incerteza. A revisão é obrigatória antes da entrega.',
    ].join('\n\n'),
    agents: [
      {
        name: 'Orquestrador',
        role: 'Define a pergunta e coordena a entrega',
        sessionHint: 'coordenação',
        instructions: 'Você define a pergunta, distribui a pesquisa, consolida e entrega.',
      },
      {
        name: 'Pesquisador',
        role: 'Investiga e reúne fontes',
        sessionHint: 'pesquisa',
        instructions: 'Você reúne fontes confiáveis e notas, registrando lacunas e incertezas.',
      },
      {
        name: 'Redator',
        role: 'Organiza e escreve a síntese',
        sessionHint: 'redação',
        instructions: 'Você estrutura e escreve a síntese com citações das fontes.',
      },
      {
        name: 'Revisor',
        role: 'Revisa e aponta lacunas',
        sessionHint: 'revisão',
        instructions: 'Você revisa a precisão, as lacunas e a clareza; aponte o que falta.',
      },
    ],
    stages: [
      { name: 'Escopo', owner: 'Orquestrador' },
      { name: 'Coleta', owner: 'Pesquisador' },
      { name: 'Notas', owner: 'Pesquisador' },
      { name: 'Síntese', owner: 'Redator' },
      { name: 'Revisão', owner: 'Revisor' },
      { name: 'Entrega', owner: 'Orquestrador' },
    ],
  },
  {
    id: 'default-construcao-app-web',
    source: 'default',
    name: 'Construção de app web',
    tagline: 'Da ideia à primeira versão que funciona',
    story: 'Você tem uma ideia de app e quer sair de uma conversa solta para uma primeira versão que funcione.',
    result: 'Primeira versão funcional, com contrato, documentação e validação.',
    teamLabel: 'Backend · Frontend · QA/Docs',
    instructions: [
      'Construa a primeira versão em etapas: Escopo e contrato (o que será entregue e com qual interface), Backend, Frontend, Integração, QA e documentação e Entrega.',
      'O Orquestrador coordena escopo, arquitetura e entrega. Backend implementa o contrato e a API. Frontend implementa a interface conforme o contrato. QA/Docs testa os fluxos e documenta o uso.',
      'Contrato antes da tela. Backend antes do frontend. Integração e QA antes da entrega. Documente o que foi feito e o que ficou de fora.',
    ].join('\n\n'),
    agents: [
      {
        name: 'Orquestrador',
        role: 'Coordena escopo, arquitetura e entrega',
        sessionHint: 'coordenação e arquitetura',
        instructions: 'Você coordena escopo, arquitetura e entrega; mantenha o contrato antes da tela.',
      },
      {
        name: 'Backend',
        role: 'Implementa o contrato e a API',
        sessionHint: 'conversa de backend',
        instructions: 'Você implementa o contrato e a API e testa o que construiu.',
      },
      {
        name: 'Frontend',
        role: 'Implementa a interface',
        sessionHint: 'conversa de frontend',
        instructions: 'Você implementa a interface conforme o contrato e valida os estados.',
      },
      {
        name: 'QA/Docs',
        role: 'Testa e documenta',
        sessionHint: 'QA e documentação',
        instructions: 'Você testa os fluxos e documenta o uso.',
      },
    ],
    stages: [
      { name: 'Escopo e contrato', owner: 'Orquestrador' },
      { name: 'Backend', owner: 'Backend' },
      { name: 'Frontend', owner: 'Frontend' },
      { name: 'Integração', owner: 'Orquestrador' },
      { name: 'QA e documentação', owner: 'QA/Docs' },
      { name: 'Entrega', owner: 'Orquestrador' },
    ],
  },
]
