/*
 * What: tests of the ten themes.
 * Why:  text must be readable in every theme (WCAG AA), also on see-through and gradient
 *       backgrounds.
 * How:  lays every text colour over every background it can appear on and measures the worst case.
 * Connected files: themes/index.ts, themes/theme.ts, lib/color.ts.
 * Imports:
 *   - vitest: test functions
 *   - color functions: read, layer and compare colours
 *   - THEMES, themeCss: the themes under test
 */
import { describe, expect, it } from 'vitest';
import { colorsIn, contrast, over, parseColor, type Color } from '../lib/color.ts';
import { THEMES } from './index.ts';
import { themeCss, type Tokens } from './theme.ts';

/** Reads a colour that must be valid. */
const read = (text: string): Color => {
  const color = parseColor(text);
  if (!color) throw new Error(`not a colour: ${text}`);
  return color;
};

describe('colour math', () => {
  it('matches the WCAG examples', () => {
    expect(contrast(read('#000'), read('#ffffff'))).toBeCloseTo(21);
    expect(contrast(read('#777777'), read('#ffffff'))).toBeCloseTo(4.48, 2);
  });

  it('reads the formats that browsers report', () => {
    expect(read('rgba(10, 20, 30, 0.5)')).toEqual([10, 20, 30, 0.5]);
    expect(read('color(srgb 1 0.5 0 / 0.25)')).toEqual([255, 127.5, 0, 0.25]);
    expect(read('transparent')[3]).toBe(0);
    expect(parseColor('oklch(50% 0.1 20)')).toBeNull();
    expect(over([255, 255, 255, 0.5], [0, 0, 0, 1])).toEqual([127.5, 127.5, 127.5, 1]);
  });
});

describe.each(Object.entries(THEMES))('%s', (id, theme) => {
  const { tokens } = theme;
  /** A colour token laid over each of these backgrounds. */
  const on = (key: keyof Tokens, below: Color[]) => below.map((color) => over(read(tokens[key]), color));

  // The page can show its colour and every colour of its background picture.
  const bg = read(tokens.bg);
  const page = [bg, ...colorsIn(tokens.bgImage).map((color) => over(color, bg))];
  const surface = on('surface', page);
  // A card can also lie inside another card, which adds up when it is see-through, or in a
  // section with the strong colour.
  const base = [...page, ...surface, ...on('surface', surface), ...on('surface', [read(tokens.band)])];
  const reading = [...base, ...on('soft', base)];
  // An input can also lie directly in a section with the strong colour.
  const fields = on('field', [...base, read(tokens.band)]);

  /** Each text colour with all the backgrounds it is used on. */
  const pairs: [text: keyof Tokens, backgrounds: Color[], needed: number][] = [
    ['text', reading, 4.5],
    ['muted', reading, 4.5],
    ['link', reading, 4.5],
    ['fieldText', fields, 4.5],
    ['onPrimary', on('primary', base), 4.5],
    ['onAccent', on('accent', base), 4.5],
    ['onBand', on('band', base), 4.5],
    ['onInfo', on('info', base), 4.5],
    ['onSuccess', on('success', base), 4.5],
    ['onWarning', on('warning', base), 4.5],
    ['onDanger', on('danger', base), 4.5],
    // The focus ring and the edges of inputs are not text; they need 3:1.
    ['focus', base, 3],
    ['fieldBorder', page, 3],
  ];

  it.each(pairs)('%s is readable', (text, backgrounds, needed) => {
    const worst = Math.min(...backgrounds.map((color) => contrast(over(read(tokens[text]), color), color)));
    expect(worst).toBeGreaterThanOrEqual(needed);
  });

  it('keeps the example text of inputs readable', () => {
    // It has the input's text colour at 72% (see .ui-control::placeholder in widgets/forms.tsx).
    const [red, green, blue] = read(tokens.fieldText);
    const worst = Math.min(...fields.map((color) => contrast(over([red, green, blue, 0.72], color), color)));
    expect(worst).toBeGreaterThanOrEqual(4.5);
  });

  it('has a solid page and band, so that nothing behind them shows through', () => {
    expect([bg[3], read(tokens.band)[3], read(tokens.primary)[3]]).toEqual([1, 1, 1]);
  });

  it('turns into CSS under its own data-theme name', () => {
    const css = themeCss(id, theme);
    expect(css).toContain(`[data-theme="${id}"] {`);
    expect(css).toContain(`--on-primary: ${tokens.onPrimary};`);
    // Balanced braces, so a theme cannot break the CSS that follows it.
    expect(css.split('{').length).toBe(css.split('}').length);
  });
});
