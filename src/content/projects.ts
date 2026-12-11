import { profile } from './portfolio';

type DiagramNode = {
  title: string;
  detail: string;
  accent?: 'python';
};

export interface ProjectDiagram {
  title: string;
  description: string;
  stages: readonly (readonly DiagramNode[])[];
}

interface Operation {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  purpose: string;
  contract: string;
}

export interface Project {
  slug: string;
  title: string;
  repository: string;
  revision: string;
  category: string;
  featured?: boolean;
  secondary?: boolean;
  summary: string;
  context: string;
  technologies: readonly string[];
  features: readonly string[];
  operations?: readonly Operation[];
  architecture: string;
  diagram: ProjectDiagram;
  decisions: readonly string[];
  verification: { result: string; scope: string; ciRun?: string };
  limitations: readonly string[];
  learning: string;
  improvements: readonly string[];
}

export const projects: readonly Project[] = [
  {
    slug: 'flask-calculator',
    title: 'Calculadora modular com Flask',
    repository: 'flask-calculator',
    revision: 'fb547ab64faa8ec70b0362104b6bea417d5a5bbf',
    category: 'Backend · APIs e arquitetura',
    featured: true,
    summary: 'API de estudo com três operações matemáticas, validação de requisições, um driver NumPy substituível e uma demonstração interativa do contrato HTTP.',
    context: 'O exercício explora como expor cálculos diferentes por uma API Flask sem deixar as fórmulas nas rotas. O objetivo é separar o transporte HTTP, a montagem das dependências e as regras de cálculo.',
    technologies: ['Python', 'Flask 3.1.3', 'NumPy 2.3.5', 'pytest'],
    features: [
      'Transformações aritméticas sobre um número na primeira operação.',
      'Inverso do desvio padrão de valores transformados na segunda operação.',
      'Comparação entre variância e produto dos valores na terceira operação.',
      'Parsing UTF-8 e JSON com limite de 16 KiB em bytes. Validação de tipos, tamanhos e faixas numéricas.',
      'Respostas JSON com códigos de erro estáveis e indicação do campo, quando aplicável.',
    ],
    operations: [
      { method: 'POST', path: '/calculator/1', purpose: 'Transformação aritmética', contract: 'Recebe number de 0 a 10¹². Retorna 200 com data.Calculator = 1 e data.result arredondado.' },
      { method: 'POST', path: '/calculator/2', purpose: 'Inverso do desvio-padrão', contract: 'Recebe numbers com 2 a 256 itens. Retorna 200 com data.Calculator = 2 e data.result arredondado, ou 422 para desvio-padrão zero.' },
      { method: 'POST', path: '/calculator/3', purpose: 'Variância e produto', contract: 'Recebe numbers com 1 a 256 itens. Retorna 200 com data.Calculator = 3, data.value e data.Success = true. Retorna 400 se a variância for inferior ao produto.' },
    ],
    architecture: 'Um blueprint do Flask reúne as três rotas. O parser verifica bytes, mídia, UTF-8, sintaxe e raiz antes de a rota chamar a factory. A calculadora valida o domínio antes do cálculo. A primeira usa aritmética em Python, e as outras recebem um driver NumPy por injeção. Um formatador central converte falhas em envelopes JSON.',
    diagram: {
      title: 'Fluxo da API de cálculo',
      description: 'O blueprint recebe a requisição HTTP. O parser valida o transporte antes de chamar a factory da rota. Cada calculadora valida o domínio e então calcula em Python ou usa o driver NumPy. A saída é JSON, com tratamento centralizado das falhas de todas as etapas.',
      stages: [
        [{ title: 'Blueprint Flask', detail: 'Recebe a requisição HTTP' }],
        [{ title: 'Parser de requisição', detail: 'Bytes, mídia, UTF-8 e objeto JSON' }],
        [{ title: 'Factory da rota', detail: 'Monta a calculadora e injeta o driver quando necessário' }],
        [{ title: 'Validação de domínio', detail: 'Campos, tipos, comprimentos e faixas' }],
        [
          { title: 'Operação 1', detail: 'Aritmética em Python', accent: 'python' },
          { title: 'Operações 2 e 3', detail: 'Interface de driver e NumPy' },
        ],
        [{ title: 'Resposta JSON', detail: 'Resultado ou erro formatado' }],
      ],
    },
    decisions: [
      'As factories 2 e 3 passam o driver no construtor. As calculadoras dependem da interface para desvio padrão e variância.',
      'A suíte combina testes HTTP, regras numéricas, driver NumPy e drivers substitutos.',
      'O formatador centraliza os erros. Uma chave obrigatória ausente gera 422, e falhas inesperadas devolvem um envelope 500 genérico.',
      'O manifesto da API fixa as versões de Flask, NumPy e dependências transitivas.',
    ],
    verification: {
      result: '94 testes Python reportados na revisão de referência',
      scope: 'A integração contínua passou em Python 3.11, 3.12 e 3.13. O playground TypeScript foi verificado separadamente com 23 casos HTTP e um vetor de arredondamento do contrato flask-calculator-5.2.1.B.',
      ciRun: '47163109336',
    },
    limitations: [
      'O playground simula somente as três operações POST e executa inteiramente no navegador.',
      'A profundidade do JSON tem um limite local de 512 níveis. A profundidade do parser Python depende do ambiente.',
      'A comparação numérica cobre os casos verificados. No Calculator 2, listas com valores quase iguais podem produzir resultados diferentes do Python porque a inversão amplifica diferenças na potência.',
    ],
    learning: 'Isolar a dependência numérica permite testar decisões das regras de negócio sem depender sempre do mesmo cálculo ou da camada HTTP.',
    improvements: [
      'Ampliar os testes diferenciais nos limites de arredondamento e com valores quase iguais.',
    ],
  },
  {
    slug: 'tasks-flask-crud',
    title: 'API de tarefas em memória',
    repository: 'tasks-flask-crud',
    revision: '93ba03f65b3b4cd28b87aa2d1b1f516a38786200',
    category: 'Backend · APIs CRUD',
    secondary: true,
    summary: 'API Flask para criar, listar, consultar, atualizar e excluir tarefas, com validação de JSON e estado em memória.',
    context: 'O exercício percorre o ciclo de vida de uma tarefa para estudar métodos HTTP, validação de JSON e integridade de estado. O playground simula localmente o contrato revisado. A seção Competências mantém seu próprio simulador didático.',
    technologies: ['Python', 'Flask', 'Werkzeug', 'pytest', 'requests'],
    features: [
      'Criação com título, descrição opcional, estado inicial não concluído e cabeçalho Location.',
      'Listagem em ordem de criação, com contagem e consulta por identificador.',
      'Atualização integral validada antes de modificar a tarefa.',
      'Exclusão com confirmação JSON e respostas distintas para rota ou recurso ausente.',
      'HEAD sem corpo e OPTIONS com os métodos permitidos.',
    ],
    operations: [
      { method: 'POST', path: '/tasks', purpose: 'Criar tarefa', contract: 'Recebe title e description opcional. Retorna 201 com mensagem, id e Location.' },
      { method: 'GET', path: '/tasks', purpose: 'Listar tarefas', contract: 'Retorna 200 com tasks e total_tasks.' },
      { method: 'GET', path: '/tasks/{id}', purpose: 'Consultar tarefa', contract: 'Retorna 200 com id, title, description e completed, ou 404 quando ausente.' },
      { method: 'PUT', path: '/tasks/{id}', purpose: 'Atualizar tarefa', contract: 'Substitui title, description e completed. Retorna 200 com mensagem, ou 404 se a tarefa estiver ausente.' },
      { method: 'DELETE', path: '/tasks/{id}', purpose: 'Excluir tarefa', contract: 'Retorna 200 com mensagem, ou 404 se a tarefa estiver ausente.' },
    ],
    architecture: 'A factory Flask cria um armazenamento por instância. O conversor da rota valida a faixa do ID antes de despachar o método. A camada de entrada valida bytes, mídia, JSON e campos antes de autorizar uma mutação.',
    diagram: {
      title: 'Ciclo da tarefa na API',
      description: 'A rota Flask confere o caminho e o método. Escritas validam a entrada antes de atualizar o armazenamento. Consultas usam a lista em memória. A resposta informa status, cabeçalhos e JSON quando aplicável.',
      stages: [
        [{ title: 'Rotas Flask', detail: 'Conferem caminho, método e faixa do ID' }],
        [{ title: 'Estado em memória', detail: 'Lista ordenada e contador de IDs' }],
        [
          { title: 'Consultas', detail: 'Serializam as tarefas em JSON' },
          { title: 'Mutações', detail: 'Validam a entrada antes de alterar o estado' },
        ],
        [{ title: 'Resposta HTTP', detail: 'Status, cabeçalhos e JSON quando aplicável' }],
      ],
    },
    decisions: [
      'IDs crescem sem reutilização e o PUT mantém a posição original da tarefa.',
      'O parser limita o corpo a 16 KiB e a estrutura a 128 níveis.',
      'O contrato diferencia falhas de roteamento, recurso ausente e JSON inválido.',
    ],
    verification: {
      result: '98 testes Python reportados na revisão de referência',
      scope: 'A CI passou em Python 3.11, 3.12 e 3.13. O motor TypeScript é verificado separadamente com oito cenários e 52 passos que comparam resposta e estado.',
      ciRun: '47170685314',
    },
    limitations: [
      'Os dados são perdidos ao encerrar ou reiniciar o processo. Instâncias distintas não compartilham tarefas.',
      'O playground é uma simulação síncrona. O modelo de concorrência do Flask pertence à aplicação Python.',
    ],
    learning: 'O exercício relaciona a ordem das validações à consistência do estado e à previsibilidade de uma API.',
    improvements: [
      'Avaliar uma camada de persistência em uma evolução do projeto Python.',
    ],
  },
  {
    slug: 'scikit-learn-model',
    title: 'Laboratório de Machine Learning Sintético',
    repository: 'scikit-learn-model',
    revision: '22a11d2b877c15cd18af6642d9ae2b95011cd2fe',
    category: 'Dados · Aprendizado de máquina',
    summary: 'Análise exploratória, regressão e classificação binária em quatro datasets sintéticos, com inferência local e comparação de modelos.',
    context: 'O laboratório compara experimentos com e sem sinal. A regressão estima um índice artificial. A classificação estima a probabilidade de uma classe fictícia.',
    technologies: ['Python', 'scikit-learn', 'NumPy', 'pandas', 'TypeScript'],
    features: [
      'Quatro datasets com 6.000 registros sintéticos e três notebooks educacionais.',
      'Validação cruzada em cinco folds e holdout separado. A classificação usa estratificação.',
      'Comparação entre DummyRegressor, regressão multivariada e regressão por IMC.',
      'Exportação de coeficientes, domínios, métricas e parâmetros das transformações.',
      'Comparação entre DummyClassifier e regressão logística, com análise exploratória dos limiares no holdout.',
    ],
    architecture: 'O treinamento separa os conjuntos antes de ajustar o pipeline. A validação cruzada ajusta as transformações dentro de cada fold. O navegador valida o artefato e usa parâmetros exportados para inferência.',
    diagram: {
      title: 'Pipeline de regressão e classificação',
      description: 'Cada tarefa usa cenários com e sem sinal. O Python separa treino e teste e exporta parâmetros, métricas e séries para o laboratório no navegador.',
      stages: [
        [{ title: 'Geração sintética', detail: 'Cenários com e sem sinal' }],
        [{ title: 'Treino e validação', detail: 'Pipeline e cinco folds' }],
        [{ title: 'Teste', detail: 'R², MAE e RMSE' }, { title: 'Exportação', detail: 'Coeficientes e domínios' }],
      ],
    },
    decisions: [
      'A categoria de referência é F e a transformação cria o indicador genero_M.',
      'Os limites inclusivos correspondem ao treino e restringem a entrada da inferência.',
      'O DummyRegressor exporta a média do treino como baseline.',
    ],
    verification: {
      result: '168 testes Python reportados na revisão de referência',
      scope: 'A CI de referência passou em Python 3.11, 3.12 e 3.13. O portfólio verifica separadamente os 114 vetores oficiais, sendo 67 de regressão e 47 de classificação.',
      ciRun: '48548901957',
    },
    limitations: [
      'O alvo é artificial e o estudo tem finalidade educacional.',
      'Limites marginais do treino não garantem suporte para todas as combinações.',
      'A exploração de limiares descreve o holdout. Os resultados sintéticos não representam avaliação de risco ou diagnóstico.',
    ],
    learning: 'A comparação com uma baseline mostra por que métricas de teste e validação cruzada devem ser interpretadas no contexto dos dados.',
    improvements: ['Comparar a estabilidade dos resultados sob outros processos de geração sintética.'],
  },
  {
    slug: 'duelo-python',
    title: 'Duelo por turnos em Python',
    repository: 'Projeto-Jogo-Python',
    revision: 'f1ee2db1d6b5f61da797060249a74f5bdb60b025',
    category: 'Fundamentos · POO',
    summary: 'Jogo de terminal que explora herança, composição e gerenciamento de estado em um duelo por turnos.',
    context: 'O exercício usa um jogo de terminal para praticar como classes representam estados e compartilham comportamentos. O escopo é de fundamentos de programação orientada a objetos.',
    technologies: ['Python', 'random (biblioteca padrão)'],
    features: [
      'Escolha entre ataque normal e especial no turno do jogador.',
      'Variação dos valores de dano com o módulo random.',
      'Atualização da vida até o limite de zero e encerramento ao fim do duelo.',
      'Exibição de detalhes do herói e do inimigo no terminal.',
    ],
    architecture: 'A classe Personagem mantém nome, vida e nível. Heroi e Inimigo herdam da classe base e sobrescrevem o método de exibição. Jogo compõe as duas instâncias e conduz o laço de turnos, a leitura das escolhas e o desfecho.',
    diagram: {
      title: 'Classes do jogo',
      description: 'Jogo compõe uma instância de Heroi e uma de Inimigo. As duas classes herdam de Personagem e sobrescrevem a exibição. A classe base encapsula o estado e oferece o ataque normal.',
      stages: [
        [{ title: 'Jogo', detail: 'Compõe herói e inimigo e coordena os turnos' }],
        [
          { title: 'Heroi', detail: 'Herda de Personagem e adiciona ataque especial', accent: 'python' },
          { title: 'Inimigo', detail: 'Herda de Personagem e exibe o tipo' },
        ],
        [{ title: 'Personagem', detail: 'Classe base com vida, nível e ataque normal' }],
      ],
    },
    decisions: [
      'A classe base encapsula o estado, aplica dano e impede valores negativos de vida.',
      'As duas subclasses especializam a exibição de detalhes. Jogo coordena os objetos sem incorporar seu estado interno.',
      'A aleatoriedade vem da biblioteca padrão Python, sem dependências externas de execução.',
    ],
    verification: {
      result: '1 teste de fumaça auxiliar passou na auditoria',
      scope: 'A verificação usou entrada simulada e aleatoriedade inicializada para exercitar as duas ações e o fim do duelo. O repositório não possui suíte automatizada versionada.',
    },
    limitations: [
      'A lógica dos turnos compartilha o mesmo laço com a entrada e a saída do terminal.',
      'Importar o módulo inicia a partida. Uma opção inválida pode consumir um turno.',
    ],
    learning: 'A composição separa quem conduz a partida de quem mantém o estado. A herança permite compartilhar o ataque normal e especializar os personagens.',
    improvements: [
      'Separar a entrada e a saída das regras e proteger o ponto de entrada.',
      'Definir o comportamento de um turno inválido e criar testes com aleatoriedade controlada.',
    ],
  },
];

export const projectHref = (slug: string) => `/projetos/${slug}/`;
export const repositoryHref = (repository: string) => `${profile.github}/${repository}`;
