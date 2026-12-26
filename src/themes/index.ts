/*
 * What: the list of all themes.
 * Why:  the theme picker, the canvas, the file checks and the exports read themes from here.
 * How:  to add a theme, write one file like the others in this folder, import it here and add
 *       one line to THEMES. The key becomes its data-theme name; never change it later, because
 *       saved projects use it.
 * Connected files: themes/*.ts (one file per theme), studio/ThemesPanel.tsx (the picker),
 *       studio/Canvas.tsx, export/css.ts, model/parse.ts.
 * Imports: the ten themes, and the type of a theme.
 */
import { claymorphism } from './claymorphism.ts';
import { darkMode } from './dark-mode.ts';
import { editorial } from './editorial.ts';
import { glassmorphism } from './glassmorphism.ts';
import { handDrawn } from './hand-drawn.ts';
import { material } from './material.ts';
import { minimalism } from './minimalism.ts';
import { neobrutalism } from './neobrutalism.ts';
import { neumorphism } from './neumorphism.ts';
import { terminal } from './terminal.ts';
import type { Theme } from './theme.ts';

export const THEMES: Readonly<Record<string, Theme>> = {
  minimalism,
  'dark-mode': darkMode,
  material,
  glassmorphism,
  neumorphism,
  claymorphism,
  neobrutalism,
  editorial,
  terminal,
  'hand-drawn': handDrawn,
};
