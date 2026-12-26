/*
 * What: the Claymorphism theme.
 * Why:  puffy, toy-like shapes for playful products, kids and communities.
 * How:  very round corners plus two inner shadows (light above, dark below) on candy colours.
 * Connected files: themes/theme.ts (explains the tokens), themes/index.ts (registers it).
 * Imports: Theme, the type it must follow.
 */
import type { Theme } from './theme.ts';

export const claymorphism: Theme = {
  name: 'Claymorphism',
  description: 'Puffy candy shapes with soft inner light',
  scheme: 'light',
  fonts: ['Fredoka:wght@500;600', 'Nunito:wght@500;700;800'],
  tokens: {
    // Pink page, violet buttons, yellow highlights
    bg: '#ffe1ea',
    bgImage: 'none',
    surface: '#fff6f9',
    soft: '#fbe7f0',
    text: '#3a2849',
    muted: '#68536f',
    link: '#5c37bd',
    border: '#f2c9d9',
    band: '#5f3dc4',
    onBand: '#ffffff',
    field: '#ffffff',
    fieldText: '#3a2849',
    fieldBorder: '#a8708a',
    primary: '#6741d9',
    onPrimary: '#ffffff',
    accent: '#ffd43b',
    onAccent: '#3f2e00',
    focus: '#5f3dc4',
    info: '#dbe9ff',
    onInfo: '#1f4688',
    success: '#d3f5e1',
    onSuccess: '#155338',
    warning: '#fff0bf',
    onWarning: '#654600',
    danger: '#ffdada',
    onDanger: '#961f2d',
    // Round letters
    fontBody: "'Nunito', system-ui, sans-serif",
    fontHeading: "'Fredoka', 'Nunito', system-ui, sans-serif",
    fontMono: 'ui-monospace, Consolas, monospace',
    textSize: '17px',
    lineHeight: '1.6',
    headingWeight: '600',
    headingScale: '1.04',
    headingSpacing: '-0.01em',
    headingCase: 'none',
    buttonWeight: '800',
    buttonSpacing: '0',
    buttonCase: 'none',
    // Light inside the top edge, shade inside the bottom edge, soft shadow below
    borderWidth: '0px',
    radiusSm: '10px',
    radiusMd: '18px',
    radiusLg: '34px',
    radiusButton: '999px',
    shadowSm: 'inset 0 -3px 6px rgba(150, 60, 105, 0.16), inset 0 3px 6px rgba(255, 255, 255, 0.8), 0 4px 10px rgba(178, 82, 126, 0.18)',
    shadowMd: 'inset 0 -10px 18px rgba(178, 82, 126, 0.13), inset 0 10px 18px #ffffff, 0 18px 38px rgba(178, 82, 126, 0.22)',
    shadowLg: 'inset 0 -10px 18px rgba(178, 82, 126, 0.13), inset 0 10px 18px #ffffff, 0 32px 80px rgba(120, 40, 85, 0.38)',
    shadowField: 'inset 0 4px 9px rgba(178, 82, 126, 0.24), inset 0 -2px 4px #ffffff',
    shadowButton: 'inset 0 -6px 10px rgba(30, 5, 60, 0.22), inset 0 5px 9px rgba(255, 255, 255, 0.36), 0 10px 20px rgba(150, 60, 105, 0.28)',
    shadowHover: 'inset 0 -6px 10px rgba(30, 5, 60, 0.22), inset 0 5px 9px rgba(255, 255, 255, 0.36), 0 16px 28px rgba(150, 60, 105, 0.34)',
    shadowPress: 'inset 0 5px 10px rgba(30, 5, 60, 0.3), 0 4px 8px rgba(150, 60, 105, 0.25)',
    blur: 'none',
    space: '1.1',
    speed: '240ms',
    moveHover: 'translateY(-3px) scale(1.02)',
    movePress: 'translateY(1px) scale(0.98)',
  },
  css: `
  /* Inputs need a visible edge, although nothing else has a border here. */
  .ui-control, .ui-check-input { border-width: 2px; }
  .ui-button:where([data-variant='outline']) { background: #ffffff; }
  /* White clay edges would glare on the strong colour. */
  .ui-card:where([data-tone='band']) { --shadow-md: inset 0 -10px 20px rgba(32, 14, 92, 0.35), inset 0 8px 16px rgba(255, 255, 255, 0.2), 0 18px 36px rgba(48, 24, 120, 0.3); }
  /* On the strong colour the text is white, so the button cannot be. */
  :where([data-tone='band']) .ui-button:where([data-variant='outline']) { background: transparent; }
  .ui-button:where([data-variant='ghost']) { box-shadow: none; }
`,
};
