import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import type { Mock } from 'vitest';
import { config } from 'src/environments/environment';
import { PhotoReading } from 'src/app/shared/reading-photo/reading-photo.service';
import { UsePhotoComponent } from 'src/app/shared/reading-photo/use-photo.component';
import { WeightStore } from '../weight.store';
import { AddNewWeightLogComponent } from './add-new-weight-log.component';

describe('AddNewWeightLogComponent', () => {
  const url = `${config.apiUri}/WeightLog`;
  let fixture: ComponentFixture<AddNewWeightLogComponent>;
  let page: HTMLElement;
  let http: HttpTestingController;
  let navigate: Mock;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [AddNewWeightLogComponent],
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting(), provideRouter([])]
    });
    http = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    TestBed.inject(WeightStore).load();
    http.expectOne(`${config.apiUri}/UserProfile`).flush({ name: 'Sam', weightUnits: 'kg' });
    http.expectOne(url).flush([{ id: '1', weight: 65, recordDate: '2026-12-22T07:10:00Z' }]);

    fixture = TestBed.createComponent(AddNewWeightLogComponent);
    page = fixture.nativeElement;
    await fixture.whenStable();
    fixture.detectChanges();
  });

  const input = () => page.querySelector<HTMLInputElement>('#weight')!;
  const submit = () => {
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  };

  it('starts at the last reading and steps by 0.1', () => {
    expect(input().value).toBe('65.0');
    page.querySelector<HTMLButtonElement>('[aria-label="Increase by 0.1 kg"]')!.click();
    expect(input().value).toBe('65.1');
  });

  it.each<[number | null, PhotoReading['weightUnit'], string, string]>([
    [66.4, 'kg', '66.4', ''],
    [146.4, 'lb', '66.4', '146.4 lb in your photo'],
    [66.4, null, '66.4', ''],
    [null, null, '', 'Enter a weight above 0.'],
  ])('fills in the weight from a photo without saving (%s %s)', (weight, weightUnit, value, help) => {
    fixture.debugElement.query(By.directive(UsePhotoComponent)).componentInstance.read
      .emit({ systolic: null, diastolic: null, pulse: null, weight, weightUnit });
    fixture.detectChanges();
    expect(input().value).toBe(value);
    expect(page.querySelector('#weight-help')!.textContent!.trim()).toBe(help);
    http.expectNone({ method: 'POST', url });
  });

  it('selects the number on the first tap only', () => {
    const tap = () => {
      input().dispatchEvent(new Event('pointerdown'));
      input().focus();
      input().setSelectionRange(1, 1);
      input().click();
    };
    const selected = () => [input().selectionStart, input().selectionEnd];
    tap();
    expect(selected()).toEqual([0, 4]);
    tap();
    expect(selected()).toEqual([1, 1]);
  });

  it('does not open with the close button focused', () => {
    expect(document.activeElement?.id).toBe('add-reading-title');
  });

  it('saves, then goes back to the weight page', () => {
    submit();
    const request = http.expectOne({ method: 'POST', url });
    expect(request.request.body.weight).toBe(65);
    request.flush(null);
    expect(navigate).toHaveBeenCalledWith(['/weight']);
  });

  it('keeps the form usable and shows a message when saving fails', () => {
    submit();
    http.expectOne({ method: 'POST', url }).flush(null, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    expect(page.querySelector('[role=alert]')?.textContent).toContain('was not saved');
    expect(page.querySelector<HTMLButtonElement>('[type=submit]')!.disabled).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('saves with the button in the header, which shows the saving state', () => {
    const save = page.querySelector<HTMLButtonElement>('header [type=submit]')!;
    expect(save.textContent!.trim()).toBe('Save');
    save.click();
    fixture.detectChanges();
    http.expectOne({ method: 'POST', url });
    expect(save.textContent!.trim()).toBe('Saving...');
    expect(save.disabled).toBe(true);
    expect(page.querySelectorAll('[type=submit]').length).toBe(1);
  });

  it('can be saved again after saving fails', () => {
    const save = page.querySelector<HTMLButtonElement>('header [type=submit]')!;
    save.click();
    http.expectOne({ method: 'POST', url }).flush(null, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    expect(page.querySelector('header [role=alert]')).not.toBeNull();
    save.click();
    fixture.detectChanges();
    http.expectOne({ method: 'POST', url });
    expect(page.querySelector('[role=alert]')).toBeNull();
  });

  it('does not send an invalid weight', () => {
    input().value = 'abc';
    input().dispatchEvent(new Event('input'));
    submit();
    http.expectNone({ method: 'POST', url });
    expect(page.textContent).toContain('Enter a weight above 0');
  });
});

describe('AddNewWeightLogComponent before the units have loaded', () => {
  it('has Save disabled', () => {
    TestBed.configureTestingModule({
      imports: [AddNewWeightLogComponent],
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting(), provideRouter([])]
    });
    const fixture = TestBed.createComponent(AddNewWeightLogComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('header [type=submit]').disabled).toBe(true);
  });
});
