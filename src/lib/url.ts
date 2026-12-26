/*
 * What: the rules for web addresses that users type.
 * Why:  an address such as "javascript:..." would run code in the finished page.
 * How:  only known-good beginnings are allowed; everything else gives undefined, and the caller
 *       leaves the address out. This is the only place that decides it.
 * Connected files: widgets/*.tsx (render links and media), export/dropped.ts (tells the user),
 *       studio/Fields.tsx (warns while typing).
 * Imports: none.
 */

/** What an address is for. Each use has its own rules. */
export type UrlUse = 'link' | 'image' | 'media' | 'form';

/** The rule for each use, in words, for messages to the user. */
export const URL_RULES: Record<UrlUse, string> = {
  link: 'Links must start with http:// or https://, or name a section, such as #prices.',
  image: 'Images must start with http://, https:// or data:image/.',
  media: 'Video and audio must start with http:// or https://.',
  form: 'The address must start with https://, so that nobody can read the answers on the way.',
};

/** Returns the address when it is allowed for this use, or undefined when it must be left out. */
export function safeUrl(value: string, use: UrlUse): string | undefined {
  const text = value.trim();
  // "#pricing" jumps to a section, "#" to the top of the page. \p{L}, \p{M} and \p{N} are the
  // letters, accents and digits of every alphabet.
  if (use === 'link' && /^#[\p{L}\p{M}\p{N}_-]*$/u.test(text)) return text;
  // An image stored inside the page itself. Never allowed for links.
  if (use === 'image' && /^data:image\//i.test(text)) return text;
  // What people type into a form is private, so it only travels encrypted.
  if (!(use === 'form' ? /^https:\/\//i : /^https?:\/\//i).test(text)) return undefined;
  // The browser's own parser rejects broken addresses and encodes odd characters.
  return URL.canParse(text) ? new URL(text).href : undefined;
}

/** Turns a YouTube or Vimeo page address into its player address, or undefined for other sites. */
export function videoEmbed(url: string): string | undefined {
  // Only the video id is taken over, so nothing else from the user reaches the player address.
  const youtube =
    /^https?:\/\/(?:www\.|m\.)?(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})(?![\w-])/.exec(url);
  if (youtube) return `https://www.youtube-nocookie.com/embed/${youtube[1]}`;
  const vimeo = /^https?:\/\/(?:www\.|player\.)?vimeo\.com\/(?:video\/)?(\d{6,12})(?!\d)/.exec(url);
  return vimeo ? `https://player.vimeo.com/video/${vimeo[1]}` : undefined;
}
