/*
 * What: the "Themes" panel.
 * Why:  the look of the whole page changes with one click, so each choice should show what it
 *       looks like.
 * How:  a small sample per theme, drawn with that theme's own colours, shapes and typeface.
 * Connected files: App.tsx (applies the choice), themes/index.ts (the themes; a new one shows up
 *       here by itself).
 * Imports: THEMES and fontsUrl, the themes and the address of their fonts.
 */
import { THEMES } from '../themes/index.ts';
import { fontsUrl } from '../themes/theme.ts';

export function ThemesPanel({ theme, onChange }: { theme: string; onChange(theme: string): void }) {
  return (
    <div className="p-4">
      {/* The typefaces of all themes, loaded when this panel opens. */}
      <link rel="stylesheet" href={fontsUrl(Object.values(THEMES).flatMap(({ fonts }) => fonts))} />
      <ul className="grid grid-cols-2 gap-x-3 gap-y-4">
        {Object.entries(THEMES).map(([id, { name, description, tokens }]) => (
          <li key={id}>
            <button type="button" aria-pressed={id === theme} title={description} onClick={() => onChange(id)} className="group block w-full rounded-lg text-left">
              <span
                aria-hidden="true"
                className="flex h-[86px] flex-col items-start justify-center gap-2 rounded-lg px-3.5 ring-1 ring-line ring-inset group-hover:ring-edge group-aria-pressed:outline-2 group-aria-pressed:outline-offset-2 group-aria-pressed:outline-cobalt"
                style={{ background: `${tokens.bgImage}, ${tokens.bg}`, color: tokens.text }}
              >
                <span
                  className="text-[25px] leading-none"
                  style={{ fontFamily: tokens.fontHeading, fontWeight: Number(tokens.headingWeight), letterSpacing: tokens.headingSpacing, textTransform: tokens.headingCase as 'none' }}
                >
                  Aa
                </span>
                <span className="flex max-w-full items-center gap-1.5">
                  {/* A button, a second button and a card. They shrink when the panel is narrow. */}
                  <span className="h-4 w-9" style={{ background: tokens.primary, borderRadius: tokens.radiusButton, border: `${tokens.borderWidth} solid ${tokens.border}`, boxShadow: tokens.shadowButton }} />
                  <span className="h-4 w-4" style={{ background: tokens.accent, borderRadius: tokens.radiusSm, border: `${tokens.borderWidth} solid ${tokens.border}` }} />
                  <span className="h-4 w-7" style={{ background: tokens.surface, borderRadius: tokens.radiusSm, border: `${tokens.borderWidth} solid ${tokens.border}` }} />
                </span>
              </span>
              <span className="block pt-2 text-[13px] leading-tight font-medium group-aria-pressed:text-cobalt">{name}</span>
              <span className="block pt-0.5 text-[11.5px] leading-snug text-mid">{description}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
