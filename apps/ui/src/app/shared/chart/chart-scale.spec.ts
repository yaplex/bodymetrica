import { labelIndexes, timePositions, valueScale } from './chart-scale';

const point = (high: number, low?: number) => ({ date: new Date(), high, low, label: '' });

describe('chart scale', () => {
  it('covers all values with a few round grid lines', () => {
    const { min, max, ticks } = valueScale([point(67), point(65)]);
    expect(min).toBeLessThan(65);
    expect(max).toBeGreaterThan(67);
    expect(ticks).toEqual([65, 66, 67]);
  });

  it('includes the low end of bars', () => {
    expect(valueScale([point(120, 80)]).min).toBeLessThan(80);
  });

  it('has grid lines when every value is the same', () => {
    expect(valueScale([point(70), point(70)]).ticks.length).toBeGreaterThan(1);
  });

  it('centers a single reading', () => {
    expect(timePositions([new Date()])).toEqual([50]);
  });

  it('keeps readings from the same day apart', () => {
    const [a, b, c] = timePositions([new Date(2026, 0, 1), new Date(2026, 11, 1, 8), new Date(2026, 11, 1, 9)]);
    expect(b - a).toBeGreaterThan(c - b);
    expect(c - b).toBeGreaterThan(5);
  });

  it('labels the first and last reading, and skips labels that would collide', () => {
    expect(labelIndexes([6, 20, 50, 85, 93])).toEqual([0, 2, 4]);
  });
});
