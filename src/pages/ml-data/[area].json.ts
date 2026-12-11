import type { APIRoute, GetStaticPaths } from 'astro';
import source from '../../lib/playgrounds/ml/visualizations.json?raw';
import classification from '../../lib/playgrounds/ml/classification.json?raw';
import regression from '../../lib/playgrounds/ml/models.json?raw';
import { AREAS, validateVisualArtifact, visualResource } from '../../lib/playgrounds/ml/visual-data';

export const getStaticPaths = (async () => {
  const pinned = [
    [source, 'ddba722263820596dd6bd5472eb0c0cf95594eef1ecb3fa9b4d05b4e7911ec29'],
    [classification, 'bef06ec42c22c995a7c34897fdd0a194fb8548c51616d8f992e57cc4e9f13fc9'],
    [regression, '74113ee8838f4b4e8c8b15cabb04dd03f81ee56eb0d875b580eb2ce9f006fa87'],
  ];
  for (const [raw, expected] of pinned) {
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw)));
    if (Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('') !== expected) throw new Error('ML artifact hash mismatch');
  }
  const artifact: unknown = JSON.parse(source);
  if (!validateVisualArtifact(artifact)) throw new Error('Invalid visualization source');
  return AREAS.map(area => ({ params: { area }, props: { body: JSON.stringify(visualResource(artifact, area)) } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => new Response(props.body, {
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
});
