/** Category names as the API returns them. */
export type BloodPressureCategory = 'Normal' | 'Elevated' | 'HighStage1' | 'HighStage2';

export interface CategoryDisplay {
  label: string;
  /** CSS color, from the theme tokens in styles.css */
  color: string;
}

const DISPLAY = new Map<string | undefined, CategoryDisplay>([
  ['Normal', { label: 'Normal', color: 'var(--color-pressure-normal)' }],
  ['Elevated', { label: 'Elevated', color: 'var(--color-pressure-elevated)' }],
  ['HighStage1', { label: 'High, stage 1', color: 'var(--color-pressure-high-1)' }],
  ['HighStage2', { label: 'High, stage 2', color: 'var(--color-pressure-high-2)' }]
]);

/** All categories, mildest first, for the chart legend. */
export const CATEGORIES: readonly CategoryDisplay[] = [...DISPLAY.values()];

/** Label and color of a category; undefined when the API sent none, or one this version doesn't know. */
export function categoryDisplay(category: string | undefined): CategoryDisplay | undefined {
  return DISPLAY.get(category);
}
