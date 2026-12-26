/*
 * What: the text widgets: Heading, Text, Link, List, Quote and Code block.
 * Why:  most of a page is text, so it needs good defaults for size, length and line breaks.
 * How:  plain HTML text elements. Fonts and weights come from the theme.
 * Connected files: widgets/define.ts (the contract), widgets/index.ts (registers them).
 * Imports:
 *   - lucide icons: pictures for the palette
 *   - common helpers: link attributes, splitting text into lines
 *   - defineWidget: declares a widget
 *   - icon: draws the check marks of a list
 */
import { CodeXml, Heading, Link, List, Quote, Type } from 'lucide-react';
import { lines, linkProps } from './common.ts';
import { defineWidget } from './define.ts';
import { icon } from './icons.tsx';

export const typography = {
  heading: defineWidget({
    label: 'Heading',
    category: 'Typography',
    icon: Heading,
    styles: ['text', 'align', 'box', 'size'],
    fields: {
      text: { kind: 'text', label: 'Text', default: 'A clear heading', long: true, max: 300 },
      level: { kind: 'choice', label: 'Level', default: '2', options: { '1': '1 – page title', '2': '2 – section', '3': '3 – part', '4': '4 – small', '5': '5 – smaller', '6': '6 – smallest' }, hint: 'Use level 1 once per page.' },
    },
    css: `.ui-heading {
  --size: 1rem;
  font-family: var(--font-heading);
  font-size: calc(var(--heading-scale) * var(--size));
  font-weight: var(--heading-weight);
  letter-spacing: var(--heading-spacing);
  line-height: 1.14;
  text-transform: var(--heading-case);
  text-wrap: balance;
  white-space: pre-line;
}
/* Sizes grow with the screen between a smallest and a largest value. */
.ui-heading:where([data-level='1']) { --size: clamp(2.3rem, 1.3rem + 4vw, 4rem); line-height: 1.05; }
.ui-heading:where([data-level='2']) { --size: clamp(1.75rem, 1.2rem + 2.2vw, 2.7rem); line-height: 1.1; }
.ui-heading:where([data-level='3']) { --size: clamp(1.25rem, 1.1rem + 0.6vw, 1.5rem); }
.ui-heading:where([data-level='4']) { --size: 1.125rem; }
.ui-heading:where([data-level='6']) { --size: 0.875rem; }
/* In an article, a heading stands closer to its own text than to the text before it. */
.ui-section:where([data-as='article']) > :not(.ui-heading) + .ui-heading:where(:not([data-level='1'])) { margin-top: calc(var(--space) * 20px); }
`,
    render: ({ p, ctx }) => {
      const Tag = `h${p.level}` as const;
      return (
        <Tag className="ui-heading" data-level={p.level} {...ctx.edit('text')}>
          {p.text}
        </Tag>
      );
    },
  }),

  text: defineWidget({
    label: 'Text',
    category: 'Typography',
    icon: Type,
    styles: ['text', 'align', 'box', 'size'],
    fields: {
      text: { kind: 'text', label: 'Text', default: 'Write a short paragraph here. Say what it is, who it is for and what to do next.', long: true },
      size: { kind: 'choice', label: 'Size', default: 'normal', options: { small: 'Small', normal: 'Normal', lead: 'Large' } },
      muted: { kind: 'toggle', label: 'Quiet color', default: false },
    },
    css: `.ui-text { max-width: 68ch; text-wrap: pretty; white-space: pre-line; }
.ui-text:where([data-size='small']) { font-size: 0.875em; }
.ui-text:where([data-size='lead']) { font-size: 1.2em; line-height: 1.55; }
.ui-text:where([data-muted]) { color: var(--muted); }
`,
    render: ({ p, ctx }) => (
      <p className="ui-text" data-size={p.size} data-muted={p.muted || undefined} {...ctx.edit('text')}>
        {p.text}
      </p>
    ),
  }),

  link: defineWidget({
    label: 'Link',
    category: 'Typography',
    icon: Link,
    styles: ['text', 'align', 'size'],
    fields: {
      text: { kind: 'text', label: 'Text', default: 'Read more' },
      href: { kind: 'url', label: 'Link', default: '#', use: 'link' },
      newTab: { kind: 'toggle', label: 'Open in a new tab', default: false },
    },
    css: `.ui-link { width: fit-content; color: var(--link); text-decoration: underline; text-decoration-thickness: max(1px, 0.06em); text-underline-offset: 0.2em; }
.ui-link:hover { text-decoration-thickness: max(2px, 0.12em); }
`,
    render: ({ p, ctx }) => (
      <a className="ui-link" {...linkProps(p.href, p.newTab)} {...ctx.edit('text')}>
        {p.text}
      </a>
    ),
  }),

  list: defineWidget({
    label: 'List',
    category: 'Typography',
    icon: List,
    styles: ['text', 'box', 'gap', 'size'],
    fields: {
      items: { kind: 'text', label: 'Entries, one per line', default: 'First point\nSecond point\nThird point', long: true },
      marker: { kind: 'choice', label: 'Marker', default: 'bullet', options: { bullet: 'Bullets', number: 'Numbers', check: 'Check marks', none: 'None' } },
    },
    css: `.ui-list { display: flex; flex-direction: column; gap: calc(var(--space) * 8px); width: fit-content; max-width: 68ch; text-align: left; }
.ui-list:where([data-marker='bullet'], [data-marker='number']) { padding-left: 1.4em; }
.ui-list:where([data-marker='bullet']) { list-style: disc; }
.ui-list:where([data-marker='number']) { list-style: decimal; }
.ui-list ::marker { color: var(--link); }
.ui-list-check { display: flex; gap: 0.6em; }
.ui-list-check > .ui-svg { margin-top: 0.2em; color: var(--link); }
`,
    render: ({ p }) => {
      const Tag = p.marker === 'number' ? 'ol' : 'ul';
      return (
        <Tag className="ui-list" data-marker={p.marker}>
          {lines(p.items).map((line, at) =>
            p.marker === 'check' ? (
              <li key={at} className="ui-list-check">
                {icon('check')}
                <span>{line}</span>
              </li>
            ) : (
              <li key={at}>{line}</li>
            ),
          )}
        </Tag>
      );
    },
  }),

  quote: defineWidget({
    label: 'Quote',
    category: 'Typography',
    icon: Quote,
    styles: ['text', 'align', 'box', 'size'],
    fields: {
      text: { kind: 'text', label: 'Quote', default: 'We moved in on a Monday and forgot the old way by Friday.', long: true, max: 1000 },
      author: { kind: 'text', label: 'Name', default: 'Ines Okafor' },
      role: { kind: 'text', label: 'Role', default: 'Studio lead' },
    },
    css: `.ui-quote { display: flex; flex-direction: column; gap: calc(var(--space) * 12px); max-width: 60ch; }
.ui-quote-text { font-size: 1.25em; line-height: 1.45; text-wrap: pretty; white-space: pre-line; }
.ui-quote-author { margin-right: 0.35em; font-weight: 600; }
.ui-quote-role { color: var(--muted); }
`,
    render: ({ p, ctx }) => (
      <figure className="ui-quote">
        <blockquote className="ui-quote-text" {...ctx.edit('text')}>
          {p.text}
        </blockquote>
        {(p.author || p.role) && (
          <figcaption>
            {p.author && <span className="ui-quote-author">{p.author}</span>}
            {p.author && p.role && ' '}
            {p.role && <span className="ui-quote-role">{p.role}</span>}
          </figcaption>
        )}
      </figure>
    ),
  }),

  code: defineWidget({
    label: 'Code block',
    category: 'Typography',
    icon: CodeXml,
    styles: ['text', 'align', 'box', 'size'],
    fields: { code: { kind: 'text', label: 'Code', default: 'npm install\nnpm run dev', long: true } },
    css: `.ui-code {
  padding: calc(var(--space) * 16px);
  overflow-x: auto;
  font: 0.9em / 1.6 var(--font-mono);
  text-align: left;
  background: var(--soft);
  border: max(1px, var(--border-width)) solid var(--border);
  border-radius: var(--radius-md);
}
.ui-code code { font: inherit; }
`,
    // Long lines scroll sideways, so the block takes focus for keyboard users.
    render: ({ p }) => (
      <pre className="ui-code ui-wide" tabIndex={0} role="region" aria-label="Code">
        <code>{p.code}</code>
      </pre>
    ),
  }),
};
