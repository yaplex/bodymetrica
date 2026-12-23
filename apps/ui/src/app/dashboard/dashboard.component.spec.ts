import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { config } from 'src/environments/environment';
import { DashboardComponent } from './dashboard.component';

describe('DashboardComponent', () => {
  let fixture: ComponentFixture<DashboardComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting(), provideRouter([])]
    });
    fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
  });

  function respond(weights: object[], pressures: object[]): string {
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(`${config.apiUri}/UserProfile`).flush({ name: 'Sam', weightUnits: 'kg' });
    http.expectOne(`${config.apiUri}/WeightLog`).flush(weights);
    http.expectOne(`${config.apiUri}/BloodPressureLog`).flush(pressures);
    fixture.detectChanges();
    return fixture.nativeElement.textContent;
  }

  it('shows the latest weight and blood pressure', () => {
    const text = respond(
      [{ id: '2', weight: 65, recordDate: '2026-12-22T07:10:00Z' }, { id: '1', weight: 65.3, recordDate: '2026-12-19T07:10:00Z' }],
      [{ id: '3', systolic: 118, diastolic: 76, pulse: 64, note: null, recordDate: '2026-12-22T07:14:00Z' }]);
    expect(fixture.nativeElement.querySelector('.figure').textContent).toBe('65.0');
    expect(text).toContain('118/76');
  });

  it('invites a new user to add a first reading', () => {
    const text = respond([], []);
    expect(text).toContain('No weight readings yet');
    expect(text).toContain('No blood pressure readings yet');
  });
});
