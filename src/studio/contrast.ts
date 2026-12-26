/*
 * What: finds text on the canvas that is hard to read.
 * Why:  themes are readable by design, but a user's own colour can become unreadable, often only
 *       after switching to another theme.
 * How:  walks through the drawn page, keeps track of the colours behind each element, and
 *       compares them with the text colour. For gradients the worst colour counts. Pictures
 *       cannot be measured, so text over a background image is judged without it.
 * Connected files: App.tsx (measures after every change), studio/Inspector.tsx and
 *       studio/StatusBar.tsx (show the result), lib/color.ts (the math).
 * Imports: color functions, to read, layer and compare colours.
 */
import { colorsIn, contrast, over, parseColor, type Color } from '../lib/color.ts';

/** One text that is too hard to read. */
export interface Unreadable {
  /** The measured contrast, for example 2.31. */
  ratio: number;
  /** What WCAG AA asks for: 4.5, or 3 for large text. */
  needed: number;
}

/** The colours that can be behind an element's text, given those behind its parent. */
function backgrounds(style: CSSStyleDeclaration, behind: Color[]): Color[] {
  let result = behind;
  for (const layer of [style.backgroundColor, style.backgroundImage]) {
    const colors = colorsIn(layer);
    // Every colour of the layer can lie over every colour below it. A clear one changes nothing.
    if (colors.length) result = colors.flatMap((color) => result.map((below) => over(color, below)));
  }
  // The same colour only needs one check.
  return [...new Map(result.map((color) => [color.map(Math.round).join(), color])).values()];
}

/** Whether an element shows text of its own: a text inside it, or the value of an input. */
function hasText(element: Element): boolean {
  if (element.matches('input:not([type="checkbox"], [type="radio"], [type="range"]), select, textarea')) return true;
  return [...element.childNodes].some((child) => child.nodeType === Node.TEXT_NODE && child.textContent?.trim());
}

/** Measures every text on the page. Gives the worst one of each widget that has a problem. */
export function findUnreadable(page: Element): Map<string, Unreadable> {
  const found = new Map<string, Unreadable>();

  /** Checks one element, then everything inside it. */
  const visit = (element: Element, behind: Color[], widget: string) => {
    const style = getComputedStyle(element);
    const id = element.getAttribute('data-node-id') ?? widget;
    const under = backgrounds(style, behind);
    const color = parseColor(style.color);
    if (color && hasText(element)) {
      // WCAG calls text large from 24 pixels, or from 18.66 pixels when it is bold.
      const size = parseFloat(style.fontSize);
      const needed = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700) ? 3 : 4.5;
      const ratio = Math.min(...under.map((below) => contrast(over(color, below), below)));
      const worst = found.get(id);
      if (ratio < needed && !(worst && worst.ratio <= ratio)) found.set(id, { ratio, needed });
    }
    for (const child of element.children) visit(child, under, id);
  };

  // The page's own colour is solid. Its background picture lies on a separate layer.
  const base = parseColor(getComputedStyle(page).backgroundColor) ?? [255, 255, 255, 1];
  const picture = colorsIn(getComputedStyle(page, '::before').backgroundImage).map((color) => over(color, base));
  visit(page, [base, ...picture], 'page');
  return found;
}
