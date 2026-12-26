/*
 * What: the feedback widgets: Alert, Dialog, Progress bar, Spinner, Skeleton and Tooltip.
 * Why:  a page has to tell people what happened, what is loading and what needs an answer.
 * How:  dialogs are native <dialog> elements, so the browser handles focus and the Escape key.
 *       Everything else is plain HTML with the matching roles.
 * Connected files: widgets/define.ts (the contract), widgets/index.ts (registers them),
 *       runtime/page.js (opens dialogs, closes alerts, shows messages).
 * Imports:
 *   - lucide icons: pictures for the palette
 *   - defineWidget: declares a widget
 *   - icon: draws icons inside the widgets
 */
import { AppWindow, LoaderCircle, MessageCircleQuestionMark, RectangleEllipsis, ScanText, TriangleAlert } from 'lucide-react';
import { defineWidget } from './define.ts';
import { icon } from './icons.tsx';

/** The kinds of message, and the icon of each. Colour alone never carries the meaning. */
const TONES = { info: 'Info', success: 'Success', warning: 'Warning', danger: 'Danger' } as const;
const TONE_ICONS = { info: 'info', success: 'check', warning: 'triangle-exclamation-point', danger: 'x' } as const;

export const feedback = {
  alert: defineWidget({
    label: 'Alert',
    category: 'Feedback',
    icon: TriangleAlert,
    styles: ['text', 'align', 'box', 'size'],
    fields: {
      tone: { kind: 'choice', label: 'Kind', default: 'info', options: TONES },
      title: { kind: 'text', label: 'Title', default: 'Good to know' },
      text: { kind: 'text', label: 'Text', default: 'We are closed on Monday and back on Tuesday at nine.', long: true, max: 1000 },
      dismiss: { kind: 'toggle', label: 'Can be closed', default: true },
    },
    behaviors: (props) => (props.dismiss ? ['dismiss'] : []),
    css: `.ui-alert { display: flex; align-items: flex-start; gap: 0.8em; padding: 0.95em 1.1em; text-align: left; border: 0 solid currentColor; border-radius: var(--radius-lg); }
.ui-alert > .ui-svg { margin-top: 0.15em; }
.ui-alert:where([data-tone='info']) { background: var(--info); color: var(--on-info); }
.ui-alert:where([data-tone='success']) { background: var(--success); color: var(--on-success); }
.ui-alert:where([data-tone='warning']) { background: var(--warning); color: var(--on-warning); }
.ui-alert:where([data-tone='danger']) { background: var(--danger); color: var(--on-danger); }
.ui-alert-body { flex: 1; min-width: 0; }
.ui-alert-title { font-weight: 700; }
.ui-alert-close { display: grid; place-items: center; width: 32px; height: 32px; padding: 0; margin: -3px -6px -3px 0; background: none; cursor: pointer; }
`,
    render: ({ p, ctx }) => (
      <div className="ui-alert ui-wide" data-tone={p.tone} role="note">
        {icon(TONE_ICONS[p.tone])}
        <div className="ui-alert-body">
          {p.title && (
            <p className="ui-alert-title" {...ctx.edit('title')}>
              {p.title}
            </p>
          )}
          {p.text && <p {...ctx.edit('text')}>{p.text}</p>}
        </div>
        {p.dismiss && (
          <button className="ui-alert-close" type="button" data-dismiss="" aria-label="Close">
            {icon('x')}
          </button>
        )}
      </div>
    ),
  }),

  // A window over the page. While editing it lies open in the page, so it can be filled.
  dialog: defineWidget({
    label: 'Dialog',
    category: 'Feedback',
    icon: AppWindow,
    accepts: true,
    styles: ['text', 'align', 'box', 'gap', 'width', 'maxWidth', 'minHeight'],
    parts: { gap: '.ui-dialog-body' },
    start: [['text', { text: 'Ask one clear question or show one thing here.' }], ['button', { label: 'Got it', action: 'close' }]],
    fields: { title: { kind: 'text', label: 'Title', default: 'One more thing', max: 160, hint: 'The dialog stays closed on the page. A button opens it: On click → Open a dialog.' } },
    behaviors: () => ['dialog'],
    css: `.ui-dialog { --align: left; width: min(100% - 32px, 520px); max-height: calc(100% - 32px); padding: 0; overflow: auto; box-shadow: var(--shadow-lg); text-align: left; }
/* Only open dialogs may get a display value, or closed ones would show. */
.ui-dialog::backdrop { background: rgba(0, 0, 0, 0.55); }
.ui-dialog-body { display: flex; flex-direction: column; gap: calc(var(--space) * 16px); padding: calc(var(--space) * 24px); }
.ui-dialog-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
.ui-dialog-title { font-family: var(--font-heading); font-size: calc(var(--heading-scale) * 1.4rem); font-weight: var(--heading-weight); letter-spacing: var(--heading-spacing); line-height: 1.2; }
.ui-dialog-close { flex: none; display: grid; place-items: center; width: 40px; height: 40px; margin: -8px -10px 0 0; padding: 0; background: none; cursor: pointer; }
.ui-dialog > .ui-toast { margin: 0 16px 16px; }
@media (prefers-reduced-motion: no-preference) {
  .ui-dialog[open] { animation: ui-dialog-in 0.2s ease-out; }
  @keyframes ui-dialog-in { from { opacity: 0; translate: 0 12px; } }
}
`,
    render: ({ p, name, ctx, children }) => {
      const body = (
        <div className="ui-dialog-body">
          <div className="ui-dialog-head">
            <h2 className="ui-dialog-title" id={`${name}-title`} {...ctx.edit('title')}>
              {p.title}
            </h2>
            <button className="ui-dialog-close" type="button" data-close-dialog="" aria-label="Close">
              {icon('x')}
            </button>
          </div>
          {children}
        </div>
      );
      if (ctx.editing) return <div className="ui-dialog ui-surface">{body}</div>;
      return (
        <dialog className="ui-dialog ui-surface" aria-labelledby={`${name}-title`}>
          {body}
        </dialog>
      );
    },
  }),

  progress: defineWidget({
    label: 'Progress bar',
    category: 'Feedback',
    icon: RectangleEllipsis,
    styles: ['text', 'size'],
    fields: {
      label: { kind: 'text', label: 'Label', default: 'Storage used' },
      value: { kind: 'number', label: 'Value', default: 64, min: 0, max: 100, unit: '%' },
    },
    css: `.ui-progress { display: flex; flex-direction: column; gap: 0.5em; text-align: left; }
.ui-progress-head { display: flex; justify-content: space-between; gap: 1em; font-size: 0.92em; }
.ui-progress-value { flex: none; font-variant-numeric: tabular-nums; }
.ui-progress-track { height: 0.6em; overflow: hidden; border-radius: 99px; background: color-mix(in srgb, var(--primary) 22%, transparent); }
.ui-progress-bar { height: 100%; border-radius: inherit; background: var(--primary); }
`,
    render: ({ p, name, ctx }) => (
      <div className="ui-progress ui-wide">
        <div className="ui-progress-head">
          <span id={`${name}-label`} {...ctx.edit('label')}>
            {p.label}
          </span>
          <span className="ui-progress-value">{`${p.value}%`}</span>
        </div>
        <div className="ui-progress-track" role="progressbar" aria-labelledby={`${name}-label`} aria-valuenow={p.value} aria-valuemin={0} aria-valuemax={100}>
          <div className="ui-progress-bar" style={{ width: `${p.value}%` }} />
        </div>
      </div>
    ),
  }),

  spinner: defineWidget({
    label: 'Spinner',
    category: 'Feedback',
    icon: LoaderCircle,
    styles: ['text', 'align', 'size'],
    fields: { label: { kind: 'text', label: 'Text', default: 'Loading…', hint: 'Always give one: people who turned motion off only see this text.' } },
    css: `.ui-spinner { display: flex; align-items: center; justify-content: var(--align, start); gap: 0.7em; }
.ui-spinner::before { content: ''; flex: none; width: 1.5em; height: 1.5em; border: 3px solid color-mix(in srgb, var(--primary) 25%, transparent); border-top-color: var(--primary); border-radius: 50%; animation: ui-spin 0.9s linear infinite; }
@keyframes ui-spin { to { rotate: 360deg; } }
`,
    render: ({ p, ctx }) => (
      <div className="ui-spinner" role="status">
        <span {...ctx.edit('label')}>{p.label}</span>
      </div>
    ),
  }),

  // Grey shapes that stand in for content that is still loading.
  skeleton: defineWidget({
    label: 'Skeleton',
    category: 'Feedback',
    icon: ScanText,
    styles: ['size'],
    fields: {
      lines: { kind: 'number', label: 'Lines', default: 3, min: 1, max: 12 },
      picture: { kind: 'toggle', label: 'With a picture', default: true },
    },
    css: `.ui-skeleton { display: flex; gap: 16px; animation: ui-pulse 1.6s ease-in-out infinite; }
.ui-skeleton-picture { flex: none; width: 52px; height: 52px; border-radius: 50%; background: color-mix(in srgb, var(--text) 16%, transparent); }
.ui-skeleton-lines { flex: 1; display: flex; flex-direction: column; gap: 12px; padding-top: 6px; }
.ui-skeleton-line { height: 0.75em; border-radius: 99px; background: color-mix(in srgb, var(--text) 16%, transparent); }
.ui-skeleton-line:last-child { width: 62%; }
@keyframes ui-pulse { 50% { opacity: 0.45; } }
`,
    render: ({ p }) => (
      <div className="ui-skeleton ui-wide" role="status">
        <span className="ui-hidden">Loading</span>
        {p.picture && <div className="ui-skeleton-picture" />}
        <div className="ui-skeleton-lines">
          {Array.from({ length: p.lines }, (_, at) => (
            <div key={at} className="ui-skeleton-line" />
          ))}
        </div>
      </div>
    ),
  }),

  tooltip: defineWidget({
    label: 'Tooltip',
    category: 'Feedback',
    icon: MessageCircleQuestionMark,
    styles: ['text', 'align', 'size'],
    fields: {
      text: { kind: 'text', label: 'Text', default: 'What is this?', max: 120 },
      tip: { kind: 'text', label: 'Explanation', default: 'A short explanation that appears on hover and on keyboard focus.', max: 240 },
    },
    css: `.ui-tooltip { position: relative; width: fit-content; }
.ui-tooltip-text { padding: 0; color: inherit; background: none; cursor: help; text-decoration: underline dotted; text-underline-offset: 0.25em; }
.ui-tooltip-tip {
  position: absolute;
  bottom: calc(100% + 8px);
  left: 0;
  z-index: 20;
  width: max-content;
  max-width: min(260px, 70vw);
  padding: 8px 12px;
  font-size: 0.875rem;
  line-height: 1.4;
  text-align: left;
  color: var(--on-band);
  background: var(--band);
  border: 1px solid var(--on-band);
  border-radius: 8px;
  visibility: hidden;
}
.ui-tooltip:hover > .ui-tooltip-tip, .ui-tooltip-text:focus + .ui-tooltip-tip { visibility: visible; }
`,
    // A button takes focus, so keyboard and touch users can read the explanation too.
    render: ({ p, name, ctx }) => (
      <span className="ui-tooltip">
        <button className="ui-tooltip-text" type="button" aria-describedby={`${name}-tip`} {...ctx.edit('text')}>
          {p.text}
        </button>
        <span className="ui-tooltip-tip" role="tooltip" id={`${name}-tip`}>
          {p.tip}
        </span>
      </span>
    ),
  }),
};

/** CSS of the short messages that buttons and forms show (the "toast" behaviour). */
export const TOAST_CSS = `.ui-toasts { position: fixed; right: 16px; bottom: 16px; z-index: 40; display: flex; flex-direction: column; gap: 10px; width: min(360px, 100% - 32px); }
.ui-toast { padding: 14px 18px; text-align: left; border-left: 5px solid var(--primary); box-shadow: var(--shadow-lg); }
.ui-toast:where([data-tone='info']) { background: var(--info); color: var(--on-info); border-color: currentColor; }
.ui-toast:where([data-tone='success']) { background: var(--success); color: var(--on-success); border-color: currentColor; }
.ui-toast:where([data-tone='warning']) { background: var(--warning); color: var(--on-warning); border-color: currentColor; }
.ui-toast:where([data-tone='danger']) { background: var(--danger); color: var(--on-danger); border-color: currentColor; }
@media (prefers-reduced-motion: no-preference) {
  .ui-toast { animation: ui-toast-in 0.25s ease-out; }
  @keyframes ui-toast-in { from { opacity: 0; translate: 0 16px; } }
}
`;
