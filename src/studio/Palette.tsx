/*
 * What: the "Add" panel, the library of all widgets.
 * Why:  people need to find a widget quickly and put it where they want it.
 * How:  a search field over a list of buttons in categories. A button can be dragged onto the
 *       canvas or the layers list. A click or Enter adds the widget next to the selected one.
 * Connected files: App.tsx (adds the widget), studio/dnd.ts (starts the drag),
 *       widgets/index.ts (the widgets).
 * Imports:
 *   - Search: the icon in the search field
 *   - useState: the text being searched for
 *   - make: builds a new widget
 *   - WIDGET_TYPES, WidgetType: the names of all widgets
 *   - CATEGORIES, WIDGETS: the sections and the widgets
 *   - endDrag, startDrag: dragging
 */
import { Search } from 'lucide-react';
import { useState } from 'react';
import { make } from '../model/tree.ts';
import { WIDGET_TYPES, type WidgetType } from '../model/types.ts';
import { CATEGORIES } from '../widgets/define.ts';
import { WIDGETS } from '../widgets/index.ts';
import { endDrag, startDrag } from './dnd.ts';

export function Palette({ onAdd }: { onAdd(type: WidgetType): void }) {
  const [search, setSearch] = useState('');
  const words = search.trim().toLowerCase();
  // A widget matches by its own name or by the name of its category.
  const sections = CATEGORIES.map((category) => ({
    category,
    types: WIDGET_TYPES.filter((type) => WIDGETS[type].category === category && `${WIDGETS[type].label} ${category}`.toLowerCase().includes(words)),
  })).filter(({ types }) => types.length > 0);

  return (
    <div className="p-4 pt-3">
      <label className="relative block">
        <Search size={15} className="absolute top-2 left-2.5 text-mid" aria-hidden="true" />
        <input type="search" className="input pl-8!" placeholder="Search widgets" aria-label="Search widgets" value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      {sections.length === 0 && <p className="py-6 text-center text-[13px] text-mid">No widget is called “{search.trim()}”.</p>}
      {sections.map(({ category, types }) => (
        <section key={category} className="pt-4" aria-label={category}>
          <h3 className="pb-2 text-xs font-semibold text-mid">{category}</h3>
          <ul className="grid grid-cols-3 gap-1.5">
            {types.map((type) => {
              const { icon: Icon, label } = WIDGETS[type];
              return (
                // The list entry takes the mouse, because Firefox cannot drag a <button>. The
                // button inside takes the keyboard; its click travels up to the same handler.
                // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
                <li
                  key={type}
                  draggable
                  onDragStart={(event) => startDrag(event.nativeEvent, { node: make([type]), isNew: true }, label)}
                  onDragEnd={endDrag}
                  onClick={() => onAdd(type)}
                  className="cursor-grab rounded-lg border border-line bg-white hover:border-cobalt hover:bg-sky active:cursor-grabbing"
                >
                  <button type="button" className="pointer-events-none flex h-[62px] w-full flex-col items-center justify-center gap-1.5 rounded-lg px-1 text-[11.5px] leading-none font-medium">
                    <Icon size={18} strokeWidth={1.7} aria-hidden="true" />
                    {label}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
