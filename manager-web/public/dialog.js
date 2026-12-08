'use strict';

/**
 * Componentes de dialogo (modal) reutilizaveis.
 * confirmDialog(opts) -> Promise<boolean>
 * promptDialog(opts)  -> Promise<string|null>
 * formDialog(opts)    -> Promise<object|null>
 */

function build(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function openDialog(options) {
  const {
    title,
    message = '',
    fields = [],
    confirmText = 'Confirmar',
    cancelText = 'Cancelar',
    danger = false,
    mode = 'confirm',
    closeOnBackdrop = true,
    content = null,
    hideCancel = false,
  } = options;

  return new Promise((resolve) => {
    const previousFocus = document.activeElement;
    const backdrop = build('div', 'modal-backdrop');
    const modal = build('div', 'modal');
    if (options.wide) modal.classList.add('wide');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');

    const heading = build('h3', 'modal-title', title);
    heading.id = `modal-title-${Date.now()}`;
    modal.setAttribute('aria-labelledby', heading.id);

    const notice = build('div', 'modal-notice');
    notice.hidden = true;

    const form = build('form', 'modal-form');
    if (message) form.append(build('p', 'modal-message', message));
    if (content) form.append(content);

    const inputs = [];
    for (const field of fields) {
      const label = build('label', 'modal-field');
      label.append(document.createTextNode(field.label));
      const input = field.type === 'select'
        ? document.createElement('select')
        : document.createElement('input');
      if (input.tagName === 'SELECT') {
        const groups = new Map();
        for (const option of field.options || []) {
          const item = document.createElement('option');
          item.value = option.value;
          item.textContent = option.label;
          if (option.group) {
            if (!groups.has(option.group)) {
              const group = document.createElement('optgroup');
              group.label = option.group;
              groups.set(option.group, group);
              input.append(group);
            }
            groups.get(option.group).append(item);
          } else {
            input.append(item);
          }
        }
        input.value = field.value ?? (field.options?.[0]?.value ?? '');
      } else {
        input.type = field.type || 'text';
        input.value = field.value ?? '';
        input.placeholder = field.placeholder || '';
      }
      input.required = field.required !== false;
      if (field.maxLength && input.tagName === 'INPUT') input.maxLength = field.maxLength;
      if (field.type === 'number') {
        if (field.min !== undefined) input.min = field.min;
        if (field.max !== undefined) input.max = field.max;
      }
      label.append(input);
      form.append(label);
      inputs.push(input);
    }

    const actions = build('div', 'modal-actions');
    const cancel = build('button', 'ghost', cancelText);
    cancel.type = 'button';
    const confirm = build('button', danger ? 'danger' : '', confirmText);
    confirm.type = 'submit';
    actions.append(cancel, confirm);
    if (hideCancel) cancel.remove();
    form.append(actions);

    modal.append(heading, notice, form);
    backdrop.append(modal);

    let settled = false;
    function close(result) {
      if (settled) return;
      settled = true;
      document.removeEventListener('keydown', onKey);
      backdrop.remove();
      if (previousFocus && previousFocus.focus) previousFocus.focus();
      resolve(result);
    }

    const cancelValue = mode === 'confirm' ? false : null;

    function collect() {
      if (mode === 'confirm') return true;
      if (mode === 'prompt') return inputs[0] ? inputs[0].value.trim() : null;
      const data = {};
      fields.forEach((field, index) => {
        data[field.name] = inputs[index].value.trim();
      });
      return data;
    }

    function onKey(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        close(cancelValue);
      }
    }

    cancel.addEventListener('click', () => close(cancelValue));
    backdrop.addEventListener('mousedown', (event) => {
      if (closeOnBackdrop && event.target === backdrop) close(cancelValue);
    });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      if (options.onSubmit) {
        confirm.disabled = true;
        try {
          const result = await options.onSubmit();
          if (result !== false) close(result === undefined ? true : result);
        } catch (err) {
          if (options.onError) options.onError(err);
        } finally {
          confirm.disabled = false;
        }
        return;
      }
      close(collect());
    });

    document.addEventListener('keydown', onKey);
    document.body.append(backdrop);
    (inputs[0] || confirm).focus();
    if (inputs[0] && typeof inputs[0].select === 'function') inputs[0].select();
  });
}

export function confirmDialog(options) {
  return openDialog(options);
}

export function promptDialog(options) {
  return openDialog({ ...options, fields: [options.field], mode: 'prompt' });
}

export function formDialog(options) {
  return openDialog({ ...options, mode: 'form' });
}

export function contentDialog(options) {
  return openDialog({ ...options, mode: 'confirm', hideCancel: !options.onSubmit, confirmText: options.confirmText || 'Fechar' });
}
