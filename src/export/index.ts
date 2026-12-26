/*
 * What: the formats a page can be exported in, and the files of each.
 * Why:  one place knows how a finished page is put together, for a browser and for React.
 * How:  every format is a function from the project to a list of files. They all use the same
 *       elements, CSS and script as the preview, so a page looks the same everywhere.
 * Connected files: studio/ExportDialog.tsx (shows, copies and downloads the files), App.tsx
 *       (saves the project file), export/markup.ts, export/css.ts and export/script.ts (the
 *       parts), widgets/render.tsx.
 * Imports:
 *   - serializeProject: the project as text
 *   - Project: type of a project
 *   - THEMES, fontsUrl: the fonts of the theme
 *   - renderPage, PageInfo: draws the page
 *   - pageCss, escapeHtml, markup, pageScript: the parts of an export
 */
import { serializeProject } from '../model/parse.ts';
import type { Project } from '../model/types.ts';
import { THEMES } from '../themes/index.ts';
import { fontsUrl } from '../themes/theme.ts';
import { renderPage, type PageInfo } from '../widgets/render.tsx';
import { pageCss } from './css.ts';
import { escapeHtml, markup } from './markup.ts';
import { pageScript } from './script.ts';

/** One finished file. */
export interface ExportFile {
  name: string;
  text: string;
}

export interface ExportFormat {
  label: string;
  /** What it is good for, in one line. */
  description: string;
  /** What to do with the files. */
  usage: string;
  build(project: Project, info: PageInfo): ExportFile[];
}

/** Turns a project name into a file name: "My page!" → "my-page". */
export function fileName(name: string): string {
  // \p{L}, \p{M} and \p{N} are the letters, accents and digits of every alphabet.
  return name.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'page';
}

/** Moves every line of a text to the right, except empty ones. */
function indent(text: string, steps: number): string {
  return text.replace(/^(?=.)/gm, '  '.repeat(steps));
}

/** Writes a complete HTML document around the page. */
function htmlDocument(project: Project, info: PageInfo, style: string, script: string): string {
  const { title, description, language } = project.root.props;
  const { fonts } = THEMES[project.theme];
  const head = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(String(title) || project.name)}</title>`,
    description && `<meta name="description" content="${escapeHtml(String(description))}">`,
    // Connecting early makes the fonts arrive sooner.
    ...(fonts.length
      ? ['<link rel="preconnect" href="https://fonts.googleapis.com">', '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>', `<link rel="stylesheet" href="${escapeHtml(fontsUrl(fonts))}">`]
      : []),
    style,
  ];
  const body = [markup(renderPage(info, { theme: project.theme }), 'html', 2), script];
  return `<!doctype html>
<html lang="${escapeHtml(String(language) || 'en')}">
  <head>
    ${head.filter(Boolean).join('\n    ')}
  </head>
  <body>
    ${body.filter(Boolean).join('\n    ')}
  </body>
</html>
`;
}

/** The page as one file that needs nothing else, or with its CSS and script beside it. */
function htmlFiles(project: Project, info: PageInfo, separate: boolean): ExportFile[] {
  const css = pageCss(project, info);
  const code = pageScript(info.behaviors);
  const script = code && `${code}\n\nstartPage();\n`;
  if (!separate) {
    // The script comes last, when the elements it works with are there.
    const text = htmlDocument(project, info, `<style>\n${indent(css, 3)}    </style>`, script && `<script>\n${indent(script, 3)}    </script>`);
    return [{ name: 'index.html', text }];
  }
  const files = [
    { name: 'index.html', text: htmlDocument(project, info, '<link rel="stylesheet" href="style.css">', script && '<script src="script.js"></script>') },
    { name: 'style.css', text: css },
  ];
  return script ? [...files, { name: 'script.js', text: script }] : files;
}

/** The page as a React component with its CSS. */
function reactFiles(project: Project, info: PageInfo): ExportFile[] {
  const { fonts } = THEMES[project.theme];
  const script = pageScript(info.behaviors);
  const page = markup(renderPage(info, { theme: project.theme }), 'jsx', 2);
  // Without a script the component is only markup and needs no React functions.
  const text = script
    ? `'use client'; // Next.js needs this line. Other tools ignore it.

import { useEffect } from 'react';
import './Page.css';

${script}

export default function Page() {
  useEffect(() => startPage(), []);

  return (
    ${page}
  );
}
`
    : `import './Page.css';

export default function Page() {
  return (
    ${page}
  );
}
`;
  // CSS allows @import only at the very start.
  const css = `${fonts.length ? `@import url('${fontsUrl(fonts)}');\n\n` : ''}${pageCss(project, info)}`;
  return [
    { name: 'Page.tsx', text },
    { name: 'Page.css', text: css },
  ];
}

/** All formats, in the order the export window shows them. */
export const FORMATS: Readonly<Record<string, ExportFormat>> = {
  html: {
    label: 'One HTML file',
    description: 'Everything inside one file. Opens in any browser.',
    usage: 'Double-click the file to open it, or upload it to any web host.',
    build: (project, info) => htmlFiles(project, info, false),
  },
  site: {
    label: 'HTML, CSS and JavaScript',
    description: 'Separate files, easy to edit and extend.',
    usage: 'Unpack the zip and keep the files in one folder.',
    build: (project, info) => htmlFiles(project, info, true),
  },
  react: {
    label: 'React component',
    description: 'For an existing React project. Needs no other package.',
    usage: 'Put both files next to each other and use <Page />. Without TypeScript, rename Page.tsx to Page.jsx.',
    build: reactFiles,
  },
  project: {
    label: 'Project file',
    description: 'To open the page here again, or on another computer.',
    usage: 'Open it with the menu at the top left: Open project file.',
    build: (project) => [{ name: `${fileName(project.name)}.project.json`, text: serializeProject(project) }],
  },
};
