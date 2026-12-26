/*
 * What: the Neobrutalism theme.
 * Why:  loud and direct, for bold brands, events and creators.
 * How:  thick black outlines, hard shadows without blur, flat bright fills. Buttons move into
 *       their own shadow when pressed.
 * Connected files: themes/theme.ts (explains the tokens), themes/index.ts (registers it).
 * Imports: Theme, the type it must follow.
 */
import type { Theme } from './theme.ts';

export const neobrutalism: Theme = {
  name: 'Neobrutalism',
  description: 'Thick outlines, hard shadows, loud color',
  scheme: 'light',
  fonts: ['Archivo+Black', 'Archivo:wght@400;500;600;700'],
  tokens: {
    // Sky blue page, white cards, pink buttons; black for every line and letter
    bg: '#c9ecff',
    bgImage: 'none',
    surface: '#ffffff',
    soft: '#fff3b8',
    text: '#0b0b0b',
    muted: '#3a3a3a',
    link: '#0b0b0b',
    border: '#0b0b0b',
    band: '#ffd60a',
    onBand: '#0b0b0b',
    field: '#ffffff',
    fieldText: '#0b0b0b',
    fieldBorder: '#0b0b0b',
    primary: '#ff6bab',
    onPrimary: '#0b0b0b',
    accent: '#a8ec4c',
    onAccent: '#0b0b0b',
    focus: '#1d4ed8',
    info: '#9fd8ff',
    onInfo: '#0b0b0b',
    success: '#9cf0a8',
    onSuccess: '#0b0b0b',
    warning: '#ffd866',
    onWarning: '#0b0b0b',
    danger: '#ffa8a0',
    onDanger: '#0b0b0b',
    // Extra heavy headings
    fontBody: "'Archivo', system-ui, sans-serif",
    fontHeading: "'Archivo Black', 'Archivo', system-ui, sans-serif",
    fontMono: 'ui-monospace, Consolas, monospace',
    textSize: '17px',
    lineHeight: '1.5',
    headingWeight: '400',
    headingScale: '1.02',
    headingSpacing: '-0.03em',
    headingCase: 'none',
    buttonWeight: '700',
    buttonSpacing: '0',
    buttonCase: 'none',
    // Shadows are solid black copies of the shape
    borderWidth: '3px',
    radiusSm: '4px',
    radiusMd: '6px',
    radiusLg: '8px',
    radiusButton: '6px',
    shadowSm: '3px 3px 0 #0b0b0b',
    shadowMd: '7px 7px 0 #0b0b0b',
    shadowLg: '12px 12px 0 #0b0b0b',
    shadowField: 'none',
    shadowButton: '4px 4px 0 #0b0b0b',
    shadowHover: '7px 7px 0 #0b0b0b',
    shadowPress: '0 0 0 #0b0b0b',
    blur: 'none',
    space: '1.05',
    speed: '90ms',
    moveHover: 'translate(-3px, -3px)',
    movePress: 'translate(4px, 4px)',
  },
  css: `
  /* Every button is outlined, not only the outline variant. */
  .ui-button { border-color: #0b0b0b; }
  .ui-button:where([data-variant='outline']) { background: #ffffff; }
  .ui-button:where([data-variant='danger']) { background: #ff5c4d; color: #0b0b0b; }
  .ui-button:where([data-variant='ghost']) { border-color: transparent; box-shadow: none; }
  .ui-button:where([data-variant='ghost']):hover { background: var(--band); }
  .ui-badge, .ui-alert { border: 2px solid #0b0b0b; }
  .ui-image-frame, .ui-video, .ui-avatar { border-width: 3px; }
  .ui-progress-track { height: 1em; background: #ffffff; border: 2px solid #0b0b0b; }
  .ui-progress-bar { border-radius: 0; }
  /* Lines on the strong colour are just as black. */
  .ui-section:where([data-tone='band']), .ui-card.ui-surface:where([data-tone='band']) { --border: var(--on-band); }
  /* Coloured sections get ruled off like a poster. */
  .ui-section:where([data-tone='band'], [data-tone='soft']) { border-block: 3px solid #0b0b0b; }
`,
};
