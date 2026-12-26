/*
 * What: the Editorial Design theme.
 * Why:  reads like a printed magazine, for articles, studios and restaurants.
 * How:  warm paper, a high-contrast serif, ruled lines instead of boxes and square corners.
 * Connected files: themes/theme.ts (explains the tokens), themes/index.ts (registers it).
 * Imports: Theme, the type it must follow.
 */
import type { Theme } from './theme.ts';

export const editorial: Theme = {
  name: 'Editorial Design',
  description: 'Printed-page serif, paper tones, ruled lines',
  scheme: 'light',
  fonts: ['Playfair+Display:ital,wght@0,500;0,600;1,500', 'Source+Serif+4:wght@400;600', 'Libre+Franklin:wght@500;600'],
  tokens: {
    // Paper, ink and one brick red
    bg: '#faf7f0',
    bgImage: 'none',
    surface: '#faf7f0',
    soft: '#efe9dc',
    text: '#1d1a16',
    muted: '#625a4e',
    link: '#98291c',
    border: '#cfc6b4',
    band: '#1d1a16',
    onBand: '#faf7f0',
    field: '#faf7f0',
    fieldText: '#1d1a16',
    fieldBorder: '#1d1a16',
    primary: '#1d1a16',
    onPrimary: '#faf7f0',
    accent: '#98291c',
    onAccent: '#ffffff',
    focus: '#98291c',
    info: '#e3e8ea',
    onInfo: '#22434f',
    success: '#e2e8d8',
    onSuccess: '#34491d',
    warning: '#f3e4c0',
    onWarning: '#664305',
    danger: '#f3dcd4',
    onDanger: '#8a2216',
    // Serif for reading, a small sans for labels and buttons
    fontBody: "'Source Serif 4', Georgia, serif",
    fontHeading: "'Playfair Display', Georgia, serif",
    fontMono: 'ui-monospace, Consolas, monospace',
    textSize: '18px',
    lineHeight: '1.7',
    headingWeight: '500',
    headingScale: '1.12',
    headingSpacing: '-0.02em',
    headingCase: 'none',
    buttonWeight: '600',
    buttonSpacing: '0.08em',
    buttonCase: 'uppercase',
    // Nothing floats and nothing is round
    borderWidth: '1px',
    radiusSm: '0px',
    radiusMd: '0px',
    radiusLg: '0px',
    radiusButton: '0px',
    shadowSm: 'none',
    shadowMd: 'none',
    shadowLg: '0 24px 60px rgba(29, 26, 22, 0.25)',
    shadowField: 'none',
    shadowButton: 'none',
    shadowHover: 'none',
    shadowPress: 'none',
    blur: 'none',
    space: '1.15',
    speed: '180ms',
    moveHover: 'none',
    movePress: 'none',
  },
  css: `
  /* Small sans capitals for everything that is not reading text. */
  .ui-button, .ui-label, .ui-badge, .ui-navbar-link, .ui-tabs-tab, .ui-breadcrumbs, .ui-menu-title, .ui-stat-label, .ui-timeline-when, .ui-table th {
    font-family: 'Libre Franklin', system-ui, sans-serif;
  }
  .ui-button { font-size: 0.78em; }
  .ui-button:hover { background: var(--link); border-color: var(--link); color: var(--on-primary); }
  /* Cards are columns under a thick rule. On the plain page their text lines up with it. */
  .ui-card { border-width: 2px 0 0; border-color: var(--text); }
  .ui-section:where([data-tone='plain']) .ui-card:where([data-tone='plain']) { padding-inline: 0; }
  /* Text fields are a line to write on. */
  .ui-control { border-width: 0 0 1px; padding-inline: 0.6em; }
  .ui-quote-text { font-family: var(--font-heading); font-style: italic; }
  /* The first paragraph of an article starts with a large initial. */
  .ui-section:where([data-as='article']) > .ui-text:first-of-type::first-letter {
    float: left;
    padding: 0.08em 0.1em 0 0;
    font: 500 3.6em/0.8 var(--font-heading);
    color: var(--link);
  }
`,
};
