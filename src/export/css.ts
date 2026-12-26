/*
 * What: puts the CSS of a page together.
 * Why:  exported files should hold only the CSS they use, in an order that always works.
 * How:  base, then widgets, then effects, then the theme, then the user's own styles. Later
 *       parts win over earlier ones. The canvas uses the same parts, with all widgets and themes.
 * Connected files: widgets/*.tsx and themes/*.ts (the CSS), model/styles.ts (the user's styles),
 *       export/index.ts (exports), studio/Canvas.tsx (canvas).
 * Imports:
 *   - overridesCss: the user's styles as CSS
 *   - WIDGET_TYPES, Project, WidgetType: the widget names and the project
 *   - THEMES, themeCss: the themes and their CSS
 *   - BASE_CSS, EFFECTS_CSS, TOAST_CSS, WIDGETS: the CSS parts
 *   - PageInfo: what a page uses
 */
import { overridesCss } from '../model/styles.ts';
import { WIDGET_TYPES, type Project, type WidgetType } from '../model/types.ts';
import { THEMES } from '../themes/index.ts';
import { themeCss } from '../themes/theme.ts';
import { BASE_CSS, EFFECTS_CSS } from '../widgets/base.ts';
import { TOAST_CSS } from '../widgets/feedback.tsx';
import { WIDGETS } from '../widgets/index.ts';
import type { PageInfo } from '../widgets/render.tsx';

/** Small animations that themes use. */
const THEME_KEYFRAMES = '@keyframes ui-blink { 50% { opacity: 0; } }\n';

/** The CSS of a set of widgets, and of the widgets whose styles they borrow. */
function widgetsCss(types: Iterable<WidgetType>): string {
  const used = new Set<WidgetType>();
  const add = (type: WidgetType) => {
    if (used.has(type)) return;
    used.add(type);
    WIDGETS[type].needs?.forEach(add);
  };
  for (const type of types) add(type);
  // Always the same order, whatever the order on the page.
  return WIDGET_TYPES.filter((type) => used.has(type) && WIDGETS[type].css)
    .map((type) => `/* ${WIDGETS[type].label} */\n${WIDGETS[type].css}`)
    .join('\n');
}

/** The CSS of one exported page: only what it uses. */
export function pageCss(project: Project, info: PageInfo): string {
  const theme = THEMES[project.theme];
  const own = overridesCss(info.nodes, info.names);
  return [
    BASE_CSS,
    `/* ---------- Widgets ---------- */\n${widgetsCss(info.nodes.map((node) => node.type))}`,
    info.behaviors.includes('toast') && `/* Messages */\n${TOAST_CSS}`,
    info.effects.size > 0 && `/* Effects */\n${[...info.effects].map((name) => EFFECTS_CSS[name]).join('')}`,
    `/* ---------- Theme: ${theme.name} ---------- */\n${theme.css.includes('ui-blink') ? THEME_KEYFRAMES : ''}${themeCss(project.theme, theme)}`,
    own && `/* ---------- This page ---------- */\n${own}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/** The part of the canvas CSS that never changes: every widget, effect and theme. */
export function canvasCss(): string {
  return [
    BASE_CSS,
    widgetsCss(WIDGET_TYPES),
    TOAST_CSS,
    ...Object.values(EFFECTS_CSS),
    THEME_KEYFRAMES,
    ...Object.entries(THEMES).map(([id, theme]) => themeCss(id, theme)),
  ].join('\n');
}
