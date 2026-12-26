import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AddReadingDialogComponent } from 'src/app/shared/add-reading/add-reading-dialog.component';
import { ListStatusComponent } from 'src/app/shared/feedback/list-status.component';
import { WhenFieldsComponent, createWhenForm } from 'src/app/shared/forms/when-fields.component';
import { IconComponent } from 'src/app/shared/icon/icon.component';
import { fromInputValues } from 'src/app/shared/reading-dates';
import { PhotoReading } from 'src/app/shared/reading-photo/reading-photo.service';
import { UsePhotoComponent } from 'src/app/shared/reading-photo/use-photo.component';
import { WeightConvertor, WeightUnits } from '../weight-convertor.model';
import { WeightStore } from '../weight.store';

/** Accepts a decimal point or a decimal comma. */
function parseWeight(text: string): number {
  return Number(text.trim().replace(',', '.'));
}

@Component({
    selector: 'app-add-new-weight-log',
    imports: [ReactiveFormsModule, AddReadingDialogComponent, IconComponent, ListStatusComponent, UsePhotoComponent, WhenFieldsComponent],
    templateUrl: './add-new-weight-log.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AddNewWeightLogComponent {
  protected readonly store = inject(WeightStore);
  private readonly router = inject(Router);

  protected readonly weight = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, c => parseWeight(c.value) > 0 ? null : { weight: true }]
  });
  protected readonly form = new FormGroup({ weight: this.weight });
  protected readonly when = createWhenForm();
  protected readonly saving = signal(false);
  protected readonly failed = signal(false);
  /** The weight in the photo when its unit is not the user's, and the value it was converted to. */
  protected readonly converted = signal<{ weight: number; unit: WeightUnits; value: string } | null>(null);
  private selectOnClick = false;

  constructor() {
    // Start at the last reading once it has loaded, unless the user is already typing.
    effect(() => {
      const last = this.store.readings().at(0);
      if (last && this.weight.pristine) {
        this.weight.setValue(last.weight.toFixed(1));
      }
    });
  }

  /** A first tap selects the number, so typing replaces the last reading. Later taps place the cursor. */
  protected onNumberPointerDown(input: HTMLInputElement): void {
    this.selectOnClick = document.activeElement !== input;
  }

  protected onNumberClick(input: HTMLInputElement): void {
    if (this.selectOnClick) {
      input.select();
    }
    this.selectOnClick = false;
  }

  protected step(amount: number): void {
    const next = (parseWeight(this.weight.value) || 0) + amount;
    this.weight.setValue(Math.max(next, 0).toFixed(1));
    this.weight.markAsDirty();
  }

  /** Without a number the field becomes empty: the last reading must not look like the one in the photo. */
  protected fillIn({ weight, weightUnit }: PhotoReading): void {
    const units = this.store.units();
    if (units === null) {
      return;
    }

    let value = '';
    if (weight !== null) {
      const inUserUnits = weightUnit === null || weightUnit === units
        ? weight
        : WeightConvertor.fromKg(WeightConvertor.toKg(weight, weightUnit), units);
      value = inUserUnits.toFixed(1);
    }
    this.weight.setValue(value);
    this.weight.markAsDirty();
    this.converted.set(weight !== null && weightUnit !== null && weightUnit !== units
      ? { weight, unit: weightUnit, value } : null);
  }

  protected close(): void {
    this.router.navigate(['/weight']);
  }

  protected save(): void {
    this.weight.markAsTouched();
    this.when.updateValueAndValidity();
    if (this.weight.invalid || this.when.invalid || this.saving() || this.store.units() === null) {
      return;
    }

    const { date, time } = this.when.getRawValue();
    this.saving.set(true);
    this.failed.set(false);
    this.store.add(parseWeight(this.weight.value), fromInputValues(date, time)).subscribe({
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
