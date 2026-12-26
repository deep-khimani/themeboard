/*
 * What: the Glassmorphism theme.
 * Why:  frosted panels over vivid colour, for launches, music and lifestyle pages.
 * How:  see-through white surfaces with a background blur, over a deep gradient. The gradient
 *       stays dark enough for white text everywhere.
 * Connected files: themes/theme.ts (explains the tokens), themes/index.ts (registers it).
 * Imports: Theme, the type it must follow.
 */
import type { Theme } from './theme.ts';

export const glassmorphism: Theme = {
  name: 'Glassmorphism',
  description: 'Frosted panels over a deep color gradient',
  scheme: 'dark',
  fonts: ['Plus+Jakarta+Sans:wght@400;500;600;700'],
  tokens: {
    // Four soft lights on violet
    bg: '#2c1d66',
    bgImage:
      'radial-gradient(60rem 48rem at 8% 0%, #931b6a, rgba(147, 27, 106, 0) 70%), radial-gradient(56rem 48rem at 100% 12%, #17498b, rgba(23, 73, 139, 0) 70%), radial-gradient(60rem 48rem at 88% 100%, #5f27b3, rgba(95, 39, 179, 0) 70%), radial-gradient(52rem 40rem at 0% 100%, #0a545e, rgba(10, 84, 94, 0) 70%)',
    surface: 'rgba(255, 255, 255, 0.09)',
    soft: 'rgba(24, 12, 64, 0.32)',
    text: '#ffffff',
    muted: '#efebfd',
    link: '#ffe3f4',
    border: 'rgba(255, 255, 255, 0.34)',
    band: '#160a38',
    onBand: '#ffffff',
    field: 'rgba(24, 12, 64, 0.34)',
    fieldText: '#ffffff',
    fieldBorder: 'rgba(255, 255, 255, 0.62)',
    primary: '#ffffff',
    onPrimary: '#33206f',
    accent: 'rgba(24, 12, 64, 0.45)',
    onAccent: '#ffffff',
    focus: '#ffffff',
    // Messages: darker glass, tinted
    info: 'rgba(10, 42, 98, 0.8)',
    onInfo: '#d3e5ff',
    success: 'rgba(6, 58, 44, 0.82)',
    onSuccess: '#c1f5dc',
    warning: 'rgba(77, 45, 4, 0.85)',
    onWarning: '#ffe3ad',
    danger: 'rgba(96, 14, 34, 0.84)',
    onDanger: '#ffd6dc',
    fontBody: "'Plus Jakarta Sans', system-ui, sans-serif",
    fontHeading: "'Plus Jakarta Sans', system-ui, sans-serif",
    fontMono: 'ui-monospace, Consolas, monospace',
    textSize: '16px',
    lineHeight: '1.65',
    headingWeight: '600',
    headingScale: '1',
    headingSpacing: '-0.03em',
    headingCase: 'none',
    buttonWeight: '600',
    buttonSpacing: '0',
    buttonCase: 'none',
    // A bright upper edge makes the glass look thick
    borderWidth: '1px',
    radiusSm: '8px',
    radiusMd: '14px',
    radiusLg: '26px',
    radiusButton: '999px',
    shadowSm: '0 2px 10px rgba(18, 6, 56, 0.25)',
    shadowMd: 'inset 0 1px 0 rgba(255, 255, 255, 0.45), 0 16px 44px rgba(18, 6, 56, 0.32)',
    shadowLg: 'inset 0 1px 0 rgba(255, 255, 255, 0.45), 0 32px 90px rgba(18, 6, 56, 0.55)',
    shadowField: 'inset 0 1px 3px rgba(18, 6, 56, 0.35)',
    shadowButton: '0 8px 24px rgba(18, 6, 56, 0.28)',
    shadowHover: '0 12px 32px rgba(18, 6, 56, 0.4)',
    shadowPress: '0 2px 8px rgba(18, 6, 56, 0.3)',
    blur: 'blur(22px) saturate(150%)',
    space: '1.05',
    speed: '220ms',
    moveHover: 'translateY(-2px)',
    movePress: 'translateY(0)',
  },
  css: `
  /* Windows on top of other content need darker glass to stay readable. */
  .ui-dialog, .ui-dropdown-menu, .ui-toast { background: rgba(48, 30, 108, 0.88); }
  /* Without blur support the panels would be too busy, so they turn nearly solid. */
  @supports not (backdrop-filter: blur(1px)) {
    .ui-surface { background: rgba(66, 46, 134, 0.94); }
  }
`,
};
