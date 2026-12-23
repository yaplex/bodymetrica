import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal } from '@angular/core';
import { ReadingChartComponent } from '../shared/chart/reading-chart.component';
import { ChartPoint } from '../shared/chart/chart-scale';
import { formatDay, formatHeadlineDay } from '../shared/reading-dates';
import { CATEGORIES, categoryDisplay } from './blood-pressure-category';
import { BloodPressureStore } from './blood-pressure.store';

/** Large blood pressure figure above or beside its chart. It shows the latest reading, or the one picked on the chart. */
@Component({
    selector: 'app-blood-pressure-trend',
    imports: [ReadingChartComponent],
    host: { class: 'trend' },
    template: `
      @if (shown(); as reading) {
        <div class="trend-headline">
          <div [class]="category() ? 'border-l-[7px] pl-4' : ''" [style.border-color]="category()?.color">
            <p class="flex flex-wrap items-baseline gap-x-2">
              <span class="figure">{{ reading.systolic }}/{{ reading.diastolic }}</span>
              <span class="text-xl text-ink-muted">mmHg</span>
            </p>
            @if (category(); as category) {
              <p class="mt-2 text-lg leading-6 font-medium">{{ category.label }}</p>
            }
            <p class="mt-2 text-[15px] leading-[22px] text-ink-muted">{{ formatHeadlineDay(reading.date) }}, pulse {{ reading.pulse }} bpm</p>
          </div>
          <ng-content />
        </div>
        <div class="trend-chart">
          <app-reading-chart [points]="points()" [(selected)]="selected" />
          @if (hasCategories()) {
            <ul class="mt-4 ml-9 flex flex-wrap gap-x-4 gap-y-1 text-[13px] leading-[18px] text-ink-body" aria-label="Chart colors">
              @for (item of categories; track item.label) {
                <li class="flex items-center gap-1.5 whitespace-nowrap">
                  <span class="size-2.5 rounded-full" [style.background-color]="item.color"></span>{{ item.label }}
                </li>
              }
            </ul>
          }
        </div>
      }`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class BloodPressureTrendComponent {
  protected readonly formatHeadlineDay = formatHeadlineDay;
  protected readonly categories = CATEGORIES;

  private readonly store = inject(BloodPressureStore);
  private readonly oldestFirst = computed(() => [...this.store.readings()].reverse());
  protected readonly selected = linkedSignal<unknown, number | null>({ source: this.oldestFirst, computation: () => null });
  protected readonly shown = computed(() => this.oldestFirst().at(this.selected() ?? -1));
  protected readonly category = computed(() => categoryDisplay(this.shown()?.category));
  protected readonly hasCategories = computed(() => this.points().some(p => p.color));
  protected readonly points = computed<ChartPoint[]>(() => this.oldestFirst().map(r => {
    const category = categoryDisplay(r.category);
    return {
      date: r.date, high: r.systolic, low: r.diastolic, color: category?.color,
      label: `${formatDay(r.date)}: ${r.systolic} over ${r.diastolic}, pulse ${r.pulse}${category ? `, ${category.label}` : ''}`
    };
  }));
}
