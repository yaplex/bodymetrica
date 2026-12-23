import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal } from '@angular/core';
import { ReadingChartComponent } from '../shared/chart/reading-chart.component';
import { ChartPoint } from '../shared/chart/chart-scale';
import { formatDay, formatHeadlineDay } from '../shared/reading-dates';
import { BloodPressureStore } from './blood-pressure.store';

/** Large blood pressure figure above or beside its chart. It shows the latest reading, or the one picked on the chart. */
@Component({
    selector: 'app-blood-pressure-trend',
    imports: [ReadingChartComponent],
    host: { class: 'trend' },
    template: `
      @if (shown(); as reading) {
        <div class="trend-headline">
          <p class="flex flex-wrap items-baseline gap-x-2">
            <span class="figure">{{ reading.systolic }}/{{ reading.diastolic }}</span>
            <span class="text-xl text-ink-muted">mmHg</span>
          </p>
          <p class="mt-2 text-[15px] leading-[22px] text-ink-muted">{{ formatHeadlineDay(reading.date) }}, pulse {{ reading.pulse }} bpm</p>
          <ng-content />
        </div>
        <app-reading-chart class="trend-chart" [points]="points()" [(selected)]="selected" />
      }`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class BloodPressureTrendComponent {
  protected readonly formatHeadlineDay = formatHeadlineDay;

  private readonly store = inject(BloodPressureStore);
  private readonly oldestFirst = computed(() => [...this.store.readings()].reverse());
  protected readonly selected = linkedSignal<unknown, number | null>({ source: this.oldestFirst, computation: () => null });
  protected readonly shown = computed(() => this.oldestFirst().at(this.selected() ?? -1));
  protected readonly points = computed<ChartPoint[]>(() => this.oldestFirst().map(r => ({
    date: r.date, high: r.systolic, low: r.diastolic,
    label: `${formatDay(r.date)}: ${r.systolic} over ${r.diastolic}, pulse ${r.pulse}`
  })));
}
