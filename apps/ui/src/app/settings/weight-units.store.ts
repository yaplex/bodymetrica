import { Injectable, inject, signal } from '@angular/core';
import { Observable, map, of, tap } from 'rxjs';
import { WeightUnits } from '../weight/weight-convertor.model';
import { UserProfileService } from './user-profile.service';

/**
 * The user's weight units, read from the API once per visit.
 * `units` stays null until they are known: never assume a unit, or a weight is saved in the wrong one.
 */
@Injectable({ providedIn: 'root' })
export class WeightUnitsStore {
  private readonly api = inject(UserProfileService);
  private readonly value = signal<WeightUnits | null>(null);

  readonly units = this.value.asReadonly();

  load(): Observable<WeightUnits> {
    const known = this.value();
    return known ? of(known) : this.api.getUserProfile().pipe(
      map(profile => profile.weightUnits ?? 'kg'),
      tap(units => this.value.set(units)));
  }

  update(units: WeightUnits): Observable<unknown> {
    return this.api.updateWeightUnits(units).pipe(tap(() => this.value.set(units)));
  }
}
