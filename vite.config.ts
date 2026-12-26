/*
 * What: the build, test and preview settings.
 * Why:  Vite, Vitest and Tailwind CSS all read their options from here.
 * How:  two HTML pages are built (the studio and its canvas), and `vite preview` sends the same
 *       security headers as the real host, so problems show up before a deploy.
 * Connected files: index.html, canvas.html, public/_headers (the one source of the headers),
 *       tests/deployment.test.ts.
 * Imports:
 *   - tailwindcss: turns the utility classes used in the studio into CSS
 *   - react: JSX and fast refresh
 *   - readFileSync: reads public/_headers
 *   - defineConfig: typed settings, including the `test` part for Vitest
 */
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

/** Reads the headers that public/_headers sets for one path, such as "/*" (every path). */
export function headersFor(path: string): Record<string, string> {
  const lines = readFileSync(new URL('./public/_headers', import.meta.url), 'utf8').split(/\r?\n/);
  const headers: Record<string, string> = {};
  // The block starts after the line with the path. Its header lines are indented; the next path is not.
  for (const line of lines.slice(lines.indexOf(path) + 1)) {
    if (!/^\s+\S/.test(line)) break;
    const colon = line.indexOf(':');
    headers[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
  }
  return headers;
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Relative asset paths, so dist/ works on any host and in any folder.
  base: './',
  build: {
    // No source maps: the original code stays private.
    sourcemap: false,
    // Two pages: the studio, and the page inside its canvas iframe.
    rolldownOptions: { input: ['index.html', 'canvas.html'] },
  },
  // `npm run preview` serves dist/ with the production headers.
  preview: { headers: headersFor('/*') },
  // Tests run in plain Node, and two files ask for happy-dom, an imitated browser. Threads start
  // about twice as fast as the separate processes that Vitest uses otherwise.
  test: { include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.ts'], pool: 'threads' },
});
