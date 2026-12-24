import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

/**
 * Frame of the forms that add a reading: full screen on phones, a centered dialog from `sm` up.
 * Close and Save are in a header that stays in view while the form scrolls or the on-screen keyboard is open.
 * Save submits the projected form, which must have the id `add-reading-form`.
 *
 * @example
 * <app-add-reading-dialog heading="Add weight" [saving]="saving()" [failed]="failed()" (closed)="close()">
 *   <form id="add-reading-form" (ngSubmit)="save()">...</form>
 * </app-add-reading-dialog>
 */
@Component({
    selector: 'app-add-reading-dialog',
    imports: [IconComponent],
    templateUrl: './add-reading-dialog.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AddReadingDialogComponent implements AfterViewInit {
  readonly heading = input.required<string>();
  readonly saving = input(false);
  readonly failed = input(false);
  readonly saveDisabled = input(false);
  readonly closed = output<void>();

  /** The part of the page not covered by the on-screen keyboard; null to use the whole page. */
  protected readonly visibleArea = signal<{ top: string; height: string } | null>(null);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    this.followVisibleArea();
  }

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

  /** The keyboard shrinks and moves the visual viewport, but not the page, so CSS alone can't keep the header in view. */
  private followVisibleArea(): void {
    const viewport = window.visualViewport;
    if (!viewport) {
      return;
    }

    // While the user is zoomed in, the visual viewport is the zoomed part: don't fit the dialog into it.
    const update = () => this.visibleArea.set(
      viewport.scale > 1.01 ? null : { top: `${viewport.offsetTop}px`, height: `${viewport.height}px` });
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    inject(DestroyRef).onDestroy(() => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    });
  }
}
