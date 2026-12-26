/*
 * What: the Material Design theme.
 * Why:  the familiar look of Android and Google apps (Material 3).
 * How:  tonal purple surfaces, pill buttons, filled text fields and shadows that show height.
 * Connected files: themes/theme.ts (explains the tokens), themes/index.ts (registers it).
 * Imports: Theme, the type it must follow.
 */
import type { Theme } from './theme.ts';

export const material: Theme = {
  name: 'Material Design',
  description: 'Tonal surfaces, pill buttons, clear elevation',
  scheme: 'light',
  fonts: ['Roboto:wght@400;500;700', 'Roboto+Mono:wght@400'],
  tokens: {
    // The Material 3 baseline palette
    bg: '#fef7ff',
    bgImage: 'none',
    surface: '#f7f2fa',
    soft: '#ece6f0',
    text: '#1d1b20',
    muted: '#49454f',
    link: '#6750a4',
    border: '#cac4d0',
    band: '#4f378b',
    onBand: '#ffffff',
    field: '#e6e0e9',
    fieldText: '#1d1b20',
    fieldBorder: '#49454f',
    primary: '#6750a4',
    onPrimary: '#ffffff',
    accent: '#e8def8',
    onAccent: '#1d192b',
    focus: '#625b71',
    // Message containers
    info: '#d9e6ff',
    onInfo: '#0b3068',
    success: '#d6f3d9',
    onSuccess: '#10401d',
    warning: '#ffe9c4',
    onWarning: '#4a2f00',
    danger: '#f9dedc',
    onDanger: '#8c1d18',
    // Roboto; large headings stay regular
    fontBody: "'Roboto', system-ui, sans-serif",
    fontHeading: "'Roboto', system-ui, sans-serif",
    fontMono: "'Roboto Mono', Consolas, monospace",
    textSize: '16px',
    lineHeight: '1.5',
    headingWeight: '400',
    headingScale: '1',
    headingSpacing: '-0.005em',
    headingCase: 'none',
    buttonWeight: '500',
    buttonSpacing: '0.01em',
    buttonCase: 'none',
    // Elevation levels 1 to 3
    borderWidth: '1px',
    radiusSm: '4px',
    radiusMd: '4px 4px 0 0',
    radiusLg: '12px',
    radiusButton: '999px',
    shadowSm: '0 1px 2px rgba(0, 0, 0, 0.3), 0 1px 3px 1px rgba(0, 0, 0, 0.15)',
    shadowMd: '0 1px 2px rgba(0, 0, 0, 0.22), 0 1px 3px 1px rgba(0, 0, 0, 0.1)',
    shadowLg: '0 4px 4px rgba(0, 0, 0, 0.3), 0 8px 12px 6px rgba(0, 0, 0, 0.15)',
    shadowField: 'none',
    shadowButton: 'none',
    shadowHover: '0 1px 2px rgba(0, 0, 0, 0.3), 0 1px 3px 1px rgba(0, 0, 0, 0.15)',
    shadowPress: 'none',
    blur: 'none',
    space: '1',
    speed: '200ms',
    moveHover: 'none',
    movePress: 'none',
  },
  css: `
  /* Cards are told apart by tone and height, not by a line. */
  .ui-surface { border-color: transparent; }
  /* Filled text field: one line at the bottom that turns into the main colour. */
  .ui-control { border-width: 0 0 1px; padding-block: 0.95em; }
  .ui-control:focus { border-color: var(--primary); box-shadow: inset 0 -1px 0 var(--primary); }
  /* A see-through layer shows that the pointer is over a button. */
  .ui-button:hover { background-image: linear-gradient(rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.1)); }
  .ui-button:where([data-variant='outline'], [data-variant='ghost'], [data-variant='secondary']):hover {
    background-image: linear-gradient(rgba(103, 80, 164, 0.1), rgba(103, 80, 164, 0.1));
    box-shadow: none;
  }
`,
};
