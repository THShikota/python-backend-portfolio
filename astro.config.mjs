// @ts-check
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

const node = /** @type {typeof globalThis & { process: { env: { PORTFOLIO_SITE_URL?: string } } }} */ (globalThis);
const configuredSite = node.process.env.PORTFOLIO_SITE_URL;
const site = configuredSite ? new URL(configuredSite) : undefined;

if (site && (site.protocol !== 'https:' || site.href !== `${site.origin}/`)) {
  throw new Error('PORTFOLIO_SITE_URL must be an HTTPS origin without a path, query, or credentials.');
}

export default defineConfig({
  output: 'static',
  site: site?.origin,
  integrations: site ? [{
    name: 'portfolio-sitemap',
    hooks: {
      'astro:config:setup': ({ injectRoute }) => {
        injectRoute({ pattern: '/sitemap.xml', entrypoint: './src/seo/sitemap.ts', prerender: true });
      },
    },
  }] : [],
  vite: {
    plugins: [tailwindcss()],
  },
});
