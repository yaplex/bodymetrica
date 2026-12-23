import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../icon/icon.component';

/** Shown in place of the chart and list until the first reading is saved. */
@Component({
    selector: 'app-empty-state',
    imports: [RouterLink, IconComponent],
    host: { class: 'flex flex-col items-center gap-3 py-10 text-center' },
    template: `
      <svg aria-hidden="true" width="220" height="100" viewBox="0 0 220 100">
        <path d="M10 22h200M10 52h200M10 82h200" class="stroke-line" />
        <path d="M20 28 62 38l46 10 44 14 48 12" fill="none" class="stroke-primary/50" stroke-width="2.5"
          stroke-dasharray="2 7" stroke-linecap="round" />
        <circle cx="200" cy="74" r="7" class="fill-primary" />
      </svg>
      <h2 class="mt-2 text-[22px] leading-7 font-medium">{{ title() }}</h2>
      <p class="text-ink-muted">Add your first one to start your history.</p>
      <a [routerLink]="link()" class="btn-primary mt-2"><app-icon name="plus" class="size-5" />{{ action() }}</a>`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EmptyStateComponent {
  readonly title = input.required<string>();
  readonly action = input.required<string>();
  readonly link = input.required<string>();
}
