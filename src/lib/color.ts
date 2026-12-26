/*
 * What: colour math for readable text (WCAG contrast).
 * Why:  every theme must be readable, and the studio warns when a user's colour is not.
 * How:  reads CSS colours, lays see-through ones over what is behind them, and compares
 *       brightness with the WCAG 2 formula.
 * Connected files: themes/themes.test.ts (checks the themes), studio/contrast.ts (checks the canvas).
 * Imports: none.
 */

/** Red, green and blue from 0 to 255, and alpha from 0 (clear) to 1 (solid). */
export type Color = [red: number, green: number, blue: number, alpha: number];

// The colour formats that themes and browsers' computed styles use.
const COLOR = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|color\(srgb [^)]*\)/gi;

/** Reads one CSS colour. Gives null for a format it does not know. */
export function parseColor(text: string): Color | null {
  const value = text.trim().toLowerCase();
  if (value === 'transparent') return [0, 0, 0, 0];
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(value)?.[1];
  if (hex) {
    // "#abc" is short for "#aabbcc".
    const full = hex.length === 3 ? [...hex].map((digit) => digit + digit).join('') : hex;
    const part = (at: number) => parseInt(full.slice(at, at + 2), 16);
    return [part(0), part(2), part(4), full.length === 8 ? part(6) / 255 : 1];
  }
  // rgb(1, 2, 3), rgba(1, 2, 3, 0.5) and color(srgb 0.1 0.2 0.3 / 0.5)
  const inside = /^(rgba?|color)\((?:srgb )?([^)]*)\)$/.exec(value);
  const numbers = inside?.[2].match(/-?[\d.]+(?:e-?\d+)?/g)?.map(Number);
  if (!inside || !numbers || numbers.length < 3) return null;
  // color() counts from 0 to 1, rgb() from 0 to 255.
  const scale = inside[1] === 'color' ? 255 : 1;
  return [numbers[0] * scale, numbers[1] * scale, numbers[2] * scale, numbers[3] ?? 1];
}

/** Finds every colour in a CSS value, for example all the steps of a gradient. */
export function colorsIn(css: string): Color[] {
  return (css.match(COLOR) ?? []).map(parseColor).filter((color) => color !== null);
}

/** The colour you see when `top` lies over `under`. */
export function over(top: Color, under: Color): Color {
  const mix = (at: 0 | 1 | 2) => top[at] * top[3] + under[at] * (1 - top[3]);
  return [mix(0), mix(1), mix(2), top[3] + under[3] * (1 - top[3])];
}

/** WCAG relative luminance: 0 for black, 1 for white. */
function luminance(color: Color): number {
  const [red, green, blue] = [color[0], color[1], color[2]].map((channel) => {
    const share = channel / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** WCAG contrast ratio of two solid colours: 1 (the same) to 21 (black on white). */
export function contrast(first: Color, second: Color): number {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}
