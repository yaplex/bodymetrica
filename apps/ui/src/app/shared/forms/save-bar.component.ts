import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

/** Submit button of an "Add reading" form, with the message shown when saving failed. */
@Component({
    selector: 'app-save-bar',
    imports: [IconComponent],
    host: { class: 'mt-auto flex flex-col gap-4' },
    template: `
      @if (failed()) {
        <p role="alert" class="flex gap-2.5 rounded-btn bg-error-bg p-3.5 text-[15px] leading-[22px] text-error">
          <app-icon name="alert" class="size-[22px]" />
          Your reading was not saved. Check your connection and try again.
        </p>
      }
      <button type="submit" class="btn-primary min-h-14 w-full sm:min-h-12" [disabled]="saving() || disabled()">
        {{ saving() ? 'Saving...' : failed() ? 'Try again' : label() }}
      </button>`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SaveBarComponent {
  readonly label = input.required<string>();
  readonly saving = input(false);
  readonly failed = input(false);
  readonly disabled = input(false);
}
