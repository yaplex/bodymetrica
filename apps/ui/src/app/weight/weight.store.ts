import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, Subscription, forkJoin } from 'rxjs';
import { WeightUnitsStore } from '../settings/weight-units.store';
import { LoadStatus } from '../shared/load-status';
import { WeightConvertor } from './weight-convertor.model';
import { WeightLogService } from './weight-log.service';
import { WeightLog } from './weight-log/weight-log.model';

export interface WeightReading {
  id: string;
  date: Date;
  /** In the user's units */
  weight: number;
}

/** Recent weight readings, newest first, in the user's units. */
@Injectable({ providedIn: 'root' })
export class WeightStore {
  private readonly api = inject(WeightLogService);
  private readonly unitsStore = inject(WeightUnitsStore);
  private readonly logs = signal<WeightLog[]>([]);
  private request?: Subscription;

  readonly status = signal<LoadStatus>('loading');
  readonly units = this.unitsStore.units;
  readonly readings = computed<WeightReading[]>(() => {
    const units = this.units();
    return units === null ? [] : this.logs().map(log => ({
      id: log.id, date: new Date(log.recordDate), weight: WeightConvertor.fromKg(log.weight, units)
    }));
  });

  /** Loads the readings. Readings already on screen stay there until the new ones arrive. */
  load(): void {
    this.request?.unsubscribe();
    if (this.status() === 'error') {
      this.status.set('loading');
    }
    this.request = forkJoin([this.unitsStore.load(), this.api.getRecentRecords()]).subscribe({
      next: ([, logs]) => {
        this.logs.set(logs);
        this.status.set('ready');
      },
      error: () => this.status.set('error')
    });
  }

  add(weight: number, recordDate: Date): Observable<unknown> {
    const units = this.units();
    if (units === null) {
      throw new Error('Weight units are not loaded');
    }
    return this.api.addNewRecord({ weight: WeightConvertor.toKg(weight, units), recordDate });
  }
}
