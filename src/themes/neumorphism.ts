/*
 * What: the Neumorphism theme.
 * Why:  soft shapes that seem pressed out of the page, for calm apps and controls.
 * How:  everything has the page colour; a dark and a light shadow give it shape. Text is darker
 *       than usual for this style, so that it stays readable.
 * Connected files: themes/theme.ts (explains the tokens), themes/index.ts (registers it).
 * Imports: Theme, the type it must follow.
 */
import type { Theme } from './theme.ts';

export const neumorphism: Theme = {
  name: 'Neumorphism',
  description: 'Soft shapes pressed out of one color',
  scheme: 'light',
  fonts: ['Lexend:wght@300;400;500;600'],
  tokens: {
    // One blue-grey for page, cards and inputs
    bg: '#e5eaf2',
    bgImage: 'none',
    surface: '#e5eaf2',
    soft: '#dae1ec',
    text: '#2b3546',
    muted: '#505c73',
    link: '#2e4cc0',
    border: '#c6cfdd',
    band: '#3451c6',
    onBand: '#ffffff',
    field: '#e5eaf2',
    fieldText: '#2b3546',
    fieldBorder: '#7b869a',
    primary: '#3451c6',
    onPrimary: '#ffffff',
    accent: '#e5eaf2',
    onAccent: '#2e4cc0',
    focus: '#3451c6',
    info: '#d5e2fa',
    onInfo: '#1d448f',
    success: '#d3ebdd',
    onSuccess: '#19573a',
    warning: '#f3e6cb',
    onWarning: '#6c4708',
    danger: '#f4d9db',
    onDanger: '#97202c',
    fontBody: "'Lexend', system-ui, sans-serif",
    fontHeading: "'Lexend', system-ui, sans-serif",
    fontMono: 'ui-monospace, Consolas, monospace',
    textSize: '16px',
    lineHeight: '1.65',
    headingWeight: '500',
    headingScale: '0.96',
    headingSpacing: '-0.025em',
    headingCase: 'none',
    buttonWeight: '500',
    buttonSpacing: '0',
    buttonCase: 'none',
    // Light comes from the top left. Raised parts have shadows outside, inputs inside.
    borderWidth: '1px',
    radiusSm: '8px',
    radiusMd: '14px',
    radiusLg: '26px',
    radiusButton: '14px',
    shadowSm: '3px 3px 7px #bcc5d3, -3px -3px 7px #ffffff',
    shadowMd: '9px 9px 20px #bcc5d3, -9px -9px 20px #ffffff',
    shadowLg: '18px 18px 44px #aeb8c8, -12px -12px 32px #ffffff',
    shadowField: 'inset 4px 4px 9px #bcc5d3, inset -4px -4px 9px #ffffff',
    shadowButton: '5px 5px 12px #bcc5d3, -5px -5px 12px #ffffff',
    shadowHover: '7px 7px 16px #b3bdcc, -7px -7px 16px #ffffff',
    shadowPress: 'inset 4px 4px 9px rgba(43, 53, 70, 0.28), inset -3px -3px 8px rgba(255, 255, 255, 0.4)',
    blur: 'none',
    space: '1.1',
    speed: '180ms',
    moveHover: 'none',
    movePress: 'none',
  },
  css: `
  /* Shadows alone shape the cards. */
  .ui-surface { border-color: transparent; }
  /* These have the colour of the page, so a shadow has to show where they are. */
  .ui-badge:where([data-tone='accent']), .ui-icon:where([data-tile]), .ui-avatar { box-shadow: var(--shadow-sm); }
  .ui-button:where([data-variant='outline']) { box-shadow: var(--shadow-field); border-color: transparent; }
  /* White glow would look wrong on the strong colour. */
  .ui-section:where([data-tone='band']), .ui-card:where([data-tone='band']) { --shadow-sm: 0 2px 6px rgba(20, 30, 80, 0.35); --shadow-button: 0 6px 16px rgba(20, 30, 80, 0.35); --shadow-hover: 0 8px 22px rgba(20, 30, 80, 0.45); }
  :where([data-tone='band']) .ui-button:where([data-variant='outline']) { box-shadow: none; border-color: currentColor; }
  .ui-section:where([data-tone='band']) .ui-surface { --shadow-md: 0 14px 36px rgba(20, 30, 80, 0.3); }
`,
};
