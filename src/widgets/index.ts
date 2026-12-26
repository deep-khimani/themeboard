/*
 * What: the list of all widgets.
 * Why:  the palette, inspector, canvas, file checks and exports look widgets up here.
 * How:  joins the category files and gives every addable widget the common properties. To add a
 *       widget, define it in its category file and add its name to WIDGET_TYPES in
 *       model/types.ts; type checking fails until both are done.
 * Connected files: widgets/*.tsx (the definitions), widgets/common.ts (common properties),
 *       model/types.ts (the names).
 * Imports: the category files, the common fields and the types.
 */
import type { WidgetType } from '../model/types.ts';
import { COMMON_FIELDS } from './common.ts';
import { data } from './data.tsx';
import type { Widget } from './define.ts';
import { feedback } from './feedback.tsx';
import { forms } from './forms.tsx';
import { layout } from './layout.tsx';
import { media } from './media.tsx';
import { navigation } from './navigation.tsx';
import { typography } from './typography.tsx';

const all: Record<WidgetType, Widget> = { ...layout, ...typography, ...forms, ...navigation, ...feedback, ...data, ...media };

// A dialog is hidden until a button opens it. "Hidden at first" would keep it invisible even
// then, while the browser blocks the rest of the page.
const { startHidden: _startHidden, ...dialogFields } = COMMON_FIELDS;

export const WIDGETS = Object.fromEntries(
  Object.entries(all).map(([type, widget]) => [
    type,
    // Widgets without a category (page, tab, accordion item) are parts of others.
    widget.category ? { ...widget, fields: { ...widget.fields, ...(type === 'dialog' ? dialogFields : COMMON_FIELDS) } } : widget,
  ]),
) as Record<WidgetType, Widget>;
