import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LoadStatus } from '../load-status';

/** What a panel shows while its readings load, or when they fail to load. */
@Component({
    selector: 'app-list-status',
    host: { class: 'block' },
    template: `
      @if (status() === 'error') {
        <div role="alert" class="flex flex-col items-start gap-4">
          <p class="text-base text-ink-body">Your readings could not be loaded. Check your connection and try again.</p>
          <button type="button" (click)="retry.emit()"
            class="min-h-12 rounded-btn border border-field bg-white px-5 font-medium hover:bg-surface">Try again</button>
        </div>
      } @else {
        <div role="status" class="flex animate-pulse flex-col gap-4 motion-reduce:animate-none">
          <span class="sr-only">Loading your readings</span>
          <div class="h-16 w-40 rounded-btn bg-track"></div>
          <div class="h-44 rounded-btn bg-track"></div>
        </div>
      }`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ListStatusComponent {
  readonly status = input.required<LoadStatus>();
  readonly retry = output<void>();
}
