import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, input, output, viewChild } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

/** Frame of the forms that add a reading: full screen on phones, a centered dialog from `sm` up. */
@Component({
    selector: 'app-add-reading-dialog',
    imports: [IconComponent],
    templateUrl: './add-reading-dialog.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AddReadingDialogComponent implements AfterViewInit {
  readonly heading = input.required<string>();
  readonly closed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  ngAfterViewInit(): void {
    const dialog = this.dialog().nativeElement;
    dialog.showModal();
    // Start in the form's first field if it asks for it; otherwise the title has focus (autofocus).
    dialog.querySelector<HTMLElement>('[data-initial-focus]')?.focus();
  }

  /** Esc: let the route change remove the dialog, so the URL and the screen stay in step. */
  protected onCancel(event: Event): void {
    event.preventDefault();
    this.closed.emit();
  }
}
