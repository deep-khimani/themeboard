/*
 * What: the icons that widgets can show.
 * Why:  exported pages must run on their own, so icons become plain SVG, not a package import.
 * How:  takes the shape data out of lucide-react for a chosen set of names and draws it as <svg>.
 * Connected files: model/schema.ts (checks icon names), widgets/*.tsx (draw icons),
 *       studio/Fields.tsx (icon picker).
 * Imports:
 *   - LucideIconData: type of lucide's shape data
 *   - createElement: builds a shape whose tag name is only known here
 *   - ReactElement: type of the returned element
 */
import type { LucideIconData } from 'lucide-react';
import { createElement, type ReactElement } from 'react';

// Vite puts only the listed icon files into the build. Add a lucide name here to offer more.
const files = import.meta.glob<LucideIconData>(
  '/node_modules/lucide-react/dist/esm/icons/{arrow-right,award,bell,book-open,briefcase,calendar,camera,chart-column,check,chevron-down,chevron-left,chevron-right,clock,cloud,code,coffee,credit-card,database,download,eighth-notes,file-text,gift,globe,graduation-cap,heart,house,image,info,leaf,lock,mail,map-pin,menu,message-circle,moon,phone,plane,play,quote,rocket,search,settings,shield-check,shopping-cart,sparkles,star,sun,ticket,trending-down,trending-up,triangle-exclamation-point,truck,upload,user,users,wrench,x,zap}.mjs',
  { import: '__iconData', eager: true },
);

/** Icon name → its shapes, for example "rocket" → a list of <path> descriptions. */
export const ICONS: Record<string, LucideIconData['node']> = Object.fromEntries(
  // ".../icons/arrow-right.mjs" → "arrow-right"
  Object.entries(files).map(([path, data]) => [path.slice(path.lastIndexOf('/') + 1, -4), data.node]),
);

/** Draws an icon in the current text colour. Icons are decoration, so screen readers skip them. */
export function icon(name: string, size: number | string = '1.25em'): ReactElement | null {
  // Object.hasOwn keeps names like "constructor" from finding something that is not an icon.
  if (!Object.hasOwn(ICONS, name)) return null;
  return (
    <svg
      className="ui-svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Each shape is a tag name, such as "path" or "circle", with its attributes. */}
      {ICONS[name].map(([tag, attributes]) => createElement(tag, attributes))}
    </svg>
  );
}
