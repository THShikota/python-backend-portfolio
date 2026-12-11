import type { APIRoute } from 'astro';
import { projectHref, projects } from '../content/projects';
import { alternateHref } from '../lib/locale';

export const GET: APIRoute = ({ site }) => {
  if (!site) throw new Error('The sitemap requires a configured site origin.');
  const portuguese = ['/', ...projects.map(({ slug }) => projectHref(slug))];
  const paths = portuguese.flatMap((path) => [path, alternateHref(path)]);
  const urls = paths.map((path) => `  <url><loc>${new URL(path, site).href}</loc></url>`).join('\n');

  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
