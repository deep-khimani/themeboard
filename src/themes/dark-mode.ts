/*
 * What: the Dark Mode UI theme.
 * Why:  the calm dark look of modern tools and developer products.
 * How:  layers of near-black, thin light borders and one bright blue.
 * Connected files: themes/theme.ts (explains the tokens), themes/index.ts (registers it).
 * Imports: Theme, the type it must follow.
 */
import type { Theme } from './theme.ts';

export const darkMode: Theme = {
  name: 'Dark Mode UI',
  description: 'Near-black layers with one bright blue',
  scheme: 'dark',
  fonts: ['Geist:wght@400;500;600', 'Geist+Mono:wght@400'],
  tokens: {
    // Each layer is a little lighter than the one below it; a soft glow lights the top
    bg: '#0b0d10',
    bgImage: 'radial-gradient(80rem 36rem at 50% -14rem, rgba(96, 140, 255, 0.2), rgba(96, 140, 255, 0))',
    surface: '#14171c',
    soft: '#1d2128',
    text: '#eceef1',
    muted: '#a2a9b5',
    link: '#8fb8ff',
    border: '#2a2f38',
    band: '#19233a',
    onBand: '#eef3ff',
    field: '#0f1216',
    fieldText: '#eceef1',
    fieldBorder: '#697384',
    primary: '#8fb8ff',
    onPrimary: '#0a1428',
    accent: '#272d37',
    onAccent: '#eceef1',
    focus: '#8fb8ff',
    // Messages: deep tint, light text
    info: '#122440',
    onInfo: '#a5c8ff',
    success: '#0f2a20',
    onSuccess: '#83e0b4',
    warning: '#2f2511',
    onWarning: '#f4cd74',
    danger: '#381a1c',
    onDanger: '#ffa3a3',
    // Geist, tight and medium bold
    fontBody: "'Geist', system-ui, sans-serif",
    fontHeading: "'Geist', system-ui, sans-serif",
    fontMono: "'Geist Mono', Consolas, monospace",
    textSize: '16px',
    lineHeight: '1.6',
    headingWeight: '600',
    headingScale: '1',
    headingSpacing: '-0.03em',
    headingCase: 'none',
    buttonWeight: '500',
    buttonSpacing: '0',
    buttonCase: 'none',
    // Thin borders with a light upper edge
    borderWidth: '1px',
    radiusSm: '5px',
    radiusMd: '8px',
    radiusLg: '14px',
    radiusButton: '8px',
    shadowSm: '0 1px 2px rgba(0, 0, 0, 0.5)',
    shadowMd: 'inset 0 1px 0 rgba(255, 255, 255, 0.05), 0 12px 32px rgba(0, 0, 0, 0.35)',
    shadowLg: 'inset 0 1px 0 rgba(255, 255, 255, 0.07), 0 32px 80px rgba(0, 0, 0, 0.65)',
    shadowField: 'inset 0 1px 2px rgba(0, 0, 0, 0.5)',
    shadowButton: 'inset 0 1px 0 rgba(255, 255, 255, 0.18)',
    shadowHover: 'inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 0 24px rgba(143, 184, 255, 0.35)',
    shadowPress: 'none',
    blur: 'none',
    space: '1',
    speed: '160ms',
    moveHover: 'none',
    movePress: 'translateY(1px)',
  },
  css: `
  /* The glow only suits the main button. */
  .ui-button:where(:not([data-variant='primary'])):hover { box-shadow: none; }
  .ui-button:where([data-variant='outline'], [data-variant='ghost']):hover { background-color: color-mix(in srgb, currentColor 14%, transparent); }
`,
};
