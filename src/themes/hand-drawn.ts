/*
 * What: the Hand-Drawn UI theme.
 * Why:  looks sketched in a notebook, for teaching, workshops and friendly projects.
 * How:  uneven corner radii bend straight borders into pen strokes, on dotted paper with
 *       marker colours and handwriting fonts.
 * Connected files: themes/theme.ts (explains the tokens), themes/index.ts (registers it).
 * Imports: Theme, the type it must follow.
 */
import type { Theme } from './theme.ts';

export const handDrawn: Theme = {
  name: 'Hand-Drawn UI',
  description: 'Wobbly pen strokes and marker on dotted paper',
  scheme: 'light',
  fonts: ['Caveat:wght@700', 'Patrick+Hand'],
  tokens: {
    // Dotted paper, dark pencil, yellow and blue marker
    bg: '#fffef9',
    bgImage: 'radial-gradient(#d3d8e2 1.2px, rgba(211, 216, 226, 0) 1.3px) 0 0 / 24px 24px',
    surface: '#ffffff',
    soft: '#f1f4fa',
    text: '#2a2b34',
    muted: '#565867',
    link: '#1c58b0',
    border: '#2a2b34',
    band: '#ffe27a',
    onBand: '#2a2b34',
    field: '#ffffff',
    fieldText: '#2a2b34',
    fieldBorder: '#2a2b34',
    primary: '#ffd43b',
    onPrimary: '#2a2b34',
    accent: '#c3e4ff',
    onAccent: '#1f2a44',
    focus: '#d6336c',
    info: '#d9ecff',
    onInfo: '#1a4480',
    success: '#d9f5dd',
    onSuccess: '#1c5230',
    warning: '#fff0b8',
    onWarning: '#634400',
    danger: '#ffdcdc',
    onDanger: '#982432',
    // Handwriting runs small, so sizes go up
    fontBody: "'Patrick Hand', 'Segoe Print', cursive",
    fontHeading: "'Caveat', 'Segoe Print', cursive",
    fontMono: 'ui-monospace, Consolas, monospace',
    textSize: '19px',
    lineHeight: '1.5',
    headingWeight: '700',
    headingScale: '1.24',
    headingSpacing: '0',
    headingCase: 'none',
    buttonWeight: '400',
    buttonSpacing: '0.01em',
    buttonCase: 'none',
    // Long and short radii on each corner make the lines look unsteady
    borderWidth: '2px',
    radiusSm: '6px 9px 7px 10px / 9px 6px 10px 7px',
    radiusMd: '14px 90px 16px 80px / 80px 14px 90px 16px',
    radiusLg: '22px 160px 18px 190px / 190px 18px 160px 22px',
    radiusButton: '120px 16px 110px 18px / 18px 110px 16px 120px',
    shadowSm: '1px 2px 0 rgba(42, 43, 52, 0.2)',
    shadowMd: '3px 5px 0 rgba(42, 43, 52, 0.14)',
    shadowLg: '6px 10px 0 rgba(42, 43, 52, 0.18)',
    shadowField: 'none',
    shadowButton: '2px 3px 0 #2a2b34',
    shadowHover: '4px 6px 0 #2a2b34',
    shadowPress: '0 0 0 #2a2b34',
    blur: 'none',
    space: '1.05',
    speed: '140ms',
    moveHover: 'rotate(-1deg) translateY(-2px)',
    movePress: 'translate(2px, 3px)',
  },
  css: `
  /* Every button is drawn with the same pen. */
  .ui-button { border-color: var(--border); }
  .ui-button:where([data-variant='outline']) { background: #ffffff; }
  .ui-button:where([data-variant='ghost']) { border-color: transparent; box-shadow: none; }
  .ui-image-frame, .ui-video, .ui-alert { border-width: 2px; }
  .ui-section:where([data-tone='band']), .ui-card.ui-surface:where([data-tone='band']) { --border: var(--on-band); }
  /* Neighbouring cards lean different ways, like notes pinned by hand. */
  .ui-grid > .ui-card:nth-child(3n + 1) { rotate: -0.5deg; }
  .ui-grid > .ui-card:nth-child(3n + 2) { rotate: 0.4deg; }
  .ui-link, .ui-navbar-link:hover { text-decoration-style: wavy; text-decoration-thickness: 1.5px; }
  .ui-divider { border-top-style: dashed; }
`,
};
