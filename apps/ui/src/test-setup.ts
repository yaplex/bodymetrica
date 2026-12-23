// jsdom has no showModal() or close() on <dialog>. These cover what the app relies on:
// the open state, and the initial focus browsers give (autofocus, else the first focusable element).
const focusable = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement): void {
  if (this.open) {
    throw new DOMException('The dialog is already open.', 'InvalidStateError');
  }
  this.open = true;
  (this.querySelector<HTMLElement>('[autofocus]') ?? this.querySelector<HTMLElement>(focusable))?.focus();
};

HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement): void {
  if (this.open) {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  }
};
