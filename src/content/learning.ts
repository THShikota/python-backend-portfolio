export const professionalSkills = [
  'MySQL Server', 'PostgreSQL', 'SQL', 'Administração de bancos de dados', 'PHP',
  'Análise de sistemas', 'Implantação', 'Suporte técnico', 'Análise de requisitos',
];

export const practicalSkills = ['Python', 'Flask', 'SQLAlchemy', 'SQLite', 'Scikit-learn'];

export const technologyGroups = [
  { label: 'Linguagem principal', items: ['Python 3.10+'] },
  { label: 'Fundamentos de programação', items: ['Programação orientada a objetos', 'SOLID', 'Design Patterns', 'Algoritmos', 'Estruturas de dados', 'Decorators', 'Generators', 'Iterators', 'Asyncio', 'Concorrência', 'Paralelismo'] },
  { label: 'Backend e APIs', items: ['Flask', 'FastAPI', 'Django', 'Django REST Framework', 'Django ORM', 'SQLAlchemy', 'APIs REST'] },
  { label: 'Bancos de dados', items: ['SQL', 'PostgreSQL', 'MySQL Server', 'SQLite', 'Redis'] },
  { label: 'Desenvolvimento web', items: ['HTML', 'CSS', 'JavaScript básico', 'PHP'] },
  { label: 'Web scraping', items: ['BeautifulSoup', 'Scrapy', 'Selenium'] },
  { label: 'Dados e Machine Learning', items: ['Pandas', 'Matplotlib', 'Tableau', 'Scikit-learn', 'Jupyter Notebook', 'Classificação', 'Regressão Linear', 'Redes Neurais'] },
  { label: 'Ferramentas e qualidade', items: ['Git', 'GitHub', 'Docker', 'Debugging', 'Testes unitários', 'Testes automatizados', 'Testes de software'] },
];

export const featuredTechnologies = [
  { name: 'Python', label: 'Python 3.10+', icon: 'terminal' },
  { name: 'Flask', icon: 'flask-conical' },
  { name: 'FastAPI', icon: 'zap' },
  { name: 'Django', icon: 'panels-top-left' },
  { name: 'PostgreSQL', icon: 'database' },
  { name: 'MySQL Server', label: 'MySQL', icon: 'database-backup' },
  { name: 'Docker', icon: 'container' },
  { name: 'Git', icon: 'git-branch' },
];

export const languages = [
  { name: 'Inglês', level: 'Upper Intermediate', description: 'intermediário avançado' },
];

export const studyPlatforms = [
  { name: 'Mate Academy', focus: 'Python, POO e Django' },
  { name: 'Codecademy', focus: 'Python' },
  { name: 'Codewars', focus: 'Prática de programação' },
  { name: 'W3Schools', focus: 'SQL' },
];

interface DeclaredCourse {
  title: string;
  note?: string;
  issuer?: string;
  issuedAt?: string;
  hours?: number;
  credentialId?: string;
  verificationUrl?: string;
}

export const declaredCourses: readonly DeclaredCourse[] = [
  { title: 'AWS Cloud Practitioner Essentials', note: 'Certificado de conclusão de curso' },
  { title: 'JavaScript' },
  { title: 'Fundamentals of AI' },
  { title: 'Automated Testing + Software Testing' },
  { title: 'PHP Web Development' },
];
