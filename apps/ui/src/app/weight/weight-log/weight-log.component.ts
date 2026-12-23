import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { EmptyStateComponent } from 'src/app/shared/feedback/empty-state.component';
import { ListStatusComponent } from 'src/app/shared/feedback/list-status.component';
import { IconComponent } from 'src/app/shared/icon/icon.component';
import { formatDay } from 'src/app/shared/reading-dates';
import { WeightTrendComponent } from '../weight-trend.component';
import { WeightStore } from '../weight.store';

/** Difference between two weights as shown, so it always matches the rounded values on screen. */
function difference(a: number, b: number): number {
  return (Math.round(a * 10) - Math.round(b * 10)) / 10;
}

@Component({
    selector: 'app-weight-log',
    imports: [DatePipe, DecimalPipe, RouterLink, RouterOutlet, IconComponent, ListStatusComponent, EmptyStateComponent, WeightTrendComponent],
    templateUrl: './weight-log.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class WeightLogComponent {
  protected readonly store = inject(WeightStore);
  protected readonly formatDay = formatDay;

  protected readonly rows = computed(() => this.store.readings().map((reading, i, all) => ({
    ...reading, change: i + 1 < all.length ? difference(reading.weight, all[i + 1].weight) : null
  })));

  /** Change from the oldest to the latest reading shown. */
  protected readonly total = computed(() => {
    const readings = this.store.readings();
    if (readings.length < 2) {
      return null;
    }
    const oldest = readings[readings.length - 1];
    const change = difference(readings[0].weight, oldest.weight);
    return { amount: Math.abs(change), direction: change < 0 ? 'less' : 'more', since: oldest.date };
  });

  constructor() {
    this.store.load();
  }
}
