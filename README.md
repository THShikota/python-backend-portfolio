# Tiago Shikota — Portfólio Python Backend

Portfólio profissional bilíngue em PT-BR e inglês, com estudos educacionais de Python, APIs REST, bancos de dados e machine learning. O site reúne trajetória profissional, formação e contato. Temas claro e escuro acompanham a preferência do sistema e permitem escolha manual.

[Acesse o portfólio](https://tiagoshikota.vercel.app/)

## Arquitetura e demonstrações

Astro gera dez páginas estáticas. TypeScript e Tailwind CSS organizam componentes, estilos e conteúdo. O site inclui os estudos de caso Flask Calculator, Tasks Flask CRUD, Scikit-learn Model e Duelo Python. As versões iniciais foram desenvolvidas acompanhando aulas da Rocketseat. Os estudos descrevem as evoluções posteriores.

Calculadora, CRUD e laboratório de ML executam no navegador. As respostas HTTP dos dois primeiros ilustram contratos simulados. O ML usa dados sintéticos, com exploração, regressão e classificação. A classificação é educacional. O estudo Duelo descreve um exercício de programação orientada a objetos em terminal.

## Desenvolvimento local

Use Node.js indicado em `.nvmrc` e o lockfile do npm.

```sh
npm ci
npm run dev
npm test
npm run check
npm run build
npm run preview
```

O build padrão gera `dist/`. Para um ambiente autorizado na Vercel, configure `PORTFOLIO_SITE_URL` com a origem HTTPS aprovada. A origem controla canonical, hreflang, Open Graph absoluto e sitemap. Sem origem, o desenvolvimento local segue funcional. A seção de contato oferece o currículo PDF no idioma da página.

## Licenças e limites

O código autoral elegível é licenciado sob MIT. Currículos, textos profissionais e identidade visual autoral têm direitos reservados. Fontes, ícones e outros materiais de terceiros mantêm seus termos. Consulte o [escopo da licença](CONTENT_LICENSE.md) e os [avisos de terceiros](THIRD_PARTY_NOTICES.md).

Os testes de navegador cobrem amostras em Blink, Gecko e WebKit. A avaliação em Safari real e aparelhos físicos permanece pendente. As medições de desempenho disponíveis são laboratoriais.

## English summary

A bilingual, static portfolio built with Astro, TypeScript and Tailwind CSS. Its Python-inspired learning demos run locally in the browser. Calculator and Tasks simulate HTTP contracts, and the educational ML lab uses synthetic data. Use the npm commands above for local development, testing and builds. See [code and content licensing](CONTENT_LICENSE.md) and [third-party notices](THIRD_PARTY_NOTICES.md).
