/*
 * What: tests of everything that leaves the builder as code.
 * Why:  text that a user types, or that hides in a project file, must never become code; and an
 *       exported page has to be the same page as in the preview.
 * How:  draws every widget in every variant, reads the result into a list of tags and texts, and
 *       compares it with React's own output. The React export is compiled and run for that.
 * Connected files: export/*.ts, lib/url.ts, widgets/render.tsx.
 * Imports:
 *   - createElement, React: run the React export
 *   - renderToStaticMarkup: React's own way to turn elements into HTML text
 *   - transformWithOxc: compiles the React export the way Vite does
 *   - vitest: test functions
 *   - safeUrl: the address rules
 *   - parse, schema, store, styles and tree functions: build projects
 *   - types: project and widgets
 *   - WIDGETS, describePage, renderPage: the widgets
 *   - the export functions under test
 */
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { transformWithOxc } from 'vite';
import { describe, expect, it } from 'vitest';
import { safeUrl } from '../lib/url.ts';
import { parseProject, serializeProject } from '../model/parse.ts';
import type { Fields } from '../model/schema.ts';
import { emptyProject } from '../model/store.ts';
import { STYLE_FIELDS } from '../model/styles.ts';
import { flatten, make } from '../model/tree.ts';
import { BREAKPOINTS, WIDGET_TYPES, type Item, type Project, type Props, type WidgetNode } from '../model/types.ts';
import { BEHAVIORS } from '../runtime/behaviors.ts';
import { WIDGETS } from '../widgets/index.ts';
import { describePage, renderPage } from '../widgets/render.tsx';
import { pageCss } from './css.ts';
import { findDropped } from './dropped.ts';
import { fileName, FORMATS } from './index.ts';
import { pageScript } from './script.ts';

/** Text that tries to break out of HTML, attributes, comments, CSS, scripts and JSX. */
const EVIL = `"'><script>alert(1)</script><img src=x onerror=alert(1)>{alert(1)}\${alert(1)}\`\\" --></style></textarea></title>&lt;b&gt; ü 🎉 \u2028`;
const GOOD_URL = 'https://example.com/a?b=1&c="2"';

/** Puts the same text and the same address into every field that takes one. */
function fill(fields: Fields, text: string, url: string): Props {
  return Object.fromEntries(
    Object.entries(fields).flatMap(([key, field]): [string, Props[string]][] => {
      if (field.kind === 'text') return [[key, text]];
      if (field.kind === 'url') return [[key, url]];
      if (field.kind === 'items') return [[key, field.default.map((item) => ({ ...item, ...fill(field.fields, text, url) }) as Item)]];
      return [];
    }),
  );
}

/** A page with every widget: as it starts, with every choice, and with every switch turned. */
function everything(text?: string, url = GOOD_URL): Project {
  const filled = (node: WidgetNode): WidgetNode => ({
    ...node,
    props: text === undefined ? node.props : { ...node.props, ...fill(WIDGETS[node.type].fields, text, url) },
    children: node.children.map(filled),
  });
  const children = WIDGET_TYPES.filter((type) => WIDGETS[type].category).flatMap((type) => {
    const variants = Object.entries(WIDGETS[type].fields).flatMap(([key, field]): Props[] => {
      if (field.kind === 'choice') return Object.keys(field.options).map((value) => ({ [key]: value }));
      if (field.kind === 'toggle') return [{ [key]: !field.default }];
      return field.kind === 'icon' ? [{ [key]: 'star' }] : [];
    });
    return [{}, ...variants].map((props) => make([type, props]));
  });
  // Buttons that open the first dialog and show or hide the first heading.
  const [dialog, heading] = (['dialog', 'heading'] as const).map((type) => children.find((node) => node.type === type)!.id);
  children.push(make(['button', { action: 'dialog', dialog }]), make(['button', { action: 'toggle', target: heading }]));
  const project = emptyProject();
  return { ...project, name: text ?? project.name, root: filled({ ...project.root, children }) };
}

/** The files of one format, by name. */
const build = (project: Project, format: string) => Object.fromEntries(FORMATS[format].build(project, describePage(project.root)).map(({ name, text }) => [name, text]));

/** A tag with its attributes, or a text between tags. Its `tag` is empty then. */
interface Part {
  tag: string;
  attributes: string[];
  text?: string;
}

