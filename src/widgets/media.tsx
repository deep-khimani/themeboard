/*
 * What: the media widgets: Image, Icon, Video, Audio and Carousel.
 * Why:  pictures and sound carry much of a page, and they are where unsafe addresses could enter.
 * How:  native media elements with the browser's own controls. Every address passes safeUrl();
 *       YouTube and Vimeo links become their official players.
 * Connected files: widgets/define.ts (the contract), widgets/index.ts (registers them),
 *       lib/url.ts (address rules), runtime/page.js (carousel buttons).
 * Imports:
 *   - lucide icons: pictures for the palette
 *   - safeUrl, videoEmbed: check addresses and find video players
 *   - defineWidget: declares a widget
 *   - icon: draws icons
 */
import { AudioLines, GalleryHorizontal, Image, Smile, Video } from 'lucide-react';
import { safeUrl, videoEmbed } from '../lib/url.ts';
import { defineWidget } from './define.ts';
import { icon } from './icons.tsx';

export const media = {
  image: defineWidget({
    label: 'Image',
    category: 'Media',
    icon: Image,
    styles: ['box', 'width', 'maxWidth', 'marginTop', 'marginBottom'],
    parts: { box: '.ui-image-frame' },
    fields: {
      src: { kind: 'url', label: 'Image', default: '', use: 'image' },
      alt: { kind: 'text', label: 'Description', default: '', max: 300, hint: 'Say what the image shows, for people who cannot see it.' },
      caption: { kind: 'text', label: 'Caption', default: '', max: 300 },
      ratio: { kind: 'choice', label: 'Shape', default: 'wide', options: { original: 'As it is', wide: 'Wide (16:9)', photo: 'Photo (4:3)', square: 'Square', tall: 'Tall (3:4)' } },
      fit: { kind: 'choice', label: 'Fit', default: 'cover', options: { cover: 'Fill the shape', contain: 'Show all of it' } },
    },
    css: `.ui-image { display: flex; flex-direction: column; gap: 0.6em; }
.ui-image-frame { width: 100%; height: auto; border-radius: var(--radius-lg); }
.ui-image:where([data-ratio='wide']) > .ui-image-frame { aspect-ratio: 16 / 9; }
.ui-image:where([data-ratio='photo']) > .ui-image-frame { aspect-ratio: 4 / 3; }
.ui-image:where([data-ratio='square']) > .ui-image-frame { aspect-ratio: 1; }
.ui-image:where([data-ratio='tall']) > .ui-image-frame { aspect-ratio: 3 / 4; }
.ui-image:where([data-fit='cover']) > .ui-image-frame { object-fit: cover; }
.ui-image:where([data-fit='contain']) > .ui-image-frame { object-fit: contain; }
/* Stands in until an image is chosen: soft shapes in the theme's own colours. */
.ui-image-empty {
  display: grid;
  place-items: center;
  min-height: 140px;
  color: var(--on-primary);
  background:
    radial-gradient(circle at 78% 24%, var(--accent) 0 16%, transparent 16.5%),
    linear-gradient(155deg, transparent 58%, color-mix(in srgb, var(--on-primary) 30%, transparent) 58.3%),
    var(--primary);
}
.ui-image-caption { font-size: 0.875em; color: var(--muted); }
`,
    render: ({ p, ctx }) => {
      const src = safeUrl(p.src, 'image');
      return (
        <figure className="ui-image ui-wide" data-ratio={p.ratio} data-fit={p.fit}>
          {src ? (
            <img className="ui-image-frame" src={src} alt={p.alt} loading="lazy" />
          ) : (
            <div className="ui-image-frame ui-image-empty" role="img" aria-label={p.alt || 'Placeholder image'}>
              {icon('image', 36)}
            </div>
          )}
          {p.caption && (
            <figcaption className="ui-image-caption" {...ctx.edit('caption')}>
              {p.caption}
            </figcaption>
          )}
        </figure>
      );
    },
  }),

  icon: defineWidget({
    label: 'Icon',
    category: 'Media',
    icon: Smile,
    styles: ['color', 'box', 'marginTop', 'marginBottom'],
    fields: {
      icon: { kind: 'icon', label: 'Icon', default: 'sparkles' },
      size: { kind: 'number', label: 'Size', default: 28, min: 12, max: 200, step: 2, unit: 'px' },
      tile: { kind: 'toggle', label: 'On a colored tile', default: false },
      label: { kind: 'text', label: 'Meaning', default: '', max: 80, hint: 'Leave empty when the icon is only decoration.' },
    },
    css: `.ui-icon { flex: none; display: grid; place-items: center; width: fit-content; line-height: 0; color: var(--link); }
.ui-icon:where([data-tile]) { padding: 0.75rem; background: var(--accent); color: var(--on-accent); border-radius: var(--radius-sm); }
`,
    render: ({ p }) => (
      <span className="ui-icon" data-tile={p.tile || undefined} {...(p.label && { role: 'img', 'aria-label': p.label })}>
        {icon(p.icon, p.size)}
      </span>
    ),
  }),

  video: defineWidget({
    label: 'Video',
    category: 'Media',
    icon: Video,
    styles: ['box', 'size'],
    fields: {
      src: { kind: 'url', label: 'Video', default: '', use: 'media', hint: 'A YouTube or Vimeo link, or the address of an .mp4 or .webm file. YouTube only plays on a published page, not in a file opened from your computer.' },
      title: { kind: 'text', label: 'Title', default: 'Video', hint: 'Screen readers read this.' },
      poster: { kind: 'url', label: 'Preview image', default: '', use: 'image', hint: 'For video files only.' },
    },
    css: `.ui-video { display: grid; aspect-ratio: 16 / 9; overflow: hidden; background: #000000; color: #ffffff; border-radius: var(--radius-lg); }
.ui-video > * { width: 100%; height: 100%; }
.ui-video > .ui-svg { place-self: center; width: 56px; height: 56px; }
`,
    render: ({ p }) => {
      const src = safeUrl(p.src, 'media');
      const player = src && videoEmbed(src);
      return (
        <div className="ui-video ui-wide">
          {player ? (
            <iframe src={player} title={p.title || 'Video'} loading="lazy" allowFullScreen allow="fullscreen; picture-in-picture; encrypted-media" referrerPolicy="strict-origin-when-cross-origin" />
          ) : src ? (
            // oxlint-disable-next-line jsx-a11y/media-has-caption -- the file is the user's own; there is no caption file to add
            <video src={src} aria-label={p.title || 'Video'} poster={safeUrl(p.poster, 'image')} controls preload="metadata" playsInline />
          ) : (
            icon('play', 56)
          )}
        </div>
      );
    },
  }),

  audio: defineWidget({
    label: 'Audio',
    category: 'Media',
    icon: AudioLines,
    styles: ['text', 'align', 'size'],
    fields: {
      src: { kind: 'url', label: 'Sound file', default: '', use: 'media', hint: 'The address of an .mp3, .ogg or .wav file.' },
      title: { kind: 'text', label: 'Title', default: 'Episode 1: Where it began' },
    },
    css: `.ui-audio { display: flex; flex-direction: column; gap: 0.6em; font-weight: 600; }
.ui-audio audio { width: 100%; }
`,
    render: ({ p, ctx }) => (
      <figure className="ui-audio ui-wide">
        {p.title && (
          <figcaption {...ctx.edit('title')}>{p.title}</figcaption>
        )}
        {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- the same as for videos */}
        <audio src={safeUrl(p.src, 'media')} aria-label={p.title || 'Audio'} controls preload="none" />
      </figure>
    ),
  }),

  // Slides next to each other that snap into place. Any widget can be a slide.
  carousel: defineWidget({
    label: 'Carousel',
    category: 'Media',
    icon: GalleryHorizontal,
    accepts: true,
    styles: ['text', 'align', 'box', 'gap', 'size'],
    parts: { gap: '.ui-carousel-track' },
    start: [['image', { alt: 'First slide' }], ['image', { alt: 'Second slide' }], ['image', { alt: 'Third slide' }]],
    fields: {
      label: { kind: 'text', label: 'Name', default: 'Gallery', hint: 'Only screen readers read this.' },
      slides: { kind: 'number', label: 'Slides next to each other', default: 1, min: 1, max: 5, hint: 'On mobile there is always one.' },
    },
    vars: (props) => ({ '--slides': Number(props.slides) }),
    behaviors: () => ['carousel'],
    needs: ['button'],
    css: `.ui-carousel { display: flex; flex-direction: column; gap: calc(var(--space) * 14px); }
.ui-carousel-track { --gap: calc(var(--space) * 18px); display: flex; gap: var(--gap); overflow-x: auto; scroll-snap-type: x mandatory; border-radius: var(--radius-lg); }
.ui-carousel-track > * { flex: 0 0 calc((100% - var(--gap) * (var(--slides) - 1)) / var(--slides)); min-width: 0; scroll-snap-align: start; }
.ui-carousel-buttons { display: flex; justify-content: flex-end; gap: 8px; }
@media (max-width: 600px) { .ui-carousel-track > * { flex-basis: 100%; } }
@media (prefers-reduced-motion: no-preference) { .ui-carousel-track { scroll-behavior: smooth; } }
`,
    render: ({ p, children }) => (
      <section className="ui-carousel ui-wide" aria-roledescription="carousel" aria-label={p.label}>
        <div className="ui-carousel-track" role="group" aria-label="Slides" tabIndex={0}>
          {children}
        </div>
        <div className="ui-carousel-buttons">
          <button className="ui-button" type="button" data-variant="outline" data-icon="only" data-slide="-1" aria-label="Previous slide">
            {icon('chevron-left')}
          </button>
          <button className="ui-button" type="button" data-variant="outline" data-icon="only" data-slide="1" aria-label="Next slide">
            {icon('chevron-right')}
          </button>
        </div>
      </section>
    ),
  }),
};
