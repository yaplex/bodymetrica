import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { Subscription } from 'rxjs';
import { IconComponent } from '../icon/icon.component';
import { UnreadablePhotoError } from './photo-shrinker.service';
import { PhotoReading, ReadingPhotoService, ReadingPhotoType } from './reading-photo.service';

/**
 * Reads the numbers of a reading from a photo, so the form can fill them in. Never saves anything.
 * Emits null numbers for what could not be read: empty those fields, so that no old number looks like a result.
 *
 * @example
 * <app-use-photo type="Weight" (read)="fillIn($event)" />
 */
@Component({
    selector: 'app-use-photo',
    imports: [IconComponent],
    templateUrl: './use-photo.component.html',
    host: { class: 'block' },
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class UsePhotoComponent {
  readonly type = input.required<ReadingPhotoType>();
  readonly read = output<PhotoReading>();

  protected readonly reading = signal(false);
  protected readonly error = signal<string | null>(null);
  private readonly result = signal<PhotoReading | null>(null);
  protected readonly resultMessage = computed(() => {
    const result = this.result();
    return result && describe(this.type(), result);
  });

  private readonly service = inject(ReadingPhotoService);
  private readonly fileInput = viewChild.required<ElementRef<HTMLInputElement>>('file');
  private request?: Subscription;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.request?.unsubscribe());
  }

  protected cancel(): void {
    this.request?.unsubscribe();
    this.reading.set(false);
  }

  protected onFileChosen(): void {
    const input = this.fileInput().nativeElement;
    const file = input.files?.[0];
    input.value = ''; // so that choosing the same photo again is a change
    if (!file) {
      return;
    }

    this.error.set(null);
    this.result.set(null);
    this.reading.set(true);
    this.request = this.service.read(this.type(), file).subscribe({
      next: result => {
        this.reading.set(false);
        this.result.set(result);
        this.read.emit(result);
      },
      error: (error: unknown) => {
        this.reading.set(false);
        this.error.set(errorMessage(error));
      }
    });
  }
}

function describe(type: ReadingPhotoType, result: PhotoReading): string {
  const fields: [string, number | null][] = type === 'Weight'
    ? [['weight', result.weight]]
    : [['systolic', result.systolic], ['diastolic', result.diastolic], ['pulse', result.pulse]];
  const missing = fields.filter(([, value]) => value === null).map(([name]) => name);

  if (missing.length === fields.length) {
    return "We couldn't read the numbers in this photo. Try another photo, or type them.";
  }
  if (missing.length > 0) {
    return `We couldn't read: ${missing.join(', ')}. Type what's missing and check the rest before you save.`;
  }
  if (type === 'Weight' && result.weightUnit === null) {
    return "We couldn't see kg or lb in the photo. Check the number and the unit before you save.";
  }
  return 'Check the numbers against your display before you save.';
}

function errorMessage(error: unknown): string {
  if (error instanceof UnreadablePhotoError) {
    return "This file can't be opened as a photo. Try another one, or type the numbers.";
  }
  if (error instanceof HttpErrorResponse && error.status === 429) {
    return error.error?.title === 'DailyPhotoLimit'
      ? "You've used all your photos for today. You can still type the numbers."
      : 'Too many requests. Wait a minute and try again, or type the numbers.';
  }
  return "Photos can't be read right now. Try again, or type the numbers.";
}
