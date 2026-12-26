/*
 * What: the script behind interactive widgets: tabs, dialogs, menus, forms and so on.
 * Why:  the canvas and the exported pages run this same code, so they behave the same.
 * How:  one listener per event on the whole document finds the widget that was used. Each
 *       "region" belongs to one behaviour; an export contains only the regions it needs.
 *       It is plain JavaScript without type notes, so that it also works inside a .tsx file.
 * Connected files: canvas/frame.ts (runs it in the canvas), export/script.ts (copies it into
 *       exports), runtime/behaviors.ts (the region names), widgets/*.tsx (the data-attributes).
 * Imports: none.
 */

/** Makes the widgets on this page work. Returns a function that turns everything off again. */
export function startPage() {
  // Aborting the controller removes every listener at once.
  const controller = new AbortController();
  const { signal } = controller;

  // #region toast
  /** Shows a short message for six seconds. `from` is the button or form that asked for it. */
  const showMessage = (text = '', tone = '', from = document.body) => {
    const toast = document.createElement('div');
    toast.className = 'ui-toast ui-surface';
    toast.dataset.tone = tone;
    toast.textContent = text;
    // An open dialog covers the page, so its messages appear inside it.
    (from.closest('dialog[open]') ?? document.querySelector('dialog[open]') ?? document.querySelector('.ui-toasts'))?.append(toast);
    setTimeout(() => toast.remove(), 6000);
  };
  document.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest('[data-message]:not(form)') : null;
    if (button instanceof HTMLElement) showMessage(button.dataset.message, button.dataset.tone, button);
  }, { signal });
  // #endregion toast

  // #region form
  // A form without an address has nowhere to send to: confirm, then start over.
  document.addEventListener('submit', (event) => {
    const form = event.target;
    const message = form instanceof HTMLFormElement ? form.getAttribute('data-message') : null;
    if (!(form instanceof HTMLFormElement) || message === null) return;
    event.preventDefault();
    // An input named "reset" would hide the form's own reset(), so the original is called.
    const dialog = HTMLFormElement.prototype.closest.call(form, 'dialog');
    if (dialog instanceof HTMLDialogElement) dialog.close();
    HTMLFormElement.prototype.reset.call(form);
    showMessage(message, 'success');
  }, { signal });
  // #endregion form

  // #region tabs
  // Clicking a tab shows its panel and hides the others.
  document.addEventListener('click', (event) => {
    const tab = event.target instanceof Element ? event.target.closest('[role="tab"]') : null;
    for (const other of tab?.parentElement?.children ?? []) {
      other.setAttribute('aria-selected', String(other === tab));
      other.setAttribute('tabindex', other === tab ? '0' : '-1');
      const panel = document.getElementById(other.getAttribute('aria-controls') ?? '');
      if (panel) panel.hidden = other !== tab;
    }
  }, { signal });
  // Arrow keys, Home and End move between tabs. With Alt or Ctrl they belong to the browser.
  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const tab = event.target instanceof Element ? event.target.closest('[role="tab"]') : null;
    const tabs = [...(tab?.parentElement?.children ?? [])];
    const at = tab ? tabs.indexOf(tab) : -1;
    const next = new Map([['ArrowRight', at + 1], ['ArrowLeft', at - 1], ['Home', 0], ['End', -1]]).get(event.key);
    const target = next === undefined ? null : tabs.at(next % tabs.length);
    if (!(target instanceof HTMLElement)) return;
    event.preventDefault();
    target.focus();
    target.click();
  }, { signal });
  // #endregion tabs

  // #region dialog
  // Whether the pointer went down beside the open window. Beside it, the browser reports the
  // dialog itself. Selecting text may also end there, but it starts inside.
  let beside = false;
  document.addEventListener('pointerdown', (event) => {
    const box = event.target instanceof HTMLDialogElement ? event.target.getBoundingClientRect() : null;
    beside = box !== null && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom);
  }, { signal });
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    event.target.closest('[data-close-dialog]')?.closest('dialog')?.close();
    if (beside && event.target instanceof HTMLDialogElement) event.target.close();
    const id = event.target.closest('[data-open-dialog]')?.getAttribute('data-open-dialog');
    const dialog = id ? document.getElementById(id) : null;
    if (dialog instanceof HTMLDialogElement && !dialog.open) dialog.showModal();
    // Inside something hidden it would stay unseen and still block the page.
    if (dialog instanceof HTMLDialogElement && dialog.getClientRects().length === 0) dialog.close();
  }, { signal });
  // #endregion dialog

  // #region toggle
  /** Tells screen readers for every such button whether its widget shows. */
  const tellState = () => {
    for (const button of document.querySelectorAll('[data-toggle]')) {
      const widget = document.getElementById(button.getAttribute('data-toggle') ?? '');
      if (widget) button.setAttribute('aria-expanded', String(!widget.hidden));
    }
  };
  tellState();
  // Shows or hides another widget.
  document.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest('[data-toggle]') : null;
    const widget = document.getElementById(button?.getAttribute('data-toggle') ?? '');
    if (!widget) return;
    widget.hidden = !widget.hidden;
    tellState();
  }, { signal });
  // #endregion toggle

  // #region dismiss
  // The close button of an alert.
  document.addEventListener('click', (event) => {
    const alert = event.target instanceof Element ? event.target.closest('[data-dismiss]')?.closest('.ui-alert') : null;
    if (alert instanceof HTMLElement) alert.hidden = true;
  }, { signal });
  // #endregion dismiss

  // #region dropdown
  // A dropdown closes when the user picks a link, clicks elsewhere or presses Escape.
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    for (const menu of document.querySelectorAll('.ui-dropdown[open]')) {
      if (!menu.contains(event.target) || event.target.closest('a')) menu.removeAttribute('open');
    }
  }, { signal });
  document.addEventListener('keydown', (event) => {
    const menu = event.key === 'Escape' ? document.querySelector('.ui-dropdown[open]') : null;
    const button = menu?.querySelector('summary');
    menu?.removeAttribute('open');
    button?.focus();
  }, { signal });
  // #endregion dropdown

  // #region menu
  // The menu button that a navbar has on small screens.
  document.addEventListener('click', (event) => {
    const navbar = event.target instanceof Element ? event.target.closest('.ui-navbar') : null;
    const button = navbar?.querySelector('.ui-navbar-button');
    if (!button || !(event.target instanceof Element)) return;
    const pressed = event.target.closest('.ui-navbar-button') !== null;
    // Picking a link closes the menu again.
    if (pressed || event.target.closest('a')) {
      button.setAttribute('aria-expanded', String(pressed && button.getAttribute('aria-expanded') !== 'true'));
    }
  }, { signal });
  // #endregion menu

  // #region carousel
  // The arrow buttons scroll by one screenful of slides.
  document.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest('[data-slide]') : null;
    const track = button?.closest('.ui-carousel')?.querySelector('.ui-carousel-track');
    track?.scrollBy({ left: Number(button?.getAttribute('data-slide')) * track.clientWidth });
  }, { signal });
  // #endregion carousel

  // #region slider
  // Shows the value while a slider moves.
  document.addEventListener('input', (event) => {
    const slider = event.target;
    if (!(slider instanceof HTMLInputElement) || slider.type !== 'range') return;
    const output = slider.closest('.ui-field')?.querySelector('output');
    if (output) output.value = slider.value + (output.dataset.unit ?? '');
  }, { signal });
  // #endregion slider

  // #region radio
  // Browsers let one radio button per name be chosen inside one form. This covers the whole page.
  const radios = () => [...document.querySelectorAll('input')].filter((input) => input.type === 'radio' && input.name);
  document.addEventListener('change', (event) => {
    const chosen = radios().find((radio) => radio === event.target);
    for (const radio of radios()) {
      if (radio.name === chosen?.name && radio !== chosen) radio.checked = false;
    }
  }, { signal });
  // The same at the start: when several are chosen, the first one stays.
  const names = new Set();
  for (const radio of radios().filter((radio) => radio.checked)) {
    if (names.has(radio.name)) radio.checked = false;
    names.add(radio.name);
  }
  // #endregion radio

  return () => controller.abort();
}
