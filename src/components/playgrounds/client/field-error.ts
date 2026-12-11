/** Keeps a field-specific description separate from the success live region. */
export function fieldError(message: HTMLElement) {
  let field: HTMLElement | undefined;
  let descriptions = '';
  function clear() {
    if (field) {
      field.removeAttribute('aria-invalid');
      if (descriptions) field.setAttribute('aria-describedby', descriptions);
      else field.removeAttribute('aria-describedby');
      field = undefined;
    }
    message.hidden = true;
    message.textContent = '';
  }
  return {
    clear,
    show(control: HTMLElement, text: string, focus = true) {
      clear();
      field = control;
      descriptions = control.getAttribute('aria-describedby') ?? '';
      message.textContent = text;
      message.hidden = false;
      control.setAttribute('aria-invalid', 'true');
      control.setAttribute('aria-describedby', [descriptions, message.id].filter(Boolean).join(' '));
      if (focus) control.focus();
    },
  };
}
