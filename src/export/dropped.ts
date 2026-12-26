/*
 * What: finds what an export leaves out.
 * Why:  an address that is not allowed is dropped for safety, and a button may have lost the
 *       dialog it opened. The user has to know, or the page silently does less than expected.
 * How:  goes through the fields of every widget and applies the same address rules as the
 *       widgets do when they are drawn.
 * Connected files: studio/ExportDialog.tsx (shows the list), lib/url.ts (the rules).
 * Imports:
 *   - safeUrl, URL_RULES: which addresses are allowed, and the rules in words
 *   - isShown, Fields: whether a field applies, and the type of a set of fields
 *   - types: items, properties and widgets
 *   - WIDGETS: the fields of each widget
 */
import { safeUrl, URL_RULES } from '../lib/url.ts';
import { isShown, type Fields } from '../model/schema.ts';
import type { Item, Props, WidgetNode } from '../model/types.ts';
import { WIDGETS } from '../widgets/index.ts';

/** One thing that is missing from the exported page. */
export interface Dropped {
  node: WidgetNode;
  /** The name of the field in the inspector. */
  field: string;
  reason: string;
}

/** Lists everything that the page cannot use. `nodes` are all widgets of the page. */
export function findDropped(nodes: readonly WidgetNode[]): Dropped[] {
  const ids = new Set(nodes.map((node) => node.id));

  /** Checks a set of values, and the entries of the lists inside it. */
  const check = (node: WidgetNode, fields: Fields, values: Props): Dropped[] =>
    Object.entries(fields).flatMap(([key, field]) => {
      const value = values[key];
      // A link does not matter while the button does something else.
      if (!isShown(field, values)) return [];
      if (field.kind === 'items') return (value as Item[]).flatMap((item) => check(node, field.fields, item));
      if (field.kind === 'url' && String(value).trim() && !safeUrl(String(value), field.use)) {
        return [{ node, field: field.label, reason: `“${String(value).slice(0, 60)}” is left out. ${URL_RULES[field.use]}` }];
      }
      if (field.kind === 'target' && !ids.has(String(value))) {
        return [{ node, field: field.label, reason: 'Nothing is chosen here, so a click does nothing.' }];
      }
      return [];
    });
  return nodes.flatMap((node) => check(node, WIDGETS[node.type].fields, node.props));
}
