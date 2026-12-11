const github = 'https://github.com/THShikota';

export const profile = {
  name: 'Tiago Shikota',
  initials: 'TS',
  role: 'Desenvolvedor Python',
  introduction: 'Mais de 10 anos de experiência em TI, conectando conhecimentos em desenvolvimento de sistemas, bancos de dados e regras de negócio à construção de soluções Backend com Python.',
  specialties: ['Backend', 'APIs REST', 'Bancos de Dados'],
  availability: 'Disponível para novas oportunidades',
  github,
  linkedin: 'https://www.linkedin.com/in/tiago-henrique-shikota-60113192/',
  email: 'th.shikota@gmail.com',
  location: 'Amparo, São Paulo, Brasil',
  contact: 'Tenho interesse em oportunidades remotas de desenvolvimento backend com Python. Entre em contato para conversarmos sobre projetos e oportunidades profissionais.',
  language: 'pt-BR',
  aboutTitle: 'Experiência em TI, evolução em desenvolvimento',
  about: [
    'Sou desenvolvedor Python, bacharel em Ciência da Computação e pós-graduado em Gestão de Projetos, com mais de 10 anos de experiência profissional em Tecnologia da Informação.',
    'Ao longo da minha trajetória, atuei com desenvolvimento de sistemas, administração de bancos de dados, análise de negócios, implantação e suporte de software. Essas experiências me proporcionaram uma visão abrangente do funcionamento dos sistemas, desde as regras de negócio até a persistência dos dados e a resolução de problemas técnicos.',
    'Atualmente, direciono minha carreira para o desenvolvimento Backend com Python, aprofundando meus conhecimentos em APIs REST, programação orientada a objetos, arquitetura de software e bancos de dados.',
    'Meu objetivo é aplicar a experiência acumulada em TI à construção de aplicações organizadas, confiáveis e de fácil manutenção, evoluindo continuamente por meio de estudos e projetos práticos.',
  ],
  pillars: [
    { title: 'Analisar', description: 'Compreender requisitos, investigar problemas e identificar suas causas.' },
    { title: 'Desenvolver', description: 'Transformar regras de negócio em soluções utilizando Python e boas práticas de programação.' },
    { title: 'Integrar', description: 'Conectar aplicações, APIs e bancos de dados de forma consistente.' },
  ],
  educationInstitution: 'Centro Universitário de Jaguariúna',
  education: [
    { level: 'Pós-graduação', title: 'MBA em Gestão de Projetos', start: '2019', end: '2020' },
    { level: 'Graduação', title: 'Bacharelado em Ciência da Computação', start: '2011', end: '2014' },
  ],
};

export const sections = {
  about: { id: 'sobre', label: 'Sobre mim', number: '01' },
  skills: { id: 'competencias', label: 'Competências', number: '02' },
  technologies: { id: 'tecnologias', label: 'Tecnologias', number: '03' },
  projects: { id: 'projetos', label: 'Projetos', number: '04' },
  experience: { id: 'trajetoria', label: 'Trajetória profissional', number: '05' },
  certificates: { id: 'cursos', label: 'Cursos e certificados', number: '06' },
  contact: { id: 'contato', label: 'Contato', number: '07' },
} as const;

export const homeNavigation = Object.values(sections).map(({ id, label }) => ({ href: `#${id}`, label }));
