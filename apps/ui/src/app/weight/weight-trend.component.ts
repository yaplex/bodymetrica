import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal } from '@angular/core';
import { ReadingChartComponent } from '../shared/chart/reading-chart.component';
import { ChartPoint } from '../shared/chart/chart-scale';
import { formatDay, formatHeadlineDay } from '../shared/reading-dates';
import { WeightStore } from './weight.store';

/** Large weight figure above or beside its chart. It shows the latest reading, or the one picked on the chart. */
@Component({
    selector: 'app-weight-trend',
    imports: [DecimalPipe, ReadingChartComponent],
    host: { class: 'trend' },
    template: `
      @if (shown(); as reading) {
        <div class="trend-headline">
          <p class="flex items-baseline gap-2">
            <span class="figure">{{ reading.weight | number: '1.1-1' }}</span>
            <span class="text-xl text-ink-muted">{{ store.units() }}</span>
          </p>
          <p class="mt-2 text-[15px] leading-[22px] text-ink-muted">{{ formatHeadlineDay(reading.date) }}</p>
          <ng-content />
        </div>
        <app-reading-chart class="trend-chart" [points]="points()" [(selected)]="selected" />
      }`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class WeightTrendComponent {
  protected readonly store = inject(WeightStore);
  protected readonly formatHeadlineDay = formatHeadlineDay;

  private readonly oldestFirst = computed(() => [...this.store.readings()].reverse());
  protected readonly selected = linkedSignal<unknown, number | null>({ source: this.oldestFirst, computation: () => null });
  protected readonly shown = computed(() => this.oldestFirst().at(this.selected() ?? -1));
  protected readonly points = computed<ChartPoint[]>(() => this.oldestFirst().map(r => ({
    date: r.date, high: r.weight, label: `${formatDay(r.date)}: ${r.weight.toFixed(1)} ${this.store.units()}`
  })));
}
