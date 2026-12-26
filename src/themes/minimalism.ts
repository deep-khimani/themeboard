/*
 * What: the Minimalism theme.
 * Why:  the quiet default that suits any content: space, thin lines, one ink colour.
 * How:  fills in the tokens; the extra CSS only removes decoration.
 * Connected files: themes/theme.ts (explains the tokens), themes/index.ts (registers it).
 * Imports: Theme, the type it must follow.
 */
import type { Theme } from './theme.ts';

export const minimalism: Theme = {
  name: 'Minimalism',
  description: 'White space, hairlines and one ink color',
  scheme: 'light',
  fonts: ['Instrument+Sans:wght@400;500;600'],
  tokens: {
    // White page, black ink, warm greys
    bg: '#ffffff',
    bgImage: 'none',
    surface: '#ffffff',
    soft: '#f5f5f3',
    text: '#171717',
    muted: '#626260',
    link: '#171717',
    border: '#e4e4e1',
    band: '#171717',
    onBand: '#ffffff',
    field: '#ffffff',
    fieldText: '#171717',
    fieldBorder: '#8c8c88',
    primary: '#171717',
    onPrimary: '#ffffff',
    accent: '#ecece9',
    onAccent: '#171717',
    focus: '#2563eb',
    // Messages stay pale
    info: '#eef4ff',
    onInfo: '#1d4a9c',
    success: '#edf7ef',
    onSuccess: '#1c5f33',
    warning: '#fdf5e3',
    onWarning: '#7a4b05',
    danger: '#fdefee',
    onDanger: '#a02018',
    // One typeface, medium weight, tight headings
    fontBody: "'Instrument Sans', system-ui, sans-serif",
    fontHeading: "'Instrument Sans', system-ui, sans-serif",
    fontMono: 'ui-monospace, Consolas, monospace',
    textSize: '16px',
    lineHeight: '1.65',
    headingWeight: '500',
    headingScale: '1',
    headingSpacing: '-0.035em',
    headingCase: 'none',
    buttonWeight: '500',
    buttonSpacing: '0',
    buttonCase: 'none',
    // Flat: lines instead of shadows
    borderWidth: '1px',
    radiusSm: '4px',
    radiusMd: '6px',
    radiusLg: '10px',
    radiusButton: '6px',
    shadowSm: '0 1px 2px rgba(0, 0, 0, 0.06)',
    shadowMd: 'none',
    shadowLg: '0 24px 64px rgba(0, 0, 0, 0.12)',
    shadowField: 'none',
    shadowButton: 'none',
    shadowHover: 'none',
    shadowPress: 'none',
    blur: 'none',
    // Generous gaps, almost no movement
    space: '1.15',
    speed: '150ms',
    moveHover: 'none',
    movePress: 'scale(0.98)',
  },
  css: `
  /* Buttons react with a slight fade instead of movement. */
  .ui-button:hover { opacity: 0.85; }
`,
};
