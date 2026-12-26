/*
 * What: the navigation widgets: Navbar, Tabs (with its Tab panels), Breadcrumbs, Menu,
 *       Dropdown and Steps.
 * Why:  visitors need to move around a page and see where they are.
 * How:  lists of links with the roles that screen readers expect. runtime/page.js switches tabs
 *       and opens the small-screen menu; a dropdown opens by itself, because it is a <details>.
 * Connected files: widgets/define.ts (the contract), widgets/index.ts (registers them),
 *       runtime/page.js (behaviour).
 * Imports:
 *   - lucide icons: pictures for the palette
 *   - common helpers: link attributes and fields, splitting text into lines
 *   - defineWidget: declares a widget
 *   - icon: draws small icons
 */
import { ChevronsRight, FolderOpen, ListEnd, Menu, Milestone, PanelTopOpen, SquareMenu } from 'lucide-react';
import { linkItem, linkProps, lines } from './common.ts';
import { defineWidget } from './define.ts';
import { icon } from './icons.tsx';

export const navigation = {
  // The bar at the top of a page. On mobile the links move behind a menu button.
  navbar: defineWidget({
    label: 'Navbar',
    category: 'Navigation',
    icon: Menu,
    styles: ['text', 'box', 'size'],
    fields: {
      brand: { kind: 'text', label: 'Name', default: 'Your brand', max: 60 },
      brandIcon: { kind: 'icon', label: 'Icon', default: '' },
      brandHref: { kind: 'url', label: 'Name link', default: '#', use: 'link', hint: 'Usually the start page. # goes to the top.' },
      links: {
        kind: 'items',
        label: 'Links',
        noun: 'link',
        fields: linkItem,
        default: [
          { label: 'Features', href: '#features' },
          { label: 'Prices', href: '#prices' },
          { label: 'Contact', href: '#contact' },
        ],
      },
      button: { kind: 'text', label: 'Button', default: 'Get started', max: 40, hint: 'Leave empty for no button.' },
      buttonHref: { kind: 'url', label: 'Button link', default: '#', use: 'link' },
      sticky: { kind: 'toggle', label: 'Stay at the top while scrolling', default: true },
    },
    behaviors: () => ['menu'],
    needs: ['button'],
    css: `.ui-navbar {
  grid-column: full;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 24px;
  width: 100%;
  /* The bar is as wide as the page; its content lines up with the sections. */
  padding: 12px max(var(--gutter), (100% - var(--content)) / 2);
  border-width: 0 0 var(--border-width);
  border-radius: 0;
  box-shadow: none;
}
.ui-navbar:where([data-sticky]) { position: sticky; top: 0; z-index: 30; }
/* A link to a section stops below the bar, not behind it. */
:root:has(.ui-navbar[data-sticky]) { scroll-padding-top: 88px; }
.ui-navbar-brand { display: flex; align-items: center; gap: 0.5em; font-family: var(--font-heading); font-size: 1.2em; font-weight: var(--heading-weight); color: inherit; text-decoration: none; }
.ui-navbar-menu { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 26px; }
.ui-navbar-link { padding-block: 6px; color: inherit; text-decoration: none; }
.ui-navbar-link:hover { text-decoration: underline; text-underline-offset: 0.3em; }
.ui-navbar-button { display: none; place-items: center; width: 44px; height: 44px; padding: 0; background: none; border-radius: var(--radius-sm); cursor: pointer; }
@media (max-width: 600px) {
  .ui-navbar-button { display: grid; }
  .ui-navbar-menu { flex-direction: column; align-items: stretch; width: 100%; padding-block: 8px 12px; }
  .ui-navbar-menu > .ui-button { width: 100%; }
  .ui-navbar-button[aria-expanded='false'] + .ui-navbar-menu { display: none; }
}
`,
    render: ({ p, name, ctx }) => (
      <header className="ui-navbar ui-surface" data-sticky={p.sticky || undefined}>
        <a className="ui-navbar-brand" {...linkProps(p.brandHref)}>
          {icon(p.brandIcon)}
          <span {...ctx.edit('brand')}>{p.brand}</span>
        </a>
        <button className="ui-navbar-button" type="button" aria-expanded="false" aria-controls={`${name}-menu`}>
          {icon('menu')}
          <span className="ui-hidden">Menu</span>
        </button>
        <nav className="ui-navbar-menu" id={`${name}-menu`} aria-label="Main">
          {p.links.map((link, at) => (
            <a key={at} className="ui-navbar-link" {...linkProps(link.href)}>
              {link.label}
            </a>
          ))}
          {p.button && (
            <a className="ui-button" data-variant="primary" data-size="small" {...linkProps(p.buttonHref)}>
              {p.button}
            </a>
          )}
        </nav>
      </header>
    ),
  }),

  // Tabs hold Tab widgets only. Each Tab is one panel, and its label becomes a button.
  tabs: defineWidget({
    label: 'Tabs',
    category: 'Navigation',
    icon: FolderOpen,
    accepts: ['tab'],
    styles: ['text', 'align', 'box', 'gap', 'size'],
    start: [['tab', { label: 'First' }, [['text']]], ['tab', { label: 'Second' }, [['text', { text: 'Each tab has its own content.' }]]]],
    fields: { label: { kind: 'text', label: 'Name', default: 'Sections', hint: 'Only screen readers read this.' } },
    behaviors: () => ['tabs'],
    css: `.ui-tabs { display: flex; flex-direction: column; gap: calc(var(--space) * 18px); }
.ui-tabs-list { display: flex; gap: 4px; overflow-x: auto; border-bottom: max(1px, var(--border-width)) solid var(--border); }
.ui-tabs-tab {
  flex: none;
  min-height: 44px;
  padding: 0.5em 1.1em;
  color: var(--muted);
  background: none;
  border-bottom: 3px solid transparent;
  cursor: pointer;
}
.ui-tabs-tab:hover { color: var(--text); }
.ui-tabs-tab[aria-selected='true'] { color: var(--link); border-color: var(--link); font-weight: 600; }
.ui-tabs-tab:focus-visible { outline-offset: -4px; }
`,
    render: ({ p, node, ctx, children }) => (
      <div className="ui-tabs ui-wide">
        <div className="ui-tabs-list" role="tablist" aria-label={p.label}>
          {node.children.map((tab) => {
            const open = ctx.isOpenTab(tab, node);
            const panel = ctx.nameOf(tab.id);
            return (
              <button key={tab.id} className="ui-tabs-tab" type="button" role="tab" id={`${panel}-button`} aria-controls={panel} aria-selected={open} tabIndex={open ? 0 : -1} data-tab-of={ctx.editing ? tab.id : undefined}>
                {String(tab.props.label)}
              </button>
            );
          })}
        </div>
        {children}
      </div>
    ),
  }),

  tab: defineWidget({
    label: 'Tab',
    icon: PanelTopOpen,
    accepts: true,
    parents: ['tabs'],
    styles: ['text', 'align', 'box', 'gap'],
    fields: { label: { kind: 'text', label: 'Label', default: 'New tab', max: 60 } },
    css: `.ui-tab { display: flex; flex-direction: column; gap: calc(var(--space) * 16px); }
`,
    render: ({ name, node, parent, ctx, children }) => (
      <div className="ui-tab" role="tabpanel" id={name} aria-labelledby={`${name}-button`} tabIndex={0} hidden={!parent || !ctx.isOpenTab(node, parent)}>
        {children}
      </div>
    ),
  }),

  breadcrumbs: defineWidget({
    label: 'Breadcrumbs',
    category: 'Navigation',
    icon: ChevronsRight,
    styles: ['text', 'align', 'box', 'size'],
    fields: {
      links: {
        kind: 'items',
        label: 'Pages, from the start page to this one',
        noun: 'page',
        fields: linkItem,
        default: [
          { label: 'Home', href: '#' },
          { label: 'Guides', href: '#guides' },
          { label: 'This page', href: '' },
        ],
      },
    },
    css: `.ui-breadcrumbs { font-size: 0.9em; }
.ui-breadcrumbs ol { display: flex; flex-wrap: wrap; justify-content: var(--align, start); gap: 4px 8px; }
.ui-breadcrumbs li { display: flex; align-items: center; gap: 8px; color: var(--muted); }
.ui-breadcrumbs a { color: var(--link); }
`,
    render: ({ p }) => (
      <nav className="ui-breadcrumbs" aria-label="Breadcrumbs">
        <ol>
          {p.links.map((link, at) => {
            // The last entry is the page you are on, so it is not a link.
            const last = at === p.links.length - 1;
            return (
              <li key={at}>
                {last ? <span aria-current="page">{link.label}</span> : <a {...linkProps(link.href)}>{link.label}</a>}
                {!last && icon('chevron-right', '1em')}
              </li>
            );
          })}
        </ol>
      </nav>
    ),
  }),

  // A list of links, for a side bar or a footer.
  menu: defineWidget({
    label: 'Menu',
    category: 'Navigation',
    icon: SquareMenu,
    styles: ['text', 'align', 'box', 'gap', 'size'],
    parts: { gap: '.ui-menu-list' },
    fields: {
      title: { kind: 'text', label: 'Title', default: 'Menu', max: 60 },
      links: {
        kind: 'items',
        label: 'Links',
        noun: 'link',
        fields: { ...linkItem, icon: { kind: 'icon', label: 'Icon', default: '' } },
        default: [
          { label: 'Overview', href: '#', icon: 'house' },
          { label: 'Reports', href: '#reports', icon: 'chart-column' },
          { label: 'Settings', href: '#settings', icon: 'settings' },
        ],
      },
      current: { kind: 'number', label: 'Current page', default: 0, min: 0, max: 60, hint: 'The number of the link to highlight, or 0 for none.' },
      inline: { kind: 'toggle', label: 'Next to each other', default: false },
    },
    css: `.ui-menu { display: flex; flex-direction: column; gap: calc(var(--space) * 10px); min-width: 0; }
.ui-menu-title { font-weight: 600; }
.ui-menu-list { display: flex; flex-direction: column; gap: 2px; }
.ui-menu:where([data-inline]) .ui-menu-list { flex-flow: row wrap; justify-content: var(--align, start); gap: 4px 20px; }
.ui-menu-link { display: inline-flex; align-items: center; gap: 0.6em; padding-block: 6px; color: var(--muted); text-decoration: none; }
.ui-menu-link:hover { color: var(--link); text-decoration: underline; text-underline-offset: 0.3em; }
.ui-menu-link[aria-current] { color: var(--link); font-weight: 600; }
`,
    render: ({ p }) => (
      <nav className="ui-menu" data-inline={p.inline || undefined} aria-label={p.title || 'Menu'}>
        {p.title && <p className="ui-menu-title">{p.title}</p>}
        <ul className="ui-menu-list">
          {p.links.map((link, at) => (
            <li key={at}>
              <a className="ui-menu-link" {...linkProps(link.href)} aria-current={at + 1 === p.current ? 'page' : undefined}>
                {icon(link.icon)}
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    ),
  }),

  // A button that opens a list of links.
  dropdown: defineWidget({
    label: 'Dropdown',
    category: 'Navigation',
    icon: ListEnd,
    styles: ['text', 'align', 'box', 'size'],
    parts: { text: '.ui-button', align: '.ui-button', box: '.ui-button' },
    fields: {
      label: { kind: 'text', label: 'Label', default: 'More', max: 60 },
      variant: { kind: 'choice', label: 'Look', default: 'outline', options: { primary: 'Main', secondary: 'Second', outline: 'Outline', ghost: 'Text only' } },
      side: { kind: 'choice', label: 'Open towards', default: 'right', options: { right: 'The right', left: 'The left' } },
      links: {
        kind: 'items',
        label: 'Links',
        noun: 'link',
        fields: linkItem,
        default: [
          { label: 'Documentation', href: '#docs' },
          { label: 'Support', href: '#support' },
        ],
      },
    },
    behaviors: () => ['dropdown'],
    needs: ['button'],
    css: `.ui-dropdown { position: relative; width: fit-content; }
.ui-dropdown > .ui-button { width: 100%; list-style: none; }
.ui-dropdown > .ui-button::-webkit-details-marker { display: none; }
.ui-dropdown > .ui-button > .ui-svg { transition: rotate var(--speed); }
.ui-dropdown[open] > .ui-button > .ui-svg { rotate: 180deg; }
.ui-dropdown-menu { position: absolute; top: calc(100% + 8px); left: 0; z-index: 20; min-width: 200px; padding: 8px; box-shadow: var(--shadow-lg); text-align: left; }
.ui-dropdown:where([data-side='left']) > .ui-dropdown-menu { left: auto; right: 0; }
.ui-dropdown-link { display: block; padding: 9px 12px; color: inherit; text-decoration: none; border-radius: var(--radius-sm); }
.ui-dropdown-link:hover { background: var(--soft); color: var(--link); }
`,
    render: ({ p, ctx }) => (
      <details className="ui-dropdown" data-side={p.side}>
        <summary className="ui-button" data-variant={p.variant} data-size="medium">
          <span {...ctx.edit('label')}>{p.label}</span>
          {icon('chevron-down', '1.1em')}
        </summary>
        <ul className="ui-dropdown-menu ui-surface">
          {p.links.map((link, at) => (
            <li key={at}>
              <a className="ui-dropdown-link" {...linkProps(link.href)}>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </details>
    ),
  }),

  // Shows how far someone is in a process.
  steps: defineWidget({
    label: 'Steps',
    category: 'Navigation',
    icon: Milestone,
    styles: ['text', 'align', 'box', 'gap', 'size'],
    fields: {
      steps: { kind: 'text', label: 'Steps, one per line', default: 'Details\nPayment\nConfirm', long: true },
      current: { kind: 'number', label: 'Current step', default: 2, min: 1, max: 60 },
    },
    css: `.ui-steps { display: flex; flex-wrap: wrap; justify-content: var(--align, start); gap: calc(var(--space) * 12px) calc(var(--space) * 24px); }
.ui-steps-step { display: flex; align-items: center; gap: 0.6em; color: var(--muted); }
.ui-steps-step[aria-current] { color: inherit; font-weight: 600; }
.ui-steps-number { flex: none; display: grid; place-items: center; width: 2em; height: 2em; font-size: 0.9em; border: max(1px, var(--border-width)) solid var(--field-border); border-radius: 50%; }
.ui-steps-step:where([data-done], [aria-current]) > .ui-steps-number { background: var(--primary); border-color: var(--primary); color: var(--on-primary); }
`,
    render: ({ p }) => (
      <ol className="ui-steps ui-wide">
        {lines(p.steps).map((step, at) => {
          const done = at + 1 < p.current;
          return (
            <li key={at} className="ui-steps-step" data-done={done || undefined} aria-current={at + 1 === p.current ? 'step' : undefined}>
              <span className="ui-steps-number">{done ? icon('check', '1em') : at + 1}</span>
              {step}
              {done && <span className="ui-hidden">(done)</span>}
            </li>
          );
        })}
      </ol>
    ),
  }),
};
