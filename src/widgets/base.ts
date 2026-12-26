/*
 * What: the CSS that every page needs, whatever widgets it uses.
 * Why:  one small foundation (reset, page grid, focus ring, coloured sections, motion rules)
 *       keeps the CSS of the single widgets short.
 * How:  rules use one class at most. Theme rules weigh the same and come later, and the user's
 *       own styles weigh more, so the order is always base < widget < theme < user.
 * Connected files: export/css.ts and studio/Canvas.tsx (put it first), widgets/render.tsx
 *       (adds the ui-hover-* and ui-enter-* classes).
 * Imports: none.
 */

export const BASE_CSS = `/* ---------- Page ---------- */
body { margin: 0; }
.page, .page *, .page ::before, .page ::after { box-sizing: border-box; }
.page {
  --content: 1120px;
  --gutter: clamp(18px, 4vw, 40px);
  position: relative;
  isolation: isolate;
  /* Three columns: content in the middle, sections may use the full width. */
  display: grid;
  grid-template-columns: [full-start] minmax(var(--gutter), 1fr) [content-start] minmax(0, var(--content)) [content-end] minmax(var(--gutter), 1fr) [full-end];
  align-content: start;
  min-height: 100vh;
  overflow-x: clip;
  background: var(--bg);
  color: var(--text);
  font: 400 var(--text-size) / var(--line-height) var(--font-body);
  /* Long words and addresses break instead of sticking out, also in widgets as wide as their text. */
  overflow-wrap: anywhere;
  -webkit-text-size-adjust: 100%;
}
/* The theme's background picture stays in place while the page scrolls. */
.page::before { content: ''; position: fixed; inset: 0; z-index: -1; background: var(--bg-image); pointer-events: none; }
.page > * { grid-column: content; }
/* Widgets that lie directly on the page, outside a section, get some air. */
.page > :where(:not(.ui-section, .ui-navbar, .ui-dialog, .ui-toasts)) { margin-block: calc(var(--space) * 12px); }

/* ---------- Reset ---------- */
/* Lines everywhere, but without a width. A width alone is then enough to show one. */
.page, .page * { border: 0 solid var(--border); }
.page :where(h1, h2, h3, h4, h5, h6, p, ul, ol, figure, blockquote, pre, fieldset, legend) { margin: 0; padding: 0; }
.page :where(ul, ol) { list-style: none; }
.page :where(fieldset) { min-width: 0; }
.page :where(img, video, iframe) { display: block; max-width: 100%; }
.page :where(button, input, select, textarea) { margin: 0; font: inherit; letter-spacing: inherit; color: inherit; }
.page [hidden] { display: none !important; }
.page :focus-visible { outline: 3px solid var(--focus); outline-offset: 3px; }

/* ---------- Shared parts ---------- */
/* Cards, menus and dialogs. */
.ui-surface {
  background: var(--surface);
  color: var(--text);
  border: var(--border-width) solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  -webkit-backdrop-filter: var(--blur);
  backdrop-filter: var(--blur);
}
/* An open menu must cover the cards and sections that follow. */
.ui-surface:where(:has(.ui-dropdown[open])), .ui-section:where(:has(.ui-dropdown[open])) { position: relative; z-index: 20; }

/* Widgets that fill the available width, also in centred sections. */
.ui-wide { width: 100%; min-width: 0; }
.ui-svg { flex: none; }
/* Only for screen readers. */
.ui-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
/* A section or card in the strong colour: everything inside follows. */
.ui-section:where([data-tone='band']), .ui-card.ui-surface:where([data-tone='band']) {
  --text: var(--on-band);
  --muted: var(--on-band);
  --link: var(--on-band);
  --border: color-mix(in srgb, var(--on-band) 40%, transparent);
  --soft: transparent;
  --field-border: var(--on-band);
  --focus: var(--on-band);
  --primary: var(--on-band);
  --on-primary: var(--band);
  background: var(--band);
  color: var(--on-band);
}

/* ---------- Motion ---------- */
@media (prefers-reduced-motion: no-preference) {
  :root:has(.page) { scroll-behavior: smooth; }
}
/* People who ask for less motion get none. */
@media (prefers-reduced-motion: reduce) {
  .page { --move-hover: none !important; --move-press: none !important; }
  .page *, .page ::before, .page ::after { animation: none !important; transition: none !important; }
}
`;

/** CSS of the hover effects and entrance animations. A page gets only the ones it uses. */
export const EFFECTS_CSS: Readonly<Record<string, string>> = {
  'ui-hover-lift': `.ui-hover-lift { transition: transform var(--speed), box-shadow var(--speed); }
.ui-hover-lift:hover { transform: translateY(-6px); box-shadow: var(--shadow-lg); }
@media (prefers-reduced-motion: reduce) { .ui-hover-lift:hover { transform: none; } }
`,
  'ui-hover-grow': `.ui-hover-grow { transition: transform var(--speed); }
.ui-hover-grow:hover { transform: scale(1.04); }
@media (prefers-reduced-motion: reduce) { .ui-hover-grow:hover { transform: none; } }
`,
  'ui-hover-glow': `.ui-hover-glow { transition: box-shadow var(--speed); }
.ui-hover-glow:hover { box-shadow: 0 0 0 4px color-mix(in srgb, var(--primary) 35%, transparent), 0 12px 40px color-mix(in srgb, var(--primary) 40%, transparent); }
`,
  // Entrances follow the scroll position. Browsers without support simply show the widget.
  'ui-enter-fade': enterCss('fade', 'opacity: 0;'),
  'ui-enter-up': enterCss('up', 'opacity: 0; translate: 0 48px;'),
  'ui-enter-zoom': enterCss('zoom', 'opacity: 0; scale: 0.9;'),
};

/** One entrance animation that starts from the given styles. */
function enterCss(name: string, from: string): string {
  return `@keyframes ui-enter-${name} { from { ${from} } }
@supports (animation-timeline: view()) {
  .ui-enter-${name} { animation: ui-enter-${name} linear both; animation-timeline: view(); animation-range: entry 0% entry 60%; }
}
`;
}
