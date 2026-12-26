/*
 * What: the layout widgets: Page, Section, Stack, Row, Grid, Card, Divider and Spacer.
 * Why:  they hold the other widgets and decide how a page is divided up.
 * How:  plain elements with CSS grid and flexbox. Sections use the full page width; their
 *       content stays in the middle column.
 * Connected files: widgets/define.ts (the contract), widgets/index.ts (registers them),
 *       widgets/base.ts (page grid, surfaces, coloured sections).
 * Imports:
 *   - lucide icons: pictures for the palette
 *   - safeUrl: checks the address of a background image
 *   - defineWidget: declares a widget
 */
import { Columns3, File, GalleryVertical, Grid3x3, Minus, MoveVertical, PanelTop, Square } from 'lucide-react';
import { safeUrl } from '../lib/url.ts';
import { defineWidget } from './define.ts';

/** Where the content of a container sits from left to right. */
const ALIGN = { stretch: 'Fill the width', start: 'Left', center: 'Center', end: 'Right' } as const;
/** The colours a container can have. They come from the theme. */
const TONE = { plain: 'Plain', soft: 'Soft', band: 'Strong' } as const;

export const layout = {
  // The page itself. It is always there and cannot be moved or deleted.
  page: defineWidget({
    label: 'Page',
    icon: File,
    accepts: true,
    // A page fits into nothing.
    parents: [],
    styles: ['text', 'align', 'box'],
    fields: {
      title: { kind: 'text', label: 'Page title', default: '', max: 120, hint: 'Shown in the browser tab. Leave empty to use the project name.' },
      description: { kind: 'text', label: 'Description', default: '', long: true, max: 300, hint: 'Search engines show this text.' },
      language: { kind: 'text', label: 'Language', default: 'en', max: 12, hint: 'For example en, de or pt-BR. Screen readers use it.' },
      width: { kind: 'number', label: 'Content width', default: 1120, min: 480, max: 1800, step: 20, unit: 'px' },
    },
    vars: (props) => ({ '--content': `${props.width}px` }),
    css: '',
    render: ({ children }) => <div className="page">{children}</div>,
  }),

  // A full-width band of the page.
  section: defineWidget({
    label: 'Section',
    category: 'Layout',
    icon: PanelTop,
    accepts: true,
    styles: ['text', 'align', 'box', 'gap', 'size'],
    fields: {
      tone: { kind: 'choice', label: 'Color', default: 'plain', options: TONE },
      align: { kind: 'choice', label: 'Align content', default: 'stretch', options: { stretch: 'Left', center: 'Center' } },
      width: { kind: 'choice', label: 'Content width', default: 'page', options: { page: 'Same as the page', narrow: 'Narrow', wide: 'Wide', full: 'Full width' } },
      as: { kind: 'choice', label: 'Purpose', default: 'section', options: { section: 'Section', header: 'Page header', main: 'Main content', article: 'Article', aside: 'Side note', footer: 'Page footer' }, hint: 'Helps screen readers and search engines.' },
      image: { kind: 'url', label: 'Background image', default: '', use: 'image' },
      imageStrength: { kind: 'number', label: 'Image strength', default: 25, min: 5, max: 100, step: 5, unit: '%', hint: 'Lower values keep the text easy to read.' },
    },
    vars: (props) => (props.image ? { '--image-strength': Number(props.imageStrength) / 100 } : ({} as Record<string, number>)),
    css: `.ui-section {
  position: relative;
  isolation: isolate;
  grid-column: full;
  /* The same three columns as the page. */
  display: grid;
  grid-template-columns: [full-start] minmax(var(--gutter), 1fr) [content-start] minmax(0, var(--content)) [content-end] minmax(var(--gutter), 1fr) [full-end];
  align-content: center;
  gap: calc(var(--space) * 24px) 0;
  padding-block: calc(var(--space) * clamp(48px, 7vw, 92px));
}
.ui-section > * { grid-column: content; }
.ui-section > .ui-section { grid-column: full; }
.ui-section:where([data-width='narrow']) { --content: 720px; }
.ui-section:where([data-width='wide']) { --content: 1440px; }
.ui-section:where([data-width='full']) { --content: 100%; --gutter: 0px; }
.ui-section:where([data-align='center']) { --align: center; justify-items: center; text-align: center; }
.ui-section:where([data-tone='soft']) { background: var(--soft); }
.ui-section-image {
  grid-column: auto;
  position: absolute;
  inset: 0;
  z-index: -1;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: var(--image-strength, 0.25);
}
`,
    render: ({ p, children }) => {
      // The chosen purpose is the HTML tag, for example <footer>.
      const Tag = p.as;
      const image = safeUrl(p.image, 'image');
      return (
        <Tag className="ui-section" data-as={p.as} data-tone={p.tone} data-align={p.align} data-width={p.width}>
          {image && <img className="ui-section-image" src={image} alt="" />}
          {children}
        </Tag>
      );
    },
  }),

  // Widgets below each other.
  stack: defineWidget({
    label: 'Stack',
    category: 'Layout',
    icon: GalleryVertical,
    accepts: true,
    styles: ['text', 'align', 'box', 'gap', 'size'],
    fields: { align: { kind: 'choice', label: 'Align content', default: 'stretch', options: ALIGN } },
    css: `.ui-stack { display: flex; flex-direction: column; gap: calc(var(--space) * 16px); }
.ui-stack:where([data-align='start']) { align-items: flex-start; }
.ui-stack:where([data-align='center']) { --align: center; align-items: center; text-align: center; }
.ui-stack:where([data-align='end']) { --align: right; align-items: flex-end; text-align: right; }
`,
    render: ({ p, children }) => (
      <div className="ui-stack ui-wide" data-align={p.align}>
        {children}
      </div>
    ),
  }),

  // Widgets next to each other. They wrap when there is no room.
  row: defineWidget({
    label: 'Row',
    category: 'Layout',
    icon: Columns3,
    accepts: true,
    styles: ['text', 'box', 'gap', 'size'],
    fields: {
      justify: { kind: 'choice', label: 'Spread', default: 'start', options: { start: 'Left', center: 'Center', end: 'Right', between: 'Space between' } },
      align: { kind: 'choice', label: 'Line up', default: 'center', options: { start: 'Top', center: 'Middle', end: 'Bottom', stretch: 'Same height' } },
      stack: { kind: 'toggle', label: 'Below each other on mobile', default: false },
    },
    css: `.ui-row { display: flex; flex-wrap: wrap; align-items: center; gap: calc(var(--space) * 14px); min-width: 0; }
.ui-row:where([data-align='start']) { align-items: flex-start; }
.ui-row:where([data-align='end']) { align-items: flex-end; }
.ui-row:where([data-align='stretch']) { align-items: stretch; }
.ui-row:where([data-justify='center']) { justify-content: center; }
.ui-row:where([data-justify='end']) { justify-content: flex-end; }
.ui-row:where([data-justify='between']) { justify-content: space-between; width: 100%; }
/* Wide widgets share the row evenly. */
.ui-row:where(:has(> .ui-wide)) { width: 100%; }
.ui-row > .ui-wide { flex: 1 1 240px; width: auto; }
@media (max-width: 600px) {
  .ui-row:where([data-stack='true']) { flex-direction: column; align-items: stretch; }
  .ui-row:where([data-stack='true']) > .ui-wide { flex: none; }
}
`,
    render: ({ p, children }) => (
      <div className="ui-row" data-justify={p.justify} data-align={p.align} data-stack={p.stack || undefined}>
        {children}
      </div>
    ),
  }),

  // Equal columns, with their own number for tablet and mobile.
  grid: defineWidget({
    label: 'Grid',
    category: 'Layout',
    icon: Grid3x3,
    accepts: true,
    styles: ['text', 'align', 'box', 'gap', 'size'],
    fields: {
      columns: { kind: 'number', label: 'Columns', default: 3, min: 1, max: 6 },
      tablet: { kind: 'number', label: 'Columns on tablet', default: 2, min: 1, max: 6 },
      mobile: { kind: 'number', label: 'Columns on mobile', default: 1, min: 1, max: 4 },
      split: { kind: 'choice', label: 'Column widths', default: 'equal', options: { equal: 'Equal', first: 'First one wider', last: 'Last one wider' }, hint: 'Applies on desktop.' },
      align: { kind: 'choice', label: 'Line up', default: 'stretch', options: { stretch: 'Same height', start: 'Top', center: 'Middle', end: 'Bottom' } },
    },
    vars: ({ columns, tablet, mobile }) => ({ '--columns': Number(columns), '--columns-tablet': Number(tablet), '--columns-mobile': Number(mobile) }),
    css: `.ui-grid { display: grid; grid-template-columns: repeat(var(--columns), minmax(0, 1fr)); gap: calc(var(--space) * 22px); }
.ui-grid:where([data-align='start']) { align-items: start; }
.ui-grid:where([data-align='center']) { align-items: center; }
.ui-grid:where([data-align='end']) { align-items: end; }
@media (min-width: 901px) {
  .ui-grid:where([data-split='first']) { grid-template-columns: minmax(0, 1.6fr) repeat(calc(var(--columns) - 1), minmax(0, 1fr)); }
  .ui-grid:where([data-split='last']) { grid-template-columns: repeat(calc(var(--columns) - 1), minmax(0, 1fr)) minmax(0, 1.6fr); }
}
@media (max-width: 900px) { .ui-grid { grid-template-columns: repeat(var(--columns-tablet), minmax(0, 1fr)); } }
@media (max-width: 600px) { .ui-grid { grid-template-columns: repeat(var(--columns-mobile), minmax(0, 1fr)); } }
`,
    render: ({ p, children }) => (
      <div className="ui-grid ui-wide" data-split={p.split} data-align={p.align}>
        {children}
      </div>
    ),
  }),

  // A panel that lies on the page.
  card: defineWidget({
    label: 'Card',
    category: 'Layout',
    icon: Square,
    accepts: true,
    styles: ['text', 'align', 'box', 'gap', 'size'],
    fields: {
      tone: { kind: 'choice', label: 'Color', default: 'plain', options: TONE },
      align: { kind: 'choice', label: 'Align content', default: 'stretch', options: ALIGN },
    },
    css: `.ui-card { --align: left; display: flex; flex-direction: column; gap: calc(var(--space) * 12px); padding: calc(var(--space) * clamp(20px, 3vw, 28px)); text-align: left; }
.ui-card:where([data-align='start']) { align-items: flex-start; }
.ui-card:where([data-align='center']) { --align: center; align-items: center; text-align: center; }
.ui-card:where([data-align='end']) { --align: right; align-items: flex-end; text-align: right; }
/* The soft colour can be see-through, so it lies on top of the normal card colour. */
.ui-card.ui-surface:where([data-tone='soft']) { background: linear-gradient(var(--soft), var(--soft)), var(--surface); }
`,
    render: ({ p, children }) => (
      <div className="ui-card ui-surface ui-wide" data-tone={p.tone} data-align={p.align}>
        {children}
      </div>
    ),
  }),

  divider: defineWidget({
    label: 'Divider',
    category: 'Layout',
    icon: Minus,
    styles: ['size'],
    fields: {},
    css: `.ui-divider { width: 100%; margin: 0; border-top-width: max(1px, var(--border-width)); }
`,
    render: () => <hr className="ui-divider" />,
  }),

  spacer: defineWidget({
    label: 'Spacer',
    category: 'Layout',
    icon: MoveVertical,
    styles: [],
    fields: { height: { kind: 'number', label: 'Height', default: 48, min: 4, max: 400, step: 4, unit: 'px' } },
    vars: (props) => ({ '--height': `${props.height}px` }),
    css: `.ui-spacer { height: var(--height); }
`,
    render: () => <div className="ui-spacer" aria-hidden="true" />,
  }),
};
