/*
 * What: the start of the studio.
 * Why:  the browser needs one file that puts everything on the page.
 * How:  loads the saved project once, then lets React draw the studio into #root.
 * Connected files: index.html (loads this file), App.tsx (the studio), index.css (its styles).
 * Imports:
 *   - StrictMode, createRoot: React's development checks, and its entry to the page
 *   - App: the studio
 *   - loadProject: the auto-saved project
 *   - index.css: the studio's styles
 *   - Crash: what shows when the studio fails
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import './index.css';
import { loadProject } from './model/storage.ts';
import { Crash } from './studio/Crash.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Crash>
      <App loaded={loadProject()} />
    </Crash>
  </StrictMode>,
);