/** Reads HTML into tags with sorted attributes, and texts, so that only real differences count. */
function read(html: string): Part[] {
  const decode = (text: string) => text.replace(/&(amp|lt|gt|quot|#x27);/g, (_all, name: string) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#x27': "'" })[name]!);
  // Browsers read scripts and styles up to the first closing tag, whatever is inside.
  const text = html.replace(/(<(script|style)[^>]*>)[^]*?(<\/\2)/gi, '$1$3');
  return [...text.matchAll(/<(\/?[a-z][\w-]*)((?:\s+[^\s=>/]+(?:="[^"]*")?)*)\s*\/?>|([^<]+|<)/gi)].flatMap(([, tag, attributes, content]): Part[] => {
    // Our line breaks and indentation between tags mean nothing.
    if (tag === undefined) return /^\s*$/.test(content) && content.includes('\n') ? [] : [{ tag: '', attributes: [], text: decode(content) }];
    // React announces images in the head; that is not part of the page.
    if (tag === 'link') return [];
    const list = [...attributes.matchAll(/\s([^\s=>/]+)(?:="([^"]*)")?/g)].map(([, name, value = '']) => {
      const plain = decode(value);
      return `${name.toLowerCase()}=${name === 'style' ? plain.replace(/([:;])\s/g, '$1') : plain}`;
    });
    // A tag that closes itself is the same as one that is opened and closed.
    return [{ tag: tag.toLowerCase(), attributes: list.toSorted() }];
  });
}
/** The tags and texts of a page, without the closing tags of empty icon shapes. */
const outline = (html: string) => read(html).filter(({ tag }) => !/^\/(path|circle|rect|line|polyline|polygon|ellipse)$/.test(tag));
/** The body of an exported HTML file. */
const bodyOf = (html: string) => /<body>([^]*?)(?:<script|<\/body>)/.exec(html)![1];

/** Compiles the React export and draws it. */
async function runReact(files: Record<string, string>): Promise<string> {
  const { code } = await transformWithOxc(files['Page.tsx'], 'Page.tsx', { jsx: { runtime: 'classic' } });
  const body = code.replace(/^import .*$/gm, '').replace('export default function', 'return function');
  // The code under test was written by the export just now.
  // oxlint-disable-next-line no-new-func, typescript/no-implied-eval
  const Page = new Function('React', 'useEffect', body)(React, () => {}) as () => React.ReactElement;
  return renderToStaticMarkup(React.createElement(Page));
}

describe.each([
  ['normal text', everything()],
  ['hostile text', everything(EVIL)],
])('the exports of every widget, with %s,', (_name, project) => {
  const info = describePage(project.root);

  it('hold the same HTML that React writes', () => {
    const expected = outline(renderToStaticMarkup(renderPage(info, { theme: project.theme })));
    expect(expected.length).toBeGreaterThan(1000);
    expect(outline(bodyOf(build(project, 'html')['index.html']))).toEqual(expected);
    expect(outline(bodyOf(build(project, 'site')['index.html']))).toEqual(expected);
  });

  it('hold a React component that draws the same page', async () => {
    const drawn = outline(await runReact(build(project, 'react')));
    expect(drawn).toEqual(outline(bodyOf(build(project, 'html')['index.html'])));
  });
});

describe('export safety', () => {
  it('user text never becomes a tag or an attribute, anywhere in the document', () => {
    const shape = (text: string) => read(build(everything(text), 'html')['index.html']).filter(({ tag }) => tag).map(({ tag, attributes }) => [tag, ...attributes.map((attribute) => attribute.split('=')[0])]);
    expect(shape(EVIL)).toEqual(shape('x'));
  });

  it('user text never reaches the CSS or the script', () => {
    const [evil, good] = [build(everything(EVIL), 'site'), build(everything('x'), 'site')];
    expect(evil['script.js']).toBe(good['script.js']);
    expect(evil['style.css']).toBe(good['style.css']);
  });

  it('style values that are not plain colours, numbers or choices are left out of the CSS', () => {
    // parseProject refuses these; here they get past it on purpose.
    const values = ['red;}</style><script>alert(1)</script>', 'url(https://evil.example/alert)', '20px;} * { content: "alert"', { toString: () => 'alert' }] as string[];
    for (const value of values) {
      const project = emptyProject();
      const styles = Object.fromEntries(BREAKPOINTS.map((size) => [size, Object.fromEntries([...Object.keys(STYLE_FIELDS), 'hide', '} alert {'].map((key) => [key, value]))]));
      project.root.children = [{ ...make(['heading']), styles }];
      expect(pageCss(project, describePage(project.root))).not.toContain('alert');
    }
  });

  // The attributes of pages with good addresses, and without any (those show placeholders).
  const harmless = new Set([GOOD_URL, ''].flatMap((url) => read(bodyOf(build(everything('x', url), 'html')['index.html']))).flatMap(({ attributes }) => attributes.map((attribute) => attribute.split('=')[0])));

  it.each([
    'javascript:alert(1)',
    '  JaVaScRiPt:alert(1)',
    'java\tscript:alert(1)',
    '\u0001javascript:alert(1)',
    'vbscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'data:image/svg+xml,<svg onload=alert(1)>"><script>alert(1)</script>',
    '//evil.example/x',
    'file:///c:/secret.txt',
    'blob:https://evil.example/1',
    'https://example.com/"><script>alert(1)</script>',
    'https://example.com/" onmouseover="alert(1)',
    '#top" onclick="alert(1)',
    'https://',
  ])('an address like %s does no harm', (url) => {
    const tags = read(bodyOf(build(everything('x', url), 'html')['index.html']));
    for (const { tag, attributes } of tags) {
      expect(tag).not.toMatch(/^(script|style|object|embed|base|meta)$/);
      for (const attribute of attributes) {
        const [name] = attribute.split('=');
        const value = attribute.slice(name.length + 1);
        expect(harmless).toContain(name);
        if (name === 'href' || name === 'action') expect(value).toMatch(/^(https?:\/\/|#[\w-]*$)/);
        if (name === 'src' || name === 'poster') expect(value).toMatch(/^(https?:\/\/|data:image\/)/);
      }
    }
  });

  it('allows each kind of address only where it belongs', () => {
    expect(safeUrl('https://example.com', 'link')).toBe('https://example.com/');
    expect(safeUrl(' http://example.com/a b ', 'link')).toBe('http://example.com/a%20b');
    expect(safeUrl('#', 'link')).toBe('#');
    expect(safeUrl('#Öffnungszeiten', 'link')).toBe('#Öffnungszeiten');
    expect(safeUrl('#मूल्य', 'link')).toBe('#मूल्य');
    expect(safeUrl('data:image/png;base64,AAAA', 'image')).toBe('data:image/png;base64,AAAA');
    // "data:" is never allowed in a link, not even with an image.
    for (const use of ['link', 'media', 'form'] as const) expect(safeUrl('data:image/png;base64,AAAA', use)).toBeUndefined();
    expect(safeUrl('#x', 'image')).toBeUndefined();
    // Forms only send encrypted.
    expect(safeUrl('https://example.com/form', 'form')).toBe('https://example.com/form');
    expect(safeUrl('http://example.com/form', 'form')).toBeUndefined();
    expect(safeUrl('mailto:a@example.com', 'link')).toBeUndefined();
  });

  it('names everything that is left out', () => {
    const image = make(['image', { src: 'ftp://example.com/a.png' }]);
    const navbar = make(['navbar', { links: [{ label: 'Good', href: '#a' }, { label: 'Bad', href: 'javascript:1' }] }]);
    const link = make(['button', { action: 'link', href: 'data:image/png;base64,AA' }]);
    const lost = make(['button', { action: 'dialog', dialog: 'gone' }]);
    // This one does not use its address, so there is nothing to say.
    const idle = make(['button', { action: 'none', href: 'javascript:1' }]);
    const root = { ...make(['page']), children: [image, navbar, link, lost, idle] };
    expect(findDropped(flatten(root)).map(({ node, field }) => [node.id, field])).toEqual([
      [image.id, 'Image'],
      [navbar.id, 'Link'],
      [link.id, 'Link'],
      [lost.id, 'Dialog'],
    ]);
  });
});

describe('export files', () => {
  it('hold only the scripts and the CSS that the page needs', () => {
    const project = emptyProject();
    project.root.children = [make(['heading'])];
    expect(Object.keys(build(project, 'site'))).toEqual(['index.html', 'style.css']);
    expect(build(project, 'html')['index.html']).not.toContain('<script');
    expect(build(project, 'react')['Page.tsx']).not.toContain('useEffect');
    expect(build(project, 'site')['style.css']).not.toContain('.ui-dialog-body');

    project.root.children = [make(['tabs'])];
    const { 'script.js': script } = build(project, 'site');
    expect(script).toContain('[role="tab"]');
    expect(script).not.toContain('showModal');
  });

  it('have a script without leftovers, for every combination of one behaviour', () => {
    for (const needed of [[...BEHAVIORS], ...BEHAVIORS.map((name) => [name])]) {
      const script = pageScript(needed);
      expect(script).toMatch(/^\/\*\* Makes[^]*\n}$/);
      expect(script).not.toMatch(/#(end)?region|\bexport\b|<\//);
      // oxlint-disable-next-line no-new-func, typescript/no-implied-eval
      expect(() => new Function(script)).not.toThrow();
    }
    expect(pageScript([])).toBe('');
  });

  it('are the same after saving and opening the project', () => {
    const project = everything(undefined, 'https://example.com/');
    project.root.children[0].styles = { desktop: { color: '#123456', radius: 12 }, mobile: { hide: true } };
    const opened = parseProject(serializeProject(project));
    if (!opened.ok) throw new Error(opened.error);
    expect(opened.project).toEqual(project);
    for (const format of Object.keys(FORMATS)) expect(build(opened.project, format)).toEqual(build(project, format));
  });

  it('get a safe name from the project', () => {
    expect(['My page!', '../../etc/passwd', 'Größe & Mehr', '???', ''].map(fileName)).toEqual(['my-page', 'etc-passwd', 'größe-mehr', 'page', 'page']);
  });
});
