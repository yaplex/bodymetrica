import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { EmptyStateComponent } from 'src/app/shared/feedback/empty-state.component';
import { ListStatusComponent } from 'src/app/shared/feedback/list-status.component';
import { IconComponent } from 'src/app/shared/icon/icon.component';
import { formatDay } from 'src/app/shared/reading-dates';
import { BloodPressureTrendComponent } from '../blood-pressure-trend.component';
import { categoryDisplay } from '../blood-pressure-category';
import { BloodPressureStore } from '../blood-pressure.store';

@Component({
    selector: 'app-blood-pressure-log',
    imports: [DatePipe, RouterLink, RouterOutlet, IconComponent, ListStatusComponent, EmptyStateComponent, BloodPressureTrendComponent],
    templateUrl: './blood-pressure-log.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class BloodPressureLogComponent {
  protected readonly store = inject(BloodPressureStore);
  protected readonly readings = this.store.readings;
  protected readonly formatDay = formatDay;

  protected readonly rows = computed(() =>
    this.readings().map(reading => ({ ...reading, category: categoryDisplay(reading.category) })));
  protected readonly hasCategories = computed(() => this.rows().some(row => row.category));

  protected readonly average = computed(() => {
    const readings = this.readings();
    const mean = (pick: (r: typeof readings[number]) => number) =>
      Math.round(readings.reduce((sum, r) => sum + pick(r), 0) / readings.length);
    return readings.length < 2 ? null
      : { systolic: mean(r => r.systolic), diastolic: mean(r => r.diastolic), pulse: mean(r => r.pulse) };
  });

  constructor() {
    this.store.load();
  }
}
