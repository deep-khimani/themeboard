/*
 * What: properties that every widget has, and small helpers that several widgets share.
 * Why:  section names, hover effects and entrances work the same on every widget.
 * How:  widgets/index.ts adds COMMON_FIELDS to each widget, and render.tsx applies them.
 * Connected files: widgets/index.ts, widgets/render.tsx, widgets/*.tsx (helpers).
 * Imports:
 *   - Fields: type of a set of fields
 *   - safeUrl: the rules for links
 */
import { safeUrl } from '../lib/url.ts';
import type { Fields } from '../model/schema.ts';

/** Shown in the inspector's Interactions tab. */
export const COMMON_FIELDS = {
  hover: { kind: 'choice', label: 'When the pointer is over it', default: 'none', options: { none: 'Nothing', lift: 'Lift up', grow: 'Grow', glow: 'Glow' }, tab: 'interactions' },
  enter: { kind: 'choice', label: 'When it scrolls into view', default: 'none', options: { none: 'Nothing', fade: 'Fade in', up: 'Slide up', zoom: 'Zoom in' }, tab: 'interactions' },
  startHidden: { kind: 'toggle', label: 'Hidden at first', default: false, hint: 'A button with “Show or hide a widget” can reveal it.', tab: 'interactions' },
  anchor: { kind: 'text', label: 'Section name', default: '', max: 40, hint: 'Links can jump here: a section named “prices” has the link #prices.', tab: 'interactions' },
} as const satisfies Fields;

/** Turns a section name into a valid element id: "Our prices" → "Our-prices". */
export function anchorId(name: unknown): string {
  // The same characters that lib/url.ts allows after the "#" of a link.
  return typeof name === 'string' ? name.trim().replace(/[^\p{L}\p{M}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '') : '';
}

/** The attributes of a link. An address that is not allowed is left out. */
export function linkProps(href: string, newTab = false) {
  // noopener keeps the opened page from controlling this one.
  return { href: safeUrl(href, 'link'), ...(newTab && { target: '_blank', rel: 'noopener noreferrer' }) };
}

/** Splits "one entry per line" text into its non-empty lines. */
export function lines(text: string): string[] {
  return text.split('\n').map((line) => line.trim()).filter(Boolean);
}

/** The fields of one link in a list. */
export const linkItem = {
  label: { kind: 'text', label: 'Text', default: 'Link' },
  href: { kind: 'url', label: 'Link', default: '#', use: 'link' },
} as const satisfies Fields;
