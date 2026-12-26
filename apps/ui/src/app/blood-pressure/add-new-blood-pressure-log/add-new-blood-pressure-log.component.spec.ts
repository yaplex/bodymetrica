import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { config } from 'src/environments/environment';
import { UsePhotoComponent } from 'src/app/shared/reading-photo/use-photo.component';
import { AddNewBloodPressureLogComponent } from './add-new-blood-pressure-log.component';

describe('AddNewBloodPressureLogComponent', () => {
  const url = `${config.apiUri}/BloodPressureLog`;
  let fixture: ComponentFixture<AddNewBloodPressureLogComponent>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AddNewBloodPressureLogComponent],
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting(), provideRouter([])]
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AddNewBloodPressureLogComponent);
    fixture.detectChanges();
  });

  function submit(values: Record<string, string>): void {
    for (const [id, value] of Object.entries(values)) {
      const input = fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  it('starts in the first field', () => {
    expect(document.activeElement?.id).toBe('systolic');
  });

  /** Types into whichever field has focus, one key at a time. */
  function type(keys: string): void {
    for (const key of keys) {
      const input = document.activeElement as HTMLInputElement;
      input.value += key;
      input.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: key }));
    }
  }
  const values = () => ['systolic', 'diastolic', 'pulse'].map(id => (document.getElementById(id) as HTMLInputElement).value);

  it('moves to the next field as each number is completed', () => {
    type('1208070');
    expect(values()).toEqual(['120', '80', '70']);
    expect(document.activeElement?.id).toBe('pulse');
  });

  it('handles two-digit systolic and three-digit diastolic and pulse', () => {
    type('95');
    expect(document.activeElement?.id).toBe('diastolic');
    type('110105');
    expect(values()).toEqual(['95', '110', '105']);
  });

  it('accepts typed separators', () => {
    type('120/80/70');
    expect(values()).toEqual(['120', '80', '70']);
  });

  it('stays in the field while correcting a number', () => {
    type('1208070');
    const systolic = document.getElementById('systolic') as HTMLInputElement;
    systolic.focus();
    systolic.value = '12';
    type('5');
    expect(values()[0]).toBe('125');
    expect(document.activeElement?.id).toBe('systolic');
  });

  it('goes back on backspace in an empty field', () => {
    type('120');
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace' }));
    expect(document.activeElement?.id).toBe('systolic');
  });

  it('sends the reading as numbers', () => {
    submit({ systolic: '118', diastolic: '76', pulse: '64', note: ' after a walk ' });
    expect(http.expectOne({ method: 'POST', url }).request.body)
      .toEqual(expect.objectContaining({ systolic: 118, diastolic: 76, pulse: 64, note: 'after a walk' }));
  });

  it('saves with the button in the header', () => {
    type('1208070');
    fixture.nativeElement.querySelector('header [type=submit]').click();
    http.expectOne({ method: 'POST', url });
  });

  it('fills in the numbers from a photo without saving, and empties those that could not be read', () => {
    type('1108070');
    fixture.debugElement.query(By.directive(UsePhotoComponent)).componentInstance.read
      .emit({ systolic: 125, diastolic: 82, pulse: null, weight: null, weightUnit: null });
    fixture.detectChanges();
    expect(values()).toEqual(['125', '82', '']);
    http.expectNone(url);
  });

  it('rejects swapped numbers', () => {
    submit({ systolic: '76', diastolic: '118', pulse: '64' });
    http.expectNone(url);
    expect(fixture.nativeElement.textContent).toContain('Systolic must be higher than diastolic');
  });

  it('rejects missing numbers and dates in the future', () => {
    submit({ systolic: '118' });
    http.expectNone(url);
    submit({ systolic: '118', diastolic: '76', pulse: '64', 'reading-date': '2999-01-01' });
    http.expectNone(url);
    expect(fixture.nativeElement.textContent).toContain("can't be in the future");
  });
});
