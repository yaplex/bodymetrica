/** One reading on the chart. `low` turns the point into a bar from low to high (blood pressure). */
export interface ChartPoint {
  date: Date;
  high: number;
  low?: number;
  /** CSS color of the bar. Without one, bars use the default blue. */
  color?: string;
  /** Read by screen readers, e.g. "Tue, Dec 22: 65.0 kg" */
  label: string;
}

const STEPS = [0.5, 1, 2, 5, 10, 20, 50, 100, 200];
/** Smallest distance between two readings, as a share of the whole range, so they never overlap. */
const MIN_GAP = 0.08;
const LEFT = 6;
const RIGHT = 93;

/** Vertical range and round-number grid lines for the values. */
export function valueScale(points: ChartPoint[]): { min: number; max: number; ticks: number[] } {
  const values = points.flatMap(p => [p.high, p.low ?? p.high]);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const pad = Math.max((high - low) * 0.2, 0.6);
  const min = low - pad;
  const max = high + pad;
  const step = STEPS.find(s => (max - min) / s <= 4) ?? STEPS[STEPS.length - 1];

  const ticks: number[] = [];
  for (let i = Math.ceil(min / step); i * step <= max; i++) {
    ticks.push(i * step);
  }
  return { min, max, ticks };
}

/** Horizontal positions in percent, oldest first: true to time, except that near readings are kept apart. */
export function timePositions(dates: Date[]): number[] {
  if (dates.length < 2) {
    return dates.map(() => 50);
  }
  const total = dates[dates.length - 1].getTime() - dates[0].getTime();
  const gaps = dates.slice(1).map((d, i) => Math.max(total ? (d.getTime() - dates[i].getTime()) / total : 0, MIN_GAP));
  const sum = gaps.reduce((a, b) => a + b, 0);

  let offset = 0;
  return [0, ...gaps].map(gap => LEFT + ((offset += gap) / sum) * (RIGHT - LEFT));
}

/** Indexes of the readings whose date fits under the chart: first, last, and those with room between. */
export function labelIndexes(positions: number[], minDistance = 22): number[] {
  const last = positions.length - 1;
  const result: number[] = [];
  positions.forEach((x, i) => {
    const previous = result[result.length - 1];
    const clearOfPrevious = previous === undefined || x - positions[previous] >= minDistance;
    if (i === last || (clearOfPrevious && (i === 0 || positions[last] - x >= minDistance))) {
      result.push(i);
    }
  });
  return result;
}
