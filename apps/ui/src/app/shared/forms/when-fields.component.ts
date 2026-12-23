import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { fromInputValues, toInputValues } from '../reading-dates';

export type WhenForm = FormGroup<{ date: FormControl<string>; time: FormControl<string> }>;

/** Date and time of a reading, starting at now. The API rejects readings in the future. */
export function createWhenForm(): WhenForm {
  const now = toInputValues(new Date());
  return new FormGroup({
    date: new FormControl(now.date, { nonNullable: true, validators: Validators.required }),
    time: new FormControl(now.time, { nonNullable: true, validators: Validators.required }),
  }, { validators: notInFuture });
}

function notInFuture(group: AbstractControl): ValidationErrors | null {
  const { date, time } = group.value;
  return date && time && fromInputValues(date, time) > new Date() ? { future: true } : null;
}

@Component({
    selector: 'app-when-fields',
    imports: [ReactiveFormsModule],
    host: { class: 'block' },
    changeDetection: ChangeDetectionStrategy.Eager,
    template: `
      <div class="flex gap-3" [formGroup]="form()">
        <div class="min-w-0 flex-1">
          <label for="reading-date" class="field-label">Date</label>
          <input id="reading-date" type="date" class="field" formControlName="date" [max]="today" aria-describedby="when-error">
        </div>
        <div class="min-w-0 flex-1">
          <label for="reading-time" class="field-label">Time</label>
          <input id="reading-time" type="time" class="field" formControlName="time" aria-describedby="when-error">
        </div>
      </div>
      <p id="when-error" aria-live="polite" class="field-error">
        @if (form().hasError('future')) {
          The date and time can't be in the future.
        } @else if (form().invalid) {
          Enter a date and a time.
        }
      </p>`,
})
export class WhenFieldsComponent {
  readonly form = input.required<WhenForm>();
  protected readonly today = toInputValues(new Date()).date;
}
