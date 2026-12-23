import { ChangeDetectionStrategy, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { IconComponent, IconName } from '../icon/icon.component';

/**
 * The list of things you can add: a sheet at the bottom on small screens, a menu under the button from `lg` up.
 * To support a new kind of reading, add its entry to `types`.
 *
 * @example
 * <button (click)="menu.open(button)" #button>Add reading</button>
 * <app-add-reading-menu #menu />
 */
@Component({
    selector: 'app-add-reading-menu',
    imports: [RouterLink, IconComponent],
    templateUrl: './add-reading-menu.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AddReadingMenuComponent {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly position = signal({ top: 0, right: 0 });

  protected readonly types: { label: string; icon: IconName; link: string }[] = [
    { label: 'Weight', icon: 'scale', link: '/weight/add' },
    { label: 'Blood pressure', icon: 'heart', link: '/blood-pressure/add' },
  ];

  constructor() {
    // Covers both picking a type and the browser's back button.
    inject(Router).events.pipe(filter(e => e instanceof NavigationStart), takeUntilDestroyed())
      .subscribe(() => this.close());
  }

  open(trigger: HTMLElement): void {
    const { bottom, right } = trigger.getBoundingClientRect();
    this.position.set({ top: bottom + 8, right: document.documentElement.clientWidth - right });
    this.dialog().nativeElement.showModal();
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  /** The content fills the dialog, so a click on the dialog itself is a click on the backdrop. */
  protected onClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.close();
    }
  }
}
