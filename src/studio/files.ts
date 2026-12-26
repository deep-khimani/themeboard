/*
 * What: files going out of the studio and into it.
 * Why:  downloading, opening a project and adding an image each need a few careful steps.
 * How:  downloads are Blobs behind a temporary link. Files from the user are checked for size
 *       and type before they are read; problems come back as messages.
 * Connected files: App.tsx (open and save), studio/ExportDialog.tsx (downloads),
 *       studio/Fields.tsx (images), model/parse.ts (checks a project's content).
 * Imports:
 *   - MAX_FILE_SIZE, TOO_LARGE, parseProject, ParseResult: limits and checks for project files
 */
import { MAX_FILE_SIZE, parseProject, TOO_LARGE, type ParseResult } from '../model/parse.ts';

/** Offers a file for download. */
export function download(name: string, content: BlobPart, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // The browser needs the address for a moment to start the download.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Says when a project file would be too large to open again. */
export function sizeWarning(text: string): string | undefined {
  return new Blob([text]).size > MAX_FILE_SIZE ? 'This project file is larger than 50 MB, so it cannot be opened here again. Remove some images and save it once more.' : undefined;
}

/** Reads and checks a project file. */
export async function readProjectFile(file: File): Promise<ParseResult> {
  // Checked before reading, so that a huge file cannot fill the memory.
  if (file.size > MAX_FILE_SIZE) return { ok: false, error: TOO_LARGE };
  try {
    return parseProject(await file.text());
  } catch {
    return { ok: false, error: 'The browser could not read it.' };
  }
}

/** Images up to this size are stored as they are; larger ones are made smaller. */
const SMALL_IMAGE = 200 * 1024;
/** The longest side of an image that was made smaller, in pixels. */
const MAX_SIDE = 1600;

/** Turns a file into a data: address. */
function dataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error('unreadable'));
    reader.readAsDataURL(file);
  });
}

/** Reads an image so that it can be stored inside the project. Throws a message for the user. */
export async function readImage(file: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp|gif|avif|svg\+xml)$/.test(file.type)) throw new Error('Choose a PNG, JPEG, WebP, GIF, AVIF or SVG image.');
  // Making a GIF smaller would stop its animation, so it stays as it is or is refused later.
  if (file.size <= SMALL_IMAGE || file.type === 'image/gif') return dataUrl(file);

  // Browser storage holds about 5 MB for the whole project, so photos are scaled down.
  const picture = await createImageBitmap(file).catch(() => {
    throw new Error('This image is damaged, or too large to be made smaller.');
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height);
  // WebP keeps transparency. Browsers that cannot write it give a PNG instead.
  return canvas.toDataURL('image/webp', 0.8);
}
