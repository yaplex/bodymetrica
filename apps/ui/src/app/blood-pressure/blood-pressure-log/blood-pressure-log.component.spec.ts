import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { config } from 'src/environments/environment';
import { categoryDisplay } from '../blood-pressure-category';
import { BloodPressureLogComponent } from './blood-pressure-log.component';

describe('BloodPressureLogComponent', () => {
  let fixture: ComponentFixture<BloodPressureLogComponent>;
  let page: HTMLElement;

  function show(...readings: [systolic: number, diastolic: number, category?: string][]): void {
    TestBed.configureTestingModule({
      imports: [BloodPressureLogComponent],
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting(), provideRouter([])]
    });
    fixture = TestBed.createComponent(BloodPressureLogComponent);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne(`${config.apiUri}/BloodPressureLog`).flush(
      readings.map(([systolic, diastolic, category], i) => ({
        id: `${i}`, systolic, diastolic, category, pulse: 70, note: null, recordDate: `2026-12-${20 - i}T08:00:00Z`
      })));
    fixture.detectChanges();
    page = fixture.nativeElement;
  }
  const headline = () => page.querySelector('.trend-headline')!.textContent;
  const chartButtons = () => Array.from(page.querySelectorAll<HTMLButtonElement>('app-reading-chart button'));

  it('maps categories to labels', () => {
    expect(['Normal', 'Elevated', 'HighStage1', 'HighStage2'].map(c => categoryDisplay(c)?.label))
      .toEqual(['Normal', 'Elevated', 'High, stage 1', 'High, stage 2']);
    expect(categoryDisplay('Other')).toBeUndefined();
    expect(categoryDisplay(undefined)).toBeUndefined();
  });

  it('shows the category in the headline, the table and the chart', () => {
    show([124, 78, 'Elevated'], [142, 91, 'HighStage2']);

    expect(headline()).toContain('Elevated');
    const rows = Array.from(page.querySelectorAll('tbody tr'), row => row.textContent);
    expect(rows[0]).toContain('Elevated');
    expect(rows[1]).toContain('High, stage 2');
    expect(chartButtons().map(b => b.ariaLabel!.split('pulse 70')[1])).toEqual([', High, stage 2', ', Elevated']);
    expect(page.querySelectorAll('[aria-label="Chart colors"] li').length).toBe(4);
  });

  it('follows the reading picked on the chart', () => {
    show([124, 78, 'Elevated'], [142, 91, 'HighStage2']);

    chartButtons()[0].click();
    fixture.detectChanges();

    expect(headline()).toContain('142/91');
    expect(headline()).toContain('High, stage 2');
  });

  it('shows readings without a known category as before', () => {
    show([124, 78], [118, 76, 'Other']);

    expect(headline()).toContain('124/78');
    expect(page.querySelectorAll('tbody tr').length).toBe(2);
    expect(page.textContent).not.toContain('Category');
    expect(page.querySelector('[aria-label="Chart colors"]')).toBeNull();
    expect(page.querySelectorAll('app-reading-chart .bg-pressure').length).toBe(1);
  });
});
