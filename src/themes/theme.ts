/*
 * What: the shape of a theme, and the CSS it turns into.
 * Why:  widgets never name a colour or a font. They use the CSS variables listed here, so
 *       changing data-theme on the page re-skins all of them at once.
 * How:  a theme fills in every token (TypeScript complains about a missing one) and may add CSS
 *       for effects that tokens cannot express.
 * Connected files: themes/*.ts (the themes), themes/index.ts (the registry), widgets/*.tsx
 *       (use the variables), studio/Canvas.tsx and export/css.ts (use the CSS).
 * Imports: none.
 */

/** Every design decision a theme makes. Each one becomes a CSS variable: bgImage → --bg-image. */
export interface Tokens {
  // The page and what lies on it. `soft` is a quiet fill, `band` a section that stands out.
  bg: string;
  bgImage: string;
  surface: string;
  soft: string;
  text: string;
  muted: string;
  link: string;
  border: string;
  band: string;
  onBand: string;
  // Inputs
  field: string;
  fieldText: string;
  fieldBorder: string;
  // Buttons and highlights. "on..." is the text colour that goes on top.
  primary: string;
  onPrimary: string;
  accent: string;
  onAccent: string;
  focus: string;
  // Messages
  info: string;
  onInfo: string;
  success: string;
  onSuccess: string;
  warning: string;
  onWarning: string;
  danger: string;
  onDanger: string;
  // Type
  fontBody: string;
  fontHeading: string;
  fontMono: string;
  textSize: string;
  lineHeight: string;
  headingWeight: string;
  headingScale: string;
  headingSpacing: string;
  headingCase: string;
  buttonWeight: string;
  buttonSpacing: string;
  buttonCase: string;
  // Shape and depth
  borderWidth: string;
  radiusSm: string;
  radiusMd: string;
  radiusLg: string;
  radiusButton: string;
  shadowSm: string;
  shadowMd: string;
  shadowLg: string;
  shadowField: string;
  shadowButton: string;
  shadowHover: string;
  shadowPress: string;
  blur: string;
  // Rhythm and motion. `space` multiplies every gap.
  space: string;
  speed: string;
  moveHover: string;
  movePress: string;
}

export interface Theme {
  name: string;
  /** One short line for the theme picker. */
  description: string;
  /** Tells the browser how to draw scrollbars, date pickers and other built-in parts. */
  scheme: 'light' | 'dark';
  /** The Google Fonts it needs, written as in a Google Fonts address. */
  fonts: readonly string[];
  tokens: Tokens;
  /** Extra rules. They are nested inside the theme, so write plain selectors; `&` is the page. */
  css: string;
}

/** These change inside a coloured section, so cards and menus set them back to the theme's own. */
const SURFACE_TOKENS: readonly (keyof Tokens)[] = ['text', 'muted', 'link', 'border', 'soft', 'fieldBorder', 'focus', 'primary', 'onPrimary'];

/** Writes one token as a CSS variable. */
function variable(tokens: Tokens, key: keyof Tokens): string {
  return `--${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}: ${tokens[key]};`;
}

/** The complete CSS of a theme. */
export function themeCss(id: string, { scheme, tokens, css }: Theme): string {
  const all = Object.keys(tokens) as (keyof Tokens)[];
  // The first rule colours the window's own scrollbar and what shows when scrolling past the end.
  // :where() adds no weight to a selector, so the user's own styles always win over the theme.
  return `:root:has([data-theme="${id}"]) { color-scheme: ${scheme}; background: ${tokens.bg}; }
[data-theme="${id}"] {
  color-scheme: ${scheme};
${all.map((key) => `  ${variable(tokens, key)}`).join('\n')}
}
:where([data-theme="${id}"]) {
  .ui-surface {
${SURFACE_TOKENS.map((key) => `    ${variable(tokens, key)}`).join('\n')}
  }
${css.replace(/^\n|\s+$/g, '')}
}
`;
}

/** The Google Fonts address for a list of font families. */
export function fontsUrl(families: readonly string[]): string {
  return `https://fonts.googleapis.com/css2?${families.map((family) => `family=${family}`).join('&')}&display=swap`;
}
