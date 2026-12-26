import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, from, switchMap } from 'rxjs';
import { WeightUnits } from 'src/app/weight/weight-convertor.model';
import { config } from 'src/environments/environment';
import { PhotoShrinker } from './photo-shrinker.service';

export type ReadingPhotoType = 'BloodPressure' | 'Weight';

/** The numbers found in a photo. Null means it could not be read. */
export interface PhotoReading {
  systolic: number | null;
  diastolic: number | null;
  pulse: number | null;
  /** As on the display, in `weightUnit` */
  weight: number | null;
  /** Null when the display doesn't show a unit */
  weightUnit: WeightUnits | null;
}

@Injectable({ providedIn: 'root' })
export class ReadingPhotoService {
  private readonly http = inject(HttpClient);
  private readonly shrinker = inject(PhotoShrinker);

  read(type: ReadingPhotoType, file: File): Observable<PhotoReading> {
    return from(this.shrinker.shrink(file)).pipe(switchMap(photo => {
      const form = new FormData();
      form.append('type', type);
      form.append('photo', photo, 'photo.jpg');
      return this.http.post<PhotoReading>(`${config.apiUri}/ReadingPhoto`, form);
    }));
  }
}
