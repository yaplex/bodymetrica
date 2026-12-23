import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { LoadStatus } from '../shared/load-status';
import { BloodPressureCategory } from './blood-pressure-category';
import { BloodPressureLog, NewBloodPressureLog } from './blood-pressure-log.model';
import { BloodPressureService } from './blood-pressure.service';

export interface BloodPressureReading {
  id: string;
  date: Date;
  systolic: number;
  diastolic: number;
  pulse: number;
  note: string | null;
  category?: BloodPressureCategory;
}

/** Recent blood pressure readings, newest first. */
@Injectable({ providedIn: 'root' })
export class BloodPressureStore {
  private readonly api = inject(BloodPressureService);
  private readonly logs = signal<BloodPressureLog[]>([]);
  private request?: Subscription;

  readonly status = signal<LoadStatus>('loading');
  readonly readings = computed<BloodPressureReading[]>(() =>
    this.logs().map(({ recordDate, ...log }) => ({ ...log, date: new Date(recordDate) })));

  /** Loads the readings. Readings already on screen stay there until the new ones arrive. */
  load(): void {
    this.request?.unsubscribe();
    if (this.status() === 'error') {
      this.status.set('loading');
    }
    this.request = this.api.getRecentRecords().subscribe({
      next: logs => {
        this.logs.set(logs);
        this.status.set('ready');
      },
      error: () => this.status.set('error')
    });
  }

  add(log: NewBloodPressureLog): Observable<unknown> {
    return this.api.addNewRecord(log);
  }
}
