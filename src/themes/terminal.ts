/*
 * What: the Terminal / Hacker UI theme.
 * Why:  a command line look for developer tools, portfolios and events.
 * How:  one typewriter font, green on black, square boxes and faint scan lines. Characters such
 *       as "#" and "[ ]" are drawn by CSS and hidden from screen readers.
 * Connected files: themes/theme.ts (explains the tokens), themes/index.ts (registers it).
 * Imports: Theme, the type it must follow.
 */
import type { Theme } from './theme.ts';

export const terminal: Theme = {
  name: 'Terminal / Hacker UI',
  description: 'Green on black, monospace, command-line details',
  scheme: 'dark',
  fonts: ['JetBrains+Mono:wght@400;500;700'],
  tokens: {
    // Phosphor green with amber as the second colour
    bg: '#060a07',
    bgImage: 'repeating-linear-gradient(0deg, rgba(60, 255, 120, 0.045) 0 1px, rgba(60, 255, 120, 0) 1px 3px)',
    surface: '#0a120d',
    soft: '#11201680',
    text: '#c9f8d4',
    muted: '#84bd93',
    link: '#4dff80',
    border: '#24663b',
    band: '#4dff80',
    onBand: '#04140a',
    field: '#060a07',
    fieldText: '#4dff80',
    fieldBorder: '#379a58',
    primary: '#4dff80',
    onPrimary: '#04140a',
    accent: '#2b2008',
    onAccent: '#ffc266',
    focus: '#ffc266',
    info: '#07202b',
    onInfo: '#7fdcff',
    success: '#0a2a15',
    onSuccess: '#6dff98',
    warning: '#2b2008',
    onWarning: '#ffc266',
    danger: '#300f10',
    onDanger: '#ff9191',
    fontBody: "'JetBrains Mono', Consolas, monospace",
    fontHeading: "'JetBrains Mono', Consolas, monospace",
    fontMono: "'JetBrains Mono', Consolas, monospace",
    textSize: '15px',
    lineHeight: '1.65',
    headingWeight: '700',
    headingScale: '0.8',
    headingSpacing: '-0.04em',
    headingCase: 'none',
    buttonWeight: '500',
    buttonSpacing: '0',
    buttonCase: 'none',
    // Square boxes; light instead of shadow
    borderWidth: '1px',
    radiusSm: '0px',
    radiusMd: '0px',
    radiusLg: '0px',
    radiusButton: '0px',
    shadowSm: 'none',
    shadowMd: 'none',
    shadowLg: '0 0 0 1px #4dff80, 0 0 60px rgba(77, 255, 128, 0.25)',
    shadowField: 'none',
    shadowButton: 'none',
    shadowHover: '0 0 22px rgba(77, 255, 128, 0.45)',
    shadowPress: 'none',
    blur: 'none',
    space: '0.95',
    speed: '60ms',
    moveHover: 'none',
    movePress: 'none',
  },
  css: `
  /* Headings look like Markdown. The empty text after "/" keeps the signs from being read out. */
  .ui-heading::before { content: '## ' / ''; color: var(--muted); font-weight: 400; }
  .ui-heading:where([data-level='1'])::before { content: '$ ' / ''; }
  .ui-section:where([data-tone='band']) .ui-heading::before { color: inherit; }
  /* A cursor waits after the main heading. */
  .ui-heading:where([data-level='1'])::after {
    content: '';
    display: inline-block;
    width: 0.55em;
    height: 0.95em;
    margin-left: 0.18em;
    vertical-align: -0.12em;
    background: var(--link);
  }
  @media (prefers-reduced-motion: no-preference) {
    .ui-heading:where([data-level='1'])::after { animation: ui-blink 1.1s steps(1) infinite; }
  }
  .ui-button::before { content: '[' / ''; }
  .ui-button::after { content: ']' / ''; }
  /* The brackets need room, so a button with only an icon is not square here. */
  .ui-button:where([data-icon='only']) { aspect-ratio: auto; }
  .ui-card, .ui-table { border-style: dashed; }
`,
};
