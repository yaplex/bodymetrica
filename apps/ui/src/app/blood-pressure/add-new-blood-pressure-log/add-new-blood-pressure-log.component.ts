import { ChangeDetectionStrategy, Component, ElementRef, inject, signal, viewChildren } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AddReadingDialogComponent } from 'src/app/shared/add-reading/add-reading-dialog.component';
import { WhenFieldsComponent, createWhenForm } from 'src/app/shared/forms/when-fields.component';
import { fromInputValues } from 'src/app/shared/reading-dates';
import { PhotoReading } from 'src/app/shared/reading-photo/reading-photo.service';
import { UsePhotoComponent } from 'src/app/shared/reading-photo/use-photo.component';
import { BloodPressureStore } from '../blood-pressure.store';

const wholeNumber: ValidatorFn = control => /^[1-9]\d{0,2}$/.test(control.value.trim()) ? null : { wholeNumber: true };

/** Catches the two numbers typed into each other's field. */
const systolicAboveDiastolic: ValidatorFn = group =>
  Number(group.get('systolic')?.value) > Number(group.get('diastolic')?.value) ? null : { swapped: true };

/** No reading reaches 300, so a number is complete at three digits, or at two when it starts with 3 to 9. */
const COMPLETE_NUMBER = /^(\d{3}|[3-9]\d)$/;

@Component({
    selector: 'app-add-new-blood-pressure-log',
    imports: [ReactiveFormsModule, AddReadingDialogComponent, UsePhotoComponent, WhenFieldsComponent],
    templateUrl: './add-new-blood-pressure-log.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AddNewBloodPressureLogComponent {
  private readonly store = inject(BloodPressureStore);
  private readonly router = inject(Router);

  protected readonly fields = [
    { name: 'systolic', label: 'Systolic' },
    { name: 'diastolic', label: 'Diastolic' },
    { name: 'pulse', label: 'Pulse' },
  ] as const;
  private readonly inputs = viewChildren<ElementRef<HTMLInputElement>>('number');
  protected readonly form = new FormGroup({
    systolic: new FormControl('', { nonNullable: true, validators: wholeNumber }),
    diastolic: new FormControl('', { nonNullable: true, validators: wholeNumber }),
    pulse: new FormControl('', { nonNullable: true, validators: wholeNumber }),
    note: new FormControl('', { nonNullable: true, validators: Validators.maxLength(500) }),
  }, { validators: systolicAboveDiastolic });
  protected readonly when = createWhenForm();
  protected readonly submitted = signal(false);
  protected readonly saving = signal(false);
  protected readonly failed = signal(false);

  /** Moves on once a number is complete, or after a separator, so 120/80/70 can be typed in one go. */
  protected onNumberInput(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    const typed = input.value;
    const digits = typed.replace(/\D/g, '');
    if (digits !== typed) {
      this.form.controls[this.fields[index].name].setValue(digits);
    }

    const inserted = (event as InputEvent).inputType?.startsWith('insert');
    const complete = COMPLETE_NUMBER.test(digits) || (digits !== '' && /\D$/.test(typed));
    const next = this.inputs().at(index + 1)?.nativeElement;
    // A filled next field means the user is correcting a number: leave them where they are.
    if (inserted && complete && next?.value === '') {
      next.focus();
    }
  }

  /** Backspace in an empty field goes back to the previous one. */
  protected onBackspace(event: Event, index: number): void {
    if (index > 0 && (event.target as HTMLInputElement).value === '') {
      event.preventDefault();
      this.inputs()[index - 1].nativeElement.focus();
    }
  }

  /** Numbers that could not be read become empty, so that nothing typed before looks like part of the photo. */
  protected fillIn({ systolic, diastolic, pulse }: PhotoReading): void {
    this.form.patchValue({
      systolic: systolic?.toString() ?? '', diastolic: diastolic?.toString() ?? '', pulse: pulse?.toString() ?? ''
    });
  }

  protected close(): void {
    this.router.navigate(['/blood-pressure']);
  }

  protected save(): void {
    this.submitted.set(true);
    this.when.updateValueAndValidity();
    if (this.form.invalid || this.when.invalid || this.saving()) {
      return;
    }

    const { systolic, diastolic, pulse, note } = this.form.getRawValue();
    const { date, time } = this.when.getRawValue();
    this.saving.set(true);
    this.failed.set(false);
    this.store.add({
      systolic: Number(systolic), diastolic: Number(diastolic), pulse: Number(pulse),
      note: note.trim() || null, recordDate: fromInputValues(date, time)
    }).subscribe({
      next: () => {
        this.store.load();
        this.close();
      },
      error: () => {
        this.saving.set(false);
        this.failed.set(true);
      }
    });
  }
}
