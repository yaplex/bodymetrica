import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { config } from 'src/environments/environment';
import { WeightStore } from './weight.store';

describe('WeightStore', () => {
  let store: WeightStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(withXhr()), provideHttpClientTesting()] });
    store = TestBed.inject(WeightStore);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  function load(weightUnits: string | null): void {
    store.load();
    http.expectOne(`${config.apiUri}/UserProfile`).flush({ name: 'Sam', weightUnits });
    http.expectOne(`${config.apiUri}/WeightLog`).flush([{ id: '1', weight: 65, recordDate: '2026-12-22T07:10:00Z' }]);
  }

  it('shows readings in the units from the profile', () => {
    load('lb');
    expect(store.status()).toBe('ready');
    expect(store.readings()[0].weight).toBeCloseTo(143.3, 1);
  });

  it('saves pounds as kg on a first visit, before Settings was ever opened', () => {
    load('lb');
    store.add(143.3, new Date()).subscribe();
    const request = http.expectOne({ method: 'POST', url: `${config.apiUri}/WeightLog` });
    expect(request.request.body.weight).toBeCloseTo(65, 1);
    request.flush(null);
  });

  it('uses kg when the user never picked a unit', () => {
    load(null);
    expect(store.units()).toBe('kg');
    expect(store.readings()[0].weight).toBe(65);
  });

  it('refuses to save while the units are unknown', () => {
    expect(() => store.add(143, new Date())).toThrowError();
  });

  it('reports a failed load and recovers on retry', () => {
    store.load();
    http.expectOne(`${config.apiUri}/WeightLog`);
    http.expectOne(`${config.apiUri}/UserProfile`).flush(null, { status: 500, statusText: 'Error' });
    expect(store.status()).toBe('error');
    load('kg');
    expect(store.status()).toBe('ready');
  });
});
