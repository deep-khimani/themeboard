/*
 * What: the data display widgets: Accordion, Badge, Avatar, Stat, Table, Timeline, Rating and
 *       Bar chart.
 * Why:  prices, numbers, people and answers are easier to scan in a fitting shape than in text.
 * How:  semantic lists, tables and <details>. Numbers are always there as text too, so nothing
 *       depends on seeing a shape or a colour.
 * Connected files: widgets/define.ts (the contract), widgets/index.ts (registers them).
 * Imports:
 *   - lucide icons: pictures for the palette
 *   - safeUrl: checks the address of an avatar picture
 *   - lines: splits text into lines
 *   - defineWidget: declares a widget
 *   - icon: draws stars and arrows
 */
import { ChartColumn, CircleUser, GitCommitVertical, PanelTopOpen, Rows3, Star, Table, Tag, TrendingUp } from 'lucide-react';
import { safeUrl } from '../lib/url.ts';
import { lines } from './common.ts';
import { defineWidget } from './define.ts';
import { icon } from './icons.tsx';

export const data = {
  // Questions that open to show their answer. Holds Accordion items only.
  accordion: defineWidget({
    label: 'Accordion',
    category: 'Data display',
    icon: Rows3,
    accepts: ['accordionItem'],
    styles: ['text', 'align', 'box', 'gap', 'size'],
    start: [['accordionItem', { title: 'First question', open: true }, [['text']]], ['accordionItem', { title: 'Second question' }, [['text', { text: 'And its answer.' }]]]],
    fields: { single: { kind: 'toggle', label: 'Only one open at a time', default: false } },
    css: `.ui-accordion { --align: left; display: flex; flex-direction: column; text-align: left; }
.ui-accordion-item { border-bottom: max(1px, var(--border-width)) solid var(--border); }
.ui-accordion-title { display: flex; align-items: center; justify-content: space-between; gap: 1em; padding-block: calc(var(--space) * 15px); font-weight: 600; list-style: none; cursor: pointer; }
.ui-accordion-title::-webkit-details-marker { display: none; }
.ui-accordion-title:hover { color: var(--link); }
.ui-accordion-title > .ui-svg { transition: rotate var(--speed); }
.ui-accordion-item[open] > .ui-accordion-title > .ui-svg { rotate: 180deg; }
.ui-accordion-body { display: flex; flex-direction: column; gap: calc(var(--space) * 12px); padding-bottom: calc(var(--space) * 18px); }
`,
    render: ({ children }) => <div className="ui-accordion ui-wide">{children}</div>,
  }),

  accordionItem: defineWidget({
    label: 'Accordion item',
    icon: PanelTopOpen,
    accepts: true,
    parents: ['accordion'],
    styles: ['text', 'align', 'box', 'gap'],
    parts: { gap: '.ui-accordion-body' },
    fields: {
      title: { kind: 'text', label: 'Title', default: 'New question', max: 200 },
      open: { kind: 'toggle', label: 'Open at first', default: false },
    },
    css: '',
    // Items with the same name close each other. While editing, all of them stay open.
    render: ({ p, parent, ctx, children }) => (
      <details className="ui-accordion-item" open={p.open || ctx.editing || undefined} name={parent?.props.single && !ctx.editing ? ctx.nameOf(parent.id) : undefined}>
        <summary className="ui-accordion-title">
          <span {...ctx.edit('title')}>{p.title}</span>
          {icon('chevron-down')}
        </summary>
        <div className="ui-accordion-body">{children}</div>
      </details>
    ),
  }),

  badge: defineWidget({
    label: 'Badge',
    category: 'Data display',
    icon: Tag,
    styles: ['text', 'align', 'box', 'size'],
    fields: {
      text: { kind: 'text', label: 'Text', default: 'New', max: 60 },
      tone: { kind: 'choice', label: 'Color', default: 'accent', options: { accent: 'Highlight', primary: 'Main', info: 'Info', success: 'Success', warning: 'Warning', danger: 'Danger' } },
    },
    css: `.ui-badge { width: fit-content; padding: 0.25em 0.75em; font-size: 0.82em; font-weight: 600; line-height: 1.5; background: var(--accent); color: var(--on-accent); border: 0 solid currentColor; border-radius: var(--radius-sm); }
.ui-badge:where([data-tone='primary']) { background: var(--primary); color: var(--on-primary); }
.ui-badge:where([data-tone='info']) { background: var(--info); color: var(--on-info); }
.ui-badge:where([data-tone='success']) { background: var(--success); color: var(--on-success); }
.ui-badge:where([data-tone='warning']) { background: var(--warning); color: var(--on-warning); }
.ui-badge:where([data-tone='danger']) { background: var(--danger); color: var(--on-danger); }
`,
    render: ({ p, ctx }) => (
      <span className="ui-badge" data-tone={p.tone} {...ctx.edit('text')}>
        {p.text}
      </span>
    ),
  }),

  avatar: defineWidget({
    label: 'Avatar',
    category: 'Data display',
    icon: CircleUser,
    styles: ['color', 'fontSize', 'fontWeight', 'letterSpacing', 'box', 'marginTop', 'marginBottom'],
    fields: {
      name: { kind: 'text', label: 'Name', default: 'Ines Okafor', max: 80, hint: 'Its initials show when there is no picture.' },
      image: { kind: 'url', label: 'Picture', default: '', use: 'image' },
      size: { kind: 'number', label: 'Size', default: 52, min: 24, max: 240, step: 4, unit: 'px' },
    },
    vars: (props) => ({ '--avatar': `${props.size}px` }),
    css: `.ui-avatar { flex: none; display: grid; place-items: center; width: var(--avatar); height: var(--avatar); overflow: hidden; font-size: calc(var(--avatar) * 0.36); font-weight: 600; line-height: 1; background: var(--accent); color: var(--on-accent); border-radius: 50%; }
.ui-avatar > img { width: 100%; height: 100%; object-fit: cover; }
`,
    render: ({ p }) => {
      const image = safeUrl(p.image, 'image');
      // "Ines Okafor" → "IO"
      const initials = p.name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => [...word][0].toUpperCase()).join('');
      return (
        <span className="ui-avatar" role="img" aria-label={p.name}>
          {image ? <img src={image} alt="" /> : initials}
        </span>
      );
    },
  }),

  // One number with its name and how it changed.
  stat: defineWidget({
    label: 'Stat',
    category: 'Data display',
    icon: TrendingUp,
    styles: ['text', 'align', 'box', 'size'],
    parts: { text: '.ui-stat-value' },
    fields: {
      label: { kind: 'text', label: 'Label', default: 'New members' },
      value: { kind: 'text', label: 'Value', default: '1,284', max: 40 },
      change: { kind: 'text', label: 'Change', default: '12% more than in May', max: 80 },
      trend: { kind: 'choice', label: 'Direction', default: 'up', options: { up: 'Up', down: 'Down', none: 'No arrow' } },
      good: { kind: 'toggle', label: 'The change is good', default: true },
    },
    css: `.ui-stat { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: var(--align, start); gap: 0.3em; min-width: 0; }
.ui-stat-label { font-size: 0.92em; color: var(--muted); }
.ui-stat-value { font-family: var(--font-heading); font-size: calc(var(--heading-scale) * 2.1rem); font-weight: var(--heading-weight); letter-spacing: var(--heading-spacing); line-height: 1.1; }
.ui-stat-change { display: flex; align-items: center; gap: 0.4em; padding: 0.15em 0.6em; font-size: 0.85em; background: var(--success); color: var(--on-success); border-radius: var(--radius-sm); }
.ui-stat-change:where([data-bad]) { background: var(--danger); color: var(--on-danger); }
`,
    render: ({ p, ctx }) => (
      <div className="ui-stat">
        <p className="ui-stat-label" {...ctx.edit('label')}>
          {p.label}
        </p>
        <p className="ui-stat-value" {...ctx.edit('value')}>
          {p.value}
        </p>
        {p.change && (
          <p className="ui-stat-change" data-bad={!p.good || undefined}>
            {p.trend !== 'none' && icon(p.trend === 'up' ? 'trending-up' : 'trending-down', '1.1em')}
            {p.change}
          </p>
        )}
      </div>
    ),
  }),

  table: defineWidget({
    label: 'Table',
    category: 'Data display',
    icon: Table,
    styles: ['text', 'align', 'box', 'size'],
    fields: {
      caption: { kind: 'text', label: 'Title', default: 'Open orders', max: 160 },
      rows: { kind: 'text', label: 'Rows', default: 'Order | Customer | Total\n#1042 | Ines Okafor | €84.00\n#1041 | Tomás Reyes | €132.50\n#1040 | Mei Tanaka | €27.90', long: true, hint: 'One row per line, with | between the cells. The first line holds the column names.' },
    },
    css: `/* Wide tables scroll sideways instead of breaking the page, and their words stay whole. */
.ui-table { overflow-x: auto; overflow-wrap: normal; text-align: left; }
.ui-table table { width: 100%; border-collapse: collapse; font-size: 0.95em; }
.ui-table caption { padding: 1em 1.1em 0.4em; font-weight: 600; text-align: inherit; }
.ui-table th, .ui-table td { padding: 0.8em 1.1em; font-variant-numeric: tabular-nums; }
.ui-table th { padding-inline: calc(1.1em / 0.9); font-size: 0.9em; font-weight: 600; color: var(--muted); white-space: nowrap; }
.ui-table tbody tr { border-top: max(1px, var(--border-width) / 2) solid var(--border); }
`,
    render: ({ p }) => {
      const [head = [], ...body] = lines(p.rows).map((row) => row.split('|').map((cell) => cell.trim()));
      return (
        <div className="ui-table ui-surface ui-wide" role="region" aria-label={p.caption || 'Table'} tabIndex={0}>
          <table>
            {p.caption && <caption>{p.caption}</caption>}
            <thead>
              <tr>
                {head.map((cell, at) => (
                  <th key={at} scope="col">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {body.map((row, at) => (
                <tr key={at}>
                  {/* Every row gets as many cells as there are columns. */}
                  {head.map((_, column) => (
                    <td key={column}>{row[column]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    },
  }),

  timeline: defineWidget({
    label: 'Timeline',
    category: 'Data display',
    icon: GitCommitVertical,
    styles: ['text', 'box', 'gap', 'size'],
    fields: {
      entries: {
        kind: 'items',
        label: 'Entries',
        noun: 'entry',
        fields: {
          when: { kind: 'text', label: 'When', default: 'Today', max: 60 },
          title: { kind: 'text', label: 'Title', default: 'What happened' },
          text: { kind: 'text', label: 'Text', default: '', long: true, max: 1000 },
        },
        default: [
          { when: 'March', title: 'First sketch', text: 'Three people and a paper notebook.' },
          { when: 'June', title: 'Open beta', text: 'Forty teams tried it for a month.' },
          { when: 'October', title: 'Launch', text: 'Everyone can use it.' },
        ],
      },
    },
    css: `.ui-timeline { display: flex; flex-direction: column; gap: calc(var(--space) * 24px); text-align: left; }
.ui-timeline-entry { position: relative; padding-left: 32px; }
/* The dot, and the line down to the next one. */
.ui-timeline-entry::before { content: ''; position: absolute; top: 0.45em; left: 2px; width: 12px; height: 12px; border-radius: 50%; background: var(--primary); }
.ui-timeline-entry:not(:last-child)::after { content: ''; position: absolute; top: calc(0.45em + 18px); bottom: calc(var(--space) * -24px); left: 7px; width: 2px; background: var(--border); }
.ui-timeline-when { font-size: 0.875em; color: var(--muted); }
.ui-timeline-title { font-weight: 600; }
`,
    render: ({ p }) => (
      <ol className="ui-timeline ui-wide">
        {p.entries.map((entry, at) => (
          <li key={at} className="ui-timeline-entry">
            <p className="ui-timeline-when">{entry.when}</p>
            <p className="ui-timeline-title">{entry.title}</p>
            {entry.text && <p>{entry.text}</p>}
          </li>
        ))}
      </ol>
    ),
  }),

  rating: defineWidget({
    label: 'Rating',
    category: 'Data display',
    icon: Star,
    styles: ['text', 'align', 'size'],
    fields: {
      value: { kind: 'number', label: 'Stars', default: 4.5, min: 0, max: 5, step: 0.5 },
      text: { kind: 'text', label: 'Text', default: '4.5 from 213 reviews', max: 120 },
    },
    css: `.ui-rating { display: flex; flex-wrap: wrap; align-items: center; justify-content: var(--align, start); gap: 0.3em 0.7em; }
.ui-rating-stars { position: relative; display: flex; color: var(--link); }
.ui-rating-stars .ui-svg { display: block; fill: color-mix(in srgb, currentColor 14%, transparent); }
/* A second row of filled stars lies on top, cut off at the value. */
.ui-rating-filled { position: absolute; inset: 0 auto 0 0; display: flex; overflow: hidden; }
.ui-rating-star { flex: none; }
.ui-rating-filled .ui-svg { fill: currentColor; }
`,
    render: ({ p, ctx }) => {
      const stars = Array.from({ length: 5 }, (_, at) => <span key={at} className="ui-rating-star">{icon('star')}</span>);
      return (
        <div className="ui-rating">
          <span className="ui-rating-stars" role="img" aria-label={`${p.value} out of 5 stars`}>
            {stars}
            <span className="ui-rating-filled" style={{ width: `${p.value * 20}%` }}>
              {stars}
            </span>
          </span>
          {p.text && <span {...ctx.edit('text')}>{p.text}</span>}
        </div>
      );
    },
  }),

  // One series, so one colour and no legend. Each bar shows its value, so there is no axis.
  chart: defineWidget({
    label: 'Bar chart',
    category: 'Data display',
    icon: ChartColumn,
    styles: ['text', 'align', 'box', 'size'],
    fields: {
      title: { kind: 'text', label: 'Title', default: 'Orders per day', max: 160 },
      bars: {
        kind: 'items',
        label: 'Bars',
        noun: 'bar',
        fields: { label: { kind: 'text', label: 'Label', default: 'New', max: 40 }, value: { kind: 'number', label: 'Value', default: 10, min: 0, max: 1_000_000_000, step: 'any' } },
        default: [
          { label: 'Mon', value: 24 },
          { label: 'Tue', value: 31 },
          { label: 'Wed', value: 28 },
          { label: 'Thu', value: 46 },
          { label: 'Fri', value: 58 },
          { label: 'Sat', value: 39 },
        ],
      },
      unit: { kind: 'text', label: 'Unit', default: '', max: 12, hint: 'Shown after each value, for example % or km.' },
    },
    css: `.ui-chart { display: flex; flex-direction: column; gap: calc(var(--space) * 14px); text-align: left; }
.ui-chart-title { font-weight: 600; }
/* The same goes for many bars or long labels. */
.ui-chart-bars { display: flex; gap: 6px; overflow-x: auto; overflow-wrap: normal; }
.ui-chart-item { flex: 1 1 0; display: flex; flex-direction: column; min-width: min-content; text-align: center; }
.ui-chart-column { order: -1; min-width: 38px; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; height: 200px; border-bottom: 1px solid var(--border); }
.ui-chart-value { font-size: 0.82em; line-height: 24px; font-variant-numeric: tabular-nums; }
.ui-chart-bar { width: min(24px, 70%); min-height: 1px; border-radius: 4px 4px 0 0; background: var(--primary); }
.ui-chart-label { padding-top: 6px; font-size: 0.82em; color: var(--muted); }
`,
    render: ({ p }) => {
      // The tallest bar fills the chart, less the 24 pixels that its value needs.
      const highest = Math.max(1, ...p.bars.map((bar) => bar.value));
      return (
        <figure className="ui-chart ui-wide">
          {p.title && <figcaption className="ui-chart-title">{p.title}</figcaption>}
          <ul className="ui-chart-bars">
            {p.bars.map((bar, at) => (
              <li key={at} className="ui-chart-item">
                <span className="ui-chart-label">{bar.label}</span>
                <span className="ui-chart-column">
                  <span className="ui-chart-value">{`${bar.value.toLocaleString('en')}${p.unit}`}</span>
                  <span className="ui-chart-bar" style={{ height: `calc((100% - 24px) * ${+(bar.value / highest).toFixed(4)})` }} />
                </span>
              </li>
            ))}
          </ul>
        </figure>
      );
    },
  }),
};
