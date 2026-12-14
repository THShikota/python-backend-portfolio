interface Experience {
  company: string;
  role: string;
  start: string;
  end?: string;
  summary: string;
  responsibilities: readonly string[];
  description?: string;
  technologies?: readonly string[];
}

export const experiences: readonly Experience[] = [
  {
    company: 'Atuação independente', role: 'Desenvolvedor Backend Python',
    start: '2025-08',
    summary: 'Atuação independente no desenvolvimento de soluções de software voltadas a necessidades de negócio, com foco em aplicações backend, APIs REST, implementação de regras de negócio e qualidade de código.',
    responsibilities: [
      'Desenvolvimento de aplicações backend e APIs REST utilizando Python.',
      'Implementação de regras de negócio, validação de dados e tratamento de erros.',
      'Aplicação de princípios de programação orientada a objetos e boas práticas de desenvolvimento.',
      'Implementação de testes automatizados e integração contínua.',
      'Documentação técnica, publicação e evolução de projetos.',
    ],
    technologies: ['Python', 'Flask', 'SQL', 'Git', 'GitHub Actions', 'Pytest', 'REST APIs'],
  },
  {
    company: 'Sonner Sistemas', role: 'Analista de Suporte',
    start: '2023-10', end: '2025-07',
    summary: 'Investigação e reprodução de falhas de software, com apoio ao desenvolvimento e documentação de soluções.',
    responsibilities: ['Investigação de problemas de software', 'Reprodução e análise de defeitos', 'Colaboração com desenvolvedores', 'Documentação de soluções técnicas'],
  },
  {
    company: 'Obara Informática', role: 'Analista de Negócios',
    start: '2022-05', end: '2023-07',
    summary: 'Levantamento de requisitos e validação de sistemas em colaboração com as áreas de negócio e desenvolvimento.',
    responsibilities: ['Levantamento de requisitos', 'Validação de sistemas', 'Comunicação entre negócio e desenvolvimento', 'Melhoria contínua de software'],
  },
  {
    company: 'Pro4Tuning', role: 'Administrador de Banco de Dados',
    start: '2021-08', end: '2022-04',
    summary: 'Administração de PostgreSQL com foco em desempenho, consultas SQL e resolução de incidentes.',
    responsibilities: ['Administração de PostgreSQL', 'Otimização de consultas SQL', 'Análise de desempenho e monitoramento', 'Resolução de incidentes'],
    technologies: ['PostgreSQL', 'SQL'],
  },
  {
    company: 'Grupo Ypê', role: 'Analista de Desenvolvimento de Sistemas',
    start: '2020-06', end: '2021-08',
    summary: 'Suporte e evolução de sistemas internos, com análise de consultas SQL e validação de melhorias.',
    responsibilities: ['Suporte a sistemas internos', 'Melhorias de software', 'Análise de consultas SQL', 'Validação de sistemas'],
    technologies: ['SQL'],
  },
  {
    company: 'Prescon Informática', role: 'Consultor Técnico',
    start: '2014-09', end: '2020-06',
    summary: 'Implantação e suporte de sistemas corporativos, com administração de MySQL Server e migração de dados.',
    description: 'Atuação na implantação e suporte de sistemas corporativos, com administração de bancos de dados MySQL Server, manipulação e migração de dados, gerenciamento de acessos, rotinas de backup e restauração, monitoramento de desempenho e resolução de problemas técnicos. Experiência também em levantamento de requisitos, documentação e treinamento de usuários.',
    responsibilities: [
      'Criação e manutenção de bancos de dados MySQL Server',
      'Consultas SQL com SELECT, INSERT, UPDATE e DELETE',
      'Backup e restauração de bancos de dados',
      'Importação, exportação e migração de dados',
      'Criação de usuários e gerenciamento de permissões',
      'Monitoramento de desempenho',
      'Correção de inconsistências nos dados',
      'Investigação e resolução de problemas no banco de dados',
    ],
    technologies: ['MySQL Server', 'SQL'],
  },
  {
    company: 'Prefeitura Municipal de Amparo', role: 'Estagiário de Desenvolvimento Web',
    start: '2013-06', end: '2014-08',
    summary: 'Desenvolvimento e manutenção de aplicações web em PHP, com manipulação de dados em MySQL.',
    responsibilities: ['Desenvolvimento de aplicações PHP', 'Manipulação de bancos de dados MySQL', 'Manutenção de aplicações web'],
    technologies: ['PHP', 'MySQL'],
  },
];
