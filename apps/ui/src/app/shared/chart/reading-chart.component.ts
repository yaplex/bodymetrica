import { formatDate } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { ChartPoint, labelIndexes, timePositions, valueScale } from './chart-scale';

/**
 * Chart of recent readings, oldest first: a line, or bars when the points have a `low` value.
 * Hovering, focusing or tapping a reading sets `selected`, so the page can show it in its headline.
 */
@Component({
    selector: 'app-reading-chart',
    templateUrl: './reading-chart.component.html',
    host: { class: 'block' },
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ReadingChartComponent {
  readonly points = input.required<ChartPoint[]>();
  /** Index of the highlighted reading; null means the latest one. */
  readonly selected = model<number | null>(null);

  private readonly scale = computed(() => valueScale(this.points()));
  private readonly positions = computed(() => timePositions(this.points().map(p => p.date)));

  protected readonly ticks = computed(() =>
    this.scale().ticks.map(value => ({ value, y: this.y(value) })));

  protected readonly marks = computed(() => {
    const x = this.positions();
    const active = this.selected() ?? x.length - 1;
    return this.points().map((p, i) => {
      const left = i ? (x[i - 1] + x[i]) / 2 : 0;
      const right = i < x.length - 1 ? (x[i] + x[i + 1]) / 2 : 100;
      const top = this.y(p.high);
      return {
        x: x[i], top, height: p.low === undefined ? null : this.y(p.low) - top,
        left, width: right - left, active: i === active, color: p.color, label: p.label
      };
    });
  });

  protected readonly line = computed(() =>
    this.marks().every(m => m.height === null) ? this.marks().map(m => `${m.x},${m.top}`).join(' ') : null);

  protected readonly dateLabels = computed(() =>
    labelIndexes(this.positions()).map(i => ({
      index: i, x: this.positions()[i], text: formatDate(this.points()[i].date, 'MMM d', 'en-US')
    })));

  private y(value: number): number {
    const { min, max } = this.scale();
    return ((max - value) / (max - min)) * 100;
  }
}
