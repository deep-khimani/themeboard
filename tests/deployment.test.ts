/*
 * What: checks of the settings that the hosts read.
 * Why:  the security headers are written down twice, and a difference would only show on the
 *       live site.
 * How:  reads the files the way the hosts do and compares them.
 * Connected files: public/_headers and .node-version (Cloudflare Pages), vercel.json and
 *       package.json (Vercel), vite.config.ts (reads public/_headers).
 * Imports:
 *   - readFileSync: reads .node-version, which is plain text
 *   - vitest: test functions
 *   - app, vercel: the two JSON files
 *   - headersFor: the headers of one path in public/_headers
 */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import app from '../package.json' with { type: 'json' };
import vercel from '../vercel.json' with { type: 'json' };
import { headersFor } from '../vite.config.ts';

it('sends the same headers from both hosts', () => {
  // Each rule of vercel.json as [path, { header: value }].
  const rules = vercel.headers.map(({ source, headers }) => [source, Object.fromEntries(headers.map(({ key, value }) => [key, value]))]);
  expect(Object.fromEntries(rules)).toEqual({ '/(.*)': headersFor('/*'), '/assets/(.*)': headersFor('/assets/*') });
});

it('runs only scripts and styles that come from files', () => {
  const policy = headersFor('/*')['Content-Security-Policy'];
  expect(policy).toContain("default-src 'none'; script-src 'self'; style-src 'self' https://fonts.googleapis.com;");
  expect(policy).not.toContain('unsafe');
});

it('builds with the same Node.js on both hosts', () => {
  const [major] = readFileSync('.node-version', 'utf8').split('.');
  expect(app.engines.node).toBe(`${major}.x`);
});
